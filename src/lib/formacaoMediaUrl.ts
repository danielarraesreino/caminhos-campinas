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
