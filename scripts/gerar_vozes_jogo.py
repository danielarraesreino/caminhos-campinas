#!/usr/bin/env python3
"""
gerar_vozes_jogo.py — Gera narrações em voz neural PT-BR gratuita (`edge-tts`)
para dilemas (com opções), desfechos e ações de turno do jogo em MP3 mono leve
(`48 kbps`, `24 kHz`) dentro de `public/audio/`.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import subprocess
import tempfile
import time
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent
PROJECT_ROOT = HERE.parent
DEFAULT_DILEMMAS = PROJECT_ROOT / "src" / "data" / "dilemmas-campinas.json"
DEFAULT_OUT_DIR = PROJECT_ROOT / "public" / "audio" / "dilemas"
EDGE_TTS_BIN = Path.home() / ".local" / "bin" / "edge-tts"
DEFAULT_VOICE = "pt-BR-AntonioNeural"

ACTION_OPTION_AUDIO_SCRIPTS: dict[str, str] = {
	"bom_prato": "Opção de alimentação: Bom Prato. Refeição quente a preço popular, recupera 30 de fome em 2 horas.",
	"doacao": "Opção de alimentação: Buscar Marmita ou Doação solidária na região, recupera 18 de fome em 2 horas.",
	"carrinho": "Opção de trabalho: Fazer Corre com carrinho de reciclagem, rende 18 reais em 2 horas com 25 por cento de risco de imprevisto.",
	"bico": "Opção de trabalho: Fazer Corre ou Bico em reciclagem e diária, rende 14 reais em 2 horas com 25 por cento de risco de imprevisto.",
	"centro_pop": "Opção de rede pública: Ir ao Centro POP ou SUS para acolhimento técnico, recupera 12 de dignidade e 10 de saúde em 2 horas.",
	"upa_noturno": "Opção de rede pública: Buscar UPA 24 horas ou apoio de plantão noturno, recupera 12 de saúde em 2 horas.",
	"chuva_exposta": "Opção de descanso: Descansar sob chuva fora de abrigo, recupera 16 de energia mas pode afetar a saúde.",
	"pernoite": "Opção de descanso: Pernoite noturno para recuperar 28 de energia e 10 de sanidade em 6 horas.",
	"pausa": "Opção de descanso: Pausa restauradora para recuperar 28 de energia e 10 de sanidade em 4 horas.",
}

ACTION_OUTCOME_AUDIO_SCRIPTS: dict[str, str] = {
	"alimentacao_bom_prato": "Refeição quente no Bom Prato renova sua saciedade e disposição.",
	"alimentacao_doacao": "Você percorreu a região e garantiu uma marmita solidária para segurar a fome.",
	"trabalho_fail": "Imprevisto na rua atrapalhou o turno: só entraram 4 reais e o cansaço pesou.",
	"trabalho_ok_carrinho": "Corre finalizado com carrinho: mais 18 reais no caixa para alimento e proteção.",
	"trabalho_ok_bico": "Corre finalizado: mais 14 reais no caixa para alimento e proteção.",
	"rede_centro_pop": "Acolhimento técnico no Centro POP e SUS avançou seus direitos e sua saúde.",
	"rede_upa_noturno": "Atendimento na UPA 24 horas e rede de plantão estabilizou seu corpo.",
	"descanso_chuva": "Chuva e umidade sem abrigo completo reduziram o descanso e afetaram sua saúde.",
	"descanso_ok": "Descanso recuperou parte da energia e trouxe alívio à mente.",
}

PATH_OBSTACLES_DATA: list[dict[str, Any]] = [
	{
		"id": "percalco_trajeto_patrulha",
		"title": "Abordagem no Trajeto",
		"description": "Na altura da Avenida Senador Saraiva, uma patrulha aborda você na calçada e questiona para onde está indo.",
		"options": [
			{
				"label": "Explicar o destino e mostrar documentos com calma",
				"consequence": "Você mantém a serenidade, confirma seu trajeto até o equipamento público e segue sem retenção, perdendo apenas um pouco do horário.",
			},
			{
				"label": "Desviar por rua paralela para evitar abordagem",
				"consequence": "O desvio por ruas mais longas consome mais energia, mas evita desgaste direto no caminho.",
				"consequence_failure": "Na volta mais longa você quase perde o horário e atrai olhares hostis no trecho comercial.",
			},
		],
	},
	{
		"id": "percalco_trajeto_desafeto",
		"title": "Atrito na Passagem",
		"description": "Perto de uma esquina movimentada, um conhecido com quem houve desentendimento antigo fecha o passeio e exige explicações.",
		"options": [
			{
				"label": "Manter distância e negociar passagem sem confronto",
				"consequence": "Você respira fundo, recua um passo e contorna o atrito antes que vire agressão.",
			},
			{
				"label": "Enfrentar a intimidação para defender sua rota",
				"consequence": "Você sustenta sua presença com firmeza e o desafeto recua, preservando seu respeito na calçada.",
				"consequence_failure": "A discussão escala para empurrões no meio do trajeto; você sai machucado e exausto antes de chegar ao destino.",
			},
		],
	},
	{
		"id": "percalco_trajeto_chuva",
		"title": "Pancada de Chuva no Caminho",
		"description": "O céu fecha de repente no centro de Campinas e a chuva forte aperta no meio do trajeto sem abrigo completo.",
		"options": [
			{
				"label": "Abrigar-se sob a marquise e proteger documentos",
				"consequence": "Você envolve papéis e pertences em plástico sob uma marquise até a água baixar, preservando sua higiene.",
			},
			{
				"label": "Seguir na chuva para não perder o horário",
				"consequence": "Você atravessa a enxurrada rapidamente e consegue chegar no horário, embora com a roupa úmida.",
				"consequence_failure": "Você escorrega na calçada encharcada, encharca os sapatos e sente o frio bater forte na saúde.",
			},
		],
	},
	{
		"id": "percalco_trajeto_solidariedade",
		"title": "Apoio Solidário na Esquina",
		"description": "No caminho, um coletivo e colegas de calçada reconhecem você, avisam sobre a fila do dia e estendem uma garrafa de água limpa.",
		"options": [
			{
				"label": "Aceitar água e dica sobre a fila do dia",
				"consequence": "Você se hidrata, descobre o melhor horário da fila e ganha ânimo para completar a jornada.",
			},
			{
				"label": "Agradecer rápido e manter o passo",
				"consequence": "Um aceno respeitoso já alivia o peso do isolamento sem atrasar sua rota.",
			},
		],
	},
]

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


def build_dilemma_voice_text(dilemma: dict[str, Any]) -> str:
	title = str(dilemma.get("title") or "").strip()
	desc = str(dilemma.get("description") or "").strip()
	options = dilemma.get("options") or []
	opt_parts = [
		f"Opção {i + 1}: {str(o.get('label') or '').strip()}."
		for i, o in enumerate(options)
		if str(o.get("label") or "").strip()
	]
	options_text = (" Suas opções são: " + " ".join(opt_parts)) if opt_parts else ""
	return f"{title}. {desc}{options_text}".strip()


def synthesize_text_to_mp3(
	item_id: str,
	text: str,
	dest: Path,
	*,
	voice: str = DEFAULT_VOICE,
	edge_bin: Path = EDGE_TTS_BIN,
	skip_existing: bool = False,
	retries: int = 2,
) -> dict[str, Any]:
	dest.parent.mkdir(parents=True, exist_ok=True)
	if skip_existing and dest.exists() and dest.stat().st_size > 1000:
		probe = _probe_audio(dest)
		fmt = probe.get("format") or {}
		return {
			"id": item_id,
			"path": str(dest),
			"size_bytes": dest.stat().st_size,
			"duration_sec": round(float(fmt.get("duration") or 0.0), 2),
			"bit_rate": int(fmt.get("bit_rate") or 0),
			"voice": voice,
			"skipped": True,
		}

	last_err = ""
	for attempt in range(retries + 1):
		with tempfile.TemporaryDirectory(prefix="edge_voice_") as tmp:
			raw_mp3 = Path(tmp) / f"{item_id}_raw.mp3"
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
			if tts_proc.returncode != 0 or not raw_mp3.exists() or raw_mp3.stat().st_size == 0:
				last_err = tts_proc.stderr or tts_proc.stdout or "edge-tts falhou"
				if attempt < retries:
					time.sleep(1.0 * (attempt + 1))
					continue
				raise RuntimeError(f"edge-tts falhou para {item_id}: {last_err}")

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
					f"ffmpeg falhou ao comprimir voz {item_id}: {ff_proc.stderr or ff_proc.stdout}"
				)
			break

	probe = _probe_audio(dest)
	fmt = probe.get("format") or {}
	return {
		"id": item_id,
		"path": str(dest),
		"size_bytes": dest.stat().st_size,
		"duration_sec": round(float(fmt.get("duration") or 0.0), 2),
		"bit_rate": int(fmt.get("bit_rate") or 0),
		"voice": voice,
	}


def synthesize_dilemma_voice(
	dilemma: dict[str, Any],
	out_dir: Path,
	*,
	voice: str = DEFAULT_VOICE,
	edge_bin: Path = EDGE_TTS_BIN,
	skip_existing: bool = False,
) -> dict[str, Any]:
	dilemma_id = str(dilemma["id"])
	text = build_dilemma_voice_text(dilemma)
	dest = out_dir / f"{dilemma_id}.mp3"
	return synthesize_text_to_mp3(
		dilemma_id,
		text,
		dest,
		voice=voice,
		edge_bin=edge_bin,
		skip_existing=skip_existing,
	)


def main() -> int:
	parser = argparse.ArgumentParser(
		description="Gera narrações em voz neural edge-tts para dilemas, desfechos e ações do Caminhos Brasil."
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
		help="Lista opcional de IDs de dilemas (padrão: lote piloto de 20)",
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
	parser.add_argument(
		"--force-dilemmas",
		action="store_true",
		help="Força regeração dos MP3 principais dos dilemas mesmo com --skip-existing",
	)
	parser.add_argument(
		"--include-consequences",
		action="store_true",
		help="Gera MP3s de todos os desfechos e reveses em public/audio/dilemas/desfechos/",
	)
	parser.add_argument(
		"--include-actions",
		action="store_true",
		help="Gera MP3s de opções e resultados das ações de turno em public/audio/acoes/",
	)
	parser.add_argument(
		"--include-obstacles",
		action="store_true",
		help="Gera MP3s dos 4 percalços dinâmicos de trajeto e seus desfechos em public/audio/dilemas/",
	)
	parser.add_argument(
		"--workers",
		type=int,
		default=6,
		help="Quantidade de workers paralelos para edge-tts (padrão: 6)",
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
	audio_root = out_dir.parent
	jobs: list[tuple[str, str, Path, bool]] = []

	for did in target_ids:
		d = by_id[did]
		skip_main = bool(args.skip_existing and not args.force_dilemmas)
		jobs.append((did, build_dilemma_voice_text(d), out_dir / f"{did}.mp3", skip_main))

		if args.include_consequences:
			conseq_dir = out_dir / "desfechos"
			for opt_idx, opt in enumerate(d.get("options") or []):
				ok_text = str(
					opt.get("consequence") or opt.get("consequence_success") or ""
				).strip()
				if not ok_text and str(opt.get("label") or "").strip():
					ok_text = f"Decisão registrada: {str(opt['label']).strip()}."
				if ok_text:
					jobs.append(
						(
							f"{did}__opt{opt_idx}_ok",
							ok_text,
							conseq_dir / f"{did}__opt{opt_idx}_ok.mp3",
							args.skip_existing,
						)
					)
				fail_text = str(opt.get("consequence_failure") or "").strip()
				if fail_text:
					jobs.append(
						(
							f"{did}__opt{opt_idx}_fail",
							fail_text,
							conseq_dir / f"{did}__opt{opt_idx}_fail.mp3",
							args.skip_existing,
						)
					)

	if args.include_actions:
		opts_dir = audio_root / "acoes" / "opcoes"
		for key, text in ACTION_OPTION_AUDIO_SCRIPTS.items():
			jobs.append(
				(
					f"acao_opt__{key}",
					text,
					opts_dir / f"{key}.mp3",
					args.skip_existing,
				)
			)
		outcomes_dir = audio_root / "acoes"
		for key, text in ACTION_OUTCOME_AUDIO_SCRIPTS.items():
			jobs.append(
				(
					f"acao_out__{key}",
					text,
					outcomes_dir / f"{key}.mp3",
					args.skip_existing,
				)
			)

	if args.include_obstacles:
		conseq_dir = out_dir / "desfechos"
		for obs in PATH_OBSTACLES_DATA:
			oid = str(obs["id"])
			jobs.append((oid, build_dilemma_voice_text(obs), out_dir / f"{oid}.mp3", args.skip_existing))
			for opt_idx, opt in enumerate(obs.get("options") or []):
				ok_text = str(opt.get("consequence") or "").strip()
				if ok_text:
					jobs.append(
						(
							f"{oid}__opt{opt_idx}_ok",
							ok_text,
							conseq_dir / f"{oid}__opt{opt_idx}_ok.mp3",
							args.skip_existing,
						)
					)
				fail_text = str(opt.get("consequence_failure") or "").strip()
				if fail_text:
					jobs.append(
						(
							f"{oid}__opt{opt_idx}_fail",
							fail_text,
							conseq_dir / f"{oid}__opt{opt_idx}_fail.mp3",
							args.skip_existing,
						)
					)

	results: list[dict[str, Any]] = []
	errors: list[dict[str, str]] = []
	workers = max(1, int(args.workers))
	with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as executor:
		future_map = {
			executor.submit(
				synthesize_text_to_mp3,
				item_id,
				text,
				dest,
				voice=args.voice,
				skip_existing=skip_flag,
			): item_id
			for item_id, text, dest, skip_flag in jobs
		}
		for fut in concurrent.futures.as_completed(future_map):
			item_id = future_map[fut]
			try:
				results.append(fut.result())
			except Exception as exc:
				errors.append({"id": item_id, "error": str(exc)})

	summary = {
		"total_jobs": len(jobs),
		"generated_or_kept": len(results),
		"errors": errors,
	}
	print(json.dumps(summary, ensure_ascii=False, indent=2))
	return 0 if not errors else 1


if __name__ == "__main__":
	raise SystemExit(main())
