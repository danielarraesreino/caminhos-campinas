import { useCallback, useEffect } from "react";
import { useGameContext } from "@/contexts/GameContext"; // Import Context
import { TAMANHO_MAX_LOTE_TELEMETRIA } from "@/services/telemetrySync";
import { type TelemetryAction, telemetryService } from "../services/telemetry";

export const useTelemetry = () => {
	// Get Avatar from Context to enrich data
	const { avatar } = useGameContext();

	const sync = useCallback(async () => {
		if (!navigator.onLine) return;

		try {
			const unsynced = await telemetryService.getUnsyncedEvents();
			if (unsynced.length === 0) return;

			// Quem jogou offline por semanas acumula fila grande. Mandar tudo de uma
			// vez levaria 413 e o sync nunca mais destravaria — daí o fatiamento.
			for (let i = 0; i < unsynced.length; i += TAMANHO_MAX_LOTE_TELEMETRIA) {
				const lote = unsynced.slice(i, i + TAMANHO_MAX_LOTE_TELEMETRIA);

				const response = await fetch("/api/sync", {
					method: "POST",
					headers: {
						"Content-Type": "application/json",
					},
					body: JSON.stringify(lote),
				});

				// Marca só o lote que o servidor confirmou. Se a rede cair no meio, o
				// que sobrou continua pendente e volta na próxima tentativa em vez de
				// ser apagado sem nunca ter chegado.
				if (!response.ok) break;

				await telemetryService.markAsSynced(lote.map((e) => e.id));
			}
		} catch (error) {
			console.error("Telemetry sync failed:", error);
		}
	}, []);

	const trackAction = useCallback(
		async (
			action: TelemetryAction,
			data: Record<string, unknown> = {},
			ods_category?: string,
		) => {
			// ODS 5 & 10 Enrichments
			const demographicData = avatar
				? {
						demographic_gender: avatar.gender,
						demographic_ethnicity: avatar.ethnicity || "unknown", // Fallback
						demographic_age: avatar.ageRange,
						demographic_time_street: avatar.timeOnStreet,
					}
				: {};

			const enrichedMetadata = {
				...data,
				...demographicData,
			};

			await telemetryService.track(action, enrichedMetadata, { ods_category });

			// Try to sync immediately if online
			if (navigator.onLine) {
				sync();
			}
		},
		[sync, avatar], // Avatar is dependency
	);

	// Sync on online event
	useEffect(() => {
		const handleOnline = () => {
			sync();
		};

		window.addEventListener("online", handleOnline);

		// Also sync on mount
		sync();

		return () => {
			window.removeEventListener("online", handleOnline);
		};
	}, [sync]);

	return {
		trackAction,
	};
};
