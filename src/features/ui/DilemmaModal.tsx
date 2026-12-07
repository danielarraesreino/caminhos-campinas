"use client";

import { ExternalLink, MessageSquare, Sparkles, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
} from "@/components/ui/dialog";
import { InteractiveText } from "@/components/ui/InteractiveText";
import { useNarration } from "@/contexts/NarrationContext";
import type {
	Dilemma,
	DilemmaOption,
} from "@/features/game-loop/dilemma-types";
import {
	buildDilemmaCaption,
	buildDilemmaVoiceLines,
	getDilemmaAudioUrl,
	getDilemmaConsequenceAudioUrl,
	getDilemmaOptionOutcomeText,
} from "@/features/game-loop/narrationHelpers";
import { useAudioSystem } from "@/hooks/useAudioSystem";
import { useHaptics } from "@/hooks/useHaptics";
import { useImpactLogger } from "@/hooks/useImpactLogger";
import { useODSTracker } from "@/hooks/useODSTracker";
import { resolveGameVideoUrl } from "@/lib/formacaoMediaUrl";
import { getWikipediaUrl } from "@/services/WikiAdapter";

interface DilemmaModalProps {
	dilemma: Dilemma | null;
	onResolve: (optionIndex: number, outcome: "success" | "failure") => void;
	onApplyOutcome?: (
		optionIndex: number,
		outcome: "success" | "failure",
	) => void;
	onAdvance?: (optionIndex: number, outcome: "success" | "failure") => void;
	onClose: () => void;
}

interface StatBadge {
	label: string;
	positive: boolean;
}

const STAT_NAMES: Record<string, string> = {
	hunger: "Fome",
	energy: "Energia",
	health: "Saúde",
	sanity: "Mente",
	dignity: "Dignidade",
	hygiene: "Higiene",
	socialStigma: "Estigma",
	citizenship: "Cidadania",
	knowledge: "Saberes",
	security: "Segurança",
	phoneBattery: "Bateria",
	addiction_risk: "Dependência",
	trust_state: "Confiança",
};

function formatEffectChips(
	effectObj: Record<string, unknown> | undefined,
	limit = 12,
): StatBadge[] {
	if (!effectObj) return [];
	const chips: StatBadge[] = [];

	const timeAdvance = effectObj.timeAdvance;
	if (typeof timeAdvance === "number" && timeAdvance !== 0) {
		chips.push({ label: `⏱ +${timeAdvance}h`, positive: true });
	}

	const money = effectObj.money;
	if (typeof money === "number" && money !== 0) {
		const sign = money > 0 ? "+" : "-";
		chips.push({
			label: `${sign}R$ ${Math.abs(money)
				.toFixed(money % 1 === 0 ? 0 : 2)
				.replace(".", ",")}`,
			positive: money > 0,
		});
	}

	for (const [key, val] of Object.entries(effectObj)) {
		if (chips.length >= limit) break;
		if (typeof val !== "number" || val === 0) continue;
		const name = STAT_NAMES[key];
		if (!name) continue;
		const isInverse = key === "socialStigma" || key === "addiction_risk";
		chips.push({
			label: `${val > 0 ? "+" : ""}${val} ${name}`,
			positive: isInverse ? val < 0 : val > 0,
		});
	}

	return chips.slice(0, limit);
}

export function DilemmaModal({
	dilemma,
	onResolve,
	onApplyOutcome,
	onAdvance,
	onClose,
	onOpenChat,
}: DilemmaModalProps & { onOpenChat?: () => void }) {
	const [selectedOption, setSelectedOption] = useState<number | null>(null);
	const [outcome, setOutcome] = useState<"success" | "failure" | null>(null);
	const [isRollingRisk, setIsRollingRisk] = useState(false);
	const [isPending, startTransition] = useTransition();
	const { playAmbience, stopAmbience, playSfx } = useAudioSystem();
	const { triggerClick } = useHaptics();
	const { trackDilemmaDecision } = useODSTracker();
	const { auditResolution } = useImpactLogger();
	const riskTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const { playAudioFile, clearNarrationQueue, isNarrating } = useNarration();

	// A11y States
	const [zoomLevel, setZoomLevel] = useState(1);
	const [videoError, setVideoError] = useState(false);

	const currentOption = dilemma
		? selectedOption !== null
			? dilemma.options[selectedOption]
			: null
		: null;

	useEffect(() => {
		return () => {
			if (riskTimerRef.current) {
				clearTimeout(riskTimerRef.current);
				riskTimerRef.current = null;
			}
		};
	}, []);

	const toggleSpeech = useCallback(() => {
		if (isNarrating) {
			clearNarrationQueue();
		} else if (
			dilemma &&
			currentOption &&
			outcome &&
			selectedOption !== null &&
			!isRollingRisk
		) {
			const text = getDilemmaOptionOutcomeText(currentOption, outcome);
			playAudioFile(
				getDilemmaConsequenceAudioUrl(dilemma, selectedOption, outcome),
				[text],
				{
					speaker:
						outcome === "failure" ? "Narrador • Revés" : "Narrador • Desfecho",
					caption: text,
				},
			);
		} else if (dilemma) {
			playAudioFile(
				getDilemmaAudioUrl(dilemma.id),
				buildDilemmaVoiceLines(dilemma),
				{
					speaker: dilemma.narrator || "Narrador • Dilema",
					caption: buildDilemmaCaption(dilemma),
				},
			);
		}
	}, [
		isNarrating,
		clearNarrationQueue,
		playAudioFile,
		currentOption,
		selectedOption,
		isRollingRisk,
		outcome,
		dilemma,
	]);

	const toggleZoom = () => {
		setZoomLevel((prev) => (prev >= 1.4 ? 1 : prev + 0.2));
	};

	const hasAutoPlayedRef = useRef<string | null>(null);

	// 🔊 AUDIO FIRST: Efeitos sonoros e narração quando o dilema aparece (inclui todas as opções)
	useEffect(() => {
		if (dilemma && hasAutoPlayedRef.current !== dilemma.id) {
			hasAutoPlayedRef.current = dilemma.id;
			setSelectedOption(null);
			setOutcome(null);
			setIsRollingRisk(false);
			setVideoError(false);
			if (riskTimerRef.current) {
				clearTimeout(riskTimerRef.current);
				riskTimerRef.current = null;
			}

			playSfx("radio");

			if (dilemma.audioId) {
				playAmbience(dilemma.audioId);
			}

			const ttsTimer = setTimeout(() => {
				playAudioFile(
					getDilemmaAudioUrl(dilemma.id),
					buildDilemmaVoiceLines(dilemma),
					{
						speaker: dilemma.narrator || "Narrador • Dilema",
						caption: buildDilemmaCaption(dilemma),
					},
				);
			}, 350);

			return () => {
				clearTimeout(ttsTimer);
				if (dilemma.audioId) {
					stopAmbience();
				}
				clearNarrationQueue();
			};
		}
	}, [
		dilemma,
		playSfx,
		playAmbience,
		stopAmbience,
		playAudioFile,
		clearNarrationQueue,
	]);

	// Auto-play MP3 neural (com fallback PT-BR) para o desfecho da escolha
	useEffect(() => {
		if (
			dilemma &&
			outcome &&
			currentOption &&
			selectedOption !== null &&
			!isRollingRisk
		) {
			const consequenceTimer = setTimeout(() => {
				clearNarrationQueue();
				const text = getDilemmaOptionOutcomeText(currentOption, outcome);
				const consequenceUrl = getDilemmaConsequenceAudioUrl(
					dilemma,
					selectedOption,
					outcome,
				);
				playAudioFile(consequenceUrl, [text], {
					speaker:
						outcome === "failure" ? "Narrador • Revés" : "Narrador • Desfecho",
					caption: text,
				});
			}, 300);
			return () => clearTimeout(consequenceTimer);
		}
	}, [
		dilemma,
		outcome,
		currentOption,
		selectedOption,
		isRollingRisk,
		clearNarrationQueue,
		playAudioFile,
	]);

	if (!dilemma) return null;

	const finalizeOptionOutcome = (
		index: number,
		result: "success" | "failure",
	) => {
		startTransition(() => {
			try {
				const option = dilemma.options[index];
				if (!option) return;

				setOutcome(result);
				triggerClick();
				playSfx(result === "success" ? "positive" : "negative");

				// Aplica medidores imediatamente na escolha (HUD atualiza na hora e
				// o dilema já é marcado como resolvido contra farm de reload)
				onApplyOutcome?.(index, result);

				const odsTag = option.telemetryTag?.ods;
				trackDilemmaDecision(dilemma.id, option.label, odsTag).catch(
					console.error,
				);
				auditResolution(dilemma.id, option, result);
			} catch (error) {
				console.error("Error in dilemma option select:", error);
			}
		});
	};

	const handleOptionSelect = (index: number) => {
		const option = dilemma.options[index];
		if (!option || isRollingRisk || isPending) return;

		clearNarrationQueue();

		let result: "success" | "failure" = "success";
		if (option.risk && option.risk > 0) {
			const roll = Math.random() * 100;
			if (roll < option.risk) {
				result = "failure";
			}
		}
		if (option.risk === 100) result = "failure";

		setSelectedOption(index);

		if (option.risk && option.risk > 0) {
			setIsRollingRisk(true);
			playSfx("dice");
			if (riskTimerRef.current) {
				clearTimeout(riskTimerRef.current);
			}
			riskTimerRef.current = setTimeout(() => {
				setIsRollingRisk(false);
				finalizeOptionOutcome(index, result);
			}, 550);
			return;
		}

		finalizeOptionOutcome(index, result);
	};

	const handleContinue = () => {
		if (isRollingRisk) return;
		stopAmbience();
		if (selectedOption !== null && outcome) {
			if (onAdvance) {
				onAdvance(selectedOption, outcome);
			} else {
				onResolve(selectedOption, outcome);
			}
		} else {
			onClose();
		}
	};

	let feedbackText = "";
	if (currentOption) {
		feedbackText = getDilemmaOptionOutcomeText(currentOption, outcome);
	} else {
		feedbackText = dilemma.description;
	}

	const appliedEffectObj =
		currentOption && outcome === "failure" && currentOption.effect_failure
			? (currentOption.effect_failure as Record<string, unknown>)
			: (currentOption?.effect as Record<string, unknown> | undefined);
	const appliedImpactChips = currentOption
		? formatEffectChips(appliedEffectObj, 12)
		: [];

	const hasDossier = Boolean(
		dilemma.source_fact ||
			(dilemma.ods && dilemma.ods.length > 0) ||
			dilemma.legal_reference,
	);

	return (
		<Dialog
			open={!!dilemma}
			onOpenChange={(open) => {
				if (!open) handleContinue();
			}}
		>
			<DialogContent
				showCloseButton={false}
				accessibleTitle={dilemma.title || "Dilema de Sobrevivência"}
				onPointerDownOutside={(e) => {
					const target = e.target as HTMLElement | null;
					if (target?.closest("[data-narrator-bar='true']")) {
						e.preventDefault();
					}
				}}
				onInteractOutside={(e) => {
					const target = e.target as HTMLElement | null;
					if (target?.closest("[data-narrator-bar='true']")) {
						e.preventDefault();
					}
				}}
				className="sm:max-w-[540px] max-h-[82vh] mt-6 flex flex-col border border-slate-800 bg-slate-950 text-slate-300 rounded-2xl p-0 overflow-hidden shadow-2xl shadow-black z-[var(--z-modal-queue)]"
			>
				{/* Header decorativo técnico */}
				<div className="h-1 w-full bg-slate-900 shrink-0" />

				{/* A11y Controls - Top Right */}
				<div className="absolute top-4 right-12 flex gap-2 z-20">
					<button
						type="button"
						onClick={toggleZoom}
						className="bg-slate-900/80 hover:bg-slate-800 text-slate-300 p-2.5 min-w-[32px] min-h-[32px] rounded transition-colors border border-slate-700 flex items-center justify-center font-bold text-xs"
						aria-label="Aumentar tamanho do texto para melhor leitura"
						title="Aumentar texto"
					>
						A+
					</button>

					<button
						type="button"
						onClick={toggleSpeech}
						className={`p-2.5 min-w-[32px] min-h-[32px] rounded transition-colors border flex items-center justify-center ${
							isNarrating
								? "bg-blue-900/50 border-blue-500 text-blue-400"
								: "bg-slate-900/80 border-slate-700 text-slate-300 hover:bg-slate-800"
						}`}
						aria-label={
							isNarrating
								? "Parar leitura em voz alta"
								: "Ouvir texto do dilema em voz alta"
						}
						title="Ouvir Dilema"
					>
						{isNarrating ? (
							<span className="animate-pulse text-sm" aria-hidden="true">
								🔊
							</span>
						) : (
							<span className="text-sm" aria-hidden="true">
								🔈
							</span>
						)}
					</button>

					{onOpenChat && (
						<button
							type="button"
							onClick={onOpenChat}
							className="bg-slate-900/80 hover:bg-slate-800 text-slate-300 p-2.5 min-w-[32px] min-h-[32px] rounded transition-colors border border-slate-700 flex items-center justify-center"
							aria-label="Falar com o mestre do jogo para conselhos"
							title="Consultar Mestre"
						>
							<MessageSquare size={16} aria-hidden="true" />
						</button>
					)}
				</div>

				{/* Close Button - Fixed */}
				<button
					type="button"
					onClick={handleContinue}
					disabled={isRollingRisk}
					className="absolute top-4 right-3 text-slate-500 hover:text-white transition-colors p-2.5 min-w-[32px] min-h-[32px] z-20 flex items-center justify-center disabled:opacity-40"
					aria-label="Fechar este diálogo e voltar ao jogo"
				>
					<X size={20} aria-hidden="true" />
				</button>

				<div className="p-6 sm:p-8 overflow-y-auto h-full scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
					<DialogHeader className="space-y-4">
						<h2 className="text-xl font-mono uppercase tracking-[0.2em] text-slate-100 pr-28 border-b border-slate-900 pb-4">
							{currentOption ? "Desfecho na Rua" : dilemma.title}
						</h2>
						<DialogDescription
							className="text-slate-200 text-base leading-relaxed pt-2"
							asChild
							style={{ fontSize: `${zoomLevel}rem`, lineHeight: 1.6 }}
						>
							<div>
								{isRollingRisk ? (
									<div className="py-8 flex flex-col items-center justify-center gap-3 text-center">
										<div className="w-10 h-10 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
										<p className="font-mono text-sm uppercase tracking-widest text-amber-300">
											Avaliando risco na rua...
										</p>
									</div>
								) : currentOption ? (
									<div className="space-y-5">
										<div>
											{outcome === "failure" && (
												<span className="inline-block mb-2 px-2.5 py-0.5 rounded bg-red-950 border border-red-700/60 text-red-300 font-mono font-bold uppercase text-xs tracking-wider">
													[REVÉS NO RISCO]
												</span>
											)}
											{outcome === "success" && currentOption.risk ? (
												<span className="inline-block mb-2 px-2.5 py-0.5 rounded bg-emerald-950 border border-emerald-700/60 text-emerald-300 font-mono font-bold uppercase text-xs tracking-wider">
													[SUCESSO]
												</span>
											) : null}

											{appliedImpactChips.length > 0 && (
												<div className="flex flex-wrap gap-1.5 mb-3">
													{appliedImpactChips.map((chip) => (
														<span
															key={chip.label}
															className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold ${
																chip.positive
																	? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
																	: "bg-rose-500/15 text-rose-300 border border-rose-500/30"
															}`}
														>
															{chip.label}
														</span>
													))}
												</div>
											)}

											<div
												className={
													outcome === "failure"
														? "text-red-300"
														: "text-blue-200"
												}
											>
												<InteractiveText text={feedbackText} />
											</div>
										</div>

										{/* Realidade em Campinas — Dossiê desbloqueado após a escolha */}
										{hasDossier && (
											<div className="not-italic bg-slate-900/90 border border-blue-500/30 border-l-4 border-l-blue-500 p-4 sm:p-5 space-y-3 rounded-r-xl">
												<div className="flex justify-between items-center border-b border-slate-800 pb-2 gap-2">
													<div className="text-blue-300 font-bold tracking-wider uppercase flex items-center gap-1.5 text-xs">
														<Sparkles
															className="w-3.5 h-3.5"
															aria-hidden="true"
														/>
														Realidade em Campinas • Dossiê Desbloqueado
													</div>
													<span className="text-slate-400 text-[10px] font-mono shrink-0">
														CENSO 2024
													</span>
												</div>

												{dilemma.source_fact && (
													<p className="text-slate-200 leading-relaxed text-xs sm:text-sm">
														{dilemma.source_fact}
													</p>
												)}

												{dilemma.ods && dilemma.ods.length > 0 && (
													<div className="flex gap-1.5 flex-wrap pt-1">
														{dilemma.ods.map((ods) => (
															<span
																key={ods}
																className="bg-blue-950/60 text-blue-300 px-2 py-0.5 border border-blue-500/30 font-mono text-[11px] rounded"
															>
																{ods}
															</span>
														))}
													</div>
												)}

												{dilemma.legal_reference && (
													<div className="space-y-1 pt-2 border-t border-slate-800 text-xs">
														<div className="text-amber-300 font-bold flex items-center gap-1.5">
															<span>⚖️</span>
															<span>{dilemma.legal_reference.law}</span>
															{dilemma.legal_reference.article && (
																<span className="text-slate-400 font-normal">
																	({dilemma.legal_reference.article})
																</span>
															)}
														</div>
														<p className="text-slate-300">
															{dilemma.legal_reference.summary}
														</p>
														{dilemma.legal_reference.url && (
															<a
																href={dilemma.legal_reference.url}
																target="_blank"
																rel="noopener noreferrer"
																className="inline-flex items-center gap-1 text-amber-400 hover:text-amber-300 underline"
															>
																<span>Ver Lei Completa</span>
																<ExternalLink size={10} />
															</a>
														)}
													</div>
												)}
											</div>
										)}
									</div>
								) : (
									<div className="space-y-4">
										{dilemma.videoCutsceneUrl && !videoError && (
											<div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
												<video
													autoPlay
													loop
													muted
													playsInline
													preload="metadata"
													aria-label={`Cena do percalço: ${dilemma.title}`}
													src={resolveGameVideoUrl(dilemma.videoCutsceneUrl)}
													onError={() => setVideoError(true)}
													className="w-full h-36 sm:h-44 object-cover"
												/>
											</div>
										)}
										<InteractiveText text={dilemma.description} />
									</div>
								)}
							</div>
						</DialogDescription>
					</DialogHeader>

					<div className="mt-6">
						{!currentOption && (
							<div className="flex flex-col gap-3">
								{dilemma.options.map((option: DilemmaOption, index: number) => {
									const previewBadges = formatEffectChips(
										option.effect as Record<string, unknown> | undefined,
										6,
									);
									return (
										<div key={option.label}>
											<Button
												type="button"
												variant="outline"
												className="w-full justify-between items-start h-auto py-3.5 px-4 text-left whitespace-normal border-slate-800 bg-slate-900/60 text-slate-200 hover:bg-slate-800 hover:text-white hover:border-blue-500/50 transition-all rounded-xl group gap-3"
												style={{
													fontSize: `${Math.max(0.875, zoomLevel * 0.85)}rem`,
												}}
												disabled={isPending || isRollingRisk}
												onClick={() => handleOptionSelect(index)}
												aria-label={`Opção ${index + 1}: ${option.label}`}
												aria-describedby={`option-consequence-${index}`}
											>
												<div className="flex flex-col gap-1.5 min-w-0 flex-1">
													<div className="font-semibold text-sm leading-snug">
														<span className="mr-2 text-blue-400 opacity-70 group-hover:opacity-100">
															▸
														</span>
														{option.label}
													</div>
													{previewBadges.length > 0 && (
														<div className="flex flex-wrap gap-1.5 pl-4">
															{previewBadges.map((badge) => (
																<span
																	key={badge.label}
																	className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
																		badge.positive
																			? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
																			: "bg-rose-500/10 text-rose-300 border-rose-500/20"
																	}`}
																>
																	{badge.label}
																</span>
															))}
														</div>
													)}
												</div>

												{option.risk && option.risk > 0 ? (
													<span className="text-[11px] font-mono text-amber-300 font-bold shrink-0 bg-amber-950/60 px-2 py-1 rounded border border-amber-700/50">
														⚠️ {option.risk}% risco
													</span>
												) : null}
											</Button>
											<div
												id={`option-consequence-${index}`}
												className="sr-only"
											>
												Consequência: {option.consequence}
											</div>
										</div>
									);
								})}
							</div>
						)}
					</div>

					<DialogFooter className="mt-6 border-t border-slate-900 pt-5 flex flex-col gap-3">
						{currentOption && !isRollingRisk && currentOption.telemetryTag && (
							<div className="flex items-center justify-center gap-2 text-[10px] text-blue-400 font-mono tracking-widest uppercase">
								<div className="w-2 h-2 bg-blue-500 rounded-full" />
								Dado Anônimo Registrado:{" "}
								{currentOption.telemetryTag.ods.replace(/_/g, " ")}
							</div>
						)}

						{currentOption && !isRollingRisk && dilemma.wiki_context && (
							<a
								href={getWikipediaUrl(dilemma.wiki_context)}
								target="_blank"
								rel="noopener noreferrer"
								className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-900/50 hover:bg-slate-800 border border-slate-700 rounded text-slate-300 hover:text-white transition-colors text-xs font-mono"
							>
								<span>📚</span>
								<span>Contexto (Wikipédia)</span>
								<ExternalLink size={12} className="opacity-60" />
							</a>
						)}

						{currentOption && !isRollingRisk && (
							<Button
								type="button"
								className="w-full bg-white hover:bg-slate-200 text-black font-mono font-bold py-4 text-sm uppercase tracking-[0.18em]"
								onClick={handleContinue}
							>
								Continuar Jornada
							</Button>
						)}
					</DialogFooter>
				</div>
			</DialogContent>
		</Dialog>
	);
}
