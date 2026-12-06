import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ANONYMOUS_EMAIL, ROLES } from "@/lib/roles";

const authMock = vi.fn();

vi.mock("@/auth", () => ({
	auth: () => authMock(),
}));

vi.mock("next/navigation", () => ({
	redirect: (url: string) => {
		throw new Error(`NEXT_REDIRECT:${url}`);
	},
	notFound: () => {
		throw new Error("NEXT_NOT_FOUND");
	},
}));

vi.mock("@/app/cofre/VaultClient", () => ({
	default: function MockVaultClient() {
		return null;
	},
}));

vi.mock("@/app/test-features/TestFeaturesClient", () => ({
	default: function MockTestFeaturesClient() {
		return null;
	},
}));

vi.mock("@/app/sobre/demo-mode/DemoModeClient", () => ({
	default: function MockDemoModeClient() {
		return null;
	},
}));

vi.mock("@/app/login/LoginClient", () => ({
	default: function MockLoginClient() {
		return null;
	},
}));

const { default: ValidarAuditLayout } = await import(
	"@/app/auditoria/validar/layout"
);
const { default: ColaborarPage } = await import("@/app/colaborar/page");
const { default: VaultPage } = await import("@/app/cofre/page");
const { default: TestFeaturesPage } = await import("@/app/test-features/page");
const { default: DemoModePage } = await import("@/app/sobre/demo-mode/page");
const { default: LoginPage } = await import("@/app/login/page");

describe("Proteção de rotas no servidor", () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	describe("ValidarAuditLayout (/auditoria/validar)", () => {
		it("redireciona visitante sem sessão para /login com callbackUrl", async () => {
			authMock.mockResolvedValue(null);

			await expect(
				ValidarAuditLayout({ children: "conteudo-restrito" }),
			).rejects.toThrow("NEXT_REDIRECT:/login?callbackUrl=/auditoria/validar");
		});

		it("redireciona sessão anônima ou USER para /auditoria?erro=acesso-restrito", async () => {
			authMock.mockResolvedValue({
				user: {
					id: "anon-123",
					email: ANONYMOUS_EMAIL,
					role: ROLES.USER,
				},
			});

			await expect(
				ValidarAuditLayout({ children: "conteudo-restrito" }),
			).rejects.toThrow("NEXT_REDIRECT:/auditoria?erro=acesso-restrito");
		});

		it("permite acesso para sessão ADMIN", async () => {
			authMock.mockResolvedValue({
				user: {
					id: "admin-1",
					email: "coletivoaruatemvoz@gmail.com",
					role: ROLES.ADMIN,
				},
			});

			const result = await ValidarAuditLayout({
				children: "conteudo-restrito",
			});

			expect(result).toBe("conteudo-restrito");
		});
	});

	describe("ColaborarPage (/colaborar)", () => {
		it("redireciona visitante sem sessão para /login com callbackUrl", async () => {
			authMock.mockResolvedValue(null);

			await expect(ColaborarPage()).rejects.toThrow(
				"NEXT_REDIRECT:/login?callbackUrl=/colaborar",
			);
		});

		it("redireciona sessão USER/anônima para /auditoria?erro=acesso-restrito", async () => {
			authMock.mockResolvedValue({
				user: {
					id: "anon-123",
					email: ANONYMOUS_EMAIL,
					role: ROLES.USER,
				},
			});

			await expect(ColaborarPage()).rejects.toThrow(
				"NEXT_REDIRECT:/auditoria?erro=acesso-restrito",
			);
		});

		it("renderiza a página para sessão ADMIN", async () => {
			authMock.mockResolvedValue({
				user: {
					id: "admin-1",
					name: "Admin",
					email: "coletivoaruatemvoz@gmail.com",
					role: ROLES.ADMIN,
				},
			});

			const element = await ColaborarPage();

			expect(element).toBeTruthy();
		});
	});

	describe("VaultPage (/cofre)", () => {
		it("redireciona visitante sem sessão para /login?callbackUrl=/cofre", async () => {
			authMock.mockResolvedValue(null);

			await expect(VaultPage()).rejects.toThrow(
				"NEXT_REDIRECT:/login?callbackUrl=/cofre",
			);
		});

		it("recusa sessão anônima (ANONYMOUS_EMAIL) e redireciona para /login", async () => {
			authMock.mockResolvedValue({
				user: {
					id: "anon-123",
					email: ANONYMOUS_EMAIL,
					role: ROLES.USER,
				},
			});

			await expect(VaultPage()).rejects.toThrow(
				"NEXT_REDIRECT:/login?callbackUrl=/cofre",
			);
		});

		it("permite acesso para conta Google real", async () => {
			authMock.mockResolvedValue({
				user: {
					id: "google-123",
					email: "pessoa@gmail.com",
					role: ROLES.USER,
				},
			});

			const element = await VaultPage();

			expect(element).toBeTruthy();
		});
	});

	describe("TestFeaturesPage (/test-features)", () => {
		it("retorna 404 (notFound) em produção", () => {
			vi.stubEnv("NODE_ENV", "production");

			expect(() => TestFeaturesPage()).toThrow("NEXT_NOT_FOUND");
		});

		it("renderiza o lab em desenvolvimento", () => {
			vi.stubEnv("NODE_ENV", "development");

			const element = TestFeaturesPage();

			expect(element).toBeTruthy();
		});
	});

	describe("DemoModePage (/sobre/demo-mode)", () => {
		it("retorna 404 (notFound) em produção", () => {
			vi.stubEnv("NODE_ENV", "production");

			expect(() => DemoModePage()).toThrow("NEXT_NOT_FOUND");
		});

		it("renderiza a página em desenvolvimento", () => {
			vi.stubEnv("NODE_ENV", "development");

			const element = DemoModePage();

			expect(element).toBeTruthy();
		});
	});

	describe("LoginPage (/login)", () => {
		it("oculta login de desenvolvimento em produção", async () => {
			vi.stubEnv("NODE_ENV", "production");

			const element = await LoginPage({
				searchParams: Promise.resolve({ callbackUrl: "/auditoria/validar" }),
			});

			expect(element.props.showDevLogin).toBe(false);
			expect(element.props.callbackUrl).toBe("/auditoria/validar");
		});

		it("exibe login de desenvolvimento fora de produção", async () => {
			vi.stubEnv("NODE_ENV", "development");

			const element = await LoginPage({});

			expect(element.props.showDevLogin).toBe(true);
			expect(element.props.callbackUrl).toBe("/cofre");
		});

		it("sanitiza callbackUrl externo ou inválido para /cofre", async () => {
			vi.stubEnv("NODE_ENV", "production");

			for (const unsafeUrl of [
				"https://evil.com",
				"//evil.com",
				"/login",
				"/login?callbackUrl=/x",
			]) {
				const element = await LoginPage({
					searchParams: Promise.resolve({ callbackUrl: unsafeUrl }),
				});
				expect(element.props.callbackUrl).toBe("/cofre");
			}
		});
	});
});
