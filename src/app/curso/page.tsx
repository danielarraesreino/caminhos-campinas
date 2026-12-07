"use client";

import {
	ArrowLeft,
	BookOpen,
	Download,
	HardHat,
	Phone,
	Send,
	User,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { FORMACAO_MODULOS, TOTAL_HORAS_FORMACAO } from "@/data/formacaoCatalog";

/** Locais de referência oferecidos no formulário, com o rótulo que a moderação lê. */
const LOCAIS_DE_REFERENCIA = [
	{ valor: "caps_ad", rotulo: "CAPS AD" },
	{ valor: "centro_pop", rotulo: "Centro Pop" },
	{ valor: "consultorio", rotulo: "Consultório na Rua" },
	{ valor: "albergue", rotulo: "Albergue / Samim" },
	{ valor: "outro", rotulo: "Outro" },
] as const;

export default function CoursePage() {
	const [contactMethod, setContactMethod] = useState<
		"whatsapp" | "email" | "proxy"
	>("whatsapp");
	const [submitted, setSubmitted] = useState(false);
	const [enviando, setEnviando] = useState(false);
	const [erro, setErro] = useState<string | null>(null);

	// Campos controlados: sem isso não há o que mandar para a API. Antes o
	// formulário era todo não controlado e o submit só acendia a tela de sucesso.
	const [nome, setNome] = useState("");
	const [telefone, setTelefone] = useState("");
	const [email, setEmail] = useState("");
	const [nomeReferencia, setNomeReferencia] = useState("");
	const [localReferencia, setLocalReferencia] = useState("");

	const limparFormulario = () => {
		setNome("");
		setTelefone("");
		setEmail("");
		setNomeReferencia("");
		setLocalReferencia("");
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (enviando) return;

		setErro(null);
		setEnviando(true);

		try {
			// Só o canal escolhido vai no corpo. Se a pessoa digitou o telefone,
			// trocou para "Recado" e enviou, o telefone abandonado não pode viajar
			// junto — a moderação ligaria para um número que ela decidiu não dar.
			const rotuloDoLocal = LOCAIS_DE_REFERENCIA.find(
				(local) => local.valor === localReferencia,
			)?.rotulo;

			const resposta = await fetch("/api/enrollments", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					type: "CURSO",
					name: nome,
					whatsapp: contactMethod === "whatsapp" ? telefone : undefined,
					email: contactMethod === "email" ? email : undefined,
					proxyName: contactMethod === "proxy" ? nomeReferencia : undefined,
					proxyService: contactMethod === "proxy" ? rotuloDoLocal : undefined,
				}),
			});

			const dados = await resposta.json();

			if (!resposta.ok) {
				const detalhes = Array.isArray(dados?.details)
					? dados.details
							.map((item: { message: string }) => item.message)
							.join(", ")
					: null;
				throw new Error(
					detalhes || dados?.error || "Não foi possível enviar a inscrição",
				);
			}

			// A tela de sucesso só aparece depois que o Postgres confirmou. Enquanto
			// era um setTimeout, ela mentia para quem se inscreveu.
			setSubmitted(true);
			limparFormulario();
		} catch (err) {
			setErro(
				err instanceof Error
					? err.message
					: "Não foi possível enviar a inscrição",
			);
		} finally {
			setEnviando(false);
		}
	};

	return (
		<div className="min-h-screen bg-black text-slate-100 font-sans relative overflow-hidden">
			{/* Background Image */}
			<div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
				<Image
					src="/images/sobrio/simulador.png"
					alt=""
					aria-hidden="true"
					fill
					priority
					className="object-cover"
					quality={85}
				/>
				<div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/80 to-black" />
			</div>

			<div className="max-w-4xl mx-auto space-y-8 p-6 pt-24 relative z-10">
				{/* Header */}
				<header className="flex items-center gap-4 border-b border-slate-800 pb-6">
					<Link
						href="/"
						className="p-2 hover:bg-slate-900 rounded-full transition-colors group"
						aria-label="Voltar para a página inicial"
					>
						<ArrowLeft
							className="w-6 h-6 text-slate-400 group-hover:text-white"
							aria-hidden="true"
						/>
					</Link>
					<div>
						<h1 className="text-3xl font-black uppercase tracking-tighter text-white">
							Formação de Agentes
						</h1>
						<p className="text-slate-400">
							Capacitação Técnica e Redução de Danos
						</p>
					</div>
				</header>

				<div className="grid md:grid-cols-2 gap-12">
					{/* Course Details */}
					<div className="space-y-8">
						<section className="space-y-4">
							<div className="inline-block bg-emerald-500/20 border border-emerald-500/30 rounded-full px-4 py-1.5">
								<span className="text-emerald-300 font-bold text-xs uppercase tracking-widest">
									Escola Aberta ({FORMACAO_MODULOS.length} Módulos •{" "}
									{TOTAL_HORAS_FORMACAO}h no ar) + Turma Presencial
								</span>
							</div>
							<h2 className="text-2xl font-black text-white leading-tight uppercase tracking-tight">
								De Sobrevivente <br /> a Educador Social.
							</h2>
							<p className="text-slate-300 leading-relaxed text-sm">
								Os <strong>{FORMACAO_MODULOS.length} módulos online</strong> (
								{TOTAL_HORAS_FORMACAO}h com áudio-guia, flashcards e quiz) já
								estão abertos e gratuitos em{" "}
								<Link
									href="/formacao"
									className="text-amber-400 underline font-semibold"
								>
									/formacao
								</Link>
								. O formulário ao lado registra pré-inscrição para a{" "}
								<strong>Turma Piloto Presencial</strong> (20 vagas),
								condicionada à captação em{" "}
								<Link
									href="/transparencia/projeto-piloto"
									className="text-emerald-400 underline"
								>
									/transparencia/projeto-piloto
								</Link>
								.
							</p>
						</section>

						<section className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
							<div className="flex items-center justify-between gap-2">
								<h3 className="font-bold text-white flex items-center gap-2">
									<BookOpen
										className="w-5 h-5 text-blue-400"
										aria-hidden="true"
									/>
									Grade Oficial ({FORMACAO_MODULOS.length} Módulos •{" "}
									{TOTAL_HORAS_FORMACAO}h)
								</h3>
								<Link
									href="/formacao"
									className="text-xs font-bold text-amber-400 hover:underline"
								>
									Abrir Escola →
								</Link>
							</div>
							<ul className="space-y-2 text-xs text-slate-300">
								{FORMACAO_MODULOS.map((modulo) => (
									<li key={modulo.id}>
										<Link
											href={`/formacao/${modulo.slug}`}
											className="flex items-start justify-between gap-2 p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 hover:border-amber-500/40 transition-colors"
										>
											<span>
												<strong className="text-amber-300">
													M{modulo.numero}.
												</strong>{" "}
												{modulo.titulo}
											</span>
											<span className="font-mono text-slate-400 shrink-0">
												{modulo.cargaHorariaHoras}h
											</span>
										</Link>
									</li>
								))}
							</ul>
							<div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row gap-3">
								<a
									href="/assets/docs/ementa-curso-piloto.txt"
									download
									className="flex-1 flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white py-3 px-4 rounded-lg text-xs font-bold transition-colors border border-slate-700"
								>
									<Download className="w-4 h-4" aria-hidden="true" /> Baixar
									Ementa (.txt)
								</a>
								<Link
									href="/formacao"
									className="flex-1 flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-black py-3 px-4 rounded-lg text-xs font-bold transition-colors"
								>
									Estudar Online Agora
								</Link>
							</div>
						</section>
					</div>

					{/* Inscription Form */}
					<div className="bg-slate-900/50 border border-slate-800 p-8 rounded-2xl">
						<div className="mb-6">
							<h3 className="text-xl font-bold text-white mb-1">
								Inscrição Rápida
							</h3>
							<p className="text-sm text-slate-400">
								Garanta sua vaga na lista de espera.
							</p>
						</div>

						{submitted ? (
							<div className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-xl text-center space-y-2 animate-in fade-in zoom-in">
								<div className="w-12 h-12 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-2 text-emerald-400">
									<Send size={24} aria-hidden="true" />
								</div>
								<h4 className="font-bold text-white">Inscrição Enviada!</h4>
								<p className="text-sm text-emerald-200">
									Sua pré-inscrição foi registrada. Entraremos em contato pelo
									canal que você indicou.
								</p>
								<Button
									type="button"
									onClick={() => {
										// Volta ao formulário limpo: sem apagar o erro, um envio
										// anterior que falhou reapareceria em cima de uma inscrição
										// que deu certo.
										setSubmitted(false);
										setErro(null);
									}}
									variant="ghost"
									className="text-xs text-slate-400 mt-4 h-auto p-0 hover:text-white hover:bg-transparent"
								>
									Nova inscrição
								</Button>
							</div>
						) : (
							<form onSubmit={handleSubmit} className="space-y-5">
								<div className="space-y-2">
									<Label htmlFor="name">Seu Nome Completo</Label>
									<Input
										id="name"
										placeholder="Como você quer ser chamado?"
										required
										value={nome}
										onChange={(e) => setNome(e.target.value)}
										className="bg-slate-950 border-slate-800 focus:border-blue-500 text-white"
									/>
								</div>

								<div className="space-y-2">
									<Label>Forma de Contato</Label>
									<div className="grid grid-cols-3 gap-2">
										<button
											type="button"
											onClick={() => setContactMethod("whatsapp")}
											className={`p-2 rounded-lg text-xs font-bold border transition-all ${
												contactMethod === "whatsapp"
													? "bg-green-600 border-green-500 text-white"
													: "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
											}`}
										>
											Whatsapp
										</button>
										<button
											type="button"
											onClick={() => setContactMethod("email")}
											className={`p-2 rounded-lg text-xs font-bold border transition-all ${
												contactMethod === "email"
													? "bg-blue-600 border-blue-500 text-white"
													: "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
											}`}
										>
											E-mail
										</button>
										<button
											type="button"
											onClick={() => setContactMethod("proxy")}
											className={`p-2 rounded-lg text-xs font-bold border transition-all ${
												contactMethod === "proxy"
													? "bg-purple-600 border-purple-500 text-white"
													: "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
											}`}
										>
											Recado
										</button>
									</div>
								</div>

								<div className="space-y-4 p-4 bg-slate-950 rounded-xl border border-slate-800/50">
									{contactMethod === "whatsapp" && (
										<div className="space-y-2 animate-in slide-in-from-left-2">
											<Label htmlFor="phone">Seu Whatsapp</Label>
											<div className="relative">
												<Phone
													className="absolute left-3 top-2.5 h-4 w-4 text-slate-400"
													aria-hidden="true"
												/>
												<Input
													id="phone"
													type="tel"
													placeholder="(DDD) 90000-0000"
													required
													value={telefone}
													onChange={(e) => setTelefone(e.target.value)}
													className="pl-9 bg-slate-900 border-slate-800 text-white"
												/>
											</div>
										</div>
									)}

									{contactMethod === "email" && (
										<div className="space-y-2 animate-in slide-in-from-left-2">
											<Label htmlFor="email">Seu E-mail</Label>
											<Input
												id="email"
												type="email"
												placeholder="exemplo@email.com"
												required
												value={email}
												onChange={(e) => setEmail(e.target.value)}
												className="bg-slate-900 border-slate-800 text-white"
											/>
										</div>
									)}

									{contactMethod === "proxy" && (
										<div className="space-y-4 animate-in slide-in-from-left-2">
											<div className="space-y-2">
												<Label htmlFor="proxyName" className="text-purple-300">
													Nome da Pessoa de Referência
												</Label>
												<div className="relative">
													<User
														className="absolute left-3 top-2.5 h-4 w-4 text-purple-500"
														aria-hidden="true"
													/>
													<Input
														id="proxyName"
														placeholder="Ex: Maria (Assistente Social)"
														required
														value={nomeReferencia}
														onChange={(e) => setNomeReferencia(e.target.value)}
														className="pl-9 bg-slate-900 border-slate-800 text-white"
													/>
												</div>
											</div>
											<div className="space-y-2">
												<Label
													htmlFor="proxyService"
													className="text-purple-300"
												>
													Local de Referência (Serviço)
												</Label>
												<div className="relative">
													<HardHat
														className="absolute left-3 top-2.5 h-4 w-4 text-purple-500"
														aria-hidden="true"
													/>
													<Select
														required
														value={localReferencia}
														onValueChange={setLocalReferencia}
													>
														<SelectTrigger
															id="proxyService"
															className="pl-9 bg-slate-900 border-slate-800 text-white"
														>
															<SelectValue placeholder="Selecione o local..." />
														</SelectTrigger>
														<SelectContent className="bg-slate-900 border-slate-800 text-white">
															{LOCAIS_DE_REFERENCIA.map((local) => (
																<SelectItem
																	key={local.valor}
																	value={local.valor}
																>
																	{local.rotulo}
																</SelectItem>
															))}
														</SelectContent>
													</Select>
												</div>
											</div>
											<p className="text-xs text-slate-400 italic">
												* Entraremos em contato com esta pessoa para te avisar
												sobre o curso.
											</p>
										</div>
									)}
								</div>

								{erro && (
									<div
										role="alert"
										className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-300 text-sm animate-in fade-in slide-in-from-bottom-2"
									>
										<p className="font-bold">Não conseguimos enviar</p>
										<p className="opacity-80 mt-1">{erro}</p>
									</div>
								)}

								<Button
									type="submit"
									disabled={enviando}
									className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-6 text-lg disabled:opacity-70"
								>
									{enviando ? "Enviando..." : "Realizar Pré-Inscrição"}
								</Button>
							</form>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
