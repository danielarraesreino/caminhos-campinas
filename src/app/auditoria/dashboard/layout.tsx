import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAdminSession } from "@/lib/roles";

/**
 * Barreira no servidor para o painel de moderação.
 *
 * A página é client component e só olhava `status === "authenticated"`, o que
 * incluía o visitante anônimo: ele via — e podia agir sobre — relatos e parceiros
 * ainda não moderados. Guardar no layout garante a checagem antes de qualquer
 * render, sem depender do JavaScript do cliente.
 */
export default async function DashboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const session = await auth();

	if (!session) {
		redirect("/login?callbackUrl=/auditoria/dashboard");
	}

	if (!isAdminSession(session)) {
		redirect("/auditoria?erro=acesso-restrito");
	}

	return children;
}
