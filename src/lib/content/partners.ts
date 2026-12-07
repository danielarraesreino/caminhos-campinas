import staticPartners from "@/data/partners.json";

/**
 * `curadoria` são as fichas verificadas a mão (src/data/partners.json);
 * `comunidade` são organizações que se cadastraram em /hub/cadastro e passaram
 * pela moderação (tabela `partners`, status APPROVED).
 */
export type PartnerOrigin = "curadoria" | "comunidade";

export interface HubPartner {
	id: string;
	name: string;
	type: string;
	description: string;
	/** Opcionais: o cadastro do banco permite ficha incompleta. */
	address?: string;
	contact?: string;
	website?: string;
	services: string[];
	origin: PartnerOrigin;
}

/**
 * O formulário colapsa ONG/coletivo/movimento/religioso em NGO e serviço público
 * em GOV, porque é só isso que a coluna `category` aceita. Aqui destraduzimos para
 * o vocabulário que as fichas curadas já exibiam.
 */
const CATEGORY_LABELS: Record<string, string> = {
	NGO: "ONG",
	GOV: "PUBLICO",
	COMPANY: "EMPRESA",
};

const MAX_COMMUNITY_PARTNERS = 200;

const CURATED_PARTNERS: HubPartner[] = staticPartners.map((partner) => ({
	id: partner.id,
	name: partner.name,
	type: partner.type,
	description: partner.description,
	address: partner.address,
	contact: "contact" in partner ? partner.contact : undefined,
	website: "website" in partner ? partner.website : undefined,
	services: partner.services,
	origin: "curadoria",
}));

async function fetchApprovedPartners(): Promise<HubPartner[]> {
	try {
		// Mesmo motivo do jornal: sem DATABASE_URL o construtor do PrismaClient
		// falha no import, então ele precisa acontecer dentro do try.
		const { prisma } = await import("@/lib/prisma");

		const partners = await prisma.partner.findMany({
			where: { status: "APPROVED" },
			orderBy: { createdAt: "desc" },
			take: MAX_COMMUNITY_PARTNERS,
		});

		return partners.map((partner) => ({
			id: partner.id,
			name: partner.name,
			type: CATEGORY_LABELS[partner.category] ?? partner.category,
			description: partner.description ?? "",
			address: partner.address ?? undefined,
			contact: partner.whatsapp ?? undefined,
			// A tabela `partners` ainda não tem coluna de serviços — o formulário
			// despeja essa informação dentro da descrição. Lista vazia até o schema mudar.
			services: [],
			origin: "comunidade" as const,
		}));
	} catch (error) {
		console.error(
			"[hub] Falha ao ler parceiros aprovados; servindo apenas a lista curada.",
			error,
		);
		return [];
	}
}

/**
 * Rede de apoio exibida no Hub. As fichas curadas vêm primeiro por serem as
 * referências já verificadas — quem está na rua precisa achá-las rápido — e os
 * cadastros aprovados entram em seguida, do mais recente para o mais antigo.
 * Nunca lança: com o banco fora, devolve a lista curada.
 */
export async function getHubPartners(): Promise<HubPartner[]> {
	const community = await fetchApprovedPartners();
	return [...CURATED_PARTNERS, ...community];
}
