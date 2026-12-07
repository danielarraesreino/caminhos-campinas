"use client";

import {
	ArrowRight,
	BarChart3,
	BookOpen,
	Compass,
	Gamepad2,
	GraduationCap,
	MapPin,
	MessageSquarePlus,
	ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CitySelector } from "@/components/ui/CitySelector";
import { useServices } from "@/contexts/ServicesContext";
import {
	CENSUS_REALITY,
	NOTA_VAGAS_ACOLHIMENTO,
	POPULACAO_CENSO_2024,
	VAGAS_ACOLHIMENTO,
} from "@/data/census-reality";
import {
	DEFAULT_CITY_IBGE,
	TOTAL_UFS_COVERED,
	WAVE1_TOTAL_SERVICES,
} from "@/data/cities";
import { STORY_ARCS } from "@/data/story-arcs";

export function LandingPage() {
	const [selectedArc, setSelectedArc] = useState<string | null>(null);
	const { activeCity, activeCitySummary, availableCities } = useServices();

	const isCampinas = activeCity.codigo_ibge === DEFAULT_CITY_IBGE;
	const counts = activeCitySummary.counts;
	const suasTotal =
		(counts.centro_pop ?? 0) +
		(counts.cras ?? 0) +
		(counts.creas ?? 0) +
		(counts.acolhimento ?? 0);

	const playHref = selectedArc ? `/jogar?arc=${selectedArc}` : "/jogar";
	const survivalPlayHref = selectedArc
		? `/jogar?mode=survival&arc=${selectedArc}`
		: "/jogar?mode=survival";

	return (
		<div className="min-h-screen bg-[#0B0E14] text-[#F5F3EE] pt-16">
			{/* Subtle top cartographic grid backdrop */}
			<div
				aria-hidden="true"
				className="pointer-events-none fixed inset-0 z-0 opacity-[0.04]"
				style={{
					backgroundImage:
						"linear-gradient(to right, #F5F3EE 1px, transparent 1px), linear-gradient(to bottom, #F5F3EE 1px, transparent 1px)",
					backgroundSize: "48px 48px",
				}}
			/>

			{/* 1. HERO + PAINEL TERRITORIAL INTERATIVO */}
			<header className="relative z-10 border-b border-white/10">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
					<div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
						{/* Coluna Editorial */}
						<div className="lg:col-span-7 space-y-6">
							<div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#121722] border border-white/10 text-[11px] font-mono uppercase tracking-[0.18em] text-[#E5A93B]">
								<span className="w-2 h-2 rounded-full bg-[#2BB673]" />
								{availableCities.length} municípios • {TOTAL_UFS_COVERED} UFs •
								Piloto #1: Campinas/SP
							</div>

							<h1
								className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.05] text-[#F5F3EE]"
								style={{ fontFamily: "var(--font-display), sans-serif" }}
							>
								A rua tem mapa.{" "}
								<span className="text-[#E5A93B]">
									A invisibilidade não é acidente.
								</span>
							</h1>

							<p className="text-base sm:text-lg text-[#9BA3B0] max-w-2xl leading-relaxed">
								Endereços reais por necessidade imediata (comer, dormir, saúde,
								documentos, banho e trabalho) com rede SUAS/SUS, dados públicos
								e simulação de 72 horas.
							</p>

							<div className="flex flex-wrap items-center gap-3 pt-2">
								<Link
									href={playHref}
									className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#E5A93B] hover:bg-[#eab855] text-[#0B0E14] font-bold px-6 py-3.5 text-sm transition-colors shadow-[0_0_28px_rgba(229,169,59,0.22)]"
								>
									<Gamepad2 className="w-4 h-4" aria-hidden="true" />
									Jogar 72h Agora
								</Link>
								<Link
									href={`/recursos?cidade=${activeCity.codigo_ibge}`}
									className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#121722] hover:bg-[#19202e] border border-white/15 hover:border-[#2BB673]/60 text-[#F5F3EE] font-semibold px-5 py-3.5 text-sm transition-colors"
								>
									<MapPin
										className="w-4 h-4 text-[#2BB673]"
										aria-hidden="true"
									/>
									Ver Guia de {activeCity.nome}
									<ArrowRight className="w-4 h-4 opacity-70" />
								</Link>
							</div>

							<div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-[#9BA3B0]">
								<span className="inline-flex items-center gap-1.5">
									<ShieldCheck className="w-3.5 h-3.5 text-[#2BB673]" />
									Sem cadastro obrigatório • LGPD
								</span>
								<span className="inline-flex items-center gap-1.5 font-mono">
									<Compass className="w-3.5 h-3.5 text-[#E5A93B]" />
									Funciona offline no guia de rua
								</span>
							</div>
						</div>

						{/* Coluna Painel Territorial ao Vivo */}
						<div className="lg:col-span-5">
							<div className="rounded-3xl bg-[#121722] border border-white/12 p-5 sm:p-6 shadow-2xl space-y-5">
								<CitySelector variant="card" />

								<div className="grid grid-cols-2 gap-3">
									<div className="rounded-2xl bg-[#0B0E14] border border-white/8 p-3.5">
										<p className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
											Centros POP
										</p>
										<p className="text-2xl font-extrabold text-[#E5A93B] mt-1">
											{counts.centro_pop ?? 0}
										</p>
									</div>
									<div className="rounded-2xl bg-[#0B0E14] border border-white/8 p-3.5">
										<p className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
											Rede SUAS Total
										</p>
										<p className="text-2xl font-extrabold text-[#F5F3EE] mt-1">
											{suasTotal}
										</p>
									</div>
									<div className="rounded-2xl bg-[#0B0E14] border border-white/8 p-3.5">
										<p className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
											Saúde SUS (CAPS/UBS/UPA)
										</p>
										<p className="text-2xl font-extrabold text-[#2BB673] mt-1">
											{counts.cnes_total}
										</p>
									</div>
									<div className="rounded-2xl bg-[#0B0E14] border border-white/8 p-3.5">
										<p className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
											OSCs (IPEA)
										</p>
										<p className="text-2xl font-extrabold text-sky-400 mt-1">
											{counts.oscs_ipea.toLocaleString("pt-BR")}
										</p>
									</div>
								</div>

								<div className="rounded-2xl bg-[#0B0E14] border border-white/8 px-4 py-3 text-xs space-y-1">
									<div className="flex items-center justify-between text-[#9BA3B0]">
										<span>População IBGE 2022</span>
										<strong className="font-mono text-[#F5F3EE]">
											{activeCitySummary.population_general_2022?.toLocaleString(
												"pt-BR",
											) ?? "—"}
										</strong>
									</div>
									<div className="flex items-center justify-between text-[#9BA3B0]">
										<span>
											{isCampinas
												? "Censo Pop Rua FEAC 2024"
												: "Censo Pop Rua Local"}
										</span>
										<strong className="font-mono text-[#E5A93B]">
											{isCampinas
												? `${POPULACAO_CENSO_2024} pessoas (${VAGAS_ACOLHIMENTO} vagas*)`
												: "Em mapeamento"}
										</strong>
									</div>
									{isCampinas && (
										<p className="text-[10px] text-[#9BA3B0]/80 pt-1">
											*{NOTA_VAGAS_ACOLHIMENTO}
										</p>
									)}
								</div>

								<div className="flex flex-wrap gap-1.5 pt-1">
									{[
										{ id: "alimentacao", label: "Comer" },
										{ id: "acolhimento", label: "Dormir" },
										{ id: "saude", label: "Saúde" },
										{ id: "documentos", label: "Documentos" },
										{ id: "trabalho_renda", label: "Trabalho" },
									].map((shortcut) => (
										<Link
											key={shortcut.id}
											href={`/recursos?cidade=${activeCity.codigo_ibge}&need=${shortcut.id}`}
											className="px-2.5 py-1.5 rounded-lg bg-[#0B0E14] hover:bg-[#19202e] border border-white/10 hover:border-[#2BB673]/50 text-[11px] font-semibold text-[#F5F3EE] transition-colors"
										>
											{shortcut.label}
										</Link>
									))}
								</div>

								<div className="flex items-center justify-between gap-3 pt-1">
									<Link
										href={`/municipios/${activeCity.slug}`}
										className="text-xs font-semibold text-[#2BB673] hover:underline inline-flex items-center gap-1"
									>
										Oferta de {activeCity.nome}
									</Link>
									<div className="flex items-center gap-3">
										<Link
											href="/municipios"
											className="text-xs font-semibold text-[#9BA3B0] hover:text-[#F5F3EE]"
										>
											Ver {availableCities.length} cidades
										</Link>
										<Link
											href="/impacto"
											className="text-xs font-semibold text-[#E5A93B] hover:underline inline-flex items-center gap-1"
										>
											Painel <ArrowRight className="w-3.5 h-3.5" />
										</Link>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</header>

			{/* 2. ESCOLHA COMO COMEÇAR + ARCOS REAIS */}
			<section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
				<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
					<div className="rounded-3xl bg-[#121722] border border-[#2BB673]/30 p-7 flex flex-col justify-between gap-6">
						<div className="space-y-3">
							<span className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-[#2BB673]">
								<MapPin className="w-3.5 h-3.5" /> Utilidade Direta
								Offline-First
							</span>
							<h2
								className="text-2xl font-bold text-[#F5F3EE]"
								style={{ fontFamily: "var(--font-display), sans-serif" }}
							>
								Preciso de apoio na rua agora
							</h2>
							<p className="text-sm text-[#9BA3B0] leading-relaxed">
								Acesse endereços verificados de atendimento em{" "}
								<strong className="text-[#F5F3EE]">{activeCity.nome}</strong> ou
								entre direto no modo sobrevivência com mapa territorial e rotas.
							</p>
						</div>
						<div className="flex flex-wrap gap-3">
							<Link
								href="/recursos"
								className="inline-flex items-center gap-2 rounded-xl bg-[#2BB673] hover:bg-[#32c980] text-[#0B0E14] font-bold px-4 py-2.5 text-xs transition-colors"
							>
								Abrir Guia de Rua
							</Link>
							<Link
								href={survivalPlayHref}
								className="inline-flex items-center gap-2 rounded-xl bg-[#0B0E14] border border-white/15 hover:border-[#E5A93B]/60 text-[#F5F3EE] font-semibold px-4 py-2.5 text-xs transition-colors"
							>
								Modo Sobrevivência (Jogo)
							</Link>
						</div>
					</div>

					<div className="rounded-3xl bg-[#121722] border border-[#E5A93B]/30 p-7 flex flex-col justify-between gap-6">
						<div className="space-y-3">
							<span className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-[#E5A93B]">
								<BarChart3 className="w-3.5 h-3.5" /> Simulação & Auditoria
								Social
							</span>
							<h2
								className="text-2xl font-bold text-[#F5F3EE]"
								style={{ fontFamily: "var(--font-display), sans-serif" }}
							>
								Quero simular 72 horas e auditar a rede
							</h2>
							<p className="text-sm text-[#9BA3B0] leading-relaxed">
								Com narração completa em português e micro-vídeos no trajeto,
								cada barreira encontrada vira registro anônimo (ODS 1, 3 e 11)
								para confrontar o déficit oficial.
							</p>
						</div>
						<div className="flex flex-wrap items-center gap-3">
							<Link
								href={playHref}
								className="inline-flex items-center gap-2 rounded-xl bg-[#E5A93B] hover:bg-[#eab855] text-[#0B0E14] font-bold px-4 py-2.5 text-xs transition-colors"
							>
								Iniciar Simulação 72h <ArrowRight className="w-3.5 h-3.5" />
							</Link>
							<span className="text-xs text-[#9BA3B0]">
								{selectedArc
									? `Arco: ${STORY_ARCS[selectedArc.toUpperCase().replace(/-/g, "_")]?.name || selectedArc}`
									: "Arco automático ou escolha abaixo"}
							</span>
						</div>
					</div>
				</div>

				{/* Seleção opcional de Arco Narrativo */}
				<div className="space-y-4">
					<div className="flex flex-wrap items-end justify-between gap-3">
						<div>
							<h2
								className="text-xl sm:text-2xl font-bold text-[#F5F3EE]"
								style={{ fontFamily: "var(--font-display), sans-serif" }}
							>
								Jornadas baseadas em barreiras reais
							</h2>
							<p className="text-xs sm:text-sm text-[#9BA3B0]">
								Escolha um recorte temático para iniciar o jogo ou deixe o
								roteiro sortear dinamicamente (
								{CENSUS_REALITY.populationContrast.official} vidas mapeadas no
								piloto).
							</p>
						</div>
						{selectedArc && (
							<button
								type="button"
								onClick={() => setSelectedArc(null)}
								className="text-xs font-mono text-[#E5A93B] hover:underline"
							>
								Limpar seleção
							</button>
						)}
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
						{Object.values(STORY_ARCS)
							.slice(0, 6)
							.map((arc) => {
								const isSelected = selectedArc === arc.id;
								return (
									<button
										key={arc.id}
										type="button"
										onClick={() => setSelectedArc(isSelected ? null : arc.id)}
										className={`p-5 rounded-2xl border text-left transition-all flex flex-col justify-between gap-3 ${
											isSelected
												? "bg-[#E5A93B]/10 border-[#E5A93B]"
												: "bg-[#121722] border-white/10 hover:border-white/25"
										}`}
									>
										<div className="space-y-2">
											<div className="flex items-start justify-between gap-2">
												<h3
													className={`text-base font-bold ${isSelected ? "text-[#E5A93B]" : "text-[#F5F3EE]"}`}
												>
													{arc.name}
												</h3>
												{isSelected && (
													<span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#E5A93B] text-[#0B0E14] font-bold">
														Selecionado
													</span>
												)}
											</div>
											<p className="text-xs text-[#9BA3B0] leading-relaxed line-clamp-2">
												{arc.description}
											</p>
										</div>
										<div className="flex flex-wrap gap-1.5">
											{arc.ods.map((ods) => (
												<span
													key={ods}
													className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0B0E14] text-[#9BA3B0] border border-white/10"
												>
													{ods}
												</span>
											))}
										</div>
									</button>
								);
							})}
					</div>
				</div>
			</section>

			{/* 3. OS 4 PILARES DO ECOSSISTEMA */}
			<section className="relative z-10 border-t border-white/10 bg-[#121722]/40 py-14">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
					<div className="max-w-2xl space-y-2">
						<span className="text-xs font-mono uppercase tracking-[0.2em] text-[#E5A93B]">
							Ecossistema Unificado
						</span>
						<h2
							className="text-2xl sm:text-3xl font-bold text-[#F5F3EE]"
							style={{ fontFamily: "var(--font-display), sans-serif" }}
						>
							Quatro frentes na mesma plataforma aberta
						</h2>
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
						<Link
							href="/recursos"
							className="group p-6 rounded-2xl bg-[#0B0E14] border border-white/10 hover:border-[#2BB673]/60 transition-colors flex flex-col justify-between gap-6"
						>
							<div className="space-y-3">
								<MapPin className="w-6 h-6 text-[#2BB673]" />
								<h3 className="text-lg font-bold text-[#F5F3EE]">
									Guia Territorial
								</h3>
								<p className="text-xs text-[#9BA3B0] leading-relaxed">
									{WAVE1_TOTAL_SERVICES.toLocaleString("pt-BR")} equipamentos
									públicos georreferenciados (IBGE, SUAS 2024, CNES, IPEA e TSE
									2024) em {availableCities.length} municípios (
									{TOTAL_UFS_COVERED} UFs).
								</p>
							</div>
							<span className="text-xs font-semibold text-[#2BB673] inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
								Explorar guia <ArrowRight className="w-3.5 h-3.5" />
							</span>
						</Link>

						<Link
							href="/formacao"
							className="group p-6 rounded-2xl bg-[#0B0E14] border border-white/10 hover:border-[#E5A93B]/60 transition-colors flex flex-col justify-between gap-6"
						>
							<div className="space-y-3">
								<GraduationCap className="w-6 h-6 text-[#E5A93B]" />
								<h3 className="text-lg font-bold text-[#F5F3EE]">
									Escola Aberta
								</h3>
								<p className="text-xs text-[#9BA3B0] leading-relaxed">
									8 módulos gratuitos com áudio-guia, flashcards, quiz, redução
									de danos e declaração verificável de participação.
								</p>
							</div>
							<span className="text-xs font-semibold text-[#E5A93B] inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
								Acessar módulos <ArrowRight className="w-3.5 h-3.5" />
							</span>
						</Link>

						<Link
							href="/impacto"
							className="group p-6 rounded-2xl bg-[#0B0E14] border border-white/10 hover:border-sky-400/60 transition-colors flex flex-col justify-between gap-6"
						>
							<div className="space-y-3">
								<BarChart3 className="w-6 h-6 text-sky-400" />
								<h3 className="text-lg font-bold text-[#F5F3EE]">
									Dados & Impacto
								</h3>
								<p className="text-xs text-[#9BA3B0] leading-relaxed">
									Painel com proveniência SHA-256 verificável e monitoramento de
									metas ODS para controle social e editais públicos.
								</p>
							</div>
							<span className="text-xs font-semibold text-sky-400 inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
								Ver painel <ArrowRight className="w-3.5 h-3.5" />
							</span>
						</Link>

						<Link
							href="/biblioteca"
							className="group p-6 rounded-2xl bg-[#0B0E14] border border-white/10 hover:border-white/30 transition-colors flex flex-col justify-between gap-6"
						>
							<div className="space-y-3">
								<BookOpen className="w-6 h-6 text-[#F5F3EE]" />
								<h3 className="text-lg font-bold text-[#F5F3EE]">
									Biblioteca & Voz
								</h3>
								<p className="text-xs text-[#9BA3B0] leading-relaxed">
									Acervo técnico aberto (Decreto 7.053, ADPF 976, RAPS e Redução
									de Danos) e narrativas diretas do Jornal da Rua.
								</p>
							</div>
							<span className="text-xs font-semibold text-[#F5F3EE] inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
								Abrir acervo <ArrowRight className="w-3.5 h-3.5" />
							</span>
						</Link>
					</div>
				</div>
			</section>

			{/* 4. COLABORAÇÃO SÓBRIA */}
			<section className="relative z-10 border-t border-white/10 py-14">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="rounded-3xl bg-[#121722] border border-white/12 p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
						<div className="space-y-2 max-w-2xl">
							<span className="text-xs font-mono uppercase tracking-[0.2em] text-[#E5A93B]">
								Cartografia Participativa
							</span>
							<h2
								className="text-2xl sm:text-3xl font-bold text-[#F5F3EE]"
								style={{ fontFamily: "var(--font-display), sans-serif" }}
							>
								Falta algum ponto na sua cidade ou horário mudou?
							</h2>
							<p className="text-sm text-[#9BA3B0] leading-relaxed">
								Envie correções de endereços, relatos de barreiras ou sugestões
								de novos dilemas — sua voz ajuda a manter o guia confiável em
								cada território.
							</p>
						</div>
						<div className="flex flex-wrap gap-3 shrink-0">
							<Link
								href="/sugerir"
								className="inline-flex items-center gap-2 rounded-xl bg-[#E5A93B] hover:bg-[#eab855] text-[#0B0E14] font-bold px-5 py-3 text-sm transition-colors"
							>
								<MessageSquarePlus className="w-4 h-4" />
								Enviar Relato / Sugestão
							</Link>
						</div>
					</div>
				</div>
			</section>
		</div>
	);
}
