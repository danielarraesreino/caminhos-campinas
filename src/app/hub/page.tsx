import { getHubPartners } from "@/lib/content/partners";

// Idem jornal: sem revalidação, a organização aprovada no painel de moderação
// só entraria na rede depois de um novo deploy.
export const revalidate = 60;

export default async function HubPage() {
	const partners = await getHubPartners();

	return (
		<div className="min-h-screen bg-slate-950 text-white p-8 pt-24">
			<h1 className="text-4xl font-black uppercase tracking-tighter mb-4 text-white">
				Censo da Solidariedade{" "}
				<span className="text-slate-500 text-sm">| Hub</span>
			</h1>
			<p className="mb-8 text-lg text-slate-300 max-w-2xl leading-relaxed">
				Mapeamento de impacto social e redes de apoio. Aqui, a tecnologia cívica
				conecta as organizações que enfrentam o "Abismo dos Números" diariamente
				em Campinas.
			</p>

			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
				{partners.map((partner) => (
					<div
						key={partner.id}
						className="bg-slate-900 border border-slate-800 rounded-lg p-6 hover:border-blue-500/50 transition-colors"
					>
						<div className="flex justify-between items-start mb-4 gap-3">
							<h2 className="text-xl font-bold text-blue-100">
								{partner.name}
							</h2>
							<div className="flex flex-col items-end gap-1 shrink-0">
								<span className="text-xs font-mono px-2 py-1 rounded bg-slate-800 text-slate-400 border border-slate-700">
									{partner.type}
								</span>
								{partner.origin === "comunidade" && (
									<span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-900/30 text-amber-200 border border-amber-500/30">
										Cadastro da rede
									</span>
								)}
							</div>
						</div>

						<p className="text-slate-400 text-sm mb-4 min-h-[40px]">
							{partner.description}
						</p>

						<div className="space-y-2 text-sm text-slate-300 mb-6">
							{/* Fichas vindas do banco podem estar incompletas; linha vazia
							    com ícone solto só confunde quem procura o endereço. */}
							{partner.address && (
								<div className="flex items-center gap-2">
									<span className="text-slate-500">📍</span>
									<span>{partner.address}</span>
								</div>
							)}
							{partner.contact && (
								<div className="flex items-center gap-2">
									<span className="text-slate-500">📞</span>
									<span>{partner.contact}</span>
								</div>
							)}
						</div>

						<div className="flex flex-wrap gap-2 mt-auto">
							{partner.services.map((service) => (
								<span
									key={service}
									className="text-xs px-2 py-1 rounded-full bg-blue-900/30 text-blue-300 border border-blue-900/50"
								>
									{service}
								</span>
							))}
						</div>
					</div>
				))}
			</div>

			<div className="mt-12 p-6 bg-slate-900/50 border border-dashed border-slate-800 rounded-lg text-center">
				<p className="text-slate-400">
					Você representa uma organização e quer fazer parte da rede?
				</p>
				<a
					href="/hub/cadastro"
					className="mt-4 inline-block px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-md transition-colors"
				>
					Cadastrar Instituição
				</a>
			</div>
		</div>
	);
}
