-- =====================================================================
-- 03_biblioteca.sql: biblioteca de exercícios e treinos prontos.
-- - O app já vem com exercícios e treinos prontos no código. Esta tabela
--   guarda o que a administradora cadastra, edita ou tira do ar.
--   Uma linha com o mesmo id de um item do código substitui esse item.
-- - Excluir = "ativo = false": some da biblioteca, mas os treinos que
--   as pessoas já montaram continuam com o nome e as séries.
-- - Todo mundo liberado lê; só a administradora grava.
-- Pode rodar de novo sem problema.
-- =====================================================================

create table if not exists public.ctl_biblioteca (
  id          text primary key,
  tipo        text not null check (tipo in ('exercicio', 'treino')),
  dados       jsonb not null default '{}'::jsonb,
  ativo       boolean not null default true,
  atualizado  timestamptz not null default now()
);
alter table public.ctl_biblioteca enable row level security;
revoke all on public.ctl_biblioteca from anon, authenticated;

create or replace function public.ctl_biblioteca_ler() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.ctl_eh_admin() or exists (select 1 from public.ctl_acessos where user_id = auth.uid() and status = 'liberado')) then
    raise exception 'acesso_nao_liberado';
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'tipo', tipo, 'dados', dados, 'ativo', ativo) order by atualizado)
                     from public.ctl_biblioteca), '[]'::jsonb);
end $$;

create or replace function public.ctl_biblioteca_salvar(p_id text, p_tipo text, p_dados jsonb, p_ativo boolean default true) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.ctl_eh_admin() then raise exception 'so_admin'; end if;
  if p_tipo not in ('exercicio', 'treino') then raise exception 'tipo_invalido'; end if;
  if coalesce(trim(p_id), '') = '' then raise exception 'id_vazio'; end if;
  insert into public.ctl_biblioteca (id, tipo, dados, ativo, atualizado)
  values (p_id, p_tipo, coalesce(p_dados, '{}'::jsonb), coalesce(p_ativo, true), now())
  on conflict (id) do update set tipo = excluded.tipo, dados = excluded.dados, ativo = excluded.ativo, atualizado = now();
end $$;

revoke all on function public.ctl_biblioteca_ler() from public, anon;
revoke all on function public.ctl_biblioteca_salvar(text, text, jsonb, boolean) from public, anon;
grant execute on function public.ctl_biblioteca_ler() to authenticated;
grant execute on function public.ctl_biblioteca_salvar(text, text, jsonb, boolean) to authenticated;
