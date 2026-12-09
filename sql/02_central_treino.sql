-- =====================================================================
-- 02_central_treino.sql: backup na nuvem da Central de treino.
-- Uma linha por pessoa com o estado inteiro (treinos, cargas, medidas,
-- meta, foto de perfil). As fotos de progresso NÃO vão pra nuvem.
-- Pode rodar de novo sem problema.
-- =====================================================================
create table if not exists public.ctl_central_treino (
  user_id     uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  estado      jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

alter table public.ctl_central_treino enable row level security;
drop policy if exists dono on public.ctl_central_treino;
create policy dono on public.ctl_central_treino for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.ctl_central_treino from anon;
grant select, insert, update, delete on public.ctl_central_treino to authenticated;
