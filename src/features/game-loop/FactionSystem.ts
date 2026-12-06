import type { GameState } from "@/types/GameState";

export type FactionId =
	| "MUTUAL_AID"
	| "INFORMAL_ECONOMY"
	| "INSTITUTIONAL"
	| "TERRITORIAL";

export const FACTION_NAMES: Record<FactionId, string> = {
	MUTUAL_AID: "Mutual Aid Hubs",
	INFORMAL_ECONOMY: "Informal Economies",
	INSTITUTIONAL: "Institutional Liaisons",
	TERRITORIAL: "Territorial Guardians",
};

export class FactionSystem {
	/**
	 * Computes passive decay or boost based on current standings.
	 * Returns an array of changes to apply.
	 */
	static getPassiveInfluenceChanges(
		factions: GameState["factions"],
	): { faction: FactionId; amount: number }[] {
		const changes: { faction: FactionId; amount: number }[] = [];
		for (const [faction, influence] of Object.entries(factions)) {
			const val = influence as number;
			// Slowly drift towards 20 (base level) if high, or slowly increase if very low
			if (val > 30) {
				changes.push({ faction: faction as FactionId, amount: -0.2 });
			} else if (val < 10) {
				changes.push({ faction: faction as FactionId, amount: 0.1 });
			}
		}
		return changes;
	}
}
