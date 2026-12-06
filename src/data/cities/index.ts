import campinasCnesVerified from "@/data/cities/3509502-campinas/cnes-sus-verified.json";
import campinasMetadata from "@/data/cities/3509502-campinas/metadata.json";
import campinasOpenDataSummary from "@/data/cities/3509502-campinas/open-data-summary.json";
import type {
	AuditableServiceRecord,
	CityMetadata,
	CityOpenDataSummary,
} from "@/lib/cities/types";

export const DEFAULT_CITY_IBGE = "3509502";

export const AVAILABLE_CITIES: CityMetadata[] = [
	campinasMetadata as CityMetadata,
];

export const CAMPINAS_CNES_SERVICES =
	campinasCnesVerified as AuditableServiceRecord[];

export const CAMPINAS_OPEN_DATA_SUMMARY =
	campinasOpenDataSummary as CityOpenDataSummary;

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
