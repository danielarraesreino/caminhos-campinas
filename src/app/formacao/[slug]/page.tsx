import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ModuloPlayer } from "@/components/formacao/ModuloPlayer";
import { FORMACAO_MODULOS, getModuloBySlug } from "@/data/formacaoCatalog";

export function generateStaticParams() {
	return FORMACAO_MODULOS.map((modulo) => ({ slug: modulo.slug }));
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ slug: string }>;
}): Promise<Metadata> {
	const { slug } = await params;
	const modulo = getModuloBySlug(slug);
	if (!modulo) {
		return { title: "Módulo não encontrado" };
	}
	return {
		title: `Módulo ${modulo.numero}: ${modulo.titulo}`,
		description: modulo.resumo,
	};
}

export default async function ModuloFormacaoPage({
	params,
}: {
	params: Promise<{ slug: string }>;
}) {
	const { slug } = await params;
	const modulo = getModuloBySlug(slug);

	if (!modulo) {
		notFound();
	}

	return (
		<main className="min-h-screen bg-black text-slate-100 pt-24 pb-20 px-4 sm:px-6">
			<div className="max-w-4xl mx-auto">
				<ModuloPlayer modulo={modulo} />
			</div>
		</main>
	);
}
