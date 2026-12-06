"use client";

import type React from "react";
import {
	createContext,
	useCallback,
	useContext,
	useRef,
	useState,
} from "react";

interface NarrationContextType {
	queue: string[];
	addToNarrationQueue: (text: string) => void;
	playAudioFile: (url: string, fallbackTexts?: string[]) => void;
	clearNarrationQueue: () => void;
	isNarrating: boolean;
	currentText: string | null;
}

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

export function NarrationProvider({ children }: { children: React.ReactNode }) {
	const [isNarrating, setIsNarrating] = useState(false);
	const [currentText, setCurrentText] = useState<string | null>(null);
	const narrationQueueRef = useRef<string[]>([]);
	const isNarratingRef = useRef(false);
	const activeAudioRef = useRef<HTMLAudioElement | null>(null);

	const stopHtmlAudio = useCallback(() => {
		if (activeAudioRef.current) {
			activeAudioRef.current.onended = null;
			activeAudioRef.current.onerror = null;
			activeAudioRef.current.pause();
			activeAudioRef.current = null;
		}
	}, []);

	const processNarrationQueue = useCallback(() => {
		if (isNarratingRef.current || narrationQueueRef.current.length === 0) {
			if (narrationQueueRef.current.length === 0 && !isNarratingRef.current) {
				setIsNarrating(false);
				setCurrentText(null);
			}
			return;
		}

		if (typeof window === "undefined" || !("speechSynthesis" in window)) {
			narrationQueueRef.current = [];
			isNarratingRef.current = false;
			setIsNarrating(false);
			setCurrentText(null);
			return;
		}

		isNarratingRef.current = true;
		setIsNarrating(true);

		const text = narrationQueueRef.current.shift() || "";
		setCurrentText(text);

		const utterance = new SpeechSynthesisUtterance(text);
		utterance.lang = "pt-BR";
		utterance.rate = 0.95;
		const bestVoice = pickBestPtBrVoice();
		if (bestVoice) {
			utterance.voice = bestVoice;
		}

		utterance.onend = () => {
			isNarratingRef.current = false;
			processNarrationQueue();
		};

		utterance.onerror = (e) => {
			console.warn("[NarrationContext] Speech error:", e.error);
			isNarratingRef.current = false;
			processNarrationQueue();
		};

		window.speechSynthesis.speak(utterance);
	}, []);

	const addToNarrationQueue = useCallback(
		(text: string) => {
			if (!text) return;

			const cleanText = text.replace(/[*_#]/g, "");
			narrationQueueRef.current.push(cleanText);
			processNarrationQueue();
		},
		[processNarrationQueue],
	);

	const clearNarrationQueue = useCallback(() => {
		stopHtmlAudio();
		if (typeof window !== "undefined" && "speechSynthesis" in window) {
			window.speechSynthesis.cancel();
		}
		narrationQueueRef.current = [];
		isNarratingRef.current = false;
		setIsNarrating(false);
		setCurrentText(null);
	}, [stopHtmlAudio]);

	const playAudioFile = useCallback(
		(url: string, fallbackTexts: string[] = []) => {
			clearNarrationQueue();

			if (typeof window === "undefined") return;
			if (
				typeof localStorage !== "undefined" &&
				localStorage.getItem("caminhos_audio_muted") === "true"
			) {
				return;
			}

			const triggerFallback = () => {
				stopHtmlAudio();
				isNarratingRef.current = false;
				setIsNarrating(false);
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
				setCurrentText(fallbackTexts[0] ?? "Narração");

				audio.onended = () => {
					if (activeAudioRef.current === audio) {
						activeAudioRef.current = null;
					}
					isNarratingRef.current = false;
					setIsNarrating(false);
					setCurrentText(null);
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
		[clearNarrationQueue, processNarrationQueue, stopHtmlAudio],
	);

	return (
		<NarrationContext.Provider
			value={{
				queue: narrationQueueRef.current,
				addToNarrationQueue,
				playAudioFile,
				clearNarrationQueue,
				isNarrating,
				currentText,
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
