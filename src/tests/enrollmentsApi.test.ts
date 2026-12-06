import { beforeEach, describe, expect, it, vi } from "vitest";
import { ROLES } from "@/lib/roles";

/**
 * A inscrição do curso precisa chegar no banco.
 *
 * O formulário de /curso (Formação de Agentes, turma piloto) tinha um
 * `handleSubmit` que só fazia `setSubmitted(true)` com um `setTimeout` de
 * "simulate API call": a pessoa preenchia, via "Inscrição Enviada!" e nada era
 * registrado em lugar nenhum. Os formulários de /parcerias eram piores — nem
 * `onSubmit` tinham.
 *
 * O que estes testes protegem: que o dado seja gravado, que nasça PENDING, e —
 * principalmente — que a regra dos três canais de contato continue valendo.
 * O formulário oferece WhatsApp, e-mail OU recado por pessoa de referência
 * (CAPS AD, Centro Pop, Consultório na Rua, Albergue/SAMIM) porque parte do
 * público não tem telefone nem e-mail. Nenhum canal pode ser obrigatório
 * sozinho, mas uma inscrição sem nenhum é uma inscrição sem retorno possível.
 */

const enrollmentCreate = vi.fn();
const enrollmentFindMany = vi.fn();

vi.mock("@/lib/prisma", () => ({
	prisma: {
		enrollment: {
			create: (...args: unknown[]) => enrollmentCreate(...args),
			findMany: (...args: unknown[]) => enrollmentFindMany(...args),
		},
	},
}));

const authMock = vi.fn();
vi.mock("@/auth", () => ({
	auth: () => authMock(),
}));

const { POST, GET } = await import("@/app/api/enrollments/route");

function post(body: unknown) {
	return new Request("http://localhost/api/enrollments", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

/** Colunas de `enrollments`: todas texto ou nulo. */
type DadosEnrollment = Record<string, string | null>;

/** Dados enviados ao Prisma na criação. */
function dadosGravados(): DadosEnrollment {
	return (enrollmentCreate.mock.calls[0]?.[0] as { data: DadosEnrollment })
		?.data;
}

beforeEach(() => {
	vi.clearAllMocks();
	vi.spyOn(console, "log").mockImplementation(() => {});
	vi.spyOn(console, "error").mockImplementation(() => {});
	authMock.mockResolvedValue(null);
	enrollmentCreate.mockImplementation(({ data }: { data: DadosEnrollment }) =>
		Promise.resolve({ id: "insc-1", ...data }),
	);
	enrollmentFindMany.mockResolvedValue([]);
});

describe("POST /api/enrollments — canais de contato", () => {
	it("aceita inscrição só com WhatsApp", async () => {
		const resposta = await POST(
			post({ type: "CURSO", name: "João da Silva", whatsapp: "19999998888" }),
		);

		expect(resposta.status).toBe(201);
		expect(dadosGravados().whatsapp).toBe("19999998888");
		expect(dadosGravados().email).toBeNull();
		expect(dadosGravados().proxyName).toBeNull();
	});

	it("aceita inscrição só com e-mail", async () => {
		const resposta = await POST(
			post({ type: "CURSO", name: "Ana Paula", email: "ana@exemplo.com" }),
		);

		expect(resposta.status).toBe(201);
		expect(dadosGravados().email).toBe("ana@exemplo.com");
		expect(dadosGravados().whatsapp).toBeNull();
	});

	it("aceita inscrição só com recado via pessoa de referência", async () => {
		// Este é o caso que justifica o desenho inteiro: quem não tem telefone nem
		// e-mail se inscreve pedindo que o recado chegue pelo Centro Pop.
		const resposta = await POST(
			post({
				type: "CURSO",
				name: "Sebastião",
				proxyName: "Maria (Assistente Social)",
				proxyService: "Centro Pop",
			}),
		);

		expect(resposta.status).toBe(201);
		expect(dadosGravados().proxyName).toBe("Maria (Assistente Social)");
		expect(dadosGravados().proxyService).toBe("Centro Pop");
	});

	it("recusa inscrição sem nenhum canal de contato", async () => {
		const resposta = await POST(post({ type: "CURSO", name: "Sem Contato" }));
		const corpo = await resposta.json();

		expect(resposta.status).toBe(400);
		expect(enrollmentCreate).not.toHaveBeenCalled();
		expect(JSON.stringify(corpo.details)).toContain(
			"pelo menos uma forma de contato",
		);
	});

	it("string vazia não conta como contato preenchido", async () => {
		// Input não tocado chega como "". Se passasse, viraria um contato falso:
		// aparece preenchido na moderação e não leva a lugar nenhum.
		const resposta = await POST(
			post({ type: "CURSO", name: "Campos Vazios", whatsapp: "", email: "" }),
		);

		expect(resposta.status).toBe(400);
		expect(enrollmentCreate).not.toHaveBeenCalled();
	});
});

describe("POST /api/enrollments — normalização e persistência", () => {
	it("aceita WhatsApp com máscara e guarda só os dígitos", async () => {
		await POST(
			post({ type: "CURSO", name: "Com Máscara", whatsapp: "(19) 99999-8888" }),
		);

		expect(dadosGravados().whatsapp).toBe("19999998888");
	});

	it("grava a inscrição como PENDING", async () => {
		await POST(post({ type: "CURSO", name: "Fulano", whatsapp: "1999998888" }));

		expect(dadosGravados().status).toBe("PENDING");
	});

	it("registra sem sessão — exigir login excluiria o público do curso", async () => {
		authMock.mockResolvedValue(null);

		const resposta = await POST(
			post({ type: "CURSO", name: "Anônimo", whatsapp: "1999998888" }),
		);

		expect(resposta.status).toBe(201);
		expect(dadosGravados().userId).toBeNull();
	});

	it("vincula o userId quando existe sessão", async () => {
		authMock.mockResolvedValue({ user: { id: "user-42", role: ROLES.USER } });

		await POST(post({ type: "CURSO", name: "Logado", whatsapp: "1999998888" }));

		expect(dadosGravados().userId).toBe("user-42");
	});

	it("recusa tipo desconhecido", async () => {
		const resposta = await POST(
			post({ type: "QUALQUER", name: "Fulano", whatsapp: "1999998888" }),
		);

		expect(resposta.status).toBe(400);
		expect(enrollmentCreate).not.toHaveBeenCalled();
	});
});

describe("POST /api/enrollments — parcerias reusam a mesma rota", () => {
	it("grava pedido de empresa com CNPJ e interesse", async () => {
		const resposta = await POST(
			post({
				type: "EMPRESA",
				name: "Tech Solutions Ltda",
				document: "00.000.000/0001-91",
				email: "contato@techsolutions.com.br",
				interest: "Patrocínio de Turma (Agilizadores)",
			}),
		);

		expect(resposta.status).toBe(201);
		expect(dadosGravados().type).toBe("EMPRESA");
		expect(dadosGravados().document).toBe("00.000.000/0001-91");
		expect(dadosGravados().interest).toBe("Patrocínio de Turma (Agilizadores)");
	});

	it("grava cadastro de voluntário com área e disponibilidade", async () => {
		const resposta = await POST(
			post({
				type: "VOLUNTARIO",
				name: "Joana Advogada",
				area: "Direito",
				whatsapp: "(19) 98888-7777",
				interest: "Mentoria Recorrente (1x mês)",
			}),
		);

		expect(resposta.status).toBe(201);
		expect(dadosGravados().type).toBe("VOLUNTARIO");
		expect(dadosGravados().area).toBe("Direito");
		expect(dadosGravados().whatsapp).toBe("19988887777");
	});
});

describe("GET /api/enrollments", () => {
	it("sem sessão devolve 401", async () => {
		authMock.mockResolvedValue(null);

		const resposta = await GET(new Request("http://localhost/api/enrollments"));

		expect(resposta.status).toBe(401);
		expect(enrollmentFindMany).not.toHaveBeenCalled();
	});

	it("visitante autenticado (inclusive anônimo) não lê fichas de contato", async () => {
		// Não existe "inscrição aprovada que pode ser pública": todo registro traz
		// telefone, e-mail ou o nome de um assistente social.
		authMock.mockResolvedValue({ user: { id: "u1", role: ROLES.USER } });

		const resposta = await GET(new Request("http://localhost/api/enrollments"));

		expect(resposta.status).toBe(403);
		expect(enrollmentFindMany).not.toHaveBeenCalled();
	});

	it("admin lista e consegue filtrar por tipo e status", async () => {
		authMock.mockResolvedValue({ user: { id: "adm", role: ROLES.ADMIN } });

		const resposta = await GET(
			new Request("http://localhost/api/enrollments?type=CURSO&status=PENDING"),
		);

		expect(resposta.status).toBe(200);
		expect(
			(enrollmentFindMany.mock.calls[0]?.[0] as { where: unknown })?.where,
		).toEqual({ type: "CURSO", status: "PENDING" });
	});
});
