"use client";

import {
	Award,
	BookOpen,
	CheckCircle2,
	Clock,
	Gamepad2,
	Library,
	PlayCircle,
	ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DeclaracaoModal } from "@/components/formacao/DeclaracaoModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FORMACAO_MODULOS, TOTAL_HORAS_FORMACAO } from "@/data/formacaoCatalog";
import {
	calculateCompletedHours,
	EMPTY_PROGRESS,
	type FormacaoProgress,
	loadFormacaoProgress,
} from "@/lib/formacaoProgress";

export function FormacaoOverviewClient() {
	const [progress, setProgress] = useState<FormacaoProgress>(EMPTY_PROGRESS);
	const [modalOpen, setModalOpen] = useState(false);

	useEffect(() => {
		setProgress(loadFormacaoProgress());
	}, []);

	const completedSet = new Set(progress.completedModules);
	const completedCount = completedSet.size;
	const completedHours = calculateCompletedHours(progress.completedModules);
	const pct = Math.round((completedCount / FORMACAO_MODULOS.length) * 100);

	return (
		<div className="space-y-12">
			{/* Hero & Barra de Progresso */}
			<section className="bg-slate-900/70 border border-slate-800 rounded-3xl p-6 sm:p-10 space-y-6">
				<div className="flex flex-wrap items-center justify-between gap-4">
					<div className="space-y-2 max-w-3xl">
						<div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-xs font-mono uppercase tracking-wider">
							<ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
							Escola Aberta • 100% Gratuita • Nacional
						</div>
						<h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
							Formação de Educadores Sociais e Redutores de Danos
						</h1>
						<p className="text-slate-300 text-base sm:text-lg leading-relaxed">
							Trilha aberta de {TOTAL_HORAS_FORMACAO} horas em{" "}
							{FORMACAO_MODULOS.length} módulos baseados em dados oficiais (MDS,
							IPEA, IBGE, MS, LENAD/OPAS), legislação federal e prática
							integrada ao Serious Game.
						</p>
					</div>

					<div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 min-w-[240px] space-y-3">
						<div className="flex items-center justify-between text-xs text-slate-400 uppercase font-mono">
							<span>Seu progresso local</span>
							<span className="text-emerald-400 font-bold">{pct}%</span>
						</div>
						<div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
							<div
								className="h-full bg-emerald-500 transition-all duration-300"
								style={{ width: `${pct}%` }}
							/>
						</div>
						<p className="text-xs text-slate-300">
							<strong>{completedCount}</strong> de {FORMACAO_MODULOS.length}{" "}
							módulos ({completedHours}h / {TOTAL_HORAS_FORMACAO}h)
						</p>
						<Button
							type="button"
							onClick={() => setModalOpen(true)}
							className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs uppercase tracking-wider gap-2"
						>
							<Award className="w-4 h-4" aria-hidden="true" />
							Emitir Declaração Gratuita
						</Button>
					</div>
				</div>

				<div className="flex flex-wrap gap-3 pt-2 border-t border-slate-800/80">
					<Link href="/biblioteca">
						<Button
							variant="outline"
							className="border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800 gap-2 text-xs font-bold uppercase tracking-wider"
						>
							<Library
								className="w-4 h-4 text-emerald-400"
								aria-hidden="true"
							/>
							Abrir Biblioteca Técnica Pública
						</Button>
					</Link>
					<Link href="/jogar">
						<Button
							variant="outline"
							className="border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800 gap-2 text-xs font-bold uppercase tracking-wider"
						>
							<Gamepad2
								className="w-4 h-4 text-yellow-400"
								aria-hidden="true"
							/>
							Praticar no Serious Game
						</Button>
					</Link>
					<Link href="/curso">
						<Button
							variant="outline"
							className="border-slate-700 bg-slate-950 text-slate-200 hover:bg-slate-800 gap-2 text-xs font-bold uppercase tracking-wider"
						>
							Pré-Inscrição Turma Piloto Presencial
						</Button>
					</Link>
				</div>
			</section>

			{/* Lista dos 8 módulos */}
			<section aria-labelledby="grade-titulo" className="space-y-6">
				<div className="flex flex-wrap items-baseline justify-between gap-2">
					<h2
						id="grade-titulo"
						className="text-2xl font-black uppercase tracking-tight text-white"
					>
						Grade Curricular ({FORMACAO_MODULOS.length} Módulos)
					</h2>
					<span className="text-xs font-mono text-slate-400">
						Guia com áudio • Flashcards • Quiz • Missão no Jogo
					</span>
				</div>

				<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
					{FORMACAO_MODULOS.map((modulo) => {
						const concluido = completedSet.has(modulo.id);
						const scoreRec = progress.quizScores[modulo.id];

						return (
							<article
								key={modulo.id}
								className={`flex flex-col justify-between rounded-2xl border p-6 transition-colors ${
									concluido
										? "bg-emerald-950/20 border-emerald-700/40"
										: "bg-slate-900/60 border-slate-800 hover:border-slate-700"
								}`}
							>
								<div className="space-y-3">
									<div className="flex items-center justify-between gap-2">
										<Badge
											variant="outline"
											className="border-slate-700 text-slate-300 font-mono text-[11px]"
										>
											Módulo {modulo.numero} • {modulo.eixo}
										</Badge>
										<div className="flex items-center gap-2 text-xs text-slate-400">
											<Clock className="w-3.5 h-3.5" aria-hidden="true" />
											<span>{modulo.cargaHorariaHoras}h</span>
											{concluido && (
												<span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
													<CheckCircle2
														className="w-4 h-4"
														aria-hidden="true"
													/>
													Concluído
												</span>
											)}
										</div>
									</div>

									<h3 className="text-xl font-bold text-white leading-snug">
										{modulo.titulo}
									</h3>
									<p className="text-sm text-slate-400 leading-relaxed">
										{modulo.resumo}
									</p>
								</div>

								<div className="pt-5 mt-5 border-t border-slate-800/80 flex items-center justify-between gap-3">
									<span className="text-xs text-slate-400 font-mono">
										{scoreRec
											? `Último quiz: ${scoreRec.score}/${scoreRec.total}`
											: `${modulo.quiz.length} questões • ${modulo.flashcards.length} cards`}
									</span>
									<Link href={`/formacao/${modulo.slug}`}>
										<Button className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider gap-2">
											{concluido ? (
												<>
													<BookOpen className="w-4 h-4" aria-hidden="true" />
													Revisar Módulo
												</>
											) : (
												<>
													<PlayCircle className="w-4 h-4" aria-hidden="true" />
													Estudar Módulo
												</>
											)}
										</Button>
									</Link>
								</div>
							</article>
						);
					})}
				</div>
			</section>

			<DeclaracaoModal
				open={modalOpen}
				onOpenChange={setModalOpen}
				completedModuleIds={progress.completedModules}
			/>
		</div>
	);
}
