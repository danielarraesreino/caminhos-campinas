/**
 * Catálogo estático da Biblioteca Pública do Caminhos Brasil (acervo aberto — /biblioteca).
 *
 * Origem pública (Archive.org) curada para acesso aberto no Caminhos Brasil; mantido a partir de a partir de
 * `conteudo/src/upload_biblioteca.py` (Alfred / cene-bibliotecario) — fonte de
 * verdade dos metadados (categoria, subcategoria, título, descrição,
 * fonte/atribuição, licença, idioma, tamanho real do arquivo em disco).
 * NÃO EDITAR À MÃO — rodar: python3 src/gerar_biblioteca_site_catalog.py (no
 * repo conteudo). `conteudo/integracao/biblioteca_catalogo.json` é o mesmo
 * contrato gerado pelo uploader (`--so-catalogo`).
 *
 * Regra: NUNCA colocar PDF em `public/` (armadilha `.vercelignore *.pdf`) nem catálogo em
 * `public/data/` (armadilha `.gitignore data/`) — tudo aqui é módulo TS importado estaticamente.
 *
 * `disponivel: false` = upload ainda não confirmado ao vivo no Archive.org (ver Marco 4/5 do
 * INVENTARIO_ACERVO_WIP.md — fila 503 "Slow Down"). `urlVisualizar`/`urlDownload` já vêm
 * preenchidas para TODOS os itens (identifier + nome de arquivo são determinísticos), então
 * regenerar este arquivo (script acima) é só virar a flag para `true` conforme o uploader
 * confirma cada item ao vivo — zero mudança de código.
 */

export type Idioma = "por" | "eng" | "spa";

export interface BibliotecaItem {
	/** slug único = identifier no Archive.org (cene-biblioteca-<id>) */
	id: string;
	titulo: string;
	/** 1-2 linhas */
	descricao: string;
	/** rótulo curto para o badge do card (ex.: "OMS/WHO", "Governo Federal (BR)") */
	fonteBadge: string;
	/** atribuição completa — obrigatória, sempre visível no card */
	fonte: string;
	/** tamanho aproximado do arquivo (ex: "5.6 MB") */
	tamanho?: string;
	idioma?: Idioma;
	/** archive.org/details/<id> — página com viewer de PDF embutido do próprio Archive.org (sem embed no nosso site) */
	urlVisualizar?: string;
	/** archive.org/download/<id>/<arquivo> — link direto do PDF */
	urlDownload?: string;
	/**
	 * Upload no Archive.org confirmado e ao vivo. `false` = UI mostra "Em breve" e
	 * esconde os botões de Visualizar/Baixar. Atualizar após cada lote confirmado do uploader.
	 */
	disponivel: boolean;
}

export interface BibliotecaSubcategoria {
	nome: string;
	itens: BibliotecaItem[];
}

export interface BibliotecaCategoria {
	categoria: string;
	subcategorias: BibliotecaSubcategoria[];
}

export const BIBLIOTECA_CATALOGO: BibliotecaCategoria[] = [
	{
		categoria: "ISSUP",
		subcategorias: [
			{
				nome: "Currículo UTC traduzido (Caminhos)",
				itens: [
					{
						id: "cene-biblioteca-utc-traduzido-parte1",
						titulo:
							"Currículo UTC traduzido (Caminhos) — Parte 1 de 5 (págs. 1-90)",
						descricao:
							"Tradução pt-BR pela Caminhos do Universal Treatment Curriculum (UTC/ISSUP-Colombo Plan) para conselheiros em dependência química — volume 1 de 5.",
						fonteBadge: "Caminhos",
						fonte:
							"Caminhos (caminhos.social) — tradução; original ISSUP/Colombo Plan",
						tamanho: "5.6 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-utc-traduzido-parte1",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-utc-traduzido-parte1/cene_utc_traduzido_parte1.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-utc-traduzido-parte2",
						titulo:
							"Currículo UTC traduzido (Caminhos) — Parte 2 de 5 (págs. 91-180)",
						descricao:
							"Tradução pt-BR pela Caminhos do Universal Treatment Curriculum (UTC/ISSUP-Colombo Plan) para conselheiros em dependência química — volume 2 de 5.",
						fonteBadge: "Caminhos",
						fonte:
							"Caminhos (caminhos.social) — tradução; original ISSUP/Colombo Plan",
						tamanho: "4.4 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-utc-traduzido-parte2",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-utc-traduzido-parte2/cene_utc_traduzido_parte2.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-utc-traduzido-parte3",
						titulo:
							"Currículo UTC traduzido (Caminhos) — Parte 3 de 5 (págs. 181-270)",
						descricao:
							"Tradução pt-BR pela Caminhos do Universal Treatment Curriculum (UTC/ISSUP-Colombo Plan) para conselheiros em dependência química — volume 3 de 5.",
						fonteBadge: "Caminhos",
						fonte:
							"Caminhos (caminhos.social) — tradução; original ISSUP/Colombo Plan",
						tamanho: "4.5 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-utc-traduzido-parte3",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-utc-traduzido-parte3/cene_utc_traduzido_parte3.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-utc-traduzido-parte4",
						titulo:
							"Currículo UTC traduzido (Caminhos) — Parte 4 de 5 (págs. 271-360)",
						descricao:
							"Tradução pt-BR pela Caminhos do Universal Treatment Curriculum (UTC/ISSUP-Colombo Plan) para conselheiros em dependência química — volume 4 de 5.",
						fonteBadge: "Caminhos",
						fonte:
							"Caminhos (caminhos.social) — tradução; original ISSUP/Colombo Plan",
						tamanho: "5.5 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-utc-traduzido-parte4",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-utc-traduzido-parte4/cene_utc_traduzido_parte4.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-utc-traduzido-parte5",
						titulo:
							"Currículo UTC traduzido (Caminhos) — Parte 5 de 5 (págs. 361-451)",
						descricao:
							"Tradução pt-BR pela Caminhos do Universal Treatment Curriculum (UTC/ISSUP-Colombo Plan) para conselheiros em dependência química — volume 5 de 5.",
						fonteBadge: "Caminhos",
						fonte:
							"Caminhos (caminhos.social) — tradução; original ISSUP/Colombo Plan",
						tamanho: "3.8 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-utc-traduzido-parte5",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-utc-traduzido-parte5/cene_utc_traduzido_parte5.pdf",
						disponivel: true,
					},
				],
			},
			{
				nome: "Currículo UTC original (EN/ES)",
				itens: [
					{
						id: "cene-biblioteca-utc1-participant-2020-en",
						titulo:
							"UTC 1 — Physiology and Pharmacology for Addiction Professionals (Participant, 2020, EN)",
						descricao:
							"Volume 1 do Universal Treatment Curriculum (ISSUP/Colombo Plan): fisiologia e farmacologia para profissionais da adição.",
						fonteBadge: "ISSUP / Colombo Plan",
						fonte: "ISSUP / Colombo Plan",
						tamanho: "9.5 MB",
						idioma: "eng",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-utc1-participant-2020-en",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-utc1-participant-2020-en/UTC1_Participant_2020_ISSUP.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-utc1-sp-es",
						titulo: "UTC 1 — Fisiología y farmacología (Participante, ES)",
						descricao:
							"Volume 1 do Universal Treatment Curriculum (ISSUP/Colombo Plan) em espanhol.",
						fonteBadge: "ISSUP / Colombo Plan",
						fonte: "ISSUP / Colombo Plan",
						tamanho: "8.8 MB",
						idioma: "spa",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-utc1-sp-es",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-utc1-sp-es/UTC1_Sp_PM_Web.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-utc2-sp-es",
						titulo:
							"UTC 2 — Tratamiento para trastornos por uso de sustancias (Participante, ES)",
						descricao:
							"Volume 2 do Universal Treatment Curriculum (ISSUP/Colombo Plan) em espanhol.",
						fonteBadge: "ISSUP / Colombo Plan",
						fonte: "ISSUP / Colombo Plan",
						tamanho: "11.1 MB",
						idioma: "spa",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-utc2-sp-es",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-utc2-sp-es/UTC2_Sp_PM_Web.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-utc3-sp-es",
						titulo: "UTC 3 — Trastornos concurrentes (Participante, ES)",
						descricao:
							"Volume 3 do Universal Treatment Curriculum (ISSUP/Colombo Plan) em espanhol.",
						fonteBadge: "ISSUP / Colombo Plan",
						fonte: "ISSUP / Colombo Plan",
						tamanho: "9.8 MB",
						idioma: "spa",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-utc3-sp-es",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-utc3-sp-es/UTC3_Sp_PM_Web.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-utc4-participant-2020-en",
						titulo:
							"UTC 4 — Basic Counseling Skills for Addiction Professionals (Participant, 2020, EN)",
						descricao:
							"Volume 4 do Universal Treatment Curriculum (ISSUP/Colombo Plan): habilidades básicas de aconselhamento.",
						fonteBadge: "ISSUP / Colombo Plan",
						fonte: "ISSUP / Colombo Plan",
						tamanho: "8.1 MB",
						idioma: "eng",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-utc4-participant-2020-en",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-utc4-participant-2020-en/UTC4_Participant_2020_ISSUP.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-utc5-participant-2020-en",
						titulo:
							"UTC 5 — Intake, Screening, Assessment, Treatment Planning and Documentation (Participant, 2020, EN)",
						descricao:
							"Volume 5 do Universal Treatment Curriculum (ISSUP/Colombo Plan): triagem, avaliação, plano de tratamento e documentação.",
						fonteBadge: "ISSUP / Colombo Plan",
						fonte: "ISSUP / Colombo Plan",
						tamanho: "22.6 MB",
						idioma: "eng",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-utc5-participant-2020-en",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-utc5-participant-2020-en/UTC5_Participant_2020_ISSUP.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-utc6-participant-2020-en",
						titulo:
							"UTC 6 — Case Management for Addiction Professionals (Participant, 2020, EN)",
						descricao:
							"Volume 6 do Universal Treatment Curriculum (ISSUP/Colombo Plan): gestão de casos.",
						fonteBadge: "ISSUP / Colombo Plan",
						fonte: "ISSUP / Colombo Plan",
						tamanho: "6.1 MB",
						idioma: "eng",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-utc6-participant-2020-en",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-utc6-participant-2020-en/UTC6_Participant_2020_ISSUP.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-utc7-participant-2020-en",
						titulo:
							"UTC 7 — Crisis Intervention for Addiction Professionals (Participant, 2020, EN)",
						descricao:
							"Volume 7 do Universal Treatment Curriculum (ISSUP/Colombo Plan): intervenção em crise.",
						fonteBadge: "ISSUP / Colombo Plan",
						fonte: "ISSUP / Colombo Plan",
						tamanho: "3.9 MB",
						idioma: "eng",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-utc7-participant-2020-en",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-utc7-participant-2020-en/UTC7_Participant_2020_ISSUP.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-utc8-participant-2020-en",
						titulo:
							"UTC 8 — Ethics for Addiction Professionals (Participant, 2020, EN)",
						descricao:
							"Volume 8 do Universal Treatment Curriculum (ISSUP/Colombo Plan): ética profissional.",
						fonteBadge: "ISSUP / Colombo Plan",
						fonte: "ISSUP / Colombo Plan",
						tamanho: "4.6 MB",
						idioma: "eng",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-utc8-participant-2020-en",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-utc8-participant-2020-en/UTC8_Participant_2020_ISSUP.pdf",
						disponivel: true,
					},
				],
			},
		],
	},
	{
		categoria: "Diretrizes Clínicas",
		subcategorias: [
			{
				nome: "OMS — referência técnica",
				itens: [
					{
						id: "cene-biblioteca-oms-glossario-alcool-drogas-2004",
						titulo: "OMS — Glossário de Álcool e Drogas (2004)",
						descricao:
							"Glossário oficial da Organização Mundial da Saúde com a terminologia de álcool e outras drogas, em português.",
						fonteBadge: "OMS/WHO",
						fonte: "Organização Mundial da Saúde (OMS/WHO)",
						tamanho: "6.8 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-oms-glossario-alcool-drogas-2004",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-oms-glossario-alcool-drogas-2004/OMS_Glossario_Alcool_Drogas_2004.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-oms-neurociencias-2004",
						titulo:
							"OMS — Neurociências: consumo e dependência de substâncias psicoativas (2004)",
						descricao:
							"Resumo em português do relatório da OMS sobre as bases neurocientíficas do consumo e da dependência de substâncias.",
						fonteBadge: "OMS/WHO",
						fonte: "Organização Mundial da Saúde (OMS/WHO)",
						tamanho: "0.4 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-oms-neurociencias-2004",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-oms-neurociencias-2004/OMS_Neurociencias_2004.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-oms-epidemiologia-basica",
						titulo: "Epidemiologia Básica (OMS/OPAS)",
						descricao:
							"Livro-texto introdutório de epidemiologia publicado pela OMS, edição em português.",
						fonteBadge: "OMS/WHO",
						fonte: "Organização Mundial da Saúde (OMS/WHO) / OPAS",
						tamanho: "2.8 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-oms-epidemiologia-basica",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-oms-epidemiologia-basica/OMS_Epidemiologia_Basica.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-who-alcohol-developing-societies-summ",
						titulo: "WHO — Alcohol in Developing Societies (Summary)",
						descricao:
							"Sumário do relatório da OMS sobre padrões e impactos do consumo de álcool em sociedades em desenvolvimento.",
						fonteBadge: "OMS/WHO",
						fonte: "World Health Organization (WHO)",
						tamanho: "0.2 MB",
						idioma: "eng",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-who-alcohol-developing-societies-summ",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-who-alcohol-developing-societies-summ/WHO_Alcohol_Developing_Societies_Summary.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-who-amphetamines-review-2001",
						titulo: "WHO — Systematic Review on Amphetamines Treatment (2001)",
						descricao:
							"Revisão sistemática da OMS sobre tratamento de transtornos por uso de anfetaminas.",
						fonteBadge: "OMS/WHO",
						fonte: "World Health Organization (WHO)",
						tamanho: "0.2 MB",
						idioma: "eng",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-who-amphetamines-review-2001",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-who-amphetamines-review-2001/WHO_Amphetamines_Treatment_Review_2001.pdf",
						disponivel: true,
					},
				],
			},
			{
				nome: "Projeto Diretrizes AMB/CFM (fontes das capacitações)",
				itens: [
					{
						id: "cene-biblioteca-amb-abordagem-geral-usuario",
						titulo: "Abordagem Geral do Usuário (Projeto Diretrizes)",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre a abordagem geral do usuário de álcool e outras drogas.",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "0.4 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-abordagem-geral-usuario",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-abordagem-geral-usuario/AMB_Abordagem_Geral_Usuario.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-anorexia-diagnostico-prognostico",
						titulo: "Anorexia Nervosa: Diagnóstico e Prognóstico",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre diagnóstico e prognóstico da anorexia nervosa.",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "0.5 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-anorexia-diagnostico-prognostico",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-anorexia-diagnostico-prognostico/AMB_Anorexia_Diagnostico_Prognostico.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-depressao-unipolar-tratamento-nao-farmacologico",
						titulo: "Depressão Unipolar: Tratamento Não-Farmacológico",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre o tratamento não-farmacológico da depressão unipolar.",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "0.4 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-depressao-unipolar-tratamento-nao-farmacologico",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-depressao-unipolar-tratamento-nao-farmacologico/AMB_Depressao_Unipolar_Tratamento_Nao_Farmacologico.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-depressao-unipolar-tratamento",
						titulo: "Depressão Unipolar: Tratamento (Farmacológico)",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre o tratamento farmacológico da depressão unipolar.",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "1.2 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-depressao-unipolar-tratamento",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-depressao-unipolar-tratamento/AMB_Depressao_Unipolar_Tratamento.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-depressao-unipolar-diagnostico",
						titulo: "Depressão Unipolar: Diagnóstico",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre o diagnóstico da depressão unipolar.",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "1.6 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-depressao-unipolar-diagnostico",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-depressao-unipolar-diagnostico/AMB_Depressao_Unipolar_Diagnostico.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-alzheimer-diagnostico",
						titulo: "Doença de Alzheimer: Diagnóstico",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre o diagnóstico da doença de Alzheimer.",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "1.9 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-alzheimer-diagnostico",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-alzheimer-diagnostico/AMB_Alzheimer_Diagnostico.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-drogas-cognicao-motoristas",
						titulo:
							"Efeito do Uso de Drogas sobre Comportamento e Cognição de Motoristas",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre o efeito do uso de drogas no comportamento e na cognição de motoristas.",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "0.3 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-drogas-cognicao-motoristas",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-drogas-cognicao-motoristas/AMB_Drogas_Cognicao_Motoristas.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-obesidade-tratamento-farmacologico",
						titulo: "Obesidade e Sobrepeso: Tratamento Farmacológico",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre o tratamento farmacológico da obesidade e do sobrepeso.",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "0.3 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-obesidade-tratamento-farmacologico",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-obesidade-tratamento-farmacologico/AMB_Obesidade_Tratamento_Farmacologico.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-primeiro-episodio-psicotico",
						titulo:
							"Primeiro Episódio Psicótico (PEP): Diagnóstico e Diagnóstico Diferencial",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre diagnóstico e diagnóstico diferencial do primeiro episódio psicótico.",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "0.4 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-primeiro-episodio-psicotico",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-primeiro-episodio-psicotico/AMB_Primeiro_Episodio_Psicotico.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-terapia-nutricional-transtornos-alimentares",
						titulo:
							"Terapia Nutricional no Paciente com Transtornos Alimentares",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre terapia nutricional em transtornos alimentares.",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "0.3 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-terapia-nutricional-transtornos-alimentares",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-terapia-nutricional-transtornos-alimentares/AMB_Terapia_Nutricional_Transtornos_Alimentares.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-ansiedade-social-diagnostico-diferencial",
						titulo: "Transtorno da Ansiedade Social: Diagnóstico Diferencial",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre diagnóstico diferencial do transtorno da ansiedade social.",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "0.3 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-ansiedade-social-diagnostico-diferencial",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-ansiedade-social-diagnostico-diferencial/AMB_Ansiedade_Social_Diagnostico_Diferencial.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-ansiedade-social-tratamento",
						titulo: "Transtorno da Ansiedade Social: Tratamento",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre o tratamento do transtorno da ansiedade social.",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "0.3 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-ansiedade-social-tratamento",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-ansiedade-social-tratamento/AMB_Ansiedade_Social_Tratamento.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-panico-diagnostico",
						titulo: "Transtorno do Pânico: Diagnóstico",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre o diagnóstico do transtorno do pânico.",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "0.5 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-panico-diagnostico",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-panico-diagnostico/AMB_Panico_Diagnostico.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-toc-diagnostico",
						titulo: "TOC: Diagnóstico",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre o diagnóstico do transtorno obsessivo-compulsivo (TOC).",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "2.1 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-toc-diagnostico",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-toc-diagnostico/AMB_TOC_Diagnostico.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-toc-diagnostico-diferencial",
						titulo: "TOC: Diagnóstico Diferencial",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre o diagnóstico diferencial do transtorno obsessivo-compulsivo (TOC).",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "1.6 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-toc-diagnostico-diferencial",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-toc-diagnostico-diferencial/AMB_TOC_Diagnostico_Diferencial.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-amb-toc-tratamento",
						titulo: "TOC: Tratamento",
						descricao:
							"Diretriz do Projeto Diretrizes AMB/CFM sobre o tratamento do transtorno obsessivo-compulsivo (TOC).",
						fonteBadge: "AMB/CFM",
						fonte:
							"Associação Médica Brasileira (AMB) / Conselho Federal de Medicina (CFM) — Projeto Diretrizes",
						tamanho: "1.9 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-amb-toc-tratamento",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-amb-toc-tratamento/AMB_TOC_Tratamento.pdf",
						disponivel: true,
					},
				],
			},
		],
	},
	{
		categoria: "Dependência Química",
		subcategorias: [
			{
				nome: "Prevenção (UNODC)",
				itens: [
					{
						id: "cene-biblioteca-unodc-normas-prevencao-pt",
						titulo:
							"UNODC — Normas Internacionais sobre a Prevenção do Uso de Drogas (pt)",
						descricao:
							"Padrões internacionais do Escritório das Nações Unidas sobre Drogas e Crime para programas de prevenção baseados em evidência.",
						fonteBadge: "UNODC",
						fonte: "UNODC — Escritório das Nações Unidas sobre Drogas e Crime",
						tamanho: "4.0 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-unodc-normas-prevencao-pt",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-unodc-normas-prevencao-pt/UNODC_Normas_Internacionais_Prevencao_pt.pdf",
						disponivel: true,
					},
				],
			},
			{
				nome: "Panorama e dados (LENAD)",
				itens: [
					{
						id: "cene-biblioteca-lenad2-relatorio-2014",
						titulo: "LENAD II — Relatório (INPAD/UNIFESP, 2014)",
						descricao:
							"Relatório do II Levantamento Nacional de Álcool e Drogas, INPAD/UNIAD/UNIFESP com financiamento SENAD.",
						fonteBadge: "INPAD/UNIFESP",
						fonte: "INPAD / UNIAD / UNIFESP — financiamento SENAD",
						tamanho: "3.9 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-lenad2-relatorio-2014",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-lenad2-relatorio-2014/LENAD_II_Relatorio_2014.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-lenad-alcool-resultados-preliminares",
						titulo: "LENAD — Álcool: resultados preliminares (INPAD/UNIFESP)",
						descricao:
							"Resultados preliminares do consumo de álcool no Brasil segundo o Levantamento Nacional de Álcool e Drogas.",
						fonteBadge: "INPAD/UNIFESP",
						fonte: "INPAD / UNIAD / UNIFESP — financiamento SENAD",
						tamanho: "11.7 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-lenad-alcool-resultados-preliminares",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-lenad-alcool-resultados-preliminares/LENAD_Alcool_Resultados_Preliminares.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-lenad-maconha",
						titulo: "LENAD — Maconha (INPAD/UNIFESP)",
						descricao:
							"Caderno do Levantamento Nacional de Álcool e Drogas sobre uso de maconha no Brasil.",
						fonteBadge: "INPAD/UNIFESP",
						fonte: "INPAD / UNIAD / UNIFESP — financiamento SENAD",
						tamanho: "1.3 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-lenad-maconha",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-lenad-maconha/LENAD_Maconha.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-lenad-press-release-alcool",
						titulo: "LENAD — Press release: álcool (INPAD/UNIFESP)",
						descricao:
							"Press release oficial do LENAD com os principais resultados sobre consumo de álcool no Brasil.",
						fonteBadge: "INPAD/UNIFESP",
						fonte: "INPAD / UNIAD / UNIFESP — financiamento SENAD",
						tamanho: "4.2 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-lenad-press-release-alcool",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-lenad-press-release-alcool/LENAD_PressRelease_Alcool.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-lenad3-caderno-tabaco",
						titulo: "Caderno LENAD III — Tabaco (definições)",
						descricao:
							"Caderno do III Levantamento Nacional de Álcool e Drogas com as definições metodológicas sobre uso de tabaco.",
						fonteBadge: "INPAD/UNIFESP",
						fonte: "INPAD / UNIAD / UNIFESP — financiamento SENAD",
						tamanho: "21.8 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-lenad3-caderno-tabaco",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-lenad3-caderno-tabaco/LENAD_III_Caderno_Tabaco_Defs.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-lenad-caderno-metodologico",
						titulo: "Caderno Metodológico LENAD",
						descricao:
							"Caderno com a metodologia do Levantamento Nacional de Álcool e Drogas (LENAD).",
						fonteBadge: "INPAD/UNIFESP",
						fonte: "INPAD / UNIAD / UNIFESP — financiamento SENAD",
						tamanho: "20.3 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-lenad-caderno-metodologico",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-lenad-caderno-metodologico/LENAD_Caderno_Metodologico.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-lenad3-questionario-completo",
						titulo: "LENAD III — Questionário completo (final)",
						descricao:
							"Instrumento de coleta completo (versão final) utilizado no III Levantamento Nacional de Álcool e Drogas.",
						fonteBadge: "INPAD/UNIFESP",
						fonte: "INPAD / UNIAD / UNIFESP — financiamento SENAD",
						tamanho: "2.2 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-lenad3-questionario-completo",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-lenad3-questionario-completo/LENAD_III_Questionario_Completo_Final.pdf",
						disponivel: true,
					},
				],
			},
		],
	},
	{
		categoria: "Legislação e Normas",
		subcategorias: [
			{
				nome: "Leis e decretos",
				itens: [
					{
						id: "cene-biblioteca-lei-11343-2006-sisnad-consolidado",
						titulo:
							"Lei 11.343/2006 (SISNAD) — texto consolidado com políticas sobre drogas",
						descricao:
							"Consolidação da Lei de Drogas e das políticas do Sistema Nacional de Políticas Públicas sobre Drogas (SISNAD).",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.8 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-lei-11343-2006-sisnad-consolidado",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-lei-11343-2006-sisnad-consolidado/Lei_11343_2006_SISNAD_consolidado.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-lei-13840-2019",
						titulo:
							"Lei 13.840/2019 — alterações na Lei de Drogas e acolhimento em comunidades terapêuticas",
						descricao:
							"Lei que altera o SISNAD e disciplina tratamento, acolhimento e comunidades terapêuticas.",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.5 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-lei-13840-2019",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-lei-13840-2019/Lei_13840_2019.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-lei-12101-2009-cebas",
						titulo:
							"Lei 12.101/2009 — certificação de entidades beneficentes (CEBAS)",
						descricao:
							"Lei da certificação das entidades beneficentes de assistência social, relevante para comunidades terapêuticas.",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.1 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-lei-12101-2009-cebas",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-lei-12101-2009-cebas/Lei_12101_2009_CEBAS.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-decreto-7237-2010",
						titulo:
							"Decreto 7.237/2010 — regulamenta a certificação de entidades beneficentes",
						descricao: "Decreto que regulamenta a Lei 12.101/2009 (CEBAS).",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.4 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-decreto-7237-2010",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-decreto-7237-2010/Decreto_7237_2010.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-decreto-7300-2010",
						titulo: "Decreto 7.300/2010",
						descricao:
							"Decreto federal correlato à política sobre drogas e ao Plano Integrado de Enfrentamento ao Crack.",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.4 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-decreto-7300-2010",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-decreto-7300-2010/Decreto_7300_2010.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-decreto-9761-2019-pnad",
						titulo:
							"Decreto 9.761/2019 — Política Nacional sobre Drogas (PNAD)",
						descricao:
							"Decreto que aprova a Política Nacional sobre Drogas vigente.",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.2 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-decreto-9761-2019-pnad",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-decreto-9761-2019-pnad/Decreto_9761_2019_PNAD.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-politica-nacional-drogas-2005",
						titulo: "Política Nacional sobre Drogas (2005)",
						descricao:
							"Texto da Política Nacional sobre Drogas aprovada pelo CONAD em 2005.",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.0 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-politica-nacional-drogas-2005",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-politica-nacional-drogas-2005/Politica_Nacional_sobre_Drogas_2005.pdf",
						disponivel: true,
					},
				],
			},
			{
				nome: "Portarias e resoluções",
				itens: [
					{
						id: "cene-biblioteca-portaria-ms-3088-2011-raps",
						titulo:
							"Portaria MS 3.088/2011 — Rede de Atenção Psicossocial (RAPS)",
						descricao:
							"Portaria do Ministério da Saúde que institui a RAPS para pessoas com sofrimento mental e necessidades decorrentes do uso de drogas.",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.2 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-portaria-ms-3088-2011-raps",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-portaria-ms-3088-2011-raps/Portaria_MS_3088_2011_RAPS.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-portaria-conad-3-2015-ungass",
						titulo: "Portaria CONAD 3/2015 (UNGASS)",
						descricao:
							"Portaria do Conselho Nacional de Políticas sobre Drogas relativa à preparação brasileira para a UNGASS.",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "2.0 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-portaria-conad-3-2015-ungass",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-portaria-conad-3-2015-ungass/Portaria_CONAD_3_2015_UNGASS.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-rdc-anvisa-29-2011",
						titulo:
							"RDC ANVISA 29/2011 — requisitos para instituições de acolhimento de dependentes",
						descricao:
							"Resolução da ANVISA com requisitos sanitários para instituições que acolhem pessoas com transtornos por uso de substâncias.",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.2 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-rdc-anvisa-29-2011",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-rdc-anvisa-29-2011/RDC_ANVISA_29_2011.pdf",
						disponivel: true,
					},
				],
			},
			{
				nome: "Marcos das comunidades terapêuticas",
				itens: [
					{
						id: "cene-biblioteca-portaria-1-2019-sisct",
						titulo:
							"Portaria 1/2019 — Sistema Nacional de Comunidades Terapêuticas (SISCT)",
						descricao: "Portaria que institui o cadastro e as regras do SISCT.",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.2 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-portaria-1-2019-sisct",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-portaria-1-2019-sisct/Portaria_1_2019_SISCT.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-portaria-562-2019-fiscalizacao-cts",
						titulo:
							"Portaria 562/2019 — fiscalização de comunidades terapêuticas",
						descricao:
							"Portaria federal sobre fiscalização de comunidades terapêuticas.",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.1 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-portaria-562-2019-fiscalizacao-cts",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-portaria-562-2019-fiscalizacao-cts/Portaria_562_2019_Fiscalizacao_CTs.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-portaria-564-2019-certificacao-cursos",
						titulo: "Portaria 564/2019 — certificação de cursos para CTs",
						descricao:
							"Portaria federal sobre certificação de cursos de capacitação ligados às comunidades terapêuticas.",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.1 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-portaria-564-2019-certificacao-cursos",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-portaria-564-2019-certificacao-cursos/Portaria_564_2019_Certificacao_Cursos.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-anvisa-perguntas-respostas-cts-2021",
						titulo:
							"Anvisa — Perguntas e Respostas: Comunidades Terapêuticas (2021)",
						descricao:
							"Guia oficial da Anvisa em formato perguntas e respostas sobre a aplicação da RDC 29/2011 — referência prática para gestores e responsáveis técnicos de CT. (Curadoria web Caminhos 2026-07-20.)",
						fonteBadge: "Agência Nacional de Vigilância Sanitária (Anvisa)",
						fonte: "Agência Nacional de Vigilância Sanitária (Anvisa)",
						tamanho: "0.2 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-anvisa-perguntas-respostas-cts-2021",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-anvisa-perguntas-respostas-cts-2021/Anvisa_Perguntas_Respostas_CTs_2021.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-rdc-anvisa-101-2001",
						titulo:
							"RDC ANVISA 101/2001 — regulamento das comunidades terapêuticas",
						descricao:
							"Resolução da ANVISA com o regulamento técnico original para funcionamento de comunidades terapêuticas.",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.4 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-rdc-anvisa-101-2001",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-rdc-anvisa-101-2001/RDC_ANVISA_101_2001.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-resolucao-conad-1-2015-cts",
						titulo:
							"Resolução CONAD 1/2015 — regulamentação das comunidades terapêuticas no SISNAD",
						descricao:
							"Resolução do CONAD que regulamenta as comunidades terapêuticas no âmbito do SISNAD.",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.4 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-resolucao-conad-1-2015-cts",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-resolucao-conad-1-2015-cts/Resolucao_CONAD_1_2015_CTs.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-resolucao-conad-3-2020-adolescentes",
						titulo:
							"Resolução CONAD 3/2020 — acolhimento de adolescentes [SUSPENSA]",
						descricao:
							"⚠️ NORMA SEM VIGÊNCIA PRÁTICA: declarada ilegal pela Justiça Federal (12ª Vara/PE) e superada pela Resolução Conanda de 2024, que veda acolhimento de crianças e adolescentes em CTs. Mantida apenas como registro histórico.",
						fonteBadge: "Governo Federal (BR)",
						fonte: "Diario Oficial da Uniao / Governo Federal (Brasil)",
						tamanho: "0.2 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-resolucao-conad-3-2020-adolescentes",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-resolucao-conad-3-2020-adolescentes/Resolucao_CONAD_3_2020_Adolescentes.pdf",
						disponivel: true,
					},
				],
			},
		],
	},
	{
		categoria: "Rede de Atenção e Redução de Danos",
		subcategorias: [
			{
				nome: "CAPS/RAPS",
				itens: [
					{
						id: "cene-biblioteca-ms-manual-ambientes-caps-ua-2013",
						titulo:
							"Ministério da Saúde — Manual de Estrutura Física dos CAPS e Unidades de Acolhimento (2013)",
						descricao:
							"Orientações do MS para projetos de construção e reforma de CAPS e UAs como lugares da atenção psicossocial.",
						fonteBadge: "Ministério da Saúde",
						fonte: "Ministério da Saúde (Brasil)",
						tamanho: "0.5 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-ms-manual-ambientes-caps-ua-2013",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-ms-manual-ambientes-caps-ua-2013/MS_Manual_Ambientes_CAPS_UA_2013.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-ms-politica-atencao-alcool-drogas-2003",
						titulo:
							"Ministério da Saúde — Política de Atenção Integral a Usuários de Álcool e outras Drogas (2003)",
						descricao:
							"Documento-base da política do MS para atenção integral a usuários de álcool e outras drogas.",
						fonteBadge: "Ministério da Saúde",
						fonte: "Ministério da Saúde (Brasil)",
						tamanho: "0.3 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-ms-politica-atencao-alcool-drogas-2003",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-ms-politica-atencao-alcool-drogas-2003/MS_Politica_Atencao_Alcool_Drogas_2003.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-senapred-cartilha-covid",
						titulo:
							"SENAPRED — Cartilha COVID-19 para comunidades terapêuticas",
						descricao:
							"Cartilha da Secretaria Nacional de Cuidados e Prevenção às Drogas com orientações sobre COVID-19 no acolhimento.",
						fonteBadge: "SENAPRED",
						fonte: "SENAPRED / Ministério da Cidadania (Brasil)",
						tamanho: "0.4 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-senapred-cartilha-covid",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-senapred-cartilha-covid/SENAPRED_Cartilha_COVID.pdf",
						disponivel: true,
					},
				],
			},
			{
				nome: "Panorama e dados",
				itens: [
					{
						id: "cene-biblioteca-fiocruz-estimativa-usuarios-crack",
						titulo:
							"Fiocruz — Estimativa do número de usuários de crack nas capitais do país",
						descricao:
							"Pesquisa da Fiocruz que estimou o número de usuários de crack e/ou similares nas capitais brasileiras.",
						fonteBadge: "Fiocruz",
						fonte: "Fundação Oswaldo Cruz (Fiocruz)",
						tamanho: "0.5 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-fiocruz-estimativa-usuarios-crack",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-fiocruz-estimativa-usuarios-crack/Fiocruz_Estimativa_Usuarios_Crack.pdf",
						disponivel: true,
					},
				],
			},
			{
				nome: "Família e suporte mútuo",
				itens: [
					{
						id: "cene-biblioteca-ufrj-ms-cartilha-grupos-familias",
						titulo:
							"Cartilha — Grupos de ajuda e suporte mútuo para famílias (UFRJ/Ministério da Saúde)",
						descricao:
							"Cartilha da Escola de Serviço Social da UFRJ com apoio do Ministério da Saúde sobre grupos de suporte mútuo para famílias.",
						fonteBadge: "Ministério da Saúde",
						fonte: "UFRJ / Ministério da Saúde (Brasil)",
						tamanho: "2.5 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-ufrj-ms-cartilha-grupos-familias",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-ufrj-ms-cartilha-grupos-familias/Cartilha_Grupos_Familias_UFRJ_MS.pdf",
						disponivel: true,
					},
					{
						id: "cene-biblioteca-ufrj-ms-manual-saude-mental",
						titulo:
							"Manual de ajuda e suporte mútuo em saúde mental (UFRJ/Ministério da Saúde)",
						descricao:
							"Manual da Escola de Serviço Social da UFRJ, com apoio do Ministério da Saúde e CNPq, sobre grupos de ajuda e suporte mútuo em saúde mental.",
						fonteBadge: "Ministério da Saúde",
						fonte: "UFRJ / Ministério da Saúde (Brasil)",
						tamanho: "4.1 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-ufrj-ms-manual-saude-mental",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-ufrj-ms-manual-saude-mental/Manual_Saude_Mental_UFRJ_MS.pdf",
						disponivel: true,
					},
				],
			},
			{
				nome: "Prevenção no território",
				itens: [
					{
						id: "cene-biblioteca-senad-como-construir-projeto-intervencao",
						titulo:
							"SENAD — Como construir um projeto de intervenção (aberta.senad.gov.br)",
						descricao:
							"Módulo da SENAD com diretrizes para elaborar projetos de prevenção ao uso de drogas no território.",
						fonteBadge: "SENAD",
						fonte: "SENAD (Brasil) — aberta.senad.gov.br",
						tamanho: "2.2 MB",
						idioma: "por",
						urlVisualizar:
							"https://archive.org/details/cene-biblioteca-senad-como-construir-projeto-intervencao",
						urlDownload:
							"https://archive.org/download/cene-biblioteca-senad-como-construir-projeto-intervencao/SENAD_Como_Construir_Projeto_Intervencao.pdf",
						disponivel: true,
					},
				],
			},
		],
	},
];

/** Item achatado com contexto de categoria/subcategoria — usado por busca e contagens. */
export interface BibliotecaItemComContexto extends BibliotecaItem {
	categoria: string;
	subcategoria: string;
}

export function achatarBibliotecaCatalogo(
	catalogo: BibliotecaCategoria[] = BIBLIOTECA_CATALOGO,
): BibliotecaItemComContexto[] {
	const itens: BibliotecaItemComContexto[] = [];
	for (const cat of catalogo) {
		for (const sub of cat.subcategorias) {
			for (const item of sub.itens) {
				itens.push({
					...item,
					categoria: cat.categoria,
					subcategoria: sub.nome,
				});
			}
		}
	}
	return itens;
}

export function contarBibliotecaCatalogo(
	catalogo: BibliotecaCategoria[] = BIBLIOTECA_CATALOGO,
) {
	const itens = achatarBibliotecaCatalogo(catalogo);
	const disponiveis = itens.filter((i) => i.disponivel).length;
	return {
		total: itens.length,
		disponiveis,
		emBreve: itens.length - disponiveis,
	};
}
