import { beforeEach, describe, expect, it, vi } from "vitest";

// vi.hoisted porque o factory do vi.mock sobe acima dos imports.
const prismaMock = vi.hoisted(() => ({
	post: { findMany: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import { getJournalEntries } from "@/lib/content/journal";

interface FakePost {
	id: string;
	title: string | null;
	content: string;
	author: string | null;
	category: string;
	status: string;
	createdAt: Date;
}

const DB_POSTS: FakePost[] = [
	{
		id: "aprovado-recente",
		title: "A fila do Bom Prato às cinco da manhã",
		content: "Cheguei antes do sol.\nA fila já dobrava o quarteirão.",
		author: "Seu Antônio",
		category: "RELATO",
		status: "APPROVED",
		// Meio-dia UTC evita que o fuso de Campinas empurre o dia para trás.
		createdAt: new Date("2026-03-10T12:00:00Z"),
	},
	{
		id: "aprovado-anonimo",
		title: null,
		content: "Poesia sem assinatura, porque assinar aqui custa caro.",
		author: null,
		category: "POESIA",
		status: "APPROVED",
		createdAt: new Date("2026-02-01T12:00:00Z"),
	},
	{
		id: "pendente",
		title: "Ainda não passou pela moderação",
		content: "Este texto não pode vazar para a página pública.",
		author: "Fulana",
		category: "DENUNCIA",
		status: "PENDING",
		createdAt: new Date("2026-04-01T12:00:00Z"),
	},
	{
		id: "rejeitado",
		title: "Reprovado pela moderação",
		content: "Este texto não pode vazar para a página pública.",
		author: "Beltrano",
		category: "DENUNCIA",
		status: "REJECTED",
		createdAt: new Date("2026-04-02T12:00:00Z"),
	},
];

// O mock honra o `where` para que o teste valide o filtro real da query,
// e não apenas o que a fixture devolve.
function respectWhereStatus({ where }: { where?: { status?: string } } = {}) {
	return Promise.resolve(
		DB_POSTS.filter((post) => !where?.status || post.status === where.status),
	);
}

describe("getJournalEntries", () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		prismaMock.post.findMany.mockReset();
		prismaMock.post.findMany.mockImplementation(respectWhereStatus);
	});

	it("publica o post aprovado e ignora pendente e rejeitado", async () => {
		const entries = await getJournalEntries();
		const ids = entries.map((entry) => entry.id);

		expect(ids).toContain("aprovado-recente");
		expect(ids).toContain("aprovado-anonimo");
		expect(ids).not.toContain("pendente");
		expect(ids).not.toContain("rejeitado");
	});

	it("mantém os textos editoriais estáticos ao lado dos da comunidade", async () => {
		const entries = await getJournalEntries();

		expect(entries.some((entry) => entry.origin === "editorial")).toBe(true);
		expect(entries.some((entry) => entry.origin === "comunidade")).toBe(true);
		// Os 6 textos editoriais do JSON continuam todos no ar.
		expect(
			entries.filter((entry) => entry.origin === "editorial"),
		).toHaveLength(6);
	});

	it("ordena do mais recente para o mais antigo", async () => {
		const entries = await getJournalEntries();
		const timestamps = entries.map((entry) => Date.parse(entry.date));

		for (let i = 1; i < timestamps.length; i++) {
			expect(timestamps[i - 1]).toBeGreaterThanOrEqual(timestamps[i]);
		}
	});

	it("marca autor anônimo e traduz a categoria crua do formulário", async () => {
		const entries = await getJournalEntries();
		const anonima = entries.find((entry) => entry.id === "aprovado-anonimo");
		const relato = entries.find((entry) => entry.id === "aprovado-recente");

		expect(anonima?.author).toBe("Anônimo");
		expect(anonima?.title).toBeUndefined();
		expect(anonima?.category).toBe("Poesia");
		expect(relato?.category).toBe("Relato");
		expect(relato?.date).toBe("2026-03-10");
	});

	it("continua servindo o acervo estático com o Postgres fora", async () => {
		const consoleError = vi
			.spyOn(console, "error")
			.mockImplementation(() => {});
		prismaMock.post.findMany.mockRejectedValue(
			new Error("Can't reach database server"),
		);

		const entries = await getJournalEntries();

		expect(entries).toHaveLength(6);
		expect(entries.every((entry) => entry.origin === "editorial")).toBe(true);
		expect(consoleError).toHaveBeenCalled();
	});
});
