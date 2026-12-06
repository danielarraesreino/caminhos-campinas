import { beforeEach, describe, expect, it, vi } from "vitest";
import { TAMANHO_MAX_LOTE_TELEMETRIA } from "@/services/telemetrySync";
import { anonymizeLocation } from "@/utils/anonymization";

/**
 * A telemetria é a promessa que sustenta o projeto — "auditoria cidadã" — e é
 * também o dado mais perigoso que ele coleta: o registro de onde uma pessoa em
 * situação de rua esteve, quando, e o que lhe faltou.
 *
 * `POST /api/sync` é a única porta por onde esse dado sai do aparelho. O que se
 * testa aqui não é se a rota grava, é se ela grava SEM guardar nada que permita
 * reidentificar quem jogou — mesmo quando o payload chega sujo, forjado ou de um
 * cliente desatualizado que não anonimizou.
 */
const createMany = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({
	prisma: {
		telemetryEvent: { createMany: (...args: unknown[]) => createMany(...args) },
	},
}));

const { POST } = await import("@/app/api/sync/route");

type Linha = {
	id?: string;
	sessionId: string;
	eventType: string;
	payload: Record<string, unknown>;
	createdAt: Date;
};

/** Requisição com cabeçalhos identificadores: nenhum deles pode virar coluna. */
function req(corpo: unknown) {
	return new Request("http://localhost/api/sync", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"x-forwarded-for": "189.4.77.12",
			"user-agent": "Mozilla/5.0 (Linux; Android 11; Moto G8)",
		},
		body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
	});
}

/** Linhas que a rota mandou o Prisma gravar. */
function linhasGravadas(): Linha[] {
	return (createMany.mock.calls[0]?.[0] as { data: Linha[] })?.data ?? [];
}

function evento(extra: Record<string, unknown> = {}) {
	return {
		id: crypto.randomUUID(),
		timestamp: Date.now() - 1000 * 60 * 30,
		action_type: "GAME_EVENT",
		metadata: { type: "RISKY_SLEEP" },
		user_hash: crypto.randomUUID(),
		synced: 0,
		...extra,
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	createMany.mockImplementation(({ data }: { data: Linha[] }) => ({
		count: data.length,
	}));
});

describe("POST /api/sync", () => {
	it("aceita lote de quem joga sem conta — anonimato é o caso de uso, não a exceção", async () => {
		const res = await POST(req([evento()]));

		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ gravados: 1, descartados: 0 });
		expect(linhasGravadas()).toHaveLength(1);
	});

	it("não grava IP, user-agent nem vínculo com conta", async () => {
		await POST(req([evento()]));
		const [linha] = linhasGravadas();

		// A linha inteira tem só o que o schema do Prisma precisa.
		expect(Object.keys(linha).sort()).toEqual([
			"createdAt",
			"eventType",
			"id",
			"payload",
			"sessionId",
		]);
		// E o serializado não contém rastro do cabeçalho da requisição.
		const serializado = JSON.stringify(linha);
		expect(serializado).not.toContain("189.4.77.12");
		expect(serializado).not.toContain("Moto G8");
	});

	it("descarta do payload as chaves que reidentificam", async () => {
		await POST(
			req([
				evento({
					metadata: {
						outcome: "dormiu_na_rua",
						email: "maria@exemplo.com",
						cpf: "12345678900",
						telefone_contato: "19999998888",
						user_agent: "Mozilla/5.0",
						nome: "Maria",
						endereco: "Rua X, 123",
						userId: "user_abc",
					},
				}),
			]),
		);

		const [linha] = linhasGravadas();
		// A métrica útil sobrevive...
		expect(linha.payload.outcome).toBe("dormiu_na_rua");
		// ...e nada mais entra.
		expect(Object.keys(linha.payload)).toEqual(["outcome"]);
	});

	it("preserva os marcadores demográficos, que são o ponto da análise ODS", async () => {
		await POST(
			req([
				evento({
					metadata: {
						demographic_gender: "mulher_trans",
						demographic_ethnicity: "preta",
						demographic_age: "adulto",
						demographic_time_street: "veterano",
					},
				}),
			]),
		);

		expect(linhasGravadas()[0].payload).toEqual({
			demographic_gender: "mulher_trans",
			demographic_ethnicity: "preta",
			demographic_age: "adulto",
			demographic_time_street: "veterano",
		});
	});

	it("re-arredonda a localização na grade mesmo se o cliente mandar coordenada precisa", async () => {
		const latPrecisa = -22.905561;
		const lngPrecisa = -47.060833;

		await POST(
			req([evento({ metadata: { location: `${latPrecisa},${lngPrecisa}` } })]),
		);

		const gravada = linhasGravadas()[0].payload.location;
		expect(gravada).toBe(anonymizeLocation(latPrecisa, lngPrecisa));
		expect(gravada).not.toBe(`${latPrecisa},${lngPrecisa}`);
	});

	it("joga fora localização que não é par de coordenadas, em vez de gravar às cegas", async () => {
		await POST(req([evento({ metadata: { location: "Praça do Rosário" } })]));
		expect(linhasGravadas()[0].payload).not.toHaveProperty("location");
	});

	it("descarta lat/lng cru, que o cliente nunca deveria ter mandado", async () => {
		await POST(
			req([evento({ metadata: { lat: -22.905561, lng: -47.060833 } })]),
		);
		expect(linhasGravadas()[0].payload).toEqual({});
	});

	it("recusa tipo de evento fora da lista conhecida sem derrubar o resto do lote", async () => {
		const res = await POST(
			req([evento({ action_type: "DROP_TABLE" }), evento()]),
		);

		expect(await res.json()).toEqual({ gravados: 1, descartados: 1 });
		expect(linhasGravadas()).toHaveLength(1);
	});

	it("recusa lote acima do teto sem gravar nada", async () => {
		const lote = Array.from({ length: TAMANHO_MAX_LOTE_TELEMETRIA + 1 }, () =>
			evento(),
		);
		const res = await POST(req(lote));

		expect(res.status).toBe(413);
		expect(createMany).not.toHaveBeenCalled();
	});

	it("recusa corpo que não é lista de eventos", async () => {
		expect((await POST(req({ eventos: [] }))).status).toBe(400);
		expect((await POST(req("não é json"))).status).toBe(400);
		expect(createMany).not.toHaveBeenCalled();
	});

	it("mantém o timestamp com jitter do cliente — hora do servidor desfaria a proteção", async () => {
		const comJitter = Date.now() - 1000 * 60 * 60 * 3;
		await POST(req([evento({ timestamp: comJitter })]));

		expect(linhasGravadas()[0].createdAt.getTime()).toBe(comJitter);
	});

	it("substitui timestamp implausível em vez de recusar o evento", async () => {
		const futuroAbsurdo = Date.now() + 1000 * 60 * 60 * 24 * 365;
		await POST(req([evento({ timestamp: futuroAbsurdo })]));

		const gravado = linhasGravadas()[0].createdAt.getTime();
		expect(gravado).not.toBe(futuroAbsurdo);
		expect(gravado).toBeLessThanOrEqual(Date.now());
	});

	it("guarda o hash rotativo de sessão em sessionId, não o id do evento", async () => {
		const hash = crypto.randomUUID();
		const id = crypto.randomUUID();
		await POST(req([evento({ id, user_hash: hash })]));

		const [linha] = linhasGravadas();
		expect(linha.sessionId).toBe(hash);
		expect(linha.id).toBe(id);
	});

	it("reenvio do mesmo evento não duplica a série histórica", async () => {
		await POST(req([evento()]));
		expect(createMany).toHaveBeenCalledWith(
			expect.objectContaining({ skipDuplicates: true }),
		);
	});

	it("id repetido dentro do mesmo lote não vai duas vezes para o INSERT", async () => {
		const id = crypto.randomUUID();
		const res = await POST(req([evento({ id }), evento({ id })]));

		expect(await res.json()).toEqual({ gravados: 1, descartados: 1 });
	});

	it("responde 500 sem vazar o corpo recebido quando o banco cai", async () => {
		const consoleError = vi
			.spyOn(console, "error")
			.mockImplementation(() => {});
		createMany.mockRejectedValue(new Error("Can't reach database server"));

		const res = await POST(req([evento()]));

		expect(res.status).toBe(500);
		expect(await res.json()).toEqual({ error: "Internal server error" });
		consoleError.mockRestore();
	});
});
