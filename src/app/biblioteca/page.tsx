import type { Metadata } from "next";
import { BibliotecaExplorer } from "@/components/biblioteca/BibliotecaExplorer";

export const metadata: Metadata = {
	title: "Biblioteca Técnica",
	description:
		"Acervo aberto de documentos públicos, manuais do SUS, diretrizes da OMS/OPAS, legislação e referências para educadores sociais e redução de danos.",
};

export default function BibliotecaPage() {
	return (
		<main className="min-h-screen bg-black text-slate-100 pt-24 pb-20 px-4 sm:px-6">
			<div className="max-w-6xl mx-auto">
				<BibliotecaExplorer />
			</div>
		</main>
	);
}
