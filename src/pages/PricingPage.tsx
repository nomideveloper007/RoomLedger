import React from 'react';
import { Check, ArrowRight, Info } from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';
import { SiteLayout } from '../components/site/SiteLayout';
import { Container, CtaStrip, PageHero, Section, SectionHeading } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';
import { FREE_PLAN_FEATURES } from '../components/site/content';

export const PricingPage: React.FC = () => {
  usePageMeta({
    title: 'Pricing — RoomLedger',
    description:
      'RoomLedger is free today: create a room, manage members, record expenses and deposits, split costs automatically and review monthly reports at no cost.',
  });

  return (
    <SiteLayout>
      <PageHero
        eyebrow="Pricing"
        title="One plan. Nothing hidden."
        description="RoomLedger has a single free plan while the product is in its first release. There is no trial countdown, no per-member charge and no paid tier that unlocks basic features."
      />

      <Section tone="white">
        <Container>
          <div className="mx-auto max-w-2xl">
            <div className="relative overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white p-7 sm:p-9 shadow-[0_28px_70px_-36px_rgba(15,23,42,0.35)]">
              <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#4338CA] to-[#7C3AED]" />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-extrabold text-[#0F172A]">Free</h2>
                <span className="rounded-full bg-[#EEF2FF] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#4338CA]">
                  Current plan
                </span>
              </div>

              <p className="mt-4 flex items-baseline gap-2">
                <span className="text-5xl font-extrabold tracking-tight text-[#0F172A]">Rs. 0</span>
                <span className="text-sm text-[#64748B]">/ forever</span>
              </p>
              <p className="mt-2 text-[13px] text-[#64748B]">
                Everything you need to run a shared household register.
              </p>

              <ul className="mt-7 grid gap-2.5 sm:grid-cols-2">
                {FREE_PLAN_FEATURES.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[13px] text-[#334155]">
                    <Check className="mt-0.5 w-4 h-4 shrink-0 text-[#16A34A]" strokeWidth={3} />
                    {item}
                  </li>
                ))}
              </ul>

              <Button to="/signup" size="lg" fullWidth className="mt-8">
                Get Started Free
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>

            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#64748B]" />
              <p className="text-[12px] leading-relaxed text-[#64748B]">
                If a paid plan is introduced later, the free plan stays available with its current features.
                Any future paid tiers will be announced inside the product before they apply — nothing is
                auto-charged and no card details are collected today.
              </p>
            </div>
          </div>
        </Container>
      </Section>

      <Section tone="muted">
        <Container>
          <SectionHeading
            eyebrow="Cost clarity"
            title="What you are actually paying for"
            description="Nothing, currently. Here is what running a room involves so there are no surprises."
          />
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              {
                title: 'No per-member pricing',
                text: 'Add as many roommates as your household has. Member count never changes the price.',
              },
              {
                title: 'No transaction fees',
                text: 'RoomLedger does not process payments, so it never takes a percentage of a deposit or settlement.',
              },
              {
                title: 'No card details collected',
                text: 'There is no billing system in the product today, which means no card data is stored.',
              },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                <h3 className="text-[14px] font-bold text-[#0F172A]">{item.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[#64748B]">{item.text}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <CtaStrip
        title="Start with the free plan"
        description="Create your room and record the first contribution — no payment details required."
        primaryLabel="Create Your Free Room"
        primaryTo="/signup"
      />
    </SiteLayout>
  );
};
