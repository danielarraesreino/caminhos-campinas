/**
 * ⚠️ IMPLEMENTAÇÃO MORTA — NÃO USE EM CÓDIGO NOVO.
 *
 * O projeto tem duas telemetrias paralelas, com tipos de evento diferentes:
 *
 * - `src/services/telemetry.ts` (IndexedDB, export `telemetryService`) — É A VIVA.
 *   É ela que o jogo alimenta: GameContext, useTelemetry, useODSTracker,
 *   useODSMetrics, ImpactDashboard e DataExport. É a única que anonimiza
 *   (jitter de tempo, fuzzing de localização em grade, hash de sessão rotativo)
 *   e a única ligada ao `POST /api/sync`, que grava em `telemetry_events`.
 *
 * - este arquivo (localStorage, export `telemetry`) — ESTÁ MORTO.
 *   Nada no código chama `telemetry.track(...)`, então o array nunca recebe um
 *   evento sequer. O único consumidor é o botão "Export (.json)" da Navbar
 *   (`src/components/ui/Navbar.tsx`), que por isso baixa um arquivo com
 *   `telemetry: []`. O `SyncButton` e o server action `syncOfflineData` também
 *   dependem deste formato (`type`/`data`/`timestamp` ISO) e, pela mesma razão,
 *   nunca sincronizam nada.
 *
 * Não foi removido porque o único ponto que ainda o importa está em
 * `src/components/ui/**`, fora do escopo desta alteração. Quem for encostar
 * nesse botão: aponte-o para a exportação de `DataExport` (que lê o serviço
 * vivo) e apague este arquivo junto com o caminho do `SyncButton`.
 */
export type TelemetryEventType =
	| "SHOCK_EVENT"
	| "RESOURCE_GAP"
	| "BARRIER_DIGITAL"
	| "GAME_START"
	| "GAME_OVER"
	| "ODS_ACTION";

export interface TelemetryEvent {
	id: string;
	type: TelemetryEventType;
	timestamp: string; // ISO String
	// biome-ignore lint/suspicious/noExplicitAny: Generic payload
	data: Record<string, any>;
	odsTag?: string; // ODS 1, 2, 8, etc.
}

const STORAGE_KEY = "caminhos_campinas_telemetry";

class TelemetryService {
	private events: TelemetryEvent[] = [];
	private static instance: TelemetryService;

	private constructor() {
		this.loadEvents();
	}

	public static getInstance(): TelemetryService {
		if (!TelemetryService.instance) {
			TelemetryService.instance = new TelemetryService();
		}
		return TelemetryService.instance;
	}

	private loadEvents() {
		if (typeof window !== "undefined") {
			const stored = localStorage.getItem(STORAGE_KEY);
			if (stored) {
				try {
					this.events = JSON.parse(stored);
				} catch (e) {
					console.error("Failed to parse telemetry data", e);
					this.events = [];
				}
			}
		}
	}

	private saveTimeout: NodeJS.Timeout | null = null;

	private saveEvents() {
		if (typeof window !== "undefined") {
			if (this.saveTimeout) clearTimeout(this.saveTimeout);
			this.saveTimeout = setTimeout(() => {
				localStorage.setItem(STORAGE_KEY, JSON.stringify(this.events));
			}, 5000); // Save every 5 seconds max
		}
	}

	public track(
		type: TelemetryEventType,
		// biome-ignore lint/suspicious/noExplicitAny: Generic payload
		data: Record<string, any> = {},
		odsTag?: string,
	) {
		const event: TelemetryEvent = {
			id: crypto.randomUUID(),
			type,
			timestamp: new Date().toISOString(),
			data,
			odsTag,
		};

		this.events.push(event);
		this.saveEvents();
		console.log(`[Telemetry] ${type}`, event);
	}

	public getEvents(): TelemetryEvent[] {
		return this.events;
	}

	public getAggregatedStats() {
		const totalGames = this.events.filter(
			(e) => e.type === "GAME_START",
		).length;
		const violations = this.events.filter(
			(e) => e.type === "SHOCK_EVENT",
		).length;
		const resourceGaps = this.events.filter(
			(e) => e.type === "RESOURCE_GAP",
		).length;

		// Group by ODS
		const odsCounts: Record<string, number> = {};
		this.events.forEach((e) => {
			if (e.odsTag) {
				odsCounts[e.odsTag] = (odsCounts[e.odsTag] || 0) + 1;
			}
		});

		return {
			totalGames: Math.max(totalGames, 1), // Avoid div by zero
			violations,
			resourceGaps,
			odsCounts,
		};
	}

	public clearData() {
		this.events = [];
		this.saveEvents();
	}

	public exportTelemetryToJson() {
		if (typeof window !== "undefined") {
			// Get suggestions
			const suggestionsStored = localStorage.getItem("user_suggestions");
			let suggestions = [];
			try {
				suggestions = suggestionsStored ? JSON.parse(suggestionsStored) : [];
			} catch (e) {
				console.error("Failed to parse suggestions", e);
			}

			const exportData = {
				telemetry: this.events,
				suggestions: suggestions,
				exportedAt: new Date().toISOString(),
			};

			const jsonString = JSON.stringify(exportData, null, 2);
			const blob = new Blob([jsonString], { type: "application/json" });
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = `caminhos_consolidado_${new Date().toISOString()}.json`;
			document.body.appendChild(a);
			a.click();
			document.body.removeChild(a);
			URL.revokeObjectURL(url);
		}
	}
}

export const telemetry = TelemetryService.getInstance();
