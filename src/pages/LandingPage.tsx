import React from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Sparkles,
  ShieldCheck,
  Wallet,
  Users,
  Lock,
  Receipt,
} from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';
import { Link } from '../lib/router';
import { SiteLayout } from '../components/site/SiteLayout';
import { Container, Section, SectionHeading } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';
import { FEATURES, FAQS, FREE_PLAN_FEATURES, STEPS } from '../components/site/content';
import {
  BalancesPreview,
  DashboardPreview,
  ExpenseFormPreview,
  RegisterPreview,
  ReportPreview,
  SampleBadge,
} from '../components/site/previews';

const TRUST_POINTS = [
  { icon: Receipt, title: 'Simple expense tracking', text: 'One register for every household purchase.' },
  { icon: Users, title: 'Fair expense splitting', text: 'Equal splits or only the members who shared it.' },
  { icon: Wallet, title: 'Clear member balances', text: 'Know who owes money and who should receive it.' },
  { icon: Lock, title: 'Private room records', text: 'Only that room’s members can read the ledger.' },
];

const Hero: React.FC = () => (
  <div className="relative overflow-hidden bg-[#F8FAFC] pt-28 pb-16 sm:pt-32 sm:pb-20 lg:pt-36">
    <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-[#EEF2FF] blur-3xl opacity-70" />
    <div className="pointer-events-none absolute top-20 -right-32 h-80 w-80 rounded-full bg-[#F5F3FF] blur-3xl" />

    <Container className="relative">
      <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-[11px] font-semibold text-[#4338CA] shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            Free for roommates and shared homes
          </span>

          <h1 className="mt-5 text-[38px] leading-[1.05] sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-[#0F172A]">
            Shared Expenses.
            <span className="block bg-gradient-to-r from-[#4338CA] via-[#4F46E5] to-[#7C3AED] bg-clip-text text-transparent">
              Finally Sorted.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base sm:text-[17px] leading-relaxed text-[#64748B]">
            Track household expenses, split costs fairly, manage shared contributions and know exactly who owes
            what — all in one simple place.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <Button to="/signup" size="lg" fullWidth className="sm:w-auto">
              Get Started Free
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button to="/#features" variant="secondary" size="lg" fullWidth className="sm:w-auto">
              Explore Features
            </Button>
          </div>

          <ul className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[#64748B]">
            {['Free plan', 'No card required', 'Room-based privacy'].map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5">
                <Check className="w-4 h-4 text-[#16A34A]" strokeWidth={3} />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:pl-2">
          <DashboardPreview />
          <p className="mt-3 text-center text-[11px] text-[#94A3B8]">
            Illustrative interface with sample data — not a real household.
          </p>
        </div>
      </div>
    </Container>
  </div>
);

const TrustStrip: React.FC = () => (
  <div className="border-y border-[#E2E8F0] bg-white">
    <Container>
      <div className="grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        {TRUST_POINTS.map((item) => (
          <div key={item.title} className="flex items-start gap-3">
            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
              <item.icon className="w-4.5 h-4.5" strokeWidth={2.2} />
            </span>
            <div>
              <p className="text-[13px] font-bold text-[#0F172A]">{item.title}</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-[#64748B]">{item.text}</p>
            </div>
          </div>
        ))}
      </div>
    </Container>
  </div>
);

const FeaturesSection: React.FC = () => (
  <Section id="features" tone="white">
    <Container>
      <SectionHeading
        eyebrow="Features"
        title="Everything a shared home needs to stay square"
        description="Built around three real problems: who paid, whose money it was, and what each person's share actually is."
      />

      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => (
          <div
            key={feature.title}
            className="group rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C7D2FE] hover:shadow-[0_18px_40px_-24px_rgba(67,56,202,0.45)]"
          >
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA] transition-colors group-hover:bg-[#4338CA] group-hover:text-white">
              <feature.icon className="w-5 h-5" strokeWidth={2.1} />
            </span>
            <h3 className="mt-4 text-[15px] font-bold text-[#0F172A]">{feature.title}</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#64748B]">{feature.summary}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 text-center">
        <Link
          to="/features"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA] hover:text-[#3730A3]"
        >
          See every feature in detail
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </Container>
  </Section>
);

const HowItWorks: React.FC = () => (
  <Section id="how-it-works" tone="muted">
    <Container>
      <SectionHeading
        eyebrow="How it works"
        title="Set up once, then just record what happened"
        description="No accounting degree required. Three steps from an empty room to a register everyone trusts."
      />

      <div className="relative mt-12">
        <div className="hidden lg:block absolute left-0 right-0 top-[46px] h-px bg-gradient-to-r from-transparent via-[#C7D2FE] to-transparent" />
        <div className="grid gap-5 lg:grid-cols-3">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="relative rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#4338CA] to-[#7C3AED] text-sm font-extrabold text-white shadow-[0_10px_24px_-12px_rgba(67,56,202,0.9)]">
                {step.number}
              </span>
              <h3 className="mt-4 text-base font-bold text-[#0F172A]">{step.title}</h3>
              <p className="mt-1 text-[13px] font-medium text-[#4338CA]">{step.description}</p>
              <p className="mt-2.5 text-[13px] leading-relaxed text-[#64748B]">{step.detail}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10 text-center">
        <Button to="/how-it-works" variant="secondary" size="md">
          Walk through the full flow
        </Button>
      </div>
    </Container>
  </Section>
);

const ProductPreviewSection: React.FC = () => (
  <Section tone="white">
    <Container>
      <SectionHeading
        eyebrow="Product preview"
        title="A register that looks like your household, not a spreadsheet"
        description="Sample screens with illustrative numbers, so you can see the flow before you create your own room."
      />

      <div className="mt-12 grid gap-5 sm:grid-cols-2">
        <RegisterPreview />
        <ExpenseFormPreview />
        <BalancesPreview />
        <ReportPreview />
      </div>

      <p className="mt-6 text-center text-[11px] text-[#94A3B8]">
        Every preview above uses sample data. RoomLedger never shows another household's records in marketing.
      </p>
    </Container>
  </Section>
);

const WHY_POINTS = [
  {
    title: 'No more scattered expense notes',
    text: 'Stop hunting through chat history and paper slips. Every purchase lives in one dated register.',
  },
  {
    title: 'No more manual share calculations',
    text: 'Splits are calculated per expense — including the remainder — so totals always reconcile.',
  },
  {
    title: 'No more confusion about who paid',
    text: 'Each entry records who paid and whether the money came from the common wallet or their own pocket.',
  },
  {
    title: 'Everyone knows their position',
    text: 'Members see their own balance at any time, without asking the person holding the cash.',
  },
];

const WhyRoomLedger: React.FC = () => (
  <Section tone="muted">
    <Container>
      <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#4338CA] mb-3">Why RoomLedger</p>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-[#0F172A] text-balance">
            Less Money Confusion. More Peace of Mind.
          </h2>
          <ul className="mt-8 space-y-5">
            {WHY_POINTS.map((point) => (
              <li key={point.title} className="flex gap-3">
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#DCFCE7] text-[#16A34A]">
                  <Check className="w-3.5 h-3.5" strokeWidth={3} />
                </span>
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">{point.title}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#64748B]">{point.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative">
          <div className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-tr from-[#EEF2FF] to-[#F5F3FF] blur-2xl" />
          <div className="relative rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-[0_24px_60px_-30px_rgba(15,23,42,0.35)]">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#94A3B8]">Month close</p>
              <SampleBadge />
            </div>
            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              {[
                { label: 'Contributed', value: 'Rs 45,000' },
                { label: 'Spent', value: 'Rs 32,550' },
                { label: 'Wallet left', value: 'Rs 12,450' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl bg-[#F8FAFC] px-2 py-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-[#94A3B8]">{stat.label}</p>
                  <p className="mt-1 text-[13px] font-extrabold tabular-nums text-[#0F172A]">{stat.value}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              {[
                { name: 'Hamza', note: 'receives', amount: 'Rs 2,450' },
                { name: 'Sameer', note: 'pays', amount: 'Rs 1,910' },
              ].map((row) => (
                <div key={row.name} className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2">
                  <span className="text-[12px] font-semibold text-[#0F172A]">{row.name}</span>
                  <span className="text-[11px] text-[#64748B]">
                    {row.note} <span className="font-bold text-[#0F172A] tabular-nums">{row.amount}</span>
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[10px] leading-relaxed text-[#94A3B8]">
              Sample summary. Your room's figures come from the entries your members actually recorded.
            </p>
          </div>
        </div>
      </div>
    </Container>
  </Section>
);

const Pricing: React.FC = () => (
  <Section id="pricing" tone="white">
    <Container>
      <SectionHeading
        eyebrow="Pricing"
        title="Free while RoomLedger is in its first release"
        description="One plan, no trial timer and no paid tier hidden behind a paywall."
      />

      <div className="mt-12 mx-auto max-w-lg">
        <div className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white p-7 shadow-[0_24px_60px_-32px_rgba(15,23,42,0.35)]">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#4338CA] to-[#7C3AED]" />
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-extrabold text-[#0F172A]">Free</h3>
            <span className="rounded-full bg-[#EEF2FF] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#4338CA]">
              Current plan
            </span>
          </div>
          <p className="mt-3 flex items-baseline gap-1.5">
            <span className="text-4xl font-extrabold tracking-tight text-[#0F172A]">Rs. 0</span>
            <span className="text-sm text-[#64748B]">/ forever</span>
          </p>
          <ul className="mt-6 space-y-2.5">
            {FREE_PLAN_FEATURES.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-[13px] text-[#334155]">
                <Check className="mt-0.5 w-4 h-4 shrink-0 text-[#16A34A]" strokeWidth={3} />
                {item}
              </li>
            ))}
          </ul>
          <Button to="/signup" size="lg" fullWidth className="mt-7">
            Get Started Free
          </Button>
          <p className="mt-4 text-center text-[11px] leading-relaxed text-[#94A3B8]">
            No paid subscription exists today. If premium plans are added later, the free plan stays available.
          </p>
        </div>
      </div>
    </Container>
  </Section>
);

const FaqSection: React.FC = () => (
  <Section id="faq" tone="muted">
    <Container>
      <SectionHeading
        eyebrow="FAQ"
        title="Questions roommates actually ask"
        description="Straight answers based on what the app does today — nothing aspirational."
      />

      <div className="mt-10 mx-auto max-w-3xl divide-y divide-[#E2E8F0] rounded-2xl border border-[#E2E8F0] bg-white overflow-hidden">
        {FAQS.map((faq) => (
          <details key={faq.question} className="group px-5 sm:px-6">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-[14px] font-semibold text-[#0F172A] [&::-webkit-details-marker]:hidden">
              {faq.question}
              <ChevronDown className="w-4 h-4 shrink-0 text-[#94A3B8] transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <p className="pb-5 pr-8 text-[13px] leading-relaxed text-[#64748B]">{faq.answer}</p>
          </details>
        ))}
      </div>

      <div className="mt-8 text-center">
        <Link to="/faq" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4338CA] hover:text-[#3730A3]">
          Open the full FAQ
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </Container>
  </Section>
);

const FinalCta: React.FC = () => (
  <Section id="get-started" tone="white">
    <Container>
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#4338CA] via-[#4338CA] to-[#7C3AED] px-6 py-14 sm:px-14 sm:py-16 text-center">
        <div className="pointer-events-none absolute inset-0 opacity-20 [background:radial-gradient(circle_at_15%_20%,#fff_0,transparent_45%),radial-gradient(circle_at_85%_10%,#fff_0,transparent_40%)]" />
        <div className="relative mx-auto max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/90">
            <ShieldCheck className="w-3.5 h-3.5" />
            Room-scoped access control
          </span>
          <h2 className="mt-5 text-2xl sm:text-4xl font-extrabold tracking-tight text-white text-balance">
            Start Managing Shared Expenses the Easy Way.
          </h2>
          <p className="mt-4 text-sm sm:text-base text-white/80">
            Create your room, add your roommates and keep everyone's accounts clear.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button to="/signup" size="lg" variant="inverse" fullWidth className="sm:w-auto">
              Create Your Free Room
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button
              to="/how-it-works"
              size="lg"
              variant="ghost"
              fullWidth
              className="sm:w-auto text-white border border-white/30 hover:bg-white/10 hover:text-white"
            >
              See how it works
            </Button>
          </div>
        </div>
      </div>
    </Container>
  </Section>
);

export const LandingPage: React.FC = () => {
  usePageMeta({
    title: 'RoomLedger — Shared Expenses. Clear Accounts. No Confusion.',
    description:
      'Track household expenses, split costs fairly, manage shared contributions and know exactly who owes what. A free shared expense register for roommates and small groups.',
    indexable: true,
    // Reachable at both "/home" and "/" — both point search engines at the root.
    canonicalPath: '/',
  });

  return (
    <SiteLayout>
      <Hero />
      <TrustStrip />
      <FeaturesSection />
      <HowItWorks />
      <ProductPreviewSection />
      <WhyRoomLedger />
      <Pricing />
      <FaqSection />
      <FinalCta />
    </SiteLayout>
  );
};
