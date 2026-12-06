import LoginClient from "./LoginClient";

export const dynamic = "force-dynamic";

function sanitizeCallbackUrl(raw?: string): string {
	if (
		typeof raw !== "string" ||
		!raw.startsWith("/") ||
		raw.startsWith("//") ||
		raw === "/login" ||
		raw.startsWith("/login?")
	) {
		return "/cofre";
	}
	return raw;
}

export default async function LoginPage({
	searchParams,
}: {
	searchParams?: Promise<{ callbackUrl?: string; error?: string }>;
}) {
	const params = searchParams ? await searchParams : {};
	const safeCallbackUrl = sanitizeCallbackUrl(params?.callbackUrl);
	const showDevLogin = process.env.NODE_ENV !== "production";

	return (
		<LoginClient
			callbackUrl={safeCallbackUrl}
			showDevLogin={showDevLogin}
			error={params?.error}
		/>
	);
}
