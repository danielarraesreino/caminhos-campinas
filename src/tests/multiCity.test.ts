import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
	AVAILABLE_CITIES,
	CADUNICO_REFERENCE_DATE,
	findNearestCity,
	getCityByIbge,
	getCityBySlug,
	TOTAL_CADUNICO_POP_RUA,
	TOTAL_UFS_COVERED,
	WAVE1_IBGE_CODES,
} from "@/data/cities";
import { resolveCityDataUrl } from "@/lib/formacaoMediaUrl";

describe("Multi-City Wave 2 Catalog, Civic Data & Packages", () => {
	it("exposes >= 200 cities across all 27 UFs with unique slugs and Wave 1 targets", () => {
		expect(AVAILABLE_CITIES.length).toBeGreaterThanOrEqual(200);
		expect(TOTAL_UFS_COVERED).toBe(27);

		const codes = new Set(AVAILABLE_CITIES.map((c) => c.codigo_ibge));
		const slugs = new Set(AVAILABLE_CITIES.map((c) => c.slug));
		expect(codes.size).toBe(AVAILABLE_CITIES.length);
		expect(slugs.size).toBe(AVAILABLE_CITIES.length);

		for (const required of WAVE1_IBGE_CODES) {
			expect(codes.has(required)).toBe(true);
		}
		expect(getCityByIbge("4314100")?.nome).toBe("Passo Fundo");
		expect(getCityByIbge("4314902")?.nome).toBe("Porto Alegre");
		expect(getCityByIbge("5002704")?.nome).toBe("Campo Grande");
		expect(getCityByIbge("4205407")?.nome).toBe("Florianópolis");
	});

	it("supports canonical <nome>-<uf> slugs and legacy Wave 1 slugs", () => {
		expect(getCityBySlug("campinas")?.codigo_ibge).toBe("3509502");
		expect(getCityBySlug("campinas-sp")?.codigo_ibge).toBe("3509502");
		expect(getCityBySlug("passo-fundo")?.codigo_ibge).toBe("4314100");
		expect(getCityBySlug("passo-fundo-rs")?.codigo_ibge).toBe("4314100");
		expect(getCityBySlug("salvador")?.codigo_ibge).toBe("2927408");
		expect(getCityBySlug("florianopolis-sc")?.codigo_ibge).toBe("4205407");
	});

	it("includes socioeconomic indicators (IDHM, PIB) and TSE 2024 political data", () => {
		const campinas = getCityByIbge("3509502");
		expect(campinas?.socioeconomic?.idhm).toBeGreaterThan(0.7);
		expect(campinas?.socioeconomic?.pib_per_capita).toBeGreaterThan(50000);
		expect(campinas?.political_profile?.mayor?.party).toBe("REPUBLICANOS");
		expect(
			campinas?.political_profile?.council?.total_seats,
		).toBeGreaterThanOrEqual(30);

		const withIdhm = AVAILABLE_CITIES.filter(
			(c) => c.socioeconomic?.idhm != null,
		);
		const withPolitics = AVAILABLE_CITIES.filter(
			(c) =>
				Boolean(c.political_profile?.mayor?.name) ||
				Boolean(c.political_profile?.is_federal_district),
		);
		expect(withIdhm.length).toBeGreaterThan(AVAILABLE_CITIES.length * 0.9);
		expect(withPolitics.length).toBeGreaterThan(AVAILABLE_CITIES.length * 0.95);
	});

	it("preserva o censo FEAC 2024 de Campinas e integra CadÚnico Pop Rua verificado nos 229 municípios", () => {
		const campinas = getCityByIbge("3509502");
		expect(campinas?.population_pop_rua?.official).toBe(1557);
		expect(campinas?.population_pop_rua?.ngo_estimate).toBe(3000);
		expect(campinas?.population_pop_rua?.cadunico_count).toBe(3094);
		expect(campinas?.population_pop_rua?.cadunico_reference).toBe("11/2026");

		const saoPaulo = getCityByIbge("3550308");
		expect(saoPaulo?.population_pop_rua?.official).toBe(106036);
		expect(saoPaulo?.population_pop_rua?.verification_status).toBe("verified");
		expect(saoPaulo?.population_pop_rua?.source_url).toContain(
			"visdata.mds.gov.br",
		);

		const withCadunico = AVAILABLE_CITIES.filter(
			(c) =>
				c.population_pop_rua?.verification_status === "verified" &&
				(c.population_pop_rua?.cadunico_count ?? 0) > 0,
		);
		expect(withCadunico.length).toBe(AVAILABLE_CITIES.length);
		expect(CADUNICO_REFERENCE_DATE).toBe("11/2026");
		expect(TOTAL_CADUNICO_POP_RUA).toBe(331236);
	});

	it("finds the nearest mapped city from coordinates", () => {
		expect(findNearestCity(-28.26, -52.4).codigo_ibge).toBe("4314100");
		expect(findNearestCity(-30.03, -51.22).codigo_ibge).toBe("4314902");
		expect(findNearestCity(-20.47, -54.62).codigo_ibge).toBe("5002704");
		expect(findNearestCity(-22.91, -47.06).codigo_ibge).toBe("3509502");
	});

	it("keeps all 15 Wave 1 local fallback JSON packages intact on disk", () => {
		const citiesDir = path.join(process.cwd(), "public", "data", "cities");
		for (const ibge of WAVE1_IBGE_CODES) {
			const pkgPath = path.join(citiesDir, `${ibge}.json`);
			expect(fs.existsSync(pkgPath)).toBe(true);
			const parsed = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
			expect(parsed.summary?.codigo_ibge).toBe(ibge);
			expect(Array.isArray(parsed.services)).toBe(true);
			expect(parsed.services.length).toBeGreaterThan(10);
			const hasCoords = parsed.services.some(
				(s: { coords?: unknown }) =>
					Array.isArray(s.coords) && s.coords.length === 2,
			);
			expect(hasCoords).toBe(true);
			expect(parsed.metadata?.population_pop_rua?.verification_status).toBe(
				"verified",
			);
			expect(
				parsed.metadata?.population_pop_rua?.cadunico_count,
			).toBeGreaterThan(0);
			if (ibge === "3509502") {
				expect(parsed.metadata?.population_pop_rua?.official).toBe(1557);
				expect(parsed.metadata?.population_pop_rua?.ngo_estimate).toBe(3000);
			}
		}
	});

	it("resolves city package URLs cleanly for R2 and local fallback", () => {
		const prev = process.env.NEXT_PUBLIC_R2_MEDIA_URL;
		delete process.env.NEXT_PUBLIC_R2_MEDIA_URL;
		expect(resolveCityDataUrl("4314100")).toBe("/data/cities/4314100.json");
		process.env.NEXT_PUBLIC_R2_MEDIA_URL = "https://pub-exemplo.r2.dev/";
		expect(resolveCityDataUrl("4314100")).toBe(
			"https://pub-exemplo.r2.dev/cities/4314100.json",
		);
		if (prev === undefined) {
			delete process.env.NEXT_PUBLIC_R2_MEDIA_URL;
		} else {
			process.env.NEXT_PUBLIC_R2_MEDIA_URL = prev;
		}
	});
});
