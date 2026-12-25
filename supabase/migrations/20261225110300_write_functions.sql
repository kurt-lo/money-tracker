-- Every change to the owner's records. Each call is one transaction: it all saves or none does.
-- Error MT001 carries a message that the app can show as it is.

create function private.fail(p_message text) returns void
language plpgsql set search_path = '' as $$
begin
  raise exception using errcode = 'MT001', message = p_message;
end $$;

create function private.pesos(p_amount bigint) returns text
language sql immutable set search_path = '' as $$
  select '₱' || to_char(p_amount / 100.0, 'FM999,999,999,999,990.00')
$$;

create function private.owner() returns uuid
language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then perform private.fail('Sign in first.'); end if;
  return auth.uid();
end $$;

-- An archived account must stay at zero, whatever happens to its old entries.
create function private.check_archived_accounts(p_owner uuid) returns void
language plpgsql set search_path = '' as $$
declare
  account_name text;
begin
  select name into account_name from public.account_balances
    where owner_id = p_owner and archived_at is not null and balance <> 0 limit 1;
  if found then
    perform private.fail(account_name || ' is archived, so its balance must stay at zero.');
  end if;
end $$;

-- Replaces the tags of one expense. Locks the incomes so two saves cannot both use the same money.
create function private.set_allocations(p_owner uuid, p_expense uuid, p_tags jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  expense_amount bigint;
  tagged bigint;
  short record;
begin
  delete from public.allocations where expense_id = p_expense and owner_id = p_owner;
  if p_tags is null or jsonb_typeof(p_tags) = 'null' or jsonb_array_length(p_tags) = 0 then
    return;
  end if;

  perform 1 from public.entries
    where owner_id = p_owner and kind = 'income'
      and id in (select (t ->> 'income_id')::uuid from jsonb_array_elements(p_tags) t)
    order by id for update;

  if exists (
    select 1 from jsonb_array_elements(p_tags) t
    where not exists (
      select 1 from public.entries i
      where i.id = (t ->> 'income_id')::uuid and i.owner_id = p_owner and i.kind = 'income'
    )
  ) then
    perform private.fail('The income for this expense no longer exists.');
  end if;

  select amount into expense_amount from public.entries where id = p_expense;
  select sum((t ->> 'amount')::bigint) into tagged from jsonb_array_elements(p_tags) t;
  if tagged > expense_amount then
    perform private.fail('The tagged amounts are more than the expense.');
  end if;

  insert into public.allocations (expense_id, income_id, owner_id, amount)
  select p_expense, (t ->> 'income_id')::uuid, p_owner, (t ->> 'amount')::bigint
  from jsonb_array_elements(p_tags) t;

  select i.entry_date, i.amount - sum(al.amount) + max(mine.amount) as available into short
  from public.allocations mine
  join public.entries i on i.id = mine.income_id
  join public.allocations al on al.income_id = i.id
  where mine.expense_id = p_expense
  group by i.id, i.entry_date, i.amount
  having sum(al.amount) > i.amount
  limit 1;
  if found then
    perform private.fail(format('The income from %s has only %s left.',
      to_char(short.entry_date, 'FMMonth FMDD'), private.pesos(short.available::bigint)));
  end if;
end $$;

-- Adds, changes or removes the fee that belongs to a transfer.
create function private.set_fee(p_owner uuid, p_transfer uuid, p_fee jsonb) returns void
language plpgsql set search_path = '' as $$
declare
  fee_id uuid;
begin
  if p_fee is null or jsonb_typeof(p_fee) = 'null' then
    delete from public.entries where parent_id = p_transfer and owner_id = p_owner;
    return;
  end if;
  insert into public.entries
    (id, owner_id, kind, amount, entry_date, note, account_id, category_id, parent_id)
  select (p_fee ->> 'id')::uuid, p_owner, 'expense', (p_fee ->> 'amount')::bigint,
    t.entry_date, 'Transfer fee', t.account_id, c.id, t.id
  from public.entries t
  join public.categories c on c.owner_id = p_owner and c.is_default and c.name = 'Other'
  where t.id = p_transfer
  on conflict (parent_id) do update set amount = excluded.amount,
    entry_date = excluded.entry_date, account_id = excluded.account_id
  returning id into fee_id;
  perform private.set_allocations(p_owner, fee_id, p_fee -> 'allocations');
end $$;

create function private.check_active(p_owner uuid, p_entry jsonb) returns void
language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from public.accounts where owner_id = p_owner and archived_at is not null
      and id in ((p_entry ->> 'account_id')::uuid, (p_entry ->> 'to_account_id')::uuid)
  ) then
    perform private.fail('That account is archived.');
  end if;
  if exists (
    select 1 from public.categories where owner_id = p_owner and archived_at is not null
      and id = (p_entry ->> 'category_id')::uuid
  ) then
    perform private.fail('That category is archived.');
  end if;
end $$;

-- Returns 'created', or 'exists' when the phone sends the same entry again.
create function public.create_entry(p_entry jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.owner();
  entry_id uuid := (p_entry ->> 'id')::uuid;
  entry_kind text := p_entry ->> 'kind';
begin
  if entry_kind is null or entry_kind not in ('income', 'expense', 'transfer') then
    perform private.fail('Choose expense, income or transfer.');
  end if;
  if p_entry ->> 'income_type' = 'starting_balance' then
    perform private.fail('A starting balance is set when the account is created.');
  end if;

  if exists (select 1 from public.entries where id = entry_id and owner_id = me) then
    return 'exists';
  end if;
  perform private.check_active(me, p_entry);

  insert into public.entries (id, owner_id, kind, amount, entry_date, note, account_id,
    to_account_id, category_id, income_type)
  values (entry_id, me, entry_kind, (p_entry ->> 'amount')::bigint,
    (p_entry ->> 'entry_date')::date, nullif(btrim(p_entry ->> 'note'), ''),
    (p_entry ->> 'account_id')::uuid, (p_entry ->> 'to_account_id')::uuid,
    (p_entry ->> 'category_id')::uuid, p_entry ->> 'income_type')
  on conflict (id) do nothing;
  if not found then
    -- Another copy of the same request finished first.
    if exists (select 1 from public.entries where id = entry_id and owner_id = me) then
      return 'exists';
    end if;
    perform private.fail('This entry ID is already in use.');
  end if;

  if entry_kind = 'expense' then
    perform private.set_allocations(me, entry_id, p_entry -> 'allocations');
  elsif entry_kind = 'transfer' then
    perform private.set_fee(me, entry_id, p_entry -> 'fee');
  end if;
  return 'created';
end $$;

-- Replaces the details of an existing entry. Its kind never changes.
create function public.update_entry(p_entry jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.owner();
  old public.entries;
  new_amount bigint := (p_entry ->> 'amount')::bigint;
  used bigint;
begin
  select * into old from public.entries
    where id = (p_entry ->> 'id')::uuid and owner_id = me for update;
  if not found then perform private.fail('This entry no longer exists.'); end if;
  if old.parent_id is not null then
    perform private.fail('Change this fee by editing its transfer.');
  end if;

  if old.kind = 'income' then
    select coalesce(sum(amount), 0) into used from public.allocations where income_id = old.id;
    if new_amount < used then
      perform private.fail(private.pesos(used) || ' of this income is already used.');
    end if;
  end if;

  if old.kind = 'starting_debt' or old.income_type = 'starting_balance' then
    -- A starting amount stays with its account.
    update public.entries set amount = new_amount,
      entry_date = (p_entry ->> 'entry_date')::date,
      note = nullif(btrim(p_entry ->> 'note'), '')
    where id = old.id;
  else
    if p_entry ->> 'income_type' = 'starting_balance' then
      perform private.fail('A starting balance is set when the account is created.');
    end if;
    update public.entries set amount = new_amount,
      entry_date = (p_entry ->> 'entry_date')::date,
      note = nullif(btrim(p_entry ->> 'note'), ''),
      account_id = (p_entry ->> 'account_id')::uuid,
      to_account_id = (p_entry ->> 'to_account_id')::uuid,
      category_id = (p_entry ->> 'category_id')::uuid,
      income_type = p_entry ->> 'income_type'
    where id = old.id;
  end if;

  if old.kind = 'expense' then
    perform private.set_allocations(me, old.id, p_entry -> 'allocations');
  elsif old.kind = 'transfer' then
    perform private.set_fee(me, old.id, p_entry -> 'fee');
  end if;
  perform private.check_archived_accounts(me);
end $$;

-- Deleting an income leaves its expenses in place, untagged.
create function public.delete_entry(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.owner();
begin
  if exists (
    select 1 from public.entries where id = p_id and owner_id = me and parent_id is not null
  ) then
    perform private.fail('Remove this fee by editing its transfer.');
  end if;
  delete from public.entries where id = p_id and owner_id = me;
  perform private.check_archived_accounts(me);
end $$;

-- p_starting_amount is money held, or for a credit card, money already owed.
create function public.create_account(
  p_id uuid, p_name text, p_kind text, p_starting_amount bigint default 0, p_date date default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.owner();
begin
  insert into public.accounts (id, owner_id, name, kind) values (p_id, me, btrim(p_name), p_kind);
  if coalesce(p_starting_amount, 0) <> 0 then
    insert into public.entries (id, owner_id, kind, amount, entry_date, account_id, income_type)
    values (gen_random_uuid(), me,
      case when p_kind = 'credit_card' then 'starting_debt' else 'income' end,
      p_starting_amount, coalesce(p_date, (now() at time zone 'Asia/Manila')::date), p_id,
      case when p_kind = 'credit_card' then null else 'starting_balance' end);
  end if;
exception when unique_violation then
  perform private.fail('You already have an account with that name.');
end $$;

create function public.rename_account(p_id uuid, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.accounts set name = btrim(p_name) where id = p_id and owner_id = private.owner();
  if not found then perform private.fail('This account no longer exists.'); end if;
exception when unique_violation then
  perform private.fail('You already have an account with that name.');
end $$;

create function public.archive_account(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.owner();
  current_balance bigint;
begin
  perform 1 from public.accounts where id = p_id and owner_id = me for update;
  if not found then perform private.fail('This account no longer exists.'); end if;
  select balance into current_balance from public.account_balances where account_id = p_id;
  if current_balance <> 0 then
    perform private.fail('The balance must be zero before you archive this account.');
  end if;
  update public.accounts set archived_at = now() where id = p_id and archived_at is null;
end $$;

create function public.create_category(p_id uuid, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.categories (id, owner_id, name) values (p_id, private.owner(), btrim(p_name));
exception when unique_violation then
  perform private.fail('You already have a category with that name.');
end $$;

create function public.rename_category(p_id uuid, p_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.categories set name = btrim(p_name)
    where id = p_id and owner_id = private.owner() and not is_default;
  if not found then perform private.fail('Only categories you added can be renamed.'); end if;
exception when unique_violation then
  perform private.fail('You already have a category with that name.');
end $$;

create function public.archive_category(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.categories set archived_at = now()
    where id = p_id and owner_id = private.owner() and not is_default;
  if not found then perform private.fail('Only categories you added can be archived.'); end if;
end $$;

-- Called after the phone has sent everything it was holding.
create function public.mark_synced() returns timestamptz
language sql security definer set search_path = '' as $$
  insert into public.sync_status (owner_id, last_synced_at) values (private.owner(), now())
  on conflict (owner_id) do update set last_synced_at = excluded.last_synced_at
  returning last_synced_at
$$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.create_entry(jsonb), public.update_entry(jsonb),
  public.delete_entry(uuid), public.create_account(uuid, text, text, bigint, date),
  public.rename_account(uuid, text), public.archive_account(uuid),
  public.create_category(uuid, text), public.rename_category(uuid, text),
  public.archive_category(uuid), public.mark_synced() from public, anon;
grant execute on function public.create_entry(jsonb), public.update_entry(jsonb),
  public.delete_entry(uuid), public.create_account(uuid, text, text, bigint, date),
  public.rename_account(uuid, text), public.archive_account(uuid),
  public.create_category(uuid, text), public.rename_category(uuid, text),
  public.archive_category(uuid), public.mark_synced() to authenticated;
