import { Github, Instagram, MapPin, Shield } from "lucide-react";
import NextImage from "next/image";
import Link from "next/link";

/**
 * RODAPÉ ÚNICO DO PROJETO.
 *
 * POR QUE ESTE ARQUIVO CENTRALIZA TUDO:
 * O projeto tinha três rodapés diferentes ao mesmo tempo — este, um dentro de
 * LandingPage.tsx e outro dentro de UnifiedDashboard.tsx. Eles divergiam no ano
 * ("© 2025" x "© 2024") e até na citação de encerramento, e como a LandingPage
 * é renderizada DENTRO do ClientLayoutWrapper (que já monta este componente),
 * a home exibia dois rodapés empilhados, um contradizendo o outro.
 *
 * Agora existe só este. LandingPage e UnifiedDashboard não desenham rodapé
 * próprio: herdam este.
 */

/**
 * Citação oficial do coletivo. Havia uma variante solta na LandingPage
 * ("Informar é o primeiro passo para a libertação") sem registro em nenhum
 * documento do projeto; esta é a que sempre esteve no rodapé global, exibido em
 * todas as páginas, e por isso foi mantida como a versão canônica.
 */
const CITACAO_OFICIAL = "Informação é a libertação real, única e verdadeira.";

export function Footer() {
	// Ano calculado em vez de fixo: rodapé com ano vencido é o tipo de detalhe
	// que faz um avaliador duvidar se o resto dos dados está atualizado.
	const anoAtual = new Date().getFullYear();

	return (
		<footer className="bg-slate-900 text-slate-300 py-12 border-t border-slate-800">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex flex-col md:flex-row justify-between items-center gap-8">
					<div className="text-center md:text-left">
						<div className="flex justify-center md:justify-start mb-4">
							<img
								src="/logo-cropped.png"
								alt="Logo Caminhos Campinas"
								className="w-24 h-auto object-contain opacity-90 hover:opacity-100 transition-opacity"
							/>
						</div>
						<p className="text-sm max-w-xs mt-4">
							Uma iniciativa para transformar a realidade das ruas através da
							tecnologia social.
						</p>
					</div>

					<div className="flex flex-col items-center md:items-start text-center md:text-left">
						<span className="text-sm font-bold text-slate-200 mb-4 uppercase tracking-wider">
							Institucional & Impacto
						</span>
						<nav className="flex flex-col gap-2 text-sm">
							<a
								href="/sobre"
								className="text-slate-300 hover:text-blue-400 transition-colors py-2 min-h-[32px] flex items-center"
								aria-label="Ir para Sobre o Projeto"
							>
								Sobre o Projeto
							</a>
							<a
								href="/parceiros"
								className="text-slate-300 hover:text-blue-400 transition-colors py-2 min-h-[32px] flex items-center"
								aria-label="Ir para Parceiros e ESG"
							>
								Para Empresas (ESG)
							</a>
							<a
								href="/curso"
								className="text-slate-300 hover:text-yellow-400 transition-colors py-2 min-h-[32px] flex items-center"
								aria-label="Ir para Curso de Agilizadores"
							>
								Curso Agilizadores
							</a>
							<Link
								href="/formacao"
								className="text-slate-300 hover:text-yellow-400 transition-colors py-2 min-h-[32px] flex items-center"
								aria-label="Ir para Escola Aberta de Formação"
							>
								Escola Aberta
							</Link>
							<Link
								href="/biblioteca"
								className="text-slate-300 hover:text-emerald-400 transition-colors py-2 min-h-[32px] flex items-center"
								aria-label="Ir para Biblioteca Técnica"
							>
								Biblioteca Técnica
							</Link>
							<a
								href="/transparencia"
								className="text-slate-300 hover:text-emerald-400 transition-colors py-2 min-h-[32px] flex items-center"
								aria-label="Ir para Portal da Transparência"
							>
								Portal da Transparência
							</a>
							<Link
								href="/privacidade"
								className="text-slate-300 hover:text-blue-400 transition-colors py-2 min-h-[32px] flex items-center"
								aria-label="Ir para Política de Privacidade e LGPD"
							>
								Privacidade e LGPD
							</Link>
							<a
								href="/auditoria/validar"
								className="text-slate-300 hover:text-red-400 transition-colors text-xs mt-2 py-3 min-h-[40px] flex items-center"
								aria-label="Área Técnica e Acesso Restrito"
							>
								Área Técnica (Restrito)
							</a>
						</nav>
					</div>

					<div className="flex flex-col items-center">
						<span className="text-sm font-medium text-slate-300 mb-2">
							Siga o Coletivo
						</span>
						<a
							href="https://www.instagram.com/coletivoaruatemvoz"
							target="_blank"
							rel="noopener noreferrer"
							className="flex items-center gap-2 text-white hover:text-pink-500 transition-colors bg-slate-800 px-4 py-3 rounded-full"
							aria-label="Siga o Coletivo A Rua Tem Voz no Instagram"
						>
							<Instagram className="h-5 w-5" aria-hidden="true" />
							<span className="font-bold">@COLETIVOARUATEMVOZ</span>
						</a>
					</div>
				</div>

				{/* Bloco "Dados Soberanos": veio do rodapé próprio da LandingPage, que
				    foi removido. É conteúdo institucional que vale para o site inteiro,
				    não só para a home — por isso subiu para o rodapé compartilhado. */}
				<div className="mt-12 pt-8 border-t border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
					<div className="space-y-2">
						<h3 className="font-bold text-slate-100 flex items-center gap-2 uppercase tracking-wider text-xs">
							<Shield size={14} aria-hidden="true" /> Dados Soberanos
						</h3>
						<p className="text-slate-400 leading-relaxed">
							Baseado no Censo Pop Rua Campinas 2024 (FEAC) e no Decreto Federal
							7.053/2009. Auditoria cidadã integrada ao Wikidata.
						</p>
					</div>
					<div className="space-y-2">
						<h3 className="font-bold text-slate-100 flex items-center gap-2 uppercase tracking-wider text-xs">
							<MapPin size={14} aria-hidden="true" /> Campinas / DDD 019
						</h3>
						<p className="text-slate-400 leading-relaxed">
							Focado na realidade socioterritorial da Região Metropolitana de
							Campinas.
						</p>
					</div>
					<div className="space-y-2">
						<h3 className="font-bold text-slate-100 uppercase tracking-wider text-xs">
							Soberania Tecnológica
						</h3>
						<p className="text-slate-400 leading-relaxed">
							Código aberto, offline-first e transparência de dados (LGPD). A
							tecnologia como instrumento de emancipação coletiva.
						</p>
					</div>
				</div>

				<div className="mt-12 pt-8 border-t border-slate-800 text-center text-xs flex flex-col items-center">
					<p className="mb-6 text-slate-300">
						&copy; {anoAtual} Coletivo A Rua Tem Voz. Tecnologia como
						instrumento de emancipação.
					</p>

					<div className="flex items-center gap-4 bg-slate-800/50 px-6 py-3 rounded-full border border-slate-700/50 hover:bg-slate-800 transition-colors group">
						<div className="relative">
							<NextImage
								src="/daniel_dev.jpg"
								alt=""
								aria-hidden="true"
								width={80}
								height={80}
								className="rounded-full border-2 border-slate-600 group-hover:border-blue-500 transition-colors object-cover object-center"
							/>
							<div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-slate-900 rounded-full"></div>
						</div>
						<div className="text-left">
							<p className="text-slate-300 font-bold group-hover:text-white transition-colors">
								Desenvolvido por{" "}
								<a
									href="https://github.com/danielarraesreino"
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex items-center gap-1 hover:text-blue-400 transition-colors"
								>
									Daniel (Japa/Oclinhos)
									<Github size={12} aria-hidden="true" />
								</a>
							</p>
							<p className="text-slate-400 text-[10px] uppercase tracking-wider group-hover:text-blue-400 transition-colors">
								Vibe Coding &boxvh; Inovação Social
							</p>
						</div>
					</div>

					<p className="mt-6 text-slate-300 italic max-w-sm">
						"{CITACAO_OFICIAL}"
					</p>
				</div>
			</div>
		</footer>
	);
}
