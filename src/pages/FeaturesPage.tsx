import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';
import { SiteLayout } from '../components/site/SiteLayout';
import { Container, CtaStrip, PageHero, Section, SectionHeading } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';
import { FEATURES } from '../components/site/content';
import { ExpenseFormPreview, RegisterPreview } from '../components/site/previews';

export const FeaturesPage: React.FC = () => {
  usePageMeta({
    title: 'Features — RoomLedger',
    description:
      'Shared expense tracking, flexible splitting, common wallet deposits, personal pocket expenses, member balances, settlements, multiple rooms, roles and monthly reports.',
  });

  return (
    <SiteLayout>
      <PageHero
        eyebrow="Features"
        title="A complete register for shared money"
        description="RoomLedger is deliberately narrow: record what the household spent, where the money came from, and who owes what. Every feature below exists in the product today."
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <Button to="/signup" size="lg" fullWidth className="sm:w-auto">
            Get Started Free
            <ArrowRight className="w-4 h-4" />
          </Button>
          <Button to="/how-it-works" variant="secondary" size="lg" fullWidth className="sm:w-auto">
            See how it works
          </Button>
        </div>
      </PageHero>

      <Section tone="white">
        <Container>
          <div className="grid gap-4 md:grid-cols-2">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-2xl border border-[#E2E8F0] bg-white p-6 transition-all duration-200 hover:border-[#C7D2FE] hover:shadow-[0_20px_46px_-28px_rgba(67,56,202,0.5)]"
              >
                <div className="flex items-start gap-4">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA] transition-colors group-hover:bg-[#4338CA] group-hover:text-white">
                    <feature.icon className="w-5 h-5" strokeWidth={2.1} />
                  </span>
                  <div>
                    <h2 className="text-[15px] font-bold text-[#0F172A]">{feature.title}</h2>
                    <p className="mt-1 text-[13px] font-medium text-[#4338CA]">{feature.summary}</p>
                    <p className="mt-2 text-[13px] leading-relaxed text-[#64748B]">{feature.detail}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <Section tone="muted">
        <Container>
          <SectionHeading
            eyebrow="In practice"
            title="What the register actually records"
            description="Two screens carry most of the day-to-day work. Both stay readable on a phone."
          />
          <div className="mt-10 grid gap-5 sm:grid-cols-2 max-w-4xl mx-auto">
            <RegisterPreview />
            <ExpenseFormPreview />
          </div>
          <p className="mt-6 text-center text-[11px] text-[#94A3B8]">
            Previews use sample data only.
          </p>
        </Container>
      </Section>

      <Section tone="white">
        <Container>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#FCFDFF] p-6 sm:p-8">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
                <Sparkles className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">What RoomLedger does not do</h2>
                <p className="mt-2 text-[13px] leading-relaxed text-[#64748B] max-w-3xl">
                  RoomLedger is a record-keeping tool. It does not move money, hold balances as a payment provider,
                  link bank accounts or act as an escrow service. Deposits and settlements are recorded as facts that
                  members confirm — the actual transfer still happens between you.
                </p>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <CtaStrip
        title="Create your first room in a minute"
        description="Add your roommates, record the first deposit and let the register do the arithmetic."
        primaryLabel="Create Your Free Room"
        primaryTo="/signup"
      />
    </SiteLayout>
  );
};
