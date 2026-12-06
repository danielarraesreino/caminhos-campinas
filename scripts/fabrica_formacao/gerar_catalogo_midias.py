#!/usr/bin/env python3
"""
gerar_catalogo_midias.py — Audita mídias geradas por módulo e produz manifesto determinístico.

Verifica duração e streams de arquivos de áudio (.mp3, .m4a, .wav, .ogg) e vídeo (.mp4, .webm)
com `ffprobe` (quando disponível no PATH) e confirma presença de arquivos estáticos (slides PDF,
infográficos, mapas mentais) antes de gerar um manifesto JSON pronto para ativar no catálogo.

Uso:
  python3 scripts/fabrica_formacao/gerar_catalogo_midias.py \
    --media-dir public/formacao-midias \
    --output scripts/fabrica_formacao/midias_manifest.json
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import subprocess
from pathlib import Path
from typing import Any

AUDIO_EXTS = {".mp3", ".m4a", ".wav", ".ogg"}
VIDEO_EXTS = {".mp4", ".webm"}
SLIDE_EXTS = {".pdf"}
IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".svg"}


def sha256_file(path: Path) -> str:
	h = hashlib.sha256()
	with path.open("rb") as f:
		for chunk in iter(lambda: f.read(65536), b""):
			h.update(chunk)
	return h.hexdigest()


def probe_media_duration(path: Path) -> dict[str, Any]:
	"""Executa ffprobe quando disponível e retorna status técnico do arquivo."""
	ffprobe_bin = shutil.which("ffprobe")
	if not ffprobe_bin:
		return {
			"ffprobe_checked": False,
			"valid": path.stat().st_size > 0,
			"reason": "ffprobe indisponível no ambiente",
		}

	cmd = [
		ffprobe_bin,
		"-v",
		"error",
		"-show_entries",
		"format=duration:stream=codec_type,codec_name",
		"-of",
		"json",
		str(path),
	]
	proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
	if proc.returncode != 0:
		return {
			"ffprobe_checked": True,
			"valid": False,
			"reason": proc.stderr.strip() or "ffprobe retornou erro",
		}

	info = json.loads(proc.stdout or "{}")
	duration_str = info.get("format", {}).get("duration")
	streams = info.get("streams", [])
	try:
		duration = float(duration_str) if duration_str is not None else 0.0
	except ValueError:
		duration = 0.0

	valid = duration > 0 and len(streams) > 0
	return {
		"ffprobe_checked": True,
		"valid": valid,
		"duration_seconds": round(duration, 2),
		"codecs": [s.get("codec_name") for s in streams if s.get("codec_name")],
	}


def build_media_manifest(
	media_dir: Path, base_public_url: str = "/formacao-midias"
) -> dict[str, Any]:
	"""Varre subpastas `<slug>/` em `media_dir` e monta manifesto determinístico."""
	modules: dict[str, Any] = {}
	if not media_dir.exists():
		return {"base_public_url": base_public_url, "modules": modules}

	for mod_dir in sorted(p for p in media_dir.iterdir() if p.is_dir()):
		slug = mod_dir.name
		entry: dict[str, Any] = {
			"statusMidia": "em_producao",
			"files": [],
		}
		valid_urls: dict[str, str] = {}

		for file_path in sorted(p for p in mod_dir.iterdir() if p.is_file()):
			ext = file_path.suffix.lower()
			stem = file_path.stem.lower()
			url = f"{base_public_url.rstrip('/')}/{slug}/{file_path.name}"
			meta: dict[str, Any] = {
				"filename": file_path.name,
				"size_bytes": file_path.stat().st_size,
				"sha256": sha256_file(file_path),
			}

			if ext in AUDIO_EXTS or ext in VIDEO_EXTS:
				probe = probe_media_duration(file_path)
				meta.update(probe)
				if probe["valid"]:
					if ext in AUDIO_EXTS:
						valid_urls.setdefault("audioUrl", url)
					else:
						valid_urls.setdefault("videoUrl", url)
			elif ext in SLIDE_EXTS:
				meta["valid"] = file_path.stat().st_size > 0
				if meta["valid"]:
					valid_urls.setdefault("slidesUrl", url)
			elif ext in IMAGE_EXTS:
				meta["valid"] = file_path.stat().st_size > 0
				if meta["valid"]:
					if "mapa" in stem:
						valid_urls.setdefault("mapaMentalUrl", url)
					else:
						valid_urls.setdefault("infograficoUrl", url)
			else:
				meta["valid"] = False

			entry["files"].append(meta)

		if valid_urls:
			entry["statusMidia"] = "disponivel"
			entry.update(valid_urls)
		modules[slug] = entry

	return {
		"base_public_url": base_public_url,
		"modules": modules,
	}


def main() -> int:
	parser = argparse.ArgumentParser(
		description="Audita arquivos multimídia dos módulos da Escola Aberta."
	)
	parser.add_argument("--media-dir", required=True, help="Diretório raiz das mídias por slug")
	parser.add_argument("--output", required=True, help="Caminho do manifesto JSON")
	parser.add_argument(
		"--base-url",
		default="/formacao-midias",
		help="Prefixo público das URLs geradas",
	)
	args = parser.parse_args()

	manifest = build_media_manifest(Path(args.media_dir), base_public_url=args.base_url)
	out_path = Path(args.output)
	out_path.parent.mkdir(parents=True, exist_ok=True)
	out_path.write_text(
		json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
		encoding="utf-8",
	)
	print(f"Manifesto gravado em {out_path} ({len(manifest['modules'])} módulo(s)).")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())
