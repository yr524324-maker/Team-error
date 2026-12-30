create table if not exists public.deleted_tickets (
  id text primary key,
  deleted_at timestamptz default now()
);
alter table public.deleted_tickets enable row level security;

create or replace function public.remember_deleted_ticket()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.deleted_tickets (id) values (old.id) on conflict do nothing;
  return old;
end $$;

create or replace function public.block_deleted_ticket()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.deleted_tickets where id = new.id) then
    return null;
  end if;
  return new;
end $$;

drop trigger if exists remember_deleted_ticket on public.tickets;
create trigger remember_deleted_ticket after delete on public.tickets
for each row execute function public.remember_deleted_ticket();

drop trigger if exists block_deleted_ticket on public.tickets;
create trigger block_deleted_ticket before insert on public.tickets
for each row execute function public.block_deleted_ticket();
