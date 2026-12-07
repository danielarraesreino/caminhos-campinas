import campinasCnesVerified from "@/data/cities/3509502-campinas/cnes-sus-verified.json";
import campinasMetadata from "@/data/cities/3509502-campinas/metadata.json";
import campinasOpenDataSummary from "@/data/cities/3509502-campinas/open-data-summary.json";
import citiesCatalogJson from "@/data/cities/cities-catalog.json";
import type {
	AuditableServiceRecord,
	CityMetadata,
	CityOpenDataSummary,
	CompactCatalogEntry,
	CompactCitiesCatalog,
} from "@/lib/cities/types";

export const DEFAULT_CITY_IBGE = "3509502";

export const WAVE1_IBGE_CODES = new Set<string>([
	"3509502",
	"4314100",
	"4314902",
	"5002704",
	"3550308",
	"3548500",
	"3549904",
	"3543402",
	"3304557",
	"3106200",
	"4106902",
	"5300108",
	"2927408",
	"2611606",
	"1501402",
]);

export function normalizeSearchText(value: string): string {
	return value
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.trim();
}

export function normalizeIbge6(ibge7: string): string {
	const digits = ibge7.replace(/\D/g, "");
	return digits.slice(0, 6);
}

export function classifyIbgePorte(pop22?: number | null): string {
	if (!pop22 || pop22 <= 0) return "Porte não informado";
	if (pop22 >= 900_000) return "Metrópole";
	if (pop22 >= 100_000) return "Grande Porte";
	if (pop22 >= 50_000) return "Médio Porte";
	if (pop22 >= 20_000) return "Pequeno Porte II";
	return "Pequeno Porte I";
}

const CADUNICO_SOURCE_ORG =
	"MDS / SAGICAD / DECAU — Cadastro Único (VIS Data 3)";
const VISDATA_POP_RUA_Q =
	"oNOclsLerpibuKep3bV%2Bg2hi05Kv2rmg2a19ZXF1ZWumaX6JaV2Jl2CbbmCNrMmqc3hoc6l0s6%2BjoLycmcuppsK2iJqdtKiftHTAw6SppSTt16KlzJuxmVy4mq3sqK7BV5LEgabTsai%2BPvT337dVnt5Zv8OYTcDPps2vnNHcwFSqt1V92p2uwaufxoH2BKucwOrJpHfEsba0";

export function buildVisDataPopRuaUrl(ibge6: string): string {
	const clean6 = ibge6.replace(/\D/g, "").slice(0, 6);
	if (clean6.length === 6) {
		return `https://visdata.mds.gov.br/vis/data3/v.php?q[]=${VISDATA_POP_RUA_Q}&ag=m&codigo=${clean6}`;
	}
	return `https://visdata.mds.gov.br/vis/data3/v.php?q[]=${VISDATA_POP_RUA_Q}&ag=m`;
}

function parseRefDateParts(ref?: string | null): {
	year: number | null;
	month: number | null;
} {
	if (!ref) return { year: null, month: null };
	const match = /^(\d{1,2})\/(\d{4})$/.exec(ref.trim());
	if (!match) return { year: null, month: null };
	return { year: Number(match[2]), month: Number(match[1]) };
}

function buildHydratedPopRua(
	entry: CompactCatalogEntry,
	ibge6: string,
): CityMetadata["population_pop_rua"] {
	const { year: refYear, month: refMonth } = parseRefDateParts(
		entry.pop_rua_ref,
	);
	const cadUrl = buildVisDataPopRuaUrl(ibge6);
	const hasCadunico = entry.pop_rua != null;

	if (entry.pop_rua_local != null) {
		return {
			official: entry.pop_rua_local,
			reference_year: entry.pop_rua_local_ano ?? 2024,
			source_org:
				entry.pop_rua_local_fonte === "FEAC 2024"
					? "Fundação FEAC — Censo Pop Rua Campinas 2024"
					: entry.pop_rua_local_fonte || "Censo municipal verificado",
			verification_status: "verified",
			ngo_estimate: entry.pop_rua_ong ?? undefined,
			...(hasCadunico
				? {
						cadunico_count: entry.pop_rua,
						cadunico_families: entry.pop_rua_fam ?? null,
						cadunico_reference: entry.pop_rua_ref ?? null,
						cadunico_reference_year: refYear,
						cadunico_reference_month: refMonth,
						cadunico_source_org: CADUNICO_SOURCE_ORG,
						cadunico_source_url: cadUrl,
					}
				: {}),
		};
	}

	if (hasCadunico) {
		return {
			official: entry.pop_rua ?? null,
			reference_year: refYear ?? 2026,
			reference_month: refMonth ?? undefined,
			reference_date: entry.pop_rua_ref ?? undefined,
			source_org: CADUNICO_SOURCE_ORG,
			source_url: cadUrl,
			verification_status: "verified",
			cadunico_count: entry.pop_rua,
			cadunico_families: entry.pop_rua_fam ?? null,
			cadunico_reference: entry.pop_rua_ref ?? null,
			cadunico_reference_year: refYear,
			cadunico_reference_month: refMonth,
			cadunico_source_org: CADUNICO_SOURCE_ORG,
			cadunico_source_url: cadUrl,
		};
	}

	return undefined;
}

function buildDefaultOfficialSources(ibge7: string, ibge6: string) {
	return [
		{
			id: "ibge_localidades",
			source_org: "IBGE Localidades",
			source_url: `https://servicodados.ibge.gov.br/api/v1/localidades/municipios/${ibge7}`,
			verification_status: "verified" as const,
		},
		{
			id: "sagicad_mds",
			source_org: "MDS / Sagicad — Censo SUAS 2024",
			source_url: "https://github.com/Sagicad-MDS/censo-suas-2024",
			verification_status: "verified" as const,
		},
		{
			id: "cadunico_pop_rua",
			source_org: CADUNICO_SOURCE_ORG,
			source_url: buildVisDataPopRuaUrl(ibge6),
			verification_status: "verified" as const,
		},
		{
			id: "cnes_sus",
			source_org: "Ministério da Saúde / DEMAS — CNES",
			source_url: `https://apidadosabertos.saude.gov.br/cnes/estabelecimentos?codigo_municipio=${ibge6}`,
			verification_status: "verified" as const,
		},
		{
			id: "mapa_oscs_ipea",
			source_org: "IPEA — Mapa das OSCs",
			source_url: `https://mapaosc.ipea.gov.br/api/api/geo/oscs/municipio/${ibge7}`,
			verification_status: "verified" as const,
		},
	];
}

function hydrateCatalogEntry(
	entry: CompactCatalogEntry,
	schemaVersion: string,
): CityMetadata {
	const ibge6 = normalizeIbge6(entry.ibge);
	const porte = entry.porte || classifyIbgePorte(entry.pop22);
	const counts = {
		total_services: entry.counts.total,
		total_services_and_oscs: entry.counts.total_all,
		centro_pop: entry.counts.cp,
		cras: entry.counts.cras,
		creas: entry.counts.creas,
		acolhimento: entry.counts.acolh,
		cnes_total: entry.counts.cnes,
		caps: entry.counts.caps,
		ubs: entry.counts.ubs,
		upa: entry.counts.upa,
		oscs_ipea: entry.counts.osc,
		oscs_mapped: entry.counts.osc_map,
		oscs_work_income: entry.counts.osc_work ?? 0,
	};

	const base: CityMetadata = {
		codigo_ibge: entry.ibge,
		codigo_ibge_6: ibge6,
		slug: entry.slug,
		nome: entry.nome,
		uf: entry.uf,
		regiao: entry.regiao,
		coords_centro: entry.coords,
		status: entry.status,
		maturity_tier: entry.tier,
		wave: entry.wave,
		is_capital: entry.capital,
		schema_version: schemaVersion,
		porte_ibge: porte,
		cover_image_url: entry.cover ?? null,
		media: {
			cover_image_url: entry.cover ?? null,
		},
		population_general:
			entry.pop22 != null
				? {
						total: entry.pop22,
						reference_year: 2022,
						source_org: "IBGE — Censo Demográfico 2022 (SIDRA 9514)",
						source_url: `https://servicodados.ibge.gov.br/api/v3/agregados/9514/periodos/2022/variaveis/93?localidades=N6[${entry.ibge}]`,
						verification_status: "verified",
					}
				: undefined,
		socioeconomic:
			entry.idhm != null || entry.gini != null || entry.pib_pc != null
				? {
						idhm: entry.idhm ?? null,
						idhm_year: entry.idhm != null ? 2010 : null,
						gini: entry.gini ?? null,
						gini_year: entry.gini != null ? 2010 : null,
						renda_per_capita: null,
						pib_per_capita: entry.pib_pc ?? null,
						pib_year: entry.pib_pc != null ? 2023 : null,
						sources: [
							"Ipeadata / Atlas Brasil (IDHM e Gini)",
							"IBGE — Produto Interno Bruto dos Municípios",
						],
					}
				: undefined,
		political_profile:
			entry.ibge === "5300108"
				? {
						is_federal_district: true,
						note: "Brasília (DF) não realiza eleições municipais; gestão via GDF e CLDF.",
						source_org: "TSE — Dados Abertos Eleições 2024",
						source_url:
							"https://resultados.tse.jus.br/oficial/ele2024/619/config/mun-e000619-cm.json",
					}
				: entry.prefeito
					? {
							is_federal_district: false,
							mayor: {
								name: entry.prefeito,
								party: entry.partido || "",
								coalition: "",
								vote_pct: "",
								status: "Eleito",
								round: 1,
								mandate: "2025-2028",
							},
							council: entry.camara
								? {
										total_seats: entry.camara,
										party_seats: [],
									}
								: undefined,
							source_org: "TSE — Dados Abertos Eleições 2024",
							source_url: "https://resultados.tse.jus.br/",
						}
					: undefined,
		counts,
		population_pop_rua: buildHydratedPopRua(entry, ibge6),
		summary_sha256: entry.sha,
		generated_at: entry.gen,
		official_sources: buildDefaultOfficialSources(entry.ibge, ibge6),
	};

	if (entry.ibge === DEFAULT_CITY_IBGE) {
		const campMeta = campinasMetadata as CityMetadata;
		return {
			...campMeta,
			...base,
			population_pop_rua: {
				...campMeta.population_pop_rua,
				...(base.population_pop_rua ?? {}),
				official: campMeta.population_pop_rua?.official ?? 1557,
				reference_year: campMeta.population_pop_rua?.reference_year ?? 2024,
				source_org:
					campMeta.population_pop_rua?.source_org ??
					"Fundação FEAC — Censo Pop Rua Campinas 2024",
				verification_status:
					campMeta.population_pop_rua?.verification_status ?? "verified",
				ngo_estimate: campMeta.population_pop_rua?.ngo_estimate ?? 3000,
			},
			shelter_beds: campMeta.shelter_beds,
			official_sources: campMeta.official_sources,
			cover_image_url: entry.cover ?? "/images/campinas-cover.jpg",
			media: {
				cover_image_url: entry.cover ?? "/images/campinas-cover.jpg",
			},
		};
	}

	return base;
}

const catalog = citiesCatalogJson as unknown as CompactCitiesCatalog;
const catalogEntries = catalog.cities || [];

export const AVAILABLE_CITIES: CityMetadata[] =
	catalogEntries.length > 0
		? catalogEntries.map((entry) =>
				hydrateCatalogEntry(entry, catalog.schema_version || "2.2"),
			)
		: [campinasMetadata as CityMetadata];

export const CAMPINAS_CNES_SERVICES =
	campinasCnesVerified as AuditableServiceRecord[];

export const CAMPINAS_OPEN_DATA_SUMMARY =
	campinasOpenDataSummary as CityOpenDataSummary;

export const TOTAL_MAPPED_SERVICES = AVAILABLE_CITIES.reduce(
	(acc, city) => acc + (city.counts?.total_services ?? 0),
	0,
);

export const WAVE1_TOTAL_SERVICES = TOTAL_MAPPED_SERVICES;

export const TOTAL_UFS_COVERED = new Set(
	AVAILABLE_CITIES.map((city) => city.uf).filter(Boolean),
).size;

export const TOTAL_CENTROS_POP = AVAILABLE_CITIES.reduce(
	(acc, city) => acc + (city.counts?.centro_pop ?? 0),
	0,
);

export const TOTAL_CADUNICO_POP_RUA = AVAILABLE_CITIES.reduce(
	(acc, city) => acc + (city.population_pop_rua?.cadunico_count ?? 0),
	0,
);

export const CADUNICO_REFERENCE_DATE =
	AVAILABLE_CITIES.find((c) => c.population_pop_rua?.cadunico_reference)
		?.population_pop_rua?.cadunico_reference ?? "11/2026";

export function getAvailableUfs(): string[] {
	return Array.from(
		new Set(AVAILABLE_CITIES.map((city) => city.uf).filter(Boolean)),
	).sort((a, b) => a.localeCompare(b));
}

export function buildCityShortDescription(city: CityMetadata): string {
	if (city.territorial_profile?.short_description) {
		return city.territorial_profile.short_description;
	}
	const porte =
		city.porte_ibge || classifyIbgePorte(city.population_general?.total);
	const pop = city.population_general?.total
		? ` com ${city.population_general.total.toLocaleString("pt-BR")} hab. (IBGE 2022)`
		: "";
	const c = city.counts;
	return `${city.nome}/${city.uf} (${porte}, ${city.regiao})${pop}. Rede com ${c?.centro_pop ?? 0} Centro(s) POP, ${c?.cras ?? 0} CRAS, ${c?.acolhimento ?? 0} acolhimento adulto e ${c?.cnes_total ?? 0} unidades SUS.`;
}

export function buildSummaryFromCity(city: CityMetadata): CityOpenDataSummary {
	if (city.codigo_ibge === DEFAULT_CITY_IBGE && !city.counts?.centro_pop) {
		return CAMPINAS_OPEN_DATA_SUMMARY;
	}
	return {
		codigo_ibge: city.codigo_ibge,
		codigo_ibge_6: city.codigo_ibge_6,
		nome: city.nome,
		uf: city.uf,
		population_general_2022: city.population_general?.total ?? null,
		generated_at: city.generated_at || catalog.generated_at,
		raw_snapshot_sha256:
			city.summary_sha256 || CAMPINAS_OPEN_DATA_SUMMARY.raw_snapshot_sha256,
		counts: city.counts || CAMPINAS_OPEN_DATA_SUMMARY.counts,
		sources_status: {},
	};
}

export function getCityByIbge(ibge: string): CityMetadata | undefined {
	const clean = ibge.replace(/\D/g, "");
	return AVAILABLE_CITIES.find(
		(city) => city.codigo_ibge === clean || city.codigo_ibge_6 === clean,
	);
}

export function getCityBySlug(slug: string): CityMetadata | undefined {
	const target = normalizeSearchText(slug);
	if (!target) return undefined;

	if (/^\d{6,7}$/.test(target)) {
		return getCityByIbge(target);
	}

	const exact = AVAILABLE_CITIES.find((city) => city.slug === target);
	if (exact) return exact;

	// Retrocompatibilidade com slugs legados sem sufixo -uf (ex.: "campinas", "passo-fundo")
	const legacyMatches = AVAILABLE_CITIES.filter(
		(city) => city.slug.replace(/-[a-z]{2}$/, "") === target,
	);
	if (legacyMatches.length === 0) return undefined;
	if (legacyMatches.length === 1) return legacyMatches[0];

	return [...legacyMatches].sort((a, b) => {
		const aPilot = a.status === "pilot_active" ? 0 : a.is_capital ? 1 : 2;
		const bPilot = b.status === "pilot_active" ? 0 : b.is_capital ? 1 : 2;
		if (aPilot !== bPilot) return aPilot - bPilot;
		const popDiff =
			(b.population_general?.total ?? 0) - (a.population_general?.total ?? 0);
		if (popDiff !== 0) return popDiff;
		return (b.counts?.total_services ?? 0) - (a.counts?.total_services ?? 0);
	})[0];
}

export function haversineKm(
	lat1: number,
	lng1: number,
	lat2: number,
	lng2: number,
): number {
	const toRad = (deg: number) => (deg * Math.PI) / 180;
	const earthRadiusKm = 6371;
	const dLat = toRad(lat2 - lat1);
	const dLng = toRad(lng2 - lng1);
	const a =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
	return 2 * earthRadiusKm * Math.asin(Math.sqrt(a));
}

export function findNearestCity(lat: number, lng: number): CityMetadata {
	let best = AVAILABLE_CITIES[0];
	let bestDist = Number.POSITIVE_INFINITY;
	for (const city of AVAILABLE_CITIES) {
		const [cLat, cLng] = city.coords_centro;
		const dist = haversineKm(lat, lng, cLat, cLng);
		if (dist < bestDist) {
			bestDist = dist;
			best = city;
		}
	}
	return best;
}
