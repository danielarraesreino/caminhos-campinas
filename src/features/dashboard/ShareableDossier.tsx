"use client";

import { toPng } from "html-to-image";
import { Receipt, Share2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useServices } from "@/contexts/ServicesContext";
import { SITE_HOST } from "@/lib/siteConfig";

interface HistoryEntry {
	id: string;
	tags: string[];
	type: string;
	description: string;
}

interface ShareableDossierProps {
	stats: {
		violations: number;
		barriers: number;
		workStatus: string;
		daysSurvived: number;
	};
	history: HistoryEntry[];
	avatarName?: string;
	deathReason?: string;
}

export function ShareableDossier({
	stats,
	history,
	avatarName,
	deathReason,
}: ShareableDossierProps) {
	const cardRef = useRef<HTMLDivElement>(null);
	const [isSharing, setIsSharing] = useState(false);
	const { activeCity } = useServices();

	const dedupedHistory = useMemo(() => {
		const map = new Map<string, HistoryEntry & { count: number }>();
		for (const item of history) {
			const key = `${item.type}::${item.description}`;
			const existing = map.get(key);
			if (existing) {
				existing.count += 1;
			} else {
				map.set(key, {
					...item,
					tags: Array.from(new Set(item.tags)),
					count: 1,
				});
			}
		}
		return Array.from(map.values());
	}, [history]);

	const isVictory =
		deathReason === "DESAFIO_72H_CONCLUIDO" || deathReason === "VITÓRIA_SOCIAL";

	const reasonLabel =
		deathReason === "DESAFIO_72H_CONCLUIDO"
			? "72 Horas Completadas"
			: deathReason === "VITÓRIA_SOCIAL"
				? "Vitória Social — Autonomia Alcançada"
				: deathReason;

	const generateAndShare = async () => {
		if (!cardRef.current) return;
		setIsSharing(true);

		try {
			await document.fonts.ready;

			const dataUrl = await toPng(cardRef.current, {
				cacheBust: true,
				pixelRatio: 2,
				backgroundColor: "#020617",
			});
			const blob = await (await fetch(dataUrl)).blob();
			const file = new File([blob], "dossie-cidadania-caminhos-brasil.png", {
				type: blob.type,
			});

			if (navigator.canShare?.({ files: [file] })) {
				await navigator.share({
					title: "Auditoria de Cidadania - Caminhos Brasil",
					text: `Simulação em ${activeCity.nome}/${activeCity.uf} como ${avatarName || "Cidadão"}. ${reasonLabel || ""}. ${stats.violations} violações registradas em ${SITE_HOST}`,
					files: [file],
				});
			} else {
				const link = document.createElement("a");
				link.download = "dossie-cidadania.png";
				link.href = dataUrl;
				link.click();
			}
		} catch (err) {
			console.error("Failed to share:", err);
			alert("Erro ao compartilhar. Tente tirar um print!");
		} finally {
			setIsSharing(false);
		}
	};

	return (
		<div className="flex flex-col items-center gap-6 mt-8">
			<div
				ref={cardRef}
				className="w-[360px] bg-slate-950 border-2 border-slate-800 p-6 rounded-none relative overflow-hidden font-mono text-slate-300 shadow-2xl"
				style={{ fontFamily: "'Courier Prime', monospace" }}
			>
				<div className="text-center border-b-2 border-dashed border-slate-700 pb-4 mb-4">
					<Receipt className="mx-auto text-slate-500 mb-2" size={32} />
					<h2 className="text-xl font-bold uppercase tracking-widest text-white">
						AUDITORIA DE CIDADANIA
					</h2>
					<p className="text-[10px] text-slate-400 uppercase">
						{activeCity.nome.toUpperCase()}/{activeCity.uf} •{" "}
						{new Date().getFullYear()} • CAMINHOS BRASIL
					</p>
				</div>

				<div className="space-y-4 text-xs">
					{avatarName && (
						<div className="flex justify-between border-b border-slate-800 pb-2 mb-2">
							<span className="uppercase text-slate-500 text-[10px]">
								Cidadão(ã):
							</span>
							<span className="text-white font-bold">{avatarName}</span>
						</div>
					)}

					{reasonLabel && (
						<div
							className={`p-2.5 rounded mb-4 text-center border ${
								isVictory
									? "bg-emerald-950/30 border-emerald-800/60 text-emerald-200"
									: "bg-red-950/30 border-red-900/50 text-red-200"
							}`}
						>
							<span className="block text-[9px] uppercase opacity-75 mb-1">
								{isVictory ? "Desfecho da Jornada:" : "Motivo do Encerramento:"}
							</span>
							<span className="font-bold text-sm">{reasonLabel}</span>
						</div>
					)}

					<div className="flex justify-between">
						<span className="uppercase text-slate-500 text-[10px]">
							Sobrevivência:
						</span>
						<span className="text-white font-bold">
							{stats.daysSurvived} {stats.daysSurvived === 1 ? "DIA" : "DIAS"}
						</span>
					</div>
					<div className="flex justify-between">
						<span className="uppercase text-slate-500 text-[10px]">
							Status Trabalho:
						</span>
						<span
							className={
								stats.workStatus === "FORMAL"
									? "text-green-400 font-bold"
									: "text-orange-400 font-bold"
							}
						>
							{stats.workStatus}
						</span>
					</div>
					<div className="flex justify-between">
						<span className="uppercase text-slate-500 text-[10px]">
							Violações Estatais:
						</span>
						<span className="text-red-400 font-bold">
							{stats.violations} REGISTROS
						</span>
					</div>
				</div>

				<div className="my-6 border-y-2 border-dashed border-slate-700 py-4">
					<h3 className="text-center text-xs uppercase font-bold text-slate-400 mb-3">
						-- BARREIRAS ENFRENTADAS (ODS) --
					</h3>
					<div className="space-y-3">
						{dedupedHistory.slice(0, 4).map((event) => (
							<div key={event.id} className="flex gap-2 items-start">
								<span className="text-red-500 font-bold text-sm">[X]</span>
								<div>
									<div className="flex gap-1 flex-wrap mb-1">
										{event.tags.slice(0, 3).map((tag) => (
											<span
												key={tag}
												className="text-[9px] bg-slate-900 border border-slate-700 px-1.5 py-0.5 rounded text-slate-300 font-bold"
											>
												{tag.replace("ODS_", "ODS ")}
											</span>
										))}
										{event.count > 1 && (
											<span className="text-[9px] bg-amber-950/50 border border-amber-700/50 px-1.5 py-0.5 rounded text-amber-300 font-bold">
												{event.count}x
											</span>
										)}
									</div>
									<p className="text-[11px] leading-snug text-slate-200">
										{event.description}
									</p>
								</div>
							</div>
						))}
						{dedupedHistory.length === 0 && (
							<p className="text-center text-[10px] italic opacity-50">
								Nenhuma barreira crítica registrada.
							</p>
						)}
						{dedupedHistory.length > 4 && (
							<p className="text-center text-[10px] pt-1 text-slate-400">
								e mais {dedupedHistory.length - 4} barreira(s) distinta(s).
							</p>
						)}
					</div>
				</div>

				<div className="text-center pt-2">
					<p className="text-[10px] text-slate-400 uppercase mb-1">
						Plataforma aberta de cidadania:
					</p>
					<p className="text-[14px] font-bold text-white mb-1 tracking-wider">
						{SITE_HOST}
					</p>
				</div>
			</div>

			<Button
				onClick={generateAndShare}
				disabled={isSharing}
				className="w-full max-w-[360px] bg-blue-600 hover:bg-blue-500 text-white font-bold py-6 text-sm uppercase tracking-widest gap-2"
			>
				{isSharing ? (
					"GERANDO DOSSIÊ..."
				) : (
					<>
						<Share2 size={18} /> COMPARTILHAR DENÚNCIA
					</>
				)}
			</Button>

			<p className="text-[10px] text-slate-400 text-center max-w-[300px]">
				Ao compartilhar, você amplia a visibilidade sobre barreiras
				institucionais e políticas públicas baseadas em evidências.
			</p>
		</div>
	);
}
