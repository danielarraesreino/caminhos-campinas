#!/usr/bin/env python3
"""
otimizar_midias.py — Otimização automática de tamanho/bitrate para mídias da
Escola Aberta Caminhos Brasil (Módulos 2 a 8), preservando nitidez de slides/voz.

Regras:
  - Módulo 1 piloto (`o-estar-na-rua`) tem trava de proteção explícita por padrão.
  - Em módulos futuros (`M2–M8`), comprime vídeo explicativo (`stillimage`, `12 fps`,
    `CRF 30`, AAC mono `56k`), áudio/podcast (`AAC mono 48k`) e slides PDF (`dpi 72`, `q=82`).
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import tempfile
from pathlib import Path
from typing import Any

from PIL import Image

PROTECTED_PILOT_DIR_NAME = "o-estar-na-rua"


def _probe_media(path: Path) -> dict[str, Any]:
	cmd = [
		"ffprobe",
		"-v",
		"error",
		"-show_entries",
		"format=duration,size,bit_rate",
		"-show_entries",
		"stream=codec_type,codec_name,width,height,r_frame_rate,bit_rate,channels,sample_rate",
		"-of",
		"json",
		str(path),
	]
	proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
	if proc.returncode != 0:
		raise RuntimeError(
			f"ffprobe falhou para {path}: {proc.stderr or proc.stdout}"
		)
	return json.loads(proc.stdout or "{}")


def _calc_reduction_pct(before: int, after: int) -> float:
	if before <= 0:
		return 0.0
	return round(((before - after) / before) * 100.0, 2)


def optimize_video_stillimage(
	src: Path,
	out_path: Path | None = None,
	*,
	fps: int = 12,
	crf: int = 30,
	audio_bitrate: str = "56k",
) -> dict[str, Any]:
	"""Otimiza vídeo de slides/explicação com `-tune stillimage` e áudio mono."""
	dest = out_path or src
	in_place = out_path is None or out_path.resolve() == src.resolve()
	dest.parent.mkdir(parents=True, exist_ok=True)
	size_before = src.stat().st_size

	fd, tmp_name = tempfile.mkstemp(
		dir=dest.parent, prefix=f".{dest.stem}_opt_", suffix=".mp4"
	)
	os.close(fd)
	tmp_mp4 = Path(tmp_name)

	kept_original = False
	try:
		cmd = [
			"ffmpeg",
			"-y",
			"-v",
			"error",
			"-i",
			str(src),
			"-r",
			str(fps),
			"-c:v",
			"libx264",
			"-tune",
			"stillimage",
			"-preset",
			"medium",
			"-crf",
			str(crf),
			"-g",
			"120",
			"-pix_fmt",
			"yuv420p",
			"-c:a",
			"aac",
			"-b:a",
			audio_bitrate,
			"-ac",
			"1",
			"-movflags",
			"+faststart",
			str(tmp_mp4),
		]
		proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
		if proc.returncode != 0:
			raise RuntimeError(
				f"ffmpeg falhou ao otimizar {src}: {proc.stderr or proc.stdout}"
			)

		tmp_size = tmp_mp4.stat().st_size
		if in_place and tmp_size >= size_before:
			tmp_mp4.unlink(missing_ok=True)
			kept_original = True
		else:
			os.replace(tmp_mp4, dest)
	except Exception:
		tmp_mp4.unlink(missing_ok=True)
		raise

	probe = _probe_media(dest)
	fmt = probe.get("format") or {}
	video_stream = next(
		(s for s in probe.get("streams") or [] if s.get("codec_type") == "video"),
		{},
	)
	size_after = dest.stat().st_size

	return {
		"ok": True,
		"kind": "video",
		"src": str(src),
		"dest": str(dest),
		"size_before": size_before,
		"size_after": size_after,
		"reduction_pct": _calc_reduction_pct(size_before, size_after),
		"kept_original": kept_original,
		"duration": float(fmt.get("duration") or 0.0),
		"width": int(video_stream.get("width") or 0),
		"height": int(video_stream.get("height") or 0),
		"bit_rate": int(fmt.get("bit_rate") or 0),
	}


def optimize_audio_voice(
	src: Path,
	out_path: Path | None = None,
	*,
	bitrate: str = "48k",
) -> dict[str, Any]:
	"""Otimiza podcast/áudio falado para AAC mono `48k` com faststart."""
	dest = out_path or src
	in_place = out_path is None or out_path.resolve() == src.resolve()
	dest.parent.mkdir(parents=True, exist_ok=True)
	size_before = src.stat().st_size

	fd, tmp_name = tempfile.mkstemp(
		dir=dest.parent, prefix=f".{dest.stem}_opt_", suffix=".m4a"
	)
	os.close(fd)
	tmp_m4a = Path(tmp_name)

	kept_original = False
	try:
		cmd = [
			"ffmpeg",
			"-y",
			"-v",
			"error",
			"-i",
			str(src),
			"-vn",
			"-c:a",
			"aac",
			"-b:a",
			bitrate,
			"-ac",
			"1",
			"-movflags",
			"+faststart",
			str(tmp_m4a),
		]
		proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
		if proc.returncode != 0:
			raise RuntimeError(
				f"ffmpeg falhou ao otimizar áudio {src}: {proc.stderr or proc.stdout}"
			)

		tmp_size = tmp_m4a.stat().st_size
		if in_place and tmp_size >= size_before:
			tmp_m4a.unlink(missing_ok=True)
			kept_original = True
		else:
			os.replace(tmp_m4a, dest)
	except Exception:
		tmp_m4a.unlink(missing_ok=True)
		raise

	probe = _probe_media(dest)
	fmt = probe.get("format") or {}
	size_after = dest.stat().st_size

	return {
		"ok": True,
		"kind": "audio",
		"src": str(src),
		"dest": str(dest),
		"size_before": size_before,
		"size_after": size_after,
		"reduction_pct": _calc_reduction_pct(size_before, size_after),
		"kept_original": kept_original,
		"duration": float(fmt.get("duration") or 0.0),
		"bit_rate": int(fmt.get("bit_rate") or 0),
	}


def optimize_pdf_slides(
	src: Path,
	out_path: Path | None = None,
	*,
	dpi: int = 72,
	quality: int = 82,
) -> dict[str, Any]:
	"""Recompacta slides PDF via Ghostscript + PIL JPEG quality, preservando páginas."""
	dest = out_path or src
	in_place = out_path is None or out_path.resolve() == src.resolve()
	dest.parent.mkdir(parents=True, exist_ok=True)
	size_before = src.stat().st_size

	kept_original = False
	pages_count = 0
	with tempfile.TemporaryDirectory(prefix="opt_pdf_") as tmp:
		tmp_dir = Path(tmp)
		pattern = str(tmp_dir / "page_%04d.png")
		gs_cmd = [
			"gs",
			"-q",
			"-dNOPAUSE",
			"-dBATCH",
			"-sDEVICE=png16m",
			f"-r{dpi}",
			f"-sOutputFile={pattern}",
			str(src),
		]
		proc = subprocess.run(gs_cmd, capture_output=True, text=True, check=False)
		if proc.returncode != 0:
			raise RuntimeError(
				f"Ghostscript falhou ao otimizar {src}: {proc.stderr or proc.stdout}"
			)

		page_files = sorted(tmp_dir.glob("page_*.png"))
		if not page_files:
			raise RuntimeError(f"Nenhuma página renderizada de {src}")
		pages_count = len(page_files)

		rgb_pages: list[Image.Image] = []
		for pf in page_files:
			with Image.open(pf) as im:
				rgb_pages.append(im.convert("RGB"))

		fd, tmp_name = tempfile.mkstemp(
			dir=dest.parent, prefix=f".{dest.stem}_opt_", suffix=".pdf"
		)
		os.close(fd)
		tmp_pdf = Path(tmp_name)
		try:
			first, rest = rgb_pages[0], rgb_pages[1:]
			first.save(
				tmp_pdf,
				"PDF",
				resolution=float(dpi),
				save_all=True,
				append_images=rest,
				quality=quality,
			)
			tmp_size = tmp_pdf.stat().st_size
			if in_place and tmp_size >= size_before:
				tmp_pdf.unlink(missing_ok=True)
				kept_original = True
			else:
				os.replace(tmp_pdf, dest)
		except Exception:
			tmp_pdf.unlink(missing_ok=True)
			raise

	size_after = dest.stat().st_size
	return {
		"ok": True,
		"kind": "pdf",
		"src": str(src),
		"dest": str(dest),
		"size_before": size_before,
		"size_after": size_after,
		"reduction_pct": _calc_reduction_pct(size_before, size_after),
		"kept_original": kept_original,
		"pages": pages_count,
		"dpi": dpi,
		"quality": quality,
	}


def optimize_media_in_dir(
	media_dir: Path,
	*,
	allow_mod01: bool = False,
	fps: int = 12,
	crf: int = 30,
) -> dict[str, Any]:
	"""Otimiza `.mp4`, `.m4a` e `.pdf` no diretório do módulo, protegendo o Módulo 1."""
	resolved = media_dir.resolve()
	if resolved.name == PROTECTED_PILOT_DIR_NAME and not allow_mod01:
		return {
			"skipped": True,
			"reason": "Módulo 1 atual preservado conforme regra do coordenador",
			"media_dir": str(media_dir),
			"processed": [],
		}

	if not media_dir.exists():
		return {
			"skipped": True,
			"reason": f"Diretório não encontrado: {media_dir}",
			"media_dir": str(media_dir),
			"processed": [],
		}

	processed: list[dict[str, Any]] = []
	for mp4_file in sorted(media_dir.glob("*.mp4")):
		processed.append(optimize_video_stillimage(mp4_file, fps=fps, crf=crf))
	for m4a_file in sorted(media_dir.glob("*.m4a")):
		processed.append(optimize_audio_voice(m4a_file))
	for pdf_file in sorted(media_dir.glob("*.pdf")):
		processed.append(optimize_pdf_slides(pdf_file))

	return {
		"skipped": False,
		"media_dir": str(media_dir),
		"processed": processed,
	}


def main() -> int:
	parser = argparse.ArgumentParser(
		description="Otimiza mídias da Escola Aberta (vídeo stillimage, podcast mono e slides PDF)."
	)
	target_group = parser.add_mutually_exclusive_group(required=True)
	target_group.add_argument("--dir", help="Diretório do módulo a otimizar")
	target_group.add_argument(
		"--file", help="Arquivo único (.mp4, .m4a ou .pdf) a otimizar"
	)
	parser.add_argument(
		"--out",
		help="Caminho de saída opcional (somente com --file; nunca sobrescreve o original)",
	)
	parser.add_argument("--fps", type=int, default=12, help="FPS alvo para vídeo (padrão: 12)")
	parser.add_argument("--crf", type=int, default=30, help="CRF x264 para vídeo (padrão: 30)")
	parser.add_argument(
		"--allow-mod01",
		action="store_true",
		help="Sobrescreve a trava de proteção do piloto o-estar-na-rua (não recomendado)",
	)
	args = parser.parse_args()

	if args.dir:
		report = optimize_media_in_dir(
			Path(args.dir),
			allow_mod01=args.allow_mod01,
			fps=args.fps,
			crf=args.crf,
		)
		print(json.dumps(report, ensure_ascii=False, indent=2))
		return 0

	src_file = Path(args.file)
	out_file = Path(args.out) if args.out else None
	in_place_pilot = (
		src_file.resolve().parent.name == PROTECTED_PILOT_DIR_NAME
		and (out_file is None or out_file.resolve() == src_file.resolve())
	)
	if in_place_pilot and not args.allow_mod01:
		print(
			json.dumps(
				{
					"skipped": True,
					"reason": "Módulo 1 atual preservado conforme regra do coordenador",
					"path": str(src_file),
				},
				ensure_ascii=False,
				indent=2,
			)
		)
		return 0

	ext = src_file.suffix.lower()
	if ext == ".mp4":
		res = optimize_video_stillimage(src_file, out_file, fps=args.fps, crf=args.crf)
	elif ext == ".m4a":
		res = optimize_audio_voice(src_file, out_file)
	elif ext == ".pdf":
		res = optimize_pdf_slides(src_file, out_file)
	else:
		raise SystemExit(f"Extensão não suportada: {src_file.suffix}")

	print(json.dumps(res, ensure_ascii=False, indent=2))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())
