# Padrão Nacional de Integração Municipal — Caminhos Brasil (v2.2)

> Especificação única para escalar a plataforma de 15 municípios (Onda 1) para as 27 capitais + municípios com Centro POP (Onda 2) e todos os 5.570 municípios brasileiros (Onda 3), com custo operacional extra zero, respostas pragmáticas ligadas aos equipamentos reais, indicadores socioeconômicos e controle social da gestão eleita e ODS 2030.

---

## 1. Identidade Universal de Cada Município

- **Chave primária:** `codigo_ibge` com **7 dígitos** (ex.: `3509502` para Campinas/SP).
- **Chave de junção SUAS/CNES:** `codigo_ibge_6` com **6 dígitos** (prefixo do IBGE7, ex.: `350950`), usado nativamente nas bases do Ministério da Saúde (CNES) e MDS/Sagicad (Censo SUAS).
- **Slug canônico (`<nome-slug>-<uf>`):** minúsculo, ASCII sem acentos ou cedilha, hifens simples, sempre terminado com a sigla da UF em minúsculas (ex.: `campinas-sp`, `passo-fundo-rs`, `sao-paulo-sp`, `belem-pa`).
  - **Motivo:** garante **zero colisão** entre os 5.570 municípios brasileiros (ex.: existem municípios homônimos em UFs diferentes).
  - **Retrocompatibilidade:** `getCityBySlug` aceita também slugs legados sem UF da Onda 1 (ex.: `campinas`, `passo-fundo`, `salvador`) desempatando por `pilot_active` → `is_capital` → maior população IBGE 2022, além de aceitar diretamente o código `ibge7`.

---

## 2. Níveis de Maturidade Municipal (`maturity_tier`)

| Nível | Código | Critério de Verificação | O que já entrega |
|---|---|---|---|
| **Nível 1** | `federal_baseline` | Bases federais auditadas (IBGE Censo 2022 + Censo SUAS 2024 + CNES/SUS + IPEA OSCs) com SHA-256 | Guia de rua com 6 necessidades pragmáticas, mini-mapa real, Raio-X da rede, Trabalho/Renda e Políticas Públicas |
| **Nível 2** | `local_validated` | Nível 1 + validação local de horários, telefones, foto licenciada e serviços municipais (Prefeitura, CMAS, coletivo ou OSC) | Dados operacionais locais conferidos + frentes de trabalho, restaurantes populares, banhos públicos e governança confirmada |
| **Nível 3** | `pilot_active` | Nível 2 + censo municipal Pop Rua integrado + curadoria de dilemas territoriais no Serious Game 72h | Experiência territorial completa (ex.: Campinas `3509502` com Censo FEAC 2024 e capa `/images/campinas-cover.jpg`) |

---

## 3. Contrato de Dados v2.1 (Escala para 5.570 Municípios)

### 3.1. Separação entre Catálogo de Bundle e Pacotes no Cloudflare R2
- **Catálogo compacto no app (`src/data/cities/cities-catalog.json`):** contém apenas os campos essenciais para busca, ordenação, filtros por UF/Região, porte IBGE, capa opcional e contadores resumidos (~260 bytes por cidade; não repete `official_sources`). Em `src/data/cities/index.ts`, cada entrada é hidratada em `CityMetadata` em memória.
- **Pacotes individuais por município (`cities/<ibge7>.json` no Cloudflare R2):** hospedados em `${NEXT_PUBLIC_R2_MEDIA_URL}/cities/<ibge7>.json` (`schema_version: "2.0"`), contendo `metadata` (incluindo `territorial_profile`, `work_and_income`, `public_policies` e `media`), `summary` (com `raw_snapshot_sha256` e `sources_status`) e `services` (`AuditableServiceRecord[]`).
- **Fallback offline local (`public/data/cities/`):** apenas os **15 municípios da Onda 1** permanecem versionados no Git/Vercel para garantir fallback offline imediato da rede inicial.
- **Build local temporário (`data_build/cities/`):** diretório exclusivo para geração completa das ondas e sincronização via `rclone` ao Cloudflare R2; obrigatoriamente listado no `.gitignore` e `.vercelignore`.

### 3.2. Imagem, Descrição Curta, Trabalho/Renda e Políticas Públicas
- **Imagem & Identidade Visual (`media`):** campo `cover_image_url` (Campinas usa `/images/campinas-cover.jpg`; nos municípios Nível 1 sem foto validada, o topo exibe o **Mini-Mapa Territorial Real** com os equipamentos SUAS/SUS do próprio município e aceita foto com licença verificada ao subir para Nível 2/3).
- **Descrição Curta Territorial (`territorial_profile`):** porte oficial PNAS/IBGE (`Metrópole`, `Grande Porte`, `Médio Porte`, `Pequeno Porte II`, `Pequeno Porte I`) + síntese objetiva de 1–2 frases gerada dos números reais do município + campo opcional `local_summary` no Nível 2/3.
- **Trabalho, Geração de Renda & Economia Solidária (`work_and_income`):** classifica OSCs do Mapa das OSCs (IPEA) ligadas a trabalho, renda, reciclagem, catadores, cooperativas, economia solidária, oficinas e capacitação profissional (`type: "TRABALHO"`), combinadas com serviços curados `TRABALHO`/`EDUCATION`, portas públicas nacionais (`SINE / Emprega Brasil`, `Acessuas Trabalho via CRAS/Centro POP`, `CadÚnico para qualificação`) e validação local no Nível 2.
- **Políticas Públicas para População em Situação de Rua (`public_policies`):** checklist objetivo combinando o marco nacional vigente (`Decreto 7.053/2009`, `ADPF 976/STF`, `Lei 14.489/2022`, `CadÚnico sem endereço fixo`), indicadores objetivos da rede SUAS 2024 + CNES (`Centro POP`, `Acolhimento Adulto`, `CAPS`, `CRAS`, `CREAS`) e campos transparentes de governança municipal (`comite_intersetorial`, `plano_municipal_pop_rua`, `consultorio_na_rua`) marcados como `pending_local_validation` no Nível 1 até conferência com o município.

### 3.3. Filtro Ético e LGPD Obrigatório
- Zero microdados nominais de pessoas em situação de rua. Apenas equipamentos institucionais, organizações sociais públicas e indicadores agregados.
- **Exclusão automática no Censo SUAS 2024 (Unidades de Acolhimento):** excluir abrigos exclusivos para crianças e adolescentes, ILPIs de idosos, unidades restritas a pessoas com deficiência sem público adulto/família, egressos, violência e qualquer registro contendo termos `"sigilos"` ou `"confidencial"`.
- **Coordenadas geográficas (`parse_brazil_coord`):** normalização de notação científica e separadores de milhar inconsistentes do CSV oficial, descartando outliers a mais de `1.5°` do centro derivado do município (`derive_city_center`).

---

## 4. Matriz de Resposta Pragmática (6 Necessidades, Menos Texto)

Cada município responde objetivamente a **6 necessidades imediatas** vinculadas aos aparelhos reais presentes no pacote `<ibge7>.json`. Quando não houver serviço específico mapeado na base federal, o sistema informa a lacuna objetiva de forma honesta e apresenta a **porta de entrada real existente** + canal nacional.

| Necessidade | Equipamentos Diretos (Prioridade 1) | Rota Alternativa Real se Lacuna (Fallback) | Canal Público |
|---|---|---|---|
| **Comer** (`alimentacao`) | `ALIMENTACAO`, restaurantes populares, cozinhas solidárias ou `effects.hunger > 0` | Centro POP → CRAS → OSCs sociais | — |
| **Dormir** (`acolhimento`) | Unidades `ABRIGO` / `suas-acolhimento-*` (adulto/família, sem sigilo) | Centro POP → CREAS → CRAS | Disque `100` |
| **Saúde** (`saude`) | CNES/SUS (`UPA` → `CAPS / Saúde Mental` → `UBS`) e saúde | Centro POP (Consultório na Rua / SUS) | SAMU `192` / CVV `188` |
| **Documentos** (`documentos`) | Centro POP → CRAS → CREAS → `DOCUMENTS` (CadÚnico, BPC, 2ª via) | OSCs de cidadania | Defensoria `129` |
| **Banho** (`higiene`) | Centro POP → acolhimento ou serviços curados com higiene/banho | CRAS → OSCs sociais | — |
| **Trabalho & Renda** (`trabalho_renda`) | Serviços `TRABALHO`/`EDUCATION`, cooperativas/reciclagem/capacitação (IPEA) | Centro POP → CRAS (Acessuas Trabalho / SINE / cursos) | Alô Trabalho `158` |

---

## 5. Oferta Padronizada para Municípios (`/municipios/[slug]`)

Cada município mapeado recebe uma página pública própria e padronizada (`/municipios/<slug>`) pronta para uso imediato por **prefeituras, conselhos (CMAS/CMS), movimentos sociais (MNPR), coletivos e OSCs**:

1. **Capa Visual / Mini-Mapa Real & Síntese Territorial:** foto curada (quando validada) + mini-mapa interativo dos equipamentos locais + porte IBGE e descrição curta de 2 linhas.
2. **Apoio Imediato & Trabalho/Renda (6 abas pragmáticas):** mostra a instrução curta de 1 linha e equipamentos reais com endereço, telefone (`tel:`) e rota no mapa.
3. **Trabalho & Renda + Políticas Públicas & Raio-X:** OSCs/frentes de trabalho e economia solidária, portas públicas reais (SINE, Acessuas Trabalho), checklist das políticas públicas e lista objetiva de lacunas na base federal + IBGE + SHA-256.
4. **Kit Pronto de Cartaz & Dados Abertos (custo R$ 0):** QR Code para cartaz apontando para `/municipios/<slug>`, download direto do JSON no R2 (`cities/<ibge7>.json`), 3 passos de adesão local (`/hub/cadastro`, `/sugerir`, `/formacao`) e aviso transparente de que a presença do município decorre exclusivamente de bases públicas federais e não implica convênio prévio.

---

## 6. Inteligência Socioeconômica, Gestão Eleita (TSE 2024) e Controle Social ODS 2030 (v2.2)

- **Socioeconômico (`socioeconomic`):** integra IDHM (Atlas Brasil/IPEA 2010), Índice de Gini (desigualdade), Renda Domiciliar per Capita (Ipeadata OData v4) e PIB per Capita municipal mais recente (IBGE Pesquisas indicador `47001`, ex.: 2023).
- **Gestão & Câmara Eleitas 2025–2028 (`political_profile`):** Prefeito(a) eleito(a), partido, coligação, percentual de votos válidos, turno da eleição e composição partidária completa da Câmara Municipal via TSE Dados Abertos (Eleições 2024 — `619` 1º turno / `620` 2º turno). Em Brasília (`5300108`), registra-se nota factual de Distrito Federal (GDF e CLDF, sem eleição municipal).
- **Controle Social & Ações ODS 2030 (`ods_accountability`):**
  - Termômetro factual da cidade vinculado aos **ODS 1, 2, 3, 8, 10, 11 e 16** a partir dos equipamentos e indicadores oficiais já coletados.
  - Lista `verified_actions` com **regra inegociável de integridade (Premissa 1):** **zero** ações inventadas ou partidárias sem comprovação; toda ação atribuída a gestão, prefeito(a), vereador(a) ou partido exige URL de fonte pública oficial primária (Diário Oficial, Portal da Câmara, Lei, Emenda no Portal da Transparência ou relatório SAGI/MDS).

---

## 7. Roadmap de Ondas Territoriais

- **Onda 1 (Concluída — 15 municípios):** Campinas (piloto Nível 3) + 14 polos iniciais.
- **Onda 2 (Atual — 229 municípios, 27 UFs):** união de Onda 1 + todas as **27 capitais brasileiras** + **todos os municípios com Centro POP no Censo SUAS 2024**, com contrato v2.2 completo (socioeconômico, TSE 2024 e ODS 2030) no R2 e páginas `/municipios` + `/municipios/[slug]`.
- **Onda 3 (Próxima — 5.570 municípios):** geração em lote de IBGE 2022 + Censo SUAS 2024 + Ipeadata + TSE 2024 para todos os 5.570 municípios brasileiros + enriquecimento nacional via dump mensal CSV do CNES (OpenDataSUS) e lote IPEA OSCs no Cloudflare R2.
