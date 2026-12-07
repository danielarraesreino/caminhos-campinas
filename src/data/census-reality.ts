import CENSUS_2024 from "./census-2024.json";

// ═══════════════════════════════════════════════════════════════════════════
// FONTE ÚNICA DE VERDADE — POPULAÇÃO EM SITUAÇÃO DE RUA (CAMPINAS, 2024)
// ═══════════════════════════════════════════════════════════════════════════
//
// POR QUE ESTE BLOCO EXISTE:
// O site exibia DOIS números para a MESMA medição (o total do Censo Pop Rua
// 2024 de Campinas): 1.300 na landing/`/impacto` e 1.557 no jornal e no motor
// de simulação. Não são recortes diferentes — é a mesma contagem escrita duas
// vezes. Num escrutínio de ONG ou financiador, um número que se contradiz
// derruba a confiança até nos dados que estão certos.
//
// DECISÃO: o número correto é 1.557.
//  - 1.557 é o total do "Relatório Descritivo e Metodológico" do Censo da
//    População em Situação de Rua de Campinas/SP 2024, da Fundação FEAC —
//    a FONTE PRIMÁRIA. É o valor guardado em `census-2024.json`, o único
//    arquivo do projeto que cita o relatório e traz o recorte completo
//    (demografia, renda, motivos, reincidência).
//  - 1.300 era o arredondamento da IMPRENSA sobre esse mesmo censo ("cerca de
//    1300 moradores de rua", JAT/jor.br, consultado em dez/2025), citado na
//    revisão teórica do projeto. É fonte secundária e aproximada, não uma
//    medição distinta. Por isso foi descartado, não conciliado.
//
// REGRA DE MANUTENÇÃO: nenhuma página deve escrever a população à mão.
// Importe `POPULACAO_CENSO_2024` (ou leia `census-2024.json` diretamente).
// Se o Censo 2026 sair, muda-se `census-2024.json` e o site inteiro acompanha.

/** Total oficial do Censo Pop Rua Campinas 2024 (FEAC). Ver bloco acima. */
export const POPULACAO_CENSO_2024 = CENSUS_2024.metadata.total_population;

/** Rótulo de fonte para exibir ao lado do número, sempre que ele aparecer. */
export const FONTE_CENSO_2024 =
	"Censo Pop Rua Campinas 2024 (FEAC) — Relatório Descritivo e Metodológico";

/** Contagem da Prefeitura de Campinas em 2021, usada como base de comparação. */
export const POPULACAO_CONTAGEM_2021 = 932;

/** Crescimento 2021 → 2024, calculado — nunca digitado. Hoje: +67%. */
export const CRESCIMENTO_2021_2024_PCT = Math.round(
	((POPULACAO_CENSO_2024 - POPULACAO_CONTAGEM_2021) / POPULACAO_CONTAGEM_2021) *
		100,
);

// ATENÇÃO (dívida de dados): o número de vagas de acolhimento (362) vem do
// histórico do projeto e ainda NÃO tem fonte primária citada no repositório.
// Os documentos internos ("A RUA TEM VOZ - projeto") somam ~205 vagas da rede
// Cáritas/albergue, o que não fecha com 362. Mantido porque é usado em várias
// telas, mas precisa ser confirmado junto à SMASDH/SAMIM antes de ir a
// financiador. Os derivados abaixo são calculados a partir dele, para que
// corrigir a fonte corrija o site inteiro de uma vez.
export const VAGAS_ACOLHIMENTO = 362;

/** Nota metodológica obrigatória exibida junto à referência de vagas do piloto. */
export const NOTA_VAGAS_ACOLHIMENTO =
	"Referência histórica local pendente de confirmação primária junto à SMASDH/SAMIM.";

/** Déficit habitacional = demanda (censo) − oferta (vagas). Hoje: 1.195. */
export const DEFICIT_ACOLHIMENTO = POPULACAO_CENSO_2024 - VAGAS_ACOLHIMENTO;

/** Cobertura da rede de acolhimento, em %. Hoje: 23,3%. */
export const COBERTURA_ACOLHIMENTO_PCT = Number(
	((VAGAS_ACOLHIMENTO / POPULACAO_CENSO_2024) * 100).toFixed(1),
);

/** Estimativa dos coletivos/ONGs (não é censo — é contagem contínua de campo). */
export const POPULACAO_ESTIMADA_ONGS = 3000;

export const CENSUS_REALITY = {
	causes: {
		familyConflict: 71.5, // Censo 2024: A maior causa real (conflitos familiares)
		unemployment: Number(
			(CENSUS_2024.economics.unemployment_rate * 100).toFixed(1),
		), // Taxa de desemprego atual no Censo FEAC 2024 (61,2%)
		unemploymentAsMotive: Number(
			(CENSUS_2024.motives.unemployment * 100).toFixed(1),
		), // Desemprego citado como motivo inicial de saída (15,1%)
		alcohol: 28.2,
		drugs: 32.1, // Menor que o senso comum imagina
		prison: 24.0, // Passagem pelo sistema prisional
	},
	violenceSource: {
		publicAgents: 51.1, // GM (30%) + PM (21%) = Maioria absoluta
		civilians: 41.8,
		other: 7.1,
	},
	digitalExclusion: {
		noPhone: 20.0,
		noData: 45.0,
		hasPhoneNoBattery: 35.0, // Estimativa de dificuldade de carga
	},
	migration: {
		campinasBorn: 30.2, // Nascidos na cidade
		localState: 68.8, // Estado de SP
		otherStates: 31.2,
	},
	recidivism: {
		returnedToStreet: 30.1, // Saíram e voltaram
		prisonExitDirect: 41.0, // Saíram da cadeia direto para a rua (Funil Prisional)
		familyConflictReturn: 39.4,
	},
	funnel: {
		familyBreakdown: 71.5,
		documentLoss: 19.2,
		prisonPipeline: 41.0,
		streetPermanence: 100,
	},
	odsScorecard: {
		ods1: {
			status: "CRITICAL",
			label: "Erradicação da Pobreza",
			trend: "Worsening",
			// Calculado a partir de 932 (contagem 2021) → 1.557 (Censo 2024).
			// Era "+39%", número herdado da base errada de 1.300.
			value: `+${CRESCIMENTO_2021_2024_PCT}% PopRua`,
		},
		ods2: {
			status: "CRITICAL",
			label: "Fome Zero",
			trend: "Stable",
			value: "38.5% Fome/Dia",
		},
		ods3: {
			status: "WARNING",
			label: "Saúde e Bem-Estar",
			trend: "Improving",
			value: "Consultório na Rua",
		},
		ods8: {
			status: "WARNING",
			label: "Trabalho Decente",
			trend: "Mixed",
			value: "74,9% já tiveram emprego formal",
		},
		ods16: {
			status: "CRITICAL",
			label: "Paz e Justiça",
			trend: "Worsening",
			value: "51% Violência Estatal",
		},
	},

	// ═══════════════════════════════════════════════════════════════════
	// GUERRA DOS NÚMEROS: Censo Oficial vs. Visão dos Coletivos
	// ═══════════════════════════════════════════════════════════════════
	populationContrast: {
		official: POPULACAO_CENSO_2024, // 1.557 — fonte única (ver topo do arquivo)
		estimated: POPULACAO_ESTIMADA_ONGS, // Estimativa Coletivos e ONGs
		// Fator de subnotificação CALCULADO, não digitado: antes era 2.3 porque
		// partia de 1.300. Com o número oficial correto (1.557), é ~1.9x.
		multiplier: Number(
			(POPULACAO_ESTIMADA_ONGS / POPULACAO_CENSO_2024).toFixed(1),
		),
		methodology: "Censo = fotografia de dias específicos (março/abril)",
		limitation:
			"Perde quem se esconde (medo da GCM/Conselho Tutelar), trabalha à noite ou viaja",
		sources: ["FEAC 2024", "Cáritas", "Coletivo A Rua Tem Voz"],
	},

	// Mito da "Vadiagem" vs. Realidade do Trabalho
	workReality: {
		myth: "Eles só pedem dinheiro",
		hadFormalJob: 74.9, // % que já teve emprego formal (Censo 2024)
		currentRecycling: 28.8, // % trabalha com reciclagem
		currentWork: 70.9, // % exerce atividade remunerada (IPEA)
		barrier:
			"Exigência de antecedentes/comprovante de residência bloqueia emprego formal",
	},

	// Gênero: A Invisibilidade dentro da Invisibilidade
	genderReality: {
		womenPercent: 17.8, // % mulheres no Censo (subnotificado)
		familyPercent: 7.0, // % que vive com família na rua
		abuseReported: 23.6, // % mulheres que relatam abuso
		hidingReason:
			"Mulheres se escondem para evitar que Conselho Tutelar retire guarda dos filhos",
	},

	// Saúde Mental: Causa ou Consequência?
	substanceReality: {
		alcoholPredominant: true,
		alcoholPercent: 28.2, // Álcool é principal substância
		drugsPercent: 32.1, // Drogas (menor que senso comum)
		truthBomb:
			"O uso de substâncias muitas vezes AUMENTA após entrada na rua (anestesia social)",
	},
};

// ═══════════════════════════════════════════════════════════════════════════
// FREAKONOMICS: A VISÃO DAS ONGs - OS INCENTIVOS OCULTOS DA CONTAGEM
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Dados coletados por ONGs e coletivos que atuam na ponta.
 * Representa a "Realidade Operacional" vs "Realidade Burocrática" do Censo.
 */
export const NGO_ESTIMATES = {
	// População real estimada pelos coletivos
	population: {
		official: POPULACAO_CENSO_2024, // 1.557 — fonte única (ver topo do arquivo)
		estimated: POPULACAO_ESTIMADA_ONGS, // ONGs estimam quase o dobro
		// A diferença = pessoas que o Estado não vê. Calculada para nunca
		// descolar dos dois números acima.
		invisiblePopulation: POPULACAO_ESTIMADA_ONGS - POPULACAO_CENSO_2024,
		multiplier: Number(
			(POPULACAO_ESTIMADA_ONGS / POPULACAO_CENSO_2024).toFixed(1),
		),
	},

	// Crítica Metodológica (Baseada em experiência de campo)
	methodologyCritique: {
		title: "O Censo é uma Fotografia de Quem o Estado Quer Ver",
		issues: [
			"Varredura em noite única (18-21/março) ignora quem trabalha ou se esconde",
			"Mistura abstinência de cigarro com crack na mesma métrica",
			"Gestão de equipe por entidades ligadas a Comunidades Terapêuticas",
			"Mulheres com filhos evitam contagem por medo do Conselho Tutelar",
		],
		source: "Coletivo A Rua Tem Voz, Cáritas, Pastoral do Povo da Rua",
	},

	// A Economia Oculta: Incentivos Perversos
	hiddenIncentives: {
		title: "A 'Bolsa Crack': Por que inflacionar dependência?",
		costComparison: {
			studentPerMonth: 316, // Custo aluno ensino médio
			tcPerMonth: 1350, // Custo Comunidade Terapêutica
		},
		critique:
			"Há incentivo financeiro em diagnosticar 'químico' e não 'social'",
		consequence: "Priorização de internação sobre Housing First",
		// Antes era 938 (= 1.300 − 362), preso à população errada.
		// Agora deriva da fonte única: 1.557 − 362 = 1.195.
		housingDeficit: DEFICIT_ACOLHIMENTO,
	},

	// ONGs que realmente contam
	trustedSources: [
		{
			name: "Coletivo A Rua Tem Voz",
			role: "Dados de sobrevivência e direitos",
			methodology: "Contagem contínua por quem vive na rua",
		},
		{
			name: "Cáritas Arquidiocesana",
			role: "Casas de passagem com foco em reinserção",
			methodology: "Acompanhamento longitudinal",
		},
		{
			name: "Pastoral do Povo da Rua",
			role: "Denúncia de violência e aporofobia",
			methodology: "Testemunho direto",
		},
		{
			name: "MNPR - Movimento Nacional Pop Rua",
			role: "Luta política e dados de direitos",
			methodology: "Organização de base",
		},
	],

	// Como a metodologia falha afeta o indivíduo
	diagnosisViciado: {
		scenario: "Declarar uso de cigarro pode classificar como 'dependente'",
		consequence: "Vaga em Comunidade Terapêutica isolada ao invés de moradia",
		lostOpportunity: "Perde bicos e autonomia por meses de internação",
	},
};
