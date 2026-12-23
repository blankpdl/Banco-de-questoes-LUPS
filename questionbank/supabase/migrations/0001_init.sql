-- =====================================================================
-- QuestionBank — esquema inicial (Supabase / PostgreSQL)
-- Execute no SQL Editor do Supabase (ou via supabase db push).
-- =====================================================================

create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
do $$ begin
  create type public.difficulty_level as enum ('easy', 'medium', 'hard');   -- ordem = ordenação por dificuldade
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.question_status as enum ('solved', 'unanswered');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- Administradores (quem pode criar/editar/excluir)
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
-- Categorias: Disciplina → Assunto → Subassunto
-- ---------------------------------------------------------------------
create table if not exists public.disciplines (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(btrim(name)) > 0),
  description text,
  created_at  timestamptz not null default now()
);
create unique index if not exists disciplines_name_uq on public.disciplines (lower(name));

create table if not exists public.subjects (
  id            uuid primary key default gen_random_uuid(),
  discipline_id uuid not null references public.disciplines (id) on delete cascade,
  parent_id     uuid references public.subjects (id) on delete cascade,
  name          text not null check (length(btrim(name)) > 0),
  created_at    timestamptz not null default now(),
  check (parent_id is null or parent_id <> id)
);
create unique index if not exists subjects_name_uq
  on public.subjects (discipline_id, coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid), lower(name));
create index if not exists subjects_discipline_idx on public.subjects (discipline_id);
create index if not exists subjects_parent_idx on public.subjects (parent_id);

-- Subassunto precisa pertencer à mesma disciplina do assunto-pai e só há 2 níveis (assunto → subassunto).
create or replace function public.subjects_validate()
returns trigger
language plpgsql
as $$
declare
  p public.subjects;
begin
  if new.parent_id is not null then
    select * into p from public.subjects where id = new.parent_id;
    if p.id is null then
      raise exception 'Assunto-pai inexistente' using errcode = '23503';
    end if;
    if p.discipline_id <> new.discipline_id then
      raise exception 'O assunto-pai pertence a outra disciplina' using errcode = '23514';
    end if;
    if p.parent_id is not null then
      raise exception 'A hierarquia permite apenas Assunto → Subassunto' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists subjects_validate_trg on public.subjects;
create trigger subjects_validate_trg
  before insert or update of parent_id, discipline_id on public.subjects
  for each row execute function public.subjects_validate();

-- ---------------------------------------------------------------------
-- Tags
-- ---------------------------------------------------------------------
create table if not exists public.tags (
  id    uuid primary key default gen_random_uuid(),
  name  text not null check (length(btrim(name)) > 0),
  color text not null default '#6366f1' check (color ~* '^#[0-9a-f]{6}$')
);
create unique index if not exists tags_name_uq on public.tags (lower(name));

-- ---------------------------------------------------------------------
-- Questões
-- ---------------------------------------------------------------------
create sequence if not exists public.question_public_seq;

create table if not exists public.questions (
  id             uuid primary key default gen_random_uuid(),
  public_id      text not null unique
                   default ('Q-' || lpad(nextval('public.question_public_seq')::text, 4, '0')),
  title          text not null check (length(btrim(title)) > 0),
  statement      text not null check (length(btrim(statement)) > 0),
  solution       text,
  difficulty     public.difficulty_level not null default 'medium',
  status         public.question_status not null default 'unanswered',
  source         text not null check (length(btrim(source)) > 0),
  institution    text,
  discipline_id  uuid not null references public.disciplines (id) on delete restrict,
  subject_id     uuid references public.subjects (id) on delete restrict,   -- assunto OU subassunto (o mais específico)
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  -- texto puro do enunciado (sem tags HTML) para pesquisa
  statement_text text generated always as (regexp_replace(statement, '<[^>]*>', ' ', 'g')) stored
);

create index if not exists questions_discipline_idx  on public.questions (discipline_id);
create index if not exists questions_subject_idx     on public.questions (subject_id);
create index if not exists questions_difficulty_idx  on public.questions (difficulty);
create index if not exists questions_status_idx      on public.questions (status);
create index if not exists questions_created_idx     on public.questions (created_at desc);
create index if not exists questions_source_idx      on public.questions (lower(source));
create index if not exists questions_institution_idx on public.questions (lower(institution));
create index if not exists questions_title_trgm      on public.questions using gin (title gin_trgm_ops);
create index if not exists questions_statement_trgm  on public.questions using gin (statement_text gin_trgm_ops);
create index if not exists questions_public_id_trgm  on public.questions using gin (public_id gin_trgm_ops);

-- "Resolvido" = existe resolução cadastrada (texto ou imagem).
create or replace function public.has_solution(s text)
returns boolean
language sql
immutable
as $$
  select s is not null
     and (position('<img' in lower(s)) > 0
          or length(btrim(regexp_replace(s, '<[^>]*>|&nbsp;', ' ', 'g'), E' \n\t\r')) > 0);
$$;

create or replace function public.questions_before_write()
returns trigger
language plpgsql
as $$
begin
  -- status é derivado da resolução
  new.status := case when public.has_solution(new.solution) then 'solved' else 'unanswered' end;
  if new.solution is not null and not public.has_solution(new.solution) then
    new.solution := null;
  end if;

  -- o subassunto/assunto precisa pertencer à disciplina informada
  if new.subject_id is not null then
    if not exists (
      select 1 from public.subjects s
      where s.id = new.subject_id and s.discipline_id = new.discipline_id
    ) then
      raise exception 'O assunto selecionado não pertence à disciplina da questão' using errcode = '23514';
    end if;
  end if;

  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists questions_before_write_trg on public.questions;
create trigger questions_before_write_trg
  before insert or update on public.questions
  for each row execute function public.questions_before_write();

-- ---------------------------------------------------------------------
-- Tags da questão e arquivos anexados (somente referências; os binários ficam no Storage)
-- ---------------------------------------------------------------------
create table if not exists public.question_tags (
  question_id uuid not null references public.questions (id) on delete cascade,
  tag_id      uuid not null references public.tags (id) on delete cascade,
  primary key (question_id, tag_id)
);
create index if not exists question_tags_tag_idx on public.question_tags (tag_id);

create table if not exists public.question_files (
  id           uuid primary key default gen_random_uuid(),
  question_id  uuid not null references public.questions (id) on delete cascade,
  file_name    text not null,
  storage_path text not null unique,
  file_type    text not null check (file_type in ('image/png', 'image/jpeg', 'image/webp', 'application/pdf')),
  created_at   timestamptz not null default now()
);
create index if not exists question_files_question_idx on public.question_files (question_id);

-- ---------------------------------------------------------------------
-- Views auxiliares para os filtros de Origem e Instituição
-- ---------------------------------------------------------------------
create or replace view public.question_sources with (security_invoker = true) as
  select distinct source as value from public.questions where source is not null order by 1;

create or replace view public.question_institutions with (security_invoker = true) as
  select distinct institution as value from public.questions where institution is not null and btrim(institution) <> '' order by 1;

-- ---------------------------------------------------------------------
-- Permissões e RLS
-- Leitura pública; escrita somente para administradores (public.is_admin()).
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant usage on sequence public.question_public_seq to authenticated;

grant select on public.disciplines, public.subjects, public.tags, public.questions,
                public.question_tags, public.question_files,
                public.question_sources, public.question_institutions to anon, authenticated;
grant insert, update, delete on public.disciplines, public.subjects, public.tags, public.questions,
                public.question_tags, public.question_files to authenticated;
grant select on public.admins to authenticated;

alter table public.admins          enable row level security;
alter table public.disciplines     enable row level security;
alter table public.subjects        enable row level security;
alter table public.tags            enable row level security;
alter table public.questions       enable row level security;
alter table public.question_tags   enable row level security;
alter table public.question_files  enable row level security;

drop policy if exists "admins: ver o próprio registro" on public.admins;
create policy "admins: ver o próprio registro" on public.admins
  for select to authenticated using (user_id = auth.uid());

do $$
declare
  t text;
begin
  foreach t in array array['disciplines', 'subjects', 'tags', 'questions', 'question_tags', 'question_files']
  loop
    execute format('drop policy if exists "%1$s: leitura pública" on public.%1$s', t);
    execute format('create policy "%1$s: leitura pública" on public.%1$s for select to anon, authenticated using (true)', t);

    execute format('drop policy if exists "%1$s: admin insere" on public.%1$s', t);
    execute format('create policy "%1$s: admin insere" on public.%1$s for insert to authenticated with check (public.is_admin())', t);

    execute format('drop policy if exists "%1$s: admin atualiza" on public.%1$s', t);
    execute format('create policy "%1$s: admin atualiza" on public.%1$s for update to authenticated using (public.is_admin()) with check (public.is_admin())', t);

    execute format('drop policy if exists "%1$s: admin exclui" on public.%1$s', t);
    execute format('create policy "%1$s: admin exclui" on public.%1$s for delete to authenticated using (public.is_admin())', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Storage: bucket público (leitura) com escrita restrita a administradores
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('question-files', 'question-files', true, 10485760,
        array['image/png', 'image/jpeg', 'image/webp', 'application/pdf'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "question-files: leitura pública" on storage.objects;
create policy "question-files: leitura pública" on storage.objects
  for select to anon, authenticated using (bucket_id = 'question-files');

drop policy if exists "question-files: admin envia" on storage.objects;
create policy "question-files: admin envia" on storage.objects
  for insert to authenticated with check (bucket_id = 'question-files' and public.is_admin());

drop policy if exists "question-files: admin atualiza" on storage.objects;
create policy "question-files: admin atualiza" on storage.objects
  for update to authenticated
  using (bucket_id = 'question-files' and public.is_admin())
  with check (bucket_id = 'question-files' and public.is_admin());

drop policy if exists "question-files: admin exclui" on storage.objects;
create policy "question-files: admin exclui" on storage.objects
  for delete to authenticated using (bucket_id = 'question-files' and public.is_admin());
