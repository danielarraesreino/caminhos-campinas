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
	oscs_work_income?: number;
}

export interface TerritorialProfile {
	porte_ibge: string;
	short_description: string;
	local_summary?: string | null;
}

export interface WorkAndIncomeProfile {
	national_channels: string[];
	work_oscs_mapped: number;
	local_programs_status: "verified" | "pending_local_validation";
	local_highlights: string[];
}

export interface PublicPoliciesProfile {
	national_framework: string[];
	municipal_indicators: {
		has_centro_pop: boolean;
		has_acolhimento_adulto: boolean;
		has_caps: boolean;
		cras_count: number;
		creas_count: number;
	};
	local_governance: {
		comite_intersetorial: "verified" | "pending_local_validation";
		plano_municipal_pop_rua: "verified" | "pending_local_validation";
		consultorio_na_rua: "verified" | "pending_local_validation";
	};
}

export interface CityMedia {
	cover_image_url: string | null;
}

export interface SocioeconomicProfile {
	idhm: number | null;
	idhm_year: number | null;
	gini: number | null;
	gini_year: number | null;
	renda_per_capita: number | null;
	pib_per_capita: number | null;
	pib_year: number | null;
	sources: string[];
}

export interface PoliticalMayorInfo {
	name: string;
	party: string;
	coalition: string;
	vote_pct: string;
	status: string;
	round: number;
	mandate: string;
}

export interface PoliticalCouncilSeat {
	party: string;
	seats: number;
}

export interface PoliticalCouncilor {
	name: string;
	party: string;
	vote_pct?: string;
}

export interface PoliticalProfile {
	is_federal_district: boolean;
	note?: string;
	mayor?: PoliticalMayorInfo;
	council?: {
		total_seats: number;
		party_seats: PoliticalCouncilSeat[];
		elected_councilors?: PoliticalCouncilor[];
	};
	source_org: string;
	source_url: string;
}

export interface OdsIndicatorItem {
	ods: string;
	title: string;
	summary: string;
}

export interface OdsVerifiedAction {
	id: string;
	actor_name: string;
	party: string;
	role: string;
	ods_codes: string[];
	title: string;
	action_type: string;
	date: string;
	source_org: string;
	source_url: string;
	verification_status: VerificationStatus;
}

export interface OdsAccountabilityProfile {
	ods_indicators: OdsIndicatorItem[];
	verified_actions: OdsVerifiedAction[];
	submission_policy: string;
}

export interface CompactCatalogEntry {
	ibge: string;
	slug: string;
	nome: string;
	uf: string;
	regiao: string;
	coords: [number, number];
	pop22: number | null;
	porte?: string;
	cover?: string | null;
	idhm?: number | null;
	gini?: number | null;
	pib_pc?: number | null;
	prefeito?: string | null;
	partido?: string | null;
	camara?: number | null;
	pop_rua?: number | null;
	pop_rua_fam?: number | null;
	pop_rua_ref?: string | null;
	pop_rua_fonte?: string | null;
	pop_rua_local?: number | null;
	pop_rua_local_ano?: number | null;
	pop_rua_local_fonte?: string | null;
	pop_rua_ong?: number | null;
	status: "pilot_active" | "candidate" | "community_draft";
	tier: 1 | 2 | 3;
	wave: 1 | 2 | 3;
	capital: boolean;
	counts: {
		total: number;
		total_all: number;
		cp: number;
		cras: number;
		creas: number;
		acolh: number;
		cnes: number;
		caps: number;
		ubs: number;
		upa: number;
		osc: number;
		osc_map: number;
		osc_work?: number;
	};
	sha: string;
	gen: string;
}

export interface CompactCitiesCatalog {
	schema_version: string;
	wave: string;
	generated_at: string;
	total_cities: number;
	total_ufs: number;
	total_services: number;
	cities: CompactCatalogEntry[];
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
	maturity_tier?: 1 | 2 | 3;
	wave?: 1 | 2 | 3;
	is_capital?: boolean;
	schema_version?: string;
	porte_ibge?: string;
	cover_image_url?: string | null;
	territorial_profile?: TerritorialProfile;
	work_and_income?: WorkAndIncomeProfile;
	public_policies?: PublicPoliciesProfile;
	media?: CityMedia;
	socioeconomic?: SocioeconomicProfile;
	political_profile?: PoliticalProfile;
	ods_accountability?: OdsAccountabilityProfile;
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
		reference_month?: number;
		reference_date?: string;
		source_org: string;
		source_url?: string;
		verification_status: VerificationStatus;
		ngo_estimate?: number;
		cadunico_count?: number | null;
		cadunico_families?: number | null;
		cadunico_reference?: string | null;
		cadunico_reference_year?: number | null;
		cadunico_reference_month?: number | null;
		cadunico_source_org?: string | null;
		cadunico_source_url?: string | null;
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
	osc_focus?: "work_income" | "social";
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
	schema_version?: string;
	metadata: CityMetadata;
	summary: CityOpenDataSummary;
	services: AuditableServiceRecord[];
}
