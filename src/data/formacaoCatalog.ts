export interface ModuloGuiaSecao {
	titulo: string;
	corpo: string;
}

export interface ModuloFonteOficial {
	titulo: string;
	orgao: string;
	url?: string;
}

export interface ModuloFlashcard {
	id: string;
	frente: string;
	verso: string;
}

export interface ModuloQuizPergunta {
	id: string;
	enunciado: string;
	alternativas: string[];
	corretaIndex: number;
	explicacao: string;
}

export interface ModuloMidias {
	statusMidia: "em_producao" | "disponivel";
	audioUrl?: string;
	videoUrl?: string;
	slidesUrl?: string;
	infograficoUrl?: string;
	mapaMentalUrl?: string;
}

export interface FormacaoModulo {
	id: string;
	numero: number;
	slug: string;
	titulo: string;
	subtitulo: string;
	cargaHorariaHoras: number;
	eixo: string;
	resumo: string;
	objetivos: string[];
	secoesGuia: ModuloGuiaSecao[];
	fontesOficiais: ModuloFonteOficial[];
	missaoJogo: {
		titulo: string;
		descricao: string;
		href: string;
		labelBotao: string;
	};
	flashcards: ModuloFlashcard[];
	quiz: ModuloQuizPergunta[];
	midias: ModuloMidias;
}

export const FORMACAO_MODULOS: FormacaoModulo[] = [
	{
		id: "mod-01",
		numero: 1,
		slug: "o-estar-na-rua",
		titulo: "O Estar na Rua — História, Território e Invisibilidade",
		subtitulo:
			"Condição social dinâmica, territorialidade e barreiras invisíveis",
		cargaHorariaHoras: 2,
		eixo: "Fundamentos Sociais",
		resumo:
			"Compreende a situação de rua como fenômeno histórico, urbano e reversível, e analisa como a arquitetura hostil e a ausência de endereço fixo produzem exclusão cotidiana.",
		objetivos: [
			"Distinguir condição transitória ou estrutural de essência ou destino individual.",
			"Identificar estratégias de sobrevivência, ocupação do território e redes solidárias nas cidades brasileiras.",
			"Reconhecer barreiras invisíveis de acesso à água, higiene, documentação e serviços públicos.",
		],
		secoesGuia: [
			{
				titulo: "1. Estar na rua não é identidade fixa",
				corpo:
					"A expressão população em situação de rua desloca o olhar de uma suposta falha moral para uma circunstância social produzida por rupturas econômicas, habitacionais e familiares. Pessoas entram, circulam por abrigos ou quartos alugados e podem sair da rua quando encontram moradia, trabalho digno e rede de apoio.",
			},
			{
				titulo: "2. Território e arquitetura hostil",
				corpo:
					"Calçadas, marquises, terminais e praças organizam onde é possível beber água, carregar o celular ou descansar. A Lei Federal nº 14.489/2022 (Lei Padre Júlio Lancellotti) proíbe o emprego de materiais e estruturas hostis em espaços livres de uso público justamente porque o desenho urbano pode impedir o descanso e invisibilizar cidadãos.",
			},
			{
				titulo: "3. Barreiras invisíveis ao básico",
				corpo:
					"Sem comprovante de residência, armário para guardar pertences ou banheiro acessível, tarefas simples — tomar banho antes de uma entrevista, manter medicação refrigerada ou guardar o RG seco na chuva — tornam-se obstáculos contínuos de agência.",
			},
		],
		fontesOficiais: [
			{
				titulo:
					"Política Nacional para a População em Situação de Rua (Decreto nº 7.053/2009)",
				orgao: "Presidência da República",
				url: "https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2009/decreto/d7053.htm",
			},
			{
				titulo: "Lei nº 14.489/2022 — Vedação à arquitetura hostil",
				orgao: "Presidência da República",
				url: "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14489.htm",
			},
			{
				titulo:
					"Orientações Técnicas: Centro de Referência Especializado para População em Situação de Rua",
				orgao: "Ministério do Desenvolvimento e Assistência Social (MDS)",
			},
		],
		missaoJogo: {
			titulo: "Vivência: Primeiro Dia e Barreiras de Território",
			descricao:
				"Jogue o início da simulação observando como chuva, horário de funcionamento e falta de guarda-volumes alteram suas escolhas.",
			href: "/jogar",
			labelBotao: "Abrir Simulação no Mapa",
		},
		flashcards: [
			{
				id: "m1-f1",
				frente: "Por que usar 'em situação de rua'?",
				verso:
					"Porque descreve uma condição social e habitacional dinâmica, evitando transformar a pobreza ou a falta de moradia em identidade permanente.",
			},
			{
				id: "m1-f2",
				frente: "O que determina a Lei 14.489/2022?",
				verso:
					"Proíbe o uso de materiais, estruturas e técnicas construtivas hostis em espaços livres de uso público voltadas a afastar pessoas em situação de rua.",
			},
			{
				id: "m1-f3",
				frente: "O que significa restrição de agência?",
				verso:
					"É a redução real do leque de escolhas causada por falta de documentos, abrigo insuficiente, horários rígidos, confiscos e estigma.",
			},
		],
		quiz: [
			{
				id: "m1-q1",
				enunciado:
					"Qual lei federal proíbe técnicas de arquitetura hostil em espaços públicos no Brasil?",
				alternativas: [
					"Lei nº 14.489/2022 (Lei Padre Júlio Lancellotti)",
					"Lei nº 8.213/1991",
					"Lei nº 10.257/2001 exclusivamente de trânsito",
				],
				corretaIndex: 0,
				explicacao:
					"Sancionada em dezembro de 2022, a Lei nº 14.489 alterou o Estatuto da Cidade para proibir técnicas construtivas hostis em espaços livres públicos.",
			},
			{
				id: "m1-q2",
				enunciado:
					"Por que a ausência de local seguro para guardar pertences afeta tanto o acesso a serviços?",
				alternativas: [
					"Não afeta, pois todos os serviços aceitam carrinhos e mochilas",
					"Porque impede deslocamentos longos, entrevistas e entradas em equipamentos que restringem volumes",
					"Apenas por questão estética urbana",
				],
				corretaIndex: 1,
				explicacao:
					"Sem guarda-volumes, a pessoa precisa escolher entre carregar ferramentas de trabalho/sobrevivência ou entrar em serviços com regras restritivas.",
			},
			{
				id: "m1-q3",
				enunciado:
					"Na abordagem educativa social, estar em situação de rua deve ser entendido como:",
				alternativas: [
					"Um traço biológico irreversível",
					"Uma condição circunstancial atravessada por fatores estruturais e de trajetória",
					"Uma escolha individual livre de pressões sociais",
				],
				corretaIndex: 1,
				explicacao:
					"A Política Nacional Pop Rua reconhece a multidimensionalidade social, econômica, habitacional e familiar da situação de rua.",
			},
		],
		midias: { statusMidia: "em_producao" },
	},
	{
		id: "mod-02",
		numero: 2,
		slug: "retrato-real-brasil",
		titulo: "O Retrato Real no Brasil — Dados Oficiais vs. Mitos",
		subtitulo: "CadÚnico, IPEA, IBGE e censos municipais auditáveis",
		cargaHorariaHoras: 2,
		eixo: "Dados & Evidências",
		resumo:
			"Confronta estereótipos comuns sobre trabalho, migração, vínculos familiares e uso de substâncias usando fontes oficiais auditáveis e metodologias censitárias.",
		objetivos: [
			"Ler indicadores nacionais (MDS/CadÚnico, IPEA) e municipais (como o Censo FEAC 2024 em Campinas) distinguindo medição oficial de estimativa.",
			"Desconstruir o mito da vadiagem e compreender os motivos reais declarados de saída para a rua.",
			"Identificar os limites de contagens noturnas pontuais e a subnotificação de mulheres e jovens.",
		],
		secoesGuia: [
			{
				titulo: "1. Por que os números divergem entre fontes",
				corpo:
					"Contagens municipais noturnas fotografam quem está visível em datas específicas; já o CadÚnico e registros contínuos de coletivos captam circulação e vulnerabilidades ao longo do ano. Tratar cada dado com sua fonte, ano e método evita distorções políticas.",
			},
			{
				titulo: "2. Trabalho informal e vínculo familiar",
				corpo:
					"Dados do IPEA e do Censo Pop Rua Campinas 2024 (FEAC — 1.557 pessoas contadas) mostram alta taxa de experiência prévia em trabalho formal (74,9% em Campinas) e trabalho informal contínuo (reciclagem, bicos), além de 71,5% apontando conflitos ou rompimentos familiares entre os motivos principais.",
			},
			{
				titulo: "3. Chave IBGE para monitoramento nacional",
				corpo:
					"No Caminhos Brasil, cada território é organizado pelo código IBGE de 7 dígitos, cruzando demografia, estabelecimentos do CNES/SUS e Organizações da Sociedade Civil do IPEA sem expor dados individuais.",
			},
		],
		fontesOficiais: [
			{
				titulo:
					"Censo da População em Situação de Rua de Campinas 2024 — Relatório Descritivo",
				orgao: "Fundação FEAC",
			},
			{
				titulo: "Observatório do Cadastro Único e Censo SUAS",
				orgao:
					"Ministério do Desenvolvimento e Assistência Social (Sagicad-MDS)",
				url: "https://github.com/Sagicad-MDS/censo-suas-2024",
			},
			{
				titulo: "Mapa das Organizações da Sociedade Civil",
				orgao: "IPEA",
				url: "https://mapaosc.ipea.gov.br/",
			},
		],
		missaoJogo: {
			titulo: "Auditoria: Contrastando Censo e Realidade",
			descricao:
				"Explore o painel de inteligência social e compare os dados oficiais do território com as barreiras registradas no simulador.",
			href: "/impacto",
			labelBotao: "Explorar Painel de Dados",
		},
		flashcards: [
			{
				id: "m2-f1",
				frente: "Qual a diferença entre dado censitário noturno e CadÚnico?",
				verso:
					"O censo noturno é uma fotografia de campo em dias definidos; o CadÚnico registra pessoas inseridas em atendimentos contínuos da assistência.",
			},
			{
				id: "m2-f2",
				frente: "O mito de que 'ninguém na rua trabalha' confere com os dados?",
				verso:
					"Não. Censos municipais e estudos do IPEA mostram ampla experiência prévia formal e grande parcela exercendo atividades informais ou reciclagem.",
			},
			{
				id: "m2-f3",
				frente:
					"Por que nunca publicar nomes ou coordenadas individuais de pessoas na rua?",
				verso:
					"Pela LGPD e pelo protocolo anti-represália: dados sociais devem orientar políticas e serviços, nunca expor pessoas vulneráveis.",
			},
		],
		quiz: [
			{
				id: "m2-q1",
				enunciado:
					"No Censo Pop Rua Campinas 2024 (FEAC), qual percentual de pessoas apontou conflitos familiares entre os motivos de entrada na rua?",
				alternativas: ["71,5%", "5%", "12%"],
				corretaIndex: 0,
				explicacao:
					"O relatório metodológico da FEAC 2024 aponta 71,5% envolvendo conflitos e rompimentos familiares.",
			},
			{
				id: "m2-q2",
				enunciado:
					"Qual identificador unifica dados municipais do IBGE, CNES/SUS e Mapa das OSCs (IPEA) no Brasil?",
				alternativas: [
					"CEP da rua principal",
					"Código IBGE do município (7 dígitos / 6 primeiros dígitos no CNES)",
					"Número de DDD telefônico",
				],
				corretaIndex: 1,
				explicacao:
					"O código IBGE padroniza a leitura dos 5.570 municípios brasileiros entre todas as bases públicas.",
			},
			{
				id: "m2-q3",
				enunciado:
					"Por que a subnotificação de mulheres nas contagens noturnas costuma ser maior?",
				alternativas: [
					"Porque mulheres não ficam em espaços públicos",
					"Muitas permanecem menos visíveis por medo de violência e receio de perder a guarda de filhos",
					"Porque o CadÚnico não aceita mulheres",
				],
				corretaIndex: 1,
				explicacao:
					"Estratégias de autoproteção e receio de intervenções sobre maternidade levam muitas mulheres a locais fora das varreduras.",
			},
		],
		midias: { statusMidia: "em_producao" },
	},
	{
		id: "mod-03",
		numero: 3,
		slug: "politicas-publicas-suas-sus",
		titulo: "Políticas Públicas na Prática (SUAS e SUS)",
		subtitulo: "Decreto 7.053/2009, ADPF 976, Centro POP e Consultório na Rua",
		cargaHorariaHoras: 2,
		eixo: "Direitos & Rede",
		resumo:
			"Mapeia as garantias constitucionais e a operação cotidiana do SUAS e do SUS, conectando Abordagem Social, Centro POP, acolhimento e Consultório na Rua.",
		objetivos: [
			"Aplicar os princípios da Política Nacional (Decreto 7.053/2009) e as determinações da ADPF 976 (STF).",
			"Diferenciar o papel do Centro POP, CRAS, CREAS, Casas de Passagem, Abrigos e Consultório na Rua.",
			"Construir encaminhamentos intersetoriais reais sem exigir comprovante de residência para atendimento.",
		],
		secoesGuia: [
			{
				titulo: "1. Marco Legal: Decreto 7.053/2009 e ADPF 976",
				corpo:
					"O Decreto nº 7.053/2009 instituiu a Política Nacional para a População em Situação de Rua com base no respeito à dignidade, intersetorialidade e não discriminação. A ADPF 976 no STF reforçou a proibição da retirada forçada de pertences, do recolhimento compulsório e da arquitetura hostil.",
			},
			{
				titulo: "2. Equipamentos do SUAS vs. SUS",
				corpo:
					"No SUAS, o Centro POP oferece atendimento especializado, guarda de pertences, higiene e encaminhamento documental; o SEAS realiza abordagem social nas ruas; as unidades de acolhimento ofertam pernoite. No SUS, o Consultório na Rua (eCR) e a Rede de Atenção Psicossocial (RAPS/CAPS) garantem cuidado sem exigência de endereço fixo (Portaria MS nº 940/2011).",
			},
			{
				titulo: "3. Como destravar atendimentos na ponta",
				corpo:
					"Conhecer endereços reais, horários, fluxos de referência de cada município e o direito legal ao atendimento sem comprovante de residência permite ao educador agir como ponte concreta entre a rua e a rede.",
			},
		],
		fontesOficiais: [
			{
				titulo: "Decreto Federal nº 7.053/2009",
				orgao: "Presidência da República",
				url: "https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2009/decreto/d7053.htm",
			},
			{
				titulo: "ADPF 976 — Direitos da População em Situação de Rua",
				orgao: "Supremo Tribunal Federal (STF)",
				url: "https://portal.stf.jus.br/",
			},
			{
				titulo:
					"Portaria MS nº 940/2011 e Manual sobre o Cuidado à Saúde junto à População em Situação de Rua",
				orgao: "Ministério da Saúde",
			},
		],
		missaoJogo: {
			titulo: "Cartografia de Direitos no Guia de Rua",
			descricao:
				"Consulte os serviços georreferenciados no Guia de Recursos e teste no jogo como horários e documentação condicionam cada acesso.",
			href: "/recursos",
			labelBotao: "Consultar Guia de Serviços",
		},
		flashcards: [
			{
				id: "m3-f1",
				frente:
					"Pode um posto do SUS negar atendimento por falta de comprovante de residência?",
				verso:
					"Não. A Portaria MS nº 940/2011 dispensa comprovante de endereço para cadastro e atendimento no SUS de pessoas em situação de rua.",
			},
			{
				id: "m3-f2",
				frente: "Qual a diferença entre Centro POP e Abrigo?",
				verso:
					"O Centro POP é equipamento diurno de referência, convivência, higiene e encaminhamento; o Abrigo/Casa de Passagem destina-se ao acolhimento institucional com pernoite.",
			},
			{
				id: "m3-f3",
				frente: "O que vedou a ADPF 976?",
				verso:
					"Vedou remoção forçada de pessoas e recolhimento compulsório de pertences pessoais ou instrumentos de trabalho por agentes públicos.",
			},
		],
		quiz: [
			{
				id: "m3-q1",
				enunciado:
					"De acordo com a regulamentação do SUS (Portaria 940/2011), qual documento é obrigatório exigir de alguém na rua antes de prestar atendimento básico de saúde?",
				alternativas: [
					"Comprovante de residência atualizado",
					"Nenhum comprovante de endereço pode barrar o atendimento no SUS",
					"Contrato de trabalho formal",
				],
				corretaIndex: 1,
				explicacao:
					"O SUS é universal e a legislação dispensa expressamente a exigência de comprovante de endereço para população em situação de rua ou nômade.",
			},
			{
				id: "m3-q2",
				enunciado:
					"Qual equipamento atua no território realizando busca ativa e atenção multiprofissional à saúde das pessoas na rua?",
				alternativas: [
					"Equipe de Consultório na Rua (eCR)",
					"Guarda Patrimonial de Edifícios",
					"Vara Empresarial",
				],
				corretaIndex: 0,
				explicacao:
					"As eCRs da Atenção Primária atuam de forma itinerante integrando enfermagem, medicina, serviço social, psicologia e agentes sociais.",
			},
			{
				id: "m3-q3",
				enunciado:
					"Quando bens essenciais e documentos são recolhidos à força numa zeladoria urbana, qual decisão do STF é violada?",
				alternativas: [
					"ADPF 976",
					"Súmula Tributária",
					"Lei da Sacola Plástica",
				],
				corretaIndex: 0,
				explicacao:
					"A ADPF 976 exige preservação de bens pessoais, respeito à dignidade e transparência prévia nas ações de zeladoria.",
			},
		],
		midias: { statusMidia: "em_producao" },
	},
	{
		id: "mod-04",
		numero: 4,
		slug: "saude-mental-e-substancias",
		titulo: "Saúde Mental, Trauma e Uso de Substâncias na Rua",
		subtitulo:
			"Contexto psicossocial, RAPS e evidências nacionais (LENAD / OPAS)",
		cargaHorariaHoras: 2,
		eixo: "Saúde Mental & RAPS",
		resumo:
			"Analisa a relação bidirecional entre trauma, sofrimento psíquico, frio/vigília forçada e uso de substâncias, destacando o papel dos CAPS e da RAPS.",
		objetivos: [
			"Diferenciar uso problemático, dependência e sofrimento psíquico severo sem estigmatização.",
			"Compreender o papel do álcool, tabaco, crack e outras substâncias em contextos de privação extrema com base em evidências (LENAD/Fiocruz/OPAS).",
			"Acionar a RAPS (CAPS II, CAPS III, CAPS AD, UBS e SAMU 192) de maneira adequada ao grau de crise.",
		],
		secoesGuia: [
			{
				titulo: "1. Causa, consequência e anestesia social",
				corpo:
					"A rua impõe alerta constante, privação de sono, frio e violência. Em muitos casos, o consumo de álcool ou outras substâncias intensifica-se após a ida para a rua para suportar a dor, permanecer acordado por segurança ou lidar com traumas anteriores.",
			},
			{
				titulo: "2. Saúde mental além do uso de substâncias",
				corpo:
					"Episódios depressivos graves, transtornos psicóticos e estresse pós-traumático frequentemente ficam sem diagnóstico ou seguimento medicamentoso contínuo. Classificar toda crise como mero 'vício' atrasa o cuidado em saúde mental e reforça o isolamento.",
			},
			{
				titulo: "3. Fluxo na RAPS",
				corpo:
					"Crises psiquiátricas agudas ou intoxicações graves demandam proteção clínica imediata (UPA/SAMU 192 e leitos em hospital geral integrados à RAPS). O acompanhamento longitudinal de porta aberta ocorre no CAPS e no CAPS AD em articulação com o Consultório na Rua.",
			},
		],
		fontesOficiais: [
			{
				titulo:
					"Rede de Atenção Psicossocial (RAPS) — Diretrizes e Portaria nº 3.088/2011",
				orgao: "Ministério da Saúde",
			},
			{
				titulo:
					"Levantamento Nacional de Álcool e Drogas (LENAD) e Pesquisa Nacional sobre Uso de Crack",
				orgao: "UNIFESP / Fiocruz",
			},
			{
				titulo:
					"Orientações Técnicas da Organização Pan-Americana da Saúde (OPAS/OMS) sobre Saúde Mental Comunitária",
				orgao: "OPAS / OMS",
			},
		],
		missaoJogo: {
			titulo: "Gerenciando Sanidade, Privação de Sono e Rede CAPS",
			descricao:
				"Observe no simulador como noites sem abrigo derrubam sanidade e saúde e localize o CAPS AD no atlas de rede.",
			href: "/jogar",
			labelBotao: "Simular Cuidado e Sanidade",
		},
		flashcards: [
			{
				id: "m4-f1",
				frente: "Por que a privação de sono na rua acelera crises psíquicas?",
				verso:
					"Dormir sob risco de violência ou confisco mantém o organismo em hipervigilância crônica, agravando desorientação, paranoia e exaustão.",
			},
			{
				id: "m4-f2",
				frente:
					"Qual serviço público coordena cuidado longitudinal em álcool e outras drogas em território?",
				verso:
					"O CAPS AD (Centro de Atenção Psicossocial Álcool e Drogas), articulado à UBS e ao Consultório na Rua dentro da RAPS.",
			},
			{
				id: "m4-f3",
				frente:
					"Qual o risco de reduzir todo sofrimento na rua à dependência química?",
				verso:
					"Ignora traumas, transtornos mentais tratáveis e violações de direitos habitacionais, levando a internações isoladas sem suporte social.",
			},
		],
		quiz: [
			{
				id: "m4-q1",
				enunciado:
					"Na rede pública (RAPS), qual dispositivo atende em porta aberta demandas contínuas relacionadas a álcool e outras drogas?",
				alternativas: [
					"CAPS AD (em articulação com Atenção Básica e eCR)",
					"Cartório de Notas",
					"Junta Comercial",
				],
				corretaIndex: 0,
				explicacao:
					"O CAPS AD atua no modelo psicossocial comunitário de base territorial, integrado à RAPS.",
			},
			{
				id: "m4-q2",
				enunciado:
					"Qual afirmação reflete melhor a relação entre uso de substâncias e situação de rua segundo estudos de saúde pública?",
				alternativas: [
					"É sempre a única causa anterior à ida para a rua",
					"Muitas vezes se intensifica após a chegada à rua devido a frio, medo, fome e ruptura de vínculos",
					"Álcool não exerce papel relevante na população adulta na rua",
				],
				corretaIndex: 1,
				explicacao:
					"Trajetórias envolvem desemprego, conflitos familiares e violência; na rua, álcool e outras substâncias frequentemente servem de estratégia imediata de enfrentamento.",
			},
			{
				id: "m4-q3",
				enunciado:
					"Em situação de risco clínico agudo (overdose, ferimento grave ou surto com risco iminente), qual deve ser a prioridade do educador social?",
				alternativas: [
					"Aplicar sermão moral antes do socorro",
					"Garantir segurança imediata e acionar urgência médica (SAMU 192 / UPA)",
					"Aguardar uma semana pelo agendamento administrativo",
				],
				corretaIndex: 1,
				explicacao:
					"A preservação da vida e a estabilização clínica vêm em primeiro lugar.",
			},
		],
		midias: { statusMidia: "em_producao" },
	},
	{
		id: "mod-05",
		numero: 5,
		slug: "reducao-de-danos-na-pratica",
		titulo: "Princípios e Prática da Redução de Danos",
		subtitulo:
			"Cuidado centrado na vida, pragmatismo e autonomia sem moralismo",
		cargaHorariaHoras: 2,
		eixo: "Redução de Danos",
		resumo:
			"Apresenta a redução de danos como estratégia ética e clínica de saúde pública voltada a diminuir riscos evitáveis sem exigir abstinência prévia como condição de vínculo.",
		objetivos: [
			"Definir redução de danos distinguindo pragmatismo em saúde pública de apologia.",
			"Aplicar medidas concretas de cuidado imediato: hidratação, alimentação, prevenção de infecções, higiene e proteção labial/respiratória.",
			"Conhecer os limites éticos do educador social (não prescrever, não julgar, encaminhar à clínica).",
		],
		secoesGuia: [
			{
				titulo: "1. Redução de danos é preservação da vida",
				corpo:
					"Reduzir danos significa reconhecer que nem todas as pessoas conseguem ou desejam interromper o uso de substâncias imediatamente, mas todas merecem acesso à água limpa, alimentação, curativos, preservativos, vacinação e acolhimento. Sem esse acesso, agravos infecciosos e desidratação matam antes que qualquer projeto de vida comece.",
			},
			{
				titulo: "2. Cuidados práticos na ponta (álcool, crack e outros)",
				corpo:
					"Para álcool, hidratar-se, não beber de estômago vazio e identificar sinais graves de abstinência (tremores intensos, confusão, convulsão — que exigem urgência hospitalar) salva vidas. Para substâncias fumadas ou inaladas, evitar compartilhamento de cachimbos ou piteiras, prevenir queimaduras labiais (que facilitam hepatites e sífilis/HIV) e beber água são práticas consolidadas em manuais do SUS.",
			},
			{
				titulo: "3. Vínculo como porta para escolhas maiores",
				corpo:
					"Quando o serviço ou educador não impõe a abstinência como pedágio para conversar, a pessoa volta, confia e decide quando quer reduzir, tratar um quadro clínico ou iniciar acompanhamento mais intensivo.",
			},
		],
		fontesOficiais: [
			{
				titulo:
					"Manual / Diretrizes de Redução de Danos no SUS (Portaria MS nº 1.028/2005)",
				orgao: "Ministério da Saúde",
			},
			{
				titulo:
					"International Standards / UTC (Universal Treatment Curriculum) — Módulos Traduzidos",
				orgao: "ISSUP / UNODC / OMS",
			},
		],
		missaoJogo: {
			titulo: "Prática no Campo: Hidratação, Fome e Cuidado de Pares",
			descricao:
				"Teste no simulador como manter hidratação, alimentação e sanidade evita quedas bruscas de saúde mesmo em dias críticos.",
			href: "/jogar",
			labelBotao: "Jogar Missão de Cuidado",
		},
		flashcards: [
			{
				id: "m5-f1",
				frente: "Redução de danos exige abstinência para começar o cuidado?",
				verso:
					"Não. A abstinência pode ser uma escolha da pessoa ao longo do processo, mas o cuidado começa onde a pessoa está, com o menor dano possível.",
			},
			{
				id: "m5-f2",
				frente:
					"Por que nunca interromper alcoolismo grave de forma abrupta sem avaliação médica?",
				verso:
					"A síndrome de abstinência alcoólica grave (delirium tremens, convulsões) pode ser fatal sem suporte clínico e hidratação.",
			},
			{
				id: "m5-f3",
				frente:
					"Por que orientar contra o compartilhamento de cachimbos ou latas quentes?",
				verso:
					"Queimaduras labiais e sangramentos aumentam a transmissão de hepatites, tuberculose e outras infecções, além de causar lesões evitáveis.",
			},
		],
		quiz: [
			{
				id: "m5-q1",
				enunciado:
					"Qual é o princípio central da redução de danos na saúde pública?",
				alternativas: [
					"Recusar atendimento até que a pessoa prove 6 meses sem usar substâncias",
					"Minimizar riscos clínicos, sociais e infecções evitáveis garantindo vínculo e dignidade em qualquer estágio",
					"Incentivar o aumento do consumo sem orientação",
				],
				corretaIndex: 1,
				explicacao:
					"A redução de danos é uma abordagem pragmática reconhecida pelo SUS e pela OMS focada em preservar vidas e autonomia.",
			},
			{
				id: "m5-q2",
				enunciado:
					"Diante de sinais de abstinência alcoólica severa (confusão mental, sudorese intensa, alucinações ou convulsão), o que o educador deve fazer?",
				alternativas: [
					"Trancar a pessoa sem assistência para 'desintoxicar'",
					"Acionar atendimento médico de urgência (SAMU 192 / UPA) imediatamente",
					"Oferecer apenas conselho verbal no dia seguinte",
				],
				corretaIndex: 1,
				explicacao:
					"Abstinência alcoólica grave é emergência médica potencialmente letal.",
			},
			{
				id: "m5-q3",
				enunciado:
					"Qual medida simples de redução de danos integra a rotina diária de campo?",
				alternativas: [
					"Disponibilizar água potável, alimentação básica, informação clara de saúde e encaminhamento para UBS/CAPS sem julgamento",
					"Apreender objetos pessoais",
					"Proibir a permanência em áreas de sombra",
				],
				corretaIndex: 0,
				explicacao:
					"Hidratação, nutrição básica, proteção de pele/lábios e acesso não punitivo à saúde compõem a base do cuidado em território.",
			},
		],
		midias: { statusMidia: "em_producao" },
	},
	{
		id: "mod-06",
		numero: 6,
		slug: "estigma-direitos-interseccionalidade",
		titulo: "Estigma, Direitos Humanos, Raça e Gênero",
		subtitulo:
			"Aporofobia, racismo estrutural, mulheres e população LGBTQIA+ na rua",
		cargaHorariaHoras: 2,
		eixo: "Direitos Humanos",
		resumo:
			"Examina como aporofobia, racismo estrutural, violência de gênero e LGBTfobia se sobrepõem nas ruas brasileiras e como o educador atua contra a desumanização.",
		objetivos: [
			"Compreender o conceito de aporofobia e sua expressão cotidiana na linguagem e na mídia.",
			"Analisar o recorte racial (maioria preta e parda na população de rua brasileira) e as violações específicas contra mulheres e pessoas trans.",
			"Registrar e encaminhar denúncias aos canais corretos (Disque 100, Defensoria Pública, Ministério Público).",
		],
		secoesGuia: [
			{
				titulo: "1. Racismo e aporofobia",
				corpo:
					"A maioria absoluta das pessoas em situação de rua no Brasil é preta ou parda (em Campinas, 67,8% segundo o Censo 2024/FEAC). O estigma que mistura aversão à pobreza (aporofobia) e racismo impacta abordagens policiais, seleções de emprego e atendimentos de balcão.",
			},
			{
				titulo: "2. Mulheres e população LGBTQIA+ na rua",
				corpo:
					"Mulheres enfrentam pobreza menstrual, violência sexual e o medo constante de perder a guarda de crianças ao buscar determinados cadastros. Pessoas LGBTQIA+, em especial mulheres trans e travestis, sofrem expulsão precoce do lar e frequentemente têm dificuldades em abrigos binários rígidos.",
			},
			{
				titulo: "3. Canais reais de proteção e denúncia",
				corpo:
					"Diante de violência institucional ou recusa ilegal de atendimento, documentar fatos (com consentimento da vítima) e acionar o Disque 100, a Defensoria Pública estadual e o Ministério Público transforma relatos individuais em exigibilidade de direitos.",
			},
		],
		fontesOficiais: [
			{
				titulo: "Disque 100 — Ouvidoria Nacional de Direitos Humanos",
				orgao: "Ministério dos Direitos Humanos e da Cidadania (MDHC)",
				url: "https://www.gov.br/mdh/pt-br/ondh",
			},
			{
				titulo:
					"Resolução CNAS / Orientações sobre acolhimento com respeito à identidade de gênero",
				orgao: "Conselho Nacional de Assistência Social / MDS",
			},
		],
		missaoJogo: {
			titulo: "Denúncia Estrutural e Mapeamento de Violações",
			descricao:
				"Analise no mapa e nos arcos narrativos como gênero, raça e violência estatal alteram o risco e os direitos acionáveis.",
			href: "/impacto/ods",
			labelBotao: "Ver Cobertura ODS e Direitos",
		},
		flashcards: [
			{
				id: "m6-f1",
				frente: "O que significa aporofobia?",
				verso:
					"Aversão, hostilidade ou rejeição sistemática às pessoas pobres e em situação de extrema vulnerabilidade.",
			},
			{
				id: "m6-f2",
				frente:
					"Qual canal nacional recebe denúncias gratuitas de violações de direitos humanos 24h?",
				verso:
					"Disque 100 (Ouvidoria Nacional de Direitos Humanos — MDHC), além da Defensoria Pública e do Ministério Público.",
			},
			{
				id: "m6-f3",
				frente:
					"Por que a pobreza menstrual é tema urgente no trabalho de rua?",
				verso:
					"Falta de absorventes, água limpa e banheiros seguros gera risco infeccioso, constrangimento e perda de dias de trabalho ou estudo.",
			},
		],
		quiz: [
			{
				id: "m6-q1",
				enunciado:
					"Ao presenciar violência institucional contra pessoa em situação de rua (com autorização dela para apoio), quais órgãos públicos de proteção devem ser acionados?",
				alternativas: [
					"Disque 100 (MDHC), Defensoria Pública e Ministério Público",
					"Somente redes sociais anônimas sem registro formal",
					"Nenhuma instituição tem atribuição sobre espaços públicos",
				],
				corretaIndex: 0,
				explicacao:
					"Disque 100, Defensoria Pública e MP são canais constitucionais gratuitos de defesa e responsabilização.",
			},
			{
				id: "m6-q2",
				enunciado:
					"Como a questão racial atravessa a população em situação de rua no Brasil?",
				alternativas: [
					"Não há disparidade racial perceptível",
					"Pessoas pretas e pardas são maioria significativa, refletindo desigualdades históricas de renda, moradia e encarceramento",
					"Apenas pessoas brancas participam de censos municipais",
				],
				corretaIndex: 1,
				explicacao:
					"Pesquisas do IPEA, CadÚnico e censos como o de Campinas (67,8%) confirmam forte sobrerrepresentação negra nas ruas.",
			},
			{
				id: "m6-q3",
				enunciado:
					"Qual postura do educador combate o estigma no cotidiano de um serviço público?",
				alternativas: [
					"Chamar a pessoa pelo nome escolhido, olhar nos olhos, garantir privacidade e exigir o mesmo trato na recepção",
					"Falar sobre a pessoa na terceira pessoa na frente dela",
					"Exigir silêncio absoluto sem direito a explicar sua demanda",
				],
				corretaIndex: 0,
				explicacao:
					"Reconhecimento nominal, escuta respeitosa e mediação firme nos balcões rompem a desumanização institucional.",
			},
		],
		midias: { statusMidia: "em_producao" },
	},
	{
		id: "mod-07",
		numero: 7,
		slug: "abordagem-vinculo-escuta",
		titulo: "Abordagem, Construção de Vínculo e Escuta Qualificada",
		subtitulo:
			"CBO 5153-05, ética do encontro, limites claros e proteção da equipe",
		cargaHorariaHoras: 2,
		eixo: "Prática de Campo",
		resumo:
			"Sistematiza técnicas práticas de aproximação não invasiva na calçada, comunicação clara, continuidade longitudinal e limites saudáveis do educador social.",
		objetivos: [
			"Realizar abordagem inicial respeitando espaço pessoal, sono e território de quem está na rua.",
			"Praticar escuta qualificada baseada em Paulo Freire: partir da realidade concreta sem promessas impossíveis.",
			"Construir combinados transparentes e cuidar da saúde emocional de quem atua na linha de frente.",
		],
		secoesGuia: [
			{
				titulo: "1. Aproximar-se sem invadir",
				corpo:
					"A calçada ou a barraca onde alguém descansa cumpre função provisória de casa. Anunciar-se em voz calma, manter distância confortável, colocar-se na altura do olhar da pessoa (sem falar de cima para baixo como autoridade fiscalizadora) e pedir licença antes de sentar-se ou oferecer algo estabelece segurança mútua.",
			},
			{
				titulo: "2. A regra de ouro: nunca prometer o que não depende de você",
				corpo:
					"Quem vive na rua acumula promessas quebradas. Em vez de afirmar que 'vai arrumar uma vaga hoje', diga exatamente o que está ao seu alcance: 'posso checar agora os horários do Centro POP, ligar junto para confirmar vaga ou te acompanhar até a emissão do RG na terça'. Cumprir combinados pequenos constrói confiança real.",
			},
			{
				titulo: "3. Papel da CBO 5153-05 (Educador Social)",
				corpo:
					"A Classificação Brasileira de Ocupações (CBO 5153-05) reconhece o Educador Social como mediador socioeducativo que fortalece autonomia, acesso a direitos e participação comunitária, trabalhando em rede com assistentes sociais, psicólogos e equipes de saúde.",
			},
		],
		fontesOficiais: [
			{
				titulo: "CBO 5153-05 — Educador Social (Descrição Oficial)",
				orgao: "Ministério do Trabalho e Emprego (MTE)",
			},
			{
				titulo:
					"Caderno de Orientações: Serviço Especializado em Abordagem Social (SEAS)",
				orgao: "MDS — Secretaria Nacional de Assistência Social",
			},
		],
		missaoJogo: {
			titulo: "Prática: Decisões sob Tempo Curto e Vínculo de Confiança",
			descricao:
				"Explore os dilemas de vínculo comunitário no Serious Game observando como a confiança muda os caminhos disponíveis.",
			href: "/jogar",
			labelBotao: "Praticar Escolhas de Vínculo",
		},
		flashcards: [
			{
				id: "m7-f1",
				frente:
					"Qual o impacto de prometer uma vaga ou benefício sem garantia real?",
				verso:
					"Destrói a confiança construída e afasta a pessoa do restante da rede socioassistencial.",
			},
			{
				id: "m7-f2",
				frente: "O que significa escuta qualificada?",
				verso:
					"Escutar sem interromper para julgar, identificando a prioridade expressa pela própria pessoa antes de impor um roteiro pronto.",
			},
			{
				id: "m7-f3",
				frente: "Como se posicionar fisicamente numa abordagem respeitosa?",
				verso:
					"De forma visível e frontal sem surpreender quem dorme, em distância confortável e buscando nivelar a altura do olhar.",
			},
		],
		quiz: [
			{
				id: "m7-q1",
				enunciado:
					"Ao abordar alguém sentado ou deitado na calçada, qual conduta favorece segurança e respeito?",
				alternativas: [
					"Chegar por trás mexendo na mochila para acordar rápido",
					"Anunciar-se calmamente em campo visível, pedir licença e nivelar a postura evitando postura intimidadora",
					"Gravar vídeo imediato com celular para redes sociais",
				],
				corretaIndex: 1,
				explicacao:
					"Respeitar privacidade, imagem e integridade física é requisito básico da abordagem ética.",
			},
			{
				id: "m7-q2",
				enunciado:
					"Quando o educador não tem certeza se haverá vaga de acolhimento naquele turno, a postura correta é:",
				alternativas: [
					"Prometer a vaga mesmo assim para convencer a pessoa a caminhar até lá",
					"Ser transparente sobre o que sabe e ligar ou acompanhar dentro de possibilidades verificadas",
					"Culpar a pessoa se o abrigo estiver lotado",
				],
				corretaIndex: 1,
				explicacao:
					"Transparência protege o vínculo mesmo quando a estrutura pública falha ou está lotada.",
			},
			{
				id: "m7-q3",
				enunciado: "Na CBO 5153-05, o foco do Educador Social é:",
				alternativas: [
					"Substituir médicos e juízes em decisões clínicas ou judiciais",
					"Atuar como agente socioeducativo mediando vínculos, cultura, direitos e cidadania em articulação com a rede",
					"Realizar policiamento ostensivo de praças",
				],
				corretaIndex: 1,
				explicacao:
					"O educador social soma trabalho educativo territorial ao trabalho multidisciplinar do SUAS e SUS.",
			},
		],
		midias: { statusMidia: "em_producao" },
	},
	{
		id: "mod-08",
		numero: 8,
		slug: "plano-autonomia-e-jogo",
		titulo: "Plano de Autonomia, CadÚnico e Laboratório no Serious Game",
		subtitulo:
			"Documentação civil gratuita, benefícios sociais e síntese prática",
		cargaHorariaHoras: 2,
		eixo: "Autonomia & Síntese",
		resumo:
			"Reúne o roteiro concreto para reconstrução documental (2ª via gratuita de certidão/RG/CPF), inclusão no CadÚnico/Bolsa Família/BPC e o uso pedagógico do Serious Game em oficinas.",
		objetivos: [
			"Orientar a emissão gratuita de 2ª via de Certidão de Nascimento/Casamento, RG, CPF e Carteira de Trabalho Digital.",
			"Conduzir a inserção no Cadastro Único utilizando o Centro POP ou endereço de referência do equipamento.",
			"Aplicar o Serious Game Caminhos Brasil como ferramenta de discussão coletiva com equipes, estudantes e gestores.",
		],
		secoesGuia: [
			{
				titulo:
					"1. Reconstrução documental gratuita (Lei nº 13.484 e Provimentos CNJ)",
				corpo:
					"Pessoas declaradas hipossuficientes têm direito à gratuidade na emissão da segunda via da Certidão de Nascimento ou Casamento mediante requisição emitida por órgãos do SUAS (Centro POP/CRAS/CREAS) ou Defensoria Pública. Com a certidão, destrava-se CPF (gratuito via Receita Federal/Banco do Brasil/Correios conforme fluxo local), RG estadual e CTPS Digital.",
			},
			{
				titulo: "2. CadÚnico sem endereço fixo",
				corpo:
					"O Decreto nº 7.053 e os manuais do Cadastro Único permitem o cadastramento de pessoas em situação de rua usando o endereço do Centro POP ou unidade de referência do município. Esse registro abre acesso ao Bolsa Família, BPC (Benefício de Prestação Continuada para idosos 65+ ou pessoas com deficiência de baixa renda), Tarifa Social e programas habitacionais.",
			},
			{
				titulo: "3. O Serious Game como laboratório de formação",
				corpo:
					"Ao encerrar este módulo, utilize o jogo Caminhos Brasil em sessões comentadas: jogue 15 minutos, registre as barreiras que bloquearam o personagem (horário de abrigo, falta de RG, confisco, saúde mental) e compare com os serviços da sua cidade no Guia de Recursos.",
			},
		],
		fontesOficiais: [
			{
				titulo:
					"Manual do Entrevistador — Cadastro Único (Cadastramento da População em Situação de Rua)",
				orgao: "Ministério do Desenvolvimento e Assistência Social (MDS)",
			},
			{
				titulo: "Benefício de Prestação Continuada (BPC/LOAS) e Bolsa Família",
				orgao: "Governo Federal / MDS / INSS",
				url: "https://www.gov.br/mds/pt-br",
			},
		],
		missaoJogo: {
			titulo: "Missão Final: Plano de Dignidade e PDU no Simulador",
			descricao:
				"Complete uma jornada no simulador buscando documentação, CadÚnico e acompanhamento de rede e gere seu Dossiê de Cidadania.",
			href: "/jogar",
			labelBotao: "Completar Missão Final",
		},
		flashcards: [
			{
				id: "m8-f1",
				frente: "É possível se cadastrar no CadÚnico morando na rua?",
				verso:
					"Sim. O Centro POP ou unidade de assistência de referência fornece o endereço institucional necessário para o registro.",
			},
			{
				id: "m8-f2",
				frente:
					"Qual o primeiro documento costuma destravar CPF e RG gratuitos?",
				verso:
					"A 2ª via da Certidão de Nascimento ou Casamento, requisitada gratuitamente via Centro POP, CRAS ou Defensoria Pública.",
			},
			{
				id: "m8-f3",
				frente: "Como usar o Serious Game em formações de equipe?",
				verso:
					"Como caso interativo: após simular alguns dias na rua, o grupo analisa o dossiê ODS gerado e mapeia os gargalos reais do seu próprio município.",
			},
		],
		quiz: [
			{
				id: "m8-q1",
				enunciado:
					"Para realizar o Cadastro Único de alguém sem moradia fixa, o encaminhamento adequado utiliza:",
				alternativas: [
					"Conta de luz de amigo alugada informalmente",
					"O endereço institucional de referência do Centro POP ou unidade designada pelo SUAS municipal",
					"A inscrição é legalmente impossível sem escritura de imóvel",
				],
				corretaIndex: 1,
				explicacao:
					"Os manuais do CadÚnico preveem expressamente o registro pelo endereço da unidade socioassistencial de referência.",
			},
			{
				id: "m8-q2",
				enunciado:
					"Quem acompanha uma pessoa em situação de rua sem documentos para tirar 2ª via gratuita da certidão deve buscar:",
				alternativas: [
					"Encaminhamento formal de gratuidade emitido pelo Centro POP, CRAS/CREAS ou Defensoria Pública",
					"Empréstimo bancário para pagar taxas cartorárias",
					"Desistir porque segunda via nunca é gratuita",
				],
				corretaIndex: 0,
				explicacao:
					"A gratuidade para pessoas sem condições financeiras é assegurada em lei mediante declaração e encaminhamento da rede ou Defensoria.",
			},
			{
				id: "m8-q3",
				enunciado:
					"Qual documento final pode ser emitido gratuitamente ao concluir os módulos da Escola Aberta Caminhos Brasil?",
				alternativas: [
					"Diploma de graduação reconhecido pelo MEC",
					"Declaração gratuita de conclusão de Curso Livre Aberto com código verificador",
					"Registro profissional de médico ou advogado",
				],
				corretaIndex: 1,
				explicacao:
					"Trata-se de Curso Livre Aberto (Lei nº 9.394/96) voltado à educação cívica e social; a plataforma informa isso de forma transparente na própria declaração.",
			},
		],
		midias: { statusMidia: "em_producao" },
	},
];

export const TOTAL_HORAS_FORMACAO = FORMACAO_MODULOS.reduce(
	(acc, modulo) => acc + modulo.cargaHorariaHoras,
	0,
);

export function getModuloBySlug(slug: string): FormacaoModulo | undefined {
	return FORMACAO_MODULOS.find((modulo) => modulo.slug === slug);
}
