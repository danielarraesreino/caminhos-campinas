import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
	partner: { findMany: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import { getHubPartners } from "@/lib/content/partners";

interface FakePartner {
	id: string;
	name: string;
	category: string;
	whatsapp: string | null;
	description: string | null;
	address: string | null;
	status: string;
	createdAt: Date;
}

const DB_PARTNERS: FakePartner[] = [
	{
		id: "aprovada-cozinha",
		name: "Cozinha Solidária do Centro",
		category: "NGO",
		whatsapp: "19999990000",
		description: "Marmitas quentes de segunda a sexta.",
		address: "Praça da Catedral",
		status: "APPROVED",
		createdAt: new Date("2026-03-01T12:00:00Z"),
	},
	{
		id: "aprovada-incompleta",
		name: "Coletivo sem ficha completa",
		category: "GOV",
		whatsapp: null,
		description: null,
		address: null,
		status: "APPROVED",
		createdAt: new Date("2026-01-05T12:00:00Z"),
	},
	{
		id: "pendente",
		name: "Aguardando moderação",
		category: "NGO",
		whatsapp: "19988887777",
		description: "Não pode aparecer no Hub.",
		address: "Rua X",
		status: "PENDING",
		createdAt: new Date("2026-04-01T12:00:00Z"),
	},
	{
		id: "rejeitada",
		name: "Reprovada pela moderação",
		category: "COMPANY",
		whatsapp: "19977776666",
		description: "Não pode aparecer no Hub.",
		address: "Rua Y",
		status: "REJECTED",
		createdAt: new Date("2026-04-02T12:00:00Z"),
	},
];

function respectWhereStatus({ where }: { where?: { status?: string } } = {}) {
	return Promise.resolve(
		DB_PARTNERS.filter((p) => !where?.status || p.status === where.status),
	);
}

describe("getHubPartners", () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		prismaMock.partner.findMany.mockReset();
		prismaMock.partner.findMany.mockImplementation(respectWhereStatus);
	});

	it("exibe a organização aprovada e ignora pendente e rejeitada", async () => {
		const ids = (await getHubPartners()).map((partner) => partner.id);

		expect(ids).toContain("aprovada-cozinha");
		expect(ids).toContain("aprovada-incompleta");
		expect(ids).not.toContain("pendente");
		expect(ids).not.toContain("rejeitada");
	});

	it("mantém as 6 fichas curadas ao lado dos cadastros da rede", async () => {
		const partners = await getHubPartners();

		expect(
			partners.filter((partner) => partner.origin === "curadoria"),
		).toHaveLength(6);
		expect(partners.some((partner) => partner.origin === "comunidade")).toBe(
			true,
		);
	});

	it("destraduz a categoria e deixa campos ausentes indefinidos", async () => {
		const partners = await getHubPartners();
		const cozinha = partners.find((p) => p.id === "aprovada-cozinha");
		const incompleta = partners.find((p) => p.id === "aprovada-incompleta");

		expect(cozinha?.type).toBe("ONG");
		expect(cozinha?.contact).toBe("19999990000");
		expect(incompleta?.type).toBe("PUBLICO");
		expect(incompleta?.address).toBeUndefined();
		expect(incompleta?.contact).toBeUndefined();
		expect(incompleta?.description).toBe("");
	});

	it("continua servindo a lista curada com o Postgres fora", async () => {
		const consoleError = vi
			.spyOn(console, "error")
			.mockImplementation(() => {});
		prismaMock.partner.findMany.mockRejectedValue(
			new Error("Can't reach database server"),
		);

		const partners = await getHubPartners();

		expect(partners).toHaveLength(6);
		expect(partners.every((partner) => partner.origin === "curadoria")).toBe(
			true,
		);
		expect(consoleError).toHaveBeenCalled();
	});
});
