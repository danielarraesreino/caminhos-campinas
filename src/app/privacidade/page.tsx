import type { Metadata } from "next";
import Link from "next/link";
import {
	PROJECT_AUTHOR,
	PROJECT_COLLECTIVE,
	PROJECT_INSTAGRAM,
} from "@/lib/siteConfig";

export const metadata: Metadata = {
	title: "Privacidade e LGPD",
	description:
		"Transparência sobre cookies, métricas de navegação, armazenamento local e proteção de dados no Caminhos Brasil (LGPD).",
};

export default function PrivacidadePage() {
	return (
		<main className="min-h-screen bg-black text-slate-200 pt-24 pb-20 px-4 sm:px-6">
			<div className="max-w-3xl mx-auto space-y-8">
				<header className="space-y-3 border-b border-slate-800 pb-6">
					<span className="inline-block text-xs font-mono uppercase tracking-widest text-emerald-400">
						Transparência &amp; LGPD (Lei nº 13.709/2018)
					</span>
					<h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
						Política de Privacidade e Uso de Dados
					</h1>
					<p className="text-sm text-slate-400">
						Iniciativa cívica de {PROJECT_AUTHOR} / {PROJECT_COLLECTIVE}.
					</p>
				</header>

				<section className="space-y-3 bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
					<h2 className="text-xl font-bold text-white">
						1. Ferramentas de medição e estabilidade
					</h2>
					<p className="text-sm leading-relaxed text-slate-300">
						Para acompanhar estabilidade, desempenho e falhas técnicas sem
						identificação nominal, a plataforma utiliza apenas serviços técnicos
						agregados:
					</p>
					<ul className="list-disc pl-5 space-y-2 text-sm text-slate-300">
						<li>
							<strong>Vercel Analytics e Vercel Speed Insights:</strong> medição
							de acessos agregados e tempos de carregamento (Core Web Vitals).
						</li>
						<li>
							<strong>Sentry (quando configurado no ambiente):</strong> registro
							técnico de erros de execução para correção rápida de falhas.
						</li>
						<li>
							<strong>Microsoft Clarity (desativado em produção):</strong> o
							componente existe apenas como opção condicional ligada à variável{" "}
							<code>NEXT_PUBLIC_CLARITY_ID</code>, que não está ativada neste
							ambiente.
						</li>
					</ul>
				</section>

				<section className="space-y-3 bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
					<h2 className="text-xl font-bold text-white">
						2. Armazenamento local no seu dispositivo (Offline-First)
					</h2>
					<p className="text-sm leading-relaxed text-slate-300">
						Para funcionar mesmo sem conexão estável, utilizamos{" "}
						<code>PouchDB</code> (<code>IndexedDB</code>),{" "}
						<code>localStorage</code> e Service Worker no seu navegador para
						salvar localmente: progresso do simulador, cópias de documentos
						inseridas no Cofre Digital (<code>/cofre</code>), progresso dos
						módulos da Escola Aberta (<code>/formacao</code>) e cache de
						serviços públicos.
					</p>
				</section>

				<section className="space-y-3 bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
					<h2 className="text-xl font-bold text-white">
						3. Autenticação e Cofre Digital (/cofre)
					</h2>
					<p className="text-sm leading-relaxed text-slate-300">
						O acesso ao Cofre Digital e às áreas restritas de curadoria exige
						login com conta Google (OAuth via Auth.js). Não há acesso anônimo em
						produção para áreas privadas, e os arquivos guardados no Cofre
						Digital permanecem exclusivamente no IndexedDB do seu aparelho.
					</p>
				</section>

				<section className="space-y-3 bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
					<h2 className="text-xl font-bold text-white">
						4. Proteção contra exposição de pessoas em situação de rua
					</h2>
					<p className="text-sm leading-relaxed text-slate-300">
						A plataforma <strong>não coleta nem publica</strong> microdados
						nominais de pessoas em situação de rua. Os painéis públicos utilizam
						apenas bases oficiais abertas e séries agregadas (IBGE, Censo SUAS
						2024/MDS, CNES/SUS, Mapa das OSCs IPEA e Censo Pop Rua FEAC 2024) e
						eventos de simulação sanitizados pelo filtro <code>scrubPII</code>{" "}
						antes de qualquer análise ODS.
					</p>
				</section>

				<section className="space-y-3 bg-slate-900/60 border border-slate-800 rounded-2xl p-6">
					<h2 className="text-xl font-bold text-white">
						5. Canal de contato e direitos do titular
					</h2>
					<p className="text-sm leading-relaxed text-slate-300">
						Para solicitar esclarecimentos, remoção de registros enviados em
						formulários de participação ou exercer direitos previstos na LGPD,
						acesse{" "}
						<Link
							href="/parcerias#formularios"
							className="text-blue-400 hover:text-blue-300 underline"
						>
							nossa página de contato e parcerias
						</Link>{" "}
						ou fale com o coletivo em{" "}
						<a
							href={PROJECT_INSTAGRAM}
							target="_blank"
							rel="noopener noreferrer"
							className="text-blue-400 hover:text-blue-300 underline"
						>
							@coletivoaruatemvoz
						</a>
						.
					</p>
				</section>
			</div>
		</main>
	);
}
