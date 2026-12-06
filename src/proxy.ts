import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

export function proxy(request: NextRequest) {
	// PWA whitelist to prevent 401 on static assets if auth is enabled
	const publicPaths = [
		"/manifest.webmanifest",
		"/sw.js",
		"/icons",
		"/images",
		"/sounds",
		"/globe.svg",
		"/next.svg",
		"/vercel.svg",
		"/favicon.ico",
		"/avatars", // Whitelist avatars directory
	];

	try {
		if (publicPaths.some((path) => request.nextUrl.pathname.startsWith(path))) {
			return NextResponse.next();
		}

		// Default behavior (continue)
		return NextResponse.next();
	} catch (error) {
		console.error("[ProxyMiddleware] Error:", error);
		// Fallback to next() to ensure the app doesn't crash completely on middleware capture failure
		return NextResponse.next();
	}
}

export const config = {
	matcher: [
		/*
		 * Match all request paths except for the ones starting with:
		 * - api (API routes)
		 * - _next/static (static files)
		 * - _next/image (image optimization files)
		 * - favicon.ico (favicon file)
		 */
		"/((?!api|_next/static|_next/image|favicon.ico).*)",
	],
};
