import { beforeEach, describe, expect, it, vi } from "vitest";
import { ROLES } from "@/lib/roles";

// A rota é protegida por sessão + papel; o banco não faz parte do que se testa aqui.
const partnerUpdate = vi.fn();
const postUpdate = vi.fn();
const storyUpdate = vi.fn();

vi.mock("@/lib/prisma", () => ({
	prisma: {
		partner: {
			update: (...args: unknown[]) => partnerUpdate(...args),
		},
		post: {
			update: (...args: unknown[]) => postUpdate(...args),
		},
		communityStory: {
			update: (...args: unknown[]) => storyUpdate(...args),
		},
	},
}));

const authMock = vi.fn();
vi.mock("@/auth", () => ({
	auth: () => authMock(),
}));

// Importado depois dos mocks para que a rota receba as versões falsas.
const { POST } = await import("@/app/api/moderation/route");

function moderationRequest() {
	return new Request("http://localhost/api/moderation", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			id: "parceiro-1",
			type: "partner",
			status: "APPROVED",
		}),
	});
}

describe("POST /api/moderation — autorização", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		partnerUpdate.mockResolvedValue({ id: "parceiro-1", status: "APPROVED" });
	});

	it("recusa visitante sem sessão com 401", async () => {
		authMock.mockResolvedValue(null);

		const response = await POST(moderationRequest());

		expect(response.status).toBe(401);
		expect(partnerUpdate).not.toHaveBeenCalled();
	});

	it("recusa sessão anônima com 403 e não altera nada no banco", async () => {
		// Sessão exatamente como o provider "Anônimo" produz: válida, papel USER.
		authMock.mockResolvedValue({
			user: {
				id: "anon-abc123",
				name: "Visitante",
				email: "anonimo@caminhoscampinas.com.br",
				role: ROLES.USER,
			},
		});

		const response = await POST(moderationRequest());

		expect(response.status).toBe(403);
		expect(partnerUpdate).not.toHaveBeenCalled();
	});

	it("recusa sessão sem papel definido com 403", async () => {
		// Token antigo, emitido antes desta mudança, não pode virar passe livre.
		authMock.mockResolvedValue({
			user: { id: "usuario-legado", email: "alguem@exemplo.com" },
		});

		const response = await POST(moderationRequest());

		expect(response.status).toBe(403);
		expect(partnerUpdate).not.toHaveBeenCalled();
	});

	it("permite administrador moderar com 200", async () => {
		authMock.mockResolvedValue({
			user: {
				id: "google-user-1",
				email: "coletivoaruatemvoz@gmail.com",
				role: ROLES.ADMIN,
			},
		});

		const response = await POST(moderationRequest());
		const body = await response.json();

		expect(response.status).toBe(200);
		expect(body.success).toBe(true);
		expect(partnerUpdate).toHaveBeenCalledWith({
			where: { id: "parceiro-1" },
			data: { status: "APPROVED" },
		});
	});
});
