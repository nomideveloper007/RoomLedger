import {
  Receipt,
  Split,
  Wallet,
  HandCoins,
  Scale,
  ArrowLeftRight,
  LayoutGrid,
  ShieldCheck,
  BarChart3,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react';

export interface NavLink {
  label: string;
  to: string;
}

export const NAV_LINKS: NavLink[] = [
  { label: 'Home', to: '/home' },
  { label: 'Features', to: '/features' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'FAQ', to: '/faq' },
];

/** Always-the-website home. '/' stays the signed-in entry point. */
export const SITE_HOME = '/home';

export interface Feature {
  icon: LucideIcon;
  title: string;
  summary: string;
  detail: string;
}

export const FEATURES: Feature[] = [
  {
    icon: Receipt,
    title: 'Shared Expense Tracking',
    summary: 'Record every household purchase in one place.',
    detail:
      'Log groceries, utilities, repairs and daily purchases against your room. Categories, notes, expense dates and payer details stay attached to every entry, so the register reads like a real ledger instead of a chat thread.',
  },
  {
    icon: Split,
    title: 'Flexible Expense Splitting',
    summary: 'Split equally or among selected members.',
    detail:
      'Choose who actually shares an expense. RoomLedger splits it equally between the selected members and distributes any remainder so the shares always add up to the exact total — no rounding drift over the month.',
  },
  {
    icon: Wallet,
    title: 'Common Wallet',
    summary: 'Track shared deposits and common spending.',
    detail:
      'Monthly contributions go into a single room wallet with a running balance. Every common expense reduces it, and every deposit increases it, with a balance recorded after each transaction.',
  },
  {
    icon: HandCoins,
    title: 'Personal Pocket Expenses',
    summary: 'Record when someone pays from their own money.',
    detail:
      'Not every purchase comes from the common wallet. Mark an expense as personal pocket and the app credits the payer directly — the wallet balance stays untouched and the debt is reflected in their member balance.',
  },
  {
    icon: Scale,
    title: 'Member Balances',
    summary: 'See exactly who owes and who should receive.',
    detail:
      'Each member gets a clear net position: what they contributed, what they consumed and what they still owe or are owed. No manual spreadsheet and no guessing when the month closes.',
  },
  {
    icon: ArrowLeftRight,
    title: 'Settlement Management',
    summary: 'Close the month without arguments.',
    detail:
      'Settlement suggestions show the shortest set of transfers that clears the room. The strict owner/custodian flow keeps the wallet honest: whoever holds the cash is accountable for it.',
  },
  {
    icon: LayoutGrid,
    title: 'Multiple Rooms',
    summary: 'Manage separate households independently.',
    detail:
      'Each room has its own members, currency, wallet, expense register and monthly cycle. Switch between rooms from the header — records never mix and never leak between households.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access',
    summary: 'Owners, editors and viewers get the right access.',
    detail:
      'Owners manage the room and its members, editors record expenses and deposits, viewers read the register. Permissions are enforced by PostgreSQL row-level security, not only by hiding buttons in the interface.',
  },
  {
    icon: BarChart3,
    title: 'Monthly Reports',
    summary: 'Review contributions, expenses and balances.',
    detail:
      'Every room follows its own month cycle — set the start day (for example the 10th) and RoomLedger builds the register, contribution totals, expense breakdown and carryover around it.',
  },
  {
    icon: RefreshCw,
    title: 'Real-Time Updates',
    summary: 'Room members stay on the same page.',
    detail:
      'When a member adds an expense or a deposit, the room refreshes for the other signed-in members. Everyone sees the same numbers without asking anyone to send a screenshot.',
  },
];

export interface Step {
  number: string;
  title: string;
  description: string;
  detail: string;
}

export const STEPS: Step[] = [
  {
    number: '01',
    title: 'Create Your Room',
    description: 'Create a household or shared expense group.',
    detail:
      'Give the room a name, pick a currency and set the day your month starts. RoomLedger creates the room, the wallet and the owner membership in one step.',
  },
  {
    number: '02',
    title: 'Add Your Members',
    description: 'Invite roommates and assign permissions.',
    detail:
      'Invite roommates by email and choose whether they can edit the register or only view it. Invitations are tied to that email address and expire automatically.',
  },
  {
    number: '03',
    title: 'Track Everything',
    description: 'Record expenses and contributions as they happen.',
    detail:
      'Add deposits to the common wallet and log expenses as they occur. Splits, member balances and the monthly register update automatically.',
  },
];

export interface Faq {
  question: string;
  answer: string;
  group: 'Getting started' | 'Money & splitting' | 'Access & privacy';
}

export const FAQS: Faq[] = [
  {
    group: 'Getting started',
    question: 'What is RoomLedger?',
    answer:
      'RoomLedger is a shared expense register for roommates and shared homes. You record who contributed money to the common wallet, what the household spent, and RoomLedger calculates each member’s balance and the monthly register for you.',
  },
  {
    group: 'Getting started',
    question: 'Is RoomLedger free?',
    answer:
      'Yes. The current plan is free and includes creating a room, managing members, recording expenses and deposits, automatic splitting, member balances and the monthly expense register. There is no paid subscription today.',
  },
  {
    group: 'Getting started',
    question: 'Can I manage multiple rooms?',
    answer:
      'Yes. One account can belong to several rooms — for example a flat and a shared office kitchen. Each room has its own members, wallet, expense register and monthly cycle, and you switch between them from the app header.',
  },
  {
    group: 'Money & splitting',
    question: 'Can expenses be divided among selected members?',
    answer:
      'Yes. When you add an expense you choose which members share it. RoomLedger divides it equally between them and distributes any remainder across shares so the split always adds up to the exact amount.',
  },
  {
    group: 'Money & splitting',
    question: 'Can someone pay from their personal pocket?',
    answer:
      'Yes. Mark the expense as a personal pocket expense and the payer is credited directly. The common wallet balance is not affected — it is treated as money that member paid on behalf of the room.',
  },
  {
    group: 'Money & splitting',
    question: 'How does the Common Wallet work?',
    answer:
      'Members deposit their monthly contribution into the community wallet. Expenses marked as common wallet expenses are deducted from it, and a running balance is stored after every transaction. One member is set as the wallet custodian so responsibility for the cash is explicit.',
  },
  {
    group: 'Access & privacy',
    question: 'Can I invite roommates?',
    answer:
      'Yes. A room owner can invite a roommate by email and assign them the editor or viewer role. The invitation is tied to that email address and expires, so a forwarded link cannot be used by someone else.',
  },
  {
    group: 'Access & privacy',
    question: 'Can members have different permissions?',
    answer:
      'Yes. Owners manage the room and membership, editors record expenses and deposits, and viewers can read the register without changing it. These rules are enforced in the database with row-level security.',
  },
  {
    group: 'Access & privacy',
    question: 'Can I see monthly reports?',
    answer:
      'Yes. The expense register follows the room’s month start day and shows contributions, common and personal expenses, per-member shares and the closing balances for that month.',
  },
  {
    group: 'Access & privacy',
    question: 'Is my financial data private?',
    answer:
      'Room records are readable only by members of that room. Access is enforced inside PostgreSQL with row-level security policies, so anonymous clients cannot read room tables even if they call the API directly. RoomLedger is not a bank and does not store payment card details.',
  },
];

export const FREE_PLAN_FEATURES = [
  'Create a room and set your month start day',
  'Manage household members and invitations',
  'Record expenses and common wallet deposits',
  'Automatic equal splitting with exact remainders',
  'Personal pocket expense tracking',
  'Member balances and settlement suggestions',
  'Monthly expense register and reports',
];

export const ROLES = [
  {
    name: 'Owner',
    description: 'Creates the room, manages members, roles and the wallet custodian. Can edit the full register.',
  },
  {
    name: 'Editor',
    description: 'Records deposits and expenses, and manages entries for the room. Cannot change membership or roles.',
  },
  {
    name: 'Viewer',
    description: 'Reads the register, balances and reports. Cannot add or change any financial record.',
  },
];

/* ------------------------------------------------------------------ *
 * Illustrative marketing data. Never real customer or room data.
 * ------------------------------------------------------------------ */

export const SAMPLE_MEMBERS = [
  { name: 'Hamza', initials: 'HA', amount: 2450, state: 'owed' as const },
  { name: 'Bilal', initials: 'BI', amount: -1180, state: 'owes' as const },
  { name: 'Usman', initials: 'US', amount: 640, state: 'owed' as const },
  { name: 'Sameer', initials: 'SA', amount: -1910, state: 'owes' as const },
];

export const SAMPLE_TRANSACTIONS = [
  { title: 'Monthly contribution', meta: 'Common wallet · 10 Nov', amount: 15000, type: 'in' as const },
  { title: 'Groceries — weekly', meta: 'Common wallet · 12 Nov', amount: -6350, type: 'out' as const },
  { title: 'Internet bill', meta: 'Personal pocket · 13 Nov', amount: -2400, type: 'out' as const },
  { title: 'Cleaning supplies', meta: 'Common wallet · 14 Nov', amount: -1175, type: 'out' as const },
];

export const SAMPLE_BREAKDOWN = [
  { label: 'Groceries', value: 42, color: '#4338CA' },
  { label: 'Utilities', value: 26, color: '#2563EB' },
  { label: 'Household', value: 18, color: '#7C3AED' },
  { label: 'Other', value: 14, color: '#A5B4FC' },
];

export const SAMPLE_REGISTER = [
  { date: '12 Nov', item: 'Groceries — weekly', payer: 'Hamza', source: 'Common', amount: 6350 },
  { date: '13 Nov', item: 'Internet bill', payer: 'Bilal', source: 'Pocket', amount: 2400 },
  { date: '14 Nov', item: 'Cleaning supplies', payer: 'Usman', source: 'Common', amount: 1175 },
];
