# Fábrica NotebookLM — Escola Aberta Caminhos Brasil

Fluxo oficial para gerar peças multimídia (podcast, vídeo, slides, infográfico, mapa mental, flashcards e quiz) **com 100% de IP limpa e fontes oficiais**, usando a conta Pro autenticada `--profile saidaepicurista` (`saidaepicurista@gmail.com`) no `~/venvs/content/bin/notebooklm` (mantendo `--profile default` / `coletivoaruatemvoz@gmail.com` apenas para consulta de pesquisa).

## Pacotes Prontos por Módulo (`mod01` a `mod08`)

- `mod01_o_estar_na_rua/` — Módulo 01 (Piloto gerado, preservado original sem alteração)
- `mod02_retrato_real_brasil/` — Módulo 02 (**Gerado em 06/12/2026**, sem selo NotebookLM, otimizado e entregue em `OUTPUTS_VIDEOS_CENTRAL/caminhos_brasil/mod02_retrato_real_brasil/`)
- `mod03_politicas_publicas_suas_sus/` — Módulo 03 (Manifesto + fontes oficiais validados)
- `mod04_saude_mental_e_substancias/` — Módulo 04 (Manifesto + fontes oficiais validados)
- `mod05_reducao_de_danos_na_pratica/` — Módulo 05 (Manifesto + fontes oficiais validados)
- `mod06_estigma_direitos_interseccionalidade/` — Módulo 06 (Manifesto + fontes oficiais validados)
- `mod07_abordagem_vinculo_escuta/` — Módulo 07 (Manifesto + fontes oficiais validados)
- `mod08_plano_autonomia_e_jogo/` — Módulo 08 (Manifesto + fontes oficiais validados)

## Passo a passo para qualquer módulo (`M2`–`M8`)

1. **Simular guardrails e plano antes da rede (`--dry-run`):**
   ```bash
   python3 scripts/fabrica_formacao/rodar_modulo_piloto.py \
     --manifest scripts/fabrica_formacao/mod02_retrato_real_brasil/sources_manifest.json \
     --dry-run
   ```
   - `preflight_guardrails.py` bloqueia referências às trilhas antigas do CENE (`01–34` e `41` — Matheus), *Apostila Curso Rua* (Thamires/SJC) e links off-topic, exigindo no mínimo 2 fontes oficiais reconhecidas.
2. **Criar caderno, subir fontes, gerar 7 artefatos, remover logo, otimizar e entregar:**
   ```bash
   python3 scripts/fabrica_formacao/rodar_modulo_piloto.py \
     --manifest scripts/fabrica_formacao/mod02_retrato_real_brasil/sources_manifest.json \
     --wait-download --wait-timeout 900
   ```
   - Para retomar download sem duplicar caderno: `--manifest <manifest> --download-only <NOTEBOOK_ID>`.
   - **Zero logo NotebookLM (`remover_logo_notebooklm.py`):** aplicado automaticamente para `M2–M8` em `.mp4` (`ffmpeg delogo`), `.png` (`0.892..0.998 × 0.958..0.998`) e `.pdf` (`gs 72dpi`). Módulo 1 (`o-estar-na-rua`) tem trava de proteção explícita.
   - **Compressão automática (`otimizar_midias.py`):** comprime vídeo explicativo (`12 fps`, `-tune stillimage`, `-crf 30`, AAC mono `56k`), podcast (`AAC mono 48k`) e slides PDF (`72 dpi q=82`). Use `--skip-optimize` apenas se precisar desativar pontualmente.
   - **Entrega automática:** copia `.mp4` para `~/Área de trabalho/OUTPUTS_VIDEOS_CENTRAL/caminhos_brasil/modXX_<slug>/`.
3. **Auditar codecs/duração (`ffprobe`) e manifesto:**
   ```bash
   python3 scripts/fabrica_formacao/gerar_catalogo_midias.py \
     --media-dir public/formacao-midias \
     --output scripts/fabrica_formacao/midias_manifest.json
   ```
4. **Hospedagem oficial das mídias (Cloudflare R2 via `rclone`):**
   - Mídias pesadas NÃO vão para o Git nem para a Vercel — sobem para o Cloudflare R2 via `python3 scripts/fabrica_formacao/publicar_r2.py --remote r2_caminhos:caminhos-brasil-midias`.
   - Pendência atual: liberar escopos R2 (`workers-r2.read`/`workers-r2.write`) no plugin Cloudflare ou configurar remote S3 `r2_caminhos` no `rclone`, criar o bucket `caminhos-brasil-midias` e apontar `NEXT_PUBLIC_R2_MEDIA_URL` na Vercel (`resolveFormacaoMediaUrl` já ativo em `ModuloPlayer.tsx`).
5. Somente após revisão humana do coordenador, atualizar `midias` em `src/data/formacaoCatalog.ts` com `statusMidia: "disponivel"`.
