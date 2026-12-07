"use client";

import { CheckCircle2, Globe, ShieldCheck, TrendingUp } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { contarBibliotecaCatalogo } from "@/data/bibliotecaCatalog";
import {
	COBERTURA_ACOLHIMENTO_PCT,
	DEFICIT_ACOLHIMENTO,
	FONTE_CENSO_2024,
	NOTA_VAGAS_ACOLHIMENTO,
	POPULACAO_CENSO_2024,
	VAGAS_ACOLHIMENTO,
} from "@/data/census-reality";
import { AVAILABLE_CITIES, WAVE1_TOTAL_SERVICES } from "@/data/cities";
import FINANCIAL_DATA from "@/data/financial-goals.json";
import { FORMACAO_MODULOS, TOTAL_HORAS_FORMACAO } from "@/data/formacaoCatalog";

export default function ParceirosPage() {
	const bibliotecaCount = contarBibliotecaCatalogo().disponiveis;

	return (
		<main className="min-h-screen bg-black text-white font-sans selection:bg-blue-900 selection:text-white relative overflow-hidden">
			{/* Background Image */}
			<div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
				<Image
					src="/images/sobrio/landing.png"
					alt="Fundo Parceiros - Realismo Sóbrio"
					fill
					priority
					className="object-cover"
					quality={85}
				/>
				<div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/80 to-black" />
			</div>

			<div className="relative z-10 pt-28 pb-20 max-w-7xl mx-auto px-6 space-y-20">
				{/* Nota de Integridade Institucional */}
				<div className="rounded-2xl border border-amber-500/30 bg-amber-950/20 px-5 py-4 text-xs sm:text-sm text-amber-200 flex items-center gap-3">
					<ShieldCheck className="w-5 h-5 text-amber-400 shrink-0" />
					<span>
						<strong>Transparência institucional:</strong> nenhuma prefeitura,
						empresa ou fundação é exibida como patrocinadora ou conveniada sem
						termo formal publicado em{" "}
						<Link href="/transparencia" className="underline font-bold">
							/transparencia
						</Link>
						.
					</span>
				</div>

				{/* Hero Section */}
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
					<div className="space-y-6">
						<div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-300 text-sm font-medium">
							<ShieldCheck size={14} className="text-emerald-500" />
							<span>Editais Públicos (MROSC/PNAB) &amp; Apoio ESG</span>
						</div>
						<h1 className="text-4xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.1]">
							Parcerias baseadas em{" "}
							<span className="text-blue-400">entregas verificáveis.</span>
						</h1>
						<p className="text-lg text-slate-300 leading-relaxed max-w-lg">
							O <strong>Caminhos Brasil</strong> já mantém no ar{" "}
							{WAVE1_TOTAL_SERVICES.toLocaleString("pt-BR")} equipamentos
							públicos mapeados em {AVAILABLE_CITIES.length} cidades, simulador
							72h, {FORMACAO_MODULOS.length} módulos ({TOTAL_HORAS_FORMACAO}h) e{" "}
							{bibliotecaCount} documentos técnicos abertos — tudo com orçamento
							auditável.
						</p>
						<div className="flex flex-col sm:flex-row gap-4 pt-2">
							<Link href="/parcerias#formularios" className="w-full sm:w-auto">
								<button
									type="button"
									className="bg-blue-600 text-white px-8 py-4 rounded-lg font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-900/40 active:scale-95 w-full"
								>
									Enviar Proposta de Parceria
								</button>
							</Link>
							<Link href="/impacto" className="w-full sm:w-auto">
								<button
									type="button"
									className="bg-slate-900 text-white border border-slate-700 px-8 py-4 rounded-lg font-bold hover:bg-slate-800 transition-all active:scale-95 w-full flex items-center justify-center gap-2"
								>
									<TrendingUp size={18} />
									Ver Painel de Dados
								</button>
							</Link>
						</div>
					</div>

					<div className="bg-slate-900/60 rounded-2xl p-8 border border-slate-800 shadow-xl relative overflow-hidden group backdrop-blur-sm">
						<div className="relative z-10 grid grid-cols-2 gap-4">
							<div className="bg-slate-950 p-6 rounded-xl shadow-lg border border-slate-800">
								<TrendingUp className="text-blue-500 mb-3" size={28} />
								<div className="text-3xl font-bold text-white mb-1">ODS 1</div>
								<div className="text-sm text-slate-400 font-medium">
									Proteção Social e Acesso a Direitos
								</div>
							</div>
							<div className="bg-slate-950 p-6 rounded-xl shadow-lg border border-slate-800">
								<Globe className="text-emerald-500 mb-3" size={28} />
								<div className="text-3xl font-bold text-white mb-1">ODS 11</div>
								<div className="text-sm text-slate-400 font-medium">
									Cidades Inclusivas ({AVAILABLE_CITIES.length} Municípios)
								</div>
							</div>
							<div className="col-span-2 bg-gradient-to-br from-slate-900 to-black text-white p-6 rounded-xl shadow-lg border border-slate-800">
								<div className="flex items-center justify-between mb-2">
									<div className="text-sm font-medium text-slate-400">
										Déficit Habitacional (Piloto Campinas/SP)
									</div>
									<span className="text-emerald-400 font-bold">
										{COBERTURA_ACOLHIMENTO_PCT}% de cobertura
									</span>
								</div>
								<div className="text-2xl font-bold text-white">
									{DEFICIT_ACOLHIMENTO} pessoas sem vaga estimada
								</div>
								<div className="text-xs text-slate-400 mt-2 leading-relaxed">
									{POPULACAO_CENSO_2024} pessoas contadas vs.{" "}
									{VAGAS_ACOLHIMENTO} vagas ({NOTA_VAGAS_ACOLHIMENTO})
									<br />
									Fonte: {FONTE_CENSO_2024}.
								</div>
							</div>
						</div>
					</div>
				</div>

				{/* Value Proposition */}
				<section>
					<h2 className="text-3xl font-bold text-white mb-10 text-center">
						Como o Caminhos Brasil trabalha com parceiros
					</h2>
					<div className="grid grid-cols-1 md:grid-cols-3 gap-8">
						{[
							{
								title: "Painéis Públicos com SHA-256",
								desc: "Sem data lake fechado ou promessas exclusivas: todos os pacotes municipais estão publicados em JSON aberto e exportáveis em /transparencia.",
							},
							{
								title: "Educação & Serious Game 72h",
								desc: "Equipes, escolas e universidades já podem usar hoje os 8 módulos de /formacao e o simulador de barreiras reais no navegador.",
							},
							{
								title: "Editais & Convênios Auditáveis",
								desc: "Financiamento via editais públicos (PNAB/MROSC) ou OSC parceira formalizada, sem recebimento em conta pessoal e sem dedução fiscal presumida.",
							},
						].map((feature, i) => (
							<div
								key={feature.title}
								className="p-8 rounded-2xl border border-slate-800 bg-slate-900/40"
							>
								<div className="w-12 h-12 bg-blue-900/30 border border-blue-500/20 text-blue-400 rounded-lg flex items-center justify-center mb-6 font-bold text-xl">
									{i + 1}
								</div>
								<h3 className="text-xl font-bold text-white mb-3">
									{feature.title}
								</h3>
								<p className="text-slate-400 leading-relaxed text-sm">
									{feature.desc}
								</p>
							</div>
						))}
					</div>
				</section>

				{/* Formatos Reais de Colaboração */}
				<section className="bg-gradient-to-br from-slate-900 to-black rounded-[2rem] p-8 lg:p-14 text-white border border-slate-800">
					<div className="max-w-4xl mx-auto text-center">
						<h2 className="text-3xl font-bold mb-4">
							Frentes Abertas para Colaboração
						</h2>
						<p className="text-base text-slate-300 mb-10">
							Nenhuma taxa oculta e nenhum selo comercial vazio. Escolha abaixo
							como sua instituição pode contribuir de forma concreta:
						</p>

						<div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
							<div className="bg-slate-800/50 border border-slate-700 p-8 rounded-2xl flex flex-col justify-between gap-6">
								<div>
									<div className="flex justify-between items-start mb-4 gap-2">
										<h3 className="text-xl font-bold text-white">
											Financiamento da Turma Piloto
										</h3>
										<span className="bg-emerald-900/50 border border-emerald-500/30 text-emerald-300 text-xs font-bold px-2.5 py-1 rounded">
											R${" "}
											{FINANCIAL_DATA.fundraising.target.toLocaleString(
												"pt-BR",
											)}
										</span>
									</div>
									<ul className="space-y-3 text-sm text-slate-300">
										<li className="flex items-start gap-2">
											<CheckCircle2
												size={16}
												className="text-emerald-400 mt-0.5 shrink-0"
											/>
											<span>
												20 bolsas diárias, bônus de formatura, alimentação e
												material didático
											</span>
										</li>
										<li className="flex items-start gap-2">
											<CheckCircle2
												size={16}
												className="text-emerald-400 mt-0.5 shrink-0"
											/>
											<span>
												Orçamento itemizado em /transparencia/projeto-piloto e
												execução via OSC/edital
											</span>
										</li>
									</ul>
								</div>
								<Link
									href="/parcerias#formularios"
									className="block text-center w-full bg-emerald-500 text-black font-bold py-3 rounded-lg hover:bg-emerald-400 transition-colors"
								>
									Registrar Interesse em Edital / Convênio
								</Link>
							</div>

							<div className="bg-slate-800/50 border border-slate-700 p-8 rounded-2xl flex flex-col justify-between gap-6">
								<div>
									<div className="flex justify-between items-start mb-4 gap-2">
										<h3 className="text-xl font-bold text-white">
											Oficinas &amp; Apoio Técnico
										</h3>
										<span className="bg-blue-900/50 border border-blue-500/30 text-blue-300 text-xs font-bold px-2.5 py-1 rounded">
											Sob proposta
										</span>
									</div>
									<ul className="space-y-3 text-sm text-slate-300">
										<li className="flex items-start gap-2">
											<CheckCircle2
												size={16}
												className="text-blue-400 mt-0.5 shrink-0"
											/>
											<span>
												Oficinas presenciais ou online com o Serious Game 72h
											</span>
										</li>
										<li className="flex items-start gap-2">
											<CheckCircle2
												size={16}
												className="text-blue-400 mt-0.5 shrink-0"
											/>
											<span>
												Voluntariado técnico em Direito, Psicologia, Saúde ou
												Tecnologia
											</span>
										</li>
									</ul>
								</div>
								<Link
									href="/parcerias#formularios"
									className="block text-center w-full bg-slate-700 text-white font-bold py-3 rounded-lg hover:bg-slate-600 transition-colors border border-slate-600"
								>
									Enviar Proposta pelo Formulário
								</Link>
							</div>
						</div>
					</div>
				</section>
			</div>
		</main>
	);
}
