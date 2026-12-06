#!/usr/bin/env python3
"""
publicar_r2.py — Publica mídias otimizadas da Escola Aberta para Cloudflare R2 via `rclone`.

Uso típico:
  python3 scripts/fabrica_formacao/publicar_r2.py --dry-run
  python3 scripts/fabrica_formacao/publicar_r2.py --remote r2_caminhos:caminhos-brasil-midias
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
PROJECT_ROOT = HERE.parent.parent
DEFAULT_MEDIA_DIR = PROJECT_ROOT / "public" / "formacao-midias"
RCLONE_BIN = Path.home() / "bin" / "rclone"
MAX_UNOPTIMIZED_MP4_BYTES = 20 * 1024 * 1024  # 20 MiB


def list_configured_remotes(rclone_bin: Path = RCLONE_BIN) -> list[str]:
	if not rclone_bin.exists():
		return []
	proc = subprocess.run(
		[str(rclone_bin), "listremotes"],
		capture_output=True,
		text=True,
		check=False,
	)
	if proc.returncode != 0:
		return []
	return [line.strip().rstrip(":") for line in proc.stdout.splitlines() if line.strip()]


def build_rclone_cmd(
	local_dir: Path,
	remote_target: str,
	*,
	rclone_bin: Path = RCLONE_BIN,
	dry_run: bool = False,
) -> list[str]:
	cmd = [
		str(rclone_bin),
		"copy",
		str(local_dir),
		remote_target.rstrip("/") + "/formacao-midias",
		"--header-upload",
		"Cache-Control: public, max-age=31536000, immutable",
		"--progress",
	]
	if dry_run:
		cmd.append("--dry-run")
	return cmd


def main() -> int:
	parser = argparse.ArgumentParser(
		description="Envia mídias da Escola Aberta para bucket Cloudflare R2 via rclone."
	)
	parser.add_argument(
		"--dir",
		default=str(DEFAULT_MEDIA_DIR),
		help="Diretório raiz das mídias locais (padrão: public/formacao-midias)",
	)
	parser.add_argument(
		"--remote",
		default="r2_caminhos:caminhos-brasil-midias",
		help="Destino rclone R2 no formato <remote>:<bucket>",
	)
	parser.add_argument(
		"--dry-run",
		action="store_true",
		help="Mostra o comando sem enviar arquivos",
	)
	parser.add_argument(
		"--allow-large",
		action="store_true",
		help="Permite enviar MP4 > 20 MiB sem otimização prévia",
	)
	args = parser.parse_args()

	local_dir = Path(args.dir)
	if not local_dir.exists():
		raise SystemExit(f"Diretório não encontrado: {local_dir}")

	large_mp4s = [
		p for p in sorted(local_dir.rglob("*.mp4")) if p.stat().st_size > MAX_UNOPTIMIZED_MP4_BYTES
	]
	if large_mp4s and not args.allow_large and not args.dry_run:
		names = ", ".join(f"{p.name} ({p.stat().st_size // (1024*1024)} MiB)" for p in large_mp4s)
		raise SystemExit(
			f"MP4 acima de 20 MiB detectado ({names}). Otimize antes com otimizar_midias.py ou use --allow-large."
		)

	cmd = build_rclone_cmd(local_dir, args.remote, dry_run=args.dry_run)
	if args.dry_run:
		print(json.dumps({"dry_run": True, "command": cmd, "large_mp4s": [str(p) for p in large_mp4s]}, ensure_ascii=False, indent=2))
		return 0

	if not RCLONE_BIN.exists():
		raise SystemExit(f"rclone não encontrado em {RCLONE_BIN}")

	remote_name = args.remote.split(":", 1)[0]
	remotes = list_configured_remotes()
	if remote_name not in remotes:
		print(
			f"Remote rclone '{remote_name}' ainda não configurado. Remotes disponíveis: {remotes}.\n"
			"Configure no terminal com `rclone config` (tipo s3 -> Cloudflare R2) e tente novamente.",
			file=sys.stderr,
		)
		return 1

	proc = subprocess.run(cmd, check=False)
	return proc.returncode


if __name__ == "__main__":
	raise SystemExit(main())
