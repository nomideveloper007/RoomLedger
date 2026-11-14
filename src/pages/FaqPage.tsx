import React from 'react';
import { ChevronDown, MessageSquare } from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';
import { Link } from '../lib/router';
import { SiteLayout } from '../components/site/SiteLayout';
import { Container, CtaStrip, PageHero } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';
import { FAQS, type Faq } from '../components/site/content';

const GROUPS: Array<Faq['group']> = ['Getting started', 'Money & splitting', 'Access & privacy'];

const GROUP_COPY: Record<Faq['group'], { id: string; description: string }> = {
  'Getting started': {
    id: 'getting-started',
    description: 'What RoomLedger is, what it costs and how rooms fit together.',
  },
  'Money & splitting': {
    id: 'money-splitting',
    description: 'How deposits, common wallet spending and per-expense splits behave.',
  },
  'Access & privacy': {
    id: 'access-privacy',
    description: 'Invitations, permissions and where your room data lives.',
  },
};

export const FaqPage: React.FC = () => {
  usePageMeta({
    title: 'FAQ — RoomLedger',
    description:
      'Answers about RoomLedger rooms, expense splitting, common wallet deposits, personal pocket expenses, roles, invitations and data privacy.',
  });

  return (
    <SiteLayout>
      <PageHero
        eyebrow="FAQ"
        title="Frequently asked questions"
        description="Every answer below describes the app as it works today. If something is not built yet, it is not listed as a feature."
      >
        <div className="flex flex-wrap gap-2">
          {GROUPS.map((group) => (
            <Button key={group} to={`/faq#${GROUP_COPY[group].id}`} variant="secondary" size="sm">
              {group}
            </Button>
          ))}
        </div>
      </PageHero>

      <div className="bg-white py-14 sm:py-16">
        <Container>
          <div className="space-y-12 max-w-3xl mx-auto">
            {GROUPS.map((group) => (
              <section key={group} id={GROUP_COPY[group].id} className="scroll-mt-28">
                <div className="mb-4">
                  <h2 className="text-lg font-extrabold tracking-tight text-[#0F172A]">{group}</h2>
                  <p className="mt-1 text-[13px] text-[#64748B]">{GROUP_COPY[group].description}</p>
                </div>

                <div className="divide-y divide-[#E2E8F0] rounded-2xl border border-[#E2E8F0] overflow-hidden">
                  {FAQS.filter((faq) => faq.group === group).map((faq) => (
                    <details key={faq.question} className="group px-5 sm:px-6 bg-white">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-[14px] font-semibold text-[#0F172A] [&::-webkit-details-marker]:hidden">
                        {faq.question}
                        <ChevronDown className="w-4 h-4 shrink-0 text-[#94A3B8] transition-transform duration-200 group-open:rotate-180" />
                      </summary>
                      <p className="pb-5 pr-8 text-[13px] leading-relaxed text-[#64748B]">{faq.answer}</p>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <div className="mx-auto mt-12 max-w-3xl rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#4338CA] border border-[#E2E8F0]">
                  <MessageSquare className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-[15px] font-bold text-[#0F172A]">Still have a question?</h2>
                  <p className="mt-1 text-[13px] text-[#64748B]">
                    Send it through the contact page and we will answer directly.
                  </p>
                </div>
              </div>
              <Link
                to="/contact"
                className="inline-flex items-center justify-center rounded-xl bg-[#4338CA] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3730A3] transition-colors shrink-0"
              >
                Contact support
              </Link>
            </div>
          </div>
        </Container>
      </div>

      <CtaStrip
        title="Try it with your own room"
        description="Creating a room is free and takes less than a minute."
        primaryLabel="Get Started Free"
        primaryTo="/signup"
      />
    </SiteLayout>
  );
};
