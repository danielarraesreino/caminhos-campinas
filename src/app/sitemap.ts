import type { MetadataRoute } from "next";
import { AVAILABLE_CITIES } from "@/data/cities";
import { FORMACAO_MODULOS } from "@/data/formacaoCatalog";
import { SITE_URL } from "@/lib/siteConfig";

export default function sitemap(): MetadataRoute.Sitemap {
	const lastModified = new Date("2026-12-07T00:00:00-03:00");

	const staticRoutes = [
		"",
		"/jogar",
		"/recursos",
		"/municipios",
		"/formacao",
		"/biblioteca",
		"/impacto",
		"/impacto/ods",
		"/transparencia",
		"/transparencia/projeto-piloto",
		"/sobre",
		"/parcerias",
		"/parceiros",
		"/hub",
		"/jornal",
		"/curso",
		"/educacao",
		"/apoie",
		"/privacidade",
	];

	const staticEntries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
		url: `${SITE_URL}${route}`,
		lastModified,
		changeFrequency: route === "" ? "weekly" : "monthly",
		priority:
			route === ""
				? 1
				: [
							"/jogar",
							"/recursos",
							"/municipios",
							"/formacao",
							"/biblioteca",
						].includes(route)
					? 0.9
					: 0.7,
	}));

	const moduleEntries: MetadataRoute.Sitemap = FORMACAO_MODULOS.map(
		(modulo) => ({
			url: `${SITE_URL}/formacao/${modulo.slug}`,
			lastModified,
			changeFrequency: "monthly",
			priority: 0.8,
		}),
	);

	const municipalityEntries: MetadataRoute.Sitemap = AVAILABLE_CITIES.map(
		(city) => ({
			url: `${SITE_URL}/municipios/${city.slug}`,
			lastModified,
			changeFrequency: "monthly",
			priority: city.status === "pilot_active" || city.is_capital ? 0.85 : 0.7,
		}),
	);

	return [...staticEntries, ...moduleEntries, ...municipalityEntries];
}
