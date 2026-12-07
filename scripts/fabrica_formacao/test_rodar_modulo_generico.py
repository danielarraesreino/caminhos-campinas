import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

HERE = Path(__file__).resolve().parent
PROJECT_ROOT = HERE.parent.parent
if str(HERE) not in sys.path:
	sys.path.insert(0, str(HERE))

import rodar_modulo_piloto  # noqa: E402
from preflight_guardrails import validate_sources_payload  # noqa: E402
from rodar_modulo_piloto import (  # noqa: E402
	build_download_targets,
	build_execution_plan,
	build_generation_specs,
	extract_existing_artifacts,
	generate_missing_artifacts,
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

	def test_extract_existing_artifacts_normalizes_mind_map_and_ignores_failed(self) -> None:
		items = [
			{"id": "art-mm", "type_id": "mind_map", "status": "completed"},
			{"id": "art-sd", "type_id": "slide_deck", "status": "in_progress"},
			{"id": "art-aud", "type_id": "audio", "status": "pending"},
			{"id": "art-vid", "type_id": "video", "status": "failed"},
			{"id": "art-inf", "type_id": "infographic", "status": "error"},
		]
		existing = extract_existing_artifacts(items)
		self.assertEqual(
			existing,
			{
				"mind-map": "art-mm",
				"slide-deck": "art-sd",
				"audio": "art-aud",
			},
		)

	def test_generate_missing_artifacts_skips_completed_and_regenerates_failed(self) -> None:
		manifest_path = HERE / "mod05_reducao_de_danos_na_pratica" / "sources_manifest.json"
		manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
		specs = build_generation_specs(manifest)

		existing = extract_existing_artifacts(
			[
				{"id": "mm-1", "type_id": "mind_map", "status": "completed"},
				{"id": "aud-1", "type_id": "audio", "status": "completed"},
				{"id": "inf-1", "type_id": "infographic", "status": "completed"},
				{"id": "fc-1", "type_id": "flashcards", "status": "completed"},
				{"id": "qz-1", "type_id": "quiz", "status": "completed"},
				{"id": "vid-old", "type_id": "video", "status": "failed"},
			]
		)

		called_kinds: list[str] = []

		def fake_runner(cmd: list[str]) -> subprocess.CompletedProcess[str]:
			kind = cmd[1]
			called_kinds.append(kind)
			return subprocess.CompletedProcess(
				cmd,
				0,
				stdout=json.dumps({"task_id": f"new-{kind}", "status": "pending"}),
				stderr="",
			)

		artifacts, hit_rate_limit = generate_missing_artifacts(
			specs,
			"nb-mod05",
			existing_artifacts=existing,
			runner=fake_runner,
		)

		self.assertFalse(hit_rate_limit)
		self.assertEqual(called_kinds, ["video", "slide-deck"])
		self.assertEqual(
			artifacts["mind-map"],
			{"ok": True, "skipped_already_exists": True, "artifact_id": "mm-1"},
		)
		self.assertEqual(
			artifacts["audio"],
			{"ok": True, "skipped_already_exists": True, "artifact_id": "aud-1"},
		)
		self.assertTrue(artifacts["video"]["ok"])
		self.assertEqual(artifacts["video"]["artifact_id"], "new-video")
		self.assertTrue(artifacts["slide-deck"]["ok"])
		self.assertEqual(artifacts["slide-deck"]["artifact_id"], "new-slide-deck")

	def test_generate_missing_artifacts_stops_gracefully_on_rate_limited(self) -> None:
		manifest_path = HERE / "mod06_estigma_direitos_interseccionalidade" / "sources_manifest.json"
		manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
		specs = build_generation_specs(manifest)
		existing = {"audio": "aud-existing"}
		called_kinds: list[str] = []

		def fake_runner(cmd: list[str]) -> subprocess.CompletedProcess[str]:
			kind = cmd[1]
			called_kinds.append(kind)
			if kind == "video":
				return subprocess.CompletedProcess(
					cmd,
					0,
					stdout=json.dumps({"task_id": "vid-1", "status": "pending"}),
					stderr="",
				)
			return subprocess.CompletedProcess(
				cmd,
				1,
				stdout="",
				stderr=json.dumps({"error": True, "code": "RATE_LIMITED"}),
			)

		artifacts, hit_rate_limit = generate_missing_artifacts(
			specs,
			"nb-mod06",
			existing_artifacts=existing,
			runner=fake_runner,
		)

		self.assertTrue(hit_rate_limit)
		self.assertEqual(called_kinds, ["video", "slide-deck"])
		self.assertTrue(artifacts["audio"]["skipped_already_exists"])
		self.assertTrue(artifacts["video"]["ok"])
		self.assertFalse(artifacts["slide-deck"]["ok"])
		self.assertTrue(artifacts["slide-deck"]["rate_limited"])
		self.assertNotIn("infographic", artifacts)

	def test_main_resume_with_notebook_id_skips_sources_and_completed_artifacts(self) -> None:
		src_manifest = HERE / "mod05_reducao_de_danos_na_pratica" / "sources_manifest.json"
		manifest_data = json.loads(src_manifest.read_text(encoding="utf-8"))

		with tempfile.TemporaryDirectory() as tmp:
			tmp_path = Path(tmp)
			manifest_copy = tmp_path / "sources_manifest.json"
			manifest_copy.write_text(json.dumps(manifest_data), encoding="utf-8")
			fake_nlm = tmp_path / "notebooklm"
			fake_nlm.write_text("#!/bin/sh\n", encoding="utf-8")

			live_sources = {
				"sources": [
					{
						"id": "s1",
						"title": manifest_data["sources"][0]["title"],
						"status": "ready",
					},
					{
						"id": "s2",
						"title": "dados_oficiais_campinas_3509502.md",
						"status": "ready",
					},
					{
						"id": "s3",
						"title": "roteiro_autoral_mod05.md",
						"status": "ready",
					},
				]
			}
			live_artifacts = {
				"artifacts": [
					{"id": "mm-1", "type_id": "mind_map", "status": "completed"},
					{"id": "aud-1", "type_id": "audio", "status": "completed"},
					{"id": "inf-1", "type_id": "infographic", "status": "completed"},
					{"id": "fc-1", "type_id": "flashcards", "status": "completed"},
					{"id": "qz-1", "type_id": "quiz", "status": "completed"},
					{"id": "vid-bad", "type_id": "video", "status": "failed"},
				]
			}

			calls: list[list[str]] = []

			def fake_run_nlm(nlm_bin: str, profile: str, args: list[str]) -> subprocess.CompletedProcess[str]:
				calls.append(args)
				if args[:2] == ["source", "list"]:
					return subprocess.CompletedProcess(args, 0, stdout=json.dumps(live_sources), stderr="")
				if args[:2] == ["artifact", "list"]:
					return subprocess.CompletedProcess(args, 0, stdout=json.dumps(live_artifacts), stderr="")
				if args[0] == "generate":
					return subprocess.CompletedProcess(
						args,
						0,
						stdout=json.dumps({"task_id": f"new-{args[1]}", "status": "pending"}),
						stderr="",
					)
				raise AssertionError(f"Comando inesperado: {args}")

			argv = [
				"rodar_modulo_piloto.py",
				"--manifest",
				str(manifest_copy),
				"--nlm-bin",
				str(fake_nlm),
				"--notebook-id",
				"nb-m5",
			]
			with mock.patch.object(sys, "argv", argv), mock.patch.object(
				rodar_modulo_piloto, "_run_nlm", side_effect=fake_run_nlm
			):
				rc = rodar_modulo_piloto.main()

			self.assertEqual(rc, 0)
			self.assertFalse(any(c[:2] == ["source", "add"] for c in calls))
			gen_calls = [c[1] for c in calls if c[0] == "generate"]
			self.assertEqual(gen_calls, ["video", "slide-deck"])

			run_record = json.loads((tmp_path / "notebook_run.json").read_text(encoding="utf-8"))
			self.assertEqual(run_record["notebook_id"], "nb-m5")
			self.assertFalse(run_record["rate_limited"])
			self.assertTrue(all(s["skipped_already_ready"] for s in run_record["sources_added"]))
			self.assertTrue(run_record["artifacts"]["mind-map"]["skipped_already_exists"])
			self.assertEqual(run_record["artifacts"]["video"]["artifact_id"], "new-video")


if __name__ == "__main__":
	unittest.main()
