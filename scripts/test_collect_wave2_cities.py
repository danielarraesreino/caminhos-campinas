import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
	sys.path.insert(0, str(HERE))

from collect_wave1_cities import WAVE1_CITIES  # noqa: E402
from collect_wave2_cities import (  # noqa: E402
	BRAZIL_CAPITALS,
	build_catalog_payload,
	build_city_media,
	build_public_policies_profile,
	build_territorial_profile,
	build_work_and_income_profile,
	classify_ibge_porte,
	collect_single_wave2_city,
	derive_city_center,
	normalize_mapa_osc_categorized,
	select_wave2_targets,
	slugify_city,
)


class CollectWave2CitiesTests(unittest.TestCase):
	def test_slugify_city_removes_accents_and_prevents_collisions(self) -> None:
		self.assertEqual(slugify_city("São José dos Campos", "SP"), "sao-jose-dos-campos-sp")
		self.assertEqual(slugify_city("Florianópolis", "SC"), "florianopolis-sc")
		self.assertEqual(slugify_city("Belém", "PA"), "belem-pa")
		self.assertNotEqual(
			slugify_city("Santa Luzia", "MG"),
			slugify_city("Santa Luzia", "PB"),
		)

	def test_brazil_capitals_has_exact_27_unique_ufs(self) -> None:
		self.assertEqual(len(BRAZIL_CAPITALS), 27)
		ufs = {c["uf"] for c in BRAZIL_CAPITALS}
		codes = {c["codigo_ibge"] for c in BRAZIL_CAPITALS}
		self.assertEqual(len(ufs), 27)
		self.assertEqual(len(codes), 27)

	def test_classify_ibge_porte_and_v21_profiles(self) -> None:
		self.assertEqual(classify_ibge_porte(1139047), "Metrópole")
		self.assertEqual(classify_ibge_porte(206215), "Grande Porte")
		self.assertEqual(classify_ibge_porte(75000), "Médio Porte")
		self.assertEqual(classify_ibge_porte(32000), "Pequeno Porte II")
		self.assertEqual(classify_ibge_porte(12000), "Pequeno Porte I")
		self.assertEqual(classify_ibge_porte(None), "Porte não informado")

		counts = {
			"centro_pop": 2,
			"cras": 13,
			"creas": 5,
			"acolhimento": 10,
			"cnes_total": 43,
			"caps": 15,
			"oscs_work_income": 4,
		}
		profile = build_territorial_profile("Campinas", "SP", "Sudeste", 1139047, counts)
		self.assertEqual(profile["porte_ibge"], "Metrópole")
		self.assertIn("Campinas/SP (Metrópole, Sudeste)", profile["short_description"])
		self.assertIn("2 Centro(s) POP", profile["short_description"])

		work_campinas = build_work_and_income_profile("3509502", counts)
		self.assertEqual(work_campinas["work_oscs_mapped"], 4)
		self.assertEqual(work_campinas["local_programs_status"], "verified")
		self.assertTrue(len(work_campinas["national_channels"]) >= 3)

		work_other = build_work_and_income_profile("4209102", counts)
		self.assertEqual(work_other["local_programs_status"], "pending_local_validation")

		pol_campinas = build_public_policies_profile("3509502", counts)
		self.assertTrue(pol_campinas["municipal_indicators"]["has_centro_pop"])
		self.assertEqual(pol_campinas["local_governance"]["comite_intersetorial"], "verified")
		self.assertIn("Decreto 7.053/2009 (PNPR)", pol_campinas["national_framework"])

		self.assertEqual(build_city_media("3509502")["cover_image_url"], "/images/campinas-cover.jpg")
		self.assertIsNone(build_city_media("4209102")["cover_image_url"])

	def test_normalize_mapa_osc_categorized_splits_work_income_and_social(self) -> None:
		work_osc = normalize_mapa_osc_categorized(
			{
				"id_osc": 10,
				"tx_nome_fantasia_osc": "Cooperativa de Catadores e Reciclagem",
				"geo_lat": -26.306,
				"geo_lng": -48.849,
			},
			"4209102",
			"https://mapaosc.ipea.gov.br",
			"2026-12-07T00:00:00Z",
		)
		self.assertIsNotNone(work_osc)
		assert work_osc is not None
		self.assertEqual(work_osc["type"], "TRABALHO")
		self.assertEqual(work_osc["osc_focus"], "work_income")

		social_osc = normalize_mapa_osc_categorized(
			{
				"id_osc": 11,
				"tx_nome_fantasia_osc": "Casa de Apoio Solidário à Rua",
				"geo_lat": -26.308,
				"geo_lng": -48.85,
			},
			"4209102",
			"https://mapaosc.ipea.gov.br",
			"2026-12-07T00:00:00Z",
		)
		self.assertIsNotNone(social_osc)
		assert social_osc is not None
		self.assertEqual(social_osc["type"], "ASSISTENCIA")
		self.assertEqual(social_osc["osc_focus"], "social")

	def test_derive_city_center_priority_order(self) -> None:
		self.assertEqual(
			derive_city_center(
				"3509502",
				[{"coords": [-10.0, -40.0]}],
				[{"coords": [-11.0, -41.0]}],
				{},
				"SP",
			),
			[-22.9056, -47.0608],
		)
		self.assertEqual(
			derive_city_center(
				"4209102",
				[
					{"coords": [-26.30, -48.84]},
					{"coords": [-26.31, -48.85]},
					{"coords": [-26.29, -48.83]},
					{"coords": [0.0, 0.0]},
				],
				[{"coords": [-10.0, -40.0]}],
				{},
				"SC",
			),
			[-26.3, -48.84],
		)
		self.assertEqual(
			derive_city_center("4209102", [], [{"coords": [-26.32, -48.86]}], {}, "SC"),
			[-26.32, -48.86],
		)
		self.assertEqual(
			derive_city_center(
				"4209102",
				[],
				[],
				{"centro_pop": [{"Latitude": "-26.305", "Longitude": "-48.845"}]},
				"SC",
			),
			[-26.305, -48.845],
		)
		self.assertEqual(
			derive_city_center("4209102", [], [], {}, "SC"),
			[-27.5954, -48.548],
		)

	def test_select_wave2_targets_unites_wave1_capitals_and_centro_pop(self) -> None:
		ibge_by_6 = {
			"420910": {
				"codigo_ibge": "4209102",
				"codigo_ibge_6": "420910",
				"nome": "Joinville",
				"uf": "SC",
				"regiao": "Sul",
			},
			"350950": {
				"codigo_ibge": "3509502",
				"codigo_ibge_6": "350950",
				"nome": "Campinas",
				"uf": "SP",
				"regiao": "Sudeste",
			},
		}
		targets = select_wave2_targets(ibge_by_6, {"420910", "350950"})
		by_code = {t["codigo_ibge"]: t for t in targets}

		for w1 in WAVE1_CITIES:
			self.assertIn(w1["codigo_ibge"], by_code)
		for cap in BRAZIL_CAPITALS:
			self.assertIn(cap["codigo_ibge"], by_code)
			self.assertTrue(by_code[cap["codigo_ibge"]]["is_capital"])
		self.assertIn("4209102", by_code)
		self.assertEqual(by_code["4209102"]["slug"], "joinville-sc")
		self.assertEqual(by_code["3509502"]["maturity_tier"], 3)
		self.assertEqual(by_code["3509502"]["status"], "pilot_active")

	def test_collect_single_wave2_city_and_compact_catalog(self) -> None:
		def fake_fetcher(url: str):
			if "codigo_tipo_unidade=70" in url:
				return {
					"estabelecimentos": [
						{
							"codigo_cnes": "777",
							"nome_fantasia": "CAPS II JOINVILLE",
							"latitude_estabelecimento_decimo_grau": -26.304,
							"longitude_estabelecimento_decimo_grau": -48.846,
						}
					]
				}
			if "apidadosabertos.saude.gov.br" in url:
				return {"estabelecimentos": []}
			if "mapaosc.ipea.gov.br" in url:
				return [
					{
						"id_osc": 10,
						"tx_nome_fantasia_osc": "CASA DE APOIO RUA NOVA",
						"geo_lat": -26.306,
						"geo_lng": -48.849,
					},
					{
						"id_osc": 11,
						"tx_nome_fantasia_osc": "COOPERATIVA DE RECICLAGEM UNIAO",
						"geo_lat": -26.307,
						"geo_lng": -48.85,
					},
				]
			raise AssertionError(f"URL inesperada: {url}")

		target = {
			"codigo_ibge": "4209102",
			"codigo_ibge_6": "420910",
			"nome": "Joinville",
			"uf": "SC",
			"regiao": "Sul",
			"slug": "joinville-sc",
			"wave": 2,
			"status": "candidate",
			"maturity_tier": 1,
			"is_capital": False,
		}
		suas_rows = {
			"centro_pop": [
				{
					"NU_IDENTIFICADOR": "101",
					"q0_1": "Centro POP Joinville",
					"q0_3": "Rua Abdon Batista",
					"q0_4": "123",
					"Latitude": "-2.6305E+16",
					"Longitude": "-4.8847E+16",
				}
			],
			"cras": [],
			"creas": [],
			"acolhimento": [],
		}
		pkg, compact = collect_single_wave2_city(
			target,
			suas_rows,
			pop_map={"4209102": 616317},
			fetcher=fake_fetcher,
			now="2026-12-07T12:00:00+00:00",
		)
		self.assertEqual(pkg["schema_version"], "2.1")
		self.assertEqual(pkg["metadata"]["slug"], "joinville-sc")
		self.assertEqual(pkg["metadata"]["territorial_profile"]["porte_ibge"], "Grande Porte")
		self.assertEqual(pkg["summary"]["counts"]["centro_pop"], 1)
		self.assertEqual(pkg["summary"]["counts"]["caps"], 1)
		self.assertEqual(pkg["summary"]["counts"]["oscs_ipea"], 2)
		self.assertEqual(pkg["summary"]["counts"]["oscs_work_income"], 1)
		self.assertEqual(pkg["summary"]["counts"]["total_services"], 4)

		catalog = build_catalog_payload([compact])
		self.assertEqual(catalog["schema_version"], "2.1")
		self.assertEqual(catalog["total_cities"], 1)
		self.assertEqual(catalog["total_ufs"], 1)
		self.assertEqual(catalog["total_services"], 4)
		self.assertEqual(catalog["cities"][0]["ibge"], "4209102")
		self.assertEqual(catalog["cities"][0]["porte"], "Grande Porte")
		self.assertEqual(catalog["cities"][0]["counts"]["cp"], 1)
		self.assertEqual(catalog["cities"][0]["counts"]["osc_work"], 1)


if __name__ == "__main__":
	unittest.main()
