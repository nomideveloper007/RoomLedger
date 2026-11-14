import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Wallet, Users, PieChart, FileText, LayoutGrid } from 'lucide-react';
import { SAMPLE_BREAKDOWN, SAMPLE_MEMBERS, SAMPLE_REGISTER, SAMPLE_TRANSACTIONS } from './content';

const rs = (value: number) => `Rs ${Math.abs(value).toLocaleString('en-US')}`;

export const SampleBadge: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#64748B] ${className}`.trim()}
  >
    <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED]" />
    Sample preview
  </span>
);

const WindowDots: React.FC = () => (
  <div className="flex items-center gap-1.5" aria-hidden="true">
    <span className="w-2.5 h-2.5 rounded-full bg-[#FECACA]" />
    <span className="w-2.5 h-2.5 rounded-full bg-[#FDE68A]" />
    <span className="w-2.5 h-2.5 rounded-full bg-[#BBF7D0]" />
  </div>
);

/** Hero product mockup. Illustrative data only — never a real room. */
export const DashboardPreview: React.FC = () => (
  <div className="relative">
    <div className="pointer-events-none absolute -inset-6 rounded-[40px] bg-gradient-to-tr from-[#EEF2FF] via-white to-[#F5F3FF] blur-2xl" />
    <div className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_36px_80px_-32px_rgba(15,23,42,0.35)]">
      {/* Window chrome */}
      <div className="flex items-center justify-between gap-3 border-b border-[#EEF2F7] bg-[#FCFDFF] px-4 py-3">
        <div className="flex items-center gap-3">
          <WindowDots />
          <span className="hidden sm:inline text-[11px] font-semibold text-[#64748B]">RoomLedger · Sample Room</span>
          <span className="sm:hidden text-[11px] font-semibold text-[#64748B]">Sample Room</span>
        </div>
        <SampleBadge />
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Balance + monthly stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 rounded-xl bg-gradient-to-br from-[#4338CA] to-[#7C3AED] p-4 text-white">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/70">Common wallet</p>
              <Wallet className="w-4 h-4 text-white/70" />
            </div>
            <p className="mt-2 text-2xl font-extrabold tracking-tight tabular-nums">{rs(12450)}</p>
            <p className="mt-1 text-[10px] text-white/70">+ {rs(15000)} contributed this month</p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">Contributions</p>
            <p className="mt-1 text-base font-bold text-[#0F172A] tabular-nums">{rs(45000)}</p>
          </div>
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">Expenses</p>
            <p className="mt-1 text-base font-bold text-[#0F172A] tabular-nums">{rs(32550)}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-5">
          {/* Transactions */}
          <div className="sm:col-span-3 rounded-xl border border-[#E2E8F0] p-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-[11px] font-bold text-[#0F172A]">Recent transactions</p>
              <span className="text-[10px] text-[#94A3B8]">This month</span>
            </div>
            <ul className="space-y-2">
              {SAMPLE_TRANSACTIONS.map((tx) => (
                <li key={tx.title} className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                      tx.type === 'in' ? 'bg-[#DCFCE7] text-[#16A34A]' : 'bg-[#FEE2E2] text-[#DC2626]'
                    }`}
                  >
                    {tx.type === 'in' ? (
                      <ArrowDownLeft className="w-3 h-3" />
                    ) : (
                      <ArrowUpRight className="w-3 h-3" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-semibold text-[#0F172A]">{tx.title}</span>
                    <span className="block truncate text-[10px] text-[#94A3B8]">{tx.meta}</span>
                  </span>
                  <span
                    className={`text-[11px] font-bold tabular-nums ${
                      tx.type === 'in' ? 'text-[#16A34A]' : 'text-[#334155]'
                    }`}
                  >
                    {tx.type === 'in' ? '+' : '−'} {rs(tx.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Members + breakdown */}
          <div className="sm:col-span-2 space-y-3">
            <div className="rounded-xl border border-[#E2E8F0] p-3">
              <p className="text-[11px] font-bold text-[#0F172A] mb-2">Member balances</p>
              <ul className="space-y-1.5">
                {SAMPLE_MEMBERS.map((member) => (
                  <li key={member.name} className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#EEF2FF] text-[8px] font-bold text-[#4338CA]">
                      {member.initials}
                    </span>
                    <span className="flex-1 truncate text-[10px] font-medium text-[#475569]">{member.name}</span>
                    <span
                      className={`text-[10px] font-bold tabular-nums ${
                        member.state === 'owed' ? 'text-[#16A34A]' : 'text-[#DC2626]'
                      }`}
                    >
                      {member.amount > 0 ? '+' : '−'} {rs(member.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] p-3">
              <p className="text-[11px] font-bold text-[#0F172A] mb-2">Expense breakdown</p>
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                {SAMPLE_BREAKDOWN.map((slice) => (
                  <span key={slice.label} style={{ width: `${slice.value}%`, backgroundColor: slice.color }} />
                ))}
              </div>
              <ul className="mt-2 grid grid-cols-2 gap-1">
                {SAMPLE_BREAKDOWN.map((slice) => (
                  <li key={slice.label} className="flex items-center gap-1 text-[9px] text-[#64748B]">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: slice.color }} />
                    {slice.label}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const MockCard: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({
  icon,
  title,
  children,
}) => (
  <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-[0_18px_40px_-28px_rgba(15,23,42,0.4)]">
    <div className="flex items-center justify-between gap-2 border-b border-[#EEF2F7] bg-[#FCFDFF] px-4 py-2.5">
      <div className="flex items-center gap-2 text-[11px] font-bold text-[#0F172A]">
        <span className="text-[#4338CA]">{icon}</span>
        {title}
      </div>
      <SampleBadge />
    </div>
    <div className="p-4">{children}</div>
  </div>
);

/** Expense register mockup. */
export const RegisterPreview: React.FC = () => (
  <MockCard icon={<LayoutGrid className="w-3.5 h-3.5" />} title="Expense register">
    <div className="overflow-hidden rounded-lg border border-[#E2E8F0]">
      <table className="w-full text-left">
        <thead className="bg-[#F8FAFC] text-[9px] uppercase tracking-wider text-[#94A3B8]">
          <tr>
            <th className="px-2.5 py-1.5 font-bold">Date</th>
            <th className="px-2.5 py-1.5 font-bold">Item</th>
            <th className="px-2.5 py-1.5 font-bold">Paid by</th>
            <th className="px-2.5 py-1.5 font-bold text-right">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EEF2F7]">
          {SAMPLE_REGISTER.map((row) => (
            <tr key={row.item} className="text-[10px]">
              <td className="px-2.5 py-2 text-[#94A3B8] whitespace-nowrap">{row.date}</td>
              <td className="px-2.5 py-2 font-semibold text-[#0F172A]">{row.item}</td>
              <td className="px-2.5 py-2 text-[#475569]">{row.payer}</td>
              <td className="px-2.5 py-2 text-right font-bold tabular-nums text-[#0F172A]">{rs(row.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    <p className="mt-2.5 text-[9px] text-[#94A3B8]">Source column shows whether money came from the common wallet or a pocket.</p>
  </MockCard>
);

/** Add-expense form mockup. */
export const ExpenseFormPreview: React.FC = () => (
  <MockCard icon={<FileText className="w-3.5 h-3.5" />} title="Add expense">
    <div className="space-y-2.5">
      <div>
        <p className="text-[9px] font-bold uppercase tracking-wider text-[#94A3B8] mb-1">Item</p>
        <div className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-[11px] text-[#0F172A]">
          Groceries — weekly
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-wider text-[#94A3B8] mb-1">Amount</p>
          <div className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-[11px] font-semibold tabular-nums text-[#0F172A]">
            Rs 6,350
          </div>
        </div>
        <div>
          <p className="text-[9px] font-bold uppercase tracking-wider text-[#94A3B8] mb-1">Paid by</p>
          <div className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-[11px] text-[#0F172A]">
            Hamza
          </div>
        </div>
      </div>
      <div>
        <p className="text-[9px] font-bold uppercase tracking-wider text-[#94A3B8] mb-1">Source</p>
        <div className="flex gap-1.5">
          <span className="rounded-md bg-[#EEF2FF] px-2 py-1 text-[10px] font-semibold text-[#4338CA]">
            Common wallet
          </span>
          <span className="rounded-md bg-[#F8FAFC] px-2 py-1 text-[10px] font-medium text-[#94A3B8]">
            Personal pocket
          </span>
        </div>
      </div>
      <div>
        <p className="text-[9px] font-bold uppercase tracking-wider text-[#94A3B8] mb-1">Shared by</p>
        <div className="flex flex-wrap gap-1.5">
          {['Hamza', 'Bilal', 'Usman', 'Sameer'].map((name) => (
            <span
              key={name}
              className="rounded-full border border-[#E2E8F0] bg-white px-2 py-0.5 text-[10px] font-medium text-[#475569]"
            >
              {name}
            </span>
          ))}
        </div>
      </div>
      <div className="rounded-lg bg-[#4338CA] py-2 text-center text-[11px] font-semibold text-white">
        Save expense
      </div>
    </div>
  </MockCard>
);

/** Member balance summary mockup. */
export const BalancesPreview: React.FC = () => (
  <MockCard icon={<Users className="w-3.5 h-3.5" />} title="Member balances">
    <ul className="space-y-2">
      {SAMPLE_MEMBERS.map((member) => (
        <li key={member.name} className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#EEF2FF] text-[9px] font-bold text-[#4338CA]">
            {member.initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold text-[#0F172A]">{member.name}</span>
            <span className="block text-[9px] text-[#94A3B8]">
              {member.state === 'owed' ? 'To be received' : 'To be paid'}
            </span>
          </span>
          <span
            className={`text-[11px] font-bold tabular-nums ${
              member.state === 'owed' ? 'text-[#16A34A]' : 'text-[#DC2626]'
            }`}
          >
            {member.amount > 0 ? '+' : '−'} {rs(member.amount)}
          </span>
        </li>
      ))}
    </ul>
    <div className="mt-3 rounded-lg bg-[#F8FAFC] px-3 py-2 text-[9px] text-[#64748B]">
      Settlement suggestion: Sameer pays Hamza Rs 1,910 — clears the room in one transfer.
    </div>
  </MockCard>
);

/** Monthly report mockup. */
export const ReportPreview: React.FC = () => (
  <MockCard icon={<PieChart className="w-3.5 h-3.5" />} title="Monthly report">
    <div className="flex items-baseline justify-between">
      <div>
        <p className="text-[9px] font-bold uppercase tracking-wider text-[#94A3B8]">Month of</p>
        <p className="text-[12px] font-bold text-[#0F172A]">10 Nov — 09 Dec</p>
      </div>
      <span className="rounded-md bg-[#DCFCE7] px-2 py-0.5 text-[9px] font-bold text-[#15803D]">Balanced</span>
    </div>
    <div className="mt-3 flex h-20 items-end gap-1.5">
      {[38, 52, 30, 64, 44, 72, 56, 61, 40, 68].map((height, index) => (
        <span
          key={index}
          className="flex-1 rounded-t bg-gradient-to-t from-[#C7D2FE] to-[#4338CA]"
          style={{ height: `${height}%` }}
        />
      ))}
    </div>
    <div className="mt-3 grid grid-cols-2 gap-2">
      <div className="rounded-lg bg-[#F8FAFC] px-3 py-2">
        <p className="text-[9px] uppercase tracking-wider text-[#94A3B8]">Contributed</p>
        <p className="text-[12px] font-bold text-[#0F172A] tabular-nums">{rs(45000)}</p>
      </div>
      <div className="rounded-lg bg-[#F8FAFC] px-3 py-2">
        <p className="text-[9px] uppercase tracking-wider text-[#94A3B8]">Spent</p>
        <p className="text-[12px] font-bold text-[#0F172A] tabular-nums">{rs(32550)}</p>
      </div>
    </div>
  </MockCard>
);
