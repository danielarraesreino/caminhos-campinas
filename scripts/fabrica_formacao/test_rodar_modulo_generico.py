import json
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
PROJECT_ROOT = HERE.parent.parent
if str(HERE) not in sys.path:
	sys.path.insert(0, str(HERE))

from preflight_guardrails import validate_sources_payload  # noqa: E402
from rodar_modulo_piloto import (  # noqa: E402
	build_download_targets,
	build_execution_plan,
	build_generation_specs,
)

EXPECTED_MODULES = [
	("01", "o-estar-na-rua", "mod01_o_estar_na_rua"),
	("02", "retrato-real-brasil", "mod02_retrato_real_brasil"),
	("03", "politicas-publicas-suas-sus", "mod03_politicas_publicas_suas_sus"),
	("04", "saude-mental-e-substancias", "mod04_saude_mental_e_substancias"),
	("05", "reducao-de-danos-na-pratica", "mod05_reducao_de_danos_na_pratica"),
	("06", "estigma-direitos-interseccionalidade", "mod06_estigma_direitos_interseccionalidade"),
	("07", "abordagem-vinculo-escuta", "mod07_abordagem_vinculo_escuta"),
	("08", "plano-autonomia-e-jogo", "mod08_plano_autonomia_e_jogo"),
]


class RodarModuloGenericoTests(unittest.TestCase):
	def test_all_eight_manifests_exist_and_pass_guardrails(self) -> None:
		for mod_num, mod_slug, dirname in EXPECTED_MODULES:
			with self.subTest(module=dirname):
				manifest_path = HERE / dirname / "sources_manifest.json"
				self.assertTrue(manifest_path.exists(), f"Manifesto ausente: {manifest_path}")
				payload = json.loads(manifest_path.read_text(encoding="utf-8"))
				self.assertEqual(payload.get("module_slug"), mod_slug)
				if mod_num != "01":
					self.assertEqual(payload.get("module_number"), mod_num)

				for src in payload.get("sources", []):
					if src.get("type") == "file":
						file_path = PROJECT_ROOT / str(src.get("url"))
						self.assertTrue(file_path.exists(), f"Arquivo fonte ausente: {file_path}")
						content = file_path.read_text(encoding="utf-8")
						ok_text, report_text = validate_sources_payload(
							[{"title": src.get("title", ""), "url": src.get("url", "")}],
							min_official=0,
						)
						self.assertTrue(ok_text, f"Violação em {file_path}: {report_text}")
						self.assertNotIn("apostila curso rua", content.lower())
						self.assertNotIn("thamires", content.lower())
						self.assertNotIn("matheus", content.lower())

				ok, report = validate_sources_payload(payload, min_official=2)
				self.assertTrue(ok, f"Guardrails falharam para {dirname}: {report}")
				self.assertGreaterEqual(report["official_sources_count"], 2)
				self.assertEqual(report["violations"], [])

	def test_build_download_targets_uses_module_tag(self) -> None:
		targets = dict((kind, filename) for kind, filename, _ in build_download_targets("mod02"))
		self.assertEqual(targets["audio"], "podcast.m4a")
		self.assertEqual(targets["video"], "video_mod02.mp4")
		self.assertEqual(targets["slide-deck"], "slides_mod02.pdf")
		self.assertEqual(targets["infographic"], "infografico_mod02.png")
		self.assertEqual(targets["mind-map"], "mapa_mental_mod02.json")
		self.assertEqual(targets["flashcards"], "flashcards_mod02.json")
		self.assertEqual(targets["quiz"], "quiz_mod02.json")

	def test_build_generation_specs_applies_custom_prompts(self) -> None:
		manifest_path = HERE / "mod02_retrato_real_brasil" / "sources_manifest.json"
		manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
		specs = dict(build_generation_specs(manifest))
		self.assertIn("FEAC 2024", specs["video"][-2])
		self.assertEqual(specs["video"][-1], "--json")
		self.assertIn("CadUnico", specs["mind-map"][-2])
		self.assertEqual(specs["mind-map"][-1], "--json")

		plan = build_execution_plan(manifest, "notebooklm", "saidaepicurista")
		self.assertEqual(plan[0][4], "Caminhos Brasil - Modulo 02 - O Retrato Real no Brasil")
		self.assertTrue(any("FEAC 2024" in " ".join(cmd) for cmd in plan))


if __name__ == "__main__":
	unittest.main()
