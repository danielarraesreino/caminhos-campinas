"use client";

import {
	AlertCircle,
	AlertTriangle,
	Bath,
	BedDouble,
	Briefcase,
	Building2,
	CheckCircle2,
	FileText,
	HeartPulse,
	List,
	Map as MapIcon,
	MapPin,
	Navigation,
	Phone,
	RefreshCw,
	Search,
	Utensils,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AudioReader } from "@/components/ui/AudioReader";
import { CitySelector } from "@/components/ui/CitySelector";
import { useGameContext } from "@/contexts/GameContext";
import { type ServiceLocation, useServices } from "@/contexts/ServicesContext";
import { VoiceInput } from "@/features/ui/VoiceInput";
import {
	buildDirectionsUrl,
	buildPragmaticResponse,
	formatTelHref,
	PRAGMATIC_NEEDS,
	type PragmaticNeedId,
} from "@/lib/cities/pragmaticGuide";

const MapCore = dynamic(() => import("@/features/survival-map/MapCore"), {
	loading: () => (
		<p className="text-center text-sm text-zinc-400 p-10">
			Carregando mapa da cidade...
		</p>
	),
	ssr: false,
});

const NEED_ICONS: Record<PragmaticNeedId, React.ReactNode> = {
	alimentacao: <Utensils className="w-5 h-5" />,
	acolhimento: <BedDouble className="w-5 h-5" />,
	saude: <HeartPulse className="w-5 h-5" />,
	documentos: <FileText className="w-5 h-5" />,
	higiene: <Bath className="w-5 h-5" />,
	trabalho_renda: <Briefcase className="w-5 h-5" />,
};

const VALID_NEEDS = new Set<string>(PRAGMATIC_NEEDS.map((n) => n.id));

function getProvenanceBadge(service: ServiceLocation) {
	if (service.id.startsWith("suas-")) {
		return {
			label: "SUAS 2024 Oficial",
			cls: "bg-sky-950/70 border-sky-500/30 text-sky-300",
		};
	}
	if (service.cnes_code) {
		return {
			label: `CNES #${service.cnes_code} • SUS`,
			cls: "bg-emerald-950/70 border-emerald-500/30 text-emerald-300",
		};
	}
	if (service.id.startsWith("ipea-osc-")) {
		return {
			label: "Mapa das OSCs • IPEA",
			cls: "bg-amber-950/60 border-amber-500/30 text-amber-300",
		};
	}
	return null;
}

function ServiceCard({
	service,
	cityContextLabel,
}: {
	service: ServiceLocation;
	cityContextLabel: string;
}) {
	const { documents, modifyStat, workTool, inventory } = useGameContext();

	const missingreqs =
		service.requirements?.filter((req: string) => {
			const r = req.toLowerCase();
			if (r.includes("rg") && !documents.hasRG) return true;
			if (r.includes("cpf") && !documents.hasCPF) return true;
			return false;
		}) || [];

	const forbiddenViolations =
		service.forbidden_items?.filter((item: string) => {
			if (
				item === "Carrinho de Reciclagem" &&
				workTool?.type === "CARRINHO_RECICLAGEM"
			) {
				return true;
			}
			// biome-ignore lint/suspicious/noExplicitAny: Context is loosely typed
			if (inventory.some((i: any) => i.name === item)) return true;
			return false;
		}) || [];

	const telHref = formatTelHref(service.phone);
	const directionsUrl = buildDirectionsUrl(service, cityContextLabel);
	const badge = getProvenanceBadge(service);

	return (
		<div className="bg-[#121722] border border-white/10 rounded-2xl p-4 sm:p-5 transition-colors hover:border-white/20">
			<div className="flex justify-between items-start gap-2 mb-2">
				<div className="min-w-0">
					<h3 className="font-bold text-lg text-[#F5F3EE] leading-snug">
						{service.name}
					</h3>
					{badge && (
						<span
							className={`inline-block mt-1 px-2 py-0.5 rounded border text-[10px] font-mono ${badge.cls}`}
						>
							{badge.label}
						</span>
					)}
				</div>
				<span className="shrink-0 px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-[#0B0E14] border border-white/10 text-[#9BA3B0]">
					{service.type === "HEALTH_MENTAL" ? "CAPS" : service.type}
				</span>
			</div>

			<div className="flex items-start gap-2 text-[#9BA3B0] mb-2.5">
				<MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#E5A93B]" />
				<p className="text-xs sm:text-sm leading-relaxed">
					{service.address || service.category || "Endereço não informado"}
				</p>
			</div>

			{service.opening_hours && (
				<p className="text-[11px] text-[#9BA3B0] font-mono mb-2 bg-[#0B0E14] border border-white/5 w-fit px-2.5 py-1 rounded-lg">
					<span aria-hidden="true">🕒</span> {service.opening_hours}
				</p>
			)}

			{service.requirements && service.requirements.length > 0 && (
				<div className="mb-3 flex flex-wrap gap-1.5">
					{service.requirements.map((req: string) => {
						const isMissing = missingreqs.includes(req);
						return (
							<span
								key={`req-${req}`}
								className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded border ${isMissing ? "bg-red-900/20 border-red-900/50 text-red-400" : "bg-green-900/20 border-green-900/30 text-green-400"}`}
							>
								{isMissing ? (
									<AlertCircle size={12} />
								) : (
									<CheckCircle2 size={12} />
								)}
								{req} {isMissing && "(Falta)"}
							</span>
						);
					})}
				</div>
			)}

			{service.forbidden_items && service.forbidden_items.length > 0 && (
				<div className="mb-3 flex flex-wrap gap-1.5">
					{service.forbidden_items.map((item: string) => {
						if (!forbiddenViolations.includes(item)) return null;
						return (
							<span
								key={`forbidden-${item}`}
								className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded border bg-red-950 border-red-900 text-red-400"
							>
								<AlertTriangle size={12} />
								Proibido: {item}
							</span>
						);
					})}
				</div>
			)}

			{service.rules && (
				<p className="mb-3 p-2.5 bg-[#E5A93B]/10 border border-[#E5A93B]/25 rounded-xl text-xs text-[#F5F3EE]/90">
					{service.rules}
				</p>
			)}

			<div className="flex flex-wrap gap-2 mt-3">
				{telHref && (
					<a
						href={telHref}
						className="inline-flex items-center justify-center gap-1.5 bg-[#2BB673]/15 hover:bg-[#2BB673]/25 border border-[#2BB673]/35 text-[#2BB673] py-2.5 px-4 rounded-xl font-bold text-xs uppercase transition-colors"
					>
						<Phone className="w-3.5 h-3.5" aria-hidden="true" />
						Ligar {service.phone}
					</a>
				)}

				<a
					href={directionsUrl}
					target="_blank"
					rel="noopener noreferrer"
					className={`flex-1 min-w-[140px] border text-[#F5F3EE] py-2.5 px-4 rounded-xl font-bold text-xs uppercase flex items-center justify-center gap-2 transition-colors ${service.action_type === "link" ? "bg-sky-700 border-sky-600 hover:bg-sky-600" : "bg-[#0B0E14] border-white/15 hover:border-[#E5A93B]/60"}`}
				>
					<Navigation className="w-3.5 h-3.5 text-[#E5A93B]" />
					{service.action_type === "link" ? "Acessar Serviço" : "Rota no Mapa"}
				</a>

				{service.interactionType === "BONDING" && (
					<button
						type="button"
						onClick={() => {
							if (confirm("Conversar com a equipe? (+Sanidade, +Dignidade)")) {
								modifyStat("sanity", 20);
								modifyStat("dignity", 10);
								alert(
									"Você foi acolhido. Alguém ouviu sua história sem julgar. (Sanidade Recuperada)",
								);
							}
						}}
						className="bg-pink-900/40 border border-pink-500/30 text-pink-300 py-2.5 px-4 rounded-xl font-bold text-xs uppercase flex items-center justify-center gap-1.5 hover:bg-pink-900/70 transition-colors"
					>
						❤️ Desabafar
					</button>
				)}
			</div>
		</div>
	);
}

export default function ResourcesPage() {
	const { services, loading, refreshServices, activeCity, activeCitySummary } =
		useServices();
	const [selectedNeed, setSelectedNeed] = useState<PragmaticNeedId | "all">(
		"all",
	);
	const [viewMode, setViewMode] = useState<"list" | "map">("list");
	const [isOffline, setIsOffline] = useState(false);
	const [searchQuery, setSearchQuery] = useState("");

	useEffect(() => {
		if (typeof window === "undefined") return;
		const params = new URLSearchParams(window.location.search);
		const needParam = params.get("need");
		if (needParam && VALID_NEEDS.has(needParam)) {
			setSelectedNeed(needParam as PragmaticNeedId);
		}
	}, []);

	useEffect(() => {
		setIsOffline(!navigator.onLine);
		const onOnline = () => setIsOffline(false);
		const onOffline = () => setIsOffline(true);
		window.addEventListener("online", onOnline);
		window.addEventListener("offline", onOffline);
		return () => {
			window.removeEventListener("online", onOnline);
			window.removeEventListener("offline", onOffline);
		};
	}, []);

	const needStats = useMemo(() => {
		const map = new Map<
			PragmaticNeedId,
			ReturnType<typeof buildPragmaticResponse>
		>();
		for (const need of PRAGMATIC_NEEDS) {
			map.set(need.id, buildPragmaticResponse(activeCity, services, need.id));
		}
		return map;
	}, [activeCity, services]);

	const activePragmatic = useMemo(() => {
		if (selectedNeed === "all") return null;
		return (
			needStats.get(selectedNeed) ??
			buildPragmaticResponse(activeCity, services, selectedNeed)
		);
	}, [selectedNeed, needStats, activeCity, services]);

	const displayedServices = useMemo(() => {
		const baseList =
			selectedNeed === "all"
				? [...(services || [])]
				: [...(activePragmatic?.activeUnits || [])];

		if (!searchQuery.trim()) return baseList;
		const query = searchQuery.toLowerCase().trim();
		return baseList.filter((s) => {
			const name = s.name?.toLowerCase() || "";
			const address = s.address?.toLowerCase() || "";
			const category = s.category?.toLowerCase() || "";
			const serviceWithTags = s as ServiceLocation & { tags?: string[] };
			const tags = Array.isArray(serviceWithTags.tags)
				? serviceWithTags.tags.join(" ").toLowerCase()
				: "";

			return (
				name.includes(query) ||
				address.includes(query) ||
				category.includes(query) ||
				tags.includes(query)
			);
		});
	}, [services, selectedNeed, activePragmatic, searchQuery]);

	const audioDescription = useMemo(() => {
		if (searchQuery.trim()) {
			const count = displayedServices.length;
			if (count === 0) {
				return `Nenhum resultado encontrado para: ${searchQuery}`;
			}
			const names = displayedServices
				.slice(0, 3)
				.map((s) => s.name)
				.join(", ");
			return `${count} resultado${count > 1 ? "s" : ""} para ${searchQuery}: ${names}${count > 3 ? ` e mais ${count - 3}` : ""}`;
		}

		if (selectedNeed === "all") {
			return `Guia de Rua em ${activeCity.nome}, ${activeCity.uf}. ${services.length} equipamentos mapeados. Escolha comer, dormir, saúde, documentos, banho ou trabalho.`;
		}

		const resp = activePragmatic;
		const names = displayedServices
			.slice(0, 3)
			.map((s) => s.name)
			.join(", ");
		return `${resp?.need.label} em ${activeCity.nome}. ${resp?.fallbackNotice || resp?.actionSummary} ${displayedServices.length} opções: ${names}`;
	}, [
		selectedNeed,
		activePragmatic,
		activeCity.nome,
		activeCity.uf,
		displayedServices,
		searchQuery,
		services.length,
	]);

	const mapResources = useMemo(
		() =>
			displayedServices
				.filter(
					(s) =>
						Array.isArray(s.coords) &&
						s.coords.length === 2 &&
						s.coords[0] != null &&
						s.coords[1] != null,
				)
				.map((s) => ({
					id: s.id,
					name: s.name,
					type: String(s.type),
					lat: (s.coords as [number, number])[0],
					lng: (s.coords as [number, number])[1],
				})),
		[displayedServices],
	);

	return (
		<div className="min-h-screen bg-[#0B0E14] font-sans text-[#F5F3EE] pb-24 pt-24 px-4">
			<div className="max-w-5xl mx-auto">
				{/* Cabeçalho Objetivo */}
				<header className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
					<div>
						<span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#E5A93B]">
							Guia Pragmático · Rede Oficial
						</span>
						<h1 className="text-3xl sm:text-4xl font-black text-[#F5F3EE] tracking-tight mt-1">
							Guia de Rua — {activeCity.nome}/{activeCity.uf}
						</h1>
						<div className="flex flex-wrap items-center gap-3 mt-1.5">
							{isOffline ? (
								<span className="flex items-center gap-2 text-red-400 text-xs font-bold">
									<AlertTriangle className="w-4 h-4" aria-hidden="true" /> MODO
									OFFLINE (cache local)
								</span>
							) : (
								<span className="flex items-center gap-2 text-[#2BB673] text-xs font-mono">
									<span className="w-2 h-2 bg-[#2BB673] rounded-full" />
									IBGE {activeCity.codigo_ibge} ·{" "}
									{activeCitySummary.counts.centro_pop ?? 0} Centro POP ·{" "}
									{activeCitySummary.counts.cnes_total} SUS
								</span>
							)}
							<Link
								href={`/municipios/${activeCity.slug}`}
								className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:underline"
							>
								<Building2 className="w-3.5 h-3.5" /> Raio-X & Oferta de{" "}
								{activeCity.nome}
							</Link>
						</div>
					</div>
					<div className="flex items-center gap-2">
						<CitySelector variant="card" className="min-w-[240px]" />
						<button
							type="button"
							onClick={() => refreshServices()}
							className="p-3 bg-[#121722] border border-white/10 rounded-xl hover:border-[#E5A93B]/50 transition-colors"
							aria-label="Atualizar lista"
						>
							<RefreshCw
								className={`w-5 h-5 text-zinc-300 ${loading ? "animate-spin" : ""}`}
								aria-hidden="true"
							/>
						</button>
					</div>
				</header>

				{/* Busca + Voz + Leitor */}
				<div className="sticky top-20 z-30 -mx-4 px-4 py-3 bg-[#0B0E14]/92 backdrop-blur-md border-b border-white/10 mb-5 space-y-2.5">
					<div className="flex gap-2">
						<div className="flex-1 relative">
							<Search
								className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#9BA3B0]"
								aria-hidden="true"
							/>
							<input
								type="text"
								placeholder={`Buscar em ${activeCity.nome} (CRAS, CAPS, UPA, abrigo, cooperativa)...`}
								aria-label="Buscar serviços por nome, endereço ou categoria"
								value={searchQuery}
								onChange={(e) => setSearchQuery(e.target.value)}
								className="w-full bg-[#121722] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#F5F3EE] placeholder-[#9BA3B0] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/50"
							/>
						</div>
						<VoiceInput
							onTranscription={(text) => setSearchQuery(text)}
							disabled={false}
						/>
					</div>
					<AudioReader text={audioDescription} />
				</div>

				{/* 6 Necessidades Pragmáticas + Todos */}
				<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 mb-5">
					<button
						type="button"
						onClick={() => setSelectedNeed("all")}
						className={`p-3 rounded-xl flex flex-col items-start justify-between gap-1 border transition-colors ${
							selectedNeed === "all"
								? "bg-[#E5A93B] text-[#0B0E14] border-[#E5A93B]"
								: "bg-[#121722] text-[#F5F3EE] border-white/10 hover:border-white/25"
						}`}
					>
						<span className="text-xs font-bold uppercase tracking-wide">
							Todos
						</span>
						<span
							className={`text-[11px] font-mono ${selectedNeed === "all" ? "text-[#0B0E14]/80" : "text-[#9BA3B0]"}`}
						>
							{services.length} locais
						</span>
					</button>

					{PRAGMATIC_NEEDS.map((need) => {
						const resp = needStats.get(need.id);
						const count = resp?.activeUnits.length ?? 0;
						const active = selectedNeed === need.id;
						return (
							<button
								type="button"
								key={need.id}
								onClick={() => setSelectedNeed(need.id)}
								className={`p-3 rounded-xl flex flex-col items-start justify-between gap-1.5 border transition-colors text-left ${
									active
										? "bg-[#2BB673] text-[#0B0E14] border-[#2BB673]"
										: "bg-[#121722] text-[#F5F3EE] border-white/10 hover:border-[#2BB673]/50"
								}`}
							>
								<div className="flex items-center gap-1.5">
									<span
										className={active ? "text-[#0B0E14]" : "text-[#E5A93B]"}
									>
										{NEED_ICONS[need.id]}
									</span>
									<span className="text-xs font-bold uppercase tracking-wide">
										{need.label}
									</span>
								</div>
								<span
									className={`text-[10px] font-mono ${active ? "text-[#0B0E14]/85" : "text-[#9BA3B0]"}`}
								>
									{count}{" "}
									{resp?.isFallback && count > 0 ? "via SUAS" : "locais"}
								</span>
							</button>
						);
					})}
				</div>

				{/* Faixa de Resposta Pragmática */}
				{activePragmatic ? (
					<div className="mb-5 rounded-2xl bg-[#121722] border border-[#2BB673]/30 p-4 space-y-2.5">
						<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
							<p className="text-xs sm:text-sm text-[#F5F3EE]">
								<strong className="text-[#2BB673]">
									{activePragmatic.need.label}:
								</strong>{" "}
								{activePragmatic.actionSummary}
							</p>
							{activePragmatic.emergency && (
								<a
									href={`tel:${activePragmatic.emergency.tel}`}
									className="inline-flex items-center gap-1.5 shrink-0 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-300 px-3 py-1.5 text-xs font-bold"
								>
									<Phone className="w-3.5 h-3.5" aria-hidden="true" />
									{activePragmatic.emergency.display}
								</a>
							)}
						</div>
						{activePragmatic.fallbackNotice && (
							<div className="rounded-xl bg-[#E5A93B]/10 border border-[#E5A93B]/30 px-3 py-2 text-xs text-[#F5F3EE] flex items-start gap-2">
								<AlertTriangle className="w-4 h-4 text-[#E5A93B] shrink-0 mt-0.5" />
								<span>{activePragmatic.fallbackNotice}</span>
							</div>
						)}
					</div>
				) : (
					<div className="mb-5 rounded-2xl bg-red-950/35 border border-red-500/30 px-4 py-3 flex items-center justify-between gap-3">
						<span className="text-xs sm:text-sm font-semibold text-red-200">
							Emergência Médica na Rua? Ligue SAMU 192 (gratuito 24h).
						</span>
						<a
							href="tel:192"
							className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white px-3.5 py-1.5 text-xs font-bold shrink-0"
						>
							<Phone className="w-3.5 h-3.5" aria-hidden="true" /> 192
						</a>
					</div>
				)}

				{/* Controles Lista / Mapa */}
				<div className="flex flex-wrap items-center justify-between gap-3 mb-4">
					<div className="flex items-center gap-2.5">
						<h2 className="text-sm font-semibold text-[#F5F3EE]">
							{selectedNeed === "all"
								? `Rede completa em ${activeCity.nome}`
								: `${activePragmatic?.need.label} em ${activeCity.nome}`}
						</h2>
						<span className="bg-[#121722] border border-white/10 px-2.5 py-0.5 rounded-full text-xs font-mono text-[#9BA3B0]">
							{displayedServices.length} locais
						</span>
					</div>
					<div className="flex items-center gap-2">
						<div className="inline-flex rounded-xl bg-[#121722] border border-white/10 p-1">
							<button
								type="button"
								onClick={() => setViewMode("list")}
								className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
									viewMode === "list"
										? "bg-[#E5A93B] text-[#0B0E14]"
										: "text-zinc-400 hover:text-white"
								}`}
							>
								<List className="w-3.5 h-3.5" aria-hidden="true" /> Lista
							</button>
							<button
								type="button"
								onClick={() => setViewMode("map")}
								className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
									viewMode === "map"
										? "bg-[#E5A93B] text-[#0B0E14]"
										: "text-zinc-400 hover:text-white"
								}`}
							>
								<MapIcon className="w-3.5 h-3.5" aria-hidden="true" /> Mapa (
								{mapResources.length})
							</button>
						</div>
						<Link
							href={`/sugerir?cidade=${activeCity.codigo_ibge}`}
							className="text-xs font-semibold text-[#E5A93B] hover:underline px-2 py-1"
						>
							+ Sugerir ajuste
						</Link>
					</div>
				</div>

				{viewMode === "map" && (
					<div className="mb-6 rounded-2xl overflow-hidden border border-white/15 h-[440px] bg-[#121722] relative">
						<MapCore
							userPosition={null}
							cityCenter={activeCity.coords_centro}
							resources={mapResources}
						/>
					</div>
				)}

				{/* Lista de Equipamentos */}
				<div className="space-y-3">
					{loading ? (
						<p className="text-center text-[#9BA3B0] py-10 text-sm">
							Carregando rede de {activeCity.nome}...
						</p>
					) : displayedServices.length > 0 ? (
						displayedServices.map((service) => (
							<ServiceCard
								key={service.id}
								service={service}
								cityContextLabel={`${activeCity.nome} - ${activeCity.uf}`}
							/>
						))
					) : (
						<div className="text-center py-10 rounded-2xl bg-[#121722] border border-white/10 space-y-3">
							<Search
								className="w-10 h-10 mx-auto text-[#9BA3B0]"
								aria-hidden="true"
							/>
							<p className="text-sm text-[#9BA3B0]">
								Nenhum equipamento encontrado para esta busca.
							</p>
							<button
								type="button"
								onClick={() => {
									setSelectedNeed("all");
									setSearchQuery("");
								}}
								className="text-[#E5A93B] underline text-xs font-semibold"
							>
								Ver toda a rede de {activeCity.nome}
							</button>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
