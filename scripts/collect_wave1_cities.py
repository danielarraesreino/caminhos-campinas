#!/usr/bin/env python3
"""
collect_wave1_cities.py — Coletor auditável da Onda 1 (15 cidades) do Caminhos Brasil.

Integra 4 fontes oficiais públicas (zero chave secreta, zero microdados pessoais / LGPD):
  1. IBGE Localidades + SIDRA Censo 2022 (população municipal)
  2. Ministério da Saúde / DEMAS — CNES (CAPS=70, UBS=02, UPA=73)
  3. MDS / Sagicad — Censo SUAS 2024 (Centro POP, CRAS, CREAS, Unidade de Acolhimento Adulto)
  4. IPEA — Mapa das OSCs (/api/api/geo/oscs/municipio/{ibge7})

Gera:
  - public/data/cities/<ibge7>.json  (15 pacotes para fallback local e upload ao Cloudflare R2)
  - src/data/cities/wave1-catalog.json (catálogo resumido das 15 cidades)
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent
PROJECT_ROOT = HERE.parent
if str(HERE) not in sys.path:
	sys.path.insert(0, str(HERE))

from collect_city_snapshot import (  # noqa: E402
	CNES_TIPOS_PADRAO,
	USER_AGENT,
	compute_sha256,
	fetch_json,
	normalize_cnes_estabelecimento,
	normalize_ibge6,
	normalize_ibge_localidade,
	validate_ibge7,
)

DEFAULT_OUTPUT_CITIES_DIR = PROJECT_ROOT / "public" / "data" / "cities"
DEFAULT_CATALOG_PATH = PROJECT_ROOT / "src" / "data" / "cities" / "wave1-catalog.json"
DEFAULT_SUAS_CACHE_DIR = Path("/tmp/censo_suas_2024")
CAMPINAS_METADATA_PATH = (
	PROJECT_ROOT / "src" / "data" / "cities" / "3509502-campinas" / "metadata.json"
)

SUAS_RAW_BASE = "https://raw.githubusercontent.com/Sagicad-MDS/censo-suas-2024/main/"

WAVE1_CITIES: tuple[dict[str, Any], ...] = (
	{
		"codigo_ibge": "3509502",
		"slug": "campinas",
		"nome": "Campinas",
		"uf": "SP",
		"regiao": "Sudeste",
		"coords_centro": [-22.9056, -47.0608],
		"status": "pilot_active",
	},
	{
		"codigo_ibge": "4314100",
		"slug": "passo-fundo",
		"nome": "Passo Fundo",
		"uf": "RS",
		"regiao": "Sul",
		"coords_centro": [-28.2628, -52.4067],
		"status": "candidate",
	},
	{
		"codigo_ibge": "4314902",
		"slug": "porto-alegre",
		"nome": "Porto Alegre",
		"uf": "RS",
		"regiao": "Sul",
		"coords_centro": [-30.0346, -51.2177],
		"status": "candidate",
	},
	{
		"codigo_ibge": "5002704",
		"slug": "campo-grande",
		"nome": "Campo Grande",
		"uf": "MS",
		"regiao": "Centro-Oeste",
		"coords_centro": [-20.4697, -54.6201],
		"status": "candidate",
	},
	{
		"codigo_ibge": "3550308",
		"slug": "sao-paulo",
		"nome": "São Paulo",
		"uf": "SP",
		"regiao": "Sudeste",
		"coords_centro": [-23.5505, -46.6333],
		"status": "candidate",
	},
	{
		"codigo_ibge": "3548500",
		"slug": "santos",
		"nome": "Santos",
		"uf": "SP",
		"regiao": "Sudeste",
		"coords_centro": [-23.9608, -46.3336],
		"status": "candidate",
	},
	{
		"codigo_ibge": "3549904",
		"slug": "sao-jose-dos-campos",
		"nome": "São José dos Campos",
		"uf": "SP",
		"regiao": "Sudeste",
		"coords_centro": [-23.1791, -45.8872],
		"status": "candidate",
	},
	{
		"codigo_ibge": "3543402",
		"slug": "ribeirao-preto",
		"nome": "Ribeirão Preto",
		"uf": "SP",
		"regiao": "Sudeste",
		"coords_centro": [-21.1775, -47.8103],
		"status": "candidate",
	},
	{
		"codigo_ibge": "3304557",
		"slug": "rio-de-janeiro",
		"nome": "Rio de Janeiro",
		"uf": "RJ",
		"regiao": "Sudeste",
		"coords_centro": [-22.9068, -43.1729],
		"status": "candidate",
	},
	{
		"codigo_ibge": "3106200",
		"slug": "belo-horizonte",
		"nome": "Belo Horizonte",
		"uf": "MG",
		"regiao": "Sudeste",
		"coords_centro": [-19.9167, -43.9345],
		"status": "candidate",
	},
	{
		"codigo_ibge": "4106902",
		"slug": "curitiba",
		"nome": "Curitiba",
		"uf": "PR",
		"regiao": "Sul",
		"coords_centro": [-25.4284, -49.2733],
		"status": "candidate",
	},
	{
		"codigo_ibge": "5300108",
		"slug": "brasilia",
		"nome": "Brasília",
		"uf": "DF",
		"regiao": "Centro-Oeste",
		"coords_centro": [-15.7939, -47.8828],
		"status": "candidate",
	},
	{
		"codigo_ibge": "2927408",
		"slug": "salvador",
		"nome": "Salvador",
		"uf": "BA",
		"regiao": "Nordeste",
		"coords_centro": [-12.9714, -38.5014],
		"status": "candidate",
	},
	{
		"codigo_ibge": "2611606",
		"slug": "recife",
		"nome": "Recife",
		"uf": "PE",
		"regiao": "Nordeste",
		"coords_centro": [-8.0476, -34.8770],
		"status": "candidate",
	},
	{
		"codigo_ibge": "1501402",
		"slug": "belem",
		"nome": "Belém",
		"uf": "PA",
		"regiao": "Norte",
		"coords_centro": [-1.4558, -48.4902],
		"status": "candidate",
	},
)

SUAS_DATASETS: tuple[dict[str, str], ...] = (
	{
		"key": "centro_pop",
		"filename": "centro_pop.csv",
		"remote_path": "Censo SUAS 2024/3_CENTRO POP/Censo_SUAS_2024_Centro_POP_Dados_Gerais.csv",
		"service_type": "ASSISTENCIA",
		"category": "Centro POP (Censo SUAS 2024)",
		"id_prefix": "suas-centropop",
	},
	{
		"key": "cras",
		"filename": "cras.csv",
		"remote_path": "Censo SUAS 2024/1_CRAS/Censo_SUAS_2024_CRAS_Dados_Gerais.csv",
		"service_type": "ASSISTENCIA",
		"category": "CRAS (Censo SUAS 2024)",
		"id_prefix": "suas-cras",
	},
	{
		"key": "creas",
		"filename": "creas.csv",
		"remote_path": "Censo SUAS 2024/2_CREAS/Censo_SUAS_2024_CREAS_Dados_Gerais.csv",
		"service_type": "DOCUMENTS",
		"category": "CREAS (Censo SUAS 2024)",
		"id_prefix": "suas-creas",
	},
	{
		"key": "acolhimento",
		"filename": "acolhimento.csv",
		"remote_path": "Censo SUAS 2024/4 - UNIDADE DE ACOLHIMENTO/Censo_SUAS_2024_Unidade_Acolhimento_Dados_Gerais.csv",
		"service_type": "ABRIGO",
		"category": "Acolhimento Institucional Adulto (Censo SUAS 2024)",
		"id_prefix": "suas-acolhimento",
	},
)

SOCIAL_OSC_KEYWORDS = (
	"rua",
	"popula",
	"social",
	"assist",
	"alimenta",
	"fome",
	"alberg",
	"acolh",
	"saude",
	"saúde",
	"cidadan",
	"direito",
	"solidari",
	"abrigo",
	"human",
	"comunit",
	"redu",
)


def parse_brazil_coord(raw: Any, is_lat: bool, center_val: float) -> float | None:
	"""
	Converte coordenadas do Censo SUAS 2024 para float decimal dentro do Brasil.

	Os CSVs do MDS misturam decimais simples, separadores de milhar ("-20.724.749.019")
	e notação científica sem vírgula decimal correta ("-4.70592927E+16").
	"""
	if raw is None:
		return None
	text = str(raw).strip().replace(",", ".")
	if not text or text.upper() in {"NA", "NULL", "NONE", "0"}:
		return None

	min_bound, max_bound = (-34.5, 6.0) if is_lat else (-74.5, -34.0)

	# 1. Decimal simples já formatado
	if re.fullmatch(r"[+-]?\d+\.\d+", text):
		try:
			val = float(text)
		except ValueError:
			val = None
		if (
			val is not None
			and min_bound <= val <= max_bound
			and abs(val - center_val) <= 1.5
		):
			return round(val, 6)

	# 2. Notação científica: usa apenas a mantissa (antes de E/e)
	sci_match = re.fullmatch(r"([+-]?\d+(?:\.\d+)?)[Ee][+-]?\d+", text)
	source_for_digits = sci_match.group(1) if sci_match else text

	sign = "-" if source_for_digits.startswith("-") else ""
	digits = re.sub(r"\D", "", source_for_digits)
	if not digits or digits.strip("0") == "":
		return None

	candidates: list[float] = []
	for int_digits in (1, 2):
		if len(digits) <= int_digits:
			num_str = f"{sign}{digits}"
		else:
			num_str = f"{sign}{digits[:int_digits]}.{digits[int_digits:]}"
		try:
			val = float(num_str)
		except ValueError:
			continue
		if min_bound <= val <= max_bound and abs(val - center_val) <= 1.5:
			candidates.append(val)

	if not candidates:
		return None

	best = min(candidates, key=lambda v: abs(v - center_val))
	return round(best, 6)


def is_eligible_acolhimento(row: dict[str, Any]) -> bool:
	"""
	Filtra unidades de acolhimento adequadas à rede adulta/Pop Rua sem endereço sigiloso.

	Exclui abrigos exclusivos de crianças/adolescentes, ILPIs de idosos,
	unidades com público restrito infantil e registros com endereço sigiloso.
	"""
	q1_1 = str(row.get("q1_1") or "").strip().lower()
	if not q1_1:
		return False
	excluded_terms = (
		"criança",
		"crianca",
		"adolescente",
		"idos",
		"defici",
		"egress",
		"violência",
		"violencia",
	)
	if any(term in q1_1 for term in excluded_terms):
		return False
	if "adultos" not in q1_1 and "família" not in q1_1 and "familia" not in q1_1:
		return False

	address_text = " ".join(
		str(row.get(k) or "") for k in ("q0_1", "q0_2", "q0_3", "q0_5", "q0_6")
	).lower()
	if "sigilos" in address_text or "confidencial" in address_text:
		return False
	return True


def _build_suas_address(row: dict[str, Any]) -> str | None:
	tipo_log = str(row.get("q0_2") or "").strip()
	if tipo_log.isdigit():
		# Em CREAS, q0_2 costuma trazer código numérico de logradouro
		tipo_log = ""
	logradouro = str(row.get("q0_3") or "").strip()
	numero = str(row.get("q0_4") or "").strip()
	complemento = str(row.get("q0_5") or "").strip()
	bairro = str(row.get("q0_6") or "").strip()
	cep = str(row.get("q0_8") or "").strip()

	street = " ".join(p for p in (tipo_log, logradouro) if p)
	if numero and numero not in {"0", "S/N", "s/n"}:
		street = f"{street}, {numero}" if street else numero
	parts = [
		street or None,
		complemento or None,
		bairro or None,
		f"CEP {cep}" if cep else None,
	]
	clean = [p for p in parts if p]
	return ", ".join(clean) if clean else None


def normalize_suas_row(
	row: dict[str, Any],
	dataset: dict[str, str],
	codigo_ibge: str,
	coords_centro: list[float],
	fetched_at: str,
) -> dict[str, Any] | None:
	"""Converte uma linha do Censo SUAS 2024 em AuditableServiceRecord sem PII."""
	if dataset["key"] == "acolhimento" and not is_eligible_acolhimento(row):
		return None

	raw_id = str(
		row.get("NU_IDENTIFICADOR") or row.get("N_Identificador") or ""
	).strip()
	name = str(row.get("q0_1") or "").strip()
	if not raw_id or not name:
		return None

	raw_lat = row.get("Latitude") if "Latitude" in row else row.get("latitude")
	raw_lon = row.get("Longitude") if "Longitude" in row else row.get("longitude")
	lat = parse_brazil_coord(raw_lat, True, coords_centro[0])
	lon = parse_brazil_coord(raw_lon, False, coords_centro[1])
	coords = [lat, lon] if lat is not None and lon is not None else None

	address = _build_suas_address(row)
	phone = str(row.get("q0_12") or "").strip() or None
	dias = str(row.get("q2_1") or "").strip()
	horas = str(row.get("q2_2") or "").strip()
	opening = " · ".join(p for p in (dias, horas) if p) or None

	source_url = SUAS_RAW_BASE + urllib.parse.quote(dataset["remote_path"])
	desc_extra = (
		f"Público: {str(row.get('q1_1') or '').strip()}."
		if dataset["key"] == "acolhimento" and row.get("q1_1")
		else "Equipamento oficial da rede SUAS mapeado no Censo SUAS 2024."
	)

	return {
		"id": f"{dataset['id_prefix']}-{codigo_ibge}-{raw_id}",
		"codigo_ibge": codigo_ibge,
		"name": name,
		"type": dataset["service_type"],
		"category": dataset["category"],
		"description": desc_extra,
		"coords": coords,
		"address": address,
		"phone": phone,
		"opening_hours": opening,
		"action_type": "map",
		"provenance": {
			"codigo_ibge": codigo_ibge,
			"source_org": "MDS / Sagicad — Censo SUAS 2024",
			"source_url": source_url,
			"reference_date": "2024",
			"fetched_at": fetched_at,
			"sha256": compute_sha256(
				{
					"id": raw_id,
					"ibge": codigo_ibge,
					"name": name,
					"address": address,
					"dataset": dataset["key"],
				}
			),
			"verification_status": "verified",
		},
	}


def ensure_suas_csvs(cache_dir: Path = DEFAULT_SUAS_CACHE_DIR) -> dict[str, Path]:
	"""Baixa os 4 CSVs do Censo SUAS 2024 em cache /tmp/ se ainda não estiverem lá."""
	cache_dir.mkdir(parents=True, exist_ok=True)
	paths: dict[str, Path] = {}
	for ds in SUAS_DATASETS:
		target = cache_dir / ds["filename"]
		if not target.exists() or target.stat().st_size == 0:
			url = SUAS_RAW_BASE + urllib.parse.quote(ds["remote_path"])
			req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
			with urllib.request.urlopen(req, timeout=60) as resp:
				target.write_bytes(resp.read())
		paths[ds["key"]] = target
	return paths


def index_suas_by_ibge6(
	csv_paths: dict[str, Path],
	target_ibge6_set: set[str],
) -> dict[str, dict[str, list[dict[str, Any]]]]:
	"""Lê os CSVs do Censo SUAS 2024 filtrando somente os municípios da Onda 1."""
	indexed: dict[str, dict[str, list[dict[str, Any]]]] = {
		ib6: {ds["key"]: [] for ds in SUAS_DATASETS} for ib6 in target_ibge6_set
	}
	for ds in SUAS_DATASETS:
		path = csv_paths[ds["key"]]
		with path.open("r", encoding="latin-1", newline="") as f:
			reader = csv.DictReader(f, delimiter=";")
			for row in reader:
				ib6 = re.sub(r"\D", "", str(row.get("IBGE") or ""))[:6]
				if ib6 in indexed:
					indexed[ib6][ds["key"]].append(row)
	return indexed


def normalize_mapa_osc_filtered(
	raw: dict[str, Any],
	codigo_ibge: str,
	source_url: str,
	fetched_at: str,
) -> dict[str, Any] | None:
	"""Seleciona OSCs geolocalizadas com aderência social/cidadania para evitar ruído no mapa."""
	name = str(
		raw.get("tx_nome_fantasia_osc") or raw.get("tx_razao_social_osc") or ""
	).strip()
	if not name:
		return None
	lower = name.lower()
	if not any(kw in lower for kw in SOCIAL_OSC_KEYWORDS):
		return None
	osc_id = raw.get("id_osc")
	lat = raw.get("geo_lat")
	lng = raw.get("geo_lng")
	if osc_id is None or lat is None or lng is None:
		return None
	try:
		coords = [round(float(lat), 6), round(float(lng), 6)]
	except (TypeError, ValueError):
		return None
	return {
		"id": f"ipea-osc-{codigo_ibge}-{osc_id}",
		"codigo_ibge": codigo_ibge,
		"osc_id": osc_id,
		"name": name,
		"type": "ASSISTENCIA",
		"category": "OSC / Terceiro Setor (Mapa das OSCs IPEA)",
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


def collect_single_wave1_city(
	city_seed: dict[str, Any],
	suas_rows_for_city: dict[str, list[dict[str, Any]]],
	fetcher=fetch_json,
	now: str | None = None,
	max_oscs: int = 25,
) -> tuple[dict[str, Any], dict[str, Any]]:
	"""Coleta e normaliza pacote enxuto (<ibge7>.json) + item de catálogo para 1 cidade."""
	codigo_ibge = validate_ibge7(city_seed["codigo_ibge"])
	codigo_ibge_6 = normalize_ibge6(codigo_ibge)
	coords_centro = list(city_seed["coords_centro"])
	fetched_at = now or datetime.now(timezone.utc).isoformat()

	sources_status: dict[str, Any] = {}
	city_meta: dict[str, Any] = {
		"codigo_ibge": codigo_ibge,
		"codigo_ibge_6": codigo_ibge_6,
		"slug": city_seed["slug"],
		"nome": city_seed["nome"],
		"uf": city_seed["uf"],
		"regiao": city_seed["regiao"],
		"coords_centro": coords_centro,
		"status": city_seed["status"],
	}

	# 1. IBGE Localidades + SIDRA 2022
	ibge_url = (
		f"https://servicodados.ibge.gov.br/api/v1/localidades/municipios/{codigo_ibge}"
	)
	try:
		ibge_raw = fetcher(ibge_url)
		if isinstance(ibge_raw, dict) and ibge_raw.get("id"):
			parsed = normalize_ibge_localidade(ibge_raw, ibge_url, fetched_at)
			city_meta["nome"] = parsed["nome"] or city_meta["nome"]
			city_meta["uf"] = parsed["uf"] or city_meta["uf"]
			city_meta["regiao"] = parsed["regiao"] or city_meta["regiao"]
			sources_status["ibge_localidades"] = {"ok": True, "source_url": ibge_url}
		else:
			sources_status["ibge_localidades"] = {
				"ok": False,
				"source_url": ibge_url,
				"error": "Resposta vazia",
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
	pop_2022: int | None = None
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
		if pop_2022 is not None:
			city_meta["population_general"] = {
				"total": pop_2022,
				"reference_year": 2022,
				"source_org": "IBGE — Censo Demográfico 2022 (SIDRA 9514)",
				"source_url": sidra_url,
				"verification_status": "verified",
			}
			sources_status["ibge_sidra_2022"] = {"ok": True, "source_url": sidra_url}
		else:
			sources_status["ibge_sidra_2022"] = {
				"ok": False,
				"source_url": sidra_url,
				"error": "Série 2022 indisponível",
			}
	except Exception as exc:  # noqa: BLE001
		sources_status["ibge_sidra_2022"] = {
			"ok": False,
			"source_url": sidra_url,
			"error": str(exc),
		}

	services: list[dict[str, Any]] = []
	suas_counts = {"centro_pop": 0, "cras": 0, "creas": 0, "acolhimento": 0}

	# 2. Censo SUAS 2024 (Centro POP, CRAS, CREAS, Acolhimento Adulto)
	for ds in SUAS_DATASETS:
		key = ds["key"]
		ds_url = SUAS_RAW_BASE + urllib.parse.quote(ds["remote_path"])
		rows = suas_rows_for_city.get(key, [])
		cnt = 0
		for row in rows:
			rec = normalize_suas_row(
				row, ds, codigo_ibge, coords_centro, fetched_at
			)
			if rec:
				services.append(rec)
				cnt += 1
		suas_counts[key] = cnt
		sources_status[f"suas_2024_{key}"] = {
			"ok": True,
			"records": cnt,
			"source_url": ds_url,
		}

	# 3. CNES / Ministério da Saúde (CAPS, UBS, UPA)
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
					services.append(rec)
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

	# 4. IPEA — Mapa das OSCs (contagem total + amostra social geolocalizada)
	osc_url = f"https://mapaosc.ipea.gov.br/api/api/geo/oscs/municipio/{codigo_ibge}"
	oscs_total = 0
	oscs_included = 0
	try:
		osc_raw = fetcher(osc_url)
		osc_items = osc_raw if isinstance(osc_raw, list) else []
		oscs_total = len(osc_items)
		for raw_osc in osc_items:
			if oscs_included >= max_oscs:
				break
			rec = normalize_mapa_osc_filtered(raw_osc, codigo_ibge, osc_url, fetched_at)
			if rec:
				services.append(rec)
				oscs_included += 1
		sources_status["mapa_oscs_ipea"] = {
			"ok": True,
			"records": oscs_total,
			"included_in_map": oscs_included,
			"source_url": osc_url,
		}
	except Exception as exc:  # noqa: BLE001
		sources_status["mapa_oscs_ipea"] = {
			"ok": False,
			"records": 0,
			"source_url": osc_url,
			"error": str(exc),
		}

	# Enriquecer Campinas com dados oficiais verificados locais do Censo FEAC 2024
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
		city_meta["official_sources"] = [
			{"id": "ibge_localidades", "source_org": "IBGE Localidades", "source_url": ibge_url, "verification_status": "verified"},
			{"id": "sagicad_mds", "source_org": "MDS / Sagicad — Censo SUAS 2024", "source_url": "https://github.com/Sagicad-MDS/censo-suas-2024", "verification_status": "verified"},
			{"id": "cnes_sus", "source_org": "Ministério da Saúde / DEMAS — CNES", "source_url": f"https://apidadosabertos.saude.gov.br/cnes/estabelecimentos?codigo_municipio={codigo_ibge_6}", "verification_status": "verified"},
			{"id": "mapa_oscs_ipea", "source_org": "IPEA — Mapa das OSCs", "source_url": osc_url, "verification_status": "verified"},
		]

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
	}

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
		"nome": city_meta["nome"],
		"uf": city_meta["uf"],
		"population_general_2022": pop_2022,
		"generated_at": fetched_at,
		"raw_snapshot_sha256": raw_sha,
		"counts": counts,
		"sources_status": sources_status,
	}

	city_package = {
		"metadata": city_meta,
		"summary": summary,
		"services": services,
	}
	catalog_entry = {
		**city_meta,
		"counts": counts,
		"summary_sha256": raw_sha,
		"generated_at": fetched_at,
	}
	return city_package, catalog_entry


def collect_wave1(
	output_cities_dir: Path = DEFAULT_OUTPUT_CITIES_DIR,
	catalog_path: Path = DEFAULT_CATALOG_PATH,
	cache_dir: Path = DEFAULT_SUAS_CACHE_DIR,
) -> dict[str, Any]:
	csv_paths = ensure_suas_csvs(cache_dir)
	target_ibge6 = {normalize_ibge6(c["codigo_ibge"]) for c in WAVE1_CITIES}
	suas_indexed = index_suas_by_ibge6(csv_paths, target_ibge6)

	output_cities_dir.mkdir(parents=True, exist_ok=True)
	catalog_path.parent.mkdir(parents=True, exist_ok=True)

	catalog_entries: list[dict[str, Any]] = []
	for city_seed in WAVE1_CITIES:
		ib6 = normalize_ibge6(city_seed["codigo_ibge"])
		pkg, entry = collect_single_wave1_city(
			city_seed, suas_indexed.get(ib6, {})
		)
		pkg_path = output_cities_dir / f"{city_seed['codigo_ibge']}.json"
		pkg_path.write_text(
			json.dumps(pkg, ensure_ascii=False, separators=(",", ":")) + "\n",
			encoding="utf-8",
		)
		catalog_entries.append(entry)
		c = entry["counts"]
		print(
			f"[OK] {entry['nome']} ({entry['uf']} / {entry['codigo_ibge']}): "
			f"Pop={entry.get('population_general', {}).get('total')} | "
			f"CentroPOP={c['centro_pop']} CRAS={c['cras']} CREAS={c['creas']} Acolh={c['acolhimento']} "
			f"CAPS={c['caps']} UBS={c['ubs']} UPA={c['upa']} OSCs={c['oscs_ipea']} (total={c['total_services']})"
		)

	catalog_payload = {
		"wave": "wave1",
		"generated_at": datetime.now(timezone.utc).isoformat(),
		"total_cities": len(catalog_entries),
		"cities": catalog_entries,
	}
	catalog_path.write_text(
		json.dumps(catalog_payload, ensure_ascii=False, indent="\t") + "\n",
		encoding="utf-8",
	)
	return catalog_payload


def main() -> int:
	parser = argparse.ArgumentParser(
		description="Coleta dados oficiais da Onda 1 (15 cidades) — IBGE + CNES + SUAS 2024 + IPEA."
	)
	parser.add_argument(
		"--cities-dir",
		default=str(DEFAULT_OUTPUT_CITIES_DIR),
		help="Diretório de saída dos pacotes JSON por município",
	)
	parser.add_argument(
		"--catalog",
		default=str(DEFAULT_CATALOG_PATH),
		help="Caminho do wave1-catalog.json",
	)
	parser.add_argument(
		"--cache-dir",
		default=str(DEFAULT_SUAS_CACHE_DIR),
		help="Cache temporário dos CSVs do Censo SUAS 2024",
	)
	args = parser.parse_args()
	collect_wave1(
		Path(args.cities_dir),
		Path(args.catalog),
		Path(args.cache_dir),
	)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())
