import type {
	Dilemma,
	DilemmaOption,
} from "@/features/game-loop/dilemma-types";

/**
 * Monta as falas completas do dilema incluindo título, contexto e todas as alternativas
 * para garantir que o jogador acompanhe integralmente as escolhas por áudio.
 */
export function buildDilemmaVoiceLines(dilemma: Dilemma): string[] {
	const lines: string[] = [];
	const title = dilemma.title?.trim();
	const desc = dilemma.description?.trim();

	if (title) lines.push(title);
	if (desc) lines.push(desc);

	const options = dilemma.options ?? [];
	if (options.length > 0) {
		lines.push("Suas opções são:");
		options.forEach((opt, idx) => {
			const label = opt.label?.trim();
			if (label) {
				lines.push(`Opção ${idx + 1}: ${label}.`);
			}
		});
	}

	return lines;
}

export function buildDilemmaVoiceScript(dilemma: Dilemma): string {
	return buildDilemmaVoiceLines(dilemma).join(" ").trim();
}

export function buildDilemmaCaption(dilemma: Dilemma): string {
	const options = (dilemma.options ?? [])
		.map((opt, idx) => `(${idx + 1}) ${opt.label}`)
		.join(" • ");
	return options
		? `${dilemma.title} — ${dilemma.description} | Opções: ${options}`
		: `${dilemma.title} — ${dilemma.description}`;
}

export function getDilemmaAudioUrl(dilemmaId: string): string {
	return `/audio/dilemas/${dilemmaId}.mp3`;
}

export function getDilemmaOptionOutcomeText(
	option: DilemmaOption,
	outcome: "success" | "failure" | null,
): string {
	if (outcome === "failure" && option.consequence_failure?.trim()) {
		return option.consequence_failure.trim();
	}
	if (option.consequence?.trim()) {
		return option.consequence.trim();
	}
	if (option.consequence_success?.trim()) {
		return option.consequence_success.trim();
	}
	return `Decisão registrada: ${option.label}.`;
}

export function getDilemmaConsequenceAudioUrl(
	dilemma: Dilemma,
	optionIndex: number,
	outcome: "success" | "failure",
): string {
	const opt = dilemma.options?.[optionIndex];
	const suffix =
		outcome === "failure" && opt?.consequence_failure ? "fail" : "ok";
	return `/audio/dilemas/desfechos/${dilemma.id}__opt${optionIndex}_${suffix}.mp3`;
}
