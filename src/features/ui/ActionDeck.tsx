"use client";

import {
	Briefcase,
	CheckCircle2,
	CloudRain,
	HeartHandshake,
	Moon,
	Snowflake,
	Sun,
	Sunrise,
	Sunset,
	ThermometerSun,
	Utensils,
	Volume2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useGameContext } from "@/contexts/GameContext";
import { useNarration } from "@/contexts/NarrationContext";
import type { Dilemma } from "@/features/game-loop/dilemma-types";
import { rollPathObstacle } from "@/features/game-loop/pathObstacles";
import {
	getDailyMission,
	getDayPeriod,
	getTurnActions,
	resolveTurnAction,
	type TurnAction,
	type TurnActionId,
} from "@/features/game-loop/turnActions";
import { useAudioSystem } from "@/hooks/useAudioSystem";

interface FeedbackChip {
	text: string;
	positive: boolean;
}

interface ActionFeedbackBanner {
	summary: string;
	success: boolean;
	chips: FeedbackChip[];
}

const ACTION_ICON: Record<TurnActionId, typeof Utensils> = {
	alimentacao: Utensils,
	trabalho: Briefcase,
	rede: HeartHandshake,
	descanso: Moon,
};

export function ActionDeck({
	onTriggerPathObstacle,
}: {
	onTriggerPathObstacle?: (obstacle: Dilemma) => void;
}) {
	const state = useGameContext();
	const {
		day,
		time,
		hunger,
		money,
		dignity,
		health,
		energy,
		socialStigma,
		weather,
		isAtShelter,
		workTool,
		pdu,
		resolvedDilemmas,
		modifyStat,
		addMoney,
		advanceTime,
		initPDU,
	} = state;
	const { playSfx } = useAudioSystem();
	const { playAudioFile, playAudioPlaylist } = useNarration();

	const [feedback, setFeedback] = useState<ActionFeedbackBanner | null>(null);
	const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const recentObstaclesRef = useRef<string[]>([]);

	useEffect(() => {
		return () => {
			if (feedbackTimerRef.current) {
				clearTimeout(feedbackTimerRef.current);
			}
		};
	}, []);

	const period = getDayPeriod(time);
	const mission = getDailyMission({
		day,
		hunger,
		money,
		dignity,
		health,
		pdu,
		resolvedDilemmas,
	});
	const actions = getTurnActions({
		time,
		money,
		weather,
		isAtShelter,
		workTool,
		energy,
	});

	const handleActionClick = (action: TurnAction) => {
		if (action.risk > 0) {
			playSfx("dice");
		}
		const resolution = resolveTurnAction(action, {
			time,
			money,
			weather,
			isAtShelter,
			workTool,
			energy,
			pdu,
		});

		for (const delta of resolution.statDeltas) {
			modifyStat(delta.stat, delta.amount);
		}
		if (resolution.moneyDelta !== 0) {
			addMoney(resolution.moneyDelta);
		}
		if (resolution.shouldInitPdu && !pdu.isActive) {
			initPDU("TRABALHO");
		}
		advanceTime(resolution.hoursAdvance, { force: true });

		const obstacle = rollPathObstacle(
			action,
			{ weather, socialStigma, time },
			recentObstaclesRef.current,
		);

		if (obstacle && onTriggerPathObstacle) {
			recentObstaclesRef.current = [
				obstacle.id,
				...recentObstaclesRef.current,
			].slice(0, 2);
			playSfx("radio");
			onTriggerPathObstacle(obstacle);
		} else {
			playSfx(resolution.success ? "positive" : "negative");
			playAudioFile(resolution.audioUrl, [resolution.summary], {
				speaker: `Narrador • ${action.label}`,
				caption: resolution.summary,
			});
		}

		const chips: FeedbackChip[] = [];
		if (resolution.moneyDelta !== 0) {
			const sign = resolution.moneyDelta > 0 ? "+" : "-";
			chips.push({
				text: `${sign}R$ ${Math.abs(resolution.moneyDelta).toFixed(2).replace(".", ",")}`,
				positive: resolution.moneyDelta > 0,
			});
		}
		for (const d of resolution.statDeltas) {
			chips.push({
				text: `${d.amount > 0 ? "+" : ""}${d.amount} ${d.label}`,
				positive: d.amount > 0,
			});
		}
		chips.push({
			text: `+${resolution.hoursAdvance}h`,
			positive: true,
		});

		setFeedback({
			summary: resolution.summary,
			success: resolution.success,
			chips,
		});

		if (feedbackTimerRef.current) {
			clearTimeout(feedbackTimerRef.current);
		}
		feedbackTimerRef.current = setTimeout(() => {
			setFeedback(null);
		}, 5500);
	};

	const handleSpeakOptions = () => {
		playAudioPlaylist(
			actions.map((act, idx) => ({
				url: act.optionAudioUrl,
				fallbackText: `Opção ${idx + 1}: ${act.optionSpeechText}`,
				caption: `Opção ${idx + 1} — ${act.label}: ${act.subtitle} (${act.effectBadge}, +${act.hours}h)`,
			})),
			{ speaker: `Narrador • Opções (${period.label})` },
		);
	};

	const renderPeriodIcon = () => {
		switch (period.iconKey) {
			case "moon":
				return <Moon className="w-3.5 h-3.5 text-indigo-300" />;
			case "sunrise":
				return <Sunrise className="w-3.5 h-3.5 text-amber-300" />;
			case "sunset":
				return <Sunset className="w-3.5 h-3.5 text-orange-400" />;
			default:
				return <Sun className="w-3.5 h-3.5 text-yellow-300" />;
		}
	};

	const renderWeatherPill = () => {
		switch (weather?.condition) {
			case "RAIN":
				return (
					<span className="inline-flex items-center gap-1 text-[10px] font-mono text-sky-300">
						<CloudRain className="w-3 h-3" /> Chuva
					</span>
				);
			case "COLD_SNAP":
				return (
					<span className="inline-flex items-center gap-1 text-[10px] font-mono text-cyan-300">
						<Snowflake className="w-3 h-3" /> Frio
					</span>
				);
			case "HEATWAVE":
				return (
					<span className="inline-flex items-center gap-1 text-[10px] font-mono text-orange-300">
						<ThermometerSun className="w-3 h-3" /> Calor
					</span>
				);
			default:
				return (
					<span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-200">
						<Sun className="w-3 h-3" /> Tempo firme
					</span>
				);
		}
	};

	return (
		<section
			aria-label="Ações táticas do turno"
			className="fixed bottom-3 left-3 right-20 sm:left-1/2 sm:-translate-x-1/2 sm:right-auto w-auto sm:w-[92%] max-w-2xl z-40 pointer-events-auto"
		>
			{feedback && (
				<output
					className={`block mb-2 rounded-xl border px-3 py-2 shadow-xl backdrop-blur-md animate-in slide-in-from-bottom-2 fade-in ${
						feedback.success
							? "bg-slate-950/95 border-emerald-500/40 text-slate-100"
							: "bg-slate-950/95 border-rose-500/50 text-rose-100"
					}`}
				>
					<div className="flex flex-wrap gap-1.5 mb-1">
						{feedback.chips.map((chip) => (
							<span
								key={`${chip.text}`}
								className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold ${
									chip.positive
										? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
										: "bg-rose-500/20 text-rose-300 border border-rose-500/30"
								}`}
							>
								{chip.text}
							</span>
						))}
					</div>
					<p className="text-xs text-slate-300 leading-snug">
						{feedback.summary}
					</p>
				</output>
			)}

			<div className="bg-slate-950/92 border border-slate-800 rounded-2xl p-2.5 sm:p-3 shadow-2xl backdrop-blur-md space-y-2.5">
				{/* Faixa superior: Jornada 72h, período, clima e missão do dia */}
				<div className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-slate-800/80 pb-2">
					<div className="flex items-center gap-2.5 flex-wrap">
						<span className="px-2 py-0.5 rounded-md bg-blue-500/15 border border-blue-500/30 text-blue-300 font-mono font-bold text-[11px]">
							DIA {Math.min(3, Math.max(1, day))}/3 • 72H
						</span>
						<span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-300">
							{renderPeriodIcon()}
							{period.label}
						</span>
						{renderWeatherPill()}
						<button
							type="button"
							onClick={handleSpeakOptions}
							aria-label="Ouvir todas as opções do turno em voz alta"
							className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 font-mono font-bold text-[10px] transition-colors"
						>
							<Volume2 className="w-3 h-3" aria-hidden="true" />
							<span>Ouvir opções</span>
						</button>
					</div>

					<div className="flex items-center gap-2 min-w-[180px] flex-1 sm:flex-initial justify-end">
						<div className="text-right">
							<div className="flex items-center justify-end gap-1 text-[10px] font-mono uppercase tracking-wider text-amber-300">
								{mission.completed && (
									<CheckCircle2 className="w-3 h-3 text-emerald-400" />
								)}
								<span>{mission.title}</span>
							</div>
							<p className="text-[11px] text-slate-300 truncate max-w-[230px]">
								{mission.description}
							</p>
						</div>
						<div className="w-14 h-2 bg-slate-800 rounded-full overflow-hidden shrink-0">
							<div
								className={`h-full transition-all duration-500 ${
									mission.completed ? "bg-emerald-400" : "bg-amber-400"
								}`}
								style={{ width: `${Math.max(8, mission.progressPct)}%` }}
							/>
						</div>
					</div>
				</div>

				{/* 4 ações táticas do turno */}
				<div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
					{actions.map((action) => {
						const Icon = ACTION_ICON[action.id];
						return (
							<button
								key={action.id}
								type="button"
								onClick={() => handleActionClick(action)}
								className="group flex flex-col justify-between text-left rounded-xl border border-slate-800 bg-slate-900/85 hover:bg-slate-800 hover:border-blue-500/50 active:scale-[0.98] p-2.5 transition-all"
							>
								<div className="flex items-start justify-between gap-1.5">
									<span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-800 group-hover:bg-blue-500/20 text-blue-300 shrink-0">
										<Icon className="w-3.5 h-3.5" aria-hidden="true" />
									</span>
									<span className="text-[10px] font-mono text-slate-400">
										+{action.hours}h
									</span>
								</div>

								<div className="mt-1.5">
									<div className="text-xs font-bold text-white leading-tight line-clamp-1">
										{action.label}
									</div>
									<div className="text-[10px] text-slate-400 leading-tight line-clamp-1 mt-0.5">
										{action.subtitle}
									</div>
								</div>

								<div className="mt-2 flex items-center justify-between gap-1">
									<span className="text-[10px] font-mono font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
										{action.effectBadge}
									</span>
									{action.risk > 0 && (
										<span className="text-[10px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded">
											{action.risk}% risco
										</span>
									)}
								</div>
							</button>
						);
					})}
				</div>
			</div>
		</section>
	);
}
