import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isAdminSession } from "@/lib/roles";

const PostCreateSchema = z.object({
	title: z.string().max(200).optional(),
	content: z
		.string()
		.min(10, "Texto muito curto")
		.max(5000, "Texto muito longo"),
	category: z.enum(["DENUNCIA", "RELATO", "POESIA"]),
	author: z.string().max(100).optional(),
	contact: z.string().max(100).optional(),
});

import { auth } from "@/auth";

/**
 * Campos que podem sair para quem não é admin.
 *
 * `contact` e `userId` ficam de fora de propósito: o formulário de
 * /jornal/submeter pede contato "para retorno", e quem escreve uma denúncia
 * deixa ali o próprio WhatsApp. Devolver isso numa rota pública transformaria o
 * jornal em lista de contatos de quem denunciou — exatamente o oposto do que a
 * pessoa aceitou ao enviar. O admin continua recebendo o registro completo,
 * porque é ele quem precisa dar o retorno prometido.
 */
const CAMPOS_PUBLICOS = {
	id: true,
	title: true,
	content: true,
	author: true,
	category: true,
	status: true,
	createdAt: true,
} as const;

/**
 * O painel de moderação (/auditoria/dashboard) já chamava `GET /api/posts`, mas
 * a rota só exportava POST: a aba do jornal batia 405 e o moderador nunca via os
 * textos esperando aprovação. Isso deixava a fila parada — o relato enviado da
 * rua ficava PENDING para sempre, sem ninguém para liberar.
 *
 * A regra de visibilidade é a mesma das rotas irmãs (`/api/stories`,
 * `/api/partners`): conteúdo não moderado é só de admin. Um visitante que
 * descubra a URL — inclusive com `?status=PENDING` — recebe apenas o que já
 * passou pela revisão.
 */
export async function GET(request: Request) {
	try {
		const { searchParams } = new URL(request.url);
		const status = searchParams.get("status");

		const ehAdmin = isAdminSession(await auth());
		const where = ehAdmin ? (status ? { status } : {}) : { status: "APPROVED" };

		const posts = await prisma.post.findMany({
			where,
			...(ehAdmin ? {} : { select: CAMPOS_PUBLICOS }),
			orderBy: { createdAt: "desc" },
			take: 50,
		});

		return NextResponse.json(posts);
	} catch (error) {
		console.error("Error fetching newspaper posts:", error);
		return NextResponse.json(
			{ error: "Internal server error" },
			{ status: 500 },
		);
	}
}

export async function POST(request: Request) {
	try {
		const session = await auth();
		if (!session?.user?.id) {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}

		const body = await request.json();
		const validated = PostCreateSchema.parse(body);

		const post = await prisma.post.create({
			data: {
				title: validated.title,
				content: validated.content,
				category: validated.category,
				author: validated.author,
				contact: validated.contact,
				status: "PENDING",
				userId: session.user.id,
			} as any,
		});

		return NextResponse.json(post);
	} catch (error) {
		if (error instanceof z.ZodError) {
			return NextResponse.json(
				{ error: "Validation failed", details: error.issues },
				{ status: 400 },
			);
		}
		console.error("Error creating newspaper post:", error);
		return NextResponse.json(
			{ error: "Internal server error" },
			{ status: 500 },
		);
	}
}
