# Guia Google Flow (Veo) — Micro-Vídeos de Trajeto (8–10s)

> **Regra de gasto zero:** este guia não consome créditos automaticamente. A plataforma **Caminhos Brasil** já roda em produção com 4 micro-vídeos determinísticos de 8 segundos gerados localmente via **HyperFrames** (`public/videos/percalcos/*.mp4`).  
> Quando quiser trocar qualquer micro-vídeo por geração cinematográfica no **Google Flow (Veo)** — mantendo o nome idêntico de arquivo local ou no bucket **Cloudflare R2** (`NEXT_PUBLIC_R2_GAME_VIDEO_URL`) — use os prompts abaixo e comprima para web.

## Estilo Obrigatório
- **Realismo Sóbrio (Campinas/SP):** luz natural urbana ou noturna real, câmera estável em plano médio ou subjetivo de caminhada, zero texto/legenda sobreposto no vídeo (o texto e a voz vêm do `DilemmaModal` + `AudioDirector`), zero sensacionalismo e zero rosto identificável em close frontal.
- **Formato alvo após gerar no Google Flow:** `1280×720` (16:9), `8–10s`, sem áudio (o som vem do `SoundEngine`, da paisagem sonora ambiente e da narração neural).

## Prompts Prontos por Cena

1. **`percalco_patrulha.mp4` (`percalco_trajeto_patrulha`)**
   - *Prompt Google Flow:* `"Handheld steady subjective walking shot along a tree-lined downtown avenue in a Brazilian city like Campinas at dusk, subtle distant amber warning lights reflecting softly on wet asphalt and closed shopfronts, sober documentary realism, muted natural palette, shallow depth of field, 8 seconds, no text, no watermarks."`

2. **`percalco_desafeto.mp4` (`percalco_trajeto_desafeto`)**
   - *Prompt Google Flow:* `"Low-angle urban street corner at twilight in Brazil, overcast moody sky, silhouettes passing cautiously near concrete pillars and streetlamp glow, tense quiet atmosphere, documentary realism cinematography, 24fps natural motion, 8 seconds, no text, no faces in close-up."`

3. **`percalco_chuva.mp4` (`percalco_trajeto_chuva`)**
   - *Prompt Google Flow:* `"Heavy tropical rain falling over concrete sidewalk and awnings in a Brazilian downtown square, raindrops splashing on asphalt, warm streetlight reflections on puddles, sheltered dry strip under building marquee, realistic documentary film look, 8 seconds, no text."`

4. **`percalco_solidariedade.mp4` (`percalco_trajeto_solidariedade`)**
   - *Prompt Google Flow:* `"Early morning sunlight filtering through urban plaza trees in Brazil, volunteers setting up a simple thermos and water table beside a public bench, calm respectful movement, hopeful documentary realism, warm muted morning tones, 8 seconds, no text, no close-up faces."`

5. **Bônus 1 — `abertura_campinas.mp4`**
   - *Prompt Google Flow:* `"Slow establishing sunrise shot over downtown Campinas civic square trees and empty bus corridor, early city awakening, soft mist, realistic Brazilian urban documentary tone, 10 seconds, no text."`

6. **Bônus 2 — `chuva_noite.mp4`**
   - *Prompt Google Flow:* `"Quiet rainy night view of empty urban concrete benches and streetlamp reflections on wet pavement in Brazil, sober atmospheric documentary realism, 10 seconds, no text."`

## Compressão & Substituição 1:1

Depois de baixar os clipes do Google Flow para `~/Downloads/flow/`:

```bash
for f in percalco_patrulha percalco_desafeto percalco_chuva percalco_solidariedade; do
  ffmpeg -y -i "$HOME/Downloads/flow/${f}.mp4" \
    -vf "scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,fps=24" \
    -t 8 -an -c:v libx264 -crf 28 -preset medium -pix_fmt yuv420p -movflags +faststart \
    "public/videos/percalcos/${f}.mp4"
done
```

Se `NEXT_PUBLIC_R2_MEDIA_URL` / `NEXT_PUBLIC_R2_GAME_VIDEO_URL` estiver ativo na Vercel:

```bash
python3 scripts/fabrica_formacao/publicar_r2.py --include-game-videos --remote r2_caminhos:caminhos-brasil-midias
```
