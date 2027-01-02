// Job: T-3: every SQL column matches a contract field, and the migrations stay owner-only and safe.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { DB_ONLY_COLUMNS, TABLE_SHAPES, toSnake } from '../contract/fields.js';

const dir = new URL('../migrations/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
const sql = files.map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
const code = sql.replace(/--.*$/gm, '').replace(/\r/g, '');

/** Split on commas that sit outside parentheses. */
function splitTopLevel(body) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const ch of body) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current);
  return parts.map((p) => p.trim()).filter(Boolean);
}

/** @returns {Map<string, Set<string>>} table name to its column names */
function parseTables(text) {
  const tables = new Map();
  const re = /create table public\.(\w+)\s*\(/g;
  let m;
  while ((m = re.exec(text))) {
    let depth = 1;
    let i = re.lastIndex;
    while (i < text.length && depth > 0) {
      if (text[i] === '(') depth++;
      if (text[i] === ')') depth--;
      i++;
    }
    const body = text.slice(re.lastIndex, i - 1);
    const columns = new Set();
    for (const item of splitTopLevel(body)) {
      if (/^(unique|primary key|foreign key|constraint|check)\b/i.test(item)) continue;
      columns.add(item.split(/\s+/)[0]);
    }
    tables.set(m[1], columns);
  }
  // Block 6: later migrations add columns with alter table.
  for (const a of text.matchAll(/alter table public\.(\w+) add column (\w+)/g)) tables.get(a[1])?.add(a[2]);
  return tables;
}

const tables = parseTables(code);

test('there are migrations, and each starts with a Job line', () => {
  assert.ok(files.length >= 5, `expected at least 5 migration files, found ${files.length}`);
  for (const f of files) {
    assert.match(readFileSync(new URL(f, dir), 'utf8').split('\n')[0], /^-- Job: .{10,}/, f);
  }
});

test('every table in the migrations is a contract table, and the reverse', () => {
  const contract = Object.values(TABLE_SHAPES).map((s) => s.table).sort();
  assert.deepEqual([...tables.keys()].sort(), contract);
});

test('each table has exactly its contract columns plus its listed database-only columns', () => {
  for (const [shape, { table, fields }] of Object.entries(TABLE_SHAPES)) {
    const expected = new Set([...fields.map(toSnake), ...DB_ONLY_COLUMNS[table]]);
    const actual = tables.get(table);
    assert.ok(actual, `table ${table} (${shape}) is missing`);
    const missing = [...expected].filter((c) => !actual.has(c));
    const extra = [...actual].filter((c) => !expected.has(c));
    assert.deepEqual({ table, missing, extra }, { table, missing: [], extra: [] });
  }
});

test('every table has row level security turned on and none turns it off', () => {
  for (const table of tables.keys()) {
    assert.match(code, new RegExp(`alter table public\\.${table} enable row level security`, 'i'), `${table} needs RLS`);
  }
  assert.doesNotMatch(code, /disable row level security/i);
});

test('no policy is open to everyone and nothing uses security definer or grants to anon or public', () => {
  assert.doesNotMatch(code, /using\s*\(\s*true\s*\)/i);
  assert.doesNotMatch(code, /with check\s*\(\s*true\s*\)/i);
  assert.doesNotMatch(code, /security\s+definer/i);
  assert.doesNotMatch(code, /grant[^;]*\bto\s+(anon|public)\b/i);
});

test('owner tables have owner_id defaulting to auth.uid() and four owner-only policies', () => {
  for (const [table, columns] of tables) {
    if (table === 'usage_counter') continue;
    assert.ok(columns.has('owner_id'), `${table} needs owner_id`);
    assert.match(code, new RegExp(`create table public\\.${table}\\s*\\([\\s\\S]*?owner_id text not null default auth\\.uid\\(\\)`, 'i'), `${table} owner_id default`);
    for (const verb of ['select', 'insert', 'update', 'delete']) {
      assert.match(code, new RegExp(`create policy \\w+ on public\\.${table} for ${verb} to authenticated`, 'i'), `${table} ${verb} policy`);
    }
    assert.match(code, new RegExp(`grant select, insert, update, delete on public\\.${table} to authenticated`, 'i'), `${table} grant`);
  }
});

test('usage_counter is server-only: no policy and no grant of any kind', () => {
  assert.doesNotMatch(code, /create policy[^;]*public\.usage_counter/i);
  assert.doesNotMatch(code, /grant[^;]*public\.usage_counter/i);
  assert.ok(tables.get('usage_counter')?.has('day'));
});

test('outlines have no link to a talk', () => {
  assert.doesNotMatch(code, /create table public\.outline\s*\([\s\S]*?references public\.talk/i);
});

test('segment_rating allows a null rating (a row means used at this gig)', () => {
  assert.match(code, /rating smallint check \(rating is null or rating between 1 and 5\)/i);
});

test('Block 6 constraints: a link to an outline or a segment names the same owner and clears itself when the target goes', () => {
  assert.match(code, /unique \(id, owner_id\)/);
  assert.match(code, /foreign key \(outline_id, owner_id\) references public\.outline \(id, owner_id\) on delete set null \(outline_id\)/);
  assert.match(code, /foreign key \(replaces_segment_id, owner_id\) references public\.segment \(id, owner_id\) on delete set null \(replaces_segment_id\)/);
  assert.match(code, /create index gig_outline_idx on public\.gig \(outline_id, owner_id\)/);
  assert.match(code, /create index segment_replaces_idx on public\.segment \(replaces_segment_id, owner_id\)/);
});
test('Block 7 functions: caller rights, no definer, and each granted only to who may run it', () => {
  for (const name of ['save_talk_version', 'save_gig', 'take_model_call']) {
    assert.match(code, new RegExp(`create function public\\.${name}\\([^)]*\\)[\\s\\S]*?security invoker`, 'i'), `${name} runs with the caller's rights`);
  }
  assert.match(code, /revoke execute on function public\.save_talk_version\(jsonb\) from public, anon;/);
  assert.match(code, /grant execute on function public\.save_talk_version\(jsonb\) to authenticated;/);
  assert.match(code, /revoke execute on function public\.save_gig\(jsonb\) from public, anon;/);
  assert.match(code, /grant execute on function public\.save_gig\(jsonb\) to authenticated;/);
  assert.match(code, /revoke execute on function public\.take_model_call\(date, text\[\], integer\[\]\) from public, anon, authenticated;/);
  assert.match(code, /grant execute on function public\.take_model_call\(date, text\[\], integer\[\]\) to service_role;/);
  assert.doesNotMatch(code, /grant execute on function public\.take_model_call[^;]*\b(anon|authenticated|public)\b/i);
});