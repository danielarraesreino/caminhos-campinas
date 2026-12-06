#!/usr/bin/env python3
"""
preflight_guardrails.py — Validação obrigatória de fontes antes de gerar módulos no NotebookLM.

Regras aplicadas:
  1. IP Limpo: bloqueia referências às trilhas antigas do CENE cedidas ao Matheus
     (01-34 e 41) e cópias da "Apostila Curso Rua" (Thamires / SJC).
  2. Caderno limpo: bloqueia links off-topic (nasa.gov, openclaw, antigravity).
  3. Lastro oficial: exige no mínimo 2 fontes oficiais ou normativas reconhecidas.

Uso:
  notebooklm source list --notebook <ID> --json > /tmp/sources.json
  python3 scripts/fabrica_formacao/preflight_guardrails.py --sources /tmp/sources.json
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

FORBIDDEN_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
	("referência a Matheus (distrato CENE)", re.compile(r"\bmatheus\b", re.I)),
	(
		"trilha antiga CENE (01-34 ou 41)",
		re.compile(r"\b(?:cene[-_ ]?)?trilha[-_ ]?(?:0[1-9]|[12][0-9]|3[0-4]|41)\b", re.I),
	),
	(
		"Apostila Curso Rua (uso apenas bibliográfico, proibido no caderno)",
		re.compile(r"apostila[\s._-]*curso[\s._-]*rua", re.I),
	),
	("referência autoral Thamires", re.compile(r"\bthamires\b", re.I)),
	("link off-topic nasa.gov", re.compile(r"nasa\.gov", re.I)),
	("link off-topic openclaw", re.compile(r"\bopenclaw\b", re.I)),
	("link off-topic antigravity", re.compile(r"\bantigravity\b", re.I)),
]

OFFICIAL_MARKERS: tuple[str, ...] = (
	"gov.br",
	"ipea.gov.br",
	"ibge.gov.br",
	"saude.gov.br",
	"planalto.gov.br",
	"stf.jus.br",
	"fiocruz.br",
	"feac.org.br",
	"paho.org",
	"who.int",
	"unodc.org",
	"issup.net",
	"opas",
	"oms",
	"ministerio",
	"ministério",
	"mds",
	"senad",
	"lenad",
	"decreto 7.053",
	"decreto nº 7.053",
	"lei 14.489",
	"lei nº 14.489",
	"adpf 976",
	"cbo 5153",
	"portaria ms",
	"decreto_7053",
	"lei_14489",
	"dados_oficiais",
	"camara",
	"senado",
	"ibge",
	"cnes",
	"adpf_976",
	"portaria_ms",
	"cbo_5153",
	"cadunico",
	"ipea",
	"fiocruz",
	"mdhc",
	"cnas",
	"stf",
	"loas",
	"disque_100",
	"lei_13484",
	"unifesp",
	"unodc",
	"issup",
	"suas",
	"sus",
)


def extract_sources(payload: Any) -> list[dict[str, Any]]:
	if isinstance(payload, list):
		return [item if isinstance(item, dict) else {"title": str(item)} for item in payload]
	if isinstance(payload, dict):
		for key in ("sources", "items", "data"):
			if isinstance(payload.get(key), list):
				return [
					item if isinstance(item, dict) else {"title": str(item)}
					for item in payload[key]
				]
	raise ValueError("Formato de fontes inválido: esperado lista ou objeto com 'sources'.")


def validate_sources_payload(
	payload: Any, min_official: int = 2
) -> tuple[bool, dict[str, Any]]:
	sources = extract_sources(payload)
	violations: list[dict[str, str]] = []
	official_matches: list[str] = []

	for idx, src in enumerate(sources):
		title = str(src.get("title") or src.get("name") or "")
		url = str(src.get("url") or src.get("source_url") or "")
		kind = str(src.get("type") or "")
		combined = f"{title} {url} {kind}".strip()

		for reason, pattern in FORBIDDEN_PATTERNS:
			if pattern.search(combined):
				violations.append(
					{
						"index": str(idx),
						"source": title or url or "(sem título)",
						"reason": reason,
					}
				)

		lower_combined = combined.lower()
		if any(marker in lower_combined for marker in OFFICIAL_MARKERS):
			official_matches.append(title or url or f"source#{idx}")

	if len(official_matches) < min_official:
		violations.append(
			{
				"index": "-",
				"source": "conjunto de fontes",
				"reason": (
					f"insuficientes fontes oficiais reconhecidas "
					f"({len(official_matches)} encontrada(s), mínimo {min_official})"
				),
			}
		)

	report = {
		"ok": len(violations) == 0,
		"total_sources": len(sources),
		"official_sources_count": len(official_matches),
		"official_sources": official_matches,
		"violations": violations,
	}
	return report["ok"], report


def main() -> int:
	parser = argparse.ArgumentParser(
		description="Valida fontes NotebookLM contra os Guardrails do Caminhos Brasil."
	)
	parser.add_argument("--sources", required=True, help="Caminho para JSON de fontes")
	parser.add_argument(
		"--min-official",
		type=int,
		default=2,
		help="Número mínimo de fontes oficiais reconhecidas (padrão: 2)",
	)
	args = parser.parse_args()

	raw = json.loads(Path(args.sources).read_text(encoding="utf-8"))
	ok, report = validate_sources_payload(raw, min_official=args.min_official)
	print(json.dumps(report, ensure_ascii=False, indent=2))
	return 0 if ok else 1


if __name__ == "__main__":
	raise SystemExit(main())
