"use client";

import {
	AlertTriangle,
	ArrowLeft,
	ArrowRight,
	Briefcase,
	Check,
	CheckCircle2,
	Clock,
	Copy,
	Download,
	ExternalLink,
	Landmark,
	MapPin,
	Navigation,
	Phone,
	QrCode,
	Scale,
	ShieldCheck,
	Target,
	Users,
} from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useMemo, useState } from "react";
import { type ServiceLocation, useServices } from "@/contexts/ServicesContext";
import {
	buildDirectionsUrl,
	buildMunicipalDiagnosis,
	buildPragmaticResponse,
	formatTelHref,
	PRAGMATIC_NEEDS,
	type PragmaticNeedId,
} from "@/lib/cities/pragmaticGuide";
import type { CityMetadata, CityOpenDataPackage } from "@/lib/cities/types";
import { resolveCityDataUrl } from "@/lib/formacaoMediaUrl";
import { SITE_URL } from "@/lib/siteConfig";

const MapCore = dynamic(() => import("@/features/survival-map/MapCore"), {
	loading: () => (
		<div className="h-full w-full flex items-center justify-center text-xs text-[#9BA3B0]">
			Carregando mini-mapa territorial...
		</div>
	),
	ssr: false,
});

interface MunicipalityOfferClientProps {
	city: CityMetadata;
}

export function MunicipalityOfferClient({
	city,
}: MunicipalityOfferClientProps) {
	const {
		activeCityIbge,
		setActiveCityIbge,
		services: contextServices,
	} = useServices();

	const [fullPackage, setFullPackage] = useState<CityOpenDataPackage | null>(
		null,
	);
	const [loadingPkg, setLoadingPkg] = useState(true);
	const [selectedNeed, setSelectedNeed] =
		useState<PragmaticNeedId>("alimentacao");
	const [copied, setCopied] = useState(false);

	useEffect(() => {
		if (activeCityIbge !== city.codigo_ibge) {
			setActiveCityIbge(city.codigo_ibge);
		}
	}, [activeCityIbge, city.codigo_ibge, setActiveCityIbge]);

	useEffect(() => {
		let active = true;
		setLoadingPkg(true);

		const primaryUrl = resolveCityDataUrl(city.codigo_ibge);
		const fallbackUrl = `/data/cities/${city.codigo_ibge}.json`;
		const urls =
			primaryUrl === fallbackUrl ? [primaryUrl] : [primaryUrl, fallbackUrl];

		async function fetchPackage() {
			for (const url of urls) {
				try {
					const resp = await fetch(url);
					if (resp.ok) {
						const parsed = (await resp.json()) as CityOpenDataPackage;
						if (active) {
							setFullPackage(parsed);
							setLoadingPkg(false);
						}
						return;
					}
				} catch {
					// Tenta fallback local
				}
			}
			if (active) {
				setLoadingPkg(false);
			}
		}

		void fetchPackage();
		return () => {
			active = false;
		};
	}, [city.codigo_ibge]);

	const effectiveCity = useMemo<CityMetadata>(() => {
		if (!fullPackage?.metadata) return city;
		return {
			...city,
			...fullPackage.metadata,
			counts:
				fullPackage.summary?.counts ||
				fullPackage.metadata.counts ||
				city.counts,
			summary_sha256:
				fullPackage.summary?.raw_snapshot_sha256 || city.summary_sha256,
		};
	}, [city, fullPackage]);

	const effectiveServices = useMemo<ServiceLocation[]>(() => {
		if (fullPackage?.services && fullPackage.services.length > 0) {
			return fullPackage.services;
		}
		if (activeCityIbge === city.codigo_ibge) {
			return contextServices;
		}
		return [];
	}, [fullPackage, activeCityIbge, city.codigo_ibge, contextServices]);

	const diagnosis = useMemo(
		() => buildMunicipalDiagnosis(effectiveCity),
		[effectiveCity],
	);

	const pragmatic = useMemo(
		() =>
			buildPragmaticResponse(effectiveCity, effectiveServices, selectedNeed),
		[effectiveCity, effectiveServices, selectedNeed],
	);

	const mapResources = useMemo(
		() =>
			effectiveServices
				.filter(
					(s) =>
						Array.isArray(s.coords) &&
						s.coords.length === 2 &&
						s.coords[0] != null &&
						s.coords[1] != null,
				)
				.slice(0, 120)
				.map((s) => ({
					id: s.id,
					name: s.name,
					type: String(s.type),
					lat: (s.coords as [number, number])[0],
					lng: (s.coords as [number, number])[1],
				})),
		[effectiveServices],
	);

	const shareUrl = `${SITE_URL}/municipios/${effectiveCity.slug}`;
	const jsonDownloadUrl = resolveCityDataUrl(effectiveCity.codigo_ibge);
	const coverImageUrl =
		effectiveCity.cover_image_url || effectiveCity.media?.cover_image_url;
	const socio = effectiveCity.socioeconomic;
	const political = effectiveCity.political_profile;
	const counts = effectiveCity.counts;
	const shaHash = (
		effectiveCity.summary_sha256 ||
		fullPackage?.summary?.raw_snapshot_sha256 ||
		""
	).slice(0, 12);

	const handleCopyLink = async () => {
		try {
			await navigator.clipboard.writeText(shareUrl);
			setCopied(true);
			setTimeout(() => setCopied(false), 2500);
		} catch {
			// Ignora erro de clipboard em ambiente restrito
		}
	};

	const pop22 = effectiveCity.population_general?.total;
	const popRua = effectiveCity.population_pop_rua;
	const cadunicoCount =
		popRua?.cadunico_count ??
		(popRua?.source_org?.includes("Cadastro Único") ? popRua.official : null);
	const cadunicoFamilies = popRua?.cadunico_families ?? null;
	const cadunicoRef =
		popRua?.cadunico_reference ||
		(popRua?.reference_month && popRua?.reference_year
			? `${String(popRua.reference_month).padStart(2, "0")}/${popRua.reference_year}`
			: null);
	const cadunicoSourceOrg =
		popRua?.cadunico_source_org ||
		(popRua?.source_org?.includes("Cadastro Único")
			? popRua.source_org
			: "MDS / SAGICAD / DECAU — Cadastro Único (VIS Data 3)");
	const cadunicoSourceUrl =
		popRua?.cadunico_source_url || popRua?.source_url || null;
	const hasDistinctLocalCensus =
		popRua?.official != null &&
		!popRua.source_org.includes("Cadastro Único") &&
		popRua.verification_status === "verified";
	const verifiedActions =
		effectiveCity.ods_accountability?.verified_actions || [];

	return (
		<main className="min-h-screen bg-[#0B0E14] text-[#F5F3EE] pt-24 pb-24 px-4 sm:px-6 lg:px-8">
			<div className="max-w-6xl mx-auto space-y-10">
				{/* Navegação e Cabeçalho */}
				<div className="flex flex-wrap items-center justify-between gap-3">
					<Link
						href="/municipios"
						className="inline-flex items-center gap-2 text-xs font-semibold text-[#9BA3B0] hover:text-[#F5F3EE] transition-colors"
					>
						<ArrowLeft className="w-4 h-4" /> Todos os Municípios
					</Link>
					<Link
						href={`/recursos?cidade=${effectiveCity.codigo_ibge}`}
						className="inline-flex items-center gap-2 rounded-xl bg-[#2BB673] hover:bg-[#32c980] text-[#0B0E14] font-bold px-4 py-2 text-xs transition-colors"
					>
						<MapPin className="w-3.5 h-3.5" /> Abrir Guia de Rua de{" "}
						{effectiveCity.nome}
					</Link>
				</div>

				{/* BLOCO 1 — CAPA VISUAL / MINI-MAPA REAL & SÍNTESE TERRITORIAL */}
				<section className="rounded-3xl bg-[#121722] border border-white/12 p-6 sm:p-8 space-y-6">
					<div className="space-y-3">
						<div className="flex flex-wrap items-center gap-2">
							<span className="px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider bg-[#2BB673]/15 text-[#2BB673] border border-[#2BB673]/30">
								{diagnosis.tierLabel}
							</span>
							<span className="px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider bg-[#E5A93B]/15 text-[#E5A93B] border border-[#E5A93B]/30">
								{diagnosis.porteLabel}
							</span>
							<span className="px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider bg-white/5 text-[#9BA3B0] border border-white/10">
								{effectiveCity.regiao}
							</span>
							{effectiveCity.is_capital && (
								<span className="px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider bg-sky-500/15 text-sky-300 border border-sky-500/30">
									Capital Estadual
								</span>
							)}
						</div>

						<h1
							className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F5F3EE]"
							style={{ fontFamily: "var(--font-display), sans-serif" }}
						>
							{effectiveCity.nome}{" "}
							<span className="text-[#E5A93B]">/ {effectiveCity.uf}</span>
						</h1>

						<p className="text-sm sm:text-base text-[#9BA3B0] max-w-3xl leading-relaxed">
							{diagnosis.shortDescription}
						</p>
					</div>

					{/* Visual: Capa Curada (quando houver) + Mini-Mapa Territorial Real */}
					<div
						className={`grid grid-cols-1 ${coverImageUrl ? "lg:grid-cols-12" : "lg:grid-cols-12"} gap-5 items-stretch`}
					>
						{coverImageUrl && (
							<div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-white/10 min-h-[240px] bg-[#0B0E14]">
								<Image
									src={coverImageUrl}
									alt={`Vista territorial de ${effectiveCity.nome}/${effectiveCity.uf}`}
									fill
									className="object-cover"
									sizes="(max-width: 1024px) 100vw, 40vw"
								/>
								<div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14]/90 via-transparent to-transparent flex items-end p-4">
									<p className="text-xs font-mono text-[#F5F3EE]">
										Piloto Territorial · IBGE {effectiveCity.codigo_ibge}
									</p>
								</div>
							</div>
						)}

						<div
							className={`${coverImageUrl ? "lg:col-span-7" : "lg:col-span-7"} rounded-2xl overflow-hidden border border-white/10 h-[260px] bg-[#0B0E14] relative`}
						>
							<MapCore
								userPosition={null}
								cityCenter={effectiveCity.coords_centro}
								resources={mapResources}
							/>
							<div className="pointer-events-none absolute bottom-2 left-2 z-[400] px-2.5 py-1 rounded-lg bg-[#0B0E14]/85 border border-white/15 text-[10px] font-mono text-[#F5F3EE]">
								{loadingPkg
									? "Sincronizando equipamentos..."
									: `${mapResources.length} pontos georreferenciados`}
							</div>
						</div>

						{!coverImageUrl && (
							<div className="lg:col-span-5 grid grid-cols-2 gap-3">
								<div className="rounded-2xl bg-[#0B0E14] border border-white/10 p-4 flex flex-col justify-between">
									<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
										Centros POP
									</span>
									<strong className="text-3xl font-extrabold text-[#E5A93B]">
										{counts?.centro_pop ?? 0}
									</strong>
									<span className="text-[11px] text-[#9BA3B0]">
										Censo SUAS 2024
									</span>
								</div>
								<div className="rounded-2xl bg-[#0B0E14] border border-white/10 p-4 flex flex-col justify-between">
									<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
										Acolhimento Adulto
									</span>
									<strong className="text-3xl font-extrabold text-[#F5F3EE]">
										{counts?.acolhimento ?? 0}
									</strong>
									<span className="text-[11px] text-[#9BA3B0]">
										Unidades sem sigilo
									</span>
								</div>
								<div className="rounded-2xl bg-[#0B0E14] border border-white/10 p-4 flex flex-col justify-between">
									<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
										Saúde SUS (CNES)
									</span>
									<strong className="text-3xl font-extrabold text-[#2BB673]">
										{counts?.cnes_total ?? 0}
									</strong>
									<span className="text-[11px] text-[#9BA3B0]">
										{counts?.caps ?? 0} CAPS · {counts?.ubs ?? 0} UBS ·{" "}
										{counts?.upa ?? 0} UPA
									</span>
								</div>
								<div className="rounded-2xl bg-[#0B0E14] border border-white/10 p-4 flex flex-col justify-between">
									<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
										CRAS / CREAS
									</span>
									<strong className="text-3xl font-extrabold text-sky-400">
										{(counts?.cras ?? 0) + (counts?.creas ?? 0)}
									</strong>
									<span className="text-[11px] text-[#9BA3B0]">
										{counts?.cras ?? 0} CRAS · {counts?.creas ?? 0} CREAS
									</span>
								</div>
							</div>
						)}
					</div>

					{/* Mini-strip Socioeconômico */}
					<div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
						<div className="rounded-2xl bg-[#0B0E14] border border-white/8 px-4 py-3">
							<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0] block">
								População IBGE 2022
							</span>
							<strong className="text-lg font-bold text-[#F5F3EE]">
								{pop22 ? pop22.toLocaleString("pt-BR") : "—"}
							</strong>
						</div>
						<div className="rounded-2xl bg-[#0B0E14] border border-white/8 px-4 py-3">
							<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0] block">
								IDHM (Atlas/IPEA)
							</span>
							<strong className="text-lg font-bold text-[#2BB673]">
								{socio?.idhm != null
									? `${socio.idhm.toFixed(3).replace(".", ",")} · ${diagnosis.idhmTierLabel}`
									: "—"}
							</strong>
						</div>
						<div className="rounded-2xl bg-[#0B0E14] border border-white/8 px-4 py-3">
							<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0] block">
								Índice de Gini
							</span>
							<strong className="text-lg font-bold text-[#E5A93B]">
								{socio?.gini != null
									? socio.gini.toFixed(2).replace(".", ",")
									: "—"}
							</strong>
						</div>
						<div className="rounded-2xl bg-[#0B0E14] border border-white/8 px-4 py-3">
							<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0] block">
								PIB per Capita {socio?.pib_year || ""}
							</span>
							<strong className="text-lg font-bold text-sky-400">
								{socio?.pib_per_capita != null
									? `R$ ${Math.round(socio.pib_per_capita).toLocaleString("pt-BR")}`
									: "—"}
							</strong>
						</div>
					</div>

					{/* População em Situação de Rua (CadÚnico Federal + Censo Municipal quando houver) */}
					<div className="rounded-2xl bg-[#0B0E14] border border-[#E5A93B]/30 p-5 space-y-3">
						<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
							<div className="flex items-center gap-2">
								<Users className="w-4 h-4 text-[#E5A93B] shrink-0" />
								<span className="text-xs font-mono uppercase tracking-wider text-[#E5A93B]">
									População em Situação de Rua (Pessoas Cadastradas no
									Município)
								</span>
							</div>
							{cadunicoRef && (
								<span className="text-[11px] font-mono text-[#9BA3B0]">
									Competência CadÚnico: {cadunicoRef}
								</span>
							)}
						</div>

						{hasDistinctLocalCensus ? (
							<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
								<div className="rounded-xl bg-[#121722] border border-white/10 p-3.5 space-y-1">
									<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0] block">
										Cadastro Único Federal ({cadunicoRef || "MDS"})
									</span>
									<strong className="text-2xl font-extrabold text-[#E5A93B] block">
										{cadunicoCount != null
											? `${cadunicoCount.toLocaleString("pt-BR")} pessoas`
											: "—"}
									</strong>
									<span className="text-xs text-[#9BA3B0] block">
										{cadunicoFamilies != null
											? `${cadunicoFamilies.toLocaleString("pt-BR")} famílias cadastradas`
											: "Registro federal sem endereço fixo"}
									</span>
								</div>
								<div className="rounded-xl bg-[#121722] border border-[#2BB673]/30 p-3.5 space-y-1">
									<span className="text-[10px] font-mono uppercase tracking-wider text-[#2BB673] block">
										Censo Municipal Presencial ({popRua?.reference_year})
									</span>
									<strong className="text-2xl font-extrabold text-[#F5F3EE] block">
										{popRua?.official != null
											? `${popRua.official.toLocaleString("pt-BR")} pessoas`
											: "—"}
									</strong>
									<span className="text-xs text-[#9BA3B0] block">
										{popRua?.source_org}
										{popRua?.ngo_estimate != null
											? ` · Estimativa rede social: ~${popRua.ngo_estimate.toLocaleString("pt-BR")}`
											: ""}
									</span>
								</div>
							</div>
						) : cadunicoCount != null ? (
							<div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
								<strong className="text-2xl sm:text-3xl font-extrabold text-[#E5A93B]">
									{cadunicoCount.toLocaleString("pt-BR")} pessoas
								</strong>
								{cadunicoFamilies != null && (
									<span className="text-sm font-semibold text-[#F5F3EE]">
										({cadunicoFamilies.toLocaleString("pt-BR")} famílias)
									</span>
								)}
								<span className="text-xs text-[#9BA3B0]">
									inscritas no Cadastro Único do Governo Federal em{" "}
									{effectiveCity.nome}/{effectiveCity.uf}
								</span>
							</div>
						) : (
							<p className="text-xs text-[#9BA3B0]">
								Contagem oficial em integração com o Cadastro Único federal /
								censo municipal.
							</p>
						)}

						<p className="text-xs text-[#9BA3B0] leading-relaxed">
							<strong className="text-[#F5F3EE]">Em linguagem simples:</strong>{" "}
							o Cadastro Único (CadÚnico) registra quantas pessoas em situação
							de rua já foram atendidas e incluídas no cadastro social federal
							no município. Como há subnotificação natural nas ruas, esse valor
							representa o piso oficial registrado — contagens locais
							presenciais ajudam a enxergar quem ainda está fora do cadastro.
						</p>

						{cadunicoSourceUrl && (
							<div className="pt-1">
								<a
									href={cadunicoSourceUrl}
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex items-center gap-1.5 text-[11px] font-mono text-sky-400 hover:underline"
								>
									Fonte oficial: {cadunicoSourceOrg} ({cadunicoRef || "MDS"})
									<ExternalLink className="w-3 h-3" />
								</a>
							</div>
						)}
					</div>
				</section>

				{/* BLOCO 2 — APOIO IMEDIATO & TRABALHO/RENDA (6 ABAS PRAGMÁTICAS) */}
				<section className="rounded-3xl bg-[#121722] border border-white/12 p-6 sm:p-8 space-y-5">
					<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
						<div>
							<span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#2BB673]">
								Resposta Pragmática Imediata
							</span>
							<h2 className="text-xl sm:text-2xl font-bold text-[#F5F3EE] mt-1">
								O que você precisa resolver hoje em {effectiveCity.nome}?
							</h2>
						</div>
						<Link
							href={`/recursos?cidade=${effectiveCity.codigo_ibge}&need=${selectedNeed}`}
							className="text-xs font-semibold text-[#E5A93B] hover:underline inline-flex items-center gap-1"
						>
							Ver guia completo ({effectiveServices.length})
							<ArrowRight className="w-3.5 h-3.5" />
						</Link>
					</div>

					<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
						{PRAGMATIC_NEEDS.map((need) => {
							const active = selectedNeed === need.id;
							return (
								<button
									key={need.id}
									type="button"
									onClick={() => setSelectedNeed(need.id)}
									className={`rounded-xl px-3 py-2.5 text-xs font-bold transition-colors border text-left ${
										active
											? "bg-[#E5A93B] text-[#0B0E14] border-[#E5A93B]"
											: "bg-[#0B0E14] text-[#F5F3EE] border-white/10 hover:border-[#E5A93B]/50"
									}`}
								>
									{need.label}
								</button>
							);
						})}
					</div>

					{/* Faixa de orientação curta + canal público */}
					<div className="rounded-2xl bg-[#0B0E14] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
						<p className="text-xs sm:text-sm text-[#F5F3EE]">
							<strong className="text-[#E5A93B]">
								{pragmatic.need.label}:
							</strong>{" "}
							{pragmatic.actionSummary}
						</p>
						{pragmatic.emergency && (
							<a
								href={`tel:${pragmatic.emergency.tel}`}
								className="inline-flex items-center gap-1.5 shrink-0 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-300 px-3 py-1.5 text-xs font-bold"
							>
								<Phone className="w-3.5 h-3.5" />
								Ligar {pragmatic.emergency.display}
							</a>
						)}
					</div>

					{pragmatic.fallbackNotice && (
						<div className="rounded-2xl bg-[#E5A93B]/10 border border-[#E5A93B]/35 px-4 py-3 text-xs text-[#F5F3EE] flex items-start gap-2.5">
							<AlertTriangle className="w-4 h-4 text-[#E5A93B] shrink-0 mt-0.5" />
							<span>{pragmatic.fallbackNotice}</span>
						</div>
					)}

					{loadingPkg && effectiveServices.length === 0 ? (
						<p className="text-xs text-[#9BA3B0] py-4">
							Carregando equipamentos de {effectiveCity.nome}...
						</p>
					) : (
						<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
							{pragmatic.activeUnits.slice(0, 4).map((svc) => {
								const telHref = formatTelHref(svc.phone);
								const dirUrl = buildDirectionsUrl(
									svc,
									`${effectiveCity.nome} - ${effectiveCity.uf}`,
								);
								return (
									<div
										key={svc.id}
										className="rounded-2xl bg-[#0B0E14] border border-white/10 p-4 flex flex-col justify-between gap-3"
									>
										<div className="space-y-1.5">
											<div className="flex items-start justify-between gap-2">
												<h3 className="text-sm font-bold text-[#F5F3EE] leading-snug">
													{svc.name}
												</h3>
												<span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-[#E5A93B]">
													{svc.type}
												</span>
											</div>
											<p className="text-xs text-[#9BA3B0]">
												{svc.address || svc.category || "Endereço a confirmar"}
											</p>
											{svc.opening_hours && (
												<p className="text-[11px] font-mono text-[#9BA3B0]/85">
													🕒 {svc.opening_hours}
												</p>
											)}
										</div>
										<div className="flex flex-wrap gap-2">
											{telHref && (
												<a
													href={telHref}
													className="inline-flex items-center gap-1.5 rounded-xl bg-[#2BB673]/15 hover:bg-[#2BB673]/25 border border-[#2BB673]/30 text-[#2BB673] px-3 py-1.5 text-xs font-semibold"
												>
													<Phone className="w-3.5 h-3.5" /> Ligar
												</a>
											)}
											<a
												href={dirUrl}
												target="_blank"
												rel="noopener noreferrer"
												className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[#F5F3EE] px-3 py-1.5 text-xs font-semibold"
											>
												<Navigation className="w-3.5 h-3.5 text-[#E5A93B]" />{" "}
												Rota no Mapa
											</a>
										</div>
									</div>
								);
							})}
						</div>
					)}
				</section>

				{/* BLOCO 3 — TRABALHO & RENDA + POLÍTICAS PÚBLICAS POP RUA */}
				<section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
					{/* Card Trabalho & Renda */}
					<div className="rounded-3xl bg-[#121722] border border-white/12 p-6 space-y-5 flex flex-col justify-between">
						<div className="space-y-4">
							<div className="flex items-center justify-between gap-2">
								<h2 className="text-lg font-bold text-[#F5F3EE] flex items-center gap-2">
									<Briefcase className="w-5 h-5 text-[#E5A93B]" />
									Trabalho, Renda & Economia Solidária
								</h2>
								<span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-[#E5A93B]/15 text-[#E5A93B]">
									{counts?.oscs_work_income ?? 0} OSCs trabalho
								</span>
							</div>

							<div className="space-y-2">
								<p className="text-xs font-mono uppercase tracking-wider text-[#9BA3B0]">
									Portas Públicas Nacionais Ativas
								</p>
								<ul className="space-y-1.5 text-xs text-[#F5F3EE]">
									{diagnosis.workAndIncomeChannels.map((channel) => (
										<li
											key={channel}
											className="flex items-start gap-2 rounded-xl bg-[#0B0E14] border border-white/8 px-3 py-2"
										>
											<CheckCircle2 className="w-4 h-4 text-[#2BB673] shrink-0 mt-0.5" />
											<span>{channel}</span>
										</li>
									))}
								</ul>
							</div>

							{effectiveCity.work_and_income?.local_highlights &&
								effectiveCity.work_and_income.local_highlights.length > 0 && (
									<div className="rounded-xl bg-[#2BB673]/10 border border-[#2BB673]/25 p-3 text-xs text-[#F5F3EE]">
										<strong className="text-[#2BB673] block mb-1">
											Destaques locais validados:
										</strong>
										{effectiveCity.work_and_income.local_highlights.join(" · ")}
									</div>
								)}
						</div>

						<div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
							<span className="text-[11px] text-[#9BA3B0]">
								Cooperativas de catadores, oficinas e CPAT/SINE locais entram no
								Nível 2.
							</span>
							<Link
								href="/hub/cadastro"
								className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B0E14] hover:bg-white/5 border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#E5A93B]"
							>
								Cadastrar frente / cooperativa
							</Link>
						</div>
					</div>

					{/* Card Políticas Públicas & Lacunas */}
					<div className="rounded-3xl bg-[#121722] border border-white/12 p-6 space-y-4">
						<div className="flex items-center justify-between gap-2">
							<h2 className="text-lg font-bold text-[#F5F3EE] flex items-center gap-2">
								<Scale className="w-5 h-5 text-[#2BB673]" />
								Políticas Públicas Pop Rua & Raio-X
							</h2>
							<span className="text-[10px] font-mono text-[#9BA3B0]">
								IBGE {effectiveCity.codigo_ibge} · SHA {shaHash || "local"}
							</span>
						</div>

						<div className="space-y-2">
							{diagnosis.publicPoliciesChecklist.map((item) => (
								<div
									key={item.id}
									className="rounded-xl bg-[#0B0E14] border border-white/8 px-3 py-2 flex items-start justify-between gap-3"
								>
									<div className="min-w-0">
										<p className="text-xs font-semibold text-[#F5F3EE]">
											{item.label}
										</p>
										<p className="text-[11px] text-[#9BA3B0]">{item.detail}</p>
									</div>
									<span
										className={`shrink-0 text-[10px] font-mono px-2 py-0.5 rounded-full border ${
											item.status === "active"
												? "bg-[#2BB673]/15 text-[#2BB673] border-[#2BB673]/30"
												: item.status === "gap"
													? "bg-[#DC5B4B]/15 text-[#DC5B4B] border-[#DC5B4B]/30"
													: "bg-[#E5A93B]/15 text-[#E5A93B] border-[#E5A93B]/30"
										}`}
									>
										{item.status === "active"
											? "Ativo"
											: item.status === "gap"
												? "Lacuna federal"
												: "A validar"}
									</span>
								</div>
							))}
						</div>

						{diagnosis.gaps.length > 0 && (
							<div className="rounded-xl bg-[#0B0E14] border border-white/10 px-3 py-2.5 text-[11px] text-[#9BA3B0]">
								<strong className="text-[#E5A93B]">Lacunas mapeadas:</strong>{" "}
								{diagnosis.gaps.join(" · ")}
							</div>
						)}
					</div>
				</section>

				{/* BLOCO 4 — GESTÃO ELEITA (TSE 2024) & CONTROLE SOCIAL ODS 2030 */}
				<section className="rounded-3xl bg-[#121722] border border-white/12 p-6 sm:p-8 space-y-6">
					<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
						<div>
							<span className="text-[10px] font-mono uppercase tracking-[0.2em] text-sky-400">
								TSE Eleições 2024 & Agenda 2030
							</span>
							<h2 className="text-xl sm:text-2xl font-bold text-[#F5F3EE] mt-1 flex items-center gap-2">
								<Landmark className="w-5 h-5 text-sky-400" />
								Gestão Eleita (2025–2028) & Controle Social ODS 2030
							</h2>
						</div>
						<span className="text-[11px] font-mono text-[#9BA3B0]">
							Fonte: TSE Dados Abertos / Ipeadata / IBGE
						</span>
					</div>

					{/* Prefeito & Câmara */}
					<div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
						<div className="lg:col-span-5 rounded-2xl bg-[#0B0E14] border border-white/10 p-5 space-y-3">
							<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
								Executivo Municipal
							</span>
							{political?.is_federal_district ? (
								<div className="space-y-2">
									<p className="text-sm font-bold text-[#F5F3EE]">
										Distrito Federal (sem eleição municipal)
									</p>
									<p className="text-xs text-[#9BA3B0] leading-relaxed">
										{political.note}
									</p>
								</div>
							) : political?.mayor ? (
								<div className="space-y-2">
									<div className="flex items-center justify-between gap-2">
										<p className="text-lg font-extrabold text-[#F5F3EE]">
											{political.mayor.name}
										</p>
										<span className="px-2.5 py-0.5 rounded-lg bg-[#E5A93B]/15 border border-[#E5A93B]/30 text-xs font-mono font-bold text-[#E5A93B]">
											{political.mayor.party}
										</span>
									</div>
									<p className="text-xs text-[#9BA3B0]">
										Mandato {political.mayor.mandate} · {political.mayor.round}º
										turno ·{" "}
										<strong className="text-[#F5F3EE]">
											{political.mayor.vote_pct}%
										</strong>{" "}
										dos votos válidos
									</p>
									{political.mayor.coalition && (
										<p className="text-[11px] text-[#9BA3B0]/85">
											Coligação: {political.mayor.coalition}
										</p>
									)}
								</div>
							) : (
								<p className="text-xs text-[#9BA3B0]">
									Dados do Executivo em sincronização com o TSE 2024.
								</p>
							)}
						</div>

						<div className="lg:col-span-7 rounded-2xl bg-[#0B0E14] border border-white/10 p-5 space-y-3">
							<div className="flex items-center justify-between gap-2">
								<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
									Câmara Municipal (Bancadas por Partido)
								</span>
								{political?.council?.total_seats ? (
									<span className="text-xs font-mono text-sky-400">
										{political.council.total_seats} vereadores eleitos
									</span>
								) : null}
							</div>

							{political?.is_federal_district ? (
								<p className="text-xs text-[#9BA3B0]">
									Representação legislativa distrital via Câmara Legislativa do
									Distrito Federal (CLDF).
								</p>
							) : political?.council?.party_seats &&
								political.council.party_seats.length > 0 ? (
								<div className="flex flex-wrap gap-2">
									{political.council.party_seats.map((seat) => (
										<span
											key={seat.party}
											className="inline-flex items-center gap-1.5 rounded-lg bg-[#121722] border border-white/10 px-2.5 py-1 text-xs font-mono text-[#F5F3EE]"
										>
											<strong className="text-[#E5A93B]">{seat.party}</strong>
											<span className="text-[#9BA3B0]">{seat.seats}</span>
										</span>
									))}
								</div>
							) : (
								<p className="text-xs text-[#9BA3B0]">
									{loadingPkg
										? "Carregando composição da Câmara Municipal..."
										: "Composição detalhada por partido disponível no pacote completo R2."}
								</p>
							)}
						</div>
					</div>

					{/* Termômetro ODS 2030 */}
					<div className="space-y-3">
						<p className="text-xs font-mono uppercase tracking-wider text-[#9BA3B0] flex items-center gap-2">
							<Target className="w-4 h-4 text-[#2BB673]" />
							Termômetro Factual ODS 2030 (Dados Públicos Verificados)
						</p>
						<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
							{diagnosis.odsSnapshot.map((item) => (
								<div
									key={item.ods}
									className="rounded-2xl bg-[#0B0E14] border border-white/8 p-3.5 space-y-1"
								>
									<span className="text-[10px] font-mono uppercase tracking-wider text-[#2BB673]">
										{item.ods} · {item.title}
									</span>
									<p className="text-xs text-[#F5F3EE] leading-relaxed">
										{item.summary}
									</p>
								</div>
							))}
						</div>
					</div>

					{/* Ações Verificadas ODS 2030 */}
					<div className="rounded-2xl bg-[#0B0E14] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
						<div className="space-y-1">
							<p className="text-xs font-bold text-[#F5F3EE]">
								Ações Auditadas de Gestão / Câmara pelos ODS 2030 (
								{verifiedActions.length})
							</p>
							<p className="text-xs text-[#9BA3B0]">
								{verifiedActions.length === 0
									? "Nenhuma ação parlamentar ou executiva auditada registrada ainda neste município. Toda inclusão exige link público oficial (Diário Oficial, Câmara, Lei ou Portal da Transparência)."
									: `${verifiedActions.length} ação(ões) com fonte oficial primária auditada.`}
							</p>
						</div>
						<Link
							href={`/sugerir?tipo=acao_ods&cidade=${effectiveCity.codigo_ibge}`}
							className="inline-flex items-center gap-1.5 shrink-0 rounded-xl bg-[#121722] hover:bg-white/5 border border-white/15 px-4 py-2 text-xs font-semibold text-sky-400"
						>
							<Clock className="w-3.5 h-3.5" /> Registrar ação ODS com fonte
						</Link>
					</div>
				</section>

				{/* BLOCO 5 — OFERTA PRONTA PARA O MUNICÍPIO (QR CODE + R2 + 3 PASSOS) */}
				<section className="rounded-3xl bg-[#121722] border border-[#E5A93B]/35 p-6 sm:p-8 space-y-6">
					<div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
						<div className="lg:col-span-4 flex flex-col items-center gap-3 rounded-2xl bg-[#0B0E14] border border-white/10 p-5">
							<div className="bg-white p-3 rounded-2xl shadow-lg">
								<QRCodeSVG
									value={shareUrl}
									size={148}
									bgColor="#FFFFFF"
									fgColor="#0B0E14"
									level="M"
								/>
							</div>
							<span className="text-[11px] font-mono text-[#9BA3B0] flex items-center gap-1.5 text-center">
								<QrCode className="w-3.5 h-3.5 text-[#E5A93B]" />
								Cartaz pronto para {effectiveCity.nome}/{effectiveCity.uf}
							</span>
						</div>

						<div className="lg:col-span-8 space-y-4">
							<div>
								<span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#E5A93B]">
									Oferta Padronizada · Custo R$ 0
								</span>
								<h2 className="text-xl sm:text-2xl font-bold text-[#F5F3EE] mt-1">
									Como Prefeitura, Conselho, Coletivo ou OSC podem ativar o
									Nível 2 em {effectiveCity.nome}
								</h2>
							</div>

							<ol className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
								<li className="rounded-2xl bg-[#0B0E14] border border-white/10 p-3.5 space-y-1.5">
									<strong className="text-[#2BB673] block">
										1. Validar Rede Local
									</strong>
									<p className="text-[#9BA3B0]">
										Conferir horários e incluir restaurantes, banhos ou
										cooperativas locais.
									</p>
									<Link
										href="/hub/cadastro"
										className="inline-block text-[#F5F3EE] font-semibold underline"
									>
										Cadastrar unidade →
									</Link>
								</li>
								<li className="rounded-2xl bg-[#0B0E14] border border-white/10 p-3.5 space-y-1.5">
									<strong className="text-[#E5A93B] block">
										2. Censo & Ações ODS
									</strong>
									<p className="text-[#9BA3B0]">
										Enviar censo municipal Pop Rua ou portaria/lei com link
										oficial.
									</p>
									<Link
										href={`/sugerir?cidade=${effectiveCity.codigo_ibge}`}
										className="inline-block text-[#F5F3EE] font-semibold underline"
									>
										Enviar contribuição →
									</Link>
								</li>
								<li className="rounded-2xl bg-[#0B0E14] border border-white/10 p-3.5 space-y-1.5">
									<strong className="text-sky-400 block">
										3. Formar Equipes (16h)
									</strong>
									<p className="text-[#9BA3B0]">
										Usar gratuitamente os 8 módulos da Escola Aberta e imprimir
										este QR Code.
									</p>
									<Link
										href="/formacao"
										className="inline-block text-[#F5F3EE] font-semibold underline"
									>
										Acessar Escola Aberta →
									</Link>
								</li>
							</ol>

							<div className="flex flex-wrap items-center gap-3 pt-1">
								<button
									type="button"
									onClick={handleCopyLink}
									className="inline-flex items-center gap-2 rounded-xl bg-[#E5A93B] hover:bg-[#eab855] text-[#0B0E14] font-bold px-4 py-2.5 text-xs transition-colors"
								>
									{copied ? (
										<>
											<Check className="w-4 h-4" /> Link copiado!
										</>
									) : (
										<>
											<Copy className="w-4 h-4" /> Copiar link da cidade
										</>
									)}
								</button>
								<a
									href={jsonDownloadUrl}
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex items-center gap-2 rounded-xl bg-[#0B0E14] hover:bg-white/5 border border-white/15 text-[#F5F3EE] font-semibold px-4 py-2.5 text-xs transition-colors"
								>
									<Download className="w-4 h-4 text-[#2BB673]" /> Baixar JSON
									Auditável (R2)
									<ExternalLink className="w-3 h-3 opacity-60" />
								</a>
							</div>

							<p className="text-[11px] text-[#9BA3B0] flex items-start gap-2 pt-1">
								<ShieldCheck className="w-4 h-4 text-[#2BB673] shrink-0 mt-0.5" />
								<span>
									Transparência: esta página exibe exclusivamente dados públicos
									abertos (IBGE, MDS/SUAS, MDS/CadÚnico VIS Data 3, CNES/SUS,
									IPEA, Ipeadata e TSE 2024). A presença de {effectiveCity.nome}
									/{effectiveCity.uf} não representa convênio nem patrocínio da
									prefeitura local até validação formal.
								</span>
							</p>
						</div>
					</div>
				</section>
			</div>
		</main>
	);
}
