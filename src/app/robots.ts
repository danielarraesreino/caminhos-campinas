import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/siteConfig";

export default function robots(): MetadataRoute.Robots {
	return {
		rules: [
			{
				userAgent: "*",
				allow: "/",
				disallow: [
					"/api/",
					"/auditoria/validar",
					"/auditoria/dashboard",
					"/colaborar",
					"/cofre",
					"/login",
					"/test-features",
					"/sobre/demo-mode",
				],
			},
		],
		sitemap: `${SITE_URL}/sitemap.xml`,
	};
}
