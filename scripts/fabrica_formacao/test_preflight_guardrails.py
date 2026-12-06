import json
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
if str(HERE) not in sys.path:
	sys.path.insert(0, str(HERE))

from gerar_catalogo_midias import build_media_manifest  # noqa: E402
from preflight_guardrails import validate_sources_payload  # noqa: E402


class FabricaGuardrailsTests(unittest.TestCase):
	def test_blocks_matheus_trilhas_apostila_and_offtopic(self) -> None:
		dirty_cases = [
			[{"title": "Roteiro Matheus revisão", "url": "https://www.planalto.gov.br/lei"}],
			[{"title": "Trilha 05 CENE", "url": "https://www.gov.br/saude"}],
			[{"title": "APOSTILA. CURSO RUA FINAL-1.pdf", "url": "https://www.gov.br/mds"}],
			[{"title": "Guia OpenClaw", "url": "https://nasa.gov/openclaw"}],
		]
		for case in dirty_cases:
			case.append({"title": "Decreto 7.053/2009", "url": "https://www.planalto.gov.br"})
			ok, report = validate_sources_payload(case)
			self.assertFalse(ok, f"Deveria bloquear caso: {case}")
			self.assertGreater(len(report["violations"]), 0)

	def test_blocks_when_fewer_than_two_official_sources(self) -> None:
		ok, report = validate_sources_payload(
			[{"title": "Anotação pessoal sem órgão", "url": ""}]
		)
		self.assertFalse(ok)
		self.assertIn("insuficientes fontes oficiais", report["violations"][0]["reason"])

	def test_approves_clean_official_notebook(self) -> None:
		clean = [
			{
				"title": "Decreto Federal nº 7.053/2009 — Política Nacional PopRua",
				"url": "https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2009/decreto/d7053.htm",
			},
			{
				"title": "Lei nº 14.489/2022 — Lei Padre Júlio Lancellotti",
				"url": "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14489.htm",
			},
			{
				"title": "CNES Estabelecimentos CAPS — Ministério da Saúde",
				"url": "https://apidadosabertos.saude.gov.br/cnes/estabelecimentos",
			},
		]
		ok, report = validate_sources_payload(clean)
		self.assertTrue(ok)
		self.assertEqual(report["violations"], [])
		self.assertEqual(report["official_sources_count"], 3)

	def test_build_media_manifest_handles_empty_or_pdf(self) -> None:
		with tempfile.TemporaryDirectory() as tmp:
			root = Path(tmp)
			mod = root / "o-estar-na-rua"
			mod.mkdir(parents=True)
			(mod / "slides.pdf").write_bytes(b"%PDF-1.4 mock slides content")
			manifest = build_media_manifest(root)
			self.assertIn("o-estar-na-rua", manifest["modules"])
			entry = manifest["modules"]["o-estar-na-rua"]
			self.assertEqual(entry["statusMidia"], "disponivel")
			self.assertEqual(
				entry["slidesUrl"],
				"/formacao-midias/o-estar-na-rua/slides.pdf",
			)

	def test_mod01_real_sources_manifest_passes_guardrails(self) -> None:
		manifest_path = HERE / "mod01_o_estar_na_rua" / "sources_manifest.json"
		payload = json.loads(manifest_path.read_text(encoding="utf-8"))
		ok, report = validate_sources_payload(payload)
		self.assertTrue(ok, f"Manifesto mod01 falhou no preflight: {report}")
		self.assertEqual(report["violations"], [])
		self.assertGreaterEqual(report["official_sources_count"], 3)


if __name__ == "__main__":
	unittest.main()
