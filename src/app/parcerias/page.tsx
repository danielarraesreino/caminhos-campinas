import { CheckCircle2, MessageCircle, Target } from "lucide-react";
import Image from "next/image";
import { FormulariosParceria } from "@/components/parcerias/FormulariosParceria";
import {
	getCorporateServices,
	montarLinkWhatsapp,
} from "@/lib/corporateServices";

export default function ParceriasPage() {
	// O catálogo estava em src/data/corporate-services.json sem nenhuma página que
	// o importasse: três ofertas fechadas (Workshop ESG, Vivência Pedagógica,
	// Patrocínio) escritas e invisíveis. Renderizar aqui é o lugar natural — é
	// para esta página que a navegação manda quem quer fazer parceria.
	const servicos = getCorporateServices();

	return (
		<main className="min-h-screen bg-black text-white font-sans relative overflow-hidden">
			{/* Background Image */}
			<div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
				<Image
					src="/images/sobrio/recursos.png"
					alt="Fundo Parcerias - Realismo Sóbrio"
					fill
					priority
					className="object-cover"
					quality={85}
				/>
				<div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/80 to-black" />
			</div>

			<div className="relative z-10 pt-24 pb-20 max-w-6xl mx-auto px-4 space-y-16">
				<div className="text-center">
					<h1 className="text-4xl font-black text-white mb-4 uppercase tracking-tighter">
						Conexão <span className="text-blue-500">Institucional</span> &amp;{" "}
						<span className="text-purple-500">Educacional</span>
					</h1>
					<p className="text-slate-300 text-lg max-w-2xl mx-auto">
						Sua organização quer apoiar com transparência? O Caminhos Brasil
						atua com dados abertos, oficinas educativas e voluntariado técnico —
						sem convênios fictícios.
					</p>
					<p className="text-xs text-amber-300/90 mt-3 max-w-2xl mx-auto">
						Aviso: não há empresas patrocinadoras ou prefeituras conveniadas
						exibidas sem instrumento publicado em /transparencia.
					</p>
				</div>

				{/* Catálogo de serviços */}
				<section aria-labelledby="catalogo-titulo" className="space-y-8">
					<div className="text-center">
						<h2
							id="catalogo-titulo"
							className="text-2xl font-black text-white uppercase tracking-tight"
						>
							Formatos Reais de Parceria e Apoio
						</h2>
						<p className="text-slate-400 mt-2">
							O uso digital da plataforma é gratuito; apoios financeiros
							viabilizam a Turma Piloto Presencial (R$ 15.970,00 em
							/transparencia/projeto-piloto).
						</p>
					</div>

					<div className="grid md:grid-cols-3 gap-6">
						{servicos.map((servico) => {
							const linkWhatsapp = montarLinkWhatsapp(servico);

							return (
								<article
									key={servico.id}
									className="flex flex-col bg-slate-900/70 backdrop-blur-sm border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-blue-500/30 transition-colors"
								>
									<div className="space-y-2">
										<span
											className={`inline-block text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded border ${
												servico.type === "education"
													? "bg-purple-900/40 border-purple-500/30 text-purple-300"
													: "bg-blue-900/40 border-blue-500/30 text-blue-300"
											}`}
										>
											{servico.type === "education"
												? "Educação"
												: "Corporativo"}
										</span>
										<h3 className="text-lg font-bold text-white leading-tight">
											{servico.title}
										</h3>
										<p className="text-xs text-slate-400 uppercase tracking-wide">
											{servico.subtitle}
										</p>
									</div>

									<p className="text-sm text-slate-300 leading-relaxed">
										{servico.description}
									</p>

									<ul className="space-y-2 text-sm text-slate-400 flex-1">
										{servico.features.map((feature) => (
											<li key={feature} className="flex items-start gap-2">
												<CheckCircle2
													size={14}
													className="text-emerald-400 mt-0.5 shrink-0"
													aria-hidden="true"
												/>
												<span>{feature}</span>
											</li>
										))}
									</ul>

									<div className="flex flex-wrap gap-1.5">
										{servico.ods.map((ods) => (
											<span
												key={ods}
												className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300"
												title={`Objetivo de Desenvolvimento Sustentável ${ods}`}
											>
												ODS {ods}
											</span>
										))}
									</div>

									<div className="pt-4 border-t border-slate-800 space-y-3">
										<div className="flex items-baseline justify-between gap-2">
											<span className="text-xl font-black text-white">
												{servico.value}
											</span>
										</div>
										<p className="flex items-start gap-2 text-xs text-emerald-300/90">
											<Target
												size={13}
												className="mt-0.5 shrink-0"
												aria-hidden="true"
											/>
											<span>{servico.investment_target}</span>
										</p>

										{/* O botão de WhatsApp só é exibido quando NEXT_PUBLIC_WHATSAPP_NUMBER
										    está configurado no ambiente. Sem número oficial configurado,
										    a pessoa é direcionada para o formulário real abaixo. */}
										{linkWhatsapp ? (
											<a
												href={linkWhatsapp}
												target="_blank"
												rel="noopener noreferrer"
												className="flex items-center justify-center gap-2 w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-lg text-sm transition-colors"
											>
												<MessageCircle size={16} aria-hidden="true" />
												Falar no WhatsApp
											</a>
										) : (
											<a
												href="#formularios"
												className="flex items-center justify-center gap-2 w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold py-2.5 rounded-lg text-sm transition-colors"
											>
												Pedir proposta pelo formulário
											</a>
										)}
									</div>
								</article>
							);
						})}
					</div>
				</section>

				<FormulariosParceria />
			</div>
		</main>
	);
}
