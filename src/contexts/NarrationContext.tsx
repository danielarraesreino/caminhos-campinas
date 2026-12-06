"use client";

import type React from "react";
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
} from "react";

export interface NarrationPlaylistItem {
	url: string;
	fallbackText: string;
	caption?: string;
}

export interface NarrationMeta {
	speaker?: string;
	caption?: string;
}

interface NarrationContextType {
	queue: string[];
	addToNarrationQueue: (text: string, meta?: { speaker?: string }) => void;
	playAudioFile: (
		url: string,
		fallbackTexts?: string[],
		meta?: NarrationMeta,
	) => void;
	playAudioPlaylist: (
		items: NarrationPlaylistItem[],
		meta?: { speaker?: string },
	) => void;
	replayLastNarration: () => void;
	clearNarrationQueue: () => void;
	isNarrating: boolean;
	currentText: string | null;
	lastSpokenText: string | null;
	speakerLabel: string;
	audioProgress: number;
	isNarrationMuted: boolean;
	toggleNarrationMute: () => void;
}

type StoredPlayback =
	| {
			kind: "file";
			url: string;
			fallbackTexts: string[];
			meta?: NarrationMeta;
	  }
	| {
			kind: "playlist";
			items: NarrationPlaylistItem[];
			meta?: { speaker?: string };
	  }
	| {
			kind: "speech";
			text: string;
			meta?: { speaker?: string };
	  };

const NarrationContext = createContext<NarrationContextType | null>(null);

function pickBestPtBrVoice(): SpeechSynthesisVoice | null {
	if (typeof window === "undefined" || !("speechSynthesis" in window)) {
		return null;
	}
	const voices = window.speechSynthesis.getVoices();
	const ptBrVoices = voices.filter((v) =>
		v.lang.toLowerCase().startsWith("pt-br"),
	);
	if (ptBrVoices.length === 0) return null;

	const neuralPreferred = ptBrVoices.find((v) =>
		/natural|neural|google|microsoft|antonio|francisca/i.test(v.name),
	);
	return neuralPreferred || ptBrVoices[0];
}

function readMutedStorage(): boolean {
	if (typeof window === "undefined" || typeof localStorage === "undefined") {
		return false;
	}
	return localStorage.getItem("caminhos_audio_muted") === "true";
}

export function NarrationProvider({ children }: { children: React.ReactNode }) {
	const [isNarrating, setIsNarrating] = useState(false);
	const [currentText, setCurrentText] = useState<string | null>(null);
	const [lastSpokenText, setLastSpokenText] = useState<string | null>(null);
	const [speakerLabel, setSpeakerLabel] = useState("Narrador");
	const [audioProgress, setAudioProgress] = useState(0);
	const [isNarrationMuted, setIsNarrationMuted] = useState(false);

	const narrationQueueRef = useRef<string[]>([]);
	const isNarratingRef = useRef(false);
	const activeAudioRef = useRef<HTMLAudioElement | null>(null);
	const speechProgressTimerRef = useRef<ReturnType<typeof setInterval> | null>(
		null,
	);
	const playbackSessionRef = useRef(0);
	const lastPlaybackRef = useRef<StoredPlayback | null>(null);

	const clearSpeechProgressTimer = useCallback(() => {
		if (speechProgressTimerRef.current) {
			clearInterval(speechProgressTimerRef.current);
			speechProgressTimerRef.current = null;
		}
	}, []);

	const stopHtmlAudio = useCallback(() => {
		if (activeAudioRef.current) {
			activeAudioRef.current.onended = null;
			activeAudioRef.current.onerror = null;
			activeAudioRef.current.ontimeupdate = null;
			activeAudioRef.current.onloadedmetadata = null;
			activeAudioRef.current.pause();
			activeAudioRef.current = null;
		}
	}, []);

	const clearNarrationQueue = useCallback(() => {
		playbackSessionRef.current += 1;
		clearSpeechProgressTimer();
		stopHtmlAudio();
		if (typeof window !== "undefined" && "speechSynthesis" in window) {
			window.speechSynthesis.cancel();
		}
		narrationQueueRef.current = [];
		isNarratingRef.current = false;
		setIsNarrating(false);
		setCurrentText(null);
		setAudioProgress(0);
	}, [clearSpeechProgressTimer, stopHtmlAudio]);

	useEffect(() => {
		setIsNarrationMuted(readMutedStorage());
		const syncMute = () => {
			const nextMuted = readMutedStorage();
			setIsNarrationMuted(nextMuted);
			if (nextMuted) {
				clearNarrationQueue();
			}
		};
		if (typeof window !== "undefined") {
			window.addEventListener("caminhos-audio-mute-change", syncMute);
			return () => {
				window.removeEventListener("caminhos-audio-mute-change", syncMute);
			};
		}
	}, [clearNarrationQueue]);

	useEffect(() => {
		return () => {
			clearSpeechProgressTimer();
			stopHtmlAudio();
		};
	}, [clearSpeechProgressTimer, stopHtmlAudio]);

	const processNarrationQueue = useCallback(() => {
		if (isNarratingRef.current || narrationQueueRef.current.length === 0) {
			if (narrationQueueRef.current.length === 0 && !isNarratingRef.current) {
				clearSpeechProgressTimer();
				setIsNarrating(false);
				setCurrentText(null);
				setAudioProgress(0);
			}
			return;
		}

		if (
			typeof window === "undefined" ||
			!("speechSynthesis" in window) ||
			readMutedStorage()
		) {
			clearSpeechProgressTimer();
			narrationQueueRef.current = [];
			isNarratingRef.current = false;
			setIsNarrating(false);
			setCurrentText(null);
			setAudioProgress(0);
			return;
		}

		isNarratingRef.current = true;
		setIsNarrating(true);

		const text = narrationQueueRef.current.shift() || "";
		setCurrentText(text);
		setLastSpokenText(text);

		clearSpeechProgressTimer();
		const estimatedMs = Math.max(1500, (text.length / 15) * 1000);
		const startedAt = Date.now();
		setAudioProgress(2);
		speechProgressTimerRef.current = setInterval(() => {
			const pct = Math.min(98, ((Date.now() - startedAt) / estimatedMs) * 100);
			setAudioProgress(pct);
		}, 120);

		const utterance = new SpeechSynthesisUtterance(text);
		utterance.lang = "pt-BR";
		utterance.rate = 0.95;
		const bestVoice = pickBestPtBrVoice();
		if (bestVoice) {
			utterance.voice = bestVoice;
		}

		utterance.onend = () => {
			clearSpeechProgressTimer();
			isNarratingRef.current = false;
			processNarrationQueue();
		};

		utterance.onerror = (e) => {
			clearSpeechProgressTimer();
			console.warn("[NarrationContext] Speech error:", e.error);
			isNarratingRef.current = false;
			processNarrationQueue();
		};

		window.speechSynthesis.speak(utterance);
	}, [clearSpeechProgressTimer]);

	const addToNarrationQueue = useCallback(
		(text: string, meta?: { speaker?: string }) => {
			if (!text) return;

			const cleanText = text.replace(/[*_#]/g, "");
			if (meta?.speaker) {
				setSpeakerLabel(meta.speaker);
			}
			setLastSpokenText(cleanText);
			lastPlaybackRef.current = {
				kind: "speech",
				text: cleanText,
				meta,
			};

			if (readMutedStorage()) return;

			narrationQueueRef.current.push(cleanText);
			processNarrationQueue();
		},
		[processNarrationQueue],
	);

	const playAudioFile = useCallback(
		(url: string, fallbackTexts: string[] = [], meta?: NarrationMeta) => {
			const caption =
				meta?.caption?.trim() ||
				fallbackTexts.filter((t) => t.trim()).join(" ") ||
				"Narração em áudio";

			clearNarrationQueue();
			const session = playbackSessionRef.current;

			if (meta?.speaker) {
				setSpeakerLabel(meta.speaker);
			} else {
				setSpeakerLabel("Narrador");
			}
			setLastSpokenText(caption);
			lastPlaybackRef.current = {
				kind: "file",
				url,
				fallbackTexts,
				meta,
			};

			if (typeof window === "undefined" || readMutedStorage()) return;

			const triggerFallback = () => {
				if (playbackSessionRef.current !== session) return;
				stopHtmlAudio();
				clearSpeechProgressTimer();
				isNarratingRef.current = false;
				setIsNarrating(false);
				setAudioProgress(0);
				if (fallbackTexts.length > 0) {
					for (const line of fallbackTexts) {
						if (line.trim()) {
							narrationQueueRef.current.push(line.replace(/[*_#]/g, ""));
						}
					}
					processNarrationQueue();
				}
			};

			try {
				const audio = new Audio(url);
				activeAudioRef.current = audio;
				isNarratingRef.current = true;
				setIsNarrating(true);
				setCurrentText(caption);
				setAudioProgress(0);

				audio.ontimeupdate = () => {
					if (playbackSessionRef.current !== session) return;
					if (Number.isFinite(audio.duration) && audio.duration > 0) {
						setAudioProgress(
							Math.min(100, (audio.currentTime / audio.duration) * 100),
						);
					}
				};

				audio.onended = () => {
					if (playbackSessionRef.current !== session) return;
					if (activeAudioRef.current === audio) {
						activeAudioRef.current = null;
					}
					isNarratingRef.current = false;
					setIsNarrating(false);
					setCurrentText(null);
					setAudioProgress(100);
				};

				audio.onerror = () => {
					if (activeAudioRef.current === audio) {
						triggerFallback();
					}
				};

				audio.play().catch(() => {
					if (activeAudioRef.current === audio) {
						triggerFallback();
					}
				});
			} catch {
				triggerFallback();
			}
		},
		[
			clearNarrationQueue,
			clearSpeechProgressTimer,
			processNarrationQueue,
			stopHtmlAudio,
		],
	);

	const playAudioPlaylist = useCallback(
		(items: NarrationPlaylistItem[], meta?: { speaker?: string }) => {
			if (!items.length) return;
			clearNarrationQueue();
			const session = playbackSessionRef.current;

			const combinedCaption = items
				.map((it) => it.caption?.trim() || it.fallbackText.trim())
				.filter(Boolean)
				.join(" | ");

			setSpeakerLabel(meta?.speaker || "Narrador • Opções");
			setLastSpokenText(combinedCaption);
			lastPlaybackRef.current = {
				kind: "playlist",
				items,
				meta,
			};

			if (typeof window === "undefined" || readMutedStorage()) return;

			const speakIndexFallback = (idx: number) => {
				if (playbackSessionRef.current !== session) return;
				stopHtmlAudio();
				if (
					typeof window === "undefined" ||
					!("speechSynthesis" in window) ||
					readMutedStorage()
				) {
					isNarratingRef.current = false;
					setIsNarrating(false);
					setCurrentText(null);
					setAudioProgress(0);
					return;
				}
				const item = items[idx];
				const line = (item.fallbackText || item.caption || "").replace(
					/[*_#]/g,
					"",
				);
				if (!line) {
					playIndex(idx + 1);
					return;
				}
				isNarratingRef.current = true;
				setIsNarrating(true);
				setCurrentText(item.caption || line);

				const utterance = new SpeechSynthesisUtterance(line);
				utterance.lang = "pt-BR";
				utterance.rate = 0.95;
				const bestVoice = pickBestPtBrVoice();
				if (bestVoice) utterance.voice = bestVoice;

				utterance.onend = () => {
					if (playbackSessionRef.current !== session) return;
					playIndex(idx + 1);
				};
				utterance.onerror = () => {
					if (playbackSessionRef.current !== session) return;
					playIndex(idx + 1);
				};
				window.speechSynthesis.speak(utterance);
			};

			const playIndex = (idx: number) => {
				if (playbackSessionRef.current !== session) return;
				if (idx >= items.length) {
					activeAudioRef.current = null;
					isNarratingRef.current = false;
					setIsNarrating(false);
					setCurrentText(null);
					setAudioProgress(100);
					return;
				}

				const item = items[idx];
				const displayText = item.caption?.trim() || item.fallbackText.trim();
				setCurrentText(displayText);

				try {
					const audio = new Audio(item.url);
					activeAudioRef.current = audio;
					isNarratingRef.current = true;
					setIsNarrating(true);

					audio.ontimeupdate = () => {
						if (playbackSessionRef.current !== session) return;
						const trackFraction =
							Number.isFinite(audio.duration) && audio.duration > 0
								? audio.currentTime / audio.duration
								: 0;
						const totalPct = ((idx + trackFraction) / items.length) * 100;
						setAudioProgress(Math.min(100, totalPct));
					};

					audio.onended = () => {
						if (playbackSessionRef.current !== session) return;
						setAudioProgress(((idx + 1) / items.length) * 100);
						playIndex(idx + 1);
					};

					audio.onerror = () => {
						if (activeAudioRef.current === audio) {
							speakIndexFallback(idx);
						}
					};

					audio.play().catch(() => {
						if (activeAudioRef.current === audio) {
							speakIndexFallback(idx);
						}
					});
				} catch {
					speakIndexFallback(idx);
				}
			};

			playIndex(0);
		},
		[clearNarrationQueue, stopHtmlAudio],
	);

	const replayLastNarration = useCallback(() => {
		const last = lastPlaybackRef.current;
		if (!last) {
			if (lastSpokenText) {
				addToNarrationQueue(lastSpokenText, { speaker: speakerLabel });
			}
			return;
		}
		if (last.kind === "file") {
			playAudioFile(last.url, last.fallbackTexts, last.meta);
		} else if (last.kind === "playlist") {
			playAudioPlaylist(last.items, last.meta);
		} else {
			clearNarrationQueue();
			addToNarrationQueue(last.text, last.meta);
		}
	}, [
		addToNarrationQueue,
		clearNarrationQueue,
		lastSpokenText,
		playAudioFile,
		playAudioPlaylist,
		speakerLabel,
	]);

	const toggleNarrationMute = useCallback(() => {
		if (typeof window === "undefined" || typeof localStorage === "undefined") {
			return;
		}
		const nextMuted = !readMutedStorage();
		localStorage.setItem("caminhos_audio_muted", String(nextMuted));
		setIsNarrationMuted(nextMuted);
		if (nextMuted) {
			clearNarrationQueue();
		}
		window.dispatchEvent(new Event("caminhos-audio-mute-change"));
	}, [clearNarrationQueue]);

	return (
		<NarrationContext.Provider
			value={{
				queue: narrationQueueRef.current,
				addToNarrationQueue,
				playAudioFile,
				playAudioPlaylist,
				replayLastNarration,
				clearNarrationQueue,
				isNarrating,
				currentText,
				lastSpokenText,
				speakerLabel,
				audioProgress,
				isNarrationMuted,
				toggleNarrationMute,
			}}
		>
			{children}
		</NarrationContext.Provider>
	);
}

export function useNarration() {
	const context = useContext(NarrationContext);
	if (!context) {
		throw new Error("useNarration must be used within a NarrationProvider");
	}
	return context;
}
