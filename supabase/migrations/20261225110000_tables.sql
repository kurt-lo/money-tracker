-- Amounts are integer centavos. Dates are calendar dates in Philippine time.

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  kind text not null check (kind in ('bank', 'ewallet', 'cash', 'credit_card')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, owner_id)
);
create unique index accounts_active_name on public.accounts (owner_id, lower(btrim(name)))
  where archived_at is null;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  is_default boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, owner_id),
  check (not (is_default and archived_at is not null))
);
create unique index categories_active_name on public.categories (owner_id, lower(btrim(name)))
  where archived_at is null;

create table public.entries (
  id uuid primary key,
  owner_id uuid not null references auth.users (id) on delete restrict,
  kind text not null check (kind in ('income', 'expense', 'transfer', 'starting_debt')),
  amount bigint not null check (amount between 1 and 100000000000000),
  entry_date date not null,
  note text check (char_length(note) <= 500),
  account_id uuid not null,
  to_account_id uuid,
  category_id uuid,
  income_type text check (income_type in ('salary', 'bonus', 'extra', 'starting_balance')),
  parent_id uuid unique,
  created_at timestamptz not null default now(),
  unique (id, owner_id),
  foreign key (account_id, owner_id) references public.accounts (id, owner_id),
  foreign key (to_account_id, owner_id) references public.accounts (id, owner_id),
  foreign key (category_id, owner_id) references public.categories (id, owner_id),
  foreign key (parent_id, owner_id) references public.entries (id, owner_id) on delete cascade,
  constraint entries_fields_match_kind check (
    case kind
      when 'income' then income_type is not null
        and to_account_id is null and category_id is null and parent_id is null
      when 'expense' then category_id is not null
        and to_account_id is null and income_type is null
      when 'transfer' then to_account_id is not null and to_account_id <> account_id
        and category_id is null and income_type is null and parent_id is null
      when 'starting_debt' then to_account_id is null
        and category_id is null and income_type is null and parent_id is null
    end
  )
);
create index entries_by_date on public.entries (owner_id, entry_date desc, created_at desc);
create index entries_by_account on public.entries (account_id);
create index entries_by_to_account on public.entries (to_account_id);
create index entries_by_category on public.entries (category_id);
create unique index entries_one_start_per_account on public.entries (account_id)
  where kind = 'starting_debt' or income_type = 'starting_balance';

-- Which income paid for which expense. Removing either side removes the tag.
create table public.allocations (
  expense_id uuid not null,
  income_id uuid not null,
  owner_id uuid not null,
  amount bigint not null check (amount > 0),
  primary key (expense_id, income_id),
  foreign key (expense_id, owner_id) references public.entries (id, owner_id) on delete cascade,
  foreign key (income_id, owner_id) references public.entries (id, owner_id) on delete cascade
);
create index allocations_by_income on public.allocations (income_id);

create table public.sync_status (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  last_synced_at timestamptz not null
);

create schema private;
revoke all on schema private from public;

-- Rules that depend on the account type cannot be ordinary check constraints.
create function private.check_entry_accounts() returns trigger
language plpgsql set search_path = '' as $$
declare
  account_kind text;
begin
  select kind into account_kind from public.accounts where id = new.account_id;
  if new.kind = 'income' and account_kind = 'credit_card' then
    raise exception using errcode = 'MT001',
      message = 'Income must be stored in a bank, e-wallet or cash account.';
  end if;
  if new.kind = 'starting_debt' and account_kind <> 'credit_card' then
    raise exception using errcode = 'MT001',
      message = 'Only a credit card can start with debt.';
  end if;
  return new;
end $$;
create trigger check_entry_accounts before insert or update on public.entries
  for each row execute function private.check_entry_accounts();

create function private.add_default_categories() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.categories (owner_id, name, is_default)
  select new.id, name, true from unnest(array['Food', 'Fare', 'Bills', 'Other']) as name;
  return new;
end $$;
create trigger add_default_categories after insert on auth.users
  for each row execute function private.add_default_categories();

-- Covers an owner who was created before this migration ran.
insert into public.categories (owner_id, name, is_default)
select u.id, name, true
from auth.users u cross join unnest(array['Food', 'Fare', 'Bills', 'Other']) as name;
