-- The app may read the owner's rows. Every write goes through a function.

alter table public.accounts enable row level security;
alter table public.categories enable row level security;
alter table public.entries enable row level security;
alter table public.allocations enable row level security;
alter table public.sync_status enable row level security;

revoke all on public.accounts, public.categories, public.entries, public.allocations,
  public.sync_status from public, anon, authenticated;
grant select on public.accounts, public.categories, public.entries, public.allocations,
  public.sync_status to authenticated;

create policy owner_reads on public.accounts for select to authenticated
  using (owner_id = (select auth.uid()));
create policy owner_reads on public.categories for select to authenticated
  using (owner_id = (select auth.uid()));
create policy owner_reads on public.entries for select to authenticated
  using (owner_id = (select auth.uid()));
create policy owner_reads on public.allocations for select to authenticated
  using (owner_id = (select auth.uid()));
create policy owner_reads on public.sync_status for select to authenticated
  using (owner_id = (select auth.uid()));
