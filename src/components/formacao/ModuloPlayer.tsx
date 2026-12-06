"use client";

import {
	ArrowLeft,
	ArrowRight,
	Award,
	BookOpen,
	CheckCircle2,
	ExternalLink,
	FileText,
	Gamepad2,
	Headphones,
	HelpCircle,
	Image as ImageIcon,
	Layers,
	RotateCcw,
	Sparkles,
	Video,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { DeclaracaoModal } from "@/components/formacao/DeclaracaoModal";
import { AudioReader } from "@/components/ui/AudioReader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FORMACAO_MODULOS, type FormacaoModulo } from "@/data/formacaoCatalog";
import { resolveFormacaoMediaUrl } from "@/lib/formacaoMediaUrl";
import {
	EMPTY_PROGRESS,
	type FormacaoProgress,
	loadFormacaoProgress,
	saveModuleQuizResult,
} from "@/lib/formacaoProgress";

interface ModuloPlayerProps {
	modulo: FormacaoModulo;
}

export function ModuloPlayer({ modulo }: ModuloPlayerProps) {
	const [progress, setProgress] = useState<FormacaoProgress>(EMPTY_PROGRESS);
	const [cardIndex, setCardIndex] = useState(0);
	const [cardFlipped, setCardFlipped] = useState(false);
	const [selectedAnswers, setSelectedAnswers] = useState<
		Record<string, number>
	>({});
	const [quizSubmitted, setQuizSubmitted] = useState(false);
	const [declaracaoOpen, setDeclaracaoOpen] = useState(false);

	useEffect(() => {
		setProgress(loadFormacaoProgress());
	}, []);

	const isCompleted = progress.completedModules.includes(modulo.id);
	const audioText = `${modulo.titulo}. ${modulo.resumo} ${modulo.secoesGuia
		.map((s) => `${s.titulo}. ${s.corpo}`)
		.join(" ")}`;

	const activeCard = modulo.flashcards[cardIndex];
	const allAnswered = modulo.quiz.every(
		(q) => typeof selectedAnswers[q.id] === "number",
	);

	const score = modulo.quiz.reduce(
		(acc, q) => (selectedAnswers[q.id] === q.corretaIndex ? acc + 1 : acc),
		0,
	);
	const minPass = Math.ceil((modulo.quiz.length * 2) / 3);

	const handleSubmitQuiz = () => {
		if (!allAnswered) return;
		const updated = saveModuleQuizResult(modulo.id, score, modulo.quiz.length);
		setProgress(updated);
		setQuizSubmitted(true);
	};

	const handleResetQuiz = () => {
		setSelectedAnswers({});
		setQuizSubmitted(false);
	};

	const currentIndex = FORMACAO_MODULOS.findIndex((m) => m.id === modulo.id);
	const prevModulo =
		currentIndex > 0 ? FORMACAO_MODULOS[currentIndex - 1] : null;
	const nextModulo =
		currentIndex >= 0 && currentIndex < FORMACAO_MODULOS.length - 1
			? FORMACAO_MODULOS[currentIndex + 1]
			: null;

	const audioUrl = resolveFormacaoMediaUrl(modulo.midias.audioUrl);
	const videoUrl = resolveFormacaoMediaUrl(modulo.midias.videoUrl);
	const slidesUrl = resolveFormacaoMediaUrl(modulo.midias.slidesUrl);
	const infograficoUrl = resolveFormacaoMediaUrl(modulo.midias.infograficoUrl);
	const mapaMentalUrl = resolveFormacaoMediaUrl(modulo.midias.mapaMentalUrl);

	const hasAnyMedia =
		modulo.midias.statusMidia === "disponivel" &&
		Boolean(
			audioUrl || videoUrl || slidesUrl || infograficoUrl || mapaMentalUrl,
		);

	return (
		<div className="space-y-8">
			{/* Breadcrumb & Header */}
			<div className="space-y-4 border-b border-slate-800 pb-6">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<Link
						href="/formacao"
						className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
					>
						<ArrowLeft className="w-4 h-4" aria-hidden="true" />
						Voltar para a Escola Aberta
					</Link>

					<div className="flex items-center gap-2">
						{isCompleted && (
							<Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 gap-1">
								<CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
								Concluído
							</Badge>
						)}
						<Button
							type="button"
							size="sm"
							onClick={() => setDeclaracaoOpen(true)}
							className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs gap-1.5"
						>
							<Award className="w-3.5 h-3.5" aria-hidden="true" />
							Declaração
						</Button>
					</div>
				</div>

				<div className="space-y-2">
					<div className="flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider text-yellow-400">
						<span>
							Módulo {modulo.numero} de {FORMACAO_MODULOS.length}
						</span>
						<span>•</span>
						<span>{modulo.eixo}</span>
						<span>•</span>
						<span>{modulo.cargaHorariaHoras}h</span>
					</div>
					<h1 className="text-3xl sm:text-4xl font-black text-white leading-tight">
						{modulo.titulo}
					</h1>
					<p className="text-slate-300 text-base leading-relaxed">
						{modulo.subtitulo}
					</p>
				</div>

				<div className="flex flex-wrap items-center gap-3 pt-1">
					<AudioReader text={audioText} />
					<Link href="/biblioteca">
						<Button
							type="button"
							variant="outline"
							size="sm"
							className="border-slate-700 text-slate-300 hover:bg-slate-800 text-xs"
						>
							Consultar Biblioteca Técnica
						</Button>
					</Link>
				</div>
			</div>

			{/* Abas do Player Multi-Formato */}
			<Tabs defaultValue="guia" className="space-y-6">
				<TabsList className="flex flex-wrap h-auto gap-1 bg-slate-900 border border-slate-800 p-1.5 rounded-2xl">
					<TabsTrigger
						value="guia"
						className="gap-1.5 text-xs font-bold data-[state=active]:bg-blue-600 data-[state=active]:text-white text-slate-300 rounded-xl px-3 py-2"
					>
						<BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
						Guia de Leitura
					</TabsTrigger>
					<TabsTrigger
						value="midias"
						className="gap-1.5 text-xs font-bold data-[state=active]:bg-blue-600 data-[state=active]:text-white text-slate-300 rounded-xl px-3 py-2"
					>
						<Video className="w-3.5 h-3.5" aria-hidden="true" />
						Áudio &amp; Vídeo
					</TabsTrigger>
					<TabsTrigger
						value="flashcards"
						className="gap-1.5 text-xs font-bold data-[state=active]:bg-blue-600 data-[state=active]:text-white text-slate-300 rounded-xl px-3 py-2"
					>
						<Layers className="w-3.5 h-3.5" aria-hidden="true" />
						Flashcards ({modulo.flashcards.length})
					</TabsTrigger>
					<TabsTrigger
						value="quiz"
						className="gap-1.5 text-xs font-bold data-[state=active]:bg-blue-600 data-[state=active]:text-white text-slate-300 rounded-xl px-3 py-2"
					>
						<HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
						Quiz ({modulo.quiz.length})
					</TabsTrigger>
					<TabsTrigger
						value="missao"
						className="gap-1.5 text-xs font-bold data-[state=active]:bg-blue-600 data-[state=active]:text-white text-slate-300 rounded-xl px-3 py-2"
					>
						<Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
						Missão no Jogo
					</TabsTrigger>
					<TabsTrigger
						value="fontes"
						className="gap-1.5 text-xs font-bold data-[state=active]:bg-blue-600 data-[state=active]:text-white text-slate-300 rounded-xl px-3 py-2"
					>
						<FileText className="w-3.5 h-3.5" aria-hidden="true" />
						Fontes Oficiais
					</TabsTrigger>
				</TabsList>

				{/* ABA 1: GUIA */}
				<TabsContent value="guia" className="space-y-6">
					<section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3">
						<h2 className="text-lg font-bold text-white">
							Objetivos de aprendizagem
						</h2>
						<ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-300">
							{modulo.objetivos.map((obj) => (
								<li key={obj}>{obj}</li>
							))}
						</ul>
					</section>

					<div className="space-y-4">
						{modulo.secoesGuia.map((secao) => (
							<article
								key={secao.titulo}
								className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 space-y-2"
							>
								<h3 className="text-lg font-bold text-yellow-400">
									{secao.titulo}
								</h3>
								<p className="text-slate-200 text-sm sm:text-base leading-relaxed">
									{secao.corpo}
								</p>
							</article>
						))}
					</div>
				</TabsContent>

				{/* ABA 2: ÁUDIO & VÍDEO */}
				<TabsContent value="midias" className="space-y-6">
					{hasAnyMedia ? (
						<div className="grid grid-cols-1 gap-6">
							{audioUrl && (
								<div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
									<h3 className="font-bold text-white flex items-center gap-2">
										<Headphones
											className="w-5 h-5 text-emerald-400"
											aria-hidden="true"
										/>
										Podcast / Áudio do Módulo
									</h3>
									{/* biome-ignore lint/a11y/useMediaCaption: Captions provided via Guia de Leitura */}
									<audio controls className="w-full" src={audioUrl} />
								</div>
							)}
							{videoUrl && (
								<div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
									<h3 className="font-bold text-white flex items-center gap-2">
										<Video
											className="w-5 h-5 text-blue-400"
											aria-hidden="true"
										/>
										Vídeo Explicativo
									</h3>
									{/* biome-ignore lint/a11y/useMediaCaption: Captions provided via Guia de Leitura */}
									<video
										controls
										className="w-full rounded-xl bg-black"
										src={videoUrl}
									/>
								</div>
							)}
							{(slidesUrl || infograficoUrl) && (
								<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
									{slidesUrl && (
										<a
											href={slidesUrl}
											target="_blank"
											rel="noopener noreferrer"
											className="bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-blue-500/50 rounded-2xl p-5 flex items-center justify-between gap-3 transition-colors"
										>
											<div className="flex items-center gap-3">
												<FileText
													className="w-5 h-5 text-amber-400 shrink-0"
													aria-hidden="true"
												/>
												<div>
													<div className="font-bold text-white text-sm">
														Slides da Aula (PDF)
													</div>
													<div className="text-xs text-slate-400">
														Abrir apresentação em nova aba
													</div>
												</div>
											</div>
											<ExternalLink
												className="w-4 h-4 text-slate-400 shrink-0"
												aria-hidden="true"
											/>
										</a>
									)}
									{infograficoUrl && (
										<a
											href={infograficoUrl}
											target="_blank"
											rel="noopener noreferrer"
											className="bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-blue-500/50 rounded-2xl p-5 flex items-center justify-between gap-3 transition-colors"
										>
											<div className="flex items-center gap-3">
												<ImageIcon
													className="w-5 h-5 text-emerald-400 shrink-0"
													aria-hidden="true"
												/>
												<div>
													<div className="font-bold text-white text-sm">
														Infográfico Síntese (PNG)
													</div>
													<div className="text-xs text-slate-400">
														Visualizar mapa visual em alta resolução
													</div>
												</div>
											</div>
											<ExternalLink
												className="w-4 h-4 text-slate-400 shrink-0"
												aria-hidden="true"
											/>
										</a>
									)}
								</div>
							)}
						</div>
					) : (
						<div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
							<div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono">
								<Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
								Em produção editorial auditada
							</div>
							<h2 className="text-xl font-bold text-white">
								Peças multimídia autorais + Revisão Humana
							</h2>
							<p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
								As peças multimídia complementares deste módulo (podcast, vídeo
								curto, slides PDF, infográfico e mapa mental) estão sendo
								geradas a partir de cadernos limpos com fontes públicas oficiais
								e só são liberadas após revisão humana — garantindo zero links
								quebrados e zero informação não auditada. Enquanto isso, use o{" "}
								<strong>Guia de Leitura</strong> (com opção de áudio via{" "}
								<em>Ouvir</em>), os <strong>Flashcards</strong> e o{" "}
								<strong>Quiz</strong>.
							</p>
						</div>
					)}
				</TabsContent>

				{/* ABA 3: FLASHCARDS */}
				<TabsContent value="flashcards" className="space-y-6">
					{activeCard && (
						<div className="bg-slate-900/70 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6">
							<div className="flex items-center justify-between text-xs font-mono text-slate-400">
								<span>
									Card {cardIndex + 1} de {modulo.flashcards.length}
								</span>
								<span>
									{cardFlipped ? "Resposta (Verso)" : "Conceito (Frente)"}
								</span>
							</div>

							<button
								type="button"
								onClick={() => setCardFlipped((prev) => !prev)}
								className="w-full min-h-[180px] rounded-2xl border border-slate-700 bg-slate-950 hover:border-blue-500/50 p-6 sm:p-8 text-left transition-colors flex flex-col justify-between gap-4"
							>
								<p className="text-lg sm:text-xl font-bold text-white leading-relaxed">
									{cardFlipped ? activeCard.verso : activeCard.frente}
								</p>
								<span className="text-xs font-mono text-blue-400 uppercase tracking-wider">
									Clique para virar o card
								</span>
							</button>

							<div className="flex items-center justify-between gap-3">
								<Button
									type="button"
									variant="outline"
									disabled={cardIndex === 0}
									onClick={() => {
										setCardIndex((i) => Math.max(0, i - 1));
										setCardFlipped(false);
									}}
									className="border-slate-700 text-slate-200"
								>
									Anterior
								</Button>
								<Button
									type="button"
									onClick={() => {
										setCardIndex((i) => (i + 1) % modulo.flashcards.length);
										setCardFlipped(false);
									}}
									className="bg-blue-600 hover:bg-blue-500 text-white"
								>
									Próximo card
								</Button>
							</div>
						</div>
					)}
				</TabsContent>

				{/* ABA 4: QUIZ */}
				<TabsContent value="quiz" className="space-y-6">
					<div className="space-y-4">
						{modulo.quiz.map((q, qIdx) => {
							const chosen = selectedAnswers[q.id];
							return (
								<fieldset
									key={q.id}
									className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4"
								>
									<legend className="font-bold text-white text-base">
										{qIdx + 1}. {q.enunciado}
									</legend>
									<div className="space-y-2">
										{q.alternativas.map((alt, altIdx) => {
											const isSelected = chosen === altIdx;
											const isRight = q.corretaIndex === altIdx;
											let borderClass =
												"border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700";
											if (quizSubmitted) {
												if (isRight) {
													borderClass =
														"border-emerald-500/60 bg-emerald-950/40 text-emerald-200";
												} else if (isSelected) {
													borderClass =
														"border-red-500/60 bg-red-950/40 text-red-200";
												}
											} else if (isSelected) {
												borderClass =
													"border-blue-500 bg-blue-950/40 text-white";
											}

											return (
												<button
													key={`${q.id}-${alt}`}
													type="button"
													disabled={quizSubmitted}
													onClick={() =>
														setSelectedAnswers((prev) => ({
															...prev,
															[q.id]: altIdx,
														}))
													}
													className={`w-full text-left p-3.5 rounded-xl border text-sm transition-colors ${borderClass}`}
												>
													{alt}
												</button>
											);
										})}
									</div>
									{quizSubmitted && (
										<p className="text-xs text-slate-300 bg-slate-950 border border-slate-800 rounded-xl p-3">
											<strong>Explicação:</strong> {q.explicacao}
										</p>
									)}
								</fieldset>
							);
						})}
					</div>

					<div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-5">
						{quizSubmitted ? (
							<>
								<div className="space-y-1">
									<p className="font-bold text-white">
										Resultado: {score} de {modulo.quiz.length} acertos
									</p>
									<p className="text-xs text-slate-400">
										{score >= minPass
											? "Módulo concluído e salvo no seu dispositivo!"
											: `Acerte pelo menos ${minPass} questões para registrar a conclusão.`}
									</p>
								</div>
								<div className="flex gap-2">
									<Button
										type="button"
										variant="outline"
										onClick={handleResetQuiz}
										className="border-slate-700 text-slate-200 gap-1.5"
									>
										<RotateCcw className="w-4 h-4" aria-hidden="true" />
										Refazer
									</Button>
									{score >= minPass && (
										<Button
											type="button"
											onClick={() => setDeclaracaoOpen(true)}
											className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold gap-1.5"
										>
											<Award className="w-4 h-4" aria-hidden="true" />
											Ver Declaração
										</Button>
									)}
								</div>
							</>
						) : (
							<>
								<p className="text-xs text-slate-400">
									Responda todas as {modulo.quiz.length} questões para conferir
									e registrar conclusão.
								</p>
								<Button
									type="button"
									disabled={!allAnswered}
									onClick={handleSubmitQuiz}
									className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
								>
									Corrigir e Salvar Progresso
								</Button>
							</>
						)}
					</div>
				</TabsContent>

				{/* ABA 5: MISSÃO NO JOGO */}
				<TabsContent value="missao">
					<section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
						<h2 className="text-xl font-bold text-white flex items-center gap-2">
							<Gamepad2
								className="w-5 h-5 text-yellow-400"
								aria-hidden="true"
							/>
							{modulo.missaoJogo.titulo}
						</h2>
						<p className="text-slate-300 text-sm sm:text-base leading-relaxed">
							{modulo.missaoJogo.descricao}
						</p>
						<div>
							<Link href={modulo.missaoJogo.href}>
								<Button className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold uppercase tracking-wider text-xs gap-2">
									{modulo.missaoJogo.labelBotao}
									<ArrowRight className="w-4 h-4" aria-hidden="true" />
								</Button>
							</Link>
						</div>
					</section>
				</TabsContent>

				{/* ABA 6: FONTES OFICIAIS */}
				<TabsContent value="fontes">
					<section className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4">
						<h2 className="text-lg font-bold text-white">
							Referências e Documentos Oficiais deste Módulo
						</h2>
						<ul className="space-y-3">
							{modulo.fontesOficiais.map((fonte) => (
								<li
									key={fonte.titulo}
									className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3"
								>
									<div>
										<p className="font-semibold text-white text-sm">
											{fonte.titulo}
										</p>
										<p className="text-xs text-slate-400">{fonte.orgao}</p>
									</div>
									{fonte.url && (
										<a
											href={fonte.url}
											target="_blank"
											rel="noopener noreferrer"
											className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-400 hover:text-blue-300 underline"
										>
											Abrir fonte
											<ExternalLink
												className="w-3.5 h-3.5"
												aria-hidden="true"
											/>
										</a>
									)}
								</li>
							))}
						</ul>
					</section>
				</TabsContent>
			</Tabs>

			{/* Navegação entre módulos */}
			<nav
				aria-label="Navegação entre módulos"
				className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-slate-800"
			>
				{prevModulo ? (
					<Link href={`/formacao/${prevModulo.slug}`}>
						<Button
							variant="outline"
							className="border-slate-700 text-slate-200 gap-2"
						>
							<ArrowLeft className="w-4 h-4" aria-hidden="true" />
							Módulo {prevModulo.numero}
						</Button>
					</Link>
				) : (
					<span />
				)}

				{nextModulo ? (
					<Link href={`/formacao/${nextModulo.slug}`}>
						<Button className="bg-blue-600 hover:bg-blue-500 text-white gap-2">
							Próximo: Módulo {nextModulo.numero}
							<ArrowRight className="w-4 h-4" aria-hidden="true" />
						</Button>
					</Link>
				) : (
					<Link href="/formacao">
						<Button className="bg-emerald-600 hover:bg-emerald-500 text-white">
							Concluir Revisão dos Módulos
						</Button>
					</Link>
				)}
			</nav>

			<DeclaracaoModal
				open={declaracaoOpen}
				onOpenChange={setDeclaracaoOpen}
				completedModuleIds={progress.completedModules}
			/>
		</div>
	);
}
