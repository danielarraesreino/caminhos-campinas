import { useCallback, useEffect, useRef, useState } from "react";
import { useGameContext } from "@/contexts/GameContext";
import { STORY_ARCS } from "@/data/story-arcs";
import type { Dilemma } from "@/features/game-loop/dilemma-types";
import { GAME_DILEMMAS } from "@/features/game-loop/dilemmas";

export function useEventEngine() {
	const {
		activeDilemmaId,
		workTool,
		modifyStat,
		addMoney,
		advanceTime,
		markDilemmaResolved,
		setActiveDilemma,
		addBuff,
		removeBuff,
		setWorkTool,
		addToInventory,
		removeFromInventory,
		inventory,
		initPDU,
		updatePduStage,
		completePduStage,
		updateDocuments,
		setEmployedFormal,
		setFlag,
		activeArcId,
		history,
		resolvedDilemmas,
	} = useGameContext();

	const [activeDilemmaOverride, setActiveDilemmaOverride] =
		useState<Dilemma | null>(null);

	const activeDilemma =
		activeDilemmaOverride && activeDilemmaOverride.id === activeDilemmaId
			? activeDilemmaOverride
			: GAME_DILEMMAS.find((d) => d.id === activeDilemmaId);

	const isSettingDilemmaRef = useRef(false);
	const lastProcessedDilemmaIdRef = useRef<string | null>(null);
	const appliedOutcomeKeyRef = useRef<string | null>(null);

	// Inicia o primeiro dilema do arco APENAS em sessão realmente nova (sem dilemas resolvidos e sem histórico)
	useEffect(() => {
		if (isSettingDilemmaRef.current) return;
		if (activeDilemmaId) return;
		if (lastProcessedDilemmaIdRef.current !== null) return;
		if (resolvedDilemmas.length > 0 || history.length > 0) return;

		if (activeArcId) {
			const arcKey = activeArcId.toUpperCase().replace(/-/g, "_");
			const arc = STORY_ARCS[arcKey];
			const firstDilemma = arc?.dilemmaSequence?.[0];

			if (firstDilemma && !resolvedDilemmas.includes(firstDilemma)) {
				console.log(
					`[EventEngine] Iniciando arco "${arc.name}" com primeiro dilema: ${firstDilemma}`,
				);
				isSettingDilemmaRef.current = true;
				setActiveDilemma(firstDilemma);
				lastProcessedDilemmaIdRef.current = firstDilemma;
				setTimeout(() => {
					isSettingDilemmaRef.current = false;
				}, 100);
			}
		}
	}, [
		activeArcId,
		history.length,
		resolvedDilemmas,
		activeDilemmaId,
		setActiveDilemma,
	]);

	// Limpeza de Dilemas obsoletos ou IDs que não existem na versão atual
	useEffect(() => {
		if (isSettingDilemmaRef.current) return;
		if (activeDilemmaId === lastProcessedDilemmaIdRef.current) return;

		if (
			activeDilemmaId &&
			!activeDilemma &&
			activeDilemmaId !== "CREDITS_SCREEN" &&
			activeDilemmaId !== "RESTART_GAME"
		) {
			console.warn(
				`[EventEngine] Dilema obsoleto detectado (${activeDilemmaId}). Limpando estado...`,
			);
			isSettingDilemmaRef.current = true;
			setActiveDilemma(null);
			lastProcessedDilemmaIdRef.current = activeDilemmaId;
			setTimeout(() => {
				isSettingDilemmaRef.current = false;
			}, 100);
		}
	}, [activeDilemmaId, activeDilemma, setActiveDilemma]);

	// Limpa trava de aplicação ao trocar para um novo dilema
	useEffect(() => {
		if (!activeDilemmaId) {
			appliedOutcomeKeyRef.current = null;
		}
	}, [activeDilemmaId]);

	const lastTriggerRef = useRef<number>(0);

	const clearActiveDilemma = useCallback(() => {
		setActiveDilemmaOverride(null);
		setActiveDilemma(null);
	}, [setActiveDilemma]);

	const triggerDilemma = useCallback(
		(dilemmaOrId: string | Dilemma) => {
			const dilemmaId =
				typeof dilemmaOrId === "string" ? dilemmaOrId : dilemmaOrId.id;
			const now = Date.now();
			if (now - lastTriggerRef.current < 2000) {
				console.warn(
					`[EventEngine] Throttled dilemma '${dilemmaId}' (too fast)`,
				);
				return;
			}
			lastTriggerRef.current = now;
			appliedOutcomeKeyRef.current = null;
			if (typeof dilemmaOrId === "string") {
				setActiveDilemmaOverride(null);
			} else {
				setActiveDilemmaOverride(dilemmaOrId);
			}
			setActiveDilemma(dilemmaId);
		},
		[setActiveDilemma],
	);

	const applyDilemmaOutcome = useCallback(
		(optionIndex: number, outcome: "success" | "failure" = "success") => {
			if (!activeDilemma) return;
			const option = activeDilemma.options[optionIndex];
			if (!option) return;

			const guardKey = `${activeDilemma.id}:${optionIndex}:${outcome}`;
			if (appliedOutcomeKeyRef.current === activeDilemma.id) {
				return;
			}
			if (
				!activeDilemma.repeatable &&
				resolvedDilemmas.includes(activeDilemma.id)
			) {
				appliedOutcomeKeyRef.current = activeDilemma.id;
				return;
			}
			appliedOutcomeKeyRef.current = activeDilemma.id;
			void guardKey;

			markDilemmaResolved(activeDilemma.id);

			let effectToApply = option.effect || {};
			if (outcome === "failure" && option.effect_failure) {
				// biome-ignore lint/suspicious/noExplicitAny: Dynamic effect structure
				effectToApply = (option.effect_failure as any) || {};
			}

			// 1. Aplicar stats básicos imediatamente no HUD
			Object.entries(effectToApply).forEach(([key, value]) => {
				if (
					typeof value === "number" &&
					key !== "timeAdvance" &&
					key !== "money" &&
					key !== "addBuff" &&
					key !== "removeBuff" &&
					key !== "inventoryAdd" &&
					key !== "inventoryRemove" &&
					key !== "workToolUpdate" &&
					key !== "addiction_risk" &&
					key !== "trust_state"
				) {
					// biome-ignore lint/suspicious/noExplicitAny: key indexing
					modifyStat(key as any, value);
				}
			});

			// 2. Efeitos Especializados
			if (effectToApply.money) addMoney(effectToApply.money);
			if (effectToApply.timeAdvance)
				advanceTime(effectToApply.timeAdvance, { force: true });
			if (effectToApply.inventoryAdd)
				addToInventory(effectToApply.inventoryAdd);

			if (effectToApply.clearInventory) {
				inventory.forEach((item: { id: string }) => {
					removeFromInventory(item.id);
				});
			}

			if (effectToApply.inventoryRemove) {
				if (Array.isArray(effectToApply.inventoryRemove)) {
					effectToApply.inventoryRemove.forEach((id: string) => {
						removeFromInventory(id);
					});
				} else if (typeof effectToApply.inventoryRemove === "string") {
					removeFromInventory(effectToApply.inventoryRemove);
				}
			}

			// 3. Efeitos Sociais
			if (effectToApply.addBuff) addBuff(effectToApply.addBuff);
			if (effectToApply.removeBuff) removeBuff(effectToApply.removeBuff);
			if (effectToApply.workToolUpdate) {
				setWorkTool({
					...workTool,
					...effectToApply.workToolUpdate,
					// biome-ignore lint/suspicious/noExplicitAny: dynamic spread
				} as any);
			}

			if (effectToApply.documentsUpdate) {
				updateDocuments(effectToApply.documentsUpdate);
			}

			if (effectToApply.addiction_risk) {
				modifyStat("addiction", effectToApply.addiction_risk);
			}

			if (effectToApply.trust_state) {
				modifyStat("trust", effectToApply.trust_state);
			}

			if (effectToApply.cycle_repeat) {
				advanceTime(2160, { force: true });
				modifyStat("money", -10000);
				inventory.forEach((item: { id: string }) => {
					removeFromInventory(item.id);
				});
			}

			if (effectToApply.employed_formal !== undefined) {
				setEmployedFormal(effectToApply.employed_formal);
			}

			if (option.action === "SET_FLAG" && option.flag) {
				setFlag(option.flag, true);
				if (option.flag === "quest_rg_started") {
					initPDU("TRABALHO");
				}
			}

			if (option.pduAction) {
				const { type, value } = option.pduAction;
				if (type === "INIT") {
					initPDU(value as any);
				} else if (type === "NEXT_STAGE") {
					updatePduStage(value);
				} else if (type === "COMPLETE_STAGE") {
					completePduStage(value);
				}
			}
		},
		[
			activeDilemma,
			resolvedDilemmas,
			markDilemmaResolved,
			modifyStat,
			addMoney,
			advanceTime,
			addToInventory,
			inventory,
			removeFromInventory,
			addBuff,
			removeBuff,
			setWorkTool,
			workTool,
			updateDocuments,
			setEmployedFormal,
			setFlag,
			initPDU,
			updatePduStage,
			completePduStage,
		],
	);

	const advanceDilemma = useCallback(
		async (optionIndex: number, outcome: "success" | "failure" = "success") => {
			if (isSettingDilemmaRef.current || !activeDilemma) return;
			isSettingDilemmaRef.current = true;
			try {
				const option = activeDilemma.options[optionIndex];
				if (!option) return;

				// Garante aplicação caso o chamador venha do fluxo legado sem pré-aplicação
				applyDilemmaOutcome(optionIndex, outcome);

				setActiveDilemmaOverride(null);
				if (option.nextDilemmaId) {
					appliedOutcomeKeyRef.current = null;
					await new Promise((resolve) => setTimeout(resolve, 60));
					setActiveDilemma(option.nextDilemmaId);
				} else {
					setActiveDilemma(null);
				}
			} finally {
				isSettingDilemmaRef.current = false;
			}
		},
		[activeDilemma, applyDilemmaOutcome, setActiveDilemma],
	);

	const resolveDilemma = useCallback(
		async (optionIndex: number, outcome: "success" | "failure" = "success") => {
			applyDilemmaOutcome(optionIndex, outcome);
			await advanceDilemma(optionIndex, outcome);
		},
		[applyDilemmaOutcome, advanceDilemma],
	);

	return {
		activeDilemma,
		applyDilemmaOutcome,
		advanceDilemma,
		resolveDilemma,
		clearActiveDilemma,
		triggerDilemma,
	};
}
