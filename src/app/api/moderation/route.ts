import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isAdminSession } from "@/lib/roles";

export async function POST(req: Request) {
	try {
		const session = await auth();
		if (!session) {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}

		// Checar apenas a existência de sessão deixava qualquer visitante anônimo
		// aprovar ou rejeitar relatos, parceiros e posts de terceiros.
		if (!isAdminSession(session)) {
			return NextResponse.json(
				{ error: "Forbidden: moderação restrita a administradores" },
				{ status: 403 },
			);
		}

		const { id, type, status } = await req.json();

		if (!id || !type || !status) {
			return NextResponse.json(
				{ error: "Missing required fields" },
				{ status: 400 },
			);
		}

		// Map type to Prisma model
		let result: any;
		switch (type) {
			case "partner":
				result = await prisma.partner.update({
					where: { id },
					data: { status },
				});
				break;
			case "post":
				result = await prisma.post.update({
					where: { id },
					data: { status },
				});
				break;
			case "story":
				result = await prisma.communityStory.update({
					where: { id },
					data: { status } as any,
				});
				break;
			// Inscrição no curso e cadastros de parceria/voluntariado. Sem este
			// caso, a pessoa se inscrevia, o registro entrava como PENDING e não
			// havia como aprovar por lugar nenhum — a fila crescia sem saída, que
			// é o mesmo circuito aberto que o jornal e o hub já tiveram.
			case "enrollment":
				result = await prisma.enrollment.update({
					where: { id },
					data: { status },
				});
				break;
			default:
				return NextResponse.json({ error: "Invalid type" }, { status: 400 });
		}

		return NextResponse.json({ success: true, result });
	} catch (error) {
		console.error("Moderation API error:", error);
		return NextResponse.json(
			{ error: "Internal server error" },
			{ status: 500 },
		);
	}
}
