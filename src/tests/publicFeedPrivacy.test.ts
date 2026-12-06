import { beforeEach, describe, expect, it, vi } from "vitest";
import { ROLES } from "@/lib/roles";

/**
 * As rotas de leitura não podem devolver conteúdo não moderado.
 *
 * `GET /api/stories` devolvia os 50 relatos mais recentes sem filtro e sem
 * exigir sessão, e `GET /api/partners` devolvia a tabela inteira (com
 * `?status=PENDING` funcionando para qualquer um). Fechar o painel de moderação
 * não resolvia: a API era a porta dos fundos.
 *
 * O que se protege aqui não é um detalhe técnico — é o relato de quem vive na
 * rua, escrito na expectativa de passar por revisão antes de virar público.
 */
const storyFindMany = vi.fn();
const partnerFindMany = vi.fn();

vi.mock("@/lib/prisma", () => ({
	prisma: {
		communityStory: {
			findMany: (...args: unknown[]) => storyFindMany(...args),
		},
		partner: {
			findMany: (...args: unknown[]) => partnerFindMany(...args),
		},
		$queryRaw: () => Promise.resolve([{ "?column?": 1 }]),
	},
}));

const authMock = vi.fn();
vi.mock("@/auth", () => ({
	auth: () => authMock(),
}));

const { GET: getStories } = await import("@/app/api/stories/route");
const { GET: getPartners } = await import("@/app/api/partners/route");

const visitante = { user: { role: ROLES.USER } };
const admin = { user: { role: ROLES.ADMIN } };

/** Devolve a cláusula `where` com que a rota consultou o banco. */
function whereDaConsulta(mock: ReturnType<typeof vi.fn>) {
	return (mock.mock.calls[0]?.[0] as { where?: unknown })?.where;
}

beforeEach(() => {
	vi.clearAllMocks();
	storyFindMany.mockResolvedValue([]);
	partnerFindMany.mockResolvedValue([]);
});

describe("GET /api/stories", () => {
	it("sem sessão, consulta apenas relatos aprovados", async () => {
		authMock.mockResolvedValue(null);
		await getStories();
		expect(whereDaConsulta(storyFindMany)).toEqual({ status: "APPROVED" });
	});

	it("visitante autenticado (inclusive anônimo) não alcança pendentes", async () => {
		authMock.mockResolvedValue(visitante);
		await getStories();
		expect(whereDaConsulta(storyFindMany)).toEqual({ status: "APPROVED" });
	});

	it("admin vê tudo, senão o painel de moderação fica sem o que moderar", async () => {
		authMock.mockResolvedValue(admin);
		await getStories();
		expect(whereDaConsulta(storyFindMany)).toEqual({});
	});
});

describe("GET /api/partners", () => {
	function req(status?: string) {
		const url = status
			? `http://localhost/api/partners?status=${status}`
			: "http://localhost/api/partners";
		return new Request(url);
	}

	it("sem sessão, só aprovados", async () => {
		authMock.mockResolvedValue(null);
		await getPartners(req());
		expect(whereDaConsulta(partnerFindMany)).toEqual({ status: "APPROVED" });
	});

	it("visitante não escapa pelo ?status=PENDING", async () => {
		authMock.mockResolvedValue(visitante);
		await getPartners(req("PENDING"));
		expect(whereDaConsulta(partnerFindMany)).toEqual({ status: "APPROVED" });
	});

	it("admin filtra por status quando pede", async () => {
		authMock.mockResolvedValue(admin);
		await getPartners(req("PENDING"));
		expect(whereDaConsulta(partnerFindMany)).toEqual({ status: "PENDING" });
	});
});
