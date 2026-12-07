#!/usr/bin/env python3
"""
rodar_modulo_piloto.py — Orquestrador auditado do Piloto Módulo 1 no NotebookLM.

Fluxo obrigatório:
  1. Valida `sources_manifest.json` contra os Guardrails (`preflight_guardrails.py`).
  2. Em `--dry-run`, imprime os comandos exatos do `notebooklm-py` sem acessar a rede.
  3. Sem `--dry-run`, usando `--profile saidaepicurista` (`saidaepicurista@gmail.com` — conta Pro):
     - Cria o caderno dedicado "Caminhos Brasil - Modulo 01 - O Estar na Rua"
     - Adiciona fontes oficiais + dossiê Campinas + roteiro autoral (sem `--title` em URLs)
     - Aguarda indexação real via `source wait`
     - Revalida a lista real de fontes retornada pelo caderno
     - Dispara geração em português (pt_BR): áudio, vídeo, slide-deck, infográfico,
       mapa mental, flashcards e quiz
     - Com `--wait-download` (ou depois com `--download-only <NOTEBOOK_ID>`), aguarda artefatos,
       baixa para `public/formacao-midias/o-estar-na-rua/`, roda `gerar_catalogo_midias.py`
       (`ffprobe`) e copia vídeos `.mp4` validados para a pasta central de entrega.
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable

HERE = Path(__file__).resolve().parent
PROJECT_ROOT = HERE.parent.parent
DEFAULT_MANIFEST = HERE / "mod01_o_estar_na_rua" / "sources_manifest.json"
DEFAULT_RUN_OUT = HERE / "mod01_o_estar_na_rua" / "notebook_run.json"
DEFAULT_MEDIA_OUT = PROJECT_ROOT / "public" / "formacao-midias" / "o-estar-na-rua"
DEFAULT_VIDEO_DELIVERY_DIR = (
	Path.home()
	/ "Área de trabalho"
	/ "OUTPUTS_VIDEOS_CENTRAL"
	/ "caminhos_brasil"
	/ "mod01_o_estar_na_rua"
)
NLM_BIN = Path.home() / "venvs" / "content" / "bin" / "notebooklm"

if str(HERE) not in sys.path:
	sys.path.insert(0, str(HERE))

from gerar_catalogo_midias import build_media_manifest  # noqa: E402
from otimizar_midias import optimize_media_in_dir  # noqa: E402
from preflight_guardrails import validate_sources_payload  # noqa: E402
from remover_logo_notebooklm import strip_logos_in_dir  # noqa: E402


GENERATION_SPECS: list[tuple[str, list[str]]] = [
	(
		"audio",
		[
			"generate",
			"audio",
			"--language",
			"pt_BR",
			"--format",
			"deep-dive",
			"Conversa sobria e educativa em portugues brasileiro explicando por que estar em situacao de rua e condicao social dinamica, territorialidade, Lei 14.489/2022 contra arquitetura hostil e barreiras invisiveis de acesso a direitos.",
			"--json",
		],
	),
	(
		"video",
		[
			"generate",
			"video",
			"--language",
			"pt_BR",
			"--format",
			"explainer",
			"Video explicativo sobrio em portugues brasileiro sobre territorialidade urbana, Lei 14.489/2022 (arquitetura hostil), Decreto 7.053/2009 e o papel do educador social.",
			"--json",
		],
	),
	(
		"slide-deck",
		[
			"generate",
			"slide-deck",
			"--language",
			"pt_BR",
			"--format",
			"detailed",
			"Apresentacao didatica completa do Modulo 1 (O Estar na Rua) para educadores sociais e redutores de danos com marcos legais brasileiros e dados auditaveis.",
			"--json",
		],
	),
	(
		"infographic",
		[
			"generate",
			"infographic",
			"--language",
			"pt_BR",
			"--orientation",
			"landscape",
			"Mapa visual sintetico das barreiras invisiveis na situacao de rua, direitos previstos no Decreto 7.053/2009 e vedacao da arquitetura hostil (Lei 14.489/2022).",
			"--json",
		],
	),
	(
		"mind-map",
		[
			"generate",
			"mind-map",
			"--language",
			"pt_BR",
			"--kind",
			"interactive",
			"--instructions",
			"Estruturar os conceitos do Modulo 1: condicao social dinamica, territorio, arquitetura hostil (Lei 14.489/2022), Decreto 7.053/2009 e barreiras invisiveis.",
			"--json",
		],
	),
	(
		"flashcards",
		[
			"generate",
			"flashcards",
			"--language",
			"pt_BR",
			"--difficulty",
			"medium",
			"Conceitos essenciais de educacao social na rua, marcos legais e territorialidade.",
			"--json",
		],
	),
	(
		"quiz",
		[
			"generate",
			"quiz",
			"--language",
			"pt_BR",
			"--difficulty",
			"medium",
			"Questoes de compreensao sobre Decreto 7.053/2009, Lei 14.489/2022 e barreiras invisiveis.",
			"--json",
		],
	),
]

def build_generation_specs(manifest: dict[str, Any] | None = None) -> list[tuple[str, list[str]]]:
	"""Monta os prompts de geração por módulo mantendo as flags padrão em pt_BR."""
	custom_prompts = manifest.get("prompts") if isinstance(manifest, dict) else None
	specs: list[tuple[str, list[str]]] = []
	for kind, base_args in GENERATION_SPECS:
		prompt_override = (
			custom_prompts.get(kind) if isinstance(custom_prompts, dict) else None
		)
		if isinstance(prompt_override, str) and prompt_override.strip():
			args = [*base_args[:-2], prompt_override.strip(), base_args[-1]]
		else:
			args = list(base_args)
		specs.append((kind, args))
	return specs


def build_download_targets(module_tag: str = "mod01") -> list[tuple[str, str, list[str]]]:
	"""Define os nomes de arquivos baixados para cada módulo (`mod01`..`mod08`)."""
	tag = module_tag.strip() or "mod01"
	return [
		("audio", "podcast.m4a", []),
		("video", f"video_{tag}.mp4", []),
		("slide-deck", f"slides_{tag}.pdf", ["--format", "pdf"]),
		("infographic", f"infografico_{tag}.png", []),
		("mind-map", f"mapa_mental_{tag}.json", []),
		("flashcards", f"flashcards_{tag}.json", ["--format", "json"]),
		("quiz", f"quiz_{tag}.json", ["--format", "json"]),
	]


DOWNLOAD_TARGETS: list[tuple[str, str, list[str]]] = build_download_targets("mod01")


def _run_nlm(
	nlm_bin: str, profile: str, args: list[str]
) -> subprocess.CompletedProcess[str]:
	cmd = [nlm_bin, "--quiet", "--profile", profile, *args]
	return subprocess.run(cmd, capture_output=True, text=True, check=False)


def _extract_id(raw_json_stdout: str, wrapper_key: str) -> str | None:
	if not raw_json_stdout.strip():
		return None
	try:
		data = json.loads(raw_json_stdout)
	except json.JSONDecodeError:
		return None
	if isinstance(data, dict):
		for key in ("id", f"{wrapper_key}_id", "artifact_id", "task_id"):
			val = data.get(key)
			if isinstance(val, str) and val.strip():
				return val.strip()
		inner = data.get(wrapper_key)
		if isinstance(inner, dict) and isinstance(inner.get("id"), str):
			return inner["id"].strip()
	return None


def _extract_notebook_id(raw_json_stdout: str) -> str:
	nb_id = _extract_id(raw_json_stdout, "notebook")
	if not nb_id:
		raise ValueError(f"Não foi possível extrair notebook_id de: {raw_json_stdout}")
	return nb_id


def build_execution_plan(
	manifest: dict[str, Any], nlm_bin: str, profile: str
) -> list[list[str]]:
	title = manifest.get("notebook_title", "Caminhos Brasil - Modulo 01")
	plan: list[list[str]] = [
		[nlm_bin, "--profile", profile, "create", title, "--json"]
	]
	for src in manifest.get("sources", []):
		target = src.get("url", "")
		src_type = src.get("type", "")
		if src_type == "file" and target:
			target = str((PROJECT_ROOT / target).resolve())
		cmd = [nlm_bin, "--profile", profile, "source", "add", "-n", "<NOTEBOOK_ID>", target]
		if src_type in ("file", "text") and src.get("title"):
			cmd.extend(["--title", str(src["title"])])
		if src_type == "url":
			cmd.append("--fallback-fetch")
		cmd.append("--json")
		plan.append(cmd)
		plan.append(
			[
				nlm_bin,
				"--profile",
				profile,
				"source",
				"wait",
				"<SOURCE_ID>",
				"-n",
				"<NOTEBOOK_ID>",
				"--timeout",
				"120",
				"--json",
			]
		)

	plan.append(
		[nlm_bin, "--profile", profile, "source", "list", "-n", "<NOTEBOOK_ID>", "--json"]
	)
	for _, gen_args in build_generation_specs(manifest):
		plan.append([nlm_bin, "--profile", profile, *gen_args, "-n", "<NOTEBOOK_ID>"])
	return plan


def _parse_artifacts_list(raw_json_stdout: str) -> list[dict[str, Any]]:
	"""Extrai a lista de artefatos de `notebooklm artifact list --json`."""
	if not raw_json_stdout.strip():
		return []
	try:
		parsed = json.loads(raw_json_stdout)
	except json.JSONDecodeError:
		return []
	if isinstance(parsed, list):
		return [item for item in parsed if isinstance(item, dict)]
	if isinstance(parsed, dict) and isinstance(parsed.get("artifacts"), list):
		return [item for item in parsed["artifacts"] if isinstance(item, dict)]
	return []


def extract_existing_artifacts(items: list[dict[str, Any]]) -> dict[str, str | None]:
	"""Mapeia `type_id` normalizado (`mind_map` -> `mind-map`) para `artifact_id` de artefatos ativos ou concluídos."""
	existing: dict[str, str | None] = {}
	for item in items:
		status = str(item.get("status", "")).lower()
		if status in ("failed", "error"):
			continue
		kind = str(item.get("type_id", "")).strip().replace("_", "-")
		if not kind:
			continue
		art_id = item.get("id") or item.get("artifact_id")
		clean_id = art_id.strip() if isinstance(art_id, str) and art_id.strip() else None
		if kind not in existing or status == "completed":
			existing[kind] = clean_id
	return existing


def is_rate_limited_output(output: str) -> bool:
	"""Detecta erro `RATE_LIMITED` no stdout ou stderr do `notebooklm`."""
	if "RATE_LIMITED" in output:
		return True
	try:
		parsed = json.loads(output)
	except json.JSONDecodeError:
		return False
	return isinstance(parsed, dict) and str(parsed.get("code") or "") == "RATE_LIMITED"


def generate_missing_artifacts(
	specs: list[tuple[str, list[str]]],
	notebook_id: str,
	*,
	existing_artifacts: dict[str, str | None] | None = None,
	runner: Callable[[list[str]], subprocess.CompletedProcess[str]],
) -> tuple[dict[str, Any], bool]:
	"""Dispara `generate` apenas para artefatos ausentes/falhos e interrompe no primeiro `RATE_LIMITED`."""
	existing = existing_artifacts or {}
	existing_artifact_kinds = set(existing.keys())
	artifacts: dict[str, Any] = {}
	hit_rate_limit = False

	for artifact_kind, gen_args in specs:
		if artifact_kind in existing_artifact_kinds:
			art_id = existing.get(artifact_kind)
			artifacts[artifact_kind] = {
				"ok": True,
				"skipped_already_exists": True,
				"artifact_id": art_id,
			}
			print(f"  [skip] [{artifact_kind}] já existe no caderno (id={art_id})")
			continue

		proc = runner([*gen_args, "-n", notebook_id])
		combined_output = "\n".join(
			part for part in (proc.stdout.strip(), proc.stderr.strip()) if part
		)
		if is_rate_limited_output(combined_output):
			hit_rate_limit = True
			artifacts[artifact_kind] = {
				"ok": False,
				"rate_limited": True,
				"artifact_id": None,
				"output": combined_output,
			}
			print(
				f"  ⚠️ [{artifact_kind}] RATE_LIMITED — interrompendo novas gerações neste módulo."
			)
			break

		artifacts[artifact_kind] = {
			"ok": proc.returncode == 0,
			"artifact_id": _extract_id(proc.stdout, "artifact")
			if proc.returncode == 0
			else None,
			"output": proc.stdout.strip() or proc.stderr.strip(),
		}
		print(f"  [{artifact_kind}] ok={proc.returncode == 0}")

	return artifacts, hit_rate_limit


def download_artifacts(
	nlm_bin: str,
	profile: str,
	notebook_id: str,
	out_dir: Path,
	wait_timeout: int = 900,
	strip_logo: bool = True,
	optimize_media: bool = True,
	video_delivery_dir: Path | None = None,
	module_tag: str = "mod01",
) -> dict[str, Any]:
	"""Aguarda artefatos pendentes no NotebookLM, remove selo (M2+), otimiza mídias, baixa e audita com ffprobe."""
	out_dir.mkdir(parents=True, exist_ok=True)
	list_proc = _run_nlm(
		nlm_bin, profile, ["artifact", "list", "-n", notebook_id, "--json"]
	)
	listed_items = (
		_parse_artifacts_list(list_proc.stdout) if list_proc.returncode == 0 else []
	)

	wait_results: list[dict[str, Any]] = []
	for item in listed_items:
		art_id = item.get("id") or item.get("artifact_id")
		status = str(item.get("status") or "").lower()
		if isinstance(art_id, str) and status not in ("completed", "failed", "error"):
			w_proc = _run_nlm(
				nlm_bin,
				profile,
				["artifact", "wait", art_id, "-n", notebook_id, "--timeout", str(wait_timeout), "--json"],
			)
			wait_results.append(
				{
					"artifact_id": art_id,
					"ok": w_proc.returncode == 0,
					"output": w_proc.stdout.strip() or w_proc.stderr.strip(),
				}
			)

	downloads: dict[str, Any] = {}
	for art_type, filename, extra_flags in build_download_targets(module_tag):
		dest = out_dir / filename
		cmd = [
			"download",
			art_type,
			"-n",
			notebook_id,
			"--latest",
			"--force",
			"--json",
			*extra_flags,
			str(dest),
		]
		dl_proc = _run_nlm(nlm_bin, profile, cmd)
		downloads[art_type] = {
			"ok": dl_proc.returncode == 0 and dest.exists(),
			"path": str(dest) if dest.exists() else None,
			"output": dl_proc.stdout.strip() or dl_proc.stderr.strip(),
		}

	logo_cleanup = (
		strip_logos_in_dir(out_dir)
		if strip_logo
		else {"skipped": True, "reason": "Flag --keep-notebooklm-logo ativa", "processed": []}
	)
	media_optimization = (
		optimize_media_in_dir(out_dir)
		if optimize_media
		else {"skipped": True, "reason": "Flag --skip-optimize ativa", "processed": []}
	)

	media_root = out_dir.parent
	manifest_obj = build_media_manifest(media_root)
	manifest_path = HERE / "midias_manifest.json"
	manifest_path.write_text(
		json.dumps(manifest_obj, ensure_ascii=False, indent=2) + "\n",
		encoding="utf-8",
	)

	delivery_dir = video_delivery_dir or DEFAULT_VIDEO_DELIVERY_DIR
	copied_videos: list[str] = []
	for mp4_file in sorted(out_dir.glob("*.mp4")):
		delivery_dir.mkdir(parents=True, exist_ok=True)
		dst = delivery_dir / mp4_file.name
		shutil.copy2(mp4_file, dst)
		copied_videos.append(str(dst))

	return {
		"waited": wait_results,
		"downloads": downloads,
		"logo_cleanup": logo_cleanup,
		"media_optimization": media_optimization,
		"media_manifest": str(manifest_path),
		"copied_videos": copied_videos,
	}


def main() -> int:
	parser = argparse.ArgumentParser(
		description="Executa geração auditada do Módulo 1 piloto no NotebookLM."
	)
	parser.add_argument(
		"--manifest",
		default=str(DEFAULT_MANIFEST),
		help="Caminho do manifesto JSON de fontes do módulo",
	)
	parser.add_argument(
		"--profile",
		default="saidaepicurista",
		help="Perfil do notebooklm-py (padrão: saidaepicurista — conta Pro)",
	)
	parser.add_argument(
		"--nlm-bin",
		default=str(NLM_BIN),
		help="Caminho do executável notebooklm",
	)
	parser.add_argument(
		"--dry-run",
		action="store_true",
		help="Valida guardrails e imprime o plano sem chamar a API do NotebookLM",
	)
	parser.add_argument(
		"--wait-download",
		action="store_true",
		help="Após disparar geração, aguarda artefatos, baixa mídias e audita com ffprobe",
	)
	parser.add_argument(
		"--download-only",
		help="Baixa e audita artefatos de um NOTEBOOK_ID já criado sem criar novo caderno",
	)
	parser.add_argument(
		"--notebook-id",
		help="Reutiliza um NOTEBOOK_ID existente sem criar caderno duplicado",
	)
	parser.add_argument(
		"--wait-timeout",
		type=int,
		default=900,
		help="Timeout em segundos por artefato em artifact wait (padrão: 900)",
	)
	parser.add_argument(
		"--out-dir",
		default=None,
		help="Diretório de saída das mídias baixadas (padrão: public/formacao-midias/<module_slug>)",
	)
	parser.add_argument(
		"--video-delivery-dir",
		default=None,
		help="Pasta central de entrega de vídeos na máquina do Dan (padrão: OUTPUTS_VIDEOS_CENTRAL/caminhos_brasil/modXX_<slug>)",
	)
	parser.add_argument(
		"--keep-notebooklm-logo",
		action="store_true",
		help="Mantém o selo original do NotebookLM (por padrão é removido em módulos futuros)",
	)
	parser.add_argument(
		"--skip-optimize",
		action="store_true",
		help="Pula a compressão automática de vídeo/áudio/slides (M2+)",
	)
	args = parser.parse_args()

	manifest_path = Path(args.manifest)
	manifest: dict[str, Any] = {}
	if manifest_path.exists():
		manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

	module_slug = str(manifest.get("module_slug") or "o-estar-na-rua")
	module_num = str(manifest.get("module_number") or "01").zfill(2)
	module_tag = f"mod{module_num}"
	out_dir = (
		Path(args.out_dir)
		if args.out_dir
		else (PROJECT_ROOT / "public" / "formacao-midias" / module_slug)
	)
	video_delivery_dir = (
		Path(args.video_delivery_dir)
		if args.video_delivery_dir
		else (
			Path.home()
			/ "Área de trabalho"
			/ "OUTPUTS_VIDEOS_CENTRAL"
			/ "caminhos_brasil"
			/ f"{module_tag}_{module_slug.replace('-', '_')}"
		)
	)
	strip_logo = not args.keep_notebooklm_logo
	optimize_media = not args.skip_optimize

	if args.download_only:
		if not Path(args.nlm_bin).exists():
			print(f"❌ Executável notebooklm não encontrado em {args.nlm_bin}", file=sys.stderr)
			return 1
		dl_report = download_artifacts(
			args.nlm_bin,
			args.profile,
			args.download_only,
			out_dir,
			wait_timeout=args.wait_timeout,
			strip_logo=strip_logo,
			optimize_media=optimize_media,
			video_delivery_dir=video_delivery_dir,
			module_tag=module_tag,
		)
		print(json.dumps(dl_report, ensure_ascii=False, indent=2))
		return 0

	if not manifest:
		manifest = json.loads(manifest_path.read_text(encoding="utf-8"))

	ok, report = validate_sources_payload(manifest)
	if not ok:
		print("❌ BLOQUEADO pelos Guardrails antes da execução:")
		print(json.dumps(report, ensure_ascii=False, indent=2))
		return 1

	print(
		f"✅ Pré-voo aprovado ({report['official_sources_count']} fontes oficiais reconhecidas, 0 violações)."
	)

	if args.dry_run:
		plan = build_execution_plan(manifest, args.nlm_bin, args.profile)
		print("=== DRY-RUN PLANO DE EXECUÇÃO NOTEBOOKLM ===")
		for step in plan:
			print(" ", " ".join(json.dumps(part) if " " in part else part for part in step))
		return 0

	if not Path(args.nlm_bin).exists():
		print(f"❌ Executável notebooklm não encontrado em {args.nlm_bin}", file=sys.stderr)
		return 1

	title = manifest.get("notebook_title", "Caminhos Brasil - Modulo 01")
	existing_ready_names: set[str] = set()
	existing_artifacts: dict[str, str | None] = {}
	if args.notebook_id:
		notebook_id = args.notebook_id.strip()
		print(f"📓 Reutilizando caderno existente: {notebook_id} ({title})")
		existing_proc = _run_nlm(
			args.nlm_bin, args.profile, ["source", "list", "-n", notebook_id, "--json"]
		)
		if existing_proc.returncode != 0:
			print(
				f"❌ Falha ao listar fontes do caderno {notebook_id}: {existing_proc.stderr or existing_proc.stdout}",
				file=sys.stderr,
			)
			return 1
		if existing_proc.stdout.strip():
			try:
				existing_data = json.loads(existing_proc.stdout)
				for item in existing_data.get("sources", []):
					if item.get("status") == "ready" and item.get("title"):
						existing_ready_names.add(str(item["title"]).strip())
			except json.JSONDecodeError:
				pass

		art_list_proc = _run_nlm(
			args.nlm_bin, args.profile, ["artifact", "list", "-n", notebook_id, "--json"]
		)
		if art_list_proc.returncode != 0:
			print(
				f"❌ Falha ao listar artefatos do caderno {notebook_id}: {art_list_proc.stderr or art_list_proc.stdout}",
				file=sys.stderr,
			)
			return 1
		existing_artifacts = extract_existing_artifacts(
			_parse_artifacts_list(art_list_proc.stdout)
		)
	else:
		create_proc = _run_nlm(args.nlm_bin, args.profile, ["create", title, "--json"])
		if create_proc.returncode != 0:
			print(create_proc.stderr or create_proc.stdout, file=sys.stderr)
			return 1

		notebook_id = _extract_notebook_id(create_proc.stdout)
		print(f"📓 Caderno criado: {notebook_id} ({title})")

	added_sources: list[dict[str, Any]] = []
	for src in manifest.get("sources", []):
		target = str(src.get("url", ""))
		src_type = str(src.get("type", ""))
		src_title = str(src.get("title") or "").strip()
		file_name = Path(target).name if target else ""
		if (
			(src_type == "file" and file_name and file_name in existing_ready_names)
			or (src_title and src_title in existing_ready_names)
			or (src_type == "url" and target and target in existing_ready_names)
		):
			print(f"  [source skip] Já indexado: {file_name or src_title or target}")
			added_sources.append(
				{
					"title": src.get("title"),
					"type": src_type,
					"filename": file_name or None,
					"skipped_already_ready": True,
					"ok": True,
					"wait_ok": True,
				}
			)
			continue
		if src_type == "file" and target:
			target = str((PROJECT_ROOT / target).resolve())
		cmd = ["source", "add", "-n", notebook_id, target]
		if src_type in ("file", "text") and src.get("title"):
			cmd.extend(["--title", str(src["title"])])
		if src_type == "url":
			cmd.append("--fallback-fetch")
		cmd.append("--json")
		proc = _run_nlm(args.nlm_bin, args.profile, cmd)
		source_id = _extract_id(proc.stdout, "source") if proc.returncode == 0 else None
		wait_ok = None
		wait_out = ""
		if source_id:
			w_proc = _run_nlm(
				args.nlm_bin,
				args.profile,
				["source", "wait", source_id, "-n", notebook_id, "--timeout", "120", "--json"],
			)
			wait_ok = w_proc.returncode == 0
			wait_out = w_proc.stdout.strip() or w_proc.stderr.strip()
		added_sources.append(
			{
				"title": src.get("title"),
				"type": src_type,
				"source_id": source_id,
				"ok": proc.returncode == 0,
				"wait_ok": wait_ok,
				"output": proc.stdout.strip() or proc.stderr.strip(),
				"wait_output": wait_out,
			}
		)

	list_proc = _run_nlm(
		args.nlm_bin, args.profile, ["source", "list", "-n", notebook_id, "--json"]
	)
	if list_proc.returncode == 0 and list_proc.stdout.strip():
		live_ok, live_report = validate_sources_payload(json.loads(list_proc.stdout))
		if not live_ok:
			print("❌ BLOQUEADO na revalidação do caderno vivo:")
			print(json.dumps(live_report, ensure_ascii=False, indent=2))
			return 1

	artifacts, hit_rate_limit = generate_missing_artifacts(
		build_generation_specs(manifest),
		notebook_id,
		existing_artifacts=existing_artifacts,
		runner=lambda gen_cmd: _run_nlm(args.nlm_bin, args.profile, gen_cmd),
	)

	download_summary = None
	if args.wait_download:
		download_summary = download_artifacts(
			args.nlm_bin,
			args.profile,
			notebook_id,
			out_dir,
			wait_timeout=args.wait_timeout,
			strip_logo=strip_logo,
			optimize_media=optimize_media,
			video_delivery_dir=video_delivery_dir,
			module_tag=module_tag,
		)

	run_out_path = manifest_path.parent / "notebook_run.json"
	run_record = {
		"module_number": module_num,
		"module_slug": module_slug,
		"notebook_id": notebook_id,
		"notebook_title": title,
		"profile": args.profile,
		"executed_at": datetime.now(timezone.utc).isoformat(),
		"sources_added": added_sources,
		"artifacts": artifacts,
		"rate_limited": hit_rate_limit,
		"download_summary": download_summary,
		"next_steps": [
			f"Baixar e auditar quando prontos: python3 scripts/fabrica_formacao/rodar_modulo_piloto.py --manifest {manifest_path} --download-only {notebook_id}",
			"Fazer revisão humana das peças antes de alterar statusMidia no formacaoCatalog.ts",
		],
	}
	run_out_path.write_text(
		json.dumps(run_record, ensure_ascii=False, indent=2) + "\n",
		encoding="utf-8",
	)
	print(f"📄 Registro salvo em {run_out_path}")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())
