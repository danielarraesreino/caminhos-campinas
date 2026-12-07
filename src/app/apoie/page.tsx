import {
	AlertTriangle,
	CheckCircle2,
	Info,
	ShieldCheck,
	Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { AVAILABLE_CITIES, WAVE1_TOTAL_SERVICES } from "@/data/cities";
import FINANCIAL_DATA from "@/data/financial-goals.json";
import { FORMACAO_MODULOS, TOTAL_HORAS_FORMACAO } from "@/data/formacaoCatalog";

const formatarBRL = (valor: number) =>
	new Intl.NumberFormat("pt-BR", {
		style: "currency",
		currency: "BRL",
	}).format(valor);

export default function ApoiePage() {
	const { current, target } = FINANCIAL_DATA.fundraising;

	return (
		<main className="min-h-screen bg-black text-white font-sans relative overflow-hidden">
			{/* Background Image */}
			<div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
				<Image
					src="/images/sobrio/recursos.png"
					alt="Fundo Apoie - Realismo Sóbrio"
					fill
					priority
					className="object-cover"
					quality={85}
				/>
				<div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/80 to-black" />
			</div>

			<div className="relative z-10 pt-24 pb-20 max-w-4xl mx-auto px-4 space-y-12">
				{/* Header */}
				<div className="text-center space-y-4">
					<h1 className="text-3xl md:text-5xl font-black uppercase tracking-tighter text-white">
						Apoio &amp; Transparência
					</h1>
					<p className="text-slate-300 text-lg md:text-xl max-w-2xl mx-auto">
						Plataforma digital 100% gratuita no ar hoje. Captação financeira
						aberta somente com instrumento institucional formal.
					</p>
				</div>

				{/* PILAR INSTITUCIONAL */}
				<Card className="border-t-4 border-t-green-600 shadow-xl bg-slate-900/80 backdrop-blur-sm border-x border-b border-slate-800">
					<CardHeader>
						<div className="flex items-center gap-4">
							<div className="p-3 bg-green-900/40 rounded-lg text-green-400 border border-green-500/20">
								<Users size={32} />
							</div>
							<div>
								<CardTitle className="text-2xl font-bold text-white">
									Governança Financeira Sem Conta Pessoal
								</CardTitle>
								<CardDescription className="text-slate-400">
									Como viabilizar a Turma Piloto Presencial
								</CardDescription>
							</div>
						</div>
					</CardHeader>
					<CardContent className="space-y-6">
						<div className="p-4 border border-yellow-500/30 bg-yellow-900/10 rounded-lg flex gap-3 items-start">
							<AlertTriangle className="text-yellow-500 shrink-0" size={20} />
							<div className="text-sm text-yellow-200 leading-relaxed">
								<span className="font-bold text-yellow-400">
									Regra fixa de integridade:
								</span>{" "}
								o Caminhos Brasil não aceita doações em conta bancária de pessoa
								física. O financiamento da turma presencial só será aberto
								mediante edital público (MROSC/PNAB) ou convênio formal com
								organização auditada devidamente publicado em{" "}
								<Link href="/transparencia" className="underline font-bold">
									/transparencia
								</Link>
								.
							</div>
						</div>

						<div className="space-y-2">
							<div className="flex justify-between text-xs font-bold uppercase text-slate-400">
								<span>Arrecadado até 12/2026: {formatarBRL(current)}</span>
								<span>Meta Turma Presencial: {formatarBRL(target)}</span>
							</div>
							<Progress
								value={target > 0 ? (current / target) * 100 : 0}
								className="h-3 bg-slate-800"
								indicatorClassName="bg-green-500"
								aria-label="Progresso da meta de arrecadação"
							/>
						</div>

						<div className="p-4 bg-slate-900 rounded-lg text-sm text-slate-300 border border-slate-800 space-y-2">
							<p className="font-semibold text-white">
								Orçamento aberto da Turma Piloto Presencial (20 participantes):
							</p>
							<ul className="list-disc pl-4 space-y-1 text-slate-400">
								{FINANCIAL_DATA.pilot_budget.map((item) => (
									<li key={item.item}>
										<strong className="text-slate-200">{item.item}:</strong>{" "}
										{formatarBRL(item.value)} ({item.calculation})
									</li>
								))}
							</ul>
							<p className="pt-2 text-xs">
								<Link
									href="/transparencia/projeto-piloto"
									className="text-emerald-400 underline hover:text-emerald-300"
								>
									Ver detalhamento completo em /transparencia/projeto-piloto →
								</Link>
							</p>
						</div>
					</CardContent>
				</Card>

				{/* O QUE JÁ ESTÁ ENTREGUE E COMO AJUDAR HOJE */}
				<Card className="bg-slate-900/60 backdrop-blur-sm border border-slate-800 shadow-lg">
					<CardHeader>
						<div className="flex items-center gap-4">
							<div className="p-3 bg-blue-900/40 rounded-lg text-blue-400 border border-blue-500/20">
								<ShieldCheck size={32} />
							</div>
							<div>
								<CardTitle className="text-xl font-bold text-white">
									Como contribuir hoje (sem custo financeiro)
								</CardTitle>
								<CardDescription className="text-slate-400">
									O que já opera gratuitamente e precisa da rede na ponta
								</CardDescription>
							</div>
						</div>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="flex gap-3 items-start text-sm text-slate-300">
							<CheckCircle2
								className="text-emerald-400 shrink-0 mt-0.5"
								size={18}
							/>
							<p>
								A infraestrutura digital (
								{WAVE1_TOTAL_SERVICES.toLocaleString("pt-BR")} equipamentos em{" "}
								{AVAILABLE_CITIES.length} cidades, simulador 72h,{" "}
								{FORMACAO_MODULOS.length} módulos / {TOTAL_HORAS_FORMACAO}h e
								Biblioteca Técnica) foi desenvolvida e é mantida de forma aberta
								e gratuita.
							</p>
						</div>
						<div className="flex gap-3 items-start text-sm text-slate-300">
							<Info className="text-blue-400 shrink-0 mt-0.5" size={18} />
							<p>
								Você pode ajudar agora mesmo{" "}
								<Link href="/sugerir" className="text-blue-400 underline">
									enviando correções de endereços ou dilemas
								</Link>
								, indicando organizações locais em{" "}
								<Link href="/hub/cadastro" className="text-blue-400 underline">
									/hub/cadastro
								</Link>{" "}
								ou cadastrando-se para voluntariado técnico e parcerias
								institucionais em{" "}
								<Link
									href="/parcerias#formularios"
									className="text-blue-400 underline"
								>
									/parcerias
								</Link>
								.
							</p>
						</div>
					</CardContent>
				</Card>
			</div>
		</main>
	);
}
