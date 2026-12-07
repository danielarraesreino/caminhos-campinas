#!/usr/bin/env python3
"""
enrich_wave2_civic_data.py — Enriquece os pacotes municipais da Onda 2 (v2.2) com:
  1. Socioeconômico (Ipeadata ADH_IDHM, ADH_GINI, ADH_RDPC + IBGE PIB per capita 47001)
  2. Gestão & Câmara Eleitas 2025-2028 (TSE Dados Abertos Eleições 2024: 1º e 2º turnos)
  3. Controle Social & Termômetro Factual ODS 2030 (ODS 1, 2, 3, 8, 10, 11 e 16)

Atualiza:
  - data_build/cities/<ibge7>.json
  - public/data/cities/<ibge7>.json (apenas os 15 da Onda 1)
  - src/data/cities/cities-catalog.json (catálogo compacto v2.2)

Uso:
  python3 scripts/enrich_wave2_civic_data.py
"""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable

HERE = Path(__file__).resolve().parent
PROJECT_ROOT = HERE.parent
if str(HERE) not in sys.path:
	sys.path.insert(0, str(HERE))

from collect_wave2_cities import (  # noqa: E402
	DEFAULT_BUILD_CITIES_DIR,
	DEFAULT_CATALOG_PATH,
	DEFAULT_PUBLIC_CITIES_DIR,
	WAVE1_BY_IBGE,
	build_catalog_payload,
	fetch_json_with_retry,
	to_compact_catalog_entry,
)

SCHEMA_VERSION = "2.2"
IPEADATA_IDHM_URL = "https://ipeadata.gov.br/api/odata4/ValoresSerie(SERCODIGO='ADH_IDHM')"
IPEADATA_GINI_URL = "https://ipeadata.gov.br/api/odata4/ValoresSerie(SERCODIGO='ADH_GINI')"
IPEADATA_RDPC_URL = "https://ipeadata.gov.br/api/odata4/ValoresSerie(SERCODIGO='ADH_RDPC')"
IBGE_PIB_PC_URL_PREFIX = (
	"https://servicodados.ibge.gov.br/api/v1/pesquisas/indicadores/47001/resultados/"
)
TSE_CFG_1T_URL = "https://resultados.tse.jus.br/oficial/ele2024/619/config/mun-e000619-cm.json"
TSE_CFG_2T_URL = "https://resultados.tse.jus.br/oficial/ele2024/620/config/mun-e000620-cm.json"

BRASILIA_IBGE = "5300108"
ODS_SUBMISSION_POLICY = (
	"Exige URL de fonte pública oficial "
	"(Diário Oficial, Câmara Municipal, Lei ou Portal da Transparência)"
)


def parse_ipeadata_latest_by_ibge(payload: Any) -> dict[str, tuple[int, float]]:
	"""Extrai o valor municipal mais recente por código IBGE-7 da resposta Ipeadata OData v4."""
	if not isinstance(payload, dict):
		return {}
	values = payload.get("value")
	if not isinstance(values, list):
		return {}

	latest: dict[str, tuple[int, float]] = {}
	for item in values:
		if not isinstance(item, dict):
			continue
		if str(item.get("NIVNOME") or "").strip() != "Municípios":
			continue
		ter_code = re.sub(r"\D", "", str(item.get("TERCODIGO") or ""))
		if len(ter_code) != 7:
			continue
		val_data = str(item.get("VALDATA") or "")
		if len(val_data) < 4 or not val_data[:4].isdigit():
			continue
		year = int(val_data[:4])
		raw_val = item.get("VALVALOR")
		if raw_val is None:
			continue
		try:
			val_f = float(raw_val)
		except (TypeError, ValueError):
			continue
		prev = latest.get(ter_code)
		if prev is None or year >= prev[0]:
			latest[ter_code] = (year, val_f)
	return latest


def parse_ibge_pib_per_capita(payload: Any) -> dict[str, tuple[int, float]]:
	"""Extrai o PIB per capita mais recente por código IBGE-6 da API Pesquisas do IBGE."""
	if not isinstance(payload, list) or not payload:
		return {}
	out: dict[str, tuple[int, float]] = {}
	for indicator in payload:
		if not isinstance(indicator, dict):
			continue
		res_list = indicator.get("res")
		if not isinstance(res_list, list):
			continue
		for entry in res_list:
			if not isinstance(entry, dict):
				continue
			loc6 = re.sub(r"\D", "", str(entry.get("localidade") or ""))[:6]
			if len(loc6) != 6:
				continue
			series = entry.get("res")
			if not isinstance(series, dict):
				continue
			years = sorted((k for k in series.keys() if str(k).isdigit()), reverse=True)
			for y_key in years:
				raw_v = series.get(y_key)
				if raw_v is None:
					continue
				txt = str(raw_v).strip()
				if not txt or txt in {"-", "...", "..", "X", "x"}:
					continue
				try:
					val_f = float(txt.replace(",", "."))
				except ValueError:
					continue
				out[loc6] = (int(y_key), round(val_f, 2))
				break
	return out


def build_tse_municipality_map(
	cfg_619: Any,
	cfg_620: Any,
) -> dict[str, dict[str, Any]]:
	"""Mapeia IBGE-7 -> código TSE, UF e existência de 2º turno nas Eleições 2024."""
	second_round_ibges: set[str] = set()
	if isinstance(cfg_620, dict):
		for abr in cfg_620.get("abr", []):
			if not isinstance(abr, dict):
				continue
			for mu in abr.get("mu", []):
				if not isinstance(mu, dict):
					continue
				cdi = re.sub(r"\D", "", str(mu.get("cdi") or ""))
				if len(cdi) == 7:
					second_round_ibges.add(cdi)

	mapping: dict[str, dict[str, Any]] = {}
	if not isinstance(cfg_619, dict):
		return mapping
	for abr in cfg_619.get("abr", []):
		if not isinstance(abr, dict):
			continue
		uf = str(abr.get("cd") or "").strip().upper()
		if not uf or uf in {"BR", "ZZ"}:
			continue
		for mu in abr.get("mu", []):
			if not isinstance(mu, dict):
				continue
			cdi = re.sub(r"\D", "", str(mu.get("cdi") or ""))
			cd = str(mu.get("cd") or "").strip()
			if len(cdi) == 7 and cd:
				mapping[cdi] = {
					"tse_code": cd,
					"uf": uf,
					"has_second_round": cdi in second_round_ibges,
				}
	return mapping


def parse_tse_mayor_payload(payload: Any, turno: int) -> dict[str, Any] | None:
	"""Extrai o prefeito(a) eleito(a) do JSON de apuração do TSE 2024 (c0011)."""
	if not isinstance(payload, dict):
		return None
	for carg in payload.get("carg", []):
		if not isinstance(carg, dict):
			continue
		for agr in carg.get("agr", []):
			if not isinstance(agr, dict):
				continue
			coalition = str(agr.get("nm") or "").strip()
			for par in agr.get("par", []):
				if not isinstance(par, dict):
					continue
				party = str(par.get("sg") or "").strip()
				for cand in par.get("cand", []):
					if not isinstance(cand, dict):
						continue
					if str(cand.get("e") or "").strip().lower() == "s":
						name = str(cand.get("nmu") or cand.get("nm") or "").strip()
						if not name:
							continue
						return {
							"name": name,
							"party": party,
							"coalition": coalition,
							"vote_pct": str(cand.get("pvap") or "").strip(),
							"status": str(cand.get("st") or "Eleito").strip(),
							"round": turno,
							"mandate": "2025-2028",
						}
	return None


def parse_tse_council_payload(payload: Any) -> dict[str, Any]:
	"""Extrai composição partidária e vereadores eleitos do JSON do TSE 2024 (c0013)."""
	seats_by_party: dict[str, int] = {}
	elected: list[dict[str, str]] = []
	if isinstance(payload, dict):
		for carg in payload.get("carg", []):
			if not isinstance(carg, dict):
				continue
			for agr in carg.get("agr", []):
				if not isinstance(agr, dict):
					continue
				for par in agr.get("par", []):
					if not isinstance(par, dict):
						continue
					party = str(par.get("sg") or "S/PARTIDO").strip() or "S/PARTIDO"
					for cand in par.get("cand", []):
						if not isinstance(cand, dict):
							continue
						if str(cand.get("e") or "").strip().lower() == "s":
							name = str(cand.get("nmu") or cand.get("nm") or "").strip()
							if not name:
								continue
							seats_by_party[party] = seats_by_party.get(party, 0) + 1
							elected.append(
								{
									"name": name,
									"party": party,
									"vote_pct": str(cand.get("pvap") or "").strip(),
								}
							)

	def _pct_key(item: dict[str, str]) -> float:
		try:
			return -float(item.get("vote_pct", "0").replace(",", "."))
		except ValueError:
			return 0.0

	elected.sort(key=_pct_key)
	party_seats = [
		{"party": party, "seats": seats}
		for party, seats in sorted(seats_by_party.items(), key=lambda kv: (-kv[1], kv[0]))
	]
	return {
		"total_seats": len(elected),
		"party_seats": party_seats,
		"elected_councilors": elected,
	}


def build_ods_accountability(
	counts: dict[str, Any],
	socioeconomic: dict[str, Any],
) -> dict[str, Any]:
	"""Constrói termômetro factual ODS 2030 e política estrita de comprovação por link oficial."""
	idhm = socioeconomic.get("idhm")
	gini = socioeconomic.get("gini")
	idhm_txt = f"{idhm:.3f}".replace(".", ",") if isinstance(idhm, (int, float)) else None
	gini_txt = f"{gini:.2f}".replace(".", ",") if isinstance(gini, (int, float)) else None

	ods_indicators = [
		{
			"ods": "ODS 1",
			"title": "Erradicação da Pobreza",
			"summary": (
				f"{int(counts.get('centro_pop', 0))} Centro(s) POP · "
				f"{int(counts.get('cras', 0))} CRAS · "
				f"{int(counts.get('creas', 0))} CREAS (SUAS 2024)"
			),
		},
		{
			"ods": "ODS 2",
			"title": "Fome Zero e Segurança Alimentar",
			"summary": (
				f"{int(counts.get('oscs_ipea', 0))} OSCs no IPEA e rede SUAS para "
				"segurança alimentar e benefícios eventuais"
			),
		},
		{
			"ods": "ODS 3",
			"title": "Saúde e Bem-Estar",
			"summary": (
				f"{int(counts.get('cnes_total', 0))} unidades SUS "
				f"({int(counts.get('caps', 0))} CAPS, {int(counts.get('ubs', 0))} UBS, "
				f"{int(counts.get('upa', 0))} UPAs)"
			),
		},
		{
			"ods": "ODS 8",
			"title": "Trabalho Decente e Renda",
			"summary": (
				f"{int(counts.get('oscs_work_income', 0))} OSCs de trabalho, "
				"cooperativas e economia solidária mapeadas"
			),
		},
		{
			"ods": "ODS 10",
			"title": "Redução das Desigualdades",
			"summary": (
				f"Índice de Gini {gini_txt} (Atlas Brasil/IPEA)"
				if gini_txt
				else "Índice de Gini em integração na base municipal"
			),
		},
		{
			"ods": "ODS 11",
			"title": "Cidades Sustentáveis e Acolhimento",
			"summary": (
				f"{int(counts.get('acolhimento', 0))} unidade(s) de acolhimento adulto "
				"(Censo SUAS 2024)"
			),
		},
		{
			"ods": "ODS 16",
			"title": "Instituições Eficazes e Controle Social",
			"summary": (
				f"IDHM {idhm_txt} · Auditoria aberta com hash SHA-256"
				if idhm_txt
				else "Auditoria aberta com hash SHA-256"
			),
		},
	]
	return {
		"ods_indicators": ods_indicators,
		"verified_actions": [],
		"submission_policy": ODS_SUBMISSION_POLICY,
	}


def _build_political_profile_for_city(
	codigo_ibge: str,
	tse_entry: dict[str, Any] | None,
	fetcher: Callable[[str], Any] = fetch_json_with_retry,
) -> tuple[dict[str, Any], dict[str, Any]]:
	"""Busca e monta o perfil político TSE 2024 para 1 município."""
	if codigo_ibge == BRASILIA_IBGE:
		profile = {
			"is_federal_district": True,
			"note": (
				"Brasília (Distrito Federal) não realiza eleições municipais para "
				"prefeito nem vereadores; a gestão social e orçamentária ocorre via "
				"Governo do Distrito Federal (GDF) e Câmara Legislativa (CLDF)."
			),
			"source_org": "TSE — Dados Abertos Eleições 2024",
			"source_url": "https://resultados.tse.jus.br/oficial/ele2024/619/config/mun-e000619-cm.json",
		}
		return profile, {"ok": True, "federal_district": True}

	if not tse_entry:
		profile = {
			"is_federal_district": False,
			"note": "Município sem correspondência automática no índice TSE 2024.",
			"source_org": "TSE — Dados Abertos Eleições 2024",
			"source_url": "https://resultados.tse.jus.br/",
		}
		return profile, {"ok": False, "error": "Município ausente no mapa TSE"}

	cd = tse_entry["tse_code"]
	uf_l = tse_entry["uf"].lower()
	ele_mayor = "620" if tse_entry.get("has_second_round") else "619"
	turno = 2 if ele_mayor == "620" else 1
	mayor_url = (
		f"https://resultados.tse.jus.br/oficial/ele2024/{ele_mayor}/dados/"
		f"{uf_l}/{uf_l}{cd}-c0011-e000{ele_mayor}-u.json"
	)
	council_url = (
		f"https://resultados.tse.jus.br/oficial/ele2024/619/dados/"
		f"{uf_l}/{uf_l}{cd}-c0013-e000619-u.json"
	)

	mayor = None
	council = None
	errors: list[str] = []

	try:
		mayor = parse_tse_mayor_payload(fetcher(mayor_url), turno)
	except Exception as exc:  # noqa: BLE001
		errors.append(f"prefeito: {exc}")

	try:
		council = parse_tse_council_payload(fetcher(council_url))
	except Exception as exc:  # noqa: BLE001
		errors.append(f"camara: {exc}")

	profile: dict[str, Any] = {
		"is_federal_district": False,
		"source_org": "TSE — Dados Abertos Eleições 2024",
		"source_url": mayor_url,
	}
	if mayor:
		profile["mayor"] = mayor
	if council and council.get("total_seats", 0) > 0:
		profile["council"] = council

	status = {
		"ok": bool(mayor) and bool(council and council.get("total_seats", 0) > 0),
		"source_url": mayor_url,
	}
	if errors:
		status["error"] = "; ".join(errors)
	return profile, status


def to_compact_catalog_entry_v22(
	pkg: dict[str, Any],
) -> dict[str, Any]:
	"""Constrói entrada compacta v2.2 para cities-catalog.json a partir do pacote completo."""
	meta = pkg["metadata"]
	summary = pkg["summary"]
	counts = summary.get("counts") or {}
	raw_sha = str(summary.get("raw_snapshot_sha256") or "")
	gen_at = str(summary.get("generated_at") or datetime.now(timezone.utc).isoformat())

	entry = to_compact_catalog_entry(meta, counts, raw_sha, gen_at)
	socio = meta.get("socioeconomic") or {}
	pol = meta.get("political_profile") or {}
	mayor = pol.get("mayor") or {}
	council = pol.get("council") or {}

	if socio.get("idhm") is not None:
		entry["idhm"] = round(float(socio["idhm"]), 3)
	if socio.get("gini") is not None:
		entry["gini"] = round(float(socio["gini"]), 2)
	if socio.get("pib_per_capita") is not None:
		entry["pib_pc"] = round(float(socio["pib_per_capita"]))
	if mayor.get("name"):
		entry["prefeito"] = mayor["name"]
	if mayor.get("party"):
		entry["partido"] = mayor["party"]
	if council.get("total_seats") is not None:
		entry["camara"] = int(council["total_seats"])
	return entry


def enrich_all_cities(
	*,
	build_cities_dir: Path = DEFAULT_BUILD_CITIES_DIR,
	public_cities_dir: Path = DEFAULT_PUBLIC_CITIES_DIR,
	catalog_path: Path = DEFAULT_CATALOG_PATH,
	workers: int = 10,
	fetcher: Callable[[str], Any] = fetch_json_with_retry,
) -> dict[str, Any]:
	pkg_files = sorted(build_cities_dir.glob("*.json"))
	if not pkg_files:
		raise SystemExit(f"Nenhum pacote municipal encontrado em {build_cities_dir}")

	packages: list[tuple[Path, dict[str, Any]]] = []
	for path in pkg_files:
		pkg = json.loads(path.read_text(encoding="utf-8"))
		packages.append((path, pkg))

	print(f"[1/4] Baixando Ipeadata (IDHM, Gini, Renda per capita) para {len(packages)} municípios...")
	idhm_map = parse_ipeadata_latest_by_ibge(
		fetch_json_with_retry(IPEADATA_IDHM_URL, timeout=45, retries=3)
		if fetcher is fetch_json_with_retry
		else fetcher(IPEADATA_IDHM_URL)
	)
	gini_map = parse_ipeadata_latest_by_ibge(
		fetch_json_with_retry(IPEADATA_GINI_URL, timeout=45, retries=3)
		if fetcher is fetch_json_with_retry
		else fetcher(IPEADATA_GINI_URL)
	)
	rdpc_map = parse_ipeadata_latest_by_ibge(
		fetch_json_with_retry(IPEADATA_RDPC_URL, timeout=45, retries=3)
		if fetcher is fetch_json_with_retry
		else fetcher(IPEADATA_RDPC_URL)
	)

	print("[2/4] Baixando PIB per capita (IBGE 47001) em blocos de 50 municípios...")
	ibge6_list = [pkg["metadata"]["codigo_ibge_6"] for _, pkg in packages]
	pib_map: dict[str, tuple[int, float]] = {}
	for start in range(0, len(ibge6_list), 50):
		chunk = "|".join(ibge6_list[start : start + 50])
		try:
			pib_payload = fetcher(f"{IBGE_PIB_PC_URL_PREFIX}{chunk}")
			pib_map.update(parse_ibge_pib_per_capita(pib_payload))
		except Exception as exc:  # noqa: BLE001
			print(f"  [AVISO] Falha no bloco PIB {start}: {exc}")

	print("[3/4] Baixando mapa TSE Eleições 2024 (1º e 2º turnos) e resultados...")
	cfg_619 = fetcher(TSE_CFG_1T_URL)
	cfg_620 = fetcher(TSE_CFG_2T_URL)
	tse_map = build_tse_municipality_map(cfg_619, cfg_620)

	def _enrich_one(item: tuple[Path, dict[str, Any]]) -> tuple[Path, dict[str, Any], dict[str, Any]]:
		path, pkg = item
		meta = pkg["metadata"]
		summary = pkg["summary"]
		ib7 = meta["codigo_ibge"]
		ib6 = meta["codigo_ibge_6"]
		counts = summary.get("counts") or {}

		idhm_pair = idhm_map.get(ib7)
		gini_pair = gini_map.get(ib7)
		rdpc_pair = rdpc_map.get(ib7)
		pib_pair = pib_map.get(ib6)

		socioeconomic = {
			"idhm": round(idhm_pair[1], 3) if idhm_pair else None,
			"idhm_year": idhm_pair[0] if idhm_pair else None,
			"gini": round(gini_pair[1], 2) if gini_pair else None,
			"gini_year": gini_pair[0] if gini_pair else None,
			"renda_per_capita": round(rdpc_pair[1], 2) if rdpc_pair else None,
			"pib_per_capita": pib_pair[1] if pib_pair else None,
			"pib_year": pib_pair[0] if pib_pair else None,
			"sources": [
				"Ipeadata / Atlas Brasil (IDHM, Gini e Renda per capita)",
				"IBGE — Produto Interno Bruto dos Municípios (indicador 47001)",
			],
		}

		political_profile, tse_status = _build_political_profile_for_city(
			ib7, tse_map.get(ib7), fetcher=fetcher
		)
		ods_accountability = build_ods_accountability(counts, socioeconomic)

		meta["socioeconomic"] = socioeconomic
		meta["political_profile"] = political_profile
		meta["ods_accountability"] = ods_accountability
		meta["schema_version"] = SCHEMA_VERSION
		pkg["schema_version"] = SCHEMA_VERSION

		sources_status = summary.setdefault("sources_status", {})
		sources_status["ipeadata_idhm_gini"] = {
			"ok": idhm_pair is not None and gini_pair is not None,
			"source_url": IPEADATA_IDHM_URL,
		}
		sources_status["ibge_pib_per_capita"] = {
			"ok": pib_pair is not None,
			"source_url": f"{IBGE_PIB_PC_URL_PREFIX}{ib6}",
		}
		sources_status["tse_eleicoes_2024"] = tse_status

		compact = to_compact_catalog_entry_v22(pkg)
		return path, pkg, compact

	compact_entries: list[dict[str, Any]] = []
	with_idhm = 0
	with_pib = 0
	with_mayor = 0

	with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, workers)) as pool:
		futures = [pool.submit(_enrich_one, item) for item in packages]
		for idx, future in enumerate(concurrent.futures.as_completed(futures), 1):
			path, pkg, compact = future.result()
			serialized = json.dumps(pkg, ensure_ascii=False, separators=(",", ":")) + "\n"
			path.write_text(serialized, encoding="utf-8")
			ib7 = pkg["metadata"]["codigo_ibge"]
			if ib7 in WAVE1_BY_IBGE:
				public_cities_dir.mkdir(parents=True, exist_ok=True)
				(public_cities_dir / f"{ib7}.json").write_text(serialized, encoding="utf-8")
			compact_entries.append(compact)
			if compact.get("idhm") is not None:
				with_idhm += 1
			if compact.get("pib_pc") is not None:
				with_pib += 1
			if compact.get("prefeito") or ib7 == BRASILIA_IBGE:
				with_mayor += 1
			if idx % 50 == 0 or idx == len(packages):
				print(f"  [{idx}/{len(packages)}] {compact['nome']}/{compact['uf']} enriquecido")

	catalog_payload = build_catalog_payload(compact_entries)
	catalog_payload["schema_version"] = SCHEMA_VERSION
	catalog_path.write_text(
		json.dumps(catalog_payload, ensure_ascii=False, separators=(",", ":")) + "\n",
		encoding="utf-8",
	)

	print(
		f"[4/4] Enriquecimento concluído ({len(compact_entries)} cidades): "
		f"IDHM={with_idhm}, PIB={with_pib}, TSE2024/DF={with_mayor}"
	)
	return {
		"total": len(compact_entries),
		"with_idhm": with_idhm,
		"with_pib": with_pib,
		"with_mayor": with_mayor,
		"catalog": catalog_payload,
	}


def main() -> int:
	parser = argparse.ArgumentParser(
		description="Enriquece pacotes municipais com IDHM/Gini/PIB, TSE 2024 e ODS 2030."
	)
	parser.add_argument(
		"--build-dir",
		default=str(DEFAULT_BUILD_CITIES_DIR),
		help="Diretório de pacotes completos (padrão: data_build/cities)",
	)
	parser.add_argument(
		"--public-dir",
		default=str(DEFAULT_PUBLIC_CITIES_DIR),
		help="Diretório dos pacotes da Onda 1 (padrão: public/data/cities)",
	)
	parser.add_argument(
		"--catalog",
		default=str(DEFAULT_CATALOG_PATH),
		help="Caminho do catálogo compacto (padrão: src/data/cities/cities-catalog.json)",
	)
	parser.add_argument(
		"--workers",
		type=int,
		default=10,
		help="Threads para consulta ao TSE 2024 (padrão: 10)",
	)
	args = parser.parse_args()

	enrich_all_cities(
		build_cities_dir=Path(args.build_dir),
		public_cities_dir=Path(args.public_dir),
		catalog_path=Path(args.catalog),
		workers=args.workers,
	)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())
