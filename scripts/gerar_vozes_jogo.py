#!/usr/bin/env python3
"""
gerar_vozes_jogo.py — Gera narrações em voz neural PT-BR gratuita (`edge-tts`)
para dilemas do jogo, convertidas para MP3 mono leve (`48 kbps`, `24 kHz`)
em `public/audio/dilemas/<id>.mp3`.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import tempfile
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent
PROJECT_ROOT = HERE.parent
DEFAULT_DILEMMAS = PROJECT_ROOT / "src" / "data" / "dilemmas-campinas.json"
DEFAULT_OUT_DIR = PROJECT_ROOT / "public" / "audio" / "dilemas"
EDGE_TTS_BIN = Path.home() / ".local" / "bin" / "edge-tts"
DEFAULT_VOICE = "pt-BR-AntonioNeural"

PILOT_DILEMMA_IDS = [
	"intro_acordar_praca",
	"enquadro_gcm_centro",
	"tuberculose_risco_latente",
	"pobreza_menstrual_rua",
	"cachorro_abrigo",
	"chuva_papelao_doenca",
	"aporofobia_campinas_nobre",
	"trabalho_escravizado_bico",
	"fianca_amigo_preso",
	"arquitetura_hostil_denuncia",
	"documento_perdido_chuva",
	"burocracia_fome_cras",
	"saude_mental_vinculo",
	"tentativa_abrigo_samim",
	"egresso_prisao_inicio",
	"mendicancia_vs_trabalho",
	"exilio-periferia",
	"chain_exclusao_01_ruptura",
	"chain_exclusao_02_samim",
	"chain_exclusao_03_rapa",
]


def _probe_audio(path: Path) -> dict[str, Any]:
	proc = subprocess.run(
		[
			"ffprobe",
			"-v",
			"error",
			"-show_entries",
			"format=duration,size,bit_rate",
			"-show_entries",
			"stream=codec_name,channels,sample_rate",
			"-of",
			"json",
			str(path),
		],
		capture_output=True,
		text=True,
		check=True,
	)
	return json.loads(proc.stdout or "{}")


def synthesize_dilemma_voice(
	dilemma: dict[str, Any],
	out_dir: Path,
	*,
	voice: str = DEFAULT_VOICE,
	edge_bin: Path = EDGE_TTS_BIN,
) -> dict[str, Any]:
	dilemma_id = str(dilemma["id"])
	title = str(dilemma.get("title") or "").strip()
	desc = str(dilemma.get("description") or "").strip()
	text = f"{title}. {desc}".strip()
	out_dir.mkdir(parents=True, exist_ok=True)
	dest = out_dir / f"{dilemma_id}.mp3"

	with tempfile.TemporaryDirectory(prefix="edge_voice_") as tmp:
		raw_mp3 = Path(tmp) / f"{dilemma_id}_raw.mp3"
		tts_cmd = [
			str(edge_bin),
			"--voice",
			voice,
			"--text",
			text,
			"--write-media",
			str(raw_mp3),
		]
		tts_proc = subprocess.run(tts_cmd, capture_output=True, text=True, check=False)
		if tts_proc.returncode != 0:
			raise RuntimeError(
				f"edge-tts falhou para {dilemma_id}: {tts_proc.stderr or tts_proc.stdout}"
			)

		ff_cmd = [
			"ffmpeg",
			"-y",
			"-v",
			"error",
			"-i",
			str(raw_mp3),
			"-vn",
			"-c:a",
			"libmp3lame",
			"-b:a",
			"48k",
			"-ac",
			"1",
			"-ar",
			"24000",
			str(dest),
		]
		ff_proc = subprocess.run(ff_cmd, capture_output=True, text=True, check=False)
		if ff_proc.returncode != 0:
			raise RuntimeError(
				f"ffmpeg falhou ao comprimir voz {dilemma_id}: {ff_proc.stderr or ff_proc.stdout}"
			)

	probe = _probe_audio(dest)
	fmt = probe.get("format") or {}
	return {
		"id": dilemma_id,
		"path": str(dest),
		"size_bytes": dest.stat().st_size,
		"duration_sec": round(float(fmt.get("duration") or 0.0), 2),
		"bit_rate": int(fmt.get("bit_rate") or 0),
		"voice": voice,
	}


def main() -> int:
	parser = argparse.ArgumentParser(
		description="Gera narrações em voz neural edge-tts para dilemas do Caminhos Brasil."
	)
	parser.add_argument(
		"--dilemmas",
		default=str(DEFAULT_DILEMMAS),
		help="Caminho do JSON de dilemas",
	)
	parser.add_argument(
		"--out-dir",
		default=str(DEFAULT_OUT_DIR),
		help="Diretório de saída em public/audio/dilemas",
	)
	parser.add_argument(
		"--voice",
		default=DEFAULT_VOICE,
		help=f"Voz PT-BR do edge-tts (padrão: {DEFAULT_VOICE})",
	)
	parser.add_argument(
		"--ids",
		nargs="*",
		help="Lista opcional de IDs de dilemas (padrão: lote piloto de 5)",
	)
	parser.add_argument(
		"--all",
		action="store_true",
		help="Gera áudios para todos os dilemas do JSON",
	)
	parser.add_argument(
		"--skip-existing",
		action="store_true",
		help="Pula arquivos .mp3 já existentes no diretório de saída",
	)
	args = parser.parse_args()

	if not EDGE_TTS_BIN.exists():
		raise SystemExit(f"edge-tts não encontrado em {EDGE_TTS_BIN}")

	all_dilemmas: list[dict[str, Any]] = json.loads(
		Path(args.dilemmas).read_text(encoding="utf-8")
	)
	by_id = {d["id"]: d for d in all_dilemmas if "id" in d}

	if args.all:
		target_ids = [d["id"] for d in all_dilemmas if "id" in d]
	elif args.ids:
		target_ids = args.ids
	else:
		target_ids = PILOT_DILEMMA_IDS

	missing = [did for did in target_ids if did not in by_id]
	if missing:
		raise SystemExit(f"IDs de dilemas não encontrados: {missing}")

	out_dir = Path(args.out_dir)
	results = []
	for did in target_ids:
		dest = out_dir / f"{did}.mp3"
		if args.skip_existing and dest.exists() and dest.stat().st_size > 0:
			probe = _probe_audio(dest)
			fmt = probe.get("format") or {}
			results.append(
				{
					"id": did,
					"path": str(dest),
					"size_bytes": dest.stat().st_size,
					"duration_sec": round(float(fmt.get("duration") or 0.0), 2),
					"bit_rate": int(fmt.get("bit_rate") or 0),
					"voice": args.voice,
					"skipped": True,
				}
			)
			continue
		results.append(synthesize_dilemma_voice(by_id[did], out_dir, voice=args.voice))
	print(json.dumps({"generated": results}, ensure_ascii=False, indent=2))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())
