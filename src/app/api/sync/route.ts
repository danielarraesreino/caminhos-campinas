import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { TAMANHO_MAX_LOTE_TELEMETRIA } from "@/services/telemetrySync";
import { anonymizeLocation, applyTimeJitter } from "@/utils/anonymization";

/**
 * POST /api/sync — a porta pela qual a telemetria do jogo finalmente sai do
 * aparelho.
 *
 * O cliente (`src/hooks/useTelemetry.ts`) já chamava esta URL desde sempre, mas
 * a rota não existia: o fetch levava 404, `markAsSynced` nunca rodava e a tabela
 * `telemetry_events` ficava vazia por construção. A "auditoria cidadã" que a
 * landing promete — confrontar o dado oficial da prefeitura com o que o jogo
 * registra — dependia inteiramente deste arquivo.
 *
 * ─── PRIVACIDADE ───────────────────────────────────────────────────────────
 * Aqui a privacidade não é um detalhe de implementação, é a condição do
 * projeto: quem joga pode ser uma pessoa em situação de rua, e um registro que
 * permita reidentificá-la a expõe justamente a quem ela tenta escapar. Por isso:
 *
 * 1. Esta rota NÃO lê `request.headers` em nenhum momento — nem
 *    `x-forwarded-for`/`x-real-ip` (IP), nem `user-agent`, nem `referer`,
 *    nem cookie. O que não é lido não pode ser gravado por descuido.
 * 2. Esta rota NÃO chama `auth()` e NÃO grava `userId`. Mesmo que a pessoa
 *    esteja logada, a telemetria não pode ser ligada à conta dela — senão o
 *    dado agregado vira dossiê. O único identificador que entra é o
 *    `user_hash`, que o cliente rotaciona a cada sessão (não é persistente).
 * 3. O que o cliente manda é tratado como suspeito, não como verdade: o
 *    payload passa por uma faxina que descarta qualquer chave capaz de
 *    reidentificar (IP, e-mail, telefone, CPF, nome, coordenada crua...) e
 *    re-arredonda a localização na grade, mesmo que o cliente já tenha feito
 *    isso. Um cliente antigo, um bug ou um payload forjado não podem furar a
 *    anonimização.
 * 4. O `createdAt` usa o timestamp com jitter que veio do cliente, não a hora
 *    do servidor. Parece contraintuitivo aceitar hora de cliente, mas o
 *    contrário destruiria a proteção: como o sync dispara logo após o evento,
 *    `now()` gravaria o instante real em que a pessoa estava naquele lugar.
 * ───────────────────────────────────────────────────────────────────────────
 *
 * Endpoint público que grava no banco também é convite a lixo, então há teto de
 * lote, lista fechada de tipos de evento e teto de tamanho de payload.
 */

/**
 * Lista fechada de tipos aceitos. Espelha o enum `TelemetryAction` de
 * `src/services/telemetry.ts` (a implementação viva, em IndexedDB), mas está
 * repetida aqui de propósito: rota pública não delega ao cliente a decisão do
 * que é gravável. Se um tipo novo nascer no jogo, ele precisa ser admitido
 * aqui — a falha é silenciosa e barata, não um banco cheio de categoria
 * inventada.
 */
const TIPOS_DE_EVENTO_ACEITOS = [
	"CLICK",
	"VIEW",
	"ERROR",
	"GAME_EVENT",
	"SYNC",
	"ODS_METRIC",
	"DECISION_MADE",
	"SERVICE_USED",
] as const;

/** Tetos do payload: telemetria é métrica curta, não campo de texto livre. */
const MAX_CHAVES_PAYLOAD = 40;
const MAX_CARACTERES_TEXTO = 280;
const PROFUNDIDADE_MAX = 3;
const MAX_ITENS_LISTA = 20;

/** Evento com data absurda é lixo ou tentativa de poluir a série histórica. */
const JANELA_PASSADO_MS = 1000 * 60 * 60 * 24 * 90; // 90 dias de jogo offline
const TOLERANCIA_FUTURO_MS = 1000 * 60 * 5; // relógio de celular adianta

/**
 * Chaves que jamais entram no banco, comparadas depois de normalizar
 * (`user_agent`, `userAgent` e `USER-AGENT` viram `useragent`).
 *
 * A comparação é por igualdade, não por "contém", porque fragmento curto
 * derruba chave inocente: `ip` está dentro de `municipio` e `participacao`,
 * `rg` está dentro de `energia`.
 */
const CHAVES_BLOQUEADAS = new Set([
	// rede / dispositivo
	"ip",
	"ipv4",
	"ipv6",
	"ipaddress",
	"remoteaddress",
	"useragent",
	"ua",
	"deviceid",
	"fingerprint",
	"cookie",
	"referer",
	"referrer",
	// contato e documento
	"email",
	"mail",
	"telefone",
	"celular",
	"phone",
	"whatsapp",
	"cpf",
	"rg",
	"nis",
	"cns",
	"documento",
	"document",
	// identidade civil
	"nome",
	"name",
	"nomecompleto",
	"fullname",
	"apelido",
	// localização crua (o jogo só pode gravar a célula da grade)
	"lat",
	"lng",
	"long",
	"latitude",
	"longitude",
	"coords",
	"coordinates",
	"gps",
	"accuracy",
	"precisao",
	"endereco",
	"address",
	"cep",
	// conta e credencial
	"userid",
	"accountid",
	"sub",
	"sessionid",
	"token",
	"authorization",
	"senha",
	"password",
]);

/**
 * Fragmentos longos o bastante para não colidir com chave legítima. Pega
 * variações que a lista fechada não previu (`contato_email`, `numero_whatsapp`).
 */
const FRAGMENTOS_BLOQUEADOS = [
	"email",
	"telefone",
	"whatsapp",
	"useragent",
	"ipaddress",
	"latitude",
	"longitude",
	"endereco",
	"password",
	"senha",
	"fingerprint",
];

function normalizarChave(chave: string): string {
	return chave.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function chaveProibida(chave: string): boolean {
	const normalizada = normalizarChave(chave);
	if (CHAVES_BLOQUEADAS.has(normalizada)) return true;
	return FRAGMENTOS_BLOQUEADOS.some((fragmento) =>
		normalizada.includes(fragmento),
	);
}

/**
 * Re-arredonda a localização na grade de ~500m antes de gravar.
 *
 * O cliente já chama `anonymizeLocation`, mas confiar nisso seria confiar que
 * todo cliente no mundo é o nosso e está atualizado. Se o valor não for um par
 * "lat,lng" reconhecível, some — é melhor perder a métrica do que gravar a
 * esquina onde alguém dorme.
 */
function refuzzLocalizacao(valor: unknown): string | undefined {
	if (typeof valor !== "string") return undefined;
	const [latBruta, lngBruta] = valor.split(",");
	const lat = Number(latBruta);
	const lng = Number(lngBruta);
	if (!Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;
	if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return undefined;
	return anonymizeLocation(lat, lng);
}

/**
 * O tipo diz o que a faxina garante: só sobra valor serializável em JSON, com
 * profundidade limitada. É o que a coluna `payload` (Json) do Prisma aceita.
 */
type ValorJson =
	| string
	| number
	| boolean
	| null
	| ValorJson[]
	| { [chave: string]: ValorJson };

/**
 * Faxina recursiva do valor. Texto longo é truncado porque campo de telemetria
 * não é lugar de relato — se alguém colar a história de vida ali, ela não passa
 * pela moderação como passaria em /jornal/submeter.
 */
function limparValor(
	valor: unknown,
	profundidade: number,
): ValorJson | undefined {
	if (valor === null) return null;

	if (typeof valor === "string") {
		return valor.slice(0, MAX_CARACTERES_TEXTO);
	}

	if (typeof valor === "number") {
		return Number.isFinite(valor) ? valor : undefined;
	}

	if (typeof valor === "boolean") return valor;

	if (profundidade >= PROFUNDIDADE_MAX) return undefined;

	if (Array.isArray(valor)) {
		return valor
			.slice(0, MAX_ITENS_LISTA)
			.map((item) => limparValor(item, profundidade + 1))
			.filter((item): item is ValorJson => item !== undefined);
	}

	if (typeof valor === "object") {
		return limparObjeto(valor as Record<string, unknown>, profundidade + 1);
	}

	// function, symbol, bigint: não deveriam sobreviver ao JSON, mas não passam.
	return undefined;
}

function limparObjeto(
	origem: Record<string, unknown>,
	profundidade: number,
): Record<string, ValorJson> {
	const limpo: Record<string, ValorJson> = {};

	for (const [chave, valor] of Object.entries(origem)) {
		if (Object.keys(limpo).length >= MAX_CHAVES_PAYLOAD) break;
		if (chaveProibida(chave)) continue;

		if (normalizarChave(chave) === "location") {
			const local = refuzzLocalizacao(valor);
			if (local) limpo.location = local;
			continue;
		}

		const valorLimpo = limparValor(valor, profundidade);
		if (valorLimpo !== undefined) limpo[chave.slice(0, 64)] = valorLimpo;
	}

	return limpo;
}

/**
 * Timestamp fora da janela plausível não é aproveitável: em vez de recusar o
 * evento inteiro (o cliente ficaria tentando de novo para sempre), gravamos com
 * jitter aplicado agora — o dado agregado sobrevive, a hora exata continua sem
 * ser gravada.
 */
function instanteSeguro(timestamp?: number): Date {
	const agora = Date.now();
	if (
		typeof timestamp === "number" &&
		timestamp <= agora + TOLERANCIA_FUTURO_MS &&
		timestamp >= agora - JANELA_PASSADO_MS
	) {
		return new Date(timestamp);
	}
	return new Date(applyTimeJitter(agora));
}

/**
 * Formato exato do que `src/services/telemetry.ts` guarda no IndexedDB e manda
 * no corpo. Campos desconhecidos são descartados pelo Zod — é o comportamento
 * desejado: nada que não esteja aqui chega perto do banco.
 */
const EventoRecebidoSchema = z.object({
	/** Reaproveitado como chave primária para tornar o reenvio idempotente. */
	id: z.uuid().optional(),
	timestamp: z.number().finite().optional(),
	action_type: z.enum(TIPOS_DE_EVENTO_ACEITOS),
	metadata: z.record(z.string(), z.unknown()).optional(),
	ods_category: z.string().max(120).optional(),
	ods_target: z.string().max(120).optional(),
	violation_type: z.string().max(120).optional(),
	resource_gap: z.string().max(120).optional(),
	/** Hash rotativo de sessão, não identificador de pessoa. */
	user_hash: z.string().min(8).max(64).optional(),
});

/** Fallback quando o lote vem sem hash: agrupa como anônimo em vez de recusar. */
const SESSAO_DESCONHECIDA = "sessao-desconhecida";

export async function POST(request: Request) {
	// PRIVACIDADE: repare que `request` só é usado para ler o corpo. Nenhum
	// cabeçalho é consultado, e não há chamada a `auth()` — jogar anônimo é o
	// caso de uso principal do projeto, não a exceção.
	let corpo: unknown;
	try {
		corpo = await request.json();
	} catch {
		return NextResponse.json({ error: "Corpo inválido" }, { status: 400 });
	}

	if (!Array.isArray(corpo)) {
		return NextResponse.json(
			{ error: "Esperado um array de eventos" },
			{ status: 400 },
		);
	}

	if (corpo.length > TAMANHO_MAX_LOTE_TELEMETRIA) {
		// 413 em vez de aceitar só o começo: aceitar em silêncio faria o cliente
		// marcar tudo como sincronizado e apagar o que nunca chegou.
		return NextResponse.json(
			{ error: "Lote grande demais", limite: TAMANHO_MAX_LOTE_TELEMETRIA },
			{ status: 413 },
		);
	}

	try {
		const linhas: {
			id?: string;
			sessionId: string;
			eventType: string;
			payload: Record<string, ValorJson>;
			createdAt: Date;
		}[] = [];
		const idsNoLote = new Set<string>();
		let descartados = 0;

		for (const bruto of corpo) {
			const analisado = EventoRecebidoSchema.safeParse(bruto);
			if (!analisado.success) {
				// Evento torto não derruba o lote inteiro: quem jogou não tem como
				// consertar o próprio IndexedDB, e travar o sync perderia todo o resto.
				descartados++;
				continue;
			}

			const evento = analisado.data;

			// id repetido dentro do mesmo lote quebraria o INSERT em bloco.
			if (evento.id && idsNoLote.has(evento.id)) {
				descartados++;
				continue;
			}
			if (evento.id) idsNoLote.add(evento.id);

			const payload = limparObjeto(
				{
					...(evento.metadata ?? {}),
					ods_category: evento.ods_category,
					ods_target: evento.ods_target,
					violation_type: evento.violation_type,
					resource_gap: evento.resource_gap,
				},
				0,
			);

			linhas.push({
				id: evento.id,
				// A coluna se chama sessionId e é isso mesmo: sessão, não pessoa.
				sessionId: evento.user_hash ?? SESSAO_DESCONHECIDA,
				eventType: evento.action_type,
				payload,
				createdAt: instanteSeguro(evento.timestamp),
			});
		}

		if (linhas.length === 0) {
			return NextResponse.json({ gravados: 0, descartados });
		}

		const resultado = await prisma.telemetryEvent.createMany({
			data: linhas,
			// Reenvio depois de uma resposta perdida não pode duplicar a série.
			skipDuplicates: true,
		});

		return NextResponse.json({ gravados: resultado.count, descartados });
	} catch (error) {
		// Nunca logamos o corpo recebido: log é outro lugar onde dado sensível
		// vaza, e este servidor não tem por que guardar o que acabou de recusar.
		console.error("[sync] Falha ao gravar telemetria:", error);
		return NextResponse.json(
			{ error: "Internal server error" },
			{ status: 500 },
		);
	}
}
