# Guardrails de Conteúdo — Escola Aberta & Fábrica NotebookLM (Caminhos Brasil)

Todo conteúdo didático, roteiro, áudio, vídeo, infográfico, slide, mapa mental, flashcard ou quiz produzido para o **Caminhos Brasil** deve cumprir os **4 Guardrails Obrigatórios** abaixo antes de entrar no catálogo público.

---

## Guardrail 1 — Propriedade Intelectual Limpa
- **Proibição absoluta (Distrato CENE — Cláusula 3):** é estritamente proibido reutilizar, adaptar ou derivar conteúdo das 35 trilhas antigas do CENE (`trilhas 01–34 e 41`) cedidas ao Matheus Leite Praça.
- **Referência bibliográfica ≠ fonte de cópia:** obras de terceiros protegidas por direitos autorais (como a *Apostila Curso Rua* de Thamires Vieira Martins de Melo / SJC) podem constar apenas como **citação bibliográfica**, jamais como texto-base de reescrita no NotebookLM ou publicação literal.
- **Domínio tecnológico próprio (`destrato.md`, Cláusula 4):** componentes de UI, player multi-formato, automações e código-fonte pertencem integralmente a Daniel Arraes Reino.

## Guardrail 2 — 1 Módulo = 1 Caderno Limpo + Fontes Oficiais + Revisão Humana
- Cada módulo da formação (Módulos 1 a 8) deve ser gerado a partir de um **caderno NotebookLM dedicado e isolado** no perfil `coletivoaruatemvoz@gmail.com`.
- O caderno só pode conter:
  1. Documentos públicos oficiais verificados (Ministério da Saúde, MDS, IPEA, IBGE, OPAS/OMS, Fiocruz, UNODC, SENAD/LENAD III, legislação federal e cadernos técnicos públicos).
  2. Roteiros e diretrizes autorais do projeto Caminhos Brasil.
- É proibido usar cadernos misturados com links externos sem relação com o módulo (ex.: links genéricos de ferramentas, testes ou páginas pessoais).
- Toda peça gerada por IA passa obrigatoriamente por **revisão humana do coordenador do projeto** (e revisão clínica/técnica quando envolver conduta de saúde ou redução de danos) antes da publicação.

## Guardrail 3 — Qualidade Automatizada & Zero Marca Interna
- **Pré-voo obrigatório:** rodar `python3 scripts/fabrica_formacao/preflight_guardrails.py --sources <arquivo.json>` antes de disparar geração em lote.
- **Auditoria de mídia:** todo áudio e vídeo passa por verificação técnica via `ffprobe` (duração > 0, stream válido, codec compatível web) em `scripts/fabrica_formacao/gerar_catalogo_midias.py`.
- **Zero marcas internas:** nenhuma peça publicada pode mencionar rascunhos, fluxos de aprovação interna, notas de pipeline ou nomes de ferramentas experimentais.
- **Catálogo determinístico:** URLs de mídia só ficam ativas (`statusMidia: "disponivel"`) depois de os arquivos existirem e serem conferidos — **zero links 404**.
- **Acessibilidade:** priorizar leitura em áudio (`AudioReader`), transcrição textual no guia do módulo e preparação para legenda/LIBRAS.

## Guardrail 4 — Verdade Institucional, Dados Auditáveis & LGPD
- Nenhuma peça pode alegar chancela oficial da Prefeitura de Campinas, de ministérios ou emitir promessa de diploma reconhecido pelo MEC (trata-se de **Curso Livre Aberto**).
- Nenhuma página ou módulo pode prometer dedução fiscal sem enquadramento legal ativo, CNPJ/OSC habilitada e base documental publicada.
- Nenhuma coleta de dados ou exercício prático utiliza microdados nominais de pessoas em situação de rua; métricas analíticas (Clarity, Vercel Analytics, Sentry) são informadas com clareza em `/privacidade` e telemetrias de jogo passam por `scrubPII`.
