import catalogo from "@/data/corporate-services.json";

/**
 * Catálogo de serviços ESG/educacionais (Workshop, Vivência Pedagógica,
 * Patrocínio). O JSON existia desde sempre em src/data/ e não era importado por
 * página nenhuma — era uma oferta comercial completa que ninguém conseguia ver.
 *
 * Este módulo existe por causa do telefone: os `cta_link` do JSON apontam para
 * `wa.me/5519999999999`, um placeholder. Mandar alguém interessado em patrocinar
 * R$ 5.000 para um número que não é do projeto é pior do que não ter botão, então
 * o link é montado aqui a partir de NEXT_PUBLIC_WHATSAPP_NUMBER e simplesmente
 * não existe enquanto essa variável não estiver configurada.
 */

export interface CorporateService {
	id: string;
	/** "corporate" | "education" — usado só para rotular o card */
	type: string;
	title: string;
	subtitle: string;
	description: string;
	investment_target: string;
	value: string;
	ods: number[];
	features: string[];
	cta_link: string;
}

export function getCorporateServices(): CorporateService[] {
	return catalogo as CorporateService[];
}

/**
 * Número lido em tempo de chamada (e não no topo do módulo) para que teste e
 * deploy possam alterar a variável sem depender da ordem de importação — mesma
 * razão de `getAdminEmails` em @/lib/roles.
 *
 * Devolve null quando a variável está ausente ou com menos dígitos do que um
 * telefone brasileiro com DDI+DDD, porque um número truncado abriria uma
 * conversa com um desconhecido qualquer.
 */
export function getNumeroWhatsapp(): string | null {
	const digitos = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(
		/\D/g,
		"",
	);
	return digitos.length >= 12 ? digitos : null;
}

/** Recupera a mensagem pré-escrita que já estava no `cta_link` do catálogo. */
function extrairMensagem(ctaLink: string): string | null {
	try {
		return new URL(ctaLink).searchParams.get("text");
	} catch {
		return null;
	}
}

/**
 * Monta o link de WhatsApp do serviço, ou null quando não há número configurado.
 * Quem chama deve tratar o null escondendo o botão — nunca inventando um número.
 */
export function montarLinkWhatsapp(servico: CorporateService): string | null {
	const numero = getNumeroWhatsapp();
	if (!numero) return null;

	const mensagem =
		extrairMensagem(servico.cta_link) ?? `Tenho interesse em ${servico.title}`;

	return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`;
}
