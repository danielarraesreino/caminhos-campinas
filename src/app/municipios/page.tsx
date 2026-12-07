"use client";

import {
	ArrowRight,
	Building2,
	Landmark,
	MapPin,
	Search,
	ShieldCheck,
	Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
	AVAILABLE_CITIES,
	CADUNICO_REFERENCE_DATE,
	classifyIbgePorte,
	getAvailableUfs,
	normalizeSearchText,
	TOTAL_CADUNICO_POP_RUA,
	TOTAL_CENTROS_POP,
	TOTAL_MAPPED_SERVICES,
	TOTAL_UFS_COVERED,
} from "@/data/cities";

const REGIOES = [
	"Todas",
	"Sul",
	"Sudeste",
	"Centro-Oeste",
	"Nordeste",
	"Norte",
] as const;

type QuickFilter = "todos" | "capitais" | "centro_pop" | "piloto";

const PAGE_SIZE = 24;

export default function MunicipiosPage() {
	const [query, setQuery] = useState("");
	const [regiao, setRegiao] = useState<string>("Todas");
	const [ufFilter, setUfFilter] = useState<string>("Todas");
	const [quickFilter, setQuickFilter] = useState<QuickFilter>("todos");
	const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

	const availableUfs = useMemo(() => getAvailableUfs(), []);

	const filtered = useMemo(() => {
		const q = normalizeSearchText(query);
		return AVAILABLE_CITIES.filter((city) => {
			if (regiao !== "Todas" && city.regiao !== regiao) return false;
			if (ufFilter !== "Todas" && city.uf !== ufFilter) return false;
			if (quickFilter === "capitais" && !city.is_capital) return false;
			if (
				quickFilter === "centro_pop" &&
				(city.counts?.centro_pop ?? 0) === 0
			) {
				return false;
			}
			if (quickFilter === "piloto" && city.status !== "pilot_active") {
				return false;
			}
			if (!q) return true;
			const mayorName = city.political_profile?.mayor?.name || "";
			const mayorParty = city.political_profile?.mayor?.party || "";
			return (
				normalizeSearchText(city.nome).includes(q) ||
				normalizeSearchText(city.uf).includes(q) ||
				city.slug.includes(q) ||
				city.codigo_ibge.includes(q) ||
				normalizeSearchText(mayorName).includes(q) ||
				normalizeSearchText(mayorParty).includes(q)
			);
		});
	}, [query, regiao, ufFilter, quickFilter]);

	const visibleCities = useMemo(
		() => filtered.slice(0, visibleCount),
		[filtered, visibleCount],
	);

	const resetPagination = () => setVisibleCount(PAGE_SIZE);

	return (
		<main className="min-h-screen bg-[#0B0E14] text-[#F5F3EE] pt-24 pb-24 px-4 sm:px-6 lg:px-8">
			<div className="max-w-7xl mx-auto space-y-8">
				{/* Cabeçalho enxuto + KPIs */}
				<header className="space-y-5 border-b border-white/10 pb-8">
					<div className="space-y-2">
						<span className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-[#E5A93B]">
							<Building2 className="w-3.5 h-3.5" /> Rede Nacional Padronizada
						</span>
						<h1
							className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#F5F3EE]"
							style={{ fontFamily: "var(--font-display), sans-serif" }}
						>
							Municípios Mapeados & Oferta Local
						</h1>
						<p className="text-sm sm:text-base text-[#9BA3B0] max-w-3xl">
							Consulte equipamentos reais, pessoas em situação de rua no
							CadÚnico ({CADUNICO_REFERENCE_DATE}), trabalho e renda,
							indicadores (IDHM, Gini, PIB), gestão eleita (TSE 2024) e cartaz
							com QR Code pronto para cada cidade.
						</p>
					</div>

					<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
						<div className="rounded-2xl bg-[#121722] border border-white/10 p-4">
							<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
								Municípios Ativos
							</span>
							<strong className="block text-2xl sm:text-3xl font-extrabold text-[#E5A93B] mt-1">
								{AVAILABLE_CITIES.length}
							</strong>
						</div>
						<div className="rounded-2xl bg-[#121722] border border-white/10 p-4">
							<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
								Estados + DF
							</span>
							<strong className="block text-2xl sm:text-3xl font-extrabold text-[#2BB673] mt-1">
								{TOTAL_UFS_COVERED} UFs
							</strong>
						</div>
						<div className="rounded-2xl bg-[#121722] border border-white/10 p-4">
							<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
								Pop. Rua CadÚnico ({CADUNICO_REFERENCE_DATE})
							</span>
							<strong className="block text-2xl sm:text-3xl font-extrabold text-[#E5A93B] mt-1">
								{TOTAL_CADUNICO_POP_RUA.toLocaleString("pt-BR")}
							</strong>
						</div>
						<div className="rounded-2xl bg-[#121722] border border-white/10 p-4">
							<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
								Centros POP (SUAS 2024)
							</span>
							<strong className="block text-2xl sm:text-3xl font-extrabold text-sky-400 mt-1">
								{TOTAL_CENTROS_POP.toLocaleString("pt-BR")}
							</strong>
						</div>
						<div className="rounded-2xl bg-[#121722] border border-white/10 p-4">
							<span className="text-[10px] font-mono uppercase tracking-wider text-[#9BA3B0]">
								Equipamentos Públicos
							</span>
							<strong className="block text-2xl sm:text-3xl font-extrabold text-[#F5F3EE] mt-1">
								{TOTAL_MAPPED_SERVICES.toLocaleString("pt-BR")}
							</strong>
						</div>
					</div>
				</header>

				{/* Filtros */}
				<section className="rounded-2xl bg-[#121722] border border-white/10 p-4 space-y-4">
					<div className="grid grid-cols-1 md:grid-cols-12 gap-3">
						<div className="md:col-span-6 relative">
							<Search className="w-4 h-4 text-[#9BA3B0] absolute left-3.5 top-1/2 -translate-y-1/2" />
							<input
								type="text"
								value={query}
								onChange={(e) => {
									setQuery(e.target.value);
									resetPagination();
								}}
								placeholder="Buscar município, UF, IBGE, prefeito ou partido..."
								aria-label="Buscar município, UF, IBGE, prefeito ou partido"
								className="w-full bg-[#0B0E14] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#F5F3EE] placeholder:text-[#9BA3B0]/70 focus:outline-none focus:border-[#E5A93B]"
							/>
						</div>
						<div className="md:col-span-3">
							<select
								value={ufFilter}
								onChange={(e) => {
									setUfFilter(e.target.value);
									resetPagination();
								}}
								aria-label="Filtrar por estado (UF)"
								className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#E5A93B]"
							>
								<option value="Todas">
									Todos os estados ({TOTAL_UFS_COVERED} UFs)
								</option>
								{availableUfs.map((uf) => (
									<option key={uf} value={uf}>
										{uf}
									</option>
								))}
							</select>
						</div>
						<div className="md:col-span-3">
							<select
								value={regiao}
								onChange={(e) => {
									setRegiao(e.target.value);
									resetPagination();
								}}
								aria-label="Filtrar por região"
								className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-[#F5F3EE] focus:outline-none focus:border-[#E5A93B]"
							>
								{REGIOES.map((r) => (
									<option key={r} value={r}>
										{r === "Todas" ? "Todas as regiões" : r}
									</option>
								))}
							</select>
						</div>
					</div>

					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="flex flex-wrap gap-2">
							{(
								[
									{ id: "todos", label: "Todos" },
									{ id: "capitais", label: "Capitais (27)" },
									{ id: "centro_pop", label: "Com Centro POP" },
									{ id: "piloto", label: "Piloto Ativo" },
								] as const
							).map((tab) => (
								<button
									key={tab.id}
									type="button"
									onClick={() => {
										setQuickFilter(tab.id);
										resetPagination();
									}}
									className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors border ${
										quickFilter === tab.id
											? "bg-[#E5A93B] text-[#0B0E14] border-[#E5A93B]"
											: "bg-[#0B0E14] text-[#9BA3B0] hover:text-white border-white/10"
									}`}
								>
									{tab.label}
								</button>
							))}
						</div>
						<span className="text-xs font-mono text-[#9BA3B0]">
							Exibindo {visibleCities.length} de {filtered.length} municípios
						</span>
					</div>
				</section>

				{/* Grid de Municípios */}
				{visibleCities.length === 0 ? (
					<div className="rounded-3xl bg-[#121722] border border-white/10 p-10 text-center space-y-3">
						<p className="text-sm text-[#9BA3B0]">
							Nenhum município encontrado com os filtros selecionados.
						</p>
						<button
							type="button"
							onClick={() => {
								setQuery("");
								setRegiao("Todas");
								setUfFilter("Todas");
								setQuickFilter("todos");
								resetPagination();
							}}
							className="text-xs font-semibold text-[#E5A93B] underline"
						>
							Limpar filtros
						</button>
					</div>
				) : (
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
						{visibleCities.map((city) => {
							const suasTotal =
								(city.counts?.centro_pop ?? 0) +
								(city.counts?.cras ?? 0) +
								(city.counts?.creas ?? 0) +
								(city.counts?.acolhimento ?? 0);
							const porte =
								city.porte_ibge ||
								classifyIbgePorte(city.population_general?.total);
							const mayor = city.political_profile?.mayor;
							const idhm = city.socioeconomic?.idhm;
							const popRua = city.population_pop_rua;
							const cadCount =
								popRua?.cadunico_count ?? popRua?.official ?? null;
							const cadRef =
								popRua?.cadunico_reference || CADUNICO_REFERENCE_DATE;
							const hasLocalDistinct =
								popRua?.official != null &&
								popRua?.cadunico_count != null &&
								!popRua.source_org.includes("Cadastro Único");

							return (
								<article
									key={city.codigo_ibge}
									className="rounded-2xl bg-[#121722] border border-white/10 hover:border-[#E5A93B]/45 p-5 flex flex-col justify-between gap-4 transition-colors"
								>
									<div className="space-y-3">
										<div className="flex items-start justify-between gap-2">
											<div>
												<h2 className="text-lg font-bold text-[#F5F3EE] leading-tight">
													{city.nome}{" "}
													<span className="text-[#E5A93B]">/ {city.uf}</span>
												</h2>
												<p className="text-[11px] font-mono text-[#9BA3B0] mt-0.5">
													{porte} · IBGE {city.codigo_ibge}
												</p>
											</div>
											{city.status === "pilot_active" ? (
												<span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#2BB673]/15 text-[#2BB673] border border-[#2BB673]/30">
													Nível 3 · Piloto
												</span>
											) : city.is_capital ? (
												<span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
													Capital
												</span>
											) : (
												<span className="shrink-0 text-[10px] font-mono px-2 py-0.5 rounded-full bg-white/5 text-[#9BA3B0] border border-white/10">
													Nível 1
												</span>
											)}
										</div>

										<div className="grid grid-cols-3 gap-2 text-center">
											<div className="rounded-xl bg-[#0B0E14] border border-white/8 py-2 px-1">
												<span className="block text-[10px] font-mono text-[#9BA3B0]">
													Centro POP
												</span>
												<strong className="text-sm font-bold text-[#E5A93B]">
													{city.counts?.centro_pop ?? 0}
												</strong>
											</div>
											<div className="rounded-xl bg-[#0B0E14] border border-white/8 py-2 px-1">
												<span className="block text-[10px] font-mono text-[#9BA3B0]">
													SUAS Total
												</span>
												<strong className="text-sm font-bold text-[#F5F3EE]">
													{suasTotal}
												</strong>
											</div>
											<div className="rounded-xl bg-[#0B0E14] border border-white/8 py-2 px-1">
												<span className="block text-[10px] font-mono text-[#9BA3B0]">
													Saúde SUS
												</span>
												<strong className="text-sm font-bold text-[#2BB673]">
													{city.counts?.cnes_total ?? 0}
												</strong>
											</div>
										</div>

										<div className="flex flex-wrap items-center gap-2 text-[11px] text-[#9BA3B0]">
											{cadCount != null && (
												<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#E5A93B]/10 border border-[#E5A93B]/30 text-[#F5F3EE] font-mono">
													<Users className="w-3 h-3 text-[#E5A93B] shrink-0" />
													<span>
														Pop. Rua CadÚnico ({cadRef}):{" "}
														<strong className="text-[#E5A93B]">
															{cadCount.toLocaleString("pt-BR")}
														</strong>
														{hasLocalDistinct && popRua?.official != null
															? ` · Censo local: ${popRua.official.toLocaleString("pt-BR")}`
															: ""}
													</span>
												</span>
											)}
											{idhm != null && (
												<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0B0E14] border border-white/8 font-mono">
													IDHM {idhm.toFixed(3).replace(".", ",")}
												</span>
											)}
											{mayor?.name && (
												<span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0B0E14] border border-white/8 truncate max-w-full">
													<Landmark className="w-3 h-3 text-sky-400 shrink-0" />
													<span className="truncate">
														{mayor.name} ({mayor.party})
													</span>
												</span>
											)}
										</div>
									</div>

									<div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/8">
										<Link
											href={`/recursos?cidade=${city.codigo_ibge}`}
											className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2BB673]/15 hover:bg-[#2BB673]/25 border border-[#2BB673]/30 text-[#2BB673] font-semibold py-2 px-3 text-xs transition-colors"
										>
											<MapPin className="w-3.5 h-3.5" /> Guia de Rua
										</Link>
										<Link
											href={`/municipios/${city.slug}`}
											className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B0E14] hover:bg-white/5 border border-white/15 text-[#F5F3EE] font-semibold py-2 px-3 text-xs transition-colors"
										>
											Oferta Local <ArrowRight className="w-3.5 h-3.5" />
										</Link>
									</div>
								</article>
							);
						})}
					</div>
				)}

				{visibleCount < filtered.length && (
					<div className="flex justify-center pt-2">
						<button
							type="button"
							onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
							className="rounded-xl bg-[#121722] hover:bg-[#19202e] border border-white/15 px-6 py-3 text-xs font-bold text-[#E5A93B] transition-colors"
						>
							Carregar mais municípios ({filtered.length - visibleCount}{" "}
							restantes)
						</button>
					</div>
				)}

				<footer className="rounded-2xl bg-[#121722]/60 border border-white/10 p-4 text-xs text-[#9BA3B0] flex items-start gap-2.5">
					<ShieldCheck className="w-4 h-4 text-[#2BB673] shrink-0 mt-0.5" />
					<span>
						Dados abertos auditáveis (IBGE Censo 2022, MDS Censo SUAS 2024, MDS
						CadÚnico VIS Data 3, CNES/SUS, IPEA Mapa das OSCs, Ipeadata e TSE
						Eleições 2024). A presença do município na plataforma não implica
						convênio nem patrocínio da prefeitura local.
					</span>
				</footer>
			</div>
		</main>
	);
}
