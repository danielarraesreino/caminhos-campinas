import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import {
	achatarBibliotecaCatalogo,
	contarBibliotecaCatalogo,
} from "@/data/bibliotecaCatalog";
import {
	AVAILABLE_CITIES,
	CAMPINAS_CNES_SERVICES,
	CAMPINAS_OPEN_DATA_SUMMARY,
	DEFAULT_CITY_IBGE,
	getCityByIbge,
	normalizeIbge6,
} from "@/data/cities";
import { FORMACAO_MODULOS, TOTAL_HORAS_FORMACAO } from "@/data/formacaoCatalog";
import {
	calculateCompletedHours,
	generateDeclarationCode,
} from "@/lib/formacaoProgress";
import { SITE_HOST, SITE_URL } from "@/lib/siteConfig";

vi.mock("@/features/offline-db/useOfflineDB", () => ({
	useOfflineDB: () => ({ db: null }),
}));

vi.mock("@/services/telemetry", () => ({
	TelemetryAction: {
		GAME_OVER: "GAME_OVER",
	},
	telemetryService: {
		track: vi.fn(),
	},
}));

const { GameProvider } = await import("@/contexts/GameContext");

describe("Caminhos Brasil — Cobertura de Consolidação", () => {
	it("GameProvider renderiza children imediatamente no SSR e na montagem sem bloquear com Carregando...", () => {
		const html = renderToString(
			<GameProvider>
				<div data-testid="ssr-child">Conteudo Principal SSR</div>
			</GameProvider>,
		);
		expect(html).toContain("Conteudo Principal SSR");
		expect(html).not.toContain("Carregando...");

		render(
			<GameProvider>
				<div data-testid="client-child">Conteudo Montado</div>
			</GameProvider>,
		);
		expect(screen.getByTestId("client-child")).toBeTruthy();
	});

	it("robots() e sitemap() usam domínio canônico, bloqueiam rotas privadas e listam novas páginas", () => {
		const robotsConfig = robots();
		expect(robotsConfig.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
		const rule = Array.isArray(robotsConfig.rules)
			? robotsConfig.rules[0]
			: robotsConfig.rules;
		expect(rule.disallow).toContain("/auditoria/validar");
		expect(rule.disallow).toContain("/cofre");
		expect(rule.disallow).toContain("/sobre/demo-mode");

		const entries = sitemap();
		const urls = entries.map((e) => e.url);
		expect(urls.every((u) => u.includes(SITE_HOST))).toBe(true);
		expect(urls).toContain(`${SITE_URL}/formacao`);
		expect(urls).toContain(`${SITE_URL}/biblioteca`);
		expect(urls).toContain(`${SITE_URL}/privacidade`);
		for (const mod of FORMACAO_MODULOS) {
			expect(urls).toContain(`${SITE_URL}/formacao/${mod.slug}`);
		}
	});

	it("camada nacional de cidades resolve Campinas 3509502 com metadados e proveniência", () => {
		expect(DEFAULT_CITY_IBGE).toBe("3509502");
		expect(normalizeIbge6("3509502")).toBe("350950");
		expect(AVAILABLE_CITIES.length).toBeGreaterThanOrEqual(1);

		const campinas = getCityByIbge("3509502");
		expect(campinas).toBeDefined();
		expect(campinas?.nome).toBe("Campinas");
		expect(campinas?.population_pop_rua?.official).toBe(1557);
		expect(campinas?.official_sources.length).toBeGreaterThanOrEqual(3);
	});

	it("Escola Aberta possui 8 módulos limpos (16h), sem Matheus nem links quebrados", () => {
		expect(FORMACAO_MODULOS).toHaveLength(8);
		expect(TOTAL_HORAS_FORMACAO).toBe(16);

		const serialized = JSON.stringify(FORMACAO_MODULOS).toLowerCase();
		expect(serialized).not.toContain("matheus");

		for (const mod of FORMACAO_MODULOS) {
			expect(mod.quiz.length).toBeGreaterThanOrEqual(3);
			expect(mod.flashcards.length).toBeGreaterThanOrEqual(3);
			expect(mod.secoesGuia.length).toBeGreaterThanOrEqual(3);
			expect(mod.fontesOficiais.length).toBeGreaterThanOrEqual(2);
			expect(mod.midias.statusMidia).toBe("em_producao");
		}

		expect(calculateCompletedHours(["mod-01", "mod-03"])).toBe(4);
		const codeA = generateDeclarationCode(
			"Maria Silva",
			["mod-01", "mod-02"],
			"2026-12-06",
		);
		const codeB = generateDeclarationCode(
			"maria silva",
			["mod-02", "mod-01"],
			"2026-12-06",
		);
		expect(codeA).toMatch(/^CB-EDU-[0-9A-F]{8}$/);
		expect(codeA).toBe(codeB);
	});

	it("Biblioteca Pública mantém acervo >= 60 obras disponíveis sem conteúdo cedido", () => {
		const counts = contarBibliotecaCatalogo();
		expect(counts.disponiveis).toBeGreaterThanOrEqual(60);

		const items = achatarBibliotecaCatalogo();
		const text = JSON.stringify(items).toLowerCase();
		expect(text).not.toContain("matheus");
	});

	it("dilemas reconciliados eliminam contradições de 16,5%, 32% familiar e Lei 14.489/2023", () => {
		const root = process.cwd();
		for (const rel of [
			"src/data/dilemmas-campinas.json",
			"public/data/dilemmas.json",
		]) {
			const content = readFileSync(path.join(root, rel), "utf-8");
			expect(content).not.toContain("14.489/2023");
			expect(content).not.toContain("16,5% da PopRua");
			expect(content).not.toContain(
				"32% da população de rua aponta conflitos familiares",
			);
			expect(content).not.toContain("Campinas tem 1.300 pessoas");
		}
	});

	it("artefatos enxutos CNES/IBGE/IPEA de Campinas estão íntegros e sem arquivos PHP legados", () => {
		expect(CAMPINAS_CNES_SERVICES).toHaveLength(43);
		for (const item of CAMPINAS_CNES_SERVICES) {
			expect(item.cnes_code).toBeTruthy();
			expect(item.provenance.sha256).toMatch(/^[0-9a-f]{64}$/);
		}

		expect(CAMPINAS_OPEN_DATA_SUMMARY.population_general_2022).toBe(1139047);
		expect(CAMPINAS_OPEN_DATA_SUMMARY.counts.caps).toBe(15);
		expect(CAMPINAS_OPEN_DATA_SUMMARY.counts.ubs).toBe(20);
		expect(CAMPINAS_OPEN_DATA_SUMMARY.counts.upa).toBe(8);
		expect(CAMPINAS_OPEN_DATA_SUMMARY.counts.oscs_ipea).toBe(5437);

		const root = process.cwd();
		expect(existsSync(path.join(root, "public", "upload.php"))).toBe(false);
		expect(existsSync(path.join(root, "public", "upload_dilema.php"))).toBe(
			false,
		);
	});
});
