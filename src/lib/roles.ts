/**
 * Papéis de usuário e regra de quem pode moderar.
 *
 * Existe porque o provider "Anônimo" entrega sessão válida a qualquer visitante
 * (é intencional: quem está em situação de rua precisa jogar e enviar relato sem
 * conta Google). Enquanto o único critério de acesso for "tem sessão", esse mesmo
 * visitante consegue aprovar ou rejeitar relatos e parceiros de terceiros.
 * O papel separa "está autenticado" de "pode moderar".
 */

export const ROLES = {
	USER: "USER",
	ADMIN: "ADMIN",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

/** Converte valor vindo do token/sessão em papel conhecido, sem confiar no que chegou. */
export function normalizeRole(value: unknown): Role {
	return value === ROLES.ADMIN ? ROLES.ADMIN : ROLES.USER;
}

/**
 * Lista de administradores vem de ADMIN_EMAILS (separada por vírgula) porque o
 * projeto não tem tabela de usuários nem painel de gestão: sem isso não haveria
 * nenhuma forma de distinguir o dono do coletivo de um visitante qualquer.
 * Lida em tempo de chamada (e não no topo do módulo) para que o teste e o deploy
 * possam alterar a variável sem depender da ordem de importação.
 */
export function getAdminEmails(): string[] {
	return (process.env.ADMIN_EMAILS ?? "")
		.split(",")
		.map((email) => email.trim().toLowerCase())
		.filter((email) => email.length > 0);
}

/**
 * E-mail fixo que o provider "Anônimo" atribui a todo visitante. Como é
 * compartilhado por qualquer pessoa que clique em "entrar sem conta", listá-lo em
 * ADMIN_EMAILS — por engano ou por copiar/colar — abriria a moderação para o site
 * inteiro. Fica barrado na origem.
 */
export const ANONYMOUS_EMAIL = "anonimo@caminhoscampinas.com.br";

export function isAdminEmail(email?: string | null): boolean {
	if (!email) return false;
	const normalized = email.trim().toLowerCase();
	if (normalized === ANONYMOUS_EMAIL) return false;
	return getAdminEmails().includes(normalized);
}

/** Formato mínimo de sessão exigido para a checagem — evita acoplar ao tipo do NextAuth. */
type SessionLike = {
	user?: {
		role?: string | null;
	} | null;
} | null;

export function isAdminSession(session: SessionLike): boolean {
	return normalizeRole(session?.user?.role) === ROLES.ADMIN;
}
