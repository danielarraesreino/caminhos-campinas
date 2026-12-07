import { useCallback, useEffect, useRef, useState } from "react";
import { useGameContext } from "@/contexts/GameContext";
import { useModalQueue } from "@/contexts/ModalQueueContext";
import { useHaptics } from "@/hooks/useHaptics";
import { DilemmaManager } from "./DilemmaManager";
import { GAME_DILEMMAS } from "./dilemmas"; // Unified import source
import { FactionSystem } from "./FactionSystem";
import { WeatherSystem } from "./WeatherSystem";

const dilemmaManager = new DilemmaManager(GAME_DILEMMAS);

// Coordenadas do Centro de Campinas (Largo do Rosário/13 de Maio)
const CENTER_COORDS = { lat: -22.9055, lng: -47.0608 };
const IDLE_THRESHOLD = 3;

const getSanityDecayMultiplier = (stigma: number) => 1 + stigma / 100;

/**
 * DEMO_MODE Configuration
 *
 * @description
 * Controls whether the game runs in demonstration mode with adjusted mechanics
 * for showcasing and testing purposes. This mode is designed for presentations,
 * demos, and initial user experiences where harsh game mechanics might be
 * frustrating or counterproductive.
 *
 * @effects When DEMO_MODE is enabled (true):
 *
 * 1. **Confiscation Disabled**
 *    - "O Rapa" (municipal confiscation) chance reduced from 2% to 0%
 *    - Players won't lose their work tools unexpectedly
 *    - Prevents frustration during demos and first-time gameplay
 *
 * 2. **Reduced Sanity Decay**
 *    - Sanity decay rate reduced by 50%
 *    - Makes the game more forgiving for learning mechanics
 *    - Allows players to explore without immediate mental health crisis
 *
 * 3. **Slower Game Loop**
 *    - Game tick interval: 30 seconds (vs 10 seconds in production)
 *    - Gives players more time to read and understand events
 *    - Reduces pressure during demonstrations
 *
 * @production
 * For public release, set DEMO_MODE = false to enable full simulation realism.
 * The realistic mechanics are crucial for the educational impact of the game.
 *
 * @see https://github.com/your-repo/docs/demo-mode.md for full documentation
 */
const DEMO_MODE = false;

/**
 * Confiscation Event Probability
 *
 * Determines the chance of "O Rapa" (municipal confiscation) occurring.
 * In DEMO_MODE, this is disabled to prevent frustration.
 * In production, 2% chance per game tick represents realistic risk.
 */
const getConfiscationChance = () => {
	// [DEMO_MODE] Disable 'O Rapa' (confiscation) to avoid frustration
	return DEMO_MODE ? 0 : 0.01;
};

// biome-ignore lint/suspicious/noExplicitAny: legacy workTool type
const processRandomEvents = (state: { dignity: number; workTool: any }) => {
	const chance = getConfiscationChance();
	if (Math.random() < chance) {
		return {
			workTool: { ...state.workTool, isConfiscated: true },
			dignity: state.dignity - 15,
		};
	}
	return null;
};

export function useGameLoop() {
	const {
		day,
		time,
		health,
		hunger,
		hygiene,
		sanity,
		energy,
		dignity,
		socialStigma,
		activeBuffs,
		modifyStat,
		advanceTime,
		activeDilemmaId,
		setActiveDilemma,
		resolvedDilemmas,
		isPaused,
		avatar,
		inventory,
		workTool,
		setWorkTool,
		isAtShelter,
		userPosition,
		addBuff, // Single declaration
		removeBuff,
		phoneBattery,
		pdu,
		documents,
		flags,
		hasHydrated,
		weather,
		factions,
		setWeather,
		modifyFactionInfluence,
		allostaticLoad,
	} = useGameContext();

	// [NEW] ModalQueue Integration
	const { enqueueDilemma } = useModalQueue();

	// Refs to prevent effects running on every render
	const lastHourRef = useRef<number | null>(null);
	// [NEW] Initialization throttle - prevents "metralhadora caótica"
	const [gameInitialized, setGameInitialized] = useState(false);
	const { triggerImpact, triggerWarning } = useHaptics();

	const [timeInLocation, setTimeInLocation] = useState(0);
	const [lastPosition, setLastPosition] = useState<[number, number] | null>(
		null,
	);

	// [NEW] 2-second initialization delay to prevent tutorial overlap
	useEffect(() => {
		if (hasHydrated && !gameInitialized) {
			const timer = setTimeout(() => {
				setGameInitialized(true);
				console.log(
					"[GameLoop] Initialization throttle complete - ready to process events",
				);
			}, 2000); // 2s delay
			return () => clearTimeout(timer);
		}
	}, [hasHydrated, gameInitialized]);

	// [NEW] Set data-game-ready flag for E2E tests
	useEffect(() => {
		if (typeof document !== "undefined" && gameInitialized && hasHydrated) {
			document.body.setAttribute("data-game-ready", "true");
			console.log("[GameLoop] Game ready flag set for E2E tests");
		}
	}, [gameInitialized, hasHydrated]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: Game loop logic depends on specific ticks
	useEffect(() => {
		// 🛡️ Guard: Wait for ecosystem
		if (!hasHydrated || isPaused) return;

		if (userPosition && lastPosition) {
			const dist = Math.sqrt(
				(userPosition[0] - lastPosition[0]) ** 2 +
					(userPosition[1] - lastPosition[1]) ** 2,
			);
			if (dist < 0.001) {
				setTimeInLocation((prev) => prev + 1);
			} else {
				setTimeInLocation(0);
				setLastPosition(userPosition);
			}
		} else if (userPosition) {
			setLastPosition(userPosition);
		}
	}, [time]);

	useEffect(() => {
		if (userPosition) {
			const distToCenter = Math.sqrt(
				(userPosition[0] - CENTER_COORDS.lat) ** 2 +
					(userPosition[1] - CENTER_COORDS.lng) ** 2,
			);
			if (distToCenter < 0.005 && timeInLocation >= IDLE_THRESHOLD) {
				setActiveDilemma("enquadro_13_maio");
				setTimeInLocation(0);
			}
		}
	}, [timeInLocation, userPosition, setActiveDilemma]);

	useEffect(() => {
		dilemmaManager.updateResolved(resolvedDilemmas);
	}, [resolvedDilemmas]);

	const checkBattery = useCallback(() => {
		if (phoneBattery <= 0) {
			if (!activeBuffs.includes("SEM_BATERIA")) addBuff("SEM_BATERIA");
		} else {
			if (activeBuffs.includes("SEM_BATERIA")) removeBuff("SEM_BATERIA");
		}
	}, [phoneBattery, activeBuffs, addBuff, removeBuff]);

	const loopStateRef = useRef({
		dignity,
		workTool,
		inventory,
		activeBuffs,
		weather,
		isAtShelter,
		pdu,
		allostaticLoad,
		flags,
		avatar,
		socialStigma,
		checkBattery,
		modifyStat,
		advanceTime,
		setWorkTool,
		triggerImpact,
		triggerWarning,
	});
	loopStateRef.current = {
		dignity,
		workTool,
		inventory,
		activeBuffs,
		weather,
		isAtShelter,
		pdu,
		allostaticLoad,
		flags,
		avatar,
		socialStigma,
		checkBattery,
		modifyStat,
		advanceTime,
		setWorkTool,
		triggerImpact,
		triggerWarning,
	};

	const hasAvatar = Boolean(avatar);

	useEffect(() => {
		// 🛡️ Guard: Wait for ecosystem and avatar
		if (!hasHydrated || isPaused || !hasAvatar) return;

		const interval = setInterval(
			() => {
				const cur = loopStateRef.current;
				let hngDecay = 2;
				let hygDecay = 1;
				let enrDecay = 1;
				let snyDecay = 0.5 * getSanityDecayMultiplier(cur.socialStigma);

				// [PDU MODE] Reduce decay when in PDU program (mode acolhido)
				if (cur.pdu.isActive) {
					hngDecay *= 0.5;
					hygDecay *= 0.5;
					console.log("[GameLoop] PDU ativo - decaimento reduzido em 50%");
				}

				if (cur.avatar) {
					if (cur.avatar.ageRange === "jovem") hngDecay += 0.1;
					if (cur.avatar.ageRange === "idoso") enrDecay += 0.1;
					if (cur.avatar.timeOnStreet === "recente") snyDecay += 0.1;
					if (cur.avatar.timeOnStreet === "veterano") {
						snyDecay = Math.max(0, snyDecay - 0.2);
						cur.modifyStat("health", -0.2);
					}

					const totalWeight = cur.inventory.reduce(
						(acc: number, i: { weight: number }) => acc + i.weight,
						0,
					);
					if (totalWeight > 10 && cur.workTool.type !== "CARRINHO_RECICLAGEM")
						enrDecay += 0.3;

					if (cur.activeBuffs.includes("DESMOTIVADO")) {
						enrDecay *= 2.0;
					}

					const weatherEffects = WeatherSystem.applyWeatherEffects(
						cur.weather,
						cur.isAtShelter,
						cur.inventory,
					);
					snyDecay += weatherEffects.sanityDrain;
					hngDecay += weatherEffects.healthDrain * 0.5; // Example mapping
					cur.modifyStat("health", -weatherEffects.healthDrain);
					enrDecay += weatherEffects.energyDrain;

					// [DEMO_MODE] Reduce sanity decay
					if (DEMO_MODE) {
						snyDecay *= 0.5;
					}

					if (cur.flags.tem_cachorro) {
						snyDecay *= 0.6; // Reduces passive Sanity decay by 40%
						hngDecay *= 1.3; // Increases Hunger decay by 30%
					}

					// Allostatic Load multiplies stat decay
					const allostaticMultiplier = 1 + cur.allostaticLoad / 100;
					hngDecay *= allostaticMultiplier;
					hygDecay *= allostaticMultiplier;
					enrDecay *= allostaticMultiplier;
					snyDecay *= allostaticMultiplier;

					cur.modifyStat("hunger", -hngDecay);
					cur.modifyStat("hygiene", -hygDecay);
					cur.modifyStat("energy", -enrDecay);
					cur.modifyStat("sanity", -snyDecay);
					cur.modifyStat("phoneBattery", -5);

					// Haptic Feedback for critical decay
					if (snyDecay > 1 || hngDecay > 3) cur.triggerWarning();

					const rand = processRandomEvents({
						dignity: cur.dignity,
						workTool: cur.workTool,
					});
					if (rand) {
						if (rand.workTool) cur.setWorkTool(rand.workTool);
						if (rand.dignity) {
							cur.modifyStat("dignity", rand.dignity - cur.dignity);
							cur.triggerImpact(); // Bad event
						}
					}

					cur.checkBattery();
					cur.advanceTime(1);
				}
			},
			DEMO_MODE ? 60000 : 45000,
		); // 45s para manter ritmo tático sem atropelar leitura
		return () => clearInterval(interval);
	}, [hasHydrated, isPaused, hasAvatar]);

	useEffect(() => {
		if (!hasHydrated || !gameInitialized || !avatar) return;

		// Run on mount or when time OR hydration status changes
		if (lastHourRef.current === null || time !== lastHourRef.current) {
			console.log(
				`[GameLoop] 🕒 Hour changed to ${time}. Triggering systemic event check.`,
			);

			// 1. Weather Update
			const newWeather = WeatherSystem.generateForecast(weather);
			if (
				newWeather.condition !== weather.condition ||
				newWeather.durationHours !== weather.durationHours
			) {
				setWeather(newWeather);
			}

			// 2. Factions Update
			const factionChanges = FactionSystem.getPassiveInfluenceChanges(factions);
			factionChanges.forEach((change) => {
				modifyFactionInfluence(change.faction, change.amount);
			});

			checkSystemicEvents(time);
			lastHourRef.current = time;
		}

		function checkSystemicEvents(currentHour: number) {
			// 🛡️ Guard: No events if already a dilemma is active
			if (activeDilemmaId) {
				console.log(
					`[GameLoop] Skipping dilemma check. activeDilemmaId: ${activeDilemmaId}`,
				);
				return;
			}

			// 🛡️ Guard: Wait for initialization throttle
			if (!gameInitialized) {
				console.log("[GameLoop] Skipping - initialization throttle active");
				return;
			}

			console.log(
				`[GameLoop] Running findTriggeredDilemma at hour ${currentHour}`,
			);

			try {
				dilemmaManager.updateResolved(resolvedDilemmas);
				const triggered = dilemmaManager.findTriggeredDilemma({
					day,
					time: currentHour,
					health,
					hunger,
					hygiene,
					sanity,
					energy,
					socialStigma,
					userPosition,
					timeInLocation,
					activeDilemmaId,
					phoneBattery,
					avatar,
					inventory,
					workTool,
					activeBuffs,
					documents,
					flags,
				});

				if (triggered) {
					// [NEW] Calculate priority based on player state
					let priority = 5; // default

					// Critical health/hunger = max priority
					if (health < 20 || hunger < 20) priority = 10;
					else if (sanity < 30) priority = 8;
					else if (triggered.intensity === "HIGH") priority = 7;
					else if (triggered.aspect === "FOOD" || triggered.aspect === "HEALTH")
						priority = 6;

					console.log(
						`[GameLoop] Enqueueing dilemma '${triggered.id}' with priority ${priority}`,
					);

					// [CHANGED] Use ModalQueue instead of direct trigger
					enqueueDilemma(triggered, priority);
					return;
				}

				if (currentHour >= 22 || currentHour < 5) {
					if (!isAtShelter) {
						const hasCardboard = inventory.some(
							(i: { name: string }) => i.name === "Papelão",
						);
						modifyStat("health", hasCardboard ? -1 : -3);
						modifyStat("sanity", hasCardboard ? -1 : -3);
					}
				}

				if (activeBuffs.includes("SEDADO_CAPS")) modifyStat("energy", -5);

				// [NEW] PDU Victory Check
				if (pdu.isActive && pdu.objective) {
					const isVictoryTrabalho =
						pdu.objective === "TRABALHO" &&
						pdu.completedStages.includes("cadastro_cpat");
					const isVictoryFamilia =
						pdu.objective === "FAMILIA" &&
						pdu.completedStages.includes("contato_telefonico");

					if (
						isVictoryTrabalho &&
						!resolvedDilemmas.includes("pdu_victory_trabalho")
					) {
						setActiveDilemma("pdu_victory_trabalho");
					}
					if (
						isVictoryFamilia &&
						!resolvedDilemmas.includes("pdu_victory_familia")
					) {
						setActiveDilemma("pdu_victory_familia");
					}
				}
			} catch (error) {
				// 🛡️ Safe Fail: Log but don't crash
				console.warn("⚠️ Game Loop Warning: Failed to check events", error);
			}
		}
	}, [
		day,
		time,
		activeDilemmaId,
		health,
		hunger,
		hygiene,
		sanity,
		energy,
		activeBuffs,
		isAtShelter,
		inventory,
		setActiveDilemma,
		modifyStat,
		socialStigma,
		userPosition,
		phoneBattery,
		timeInLocation,
		pdu,
		resolvedDilemmas,
		documents,
		flags,
		avatar,
		hasHydrated,
		workTool, // [CHANGED] Use ModalQueue instead of direct trigger
		enqueueDilemma,
		gameInitialized,
		weather,
		factions,
		setWeather,
		modifyFactionInfluence,
	]);

	return {
		isRaining: weather.condition === "RAIN",
		batteryLevel: phoneBattery / 100,
	};
}
