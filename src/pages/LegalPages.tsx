import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';
import { Link } from '../lib/router';
import { SiteLayout } from '../components/site/SiteLayout';
import { Container, PageHero } from '../components/ui/Layout';
import { SUPPORT_EMAIL } from '../lib/contact';

interface LegalSection {
  id: string;
  title: string;
  body: string[];
}

const LegalDocument: React.FC<{
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}> = ({ title, updated, intro, sections }) => (
  <SiteLayout>
    <PageHero eyebrow="Legal" title={title} description={intro}>
      <div className="flex items-start gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-4 max-w-2xl">
        <AlertTriangle className="mt-0.5 w-4 h-4 shrink-0 text-[#B45309]" />
        <p className="text-[12px] leading-relaxed text-[#92400E]">
          <strong className="font-bold">Draft — pending legal review.</strong> This document was written to describe
          how the service actually behaves, but it has not been reviewed by a lawyer. It must be reviewed before a
          commercial launch.
        </p>
      </div>
    </PageHero>

    <div className="bg-white py-14 sm:py-16">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[220px_1fr] lg:gap-14">
          <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#94A3B8] mb-3">On this page</p>
            <ul className="space-y-2 border-l border-[#E2E8F0] pl-4">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="text-[12px] text-[#64748B] hover:text-[#4338CA] transition-colors">
                    {index + 1}. {section.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="max-w-3xl">
            <p className="text-[12px] text-[#94A3B8]">Last updated: {updated}</p>

            <div className="mt-8 space-y-10">
              {sections.map((section, index) => (
                <section key={section.id} id={section.id} className="scroll-mt-28">
                  <h2 className="text-lg font-extrabold tracking-tight text-[#0F172A]">
                    {index + 1}. {section.title}
                  </h2>
                  <div className="mt-3 space-y-3">
                    {section.body.map((paragraph) => (
                      <p key={paragraph} className="text-[13.5px] leading-relaxed text-[#475569]">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className="mt-12 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6">
              <h2 className="text-[14px] font-bold text-[#0F172A]">Questions about this document</h2>
              <p className="mt-2 text-[13px] leading-relaxed text-[#64748B]">
                Email <a className="font-semibold text-[#4338CA]" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> or
                use the <Link to="/contact" className="font-semibold text-[#4338CA]">contact page</Link>. Data deletion
                requests must come from the email address attached to the account.
              </p>
            </div>
          </div>
        </div>
      </Container>
    </div>
  </SiteLayout>
);

const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: 'scope',
    title: 'Scope of this policy',
    body: [
      'This policy explains what RoomLedger collects, why it is collected and how it is handled. It applies to the public website and to the signed-in application.',
      'RoomLedger is a record-keeping tool for shared households. It does not process payments and does not connect to bank accounts.',
    ],
  },
  {
    id: 'account-data',
    title: 'Account registration and data we collect',
    body: [
      'To create an account you provide a full name, an email address and a password. Authentication is handled by a managed authentication service; passwords are stored as salted hashes and are never visible to RoomLedger.',
      'When you use the application, we store the room data you or your roommates enter: room details, member records, expense entries, common wallet deposits, wallet transactions, expense shares, invitations and role assignments.',
      'Standard technical information (such as session tokens and approximate request metadata) is processed so that you stay signed in and so the service can operate securely. RoomLedger does not run advertising trackers.',
    ],
  },
  {
    id: 'household-records',
    title: 'Household financial records are shared inside a room',
    body: [
      'Financial records are scoped to a room. Every active member of that room can read the register, including entries added by other members. This is the point of the product and cannot be made private per entry.',
      'Do not enter information into a room that you are not willing to share with all current members of that room. If a member is removed, their membership ends and they lose access to the room’s records going forward.',
    ],
  },
  {
    id: 'access',
    title: 'Room access and invitations',
    body: [
      'A room owner can invite a person by email address and assign an editor or viewer role. Invitations expire and are bound to the invited email address, so a forwarded invitation link cannot be used by someone else.',
      'Access to a room is decided by the signed-in account’s membership record for that room, and enforced by database row-level security policies. Anonymous visitors cannot read room tables.',
    ],
  },
  {
    id: 'use',
    title: 'How data is used',
    body: [
      'Data is used to operate the service you asked for: authenticating you, showing the rooms you belong to, calculating splits and balances, and producing the monthly register.',
      'RoomLedger does not sell personal data, does not share room records with advertisers, and does not use your household financial entries to train third-party models.',
    ],
  },
  {
    id: 'security',
    title: 'Storage and security',
    body: [
      'Data is stored in a managed PostgreSQL database. Access from the browser is restricted by row-level security policies, and administrative access requires separate credentials that are not shipped to the client.',
      'Reasonable technical measures are applied, but no service can promise absolute security. Protect your password, do not reuse it elsewhere, and report suspected unauthorised access immediately.',
    ],
  },
  {
    id: 'retention',
    title: 'Retention and deletion requests',
    body: [
      'Room records are retained while the room exists and while members rely on the shared register. Account and data deletion requests can be sent from the email address attached to the account.',
      'Deleting an account does not automatically erase entries other members depend on for their own balances, because removing them would change other people’s financial records. Requests are reviewed case by case, and you will be told what can be removed.',
    ],
  },
  {
    id: 'responsibilities',
    title: 'Your responsibilities',
    body: [
      'Keep your credentials private, use an email address you control, and only add personal information about other people when you have a legitimate reason to do so in that household.',
      'RoomLedger is not a payment provider, bank or financial advisor, and cannot verify whether recorded amounts reflect real transfers.',
    ],
  },
  {
    id: 'changes',
    title: 'Changes to this policy',
    body: [
      'This policy may change as the product changes. Material changes will be announced inside the application before they take effect.',
    ],
  },
];

const TERMS_SECTIONS: LegalSection[] = [
  {
    id: 'acceptance',
    title: 'Acceptance of these terms',
    body: [
      'By creating an account or using RoomLedger you agree to these terms. If you do not agree, do not use the service.',
      'You must be legally able to enter into an agreement in your jurisdiction to create an account.',
    ],
  },
  {
    id: 'account',
    title: 'Your account',
    body: [
      'You are responsible for the accuracy of your registration details and for keeping your password confidential. Activity performed through your account is treated as your activity.',
      'You must not share an account. Each person should use their own account so that roles, invitations and audit information remain meaningful.',
    ],
  },
  {
    id: 'what-it-is',
    title: 'What RoomLedger is — and is not',
    body: [
      'RoomLedger records shared household expenses and contributions. It calculates splits, balances and summaries from the entries its members provide.',
      'RoomLedger is not a bank, payment institution, wallet provider, escrow service or money transmitter. It does not hold, transfer or guarantee funds, and it does not verify that recorded transactions actually occurred.',
    ],
  },
  {
    id: 'rooms',
    title: 'Rooms, roles and invitations',
    body: [
      'A room owner controls membership and roles. Editors may record deposits and expenses; viewers may read the register without changing it.',
      'You may only invite people you are authorised to invite, and you may not use invitations to grant access to someone who is not part of that household.',
    ],
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable use',
    body: [
      'Do not use RoomLedger to record unlawful activity, to impersonate another person, to attempt to access a room you are not a member of, or to interfere with the service’s operation or security.',
      'Attempting to bypass access controls, probe other users’ data, or disrupt the service may result in immediate suspension.',
    ],
  },
  {
    id: 'accuracy',
    title: 'Accuracy of records',
    body: [
      'Splits and balances are only as accurate as the entries members record. RoomLedger is not responsible for disputed amounts, missed entries or transfers that were never made.',
      'The register is a shared record, not a legal statement of debt. Disputes between roommates must be resolved between them.',
    ],
  },
  {
    id: 'availability',
    title: 'Availability and changes',
    body: [
      'The service is provided as-is and may change, be interrupted or be discontinued. Maintenance, third-party outages and network problems can make it temporarily unavailable.',
      'Features may be added, changed or removed. Anything described on the marketing pages reflects the product at the time of publication.',
    ],
  },
  {
    id: 'fees',
    title: 'Fees',
    body: [
      'RoomLedger is currently free to use. No payment details are collected and no subscription is active.',
      'If paid plans are introduced later, they will be announced before they apply and the existing free plan will remain available.',
    ],
  },
  {
    id: 'data',
    title: 'Your data',
    body: [
      'You keep ownership of the entries you add. You grant RoomLedger the permission needed to store and display those entries to the members of the room they belong to.',
      'Data handling is described in the privacy policy. Deletion requests are reviewed as described there.',
    ],
  },
  {
    id: 'termination',
    title: 'Suspension and termination',
    body: [
      'Access may be suspended or terminated if these terms are broken or if the service is misused in a way that risks other users’ data.',
      'You may stop using RoomLedger at any time. If you own a room, resolve outstanding balances with your members before leaving it.',
    ],
  },
  {
    id: 'liability',
    title: 'Disclaimers and limitation of liability',
    body: [
      'The service is provided without warranties of any kind, express or implied, including fitness for a particular purpose.',
      'To the maximum extent permitted by law, RoomLedger is not liable for indirect or consequential losses, lost data, or financial disagreements between members arising from entries in the register.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    body: [
      `Questions about these terms can be sent to ${SUPPORT_EMAIL}.`,
      'These terms are a draft and require legal review before a commercial launch, including jurisdiction-specific clauses.',
    ],
  },
];

export const PrivacyPage: React.FC = () => {
  usePageMeta({
    title: 'Privacy Policy — RoomLedger',
    description:
      'How RoomLedger handles account details, household financial records, room access, invitations, retention and data deletion requests.',
  });

  return (
    <LegalDocument
      title="Privacy Policy"
      updated="14 November 2026"
      intro="What RoomLedger stores, who inside a room can see it, and what you can ask us to delete."
      sections={PRIVACY_SECTIONS}
    />
  );
};

export const TermsPage: React.FC = () => {
  usePageMeta({
    title: 'Terms of Service — RoomLedger',
    description:
      'The terms that apply to using RoomLedger: accounts, rooms and roles, acceptable use, record accuracy, availability and liability.',
  });

  return (
    <LegalDocument
      title="Terms of Service"
      updated="14 November 2026"
      intro="The rules for using RoomLedger, written to match how the service actually behaves today."
      sections={TERMS_SECTIONS}
    />
  );
};
