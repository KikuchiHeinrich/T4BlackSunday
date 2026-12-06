create table public.t4_coffee_totals (
  id smallint primary key check (id = 1),
  total bigint not null default 0 check (total >= 0)
);
insert into public.t4_coffee_totals(id,total) values(1,0);
create table public.t4_coffee_events (
  id uuid primary key,
  created_at timestamptz not null default now()
);
alter table public.t4_coffee_totals enable row level security;
alter table public.t4_coffee_events enable row level security;
revoke all on public.t4_coffee_totals, public.t4_coffee_events from public, anon, authenticated;
grant select, insert, update on public.t4_coffee_totals to service_role;
grant select, insert on public.t4_coffee_events to service_role;
create function public.t4_add_coffees(p_events uuid[])
returns bigint language plpgsql security invoker set search_path = '' as $$
declare added bigint; result bigint;
begin
  if cardinality(p_events) is null or cardinality(p_events) < 1 or cardinality(p_events) > 50
     or array_position(p_events, null) is not null then
    raise exception 'Expected 1 to 50 event IDs' using errcode = '22023';
  end if;
  with inserted as (
    insert into public.t4_coffee_events(id)
    select distinct unnest(p_events)
    on conflict(id) do nothing returning id
  ) select count(*) into added from inserted;
  update public.t4_coffee_totals set total = total + added where id = 1 returning total into result;
  return result;
end;
$$;
revoke all on function public.t4_add_coffees(uuid[]) from public, anon, authenticated;
grant execute on function public.t4_add_coffees(uuid[]) to service_role;

