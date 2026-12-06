"use client";

import {
	ChevronDown,
	ChevronUp,
	Mic,
	RotateCcw,
	SkipForward,
	Volume2,
	VolumeX,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useGameContext } from "@/contexts/GameContext";
import { useNarration } from "@/contexts/NarrationContext";
import { detectActiveArc } from "@/data/story-arcs";

export function AudioDirector() {
	const { activeDilemmaId, hasHydrated, avatar } = useGameContext();
	const {
		isNarrating,
		currentText,
		lastSpokenText,
		speakerLabel,
		audioProgress,
		isNarrationMuted,
		toggleNarrationMute,
		replayLastNarration,
		clearNarrationQueue,
	} = useNarration();
	const [isCompact, setIsCompact] = useState(false);
	const [isExpandedText, setIsExpandedText] = useState(false);

	const activeArc = detectActiveArc(activeDilemmaId);

	useEffect(() => {
		return () => {
			clearNarrationQueue();
		};
	}, [clearNarrationQueue]);

	if (!hasHydrated || !avatar) return null;

	const visibleCaption =
		currentText ||
		lastSpokenText ||
		"Narrador pronto — clique em Ouvir opções ou avance sua jornada.";

	return (
		<aside
			aria-label="Narrador contínuo do jogo"
			className="fixed top-[58px] left-1/2 -translate-x-1/2 z-[3000] w-[calc(100%-1rem)] max-w-xl pointer-events-none"
		>
			<div
				data-narrator-bar="true"
				className="pointer-events-auto bg-neutral-950/95 border border-amber-500/40 border-t-2 border-t-amber-500 rounded-xl shadow-2xl backdrop-blur-md overflow-hidden transition-all duration-200"
			>
				{/* Barra de progresso real da narração */}
				<div className="w-full h-1 bg-neutral-800">
					<div
						className={`h-full transition-all duration-150 ease-linear ${
							isNarrating ? "bg-amber-400" : "bg-emerald-500/70"
						}`}
						style={{ width: `${Math.max(0, Math.min(100, audioProgress))}%` }}
					/>
				</div>

				<div className="px-3 py-2 flex items-start gap-2.5">
					{/* Ícone do Narrador */}
					<div className="relative w-9 h-9 shrink-0 flex items-center justify-center bg-neutral-900 rounded-full border border-neutral-700 mt-0.5">
						{isNarrating && (
							<div className="absolute inset-0 rounded-full animate-ping bg-amber-500/20" />
						)}
						<Mic
							className={
								isNarrating
									? "text-amber-400 animate-pulse"
									: "text-neutral-400"
							}
							size={16}
							aria-hidden="true"
						/>
					</div>

					{/* Texto / Status */}
					<div className="flex-1 min-w-0">
						<div className="flex flex-wrap items-center gap-1.5 mb-0.5">
							<span
								className={`px-1.5 py-0.5 rounded font-mono text-[9px] font-bold uppercase tracking-wider ${
									isNarrating
										? "bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse"
										: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
								}`}
							>
								{isNarrating ? "AO VIVO" : "PRONTO"}
							</span>
							<span className="text-amber-300 font-mono text-[10px] uppercase tracking-wider truncate">
								{speakerLabel}
							</span>
							{activeArc && (
								<span className="text-[10px] text-amber-500/90 font-mono truncate">
									• {activeArc.name}
								</span>
							)}
						</div>

						{!isCompact && (
							<button
								type="button"
								onClick={() => setIsExpandedText((prev) => !prev)}
								className="w-full text-left text-neutral-200 text-xs leading-snug hover:text-white transition-colors"
								title="Clique para expandir ou recolher o texto completo"
							>
								<p className={isExpandedText ? "" : "line-clamp-2"}>
									{visibleCaption}
								</p>
							</button>
						)}
					</div>

					{/* Controles sempre acessíveis */}
					<div className="flex items-center gap-1 shrink-0">
						<button
							type="button"
							onClick={replayLastNarration}
							disabled={!lastSpokenText}
							aria-label="Repetir última narração"
							title="Repetir última fala"
							className="p-2 rounded-lg text-neutral-300 hover:text-white hover:bg-neutral-800 disabled:opacity-35 disabled:pointer-events-none transition-colors"
						>
							<RotateCcw size={15} aria-hidden="true" />
						</button>

						{isNarrating && (
							<button
								type="button"
								onClick={clearNarrationQueue}
								aria-label="Parar ou pular narração atual"
								title="Parar / Pular"
								className="flex items-center gap-1 px-2 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white text-[10px] font-bold uppercase rounded-lg border border-neutral-700 transition-colors"
							>
								<SkipForward size={12} aria-hidden="true" />
								<span>Pular</span>
							</button>
						)}

						<button
							type="button"
							onClick={toggleNarrationMute}
							aria-label={
								isNarrationMuted ? "Ativar som e voz" : "Silenciar som e voz"
							}
							title={isNarrationMuted ? "Ativar som e voz" : "Silenciar"}
							className={`p-2 rounded-lg transition-colors ${
								isNarrationMuted
									? "text-rose-400 bg-rose-950/40 hover:bg-rose-900/50"
									: "text-emerald-400 hover:bg-neutral-800"
							}`}
						>
							{isNarrationMuted ? (
								<VolumeX size={15} aria-hidden="true" />
							) : (
								<Volume2 size={15} aria-hidden="true" />
							)}
						</button>

						<button
							type="button"
							onClick={() => setIsCompact((prev) => !prev)}
							aria-label={
								isCompact ? "Expandir barra do narrador" : "Compactar barra"
							}
							title={isCompact ? "Expandir narrador" : "Compactar"}
							className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
						>
							{isCompact ? (
								<ChevronDown size={15} aria-hidden="true" />
							) : (
								<ChevronUp size={15} aria-hidden="true" />
							)}
						</button>
					</div>
				</div>
			</div>
		</aside>
	);
}
