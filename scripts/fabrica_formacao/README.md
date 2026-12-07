# Fábrica NotebookLM — Escola Aberta Caminhos Brasil

Fluxo oficial para gerar peças multimídia (podcast, vídeo, slides, infográfico, mapa mental, flashcards e quiz) **com 100% de IP limpa e fontes oficiais**, usando a conta Pro autenticada `--profile saidaepicurista` (`saidaepicurista@gmail.com`) no `~/venvs/content/bin/notebooklm` (mantendo `--profile default` / `coletivoaruatemvoz@gmail.com` apenas para consulta de pesquisa).

## Status Real dos Módulos (`mod01` a `mod08` — conferido em 06/12/2026)

- `mod01_o_estar_na_rua/` — Módulo 01 (**Piloto 7/7**, arquivos originais preservados sem alteração em `OUTPUTS_VIDEOS_CENTRAL/caminhos_brasil/mod01_o_estar_na_rua/`).
- `mod02_retrato_real_brasil/` — Módulo 02 (**7/7 completo**, sem selo NotebookLM verificado, otimizado, `video_mod02.mp4` `6,9M` entregue).
- `mod03_politicas_publicas_suas_sus/` — Módulo 03 (**7/7 completo**, vídeo `8,7M` / `509s`, sem selo verificado em vídeo e infográfico, otimizado e entregue).
- `mod04_saude_mental_e_substancias/` — Módulo 04 (**7/7 completo**, vídeo `7,8M` / `445s`, limpeza automática aplicada, otimizado e entregue).
- `mod05_reducao_de_danos_na_pratica/` — Módulo 05 (**5/7 pronto**: `podcast.m4a` `7,6M`, `infografico_mod05.png` `4,9M`, `mapa_mental`, `flashcards`, `quiz`); `video` e `slide-deck` atingiram cota diária `RATE_LIMITED` do NotebookLM (retomar no mesmo caderno `f6c83288-f94a-4bc1-8783-d5b9f595d837`).
- `mod06_estigma_direitos_interseccionalidade/` — Módulo 06 (**1/7 pronto**: `podcast.m4a` `8,3M`); 6/7 aguardando reset de cota diária no caderno `11276d41-d940-414b-8763-8ea5d193c624`.
- `mod07_abordagem_vinculo_escuta/` — Módulo 07 (**1/7 pronto**: `infografico_mod07.png` `4,7M`); 6/7 aguardando reset de cota diária no caderno `27f57cbd-d9ab-41df-8fdb-622b8e56a803`.
- `mod08_plano_autonomia_e_jogo/` — Módulo 08 (**0/7 artefatos**: caderno `2798c297-2fa5-48d9-9dc8-8e47f0cbde7a` já criado com as 3 fontes oficiais indexadas; aguardando reset diário).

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
4. **Hospedagem oficial das mídias (Cloudflare R2 via `rclone` + chaveiro `secret-tool`) e micro-vídeos do jogo:**
   - Mídias pesadas dos módulos NÃO vão para o Git nem para a Vercel — sobem para o bucket **`caminhos-brasil-midias`** (`https://pub-a5d999acb7d646f3884d6448b909fc67.r2.dev`, CORS ativo para `caminhos-cps.social` e `localhost:3000`) via `python3 scripts/fabrica_formacao/publicar_r2.py --include-game-videos --remote r2_caminhos:caminhos-brasil-midias`.
   - `publicar_r2.py` lê automaticamente o token e o `access_key_id` do chaveiro GNOME (`secret-tool`, serviço `cloudflare-r2-caminhos` listado em `.chaves`) e deriva `SECRET_ACCESS_KEY` (`SHA-256`) em memória — **sem gravar segredos em `rclone.conf` nem no repositório**.
   - **Sincronizado em 06/12/2026:** `M1–M7` (`35` arquivos, `174,5 MiB`) + `4` micro-vídeos HyperFrames (`614,1 KiB`), com `NEXT_PUBLIC_R2_MEDIA_URL` configurada na Vercel (`resolveFormacaoMediaUrl` e `resolveGameVideoUrl`). Após finalizar `M5–M8`, basta rodar novamente `publicar_r2.py --remote r2_caminhos:caminhos-brasil-midias`.
5. Somente após revisão humana do coordenador, atualizar `midias` em `src/data/formacaoCatalog.ts` com `statusMidia: "disponivel"`.
