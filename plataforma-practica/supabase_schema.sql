-- ============================================================================
-- CodeZero — Esquema PostgreSQL para Supabase
-- Ejecuta este archivo completo en Supabase -> SQL Editor -> New query -> Run
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;

-- 1. Tablas principales
create table if not exists public.cz_users (
  id bigserial primary key,
  name text not null,
  email text not null unique,
  password_hash text not null,
  role text not null check (role in ('student', 'teacher')),
  created_at timestamptz not null default now()
);

create table if not exists public.cz_sessions (
  token text primary key,
  user_id bigint not null references public.cz_users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.cz_submissions (
  id bigserial primary key,
  user_id bigint not null references public.cz_users(id) on delete cascade,
  exercise_id text not null,
  module_id text not null,
  exercise_title text not null,
  code text not null default '',
  passed integer not null default 0,
  score_text text not null default '',
  xp_awarded integer not null default 0,
  teacher_feedback text not null default '',
  updated_at timestamptz not null default now(),
  unique (user_id, exercise_id)
);

create table if not exists public.cz_diagrams (
  id bigserial primary key,
  user_id bigint not null references public.cz_users(id) on delete cascade,
  title text not null,
  nodes_json text not null default '[]',
  edges_json text not null default '[]',
  validation_ok integer not null default 0,
  validation_summary text not null default '',
  teacher_feedback text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.cz_custom_exercises (
  id text primary key,
  module_id text not null,
  title text not null,
  prompt text not null,
  sample_input text not null default '',
  starter_code text not null default '',
  hint text not null default '',
  solution text not null default '',
  tests_json text not null default '[]',
  xp integer not null default 80,
  created_by bigint references public.cz_users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Índices útiles
create index if not exists idx_cz_sessions_user on public.cz_sessions(user_id);
create index if not exists idx_cz_submissions_user on public.cz_submissions(user_id);
create index if not exists idx_cz_diagrams_user on public.cz_diagrams(user_id);

-- Activar RLS sin acceso directo público (todo pasa por funciones RPC validadas)
alter table public.cz_users enable row level security;
alter table public.cz_sessions enable row level security;
alter table public.cz_submissions enable row level security;
alter table public.cz_diagrams enable row level security;
alter table public.cz_custom_exercises enable row level security;

-- Helper interno: formato legible de fecha
create or replace function public._cz_fmt_ts(ts timestamptz)
returns text
language sql
immutable
as $$
  select to_char(ts at time zone 'America/Mexico_City', 'YYYY-MM-DD HH24:MI');
$$;

-- Helper interno: resolver usuario a partir de token
create or replace function public._cz_user_from_token(p_token text)
returns public.cz_users
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.cz_users;
begin
  if p_token is null or length(trim(p_token)) = 0 then
    return null;
  end if;
  select u.* into v_user
  from public.cz_sessions s
  join public.cz_users u on u.id = s.user_id
  where s.token = p_token;
  return v_user;
end;
$$;

-- 2. RPC: Registro
create or replace function public.cz_register(
  p_name text,
  p_email text,
  p_password text,
  p_role text default 'student'
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_name text := trim(coalesce(p_name, ''));
  v_role text := case when p_role = 'teacher' then 'teacher' else 'student' end;
  v_user public.cz_users;
  v_token text;
begin
  if length(v_name) = 0 or length(v_email) = 0 or length(coalesce(p_password, '')) < 4 then
    raise exception 'Completa nombre, correo y una contraseña de al menos 4 caracteres.';
  end if;

  if exists (select 1 from public.cz_users where email = v_email) then
    raise exception 'Ese correo ya está registrado. Inicia sesión.';
  end if;

  insert into public.cz_users (name, email, password_hash, role)
  values (v_name, v_email, crypt(p_password, gen_salt('bf')), v_role)
  returning * into v_user;

  v_token := encode(gen_random_bytes(24), 'hex');
  insert into public.cz_sessions (token, user_id) values (v_token, v_user.id);

  return jsonb_build_object(
    'token', v_token,
    'user', jsonb_build_object(
      'id', v_user.id,
      'name', v_user.name,
      'email', v_user.email,
      'role', v_user.role
    )
  );
end;
$$;

-- 3. RPC: Login
create or replace function public.cz_login(
  p_email text,
  p_password text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_user public.cz_users;
  v_token text;
begin
  select * into v_user from public.cz_users where email = v_email;
  if not found or v_user.password_hash <> crypt(coalesce(p_password, ''), v_user.password_hash) then
    raise exception 'Correo o contraseña incorrectos.';
  end if;

  v_token := encode(gen_random_bytes(24), 'hex');
  insert into public.cz_sessions (token, user_id) values (v_token, v_user.id);

  return jsonb_build_object(
    'token', v_token,
    'user', jsonb_build_object(
      'id', v_user.id,
      'name', v_user.name,
      'email', v_user.email,
      'role', v_user.role
    )
  );
end;
$$;

-- 4. RPC: Logout
create or replace function public.cz_logout(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  delete from public.cz_sessions where token = p_token;
  return jsonb_build_object('ok', true);
end;
$$;

-- 5. RPC: Sesión actual + entregas y diagramas del usuario
create or replace function public.cz_me(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.cz_users;
  v_subs jsonb;
  v_diags jsonb;
begin
  v_user := public._cz_user_from_token(p_token);
  if v_user.id is null then
    return null;
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', s.id,
      'user_id', s.user_id,
      'exercise_id', s.exercise_id,
      'module_id', s.module_id,
      'exercise_title', s.exercise_title,
      'code', s.code,
      'passed', s.passed,
      'score_text', s.score_text,
      'xp_awarded', s.xp_awarded,
      'teacher_feedback', s.teacher_feedback,
      'updated_at', public._cz_fmt_ts(s.updated_at)
    ) order by s.updated_at desc
  ), '[]'::jsonb)
  into v_subs
  from public.cz_submissions s
  where s.user_id = v_user.id;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', d.id,
      'user_id', d.user_id,
      'title', d.title,
      'nodes_json', d.nodes_json,
      'edges_json', d.edges_json,
      'validation_ok', d.validation_ok,
      'validation_summary', d.validation_summary,
      'teacher_feedback', d.teacher_feedback,
      'updated_at', public._cz_fmt_ts(d.updated_at)
    ) order by d.updated_at desc
  ), '[]'::jsonb)
  into v_diags
  from public.cz_diagrams d
  where d.user_id = v_user.id;

  return jsonb_build_object(
    'user', jsonb_build_object(
      'id', v_user.id,
      'name', v_user.name,
      'email', v_user.email,
      'role', v_user.role
    ),
    'submissions', v_subs,
    'diagrams', v_diags
  );
end;
$$;

-- 6. RPC: Listar retos personalizados
create or replace function public.cz_get_custom_exercises()
returns jsonb
language sql
security definer
set search_path = public, extensions
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', e.id,
      'module_id', e.module_id,
      'title', e.title,
      'prompt', e.prompt,
      'sample_input', e.sample_input,
      'starter_code', e.starter_code,
      'hint', e.hint,
      'solution', e.solution,
      'tests_json', e.tests_json,
      'xp', e.xp,
      'created_by', e.created_by,
      'created_at', public._cz_fmt_ts(e.created_at)
    ) order by e.created_at desc
  ), '[]'::jsonb)
  from public.cz_custom_exercises e;
$$;

-- 7. RPC: Guardar entrega de ejercicio
create or replace function public.cz_save_submission(
  p_token text,
  p_exercise_id text,
  p_module_id text,
  p_exercise_title text,
  p_code text,
  p_passed integer,
  p_score_text text,
  p_xp_awarded integer
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.cz_users;
  v_passed integer := case when coalesce(p_passed, 0) <> 0 then 1 else 0 end;
  v_xp integer := case when coalesce(p_passed, 0) <> 0 then greatest(coalesce(p_xp_awarded, 0), 0) else 0 end;
begin
  v_user := public._cz_user_from_token(p_token);
  if v_user.id is null then
    raise exception 'Sesión expirada. Vuelve a iniciar sesión.';
  end if;

  insert into public.cz_submissions (
    user_id, exercise_id, module_id, exercise_title, code, passed, score_text, xp_awarded, updated_at
  )
  values (
    v_user.id, p_exercise_id, p_module_id, p_exercise_title, coalesce(p_code, ''), v_passed, coalesce(p_score_text, ''), v_xp, now()
  )
  on conflict (user_id, exercise_id) do update set
    code = excluded.code,
    passed = greatest(public.cz_submissions.passed, excluded.passed),
    score_text = excluded.score_text,
    xp_awarded = greatest(public.cz_submissions.xp_awarded, excluded.xp_awarded),
    updated_at = now();

  return jsonb_build_object('ok', true);
end;
$$;

-- 8. RPC: Guardar o actualizar diagrama
create or replace function public.cz_save_diagram(
  p_token text,
  p_id bigint,
  p_title text,
  p_nodes_json text,
  p_edges_json text,
  p_validation_ok integer,
  p_validation_summary text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.cz_users;
  v_id bigint;
begin
  v_user := public._cz_user_from_token(p_token);
  if v_user.id is null then
    raise exception 'Sesión expirada. Vuelve a iniciar sesión.';
  end if;

  if p_id is not null then
    update public.cz_diagrams
    set title = coalesce(nullif(trim(p_title), ''), 'Mi diagrama'),
        nodes_json = coalesce(p_nodes_json, '[]'),
        edges_json = coalesce(p_edges_json, '[]'),
        validation_ok = case when coalesce(p_validation_ok, 0) <> 0 then 1 else 0 end,
        validation_summary = coalesce(p_validation_summary, ''),
        updated_at = now()
    where id = p_id and user_id = v_user.id
    returning id into v_id;

    if v_id is null then
      raise exception 'Diagrama no encontrado.';
    end if;
    return jsonb_build_object('ok', true, 'id', v_id);
  end if;

  insert into public.cz_diagrams (
    user_id, title, nodes_json, edges_json, validation_ok, validation_summary, updated_at
  )
  values (
    v_user.id,
    coalesce(nullif(trim(p_title), ''), 'Mi diagrama'),
    coalesce(p_nodes_json, '[]'),
    coalesce(p_edges_json, '[]'),
    case when coalesce(p_validation_ok, 0) <> 0 then 1 else 0 end,
    coalesce(p_validation_summary, ''),
    now()
  )
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

-- 9. RPC: Eliminar diagrama
create or replace function public.cz_delete_diagram(p_token text, p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.cz_users;
begin
  v_user := public._cz_user_from_token(p_token);
  if v_user.id is null then
    raise exception 'Sesión expirada.';
  end if;
  delete from public.cz_diagrams where id = p_id and user_id = v_user.id;
  return jsonb_build_object('ok', true);
end;
$$;

-- 10. RPC: Panel del Profesor (resumen general)
create or replace function public.cz_teacher_overview(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.cz_users;
  v_students jsonb;
  v_subs jsonb;
  v_diags jsonb;
  v_custom jsonb;
begin
  v_user := public._cz_user_from_token(p_token);
  if v_user.id is null or v_user.role <> 'teacher' then
    raise exception 'Solo el profesor puede acceder a este panel.';
  end if;

  select coalesce(jsonb_agg(row_obj order by total_xp desc, name asc), '[]'::jsonb)
  into v_students
  from (
    select
      u.name,
      coalesce(sum(s.xp_awarded), 0) as total_xp,
      jsonb_build_object(
        'id', u.id,
        'name', u.name,
        'email', u.email,
        'created_at', public._cz_fmt_ts(u.created_at),
        'completed_count', count(s.id) filter (where s.passed = 1),
        'total_xp', coalesce(sum(s.xp_awarded), 0),
        'diagrams_count', (select count(*) from public.cz_diagrams d where d.user_id = u.id)
      ) as row_obj
    from public.cz_users u
    left join public.cz_submissions s on s.user_id = u.id
    where u.role = 'student'
    group by u.id
  ) t;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', s.id,
      'user_id', s.user_id,
      'exercise_id', s.exercise_id,
      'module_id', s.module_id,
      'exercise_title', s.exercise_title,
      'code', s.code,
      'passed', s.passed,
      'score_text', s.score_text,
      'xp_awarded', s.xp_awarded,
      'teacher_feedback', s.teacher_feedback,
      'updated_at', public._cz_fmt_ts(s.updated_at),
      'student_name', u.name,
      'student_email', u.email
    ) order by s.updated_at desc
  ), '[]'::jsonb)
  into v_subs
  from public.cz_submissions s
  join public.cz_users u on u.id = s.user_id;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', d.id,
      'user_id', d.user_id,
      'title', d.title,
      'nodes_json', d.nodes_json,
      'edges_json', d.edges_json,
      'validation_ok', d.validation_ok,
      'validation_summary', d.validation_summary,
      'teacher_feedback', d.teacher_feedback,
      'updated_at', public._cz_fmt_ts(d.updated_at),
      'student_name', u.name,
      'student_email', u.email
    ) order by d.updated_at desc
  ), '[]'::jsonb)
  into v_diags
  from public.cz_diagrams d
  join public.cz_users u on u.id = d.user_id;

  v_custom := public.cz_get_custom_exercises();

  return jsonb_build_object(
    'students', v_students,
    'submissions', v_subs,
    'diagrams', v_diags,
    'custom_exercises', v_custom
  );
end;
$$;

-- 11. RPC: Comentario del profesor en entrega
create or replace function public.cz_teacher_feedback_submission(
  p_token text,
  p_sub_id bigint,
  p_feedback text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.cz_users;
begin
  v_user := public._cz_user_from_token(p_token);
  if v_user.id is null or v_user.role <> 'teacher' then
    raise exception 'Solo el profesor puede comentar entregas.';
  end if;
  update public.cz_submissions set teacher_feedback = coalesce(p_feedback, '') where id = p_sub_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- 12. RPC: Comentario del profesor en diagrama
create or replace function public.cz_teacher_feedback_diagram(
  p_token text,
  p_diag_id bigint,
  p_feedback text
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.cz_users;
begin
  v_user := public._cz_user_from_token(p_token);
  if v_user.id is null or v_user.role <> 'teacher' then
    raise exception 'Solo el profesor puede comentar diagramas.';
  end if;
  update public.cz_diagrams set teacher_feedback = coalesce(p_feedback, '') where id = p_diag_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- 13. RPC: Crear reto personalizado
create or replace function public.cz_create_exercise(
  p_token text,
  p_module_id text,
  p_title text,
  p_prompt text,
  p_sample_input text,
  p_starter_code text,
  p_hint text,
  p_solution text,
  p_tests_json text,
  p_xp integer
)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.cz_users;
  v_id text;
begin
  v_user := public._cz_user_from_token(p_token);
  if v_user.id is null or v_user.role <> 'teacher' then
    raise exception 'Solo el profesor puede crear retos.';
  end if;

  v_id := 'custom-' || substr(encode(gen_random_bytes(4), 'hex'), 1, 8);
  insert into public.cz_custom_exercises (
    id, module_id, title, prompt, sample_input, starter_code, hint, solution, tests_json, xp, created_by
  )
  values (
    v_id,
    p_module_id,
    trim(p_title),
    trim(p_prompt),
    coalesce(p_sample_input, ''),
    coalesce(nullif(p_starter_code, ''), E'INICIO\n  // Tu solución\nFIN'),
    coalesce(p_hint, ''),
    coalesce(p_solution, ''),
    coalesce(p_tests_json, '[]'),
    coalesce(p_xp, 80),
    v_user.id
  );
  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

-- 14. RPC: Eliminar reto personalizado
create or replace function public.cz_delete_exercise(p_token text, p_ex_id text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_user public.cz_users;
begin
  v_user := public._cz_user_from_token(p_token);
  if v_user.id is null or v_user.role <> 'teacher' then
    raise exception 'Solo el profesor puede eliminar retos.';
  end if;
  delete from public.cz_custom_exercises where id = p_ex_id;
  return jsonb_build_object('ok', true);
end;
$$;

-- Permisos de ejecución para el cliente web (anon / authenticated)
grant usage on schema public to anon, authenticated;
grant execute on function public.cz_register(text, text, text, text) to anon, authenticated;
grant execute on function public.cz_login(text, text) to anon, authenticated;
grant execute on function public.cz_logout(text) to anon, authenticated;
grant execute on function public.cz_me(text) to anon, authenticated;
grant execute on function public.cz_get_custom_exercises() to anon, authenticated;
grant execute on function public.cz_save_submission(text, text, text, text, text, integer, text, integer) to anon, authenticated;
grant execute on function public.cz_save_diagram(text, bigint, text, text, text, integer, text) to anon, authenticated;
grant execute on function public.cz_delete_diagram(text, bigint) to anon, authenticated;
grant execute on function public.cz_teacher_overview(text) to anon, authenticated;
grant execute on function public.cz_teacher_feedback_submission(text, bigint, text) to anon, authenticated;
grant execute on function public.cz_teacher_feedback_diagram(text, bigint, text) to anon, authenticated;
grant execute on function public.cz_create_exercise(text, text, text, text, text, text, text, text, text, integer) to anon, authenticated;
grant execute on function public.cz_delete_exercise(text, text) to anon, authenticated;

-- 15. Cuentas iniciales (no sobrescribe si ya existen)
insert into public.cz_users (name, email, password_hash, role)
values
  ('Prof. Jorge Mares', 'profesor@codezero.edu', extensions.crypt('profe123', extensions.gen_salt('bf')), 'teacher'),
  ('Emiliano', 'emiliano@codezero.edu', extensions.crypt('alumno123', extensions.gen_salt('bf')), 'student'),
  ('Ximena', 'ximena@codezero.edu', extensions.crypt('ximena123', extensions.gen_salt('bf')), 'student')
on conflict (email) do nothing;
