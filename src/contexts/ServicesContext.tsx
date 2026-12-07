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

import {
	AVAILABLE_CITIES,
	buildSummaryFromCity,
	CAMPINAS_CNES_SERVICES,
	DEFAULT_CITY_IBGE,
	findNearestCity,
	getCityByIbge,
	getCityBySlug,
} from "@/data/cities";
import SERVICES_DATA from "@/data/services-campinas.json";
import EDUCATION_DATA from "@/data/services-education.json";
import EXPANSION_DATA from "@/data/services-expansion.json";
import type {
	CityMetadata,
	CityOpenDataPackage,
	CityOpenDataSummary,
} from "@/lib/cities/types";
import { resolveCityDataUrl } from "@/lib/formacaoMediaUrl";

const CITY_STORAGE_KEY = "caminhos_active_city_ibge";
const CITY_PKG_STORAGE_PREFIX = "caminhos_city_pkg_";

// Helper to safely get array from JSON import (handles ES modules default export if needed)
// biome-ignore lint/suspicious/noExplicitAny: JSON imports can be unpredictable in build
const safeArray = (data: any): any[] => {
	if (Array.isArray(data)) return data;
	if (data && Array.isArray(data.default)) return data.default;
	return [];
};

function buildCampinasCuratedServices(): ServiceLocation[] {
	const map = new Map<string, ServiceLocation>();

	safeArray(SERVICES_DATA).forEach((s) => {
		if (s && typeof s === "object" && s.id) {
			map.set(s.id, {
				...s,
				type: s.type as ServiceType,
				effects: s.effects || {},
			});
		}
	});

	safeArray(EDUCATION_DATA).forEach((s) => {
		if (s && typeof s === "object" && s.id) {
			const existing = map.get(s.id);
			map.set(s.id, {
				...existing,
				...s,
				type: "EDUCATION" as ServiceType,
				category: "Educação Online",
				coords:
					s.coords ||
					existing?.coords ||
					([-22.905, -47.06] as [number, number]),
				opening_hours: s.opening_hours || "24h",
				effects: s.effects || existing?.effects || {},
			});
		}
	});

	safeArray(EXPANSION_DATA).forEach((s) => {
		if (s && typeof s === "object" && s.id) {
			const existing = map.get(s.id);
			map.set(s.id, {
				...existing,
				...s,
				coords: (s.coordinates || existing?.coords) as [number, number],
				requirements: s.requirements || existing?.requirements || [],
				effects: s.effects || existing?.effects || {},
			});
		}
	});

	for (const s of CAMPINAS_CNES_SERVICES) {
		if (s?.id && !map.has(s.id)) {
			map.set(s.id, {
				...s,
				type: s.type as ServiceType,
				effects: s.effects || {},
			});
		}
	}

	return Array.from(map.values());
}

const CAMPINAS_CURATED_SERVICES = buildCampinasCuratedServices();

function mergeServicesForCity(
	ibge: string,
	packageServices: ServiceLocation[],
): ServiceLocation[] {
	if (ibge !== DEFAULT_CITY_IBGE) {
		return packageServices.map((s) => ({
			...s,
			type: s.type as ServiceType,
			effects: s.effects || {},
		}));
	}

	// Em Campinas, mantém a curadoria + serviços CNES e adiciona os novos do SUAS 2024 sem duplicar
	const map = new Map<string, ServiceLocation>();
	for (const s of CAMPINAS_CURATED_SERVICES) {
		map.set(s.id, s);
	}
	for (const s of packageServices) {
		if (s?.id && !map.has(s.id)) {
			map.set(s.id, {
				...s,
				type: s.type as ServiceType,
				effects: s.effects || {},
			});
		}
	}
	return Array.from(map.values());
}

export type ServiceType =
	| "ALIMENTACAO"
	| "ABRIGO"
	| "SAUDE"
	| "ASSISTENCIA"
	| "TRABALHO"
	| "EDUCATION"
	| "DOCUMENTS"
	| "HEALTH_MENTAL"
	| "OUTRO";

export interface ServiceLocation {
	id: string;
	name: string;
	type: ServiceType | string; // Allow string for raw JSON compatibility
	coords: [number, number] | null;
	address?: string;
	category?: string;
	description?: string;
	rules?: string;
	requirements?: string[];
	phone?: string;
	opening_hours?: string; // Optional
	forbidden_items?: string[];
	effects?: {
		hunger?: number;
		health?: number;
		hygiene?: number;
		sanity?: number;
		energy?: number;
		dignity?: number;
		money?: number;
		stabilityGap?: number;
		addBuff?: string;
		security?: number;
	};
	interactionType?: "BONDING" | "STANDARD"; // New: Bonding mechanic
	// biome-ignore lint/suspicious/noExplicitAny: flexible interaction structure
	interactions?: any[]; // Keep interactions flexible
	action_type?: "map" | "link"; // New: Link vs Map intent
	url?: string; // New: URL for online actions
	relatedLink?: string; // New: External link for side actions (e.g. scheduling)
	cnes_code?: string;
	provenance?: {
		source_org: string;
		source_url: string;
		reference_date: string;
		sha256: string;
		verification_status: string;
	};
}

interface ServicesContextProps {
	services: ServiceLocation[];
	loading: boolean;
	error: string | null;
	filterServices: (type: ServiceType | "all") => ServiceLocation[];
	refreshServices: () => Promise<void>;
	activeCityIbge: string;
	activeCity: CityMetadata;
	activeCitySummary: CityOpenDataSummary;
	availableCities: CityMetadata[];
	setActiveCityIbge: (ibgeOrSlug: string) => void;
	detectNearestCity: () => Promise<CityMetadata | null>;
}

const ServicesContext = createContext<ServicesContextProps | undefined>(
	undefined,
);

const _STORAGE_KEY = "services_data";

export function ServicesProvider({ children }: { children: React.ReactNode }) {
	const [activeCityIbge, setActiveCityIbgeState] =
		useState<string>(DEFAULT_CITY_IBGE);
	const [services, setServices] = useState<ServiceLocation[]>(
		CAMPINAS_CURATED_SERVICES,
	);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const cacheRef = useRef<Map<string, CityOpenDataPackage>>(new Map());

	const activeCity = getCityByIbge(activeCityIbge) || AVAILABLE_CITIES[0];

	const [activeCitySummary, setActiveCitySummary] =
		useState<CityOpenDataSummary>(() => buildSummaryFromCity(activeCity));

	const loadCityPackage = useCallback(async (ibge: string, force = false) => {
		const targetCity = getCityByIbge(ibge) || AVAILABLE_CITIES[0];
		const code = targetCity.codigo_ibge;

		if (!force && cacheRef.current.has(code)) {
			const cached = cacheRef.current.get(code);
			if (cached) {
				setServices(mergeServicesForCity(code, cached.services));
				setActiveCitySummary(cached.summary);
				return;
			}
		}

		// Cache instantâneo offline via localStorage se já visitado
		if (!force && typeof window !== "undefined") {
			try {
				const rawLocal = localStorage.getItem(
					`${CITY_PKG_STORAGE_PREFIX}${code}`,
				);
				if (rawLocal) {
					const parsedLocal = JSON.parse(rawLocal) as CityOpenDataPackage;
					cacheRef.current.set(code, parsedLocal);
					setServices(mergeServicesForCity(code, parsedLocal.services || []));
					if (parsedLocal.summary) {
						setActiveCitySummary(parsedLocal.summary);
					}
				}
			} catch {
				// Ignora cache corrompido
			}
		}

		setLoading(true);
		setError(null);

		const primaryUrl = resolveCityDataUrl(code);
		const fallbackUrl = `/data/cities/${code}.json`;
		const urls =
			primaryUrl === fallbackUrl ? [primaryUrl] : [primaryUrl, fallbackUrl];

		try {
			let pkg: CityOpenDataPackage | null = null;
			for (const url of urls) {
				try {
					const resp = await fetch(url);
					if (resp.ok) {
						pkg = (await resp.json()) as CityOpenDataPackage;
						break;
					}
				} catch {
					// Tenta fallback local
				}
			}

			if (pkg) {
				cacheRef.current.set(code, pkg);
				setServices(mergeServicesForCity(code, pkg.services || []));
				setActiveCitySummary(pkg.summary || buildSummaryFromCity(targetCity));
				if (typeof window !== "undefined") {
					try {
						localStorage.setItem(
							`${CITY_PKG_STORAGE_PREFIX}${code}`,
							JSON.stringify(pkg),
						);
					} catch {
						// Ignora quota de localStorage cheia
					}
				}
			} else if (code === DEFAULT_CITY_IBGE) {
				setServices(CAMPINAS_CURATED_SERVICES);
				setActiveCitySummary(buildSummaryFromCity(targetCity));
			} else {
				setServices([]);
				setActiveCitySummary(buildSummaryFromCity(targetCity));
				setError(
					`Não foi possível carregar a rede de ${targetCity.nome} no momento.`,
				);
			}
		} finally {
			setLoading(false);
		}
	}, []);

	// Hidratação inicial: ?cidade= na URL > localStorage > padrão Campinas
	useEffect(() => {
		if (typeof window === "undefined") return;
		const params = new URLSearchParams(window.location.search);
		const urlCity = params.get("cidade");
		const storedCity = localStorage.getItem(CITY_STORAGE_KEY);
		const candidate = urlCity || storedCity || DEFAULT_CITY_IBGE;
		const matched = getCityByIbge(candidate) || getCityBySlug(candidate);
		const resolvedIbge = matched ? matched.codigo_ibge : DEFAULT_CITY_IBGE;
		setActiveCityIbgeState(resolvedIbge);
		void loadCityPackage(resolvedIbge);
	}, [loadCityPackage]);

	const setActiveCityIbge = useCallback(
		(ibgeOrSlug: string) => {
			const matched = getCityByIbge(ibgeOrSlug) || getCityBySlug(ibgeOrSlug);
			if (!matched) return;
			setActiveCityIbgeState(matched.codigo_ibge);
			setActiveCitySummary(buildSummaryFromCity(matched));
			if (typeof window !== "undefined") {
				localStorage.setItem(CITY_STORAGE_KEY, matched.codigo_ibge);
			}
			void loadCityPackage(matched.codigo_ibge);
		},
		[loadCityPackage],
	);

	const refreshServices = useCallback(async () => {
		await loadCityPackage(activeCityIbge, true);
	}, [activeCityIbge, loadCityPackage]);

	const detectNearestCity =
		useCallback(async (): Promise<CityMetadata | null> => {
			if (typeof window === "undefined" || !("geolocation" in navigator)) {
				return null;
			}
			return new Promise((resolve) => {
				navigator.geolocation.getCurrentPosition(
					(pos) => {
						const nearest = findNearestCity(
							pos.coords.latitude,
							pos.coords.longitude,
						);
						setActiveCityIbge(nearest.codigo_ibge);
						resolve(nearest);
					},
					() => resolve(null),
					{ timeout: 8000, maximumAge: 300000 },
				);
			});
		}, [setActiveCityIbge]);

	const filterServices = useCallback(
		(type: ServiceType | "all") => {
			if (type === "all") return services;

			return services.filter((s) => {
				const isExactMatch = s.type === type;
				if (isExactMatch) return true;

				if (type === "ALIMENTACAO" && (s.effects?.hunger || 0) > 0) return true;

				if (
					type === "SAUDE" &&
					(s.type === "HEALTH_MENTAL" || (s.effects?.health || 0) > 0)
				)
					return true;
				if (
					type === "ABRIGO" &&
					(s.effects?.energy || 0) > 0 &&
					s.type !== "ABRIGO"
				)
					return true;

				return false;
			});
		},
		[services],
	);

	return (
		<ServicesContext.Provider
			value={{
				services,
				loading,
				error,
				filterServices,
				refreshServices,
				activeCityIbge,
				activeCity,
				activeCitySummary,
				availableCities: AVAILABLE_CITIES,
				setActiveCityIbge,
				detectNearestCity,
			}}
		>
			{children}
		</ServicesContext.Provider>
	);
}

export function useServices() {
	const context = useContext(ServicesContext);
	if (context === undefined) {
		throw new Error("useServices must be used within a ServicesProvider");
	}
	return context;
}
