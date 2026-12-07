import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";
import {
	CENSUS_REALITY,
	POPULACAO_CENSO_2024,
	VAGAS_ACOLHIMENTO,
} from "@/data/census-reality";
import corporateServices from "@/data/corporate-services.json";
import financialGoals from "@/data/financial-goals.json";
import { FORMACAO_MODULOS } from "@/data/formacaoCatalog";
import partnersData from "@/data/partners.json";
import { getTurnActions } from "@/features/game-loop/turnActions";

const ROOT = process.cwd();

function collectSourceFiles(dir: string, out: string[] = []): string[] {
	const { readdirSync, statSync } =
		require("node:fs") as typeof import("node:fs");
	for (const entry of readdirSync(dir)) {
		const full = path.join(dir, entry);
		const st = statSync(full);
		if (st.isDirectory()) {
			collectSourceFiles(full, out);
		} else if (full.endsWith(".ts") || full.endsWith(".tsx")) {
			out.push(full);
		}
	}
	return out;
}

describe("Auditoria de Verdade & Não-Regressão (Premissa 1: Entregar, Não Prometer)", () => {
	it("zera marcas antigas, promessas falsas e placeholders nas interfaces públicas", () => {
		const targets = [
			...collectSourceFiles(path.join(ROOT, "src", "app")),
			...collectSourceFiles(path.join(ROOT, "src", "components")),
			...collectSourceFiles(path.join(ROOT, "src", "features")),
		];

		const bannedPatterns = [
			"Caminhos Campinas",
			"Campinas Invisível",
			"PROJETO TRANS-SABERES",
			"Wikimedia/Wikidata",
			"Wikimedia Commons",
			"Acesso total ao Data Lake",
			"Este projeto ainda não está operando",
			"3000-0000",
			"5519999999999",
			"Criptografado (K-5)",
			"Gravar Áudio (Breve)",
			"Entrar com Google (Em Breve)",
			"DADOS ANONIMIZADOS (K-5)",
			"3 Equipes",
			'Selo "Empresa Amiga da Rua"',
			"Falar com Consultor",
			"Crédito Social",
			"Fundação FEAC, Cândido Ferreira",
		];

		const violations: string[] = [];
		for (const file of targets) {
			const content = readFileSync(file, "utf-8");
			for (const pattern of bannedPatterns) {
				if (content.includes(pattern)) {
					violations.push(`${path.relative(ROOT, file)} :: "${pattern}"`);
				}
			}
		}

		expect(violations).toEqual([]);
	});

	it("transparência não possui botões travados em Processando", () => {
		const transparenciaSrc = readFileSync(
			path.join(ROOT, "src", "app", "transparencia", "page.tsx"),
			"utf-8",
		);
		expect(transparenciaSrc).not.toContain("Processando");
	});

	it("diretório de apoio (/hub) não mistura URLs no campo de telefone nem placeholders", () => {
		for (const partner of partnersData as Array<{
			id: string;
			contact?: string;
			website?: string;
		}>) {
			if (partner.contact) {
				expect(partner.contact).not.toContain("3000-0000");
				expect(partner.contact).not.toContain("facebook.com");
				expect(partner.contact).not.toContain(".org.br");
			}
		}
	});

	it("orçamento piloto fecha exatos R$ 15.970,00 sem metas vencidas de Q1/2026", () => {
		const sum = financialGoals.pilot_budget.reduce(
			(acc, item) => acc + item.value,
			0,
		);
		expect(sum).toBe(financialGoals.fundraising.target);
		expect(sum).toBe(15970);

		const targetsSerialized = JSON.stringify(financialGoals.pilot_targets);
		expect(targetsSerialized).not.toContain('"value":"Q1"');
	});

	it("catálogo de parcerias corporativas não expõe WhatsApp placeholder 5519999999999", () => {
		const raw = JSON.stringify(corporateServices);
		expect(raw).not.toContain("5519999999999");
		expect(raw).not.toContain("Empresa que Dá Voz à Rua");
		expect(raw).not.toContain("Patrocínio Master no Jogo");
	});

	it("dados censitários de Campinas espelham o Censo FEAC 2024 sem contradições", () => {
		expect(POPULACAO_CENSO_2024).toBe(1557);
		expect(VAGAS_ACOLHIMENTO).toBe(362);
		expect(CENSUS_REALITY.causes.unemployment).toBe(61.2);
		expect(CENSUS_REALITY.causes.familyConflict).toBe(71.5);
	});

	it("ementa-curso-piloto.txt tem quebras reais e lista todos os 8 módulos oficiais", () => {
		const txt = readFileSync(
			path.join(ROOT, "public", "assets", "docs", "ementa-curso-piloto.txt"),
			"utf-8",
		);
		expect(txt).not.toContain("\\n");
		expect(txt.toUpperCase()).not.toContain("CAMINHOS CAMPINAS");
		for (const mod of FORMACAO_MODULOS) {
			expect(txt).toContain(mod.titulo);
		}
	});

	it("cartões de turno explicam todos os efeitos no rótulo (incluindo Saúde no Centro POP)", () => {
		const actions = getTurnActions({
			time: 10,
			money: 10,
			weather: { condition: "CLEAR", temperature: 25, durationHours: 1 },
			isAtShelter: false,
			workTool: {
				type: null,
				condition: 100,
				capacity: 0,
				riskFactor: 0,
				isConfiscated: false,
			},
			energy: 80,
		});
		const centroPop = actions.find((a) => a.variant === "centro_pop");
		expect(centroPop?.effectBadge).toContain("Dignidade");
		expect(centroPop?.effectBadge).toContain("Saúde");
	});
});

describe("ImpactReport — distinção entre Vitória Social e 72h Completadas", () => {
	it("exibe banner próprio em VITÓRIA_SOCIAL e só exibe 72 HORAS COMPLETADAS em DESAFIO_72H_CONCLUIDO", async () => {
		vi.resetModules();
		vi.doMock("@/contexts/GameContext", () => ({
			useGameContext: () => ({
				day: 2,
				money: 127.5,
				dignity: 65,
				health: 92,
				history: [],
				employed_formal: false,
				avatar: { name: "Teste", ageRange: "adulto" },
			}),
		}));
		vi.doMock("@/contexts/ServicesContext", () => ({
			useServices: () => ({
				activeCity: { nome: "Campinas", uf: "SP", codigo_ibge: "3509502" },
			}),
		}));

		const { ImpactReport } = await import("@/features/dashboard/ImpactReport");

		const { rerender } = render(
			createElement(ImpactReport, {
				onRestart: () => {},
				gameOverResult: { reason: "VITÓRIA_SOCIAL" },
			}),
		);
		expect(
			screen.getByText(/VITÓRIA SOCIAL • AUTONOMIA ALCANÇADA/i),
		).toBeTruthy();
		expect(screen.queryByText(/72 HORAS COMPLETADAS/i)).toBeNull();

		rerender(
			createElement(ImpactReport, {
				onRestart: () => {},
				gameOverResult: { reason: "DESAFIO_72H_CONCLUIDO" },
			}),
		);
		expect(
			screen.getAllByText(/72 HORAS COMPLETADAS/i).length,
		).toBeGreaterThanOrEqual(1);
	});
});
