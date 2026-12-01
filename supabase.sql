-- Execute no SQL Editor do Supabase.
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 120),
  category text not null default '' check (char_length(category) <= 40),
  priority text not null default 'média' check (priority in ('baixa', 'média', 'alta')),
  due_date date null,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.tasks enable row level security;

-- ATENÇÃO: sem autenticação, qualquer pessoa que consiga acessar o projeto
-- usando a chave pública poderá ler, inserir, alterar e excluir TODAS as tarefas.
drop policy if exists "public read tasks" on public.tasks;
drop policy if exists "public insert tasks" on public.tasks;
drop policy if exists "public update tasks" on public.tasks;
drop policy if exists "public delete tasks" on public.tasks;

create policy "public read tasks"
on public.tasks for select to anon, authenticated using (true);

create policy "public insert tasks"
on public.tasks for insert to anon, authenticated with check (true);

create policy "public update tasks"
on public.tasks for update to anon, authenticated using (true) with check (true);

create policy "public delete tasks"
on public.tasks for delete to anon, authenticated using (true);

grant select, insert, update, delete on public.tasks to anon, authenticated;
