import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
	AVAILABLE_CITIES,
	findNearestCity,
	getCityByIbge,
} from "@/data/cities";
import { resolveCityDataUrl } from "@/lib/formacaoMediaUrl";

describe("Multi-City Wave 1 Catalog & Packages", () => {
	it("exposes all 15 Wave 1 cities including required RS and MS targets", () => {
		expect(AVAILABLE_CITIES).toHaveLength(15);
		const codes = new Set(AVAILABLE_CITIES.map((c) => c.codigo_ibge));
		for (const required of ["3509502", "4314100", "4314902", "5002704"]) {
			expect(codes.has(required)).toBe(true);
		}
		expect(getCityByIbge("4314100")?.nome).toBe("Passo Fundo");
		expect(getCityByIbge("4314902")?.nome).toBe("Porto Alegre");
		expect(getCityByIbge("5002704")?.nome).toBe("Campo Grande");
	});

	it("finds the nearest Wave 1 city from coordinates", () => {
		expect(findNearestCity(-28.26, -52.4).codigo_ibge).toBe("4314100");
		expect(findNearestCity(-30.03, -51.22).codigo_ibge).toBe("4314902");
		expect(findNearestCity(-20.47, -54.62).codigo_ibge).toBe("5002704");
		expect(findNearestCity(-22.91, -47.06).codigo_ibge).toBe("3509502");
	});

	it("has all 15 pre-collected JSON city packages on disk with valid SUAS/CNES records", () => {
		const citiesDir = path.join(process.cwd(), "public", "data", "cities");
		for (const city of AVAILABLE_CITIES) {
			const pkgPath = path.join(citiesDir, `${city.codigo_ibge}.json`);
			expect(fs.existsSync(pkgPath)).toBe(true);
			const parsed = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
			expect(parsed.summary?.codigo_ibge).toBe(city.codigo_ibge);
			expect(Array.isArray(parsed.services)).toBe(true);
			expect(parsed.services.length).toBeGreaterThan(10);
			const hasCoords = parsed.services.some(
				(s: { coords?: unknown }) =>
					Array.isArray(s.coords) && s.coords.length === 2,
			);
			expect(hasCoords).toBe(true);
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
