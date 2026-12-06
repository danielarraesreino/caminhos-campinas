import { getDB } from "@/features/offline-db/db";
import { supabase } from "./supabaseClient";

export type OdsTarget =
	| "ODS_1"
	| "ODS_2"
	| "ODS_3"
	| "ODS_8"
	| "ODS_10"
	| "ODS_11";

export interface OdsEvent {
	ods_target: OdsTarget;
	action_type: string;
	location_context?: string;
	// biome-ignore lint/suspicious/noExplicitAny: metadata can be anything
	metadata?: Record<string, any>;
}

/**
 * Gera ou recupera um ID de sessão único (anônimo) para a telemetria.
 * Garantindo privacidade LGPD (sem dados pessoais vinculados).
 */
const getSessionId = (): string => {
	if (typeof window === "undefined") return "server-side-session"; // Fallback para SSR

	let sessionId = localStorage.getItem("caminhos_session_id");
	if (!sessionId) {
		sessionId = crypto.randomUUID();
		localStorage.setItem("caminhos_session_id", sessionId);
	}
	return sessionId;
};

let isSyncing = false;

/**
 * Tenta enviar todos os eventos de telemetria salvos localmente para o Supabase.
 */
export const syncTelemetry = async () => {
	if (typeof navigator !== "undefined" && !navigator.onLine) return;
	if (isSyncing) return;

	try {
		isSyncing = true;
		const db = await getDB();
		if (!db) return;

		// Buscar todos os documentos e filtrar os de telemetria não sincronizados
		const result = await db.allDocs({ include_docs: true });

		// biome-ignore lint/suspicious/noExplicitAny: PouchDB doc type
		const telemetryDocs = result.rows
			.map((r) => r.doc as any)
			.filter(
				(doc) => doc && doc.type === "telemetry_event" && doc.synced === false,
			);

		if (telemetryDocs.length === 0) return;

		const payload = telemetryDocs.map((doc) => ({
			session_id: doc.session_id,
			ods_target: doc.ods_target,
			action_type: doc.action_type,
			location_context: doc.location_context,
			metadata: doc.metadata,
		}));

		const { error } = await supabase.from("telemetry_ods").insert(payload);

		if (!error) {
			// Deletar documentos locais após sync bem sucedido para não pesar o storage do celular
			const bulkUpdate = telemetryDocs.map((doc) => ({
				...doc,
				_deleted: true,
			}));
			await db.bulkDocs(bulkUpdate);
			console.log(
				`[Telemetria] Sincronizados ${telemetryDocs.length} eventos offline -> online.`,
			);
		} else {
			console.warn("[Telemetria] Erro no sync com Supabase:", error);
		}
	} catch (err) {
		console.warn("[Telemetria] Falha no processo de sync:", err);
	} finally {
		isSyncing = false;
	}
};

// Listener para quando o usuário reconectar (saiu de uma área sem sinal)
if (typeof window !== "undefined") {
	window.addEventListener("online", syncTelemetry);
}

/**
 * Registra um evento de telemetria alinhado a um ODS.
 * Salva localmente (Offline-First) no PouchDB e tenta sincronizar.
 */
export const trackOdsEvent = async (event: OdsEvent) => {
	try {
		const sessionId = getSessionId();
		const db = await getDB();

		if (db) {
			// Salva no banco offline primeiro
			await db.post({
				type: "telemetry_event",
				synced: false,
				session_id: sessionId,
				ods_target: event.ods_target,
				action_type: event.action_type,
				location_context: event.location_context,
				metadata: event.metadata || {},
				created_at: new Date().toISOString(),
			});

			// Tenta sincronizar imediatamente se estiver online
			syncTelemetry();
		} else {
			// Fallback se o PouchDB falhar por algum motivo de compatibilidade
			if (typeof navigator !== "undefined" && navigator.onLine) {
				await supabase.from("telemetry_ods").insert([
					{
						session_id: sessionId,
						ods_target: event.ods_target,
						action_type: event.action_type,
						location_context: event.location_context,
						metadata: event.metadata || {},
					},
				]);
			}
		}
	} catch (err) {
		console.warn("Falha na requisição de telemetria:", err);
	}
};
