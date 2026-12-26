// Each item runs once, in order. Never change one that has been released: add another.
// Amounts are integer centavos. Dates are calendar dates in Philippine time.

const tables = `
create table accounts (
  id text primary key not null,
  name text not null check (length(trim(name)) between 1 and 60),
  name_key text not null, -- the name as compared for duplicates, see names.ts
  kind text not null check (kind in ('bank', 'ewallet', 'cash', 'credit_card')),
  archived_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) strict;
create unique index accounts_active_name on accounts (name_key) where archived_at is null;

create table categories (
  id text primary key not null,
  name text not null check (length(trim(name)) between 1 and 40),
  name_key text not null,
  is_default integer not null default 0 check (is_default in (0, 1)),
  archived_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  check (not (is_default = 1 and archived_at is not null))
) strict;
create unique index categories_active_name on categories (name_key) where archived_at is null;

insert into categories (id, name, name_key, is_default) values
  ('7d1f3c52-0c1e-4a57-9a43-6f0b5c1e0001', 'Food', 'food', 1),
  ('7d1f3c52-0c1e-4a57-9a43-6f0b5c1e0002', 'Fare', 'fare', 1),
  ('7d1f3c52-0c1e-4a57-9a43-6f0b5c1e0003', 'Bills', 'bills', 1),
  ('7d1f3c52-0c1e-4a57-9a43-6f0b5c1e0004', 'Other', 'other', 1);

create table entries (
  id text primary key not null,
  kind text not null check (kind in ('income', 'expense', 'transfer', 'starting_debt')),
  amount integer not null check (amount between 1 and 100000000000000),
  entry_date text not null check (entry_date is date(entry_date)),
  note text check (length(note) <= 500),
  account_id text not null references accounts (id),
  to_account_id text references accounts (id),
  category_id text references categories (id),
  income_type text check (income_type in ('salary', 'bonus', 'extra', 'starting_balance')),
  parent_id text unique references entries (id) on delete cascade,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  constraint fields_match_kind check (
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
) strict;
create index entries_by_date on entries (entry_date desc, created_at desc);
create index entries_by_account on entries (account_id);
create index entries_by_to_account on entries (to_account_id);
create index entries_by_category on entries (category_id);
create unique index entries_one_start_per_account on entries (account_id)
  where kind = 'starting_debt' or income_type = 'starting_balance';

-- Which income paid for which expense. Removing either side removes the tag.
create table allocations (
  expense_id text not null references entries (id) on delete cascade,
  income_id text not null references entries (id) on delete cascade,
  amount integer not null check (amount > 0),
  primary key (expense_id, income_id)
) strict;
create index allocations_by_income on allocations (income_id);

-- Rules that depend on another row cannot be check constraints.
create trigger entries_check_insert before insert on entries begin
  select raise(abort, 'Income must be stored in a bank, e-wallet or cash account.')
    where new.kind = 'income'
      and (select kind from accounts where id = new.account_id) = 'credit_card';
  select raise(abort, 'Only a credit card can start with debt.')
    where new.kind = 'starting_debt'
      and (select kind from accounts where id = new.account_id) <> 'credit_card';
  select raise(abort, 'Only a transfer can have a fee.')
    where new.parent_id is not null
      and (select kind from entries where id = new.parent_id) is not 'transfer';
end;
create trigger entries_check_update before update on entries begin
  select raise(abort, 'The kind of an entry cannot change.') where new.kind <> old.kind;
  select raise(abort, 'Income must be stored in a bank, e-wallet or cash account.')
    where new.kind = 'income'
      and (select kind from accounts where id = new.account_id) = 'credit_card';
end;
create trigger allocations_check_insert before insert on allocations begin
  select raise(abort, 'Only an expense can be tagged to an income.')
    where (select kind from entries where id = new.expense_id) is not 'expense'
      or (select kind from entries where id = new.income_id) is not 'income';
end;
`;

// Balances are always calculated from entries, never stored.
const views = `
create view account_balances as
select a.id as account_id, a.name, a.kind, a.archived_at, a.created_at,
  coalesce(sum(
    case
      when e.to_account_id = a.id then e.amount
      when e.kind = 'income' then e.amount
      else -e.amount
    end
  ), 0) as balance
from accounts a
left join entries e on a.id in (e.account_id, e.to_account_id)
group by a.id;

create view income_remainders as
select x.*, x.amount - x.spent as remaining from (
  select i.id as income_id, i.income_type, i.account_id, i.entry_date, i.note, i.created_at,
    i.amount,
    coalesce((select sum(al.amount) from allocations al where al.income_id = i.id), 0) as spent
  from entries i
  where i.kind = 'income'
) x;

create view income_trace as
select al.income_id, al.expense_id, al.amount as tagged_amount, e.amount as expense_amount,
  e.entry_date, e.note, e.account_id, e.category_id, e.created_at
from allocations al
join entries e on e.id = al.expense_id;

create view untagged_expenses as
select * from (
  select e.id as expense_id, e.entry_date, e.amount as expense_amount,
    e.amount - coalesce((
      select sum(al.amount) from allocations al where al.expense_id = e.id
    ), 0) as untagged_amount
  from entries e
  where e.kind = 'expense'
)
where untagged_amount > 0;

create view money_summary as
select
  coalesce(sum(balance) filter (where kind <> 'credit_card'), 0) as total_money,
  coalesce(-sum(balance) filter (where kind = 'credit_card'), 0) as card_debt
from account_balances;
`;

// The owner's own labels for income. Such an income has the type 'extra' and points to its label,
// because the types in the entries table cannot change without rebuilding it.
const incomeLabels = `
create table income_labels (
  id text primary key not null,
  name text not null check (length(trim(name)) between 1 and 40),
  name_key text not null,
  archived_at text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) strict;
create unique index income_labels_active_name on income_labels (name_key) where archived_at is null;
alter table entries add column label_id text references income_labels (id)
  check (label_id is null or (kind = 'income' and income_type = 'extra'));
create index entries_by_label on entries (label_id);
`;

export const migrations = [tables, views, incomeLabels];
