"use client";

import { ArrowLeft, BookOpen, FileText, Target, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { AudioReader } from "@/components/ui/AudioReader";
import { EcoButton } from "@/components/ui/EcoButton";
import { contarBibliotecaCatalogo } from "@/data/bibliotecaCatalog";
import {
	CRESCIMENTO_2021_2024_PCT,
	DEFICIT_ACOLHIMENTO,
	NOTA_VAGAS_ACOLHIMENTO,
	POPULACAO_CENSO_2024,
	POPULACAO_CONTAGEM_2021,
} from "@/data/census-reality";
import { AVAILABLE_CITIES, WAVE1_TOTAL_SERVICES } from "@/data/cities";
import { FORMACAO_MODULOS, TOTAL_HORAS_FORMACAO } from "@/data/formacaoCatalog";
import SOURCES_DATA from "@/data/sources.json";
import { PROJECT_AUTHOR, PROJECT_COLLECTIVE } from "@/lib/siteConfig";

export default function SobrePage() {
	const bibliotecaCount = contarBibliotecaCatalogo().disponiveis;

	return (
		<div className="min-h-screen bg-black text-slate-100 font-sans relative overflow-hidden">
			{/* Background Image */}
			<div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
				<Image
					src="/images/sobrio/landing.png"
					alt=""
					aria-hidden="true"
					fill
					priority
					className="object-cover"
					quality={85}
				/>
				<div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/80 to-black" />
			</div>

			<div className="max-w-4xl mx-auto space-y-8 p-6 pt-24 relative z-10">
				<header className="flex items-center gap-4 border-b border-slate-800 pb-6">
					<Link
						href="/"
						className="p-2 hover:bg-slate-900 rounded-full transition-colors group"
						aria-label="Voltar para a página inicial"
					>
						<ArrowLeft
							className="w-6 h-6 text-slate-300 group-hover:text-white"
							aria-hidden="true"
						/>
					</Link>
					<div>
						<h1 className="text-3xl font-black uppercase tracking-tighter text-white">
							Sobre o Projeto
						</h1>
						<div className="flex items-center gap-2">
							<p className="text-slate-400">
								Tecnologia Cívica, Dados Abertos e Direitos Reais
							</p>
							<AudioReader text="Tecnologia Cívica para Direitos Reais. O Caminhos Brasil nasceu em Campinas como piloto número 1 e já reúne guia público com dados abertos de 15 municípios, serious game de 72 horas, Escola Aberta em 8 módulos e Biblioteca Técnica gratuita." />
						</div>
					</div>
				</header>

				<section className="bg-slate-900/50 border border-slate-800 p-8 rounded-2xl space-y-6">
					<h2 className="text-2xl font-bold text-white mb-4">
						Tecnologia Cívica para Direitos Reais
					</h2>
					<div className="prose prose-invert max-w-none text-slate-300 leading-relaxed space-y-6">
						<p>
							O{" "}
							<span className="text-amber-400 font-bold">Caminhos Brasil</span>{" "}
							nasceu no piloto de Campinas/SP e reúne, em uma plataforma aberta
							e gratuita:{" "}
							<strong>
								{WAVE1_TOTAL_SERVICES.toLocaleString("pt-BR")} equipamentos
								públicos em {AVAILABLE_CITIES.length} municípios
							</strong>
							, um simulador de 72 horas baseado em barreiras reais, a Escola
							Aberta ({FORMACAO_MODULOS.length} módulos / {TOTAL_HORAS_FORMACAO}
							h) e a Biblioteca Técnica ({bibliotecaCount} documentos públicos).
						</p>
						<p>
							No Piloto #1 (Campinas/SP), o Censo Pop Rua 2024 (FEAC) registrou
							um salto de{" "}
							<strong>{CRESCIMENTO_2021_2024_PCT}% na população de rua</strong>{" "}
							(de {POPULACAO_CONTAGEM_2021} pessoas contadas pela Prefeitura em
							2021 para {POPULACAO_CENSO_2024} no Censo 2024/FEAC). Ao simular a{" "}
							<strong>"Restrição de Agência"</strong>, o jogador vivencia os
							obstáculos do CadÚnico sem endereço, da{" "}
							<strong>Arquitetura Hostil</strong> e do déficit estimado de{" "}
							{DEFICIT_ACOLHIMENTO} vagas de acolhimento (
							<em>{NOTA_VAGAS_ACOLHIMENTO}</em>).
						</p>
						<p>
							Baseamos nossa denúncia na{" "}
							<strong>Lei Padre Júlio Lancellotti (Lei nº 14.489/2022)</strong>,
							que proíbe materiais e estruturas hostis em espaços livres de uso
							público, e no <strong>Decreto Federal nº 7.053/2009</strong>.
						</p>

						<h3 className="text-xl font-bold text-white mt-8 mb-4">
							Dados Públicos Auditáveis (Proveniência Aberta)
						</h3>
						<p>
							Nossos pacotes territoriais são publicados diretamente em JSON
							aberto no navegador (<code>/data/cities/</code>) com data de
							coleta e <strong>hash SHA-256</strong> de proveniência a partir de
							bases oficiais: <strong>IBGE (Censo 2022)</strong>,{" "}
							<strong>Censo SUAS 2024 (MDS)</strong>, <strong>CNES/SUS</strong>{" "}
							e <strong>Mapa das OSCs (IPEA)</strong>.
						</p>
					</div>
				</section>

				<section className="grid md:grid-cols-2 gap-6">
					<div className="bg-blue-900/20 border border-blue-800/50 p-6 rounded-xl">
						<BookOpen
							className="w-8 h-8 text-blue-400 mb-4"
							aria-hidden="true"
						/>
						<h3 className="font-bold text-xl text-white mb-2">
							Fundamentação Pedagógica
						</h3>
						<p className="text-slate-400 text-sm">
							Inspirado na pedagogia crítica de Paulo Freire e em diretrizes de
							Redução de Danos e SUS/SUAS (Decreto 7.053/2009 e ADPF 976).
						</p>
					</div>
					<div className="bg-purple-900/20 border border-purple-800/50 p-6 rounded-xl">
						<Target
							className="w-8 h-8 text-purple-400 mb-4"
							aria-hidden="true"
						/>
						<h3 className="font-bold text-xl text-white mb-2">
							Autoria &amp; Governança Real
						</h3>
						<p className="text-slate-400 text-sm">
							Idealizado e desenvolvido por <strong>{PROJECT_AUTHOR}</strong>{" "}
							junto ao <strong>{PROJECT_COLLECTIVE}</strong>. Nenhum
							patrocinador ou parceiro institucional é exibido sem instrumento
							publicado em{" "}
							<Link
								href="/transparencia"
								className="text-purple-300 underline hover:text-white"
							>
								/transparencia
							</Link>
							.
						</p>
					</div>
				</section>

				<section className="bg-slate-900/80 border border-yellow-500/30 p-8 rounded-2xl space-y-6 relative overflow-hidden">
					<div className="absolute top-0 right-0 w-64 h-64 bg-yellow-500/5 rounded-full blur-3xl -mr-32 -mt-32"></div>
					<h2 className="text-2xl font-bold text-yellow-400 mb-4 relative z-10">
						Formação Aberta &amp; Base Pedagógica
					</h2>
					<div className="prose prose-invert max-w-none text-slate-300 leading-relaxed space-y-4 relative z-10">
						<p className="italic text-lg">
							"Você sabe o que é o 'corró'. Você sabe onde o frio dói mais. Essa
							vivência gera conhecimento territorial e qualificação técnica em
							Redução de Danos e cidadania."
						</p>
						<p className="text-xs text-slate-400">
							Os 8 módulos ({TOTAL_HORAS_FORMACAO}h) já estão disponíveis online
							e gratuitos em <code>/formacao</code>. Abaixo também permanece o
							texto histórico-base de 2023; o orçamento atualizado da turma
							presencial vigente (R$ 15.970,00) está em{" "}
							<Link
								href="/transparencia/projeto-piloto"
								className="text-yellow-300 underline"
							>
								/transparencia/projeto-piloto
							</Link>
							.
						</p>
					</div>
					<div className="pt-2 flex flex-wrap gap-3 relative z-10">
						<Link href="/formacao">
							<EcoButton
								variant="primary"
								size="lg"
								className="w-full sm:w-auto gap-3 font-bold bg-yellow-500 text-black hover:bg-yellow-400 border-yellow-400"
							>
								<BookOpen className="w-5 h-5" aria-hidden="true" />
								Acessar Escola Aberta ({FORMACAO_MODULOS.length} módulos)
							</EcoButton>
						</Link>
						<EcoButton
							variant="ghost"
							size="lg"
							className="w-full sm:w-auto gap-3 font-bold border border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800"
							onClick={() =>
								window.open(
									"/downloads/projeto-pedagogico-completo.docx",
									"_blank",
								)
							}
						>
							<FileText className="w-5 h-5" aria-hidden="true" />
							Documento Histórico-Base 2023 (.DOCX)
						</EcoButton>
					</div>
				</section>

				{/* Fontes e Canais Section */}
				<section className="space-y-6 pt-8 border-t border-slate-800">
					<h2 className="text-2xl font-bold text-white flex items-center gap-2">
						<BookOpen className="w-6 h-6 text-blue-400" />
						Fontes & Referências Externas
					</h2>
					<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
						<div className="bg-slate-900/40 p-6 rounded-xl border border-slate-800">
							<h3 className="text-emerald-400 font-bold mb-4 flex items-center gap-2">
								<FileText size={18} /> Manuais Técnicos
							</h3>
							<ul className="space-y-3">
								{SOURCES_DATA.manuals.map(
									(
										item: { url: string; title: string; source: string },
										_idx: number,
									) => (
										<li key={item.url}>
											<Link
												href={item.url}
												target="_blank"
												className="block text-sm text-slate-300 hover:text-emerald-300 hover:underline"
											>
												{item.title}
											</Link>
											<span className="text-xs text-slate-400 block mt-1">
												{item.source}
											</span>
										</li>
									),
								)}
							</ul>
						</div>

						<div className="bg-slate-900/40 p-6 rounded-xl border border-slate-800">
							<h3 className="text-blue-400 font-bold mb-4 flex items-center gap-2">
								<Target size={18} /> Reportagens
							</h3>
							<ul className="space-y-3">
								{SOURCES_DATA.news_reports.map(
									(
										item: { url: string; title: string; source: string },
										_idx: number,
									) => (
										<li key={item.url}>
											<Link
												href={item.url}
												target="_blank"
												className="block text-sm text-slate-300 hover:text-blue-300 hover:underline"
											>
												{item.title}
											</Link>
											<span className="text-xs text-slate-400 block mt-1">
												{item.source}
											</span>
										</li>
									),
								)}
							</ul>
						</div>

						<div className="bg-slate-900/40 p-6 rounded-xl border border-slate-800">
							<h3 className="text-purple-400 font-bold mb-4 flex items-center gap-2">
								<Users size={18} /> Multimídia & Podcasts (Externos)
							</h3>
							<ul className="space-y-3">
								{SOURCES_DATA.multimedia.map(
									(
										item: { url: string; title: string; type: string },
										_idx: number,
									) => (
										<li key={item.url}>
											<Link
												href={item.url}
												target="_blank"
												className="block text-sm text-slate-300 hover:text-purple-300 hover:underline"
											>
												{item.title}
											</Link>
											<span className="text-xs text-slate-400 block mt-1">
												{item.type}
											</span>
										</li>
									),
								)}
							</ul>
						</div>
					</div>
				</section>
			</div>
		</div>
	);
}
