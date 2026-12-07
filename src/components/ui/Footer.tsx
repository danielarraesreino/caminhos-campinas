import { Github, Instagram, MapPin, Shield } from "lucide-react";
import NextImage from "next/image";
import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { AVAILABLE_CITIES, TOTAL_UFS_COVERED } from "@/data/cities";

const CITACAO_OFICIAL = "Informação é a libertação real, única e verdadeira.";

export function Footer() {
	const anoAtual = new Date().getFullYear();

	return (
		<footer className="bg-[#0B0E14] text-[#9BA3B0] py-14 border-t border-white/10">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
					<div className="space-y-4">
						<BrandLogo variant="full" size="md" href="/" />
						<p className="text-sm max-w-sm leading-relaxed text-[#9BA3B0]">
							Plataforma cívica aberta com mapa territorial da rede pública,
							serious game, escola aberta e auditoria cidadã sobre população em
							situação de rua no Brasil.
						</p>
					</div>

					<div className="flex flex-col items-start text-left">
						<span className="text-xs font-mono text-[#F5F3EE] mb-4 uppercase tracking-[0.2em]">
							Institucional & Acesso Rápido
						</span>
						<nav className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
							<Link
								href="/sobre"
								className="text-[#9BA3B0] hover:text-[#F5F3EE] transition-colors py-1.5"
							>
								Sobre o Projeto
							</Link>
							<Link
								href="/parceiros"
								className="text-[#9BA3B0] hover:text-[#F5F3EE] transition-colors py-1.5"
							>
								Parcerias (ESG)
							</Link>
							<Link
								href="/recursos"
								className="text-[#9BA3B0] hover:text-[#2BB673] transition-colors py-1.5"
							>
								Guia de Rua
							</Link>
							<Link
								href="/municipios"
								className="text-[#9BA3B0] hover:text-[#E5A93B] transition-colors py-1.5"
							>
								Municípios ({AVAILABLE_CITIES.length})
							</Link>
							<Link
								href="/formacao"
								className="text-[#9BA3B0] hover:text-[#E5A93B] transition-colors py-1.5"
							>
								Escola Aberta
							</Link>
							<Link
								href="/biblioteca"
								className="text-[#9BA3B0] hover:text-[#F5F3EE] transition-colors py-1.5"
							>
								Biblioteca Técnica
							</Link>
							<Link
								href="/transparencia"
								className="text-[#9BA3B0] hover:text-[#F5F3EE] transition-colors py-1.5"
							>
								Transparência
							</Link>
							<Link
								href="/privacidade"
								className="text-[#9BA3B0] hover:text-[#F5F3EE] transition-colors py-1.5"
							>
								Privacidade & LGPD
							</Link>
							<Link
								href="/auditoria/validar"
								className="text-[#DC5B4B]/80 hover:text-[#DC5B4B] transition-colors text-xs py-1.5"
							>
								Área Técnica (Restrito)
							</Link>
						</nav>
					</div>

					<div className="flex flex-col items-start md:items-end">
						<span className="text-xs font-mono uppercase tracking-wider text-[#9BA3B0] mb-2">
							Coletivo A Rua Tem Voz
						</span>
						<a
							href="https://www.instagram.com/coletivoaruatemvoz"
							target="_blank"
							rel="noopener noreferrer"
							className="flex items-center gap-2 text-[#F5F3EE] hover:text-[#E5A93B] transition-colors bg-[#121722] border border-white/10 px-4 py-2.5 rounded-xl text-xs font-semibold"
							aria-label="Siga o Coletivo A Rua Tem Voz no Instagram"
						>
							<Instagram className="h-4 w-4" aria-hidden="true" />
							<span>@COLETIVOARUATEMVOZ</span>
						</a>
					</div>
				</div>

				<div className="mt-10 pt-8 border-t border-white/10 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
					<div className="space-y-1.5">
						<h3 className="font-bold text-[#F5F3EE] flex items-center gap-2 uppercase tracking-wider">
							<Shield size={14} className="text-[#2BB673]" aria-hidden="true" />{" "}
							Fontes Auditáveis
						</h3>
						<p className="leading-relaxed">
							Integração direta com IBGE (Censo 2022), Censo SUAS 2024
							(MDS/Sagicad), CNES/SUS, Mapa das OSCs (IPEA) e Decreto Federal nº
							7.053/2009.
						</p>
					</div>
					<div className="space-y-1.5">
						<h3 className="font-bold text-[#F5F3EE] flex items-center gap-2 uppercase tracking-wider">
							<MapPin size={14} className="text-[#E5A93B]" aria-hidden="true" />{" "}
							{AVAILABLE_CITIES.length} Municípios • {TOTAL_UFS_COVERED} UFs
						</h3>
						<p className="leading-relaxed">
							Piloto #1 em Campinas/SP (Censo FEAC 2024) e guia aberto de
							equipamentos públicos (IBGE, SUAS 2024, CNES, IPEA e TSE 2024) em{" "}
							{AVAILABLE_CITIES.length} municípios brasileiros.
						</p>
					</div>
					<div className="space-y-1.5">
						<h3 className="font-bold text-[#F5F3EE] uppercase tracking-wider">
							Soberania & Offline-First
						</h3>
						<p className="leading-relaxed">
							Armazenamento local no aparelho, métricas técnicas agregadas de
							estabilidade (Vercel Analytics) e respeito à LGPD — sem venda de
							dados e sem identificação nominal.
						</p>
					</div>
				</div>

				<div className="mt-10 pt-8 border-t border-white/10 text-center text-xs flex flex-col items-center gap-5">
					<p>
						&copy; {anoAtual} Coletivo A Rua Tem Voz. Tecnologia como
						instrumento de emancipação.
					</p>

					<div className="flex items-center gap-4 bg-[#121722] px-5 py-2.5 rounded-full border border-white/10">
						<NextImage
							src="/daniel_dev.jpg"
							alt=""
							aria-hidden="true"
							width={44}
							height={44}
							className="rounded-full border border-white/20 object-cover object-center"
						/>
						<div className="text-left">
							<p className="text-[#F5F3EE] font-semibold">
								Idealizado e desenvolvido por{" "}
								<a
									href="https://github.com/danielarraesreino"
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex items-center gap-1 text-[#E5A93B] hover:underline"
								>
									Daniel (Japa/Oclinhos)
									<Github size={12} aria-hidden="true" />
								</a>
							</p>
							<p className="text-[#9BA3B0] text-[10px] font-mono uppercase tracking-wider">
								Tecnologia Cívica &amp; Inovação Social
							</p>
						</div>
					</div>

					<p className="text-[#9BA3B0] italic max-w-md">"{CITACAO_OFICIAL}"</p>
				</div>
			</div>
		</footer>
	);
}
