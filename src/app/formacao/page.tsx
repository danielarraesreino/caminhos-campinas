import type { Metadata } from "next";
import { FormacaoOverviewClient } from "@/components/formacao/FormacaoOverviewClient";

export const metadata: Metadata = {
	title: "Escola Aberta de Formação",
	description:
		"Curso livre gratuito de 16 horas em 8 módulos para educadores sociais, redutores de danos e agentes públicos sobre população em situação de rua no Brasil.",
};

export default function FormacaoPage() {
	return (
		<main className="min-h-screen bg-black text-slate-100 pt-24 pb-20 px-4 sm:px-6">
			<div className="max-w-6xl mx-auto">
				<FormacaoOverviewClient />
			</div>
		</main>
	);
}
