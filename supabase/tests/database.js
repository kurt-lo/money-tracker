import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const migrations = new URL('../migrations/', import.meta.url);

// The parts of Supabase the migrations rely on, with its permissive default grants.
const supabaseBase = `
  create role anon; create role authenticated;
  create schema auth;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant all on functions to anon, authenticated;`;

/** An empty in-memory database with every migration applied and one owner. */
export async function openDatabase() {
  const pg = await PGlite.create();
  await pg.exec(supabaseBase);
  const early = randomUUID();
  await pg.query('insert into auth.users values ($1)', [early]);
  for (const file of readdirSync(migrations).sort()) {
    await pg.exec(readFileSync(new URL(file, migrations), 'utf8'));
  }
  const owner = randomUUID();
  await pg.query('insert into auth.users values ($1)', [owner]);
  return { pg, owner, early };
}

/** Runs one statement the way an app request would, as the given user or signed out. */
export async function as(pg, user, sql, params = []) {
  return pg.transaction(async (tx) => {
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user ?? '']);
    await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`);
    return (await tx.query(sql, params)).rows;
  });
}

/** A small helper around one owner's records, using readable names instead of IDs. */
export async function openLedger(db) {
  const { pg, owner } = db ?? (await openDatabase());
  const ids = {};
  const id = (name) => (name == null ? null : (ids[name] ??= randomUUID()));
  const run = (sql, params) => as(pg, owner, sql, params);
  const categories = Object.fromEntries(
    (await run('select id, name from public.categories')).map((c) => [c.name, c.id]),
  );
  const tags = (list) => list?.map((t) => ({ income_id: id(t.income), amount: t.amount }));
  const body = (e) => ({
    id: id(e.id), kind: e.kind, amount: e.amount, entry_date: e.date, note: e.note,
    account_id: id(e.account), to_account_id: id(e.to), category_id: categories[e.category],
    income_type: e.type, allocations: tags(e.tags),
    fee: e.fee && { id: id(e.fee.id), amount: e.fee.amount, allocations: tags(e.fee.tags) },
  });
  const nameOf = (uuid) => Object.keys(ids).find((k) => ids[k] === uuid);
  const pick = (rows, key, value) =>
    Object.fromEntries(rows.map((r) => [nameOf(r[key]), Number(r[value])]));

  return {
    pg, owner, id, run, categories,
    async account(name, kind, start = 0) {
      await run('select public.create_account($1, $2, $3, $4, $5)', [id(name), name, kind, start, '2026-10-01']);
      const [entry] = await run(
        "select id from public.entries where account_id = $1 and income_type = 'starting_balance'", [id(name)]);
      if (entry) ids[`start:${name}`] = entry.id;
    },
    create: async (e) => (await run('select public.create_entry($1) as r', [body(e)]))[0].r,
    update: (e) => run('select public.update_entry($1)', [body(e)]),
    remove: (name) => run('select public.delete_entry($1)', [id(name)]),
    balances: async () => pick(await run('select * from public.account_balances'), 'account_id', 'balance'),
    left: async () => pick(await run('select * from public.income_remainders'), 'income_id', 'remaining'),
    count: async (table) => Number((await run(`select count(*) as n from public.${table}`))[0].n),
    async totals() {
      const sum = async (sql) => Number((await run(`select coalesce(sum(x), 0) as n from (${sql}) q(x)`))[0].n);
      const [money] = await run('select * from public.money_summary');
      return {
        totalMoney: Number(money.total_money), cardDebt: Number(money.card_debt),
        unspent: await sum('select remaining from public.income_remainders'),
        untagged: await sum('select untagged_amount from public.untagged_expenses'),
        spent: await sum("select amount from public.spending_between('2000-01-01', '2100-01-01')"),
        startingDebt: await sum("select amount from public.entries where kind = 'starting_debt'"),
      };
    },
  };
}
