import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
	sys.path.insert(0, str(HERE))

from collect_wave1_cities import (  # noqa: E402
	WAVE1_CITIES,
	is_eligible_acolhimento,
	parse_brazil_coord,
)


class CollectWave1CitiesTests(unittest.TestCase):
	def test_wave1_contains_15_cities_and_required_targets(self) -> None:
		self.assertEqual(len(WAVE1_CITIES), 15)
		codes = {c["codigo_ibge"] for c in WAVE1_CITIES}
		for required in ("3509502", "4314100", "4314902", "5002704"):
			self.assertIn(required, codes)

	def test_parse_brazil_coord_handles_all_suas_formats(self) -> None:
		# Notação científica de Campinas (-22.9056, -47.0608)
		self.assertAlmostEqual(
			parse_brazil_coord("-2.2909226549295E+16", True, -22.9056) or 0.0,
			-22.909227,
			places=4,
		)
		self.assertAlmostEqual(
			parse_brazil_coord("-4.7059292793273904E+16", False, -47.0608) or 0.0,
			-47.059293,
			places=4,
		)
		# Passo Fundo (-28.2628, -52.4067) com múltiplos pontos e inteiro longo
		self.assertAlmostEqual(
			parse_brazil_coord("-28.284.232.802.932.200", True, -28.2628) or 0.0,
			-28.284233,
			places=4,
		)
		self.assertAlmostEqual(
			parse_brazil_coord("-5241405487060540", False, -52.4067) or 0.0,
			-52.414055,
			places=4,
		)
		# Belém (-1.4558, -48.4902) — latitude de 1 dígito inteiro
		self.assertAlmostEqual(
			parse_brazil_coord("-1455800000000000", True, -1.4558) or 0.0,
			-1.4558,
			places=4,
		)
		# Outlier fora do município deve ser descartado
		self.assertIsNone(parse_brazil_coord("-12.9714", True, -28.2628))
		self.assertIsNone(parse_brazil_coord("0", True, -22.9056))

	def test_ethical_filter_excludes_children_elderly_and_confidential_shelters(self) -> None:
		self.assertTrue(
			is_eligible_acolhimento(
				{"q1_1": "Adultos e famílias", "q0_3": "Rua Moron", "q0_1": "Albergue Municipal"}
			)
		)
		self.assertFalse(
			is_eligible_acolhimento(
				{"q1_1": "Crianças / Adolescentes", "q0_3": "Rua A", "q0_1": "Casa Abrigo Infantil"}
			)
		)
		self.assertFalse(
			is_eligible_acolhimento(
				{"q1_1": "Pessoas idosas", "q0_3": "Rua B", "q0_1": "ILPI"}
			)
		)
		self.assertFalse(
			is_eligible_acolhimento(
				{
					"q1_1": "Mulheres em situação de violência",
					"q0_3": "localização sigilosa",
					"q0_1": "Abrigo Sigiloso",
				}
			)
		)


if __name__ == "__main__":
	unittest.main()
