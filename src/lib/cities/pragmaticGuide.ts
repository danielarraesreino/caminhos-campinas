import type { ServiceLocation } from "@/contexts/ServicesContext";
import type { CityMetadata, OdsIndicatorItem } from "@/lib/cities/types";

export type PragmaticNeedId =
	| "alimentacao"
	| "acolhimento"
	| "saude"
	| "documentos"
	| "higiene"
	| "trabalho_renda";

export interface PragmaticNeedConfig {
	id: PragmaticNeedId;
	label: string;
	shortAction: string;
	emergency?: {
		label: string;
		tel: string;
		display: string;
	};
}

export const PRAGMATIC_NEEDS: PragmaticNeedConfig[] = [
	{
		id: "alimentacao",
		label: "Comer",
		shortAction: "Marmita, restaurante popular ou encaminhamento alimentar.",
	},
	{
		id: "acolhimento",
		label: "Dormir",
		shortAction: "Pernoite, acolhimento adulto ou encaminhamento de vaga.",
		emergency: {
			label: "Direitos Humanos",
			tel: "100",
			display: "Disque 100",
		},
	},
	{
		id: "saude",
		label: "Saúde",
		shortAction: "Pronto atendimento (UPA), saúde mental (CAPS) ou UBS.",
		emergency: {
			label: "SAMU",
			tel: "192",
			display: "SAMU 192",
		},
	},
	{
		id: "documentos",
		label: "Documentos",
		shortAction: "CadÚnico sem endereço fixo, BPC, RG e 2ª via.",
		emergency: {
			label: "Defensoria",
			tel: "129",
			display: "Defensoria 129",
		},
	},
	{
		id: "higiene",
		label: "Banho",
		shortAction: "Banho, lavanderia, kit higiene e escuta no Centro POP.",
	},
	{
		id: "trabalho_renda",
		label: "Trabalho & Renda",
		shortAction:
			"Cooperativas, economia solidária, SINE e qualificação gratuita.",
		emergency: {
			label: "Alô Trabalho",
			tel: "158",
			display: "Alô Trabalho 158",
		},
	},
];

export interface PragmaticResponse {
	need: PragmaticNeedConfig;
	directUnits: ServiceLocation[];
	fallbackUnits: ServiceLocation[];
	activeUnits: ServiceLocation[];
	isFallback: boolean;
	actionSummary: string;
	fallbackNotice: string | null;
	emergency?: PragmaticNeedConfig["emergency"];
}

export interface MunicipalPolicyCheckItem {
	id: string;
	label: string;
	status: "active" | "gap" | "pending_local";
	detail: string;
}

export interface MunicipalDiagnosis {
	tier: 1 | 2 | 3;
	tierLabel: string;
	tierDescription: string;
	porteLabel: string;
	shortDescription: string;
	idhmTierLabel: string;
	gaps: string[];
	workAndIncomeChannels: string[];
	publicPoliciesChecklist: MunicipalPolicyCheckItem[];
	odsSnapshot: OdsIndicatorItem[];
}

function textOf(service: ServiceLocation): string {
	return `${service.name || ""} ${service.category || ""} ${service.description || ""}`.toLowerCase();
}

function isCentroPop(service: ServiceLocation): boolean {
	return (
		service.id.startsWith("suas-centropop") ||
		/centro\s*pop/i.test(service.name || "")
	);
}

function isCras(service: ServiceLocation): boolean {
	return (
		service.id.startsWith("suas-cras") || /\bcras\b/i.test(service.name || "")
	);
}

function isCreas(service: ServiceLocation): boolean {
	return (
		service.id.startsWith("suas-creas") || /\bcreas\b/i.test(service.name || "")
	);
}

function isAcolhimento(service: ServiceLocation): boolean {
	return service.type === "ABRIGO" || service.id.startsWith("suas-acolhimento");
}

function isOsc(service: ServiceLocation): boolean {
	return service.id.startsWith("ipea-osc-");
}

function isFoodService(service: ServiceLocation): boolean {
	if (service.type === "ALIMENTACAO") return true;
	if ((service.effects?.hunger ?? 0) > 0) return true;
	return /restaurante|cozinha|alimenta|marmita|refeitorio|refeitório|bom prato|fome/i.test(
		textOf(service),
	);
}

function isHealthService(service: ServiceLocation): boolean {
	if (service.type === "SAUDE" || service.type === "HEALTH_MENTAL") return true;
	if (service.cnes_code) return true;
	return (service.effects?.health ?? 0) > 0;
}

function healthPriorityScore(service: ServiceLocation): number {
	const txt = textOf(service);
	if (/\bupa\b|pronto atendimento|hospital/i.test(txt)) return 0;
	if (service.type === "HEALTH_MENTAL" || /\bcaps\b/i.test(txt)) return 1;
	if (/\bubs\b|atenção básica|atencao basica|saúde da família/i.test(txt))
		return 2;
	return 3;
}

function isDocumentService(service: ServiceLocation): boolean {
	return (
		isCentroPop(service) ||
		isCras(service) ||
		isCreas(service) ||
		service.type === "DOCUMENTS"
	);
}

function docPriorityScore(service: ServiceLocation): number {
	if (isCentroPop(service)) return 0;
	if (isCras(service)) return 1;
	if (isCreas(service)) return 2;
	return 3;
}

function isHygieneService(service: ServiceLocation): boolean {
	if (isCentroPop(service) || isAcolhimento(service)) return true;
	if ((service.effects?.hygiene ?? 0) > 0) return true;
	return /banho|higiene|lavanderia|banheiro/i.test(textOf(service));
}

function isWorkIncomeService(service: ServiceLocation): boolean {
	const rawType = String(service.type);
	if (
		rawType === "TRABALHO" ||
		rawType === "EDUCATION" ||
		rawType === "EDUCACAO"
	)
		return true;
	return /trabalho|renda|recicla|catador|cooperativa|economia|capacita|profiss|oficina|emprego|cpat|sine/i.test(
		textOf(service),
	);
}

function sortSuasFallback(services: ServiceLocation[]): ServiceLocation[] {
	const centros = services.filter(isCentroPop);
	const cras = services.filter((s) => isCras(s) && !isCentroPop(s));
	const creas = services.filter(
		(s) => isCreas(s) && !isCentroPop(s) && !isCras(s),
	);
	const oscs = services.filter(isOsc);
	const seen = new Set<string>();
	const out: ServiceLocation[] = [];
	for (const group of [centros, cras, creas, oscs]) {
		for (const item of group) {
			if (!seen.has(item.id)) {
				seen.add(item.id);
				out.push(item);
			}
		}
	}
	return out;
}

export function getPragmaticNeedConfig(
	need: PragmaticNeedId,
): PragmaticNeedConfig {
	return PRAGMATIC_NEEDS.find((item) => item.id === need) ?? PRAGMATIC_NEEDS[0];
}

export function buildPragmaticResponse(
	city: CityMetadata,
	services: ServiceLocation[],
	needId: PragmaticNeedId,
): PragmaticResponse {
	const need = getPragmaticNeedConfig(needId);
	let directUnits: ServiceLocation[] = [];
	let fallbackUnits: ServiceLocation[] = [];
	let fallbackNotice: string | null = null;

	switch (needId) {
		case "alimentacao": {
			directUnits = services.filter(isFoodService);
			fallbackUnits = sortSuasFallback(services);
			if (directUnits.length === 0) {
				fallbackNotice =
					fallbackUnits.length > 0
						? `Sem restaurante popular ou cozinha curada na base atual de ${city.nome}. Procure o Centro POP, CRAS ou OSC social abaixo para benefício eventual e encaminhamento.`
						: `Sem ponto alimentar mapeado na base atual de ${city.nome}. Use o guia local ou envie uma indicação.`;
			}
			break;
		}
		case "acolhimento": {
			directUnits = services.filter(isAcolhimento);
			fallbackUnits = sortSuasFallback(services).filter((s) => !isOsc(s));
			if (fallbackUnits.length === 0) {
				fallbackUnits = sortSuasFallback(services);
			}
			if (directUnits.length === 0) {
				fallbackNotice =
					fallbackUnits.length > 0
						? `Sem abrigo adulto aberto registrado no Censo SUAS 2024 de ${city.nome}. Procure o Centro POP, CREAS ou CRAS abaixo para encaminhamento de vaga.`
						: `Sem abrigo adulto listado na base atual de ${city.nome}. Em violação de direitos, acione o Disque 100.`;
			}
			break;
		}
		case "saude": {
			directUnits = services
				.filter(isHealthService)
				.sort((a, b) => healthPriorityScore(a) - healthPriorityScore(b));
			fallbackUnits = sortSuasFallback(services);
			if (directUnits.length === 0) {
				fallbackNotice =
					fallbackUnits.length > 0
						? `Sem unidade SUS retornada no momento para ${city.nome}. Procure o Centro POP/CRAS abaixo ou ligue SAMU 192 em urgências.`
						: `Sem unidade SUS carregada para ${city.nome}. Em urgência médica, ligue SAMU 192.`;
			}
			break;
		}
		case "documentos": {
			directUnits = services
				.filter(isDocumentService)
				.sort((a, b) => docPriorityScore(a) - docPriorityScore(b));
			fallbackUnits = services.filter(isOsc);
			if (directUnits.length === 0) {
				fallbackNotice =
					fallbackUnits.length > 0
						? `Sem CRAS, CREAS ou Centro POP listado para ${city.nome}. Consulte uma OSC de apoio abaixo ou acione a Defensoria Pública (129).`
						: `Sem unidade documental listada em ${city.nome}. Em casos de gratuidade e 2ª via, procure a Defensoria Pública (129).`;
			}
			break;
		}
		case "higiene": {
			directUnits = services.filter(isHygieneService);
			fallbackUnits = sortSuasFallback(services);
			if (directUnits.length === 0) {
				fallbackNotice =
					fallbackUnits.length > 0
						? `Sem ponto exclusivo de banho mapeado na base federal de ${city.nome}. Procure o CRAS ou OSC de apoio abaixo para encaminhamento.`
						: `Sem ponto de higiene mapeado na base atual de ${city.nome}.`;
			}
			break;
		}
		case "trabalho_renda": {
			directUnits = services.filter(isWorkIncomeService);
			fallbackUnits = sortSuasFallback(services);
			if (directUnits.length === 0) {
				fallbackNotice =
					fallbackUnits.length > 0
						? `Sem cooperativa ou serviço de trabalho mapeado diretamente na base federal de ${city.nome}. Procure o Centro POP ou CRAS abaixo (Acessuas Trabalho / SINE) ou ligue 158.`
						: `Sem frente de trabalho mapeada em ${city.nome}. Para intermediação pública gratuita, acesse o SINE / Emprega Brasil ou ligue Alô Trabalho 158.`;
			}
			break;
		}
	}

	const isFallback = directUnits.length === 0;
	const activeUnits = isFallback ? fallbackUnits : directUnits;

	return {
		need,
		directUnits,
		fallbackUnits,
		activeUnits,
		isFallback,
		actionSummary: need.shortAction,
		fallbackNotice,
		emergency: need.emergency,
	};
}

export function classifyIbgePorteLabel(pop22?: number | null): string {
	if (!pop22 || pop22 <= 0) return "Porte não informado";
	if (pop22 >= 900_000) return "Metrópole";
	if (pop22 >= 100_000) return "Grande Porte";
	if (pop22 >= 50_000) return "Médio Porte";
	if (pop22 >= 20_000) return "Pequeno Porte II";
	return "Pequeno Porte I";
}

export function getIdhmTierLabel(idhm?: number | null): string {
	if (idhm === null || idhm === undefined) return "Não informado";
	if (idhm >= 0.8) return "Muito Alto";
	if (idhm >= 0.7) return "Alto";
	if (idhm >= 0.6) return "Médio";
	if (idhm >= 0.5) return "Baixo";
	return "Muito Baixo";
}

export function buildMunicipalDiagnosis(
	city: CityMetadata,
): MunicipalDiagnosis {
	const tier: 1 | 2 | 3 =
		city.maturity_tier ?? (city.status === "pilot_active" ? 3 : 1);
	const tierLabel =
		tier === 3
			? "Nível 3 · Piloto Territorial Ativo"
			: tier === 2
				? "Nível 2 · Validado Localmente"
				: "Nível 1 · Base Federal Auditada";
	const tierDescription =
		tier === 3
			? "Curadoria local, censo Pop Rua e simulação territorial integrados."
			: tier === 2
				? "Base federal conferida em campo com horários e frentes municipais."
				: "Dados oficiais integrados (IBGE, Censo SUAS 2024, CNES/SUS, IPEA e TSE 2024).";

	const counts = city.counts;
	const porteLabel =
		city.porte_ibge ||
		city.territorial_profile?.porte_ibge ||
		classifyIbgePorteLabel(city.population_general?.total);

	const popFormatted = city.population_general?.total
		? ` com ${city.population_general.total.toLocaleString("pt-BR")} hab. (IBGE 2022)`
		: "";
	const shortDescription =
		city.territorial_profile?.short_description ||
		`${city.nome}/${city.uf} (${porteLabel}, ${city.regiao})${popFormatted}. Rede com ${counts?.centro_pop ?? 0} Centro(s) POP, ${counts?.cras ?? 0} CRAS, ${counts?.acolhimento ?? 0} acolhimento adulto e ${counts?.cnes_total ?? 0} unidades SUS.`;

	const gaps: string[] = [];
	if ((counts?.centro_pop ?? 0) === 0) {
		gaps.push("Sem Centro POP no Censo SUAS 2024");
	}
	if ((counts?.acolhimento ?? 0) === 0) {
		gaps.push("Sem acolhimento adulto aberto na base federal");
	}
	if ((counts?.caps ?? 0) === 0) {
		gaps.push("Sem CAPS (Saúde Mental) retornado no CNES");
	}
	if ((counts?.oscs_work_income ?? 0) === 0) {
		gaps.push(
			"Sem OSCs de trabalho/economia solidária filtradas pelo nome no IPEA",
		);
	}
	if (
		!city.population_pop_rua?.official &&
		city.population_pop_rua?.cadunico_count == null
	) {
		gaps.push("Censo municipal Pop Rua ainda não integrado");
	}

	const workAndIncomeChannels = city.work_and_income?.national_channels ?? [
		"SINE / Emprega Brasil (intermediação gratuita)",
		"Acessuas Trabalho via CRAS/Centro POP",
		"CadÚnico para isenção e qualificação (Pronatec/IFs)",
	];

	const localGov = city.public_policies?.local_governance;
	const isCampinas = city.codigo_ibge === "3509502";

	const publicPoliciesChecklist: MunicipalPolicyCheckItem[] = [
		{
			id: "decreto-7053",
			label: "Política Nacional Pop Rua (Decreto 7.053/2009)",
			status: "active",
			detail: "Norma federal vigente aplicável a todo o território nacional.",
		},
		{
			id: "adpf-976-lei-14489",
			label: "ADPF 976/STF & Lei Padre Júlio Lancellotti (14.489/2022)",
			status: "active",
			detail:
				"Veda remoção forçada de pertences e arquitetura hostil em espaços públicos.",
		},
		{
			id: "cadunico",
			label: "Porta de entrada CadÚnico sem endereço fixo",
			status:
				(counts?.centro_pop ?? 0) > 0 || (counts?.cras ?? 0) > 0
					? "active"
					: "gap",
			detail: (() => {
				const cadCount = city.population_pop_rua?.cadunico_count;
				const cadRef = city.population_pop_rua?.cadunico_reference;
				const baseTxt =
					(counts?.centro_pop ?? 0) > 0 || (counts?.cras ?? 0) > 0
						? `${counts?.centro_pop ?? 0} Centro(s) POP e ${counts?.cras ?? 0} CRAS para cadastramento.`
						: "Sem Centro POP ou CRAS listado na base federal.";
				if (cadCount != null) {
					return `${cadCount.toLocaleString("pt-BR")} pessoa(s) em situação de rua inscritas no CadÚnico (${cadRef || "MDS"}). ${baseTxt}`;
				}
				return baseTxt;
			})(),
		},
		{
			id: "centro-pop",
			label: "Centro POP (Referência Especializada Pop Rua)",
			status: (counts?.centro_pop ?? 0) > 0 ? "active" : "gap",
			detail:
				(counts?.centro_pop ?? 0) > 0
					? `${counts?.centro_pop ?? 0} unidade(s) no Censo SUAS 2024.`
					: "Sem Centro POP registrado no Censo SUAS 2024; referência via CRAS/CREAS.",
		},
		{
			id: "acolhimento-adulto",
			label: "Acolhimento Institucional Adulto (SUAS)",
			status: (counts?.acolhimento ?? 0) > 0 ? "active" : "gap",
			detail:
				(counts?.acolhimento ?? 0) > 0
					? `${counts?.acolhimento ?? 0} unidade(s) pública/parceira sem sigilo cadastrada.`
					: "Sem acolhimento adulto aberto listado no Censo SUAS 2024.",
		},
		{
			id: "caps-raps",
			label: "Rede de Atenção Psicossocial (CAPS / SUS)",
			status: (counts?.caps ?? 0) > 0 ? "active" : "gap",
			detail:
				(counts?.caps ?? 0) > 0
					? `${counts?.caps ?? 0} unidade(s) CAPS no CNES/SUS.`
					: "Sem CAPS retornado no recorte CNES.",
		},
		{
			id: "comite-plano",
			label: "Comitê Intersetorial & Plano Municipal Pop Rua",
			status:
				localGov?.comite_intersetorial === "verified" || isCampinas
					? "active"
					: "pending_local",
			detail:
				localGov?.comite_intersetorial === "verified" || isCampinas
					? "Instância local registrada no piloto Campinas."
					: "A validar com a prefeitura, CMAS ou movimento social local.",
		},
		{
			id: "consultorio-rua",
			label: "Consultório na Rua (eCR / Atenção Básica)",
			status:
				localGov?.consultorio_na_rua === "verified" || isCampinas
					? "active"
					: "pending_local",
			detail:
				localGov?.consultorio_na_rua === "verified" || isCampinas
					? "Atuação ativa no piloto Campinas (validação eCR)."
					: "A validar com a Secretaria Municipal de Saúde / Base dos Dados eCR.",
		},
	];

	const idhm = city.socioeconomic?.idhm;
	const gini = city.socioeconomic?.gini;
	const idhmTxt =
		idhm !== null && idhm !== undefined
			? idhm.toFixed(3).replace(".", ",")
			: null;
	const giniTxt =
		gini !== null && gini !== undefined
			? gini.toFixed(2).replace(".", ",")
			: null;

	const odsSnapshot: OdsIndicatorItem[] = city.ods_accountability
		?.ods_indicators ?? [
		{
			ods: "ODS 1",
			title: "Erradicação da Pobreza",
			summary: `${counts?.centro_pop ?? 0} Centro(s) POP · ${counts?.cras ?? 0} CRAS · ${counts?.creas ?? 0} CREAS`,
		},
		{
			ods: "ODS 2",
			title: "Fome Zero e Segurança Alimentar",
			summary: `${(counts?.oscs_ipea ?? 0).toLocaleString("pt-BR")} OSCs no IPEA e rede SUAS`,
		},
		{
			ods: "ODS 3",
			title: "Saúde e Bem-Estar",
			summary: `${counts?.cnes_total ?? 0} unidades SUS (${counts?.caps ?? 0} CAPS, ${counts?.ubs ?? 0} UBS, ${counts?.upa ?? 0} UPAs)`,
		},
		{
			ods: "ODS 8",
			title: "Trabalho Decente e Renda",
			summary: `${counts?.oscs_work_income ?? 0} OSCs de trabalho e economia solidária mapeadas`,
		},
		{
			ods: "ODS 10",
			title: "Redução das Desigualdades",
			summary: giniTxt
				? `Índice de Gini ${giniTxt} (Atlas Brasil/IPEA)`
				: "Desigualdade (Gini) disponível no pacote completo",
		},
		{
			ods: "ODS 11",
			title: "Cidades Sustentáveis e Acolhimento",
			summary: `${counts?.acolhimento ?? 0} unidade(s) de acolhimento adulto (SUAS 2024)`,
		},
		{
			ods: "ODS 16",
			title: "Instituições Eficazes e Controle Social",
			summary: idhmTxt
				? `IDHM ${idhmTxt} · Auditoria aberta com SHA-256`
				: "Auditoria aberta com SHA-256",
		},
	];

	return {
		tier,
		tierLabel,
		tierDescription,
		porteLabel,
		shortDescription,
		idhmTierLabel: getIdhmTierLabel(idhm),
		gaps,
		workAndIncomeChannels,
		publicPoliciesChecklist,
		odsSnapshot,
	};
}

export function buildDirectionsUrl(
	service: ServiceLocation,
	cityLabel: string,
): string {
	if (service.action_type === "link" && service.url) {
		return service.url;
	}
	if (
		Array.isArray(service.coords) &&
		service.coords.length === 2 &&
		service.coords[0] != null &&
		service.coords[1] != null
	) {
		return `https://www.google.com/maps/dir/?api=1&destination=${service.coords[0]},${service.coords[1]}`;
	}
	const q = encodeURIComponent(
		`${service.name}, ${service.address || ""}, ${cityLabel}`.trim(),
	);
	return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

export function formatTelHref(phone?: string | null): string | null {
	if (!phone) return null;
	const digits = phone.replace(/\D/g, "");
	if (digits.length < 3) return null;
	return `tel:${digits}`;
}
