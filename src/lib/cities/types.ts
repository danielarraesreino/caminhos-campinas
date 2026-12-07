import type { ServiceLocation } from "@/contexts/ServicesContext";

export type VerificationStatus =
	| "verified"
	| "estimated"
	| "pending_primary_source";

export interface DataProvenance {
	codigo_ibge: string;
	source_org: string;
	source_url: string;
	reference_date: string;
	fetched_at: string;
	sha256: string;
	verification_status: VerificationStatus;
}

export interface CityCounts {
	total_services?: number;
	total_services_and_oscs: number;
	centro_pop?: number;
	cras?: number;
	creas?: number;
	acolhimento?: number;
	cnes_total: number;
	caps: number;
	ubs: number;
	upa: number;
	oscs_ipea: number;
	oscs_mapped?: number;
}

export interface CityMetadata {
	codigo_ibge: string;
	codigo_ibge_6: string;
	slug: string;
	nome: string;
	uf: string;
	regiao: string;
	coords_centro: [number, number];
	status: "pilot_active" | "candidate" | "community_draft";
	population_general?: {
		total: number;
		reference_year: number;
		source_org: string;
		source_url: string;
		verification_status: VerificationStatus;
	};
	population_pop_rua?: {
		official: number | null;
		reference_year: number;
		source_org: string;
		source_url?: string;
		verification_status: VerificationStatus;
		ngo_estimate?: number;
	};
	shelter_beds?: {
		total: number;
		verification_status: VerificationStatus;
		notes?: string;
	};
	counts?: CityCounts;
	summary_sha256?: string;
	generated_at?: string;
	official_sources: Array<{
		id: string;
		source_org: string;
		source_url: string;
		verification_status: VerificationStatus;
	}>;
}

export interface AuditableServiceRecord extends ServiceLocation {
	codigo_ibge: string;
	cnes_code?: string;
	osc_id?: string | number;
	provenance: DataProvenance;
}

export interface CityOpenDataSnapshot {
	codigo_ibge: string;
	codigo_ibge_6: string;
	nome: string;
	uf: string;
	generated_at: string;
	sources_status: Record<
		string,
		{
			ok: boolean;
			records?: number;
			source_url: string;
			error?: string;
		}
	>;
	services: AuditableServiceRecord[];
}

export interface CityOpenDataSummary {
	codigo_ibge: string;
	codigo_ibge_6: string;
	nome: string;
	uf: string;
	population_general_2022: number | null;
	generated_at: string;
	raw_snapshot_sha256: string;
	counts: CityCounts;
	sources_status: Record<
		string,
		{
			ok: boolean;
			records?: number;
			included_in_map?: number;
			source_url: string;
			error?: string;
		}
	>;
}

export interface CityOpenDataPackage {
	metadata: CityMetadata;
	summary: CityOpenDataSummary;
	services: AuditableServiceRecord[];
}
