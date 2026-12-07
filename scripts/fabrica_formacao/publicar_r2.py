#!/usr/bin/env python3
"""
publicar_r2.py — Publica mídias otimizadas da Escola Aberta (e opcionalmente
micro-vídeos do jogo) para Cloudflare R2 via `rclone`.

Uso típico:
  python3 scripts/fabrica_formacao/publicar_r2.py --check-setup
  python3 scripts/fabrica_formacao/publicar_r2.py --dry-run --include-game-videos
  python3 scripts/fabrica_formacao/publicar_r2.py --include-game-videos --remote r2_caminhos:caminhos-brasil-midias
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any, Callable

HERE = Path(__file__).resolve().parent
PROJECT_ROOT = HERE.parent.parent
DEFAULT_MEDIA_DIR = PROJECT_ROOT / "public" / "formacao-midias"
DEFAULT_GAME_VIDEOS_DIR = PROJECT_ROOT / "public" / "videos" / "percalcos"
DEFAULT_CITIES_DIR = PROJECT_ROOT / "public" / "data" / "cities"
RCLONE_BIN = Path.home() / "bin" / "rclone"
DEFAULT_KEYCHAIN_SERVICE = "cloudflare-r2-caminhos"
MAX_UNOPTIMIZED_MP4_BYTES = 20 * 1024 * 1024  # 20 MiB


def _lookup_secret_tool(service: str, account: str) -> str | None:
	"""Lê uma credencial do chaveiro GNOME (`secret-tool`) sem gravá-la em disco."""
	if not shutil.which("secret-tool"):
		return None
	proc = subprocess.run(
		["secret-tool", "lookup", "service", service, "account", account],
		capture_output=True,
		text=True,
		check=False,
	)
	if proc.returncode != 0:
		return None
	value = proc.stdout.strip()
	return value or None


def build_rclone_env_from_keychain(
	remote_name: str,
	service: str = DEFAULT_KEYCHAIN_SERVICE,
	lookup_fn: Callable[[str, str], str | None] = _lookup_secret_tool,
) -> dict[str, str] | None:
	"""Monta variáveis `RCLONE_CONFIG_<REMOTE>_*` em memória a partir do chaveiro."""
	token = lookup_fn(service, "api")
	access_key_id = lookup_fn(service, "access_key_id")
	account_id = lookup_fn(service, "account_id")
	if not (token and access_key_id and account_id):
		return None

	remote_upper = re.sub(r"[^A-Za-z0-9]", "_", remote_name).upper()
	secret_key = hashlib.sha256(token.encode("utf-8")).hexdigest()
	prefix = f"RCLONE_CONFIG_{remote_upper}_"
	return {
		f"{prefix}TYPE": "s3",
		f"{prefix}PROVIDER": "Cloudflare",
		f"{prefix}ACCESS_KEY_ID": access_key_id,
		f"{prefix}SECRET_ACCESS_KEY": secret_key,
		f"{prefix}ENDPOINT": f"https://{account_id}.r2.cloudflarestorage.com",
		f"{prefix}ACL": "private",
	}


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
	remote_subdir: str = "formacao-midias",
	cache_control: str = "public, max-age=31536000, immutable",
) -> list[str]:
	cmd = [
		str(rclone_bin),
		"copy",
		str(local_dir),
		f"{remote_target.rstrip('/')}/{remote_subdir.strip('/')}",
		"--transfers",
		"16",
		"--checkers",
		"16",
		"--header-upload",
		f"Cache-Control: {cache_control}",
		"--progress",
	]
	if dry_run:
		cmd.append("--dry-run")
	return cmd


def inspect_setup(
	media_dir: Path,
	game_videos_dir: Path,
	remote_target: str,
	*,
	cities_dir: Path = DEFAULT_CITIES_DIR,
	rclone_bin: Path = RCLONE_BIN,
	keychain_service: str = DEFAULT_KEYCHAIN_SERVICE,
	lookup_fn: Callable[[str, str], str | None] = _lookup_secret_tool,
) -> dict[str, Any]:
	remote_name = remote_target.split(":", 1)[0]
	remotes = list_configured_remotes(rclone_bin)
	keychain_ready = (
		build_rclone_env_from_keychain(
			remote_name,
			service=keychain_service,
			lookup_fn=lookup_fn,
		)
		is not None
	)
	formacao_modules = (
		sorted(p.name for p in media_dir.iterdir() if p.is_dir())
		if media_dir.exists()
		else []
	)
	game_videos = (
		sorted(p.name for p in game_videos_dir.glob("*.mp4"))
		if game_videos_dir.exists()
		else []
	)
	city_packages = (
		sorted(p.name for p in cities_dir.glob("*.json"))
		if cities_dir.exists()
		else []
	)
	return {
		"rclone_exists": rclone_bin.exists(),
		"rclone_bin": str(rclone_bin),
		"configured_remotes": remotes,
		"keychain_ready": keychain_ready,
		"target_remote": remote_target,
		"remote_ready": (remote_name in remotes) or keychain_ready,
		"formacao_modules_ready": formacao_modules,
		"game_videos_ready": game_videos,
		"city_packages_ready": city_packages,
	}


def main() -> int:
	parser = argparse.ArgumentParser(
		description="Envia mídias da Escola Aberta e micro-vídeos para bucket Cloudflare R2 via rclone."
	)
	parser.add_argument(
		"--dir",
		default=str(DEFAULT_MEDIA_DIR),
		help="Diretório raiz das mídias locais (padrão: public/formacao-midias)",
	)
	parser.add_argument(
		"--game-videos-dir",
		default=str(DEFAULT_GAME_VIDEOS_DIR),
		help="Diretório de micro-vídeos do jogo (padrão: public/videos/percalcos)",
	)
	parser.add_argument(
		"--include-game-videos",
		action="store_true",
		help="Inclui envio de micro-vídeos do jogo para <remote>/videos/percalcos",
	)
	parser.add_argument(
		"--cities-dir",
		default=str(DEFAULT_CITIES_DIR),
		help="Diretório de pacotes municipais JSON (padrão: public/data/cities)",
	)
	parser.add_argument(
		"--include-cities",
		action="store_true",
		help="Inclui envio dos pacotes municipais JSON para <remote>/cities",
	)
	parser.add_argument(
		"--cities-only",
		action="store_true",
		help="Envia apenas os pacotes municipais JSON para <remote>/cities",
	)
	parser.add_argument(
		"--remote",
		default="r2_caminhos:caminhos-brasil-midias",
		help="Destino rclone R2 no formato <remote>:<bucket>",
	)
	parser.add_argument(
		"--check-setup",
		action="store_true",
		help="Inspeciona pré-requisitos locais (rclone, remotes e arquivos prontos) sem falha fatal",
	)
	parser.add_argument(
		"--dry-run",
		action="store_true",
		help="Mostra o(s) comando(s) sem enviar arquivos",
	)
	parser.add_argument(
		"--allow-large",
		action="store_true",
		help="Permite enviar MP4 > 20 MiB sem otimização prévia",
	)
	args = parser.parse_args()

	local_dir = Path(args.dir)
	game_videos_dir = Path(args.game_videos_dir)
	cities_dir = Path(args.cities_dir)

	if args.check_setup:
		report = inspect_setup(
			local_dir,
			game_videos_dir,
			args.remote,
			cities_dir=cities_dir,
		)
		print(json.dumps(report, ensure_ascii=False, indent=2))
		return 0

	commands: list[list[str]] = []
	large_mp4s: list[Path] = []

	if not args.cities_only:
		if not local_dir.exists():
			raise SystemExit(f"Diretório não encontrado: {local_dir}")

		large_mp4s = [
			p
			for p in sorted(local_dir.rglob("*.mp4"))
			if p.stat().st_size > MAX_UNOPTIMIZED_MP4_BYTES
		]
		if large_mp4s and not args.allow_large and not args.dry_run:
			names = ", ".join(
				f"{p.name} ({p.stat().st_size // (1024 * 1024)} MiB)" for p in large_mp4s
			)
			raise SystemExit(
				f"MP4 acima de 20 MiB detectado ({names}). Otimize antes com otimizar_midias.py ou use --allow-large."
			)

		commands.append(
			build_rclone_cmd(
				local_dir,
				args.remote,
				dry_run=args.dry_run,
				remote_subdir="formacao-midias",
			)
		)
		if args.include_game_videos and game_videos_dir.exists():
			commands.append(
				build_rclone_cmd(
					game_videos_dir,
					args.remote,
					dry_run=args.dry_run,
					remote_subdir="videos/percalcos",
				)
			)

	if args.include_cities or args.cities_only:
		if not cities_dir.exists():
			raise SystemExit(f"Diretório de cidades não encontrado: {cities_dir}")
		commands.append(
			build_rclone_cmd(
				cities_dir,
				args.remote,
				dry_run=args.dry_run,
				remote_subdir="cities",
				cache_control="public, max-age=86400",
			)
		)

	if args.dry_run:
		print(
			json.dumps(
				{
					"dry_run": True,
					"commands": commands,
					"large_mp4s": [str(p) for p in large_mp4s],
				},
				ensure_ascii=False,
				indent=2,
			)
		)
		return 0

	if not RCLONE_BIN.exists():
		raise SystemExit(f"rclone não encontrado em {RCLONE_BIN}")

	remote_name = args.remote.split(":", 1)[0]
	remotes = list_configured_remotes()
	run_env = dict(os.environ)
	if remote_name not in remotes:
		keychain_env = build_rclone_env_from_keychain(remote_name)
		if keychain_env:
			run_env.update(keychain_env)
		else:
			print(
				f"Remote rclone '{remote_name}' ainda não configurado nem encontrado no chaveiro "
				f"({DEFAULT_KEYCHAIN_SERVICE}). Remotes disponíveis: {remotes}.\n"
				"Configure via `secret-tool` ou `rclone config` (tipo s3 -> Cloudflare R2) e tente novamente.",
				file=sys.stderr,
			)
			return 1

	for cmd in commands:
		proc = subprocess.run(cmd, env=run_env, check=False)
		if proc.returncode != 0:
			return proc.returncode
	return 0


if __name__ == "__main__":
	raise SystemExit(main())
