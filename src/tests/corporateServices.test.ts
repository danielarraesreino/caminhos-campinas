import { afterEach, describe, expect, it } from "vitest";
import {
	getCorporateServices,
	getNumeroWhatsapp,
	montarLinkWhatsapp,
} from "@/lib/corporateServices";

/**
 * O catálogo ESG (Workshop R$ 3.000, Vivência Pedagógica, Patrocínio R$ 5.000)
 * ficava em src/data/corporate-services.json sem nenhuma página que o
 * importasse. Ao renderizá-lo apareceu o problema real: os `cta_link` do JSON
 * apontam para `wa.me/5519999999999`, um número placeholder.
 *
 * Estes testes garantem que o link só nasce a partir de uma variável de
 * ambiente configurada — nunca do placeholder do JSON, e nunca de um número
 * inventado.
 */

const original = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

afterEach(() => {
	if (original === undefined) {
		delete process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
	} else {
		process.env.NEXT_PUBLIC_WHATSAPP_NUMBER = original;
	}
});

describe("getCorporateServices", () => {
	it("entrega as três ofertas do catálogo", () => {
		const ids = getCorporateServices().map((servico) => servico.id);

		expect(ids).toEqual(["esg-training", "school-experience", "sponsorship"]);
	});
});

describe("getNumeroWhatsapp", () => {
	it("devolve null sem a variável configurada", () => {
		delete process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

		expect(getNumeroWhatsapp()).toBeNull();
	});

	it("devolve null para número truncado — conversa com desconhecido é pior que botão ausente", () => {
		process.env.NEXT_PUBLIC_WHATSAPP_NUMBER = "1999";

		expect(getNumeroWhatsapp()).toBeNull();
	});

	it("limpa máscara e devolve só os dígitos", () => {
		process.env.NEXT_PUBLIC_WHATSAPP_NUMBER = "+55 (19) 91234-5678";

		expect(getNumeroWhatsapp()).toBe("5519912345678");
	});
});

describe("montarLinkWhatsapp", () => {
	const workshop = getCorporateServices()[0];

	it("não monta link enquanto o número não estiver configurado", () => {
		delete process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

		expect(montarLinkWhatsapp(workshop)).toBeNull();
	});

	it("nunca reaproveita o placeholder 5519999999999 do JSON", () => {
		process.env.NEXT_PUBLIC_WHATSAPP_NUMBER = "5519912345678";

		const link = montarLinkWhatsapp(workshop);

		expect(link).not.toContain("5519999999999");
		expect(link).toContain("https://wa.me/5519912345678");
	});

	it("usa o título atual como mensagem padrão quando o cta_link aponta para rota interna", () => {
		process.env.NEXT_PUBLIC_WHATSAPP_NUMBER = "5519912345678";

		const link = montarLinkWhatsapp(workshop) ?? "";

		expect(
			decodeURIComponent(new URL(link).searchParams.get("text") ?? ""),
		).toBe(`Tenho interesse em ${workshop.title}`);
		expect(JSON.stringify(getCorporateServices())).not.toContain(
			"5519999999999",
		);
	});
});
