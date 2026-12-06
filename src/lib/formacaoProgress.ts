import { FORMACAO_MODULOS } from "@/data/formacaoCatalog";

export const FORMACAO_STORAGE_KEY = "caminhos_formacao_progresso_v1";

export interface QuizScoreRecord {
	score: number;
	total: number;
	updatedAt: string;
}

export interface FormacaoProgress {
	completedModules: string[];
	quizScores: Record<string, QuizScoreRecord>;
}

export const EMPTY_PROGRESS: FormacaoProgress = {
	completedModules: [],
	quizScores: {},
};

export function loadFormacaoProgress(): FormacaoProgress {
	if (typeof window === "undefined") return EMPTY_PROGRESS;
	try {
		const raw = window.localStorage.getItem(FORMACAO_STORAGE_KEY);
		if (!raw) return EMPTY_PROGRESS;
		const parsed = JSON.parse(raw) as Partial<FormacaoProgress>;
		return {
			completedModules: Array.isArray(parsed.completedModules)
				? parsed.completedModules.filter((id) => typeof id === "string")
				: [],
			quizScores:
				parsed.quizScores && typeof parsed.quizScores === "object"
					? parsed.quizScores
					: {},
		};
	} catch {
		return EMPTY_PROGRESS;
	}
}

export function saveModuleQuizResult(
	moduleId: string,
	score: number,
	total: number,
): FormacaoProgress {
	const current = loadFormacaoProgress();
	const passed = total > 0 && score >= Math.ceil((total * 2) / 3);
	const completedSet = new Set(current.completedModules);
	if (passed) {
		completedSet.add(moduleId);
	}
	const updated: FormacaoProgress = {
		completedModules: Array.from(completedSet),
		quizScores: {
			...current.quizScores,
			[moduleId]: {
				score,
				total,
				updatedAt: new Date().toISOString(),
			},
		},
	};
	if (typeof window !== "undefined") {
		try {
			window.localStorage.setItem(
				FORMACAO_STORAGE_KEY,
				JSON.stringify(updated),
			);
		} catch {
			// Ignora erro caso localStorage esteja indisponível
		}
	}
	return updated;
}

export function calculateCompletedHours(completedModules: string[]): number {
	const set = new Set(completedModules);
	return FORMACAO_MODULOS.reduce(
		(acc, modulo) =>
			set.has(modulo.id) ? acc + modulo.cargaHorariaHoras : acc,
		0,
	);
}

export function generateDeclarationCode(
	participantName: string,
	completedModuleIds: string[],
	issuedDate: string,
): string {
	const normalized = `${participantName.trim().toUpperCase()}|${[
		...completedModuleIds,
	]
		.sort()
		.join(",")}|${issuedDate}`;
	let hash = 2166136261;
	for (let i = 0; i < normalized.length; i += 1) {
		hash ^= normalized.charCodeAt(i);
		hash = Math.imul(hash, 16777619);
	}
	const hex = (hash >>> 0).toString(16).toUpperCase().padStart(8, "0");
	return `CB-EDU-${hex}`;
}
