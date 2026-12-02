-- =====================================================================
--  017: воронка онлайн-записи
--  Страница записи отмечает шаги: открыл ссылку → выбрал услугу →
--  выбрал время → записался. Владелец видит, на каком шаге уходят клиенты.
--  Хранится только шаг и случайный номер визита — без имён и телефонов.
-- =====================================================================
create table if not exists public.funnel_events (
  id          bigint generated always as identity primary key,
  business_id uuid not null references public.businesses(id) on delete cascade,
  visit_id    text not null check (length(visit_id) between 8 and 64),
  step        text not null check (step in ('open', 'service', 'time', 'booked')),
  created_at  timestamptz not null default now(),
  unique (business_id, visit_id, step)
);
create index if not exists funnel_events_biz_time on public.funnel_events (business_id, created_at);

alter table public.funnel_events enable row level security;
drop policy if exists fe_owner on public.funnel_events;
create policy fe_owner on public.funnel_events for select to authenticated using (public.is_owner(business_id));

-- Отметить шаг (вызывает страница записи, без входа). Повтор того же шага в том же визите не считается.
create or replace function public.track_step(p_slug text, p_visit text, p_step text) returns void
language plpgsql security definer set search_path = public as $$
declare v_biz uuid;
begin
  if p_step not in ('open', 'service', 'time', 'booked') or length(coalesce(p_visit, '')) not between 8 and 64 then return; end if;
  select id into v_biz from public.businesses where slug = p_slug;
  if v_biz is null then return; end if;
  insert into public.funnel_events (business_id, visit_id, step) values (v_biz, p_visit, p_step)
  on conflict do nothing;
end $$;

-- Воронка для владельца за период: сколько визитов дошло до каждого шага и сколько онлайн-клиентов пришло.
create or replace function public.owner_funnel(p_from timestamptz, p_to timestamptz) returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'open',    (select count(distinct visit_id) from public.funnel_events where step = 'open'    and created_at >= p_from and created_at < p_to),
    'service', (select count(distinct visit_id) from public.funnel_events where step = 'service' and created_at >= p_from and created_at < p_to),
    'time',    (select count(distinct visit_id) from public.funnel_events where step = 'time'    and created_at >= p_from and created_at < p_to),
    'booked',  (select count(distinct visit_id) from public.funnel_events where step = 'booked'  and created_at >= p_from and created_at < p_to),
    'came',    (select count(*) from public.bookings where source = 'online' and status = 'done' and created_at >= p_from and created_at < p_to))
$$;

revoke execute on function public.track_step(text, text, text) from public;
grant execute on function public.track_step(text, text, text) to anon, authenticated;
revoke execute on function public.owner_funnel(timestamptz, timestamptz) from public, anon;
grant execute on function public.owner_funnel(timestamptz, timestamptz) to authenticated;
