-- Balances are always calculated from entries. security_invoker keeps row access rules in force.

create view public.account_balances with (security_invoker = true) as
select a.id as account_id, a.owner_id, a.name, a.kind, a.archived_at,
  coalesce(sum(
    case
      when e.to_account_id = a.id then e.amount
      when e.kind = 'income' then e.amount
      else -e.amount
    end
  ), 0)::bigint as balance
from public.accounts a
left join public.entries e on a.id in (e.account_id, e.to_account_id)
group by a.id;

create view public.income_remainders with (security_invoker = true) as
select i.id as income_id, i.owner_id, i.income_type, i.account_id, i.entry_date, i.note,
  i.created_at, i.amount, t.spent, i.amount - t.spent as remaining
from public.entries i
cross join lateral (
  select coalesce(sum(al.amount), 0)::bigint as spent
  from public.allocations al where al.income_id = i.id
) t
where i.kind = 'income';

create view public.income_trace with (security_invoker = true) as
select al.income_id, al.owner_id, al.expense_id, al.amount as tagged_amount,
  e.amount as expense_amount, e.entry_date, e.note, e.account_id, e.category_id, e.created_at
from public.allocations al
join public.entries e on e.id = al.expense_id;

create view public.untagged_expenses with (security_invoker = true) as
select * from (
  select e.id as expense_id, e.owner_id, e.entry_date, e.amount as expense_amount,
    e.amount - coalesce((
      select sum(al.amount) from public.allocations al where al.expense_id = e.id
    ), 0)::bigint as untagged_amount
  from public.entries e
  where e.kind = 'expense'
) x
where untagged_amount > 0;

create view public.money_summary with (security_invoker = true) as
select owner_id,
  coalesce(sum(balance) filter (where kind <> 'credit_card'), 0)::bigint as total_money,
  coalesce(-sum(balance) filter (where kind = 'credit_card'), 0)::bigint as card_debt
from public.account_balances
group by owner_id;

revoke all on public.account_balances, public.income_remainders, public.income_trace,
  public.untagged_expenses, public.money_summary from public, anon, authenticated;
grant select on public.account_balances, public.income_remainders, public.income_trace,
  public.untagged_expenses, public.money_summary to authenticated;

-- First and last day of a named period, in Philippine time with weeks starting on Monday.
create function public.period_range(p_name text, p_now timestamptz default now())
returns table (from_date date, to_date date)
language plpgsql stable set search_path = '' as $$
declare
  today date := (p_now at time zone 'Asia/Manila')::date;
  week date := date_trunc('week', today::timestamp)::date;
  month date := date_trunc('month', today::timestamp)::date;
begin
  case p_name
    when 'today' then return query select today, today;
    when 'yesterday' then return query select today - 1, today - 1;
    when 'this_week' then return query select week, week + 6;
    when 'last_week' then return query select week - 7, week - 1;
    when 'this_month' then return query select month, (month + interval '1 month')::date - 1;
    when 'last_month' then return query select (month - interval '1 month')::date, month - 1;
    else raise exception using errcode = 'MT001', message = 'Unknown period: ' || p_name;
  end case;
end $$;

-- Spending by category and account between two dates, both included.
create function public.spending_between(p_from date, p_to date)
returns table (category_id uuid, account_id uuid, amount bigint)
language sql stable set search_path = '' as $$
  select e.category_id, e.account_id, sum(e.amount)::bigint
  from public.entries e
  where e.kind = 'expense' and e.entry_date between p_from and p_to
  group by e.category_id, e.account_id
$$;

revoke all on function public.period_range(text, timestamptz),
  public.spending_between(date, date) from public, anon;
grant execute on function public.period_range(text, timestamptz),
  public.spending_between(date, date) to authenticated;
