"use client";

import { Award, Printer } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FORMACAO_MODULOS, TOTAL_HORAS_FORMACAO } from "@/data/formacaoCatalog";
import {
	calculateCompletedHours,
	generateDeclarationCode,
} from "@/lib/formacaoProgress";
import { PROJECT_COLLECTIVE, SITE_HOST } from "@/lib/siteConfig";

interface DeclaracaoModalProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	completedModuleIds: string[];
}

export function DeclaracaoModal({
	open,
	onOpenChange,
	completedModuleIds,
}: DeclaracaoModalProps) {
	const [nomeParticipante, setNomeParticipante] = useState("");
	const issuedDate = useMemo(() => new Date().toISOString().slice(0, 10), []);

	const completedSet = useMemo(
		() => new Set(completedModuleIds),
		[completedModuleIds],
	);
	const completedList = useMemo(
		() => FORMACAO_MODULOS.filter((m) => completedSet.has(m.id)),
		[completedSet],
	);
	const horasConcluidas = useMemo(
		() => calculateCompletedHours(completedModuleIds),
		[completedModuleIds],
	);

	const nomeValido = nomeParticipante.trim().length >= 3;
	const codigoVerificador = useMemo(() => {
		if (!nomeValido || completedList.length === 0) return null;
		return generateDeclarationCode(
			nomeParticipante,
			completedModuleIds,
			issuedDate,
		);
	}, [
		nomeValido,
		completedList.length,
		nomeParticipante,
		completedModuleIds,
		issuedDate,
	]);

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="bg-slate-950 border border-slate-800 text-slate-100 max-w-2xl max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2 text-xl text-white">
						<Award className="w-5 h-5 text-yellow-400" aria-hidden="true" />
						Declaração Gratuita — Escola Aberta
					</DialogTitle>
					<DialogDescription className="text-slate-400 text-sm">
						Emissão imediata para conclusão total ou parcial dos módulos.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-5 py-2">
					<div className="space-y-2 print:hidden">
						<Label htmlFor="nome-declaracao" className="text-slate-200">
							Nome completo para constar na declaração
						</Label>
						<Input
							id="nome-declaracao"
							placeholder="Digite seu nome completo"
							value={nomeParticipante}
							onChange={(e) => setNomeParticipante(e.target.value)}
							className="bg-slate-900 border-slate-700 text-white"
						/>
					</div>

					{completedList.length === 0 ? (
						<div className="p-4 rounded-xl bg-amber-950/30 border border-amber-700/40 text-amber-200 text-sm">
							Conclua o quiz de pelo menos 1 módulo (mínimo de 2 acertos em 3
							questões) para gerar sua declaração com carga horária e código
							verificador.
						</div>
					) : (
						<article className="bg-slate-900 border-2 border-slate-700 rounded-2xl p-6 space-y-4 text-slate-100">
							<div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
								<span className="text-xs font-mono uppercase tracking-widest text-yellow-400">
									Caminhos Brasil • Escola Aberta
								</span>
								<span className="text-xs font-mono text-slate-400">
									{issuedDate}
								</span>
							</div>

							<h3 className="text-lg font-bold text-white">
								Declaração de Participação em Curso Livre Aberto
							</h3>

							<p className="text-sm leading-relaxed text-slate-200">
								Declaramos para fins educativos que{" "}
								<strong className="text-white">
									{nomeValido
										? nomeParticipante.trim()
										: "[Informe seu nome acima]"}
								</strong>{" "}
								concluiu{" "}
								<strong>
									{completedList.length} de {FORMACAO_MODULOS.length} módulos
								</strong>{" "}
								({horasConcluidas}h de {TOTAL_HORAS_FORMACAO}h totais) na{" "}
								<strong>Escola Aberta Caminhos Brasil</strong>.
							</p>

							<div>
								<p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
									Módulos concluídos neste dispositivo:
								</p>
								<ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
									{completedList.map((m) => (
										<li key={m.id}>
											Módulo {m.numero}: {m.titulo} ({m.cargaHorariaHoras}h)
										</li>
									))}
								</ul>
							</div>

							<div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
								<span className="text-slate-400">
									Iniciativa: {PROJECT_COLLECTIVE} ({SITE_HOST})
								</span>
								{codigoVerificador && (
									<span className="font-mono font-bold text-emerald-400">
										Código: {codigoVerificador}
									</span>
								)}
							</div>

							<p className="text-[11px] text-slate-400 bg-slate-950/70 border border-slate-800 rounded-lg p-3">
								<strong>Aviso transparente:</strong> Curso Livre Aberto (Lei nº
								9.394/1996) — iniciativa educativa gratuita do{" "}
								{PROJECT_COLLECTIVE} / Caminhos Brasil; não substitui diploma ou
								certificação acadêmica reconhecida pelo MEC.
							</p>
						</article>
					)}

					<div className="flex justify-end gap-3 print:hidden">
						<Button
							type="button"
							variant="outline"
							onClick={() => onOpenChange(false)}
							className="border-slate-700 text-slate-300 hover:bg-slate-800"
						>
							Fechar
						</Button>
						<Button
							type="button"
							disabled={!nomeValido || completedList.length === 0}
							onClick={() => window.print()}
							className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold gap-2"
						>
							<Printer className="w-4 h-4" aria-hidden="true" />
							Imprimir / Salvar PDF
						</Button>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
