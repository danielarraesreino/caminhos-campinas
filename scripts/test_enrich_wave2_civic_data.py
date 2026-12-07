import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
	sys.path.insert(0, str(HERE))

from enrich_wave2_civic_data import (  # noqa: E402
	BRASILIA_IBGE,
	_build_political_profile_for_city,
	build_ods_accountability,
	build_tse_municipality_map,
	parse_ibge_pib_per_capita,
	parse_ipeadata_latest_by_ibge,
	parse_tse_council_payload,
	parse_tse_mayor_payload,
)


class EnrichWave2CivicDataTests(unittest.TestCase):
	def test_parse_ipeadata_latest_by_ibge_picks_latest_municipal_year(self) -> None:
		payload = {
			"value": [
				{"TERCODIGO": "35", "VALDATA": "2010-01-01", "VALVALOR": 0.783, "NIVNOME": "Estados"},
				{"TERCODIGO": "3509502", "VALDATA": "1991-01-01", "VALVALOR": 0.558, "NIVNOME": "Municípios"},
				{"TERCODIGO": "3509502", "VALDATA": "2010-01-01", "VALVALOR": 0.805, "NIVNOME": "Municípios"},
				{"TERCODIGO": "3509502", "VALDATA": "2000-01-01", "VALVALOR": 0.720, "NIVNOME": "Municípios"},
				{"TERCODIGO": "4314100", "VALDATA": "2010-01-01", "VALVALOR": None, "NIVNOME": "Municípios"},
			]
		}
		res = parse_ipeadata_latest_by_ibge(payload)
		self.assertEqual(res["3509502"], (2010, 0.805))
		self.assertNotIn("35", res)
		self.assertNotIn("4314100", res)

	def test_parse_ibge_pib_per_capita_ignores_missing_and_picks_latest(self) -> None:
		payload = [
			{
				"id": 47001,
				"res": [
					{
						"localidade": "350950",
						"res": {"2021": "65000.10", "2022": "70847.71", "2023": "80741.47"},
					},
					{
						"localidade": "431410",
						"res": {"2022": "54000.00", "2023": "..."},
					},
				],
			}
		]
		res = parse_ibge_pib_per_capita(payload)
		self.assertEqual(res["350950"], (2023, 80741.47))
		self.assertEqual(res["431410"], (2022, 54000.0))

	def test_build_tse_municipality_map_and_parsers(self) -> None:
		cfg_619 = {
			"abr": [
				{
					"cd": "SP",
					"mu": [
						{"cd": "62910", "cdi": "3509502", "nm": "CAMPINAS"},
						{"cd": "71072", "cdi": "3550308", "nm": "SAO PAULO"},
					],
				}
			]
		}
		cfg_620 = {
			"abr": [
				{
					"cd": "SP",
					"mu": [{"cd": "71072", "cdi": "3550308", "nm": "SAO PAULO"}],
				}
			]
		}
		tmap = build_tse_municipality_map(cfg_619, cfg_620)
		self.assertFalse(tmap["3509502"]["has_second_round"])
		self.assertTrue(tmap["3550308"]["has_second_round"])

		mayor_payload = {
			"carg": [
				{
					"agr": [
						{
							"nm": "CAMPINAS DO LADO CERTO",
							"par": [
								{
									"sg": "REPUBLICANOS",
									"cand": [
										{"nmu": "DÁRIO SAADI", "e": "s", "pvap": "66,90", "st": "Eleito"}
									],
								}
							],
						}
					]
				}
			]
		}
		mayor = parse_tse_mayor_payload(mayor_payload, 1)
		self.assertIsNotNone(mayor)
		assert mayor is not None
		self.assertEqual(mayor["name"], "DÁRIO SAADI")
		self.assertEqual(mayor["party"], "REPUBLICANOS")
		self.assertEqual(mayor["round"], 1)
		self.assertEqual(mayor["mandate"], "2025-2028")

		council_payload = {
			"carg": [
				{
					"agr": [
						{
							"par": [
								{
									"sg": "PSB",
									"cand": [
										{"nmu": "VEREADOR A", "e": "s", "pvap": "2,10"},
										{"nmu": "VEREADOR B", "e": "s", "pvap": "1,50"},
										{"nmu": "SUPLENTE C", "e": "n", "pvap": "0,50"},
									],
								},
								{
									"sg": "PT",
									"cand": [{"nmu": "VEREADOR D", "e": "s", "pvap": "1,90"}],
								},
							]
						}
					]
				}
			]
		}
		council = parse_tse_council_payload(council_payload)
		self.assertEqual(council["total_seats"], 3)
		self.assertEqual(council["party_seats"], [{"party": "PSB", "seats": 2}, {"party": "PT", "seats": 1}])
		self.assertEqual(council["elected_councilors"][0]["name"], "VEREADOR A")

	def test_brasilia_federal_district_and_ods_accountability(self) -> None:
		profile, status = _build_political_profile_for_city(BRASILIA_IBGE, None)
		self.assertTrue(profile["is_federal_district"])
		self.assertTrue(status["ok"])

		ods = build_ods_accountability(
			{"centro_pop": 2, "cras": 13, "creas": 5, "acolhimento": 10, "cnes_total": 43, "caps": 15, "ubs": 20, "upa": 8, "oscs_ipea": 5437, "oscs_work_income": 6},
			{"idhm": 0.805, "gini": 0.56},
		)
		self.assertEqual(len(ods["ods_indicators"]), 7)
		self.assertEqual(ods["verified_actions"], [])
		self.assertIn("Diário Oficial", ods["submission_policy"])


if __name__ == "__main__":
	unittest.main()
