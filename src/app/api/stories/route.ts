import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isAdminSession } from "@/lib/roles";

const StoryCreateSchema = z.object({
	content: z
		.string()
		.min(10, "Relato muito curto (mínimo 10 caracteres)")
		.max(2000, "Relato muito longo"),
	source: z.string().default("web-direct"),
});

/**
 * Relato da comunidade só sai daqui depois de moderado.
 *
 * Esta rota devolvia os 50 mais recentes sem filtro nenhum e sem exigir sessão
 * — ou seja, o relato de uma pessoa em situação de rua ficava legível para
 * qualquer um que chamasse a URL, antes de qualquer revisão. É o dado mais
 * sensível do projeto, escrito por quem tem menos meios de se defender de uma
 * exposição indevida: quem envia espera moderação, não publicação imediata num
 * endereço público.
 *
 * Admin continua vendo tudo — é o que alimenta o painel de moderação.
 */
export async function GET() {
	try {
		const ehAdmin = isAdminSession(await auth());
		const stories = await prisma.communityStory.findMany({
			where: ehAdmin ? {} : { status: "APPROVED" },
			orderBy: { createdAt: "desc" },
			take: 50,
		});
		return NextResponse.json(stories);
	} catch (error) {
		console.error("Error fetching stories:", error);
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
		const validated = StoryCreateSchema.parse(body);

		const story = await prisma.communityStory.create({
			data: {
				content: validated.content,
				source: validated.source,
				status: "PENDING",
				userId: session.user.id,
			} as any, // Temporary cast if IDE is stuck, the schema has these fields.
		});

		return NextResponse.json(story);
	} catch (error: any) {
		if (error instanceof z.ZodError || error.name === "ZodError") {
			const message = error.issues.map((i: any) => i.message).join(", ");
			return NextResponse.json(
				{ error: message, details: error.issues },
				{ status: 400 },
			);
		}
		console.error("Error creating community story:", error);
		return NextResponse.json(
			{ error: "Internal server error" },
			{ status: 500 },
		);
	}
}
