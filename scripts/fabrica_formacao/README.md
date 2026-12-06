# Fábrica NotebookLM — Escola Aberta Caminhos Brasil

Fluxo oficial para gerar peças multimídia (podcast, vídeo, slides, infográfico e mapa mental) **com 100% de IP limpa e fontes oficiais**, usando a conta Pro autenticada `--profile saidaepicurista` (`saidaepicurista@gmail.com`) no `~/venvs/content/bin/notebooklm` (mantendo `--profile default` / `coletivoaruatemvoz@gmail.com` apenas para consulta/referência dos cadernos de pesquisa).

## Passo a passo por módulo (Piloto: Módulo 1)

1. **Criar um caderno limpo (regra 1 módulo = 1 caderno):**
   ```bash
   ~/venvs/content/bin/notebooklm --profile saidaepicurista create "Caminhos Brasil - Modulo 01 - O Estar na Rua"
   ```
2. **Subir apenas fontes públicas oficiais + roteiro autoral:**
   - Decreto nº 7.053/2009, Lei nº 14.489/2022, cartilhas MDS/MS/OPAS/IPEA/FEAC 2024.
   - **Proibido:** qualquer arquivo das 35 trilhas antigas do CENE (Matheus) ou texto integral da *Apostila Curso Rua* (Thamires/SJC).
3. **Executar o gate obrigatório de guardrails:**
   ```bash
   ~/venvs/content/bin/notebooklm --quiet --profile saidaepicurista source list --notebook <NOTEBOOK_ID> --json > /tmp/mod01_sources.json
   python3 scripts/fabrica_formacao/preflight_guardrails.py --sources /tmp/mod01_sources.json
   ```
   *(Ou use diretamente o orquestrador: `python3 scripts/fabrica_formacao/rodar_modulo_piloto.py --profile saidaepicurista`.)*
4. **Gerar pacote do Módulo 1 (piloto) e baixar para `public/formacao-midias/o-estar-na-rua/`:**
   - Áudio/podcast, vídeo explicativo curto, slides PDF, infográfico e mapa mental.
   - Fazer **revisão humana do coordenador** (e revisão técnica em módulos de saúde/redução de danos).
   - **Regra permanente (06/12/2026 — Zero logo NotebookLM):** para todos os módulos futuros a partir do **Módulo 2**, o pipeline executa automaticamente `scripts/fabrica_formacao/remover_logo_notebooklm.py` logo após o download para remover a marca d'água/logo do NotebookLM de vídeos (`.mp4`), infográficos (`.png`) e slides (`.pdf`). O piloto **Módulo 1** (`o-estar-na-rua`) é mantido intacto com trava de proteção explícita.
5. **Auditar codecs/duração (`ffprobe`) e gerar manifesto:**
   ```bash
   python3 scripts/fabrica_formacao/gerar_catalogo_midias.py \
     --media-dir public/formacao-midias \
     --output scripts/fabrica_formacao/midias_manifest.json
   ```
6. Atualizar `midias` do módulo correspondente em `src/data/formacaoCatalog.ts` com `statusMidia: "disponivel"` somente após revisão aprovada.
