#!/usr/bin/env python3
"""
Coletor auditável de dados abertos municipais para o Caminhos Brasil.

Utiliza o código IBGE de 7 dígitos como chave universal de junção (no CNES/SUS
utiliza os 6 primeiros dígitos) para gerar snapshots versionados com proveniência
completa e sem microdados pessoais (LGPD-safe).

Fontes suportadas (todas apenas com Python stdlib, HTTP JSON aberto sem chave):
  1. IBGE Localidades + SIDRA (Censo 2022)
  2. Ministério da Saúde / DEMAS — CNES (CAPS=70, UBS=02, UPA=73)
  3. IPEA — Mapa das OSCs (/api/api/geo/oscs/municipio/{ibge7})

Uso:
  python3 scripts/collect_city_snapshot.py --ibge 3509502 \
    --output src/data/cities/3509502-campinas/open-data-snapshot.json
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

USER_AGENT = "CaminhosBrasil-OpenDataCollector/1.0 (+https://www.caminhos-cps.social)"

CNES_TIPOS_PADRAO: tuple[tuple[str, str, str], ...] = (
	("70", "HEALTH_MENTAL", "CAPS / Saúde Mental"),
	("02", "SAUDE", "UBS / Atenção Básica"),
	("73", "SAUDE", "UPA / Pronto Atendimento"),
)


def compute_sha256(payload: Any) -> str:
	"""Calcula SHA-256 determinístico de qualquer payload serializável em JSON."""
	serialized = json.dumps(payload, ensure_ascii=False, sort_keys=True)
	return hashlib.sha256(serialized.encode("utf-8")).hexdigest()


def normalize_ibge6(ibge7: str) -> str:
	"""Extrai os 6 primeiros dígitos do código IBGE para consultas do CNES."""
	digits = re.sub(r"\D", "", str(ibge7))
	if len(digits) < 6:
		raise ValueError(f"Código IBGE inválido: {ibge7!r}")
	return digits[:6]


def validate_ibge7(ibge7: str) -> str:
	"""Normaliza e valida o código IBGE de 7 dígitos."""
	digits = re.sub(r"\D", "", str(ibge7))
	if len(digits) != 7:
		raise ValueError(f"Esperado código IBGE de 7 dígitos, recebido: {ibge7!r}")
	return digits


def _safe_float(value: Any) -> float | None:
	if value is None or value == "":
		return None
	try:
		return float(value)
	except (TypeError, ValueError):
		return None


def _build_address(parts: list[str | None]) -> str | None:
	clean = [str(p).strip() for p in parts if p is not None and str(p).strip()]
	return ", ".join(clean) if clean else None


def normalize_ibge_localidade(
	raw: dict[str, Any],
	source_url: str,
	fetched_at: str,
) -> dict[str, Any]:
	"""Normaliza metadados municipais vindos da API Localidades do IBGE."""
	uf_info = (
		raw.get("microrregiao", {})
		.get("mesorregiao", {})
		.get("UF", {})
	)
	if not uf_info:
		uf_info = (
			raw.get("regiao-imediata", {})
			.get("regiao-intermediaria", {})
			.get("UF", {})
		)
	ibge7 = validate_ibge7(str(raw.get("id", "")))
	return {
		"codigo_ibge": ibge7,
		"codigo_ibge_6": normalize_ibge6(ibge7),
		"nome": str(raw.get("nome", "")).strip(),
		"uf": str(uf_info.get("sigla", "")).strip(),
		"regiao": str(uf_info.get("regiao", {}).get("nome", "")).strip(),
		"provenance": {
			"codigo_ibge": ibge7,
			"source_org": "IBGE Localidades",
			"source_url": source_url,
			"reference_date": fetched_at[:10],
			"fetched_at": fetched_at,
			"sha256": compute_sha256(raw),
			"verification_status": "verified",
		},
	}


def normalize_cnes_estabelecimento(
	raw: dict[str, Any],
	codigo_ibge: str,
	service_type: str,
	category: str,
	source_url: str,
	fetched_at: str,
) -> dict[str, Any] | None:
	"""Converte um estabelecimento do CNES/DEMAS em registro auditável sem PII."""
	cnes_code = str(raw.get("codigo_cnes") or "").strip()
	name = str(
		raw.get("nome_fantasia") or raw.get("nome_razao_social") or ""
	).strip()
	if not cnes_code or not name:
		return None

	lat = _safe_float(raw.get("latitude_estabelecimento_decimo_grau"))
	lon = _safe_float(raw.get("longitude_estabelecimento_decimo_grau"))
	coords = [lat, lon] if lat is not None and lon is not None else None

	street_line = " ".join(
		p.strip()
		for p in [
			str(raw.get("endereco_estabelecimento") or ""),
			str(raw.get("numero_estabelecimento") or ""),
		]
		if p and p.strip()
	)
	address = _build_address(
		[
			street_line or None,
			raw.get("bairro_estabelecimento"),
			f"CEP {raw['codigo_cep_estabelecimento']}"
			if raw.get("codigo_cep_estabelecimento")
			else None,
		]
	)

	ref_date = str(raw.get("data_atualizacao") or fetched_at[:10])[:10]
	return {
		"id": f"cnes-{codigo_ibge}-{cnes_code}",
		"codigo_ibge": codigo_ibge,
		"cnes_code": cnes_code,
		"name": name,
		"type": service_type,
		"category": category,
		"coords": coords,
		"address": address,
		"phone": str(raw.get("numero_telefone_estabelecimento") or "").strip() or None,
		"opening_hours": str(raw.get("descricao_turno_atendimento") or "").strip() or None,
		"action_type": "map",
		"provenance": {
			"codigo_ibge": codigo_ibge,
			"source_org": "Ministério da Saúde / DEMAS — CNES",
			"source_url": source_url,
			"reference_date": ref_date,
			"fetched_at": fetched_at,
			"sha256": compute_sha256(raw),
			"verification_status": "verified",
		},
	}


def normalize_mapa_osc(
	raw: dict[str, Any],
	codigo_ibge: str,
	source_url: str,
	fetched_at: str,
) -> dict[str, Any] | None:
	"""Converte um registro geolocalizado do Mapa das OSCs (IPEA) em registro auditável."""
	osc_id = raw.get("id_osc")
	if osc_id is None:
		return None

	lat = _safe_float(raw.get("geo_lat"))
	lon = _safe_float(raw.get("geo_lng"))
	coords = [lat, lon] if lat is not None and lon is not None else None
	name = str(
		raw.get("tx_nome_fantasia_osc")
		or raw.get("tx_razao_social_osc")
		or f"OSC #{osc_id}"
	).strip()

	return {
		"id": f"ipea-osc-{codigo_ibge}-{osc_id}",
		"codigo_ibge": codigo_ibge,
		"osc_id": osc_id,
		"name": name,
		"type": "ASSISTENCIA",
		"category": "Organização da Sociedade Civil (Mapa das OSCs / IPEA)",
		"coords": coords,
		"action_type": "map",
		"provenance": {
			"codigo_ibge": codigo_ibge,
			"source_org": "IPEA — Mapa das OSCs",
			"source_url": source_url,
			"reference_date": fetched_at[:10],
			"fetched_at": fetched_at,
			"sha256": compute_sha256(raw),
			"verification_status": "verified",
		},
	}


def fetch_json(url: str, timeout: int = 20) -> Any:
	req = urllib.request.Request(
		url,
		headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
	)
	with urllib.request.urlopen(req, timeout=timeout) as resp:
		return json.loads(resp.read().decode("utf-8"))


def build_city_snapshot(
	ibge7: str,
	fetcher=fetch_json,
	include_oscs: bool = True,
	now: str | None = None,
) -> dict[str, Any]:
	"""Monta o snapshot auditável completo de um município brasileiro."""
	codigo_ibge = validate_ibge7(ibge7)
	codigo_ibge_6 = normalize_ibge6(codigo_ibge)
	fetched_at = now or datetime.now(timezone.utc).isoformat()

	sources_status: dict[str, Any] = {}
	city_meta: dict[str, Any] = {
		"codigo_ibge": codigo_ibge,
		"codigo_ibge_6": codigo_ibge_6,
		"nome": "",
		"uf": "",
	}

	ibge_url = (
		f"https://servicodados.ibge.gov.br/api/v1/localidades/municipios/{codigo_ibge}"
	)
	try:
		ibge_raw = fetcher(ibge_url)
		if isinstance(ibge_raw, dict) and ibge_raw.get("id"):
			city_meta = normalize_ibge_localidade(ibge_raw, ibge_url, fetched_at)
			sources_status["ibge_localidades"] = {"ok": True, "source_url": ibge_url}
		else:
			sources_status["ibge_localidades"] = {
				"ok": False,
				"source_url": ibge_url,
				"error": "Resposta vazia ou inválida",
			}
	except Exception as exc:  # noqa: BLE001
		sources_status["ibge_localidades"] = {
			"ok": False,
			"source_url": ibge_url,
			"error": str(exc),
		}

	sidra_url = (
		"https://servicodados.ibge.gov.br/api/v3/agregados/9514/periodos/2022/"
		f"variaveis/93?localidades=N6[{codigo_ibge}]"
	)
	try:
		sidra_raw = fetcher(sidra_url)
		pop_val = None
		if isinstance(sidra_raw, list) and sidra_raw:
			resultados = sidra_raw[0].get("resultados", [])
			if resultados:
				series = resultados[0].get("series", [])
				if series:
					pop_str = series[0].get("serie", {}).get("2022")
					if pop_str and str(pop_str).isdigit():
						pop_val = int(pop_str)
		if pop_val is not None:
			city_meta["population_general_2022"] = pop_val
			sources_status["ibge_sidra_2022"] = {"ok": True, "source_url": sidra_url}
		else:
			sources_status["ibge_sidra_2022"] = {
				"ok": False,
				"source_url": sidra_url,
				"error": "Série 2022 não encontrada",
			}
	except Exception as exc:  # noqa: BLE001
		sources_status["ibge_sidra_2022"] = {
			"ok": False,
			"source_url": sidra_url,
			"error": str(exc),
		}

	services: list[dict[str, Any]] = []
	for tipo, svc_type, cat in CNES_TIPOS_PADRAO:
		cnes_url = (
			"https://apidadosabertos.saude.gov.br/cnes/estabelecimentos"
			f"?codigo_municipio={codigo_ibge_6}&codigo_tipo_unidade={tipo}&limit=50"
		)
		key = f"cnes_tipo_{tipo}"
		try:
			payload = fetcher(cnes_url)
			items = (
				payload.get("estabelecimentos", [])
				if isinstance(payload, dict)
				else []
			)
			count = 0
			for raw_item in items:
				rec = normalize_cnes_estabelecimento(
					raw_item, codigo_ibge, svc_type, cat, cnes_url, fetched_at
				)
				if rec:
					services.append(rec)
					count += 1
			sources_status[key] = {
				"ok": True,
				"records": count,
				"source_url": cnes_url,
			}
		except Exception as exc:  # noqa: BLE001
			sources_status[key] = {
				"ok": False,
				"records": 0,
				"source_url": cnes_url,
				"error": str(exc),
			}

	if include_oscs:
		osc_url = (
			f"https://mapaosc.ipea.gov.br/api/api/geo/oscs/municipio/{codigo_ibge}"
		)
		try:
			osc_raw = fetcher(osc_url)
			osc_items = osc_raw if isinstance(osc_raw, list) else []
			count = 0
			for raw_osc in osc_items:
				rec = normalize_mapa_osc(raw_osc, codigo_ibge, osc_url, fetched_at)
				if rec:
					services.append(rec)
					count += 1
			sources_status["mapa_oscs_ipea"] = {
				"ok": True,
				"records": count,
				"source_url": osc_url,
			}
		except Exception as exc:  # noqa: BLE001
			sources_status["mapa_oscs_ipea"] = {
				"ok": False,
				"records": 0,
				"source_url": osc_url,
				"error": str(exc),
			}

	return {
		"codigo_ibge": codigo_ibge,
		"codigo_ibge_6": codigo_ibge_6,
		"nome": city_meta.get("nome", ""),
		"uf": city_meta.get("uf", ""),
		"city_meta": city_meta,
		"generated_at": fetched_at,
		"sources_status": sources_status,
		"services": services,
	}


def derive_lean_artifacts(
	snapshot: dict[str, Any],
) -> tuple[list[dict[str, Any]], dict[str, Any]]:
	"""Extrai artefatos enxutos versionáveis (CNES verificado + resumo estatístico) sem PII."""
	services = snapshot.get("services", [])
	cnes_services = [
		svc
		for svc in services
		if isinstance(svc, dict) and str(svc.get("cnes_code") or "").strip()
	]
	oscs_count = sum(
		1
		for svc in services
		if isinstance(svc, dict) and svc.get("osc_id") is not None
	)
	caps_count = sum(
		1
		for svc in cnes_services
		if "caps" in str(svc.get("category") or "").lower()
		or svc.get("type") == "HEALTH_MENTAL"
	)
	ubs_count = sum(
		1 for svc in cnes_services if "ubs" in str(svc.get("category") or "").lower()
	)
	upa_count = sum(
		1 for svc in cnes_services if "upa" in str(svc.get("category") or "").lower()
	)

	summary: dict[str, Any] = {
		"codigo_ibge": snapshot.get("codigo_ibge", ""),
		"codigo_ibge_6": snapshot.get("codigo_ibge_6", ""),
		"nome": snapshot.get("nome", ""),
		"uf": snapshot.get("uf", ""),
		"population_general_2022": snapshot.get("city_meta", {}).get(
			"population_general_2022"
		),
		"generated_at": snapshot.get("generated_at", ""),
		"raw_snapshot_sha256": compute_sha256(snapshot),
		"counts": {
			"total_services_and_oscs": len(services),
			"cnes_total": len(cnes_services),
			"caps": caps_count,
			"ubs": ubs_count,
			"upa": upa_count,
			"oscs_ipea": oscs_count,
		},
		"sources_status": snapshot.get("sources_status", {}),
	}
	return cnes_services, summary


def write_lean_artifacts(
	snapshot: dict[str, Any], out_dir: Path
) -> tuple[Path, Path]:
	cnes_services, summary = derive_lean_artifacts(snapshot)
	out_dir.mkdir(parents=True, exist_ok=True)
	cnes_path = out_dir / "cnes-sus-verified.json"
	summary_path = out_dir / "open-data-summary.json"
	cnes_path.write_text(
		json.dumps(cnes_services, ensure_ascii=False, indent="\t") + "\n",
		encoding="utf-8",
	)
	summary_path.write_text(
		json.dumps(summary, ensure_ascii=False, indent="\t") + "\n",
		encoding="utf-8",
	)
	return cnes_path, summary_path


def main() -> int:
	parser = argparse.ArgumentParser(
		description="Coleta snapshot auditável de dados abertos por código IBGE."
	)
	parser.add_argument("--ibge", help="Código IBGE de 7 dígitos (ex: 3509502)")
	parser.add_argument("--output", help="Caminho do JSON completo de saída")
	parser.add_argument(
		"--derive-from",
		help="Gera artefatos enxutos offline a partir de um open-data-snapshot.json existente",
	)
	parser.add_argument(
		"--out-dir",
		help="Diretório de saída para cnes-sus-verified.json e open-data-summary.json",
	)
	parser.add_argument(
		"--skip-oscs",
		action="store_true",
		help="Não consultar API Mapa das OSCs (IPEA)",
	)
	args = parser.parse_args()

	if args.derive_from:
		snap_path = Path(args.derive_from)
		snapshot = json.loads(snap_path.read_text(encoding="utf-8"))
		target_dir = Path(args.out_dir) if args.out_dir else snap_path.parent
		cnes_path, summary_path = write_lean_artifacts(snapshot, target_dir)
		summary = json.loads(summary_path.read_text(encoding="utf-8"))
		print(
			f"Artefatos enxutos gravados em {target_dir}: "
			f"{summary['counts']['cnes_total']} unidades CNES e {summary['counts']['oscs_ipea']} OSCs."
		)
		return 0

	if not args.ibge or not args.output:
		parser.error("Informe --ibge e --output, ou use --derive-from <snapshot.json>.")

	snapshot = build_city_snapshot(args.ibge, include_oscs=not args.skip_oscs)
	out_path = Path(args.output)
	out_path.parent.mkdir(parents=True, exist_ok=True)
	out_path.write_text(
		json.dumps(snapshot, ensure_ascii=False, indent="\t") + "\n",
		encoding="utf-8",
	)
	target_dir = Path(args.out_dir) if args.out_dir else out_path.parent
	write_lean_artifacts(snapshot, target_dir)
	print(
		f"Snapshot salvo em {out_path} ({len(snapshot['services'])} serviços/OSCs) + artefatos enxutos em {target_dir}."
	)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())
