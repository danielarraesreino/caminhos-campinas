import { afterEach, describe, expect, it } from "vitest";
import {
	ANONYMOUS_EMAIL,
	isAdminEmail,
	isAdminSession,
	normalizeRole,
	ROLES,
} from "@/lib/roles";

const originalAdminEmails = process.env.ADMIN_EMAILS;

afterEach(() => {
	// Atribuir `undefined` a process.env grava a string "undefined"; só delete apaga.
	if (originalAdminEmails === undefined) {
		delete process.env.ADMIN_EMAILS;
	} else {
		process.env.ADMIN_EMAILS = originalAdminEmails;
	}
});

describe("isAdminEmail", () => {
	it("reconhece e-mail da lista ignorando caixa e espaços", () => {
		process.env.ADMIN_EMAILS = " coletivoaruatemvoz@gmail.com , outro@x.com ";

		expect(isAdminEmail("Coletivoaruatemvoz@Gmail.com")).toBe(true);
		expect(isAdminEmail("outro@x.com")).toBe(true);
	});

	it("nega quem não está na lista", () => {
		process.env.ADMIN_EMAILS = "coletivoaruatemvoz@gmail.com";

		expect(isAdminEmail("invasor@exemplo.com")).toBe(false);
		expect(isAdminEmail("anonimo@caminhoscampinas.com.br")).toBe(false);
	});

	it("nega quando a variável está ausente ou vazia", () => {
		// Sem configuração explícita ninguém modera — falha fechada, não aberta.
		process.env.ADMIN_EMAILS = "";
		expect(isAdminEmail("coletivoaruatemvoz@gmail.com")).toBe(false);

		delete process.env.ADMIN_EMAILS;
		expect(isAdminEmail("coletivoaruatemvoz@gmail.com")).toBe(false);
	});

	it("nega e-mail nulo ou indefinido sem estourar", () => {
		process.env.ADMIN_EMAILS = "coletivoaruatemvoz@gmail.com";

		expect(isAdminEmail(null)).toBe(false);
		expect(isAdminEmail(undefined)).toBe(false);
		expect(isAdminEmail("")).toBe(false);
	});

	it("nega o e-mail do login anônimo mesmo se ele estiver na lista", () => {
		// É o mesmo e-mail para todo visitante: promovê-lo abriria a moderação a
		// qualquer pessoa que clicasse em "entrar sem conta".
		process.env.ADMIN_EMAILS = `${ANONYMOUS_EMAIL},coletivoaruatemvoz@gmail.com`;

		expect(isAdminEmail(ANONYMOUS_EMAIL)).toBe(false);
		expect(isAdminEmail("ANONIMO@caminhoscampinas.com.br")).toBe(false);
		expect(isAdminEmail("coletivoaruatemvoz@gmail.com")).toBe(true);
	});

	it("não deixa vírgula solta virar permissão", () => {
		// Uma lista como "a@x.com,," não pode gerar entrada vazia que case com "".
		process.env.ADMIN_EMAILS = "a@x.com,,";

		expect(isAdminEmail("")).toBe(false);
		expect(isAdminEmail(" ")).toBe(false);
	});
});

describe("normalizeRole", () => {
	it("só aceita ADMIN literal, o resto vira USER", () => {
		expect(normalizeRole(ROLES.ADMIN)).toBe(ROLES.ADMIN);
		expect(normalizeRole("admin")).toBe(ROLES.USER);
		expect(normalizeRole(undefined)).toBe(ROLES.USER);
		expect(normalizeRole(true)).toBe(ROLES.USER);
		expect(normalizeRole({ role: "ADMIN" })).toBe(ROLES.USER);
	});
});

describe("isAdminSession", () => {
	it("aprova apenas sessão com papel ADMIN", () => {
		expect(isAdminSession({ user: { role: ROLES.ADMIN } })).toBe(true);
		expect(isAdminSession({ user: { role: ROLES.USER } })).toBe(false);
		expect(isAdminSession({ user: {} })).toBe(false);
		expect(isAdminSession(null)).toBe(false);
	});
});
