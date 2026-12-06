"use client";

export type ProceduralSfxKind =
	| "click"
	| "positive"
	| "negative"
	| "radio"
	| "heartbeat"
	| "dice";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
	if (typeof window === "undefined") return null;
	const AudioCtx =
		window.AudioContext ||
		(window as unknown as { webkitAudioContext?: typeof AudioContext })
			.webkitAudioContext;
	if (!AudioCtx) return null;

	try {
		if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
			sharedAudioCtx = new AudioCtx();
		}
		if (sharedAudioCtx.state === "suspended") {
			sharedAudioCtx.resume().catch(() => {});
		}
		return sharedAudioCtx;
	} catch {
		return null;
	}
}

function scheduleTone(
	ctx: AudioContext,
	freqStart: number,
	freqEnd: number,
	durationSec: number,
	gainPeak: number,
	type: OscillatorType = "sine",
	delaySec = 0,
): void {
	const now = ctx.currentTime + delaySec;
	const osc = ctx.createOscillator();
	const gain = ctx.createGain();

	osc.type = type;
	osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
	if (freqEnd !== freqStart) {
		osc.frequency.exponentialRampToValueAtTime(
			Math.max(40, freqEnd),
			now + durationSec,
		);
	}

	gain.gain.setValueAtTime(0.0001, now);
	gain.gain.linearRampToValueAtTime(Math.max(0.001, gainPeak), now + 0.01);
	gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

	osc.connect(gain);
	gain.connect(ctx.destination);

	osc.start(now);
	osc.stop(now + durationSec + 0.02);
}

/**
 * Síntese procedural leve via Web Audio API (0 KB, SSR-safe).
 */
export function playProceduralSfx(
	kind: ProceduralSfxKind,
	volume = 0.4,
): boolean {
	if (typeof window === "undefined") return false;
	if (
		typeof localStorage !== "undefined" &&
		localStorage.getItem("caminhos_audio_muted") === "true"
	) {
		return false;
	}

	const vol = Math.max(0, Math.min(1, volume));
	if (vol <= 0.005) return false;

	const ctx = getAudioContext();
	if (!ctx) return false;

	try {
		switch (kind) {
			case "click":
				scheduleTone(ctx, 520, 260, 0.055, vol * 0.25, "triangle");
				break;

			case "positive":
				scheduleTone(ctx, 523.25, 523.25, 0.11, vol * 0.28, "triangle", 0);
				scheduleTone(ctx, 659.25, 783.99, 0.18, vol * 0.3, "triangle", 0.08);
				break;

			case "negative":
				scheduleTone(ctx, 220, 146.83, 0.22, vol * 0.3, "sawtooth", 0);
				scheduleTone(ctx, 146.83, 110, 0.26, vol * 0.22, "triangle", 0.14);
				break;

			case "radio":
				scheduleTone(ctx, 1046, 1318, 0.06, vol * 0.18, "sine", 0);
				scheduleTone(ctx, 880, 987, 0.08, vol * 0.14, "sine", 0.07);
				break;

			case "heartbeat":
				scheduleTone(ctx, 72, 46, 0.12, vol * 0.45, "sine", 0);
				scheduleTone(ctx, 64, 42, 0.15, vol * 0.32, "sine", 0.18);
				break;

			case "dice":
				scheduleTone(ctx, 340, 480, 0.045, vol * 0.2, "square", 0);
				scheduleTone(ctx, 420, 310, 0.045, vol * 0.2, "square", 0.055);
				scheduleTone(ctx, 510, 620, 0.06, vol * 0.22, "triangle", 0.11);
				break;
		}
		return true;
	} catch {
		return false;
	}
}
