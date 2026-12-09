-- =====================================================================
-- 01_tabelas.sql: tabelas do app "Meu controle" (finanças, clientes e
-- treino). Ficam no mesmo Supabase do painel, com prefixo ctl_.
-- Cada linha pertence a quem criou (user_id) e só essa pessoa vê.
-- Pode rodar de novo sem problema.
-- =====================================================================

-- Finanças: o que entrou e o que saiu. Saída com pago = false é conta
-- a pagar (a data é o vencimento).
create table if not exists public.ctl_lancamentos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tipo         text not null default 'saida',          -- entrada / saida
  descricao    text not null default '',
  categoria    text not null default 'outros',
  valor        numeric(12,2) not null default 0,
  data         date not null default current_date,
  pago         boolean not null default true,
  recorrente   boolean not null default false,          -- repete todo mês
  cobranca_id  uuid,                                    -- veio de um cliente que pagou
  created_at   timestamptz not null default now()
);

-- Clientes que pagam: cada cobrança com valor e vencimento.
create table if not exists public.ctl_cobrancas (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users(id) on delete cascade,
  cliente          text not null default '',
  telefone         text not null default '',
  descricao        text not null default '',
  valor            numeric(12,2) not null default 0,
  vencimento       date not null default current_date,
  pago             boolean not null default false,
  data_pagamento   date,
  recorrente       boolean not null default false,      -- cobra todo mês
  notas            text not null default '',
  created_at       timestamptz not null default now()
);

-- Treinos montados (A, B, C...) com a lista de exercícios.
create table if not exists public.ctl_treinos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome        text not null default 'Treino',
  cor         text not null default '#ff99d9',
  exercicios  jsonb not null default '[]'::jsonb,       -- [{nome, series, reps, carga}]
  ordem       int not null default 0,
  created_at  timestamptz not null default now()
);

-- Cada treino feito.
create table if not exists public.ctl_treino_feitos (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data               date not null default current_date,
  treino_id          uuid,
  treino_nome        text not null default '',
  cor                text not null default '#ff99d9',
  duracao_min        int not null default 0,
  exercicios_feitos  int not null default 0,
  notas              text not null default '',
  created_at         timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['ctl_lancamentos','ctl_cobrancas','ctl_treinos','ctl_treino_feitos'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists dono on public.%I', t);
    execute format('create policy dono on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $$;
