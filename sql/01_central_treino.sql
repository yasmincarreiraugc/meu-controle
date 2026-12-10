-- =====================================================================
-- 01_central_treino.sql: dados da Central de treino na conta de cada pessoa.
-- Uma linha por pessoa com o estado inteiro (treinos, cargas, medidas,
-- meta, foto de perfil). As fotos de progresso ficam no Storage abaixo.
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

-- Fotos de progresso: bucket PRIVADO, cada pessoa só mexe na própria
-- pasta (o nome da pasta é o id dela).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('treino-fotos', 'treino-fotos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists treino_fotos_dono_ler on storage.objects;
drop policy if exists treino_fotos_dono_enviar on storage.objects;
drop policy if exists treino_fotos_dono_mudar on storage.objects;
drop policy if exists treino_fotos_dono_apagar on storage.objects;
create policy treino_fotos_dono_ler on storage.objects for select to authenticated
  using (bucket_id = 'treino-fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy treino_fotos_dono_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'treino-fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy treino_fotos_dono_mudar on storage.objects for update to authenticated
  using (bucket_id = 'treino-fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy treino_fotos_dono_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'treino-fotos' and (storage.foldername(name))[1] = auth.uid()::text);
