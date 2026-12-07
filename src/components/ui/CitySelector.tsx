"use client";

import {
	Check,
	ChevronDown,
	Compass,
	Loader2,
	MapPin,
	Search,
	X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useServices } from "@/contexts/ServicesContext";
import { normalizeSearchText } from "@/data/cities";
import type { CityMetadata } from "@/lib/cities/types";

const REGIOES = [
	"Todas",
	"Sul",
	"Sudeste",
	"Centro-Oeste",
	"Nordeste",
	"Norte",
] as const;

const MAX_RENDERED_CITIES = 40;

interface CitySelectorProps {
	variant?: "compact" | "card";
	className?: string;
}

export function CitySelector({
	variant = "compact",
	className = "",
}: CitySelectorProps) {
	const {
		activeCity,
		availableCities,
		setActiveCityIbge,
		detectNearestCity,
		loading,
	} = useServices();

	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [regiao, setRegiao] = useState<string>("Todas");
	const [ufFilter, setUfFilter] = useState<string>("Todas");
	const [locating, setLocating] = useState(false);
	const containerRef = useRef<HTMLDivElement>(null);

	const availableUfs = useMemo(
		() =>
			Array.from(
				new Set(availableCities.map((c) => c.uf).filter(Boolean)),
			).sort((a, b) => a.localeCompare(b)),
		[availableCities],
	);

	useEffect(() => {
		if (!open) return;
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") setOpen(false);
		};
		const onClickOutside = (e: MouseEvent) => {
			if (
				containerRef.current &&
				!containerRef.current.contains(e.target as Node)
			) {
				setOpen(false);
			}
		};
		window.addEventListener("keydown", onKeyDown);
		document.addEventListener("mousedown", onClickOutside);
		return () => {
			window.removeEventListener("keydown", onKeyDown);
			document.removeEventListener("mousedown", onClickOutside);
		};
	}, [open]);

	const filteredCities = useMemo(() => {
		const q = normalizeSearchText(query);
		const matches = availableCities.filter((city) => {
			if (regiao !== "Todas" && city.regiao !== regiao) return false;
			if (ufFilter !== "Todas" && city.uf !== ufFilter) return false;
			if (!q) return true;
			return (
				normalizeSearchText(city.nome).includes(q) ||
				normalizeSearchText(city.uf).includes(q) ||
				city.slug.includes(q) ||
				city.codigo_ibge.includes(q)
			);
		});

		return matches.sort((a, b) => {
			const aTier = a.status === "pilot_active" ? 0 : a.is_capital ? 1 : 2;
			const bTier = b.status === "pilot_active" ? 0 : b.is_capital ? 1 : 2;
			if (aTier !== bTier) return aTier - bTier;
			return (b.counts?.total_services ?? 0) - (a.counts?.total_services ?? 0);
		});
	}, [availableCities, query, regiao, ufFilter]);

	const visibleCities = useMemo(
		() => filteredCities.slice(0, MAX_RENDERED_CITIES),
		[filteredCities],
	);

	const handleSelect = (city: CityMetadata) => {
		setActiveCityIbge(city.codigo_ibge);
		setOpen(false);
	};

	const handleLocate = async () => {
		setLocating(true);
		try {
			await detectNearestCity();
			setOpen(false);
		} finally {
			setLocating(false);
		}
	};

	const countTotal = (city: CityMetadata) =>
		city.counts?.total_services ??
		(city.counts
			? (city.counts.centro_pop || 0) +
				(city.counts.cras || 0) +
				(city.counts.creas || 0) +
				(city.counts.acolhimento || 0) +
				city.counts.cnes_total
			: 0);

	return (
		<div ref={containerRef} className={`relative ${className}`}>
			{variant === "compact" ? (
				<button
					type="button"
					onClick={() => setOpen((v) => !v)}
					aria-expanded={open}
					aria-label={`Cidade ativa: ${activeCity.nome}, ${activeCity.uf}. Clique para trocar`}
					className="inline-flex items-center gap-2 rounded-xl bg-[#121722] border border-white/10 hover:border-[#E5A93B]/60 px-3 py-2 min-h-[40px] text-xs font-semibold text-[#F5F3EE] transition-colors shadow-sm"
				>
					<MapPin
						className="w-3.5 h-3.5 text-[#E5A93B] shrink-0"
						aria-hidden="true"
					/>
					<span className="max-w-[130px] sm:max-w-[170px] truncate">
						{activeCity.nome},{" "}
						<span className="text-[#E5A93B]">{activeCity.uf}</span>
					</span>
					{loading ? (
						<Loader2
							className="w-3 h-3 animate-spin text-[#9BA3B0]"
							aria-hidden="true"
						/>
					) : (
						<ChevronDown
							className={`w-3.5 h-3.5 text-[#9BA3B0] transition-transform ${open ? "rotate-180" : ""}`}
							aria-hidden="true"
						/>
					)}
				</button>
			) : (
				<button
					type="button"
					onClick={() => setOpen((v) => !v)}
					aria-expanded={open}
					className="w-full flex items-center justify-between gap-3 rounded-2xl bg-[#0B0E14] border border-white/12 hover:border-[#E5A93B]/60 px-4 py-3 text-left transition-all"
				>
					<div className="flex items-center gap-3 min-w-0">
						<span className="w-9 h-9 rounded-xl bg-[#E5A93B]/15 border border-[#E5A93B]/30 flex items-center justify-center text-[#E5A93B] shrink-0">
							<MapPin className="w-4 h-4" aria-hidden="true" />
						</span>
						<div className="min-w-0">
							<p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#9BA3B0]">
								Território Ativo ({availableCities.length} municípios)
							</p>
							<p className="text-sm sm:text-base font-bold text-[#F5F3EE] truncate">
								{activeCity.nome} — {activeCity.uf}
							</p>
						</div>
					</div>
					<span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5A93B] shrink-0">
						Trocar
						<ChevronDown
							className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`}
							aria-hidden="true"
						/>
					</span>
				</button>
			)}

			{open && (
				<div
					role="dialog"
					aria-label="Selecionar cidade mapeada"
					className="absolute right-0 sm:left-0 sm:right-auto mt-2 w-[310px] sm:w-[390px] z-[500] rounded-2xl bg-[#121722] border border-white/15 shadow-2xl p-3 space-y-3"
				>
					<div className="flex items-center justify-between gap-2">
						<span className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#9BA3B0]">
							{availableCities.length} Municípios · {availableUfs.length} UFs
						</span>
						<button
							type="button"
							onClick={() => setOpen(false)}
							aria-label="Fechar seletor de cidade"
							className="p-1 text-[#9BA3B0] hover:text-white rounded-lg"
						>
							<X className="w-4 h-4" />
						</button>
					</div>

					<div className="flex gap-2">
						<div className="relative flex-1">
							<Search className="w-4 h-4 text-[#9BA3B0] absolute left-3 top-1/2 -translate-y-1/2" />
							<input
								type="text"
								value={query}
								onChange={(e) => setQuery(e.target.value)}
								placeholder="Cidade, UF ou IBGE..."
								aria-label="Buscar município por nome, UF ou IBGE"
								className="w-full bg-[#0B0E14] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-[#F5F3EE] placeholder:text-[#9BA3B0]/70 focus:outline-none focus:border-[#E5A93B]"
							/>
						</div>
						<select
							value={ufFilter}
							onChange={(e) => setUfFilter(e.target.value)}
							aria-label="Filtrar por estado (UF)"
							className="bg-[#0B0E14] border border-white/10 rounded-xl px-2.5 py-2 text-xs font-mono text-[#F5F3EE] focus:outline-none focus:border-[#E5A93B]"
						>
							<option value="Todas">UF</option>
							{availableUfs.map((uf) => (
								<option key={uf} value={uf}>
									{uf}
								</option>
							))}
						</select>
					</div>

					<div className="flex flex-wrap gap-1">
						{REGIOES.map((reg) => (
							<button
								key={reg}
								type="button"
								onClick={() => setRegiao(reg)}
								className={`px-2.5 py-1 rounded-lg text-[10px] font-mono uppercase tracking-wider transition-colors ${
									regiao === reg
										? "bg-[#E5A93B] text-[#0B0E14] font-bold"
										: "bg-[#0B0E14] text-[#9BA3B0] hover:text-white border border-white/5"
								}`}
							>
								{reg}
							</button>
						))}
					</div>

					<button
						type="button"
						onClick={handleLocate}
						disabled={locating}
						className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#2BB673]/15 hover:bg-[#2BB673]/25 border border-[#2BB673]/30 py-2 text-xs font-semibold text-[#2BB673] transition-colors disabled:opacity-60"
					>
						{locating ? (
							<Loader2 className="w-3.5 h-3.5 animate-spin" />
						) : (
							<Compass className="w-3.5 h-3.5" />
						)}
						{locating
							? "Localizando cidade mais próxima..."
							: "Usar minha localização"}
					</button>

					<div className="max-h-60 overflow-y-auto space-y-1 pr-1">
						{visibleCities.length === 0 ? (
							<p className="text-xs text-[#9BA3B0] text-center py-4">
								Nenhum município encontrado para este filtro.
							</p>
						) : (
							visibleCities.map((city) => {
								const isSelected = city.codigo_ibge === activeCity.codigo_ibge;
								return (
									<button
										key={city.codigo_ibge}
										type="button"
										onClick={() => handleSelect(city)}
										className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors ${
											isSelected
												? "bg-[#E5A93B]/15 border border-[#E5A93B]/40 text-[#F5F3EE]"
												: "bg-[#0B0E14]/60 hover:bg-[#0B0E14] border border-transparent text-[#F5F3EE]"
										}`}
									>
										<div className="min-w-0">
											<div className="flex items-center gap-2">
												<span className="text-xs font-bold truncate">
													{city.nome}
												</span>
												<span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-[#E5A93B]">
													{city.uf}
												</span>
												{city.status === "pilot_active" && (
													<span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-[#2BB673]/15 text-[#2BB673]">
														Piloto
													</span>
												)}
												{city.is_capital && city.status !== "pilot_active" && (
													<span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300">
														Capital
													</span>
												)}
											</div>
											<p className="text-[10px] text-[#9BA3B0] font-mono mt-0.5">
												{countTotal(city)} serviços ·{" "}
												{city.counts?.centro_pop || 0} Centro POP ·{" "}
												{city.counts?.cnes_total || 0} SUS
											</p>
										</div>
										{isSelected && (
											<Check className="w-4 h-4 text-[#E5A93B] shrink-0" />
										)}
									</button>
								);
							})
						)}
					</div>

					{filteredCities.length > MAX_RENDERED_CITIES && (
						<p className="text-[10px] font-mono text-center text-[#9BA3B0]">
							Mostrando {MAX_RENDERED_CITIES} de {filteredCities.length} —
							digite o nome ou filtre por UF
						</p>
					)}
				</div>
			)}
		</div>
	);
}
