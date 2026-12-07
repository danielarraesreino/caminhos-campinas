"use client";

import {
	CheckCircle2,
	Database,
	Download,
	FileText,
	Heart,
	Search,
	Users,
	Wallet,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AudioReader } from "@/components/ui/AudioReader";
import { contarBibliotecaCatalogo } from "@/data/bibliotecaCatalog";
import {
	AVAILABLE_CITIES,
	getAvailableUfs,
	normalizeSearchText,
	TOTAL_UFS_COVERED,
	WAVE1_TOTAL_SERVICES,
} from "@/data/cities";
import FINANCIAL_DATA from "@/data/financial-goals.json";
import FINANCIAL_REPORTS from "@/data/financial-reports.json";
import { FORMACAO_MODULOS, TOTAL_HORAS_FORMACAO } from "@/data/formacaoCatalog";
import { resolveCityDataUrl } from "@/lib/formacaoMediaUrl";

const ICON_MAP = {
	Users,
	Heart,
	Wallet,
};

interface FinancialReport {
	month: string;
	expenses: { category: string; description: string; value: number }[];
	income: number;
	balance: number;
	status: string;
	notes?: string;
}

const REPORTS_DATA = FINANCIAL_REPORTS.reports as unknown as FinancialReport[];

const PILOT_TARGETS = FINANCIAL_DATA.pilot_targets.map((target) => ({
	...target,
	icon: ICON_MAP[target.icon as keyof typeof ICON_MAP] || Wallet,
}));

const formatarBRL = (valor: number) =>
	new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
	}).format(valor);

function triggerFileDownload(
	filename: string,
	content: string,
	mimeType: string,
) {
	const blob = new Blob([content], { type: mimeType });
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);
	URL.revokeObjectURL(url);
}

export default function TransparenciaPage() {
	const bibliotecaCount = contarBibliotecaCatalogo().disponiveis;
	const [cityQuery, setCityQuery] = useState("");
	const [cityUf, setCityUf] = useState("Todas");
	const [cityLimit, setCityLimit] = useState(18);
	const availableUfs = useMemo(() => getAvailableUfs(), []);

	const filteredCities = useMemo(() => {
		const q = normalizeSearchText(cityQuery);
		return AVAILABLE_CITIES.filter((city) => {
			if (cityUf !== "Todas" && city.uf !== cityUf) return false;
			if (!q) return true;
			return (
				normalizeSearchText(city.nome).includes(q) ||
				normalizeSearchText(city.uf).includes(q) ||
				city.codigo_ibge.includes(q)
			);
		});
	}, [cityQuery, cityUf]);

	const visibleCities = useMemo(
		() => filteredCities.slice(0, cityLimit),
		[filteredCities, cityLimit],
	);

	const handleDownloadJson = () => {
		const payload = {
			projeto: "Caminhos Brasil",
			atualizadoEm: FINANCIAL_REPORTS.updatedAt,
			statusPlataformaDigital: "Operante e gratuita",
			statusTurmaPresencial: "Aguardando captação externa",
			coberturaOnda1: {
				municipios: AVAILABLE_CITIES.length,
				equipamentosMapeados: WAVE1_TOTAL_SERVICES,
			},
			orcamentoPilotoPresencial: FINANCIAL_DATA.pilot_budget,
			metaTotalBRL: FINANCIAL_DATA.fundraising.target,
			captacaoRecebidaBRL: FINANCIAL_DATA.fundraising.current,
			livroCaixa: REPORTS_DATA,
		};
		triggerFileDownload(
			"caminhos-brasil-transparencia.json",
			JSON.stringify(payload, null, 2),
			"application/json;charset=utf-8",
		);
	};

	const handleDownloadCsv = () => {
		const header = ["Categoria", "Descricao", "Calculo", "Valor_BRL"];
		const rows = FINANCIAL_DATA.pilot_budget.map((b) => [
			"Orcamento Turma Piloto",
			b.item,
			b.calculation,
			b.value.toFixed(2),
		]);
		rows.push([
			"Livro-Caixa Atual",
			REPORTS_DATA[0]?.status ?? "Sem movimentacao externa",
			FINANCIAL_REPORTS.updatedAt,
			String(FINANCIAL_DATA.fundraising.current.toFixed(2)),
		]);
		const csv = [header, ...rows]
			.map((cols) =>
				cols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(";"),
			)
			.join("\n");
		triggerFileDownload(
			"caminhos-brasil-orcamento-e-caixa.csv",
			csv,
			"text/csv;charset=utf-8",
		);
	};

	return (
		<main className="min-h-screen bg-black text-white font-sans relative overflow-hidden">
			{/* Background Image */}
			<div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
				<Image
					src="/images/sobrio/impacto.png"
					alt="Fundo Transparência - Realismo Sóbrio"
					fill
					priority
					className="object-cover"
					quality={85}
				/>
				<div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/80 to-black" />
			</div>

			<div className="relative z-10 pt-24 pb-20 max-w-7xl mx-auto px-6 space-y-12">
				{/* Intro Section */}
				<section className="text-center max-w-4xl mx-auto space-y-5">
					<h1 className="text-4xl font-extrabold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
						Transparência desde o dia zero.
					</h1>
					<div className="flex flex-col items-center gap-4">
						<p className="text-lg text-slate-200 font-medium leading-relaxed">
							A plataforma digital do <strong>Caminhos Brasil</strong> já está
							no ar e gratuita — com{" "}
							{WAVE1_TOTAL_SERVICES.toLocaleString("pt-BR")} serviços em{" "}
							{AVAILABLE_CITIES.length} cidades, simulador 72h,{" "}
							{FORMACAO_MODULOS.length} módulos ({TOTAL_HORAS_FORMACAO}h) na
							Escola Aberta e {bibliotecaCount} obras na Biblioteca Técnica. O
							que aguarda captação externa (
							{formatarBRL(FINANCIAL_DATA.fundraising.target)}) é o custeio
							presencial da primeira Turma Piloto com 20 alunos.
						</p>
						<AudioReader
							text={`Transparência desde o dia zero. A plataforma digital do Caminhos Brasil já está operando gratuitamente em ${AVAILABLE_CITIES.length} cidades. A meta de captação aberta de ${FINANCIAL_DATA.fundraising.target} reais destina-se ao custeio da Turma Piloto Presencial com 20 alunos, sem recursos externos recebidos até dezembro de 2026.`}
						/>
					</div>
				</section>

				{/* O que está entregue hoje vs O que busca captação */}
				<section className="grid md:grid-cols-2 gap-6">
					<div className="bg-emerald-950/20 border border-emerald-500/30 rounded-2xl p-6 space-y-3">
						<h2 className="text-lg font-bold text-emerald-300 flex items-center gap-2">
							<CheckCircle2 className="w-5 h-5" />
							Já entregue e em operação gratuita hoje
						</h2>
						<ul className="text-sm text-slate-300 space-y-2">
							<li>
								• Guia de Rua offline-first com{" "}
								<strong>
									{WAVE1_TOTAL_SERVICES.toLocaleString("pt-BR")} equipamentos
								</strong>{" "}
								em {AVAILABLE_CITIES.length} municípios (IBGE, SUAS 2024, CNES,
								IPEA)
							</li>
							<li>• Simulador 72h com 91 dilemas e áudio-guia completo</li>
							<li>
								• Escola Aberta ({FORMACAO_MODULOS.length} módulos /{" "}
								{TOTAL_HORAS_FORMACAO}h) em <code>/formacao</code> e{" "}
								{bibliotecaCount} documentos em <code>/biblioteca</code>
							</li>
							<li>
								• Custeio digital mantido diretamente pelo idealizador (sem
								recebimento de verba pública ou privada)
							</li>
						</ul>
					</div>

					<div className="bg-amber-950/20 border border-amber-500/30 rounded-2xl p-6 space-y-3">
						<h2 className="text-lg font-bold text-amber-300 flex items-center gap-2">
							<Wallet className="w-5 h-5" />O que aguarda financiamento formal
						</h2>
						<ul className="text-sm text-slate-300 space-y-2">
							<li>
								• Primeira <strong>Turma Piloto Presencial</strong> (20 vagas de
								Agilizadores Sociais)
							</li>
							<li>
								• Orçamento aberto de{" "}
								<strong>
									{formatarBRL(FINANCIAL_DATA.fundraising.target)}
								</strong>{" "}
								(bolsas diárias, bônus de formatura, alimentação e materiais —{" "}
								<Link
									href="/transparencia/projeto-piloto"
									className="underline text-amber-300"
								>
									ver tabela item a item
								</Link>
								)
							</li>
							<li>
								• Captação prevista apenas via edital público ou OSC formalizada
								(nenhuma arrecadação em conta pessoal)
							</li>
						</ul>
					</div>
				</section>

				{/* Fundraising Gauge Section */}
				<section className="bg-slate-900/80 backdrop-blur-sm border border-slate-800 rounded-2xl p-8 shadow-xl">
					<div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
						<div>
							<h2 className="text-2xl font-bold text-white flex items-center gap-2">
								<Wallet className="text-emerald-400" />
								Termômetro da Turma Piloto Presencial
							</h2>
							<p className="text-slate-300 text-sm mt-1">
								Captação externa recebida até{" "}
								{new Date(
									`${FINANCIAL_REPORTS.updatedAt}T12:00:00Z`,
								).toLocaleDateString("pt-BR")}
								: {formatarBRL(FINANCIAL_DATA.fundraising.current)}
							</p>
						</div>
						<div className="bg-emerald-900/30 px-4 py-2 rounded-lg border border-emerald-800">
							<span className="text-xs text-emerald-400 uppercase tracking-wider block">
								Meta Turma Presencial
							</span>
							<span className="text-white font-mono font-bold text-xl">
								{formatarBRL(FINANCIAL_DATA.fundraising.target)}
							</span>
						</div>
					</div>

					<div className="relative pt-6 pb-2">
						<div className="flex mb-2 items-center justify-between">
							<span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-emerald-800 bg-emerald-200">
								Progresso (
								{Math.round(
									(FINANCIAL_DATA.fundraising.current /
										FINANCIAL_DATA.fundraising.target) *
										100,
								)}
								%)
							</span>
							<span className="text-xs font-semibold inline-block text-emerald-400">
								{formatarBRL(FINANCIAL_DATA.fundraising.current)} arrecadados
							</span>
						</div>
						<div className="overflow-hidden h-4 mb-4 text-xs flex rounded bg-slate-800 border border-slate-700">
							<div
								style={{
									width: `${Math.min(
										100,
										(FINANCIAL_DATA.fundraising.current /
											FINANCIAL_DATA.fundraising.target) *
											100,
									)}%`,
								}}
								className="shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center bg-emerald-500"
							></div>
						</div>
						<div className="flex flex-wrap justify-center gap-3 mt-6">
							<Link
								href="/transparencia/projeto-piloto"
								className="text-sm font-bold text-slate-900 bg-emerald-400 hover:bg-emerald-300 px-6 py-3 rounded-full transition-all"
							>
								Ver Orçamento Item a Item
							</Link>
							<Link
								href="/apoie"
								className="text-sm font-bold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 px-6 py-3 rounded-full transition-all"
							>
								Como Apoiar Sem Caixa-Preta
							</Link>
						</div>
					</div>
				</section>

				{/* Impact Targets */}
				<section className="grid grid-cols-1 md:grid-cols-3 gap-6">
					{PILOT_TARGETS.map((item) => (
						<div
							key={item.id}
							className="bg-slate-900/80 backdrop-blur-sm border border-slate-800 p-6 rounded-2xl hover:border-slate-600 transition-colors relative overflow-hidden group"
						>
							<div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
								<item.icon size={64} />
							</div>
							<div className="bg-slate-800 w-12 h-12 rounded-xl flex items-center justify-center mb-4 text-blue-400 relative z-10">
								<item.icon size={24} />
							</div>
							<div className="flex items-baseline gap-2 mb-1 relative z-10">
								<h3 className="text-3xl font-bold text-white">{item.value}</h3>
								<span className="text-slate-400 font-medium">
									{item.target}
								</span>
							</div>
							<p className="text-sm font-semibold text-slate-200 uppercase tracking-wide mb-2 relative z-10">
								{item.title}
							</p>
							<p className="text-slate-300 text-sm leading-relaxed relative z-10">
								{item.description}
							</p>
						</div>
					))}
				</section>

				{/* Prestação de Contas Real + Downloads Funcionais */}
				<section className="space-y-6">
					<div className="flex flex-wrap items-center justify-between gap-4">
						<div className="flex items-center gap-3">
							<div className="bg-emerald-900/30 p-3 rounded-xl border border-emerald-800">
								<FileText className="text-emerald-400" size={24} />
							</div>
							<div>
								<h2 className="text-2xl font-bold text-white">
									Livro-Caixa &amp; Exportação Aberta
								</h2>
								<p className="text-slate-400 text-sm">
									{FINANCIAL_REPORTS.note}
								</p>
							</div>
						</div>

						<div className="flex flex-wrap gap-2">
							<button
								type="button"
								onClick={handleDownloadJson}
								className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-lg text-sm font-bold transition-colors"
							>
								<Download size={16} />
								Baixar Orçamento &amp; Caixa (JSON)
							</button>
							<button
								type="button"
								onClick={handleDownloadCsv}
								className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-4 py-2.5 rounded-lg text-sm font-bold transition-colors border border-slate-700"
							>
								<Download size={16} />
								Baixar Planilha (CSV)
							</button>
						</div>
					</div>

					<div className="grid gap-4">
						{REPORTS_DATA.map((report) => (
							<div
								key={report.month}
								className="bg-slate-900/50 border border-slate-800 rounded-xl p-6 space-y-4"
							>
								<div className="flex flex-col md:flex-row justify-between gap-6 items-start md:items-center">
									<div className="flex items-start gap-4">
										<div className="bg-slate-800 p-3 rounded-lg">
											<span className="text-xs font-bold text-slate-400 uppercase block mb-1">
												Posição Atual
											</span>
											<span className="text-xl font-mono font-bold text-white capitalize">
												{new Date(`${report.month}-02`).toLocaleDateString(
													"pt-BR",
													{ month: "long", year: "numeric" },
												)}
											</span>
										</div>
										<span className="px-3 py-1 rounded-full text-xs font-bold border bg-emerald-900/30 text-emerald-400 border-emerald-800">
											{report.status}
										</span>
									</div>

									<div className="flex-1 grid grid-cols-3 gap-4">
										<div>
											<span className="text-xs text-slate-500 uppercase block">
												Entradas Externas
											</span>
											<span className="text-emerald-400 font-mono font-bold">
												{formatarBRL(report.income)}
											</span>
										</div>
										<div>
											<span className="text-xs text-slate-500 uppercase block">
												Saídas Auditadas
											</span>
											<span className="text-slate-200 font-mono font-bold">
												{formatarBRL(
													report.expenses.reduce((acc, e) => acc + e.value, 0),
												)}
											</span>
										</div>
										<div>
											<span className="text-xs text-slate-500 uppercase block">
												Saldo Fundo Piloto
											</span>
											<span className="text-blue-400 font-mono font-bold">
												{formatarBRL(report.balance)}
											</span>
										</div>
									</div>
								</div>

								{report.notes && (
									<p className="text-xs text-slate-400 border-t border-slate-800 pt-3">
										{report.notes}
									</p>
								)}
							</div>
						))}
					</div>
				</section>

				{/* Snapshots JSON públicos de dados abertos */}
				<section className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 space-y-4">
					<div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
						<div>
							<h2 className="text-xl font-bold text-white flex items-center gap-2">
								<Database className="text-sky-400 w-5 h-5" />
								Pacotes Territoriais Abertos ({AVAILABLE_CITIES.length}{" "}
								Municípios · {TOTAL_UFS_COVERED} UFs)
							</h2>
							<p className="text-sm text-slate-400 mt-1">
								Baixe diretamente do Cloudflare R2 os pacotes municipais de
								IBGE, Censo SUAS 2024, CNES/SUS, IPEA, Ipeadata e TSE 2024 com
								hash SHA-256:
							</p>
						</div>
						<Link
							href="/municipios"
							className="text-xs font-semibold text-emerald-400 hover:underline shrink-0"
						>
							Explorar diretório municipal →
						</Link>
					</div>

					<div className="flex flex-col sm:flex-row gap-2">
						<div className="relative flex-1">
							<Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
							<input
								type="text"
								value={cityQuery}
								onChange={(e) => {
									setCityQuery(e.target.value);
									setCityLimit(18);
								}}
								placeholder="Filtrar cidade, UF ou IBGE..."
								aria-label="Filtrar pacotes municipais por cidade, UF ou IBGE"
								className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
							/>
						</div>
						<select
							value={cityUf}
							onChange={(e) => {
								setCityUf(e.target.value);
								setCityLimit(18);
							}}
							aria-label="Filtrar pacotes municipais por UF"
							className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
						>
							<option value="Todas">Todas as UFs</option>
							{availableUfs.map((uf) => (
								<option key={uf} value={uf}>
									{uf}
								</option>
							))}
						</select>
					</div>

					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
						{visibleCities.map((city) => (
							<a
								key={city.codigo_ibge}
								href={resolveCityDataUrl(city.codigo_ibge)}
								target="_blank"
								rel="noopener noreferrer"
								className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/50 text-xs transition-colors"
							>
								<div>
									<span className="font-bold text-white block">
										{city.nome}/{city.uf}
									</span>
									<span className="text-[11px] font-mono text-slate-400">
										{city.counts?.total_services ?? 0} serviços · SHA{" "}
										{(city.summary_sha256 || "").slice(0, 8)}
									</span>
								</div>
								<Download className="w-4 h-4 text-emerald-400 shrink-0" />
							</a>
						))}
					</div>

					{cityLimit < filteredCities.length && (
						<div className="flex items-center justify-between pt-2">
							<span className="text-xs font-mono text-slate-400">
								Exibindo {visibleCities.length} de {filteredCities.length}
							</span>
							<button
								type="button"
								onClick={() => setCityLimit((prev) => prev + 18)}
								className="rounded-xl bg-slate-950 border border-slate-700 hover:border-emerald-500/50 px-4 py-2 text-xs font-semibold text-emerald-400 transition-colors"
							>
								Ver mais ({filteredCities.length - cityLimit} restantes)
							</button>
						</div>
					)}
				</section>
			</div>
		</main>
	);
}
