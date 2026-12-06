#!/usr/bin/env python3
"""
remover_logo_notebooklm.py — Remoção automática do selo/marca d'água do NotebookLM
para os módulos futuros da Escola Aberta Caminhos Brasil (Módulos 2 a 8).

Regra do coordenador (06/12/2026):
  - Módulos futuros (M2–M8): zero logo NotebookLM em vídeos (.mp4), infográficos (.png)
    e slides (.pdf).
  - Módulo 1 piloto (`o-estar-na-rua`): preservado intacto por padrão (trava explícita).
"""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import tempfile
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

PROTECTED_PILOT_DIR_NAME = "o-estar-na-rua"


def compute_image_logo_box(
	width: int, height: int, preset: str = "infographic"
) -> tuple[int, int, int, int]:
	"""Calcula caixa normalizada `(x1, y1, x2, y2)` para imagem ou slide."""
	if preset == "slide":
		x1 = int(width * 0.912)
		x2 = min(width - 2, int(width * 0.996))
		y1 = int(height * 0.966)
		y2 = min(height - 2, int(height * 0.992))
	elif preset == "infographic":
		x1 = int(width * 0.916)
		x2 = min(width - 2, int(width * 0.998))
		y1 = int(height * 0.974)
		y2 = min(height - 2, int(height * 0.995))
	else:
		raise ValueError(f"Preset de imagem desconhecido: {preset}")

	x1 = max(1, min(x1, width - 3))
	y1 = max(1, min(y1, height - 3))
	x2 = max(x1, min(x2, width - 2))
	y2 = max(y1, min(y2, height - 2))
	return x1, y1, x2, y2


def compute_video_logo_box(width: int, height: int) -> tuple[int, int, int, int]:
	"""Calcula caixa `(x, y, bw, bh)` interna à moldura do vídeo para `ffmpeg delogo`."""
	x = max(1, int(width * 0.890))
	y = max(1, int(height * 0.956))
	bw = min(int(width * 0.106), width - x - 4)
	bh = min(int(height * 0.036), height - y - 5)

	x = min(max(1, x), width - 6)
	y = min(max(1, y), height - 6)
	bw = max(4, min(bw, width - x - 2))
	bh = max(4, min(bh, height - y - 2))
	return x, y, bw, bh


def _interpolate_box_rgb(
	arr: np.ndarray, x1: int, y1: int, x2: int, y2: int
) -> np.ndarray:
	"""Interpolação 2D por distância inversa a partir das 4 bordas limpas externas."""
	if arr.ndim != 3 or arr.shape[2] < 3:
		raise ValueError(f"Array de imagem inválido com shape {arr.shape}")

	h, w, _ = arr.shape
	x1 = max(1, int(x1))
	y1 = max(1, int(y1))
	x2 = min(w - 2, int(x2))
	y2 = min(h - 2, int(y2))
	if x1 > x2 or y1 > y2:
		return arr.copy()

	out = arr.copy()
	rgb = arr[:, :, :3].astype(np.float64)

	ys = np.arange(y1, y2 + 1, dtype=np.float64)[:, None]
	xs = np.arange(x1, x2 + 1, dtype=np.float64)[None, :]

	w_top = 1.0 / (ys - (y1 - 1))
	w_bot = 1.0 / ((y2 + 1) - ys)
	w_left = 1.0 / (xs - (x1 - 1))
	w_right = 1.0 / ((x2 + 1) - xs)

	top_vals = rgb[y1 - 1, x1 : x2 + 1][None, :, :]
	bot_vals = rgb[y2 + 1, x1 : x2 + 1][None, :, :]
	left_vals = rgb[y1 : y2 + 1, x1 - 1][:, None, :]
	right_vals = rgb[y1 : y2 + 1, x2 + 1][:, None, :]

	weight_sum = (w_top + w_bot + w_left + w_right)[:, :, None]
	blended = (
		w_top[:, :, None] * top_vals
		+ w_bot[:, :, None] * bot_vals
		+ w_left[:, :, None] * left_vals
		+ w_right[:, :, None] * right_vals
	) / weight_sum

	out[y1 : y2 + 1, x1 : x2 + 1, :3] = np.clip(np.rint(blended), 0, 255).astype(
		np.uint8
	)
	return out


def strip_logo_image(
	path: Path, out_path: Path | None = None, preset: str = "infographic"
) -> dict[str, Any]:
	"""Remove a marca d'água de PNG/imagem preservando o modo RGB/RGBA."""
	dest = out_path or path
	dest.parent.mkdir(parents=True, exist_ok=True)

	with Image.open(path) as im:
		target_mode = "RGBA" if "A" in im.getbands() else "RGB"
		converted = im if im.mode == target_mode else im.convert(target_mode)
		arr = np.array(converted)

	h, w = arr.shape[:2]
	x1, y1, x2, y2 = compute_image_logo_box(w, h, preset=preset)
	cleaned = _interpolate_box_rgb(arr, x1, y1, x2, y2)
	out_img = Image.fromarray(cleaned, mode=target_mode)

	fd, tmp_name = tempfile.mkstemp(
		dir=dest.parent, prefix=f".{dest.stem}_", suffix=dest.suffix or ".png"
	)
	os.close(fd)
	tmp_path = Path(tmp_name)
	try:
		out_img.save(tmp_path)
		os.replace(tmp_path, dest)
	except Exception:
		tmp_path.unlink(missing_ok=True)
		raise

	return {
		"path": str(dest),
		"kind": "image",
		"preset": preset,
		"mode": target_mode,
		"width": w,
		"height": h,
		"box": [x1, y1, x2, y2],
		"ok": True,
	}


def strip_logo_pdf(
	path: Path, out_path: Path | None = None, dpi: int = 72, quality: int = 92
) -> dict[str, Any]:
	"""Renderiza páginas via Ghostscript, remove o selo de slide e recompõe o PDF."""
	dest = out_path or path
	dest.parent.mkdir(parents=True, exist_ok=True)

	with tempfile.TemporaryDirectory(prefix="nlm_pdf_") as tmp:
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
			str(path),
		]
		proc = subprocess.run(gs_cmd, capture_output=True, text=True, check=False)
		if proc.returncode != 0:
			raise RuntimeError(
				f"Ghostscript falhou ao renderizar {path}: {proc.stderr or proc.stdout}"
			)

		page_files = sorted(tmp_dir.glob("page_*.png"))
		if not page_files:
			raise RuntimeError(f"Nenhuma página renderizada de {path}")

		cleaned_pages: list[Image.Image] = []
		first_box: list[int] | None = None
		for page_file in page_files:
			with Image.open(page_file) as pim:
				rgb_img = pim if pim.mode == "RGB" else pim.convert("RGB")
				arr = np.array(rgb_img)
			h, w = arr.shape[:2]
			x1, y1, x2, y2 = compute_image_logo_box(w, h, preset="slide")
			if first_box is None:
				first_box = [x1, y1, x2, y2]
			cleaned_arr = _interpolate_box_rgb(arr, x1, y1, x2, y2)
			cleaned_pages.append(Image.fromarray(cleaned_arr, mode="RGB"))

		fd, tmp_name = tempfile.mkstemp(
			dir=dest.parent, prefix=f".{dest.stem}_", suffix=".pdf"
		)
		os.close(fd)
		tmp_pdf = Path(tmp_name)
		try:
			first, rest = cleaned_pages[0], cleaned_pages[1:]
			first.save(
				tmp_pdf,
				"PDF",
				resolution=float(dpi),
				save_all=True,
				append_images=rest,
				quality=quality,
			)
			os.replace(tmp_pdf, dest)
		except Exception:
			tmp_pdf.unlink(missing_ok=True)
			raise

	return {
		"path": str(dest),
		"kind": "pdf",
		"pages": len(page_files),
		"dpi": dpi,
		"box": first_box,
		"ok": True,
	}


def _probe_video_stream(path: Path) -> dict[str, Any]:
	cmd = [
		"ffprobe",
		"-v",
		"error",
		"-select_streams",
		"v:0",
		"-show_entries",
		"stream=width,height,codec_name,duration",
		"-of",
		"json",
		str(path),
	]
	proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
	if proc.returncode != 0:
		raise RuntimeError(
			f"ffprobe falhou ao ler vídeo {path}: {proc.stderr or proc.stdout}"
		)
	payload = json.loads(proc.stdout or "{}")
	streams = payload.get("streams") or []
	if not streams:
		raise RuntimeError(f"Nenhum stream de vídeo encontrado em {path}")
	return streams[0]


def strip_logo_video(path: Path, out_path: Path | None = None) -> dict[str, Any]:
	"""Remove a marca d'água de vídeo MP4 via `ffmpeg delogo` preservando áudio."""
	dest = out_path or path
	dest.parent.mkdir(parents=True, exist_ok=True)

	stream = _probe_video_stream(path)
	w = int(stream["width"])
	h = int(stream["height"])
	x, y, bw, bh = compute_video_logo_box(w, h)

	fd, tmp_name = tempfile.mkstemp(
		dir=dest.parent, prefix=f".{dest.stem}_", suffix=".mp4"
	)
	os.close(fd)
	tmp_mp4 = Path(tmp_name)
	try:
		cmd = [
			"ffmpeg",
			"-y",
			"-v",
			"error",
			"-i",
			str(path),
			"-vf",
			f"delogo=x={x}:y={y}:w={bw}:h={bh}",
			"-c:v",
			"libx264",
			"-preset",
			"medium",
			"-crf",
			"20",
			"-pix_fmt",
			"yuv420p",
			"-c:a",
			"copy",
			"-movflags",
			"+faststart",
			str(tmp_mp4),
		]
		proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
		if proc.returncode != 0:
			raise RuntimeError(
				f"ffmpeg delogo falhou para {path}: {proc.stderr or proc.stdout}"
			)
		os.replace(tmp_mp4, dest)
	except Exception:
		tmp_mp4.unlink(missing_ok=True)
		raise

	verified = _probe_video_stream(dest)
	return {
		"path": str(dest),
		"kind": "video",
		"width": int(verified["width"]),
		"height": int(verified["height"]),
		"codec": verified.get("codec_name"),
		"box": [x, y, bw, bh],
		"ok": True,
	}


def strip_logos_in_dir(
	media_dir: Path, *, allow_mod01: bool = False
) -> dict[str, Any]:
	"""Remove selo NotebookLM de `.mp4`, `.png` e `.pdf` em `media_dir`, protegendo o Módulo 1."""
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
		processed.append(strip_logo_video(mp4_file))
	for png_file in sorted(media_dir.glob("*.png")):
		processed.append(strip_logo_image(png_file, preset="infographic"))
	for pdf_file in sorted(media_dir.glob("*.pdf")):
		processed.append(strip_logo_pdf(pdf_file))

	return {
		"skipped": False,
		"media_dir": str(media_dir),
		"processed": processed,
	}


def main() -> int:
	parser = argparse.ArgumentParser(
		description="Remove selo/marca d'água do NotebookLM de mídias da Escola Aberta."
	)
	target_group = parser.add_mutually_exclusive_group(required=True)
	target_group.add_argument("--dir", help="Diretório do módulo a limpar")
	target_group.add_argument("--file", help="Arquivo único (.png, .pdf ou .mp4) a limpar")
	parser.add_argument(
		"--preset",
		default="infographic",
		choices=("infographic", "slide"),
		help="Preset de caixa para imagens (--file .png)",
	)
	parser.add_argument(
		"--allow-mod01",
		action="store_true",
		help="Sobrescreve a trava de proteção do piloto o-estar-na-rua (não recomendado)",
	)
	args = parser.parse_args()

	if args.dir:
		target_dir = Path(args.dir)
		report = strip_logos_in_dir(target_dir, allow_mod01=args.allow_mod01)
		print(json.dumps(report, ensure_ascii=False, indent=2))
		return 0

	target_file = Path(args.file)
	if (
		target_file.resolve().parent.name == PROTECTED_PILOT_DIR_NAME
		and not args.allow_mod01
	):
		print(
			json.dumps(
				{
					"skipped": True,
					"reason": "Módulo 1 atual preservado conforme regra do coordenador",
					"path": str(target_file),
				},
				ensure_ascii=False,
				indent=2,
			)
		)
		return 0

	ext = target_file.suffix.lower()
	if ext == ".png":
		res = strip_logo_image(target_file, preset=args.preset)
	elif ext == ".pdf":
		res = strip_logo_pdf(target_file)
	elif ext == ".mp4":
		res = strip_logo_video(target_file)
	else:
		raise SystemExit(f"Extensão não suportada: {target_file.suffix}")

	print(json.dumps(res, ensure_ascii=False, indent=2))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())
