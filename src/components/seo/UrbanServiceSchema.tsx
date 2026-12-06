import {
	PROJECT_AUTHOR,
	PROJECT_COLLECTIVE,
	PROJECT_GITHUB,
	PROJECT_INSTAGRAM,
	SITE_NAME,
	SITE_URL,
} from "@/lib/siteConfig";

export function UrbanServiceSchema() {
	const schema = {
		"@context": "https://schema.org",
		"@type": "WebApplication",
		name: SITE_NAME,
		url: SITE_URL,
		applicationCategory: "EducationalApplication",
		operatingSystem: "Web",
		inLanguage: "pt-BR",
		isAccessibleForFree: true,
		description:
			"Plataforma cívica aberta com serious game, guia territorial de serviços públicos e OSCs, dados abertos auditáveis e escola de formação social (Piloto Campinas/SP).",
		author: {
			"@type": "Person",
			name: PROJECT_AUTHOR,
			url: PROJECT_GITHUB,
		},
		publisher: {
			"@type": "Organization",
			name: PROJECT_COLLECTIVE,
			sameAs: [PROJECT_INSTAGRAM],
		},
		areaServed: [
			{
				"@type": "Country",
				name: "Brasil",
			},
			{
				"@type": "City",
				name: "Campinas",
				sameAs: "https://www.wikidata.org/wiki/Q171617",
			},
		],
		audience: {
			"@type": "Audience",
			audienceType:
				"População em situação de rua, educadores sociais, rede SUAS/SUS e gestores públicos",
		},
	};

	return (
		<script
			id="urban-service-schema"
			type="application/ld+json"
			// biome-ignore lint/security/noDangerouslySetInnerHtml: Structured JSON-LD from static siteConfig
			dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
		/>
	);
}
