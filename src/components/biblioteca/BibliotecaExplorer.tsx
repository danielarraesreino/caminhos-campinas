"use client";

import {
	BookOpen,
	Clock,
	Download,
	Eye,
	FileCheck2,
	Library,
	Search,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
	achatarBibliotecaCatalogo,
	BIBLIOTECA_CATALOGO,
	contarBibliotecaCatalogo,
} from "@/data/bibliotecaCatalog";

export function BibliotecaExplorer() {
	const [busca, setBusca] = useState("");
	const [categoriaAtiva, setCategoriaAtiva] = useState<string>("Todas");

	const todosItens = useMemo(() => achatarBibliotecaCatalogo(), []);
	const contagem = useMemo(() => contarBibliotecaCatalogo(), []);
	const categorias = useMemo(
		() => ["Todas", ...BIBLIOTECA_CATALOGO.map((c) => c.categoria)],
		[],
	);

	const itensFiltrados = useMemo(() => {
		const termo = busca.trim().toLowerCase();
		return todosItens.filter((item) => {
			if (categoriaAtiva !== "Todas" && item.categoria !== categoriaAtiva) {
				return false;
			}
			if (!termo) return true;
			const haystack =
				`${item.titulo} ${item.descricao} ${item.fonte} ${item.categoria} ${item.subcategoria}`.toLowerCase();
			return haystack.includes(termo);
		});
	}, [todosItens, busca, categoriaAtiva]);

	return (
		<div className="space-y-10">
			<section className="bg-slate-900/70 border border-slate-800 rounded-3xl p-6 sm:p-10 space-y-4">
				<div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono uppercase tracking-wider">
					<Library className="w-3.5 h-3.5" aria-hidden="true" />
					Acervo Técnico Público • Domínio Aberto
				</div>
				<h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white">
					Biblioteca Técnica Caminhos Brasil
				</h1>
				<p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-3xl">
					Manuais do Ministério da Saúde, diretrizes da OMS/OPAS, módulos
					internacionais ISSUP/UTC, legislação e pesquisas de referência
					disponibilizados para leitura e download gratuitos via Archive.org.
				</p>
				<div className="flex flex-wrap gap-3 text-xs font-mono text-slate-300 pt-2">
					<span className="inline-flex items-center gap-1.5 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-full">
						<FileCheck2
							className="w-3.5 h-3.5 text-emerald-400"
							aria-hidden="true"
						/>
						{contagem.disponiveis} documentos disponíveis
					</span>
					<span className="inline-flex items-center gap-1.5 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-full">
						<BookOpen
							className="w-3.5 h-3.5 text-blue-400"
							aria-hidden="true"
						/>
						{BIBLIOTECA_CATALOGO.length} áreas temáticas
					</span>
				</div>
			</section>

			{/* Busca e Filtros */}
			<section className="space-y-4">
				<div className="relative">
					<Search
						className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5"
						aria-hidden="true"
					/>
					<Input
						type="search"
						placeholder="Buscar por título, órgão (OMS, MS, Fiocruz, SENAD, ISSUP) ou tema..."
						value={busca}
						onChange={(e) => setBusca(e.target.value)}
						aria-label="Buscar na biblioteca técnica"
						className="pl-10 h-11 bg-slate-900 border-slate-800 text-white"
					/>
				</div>

				<div className="flex flex-wrap gap-2">
					{categorias.map((cat) => {
						const active = cat === categoriaAtiva;
						return (
							<button
								key={cat}
								type="button"
								onClick={() => setCategoriaAtiva(cat)}
								className={`px-3.5 py-2 rounded-full text-xs font-bold transition-colors border ${
									active
										? "bg-emerald-600 border-emerald-500 text-white"
										: "bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700"
								}`}
							>
								{cat}
							</button>
						);
					})}
				</div>
			</section>

			{/* Grade de documentos */}
			<section aria-label="Lista de documentos" className="space-y-4">
				<p className="text-xs font-mono text-slate-400">
					Exibindo {itensFiltrados.length} de {todosItens.length} obras no
					catálogo.
				</p>

				{itensFiltrados.length === 0 ? (
					<div className="p-8 rounded-2xl bg-slate-900/50 border border-slate-800 text-center text-slate-400 text-sm">
						Nenhum documento encontrado para os filtros aplicados.
					</div>
				) : (
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
						{itensFiltrados.map((item) => (
							<article
								key={item.id}
								className="flex flex-col justify-between bg-slate-900/60 border border-slate-800 rounded-2xl p-5 gap-4 hover:border-emerald-500/40 transition-colors"
							>
								<div className="space-y-2.5">
									<div className="flex items-center justify-between gap-2">
										<Badge
											variant="outline"
											className="border-emerald-500/30 bg-emerald-950/30 text-emerald-300 text-[10px] font-bold uppercase"
										>
											{item.fonteBadge}
										</Badge>
										{item.tamanho && (
											<span className="text-[11px] font-mono text-slate-400">
												{item.tamanho}
											</span>
										)}
									</div>

									<p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
										{item.categoria} • {item.subcategoria}
									</p>
									<h2 className="text-base font-bold text-white leading-snug">
										{item.titulo}
									</h2>
									<p className="text-xs text-slate-300 leading-relaxed">
										{item.descricao}
									</p>
									<p className="text-[11px] text-slate-400">
										<strong>Fonte:</strong> {item.fonte}
									</p>
								</div>

								{item.disponivel && item.urlVisualizar && item.urlDownload ? (
									<div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-800/80">
										<a
											href={item.urlVisualizar}
											target="_blank"
											rel="noopener noreferrer"
											className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 hover:bg-slate-800 px-3 py-2 text-xs font-bold text-slate-200 transition-colors"
										>
											<Eye className="w-3.5 h-3.5" aria-hidden="true" />
											Visualizar
										</a>
										<a
											href={item.urlDownload}
											target="_blank"
											rel="noopener noreferrer"
											className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-3 py-2 text-xs font-bold text-white transition-colors"
										>
											<Download className="w-3.5 h-3.5" aria-hidden="true" />
											Baixar PDF
										</a>
									</div>
								) : (
									<div className="pt-3 border-t border-slate-800/80 flex items-center gap-1.5 text-xs text-amber-300">
										<Clock className="w-3.5 h-3.5" aria-hidden="true" />
										Indexação externa em sincronização
									</div>
								)}
							</article>
						))}
					</div>
				)}
			</section>
		</div>
	);
}
