"use client";

import { useCallback, useEffect, useState } from "react";
import {
	type ProceduralSfxKind,
	playProceduralSfx,
} from "@/services/SoundEngine";

// Global Audio State (Module Level) shared across every hook consumer
let globalAmbience: HTMLAudioElement | null = null;
let globalCurrentTrack: string | null = null;
let globalVolume = 0.18;
let globalInitialized = false;
let gestureListenersAttached = false;
let fadeInterval: ReturnType<typeof setInterval> | null = null;

const FADE_STEP_MS = 50;
const DEFAULT_FADE_DURATION = 1000;

interface AudioSystemCallbacks {
	playAmbience: (trackId: string, options?: { fade?: boolean }) => void;
	playSfx: (trackId: string) => void;
	stopAmbience: (options?: { fade?: boolean }) => void;
	setVolume: (volume: number) => void;
	initAudio: () => void;
	isPlaying: boolean;
}

const PROCEDURAL_SFX_KINDS = new Set<ProceduralSfxKind>([
	"click",
	"positive",
	"negative",
	"radio",
	"heartbeat",
	"dice",
]);

// Track Mapping com extensão real (paisagem sonora suave < 8% agudos)
const TRACK_MAP: Record<string, string> = {
	rain_heavy: "/sounds/rain_soft.mp3",
	rain_soft: "/sounds/rain_soft.mp3",
	chuva: "/sounds/rain_soft.mp3",
	city_day: "/sounds/city_day.mp3",
	traffic: "/sounds/city_day.mp3",
	transito: "/sounds/city_day.mp3",
	city_night: "/sounds/city_night.mp3",
	heartbeat: "/sounds/heartbeat_soft.mp3",
	heartbeat_soft: "/sounds/heartbeat_soft.mp3",
	click: "/sounds/click.wav",
	clique: "/sounds/click.wav",
	phone_ring: "/sounds/click.wav",
	bureaucracy: "/sounds/city_day.mp3",
	street_noise: "/sounds/city_day.mp3",
	despair: "/sounds/city_night.mp3",
};

function resolveSoundPath(trackId: string): string {
	const mapped = TRACK_MAP[trackId];
	if (mapped) return mapped;
	if (trackId.startsWith("/")) return trackId;
	if (/\.(mp3|wav|ogg|m4a)$/i.test(trackId)) return `/sounds/${trackId}`;
	return `/sounds/${trackId}.mp3`;
}

export function useAudioSystem(): AudioSystemCallbacks {
	const [isPlaying, setIsPlaying] = useState(
		Boolean(globalAmbience && !globalAmbience.paused),
	);

	const initAudio = useCallback(() => {
		globalInitialized = true;
	}, []);

	useEffect(() => {
		if (typeof window === "undefined" || gestureListenersAttached) return;
		gestureListenersAttached = true;

		const unlock = () => {
			globalInitialized = true;
			if (globalAmbience?.paused && globalCurrentTrack) {
				globalAmbience.play().catch(() => {});
			}
		};

		window.addEventListener("pointerdown", unlock, {
			once: true,
			passive: true,
		});
		window.addEventListener("keydown", unlock, { once: true, passive: true });
	}, []);

	const stopAmbience = useCallback((options?: { fade?: boolean }) => {
		globalCurrentTrack = null;
		setIsPlaying(false);

		if (!globalAmbience) return;

		if (options?.fade) {
			if (fadeInterval) clearInterval(fadeInterval);

			const audio = globalAmbience;
			const steps = DEFAULT_FADE_DURATION / FADE_STEP_MS;
			const stepVol = audio.volume / steps;

			fadeInterval = setInterval(() => {
				if (audio.volume > stepVol) {
					audio.volume -= stepVol;
				} else {
					audio.volume = 0;
					audio.pause();
					if (fadeInterval) clearInterval(fadeInterval);
					if (globalAmbience === audio) globalAmbience = null;
				}
			}, FADE_STEP_MS);
		} else {
			globalAmbience.pause();
			globalAmbience = null;
		}
	}, []);

	const playAmbience = useCallback(
		(trackId: string, options?: { fade?: boolean }) => {
			if (!globalInitialized) {
				globalInitialized = true;
			}
			if (
				typeof localStorage !== "undefined" &&
				localStorage.getItem("caminhos_audio_muted") === "true"
			) {
				return;
			}

			if (globalCurrentTrack === trackId) {
				if (globalAmbience && !globalAmbience.paused) return;
			}

			globalCurrentTrack = trackId;
			setIsPlaying(true);

			const src = resolveSoundPath(trackId);

			if (globalAmbience?.src.endsWith(src) && !globalAmbience.paused) {
				return;
			}

			if (globalAmbience) {
				if (fadeInterval) clearInterval(fadeInterval);
				globalAmbience.pause();
			}

			try {
				const audio = new Audio(src);
				audio.loop = true;

				if (options?.fade) {
					audio.volume = 0;
					audio.play().catch(() => {});

					const steps = DEFAULT_FADE_DURATION / FADE_STEP_MS;
					const stepVol = globalVolume / steps;
					let currentVol = 0;

					const interval = setInterval(() => {
						if (currentVol < globalVolume) {
							currentVol = Math.min(globalVolume, currentVol + stepVol);
							audio.volume = currentVol;
						} else {
							clearInterval(interval);
						}
					}, FADE_STEP_MS);
				} else {
					audio.volume = globalVolume;
					audio.play().catch((e) => {
						console.warn("Audio play failed:", e);
					});
				}
				globalAmbience = audio;
			} catch (err) {
				console.warn("Audio play runtime error:", err);
			}
		},
		[],
	);

	const playSfx = useCallback((trackId: string) => {
		globalInitialized = true;
		const normalized = trackId === "clique" ? "click" : trackId;

		if (PROCEDURAL_SFX_KINDS.has(normalized as ProceduralSfxKind)) {
			const played = playProceduralSfx(
				normalized as ProceduralSfxKind,
				Math.max(0.2, globalVolume),
			);
			if (played) return;
		}

		try {
			const src = resolveSoundPath(trackId);
			const audio = new Audio(src);
			audio.volume = globalVolume;
			audio
				.play()
				.catch((e) => console.warn("SFX fail (user interaction required):", e));
		} catch (err) {
			console.warn("SFX runtime error:", err);
		}
	}, []);

	const setVolume = useCallback((vol: number) => {
		globalVolume = vol;
		if (globalAmbience) {
			globalAmbience.volume = vol;
		}
	}, []);

	return {
		playAmbience,
		playSfx,
		stopAmbience,
		setVolume,
		initAudio,
		isPlaying,
	};
}
