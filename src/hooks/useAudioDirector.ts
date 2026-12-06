"use client";

import { useCallback, useEffect, useRef } from "react";
import { useGameContext } from "@/contexts/GameContext";
import { useAudioSystem } from "@/hooks/useAudioSystem";

export function useAudioDirector() {
	const { isPaused, health, time, weather, avatar, hasHydrated } =
		useGameContext();
	const { playAmbience, stopAmbience, setVolume } = useAudioSystem();

	const lastTrackRef = useRef<string | null>(null);
	const lastVolumeRef = useRef<number>(-1);
	const isPlayingRef = useRef(false);

	const playAmbienceMemo = useCallback(
		(trackId: string) => {
			if (isPlayingRef.current && lastTrackRef.current === trackId) return;
			isPlayingRef.current = true;
			lastTrackRef.current = trackId;
			playAmbience(trackId, { fade: true });
		},
		[playAmbience],
	);

	useEffect(() => {
		if (!hasHydrated || !avatar) return;

		if (
			typeof localStorage !== "undefined" &&
			localStorage.getItem("caminhos_audio_muted") === "true"
		) {
			stopAmbience({ fade: false });
			isPlayingRef.current = false;
			lastTrackRef.current = null;
			lastVolumeRef.current = 0;
			return;
		}

		if (isPaused) {
			stopAmbience({ fade: true });
			isPlayingRef.current = false;
			lastTrackRef.current = null;
			return;
		}

		const hour = (((time || 0) % 24) + 24) % 24;
		const isNight = hour >= 19 || hour < 6;

		let targetTrack = "city_day";
		let targetVolume = 0.15;

		if ((health ?? 100) < 25) {
			targetTrack = "heartbeat";
			targetVolume = 0.22;
		} else if (weather?.condition === "RAIN") {
			// Chuva só toca quando o clima real do jogo está chuvoso
			targetTrack = "rain_heavy";
			targetVolume = 0.18;
		} else if (isNight) {
			targetTrack = "city_night";
			targetVolume = 0.14;
		} else {
			targetTrack = "city_day";
			targetVolume = 0.15;
		}

		if (targetTrack !== lastTrackRef.current) {
			playAmbienceMemo(targetTrack);
		}

		if (Math.abs(lastVolumeRef.current - targetVolume) > 0.02) {
			setVolume(targetVolume);
			lastVolumeRef.current = targetVolume;
		}
	}, [
		isPaused,
		hasHydrated,
		avatar,
		playAmbienceMemo,
		stopAmbience,
		setVolume,
		health,
		time,
		weather?.condition,
	]);
}
