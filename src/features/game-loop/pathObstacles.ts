import type { Dilemma } from "@/features/game-loop/dilemma-types";
import type { TurnAction } from "@/features/game-loop/turnActions";
import type { GameState } from "@/types/GameState";

export const PATH_OBSTACLES: Dilemma[] = [
	{
		id: "percalco_trajeto_patrulha",
		title: "Abordagem no Trajeto",
		description:
			"Na altura da Avenida Senador Saraiva, uma patrulha aborda você na calçada e questiona para onde está indo.",
		aspect: "SECURITY",
		intensity: "MEDIUM",
		trigger: { type: "CHAIN", value: 0 },
		repeatable: true,
		videoCutsceneUrl: "/videos/percalcos/percalco_patrulha.mp4",
		narrator: "Narrador • Percalço no Trajeto",
		source_fact:
			"Censos municipais e relatórios de direitos humanos registram abordagens frequentes em deslocamentos cotidianos no centro urbano.",
		ods: ["ODS 16: Paz, Justiça e Instituições Eficazes"],
		legal_reference: {
			law: "ADPF 976 (STF) e Decreto nº 7.053/2009",
			article: "Direito de ir e vir e vedação à remoção forçada",
			summary:
				"A abordagem não pode violar a dignidade nem confiscar documentos ou pertences essenciais de sobrevivência.",
		},
		options: [
			{
				label: "Explicar o destino e mostrar documentos com calma",
				consequence:
					"Você mantém a serenidade, confirma seu trajeto até o equipamento público e segue sem retenção, perdendo apenas um pouco do horário.",
				effect: {
					timeAdvance: 1,
					dignity: 2,
					socialStigma: -2,
				},
				telemetryTag: {
					ods: "ODS_16_DIGNIDADE_ABORDAGEM",
					action: "DIALOGO_CALMO",
					outcome: "PASSAGEM_LIBERADA",
				},
			},
			{
				label: "Desviar por rua paralela para evitar abordagem",
				risk: 30,
				consequence:
					"O desvio por ruas mais longas consome mais energia, mas evita desgaste direto no caminho.",
				consequence_failure:
					"Na volta mais longa você quase perde o horário e atrai olhares hostis no trecho comercial.",
				effect: {
					timeAdvance: 1,
					energy: -8,
				},
				effect_failure: {
					timeAdvance: 1,
					energy: -14,
					sanity: -6,
					socialStigma: 6,
				},
				telemetryTag: {
					ods: "ODS_16_SEGURANCA",
					action: "DESVIO_ROTA",
					outcome: "ATRASO_ENERGIA",
				},
			},
		],
	},
	{
		id: "percalco_trajeto_desafeto",
		title: "Atrito na Passagem",
		description:
			"Perto de uma esquina movimentada, um conhecido com quem houve desentendimento antigo fecha o passeio e exige explicações.",
		aspect: "SOCIAL",
		intensity: "HIGH",
		trigger: { type: "CHAIN", value: 0 },
		repeatable: true,
		videoCutsceneUrl: "/videos/percalcos/percalco_desafeto.mp4",
		narrator: "Narrador • Percalço no Trajeto",
		source_fact:
			"Conflitos territoriais por pontos de espera, sombra ou circulação são uma barreira real nos percursos diários da rua.",
		ods: ["ODS 16: Convivência e Redução da Violência"],
		legal_reference: {
			law: "Decreto Federal nº 7.053/2009",
			article: "Art. 5º, III — Valorização e respeito à vida",
			summary:
				"Mediação territorial e serviços de apoio ajudam a reduzir conflitos em áreas de alta vulnerabilidade.",
		},
		options: [
			{
				label: "Manter distância e negociar passagem sem confronto",
				consequence:
					"Você respira fundo, recua um passo e contorna o atrito antes que vire agressão.",
				effect: {
					timeAdvance: 1,
					sanity: -2,
					security: 4,
				},
				telemetryTag: {
					ods: "ODS_16_MEDIACAO",
					action: "EVITAR_CONFRONTO",
					outcome: "SEGURO",
				},
			},
			{
				label: "Enfrentar a intimidação para defender sua rota",
				risk: 45,
				consequence:
					"Você sustenta sua presença com firmeza e o desafeto recua, preservando seu respeito na calçada.",
				consequence_failure:
					"A discussão escala para empurrões no meio do trajeto; você sai machucado e exausto antes de chegar ao destino.",
				effect: {
					dignity: 8,
					energy: -8,
				},
				effect_failure: {
					health: -12,
					sanity: -8,
					energy: -12,
				},
				telemetryTag: {
					ods: "ODS_16_CONFLITO_RUA",
					action: "ENFRENTAMENTO",
					outcome: "RISCO_FISICO",
				},
			},
		],
	},
	{
		id: "percalco_trajeto_chuva",
		title: "Pancada de Chuva no Caminho",
		description:
			"O céu fecha de repente no centro de Campinas e a chuva forte aperta no meio do trajeto sem abrigo completo.",
		aspect: "HEALTH",
		intensity: "MEDIUM",
		trigger: { type: "CHAIN", value: 0 },
		repeatable: true,
		videoCutsceneUrl: "/videos/percalcos/percalco_chuva.mp4",
		narrator: "Narrador • Percalço no Trajeto",
		source_fact:
			"Sem guarda-volumes, chuva repentina ameaça documentos civis, mochilas e aumenta o risco de infecções respiratórias.",
		ods: ["ODS 3: Saúde e Bem-Estar", "ODS 13: Resiliência Climática"],
		legal_reference: {
			law: "Lei nº 14.489/2022 (Lei Padre Júlio Lancellotti)",
			article: "Art. 1º — Vedação à arquitetura hostil",
			summary:
				"Proíbe barreiras construtivas hostis sob marquises e espaços livres que impeçam abrigo transitório contra chuva e frio.",
		},
		options: [
			{
				label: "Abrigar-se sob a marquise e proteger documentos",
				consequence:
					"Você envolve papéis e pertences em plástico sob uma marquise até a água baixar, preservando sua higiene.",
				effect: {
					timeAdvance: 1,
					energy: -4,
					hygiene: 2,
				},
				telemetryTag: {
					ods: "ODS_13_CLIMA_PROTECAO",
					action: "PROTEGER_DOCUMENTOS",
					outcome: "ATRASO_SEGURO",
				},
			},
			{
				label: "Seguir na chuva para não perder o horário",
				risk: 35,
				consequence:
					"Você atravessa a enxurrada rapidamente e consegue chegar no horário, embora com a roupa úmida.",
				consequence_failure:
					"Você escorrega na calçada encharcada, encharca os sapatos e sente o frio bater forte na saúde.",
				effect: {
					energy: -8,
					hygiene: -6,
				},
				effect_failure: {
					health: -10,
					hygiene: -12,
					sanity: -4,
				},
				telemetryTag: {
					ods: "ODS_3_EXPOSICAO_CLIMA",
					action: "ATRAVESSAR_CHUVA",
					outcome: "DESGASTE_SAUDE",
				},
			},
		],
	},
	{
		id: "percalco_trajeto_solidariedade",
		title: "Apoio Solidário na Esquina",
		description:
			"No caminho, um coletivo e colegas de calçada reconhecem você, avisam sobre a fila do dia e estendem uma garrafa de água limpa.",
		aspect: "SOCIAL",
		intensity: "LOW",
		trigger: { type: "CHAIN", value: 0 },
		repeatable: true,
		videoCutsceneUrl: "/videos/percalcos/percalco_solidariedade.mp4",
		narrator: "Narrador • Percalço no Trajeto",
		source_fact:
			"Coletivos populares e redes de ajuda mútua sustentam informação territorial, hidratação e cuidado imediato.",
		ods: ["ODS 10: Redução das Desigualdades"],
		legal_reference: {
			law: "Decreto Federal nº 7.053/2009",
			article: "Art. 6º, V e VII — Integração com a sociedade civil",
			summary:
				"Reconhece organizações da sociedade civil e movimentos da população em situação de rua como parceiros da política pública.",
		},
		options: [
			{
				label: "Aceitar água e dica sobre a fila do dia",
				consequence:
					"Você se hidrata, descobre o melhor horário da fila e ganha ânimo para completar a jornada.",
				effect: {
					hunger: 8,
					sanity: 6,
					dignity: 4,
				},
				telemetryTag: {
					ods: "ODS_10_AJUDA_MUTUA",
					action: "REDE_SOLIDARIA",
					outcome: "ACOLHIMENTO",
				},
			},
			{
				label: "Agradecer rápido e manter o passo",
				consequence:
					"Um aceno respeitoso já alivia o peso do isolamento sem atrasar sua rota.",
				effect: {
					energy: 4,
					sanity: 2,
				},
				telemetryTag: {
					ods: "ODS_10_VINCULO",
					action: "SAUDACAO_RAPIDA",
					outcome: "APOIO_LEVE",
				},
			},
		],
	},
];

export function rollPathObstacle(
	action: TurnAction,
	state: Pick<GameState, "weather" | "socialStigma" | "time">,
	recentObstacleIds: string[] = [],
	rng: () => number = Math.random,
): Dilemma | null {
	let chance = action.id === "descanso" ? 0.2 : 0.35;
	if (state.weather?.condition === "RAIN" || state.socialStigma >= 60) {
		chance = Math.max(chance, 0.45);
	}

	if (rng() >= chance) {
		return null;
	}

	const pool: Dilemma[] = [];
	const byId = new Map(PATH_OBSTACLES.map((item) => [item.id, item]));

	if (state.weather?.condition === "RAIN") {
		const rainObs = byId.get("percalco_trajeto_chuva");
		if (rainObs) pool.push(rainObs, rainObs);
	}

	if (
		action.id === "alimentacao" ||
		action.id === "trabalho" ||
		state.socialStigma >= 50
	) {
		const patrol = byId.get("percalco_trajeto_patrulha");
		const rival = byId.get("percalco_trajeto_desafeto");
		if (patrol) pool.push(patrol);
		if (rival) pool.push(rival);
	}

	if (action.id === "rede") {
		const patrol = byId.get("percalco_trajeto_patrulha");
		const ally = byId.get("percalco_trajeto_solidariedade");
		if (patrol) pool.push(patrol);
		if (ally) pool.push(ally, ally);
	}

	const allyFallback = byId.get("percalco_trajeto_solidariedade");
	if (allyFallback && !pool.some((x) => x.id === allyFallback.id)) {
		pool.push(allyFallback);
	}
	if (pool.length === 0) {
		pool.push(...PATH_OBSTACLES);
	}

	const filtered = pool.filter((item) => !recentObstacleIds.includes(item.id));
	const candidates = filtered.length > 0 ? filtered : pool;
	const chosen =
		candidates[Math.floor(rng() * candidates.length) % candidates.length];

	return {
		...chosen,
		description: `No caminho para ${action.label}: ${chosen.description}`,
	};
}
