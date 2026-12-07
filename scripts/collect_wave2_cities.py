#!/usr/bin/env python3
"""
collect_wave2_cities.py — Coletor escalável da Onda 2 (~229 municípios, 27 UFs) do Caminhos Brasil.

Seleção determinística (união por codigo_ibge de 7 dígitos):
  1. Os 15 municípios da Onda 1 (WAVE1_CITIES, preservando Campinas piloto Nível 3)
  2. Todas as 27 capitais brasileiras
  3. Todos os municípios com Centro POP no Censo SUAS 2024

Contrato v2.1:
  - Inclui media (capa / mini-mapa), territorial_profile (porte IBGE + descrição curta),
    work_and_income (OSCs de trabalho/economia solidária + canais públicos) e
    public_policies (marco nacional + rede SUAS/SUS + governança local).
  - Gera:
    - data_build/cities/<ibge7>.json         (pacotes completos para envio ao Cloudflare R2)
    - public/data/cities/<ibge7>.json        (cópia dos 15 da Onda 1 para fallback offline local)
    - src/data/cities/cities-catalog.json    (catálogo nacional compacto v2.1 para o bundle)

Uso:
  python3 scripts/collect_wave2_cities.py --resume --workers 6
  python3 scripts/collect_wave2_cities.py --retry-failed --workers 4
"""

from __future__ import annotations

import argparse
import concurrent.futures
import csv
import json
import re
import statistics
import sys
import threading
import time
import unicodedata
import urllib.error
import urllib.parse
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable

HERE = Path(__file__).resolve().parent
PROJECT_ROOT = HERE.parent
if str(HERE) not in sys.path:
	sys.path.insert(0, str(HERE))

from collect_city_snapshot import (  # noqa: E402
	CNES_TIPOS_PADRAO,
	compute_sha256,
	fetch_json,
	normalize_cnes_estabelecimento,
	normalize_ibge6,
	validate_ibge7,
)
from collect_wave1_cities import (  # noqa: E402
	CAMPINAS_METADATA_PATH,
	SOCIAL_OSC_KEYWORDS,
	SUAS_DATASETS,
	SUAS_RAW_BASE,
	WAVE1_CITIES,
	ensure_suas_csvs,
	index_suas_by_ibge6,
	normalize_suas_row,
)

SCHEMA_VERSION = "2.1"
DEFAULT_BUILD_CITIES_DIR = PROJECT_ROOT / "data_build" / "cities"
DEFAULT_PUBLIC_CITIES_DIR = PROJECT_ROOT / "public" / "data" / "cities"
DEFAULT_CATALOG_PATH = PROJECT_ROOT / "src" / "data" / "cities" / "cities-catalog.json"
DEFAULT_SUAS_CACHE_DIR = Path.home() / ".cache" / "caminhos_brasil" / "censo_suas_2024"

IBGE_ALL_MUNICIPIOS_URL = "https://servicodados.ibge.gov.br/api/v1/localidades/municipios"
IBGE_ALL_POP_2022_URL = (
	"https://servicodados.ibge.gov.br/api/v3/agregados/9514/periodos/2022/"
	"variaveis/93?localidades=N6[all]"
)

IPEA_SEMAPHORE = threading.Semaphore(2)

WORK_INCOME_OSC_KEYWORDS = (
	"trabalho",
	"renda",
	"recicla",
	"catador",
	"cooperativa",
	"economia",
	"capacita",
	"profiss",
	"oficina",
	"emprego",
	"artesan",
	"produtiv",
)

BRAZIL_CAPITALS: tuple[dict[str, Any], ...] = (
	{"codigo_ibge": "1100205", "nome": "Porto Velho", "uf": "RO", "regiao": "Norte", "coords_centro": [-8.7612, -63.9039]},
	{"codigo_ibge": "1200401", "nome": "Rio Branco", "uf": "AC", "regiao": "Norte", "coords_centro": [-9.9754, -67.8249]},
	{"codigo_ibge": "1302603", "nome": "Manaus", "uf": "AM", "regiao": "Norte", "coords_centro": [-3.1190, -60.0217]},
	{"codigo_ibge": "1400100", "nome": "Boa Vista", "uf": "RR", "regiao": "Norte", "coords_centro": [2.8235, -60.6758]},
	{"codigo_ibge": "1501402", "nome": "Belém", "uf": "PA", "regiao": "Norte", "coords_centro": [-1.4558, -48.4902]},
	{"codigo_ibge": "1600303", "nome": "Macapá", "uf": "AP", "regiao": "Norte", "coords_centro": [0.0349, -51.0694]},
	{"codigo_ibge": "1721000", "nome": "Palmas", "uf": "TO", "regiao": "Norte", "coords_centro": [-10.1840, -48.3336]},
	{"codigo_ibge": "2111300", "nome": "São Luís", "uf": "MA", "regiao": "Nordeste", "coords_centro": [-2.5307, -44.3068]},
	{"codigo_ibge": "2211001", "nome": "Teresina", "uf": "PI", "regiao": "Nordeste", "coords_centro": [-5.0892, -42.8019]},
	{"codigo_ibge": "2304400", "nome": "Fortaleza", "uf": "CE", "regiao": "Nordeste", "coords_centro": [-3.7319, -38.5267]},
	{"codigo_ibge": "2408102", "nome": "Natal", "uf": "RN", "regiao": "Nordeste", "coords_centro": [-5.7945, -35.2110]},
	{"codigo_ibge": "2507507", "nome": "João Pessoa", "uf": "PB", "regiao": "Nordeste", "coords_centro": [-7.1195, -34.8450]},
	{"codigo_ibge": "2611606", "nome": "Recife", "uf": "PE", "regiao": "Nordeste", "coords_centro": [-8.0476, -34.8770]},
	{"codigo_ibge": "2704302", "nome": "Maceió", "uf": "AL", "regiao": "Nordeste", "coords_centro": [-9.6658, -35.7353]},
	{"codigo_ibge": "2800308", "nome": "Aracaju", "uf": "SE", "regiao": "Nordeste", "coords_centro": [-10.9472, -37.0731]},
	{"codigo_ibge": "2927408", "nome": "Salvador", "uf": "BA", "regiao": "Nordeste", "coords_centro": [-12.9714, -38.5014]},
	{"codigo_ibge": "3106200", "nome": "Belo Horizonte", "uf": "MG", "regiao": "Sudeste", "coords_centro": [-19.9167, -43.9345]},
	{"codigo_ibge": "3205309", "nome": "Vitória", "uf": "ES", "regiao": "Sudeste", "coords_centro": [-20.3155, -40.3128]},
	{"codigo_ibge": "3304557", "nome": "Rio de Janeiro", "uf": "RJ", "regiao": "Sudeste", "coords_centro": [-22.9068, -43.1729]},
	{"codigo_ibge": "3550308", "nome": "São Paulo", "uf": "SP", "regiao": "Sudeste", "coords_centro": [-23.5505, -46.6333]},
	{"codigo_ibge": "4106902", "nome": "Curitiba", "uf": "PR", "regiao": "Sul", "coords_centro": [-25.4284, -49.2733]},
	{"codigo_ibge": "4205407", "nome": "Florianópolis", "uf": "SC", "regiao": "Sul", "coords_centro": [-27.5954, -48.5480]},
	{"codigo_ibge": "4314902", "nome": "Porto Alegre", "uf": "RS", "regiao": "Sul", "coords_centro": [-30.0346, -51.2177]},
	{"codigo_ibge": "5002704", "nome": "Campo Grande", "uf": "MS", "regiao": "Centro-Oeste", "coords_centro": [-20.4697, -54.6201]},
	{"codigo_ibge": "5103403", "nome": "Cuiabá", "uf": "MT", "regiao": "Centro-Oeste", "coords_centro": [-15.6014, -56.0979]},
	{"codigo_ibge": "5208707", "nome": "Goiânia", "uf": "GO", "regiao": "Centro-Oeste", "coords_centro": [-16.6869, -49.2648]},
	{"codigo_ibge": "5300108", "nome": "Brasília", "uf": "DF", "regiao": "Centro-Oeste", "coords_centro": [-15.7939, -47.8828]},
)

BRAZIL_CAPITALS_BY_IBGE: dict[str, dict[str, Any]] = {
	c["codigo_ibge"]: c for c in BRAZIL_CAPITALS
}
BRAZIL_CAPITALS_BY_UF: dict[str, dict[str, Any]] = {
	c["uf"]: c for c in BRAZIL_CAPITALS
}
WAVE1_BY_IBGE: dict[str, dict[str, Any]] = {
	c["codigo_ibge"]: c for c in WAVE1_CITIES
}


def slugify_city(nome: str, uf: str) -> str:
	"""Gera slug canônico ASCII sem colisão no formato `<nome-slug>-<uf>`."""
	base = unicodedata.normalize("NFKD", f"{nome} {uf}".strip())
	ascii_text = base.encode("ascii", "ignore").decode("ascii").lower()
	slug = re.sub(r"[^a-z0-9]+", "-", ascii_text).strip("-")
	return slug


def is_valid_brazil_coord(lat: Any, lon: Any) -> bool:
	try:
		lat_f = float(lat)
		lon_f = float(lon)
	except (TypeError, ValueError):
		return False
	return -34.5 <= lat_f <= 6.0 and -74.5 <= lon_f <= -34.0


def classify_ibge_porte(pop22: int | None) -> str:
	"""Classifica o porte populacional oficial PNAS/IBGE."""
	if pop22 is None or pop22 <= 0:
		return "Porte não informado"
	if pop22 >= 900_000:
		return "Metrópole"
	if pop22 >= 100_000:
		return "Grande Porte"
	if pop22 >= 50_000:
		return "Médio Porte"
	if pop22 >= 20_000:
		return "Pequeno Porte II"
	return "Pequeno Porte I"


def build_territorial_profile(
	nome: str,
	uf: str,
	regiao: str,
	pop22: int | None,
	counts: dict[str, Any],
) -> dict[str, Any]:
	"""Gera perfil territorial curto e objetivo baseado apenas nos números reais da cidade."""
	porte = classify_ibge_porte(pop22)
	pop_txt = f" com {pop22:,} hab. (IBGE 2022)".replace(",", ".") if pop22 else ""
	suas_txt = (
		f"{int(counts.get('centro_pop', 0))} Centro(s) POP, "
		f"{int(counts.get('cras', 0))} CRAS e "
		f"{int(counts.get('acolhimento', 0))} acolhimento adulto"
	)
	sus_txt = f"{int(counts.get('cnes_total', 0))} unidades SUS (CAPS/UBS/UPA)"
	short_description = (
		f"{nome}/{uf} ({porte}, {regiao}){pop_txt}. "
		f"Rede mapeada com {suas_txt} e {sus_txt}."
	)
	return {
		"porte_ibge": porte,
		"short_description": short_description,
		"local_summary": None,
	}


def build_work_and_income_profile(
	codigo_ibge: str,
	counts: dict[str, Any],
) -> dict[str, Any]:
	"""Monta retrato padronizado de trabalho, geração de renda e economia solidária."""
	is_campinas = codigo_ibge == "3509502"
	return {
		"national_channels": [
			"SINE / Emprega Brasil (intermediação gratuita)",
			"Acessuas Trabalho via CRAS/Centro POP",
			"CadÚnico para isenção e qualificação (Pronatec/IFs)",
		],
		"work_oscs_mapped": int(counts.get("oscs_work_income", 0)),
		"local_programs_status": "verified" if is_campinas else "pending_local_validation",
		"local_highlights": (
			["CPAT Campinas e cursos públicos gratuitos na rede municipal"]
			if is_campinas
			else []
		),
	}


def build_public_policies_profile(
	codigo_ibge: str,
	counts: dict[str, Any],
) -> dict[str, Any]:
	"""Monta checklist objetivo de políticas públicas para a população em situação de rua."""
	is_campinas = codigo_ibge == "3509502"
	return {
		"national_framework": [
			"Decreto 7.053/2009 (PNPR)",
			"ADPF 976/STF (sem remoção forçada)",
			"Lei 14.489/2022 (anti-arquitetura hostil)",
			"CadÚnico sem endereço fixo",
		],
		"municipal_indicators": {
			"has_centro_pop": int(counts.get("centro_pop", 0)) > 0,
			"has_acolhimento_adulto": int(counts.get("acolhimento", 0)) > 0,
			"has_caps": int(counts.get("caps", 0)) > 0,
			"cras_count": int(counts.get("cras", 0)),
			"creas_count": int(counts.get("creas", 0)),
		},
		"local_governance": {
			"comite_intersetorial": "verified" if is_campinas else "pending_local_validation",
			"plano_municipal_pop_rua": "pending_local_validation",
			"consultorio_na_rua": "verified" if is_campinas else "pending_local_validation",
		},
	}


def build_city_media(codigo_ibge: str) -> dict[str, Any]:
	"""Define mídia visual validada (Nível 1 usa mini-mapa territorial se não houver foto curada)."""
	return {
		"cover_image_url": "/images/campinas-cover.jpg" if codigo_ibge == "3509502" else None,
	}


def normalize_mapa_osc_categorized(
	raw: dict[str, Any],
	codigo_ibge: str,
	source_url: str,
	fetched_at: str,
) -> dict[str, Any] | None:
	"""Classifica OSCs do Mapa das OSCs (IPEA) entre Trabalho/Renda e Assistência Social."""
	name = str(
		raw.get("tx_nome_fantasia_osc") or raw.get("tx_razao_social_osc") or ""
	).strip()
	if not name:
		return None
	lower = name.lower()
	is_work = any(kw in lower for kw in WORK_INCOME_OSC_KEYWORDS)
	is_social = any(kw in lower for kw in SOCIAL_OSC_KEYWORDS)
	if not (is_work or is_social):
		return None

	osc_id = raw.get("id_osc")
	lat = raw.get("geo_lat")
	lng = raw.get("geo_lng")
	if osc_id is None or lat is None or lng is None:
		return None
	try:
		lat_f = round(float(lat), 6)
		lng_f = round(float(lng), 6)
	except (TypeError, ValueError):
		return None
	if not is_valid_brazil_coord(lat_f, lng_f):
		return None

	if is_work:
		svc_type = "TRABALHO"
		category = "Trabalho, Renda e Economia Solidária (Mapa das OSCs IPEA)"
		osc_focus = "work_income"
	else:
		svc_type = "ASSISTENCIA"
		category = "OSC / Terceiro Setor (Mapa das OSCs IPEA)"
		osc_focus = "social"

	return {
		"id": f"ipea-osc-{codigo_ibge}-{osc_id}",
		"codigo_ibge": codigo_ibge,
		"osc_id": osc_id,
		"osc_focus": osc_focus,
		"name": name,
		"type": svc_type,
		"category": category,
		"coords": [lat_f, lng_f],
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


def fetch_json_with_retry(
	url: str,
	timeout: int = 25,
	retries: int = 3,
	base_delay: float = 0.8,
) -> Any:
	"""Busca JSON com retry e backoff exponencial para mitigar timeouts transitórios."""
	last_exc: Exception | None = None
	for attempt in range(retries):
		try:
			return fetch_json(url, timeout=timeout)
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


def _parse_ibge_localidade_item(raw: dict[str, Any]) -> dict[str, Any] | None:
	raw_id = raw.get("id")
	if not raw_id:
		return None
	try:
		ibge7 = validate_ibge7(str(raw_id))
	except ValueError:
		return None
	uf_info = (
		((raw.get("microrregiao") or {}).get("mesorregiao") or {}).get("UF")
		or ((raw.get("regiao-imediata") or {}).get("regiao-intermediaria") or {}).get("UF")
		or {}
	)
	uf = str(uf_info.get("sigla") or "").strip().upper()
	regiao = str((uf_info.get("regiao") or {}).get("nome") or "").strip()
	nome = str(raw.get("nome") or "").strip()
	if not nome or not uf:
		return None
	return {
		"codigo_ibge": ibge7,
		"codigo_ibge_6": normalize_ibge6(ibge7),
		"nome": nome,
		"uf": uf,
		"regiao": regiao,
	}


def fetch_all_ibge_municipalities(
	fetcher: Callable[[str], Any] = fetch_json_with_retry,
) -> dict[str, dict[str, Any]]:
	"""Baixa a lista completa dos 5.570 municípios do IBGE e indexa por IBGE-6."""
	raw_list = fetcher(IBGE_ALL_MUNICIPIOS_URL)
	by_ibge6: dict[str, dict[str, Any]] = {}
	if not isinstance(raw_list, list):
		return by_ibge6
	for raw in raw_list:
		if not isinstance(raw, dict):
			continue
		parsed = _parse_ibge_localidade_item(raw)
		if parsed:
			by_ibge6[parsed["codigo_ibge_6"]] = parsed
	return by_ibge6


def fetch_all_ibge_pop_2022(
	fetcher: Callable[[str], Any] = fetch_json_with_retry,
) -> dict[str, int]:
	"""Baixa população do Censo 2022 (SIDRA 9514) para todos os municípios em lote."""
	pop_map: dict[str, int] = {}
	try:
		raw = fetcher(IBGE_ALL_POP_2022_URL)
	except Exception:  # noqa: BLE001
		return pop_map
	if not isinstance(raw, list) or not raw:
		return pop_map
	resultados = raw[0].get("resultados", [])
	if not resultados:
		return pop_map
	for item in resultados[0].get("series", []):
		loc_id = str((item.get("localidade") or {}).get("id") or "")
		pop_str = str((item.get("serie") or {}).get("2022") or "").strip()
		if len(loc_id) == 7 and pop_str.isdigit():
			pop_map[loc_id] = int(pop_str)
	return pop_map


def extract_centro_pop_ibge6(centro_pop_csv: Path) -> set[str]:
	"""Extrai todos os códigos IBGE-6 presentes no arquivo de Centro POP do Censo SUAS 2024."""
	ibge6_set: set[str] = set()
	with centro_pop_csv.open("r", encoding="latin-1", newline="") as f:
		reader = csv.DictReader(f, delimiter=";")
		for row in reader:
			ib6 = re.sub(r"\D", "", str(row.get("IBGE") or ""))[:6]
			if len(ib6) == 6:
				ibge6_set.add(ib6)
	return ibge6_set


def select_wave2_targets(
	ibge_by_6: dict[str, dict[str, Any]],
	centro_pop_ibge6: set[str],
	*,
	wave1_cities: tuple[dict[str, Any], ...] = WAVE1_CITIES,
	capitals: tuple[dict[str, Any], ...] = BRAZIL_CAPITALS,
) -> list[dict[str, Any]]:
	"""Constrói a lista determinística da Onda 2: Onda 1 + 27 capitais + municípios com Centro POP."""
	targets: dict[str, dict[str, Any]] = {}

	def _upsert(
		ibge7: str,
		nome: str,
		uf: str,
		regiao: str,
		*,
		wave: int,
		status: str,
		maturity_tier: int,
		is_capital: bool,
		coords_centro: list[float] | None = None,
	) -> None:
		existing = targets.get(ibge7)
		if existing:
			existing["wave"] = min(existing["wave"], wave)
			existing["is_capital"] = existing["is_capital"] or is_capital
			if status == "pilot_active":
				existing["status"] = "pilot_active"
				existing["maturity_tier"] = 3
			if coords_centro and not existing.get("coords_centro"):
				existing["coords_centro"] = list(coords_centro)
			return
		targets[ibge7] = {
			"codigo_ibge": ibge7,
			"codigo_ibge_6": normalize_ibge6(ibge7),
			"nome": nome,
			"uf": uf,
			"regiao": regiao,
			"slug": slugify_city(nome, uf),
			"wave": wave,
			"status": status,
			"maturity_tier": maturity_tier,
			"is_capital": is_capital,
			"coords_centro": list(coords_centro) if coords_centro else None,
		}

	# 1. Onda 1 (preserva coords_centro e Campinas como Piloto Nível 3)
	for city in wave1_cities:
		ib7 = validate_ibge7(city["codigo_ibge"])
		ib6 = normalize_ibge6(ib7)
		meta = ibge_by_6.get(ib6) or {}
		is_pilot = ib7 == "3509502" or city.get("status") == "pilot_active"
		_upsert(
			ib7,
			meta.get("nome") or city["nome"],
			meta.get("uf") or city["uf"],
			meta.get("regiao") or city["regiao"],
			wave=1,
			status="pilot_active" if is_pilot else "candidate",
			maturity_tier=3 if is_pilot else 1,
			is_capital=ib7 in BRAZIL_CAPITALS_BY_IBGE,
			coords_centro=city["coords_centro"],
		)

	# 2. Todas as 27 capitais
	for cap in capitals:
		ib7 = cap["codigo_ibge"]
		ib6 = normalize_ibge6(ib7)
		meta = ibge_by_6.get(ib6) or {}
		_upsert(
			ib7,
			meta.get("nome") or cap["nome"],
			meta.get("uf") or cap["uf"],
			meta.get("regiao") or cap["regiao"],
			wave=2,
			status="candidate",
			maturity_tier=1,
			is_capital=True,
			coords_centro=cap["coords_centro"],
		)

	# 3. Todos os municípios com Centro POP no Censo SUAS 2024
	for ib6 in sorted(centro_pop_ibge6):
		meta = ibge_by_6.get(ib6)
		if not meta:
			continue
		ib7 = meta["codigo_ibge"]
		_upsert(
			ib7,
			meta["nome"],
			meta["uf"],
			meta["regiao"],
			wave=2,
			status="candidate",
			maturity_tier=1,
			is_capital=ib7 in BRAZIL_CAPITALS_BY_IBGE,
			coords_centro=None,
		)

	return list(targets.values())


def derive_city_center(
	codigo_ibge: str,
	cnes_services: list[dict[str, Any]],
	osc_services: list[dict[str, Any]],
	suas_rows: dict[str, list[dict[str, Any]]],
	uf: str,
) -> list[float]:
	"""Deriva centro geográfico confiável: Wave 1 -> mediana CNES -> mediana IPEA -> SUAS limpo -> capital UF."""
	if codigo_ibge in WAVE1_BY_IBGE:
		return list(WAVE1_BY_IBGE[codigo_ibge]["coords_centro"])

	def _median_from_services(items: list[dict[str, Any]]) -> list[float] | None:
		lats: list[float] = []
		lons: list[float] = []
		for svc in items:
			coords = svc.get("coords")
			if isinstance(coords, list) and len(coords) == 2:
				if is_valid_brazil_coord(coords[0], coords[1]):
					lats.append(float(coords[0]))
					lons.append(float(coords[1]))
		if not lats:
			return None
		return [round(statistics.median(lats), 4), round(statistics.median(lons), 4)]

	cnes_center = _median_from_services(cnes_services)
	if cnes_center:
		return cnes_center

	osc_center = _median_from_services(osc_services)
	if osc_center:
		return osc_center

	suas_lats: list[float] = []
	suas_lons: list[float] = []
	for rows in suas_rows.values():
		for row in rows:
			raw_lat = str(
				(row.get("Latitude") if "Latitude" in row else row.get("latitude")) or ""
			).strip().replace(",", ".")
			raw_lon = str(
				(row.get("Longitude") if "Longitude" in row else row.get("longitude")) or ""
			).strip().replace(",", ".")
			if re.fullmatch(r"[+-]?\d+\.\d+", raw_lat) and re.fullmatch(
				r"[+-]?\d+\.\d+", raw_lon
			):
				if is_valid_brazil_coord(raw_lat, raw_lon):
					suas_lats.append(float(raw_lat))
					suas_lons.append(float(raw_lon))
	if suas_lats:
		return [
			round(statistics.median(suas_lats), 4),
			round(statistics.median(suas_lons), 4),
		]

	if codigo_ibge in BRAZIL_CAPITALS_BY_IBGE:
		return list(BRAZIL_CAPITALS_BY_IBGE[codigo_ibge]["coords_centro"])
	if uf in BRAZIL_CAPITALS_BY_UF:
		return list(BRAZIL_CAPITALS_BY_UF[uf]["coords_centro"])
	return [-15.7939, -47.8828]


def _build_default_official_sources(
	codigo_ibge: str,
	codigo_ibge_6: str,
) -> list[dict[str, str]]:
	return [
		{
			"id": "ibge_localidades",
			"source_org": "IBGE Localidades",
			"source_url": f"https://servicodados.ibge.gov.br/api/v1/localidades/municipios/{codigo_ibge}",
			"verification_status": "verified",
		},
		{
			"id": "sagicad_mds",
			"source_org": "MDS / Sagicad — Censo SUAS 2024",
			"source_url": "https://github.com/Sagicad-MDS/censo-suas-2024",
			"verification_status": "verified",
		},
		{
			"id": "cnes_sus",
			"source_org": "Ministério da Saúde / DEMAS — CNES",
			"source_url": f"https://apidadosabertos.saude.gov.br/cnes/estabelecimentos?codigo_municipio={codigo_ibge_6}",
			"verification_status": "verified",
		},
		{
			"id": "mapa_oscs_ipea",
			"source_org": "IPEA — Mapa das OSCs",
			"source_url": f"https://mapaosc.ipea.gov.br/api/api/geo/oscs/municipio/{codigo_ibge}",
			"verification_status": "verified",
		},
	]


def to_compact_catalog_entry(
	city_meta: dict[str, Any],
	counts: dict[str, Any],
	raw_sha: str,
	generated_at: str,
) -> dict[str, Any]:
	"""Gera entrada ultra-compacta para src/data/cities/cities-catalog.json."""
	pop22 = (city_meta.get("population_general") or {}).get("total")
	porte = (city_meta.get("territorial_profile") or {}).get(
		"porte_ibge"
	) or classify_ibge_porte(pop22)
	cover_url = (city_meta.get("media") or {}).get("cover_image_url")
	entry: dict[str, Any] = {
		"ibge": city_meta["codigo_ibge"],
		"slug": city_meta["slug"],
		"nome": city_meta["nome"],
		"uf": city_meta["uf"],
		"regiao": city_meta["regiao"],
		"coords": city_meta["coords_centro"],
		"pop22": pop22,
		"porte": porte,
		"status": city_meta["status"],
		"tier": city_meta.get("maturity_tier", 1),
		"wave": city_meta.get("wave", 2),
		"capital": bool(city_meta.get("is_capital", False)),
		"counts": {
			"total": counts.get("total_services", 0),
			"total_all": counts.get("total_services_and_oscs", 0),
			"cp": counts.get("centro_pop", 0),
			"cras": counts.get("cras", 0),
			"creas": counts.get("creas", 0),
			"acolh": counts.get("acolhimento", 0),
			"cnes": counts.get("cnes_total", 0),
			"caps": counts.get("caps", 0),
			"ubs": counts.get("ubs", 0),
			"upa": counts.get("upa", 0),
			"osc": counts.get("oscs_ipea", 0),
			"osc_map": counts.get("oscs_mapped", 0),
			"osc_work": counts.get("oscs_work_income", 0),
		},
		"sha": raw_sha[:12],
		"gen": generated_at[:10],
	}
	if cover_url:
		entry["cover"] = cover_url
	return entry


def collect_single_wave2_city(
	city_target: dict[str, Any],
	suas_rows_for_city: dict[str, list[dict[str, Any]]],
	pop_map: dict[str, int] | None = None,
	fetcher: Callable[[str], Any] = fetch_json_with_retry,
	now: str | None = None,
	max_oscs: int = 30,
) -> tuple[dict[str, Any], dict[str, Any]]:
	"""Coleta e normaliza pacote v2.1 (<ibge7>.json) + entrada compacta de catálogo."""
	codigo_ibge = validate_ibge7(city_target["codigo_ibge"])
	codigo_ibge_6 = normalize_ibge6(codigo_ibge)
	fetched_at = now or datetime.now(timezone.utc).isoformat()
	uf = city_target["uf"]
	nome = city_target["nome"]

	sources_status: dict[str, Any] = {
		"ibge_localidades": {
			"ok": True,
			"source_url": f"https://servicodados.ibge.gov.br/api/v1/localidades/municipios/{codigo_ibge}",
		}
	}

	# 1. População 2022 (lote ou fallback individual)
	sidra_url = (
		"https://servicodados.ibge.gov.br/api/v3/agregados/9514/periodos/2022/"
		f"variaveis/93?localidades=N6[{codigo_ibge}]"
	)
	pop_2022: int | None = pop_map.get(codigo_ibge) if pop_map else None
	if pop_2022 is None:
		try:
			sidra_raw = fetcher(sidra_url)
			if isinstance(sidra_raw, list) and sidra_raw:
				resultados = sidra_raw[0].get("resultados", [])
				if resultados:
					series = resultados[0].get("series", [])
					if series:
						pop_str = series[0].get("serie", {}).get("2022")
						if pop_str and str(pop_str).isdigit():
							pop_2022 = int(pop_str)
		except Exception as exc:  # noqa: BLE001
			sources_status["ibge_sidra_2022"] = {
				"ok": False,
				"source_url": sidra_url,
				"error": str(exc),
			}
	if pop_2022 is not None:
		sources_status["ibge_sidra_2022"] = {"ok": True, "source_url": sidra_url}
	elif "ibge_sidra_2022" not in sources_status:
		sources_status["ibge_sidra_2022"] = {
			"ok": False,
			"source_url": sidra_url,
			"error": "Série 2022 indisponível",
		}

	# 2. CNES / Ministério da Saúde (CAPS, UBS, UPA) primeiro para derivar centro confiável
	cnes_services: list[dict[str, Any]] = []
	cnes_counts = {"caps": 0, "ubs": 0, "upa": 0}
	for tipo, svc_type, cat in CNES_TIPOS_PADRAO:
		cnes_url = (
			"https://apidadosabertos.saude.gov.br/cnes/estabelecimentos"
			f"?codigo_municipio={codigo_ibge_6}&codigo_tipo_unidade={tipo}&limit=50"
		)
		try:
			payload = fetcher(cnes_url)
			items = payload.get("estabelecimentos", []) if isinstance(payload, dict) else []
			cnt = 0
			for raw_item in items:
				rec = normalize_cnes_estabelecimento(
					raw_item, codigo_ibge, svc_type, cat, cnes_url, fetched_at
				)
				if rec:
					cnes_services.append(rec)
					cnt += 1
			if tipo == "70":
				cnes_counts["caps"] = cnt
			elif tipo == "02":
				cnes_counts["ubs"] = cnt
			elif tipo == "73":
				cnes_counts["upa"] = cnt
			sources_status[f"cnes_tipo_{tipo}"] = {
				"ok": True,
				"records": cnt,
				"source_url": cnes_url,
			}
		except Exception as exc:  # noqa: BLE001
			sources_status[f"cnes_tipo_{tipo}"] = {
				"ok": False,
				"records": 0,
				"source_url": cnes_url,
				"error": str(exc),
			}

	# 3. IPEA — Mapa das OSCs (concorrência limitada para evitar timeout no servidor do IPEA)
	osc_url = f"https://mapaosc.ipea.gov.br/api/api/geo/oscs/municipio/{codigo_ibge}"
	work_oscs: list[dict[str, Any]] = []
	social_oscs: list[dict[str, Any]] = []
	work_cap = max_oscs // 2
	social_cap = max_oscs - work_cap
	oscs_total = 0
	try:
		with IPEA_SEMAPHORE:
			if fetcher is fetch_json_with_retry:
				osc_raw = fetch_json_with_retry(
					osc_url, timeout=20, retries=2, base_delay=1.2
				)
			else:
				osc_raw = fetcher(osc_url)
		osc_items = osc_raw if isinstance(osc_raw, list) else []
		oscs_total = len(osc_items)
		for raw_osc in osc_items:
			if len(work_oscs) >= work_cap and len(social_oscs) >= social_cap:
				break
			rec = normalize_mapa_osc_categorized(raw_osc, codigo_ibge, osc_url, fetched_at)
			if not rec:
				continue
			if rec["osc_focus"] == "work_income" and len(work_oscs) < work_cap:
				work_oscs.append(rec)
			elif rec["osc_focus"] == "social" and len(social_oscs) < social_cap:
				social_oscs.append(rec)
		sources_status["mapa_oscs_ipea"] = {
			"ok": True,
			"records": oscs_total,
			"included_in_map": len(work_oscs) + len(social_oscs),
			"work_income_in_map": len(work_oscs),
			"source_url": osc_url,
		}
	except Exception as exc:  # noqa: BLE001
		sources_status["mapa_oscs_ipea"] = {
			"ok": False,
			"records": 0,
			"source_url": osc_url,
			"error": str(exc),
		}

	osc_services = work_oscs + social_oscs

	# 4. Centro geográfico derivado antes da normalização SUAS
	coords_centro = derive_city_center(
		codigo_ibge, cnes_services, osc_services, suas_rows_for_city, uf
	)

	# 5. Censo SUAS 2024 (Centro POP, CRAS, CREAS, Acolhimento Adulto)
	suas_services: list[dict[str, Any]] = []
	suas_counts = {"centro_pop": 0, "cras": 0, "creas": 0, "acolhimento": 0}
	for ds in SUAS_DATASETS:
		key = ds["key"]
		ds_url = SUAS_RAW_BASE + urllib.parse.quote(ds["remote_path"])
		rows = suas_rows_for_city.get(key, [])
		cnt = 0
		for row in rows:
			rec = normalize_suas_row(row, ds, codigo_ibge, coords_centro, fetched_at)
			if rec:
				suas_services.append(rec)
				cnt += 1
		suas_counts[key] = cnt
		sources_status[f"suas_2024_{key}"] = {
			"ok": True,
			"records": cnt,
			"source_url": ds_url,
		}

	services = suas_services + cnes_services + osc_services

	oscs_included = len(osc_services)
	counts = {
		"total_services": len(services),
		"total_services_and_oscs": len(services) + max(0, oscs_total - oscs_included),
		"centro_pop": suas_counts["centro_pop"],
		"cras": suas_counts["cras"],
		"creas": suas_counts["creas"],
		"acolhimento": suas_counts["acolhimento"],
		"cnes_total": sum(cnes_counts.values()),
		"caps": cnes_counts["caps"],
		"ubs": cnes_counts["ubs"],
		"upa": cnes_counts["upa"],
		"oscs_ipea": oscs_total,
		"oscs_mapped": oscs_included,
		"oscs_work_income": len(work_oscs),
	}

	city_meta: dict[str, Any] = {
		"codigo_ibge": codigo_ibge,
		"codigo_ibge_6": codigo_ibge_6,
		"slug": city_target.get("slug") or slugify_city(nome, uf),
		"nome": nome,
		"uf": uf,
		"regiao": city_target["regiao"],
		"coords_centro": coords_centro,
		"status": city_target["status"],
		"maturity_tier": city_target.get("maturity_tier", 1),
		"wave": city_target.get("wave", 2),
		"is_capital": bool(city_target.get("is_capital", False)),
		"schema_version": SCHEMA_VERSION,
		"territorial_profile": build_territorial_profile(
			nome, uf, city_target["regiao"], pop_2022, counts
		),
		"work_and_income": build_work_and_income_profile(codigo_ibge, counts),
		"public_policies": build_public_policies_profile(codigo_ibge, counts),
		"media": build_city_media(codigo_ibge),
	}

	if pop_2022 is not None:
		city_meta["population_general"] = {
			"total": pop_2022,
			"reference_year": 2022,
			"source_org": "IBGE — Censo Demográfico 2022 (SIDRA 9514)",
			"source_url": sidra_url,
			"verification_status": "verified",
		}

	if codigo_ibge == "3509502" and CAMPINAS_METADATA_PATH.exists():
		camp_meta = json.loads(CAMPINAS_METADATA_PATH.read_text(encoding="utf-8"))
		city_meta["population_pop_rua"] = camp_meta.get("population_pop_rua")
		city_meta["shelter_beds"] = camp_meta.get("shelter_beds")
		city_meta["official_sources"] = camp_meta.get("official_sources", [])
	else:
		city_meta["population_pop_rua"] = {
			"official": None,
			"reference_year": 2024,
			"source_org": "Em mapeamento local (sem censo municipal exclusivo integrado)",
			"verification_status": "pending_primary_source",
		}
		city_meta["official_sources"] = _build_default_official_sources(
			codigo_ibge, codigo_ibge_6
		)

	raw_sha = compute_sha256(
		{
			"codigo_ibge": codigo_ibge,
			"counts": counts,
			"service_ids": [s["id"] for s in services],
		}
	)

	summary = {
		"codigo_ibge": codigo_ibge,
		"codigo_ibge_6": codigo_ibge_6,
		"nome": nome,
		"uf": uf,
		"population_general_2022": pop_2022,
		"generated_at": fetched_at,
		"raw_snapshot_sha256": raw_sha,
		"counts": counts,
		"sources_status": sources_status,
	}

	city_package = {
		"schema_version": SCHEMA_VERSION,
		"metadata": city_meta,
		"summary": summary,
		"services": services,
	}
	compact_entry = to_compact_catalog_entry(city_meta, counts, raw_sha, fetched_at)
	return city_package, compact_entry


def _try_reuse_cached_package(
	pkg_path: Path,
	target: dict[str, Any],
	*,
	retry_failed: bool,
) -> tuple[dict[str, Any], dict[str, Any]] | None:
	if not pkg_path.exists():
		return None
	try:
		pkg = json.loads(pkg_path.read_text(encoding="utf-8"))
	except Exception:  # noqa: BLE001
		return None

	meta = pkg.get("metadata")
	summary = pkg.get("summary")
	services = pkg.get("services")
	if not (isinstance(meta, dict) and isinstance(summary, dict) and isinstance(services, list)):
		return None
	if meta.get("codigo_ibge") != target["codigo_ibge"]:
		return None

	sources_status = summary.get("sources_status") or {}
	if retry_failed and any(
		isinstance(st, dict) and st.get("ok") is False for st in sources_status.values()
	):
		return None

	# Reclassifica OSCs de trabalho já salvas e calcula contagem v2.1 sem re-baixar
	work_osc_count = 0
	for svc in services:
		if not isinstance(svc, dict):
			continue
		if svc.get("osc_id") is not None or str(svc.get("id") or "").startswith("ipea-osc-"):
			svc_name = str(svc.get("name") or "").lower()
			if svc.get("osc_focus") == "work_income" or any(
				kw in svc_name for kw in WORK_INCOME_OSC_KEYWORDS
			):
				svc["osc_focus"] = "work_income"
				svc["type"] = "TRABALHO"
				svc["category"] = "Trabalho, Renda e Economia Solidária (Mapa das OSCs IPEA)"
				work_osc_count += 1
			else:
				svc["osc_focus"] = svc.get("osc_focus") or "social"

	counts = summary.setdefault("counts", {})
	counts["oscs_work_income"] = work_osc_count

	pop22 = summary.get("population_general_2022")
	if pop22 is None:
		pop22 = (meta.get("population_general") or {}).get("total")

	meta["slug"] = target["slug"]
	meta["wave"] = target["wave"]
	meta["maturity_tier"] = target["maturity_tier"]
	meta["is_capital"] = target["is_capital"]
	meta["status"] = target["status"]
	meta["schema_version"] = SCHEMA_VERSION
	meta["territorial_profile"] = build_territorial_profile(
		meta.get("nome") or target["nome"],
		meta.get("uf") or target["uf"],
		meta.get("regiao") or target["regiao"],
		pop22,
		counts,
	)
	meta["work_and_income"] = build_work_and_income_profile(target["codigo_ibge"], counts)
	meta["public_policies"] = build_public_policies_profile(target["codigo_ibge"], counts)
	meta["media"] = build_city_media(target["codigo_ibge"])
	pkg["schema_version"] = SCHEMA_VERSION

	raw_sha = str(summary.get("raw_snapshot_sha256") or "")
	gen_at = str(summary.get("generated_at") or datetime.now(timezone.utc).isoformat())
	return pkg, to_compact_catalog_entry(meta, counts, raw_sha, gen_at)


def sort_catalog_entries(entries: list[dict[str, Any]]) -> list[dict[str, Any]]:
	"""Ordena catálogo: piloto ativo -> capitais por população -> demais por população/serviços."""
	return sorted(
		entries,
		key=lambda e: (
			0 if e.get("status") == "pilot_active" else (1 if e.get("capital") else 2),
			-(e.get("pop22") or 0),
			-(e.get("counts", {}).get("total") or 0),
			e.get("nome") or "",
		),
	)


def build_catalog_payload(entries: list[dict[str, Any]]) -> dict[str, Any]:
	ordered = sort_catalog_entries(entries)
	ufs = {e.get("uf") for e in ordered if e.get("uf")}
	total_services = sum(int((e.get("counts") or {}).get("total") or 0) for e in ordered)
	return {
		"schema_version": SCHEMA_VERSION,
		"wave": "wave2",
		"generated_at": datetime.now(timezone.utc).isoformat(),
		"total_cities": len(ordered),
		"total_ufs": len(ufs),
		"total_services": total_services,
		"cities": ordered,
	}


def collect_wave2(
	*,
	build_cities_dir: Path = DEFAULT_BUILD_CITIES_DIR,
	public_cities_dir: Path = DEFAULT_PUBLIC_CITIES_DIR,
	catalog_path: Path = DEFAULT_CATALOG_PATH,
	cache_dir: Path = DEFAULT_SUAS_CACHE_DIR,
	resume: bool = True,
	retry_failed: bool = False,
	workers: int = 6,
) -> dict[str, Any]:
	print("[1/4] Baixando/lendo Censo SUAS 2024...")
	csv_paths = ensure_suas_csvs(cache_dir)
	centro_pop_ibge6 = extract_centro_pop_ibge6(csv_paths["centro_pop"])

	print("[2/4] Carregando municípios e população IBGE 2022 em lote...")
	ibge_by_6 = fetch_all_ibge_municipalities()
	pop_map = fetch_all_ibge_pop_2022()

	targets = select_wave2_targets(ibge_by_6, centro_pop_ibge6)
	target_ibge6 = {t["codigo_ibge_6"] for t in targets}
	suas_indexed = index_suas_by_ibge6(csv_paths, target_ibge6)

	build_cities_dir.mkdir(parents=True, exist_ok=True)
	public_cities_dir.mkdir(parents=True, exist_ok=True)
	catalog_path.parent.mkdir(parents=True, exist_ok=True)

	print(
		f"[3/4] Processando {len(targets)} municípios "
		f"(workers={workers}, ipea_max=2, resume={resume}, retry_failed={retry_failed})..."
	)

	entries: list[dict[str, Any]] = []
	partial_failures: list[tuple[str, list[str]]] = []
	reused_count = 0
	collected_count = 0

	def _process_one(target: dict[str, Any]) -> tuple[dict[str, Any], bool, list[str]]:
		ib7 = target["codigo_ibge"]
		pkg_path = build_cities_dir / f"{ib7}.json"
		reused = (
			_try_reuse_cached_package(pkg_path, target, retry_failed=retry_failed)
			if resume
			else None
		)
		if reused is not None:
			pkg, entry = reused
			was_reused = True
		else:
			pkg, entry = collect_single_wave2_city(
				target,
				suas_indexed.get(target["codigo_ibge_6"], {}),
				pop_map=pop_map,
			)
			was_reused = False

		serialized = json.dumps(pkg, ensure_ascii=False, separators=(",", ":")) + "\n"
		pkg_path.write_text(serialized, encoding="utf-8")

		if ib7 in WAVE1_BY_IBGE:
			(public_cities_dir / f"{ib7}.json").write_text(serialized, encoding="utf-8")

		failed_sources = [
			k
			for k, st in (pkg.get("summary", {}).get("sources_status") or {}).items()
			if isinstance(st, dict) and st.get("ok") is False
		]
		return entry, was_reused, failed_sources

	with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, workers)) as pool:
		future_to_target = {pool.submit(_process_one, t): t for t in targets}
		for idx, future in enumerate(concurrent.futures.as_completed(future_to_target), 1):
			entry, was_reused, failed_sources = future.result()
			entries.append(entry)
			if was_reused:
				reused_count += 1
			else:
				collected_count += 1
			if failed_sources:
				partial_failures.append(
					(f"{entry['nome']}/{entry['uf']} ({entry['ibge']})", failed_sources)
				)
			if idx % 25 == 0 or idx == len(targets):
				print(
					f"  [{idx}/{len(targets)}] {entry['nome']}/{entry['uf']} "
					f"({'cache' if was_reused else 'coletado'}) · serviços={entry['counts']['total']}"
				)

	catalog_payload = build_catalog_payload(entries)
	catalog_path.write_text(
		json.dumps(catalog_payload, ensure_ascii=False, separators=(",", ":")) + "\n",
		encoding="utf-8",
	)

	print(
		f"[4/4] Concluído: {catalog_payload['total_cities']} municípios · "
		f"{catalog_payload['total_ufs']} UFs · {catalog_payload['total_services']} equipamentos "
		f"(novos={collected_count}, cache={reused_count}, falhas_parciais={len(partial_failures)})"
	)
	if partial_failures:
		print("Municípios com falha parcial de API:")
		for label, srcs in partial_failures[:25]:
			print(f"  - {label}: {', '.join(srcs)}")
		if len(partial_failures) > 25:
			print(f"  ... e mais {len(partial_failures) - 25}")

	return {
		"catalog": catalog_payload,
		"reused": reused_count,
		"collected": collected_count,
		"partial_failures": partial_failures,
	}


def main() -> int:
	parser = argparse.ArgumentParser(
		description="Coleta escalável da Onda 2 (27 capitais + municípios com Centro POP)."
	)
	parser.add_argument(
		"--build-dir",
		default=str(DEFAULT_BUILD_CITIES_DIR),
		help="Diretório de saída completo para sync ao R2 (padrão: data_build/cities)",
	)
	parser.add_argument(
		"--public-dir",
		default=str(DEFAULT_PUBLIC_CITIES_DIR),
		help="Diretório local dos 15 pacotes da Onda 1 (padrão: public/data/cities)",
	)
	parser.add_argument(
		"--catalog",
		default=str(DEFAULT_CATALOG_PATH),
		help="Caminho do catálogo compacto (padrão: src/data/cities/cities-catalog.json)",
	)
	parser.add_argument(
		"--cache-dir",
		default=str(DEFAULT_SUAS_CACHE_DIR),
		help="Cache local dos CSVs do Censo SUAS 2024",
	)
	parser.add_argument(
		"--resume",
		action="store_true",
		help="Reaproveita pacotes válidos já salvos em --build-dir",
	)
	parser.add_argument(
		"--retry-failed",
		action="store_true",
		help="Re-coleta cidades em --build-dir que tenham alguma fonte com ok=false (implica --resume)",
	)
	parser.add_argument(
		"--workers",
		type=int,
		default=6,
		help="Número de threads paralelas para coleta (padrão: 6)",
	)
	args = parser.parse_args()

	resume = args.resume or args.retry_failed
	collect_wave2(
		build_cities_dir=Path(args.build_dir),
		public_cities_dir=Path(args.public_dir),
		catalog_path=Path(args.catalog),
		cache_dir=Path(args.cache_dir),
		resume=resume,
		retry_failed=args.retry_failed,
		workers=args.workers,
	)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())
