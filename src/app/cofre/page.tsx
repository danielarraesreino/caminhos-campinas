import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ANONYMOUS_EMAIL } from "@/lib/roles";
import VaultClient from "./VaultClient";

export default async function VaultPage() {
	const session = await auth();
	const email = session?.user?.email?.trim().toLowerCase();

	if (!session || !email || email === ANONYMOUS_EMAIL) {
		redirect("/login?callbackUrl=/cofre");
	}

	return <VaultClient />;
}
