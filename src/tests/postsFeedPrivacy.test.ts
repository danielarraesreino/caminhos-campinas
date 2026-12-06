import { beforeEach, describe, expect, it, vi } from "vitest";
import { ROLES } from "@/lib/roles";

/**
 * `GET /api/posts` não existia: o painel de moderação chamava a rota e levava
 * 405, então o texto enviado em /jornal/submeter ficava PENDING para sempre —
 * ninguém tinha como aprová-lo.
 *
 * Ao abrir a rota, ela passa a valer a mesma regra das irmãs (`/api/stories`,
 * `/api/partners`): texto não moderado é só de admin. E vale uma a mais, própria
 * daqui: o formulário do jornal pede contato "para retorno", e quem escreve uma
 * denúncia deixa ali o próprio telefone. Esse campo não pode sair numa rota
 * pública junto com o texto que ele denuncia.
 */
const postFindMany = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({
	prisma: { post: { findMany: (...args: unknown[]) => postFindMany(...args) } },
}));

const authMock = vi.hoisted(() => vi.fn());
vi.mock("@/auth", () => ({ auth: () => authMock() }));

const { GET } = await import("@/app/api/posts/route");

const visitante = { user: { role: ROLES.USER } };
const admin = { user: { role: ROLES.ADMIN } };

function req(status?: string) {
	const url = status
		? `http://localhost/api/posts?status=${status}`
		: "http://localhost/api/posts";
	return new Request(url);
}

/** Argumentos com que a rota consultou o banco. */
function consulta() {
	return postFindMany.mock.calls[0]?.[0] as {
		where?: unknown;
		select?: Record<string, boolean>;
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	postFindMany.mockResolvedValue([]);
});

describe("GET /api/posts", () => {
	it("sem sessão, consulta apenas textos aprovados", async () => {
		authMock.mockResolvedValue(null);
		await GET(req());
		expect(consulta().where).toEqual({ status: "APPROVED" });
	});

	it("visitante autenticado (inclusive anônimo) não alcança pendentes", async () => {
		authMock.mockResolvedValue(visitante);
		await GET(req());
		expect(consulta().where).toEqual({ status: "APPROVED" });
	});

	it("visitante não escapa pelo ?status=PENDING", async () => {
		authMock.mockResolvedValue(visitante);
		await GET(req("PENDING"));
		expect(consulta().where).toEqual({ status: "APPROVED" });
	});

	it("não devolve o contato de quem escreveu nem o vínculo com a conta", async () => {
		authMock.mockResolvedValue(visitante);
		await GET(req());

		const { select } = consulta();
		expect(select).toBeDefined();
		expect(select).not.toHaveProperty("contact");
		expect(select).not.toHaveProperty("userId");
		// O que a página do jornal precisa continua saindo.
		expect(select?.content).toBe(true);
		expect(select?.author).toBe(true);
	});

	it("admin vê tudo, senão o painel de moderação fica sem o que moderar", async () => {
		authMock.mockResolvedValue(admin);
		await GET(req());

		const { where, select } = consulta();
		expect(where).toEqual({});
		// Sem select: o moderador recebe o registro inteiro, contato incluso, que é
		// como ele dá o retorno prometido a quem enviou.
		expect(select).toBeUndefined();
	});

	it("admin filtra por status quando pede", async () => {
		authMock.mockResolvedValue(admin);
		await GET(req("PENDING"));
		expect(consulta().where).toEqual({ status: "PENDING" });
	});

	it("responde 500 quando o Postgres cai, sem derrubar o painel com exceção crua", async () => {
		const consoleError = vi
			.spyOn(console, "error")
			.mockImplementation(() => {});
		authMock.mockResolvedValue(admin);
		postFindMany.mockRejectedValue(new Error("Can't reach database server"));

		const res = await GET(req());

		expect(res.status).toBe(500);
		consoleError.mockRestore();
	});
});
