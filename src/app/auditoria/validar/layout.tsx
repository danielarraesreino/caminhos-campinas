import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAdminSession } from "@/lib/roles";

export default async function ValidarAuditLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const session = await auth();

	if (!session) {
		redirect("/login?callbackUrl=/auditoria/validar");
	}

	if (!isAdminSession(session)) {
		redirect("/auditoria?erro=acesso-restrito");
	}

	return children;
}
