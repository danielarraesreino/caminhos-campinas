/**
 * Resolve URLs das mídias da Escola Aberta entre domínio público no Cloudflare R2
 * (`NEXT_PUBLIC_R2_MEDIA_URL` / `NEXT_PUBLIC_ASSETS_URL`) e fallback local `/formacao-midias/...`.
 */
export function resolveFormacaoMediaUrl(path?: string): string | undefined {
	if (!path) return undefined;
	if (/^https?:\/\//i.test(path)) return path;

	const normalized = path.startsWith("/") ? path : `/${path}`;
	const baseUrl = (
		process.env.NEXT_PUBLIC_R2_MEDIA_URL ||
		process.env.NEXT_PUBLIC_ASSETS_URL ||
		""
	)
		.trim()
		.replace(/\/+$/, "");

	if (!baseUrl) return normalized;
	return `${baseUrl}${normalized}`;
}

/**
 * Resolve URLs dos pacotes municipais (<ibge7>.json) entre Cloudflare R2 (`/cities/<ibge7>.json`)
 * e fallback local (`/data/cities/<ibge7>.json`).
 */
export function resolveCityDataUrl(ibge7: string): string {
	const clean = ibge7.replace(/\D/g, "");
	const baseUrl = (
		process.env.NEXT_PUBLIC_R2_MEDIA_URL ||
		process.env.NEXT_PUBLIC_ASSETS_URL ||
		""
	)
		.trim()
		.replace(/\/+$/, "");

	if (!baseUrl) return `/data/cities/${clean}.json`;
	return `${baseUrl}/cities/${clean}.json`;
}

/**
 * Resolve URLs de micro-vídeos de percalços/cutscenes entre Cloudflare R2
 * (`NEXT_PUBLIC_R2_GAME_VIDEO_URL` ou `NEXT_PUBLIC_R2_MEDIA_URL`) e fallback local `/videos/percalcos/...`.
 */
export function resolveGameVideoUrl(path?: string): string | undefined {
	if (!path) return undefined;
	if (/^https?:\/\//i.test(path)) return path;

	const normalized = path.startsWith("/") ? path : `/${path}`;
	const baseUrl = (
		process.env.NEXT_PUBLIC_R2_GAME_VIDEO_URL ||
		process.env.NEXT_PUBLIC_R2_MEDIA_URL ||
		""
	)
		.trim()
		.replace(/\/+$/, "");

	if (!baseUrl) return normalized;
	return `${baseUrl}${normalized}`;
}
