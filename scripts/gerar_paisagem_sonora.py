#!/usr/bin/env python3
"""
gerar_paisagem_sonora.py — Substitui os WAVs antigos de ruído branco (82% > 4 kHz)
por 4 loops MP3 suaves de 16s com crossfade circular e energia > 4 kHz < 8%.
"""

from __future__ import annotations

import json
import subprocess
import tempfile
import wave
from pathlib import Path
from typing import Any

import numpy as np

HERE = Path(__file__).resolve().parent
SOUNDS_DIR = HERE.parent / "public" / "sounds"
SR = 44100
LOOP_SEC = 16.0
XFADE_SEC = 1.5


def _write_wav(path: Path, samples: np.ndarray, sr: int = SR) -> None:
	clipped = np.clip(samples, -0.95, 0.95)
	pcm = (clipped * 32767.0).astype(np.int16)
	with wave.open(str(path), "wb") as wf:
		wf.setnchannels(1)
		wf.setsampwidth(2)
		wf.setframerate(sr)
		wf.writeframes(pcm.tobytes())


def _seamless_loop(raw_samples: np.ndarray, loop_sec: float = LOOP_SEC, xfade_sec: float = XFADE_SEC) -> np.ndarray:
	n_loop = int(round(loop_sec * SR))
	n_xf = int(round(xfade_sec * SR))
	if len(raw_samples) < n_loop + n_xf:
		raise ValueError("Amostras insuficientes para crossfade circular.")
	body = raw_samples[:n_loop].copy()
	tail = raw_samples[n_loop : n_loop + n_xf]
	t = np.linspace(0.0, np.pi / 2.0, n_xf, endpoint=False)
	fade_in = np.sin(t) ** 2
	fade_out = np.cos(t) ** 2
	body[:n_xf] = body[:n_xf] * fade_in + tail * fade_out
	return body


def _brown_noise(n: int, seed: int, leak: float = 0.992) -> np.ndarray:
	rng = np.random.default_rng(seed)
	white = rng.standard_normal(n)
	out = np.empty(n, dtype=np.float64)
	acc = 0.0
	for i in range(n):
		acc = acc * leak + white[i] * (1.0 - leak)
		out[i] = acc
	out -= np.mean(out)
	peak = np.max(np.abs(out)) or 1.0
	return out / peak


def _render_mp3(wav_path: Path, mp3_path: Path, af_filter: str) -> None:
	cmd = [
		"ffmpeg",
		"-y",
		"-v",
		"error",
		"-i",
		str(wav_path),
		"-af",
		af_filter,
		"-c:a",
		"libmp3lame",
		"-b:a",
		"48k",
		"-ac",
		"1",
		"-ar",
		str(SR),
		str(mp3_path),
	]
	proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
	if proc.returncode != 0:
		raise RuntimeError(f"ffmpeg falhou ao gerar {mp3_path}: {proc.stderr}")


def _measure_mp3(mp3_path: Path) -> dict[str, Any]:
	probe = subprocess.run(
		[
			"ffprobe",
			"-v",
			"error",
			"-show_entries",
			"format=duration,size,bit_rate",
			"-of",
			"json",
			str(mp3_path),
		],
		capture_output=True,
		text=True,
		check=True,
	)
	meta = json.loads(probe.stdout)["format"]

	with tempfile.TemporaryDirectory(prefix="fft_") as tmp:
		wav_check = Path(tmp) / "check.wav"
		subprocess.run(
			["ffmpeg", "-y", "-v", "error", "-i", str(mp3_path), str(wav_check)],
			check=True,
		)
		with wave.open(str(wav_check), "rb") as wf:
			sr = wf.getframerate()
			raw = wf.readframes(wf.getnframes())
		arr = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
		n_fft = min(len(arr), sr * 4)
		fft = np.abs(np.fft.rfft(arr[:n_fft]))
		freqs = np.fft.rfftfreq(n_fft, 1.0 / sr)
		tot = float(np.sum(fft**2)) + 1e-12
		high_pct = float(np.sum(fft[freqs >= 4000] ** 2) / tot) * 100.0
		rms = float(np.sqrt(np.mean(arr**2)))

	return {
		"file": str(mp3_path),
		"size_bytes": int(meta["size"]),
		"duration_sec": round(float(meta["duration"]), 2),
		"bit_rate": int(meta["bit_rate"]),
		"rms": round(rms, 4),
		"high_gt_4khz_pct": round(high_pct, 2),
	}


def build_all_soundscapes(sounds_dir: Path = SOUNDS_DIR) -> list[dict[str, Any]]:
	sounds_dir.mkdir(parents=True, exist_ok=True)
	total_sec = LOOP_SEC + XFADE_SEC
	n_total = int(round(total_sec * SR))
	t = np.arange(n_total, dtype=np.float64) / SR

	results: list[dict[str, Any]] = []
	with tempfile.TemporaryDirectory(prefix="soundscape_") as tmp:
		tmp_dir = Path(tmp)

		# 1. rain_soft.mp3 — chuva suave distante com leve ondulação e gotas filtradas
		rain_base = _brown_noise(n_total, seed=101, leak=0.985)
		rain_mod = 0.78 + 0.22 * np.sin(2 * np.pi * (1.0 / 8.0) * t)
		rng = np.random.default_rng(102)
		drops = np.zeros(n_total, dtype=np.float64)
		for pos in rng.integers(0, n_total - 2500, size=65):
			dt = np.arange(2200, dtype=np.float64) / SR
			freq = float(rng.uniform(320.0, 720.0))
			drops[pos : pos + 2200] += np.sin(2 * np.pi * freq * dt) * np.exp(-dt * 28.0) * 0.14
		rain_loop = _seamless_loop((rain_base * rain_mod * 0.36) + drops)
		rain_wav = tmp_dir / "rain_soft.wav"
		_write_wav(rain_wav, rain_loop)
		rain_mp3 = sounds_dir / "rain_soft.mp3"
		_render_mp3(rain_wav, rain_mp3, "highpass=f=85,lowpass=f=950,lowpass=f=1100,volume=0.85")
		results.append(_measure_mp3(rain_mp3))

		# 2. city_day.mp3 — murmúrio urbano distante diurno
		day_base = _brown_noise(n_total, seed=201, leak=0.994)
		day_mod = 0.65 + 0.35 * (0.5 + 0.5 * np.sin(2 * np.pi * (2.0 / 16.0) * t + 0.7))
		day_loop = _seamless_loop(day_base * day_mod * 0.40)
		day_wav = tmp_dir / "city_day.wav"
		_write_wav(day_wav, day_loop)
		day_mp3 = sounds_dir / "city_day.mp3"
		_render_mp3(day_wav, day_mp3, "highpass=f=60,lowpass=f=380,lowpass=f=420,volume=0.9")
		results.append(_measure_mp3(day_mp3))

		# 3. city_night.mp3 — madrugada calma com brisa leve
		night_base = _brown_noise(n_total, seed=301, leak=0.996)
		night_mod = 0.72 + 0.28 * np.sin(2 * np.pi * (1.0 / 16.0) * t)
		night_loop = _seamless_loop(night_base * night_mod * 0.32)
		night_wav = tmp_dir / "city_night.wav"
		_write_wav(night_wav, night_loop)
		night_mp3 = sounds_dir / "city_night.mp3"
		_render_mp3(night_wav, night_mp3, "highpass=f=55,lowpass=f=240,lowpass=f=280,volume=0.85")
		results.append(_measure_mp3(night_mp3))

		# 4. heartbeat_soft.mp3 — batimento cardíaco grave (~67.5 bpm, 18 ciclos em 16s)
		hb_loop = np.zeros(int(LOOP_SEC * SR), dtype=np.float64)
		period = int((LOOP_SEC / 18.0) * SR)
		for idx in range(18):
			start = idx * period
			# Lub
			len1 = int(0.13 * SR)
			if start + len1 < len(hb_loop):
				dt1 = np.arange(len1, dtype=np.float64) / SR
				f1 = 62.0 - 18.0 * (dt1 / 0.13)
				hb_loop[start : start + len1] += np.sin(2 * np.pi * f1 * dt1) * np.exp(-dt1 * 22.0) * 0.45
			# Dub
			dub_start = start + int(0.22 * SR)
			len2 = int(0.14 * SR)
			if dub_start + len2 < len(hb_loop):
				dt2 = np.arange(len2, dtype=np.float64) / SR
				f2 = 70.0 - 20.0 * (dt2 / 0.14)
				hb_loop[dub_start : dub_start + len2] += np.sin(2 * np.pi * f2 * dt2) * np.exp(-dt2 * 24.0) * 0.34
		hb_wav = tmp_dir / "heartbeat_soft.wav"
		_write_wav(hb_wav, hb_loop)
		hb_mp3 = sounds_dir / "heartbeat_soft.mp3"
		_render_mp3(hb_wav, hb_mp3, "highpass=f=35,lowpass=f=220")
		results.append(_measure_mp3(hb_mp3))

	return results


if __name__ == "__main__":
	report = build_all_soundscapes()
	print(json.dumps({"soundscapes": report}, ensure_ascii=False, indent=2))
