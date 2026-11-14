import React from 'react';
import { ArrowRight, ShieldCheck, UserCog, PencilLine, Eye, Lock } from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';
import { SiteLayout } from '../components/site/SiteLayout';
import { Container, CtaStrip, PageHero, Section, SectionHeading } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';
import { ROLES, STEPS } from '../components/site/content';
import { DashboardPreview } from '../components/site/previews';

const ROLE_ICONS = [ShieldCheck, PencilLine, Eye];

const SECURITY_POINTS = [
  {
    icon: Lock,
    title: 'Enforced in the database',
    text: 'Row-level security policies decide what each signed-in account may read or write — not just hidden UI buttons.',
  },
  {
    icon: UserCog,
    title: 'Room-scoped membership',
    text: 'Access comes from an active membership row in that specific room. Removing the member removes the access.',
  },
  {
    icon: ShieldCheck,
    title: 'Invitation-bound signup',
    text: 'An invitation is tied to the invited email address and has an expiry, so a shared link cannot be reused by someone else.',
  },
];

export const HowItWorksPage: React.FC = () => {
  usePageMeta({
    title: 'How RoomLedger Works — RoomLedger',
    description:
      'Create a room, invite your roommates with the right role, then record deposits and expenses. RoomLedger calculates splits and balances automatically.',
  });

  return (
    <SiteLayout>
      <PageHero
        eyebrow="How it works"
        title="From an empty room to a trusted register"
        description="RoomLedger follows the way shared households actually handle money: someone holds the cash, everyone contributes, and purchases come out of either the common wallet or a personal pocket."
      >
        <Button to="/signup" size="lg" fullWidth className="sm:w-auto">
          Get Started Free
          <ArrowRight className="w-4 h-4" />
        </Button>
      </PageHero>

      <Section tone="white">
        <Container>
          <div className="space-y-4">
            {STEPS.map((step, index) => (
              <div
                key={step.number}
                className="relative rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
                  <div className="flex items-center gap-3 sm:flex-col sm:items-center sm:gap-2">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4338CA] to-[#7C3AED] text-sm font-extrabold text-white shadow-[0_12px_26px_-14px_rgba(67,56,202,0.9)]">
                      {step.number}
                    </span>
                    <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#94A3B8] sm:hidden">
                      Step {index + 1}
                    </span>
                  </div>
                  <div className="flex-1">
                    <h2 className="text-lg font-bold text-[#0F172A]">{step.title}</h2>
                    <p className="mt-1 text-sm font-medium text-[#4338CA]">{step.description}</p>
                    <p className="mt-3 text-[14px] leading-relaxed text-[#64748B]">{step.detail}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12">
            <DashboardPreview />
            <p className="mt-3 text-center text-[11px] text-[#94A3B8]">
              Sample dashboard with illustrative figures.
            </p>
          </div>
        </Container>
      </Section>

      <Section tone="muted">
        <Container>
          <SectionHeading
            eyebrow="Roles"
            title="Three levels of access, one clear rule each"
            description="Owners run the room, editors keep the register accurate, viewers stay informed. A member can hold only one role per room."
          />

          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {ROLES.map((role, index) => {
              const Icon = ROLE_ICONS[index] ?? ShieldCheck;
              return (
                <div key={role.name} className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#4338CA]">
                    <Icon className="w-5 h-5" strokeWidth={2.1} />
                  </span>
                  <h3 className="mt-4 text-[15px] font-bold text-[#0F172A]">{role.name}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#64748B]">{role.description}</p>
                </div>
              );
            })}
          </div>
        </Container>
      </Section>

      <Section tone="white">
        <Container>
          <SectionHeading
            eyebrow="Trust"
            title="How access stays inside the room"
            description="Privacy here is a database rule, not a promise in a settings screen."
          />

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {SECURITY_POINTS.map((point) => (
              <div key={point.title} className="rounded-2xl border border-[#E2E8F0] bg-[#FCFDFF] p-6">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#4338CA] border border-[#E2E8F0]">
                  <point.icon className="w-4 h-4" strokeWidth={2.2} />
                </span>
                <h3 className="mt-4 text-[14px] font-bold text-[#0F172A]">{point.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[#64748B]">{point.text}</p>
              </div>
            ))}
          </div>
        </Container>
      </Section>

      <CtaStrip
        title="Ready to set up your room?"
        description="Create the room, invite your members and record the first contribution today."
        primaryLabel="Create Your Free Room"
        primaryTo="/signup"
      />
    </SiteLayout>
  );
};
