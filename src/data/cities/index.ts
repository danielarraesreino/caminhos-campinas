import campinasCnesVerified from "@/data/cities/3509502-campinas/cnes-sus-verified.json";
import campinasMetadata from "@/data/cities/3509502-campinas/metadata.json";
import campinasOpenDataSummary from "@/data/cities/3509502-campinas/open-data-summary.json";
import wave1Catalog from "@/data/cities/wave1-catalog.json";
import type {
	AuditableServiceRecord,
	CityMetadata,
	CityOpenDataSummary,
} from "@/lib/cities/types";

export const DEFAULT_CITY_IBGE = "3509502";

const catalogCities = (wave1Catalog.cities || []) as CityMetadata[];

export const AVAILABLE_CITIES: CityMetadata[] =
	catalogCities.length > 0
		? catalogCities.map((city) =>
				city.codigo_ibge === DEFAULT_CITY_IBGE
					? {
							...(campinasMetadata as CityMetadata),
							...city,
							population_pop_rua: (campinasMetadata as CityMetadata)
								.population_pop_rua,
							shelter_beds: (campinasMetadata as CityMetadata).shelter_beds,
						}
					: city,
			)
		: [campinasMetadata as CityMetadata];

export const CAMPINAS_CNES_SERVICES =
	campinasCnesVerified as AuditableServiceRecord[];

export const CAMPINAS_OPEN_DATA_SUMMARY =
	campinasOpenDataSummary as CityOpenDataSummary;

export const WAVE1_TOTAL_SERVICES = AVAILABLE_CITIES.reduce(
	(acc, city) => acc + (city.counts?.total_services ?? 0),
	0,
);

export function buildSummaryFromCity(city: CityMetadata): CityOpenDataSummary {
	if (city.codigo_ibge === DEFAULT_CITY_IBGE && !city.counts?.centro_pop) {
		return CAMPINAS_OPEN_DATA_SUMMARY;
	}
	return {
		codigo_ibge: city.codigo_ibge,
		codigo_ibge_6: city.codigo_ibge_6,
		nome: city.nome,
		uf: city.uf,
		population_general_2022: city.population_general?.total ?? null,
		generated_at: city.generated_at || wave1Catalog.generated_at,
		raw_snapshot_sha256:
			city.summary_sha256 || CAMPINAS_OPEN_DATA_SUMMARY.raw_snapshot_sha256,
		counts: city.counts || CAMPINAS_OPEN_DATA_SUMMARY.counts,
		sources_status: {},
	};
}

export function normalizeIbge6(ibge7: string): string {
	const digits = ibge7.replace(/\D/g, "");
	return digits.slice(0, 6);
}

export function getCityByIbge(ibge: string): CityMetadata | undefined {
	const clean = ibge.replace(/\D/g, "");
	return AVAILABLE_CITIES.find(
		(city) => city.codigo_ibge === clean || city.codigo_ibge_6 === clean,
	);
}

export function getCityBySlug(slug: string): CityMetadata | undefined {
	const target = slug.trim().toLowerCase();
	return AVAILABLE_CITIES.find((city) => city.slug === target);
}

export function haversineKm(
	lat1: number,
	lng1: number,
	lat2: number,
	lng2: number,
): number {
	const toRad = (deg: number) => (deg * Math.PI) / 180;
	const earthRadiusKm = 6371;
	const dLat = toRad(lat2 - lat1);
	const dLng = toRad(lng2 - lng1);
	const a =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
	return 2 * earthRadiusKm * Math.asin(Math.sqrt(a));
}

export function findNearestCity(lat: number, lng: number): CityMetadata {
	let best = AVAILABLE_CITIES[0];
	let bestDist = Number.POSITIVE_INFINITY;
	for (const city of AVAILABLE_CITIES) {
		const [cLat, cLng] = city.coords_centro;
		const dist = haversineKm(lat, lng, cLat, cLng);
		if (dist < bestDist) {
			bestDist = dist;
			best = city;
		}
	}
	return best;
}
