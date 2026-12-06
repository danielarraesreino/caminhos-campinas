import type { GameState } from "@/types/GameState";

export type WeatherCondition = "CLEAR" | "RAIN" | "HEATWAVE" | "COLD_SNAP";

export class WeatherSystem {
	static generateForecast(current: GameState["weather"]): GameState["weather"] {
		if (current.durationHours > 1) {
			return { ...current, durationHours: current.durationHours - 1 };
		}

		const roll = Math.random();
		let condition: WeatherCondition = "CLEAR";
		let temp = 25;
		const duration = Math.floor(Math.random() * 8) + 4; // 4 to 11 hours

		if (roll < 0.2) {
			condition = "RAIN";
			temp = 18;
		} else if (roll < 0.3) {
			condition = "HEATWAVE";
			temp = 38;
		} else if (roll < 0.4) {
			condition = "COLD_SNAP";
			temp = 8;
		} else {
			condition = "CLEAR";
			temp = 25;
		}

		return { condition, temperature: temp, durationHours: duration };
	}

	static applyWeatherEffects(
		weather: GameState["weather"],
		isAtShelter: boolean,
		inventory: { name: string }[],
	) {
		let sanityDrain = 0;
		let healthDrain = 0;
		let energyDrain = 0;

		const hasCardboard = inventory.some((i) =>
			i.name.toLowerCase().includes("papel"),
		);
		const hasUmbrella = inventory.some(
			(i) =>
				i.name.toLowerCase().includes("guarda-chuva") ||
				i.name.toLowerCase().includes("capa"),
		);
		const hasCoat = inventory.some(
			(i) =>
				i.name.toLowerCase().includes("casaco") ||
				i.name.toLowerCase().includes("cobertor"),
		);

		if (isAtShelter) return { sanityDrain, healthDrain, energyDrain };

		switch (weather.condition) {
			case "RAIN":
				if (!hasUmbrella) {
					sanityDrain += 1.5;
					healthDrain += 1.0;
				}
				break;
			case "HEATWAVE":
				sanityDrain += 0.5;
				energyDrain += 1.5;
				healthDrain += 0.5;
				break;
			case "COLD_SNAP":
				if (!hasCoat && !hasCardboard) {
					healthDrain += 2.0;
					energyDrain += 1.0;
				}
				break;
		}

		return { sanityDrain, healthDrain, energyDrain };
	}
}
