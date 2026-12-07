"use client";

import { MapPin } from "lucide-react";
import { useState } from "react";
import { CitySelector } from "@/components/ui/CitySelector";
import { useServices } from "@/contexts/ServicesContext";
import { DEFAULT_CITY_IBGE } from "@/data/cities";
import { REALITY_NODES } from "@/data/RealityAtlas";
import type { Location } from "@/types/GameState";
import { LocationCard } from "./LocationCard";
import { LocationDetailsDrawer } from "./LocationDetailsDrawer";

export function LocationList() {
	const [selectedLocation, setSelectedLocation] = useState<Location | null>(
		null,
	);
	const { activeCity, services } = useServices();
	const isCampinas = activeCity.codigo_ibge === DEFAULT_CITY_IBGE;

	return (
		<div className="w-full h-full flex flex-col space-y-4 px-4 pb-24">
			<div className="mb-2 space-y-3">
				<div>
					<h2 className="text-sm font-bold uppercase tracking-[0.2em] text-zinc-400">
						Exploração Urbana
					</h2>
					<p className="text-xs text-[#E5A93B] font-mono mt-1">
						{activeCity.nome} / {activeCity.uf} ({services.length} equipamentos)
					</p>
				</div>
				<CitySelector variant="card" />
			</div>

			{isCampinas && (
				<div className="space-y-4">
					{REALITY_NODES.map((location) => (
						<LocationCard
							key={location.id}
							location={location}
							onClick={() => setSelectedLocation(location)}
						/>
					))}
				</div>
			)}

			{!isCampinas && (
				<div className="space-y-3">
					{services.slice(0, 30).map((svc) => (
						<div
							key={svc.id}
							className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-4 space-y-1.5"
						>
							<div className="flex items-center justify-between gap-2">
								<h3 className="text-sm font-bold text-white">{svc.name}</h3>
								<span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-white/5 text-[#E5A93B]">
									{svc.type}
								</span>
							</div>
							{svc.address && (
								<p className="text-xs text-zinc-400 flex items-center gap-1.5">
									<MapPin className="w-3.5 h-3.5 shrink-0 text-zinc-500" />
									<span>{svc.address}</span>
								</p>
							)}
							{svc.phone && (
								<p className="text-[11px] font-mono text-zinc-500">
									Tel: {svc.phone}
								</p>
							)}
						</div>
					))}
				</div>
			)}

			<LocationDetailsDrawer
				location={selectedLocation}
				isOpen={selectedLocation !== null}
				onClose={() => setSelectedLocation(null)}
			/>
		</div>
	);
}
