-- =====================================================================
-- 02_acessos.sql: liberação de acesso pela dona do app.
-- - Toda conta nova nasce "pendente"; só a administradora libera.
-- - Cada conta fica ativa em UM aparelho por vez (entrar em outro
--   desconecta o anterior e conta uma "troca"), pra evitar login
--   compartilhado. A administradora não tem essa trava.
-- - Os dados de treino só são lidos/gravados pelas funções abaixo, que
--   conferem a liberação e o aparelho no servidor.
-- Pode rodar de novo sem problema.
-- =====================================================================

create table if not exists public.ctl_admins (email text primary key);
alter table public.ctl_admins enable row level security;
revoke all on public.ctl_admins from anon, authenticated;
insert into public.ctl_admins (email) values ('yasmin-carreira@hotmail.com') on conflict do nothing;

create table if not exists public.ctl_acessos (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  email          text not null default '',
  nome           text not null default '',
  status         text not null default 'pendente' check (status in ('pendente', 'liberado', 'bloqueado')),
  aparelho       text,
  trocas         int not null default 0,
  ultimo_acesso  timestamptz,
  liberado_em    timestamptz,
  created_at     timestamptz not null default now()
);
alter table public.ctl_acessos enable row level security;
revoke all on public.ctl_acessos from anon, authenticated;
grant select on public.ctl_acessos to authenticated;

create or replace function public.ctl_eh_admin() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.ctl_admins a join auth.users u on lower(u.email) = lower(a.email) where u.id = auth.uid());
$$;

drop policy if exists ver_proprio_ou_admin on public.ctl_acessos;
create policy ver_proprio_ou_admin on public.ctl_acessos for select to authenticated
  using (user_id = auth.uid() or public.ctl_eh_admin());

-- Conta nova: cria a linha de acesso (admin já nasce liberada).
create or replace function public.ctl_nova_conta() returns trigger
language plpgsql security definer set search_path = public as $$
declare adm boolean := exists (select 1 from public.ctl_admins where lower(email) = lower(new.email));
begin
  insert into public.ctl_acessos (user_id, email, status, liberado_em)
  values (new.id, coalesce(new.email, ''), case when adm then 'liberado' else 'pendente' end, case when adm then now() end)
  on conflict (user_id) do nothing;
  return new;
end $$;
drop trigger if exists ctl_nova_conta on auth.users;
create trigger ctl_nova_conta after insert on auth.users for each row execute function public.ctl_nova_conta();

-- Contas que já existiam antes desta regra.
insert into public.ctl_acessos (user_id, email, status, liberado_em)
select u.id, coalesce(u.email, ''),
       case when exists (select 1 from public.ctl_admins a where lower(a.email) = lower(u.email)) then 'liberado' else 'pendente' end,
       case when exists (select 1 from public.ctl_admins a where lower(a.email) = lower(u.email)) then now() end
from auth.users u on conflict (user_id) do nothing;

-- Situação da conta neste aparelho (e atualiza o último acesso e o nome).
create or replace function public.ctl_situacao(p_aparelho text, p_nome text default null) returns json
language plpgsql security definer set search_path = public as $$
declare a public.ctl_acessos;
begin
  update public.ctl_acessos set ultimo_acesso = now(), nome = coalesce(nullif(trim(p_nome), ''), nome),
         aparelho = coalesce(aparelho, p_aparelho)
   where user_id = auth.uid() returning * into a;
  if a.user_id is null then return json_build_object('status', 'sem_conta'); end if;
  return json_build_object('status', a.status, 'aparelho_ok', public.ctl_eh_admin() or a.aparelho = p_aparelho, 'admin', public.ctl_eh_admin());
end $$;

-- Entrou com e-mail e senha neste aparelho: ele vira o aparelho ativo.
create or replace function public.ctl_entrar_aparelho(p_aparelho text) returns json
language plpgsql security definer set search_path = public as $$
begin
  update public.ctl_acessos
     set trocas = trocas + case when aparelho is not null and aparelho <> p_aparelho then 1 else 0 end,
         aparelho = p_aparelho, ultimo_acesso = now()
   where user_id = auth.uid();
  return public.ctl_situacao(p_aparelho);
end $$;

create or replace function public.ctl_exigir(p_aparelho text) returns void
language plpgsql stable security definer set search_path = public as $$
declare a public.ctl_acessos;
begin
  select * into a from public.ctl_acessos where user_id = auth.uid();
  if a.status is distinct from 'liberado' then raise exception 'acesso_nao_liberado'; end if;
  if not public.ctl_eh_admin() and a.aparelho is distinct from p_aparelho then raise exception 'outro_aparelho'; end if;
end $$;

create or replace function public.ctl_ler_estado(p_aparelho text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.ctl_exigir(p_aparelho);
  return (select estado from public.ctl_central_treino where user_id = auth.uid());
end $$;

create or replace function public.ctl_salvar_estado(p_aparelho text, p_estado jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.ctl_exigir(p_aparelho);
  insert into public.ctl_central_treino (user_id, estado, updated_at) values (auth.uid(), p_estado, now())
  on conflict (user_id) do update set estado = excluded.estado, updated_at = now();
end $$;

-- Administradora: liberar, bloquear ou voltar para pendente.
create or replace function public.ctl_definir_status(p_user uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.ctl_eh_admin() then raise exception 'so_admin'; end if;
  if p_user = auth.uid() then raise exception 'nao_pode_mudar_a_propria'; end if;
  if p_status not in ('pendente', 'liberado', 'bloqueado') then raise exception 'status_invalido'; end if;
  update public.ctl_acessos
     set status = p_status,
         liberado_em = case when p_status = 'liberado' then now() else liberado_em end,
         aparelho = case when p_status = 'bloqueado' then null else aparelho end
   where user_id = p_user;
end $$;

-- Dados de treino: acesso direto desligado, só pelas funções acima.
revoke all on public.ctl_central_treino from anon, authenticated;
drop policy if exists dono on public.ctl_central_treino;

-- Fotos: só quem está liberada mexe na própria pasta.
create or replace function public.ctl_liberada() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ctl_acessos where user_id = auth.uid() and status = 'liberado');
$$;
drop policy if exists treino_fotos_dono_ler on storage.objects;
drop policy if exists treino_fotos_dono_enviar on storage.objects;
drop policy if exists treino_fotos_dono_mudar on storage.objects;
drop policy if exists treino_fotos_dono_apagar on storage.objects;
create policy treino_fotos_dono_ler on storage.objects for select to authenticated
  using (bucket_id = 'treino-fotos' and (storage.foldername(name))[1] = auth.uid()::text and public.ctl_liberada());
create policy treino_fotos_dono_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'treino-fotos' and (storage.foldername(name))[1] = auth.uid()::text and public.ctl_liberada());
create policy treino_fotos_dono_mudar on storage.objects for update to authenticated
  using (bucket_id = 'treino-fotos' and (storage.foldername(name))[1] = auth.uid()::text and public.ctl_liberada());
create policy treino_fotos_dono_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'treino-fotos' and (storage.foldername(name))[1] = auth.uid()::text and public.ctl_liberada());

revoke all on function public.ctl_eh_admin(), public.ctl_nova_conta(), public.ctl_situacao(text, text), public.ctl_entrar_aparelho(text),
  public.ctl_exigir(text), public.ctl_ler_estado(text), public.ctl_salvar_estado(text, jsonb), public.ctl_definir_status(uuid, text),
  public.ctl_liberada() from public, anon;
grant execute on function public.ctl_eh_admin(), public.ctl_situacao(text, text), public.ctl_entrar_aparelho(text),
  public.ctl_ler_estado(text), public.ctl_salvar_estado(text, jsonb), public.ctl_definir_status(uuid, text),
  public.ctl_liberada() to authenticated;
