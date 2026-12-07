#!/usr/bin/env python3
"""
enrich_pop_rua_cadunico.py — Coleta e integra a base oficial nacional agregada da
População em Situação de Rua inscrita no Cadastro Único (MDS / SAGICAD / DECAU — VIS Data 3)
nos pacotes municipais da Onda 2 e prepara o cache nacional de 5.571 municípios para a Onda 3.

Regras rígidas:
  - 100% LGPD: apenas totais agregados por código IBGE municipal, zero microdados nominais.
  - Zero invenções (Premissa 1): nunca estima ou extrapola valores ausentes.
  - Campinas/SP (3509502): preserva integralmente `official: 1557` (Fundação FEAC 2024) e
    `ngo_estimate: 3000`, acrescentando os campos federais do CadÚnico/MDS sem sobrescrever.

Atualiza:
  - data_build/pop_rua_cadunico_cache.json (cache nacional de 5.571 municípios)
  - data_build/cities/<ibge7>.json        (229 pacotes completos)
  - public/data/cities/<ibge7>.json      (15 fallbacks da Onda 1)
  - src/data/cities/3509502-campinas/metadata.json
  - src/data/cities/cities-catalog.json  (catálogo compacto para o bundle)

Uso:
  python3 scripts/enrich_pop_rua_cadunico.py
  python3 scripts/enrich_pop_rua_cadunico.py --refresh
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import re
import sys
import time
import urllib.error
import urllib.request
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
	IBGE_ALL_MUNICIPIOS_URL,
	WAVE1_BY_IBGE,
	build_catalog_payload,
	fetch_json_with_retry,
)
from enrich_wave2_civic_data import (  # noqa: E402
	SCHEMA_VERSION,
	to_compact_catalog_entry_v22,
)

CAMPINAS_IBGE = "3509502"
DEFAULT_CACHE_PATH = PROJECT_ROOT / "data_build" / "pop_rua_cadunico_cache.json"
DEFAULT_CAMPINAS_METADATA_PATH = (
	PROJECT_ROOT / "src" / "data" / "cities" / "3509502-campinas" / "metadata.json"
)

SOURCE_ORG = "MDS / SAGICAD / DECAU — Cadastro Único (VIS Data 3)"
VISDATA_BASE_URL = "https://visdata.mds.gov.br/vis/data3/"
VISDATA_PESSOAS_Q = (
	"oNOclsLerpibuKep3bV%2Bg2hi05Kv2rmg2a19ZXF1ZWumaX6JaV2Jl2CbbmCNrMmqc3hoc6l0s6%2BjoLycmcuppsK2"
	"iJqdtKiftHTAw6SppSTt16KlzJuxmVy4mq3sqK7BV5LEgabTsai%2BPvT337dVnt5Zv8OYTcDPps2vnNHcwFSqt1V9"
	"2p2uwaufxoH2BKucwOrJpHfEsba0"
)
VISDATA_FAMILIAS_Q = (
	"oNOclsLerpibuKep3bV%2Bfmhj05Kv2rmg2a19ZW51ZXKmaX6JaV2Jl2CbbmCNrMmTbXuUoNqmrMGpjLrCl6WjlMnu"
	"sm%2BiqaGt3nSItJiZysZupbCoyveb9%2Fa1mqzoWbGzV5O4zvYXqZy%2B7m2ZqWioo%2B2urhHe8PrQU86iU8%2Fw"
	"rlSfqZmb7K2%2Fr5uOyoGh2V12vt%2Bup7C6pFo807u3mpzT0W7mua%2BY"
)


def build_visdata_csv_url(q_param: str) -> str:
	"""Monta a URL oficial de exportação CSV (última competência municipal) do VIS Data 3."""
	return (
		f"{VISDATA_BASE_URL}v.php?q[]={q_param}"
		"&ag=m&ultdisp=1&wt=json&tp_funcao_consulta=0"
		"&start=0&length=2147483647&export=1&export_tipo=csv"
	)


def build_visdata_city_url(ibge6: str, q_param: str = VISDATA_PESSOAS_Q) -> str:
	"""Monta o link oficial verificável do município no VIS Data 3 (MDS)."""
	clean6 = re.sub(r"\D", "", str(ibge6))[:6]
	if clean6:
		return f"{VISDATA_BASE_URL}v.php?q[]={q_param}&ag=m&codigo={clean6}"
	return f"{VISDATA_BASE_URL}v.php?q[]={q_param}&ag=m"


def fetch_text_with_retry(
	url: str,
	*,
	timeout: int = 45,
	retries: int = 3,
	base_delay: float = 0.8,
	encoding: str = "cp1252",
) -> str:
	"""Baixa recurso textual (CSV oficial) com retry e backoff exponencial."""
	last_exc: Exception | None = None
	for attempt in range(retries):
		try:
			req = urllib.request.Request(
				url,
				headers={
					"User-Agent": "CaminhosBrasilBot/2.2 (+https://caminhosbrasil.org)",
					"Accept": "text/csv,text/plain,*/*",
				},
			)
			with urllib.request.urlopen(req, timeout=timeout) as resp:
				raw = resp.read()
				return raw.decode(encoding, errors="replace")
		except urllib.error.HTTPError as exc:
			last_exc = exc
			if exc.code not in (429, 500, 502, 503, 504) or attempt == retries - 1:
				raise
		except Exception as exc:  # noqa: BLE001
			last_exc = exc
			if attempt == retries - 1:
				raise
		time.sleep(base_delay * (2**attempt))
	assert last_exc is not None
	raise last_exc


def parse_reference_date(ref_str: str) -> tuple[int, int] | None:
	"""Converte competência 'MM/YYYY' ou 'YYYY-MM' em (ano, mês)."""
	txt = str(ref_str or "").strip()
	m_br = re.fullmatch(r"(\d{1,2})/(\d{4})", txt)
	if m_br:
		month = int(m_br.group(1))
		year = int(m_br.group(2))
		if 1 <= month <= 12:
			return year, month
	m_iso = re.fullmatch(r"(\d{4})-(\d{1,2})(?:-\d{1,2})?", txt)
	if m_iso:
		year = int(m_iso.group(1))
		month = int(m_iso.group(2))
		if 1 <= month <= 12:
			return year, month
	return None


def parse_visdata_csv(csv_text: str) -> dict[str, dict[str, Any]]:
	"""Extrai valores numéricos agregados por código IBGE-6 do CSV oficial do VIS Data 3."""
	out: dict[str, dict[str, Any]] = {}
	reader = csv.reader(io.StringIO(csv_text))
	for row in reader:
		if not row or len(row) < 5:
			continue
		ibge6 = re.sub(r"\D", "", str(row[0] or ""))
		if len(ibge6) != 6:
			continue
		ref_raw = str(row[3] or "").strip()
		parsed_ref = parse_reference_date(ref_raw)
		if not parsed_ref:
			continue
		raw_val = str(row[4] or "").strip().replace(".", "").replace(" ", "")
		if not raw_val.isdigit():
			continue
		year, month = parsed_ref
		out[ibge6] = {
			"codigo_ibge_6": ibge6,
			"nome": str(row[1] or "").strip(),
			"uf": str(row[2] or "").strip().upper(),
			"reference_date": f"{month:02d}/{year}",
			"reference_year": year,
			"reference_month": month,
			"value": int(raw_val),
		}
	return out


def parse_ibge_municipalities_map(ibge_payload: Any) -> dict[str, str]:
	"""Mapeia código IBGE-6 -> código IBGE-7 a partir da API Localidades do IBGE."""
	if not isinstance(ibge_payload, list):
		return {}
	mapping: dict[str, str] = {}
	for item in ibge_payload:
		if not isinstance(item, dict):
			continue
		ibge7 = re.sub(r"\D", "", str(item.get("id") or ""))
		if len(ibge7) == 7:
			mapping[ibge7[:6]] = ibge7
	return mapping


def build_national_cache(
	*,
	pessoas_csv: str,
	familias_csv: str,
	ibge_payload: Any,
	fetched_at: str | None = None,
) -> dict[str, Any]:
	"""Consolida cache nacional indexado por IBGE-7 e IBGE-6 para todos os municípios."""
	pessoas_map = parse_visdata_csv(pessoas_csv)
	familias_map = parse_visdata_csv(familias_csv)
	ibge6_to_7 = parse_ibge_municipalities_map(ibge_payload)
	timestamp = fetched_at or datetime.now(timezone.utc).isoformat()

	by_ibge7: dict[str, dict[str, Any]] = {}
	by_ibge6: dict[str, str] = {}
	ref_dates: set[str] = set()
	ref_year = 0
	ref_month = 0
	total_people = 0
	total_families = 0
	with_records = 0

	for ibge6, p_row in sorted(pessoas_map.items()):
		ibge7 = ibge6_to_7.get(ibge6)
		if not ibge7:
			continue
		f_row = familias_map.get(ibge6)
		people_count = int(p_row["value"])
		families_count = int(f_row["value"]) if f_row is not None else None
		ref_date = p_row["reference_date"]
		ref_dates.add(ref_date)
		ref_year = max(ref_year, int(p_row["reference_year"]))
		ref_month = int(p_row["reference_month"])
		total_people += people_count
		if families_count is not None:
			total_families += families_count
		if people_count > 0:
			with_records += 1

		by_ibge6[ibge6] = ibge7
		by_ibge7[ibge7] = {
			"codigo_ibge": ibge7,
			"codigo_ibge_6": ibge6,
			"nome": p_row["nome"],
			"uf": p_row["uf"],
			"people_count": people_count,
			"families_count": families_count,
			"reference_date": ref_date,
			"reference_year": int(p_row["reference_year"]),
			"reference_month": int(p_row["reference_month"]),
			"source_org": SOURCE_ORG,
			"source_url": build_visdata_city_url(ibge6, VISDATA_PESSOAS_Q),
		}

	if len(ref_dates) == 1:
		ref_date_global = next(iter(ref_dates))
	else:
		ref_date_global = f"{ref_month:02d}/{ref_year}" if ref_year else ""

	return {
		"schema_version": "1.0",
		"source_org": SOURCE_ORG,
		"source_url": build_visdata_city_url("", VISDATA_PESSOAS_Q),
		"families_source_url": build_visdata_city_url("", VISDATA_FAMILIAS_Q),
		"reference_date": ref_date_global,
		"reference_year": ref_year,
		"reference_month": ref_month,
		"fetched_at": timestamp,
		"total_municipalities": len(by_ibge7),
		"municipalities_with_records": with_records,
		"total_people_brazil": total_people,
		"total_families_brazil": total_families,
		"by_ibge7": by_ibge7,
		"by_ibge6": by_ibge6,
	}


def load_or_fetch_cache(
	cache_path: Path = DEFAULT_CACHE_PATH,
	*,
	refresh: bool = False,
	text_fetcher: Callable[[str], str] = fetch_text_with_retry,
	json_fetcher: Callable[[str], Any] = fetch_json_with_retry,
) -> dict[str, Any]:
	"""Carrega cache local se íntegro ou baixa da fonte oficial VIS Data 3 + IBGE."""
	if cache_path.exists() and not refresh:
		cached = json.loads(cache_path.read_text(encoding="utf-8"))
		if isinstance(cached, dict) and len(cached.get("by_ibge7") or {}) >= 5000:
			return cached

	print("[1/3] Baixando base oficial agregada CadÚnico Pop Rua (VIS Data 3 / MDS)...")
	pessoas_csv = text_fetcher(build_visdata_csv_url(VISDATA_PESSOAS_Q))
	familias_csv = text_fetcher(build_visdata_csv_url(VISDATA_FAMILIAS_Q))
	ibge_payload = json_fetcher(IBGE_ALL_MUNICIPIOS_URL)

	cache = build_national_cache(
		pessoas_csv=pessoas_csv,
		familias_csv=familias_csv,
		ibge_payload=ibge_payload,
	)
	cache_path.parent.mkdir(parents=True, exist_ok=True)
	cache_path.write_text(
		json.dumps(cache, ensure_ascii=False, separators=(",", ":")) + "\n",
		encoding="utf-8",
	)
	print(
		f"  Cache salvo em {cache_path} ({cache['total_municipalities']} municípios, "
		f"ref={cache['reference_date']}, Brasil={cache['total_people_brazil']:,} pessoas)".replace(",", ".")
	)
	return cache


def _is_verified_local_census(
	ibge7: str,
	existing: dict[str, Any] | None,
) -> bool:
	"""Detecta censo municipal presencial verificado (ex.: Campinas FEAC 2024)."""
	if ibge7 == CAMPINAS_IBGE:
		return True
	if not isinstance(existing, dict):
		return False
	if existing.get("verification_status") != "verified":
		return False
	if existing.get("official") is None:
		return False
	src = str(existing.get("source_org") or "").lower()
	return "cadunico" not in src and "cadúnico" not in src and "vis data" not in src


def build_population_pop_rua(
	existing_pop_rua: dict[str, Any] | None,
	ibge7: str,
	cache_entry: dict[str, Any] | None,
) -> dict[str, Any]:
	"""Monta `metadata.population_pop_rua` preservando censo local verificado (Campinas)."""
	if _is_verified_local_census(ibge7, existing_pop_rua):
		preserved = dict(existing_pop_rua or {})
		if ibge7 == CAMPINAS_IBGE and preserved.get("official") is None:
			preserved["official"] = 1557
			preserved["reference_year"] = 2024
			preserved["source_org"] = "Fundação FEAC — Censo Pop Rua Campinas 2024"
			preserved["verification_status"] = "verified"
			preserved["ngo_estimate"] = 3000
		if cache_entry and cache_entry.get("people_count") is not None:
			preserved["cadunico_count"] = int(cache_entry["people_count"])
			if cache_entry.get("families_count") is not None:
				preserved["cadunico_families"] = int(cache_entry["families_count"])
			preserved["cadunico_reference"] = cache_entry["reference_date"]
			preserved["cadunico_reference_year"] = int(cache_entry["reference_year"])
			preserved["cadunico_reference_month"] = int(cache_entry["reference_month"])
			preserved["cadunico_source_org"] = cache_entry["source_org"]
			preserved["cadunico_source_url"] = cache_entry["source_url"]
		return preserved

	if cache_entry and cache_entry.get("people_count") is not None:
		count = int(cache_entry["people_count"])
		payload: dict[str, Any] = {
			"official": count,
			"reference_year": int(cache_entry["reference_year"]),
			"reference_month": int(cache_entry["reference_month"]),
			"reference_date": cache_entry["reference_date"],
			"source_org": cache_entry["source_org"],
			"source_url": cache_entry["source_url"],
			"verification_status": "verified",
			"cadunico_count": count,
			"cadunico_reference": cache_entry["reference_date"],
			"cadunico_reference_year": int(cache_entry["reference_year"]),
			"cadunico_reference_month": int(cache_entry["reference_month"]),
			"cadunico_source_org": cache_entry["source_org"],
			"cadunico_source_url": cache_entry["source_url"],
		}
		if cache_entry.get("families_count") is not None:
			payload["cadunico_families"] = int(cache_entry["families_count"])
		return payload

	return dict(existing_pop_rua) if isinstance(existing_pop_rua, dict) else {
		"official": None,
		"reference_year": 2026,
		"source_org": "Sem registro oficial disponível",
		"verification_status": "pending_primary_source",
	}


def _upsert_official_source(
	official_sources: list[dict[str, Any]],
	cache_entry: dict[str, Any] | None,
) -> list[dict[str, Any]]:
	"""Registra a fonte oficial CadÚnico/VIS Data 3 em `official_sources` sem duplicar."""
	if not cache_entry:
		return official_sources
	filtered = [
		src
		for src in official_sources
		if isinstance(src, dict) and src.get("id") != "cadunico_pop_rua"
	]
	filtered.append(
		{
			"id": "cadunico_pop_rua",
			"source_org": cache_entry["source_org"],
			"source_url": cache_entry["source_url"],
			"verification_status": "verified",
		}
	)
	return filtered


def to_compact_catalog_entry_with_pop_rua(pkg: dict[str, Any]) -> dict[str, Any]:
	"""Constrói entrada compacta do catálogo preservando v2.2 e adicionando campos Pop Rua."""
	entry = to_compact_catalog_entry_v22(pkg)
	meta = pkg["metadata"]
	pop_rua = meta.get("population_pop_rua") or {}
	ibge7 = meta.get("codigo_ibge")

	if pop_rua.get("cadunico_count") is not None:
		entry["pop_rua"] = int(pop_rua["cadunico_count"])
		if pop_rua.get("cadunico_families") is not None:
			entry["pop_rua_fam"] = int(pop_rua["cadunico_families"])
		if pop_rua.get("cadunico_reference"):
			entry["pop_rua_ref"] = str(pop_rua["cadunico_reference"])
		entry["pop_rua_fonte"] = "CadÚnico/MDS"

	if _is_verified_local_census(str(ibge7), pop_rua) and pop_rua.get("official") is not None:
		entry["pop_rua_local"] = int(pop_rua["official"])
		if pop_rua.get("reference_year") is not None:
			entry["pop_rua_local_ano"] = int(pop_rua["reference_year"])
		if ibge7 == CAMPINAS_IBGE:
			entry["pop_rua_local_fonte"] = "FEAC 2024"
		if pop_rua.get("ngo_estimate") is not None:
			entry["pop_rua_ong"] = int(pop_rua["ngo_estimate"])

	return entry


def enrich_pop_rua(
	*,
	build_cities_dir: Path = DEFAULT_BUILD_CITIES_DIR,
	public_cities_dir: Path = DEFAULT_PUBLIC_CITIES_DIR,
	catalog_path: Path = DEFAULT_CATALOG_PATH,
	cache_path: Path = DEFAULT_CACHE_PATH,
	campinas_metadata_path: Path | None = DEFAULT_CAMPINAS_METADATA_PATH,
	refresh: bool = False,
	text_fetcher: Callable[[str], str] = fetch_text_with_retry,
	json_fetcher: Callable[[str], Any] = fetch_json_with_retry,
) -> dict[str, Any]:
	"""Aplica o cache nacional CadÚnico Pop Rua nos pacotes municipais e catálogo."""
	pkg_files = sorted(build_cities_dir.glob("*.json"))
	if not pkg_files:
		raise SystemExit(f"Nenhum pacote municipal encontrado em {build_cities_dir}")

	cache = load_or_fetch_cache(
		cache_path,
		refresh=refresh,
		text_fetcher=text_fetcher,
		json_fetcher=json_fetcher,
	)
	by_ibge7: dict[str, dict[str, Any]] = cache.get("by_ibge7") or {}
	by_ibge6_index: dict[str, str] = cache.get("by_ibge6") or {}

	print(f"[2/3] Atualizando {len(pkg_files)} pacotes municipais com dados oficiais CadÚnico...")
	compact_entries: list[dict[str, Any]] = []
	covered = 0
	wave2_people_sum = 0
	wave2_families_sum = 0
	ranking: list[tuple[int, str, str, str]] = []

	for path in pkg_files:
		pkg = json.loads(path.read_text(encoding="utf-8"))
		meta = pkg["metadata"]
		summary = pkg["summary"]
		ib7 = str(meta["codigo_ibge"])
		ib6 = str(meta["codigo_ibge_6"])

		cache_entry = by_ibge7.get(ib7)
		if cache_entry is None and ib6 in by_ibge6_index:
			cache_entry = by_ibge7.get(by_ibge6_index[ib6])

		pop_rua = build_population_pop_rua(meta.get("population_pop_rua"), ib7, cache_entry)
		meta["population_pop_rua"] = pop_rua
		meta["official_sources"] = _upsert_official_source(
			list(meta.get("official_sources") or []),
			cache_entry,
		)
		meta["schema_version"] = meta.get("schema_version") or SCHEMA_VERSION
		pkg["schema_version"] = pkg.get("schema_version") or SCHEMA_VERSION

		sources_status = summary.setdefault("sources_status", {})
		if cache_entry:
			sources_status["cadunico_pop_rua"] = {
				"ok": True,
				"reference_date": cache_entry["reference_date"],
				"people_count": int(cache_entry["people_count"]),
				"source_url": cache_entry["source_url"],
			}
			covered += 1
			cnt = int(cache_entry["people_count"])
			wave2_people_sum += cnt
			if cache_entry.get("families_count") is not None:
				wave2_families_sum += int(cache_entry["families_count"])
			ranking.append((cnt, ib7, str(meta["nome"]), str(meta["uf"])))
		else:
			sources_status["cadunico_pop_rua"] = {
				"ok": False,
				"source_url": cache.get("source_url") or VISDATA_BASE_URL,
				"error": "Município ausente na competência do cache CadÚnico",
			}

		serialized = json.dumps(pkg, ensure_ascii=False, separators=(",", ":")) + "\n"
		path.write_text(serialized, encoding="utf-8")
		if ib7 in WAVE1_BY_IBGE:
			public_cities_dir.mkdir(parents=True, exist_ok=True)
			(public_cities_dir / f"{ib7}.json").write_text(serialized, encoding="utf-8")

		if ib7 == CAMPINAS_IBGE and campinas_metadata_path and campinas_metadata_path.exists():
			camp_meta = json.loads(campinas_metadata_path.read_text(encoding="utf-8"))
			camp_meta["population_pop_rua"] = pop_rua
			camp_meta["official_sources"] = _upsert_official_source(
				list(camp_meta.get("official_sources") or []),
				cache_entry,
			)
			campinas_metadata_path.write_text(
				json.dumps(camp_meta, ensure_ascii=False, indent="\t") + "\n",
				encoding="utf-8",
			)

		compact_entries.append(to_compact_catalog_entry_with_pop_rua(pkg))

	catalog_payload = build_catalog_payload(compact_entries)
	catalog_payload["schema_version"] = SCHEMA_VERSION
	catalog_path.parent.mkdir(parents=True, exist_ok=True)
	catalog_path.write_text(
		json.dumps(catalog_payload, ensure_ascii=False, separators=(",", ":")) + "\n",
		encoding="utf-8",
	)

	ranking.sort(reverse=True)
	print(
		f"[3/3] Enriquecimento Pop Rua concluído: {covered}/{len(pkg_files)} cidades "
		f"(ref={cache.get('reference_date')}), soma Onda 2={wave2_people_sum:,} pessoas".replace(",", ".")
	)
	return {
		"total": len(pkg_files),
		"covered": covered,
		"reference_date": cache.get("reference_date"),
		"wave2_people_sum": wave2_people_sum,
		"wave2_families_sum": wave2_families_sum,
		"cache_total_municipalities": cache.get("total_municipalities"),
		"cache_total_people_brazil": cache.get("total_people_brazil"),
		"top10": ranking[:10],
		"catalog": catalog_payload,
	}


def main() -> int:
	parser = argparse.ArgumentParser(
		description="Enriquece pacotes municipais com a População em Situação de Rua no CadÚnico (VIS Data 3 / MDS)."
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
		"--cache",
		default=str(DEFAULT_CACHE_PATH),
		help="Caminho do cache nacional bruto (padrão: data_build/pop_rua_cadunico_cache.json)",
	)
	parser.add_argument(
		"--refresh",
		action="store_true",
		help="Força novo download da base oficial VIS Data 3 / MDS",
	)
	args = parser.parse_args()

	enrich_pop_rua(
		build_cities_dir=Path(args.build_dir),
		public_cities_dir=Path(args.public_dir),
		catalog_path=Path(args.catalog),
		cache_path=Path(args.cache),
		refresh=args.refresh,
	)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())
