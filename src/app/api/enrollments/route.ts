import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isAdminSession } from "@/lib/roles";

/**
 * Intake das inscrições e manifestações de interesse dos formulários públicos:
 * turma piloto do curso (/curso), empresas ESG e voluntários (/parcerias).
 *
 * Uma rota só para as três origens porque as fichas têm a mesma forma (nome +
 * um canal de contato + um interesse) e o mesmo destino: fila de moderação.
 * O campo `type` distingue quem veio de onde.
 */

/**
 * Campo de texto opcional que aceita o que o formulário realmente envia.
 *
 * Input não preenchido chega como "" (e às vezes "   ") — sem normalizar antes,
 * a string vazia passaria pela validação e viraria um contato falso no banco,
 * do tipo que parece preenchido na tela de moderação e não leva a lugar nenhum.
 */
const textoOpcional = (max: number, mensagem: string) =>
	z.preprocess((valor) => {
		if (typeof valor !== "string") return valor;
		const limpo = valor.trim();
		return limpo === "" ? undefined : limpo;
	}, z.string().max(max, mensagem).optional());

/**
 * WhatsApp digitado com máscara — "(19) 99999-9999" — vira só dígitos antes de
 * validar. Exigir o formato canônico de quem está preenchendo pelo celular numa
 * praça é criar barreira onde não precisa ter.
 */
const whatsappOpcional = z.preprocess(
	(valor) => {
		if (typeof valor !== "string") return valor;
		const digitos = valor.replace(/\D/g, "");
		return digitos === "" ? undefined : digitos;
	},
	z
		.string()
		.regex(/^\d{10,15}$/, "Número de WhatsApp inválido (com DDD)")
		.optional(),
);

const emailOpcional = z.preprocess((valor) => {
	if (typeof valor !== "string") return valor;
	const limpo = valor.trim();
	return limpo === "" ? undefined : limpo;
}, z.email("E-mail inválido").max(200, "E-mail muito longo").optional());

export const TIPOS_INSCRICAO = ["CURSO", "EMPRESA", "VOLUNTARIO"] as const;

const EnrollmentCreateSchema = z
	.object({
		type: z.enum(TIPOS_INSCRICAO, {
			message: "Tipo inválido. Use CURSO, EMPRESA ou VOLUNTARIO",
		}),
		name: z
			.string()
			.trim()
			.min(2, "Nome muito curto")
			.max(200, "Nome muito longo"),
		whatsapp: whatsappOpcional,
		email: emailOpcional,
		proxyName: textoOpcional(200, "Nome da pessoa de referência muito longo"),
		proxyService: textoOpcional(200, "Local de referência muito longo"),
		document: textoOpcional(50, "Documento muito longo"),
		area: textoOpcional(200, "Área de atuação muito longa"),
		interest: textoOpcional(300, "Interesse muito longo"),
	})
	.superRefine((dados, ctx) => {
		// A regra que sustenta o desenho do formulário do curso: os três canais são
		// individualmente opcionais (quem vive na rua muitas vezes não tem telefone
		// nem e-mail e pede que o recado chegue por uma pessoa de referência), mas
		// pelo menos um precisa existir. Sem isso, a inscrição entra no banco sem
		// nenhuma forma de retornar — que é o mesmo vazio de antes, só que salvo.
		const temContato = Boolean(
			dados.whatsapp || dados.email || dados.proxyName,
		);
		if (!temContato) {
			ctx.addIssue({
				code: "custom",
				path: ["contato"],
				message:
					"Informe pelo menos uma forma de contato: WhatsApp, e-mail ou pessoa de referência",
			});
		}
	});

export async function POST(request: Request) {
	try {
		// Diferente de /api/partners, /api/posts e /api/stories, esta rota NÃO exige
		// sessão. Duas razões:
		// 1. Mandar alguém para /login antes de uma pré-inscrição é a fricção que o
		//    formulário do curso foi desenhado para evitar — o público-alvo é quem
		//    não tem conta, telefone nem e-mail.
		// 2. O provider "Anônimo" entrega sessão a qualquer visitante com um clique,
		//    então exigir login aqui não filtraria ninguém: só custaria um redirect.
		// A proteção real é a leitura ser restrita a admin (ver GET abaixo) e o
		// registro nascer PENDING.
		const session = await auth();

		const body = await request.json();
		const validated = EnrollmentCreateSchema.parse(body);

		const enrollment = await prisma.enrollment.create({
			data: {
				type: validated.type,
				name: validated.name,
				whatsapp: validated.whatsapp ?? null,
				email: validated.email ?? null,
				proxyName: validated.proxyName ?? null,
				proxyService: validated.proxyService ?? null,
				document: validated.document ?? null,
				area: validated.area ?? null,
				interest: validated.interest ?? null,
				status: "PENDING",
				userId: session?.user?.id ?? null,
			},
		});

		// Log sem dado pessoal: saber que a inscrição chegou não exige guardar o
		// telefone de quem se inscreveu no log do servidor.
		console.log(
			`✅ Inscrição registrada: ${enrollment.id} (${enrollment.type})`,
		);

		return NextResponse.json(enrollment, { status: 201 });
	} catch (error) {
		if (error instanceof z.ZodError) {
			return NextResponse.json(
				{
					error: "Validation failed",
					details: error.issues.map((issue) => ({
						field: issue.path.join("."),
						message: issue.message,
					})),
				},
				{ status: 400 },
			);
		}

		const err = error as Error;
		console.error("❌ Erro ao registrar inscrição:", {
			name: err.name,
			message: err.message,
		});

		return NextResponse.json(
			{ error: "Não foi possível registrar a inscrição" },
			{ status: 500 },
		);
	}
}

/**
 * Leitura restrita a administradores, sem exceção de status.
 *
 * Ao contrário de parceiros e posts, aqui não existe "inscrição aprovada que
 * pode ser pública": todo registro é ficha de contato (nome, telefone, e o nome
 * de um assistente social do CAPS AD ou do Centro Pop). Não há versão desta
 * lista que possa sair para visitante.
 */
export async function GET(request: Request) {
	try {
		const session = await auth();
		if (!session) {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}
		if (!isAdminSession(session)) {
			return NextResponse.json(
				{
					error: "Forbidden: inscrições são visíveis apenas a administradores",
				},
				{ status: 403 },
			);
		}

		const { searchParams } = new URL(request.url);
		const type = searchParams.get("type");
		const status = searchParams.get("status");

		const enrollments = await prisma.enrollment.findMany({
			where: {
				...(type ? { type } : {}),
				...(status ? { status } : {}),
			},
			orderBy: { createdAt: "desc" },
		});

		return NextResponse.json({ enrollments });
	} catch (error) {
		const err = error as Error;
		console.error("❌ Erro ao listar inscrições:", {
			name: err.name,
			message: err.message,
		});
		return NextResponse.json(
			{ error: "Não foi possível listar as inscrições" },
			{ status: 500 },
		);
	}
}
