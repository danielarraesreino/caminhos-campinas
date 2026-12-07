import journalPosts from "@/data/journal-posts.json";

/**
 * De onde veio o texto. `editorial` são as matérias fixas de curadoria do projeto
 * (src/data/journal-posts.json); `comunidade` são os relatos enviados em
 * /jornal/submeter e liberados na moderação (tabela `posts`, status APPROVED).
 *
 * A distinção existe para a interface: o compromisso do Caminhos Brasil é dar voz
 * própria, deixando explícito o que é texto editorial com fontes e o que é relato direto.
 */
export type JournalOrigin = "editorial" | "comunidade";

export interface JournalEntry {
	id: string;
	/** Opcional de propósito: o formulário deixa o título em branco. */
	title?: string;
	content: string;
	fullContent?: string;
	sources?: string[];
	author: string;
	category: string;
	/** Sempre YYYY-MM-DD — alimenta o `dateTime` do <time> e a ordenação. */
	date: string;
	origin: JournalOrigin;
}

/**
 * O formulário grava a categoria como enum cru (DENUNCIA/RELATO/POESIA), mas as
 * matérias editoriais já usavam rótulos por extenso. Traduzir aqui impede que o
 * relato da comunidade apareça gritando em caixa alta ao lado delas.
 */
const CATEGORY_LABELS: Record<string, string> = {
	DENUNCIA: "Denúncia",
	RELATO: "Relato",
	POESIA: "Poesia",
};

/** O schema deixa `author` nulo porque anonimato é escolha legítima de quem escreve da rua. */
const ANONYMOUS_AUTHOR = "Anônimo";

/** Teto de segurança: a página é uma lista corrida, não paginada. */
const MAX_COMMUNITY_POSTS = 100;

/**
 * Derivar o dia em America/Sao_Paulo evita que um relato enviado à noite apareça
 * datado do dia seguinte (UTC está 3h à frente).
 */
const BRASILIA_DAY = new Intl.DateTimeFormat("en-CA", {
	timeZone: "America/Sao_Paulo",
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
});

function toBrasiliaDay(value: Date): string {
	const parts = BRASILIA_DAY.formatToParts(value);
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		parts.find((candidate) => candidate.type === type)?.value ?? "";
	return `${part("year")}-${part("month")}-${part("day")}`;
}

/** Data malformada não pode virar NaN: um comparador instável embaralha a lista inteira. */
function timestamp(date: string): number {
	const parsed = Date.parse(date);
	return Number.isNaN(parsed) ? 0 : parsed;
}

const EDITORIAL_ENTRIES: JournalEntry[] = journalPosts.map((post) => ({
	id: post.id,
	title: post.title,
	content: post.content,
	fullContent: "fullContent" in post ? post.fullContent : undefined,
	sources: "sources" in post ? post.sources : undefined,
	author: post.author,
	category: post.category,
	date: post.date,
	origin: "editorial",
}));

async function fetchApprovedPosts(): Promise<JournalEntry[]> {
	try {
		// Import dinâmico dentro do try: sem DATABASE_URL o próprio construtor do
		// PrismaClient explode, e um import estático levaria a página junto.
		const { prisma } = await import("@/lib/prisma");

		const posts = await prisma.post.findMany({
			where: { status: "APPROVED" },
			orderBy: { createdAt: "desc" },
			take: MAX_COMMUNITY_POSTS,
		});

		return posts.map((post) => ({
			id: post.id,
			title: post.title?.trim() || undefined,
			content: post.content,
			author: post.author?.trim() || ANONYMOUS_AUTHOR,
			category: CATEGORY_LABELS[post.category] ?? post.category,
			date: toBrasiliaDay(post.createdAt),
			origin: "comunidade" as const,
		}));
	} catch (error) {
		// Degradar é a regra da casa: o acervo editorial continua de pé com o Postgres fora.
		console.error(
			"[jornal] Falha ao ler posts aprovados; servindo apenas o acervo editorial.",
			error,
		);
		return [];
	}
}

/**
 * Acervo completo do Jornal da Rua: textos editoriais + relatos aprovados,
 * do mais recente para o mais antigo. Nunca lança — se o banco cair, devolve
 * o que existe em disco.
 */
export async function getJournalEntries(): Promise<JournalEntry[]> {
	const community = await fetchApprovedPosts();

	return [...EDITORIAL_ENTRIES, ...community].sort((a, b) => {
		const byDate = timestamp(b.date) - timestamp(a.date);
		if (byDate !== 0) return byDate;
		// Empate no mesmo dia: a voz da comunidade vem primeiro.
		return (
			Number(b.origin === "comunidade") - Number(a.origin === "comunidade")
		);
	});
}

export async function getJournalEntryById(
	id: string,
): Promise<JournalEntry | null> {
	const entries = await getJournalEntries();
	return entries.find((entry) => entry.id === id) ?? null;
}
