import { describe, expect, it } from "vitest";
import type { ServiceLocation } from "@/contexts/ServicesContext";
import {
	buildDirectionsUrl,
	buildMunicipalDiagnosis,
	buildPragmaticResponse,
	formatTelHref,
	PRAGMATIC_NEEDS,
} from "@/lib/cities/pragmaticGuide";
import type { CityMetadata } from "@/lib/cities/types";

const BASE_CITY: CityMetadata = {
	codigo_ibge: "4209102",
	codigo_ibge_6: "420910",
	slug: "joinville-sc",
	nome: "Joinville",
	uf: "SC",
	regiao: "Sul",
	coords_centro: [-26.304, -48.846],
	status: "candidate",
	maturity_tier: 1,
	porte_ibge: "Grande Porte",
	population_general: {
		total: 616317,
		reference_year: 2022,
		source_org: "IBGE",
		source_url: "https://ibge.gov.br",
		verification_status: "verified",
	},
	socioeconomic: {
		idhm: 0.809,
		idhm_year: 2010,
		gini: 0.49,
		gini_year: 2010,
		renda_per_capita: 1114.36,
		pib_per_capita: 74500,
		pib_year: 2023,
		sources: ["Ipeadata", "IBGE"],
	},
	counts: {
		total_services: 4,
		total_services_and_oscs: 4,
		centro_pop: 1,
		cras: 1,
		creas: 0,
		acolhimento: 0,
		cnes_total: 2,
		caps: 1,
		ubs: 0,
		upa: 1,
		oscs_ipea: 1,
		oscs_work_income: 1,
	},
	official_sources: [],
};

const SAMPLE_SERVICES: ServiceLocation[] = [
	{
		id: "suas-centropop-4209102-1",
		name: "Centro POP Joinville",
		type: "ASSISTENCIA",
		coords: [-26.305, -48.847],
		address: "Rua Abdon Batista, 123",
		phone: "(47) 3433-0001",
	},
	{
		id: "suas-cras-4209102-2",
		name: "CRAS Adhemar Garcia",
		type: "ASSISTENCIA",
		coords: [-26.33, -48.84],
	},
	{
		id: "cnes-4209102-10",
		name: "UPA Sul Joinville",
		type: "SAUDE",
		cnes_code: "10",
		coords: [-26.32, -48.85],
	},
	{
		id: "cnes-4209102-11",
		name: "CAPS II Joinville",
		type: "HEALTH_MENTAL",
		cnes_code: "11",
		coords: [-26.31, -48.84],
	},
	{
		id: "ipea-osc-4209102-99",
		name: "Cooperativa de Reciclagem União",
		type: "TRABALHO",
		category: "Trabalho, Renda e Economia Solidária",
		coords: [-26.3, -48.85],
	},
];

describe("Pragmatic Guide & Municipal Diagnosis (v2.2)", () => {
	it("exposes all 6 pragmatic immediate needs including trabalho_renda", () => {
		expect(PRAGMATIC_NEEDS.map((n) => n.id)).toEqual([
			"alimentacao",
			"acolhimento",
			"saude",
			"documentos",
			"higiene",
			"trabalho_renda",
		]);
	});

	it("returns direct units for saude, documentos, higiene and trabalho_renda", () => {
		const saude = buildPragmaticResponse(BASE_CITY, SAMPLE_SERVICES, "saude");
		expect(saude.isFallback).toBe(false);
		expect(saude.activeUnits[0]?.name).toContain("UPA");
		expect(saude.emergency?.tel).toBe("192");

		const docs = buildPragmaticResponse(
			BASE_CITY,
			SAMPLE_SERVICES,
			"documentos",
		);
		expect(docs.isFallback).toBe(false);
		expect(docs.activeUnits[0]?.name).toContain("Centro POP");

		const banho = buildPragmaticResponse(BASE_CITY, SAMPLE_SERVICES, "higiene");
		expect(banho.isFallback).toBe(false);
		expect(banho.activeUnits.some((s) => s.name.includes("Centro POP"))).toBe(
			true,
		);

		const work = buildPragmaticResponse(
			BASE_CITY,
			SAMPLE_SERVICES,
			"trabalho_renda",
		);
		expect(work.isFallback).toBe(false);
		expect(work.activeUnits[0]?.name).toContain("Cooperativa");
		expect(work.emergency?.tel).toBe("158");
	});

	it("returns honest SUAS fallback instead of empty list when direct alimentacao or acolhimento is absent", () => {
		const food = buildPragmaticResponse(
			BASE_CITY,
			SAMPLE_SERVICES,
			"alimentacao",
		);
		expect(food.isFallback).toBe(true);
		expect(food.fallbackNotice).toContain("Joinville");
		expect(food.activeUnits.length).toBeGreaterThan(0);
		expect(food.activeUnits[0]?.name).toContain("Centro POP");

		const shelter = buildPragmaticResponse(
			BASE_CITY,
			SAMPLE_SERVICES,
			"acolhimento",
		);
		expect(shelter.isFallback).toBe(true);
		expect(shelter.fallbackNotice).toContain("Censo SUAS 2024");
		expect(shelter.activeUnits[0]?.name).toContain("Centro POP");
		expect(shelter.emergency?.tel).toBe("100");
	});

	it("builds diagnosis with porte, IDHM tier, gaps, policies checklist and ODS snapshot", () => {
		const diag = buildMunicipalDiagnosis(BASE_CITY);
		expect(diag.tier).toBe(1);
		expect(diag.porteLabel).toBe("Grande Porte");
		expect(diag.idhmTierLabel).toBe("Muito Alto");
		expect(diag.shortDescription).toContain("Joinville/SC");
		expect(diag.gaps).toContain(
			"Sem acolhimento adulto aberto na base federal",
		);
		expect(diag.publicPoliciesChecklist.length).toBe(8);
		expect(diag.odsSnapshot.map((i) => i.ods)).toContain("ODS 8");
	});

	it("formats tel href and Google Maps directions URLs cleanly", () => {
		expect(formatTelHref("(47) 3433-0001")).toBe("tel:4734330001");
		expect(formatTelHref("")).toBeNull();
		expect(buildDirectionsUrl(SAMPLE_SERVICES[0], "Joinville - SC")).toContain(
			"destination=-26.305,-48.847",
		);
	});
});
