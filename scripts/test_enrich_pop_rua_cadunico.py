import json
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
	sys.path.insert(0, str(HERE))

from enrich_pop_rua_cadunico import (  # noqa: E402
	CAMPINAS_IBGE,
	build_national_cache,
	build_population_pop_rua,
	enrich_pop_rua,
	parse_ibge_municipalities_map,
	parse_reference_date,
	parse_visdata_csv,
)


class EnrichPopRuaCadunicoTests(unittest.TestCase):
	def test_parse_reference_date_and_visdata_csv_ignores_non_numeric(self) -> None:
		self.assertEqual(parse_reference_date("11/2026"), (2026, 11))
		self.assertEqual(parse_reference_date("2026-11-01"), (2026, 11))
		self.assertIsNone(parse_reference_date("invalid"))

		csv_sample = "\n".join(
			[
				'"Código","Unidade Territorial","UF","Referência","Número de pessoas em situação de rua inscritas no Cadastro Único"',
				'"350950","CAMPINAS","SP","11/2026","3094"',
				'"420910","JOINVILLE","SC","11/2026","742"',
				'"110003","CABIXI","RO","11/2026","0"',
				'"999999","SUPRIMIDO","XX","11/2026","..."',
			]
		)
		parsed = parse_visdata_csv(csv_sample)
		self.assertEqual(parsed["350950"]["value"], 3094)
		self.assertEqual(parsed["420910"]["value"], 742)
		self.assertEqual(parsed["110003"]["value"], 0)
		self.assertNotIn("999999", parsed)

	def test_build_national_cache_and_campinas_preservation(self) -> None:
		pessoas_csv = "\n".join(
			[
				'"Código","Unidade Territorial","UF","Referência","Pessoas"',
				'"350950","CAMPINAS","SP","11/2026","3094"',
				'"420910","JOINVILLE","SC","11/2026","742"',
			]
		)
		familias_csv = "\n".join(
			[
				'"Código","Unidade Territorial","UF","Referência","Famílias"',
				'"350950","CAMPINAS","SP","11/2026","3080"',
				'"420910","JOINVILLE","SC","11/2026","730"',
			]
		)
		ibge_payload = [
			{"id": 3509502, "nome": "Campinas"},
			{"id": 4209102, "nome": "Joinville"},
		]
		self.assertEqual(
			parse_ibge_municipalities_map(ibge_payload),
			{"350950": "3509502", "420910": "4209102"},
		)
		cache = build_national_cache(
			pessoas_csv=pessoas_csv,
			familias_csv=familias_csv,
			ibge_payload=ibge_payload,
			fetched_at="2026-12-07T17:00:00Z",
		)
		self.assertEqual(cache["total_municipalities"], 2)
		self.assertEqual(cache["total_people_brazil"], 3836)
		self.assertEqual(cache["total_families_brazil"], 3810)
		self.assertEqual(cache["reference_date"], "11/2026")
		self.assertEqual(cache["by_ibge7"]["3509502"]["people_count"], 3094)
		self.assertEqual(cache["by_ibge7"]["3509502"]["families_count"], 3080)

		# Campinas preserva censo FEAC 2024 + estimativa ONG + soma CadÚnico
		camp_existing = {
			"official": 1557,
			"reference_year": 2024,
			"source_org": "Fundação FEAC — Censo Pop Rua Campinas 2024",
			"verification_status": "verified",
			"ngo_estimate": 3000,
		}
		camp_updated = build_population_pop_rua(
			camp_existing, CAMPINAS_IBGE, cache["by_ibge7"]["3509502"]
		)
		self.assertEqual(camp_updated["official"], 1557)
		self.assertEqual(camp_updated["ngo_estimate"], 3000)
		self.assertEqual(camp_updated["cadunico_count"], 3094)
		self.assertEqual(camp_updated["cadunico_families"], 3080)
		self.assertEqual(camp_updated["cadunico_reference"], "11/2026")
		# Idempotência
		camp_twice = build_population_pop_rua(
			camp_updated, CAMPINAS_IBGE, cache["by_ibge7"]["3509502"]
		)
		self.assertEqual(camp_twice, camp_updated)

		# Outro município recebe dado oficial federal verificado
		join_updated = build_population_pop_rua(
			{"official": None, "verification_status": "pending_primary_source"},
			"4209102",
			cache["by_ibge7"]["4209102"],
		)
		self.assertEqual(join_updated["official"], 742)
		self.assertEqual(join_updated["reference_year"], 2026)
		self.assertEqual(join_updated["reference_month"], 11)
		self.assertEqual(join_updated["verification_status"], "verified")

		# Município sem registro na fonte nunca é inventado
		missing_res = build_population_pop_rua(None, "9999999", None)
		self.assertIsNone(missing_res["official"])
		self.assertEqual(missing_res["verification_status"], "pending_primary_source")

	def test_enrich_pop_rua_end_to_end_temp_dir(self) -> None:
		pessoas_csv = "\n".join(
			[
				'"Código","Unidade Territorial","UF","Referência","Pessoas"',
				'"350950","CAMPINAS","SP","11/2026","3094"',
				'"420910","JOINVILLE","SC","11/2026","742"',
			]
		)
		familias_csv = "\n".join(
			[
				'"Código","Unidade Territorial","UF","Referência","Famílias"',
				'"350950","CAMPINAS","SP","11/2026","3080"',
				'"420910","JOINVILLE","SC","11/2026","730"',
			]
		)

		def fake_text_fetcher(url: str) -> str:
			if "ZXF1ZWumaX6JaV2Jl" in url:
				return pessoas_csv
			return familias_csv

		def fake_json_fetcher(_url: str):
			return [
				{"id": 3509502, "nome": "Campinas"},
				{"id": 4209102, "nome": "Joinville"},
			]

		with tempfile.TemporaryDirectory() as tmp:
			root = Path(tmp)
			build_dir = root / "data_build" / "cities"
			pub_dir = root / "public" / "data" / "cities"
			cat_path = root / "src" / "data" / "cities" / "cities-catalog.json"
			cache_path = root / "data_build" / "pop_rua_cadunico_cache.json"
			camp_meta_path = root / "campinas-metadata.json"
			build_dir.mkdir(parents=True, exist_ok=True)
			pub_dir.mkdir(parents=True, exist_ok=True)

			camp_pkg = {
				"schema_version": "2.2",
				"metadata": {
					"codigo_ibge": "3509502",
					"codigo_ibge_6": "350950",
					"slug": "campinas-sp",
					"nome": "Campinas",
					"uf": "SP",
					"regiao": "Sudeste",
					"coords_centro": [-22.9056, -47.0608],
					"status": "pilot_active",
					"maturity_tier": 3,
					"wave": 1,
					"is_capital": False,
					"population_general": {"total": 1139047},
					"population_pop_rua": {
						"official": 1557,
						"reference_year": 2024,
						"source_org": "Fundação FEAC — Censo Pop Rua Campinas 2024",
						"verification_status": "verified",
						"ngo_estimate": 3000,
					},
					"socioeconomic": {"idhm": 0.805, "gini": 0.56, "pib_per_capita": 80741.47},
					"political_profile": {"mayor": {"name": "DÁRIO SAADI", "party": "REPUBLICANOS"}},
					"official_sources": [],
				},
				"summary": {
					"codigo_ibge": "3509502",
					"raw_snapshot_sha256": "abc123def456",
					"generated_at": "2026-12-07T12:00:00Z",
					"counts": {"total_services": 73, "total_services_and_oscs": 5510},
					"sources_status": {},
				},
				"services": [],
			}
			join_pkg = {
				"schema_version": "2.2",
				"metadata": {
					"codigo_ibge": "4209102",
					"codigo_ibge_6": "420910",
					"slug": "joinville-sc",
					"nome": "Joinville",
					"uf": "SC",
					"regiao": "Sul",
					"coords_centro": [-26.304, -48.846],
					"status": "candidate",
					"maturity_tier": 1,
					"wave": 2,
					"is_capital": False,
					"population_general": {"total": 616317},
					"population_pop_rua": {
						"official": None,
						"reference_year": 2024,
						"source_org": "Em mapeamento local",
						"verification_status": "pending_primary_source",
					},
					"socioeconomic": {"idhm": 0.809, "gini": 0.49, "pib_per_capita": 74500.0},
					"official_sources": [],
				},
				"summary": {
					"codigo_ibge": "4209102",
					"raw_snapshot_sha256": "999888777666",
					"generated_at": "2026-12-07T12:00:00Z",
					"counts": {"total_services": 40, "total_services_and_oscs": 100},
					"sources_status": {},
				},
				"services": [],
			}
			(build_dir / "3509502.json").write_text(json.dumps(camp_pkg), encoding="utf-8")
			(build_dir / "4209102.json").write_text(json.dumps(join_pkg), encoding="utf-8")
			camp_meta_path.write_text(json.dumps(camp_pkg["metadata"]), encoding="utf-8")

			res = enrich_pop_rua(
				build_cities_dir=build_dir,
				public_cities_dir=pub_dir,
				catalog_path=cat_path,
				cache_path=cache_path,
				campinas_metadata_path=camp_meta_path,
				refresh=True,
				text_fetcher=fake_text_fetcher,
				json_fetcher=fake_json_fetcher,
			)
			self.assertEqual(res["covered"], 2)
			self.assertEqual(res["wave2_people_sum"], 3836)
			self.assertTrue(cache_path.exists())
			self.assertTrue((pub_dir / "3509502.json").exists())
			self.assertFalse((pub_dir / "4209102.json").exists())

			camp_out = json.loads((build_dir / "3509502.json").read_text(encoding="utf-8"))
			self.assertEqual(camp_out["metadata"]["population_pop_rua"]["official"], 1557)
			self.assertEqual(camp_out["metadata"]["population_pop_rua"]["ngo_estimate"], 3000)
			self.assertEqual(camp_out["metadata"]["population_pop_rua"]["cadunico_count"], 3094)

			join_out = json.loads((build_dir / "4209102.json").read_text(encoding="utf-8"))
			self.assertEqual(join_out["metadata"]["population_pop_rua"]["official"], 742)
			self.assertEqual(join_out["metadata"]["population_pop_rua"]["verification_status"], "verified")

			cat_out = json.loads(cat_path.read_text(encoding="utf-8"))
			by_ib = {c["ibge"]: c for c in cat_out["cities"]}
			self.assertEqual(by_ib["3509502"]["pop_rua"], 3094)
			self.assertEqual(by_ib["3509502"]["pop_rua_local"], 1557)
			self.assertEqual(by_ib["3509502"]["pop_rua_ong"], 3000)
			self.assertEqual(by_ib["3509502"]["idhm"], 0.805)
			self.assertEqual(by_ib["4209102"]["pop_rua"], 742)
			self.assertEqual(by_ib["4209102"]["pop_rua_ref"], "11/2026")
			self.assertEqual(by_ib["4209102"]["pop_rua_fonte"], "CadÚnico/MDS")


if __name__ == "__main__":
	unittest.main()
