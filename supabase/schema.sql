-- ============================================================================
-- EVOX Training - Esquema inicial para Supabase (PostgreSQL + RLS)
-- Versión 1: Web Funcional (Entrenador + Alumno)
-- ============================================================================

-- Extensiones útiles
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PERFILES Y ROLES
-- Vinculado a auth.users de Supabase Auth
-- ----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null check (role in ('trainer', 'student')) default 'student',
  status text not null check (status in ('pending', 'active', 'inactive')) default 'pending',
  phone text,
  birth_date date,
  avatar_url text,
  privacy_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Función helper para verificar si el usuario autenticado es entrenador activo
create or replace function public.is_trainer()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'trainer'
      and status = 'active'
  );
$$;

-- Trigger para crear perfil automáticamente al registrarse en Supabase Auth
-- Por seguridad, todo registro nuevo inicia siempre como alumno pendiente
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, status, privacy_accepted_at)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', 'Usuario'),
    'student',
    'pending',
    now()
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Bloquear que un alumno modifique su propio role o status
create or replace function public.protect_profile_role_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.role is distinct from old.role or new.status is distinct from old.status) then
    if auth.uid() is not null and not public.is_trainer() then
      raise exception 'Solo un entrenador activo puede modificar rol o estado';
    end if;
  end if;
  return new;
end;
$$;

create trigger on_profile_protect_role_status
  before update on public.profiles
  for each row execute function public.protect_profile_role_status();

-- RPC segura para que alumnos obtengan solo id, nombre y foto de entrenadores activos
create or replace function public.get_active_trainers()
returns table (id uuid, full_name text, avatar_url text)
language sql
security definer
set search_path = public
stable
as $$
  select p.id, p.full_name, p.avatar_url
  from public.profiles p
  where p.role = 'trainer'
    and p.status = 'active'
    and auth.uid() is not null;
$$;

-- ----------------------------------------------------------------------------
-- 2. BIBLIOTECA DE EJERCICIOS
-- ----------------------------------------------------------------------------
create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  muscle_group text not null,
  description text,
  youtube_url text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. RUTINAS Y DÍAS DE ENTRENAMIENTO
-- ----------------------------------------------------------------------------
create table public.routines (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.profiles(id) on delete cascade,
  trainer_id uuid references public.profiles(id) on delete set null,
  title text not null,
  goal text,
  is_template boolean not null default false,
  is_active boolean not null default true,
  start_date date,
  end_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.routine_days (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references public.routines(id) on delete cascade,
  day_number int not null,
  name text not null, -- ej: "Día 1 - Torso"
  notes text
);

create table public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  routine_day_id uuid not null references public.routine_days(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete restrict,
  order_index int not null default 1,
  target_sets int not null default 3,
  target_reps text not null default '10-12',
  target_weight_kg numeric(6,2),
  rest_seconds int default 90,
  notes text
);

-- ----------------------------------------------------------------------------
-- 4. REGISTRO DE ENTRENAMIENTOS (ALUMNO)
-- ----------------------------------------------------------------------------
create table public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  routine_day_id uuid references public.routine_days(id) on delete set null,
  performed_at timestamptz not null default now(),
  duration_minutes int,
  notes text
);

create table public.workout_set_logs (
  id uuid primary key default gen_random_uuid(),
  workout_log_id uuid not null references public.workout_logs(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete restrict,
  set_number int not null,
  reps_done int not null,
  weight_kg numeric(6,2) not null default 0,
  rpe numeric(3,1)
);

-- ----------------------------------------------------------------------------
-- 5. MEDIDAS CORPORALES Y PESO
-- ----------------------------------------------------------------------------
create table public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  measured_at date not null default current_date,
  weight_kg numeric(5,2),
  waist_cm numeric(5,2),
  chest_cm numeric(5,2),
  arm_cm numeric(5,2),
  thigh_cm numeric(5,2),
  hip_cm numeric(5,2),
  notes text,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. CHAT INTERNO (SUPABASE REALTIME)
-- ----------------------------------------------------------------------------
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  content text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 7. NOTIFICACIONES IN-APP
-- ----------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text,
  type text not null check (type in ('routine', 'message', 'workout', 'system')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- SEGURIDAD: ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.exercises enable row level security;
alter table public.routines enable row level security;
alter table public.routine_days enable row level security;
alter table public.routine_exercises enable row level security;
alter table public.workout_logs enable row level security;
alter table public.workout_set_logs enable row level security;
alter table public.body_measurements enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;

-- PROFILES
create policy "Ver propio perfil o entrenador ve todos"
  on public.profiles for select
  using (auth.uid() = id or public.is_trainer());

create policy "Actualizar propio perfil o entrenador actualiza cualquiera"
  on public.profiles for update
  using (auth.uid() = id or public.is_trainer())
  with check (auth.uid() = id or public.is_trainer());

-- EXERCISES (todos los usuarios autenticados ven, solo entrenador edita)
create policy "Usuarios autenticados leen ejercicios"
  on public.exercises for select
  using (auth.role() = 'authenticated');

create policy "Solo entrenador gestiona ejercicios"
  on public.exercises for all
  using (public.is_trainer())
  with check (public.is_trainer());

-- ROUTINES
create policy "Alumno ve sus rutinas o entrenador ve todas"
  on public.routines for select
  using (student_id = auth.uid() or public.is_trainer());

create policy "Solo entrenador gestiona rutinas"
  on public.routines for all
  using (public.is_trainer())
  with check (public.is_trainer());

-- ROUTINE DAYS & EXERCISES
create policy "Ver días de rutinas propias o entrenador ve todos"
  on public.routine_days for select
  using (
    public.is_trainer() or exists (
      select 1 from public.routines r
      where r.id = routine_id and r.student_id = auth.uid()
    )
  );

create policy "Solo entrenador gestiona días de rutina"
  on public.routine_days for all
  using (public.is_trainer())
  with check (public.is_trainer());

create policy "Ver ejercicios de rutinas propias o entrenador ve todos"
  on public.routine_exercises for select
  using (
    public.is_trainer() or exists (
      select 1 from public.routine_days rd
      join public.routines r on r.id = rd.routine_id
      where rd.id = routine_day_id and r.student_id = auth.uid()
    )
  );

create policy "Solo entrenador gestiona ejercicios de rutina"
  on public.routine_exercises for all
  using (public.is_trainer())
  with check (public.is_trainer());

-- WORKOUT LOGS
create policy "Alumno gestiona sus entrenamientos y entrenador los ve"
  on public.workout_logs for select
  using (student_id = auth.uid() or public.is_trainer());

create policy "Alumno registra sus entrenamientos"
  on public.workout_logs for insert
  with check (student_id = auth.uid());

create policy "Alumno actualiza sus entrenamientos"
  on public.workout_logs for update
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

create policy "Alumno elimina sus entrenamientos"
  on public.workout_logs for delete
  using (student_id = auth.uid());

create policy "Alumno o entrenador ven series"
  on public.workout_set_logs for select
  using (
    public.is_trainer() or exists (
      select 1 from public.workout_logs wl
      where wl.id = workout_log_id and wl.student_id = auth.uid()
    )
  );

create policy "Alumno registra series en sus entrenamientos"
  on public.workout_set_logs for insert
  with check (
    exists (
      select 1 from public.workout_logs wl
      where wl.id = workout_log_id and wl.student_id = auth.uid()
    )
  );

create policy "Alumno actualiza series en sus entrenamientos"
  on public.workout_set_logs for update
  using (
    exists (
      select 1 from public.workout_logs wl
      where wl.id = workout_log_id and wl.student_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workout_logs wl
      where wl.id = workout_log_id and wl.student_id = auth.uid()
    )
  );

create policy "Alumno elimina series en sus entrenamientos"
  on public.workout_set_logs for delete
  using (
    exists (
      select 1 from public.workout_logs wl
      where wl.id = workout_log_id and wl.student_id = auth.uid()
    )
  );

-- BODY MEASUREMENTS
create policy "Alumno gestiona sus medidas y entrenador las ve"
  on public.body_measurements for select
  using (student_id = auth.uid() or public.is_trainer());

create policy "Alumno registra sus medidas"
  on public.body_measurements for insert
  with check (student_id = auth.uid());

create policy "Alumno edita/borra sus medidas"
  on public.body_measurements for update
  using (student_id = auth.uid());

create policy "Alumno elimina sus medidas"
  on public.body_measurements for delete
  using (student_id = auth.uid());

-- MESSAGES
create policy "Ver mensajes donde participa el usuario"
  on public.messages for select
  using (sender_id = auth.uid() or receiver_id = auth.uid());

create policy "Enviar mensajes como usuario autenticado"
  on public.messages for insert
  with check (sender_id = auth.uid());

create policy "Marcar como leídos mensajes recibidos"
  on public.messages for update
  using (receiver_id = auth.uid());

-- NOTIFICATIONS
create policy "Ver y actualizar propias notificaciones"
  on public.notifications for select
  using (user_id = auth.uid());

create policy "Marcar propias notificaciones como leídas"
  on public.notifications for update
  using (user_id = auth.uid());

create policy "Eliminar propias notificaciones"
  on public.notifications for delete
  using (user_id = auth.uid());

create policy "Insertar notificaciones permitidas"
  on public.notifications for insert
  with check (
    public.is_trainer()
    or exists (
      select 1 from public.profiles p
      where p.id = user_id
        and p.role = 'trainer'
        and p.status = 'active'
    )
  );

-- Eliminar propia cuenta y todos los datos personales (Ley 21.719)
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

-- Crear rutina completa con días y ejercicios de forma atómica (transaccional)
create or replace function public.create_routine_with_days(
  p_title text,
  p_goal text,
  p_student_id uuid,
  p_days jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_routine_id uuid;
  v_day jsonb;
  v_day_id uuid;
  v_ex jsonb;
  v_day_idx int := 0;
  v_ex_idx int;
begin
  if not public.is_trainer() then
    raise exception 'Solo un entrenador activo puede crear rutinas';
  end if;

  insert into public.routines (title, goal, student_id, trainer_id, is_template, is_active)
  values (
    trim(p_title),
    nullif(trim(coalesce(p_goal, '')), ''),
    p_student_id,
    auth.uid(),
    p_student_id is null,
    true
  )
  returning id into v_routine_id;

  for v_day in select * from jsonb_array_elements(coalesce(p_days, '[]'::jsonb))
  loop
    v_day_idx := v_day_idx + 1;
    insert into public.routine_days (routine_id, day_number, name, notes)
    values (
      v_routine_id,
      v_day_idx,
      coalesce(nullif(trim(v_day->>'name'), ''), 'Día ' || v_day_idx),
      nullif(trim(coalesce(v_day->>'notes', '')), '')
    )
    returning id into v_day_id;

    v_ex_idx := 0;
    for v_ex in select * from jsonb_array_elements(coalesce(v_day->'exercises', '[]'::jsonb))
    loop
      v_ex_idx := v_ex_idx + 1;
      insert into public.routine_exercises (
        routine_day_id,
        exercise_id,
        order_index,
        target_sets,
        target_reps,
        target_weight_kg,
        rest_seconds,
        notes
      )
      values (
        v_day_id,
        (v_ex->>'exercise_id')::uuid,
        v_ex_idx,
        coalesce((v_ex->>'target_sets')::int, 3),
        coalesce(nullif(v_ex->>'target_reps', ''), '10-12'),
        nullif(v_ex->>'target_weight_kg', '')::numeric,
        coalesce((v_ex->>'rest_seconds')::int, 90),
        nullif(trim(coalesce(v_ex->>'notes', '')), '')
      );
    end loop;
  end loop;

  if p_student_id is not null then
    insert into public.notifications (user_id, title, body, type)
    values (
      p_student_id,
      'Nueva rutina asignada',
      'Tu entrenador te asignó la rutina "' || trim(p_title) || '".',
      'routine'
    );
  end if;

  return v_routine_id;
end;
$$;

-- ============================================================================
-- ÍNDICES RECOMENDADOS
-- ============================================================================
create index idx_routines_student on public.routines(student_id);
create index idx_workout_logs_student on public.workout_logs(student_id, performed_at desc);
create index idx_measurements_student on public.body_measurements(student_id, measured_at desc);
create index idx_messages_participants on public.messages(sender_id, receiver_id, created_at desc);
create index idx_notifications_user on public.notifications(user_id, is_read, created_at desc);

-- ============================================================================
-- STORAGE: AVATARES DE PERFIL
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "Avatares visibles públicamente"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Usuario sube su propio avatar"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Usuario actualiza su propio avatar"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Usuario elimina su propio avatar"
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
