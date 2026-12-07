"use client";

import { Check, SkipForward, ThumbsDown, ThumbsUp } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import dilemmasData from "@/data/dilemmas-campinas.json";
import { isAdminSession } from "@/lib/roles";

interface DilemmaSummary {
	id: string;
	title: string;
	description: string;
	aspect?: string;
	options?: { label: string; consequence: string }[];
}

const AUDIT_DILEMMAS = dilemmasData as DilemmaSummary[];

export default function ValidacaoAuditPage() {
	const { data: session, status } = useSession();
	const router = useRouter();
	const [currentIndex, setCurrentIndex] = useState(0);
	const [feedback, setFeedback] = useState<"pass" | "fail" | null>(null);
	const [comment, setComment] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [errorMsg, setErrorMsg] = useState<string | null>(null);
	const [submitted, setSubmitted] = useState(false);

	useEffect(() => {
		if (status === "unauthenticated") {
			router.push("/login?callbackUrl=/auditoria/validar");
		} else if (status === "authenticated" && !isAdminSession(session)) {
			router.push("/auditoria?erro=acesso-restrito");
		}
	}, [status, session, router]);

	if (status === "loading") {
		return (
			<div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
				Verificando credenciais...
			</div>
		);
	}

	if (!session || !isAdminSession(session) || AUDIT_DILEMMAS.length === 0) {
		return null;
	}

	const dilemma = AUDIT_DILEMMAS[currentIndex % AUDIT_DILEMMAS.length];

	const moveToNext = () => {
		setSubmitted(false);
		setFeedback(null);
		setComment("");
		setErrorMsg(null);
		setCurrentIndex((prev) => (prev + 1) % AUDIT_DILEMMAS.length);
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!feedback || !comment.trim() || submitting) return;

		setSubmitting(true);
		setErrorMsg(null);
		try {
			const veredito = feedback === "pass" ? "APROVADO" : "AJUSTAR";
			const payloadContent = `[AUDITORIA TÉCNICA | ${dilemma.id} | ${veredito}] ${dilemma.title}: ${comment.trim()}`;
			const res = await fetch("/api/stories", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ content: payloadContent }),
			});
			if (!res.ok) {
				const body = await res.json().catch(() => ({}));
				throw new Error(body?.error || "Não foi possível gravar o parecer.");
			}
			setSubmitted(true);
		} catch (err) {
			setErrorMsg(
				err instanceof Error ? err.message : "Falha ao salvar validação.",
			);
		} finally {
			setSubmitting(false);
		}
	};

	if (submitted) {
		return (
			<div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center text-white pt-24">
				<div className="w-20 h-20 bg-green-600 rounded-full flex items-center justify-center mb-6">
					<Check size={40} className="text-white" />
				</div>
				<h2 className="text-2xl font-bold mb-2">Parecer Técnico Salvo</h2>
				<p className="text-slate-400 mb-8 max-w-md text-sm">
					Registro enviado para a fila técnica do servidor (dilema{" "}
					<code>{dilemma.id}</code>).
				</p>
				<button
					type="button"
					onClick={moveToNext}
					className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold transition-colors"
				>
					Auditar Próximo Cenário ({currentIndex + 2}/{AUDIT_DILEMMAS.length})
				</button>
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-slate-100 text-slate-900 font-sans pb-20 pt-16">
			<header className="bg-slate-900 text-white p-6 shadow-lg">
				<div className="max-w-4xl mx-auto flex justify-between items-center gap-4">
					<div>
						<h1 className="text-xl font-bold uppercase tracking-wider">
							Auditoria Técnica ({currentIndex + 1}/{AUDIT_DILEMMAS.length})
						</h1>
						<p className="text-xs text-slate-400">
							Curadoria de Dilemas Reais • Autenticado como{" "}
							{session.user?.email}
						</p>
					</div>
					<span className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-mono px-2.5 py-1 rounded">
						ID: {dilemma.id}
					</span>
				</div>
			</header>

			<div className="max-w-4xl mx-auto px-6 py-12 grid md:grid-cols-2 gap-8">
				{/* ESQUERDA: O CENÁRIO REAL */}
				<div className="space-y-6">
					<div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
						<h3 className="text-xs font-bold text-slate-400 uppercase mb-2">
							Cenário sob Auditoria{" "}
							{dilemma.aspect ? `• ${dilemma.aspect}` : ""}
						</h3>
						<h2 className="text-2xl font-black text-slate-800 mb-4">
							{dilemma.title}
						</h2>
						<p className="text-base text-slate-700 leading-relaxed mb-6">
							"{dilemma.description}"
						</p>
						{dilemma.options && dilemma.options.length > 0 && (
							<div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
								<h4 className="text-xs font-bold text-slate-500 uppercase">
									Desfechos Cadastrados ({dilemma.options.length})
								</h4>
								<ul className="space-y-1.5 text-xs text-slate-700">
									{dilemma.options.map((opt) => (
										<li key={opt.label}>
											<strong>{opt.label}:</strong> {opt.consequence}
										</li>
									))}
								</ul>
							</div>
						)}
					</div>
				</div>

				{/* DIREITA: O FORMULÁRIO REAL */}
				<div className="bg-white p-8 rounded-2xl shadow-xl border border-slate-200 h-fit">
					<form onSubmit={handleSubmit} className="space-y-6">
						<h3 className="font-bold text-slate-900 border-b pb-2">
							Parecer Técnico
						</h3>

						<div className="space-y-3">
							<p className="text-sm font-medium text-slate-700">
								Este cenário e seus efeitos refletem a realidade da ponta?
							</p>
							<div className="flex gap-4">
								<button
									type="button"
									onClick={() => setFeedback("pass")}
									className={`flex-1 py-3 rounded-xl border flex items-center justify-center gap-2 font-bold transition-all ${feedback === "pass" ? "bg-green-600 text-white border-green-600 ring-2 ring-green-200" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
								>
									<ThumbsUp size={18} /> Realista
								</button>
								<button
									type="button"
									onClick={() => setFeedback("fail")}
									className={`flex-1 py-3 rounded-xl border flex items-center justify-center gap-2 font-bold transition-all ${feedback === "fail" ? "bg-red-600 text-white border-red-600 ring-2 ring-red-200" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
								>
									<ThumbsDown size={18} /> Precisa ajuste
								</button>
							</div>
						</div>

						<div>
							<label className="block text-sm font-medium text-slate-700 mb-2">
								Comentário Técnico (Obrigatório)
								<textarea
									required
									value={comment}
									onChange={(e) => setComment(e.target.value)}
									className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:border-blue-500 mt-2"
									rows={4}
									placeholder="Aponte fonte, ajuste necessário de horário, legislação ou redação..."
								/>
							</label>
						</div>

						{errorMsg && (
							<div
								role="alert"
								className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium"
							>
								{errorMsg}
							</div>
						)}

						<div className="pt-2 space-y-3">
							<button
								type="button"
								onClick={moveToNext}
								className="w-full py-3 bg-slate-100 text-slate-600 rounded-xl font-medium hover:bg-slate-200 transition-colors flex items-center justify-center gap-2"
							>
								<SkipForward size={16} /> Pular para próximo cenário
							</button>
							<button
								type="submit"
								disabled={!feedback || !comment.trim() || submitting}
								className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
							>
								{submitting ? "Salvando parecer..." : "Registrar Validação"}
							</button>
						</div>
					</form>
				</div>
			</div>
		</div>
	);
}
