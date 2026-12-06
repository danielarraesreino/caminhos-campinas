-- Tabela para coletar sugestões de dilemas (Crowdsourcing)
create table dilemma_suggestions (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  narrative_text text not null, -- "O que aconteceu?"
  dilemma_options jsonb not null, -- "Quais eram as escolhas?" (Ex: [{label: '...', effect: '...'}])
  barrier_fact text not null, -- "O que impediu a escolha óbvia?" (Lógica Freakonomics)
  location text, -- "Onde ocorreu?"
  contact_info text -- Opcional, para curadoria
);

-- Políticas de Segurança (Row Level Security)
alter table dilemma_suggestions enable row level security;

-- Permitir inserção pública (anon) - Qualquer um pode sugerir
create policy "Permitir inserção pública"
  on dilemma_suggestions
  for insert
  to anon
  with check (true);

-- Permitir leitura apenas para autenticados (admins/service_role)
create policy "Permitir leitura apenas admin"
  on dilemma_suggestions
  for select
  to authenticated
  using (true);

-- [NOVO] Tabela para consolidar eventos como métricas proxy dos ODS
create table telemetry_ods (
  id uuid default gen_random_uuid() primary key,
  session_id uuid not null, -- Hash anônimo da sessão do dispositivo
  ods_target varchar(10) not null, -- Ex: 'ODS_1', 'ODS_2', 'ODS_11'
  action_type varchar(50) not null, -- Ex: 'navigation_start', 'food_search', 'shelter_search'
  location_context text, -- Bairro/Região (genérico) ou nome do abrigo (ex: 'SAMIM')
  metadata jsonb, -- { time_in_game, avatar_gender, current_hunger, etc }
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Políticas de Segurança (Row Level Security) para telemetry_ods
alter table telemetry_ods enable row level security;

-- Permitir inserção pública (anon) - Qualquer um pode enviar telemetria
create policy "Permitir inserção anônima de telemetria"
  on telemetry_ods
  for insert
  to anon
  with check (true);

-- Permitir leitura apenas para autenticados (admins/service_role)
create policy "Permitir leitura apenas admin telemetria"
  on telemetry_ods
  for select
  to authenticated
  using (true);
