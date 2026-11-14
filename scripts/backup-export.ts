/**
 * Read-only Supabase backup export.
 *
 * Usage:  npx tsx scripts/backup-export.ts [label]
 * Output: backups/<timestamp>[_label]/{rooms,room_members,deposits,expenses,expense_shares,
 *         wallet_transactions,settlements,identity,summary}.json
 *
 * Uses only the public (publishable) key and performs SELECTs — it never writes to the database.
 * Set SUPABASE_BACKUP_EMAIL / SUPABASE_BACKUP_PASSWORD to export through an authenticated session
 * (needed for tables that anonymous reads cannot see under RLS).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { DEFAULT_SUPABASE_URL, DEFAULT_SUPABASE_KEY } from '../src/lib/supabase';

const TABLES = [
  'rooms',
  'room_members',
  'deposits',
  'expenses',
  'expense_shares',
  'wallet_transactions',
  'settlements',
] as const;

const label = process.argv[2] ? `_${process.argv[2].replace(/[^a-z0-9_-]/gi, '')}` : '';
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const outDir = join(process.cwd(), 'backups', `${stamp}${label}`);

const supabase = createClient(DEFAULT_SUPABASE_URL, DEFAULT_SUPABASE_KEY, {
  auth: { persistSession: false },
});

const round2 = (n: number) => Math.round(n * 100) / 100;

async function main() {
  const email = process.env.SUPABASE_BACKUP_EMAIL;
  const password = process.env.SUPABASE_BACKUP_PASSWORD;
  let authMode = 'anonymous';
  if (email && password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(`sign-in failed: ${error.message}`);
    authMode = 'authenticated';
    console.log(`session: authenticated as ${email}`);
  } else {
    console.log('session: anonymous (set SUPABASE_BACKUP_EMAIL / SUPABASE_BACKUP_PASSWORD for an authenticated export)');
  }

  mkdirSync(outDir, { recursive: true });
  const counts: Record<string, number> = {};

  for (const table of TABLES) {
    const { data, error } = await supabase.from(table).select('*');
    if (error) throw new Error(`${table}: ${error.message}`);
    writeFileSync(join(outDir, `${table}.json`), JSON.stringify(data ?? [], null, 2), 'utf8');
    counts[table] = data?.length ?? 0;
    console.log(`${table.padEnd(20)} ${counts[table]} rows`);
  }

  const read = (name: string): any[] => {
    try {
      return JSON.parse(readFileSync(join(outDir, `${name}.json`), 'utf8'));
    } catch {
      return [];
    }
  };

  const rooms = read('rooms');
  const members = read('room_members');
  const deposits = read('deposits');
  const expenses = read('expenses');
  const shares = read('expense_shares');
  const walletTx = read('wallet_transactions');
  const settlements = read('settlements');

  const total = (rows: any[], field: string) => round2(rows.reduce((acc, r) => acc + Number(r[field] || 0), 0));
  const commonExpenses = expenses.filter(
    (e) => e.payment_source === 'common_wallet' || e.payment_source === 'common_fund'
  );
  const personalExpenses = expenses.filter((e) => e.payment_source === 'personal_pocket');

  const identity = {
    exportedAt: new Date().toISOString(),
    rooms: rooms.map((r) => ({
      id: r.id,
      name: r.name,
      wallet_custodian_id: r.wallet_custodian_id,
      month_start_day: r.month_start_day,
      monthly_contribution_target: r.monthly_contribution_target,
      created_at: r.created_at,
    })),
    room_members: members.map((m) => ({
      id: m.id,
      room_id: m.room_id,
      name: m.name,
      email: m.email,
      role: m.role,
      is_active: m.is_active,
      profile_id: m.profile_id,
      joined_at: m.joined_at,
    })),
  };

  const summary = {
    exportedAt: new Date().toISOString(),
    authMode,
    counts,
    totals: {
      deposits: total(deposits, 'amount'),
      expenses: total(expenses, 'amount'),
      commonWalletExpenses: total(commonExpenses, 'amount'),
      personalPocketExpenses: total(personalExpenses, 'amount'),
      expenseShares: total(shares, 'share_amount'),
      walletTransactionsNet: total(walletTx, 'amount'),
      settlements: total(settlements, 'amount'),
    },
    dataChecks: {
      allDepositsPositive: deposits.every((d) => Number(d.amount) > 0),
      allExpensesPositive: expenses.every((e) => Number(e.amount) > 0),
      sharesMatchExpenses: round2(total(shares, 'share_amount')) === round2(total(expenses, 'amount')),
      everyExpenseHasShares: expenses.every((e) => shares.some((s) => s.expense_id === e.id)),
      custodianIsMember: rooms.every((r) => members.some((m) => m.id === r.wallet_custodian_id)),
      membersUniquePerRoom: new Set(members.map((m) => `${m.room_id}|${m.email}`)).size === members.length,
    },
  };

  writeFileSync(join(outDir, 'identity.json'), JSON.stringify(identity, null, 2), 'utf8');
  writeFileSync(join(outDir, 'summary.json'), JSON.stringify(summary, null, 2), 'utf8');

  console.log('\nfinancial totals');
  Object.entries(summary.totals).forEach(([key, value]) => console.log(`  ${key.padEnd(24)} ${value}`));
  console.log('\nintegrity checks');
  Object.entries(summary.dataChecks).forEach(([key, value]) => console.log(`  ${key.padEnd(24)} ${value ? 'OK' : 'FAILED'}`));
  console.log(`\nbackup written to: ${outDir}`);
}

main().catch((err) => {
  console.error('BACKUP FAILED:', err.message || err);
  process.exit(1);
});