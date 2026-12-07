"use client";

import {
	Activity,
	ArrowLeft,
	CheckCircle2,
	Map as MapIcon,
	ShieldCheck,
} from "lucide-react";
import { Space_Mono, Syne } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { contarBibliotecaCatalogo } from "@/data/bibliotecaCatalog";
import { AVAILABLE_CITIES, WAVE1_TOTAL_SERVICES } from "@/data/cities";
import { FORMACAO_MODULOS, TOTAL_HORAS_FORMACAO } from "@/data/formacaoCatalog";

const syne = Syne({
	subsets: ["latin"],
	weight: ["400", "600", "700", "800"],
	variable: "--font-syne",
});

const spaceMono = Space_Mono({
	subsets: ["latin"],
	weight: ["400", "700"],
	variable: "--font-space-mono",
});

export default function ODSCoveragePage() {
	const bibliotecaCount = contarBibliotecaCatalogo().disponiveis;

	return (
		<div
			className={`${syne.variable} ${spaceMono.variable} font-sans min-h-screen bg-[#0a0c10] text-[#e8eaf0] selection:bg-[#00e5a0]/30`}
		>
			{/* HERO SECTION */}
			<section className="relative pt-32 pb-20 px-6 md:px-12 border-b border-[#1e2330] overflow-hidden">
				{/* Ambient background matching Realismo Sóbrio */}
				<div className="absolute inset-0 z-0 opacity-10 pointer-events-none">
					<Image
						src="/images/sobrio/impacto.png"
						alt=""
						fill
						className="object-cover grayscale"
						priority
					/>
					<div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/95 to-black" />
				</div>

				<div className="relative z-10 max-w-7xl mx-auto">
					<div className="flex flex-col items-start gap-6 mb-8">
						<Link
							href="/impacto"
							className="inline-flex items-center gap-2 text-[#00e5a0] font-mono text-xs uppercase tracking-widest hover:gap-4 transition-all"
						>
							<ArrowLeft size={14} /> Voltar ao Painel
						</Link>

						<div className="inline-block px-3 py-1 border border-[#00e5a0]/30 rounded-sm font-mono text-[10px] tracking-[3px] text-[#00e5a0] uppercase">
							Avaliação de Impacto — Dezembro 2026
						</div>
					</div>

					<h1 className="text-5xl md:text-7xl font-extrabold leading-[1.1] mb-8 max-w-4xl tracking-tighter">
						Caminhos Brasil <br />
						<span className="text-[#00e5a0]">×</span> ODS 2030
					</h1>

					<p className="font-mono text-[#9BA3B0] text-sm md:text-base max-w-2xl leading-relaxed">
						Mapeamento realista das entregas em produção e das lacunas ainda
						abertas frente aos Objetivos de Desenvolvimento Sustentável (ONU /
						referência IPEA ODS Brasil).
					</p>
				</div>
			</section>

			{/* SUMMARY STATS */}
			<section className="grid grid-cols-1 md:grid-cols-3 border-b border-[#1e2330]">
				<div className="p-8 md:p-12 border-b md:border-b-0 md:border-r border-[#1e2330] group hover:bg-[#111318] transition-colors">
					<div className="text-5xl font-extrabold text-[#00e5a0] mb-2">6</div>
					<div className="font-mono text-[10px] tracking-[2px] text-[#9BA3B0] uppercase">
						ODS com entrega digital verificável hoje
					</div>
				</div>
				<div className="p-8 md:p-12 border-b md:border-b-0 md:border-r border-[#1e2330] group hover:bg-[#111318] transition-colors">
					<div className="text-5xl font-extrabold text-[#f5a623] mb-2">5</div>
					<div className="font-mono text-[10px] tracking-[2px] text-[#9BA3B0] uppercase">
						ODS com cobertura parcial e lacunas declaradas
					</div>
				</div>
				<div className="p-8 md:p-12 group hover:bg-[#111318] transition-colors">
					<div className="text-5xl font-extrabold text-[#ff4d6a] mb-2">3</div>
					<div className="font-mono text-[10px] tracking-[2px] text-[#9BA3B0] uppercase">
						ODS em frente de expansão territorial
					</div>
				</div>
			</section>

			<main className="max-w-7xl mx-auto px-6 md:px-12 py-20">
				{/* DIRECT COVERAGE SECTION */}
				<section className="mb-24">
					<div className="flex items-center gap-4 mb-12">
						<h2 className="font-mono text-xs tracking-[3px] uppercase text-[#00e5a0] whitespace-nowrap">
							Entregue Hoje com Cobertura Direta
						</h2>
						<div className="h-px w-full bg-[#1e2330]" />
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-[2px] bg-[#1e2330] border border-[#1e2330]">
						<ODSCard
							num="01"
							title="Erradicação da Pobreza"
							status="NO AR"
							statusColor="green"
							description="Metas 1.3 e 1.4 (proteção social e serviços básicos) em território urbano com alta subnotificação oficial."
							coverage={`Guia offline-first com ${WAVE1_TOTAL_SERVICES.toLocaleString("pt-BR")} equipamentos em ${AVAILABLE_CITIES.length} cidades (Centro POP, CRAS, CREAS, Acolhimento, CNES e IPEA), módulo de CadÚnico sem endereço fixo e Cofre Digital local.`}
						/>
						<ODSCard
							num="02"
							title="Fome Zero"
							status="NO AR"
							statusColor="green"
							description="Meta 2.1 (acesso universal à alimentação). Painel de impacto expõe insegurança alimentar do piloto e barreiras documentais."
							coverage="Simulação 72h com horários reais do Bom Prato, rotas de refeição comunitária no Guia de Rua e registro de barreiras por falta de RG."
						/>
						<ODSCard
							num="03"
							title="Saúde e Bem-Estar"
							status="NO AR"
							statusColor="green"
							description="Metas 3.4 (saúde mental), 3.5 (redução de danos) e 3.8 (acesso universal SUS)."
							coverage="Unidades CAPS, UBS e UPAs georreferenciadas via CNES/SUS nos 15 municípios, somadas aos Módulos 4 e 5 da Escola Aberta sobre RAPS e Redução de Danos."
						/>
						<ODSCard
							num="04"
							title="Educação de Qualidade"
							status="NO AR"
							statusColor="green"
							description="Metas 4.4 e 4.7 (formação técnica e cidadania acessível sem barreiras financeiras)."
							coverage={`Escola Aberta já ativa com ${FORMACAO_MODULOS.length} módulos (${TOTAL_HORAS_FORMACAO}h), áudio-guia, flashcards, quizzes, declaração gratuita (/formacao) e Biblioteca Técnica com ${bibliotecaCount} obras públicas (/biblioteca).`}
						/>
						<ODSCard
							num="10"
							title="Redução de Desigualdades"
							status="NO AR"
							statusColor="green"
							description="Metas 10.2 e 10.3 (inclusão sem discriminação de gênero, raça ou situação habitacional)."
							coverage="Narrativas e criação de perfil contemplando identidades trans e travestis, estigma racial em abordagens e enfrentamento explícito à aporofobia (Lei nº 14.489/2022)."
						/>
						<ODSCard
							num="16"
							title="Paz, Justiça e Instituições Eficazes"
							status="NO AR"
							statusColor="green"
							description="Metas 16.3 e 16.6 (acesso à justiça, direitos na abordagem e transparência financeira)."
							coverage="Módulo 3 sobre Decreto 7.053/2009 e ADPF 976, Jornal da Rua (/jornal) e orçamento aberto item a item em /transparencia com exportação em JSON/CSV."
						/>
					</div>
				</section>

				{/* PARTIAL COVERAGE SECTION */}
				<section className="mb-24">
					<div className="flex items-center gap-4 mb-12">
						<h2 className="font-mono text-xs tracking-[3px] uppercase text-[#f5a623] whitespace-nowrap">
							Cobertura Parcial — Lacunas Abertas Reais
						</h2>
						<div className="h-px w-full bg-[#1e2330]" />
					</div>

					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-1 gap-y-12">
						<ODSCard
							num="05"
							title="Igualdade de Gênero"
							status="PARCIAL"
							statusColor="orange"
							description="Metas 5.1 e 5.2 (enfrentamento à violência de gênero e proteção específica)."
							coverage="Dilemas sobre dignidade menstrual e assédio e exposição de dados do Censo 2024 (17,8% mulheres registradas oficialmente em Campinas, com subnotificação declarada)."
							gap="Ainda falta camada filtrável específica de delegacias da mulher e vagas femininas/LGBTQIA+ nas 14 cidades além do piloto."
						/>
						<ODSCard
							num="06"
							title="Água e Saneamento"
							status="PARCIAL"
							statusColor="orange"
							description="Metas 6.1 e 6.2 (acesso à água potável e higiene sanitária 24h)."
							coverage="Direcionamento a Centros POP e equipamentos com banho diurno, além de indicadores sanitários no painel e simulador."
							gap="Falta inventário georreferenciado nacional de bebedouros e banheiros públicos com funcionamento noturno."
						/>
						<ODSCard
							num="08"
							title="Trabalho e Renda"
							status="PARCIAL"
							statusColor="orange"
							description="Meta 8.5 (emprego decente e enfrentamento à barreira de comprovante de residência)."
							coverage="Conteúdo formativo sobre acesso a benefícios sem CEP fixo (Módulo 8) e pré-inscrição aberta para a Turma Piloto Presencial (/curso)."
							gap="Turma presencial de 20 jovens com bolsa formativa (R$ 15.970) aguarda aprovação de edital público ou convênio formal."
						/>
						<ODSCard
							num="11"
							title="Cidades e Comunidades"
							status="PARCIAL"
							statusColor="orange"
							description="Meta 11.1 (habitação adequada e redução de déficit de acolhimento)."
							coverage={`Cálculo explícito do déficit estimado no piloto de Campinas e mapeamento das unidades de acolhimento do Censo SUAS 2024 nos ${AVAILABLE_CITIES.length} municípios.`}
							gap="Os 362 leitos citados para Campinas ainda aguardam confirmação primária formal da SMASDH/SAMIM; falta fila municipal de habitação social."
						/>
						<ODSCard
							num="17"
							title="Parcerias e Dados Abertos"
							status="NO AR"
							statusColor="green"
							description="Meta 17.16 (dados públicos abertos e participação de organizações da ponta)."
							coverage={`Dados abertos publicados em /data/cities/<ibge7>.json com SHA-256 (${AVAILABLE_CITIES.length} cidades), /hub com organizações de referência e cadastro ativo via /hub/cadastro com moderação.`}
							gap="Parcerias presenciais com prefeituras e fundações seguem sem convênio formal assinado — nenhum parceiro institucional é simulado."
						/>
					</div>
				</section>

				{/* EXPANSION SECTION */}
				<section className="mb-24">
					<div className="flex items-center gap-4 mb-12">
						<h2 className="font-mono text-xs tracking-[3px] uppercase text-[#ff4d6a] whitespace-nowrap">
							Frentes de Expansão Técnica
						</h2>
						<div className="h-px w-full bg-[#1e2330]" />
					</div>

					<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
						<ExpansionCard
							num="13"
							title="Clima e Vulnerabilidade"
							description="Meta 13.1 (risco climático em ondas de frio, calor extremo e enchentes)."
							opportunity="Simulador já inclui clima dinâmico (chuva/frio/calor) alterando risco em campo; próximo passo é ligar alertas meteorológicos municipais."
						/>
						<ExpansionCard
							num="09"
							title="Infraestrutura Digital Acessível"
							description="Meta 9.c (inclusão digital para grupos vulneráveis)."
							opportunity="Service Worker e cache local no navegador já permitem consulta offline de recursos sem gasto contínuo de franquia móvel."
						/>
						<ExpansionCard
							num="12"
							title="Catadores e Reciclagem"
							description="Meta 12.5 (redução e reciclagem de resíduos com reconhecimento de renda)."
							opportunity="Mecanismo de carrinho de reciclagem e risco de confisco já ativo no simulador; mapear cooperativas formais nas 15 cidades."
						/>
					</div>
				</section>

				{/* ENTREGUE HOJE VS LACUNAS */}
				<section className="mb-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
					<HighlightCard
						icon={<MapIcon className="text-[#00e5a0]" />}
						title="Serious Game Social"
						description="91 dilemas e 4 percalços no trajeto baseados em dados reais do Censo Pop Rua 2024 e legislação federal."
					/>
					<HighlightCard
						icon={<Activity className="text-[#00e5a0]" />}
						title="Áudio-Guia & PWA"
						description={`317 locuções em português para navegação por voz e pacotes territoriais abertos para ${AVAILABLE_CITIES.length} municípios.`}
					/>
					<HighlightCard
						icon={<ShieldCheck className="text-[#00e5a0]" />}
						title="Cofre Digital Local"
						description="Armazenamento exclusivamente local no IndexedDB do navegador, sem envio das fotos de documentos a servidores externos."
					/>
					<HighlightCard
						icon={<CheckCircle2 className="text-[#00e5a0]" />}
						title="Proveniência SHA-256"
						description={`${WAVE1_TOTAL_SERVICES.toLocaleString("pt-BR")} serviços públicos de IBGE, Censo SUAS 2024, CNES e IPEA em JSON aberto.`}
					/>
				</section>
			</main>
		</div>
	);
}

function ODSCard({
	num,
	title,
	status,
	statusColor,
	description,
	coverage,
	gap,
}: {
	num: string;
	title: string;
	status: string;
	statusColor: "green" | "orange";
	description: string;
	coverage: string;
	gap?: string;
}) {
	const colorMap = {
		green: "border-[#00e5a0] text-[#00e5a0]",
		orange: "border-[#f5a623] text-[#f5a623]",
	};

	return (
		<div className="bg-[#111318] p-8 border-l-[3px] border-l-transparent relative overflow-hidden group hover:bg-[#161a24] transition-all">
			<div
				className={`absolute left-0 top-0 bottom-0 w-[3px] ${statusColor === "green" ? "bg-[#00e5a0]" : "bg-[#f5a623]"}`}
			/>

			<div className="flex justify-between items-start mb-6">
				<span className="font-mono text-[10px] text-[#9BA3B0] tracking-widest">
					ODS {num}
				</span>
				<div
					className={`font-mono text-[9px] px-2 py-0.5 border rounded-sm tracking-widest uppercase ${colorMap[statusColor]}`}
				>
					{status}
				</div>
			</div>

			<h3 className="text-lg font-bold mb-4 tracking-tight">{title}</h3>
			<p className="text-xs text-[#9BA3B0] leading-relaxed mb-6">
				{description}
			</p>

			<div className="bg-[#0a0c10] border border-[#1e2330] p-4 rounded-sm mb-4">
				<div className="font-mono text-[9px] text-[#00e5a0] uppercase tracking-widest mb-2">
					Entrega Auditável Hoje
				</div>
				<p className="text-[11px] text-[#cbd5e1] leading-relaxed">{coverage}</p>
			</div>

			{gap && (
				<div className="bg-[#ff4d6a]/5 border border-[#ff4d6a]/20 p-4 rounded-sm">
					<div className="font-mono text-[9px] text-[#ff4d6a] uppercase tracking-widest mb-2">
						Lacuna Declarada
					</div>
					<p className="text-[11px] text-[#e2a5b0] leading-relaxed">{gap}</p>
				</div>
			)}
		</div>
	);
}

function ExpansionCard({
	num,
	title,
	description,
	opportunity,
}: {
	num: string;
	title: string;
	description: string;
	opportunity: string;
}) {
	return (
		<div className="bg-[#111318] border border-[#1e2330] p-8 hover:bg-[#161a24] transition-all border-l-[#ff4d6a] border-l-[3px]">
			<div className="flex justify-between items-start mb-6">
				<span className="font-mono text-[10px] text-[#9BA3B0] tracking-widest">
					ODS {num}
				</span>
				<div className="font-mono text-[9px] px-2 py-0.5 border border-[#ff4d6a]/30 text-[#ff4d6a] rounded-sm tracking-widest uppercase">
					EXPANSÃO
				</div>
			</div>
			<h3 className="text-lg font-bold mb-4 tracking-tight">{title}</h3>
			<p className="text-xs text-[#9BA3B0] leading-relaxed mb-6">
				{description}
			</p>
			<div className="font-mono text-[9px] text-[#ff4d6a] uppercase tracking-widest mb-2">
				Próximo passo técnico
			</div>
			<p className="text-[11px] text-[#e2a5b0] leading-relaxed">
				{opportunity}
			</p>
		</div>
	);
}

function HighlightCard({
	icon,
	title,
	description,
}: {
	icon: React.ReactNode;
	title: string;
	description: string;
}) {
	return (
		<div className="bg-[#111318] border border-[#1e2330] border-t-[#00e5a0] border-t-2 p-6 hover:-translate-y-1 transition-all duration-300">
			<div className="mb-4">{icon}</div>
			<h3 className="text-sm font-bold text-[#00e5a0] mb-2 uppercase tracking-tight">
				{title}
			</h3>
			<p className="text-xs text-[#9BA3B0] leading-relaxed">{description}</p>
		</div>
	);
}
