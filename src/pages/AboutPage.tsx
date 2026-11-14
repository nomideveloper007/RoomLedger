import React from 'react';
import { ArrowRight, ShieldCheck, Layers, Smartphone, Users, Eye, Wallet } from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';
import { SiteLayout } from '../components/site/SiteLayout';
import { Container, CtaStrip, PageHero, Section, SectionHeading } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';

const PRINCIPLES = [
  {
    icon: Eye,
    title: 'Legible over clever',
    text: 'Every screen should answer one question at a glance: what did this room spend, and where did the money come from.',
  },
  {
    icon: Wallet,
    title: 'No hidden arithmetic',
    text: 'Splits, remainder distribution and balances are computed the same way every time, and the numbers are shown openly.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy by structure',
    text: 'A room is the security boundary. Records are scoped to that room and guarded by database policies, not by interface tricks.',
  },
  {
    icon: Users,
    title: 'Built for real households',
    text: 'Shared homes are not companies. There is no accounting jargon, no chart of accounts and no finance department to please.',
  },
];

const BUILT_WITH = [
  {
    icon: Layers,
    title: 'Accounts and sessions',
    text: 'Email and password authentication with confirmation and password recovery, handled by a managed auth service.',
  },
  {
    icon: ShieldCheck,
    title: 'Room-scoped data',
    text: 'A PostgreSQL database with row-level security policies that restrict every table to the member’s own room.',
  },
  {
    icon: Smartphone,
    title: 'Works like an app',
    text: 'RoomLedger is installable on a phone and keeps working as a web app — no separate download from a store.',
  },
];

export const AboutPage: React.FC = () => {
  usePageMeta({
    title: 'About — RoomLedger',
    description:
      'RoomLedger is a focused shared expense register for roommates and small households. Learn what it does, the principles behind it and how the data is protected.',
  });

  return (
    <SiteLayout>
      <PageHero
        eyebrow="About"
        title="A shared register, nothing more"
        description="RoomLedger exists because shared homes keep their money in chat messages, notes apps and memory. It replaces those with one dated register that everyone in the household can read."
      >
        <Button to="/signup" size="lg" fullWidth className="sm:w-auto">
          Get Started Free
          <ArrowRight className="w-4 h-4" />
        </Button>
      </PageHero>

      <Section tone="white">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A] text-balance">
                Shared Expenses. Clear Accounts. No Confusion.
              </h2>
              <div className="mt-5 space-y-4 text-[14px] leading-relaxed text-[#64748B]">
                <p>
                  In a shared home, money moves constantly. One roommate buys groceries, another pays the internet
                  bill, a third transfers their monthly contribution to whoever holds the cash. Individually these are
                  small amounts. Together they are the reason people argue at the end of the month.
                </p>
                <p>
                  RoomLedger records each of those movements once: who paid, how much, whose money it was, and which
                  members share it. From those entries it keeps a running common wallet balance, per-member shares and
                  a monthly register that follows the household's own month cycle.
                </p>
                <p>
                  It deliberately stops there. RoomLedger does not move money, does not hold funds and does not
                  replace a bank. It is the record that everyone agrees on.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E2E8F0] bg-[#FCFDFF] p-6 sm:p-7">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#94A3B8]">Designed around</p>
              <ul className="mt-4 space-y-4">
                {[
                  { label: 'Common wallet', text: 'Money the household pooled together.' },
                  { label: 'Personal pocket', text: 'Money one member paid on the room’s behalf.' },
                  { label: 'Shared shares', text: 'Who actually consumed the expense.' },
                  { label: 'Month cycle', text: 'A register that starts on your own date, not the 1st.' },
                ].map((item) => (
                  <li key={item.label} className="flex gap-3">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#4338CA]" />
                    <div>
                      <p className="text-[13px] font-bold text-[#0F172A]">{item.label}</p>
                      <p className="text-[12px] text-[#64748B]">{item.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </Section>

      <Section tone="muted">
        <Container>
          <SectionHeading
            eyebrow="Principles"
            title="The rules the product follows"
            description="These decisions shape every screen and every database policy."
          />
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {PRINCIPLES.map((principle) => (
              <div key={principle.title} className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
                  <principle.icon className="w-5 h-5" strokeWidth={2.1} />
                </span>
                <h3 className="mt-4 text-[15px] font-bold text-[#0F172A]">{principle.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#64748B]">{principle.text}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <Section tone="white">
        <Container>
          <SectionHeading
            eyebrow="How it is built"
            title="Boring technology where it matters"
            description="The parts that hold your records are the parts that should be predictable."
          />
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {BUILT_WITH.map((item) => (
              <div key={item.title} className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F5F3FF] text-[#7C3AED]">
                  <item.icon className="w-5 h-5" strokeWidth={2.1} />
                </span>
                <h3 className="mt-4 text-[14px] font-bold text-[#0F172A]">{item.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#64748B]">{item.text}</p>
              </div>
            ))}
          </div>

          <p className="mt-8 max-w-2xl text-[12px] leading-relaxed text-[#94A3B8]">
            RoomLedger is an independent project. It is not affiliated with any bank or payment provider, and it does
            not claim security certifications. Access control is implemented with database row-level security.
          </p>
        </Container>
      </Section>

      <CtaStrip
        title="See whether it fits your household"
        description="Create a room, add one expense and check whether the balance matches what you already know."
        primaryLabel="Create Your Free Room"
        primaryTo="/signup"
      />
    </SiteLayout>
  );
};
