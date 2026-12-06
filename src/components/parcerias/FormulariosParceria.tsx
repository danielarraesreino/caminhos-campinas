"use client";

import { ArrowRight, Building2, GraduationCap } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * Formulários de Empresas (ESG) e Voluntários.
 *
 * Antes eram decorativos: nenhum `useState`, nenhum `onSubmit`, nenhum `action`
 * — os botões "Solicitar Proposta ESG" e "Cadastrar como Voluntário" não faziam
 * absolutamente nada. Agora os dois gravam em /api/enrollments, a mesma rota da
 * inscrição do curso, distinguidos por `type` (EMPRESA / VOLUNTARIO).
 */

// As duas últimas opções são as cotas anunciadas em /parceiros, cujos botões
// "Selecionar" e "Falar com Consultor" hoje não levam a lugar nenhum. Ficam
// listadas aqui para que aquela página tenha um destino real para onde apontar
// (ver /parcerias#formularios) sem precisar de rota nem tabela próprias.
const INTERESSES_EMPRESA = [
	"Patrocínio de Turma (Agilizadores)",
	'Workshop "Custo da Ignorância"',
	"Relatório de Inteligência de Dados",
	"Cota Server (R$ 200/mês)",
	"Cota Mantenedor (sob consulta)",
] as const;

const DISPONIBILIDADES_VOLUNTARIO = [
	"Aula Única (Convidado)",
	"Mentoria Recorrente (1x mês)",
	"Apoio Operacional (Eventos)",
] as const;

type EstadoEnvio = "idle" | "enviando" | "sucesso";

/** Extrai a mensagem legível de uma resposta de erro da API. */
async function mensagemDeErro(resposta: Response): Promise<string> {
	try {
		const dados = await resposta.json();
		if (Array.isArray(dados?.details)) {
			return dados.details
				.map((item: { message: string }) => item.message)
				.join(", ");
		}
		return dados?.error ?? "Não foi possível enviar o cadastro";
	} catch {
		return "Não foi possível enviar o cadastro";
	}
}

export function FormulariosParceria() {
	// Estados separados por aba: um envio com erro numa aba não pode apagar o
	// aviso de sucesso da outra.
	const [estadoEmpresa, setEstadoEmpresa] = useState<EstadoEnvio>("idle");
	const [erroEmpresa, setErroEmpresa] = useState<string | null>(null);
	const [empresa, setEmpresa] = useState({
		nome: "",
		cnpj: "",
		email: "",
		interesse: INTERESSES_EMPRESA[0] as string,
	});

	const [estadoVoluntario, setEstadoVoluntario] = useState<EstadoEnvio>("idle");
	const [erroVoluntario, setErroVoluntario] = useState<string | null>(null);
	const [voluntario, setVoluntario] = useState({
		nome: "",
		area: "",
		whatsapp: "",
		disponibilidade: DISPONIBILIDADES_VOLUNTARIO[0] as string,
	});

	const enviarEmpresa = async (e: React.FormEvent) => {
		e.preventDefault();
		if (estadoEmpresa === "enviando") return;

		setErroEmpresa(null);
		setEstadoEmpresa("enviando");
		try {
			const resposta = await fetch("/api/enrollments", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					type: "EMPRESA",
					name: empresa.nome,
					document: empresa.cnpj,
					email: empresa.email,
					interest: empresa.interesse,
				}),
			});
			if (!resposta.ok) throw new Error(await mensagemDeErro(resposta));

			setEstadoEmpresa("sucesso");
			setEmpresa({
				nome: "",
				cnpj: "",
				email: "",
				interesse: INTERESSES_EMPRESA[0],
			});
		} catch (err) {
			setEstadoEmpresa("idle");
			setErroEmpresa(
				err instanceof Error ? err.message : "Não foi possível enviar",
			);
		}
	};

	const enviarVoluntario = async (e: React.FormEvent) => {
		e.preventDefault();
		if (estadoVoluntario === "enviando") return;

		setErroVoluntario(null);
		setEstadoVoluntario("enviando");
		try {
			const resposta = await fetch("/api/enrollments", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					type: "VOLUNTARIO",
					name: voluntario.nome,
					area: voluntario.area,
					whatsapp: voluntario.whatsapp,
					interest: voluntario.disponibilidade,
				}),
			});
			if (!resposta.ok) throw new Error(await mensagemDeErro(resposta));

			setEstadoVoluntario("sucesso");
			setVoluntario({
				nome: "",
				area: "",
				whatsapp: "",
				disponibilidade: DISPONIBILIDADES_VOLUNTARIO[0],
			});
		} catch (err) {
			setEstadoVoluntario("idle");
			setErroVoluntario(
				err instanceof Error ? err.message : "Não foi possível enviar",
			);
		}
	};

	return (
		<Tabs defaultValue="company" className="w-full" id="formularios">
			<div className="flex justify-center mb-8">
				<TabsList className="grid w-full max-w-md grid-cols-2 p-1 bg-slate-900 border border-slate-800">
					<TabsTrigger
						value="company"
						className="data-[state=active]:bg-slate-800 data-[state=active]:text-blue-400 data-[state=active]:font-bold text-slate-400 hover:text-white"
					>
						Empresas (ESG)
					</TabsTrigger>
					<TabsTrigger
						value="volunteer"
						className="data-[state=active]:bg-slate-800 data-[state=active]:text-purple-400 data-[state=active]:font-bold text-slate-400 hover:text-white"
					>
						Voluntários
					</TabsTrigger>
				</TabsList>
			</div>

			<TabsContent value="company">
				<Card className="border-t-4 border-t-blue-600 shadow-xl bg-slate-900/80 backdrop-blur-sm border-x border-b border-slate-800">
					<CardHeader>
						<div className="flex items-center gap-4">
							<div className="p-3 bg-blue-900/40 rounded-lg text-blue-400 border border-blue-500/20">
								<Building2 size={32} />
							</div>
							<div>
								<CardTitle className="text-white">
									Investimento Social Corporativo
								</CardTitle>
								<CardDescription className="text-slate-400">
									Receba relatórios de impacto ODS 1, 3 e 10.
								</CardDescription>
							</div>
						</div>
					</CardHeader>
					<CardContent>
						{estadoEmpresa === "sucesso" ? (
							<div className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-xl text-center space-y-2 animate-in fade-in zoom-in">
								<h3 className="font-bold text-white">Pedido registrado!</h3>
								<p className="text-sm text-emerald-200">
									Recebemos o interesse da sua organização e responderemos pelo
									e-mail informado.
								</p>
								<Button
									type="button"
									variant="ghost"
									onClick={() => setEstadoEmpresa("idle")}
									className="text-xs text-slate-400 mt-2 h-auto p-0 hover:text-white hover:bg-transparent"
								>
									Enviar outro pedido
								</Button>
							</div>
						) : (
							<form onSubmit={enviarEmpresa} className="space-y-4">
								<div className="grid grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label className="text-slate-300" htmlFor="empresa-nome">
											Nome da Empresa
										</Label>
										<Input
											id="empresa-nome"
											required
											value={empresa.nome}
											onChange={(e) =>
												setEmpresa({ ...empresa, nome: e.target.value })
											}
											className="bg-slate-950 border-slate-800 text-white placeholder:text-slate-500"
											placeholder="Ex: Tech Solutions Ltda"
										/>
									</div>
									<div className="space-y-2">
										<Label className="text-slate-300" htmlFor="empresa-cnpj">
											CNPJ
										</Label>
										<Input
											id="empresa-cnpj"
											value={empresa.cnpj}
											onChange={(e) =>
												setEmpresa({ ...empresa, cnpj: e.target.value })
											}
											className="bg-slate-950 border-slate-800 text-white placeholder:text-slate-500"
											placeholder="00.000.000/0001-91"
										/>
									</div>
								</div>
								<div className="space-y-2">
									<Label className="text-slate-300" htmlFor="empresa-email">
										E-mail Corporativo
									</Label>
									<Input
										id="empresa-email"
										required
										value={empresa.email}
										onChange={(e) =>
											setEmpresa({ ...empresa, email: e.target.value })
										}
										className="bg-slate-950 border-slate-800 text-white placeholder:text-slate-500"
										type="email"
										placeholder="contato@empresa.com.br"
									/>
								</div>
								<div className="space-y-2">
									<Label className="text-slate-300" htmlFor="interest-select">
										Interesse Principal
									</Label>
									<select
										id="interest-select"
										value={empresa.interesse}
										onChange={(e) =>
											setEmpresa({ ...empresa, interesse: e.target.value })
										}
										className="flex h-10 w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
									>
										{INTERESSES_EMPRESA.map((interesse) => (
											<option key={interesse} value={interesse}>
												{interesse}
											</option>
										))}
									</select>
								</div>

								{erroEmpresa && (
									<div
										role="alert"
										className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-300 text-sm"
									>
										<p className="font-bold">Não conseguimos enviar</p>
										<p className="opacity-80 mt-1">{erroEmpresa}</p>
									</div>
								)}

								<div className="pt-4">
									<Button
										type="submit"
										disabled={estadoEmpresa === "enviando"}
										className="w-full bg-blue-600 hover:bg-blue-700 font-bold text-white disabled:opacity-70"
									>
										{estadoEmpresa === "enviando" ? (
											"Enviando..."
										) : (
											<>
												Solicitar Proposta ESG{" "}
												<ArrowRight className="ml-2 w-4 h-4" />
											</>
										)}
									</Button>
								</div>
							</form>
						)}
					</CardContent>
				</Card>
			</TabsContent>

			<TabsContent value="volunteer">
				<Card className="border-t-4 border-t-purple-600 shadow-xl bg-slate-900/80 backdrop-blur-sm border-x border-b border-slate-800">
					<CardHeader>
						<div className="flex items-center gap-4">
							<div className="p-3 bg-purple-900/40 rounded-lg text-purple-400 border border-purple-500/20">
								<GraduationCap size={32} />
							</div>
							<div>
								<CardTitle className="text-white">
									Voluntariado Técnico
								</CardTitle>
								<CardDescription className="text-slate-400">
									Doe horas de conhecimento (Psicologia, Direito, Tech).
								</CardDescription>
							</div>
						</div>
					</CardHeader>
					<CardContent>
						{estadoVoluntario === "sucesso" ? (
							<div className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-xl text-center space-y-2 animate-in fade-in zoom-in">
								<h3 className="font-bold text-white">Cadastro recebido!</h3>
								<p className="text-sm text-emerald-200">
									Entraremos em contato pelo WhatsApp informado.
								</p>
								<Button
									type="button"
									variant="ghost"
									onClick={() => setEstadoVoluntario("idle")}
									className="text-xs text-slate-400 mt-2 h-auto p-0 hover:text-white hover:bg-transparent"
								>
									Cadastrar outra pessoa
								</Button>
							</div>
						) : (
							<form onSubmit={enviarVoluntario} className="space-y-4">
								<div className="space-y-2">
									<Label className="text-slate-300" htmlFor="voluntario-nome">
										Nome Completo
									</Label>
									<Input
										id="voluntario-nome"
										required
										value={voluntario.nome}
										onChange={(e) =>
											setVoluntario({ ...voluntario, nome: e.target.value })
										}
										className="bg-slate-950 border-slate-800 text-white placeholder:text-slate-500"
										placeholder="Seu nome"
									/>
								</div>
								<div className="grid grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label className="text-slate-300" htmlFor="voluntario-area">
											Área de Atuação
										</Label>
										<Input
											id="voluntario-area"
											value={voluntario.area}
											onChange={(e) =>
												setVoluntario({ ...voluntario, area: e.target.value })
											}
											className="bg-slate-950 border-slate-800 text-white placeholder:text-slate-500"
											placeholder="Ex: Psicólogo, Dev, Advogado"
										/>
									</div>
									<div className="space-y-2">
										<Label className="text-slate-300" htmlFor="voluntario-zap">
											WhatsApp
										</Label>
										<Input
											id="voluntario-zap"
											required
											value={voluntario.whatsapp}
											onChange={(e) =>
												setVoluntario({
													...voluntario,
													whatsapp: e.target.value,
												})
											}
											className="bg-slate-950 border-slate-800 text-white placeholder:text-slate-500"
											placeholder="(19) 99999-9999"
										/>
									</div>
								</div>
								<div className="space-y-2">
									<Label
										className="text-slate-300"
										htmlFor="availability-select"
									>
										Disponibilidade
									</Label>
									<select
										id="availability-select"
										value={voluntario.disponibilidade}
										onChange={(e) =>
											setVoluntario({
												...voluntario,
												disponibilidade: e.target.value,
											})
										}
										className="flex h-10 w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-white ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
									>
										{DISPONIBILIDADES_VOLUNTARIO.map((opcao) => (
											<option key={opcao} value={opcao}>
												{opcao}
											</option>
										))}
									</select>
								</div>

								{erroVoluntario && (
									<div
										role="alert"
										className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-300 text-sm"
									>
										<p className="font-bold">Não conseguimos enviar</p>
										<p className="opacity-80 mt-1">{erroVoluntario}</p>
									</div>
								)}

								<div className="pt-4">
									<Button
										type="submit"
										disabled={estadoVoluntario === "enviando"}
										className="w-full bg-purple-600 hover:bg-purple-700 font-bold text-white disabled:opacity-70"
									>
										{estadoVoluntario === "enviando" ? (
											"Enviando..."
										) : (
											<>
												Cadastrar como Voluntário{" "}
												<ArrowRight className="ml-2 w-4 h-4" />
											</>
										)}
									</Button>
								</div>
							</form>
						)}
					</CardContent>
				</Card>
			</TabsContent>
		</Tabs>
	);
}
