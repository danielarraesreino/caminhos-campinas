import sys
import unittest
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
	sys.path.insert(0, str(SCRIPTS_DIR))

from collect_city_snapshot import (  # noqa: E402
	build_city_snapshot,
	compute_sha256,
	derive_lean_artifacts,
	normalize_cnes_estabelecimento,
	normalize_ibge6,
	normalize_ibge_localidade,
	normalize_mapa_osc,
	validate_ibge7,
)


class CollectCitySnapshotTests(unittest.TestCase):
	def test_validate_and_normalize_ibge(self) -> None:
		self.assertEqual(validate_ibge7("3509502"), "3509502")
		self.assertEqual(normalize_ibge6("3509502"), "350950")
		with self.assertRaises(ValueError):
			validate_ibge7("123")

	def test_normalize_ibge_localidade(self) -> None:
		raw = {
			"id": 3509502,
			"nome": "Campinas",
			"microrregiao": {
				"mesorregiao": {
					"UF": {
						"sigla": "SP",
						"regiao": {"nome": "Sudeste"},
					}
				}
			},
		}
		res = normalize_ibge_localidade(
			raw,
			"https://servicodados.ibge.gov.br/api/v1/localidades/municipios/3509502",
			"2026-12-06T00:00:00Z",
		)
		self.assertEqual(res["codigo_ibge"], "3509502")
		self.assertEqual(res["nome"], "Campinas")
		self.assertEqual(res["uf"], "SP")
		self.assertEqual(res["provenance"]["verification_status"], "verified")
		self.assertEqual(res["provenance"]["sha256"], compute_sha256(raw))

	def test_normalize_cnes_and_mapa_osc_no_pii(self) -> None:
		cnes_raw = {
			"codigo_cnes": "2022987",
			"nome_fantasia": "CAPS AD III REVIVER",
			"endereco_estabelecimento": "RUA EXEMPLO",
			"numero_estabelecimento": "100",
			"bairro_estabelecimento": "CENTRO",
			"codigo_cep_estabelecimento": "13010000",
			"latitude_estabelecimento_decimo_grau": -22.901,
			"longitude_estabelecimento_decimo_grau": -47.062,
			"data_atualizacao": "2026-01-10",
		}
		cnes_rec = normalize_cnes_estabelecimento(
			cnes_raw,
			"3509502",
			"HEALTH_MENTAL",
			"CAPS / Saúde Mental",
			"https://apidadosabertos.saude.gov.br/cnes/estabelecimentos",
			"2026-12-06T00:00:00Z",
		)
		self.assertIsNotNone(cnes_rec)
		assert cnes_rec is not None
		self.assertEqual(cnes_rec["id"], "cnes-3509502-2022987")
		self.assertEqual(cnes_rec["coords"], [-22.901, -47.062])
		self.assertNotIn("cpf", cnes_rec)

		osc_raw = {
			"id_osc": 98765,
			"tx_nome_fantasia_osc": "CASA DE APOIO EXEMPLO",
			"geo_lat": -22.91,
			"geo_lng": -47.05,
		}
		osc_rec = normalize_mapa_osc(
			osc_raw,
			"3509502",
			"https://mapaosc.ipea.gov.br/api/api/geo/oscs/municipio/3509502",
			"2026-12-06T00:00:00Z",
		)
		self.assertIsNotNone(osc_rec)
		assert osc_rec is not None
		self.assertEqual(osc_rec["id"], "ipea-osc-3509502-98765")
		self.assertEqual(osc_rec["provenance"]["codigo_ibge"], "3509502")

	def test_build_city_snapshot_handles_partial_failure(self) -> None:
		def fake_fetcher(url: str):
			if "/api/v1/localidades/" in url:
				return {
					"id": 3509502,
					"nome": "Campinas",
					"microrregiao": {"mesorregiao": {"UF": {"sigla": "SP", "regiao": {"nome": "Sudeste"}}}},
				}
			if "agregados/9514" in url:
				return [{"resultados": [{"series": [{"serie": {"2022": "1139047"}}]}]}]
			if "codigo_tipo_unidade=70" in url:
				return {
					"estabelecimentos": [
						{
							"codigo_cnes": "123",
							"nome_fantasia": "CAPS TESTE",
							"latitude_estabelecimento_decimo_grau": -22.9,
							"longitude_estabelecimento_decimo_grau": -47.0,
						}
					]
				}
			if "codigo_tipo_unidade=02" in url:
				raise RuntimeError("Timeout simulado CNES 02")
			if "codigo_tipo_unidade=73" in url:
				return {"estabelecimentos": []}
			if "mapaosc.ipea.gov.br/api/api/geo/oscs/municipio/" in url:
				return [{"id_osc": 1, "geo_lat": -22.91, "geo_lng": -47.05}]
			raise AssertionError(f"URL inesperada: {url}")

		snap = build_city_snapshot("3509502", fetcher=fake_fetcher, now="2026-12-06T00:00:00Z")
		self.assertEqual(snap["nome"], "Campinas")
		self.assertEqual(snap["city_meta"]["population_general_2022"], 1139047)
		self.assertTrue(snap["sources_status"]["ibge_localidades"]["ok"])
		self.assertFalse(snap["sources_status"]["cnes_tipo_02"]["ok"])
		self.assertTrue(snap["sources_status"]["mapa_oscs_ipea"]["ok"])
		self.assertEqual(len(snap["services"]), 2)

	def test_derive_lean_artifacts(self) -> None:
		fake_snapshot = {
			"codigo_ibge": "3509502",
			"codigo_ibge_6": "350950",
			"nome": "Campinas",
			"uf": "SP",
			"generated_at": "2026-12-06T03:56:44+00:00",
			"city_meta": {"population_general_2022": 1139047},
			"sources_status": {"ibge_localidades": {"ok": True, "source_url": "https://ibge.gov.br"}},
			"services": [
				{
					"id": "cnes-3509502-1",
					"cnes_code": "1",
					"type": "HEALTH_MENTAL",
					"category": "CAPS / Saúde Mental",
					"provenance": {"sha256": "abc"},
				},
				{
					"id": "cnes-3509502-2",
					"cnes_code": "2",
					"type": "SAUDE",
					"category": "UBS / Atenção Básica",
					"provenance": {"sha256": "def"},
				},
				{
					"id": "cnes-3509502-3",
					"cnes_code": "3",
					"type": "SAUDE",
					"category": "UPA / Pronto Atendimento",
					"provenance": {"sha256": "ghi"},
				},
				{
					"id": "ipea-osc-3509502-99",
					"osc_id": 99,
					"type": "ASSISTENCIA",
					"category": "Organização da Sociedade Civil (Mapa das OSCs / IPEA)",
					"provenance": {"sha256": "jkl"},
				},
			],
		}
		cnes_list, summary = derive_lean_artifacts(fake_snapshot)
		self.assertEqual(len(cnes_list), 3)
		self.assertEqual(summary["counts"]["cnes_total"], 3)
		self.assertEqual(summary["counts"]["caps"], 1)
		self.assertEqual(summary["counts"]["ubs"], 1)
		self.assertEqual(summary["counts"]["upa"], 1)
		self.assertEqual(summary["counts"]["oscs_ipea"], 1)
		self.assertEqual(summary["population_general_2022"], 1139047)
		self.assertEqual(summary["raw_snapshot_sha256"], compute_sha256(fake_snapshot))
		for item in cnes_list:
			self.assertNotIn("cpf", item)


if __name__ == "__main__":
	unittest.main()
