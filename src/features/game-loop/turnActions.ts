import type { GameState } from "@/types/GameState";

export type TurnActionId = "alimentacao" | "trabalho" | "rede" | "descanso";

export interface TurnAction {
	id: TurnActionId;
	variant: string;
	label: string;
	subtitle: string;
	hours: number;
	costMoney: number;
	risk: number;
	effectBadge: string;
	optionAudioUrl: string;
	optionSpeechText: string;
}

export interface StatDelta {
	stat: keyof GameState;
	label: string;
	amount: number;
}

export interface TurnActionResolution {
	success: boolean;
	summary: string;
	hoursAdvance: number;
	moneyDelta: number;
	statDeltas: StatDelta[];
	shouldInitPdu?: boolean;
	audioKey: string;
	audioUrl: string;
}

export const ACTION_OPTION_AUDIO_SCRIPTS: Record<string, string> = {
	bom_prato:
		"Opção de alimentação: Bom Prato. Refeição quente a preço popular, recupera 30 de fome em 2 horas.",
	doacao:
		"Opção de alimentação: Buscar Marmita ou Doação solidária na região, recupera 18 de fome em 2 horas.",
	carrinho:
		"Opção de trabalho: Fazer Corre com carrinho de reciclagem, rende 18 reais em 2 horas com 25 por cento de risco de imprevisto.",
	bico: "Opção de trabalho: Fazer Corre ou Bico em reciclagem e diária, rende 14 reais em 2 horas com 25 por cento de risco de imprevisto.",
	centro_pop:
		"Opção de rede pública: Ir ao Centro POP ou SUS para acolhimento técnico, recupera 12 de dignidade e 10 de saúde em 2 horas.",
	upa_noturno:
		"Opção de rede pública: Buscar UPA 24 horas ou apoio de plantão noturno, recupera 12 de saúde em 2 horas.",
	chuva_exposta:
		"Opção de descanso: Descansar sob chuva fora de abrigo, recupera 16 de energia mas pode afetar a saúde.",
	pernoite:
		"Opção de descanso: Pernoite noturno para recuperar 28 de energia e 10 de sanidade em 6 horas.",
	pausa:
		"Opção de descanso: Pausa restauradora para recuperar 28 de energia e 10 de sanidade em 4 horas.",
};

export const ACTION_OUTCOME_AUDIO_SCRIPTS: Record<string, string> = {
	alimentacao_bom_prato:
		"Refeição quente no Bom Prato renova sua saciedade e disposição.",
	alimentacao_doacao:
		"Você percorreu a região e garantiu uma marmita solidária para segurar a fome.",
	trabalho_fail:
		"Imprevisto na rua atrapalhou o turno: só entraram 4 reais e o cansaço pesou.",
	trabalho_ok_carrinho:
		"Corre finalizado com carrinho: mais 18 reais no caixa para alimento e proteção.",
	trabalho_ok_bico:
		"Corre finalizado: mais 14 reais no caixa para alimento e proteção.",
	rede_centro_pop:
		"Acolhimento técnico no Centro POP e SUS avançou seus direitos e sua saúde.",
	rede_upa_noturno:
		"Atendimento na UPA 24 horas e rede de plantão estabilizou seu corpo.",
	descanso_chuva:
		"Chuva e umidade sem abrigo completo reduziram o descanso e afetaram sua saúde.",
	descanso_ok: "Descanso recuperou parte da energia e trouxe alívio à mente.",
};

export interface DayPeriodInfo {
	label: "Madrugada" | "Manhã" | "Almoço" | "Tarde" | "Noite";
	iconKey: "moon" | "sunrise" | "sun" | "sunset";
	isNight: boolean;
}

export interface DailyMissionInfo {
	dayIndex: number;
	title: string;
	description: string;
	progressPct: number;
	completed: boolean;
}

function normalizeHour(time: number): number {
	return ((Number(time || 0) % 24) + 24) % 24;
}

function getBomPratoSlot(
	hour: number,
): { slotName: string; cost: number } | null {
	if (hour >= 7 && hour < 9) return { slotName: "Café", cost: 0.5 };
	if (hour >= 10.5 && hour < 14) return { slotName: "Almoço", cost: 1.0 };
	if (hour >= 17 && hour < 18) return { slotName: "Jantar", cost: 1.0 };
	return null;
}

export function getDayPeriod(time: number): DayPeriodInfo {
	const hour = normalizeHour(time);
	if (hour < 6) {
		return { label: "Madrugada", iconKey: "moon", isNight: true };
	}
	if (hour < 10) {
		return { label: "Manhã", iconKey: "sunrise", isNight: false };
	}
	if (hour < 14) {
		return { label: "Almoço", iconKey: "sun", isNight: false };
	}
	if (hour < 18) {
		return { label: "Tarde", iconKey: "sunset", isNight: false };
	}
	return { label: "Noite", iconKey: "moon", isNight: true };
}

export function getDailyMission(
	state: Pick<
		GameState,
		| "day"
		| "hunger"
		| "money"
		| "dignity"
		| "health"
		| "pdu"
		| "resolvedDilemmas"
	>,
): DailyMissionInfo {
	const day = Math.max(1, Math.min(3, Math.floor(state.day || 1)));

	if (day === 1) {
		const hungerOk = state.hunger >= 40;
		const networkOk = state.pdu.isActive || state.resolvedDilemmas.length >= 1;
		const part1 = hungerOk
			? 50
			: Math.round((Math.max(0, state.hunger) / 40) * 40);
		const part2 = networkOk ? 50 : 0;
		return {
			dayIndex: 1,
			title: "Missão Dia 1/3",
			description: "Sobreviver sem fome e abrir vínculo na rede",
			progressPct: Math.min(100, part1 + part2),
			completed: hungerOk && networkOk,
		};
	}

	if (day === 2) {
		const incomeOrPduOk = state.money >= 15 || state.pdu.isActive;
		const dignityOk = state.dignity >= 45;
		const part1 = incomeOrPduOk
			? 50
			: Math.round((Math.max(0, state.money) / 15) * 40);
		const part2 = dignityOk
			? 50
			: Math.round((Math.max(0, state.dignity) / 45) * 40);
		return {
			dayIndex: 2,
			title: "Missão Dia 2/3",
			description: "Gerar renda mínima ou avançar na cidadania",
			progressPct: Math.min(100, part1 + part2),
			completed: incomeOrPduOk && dignityOk,
		};
	}

	const healthOk = state.health >= 25;
	const dignityOk = state.dignity >= 25;
	const part1 = healthOk
		? 50
		: Math.round((Math.max(0, state.health) / 25) * 45);
	const part2 = dignityOk
		? 50
		: Math.round((Math.max(0, state.dignity) / 25) * 45);
	return {
		dayIndex: 3,
		title: "Missão Dia 3/3",
		description: "Completar as 72h com dignidade e saúde",
		progressPct: Math.min(100, part1 + part2),
		completed: healthOk && dignityOk && state.day >= 3,
	};
}

export function getTurnActions(
	state: Pick<
		GameState,
		"time" | "money" | "weather" | "isAtShelter" | "workTool" | "energy"
	>,
): TurnAction[] {
	const hour = normalizeHour(state.time);
	const bomPrato = getBomPratoSlot(hour);
	const canAffordBomPrato = bomPrato !== null && state.money >= bomPrato.cost;

	const alimentacaoAction: TurnAction = canAffordBomPrato
		? {
				id: "alimentacao",
				variant: "bom_prato",
				label: "Bom Prato (Refeição)",
				subtitle: `${bomPrato.slotName} a R$ ${bomPrato.cost.toFixed(2).replace(".", ",")}`,
				hours: 2,
				costMoney: bomPrato.cost,
				risk: 0,
				effectBadge: "+30 Fome · +10 Energia",
				optionAudioUrl: "/audio/acoes/opcoes/bom_prato.mp3",
				optionSpeechText: ACTION_OPTION_AUDIO_SCRIPTS.bom_prato,
			}
		: {
				id: "alimentacao",
				variant: "doacao",
				label: "Buscar Marmita / Doação",
				subtitle: bomPrato ? "Sem saldo para taxa" : "Bom Prato fechado agora",
				hours: 2,
				costMoney: 0,
				risk: 0,
				effectBadge: "+18 Fome · -6 Energia",
				optionAudioUrl: "/audio/acoes/opcoes/doacao.mp3",
				optionSpeechText: ACTION_OPTION_AUDIO_SCRIPTS.doacao,
			};

	const hasActiveCart =
		state.workTool?.type === "CARRINHO_RECICLAGEM" &&
		!state.workTool?.isConfiscated;
	const workReward = hasActiveCart ? 18 : 14;
	const workVariant = hasActiveCart ? "carrinho" : "bico";
	const trabalhoAction: TurnAction = {
		id: "trabalho",
		variant: workVariant,
		label: "Fazer Corre / Bico",
		subtitle: hasActiveCart ? "Coleta com carrinho" : "Reciclagem e diária",
		hours: 2,
		costMoney: 0,
		risk: 25,
		effectBadge: `+R$ ${workReward} (falha: +R$ 4) · -12 Energia`,
		optionAudioUrl: `/audio/acoes/opcoes/${workVariant}.mp3`,
		optionSpeechText: ACTION_OPTION_AUDIO_SCRIPTS[workVariant],
	};

	const isBusinessHours = hour >= 8 && hour < 17;
	const redeVariant = isBusinessHours ? "centro_pop" : "upa_noturno";
	const redeAction: TurnAction = isBusinessHours
		? {
				id: "rede",
				variant: redeVariant,
				label: "Ir ao Centro POP / SUS",
				subtitle: "Atendimento e vínculo",
				hours: 2,
				costMoney: 0,
				risk: 0,
				effectBadge: "+12 Dignidade · +10 Saúde",
				optionAudioUrl: `/audio/acoes/opcoes/${redeVariant}.mp3`,
				optionSpeechText: ACTION_OPTION_AUDIO_SCRIPTS[redeVariant],
			}
		: {
				id: "rede",
				variant: redeVariant,
				label: "Buscar UPA 24h / Apoio",
				subtitle: "Plantão noturno / urgência",
				hours: 2,
				costMoney: 0,
				risk: 0,
				effectBadge: "+12 Saúde · -6 Energia",
				optionAudioUrl: `/audio/acoes/opcoes/${redeVariant}.mp3`,
				optionSpeechText: ACTION_OPTION_AUDIO_SCRIPTS[redeVariant],
			};

	const { isNight } = getDayPeriod(hour);
	const rainExposed = state.weather?.condition === "RAIN" && !state.isAtShelter;
	const restHours = isNight ? 6 : 4;
	const restVariant = rainExposed
		? "chuva_exposta"
		: isNight
			? "pernoite"
			: "pausa";
	const descansoAction: TurnAction = {
		id: "descanso",
		variant: restVariant,
		label: "Descansar / Pernoite",
		subtitle: rainExposed
			? "Chuva fora de abrigo"
			: isNight
				? "Sono noturno"
				: "Pausa restauradora",
		hours: restHours,
		costMoney: 0,
		risk: 0,
		effectBadge: rainExposed
			? "+16 Energia · +4 Mente · -6 Saúde"
			: "+28 Energia · +10 Mente",
		optionAudioUrl: `/audio/acoes/opcoes/${restVariant}.mp3`,
		optionSpeechText: ACTION_OPTION_AUDIO_SCRIPTS[restVariant],
	};

	return [alimentacaoAction, trabalhoAction, redeAction, descansoAction];
}

export function resolveTurnAction(
	action: TurnAction,
	state: Pick<
		GameState,
		"time" | "money" | "weather" | "isAtShelter" | "workTool" | "energy" | "pdu"
	>,
	rng: () => number = Math.random,
): TurnActionResolution {
	switch (action.id) {
		case "alimentacao": {
			if (action.variant === "bom_prato" && state.money >= action.costMoney) {
				const audioKey = "alimentacao_bom_prato";
				return {
					success: true,
					summary:
						"Refeição quente no Bom Prato renova sua saciedade e disposição.",
					hoursAdvance: action.hours,
					moneyDelta: -action.costMoney,
					statDeltas: [
						{ stat: "hunger", label: "Fome", amount: 30 },
						{ stat: "energy", label: "Energia", amount: 10 },
					],
					audioKey,
					audioUrl: `/audio/acoes/${audioKey}.mp3`,
				};
			}
			const audioKey = "alimentacao_doacao";
			return {
				success: true,
				summary:
					"Você percorreu a região e garantiu uma marmita solidária para segurar a fome.",
				hoursAdvance: action.hours,
				moneyDelta: 0,
				statDeltas: [
					{ stat: "hunger", label: "Fome", amount: 18 },
					{ stat: "energy", label: "Energia", amount: -6 },
				],
				audioKey,
				audioUrl: `/audio/acoes/${audioKey}.mp3`,
			};
		}

		case "trabalho": {
			const hasActiveCart =
				state.workTool?.type === "CARRINHO_RECICLAGEM" &&
				!state.workTool?.isConfiscated;
			const reward = hasActiveCart ? 18 : 14;
			const failed = action.risk > 0 && rng() * 100 < action.risk;

			if (failed) {
				const audioKey = "trabalho_fail";
				return {
					success: false,
					summary:
						"Imprevisto na rua atrapalhou o turno: só entraram R$ 4 e o cansaço pesou.",
					hoursAdvance: action.hours,
					moneyDelta: 4,
					statDeltas: [
						{ stat: "energy", label: "Energia", amount: -16 },
						{ stat: "hygiene", label: "Higiene", amount: -10 },
						{ stat: "dignity", label: "Dignidade", amount: -5 },
					],
					audioKey,
					audioUrl: `/audio/acoes/${audioKey}.mp3`,
				};
			}

			const audioKey = hasActiveCart
				? "trabalho_ok_carrinho"
				: "trabalho_ok_bico";
			return {
				success: true,
				summary: `Corre finalizado: +R$ ${reward} no caixa para alimento e proteção.`,
				hoursAdvance: action.hours,
				moneyDelta: reward,
				statDeltas: [
					{ stat: "energy", label: "Energia", amount: -12 },
					{ stat: "hygiene", label: "Higiene", amount: -8 },
				],
				audioKey,
				audioUrl: `/audio/acoes/${audioKey}.mp3`,
			};
		}

		case "rede": {
			if (action.variant === "centro_pop") {
				const audioKey = "rede_centro_pop";
				return {
					success: true,
					summary:
						"Acolhimento técnico no Centro POP / SUS avançou seus direitos e sua saúde.",
					hoursAdvance: action.hours,
					moneyDelta: 0,
					statDeltas: [
						{ stat: "dignity", label: "Dignidade", amount: 12 },
						{ stat: "health", label: "Saúde", amount: 10 },
					],
					shouldInitPdu: !state.pdu.isActive,
					audioKey,
					audioUrl: `/audio/acoes/${audioKey}.mp3`,
				};
			}
			const audioKey = "rede_upa_noturno";
			return {
				success: true,
				summary:
					"Atendimento na UPA 24h / rede de plantão estabilizou seu corpo.",
				hoursAdvance: action.hours,
				moneyDelta: 0,
				statDeltas: [
					{ stat: "health", label: "Saúde", amount: 12 },
					{ stat: "energy", label: "Energia", amount: -6 },
				],
				audioKey,
				audioUrl: `/audio/acoes/${audioKey}.mp3`,
			};
		}

		case "descanso": {
			const rainExposed =
				state.weather?.condition === "RAIN" && !state.isAtShelter;
			if (rainExposed) {
				const audioKey = "descanso_chuva";
				return {
					success: true,
					summary:
						"Chuva e umidade sem abrigo completo reduziram o descanso e afetaram sua saúde.",
					hoursAdvance: action.hours,
					moneyDelta: 0,
					statDeltas: [
						{ stat: "energy", label: "Energia", amount: 16 },
						{ stat: "sanity", label: "Sanidade", amount: 4 },
						{ stat: "health", label: "Saúde", amount: -6 },
					],
					audioKey,
					audioUrl: `/audio/acoes/${audioKey}.mp3`,
				};
			}
			const audioKey = "descanso_ok";
			return {
				success: true,
				summary: "Descanso recuperou parte da energia e trouxe alívio à mente.",
				hoursAdvance: action.hours,
				moneyDelta: 0,
				statDeltas: [
					{ stat: "energy", label: "Energia", amount: 28 },
					{ stat: "sanity", label: "Sanidade", amount: 10 },
				],
				audioKey,
				audioUrl: `/audio/acoes/${audioKey}.mp3`,
			};
		}
	}
}
