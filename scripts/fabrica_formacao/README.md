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
   - **Compressão automática de mídias (`otimizar_midias.py`):** após remover o selo, módulos futuros passam automaticamente por compressão focada em slides/voz (`ffmpeg -tune stillimage -r 12 -crf 30` + AAC mono `56k` no `.mp4`, podcast `.m4a` em AAC mono `48k` e slides `.pdf` recomprimidos em `q=82` quando reduz tamanho) antes da entrega. Use `--skip-optimize` apenas se precisar desativar pontualmente.
5. **Auditar codecs/duração (`ffprobe`) e gerar manifesto:**
   ```bash
   python3 scripts/fabrica_formacao/gerar_catalogo_midias.py \
     --media-dir public/formacao-midias \
     --output scripts/fabrica_formacao/midias_manifest.json
   ```
6. **Hospedagem oficial das mídias (Cloudflare R2 via `rclone`):**
   - Mídias otimizadas NÃO vão para o Git nem para `public/` na Vercel — sobem para o Cloudflare R2 via `python3 scripts/fabrica_formacao/publicar_r2.py --remote r2_caminhos:caminhos-brasil-midias`.
   - Configurar `NEXT_PUBLIC_R2_MEDIA_URL` na Vercel apontando para o domínio público do bucket R2 (o `ModuloPlayer.tsx` resolve automaticamente via `resolveFormacaoMediaUrl`).
7. Atualizar `midias` do módulo correspondente em `src/data/formacaoCatalog.ts` com `statusMidia: "disponivel"` somente após revisão aprovada.
