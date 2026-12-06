import type { MetadataRoute } from "next";
import { SITE_NAME, SITE_SHORT_NAME } from "@/lib/siteConfig";

export default function manifest(): MetadataRoute.Manifest {
	return {
		name: SITE_NAME,
		short_name: SITE_SHORT_NAME,
		description:
			"Plataforma cívica nacional com serious game, guia da rede socioassistencial, dados abertos auditáveis e escola aberta — Piloto Campinas/SP.",
		start_url: "/",
		display: "standalone",
		orientation: "portrait",
		background_color: "#020617", // Slate 950
		theme_color: "#020617", // Slate 950
		icons: [
			{
				src: "/icon-192.png",
				sizes: "192x192",
				type: "image/png",
			},
			{
				src: "/icon-512.png",
				sizes: "512x512",
				type: "image/png",
			},
		],
	};
}
