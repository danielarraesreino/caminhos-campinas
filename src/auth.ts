import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import {
	ANONYMOUS_EMAIL,
	isAdminEmail,
	normalizeRole,
	ROLES,
} from "@/lib/roles";

const isDevOrTest = process.env.NODE_ENV !== "production";

export const { handlers, signIn, signOut, auth } = NextAuth({
	providers: [
		Google({
			clientId:
				process.env.AUTH_GOOGLE_ID ?? process.env.GOOGLE_CLIENT_ID ?? "",
			clientSecret:
				process.env.AUTH_GOOGLE_SECRET ??
				process.env.GOOGLE_CLIENT_SECRET ??
				"",
			authorization: {
				params: {
					prompt: "consent",
				},
			},
		}),
		...(isDevOrTest
			? [
					Credentials({
						name: "Anônimo",
						credentials: {},
						async authorize() {
							// Acesso sem conta é intencional em desenvolvimento/testes: o papel vem
							// fixo em USER para que a sessão anônima nunca alcance moderação, mesmo
							// que o e-mail abaixo apareça por engano em ADMIN_EMAILS.
							return {
								id: `anon-${Math.random().toString(36).substr(2, 9)}`,
								name: "Visitante",
								email: ANONYMOUS_EMAIL,
								role: ROLES.USER,
							};
						},
					}),
				]
			: []),
	],
	trustHost: true,
	secret: process.env.AUTH_SECRET,
	callbacks: {
		authorized: async ({ auth }) => {
			return !!auth;
		},
		async jwt({ token, user, account }) {
			// Só recalcula o papel no login. Em requisições seguintes o valor já
			// assinado no token é reaproveitado, evitando consultar a lista a cada hit.
			if (user) {
				// Credentials é o provider anônimo, aberto a qualquer visitante: promover
				// alguém por e-mail aqui devolveria a falha que essa mudança fecha.
				const isAnonymous = account?.provider === "credentials";
				token.role =
					!isAnonymous && isAdminEmail(user.email) ? ROLES.ADMIN : ROLES.USER;
			} else {
				token.role = normalizeRole(token.role);
			}
			return token;
		},
		async session({ session, token }) {
			if (token.sub) {
				session.user.id = token.sub;
			}
			// Sem isso o papel ficaria preso no token e as rotas continuariam sem
			// nenhum critério além de "existe sessão".
			session.user.role = normalizeRole(token.role);
			return session;
		},
		// ADICIONAR callback de debug
		async redirect({ url, baseUrl }) {
			console.log("[OAuth] Redirect:", url, baseUrl);
			return url.startsWith(baseUrl) ? url : baseUrl;
		},
	},
	pages: {
		signIn: "/login",
		// ADICIONAR página de erro
		error: "/login?error=oauth",
	},
});
