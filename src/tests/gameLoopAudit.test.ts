import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { DilemmaManager } from "@/features/game-loop/DilemmaManager";
import type { Dilemma } from "@/features/game-loop/dilemma-types";
import { GAME_DILEMMAS } from "@/features/game-loop/dilemmas";
import { checkGameOver } from "@/features/game-loop/gameOverConditions";
import {
	buildDilemmaVoiceScript,
	getDilemmaAudioUrl,
	getDilemmaConsequenceAudioUrl,
} from "@/features/game-loop/narrationHelpers";
import {
	PATH_OBSTACLES,
	rollPathObstacle,
} from "@/features/game-loop/pathObstacles";
import {
	ACTION_OPTION_AUDIO_SCRIPTS,
	ACTION_OUTCOME_AUDIO_SCRIPTS,
	getDailyMission,
	getDayPeriod,
	getTurnActions,
	resolveTurnAction,
} from "@/features/game-loop/turnActions";
import { resolveFormacaoMediaUrl } from "@/lib/formacaoMediaUrl";
import { playProceduralSfx } from "@/services/SoundEngine";
import type { Avatar, GameState } from "@/types/GameState";

const baseAvatar: Avatar = {
	name: "Carlos",
	gender: "masculino",
	ethnicity: "pardo",
	ageRange: "adulto",
	timeOnStreet: "recente",
	startingSkill: "nenhuma",
};

function makeState(overrides: Record<string, unknown> = {}) {
	return {
		day: 2,
		time: 12,
		health: 80,
		hunger: 80,
		hygiene: 80,
		sanity: 80,
		energy: 80,
		dignity: 50,
		money: 10,
		socialStigma: 10,
		avatar: baseAvatar,
		inventory: [],
		workTool: {
			type: null,
			condition: 100,
			capacity: 0,
			riskFactor: 0,
			isConfiscated: false,
		},
		activeBuffs: [],
		documents: {
			hasRG: false,
			hasCPF: true,
			hasCarteiraTrabalho: false,
			hasComprovanteResidencia: false,
		},
		flags: {},
		activeDilemmaId: null,
		resolvedDilemmas: [],
		phoneBattery: 100,
		userPosition: null as [number, number] | null,
		timeInLocation: 0,
		weather: {
			condition: "CLEAR" as const,
			temperature: 24,
			durationHours: 1,
		},
		...overrides,
	};
}

describe("Auditoria de Gatilhos e Simulação 72h do Motor do Jogo", () => {
	it("nunca dispara dilemas CHAIN passivamente e respeita CHAIN_STEP + requiredFlag", () => {
		const dilemmas: Dilemma[] = [
			{
				id: "only_chain",
				title: "Chain Puro",
				description: "Só pode abrir via nextDilemmaId",
				trigger: { type: "CHAIN", value: 0 },
				options: [],
			},
			{
				id: "step_needs_prev",
				title: "Passo 2",
				description: "Precisa do passo 1",
				trigger: { type: "CHAIN_STEP", value: 0, prev_id: "step_1" },
				options: [],
			},
			{
				id: "needs_flag",
				title: "Com Flag",
				description: "Precisa flag ativa",
				trigger: { type: "RANDOM", value: 1 },
				conditions: { requiredFlag: "quest_rg_started" },
				options: [],
			},
		];

		const mgr = new DilemmaManager(dilemmas);
		for (let i = 0; i < 15; i++) {
			expect(mgr.findTriggeredDilemma(makeState())).toBeNull();
		}

		// Agora ativa a flag em state.flags
		const withFlag = mgr.findTriggeredDilemma(
			makeState({ flags: { quest_rg_started: true } }),
		);
		expect(withFlag?.id).toBe("needs_flag");

		// Agora resolve step_1 -> CHAIN_STEP libera e ganha prioridade máxima
		mgr.updateResolved(["step_1", "needs_flag"]);
		const withStep = mgr.findTriggeredDilemma(makeState());
		expect(withStep?.id).toBe("step_needs_prev");
	});

	it("avalia HUNGER_LOW, HYGIENE_LOW, SOCIAL_STIGMA_HIGH, TIME_SPECIFIC e LOCATION com raio real", () => {
		const targetLat = -22.898;
		const targetLng = -47.052;
		const dilemmas: Dilemma[] = [
			{
				id: "hunger_low",
				title: "Fome",
				description: "Fome crítica",
				trigger: { type: "HUNGER_LOW", value: 20 },
				options: [],
			},
			{
				id: "hygiene_low",
				title: "Higiene",
				description: "Higiene baixa",
				trigger: { type: "HYGIENE_LOW", value: 30 },
				options: [],
			},
			{
				id: "stigma_high",
				title: "Estigma",
				description: "Estigma alto",
				trigger: { type: "SOCIAL_STIGMA_HIGH", value: 80 },
				options: [],
			},
			{
				id: "madrugada_time",
				title: "Madrugada",
				description: "Perto da meia-noite",
				trigger: { type: "TIME_SPECIFIC", value: 0.5 },
				options: [],
			},
			{
				id: "cambui_local",
				title: "Local",
				description: "Raio 500m",
				trigger: { type: "LOCATION", value: 1 },
				location_trigger: { lat: targetLat, lng: targetLng, radius: 500 },
				options: [],
			},
		];

		const mgr = new DilemmaManager(dilemmas);

		// Estado saudável longe do local e ao meio-dia -> nada dispara
		expect(mgr.findTriggeredDilemma(makeState({ time: 12 }))).toBeNull();

		// HUNGER_LOW
		expect(mgr.findTriggeredDilemma(makeState({ hunger: 15 }))?.id).toBe(
			"hunger_low",
		);
		mgr.updateResolved(["hunger_low"]);

		// HYGIENE_LOW
		expect(mgr.findTriggeredDilemma(makeState({ hygiene: 25 }))?.id).toBe(
			"hygiene_low",
		);
		mgr.updateResolved(["hunger_low", "hygiene_low"]);

		// SOCIAL_STIGMA_HIGH
		expect(mgr.findTriggeredDilemma(makeState({ socialStigma: 85 }))?.id).toBe(
			"stigma_high",
		);
		mgr.updateResolved(["hunger_low", "hygiene_low", "stigma_high"]);

		// TIME_SPECIFIC circular (23.5h está a 1h de 0.5h)
		expect(mgr.findTriggeredDilemma(makeState({ time: 23.5 }))?.id).toBe(
			"madrugada_time",
		);
		mgr.updateResolved([
			"hunger_low",
			"hygiene_low",
			"stigma_high",
			"madrugada_time",
		]);

		// LOCATION fora do raio vs dentro do raio
		expect(
			mgr.findTriggeredDilemma(makeState({ userPosition: [-22.95, -47.1] })),
		).toBeNull();
		expect(
			mgr.findTriggeredDilemma(
				makeState({ userPosition: [targetLat, targetLng] }),
			)?.id,
		).toBe("cambui_local");
	});

	it("avalia STATUS com trigger.condition via checkConditionExpression", () => {
		const conditional: Dilemma[] = [
			{
				id: "women_only_status",
				title: "Status Feminino",
				description: "Teste expressão",
				trigger: {
					type: "STATUS",
					value: 0,
					condition: "state.avatar.gender === 'feminino'",
				},
				options: [],
			},
		];
		const mgr = new DilemmaManager(conditional);

		expect(mgr.findTriggeredDilemma(makeState())).toBeNull();
		expect(
			mgr.findTriggeredDilemma(
				makeState({ avatar: { ...baseAvatar, gender: "feminino" } }),
			)?.id,
		).toBe("women_only_status");
	});

	it("adapta Bom Prato para horários 08h, 12h, 16h e 20h e simula 72h sobre os 91 dilemas reais sem vazamento de CHAIN", () => {
		const realMgr = new DilemmaManager(GAME_DILEMMAS);

		const intro08 = realMgr.findTriggeredDilemma(
			makeState({ day: 1, time: 8 }),
		);
		const intro12 = realMgr.findTriggeredDilemma(
			makeState({ day: 1, time: 12 }),
		);
		const intro16 = realMgr.findTriggeredDilemma(
			makeState({ day: 1, time: 16 }),
		);
		const intro20 = realMgr.findTriggeredDilemma(
			makeState({ day: 1, time: 20 }),
		);

		expect(intro08?.options[0]?.label.toLowerCase()).toContain("café");
		expect(intro12?.options[0]?.label.toLowerCase()).toContain("almoço");
		expect(intro16?.options[0]?.label.toLowerCase()).toContain("fechado");
		expect(intro20?.options[0]?.label.toLowerCase()).toContain("fechou");

		// Simulação de 72 horas corridas
		const resolved = new Set<string>();
		const chainIds = new Set(
			GAME_DILEMMAS.filter((d) => d.trigger?.type === "CHAIN").map((d) => d.id),
		);
		const nonRepeatableIds = new Set(
			GAME_DILEMMAS.filter((d) => !d.repeatable).map((d) => d.id),
		);
		const nonRepeatableSeen = new Set<string>();

		for (let hourTick = 0; hourTick < 72; hourTick++) {
			const day = 1 + Math.floor((8 + hourTick) / 24);
			const time = (8 + hourTick) % 24;
			realMgr.updateResolved(Array.from(resolved));

			const triggered = realMgr.findTriggeredDilemma(
				makeState({
					day,
					time,
					hunger: hourTick % 12 === 0 ? 18 : 65,
					hygiene: hourTick % 18 === 0 ? 25 : 70,
					socialStigma: hourTick > 40 ? 82 : 20,
					userPosition: [-22.9055, -47.0608],
					resolvedDilemmas: Array.from(resolved),
				}),
			);

			if (triggered) {
				expect(chainIds.has(triggered.id)).toBe(false);
				if (nonRepeatableIds.has(triggered.id)) {
					expect(nonRepeatableSeen.has(triggered.id)).toBe(false);
					nonRepeatableSeen.add(triggered.id);
				}
				resolved.add(triggered.id);
			}
		}

		expect(resolved.has("intro_acordar_praca")).toBe(true);
		expect(resolved.size).toBeGreaterThan(3);
	});

	it("SoundEngine.playProceduralSfx é SSR-safe sem AudioContext", () => {
		expect(() => playProceduralSfx("click")).not.toThrow();
		expect(playProceduralSfx("positive")).toBe(false);
	});
});

describe("Turnos Ativos, Conclusão 72h, Paisagem Sonora e Cloudflare R2", () => {
	const originalR2 = process.env.NEXT_PUBLIC_R2_MEDIA_URL;
	const originalAssets = process.env.NEXT_PUBLIC_ASSETS_URL;

	afterEach(() => {
		process.env.NEXT_PUBLIC_R2_MEDIA_URL = originalR2;
		process.env.NEXT_PUBLIC_ASSETS_URL = originalAssets;
	});

	it("adapta ações de alimentação (Bom Prato aberto vs fechado), descanso (chuva vs seguro) e resolve trabalho", () => {
		const almoco = getTurnActions({
			time: 12,
			money: 10,
			weather: { condition: "CLEAR", temperature: 25, durationHours: 1 },
			isAtShelter: false,
			workTool: {
				type: null,
				condition: 100,
				capacity: 0,
				riskFactor: 0,
				isConfiscated: false,
			},
			energy: 80,
		});
		expect(almoco[0]?.variant).toBe("bom_prato");
		expect(almoco[0]?.costMoney).toBe(1);
		expect(almoco[2]?.variant).toBe("centro_pop");
		expect(almoco[3]?.hours).toBe(4);

		const madrugadaChuva = getTurnActions({
			time: 22,
			money: 10,
			weather: { condition: "RAIN", temperature: 16, durationHours: 2 },
			isAtShelter: false,
			workTool: {
				type: "CARRINHO_RECICLAGEM",
				condition: 100,
				capacity: 30,
				riskFactor: 0,
				isConfiscated: false,
			},
			energy: 40,
		});
		expect(madrugadaChuva[0]?.variant).toBe("doacao");
		expect(madrugadaChuva[1]?.effectBadge).toContain("+R$ 18");
		expect(madrugadaChuva[2]?.variant).toBe("upa_noturno");
		expect(madrugadaChuva[3]?.hours).toBe(6);
		expect(madrugadaChuva[3]?.variant).toBe("chuva_exposta");

		const workWin = resolveTurnAction(
			almoco[1],
			{
				time: 12,
				money: 10,
				weather: { condition: "CLEAR", temperature: 25, durationHours: 1 },
				isAtShelter: false,
				workTool: {
					type: null,
					condition: 100,
					capacity: 0,
					riskFactor: 0,
					isConfiscated: false,
				},
				energy: 80,
				pdu: {
					isActive: false,
					objective: null,
					currentStageId: "",
					completedStages: [],
					stressLevel: 0,
				},
			},
			() => 0.9,
		);
		expect(workWin.success).toBe(true);
		expect(workWin.moneyDelta).toBe(14);

		const workFail = resolveTurnAction(
			almoco[1],
			{
				time: 12,
				money: 10,
				weather: { condition: "CLEAR", temperature: 25, durationHours: 1 },
				isAtShelter: false,
				workTool: {
					type: null,
					condition: 100,
					capacity: 0,
					riskFactor: 0,
					isConfiscated: false,
				},
				energy: 80,
				pdu: {
					isActive: false,
					objective: null,
					currentStageId: "",
					completedStages: [],
					stressLevel: 0,
				},
			},
			() => 0.05,
		);
		expect(workFail.success).toBe(false);
		expect(workFail.moneyDelta).toBe(4);
		expect(getDayPeriod(22).isNight).toBe(true);
		expect(getDayPeriod(12).label).toBe("Almoço");
	});

	it("calcula missão diária e conclui desafio 72h no Dia 4", () => {
		const mission1 = getDailyMission({
			day: 1,
			hunger: 75,
			money: 10,
			dignity: 50,
			health: 90,
			pdu: {
				isActive: false,
				objective: null,
				currentStageId: "",
				completedStages: [],
				stressLevel: 0,
			},
			resolvedDilemmas: ["intro_acordar_praca"],
		});
		expect(mission1.completed).toBe(true);
		expect(mission1.progressPct).toBe(100);

		const stateDia4: GameState = {
			...makeState({ day: 4, money: 28, dignity: 65, health: 70 }),
			money: 28,
			hunger: 60,
			hygiene: 60,
			sanity: 65,
			energy: 60,
			stabilityGap: 20,
			pdu: {
				isActive: true,
				objective: "TRABALHO",
				currentStageId: "entrevista_inicial",
				completedStages: [],
				stressLevel: 0,
			},
			socialThermometer: { fome: 0, higiene: 0, violencia: 0, saude: 0 },
			scheduledEvents: [],
			isAtShelter: true,
			isPaused: false,
			addiction: 0,
			trust: 60,
			employed_formal: false,
			citizenship: 20,
			knowledge: 20,
			score: 0,
			security: 20,
			history: [],
			activeArcId: null,
			isProcessingGameOver: false,
			hasHydrated: true,
			factions: {
				MUTUAL_AID: 10,
				INFORMAL_ECONOMY: 10,
				INSTITUTIONAL: 10,
				TERRITORIAL: 10,
			},
			allostaticLoad: 0,
			notoriety: 0,
			criticalHealth: false,
		};

		const res = checkGameOver(stateDia4);
		expect(res.isGameOver).toBe(true);
		expect(res.reason).toBe("DESAFIO_72H_CONCLUIDO");
		expect(res.narrative).toContain("Autonomia em Construção");
	});

	it("removeu WAVs de chiado antigo e gerou os 4 loops MP3 suaves", () => {
		const soundsDir = path.join(process.cwd(), "public", "sounds");
		expect(fs.existsSync(path.join(soundsDir, "rain_heavy.wav"))).toBe(false);
		expect(fs.existsSync(path.join(soundsDir, "traffic.wav"))).toBe(false);
		expect(fs.existsSync(path.join(soundsDir, "rain_soft.mp3"))).toBe(true);
		expect(fs.existsSync(path.join(soundsDir, "city_day.mp3"))).toBe(true);
		expect(fs.existsSync(path.join(soundsDir, "city_night.mp3"))).toBe(true);
		expect(fs.existsSync(path.join(soundsDir, "heartbeat_soft.mp3"))).toBe(
			true,
		);
	});

	it("resolveFormacaoMediaUrl alterna entre fallback local e domínio Cloudflare R2", () => {
		delete process.env.NEXT_PUBLIC_R2_MEDIA_URL;
		delete process.env.NEXT_PUBLIC_ASSETS_URL;
		expect(resolveFormacaoMediaUrl("/formacao-midias/m1/video.mp4")).toBe(
			"/formacao-midias/m1/video.mp4",
		);

		process.env.NEXT_PUBLIC_R2_MEDIA_URL =
			"https://midias.caminhos-cps.social/";
		expect(resolveFormacaoMediaUrl("/formacao-midias/m1/video.mp4")).toBe(
			"https://midias.caminhos-cps.social/formacao-midias/m1/video.mp4",
		);
		expect(resolveFormacaoMediaUrl("https://cdn.example.org/custom.mp4")).toBe(
			"https://cdn.example.org/custom.mp4",
		);
	});
});

describe("Robô Simulador 72h — Auditoria Integral de Áudio (Opções, Intermediários e Desfechos)", () => {
	const publicDir = path.join(process.cwd(), "public");
	const toDiskPath = (urlPath: string) =>
		path.join(publicDir, urlPath.replace(/^\/+/, ""));

	it("garante 100% de cobertura em disco dos 91 dilemas (com opções), 193 desfechos e 18 áudios de ação", () => {
		const missing: string[] = [];

		for (const dilemma of GAME_DILEMMAS) {
			const script = buildDilemmaVoiceScript(dilemma);
			expect(script).toContain(dilemma.title);
			expect(script).toContain(dilemma.description);
			for (let idx = 0; idx < dilemma.options.length; idx++) {
				const opt = dilemma.options[idx];
				expect(script).toContain(`Opção ${idx + 1}: ${opt.label}`);

				const okPath = toDiskPath(
					getDilemmaConsequenceAudioUrl(dilemma, idx, "success"),
				);
				if (!fs.existsSync(okPath) || fs.statSync(okPath).size <= 1000) {
					missing.push(okPath);
				}

				if (opt.consequence_failure) {
					const failPath = toDiskPath(
						getDilemmaConsequenceAudioUrl(dilemma, idx, "failure"),
					);
					if (!fs.existsSync(failPath) || fs.statSync(failPath).size <= 1000) {
						missing.push(failPath);
					}
				}
			}

			const dilemmaAudio = toDiskPath(getDilemmaAudioUrl(dilemma.id));
			if (
				!fs.existsSync(dilemmaAudio) ||
				fs.statSync(dilemmaAudio).size <= 2000
			) {
				missing.push(dilemmaAudio);
			}
		}

		for (const variant of Object.keys(ACTION_OPTION_AUDIO_SCRIPTS)) {
			const optAudio = path.join(
				publicDir,
				"audio",
				"acoes",
				"opcoes",
				`${variant}.mp3`,
			);
			if (!fs.existsSync(optAudio) || fs.statSync(optAudio).size <= 1000) {
				missing.push(optAudio);
			}
		}

		for (const outcomeKey of Object.keys(ACTION_OUTCOME_AUDIO_SCRIPTS)) {
			const outcomeAudio = path.join(
				publicDir,
				"audio",
				"acoes",
				`${outcomeKey}.mp3`,
			);
			if (
				!fs.existsSync(outcomeAudio) ||
				fs.statSync(outcomeAudio).size <= 1000
			) {
				missing.push(outcomeAudio);
			}
		}

		expect(missing).toEqual([]);
	});

	it("robô percorre 72h entre ações de turno (Bom Prato/trabalho/rede/descanso) e dilemas auditando áudio e opções", () => {
		const mgr = new DilemmaManager(GAME_DILEMMAS);
		const resolved = new Set<string>();
		const missingAudioPaths: string[] = [];
		let audioAudited = 0;

		let hourTotal = 8;
		let step = 0;
		while (hourTotal < 80) {
			const day = 1 + Math.floor(hourTotal / 24);
			const time = hourTotal % 24;
			const weather =
				step % 6 === 3
					? { condition: "RAIN" as const, temperature: 17, durationHours: 2 }
					: { condition: "CLEAR" as const, temperature: 25, durationHours: 2 };

			const actions = getTurnActions({
				time,
				money: 15,
				weather,
				isAtShelter: step % 5 === 0,
				workTool: {
					type: step % 2 === 0 ? "CARRINHO_RECICLAGEM" : null,
					condition: 100,
					capacity: 30,
					riskFactor: 0,
					isConfiscated: false,
				},
				energy: 65,
			});

			for (const act of actions) {
				const optFile = toDiskPath(act.optionAudioUrl);
				if (!fs.existsSync(optFile) || fs.statSync(optFile).size <= 1000) {
					missingAudioPaths.push(optFile);
				} else {
					audioAudited++;
				}
			}

			const chosenAction = actions[step % actions.length];
			const resolution = resolveTurnAction(
				chosenAction,
				{
					time,
					money: 15,
					weather,
					isAtShelter: step % 5 === 0,
					workTool: {
						type: step % 2 === 0 ? "CARRINHO_RECICLAGEM" : null,
						condition: 100,
						capacity: 30,
						riskFactor: 0,
						isConfiscated: false,
					},
					energy: 65,
					pdu: {
						isActive: step >= 4,
						objective: step >= 4 ? "TRABALHO" : null,
						currentStageId: "",
						completedStages: [],
						stressLevel: 0,
					},
				},
				() => (step % 4 === 1 ? 0.1 : 0.9),
			);

			expect(resolution.summary.length).toBeGreaterThan(10);
			const resAudio = toDiskPath(resolution.audioUrl);
			if (!fs.existsSync(resAudio) || fs.statSync(resAudio).size <= 1000) {
				missingAudioPaths.push(resAudio);
			} else {
				audioAudited++;
			}

			mgr.updateResolved(Array.from(resolved));
			const triggered = mgr.findTriggeredDilemma(
				makeState({
					day,
					time,
					weather,
					hunger: step % 5 === 0 ? 18 : 65,
					hygiene: step % 7 === 0 ? 25 : 70,
					socialStigma: step > 10 ? 82 : 20,
					userPosition: [-22.9055, -47.0608],
					resolvedDilemmas: Array.from(resolved),
				}),
			);

			if (triggered) {
				const script = buildDilemmaVoiceScript(triggered);
				for (let idx = 0; idx < triggered.options.length; idx++) {
					expect(script).toContain(`Opção ${idx + 1}:`);
				}
				const mainFile = toDiskPath(getDilemmaAudioUrl(triggered.id));
				if (!fs.existsSync(mainFile) || fs.statSync(mainFile).size <= 2000) {
					missingAudioPaths.push(mainFile);
				} else {
					audioAudited++;
				}

				if (triggered.options.length > 0) {
					const optOutcome =
						step % 2 === 0 && triggered.options[0].consequence_failure
							? "failure"
							: "success";
					const conseqFile = toDiskPath(
						getDilemmaConsequenceAudioUrl(triggered, 0, optOutcome),
					);
					if (
						!fs.existsSync(conseqFile) ||
						fs.statSync(conseqFile).size <= 1000
					) {
						missingAudioPaths.push(conseqFile);
					} else {
						audioAudited++;
					}
				}
				resolved.add(triggered.id);
			}

			hourTotal += resolution.hoursAdvance;
			step++;
		}

		expect(missingAudioPaths).toEqual([]);
		expect(audioAudited).toBeGreaterThanOrEqual(20);
	});

	it("cobre 100% dos 4 percalços do trajeto (15 áudios MP3, opções e 4 micro-vídeos MP4) e dispara dinamicamente sob chuva/estigma/Bom Prato", () => {
		const missing: string[] = [];

		for (const obs of PATH_OBSTACLES) {
			const script = buildDilemmaVoiceScript(obs);
			expect(script).toContain(obs.title);
			expect(script).toContain(obs.description);
			for (let idx = 0; idx < obs.options.length; idx++) {
				const opt = obs.options[idx];
				expect(script).toContain(`Opção ${idx + 1}: ${opt.label}`);

				const okPath = toDiskPath(
					getDilemmaConsequenceAudioUrl(obs, idx, "success"),
				);
				if (!fs.existsSync(okPath) || fs.statSync(okPath).size <= 1000) {
					missing.push(okPath);
				}
				if (opt.consequence_failure) {
					const failPath = toDiskPath(
						getDilemmaConsequenceAudioUrl(obs, idx, "failure"),
					);
					if (!fs.existsSync(failPath) || fs.statSync(failPath).size <= 1000) {
						missing.push(failPath);
					}
				}
			}

			const obsAudio = toDiskPath(getDilemmaAudioUrl(obs.id));
			if (!fs.existsSync(obsAudio) || fs.statSync(obsAudio).size <= 2000) {
				missing.push(obsAudio);
			}

			expect(obs.videoCutsceneUrl).toBeTruthy();
			const videoPath = toDiskPath(obs.videoCutsceneUrl || "");
			if (!fs.existsSync(videoPath) || fs.statSync(videoPath).size <= 20000) {
				missing.push(videoPath);
			}
		}

		expect(missing).toEqual([]);

		const actions = getTurnActions({
			time: 12,
			money: 15,
			weather: { condition: "CLEAR", temperature: 25, durationHours: 1 },
			isAtShelter: false,
			workTool: {
				type: null,
				condition: 100,
				capacity: 0,
				riskFactor: 0,
				isConfiscated: false,
			},
			energy: 80,
		});
		const bomPrato = actions[0];
		expect(bomPrato.variant).toBe("bom_prato");

		// Não dispara quando rng está acima da chance máxima
		expect(
			rollPathObstacle(
				bomPrato,
				{
					weather: { condition: "RAIN", temperature: 16, durationHours: 2 },
					socialStigma: 80,
					time: 12,
				},
				[],
				() => 0.99,
			),
		).toBeNull();

		// Sob chuva, prioriza percalço climático no caminho do Bom Prato
		const rainObs = rollPathObstacle(
			bomPrato,
			{
				weather: { condition: "RAIN", temperature: 16, durationHours: 2 },
				socialStigma: 20,
				time: 12,
			},
			[],
			() => 0.05,
		);
		expect(rainObs?.id).toBe("percalco_trajeto_chuva");
		expect(rainObs?.description).toContain(bomPrato.label);

		// Sob estigma alto sem chuva, puxa percalço social/territorial e evita último ID recente
		const stigmaObs = rollPathObstacle(
			actions[1],
			{
				weather: { condition: "CLEAR", temperature: 24, durationHours: 1 },
				socialStigma: 75,
				time: 14,
			},
			["percalco_trajeto_patrulha"],
			() => 0.1,
		);
		expect(stigmaObs).not.toBeNull();
		expect(stigmaObs?.id).not.toBe("percalco_trajeto_patrulha");
	});
});
