import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Mail, Send, ShieldCheck, Info, Loader2 } from 'lucide-react';
import { usePageMeta } from '../lib/usePageMeta';
import { Link } from '../lib/router';
import { SiteLayout } from '../components/site/SiteLayout';
import { Container, PageHero, Section } from '../components/ui/Layout';
import {
  buildMailtoLink,
  isContactEndpointConfigured,
  submitContactForm,
  SUPPORT_EMAIL,
  type ContactPayload,
} from '../lib/contact';

type Field = keyof ContactPayload;
type Errors = Partial<Record<Field, string>>;
type Status = 'idle' | 'sending' | 'sent' | 'not-configured' | 'error';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const FIELD_CLASS =
  'w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#0F172A] placeholder-[#94A3B8] transition-colors min-h-[48px] ' +
  'focus:outline-none focus:ring-2 focus:ring-[#4338CA] focus:border-transparent';

function validate(values: ContactPayload): Errors {
  const errors: Errors = {};
  if (values.name.trim().length < 2) errors.name = 'Please enter your name.';
  if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter a valid email address.';
  if (values.subject.trim().length < 3) errors.subject = 'Add a short subject.';
  if (values.message.trim().length < 10) errors.message = 'Please describe your question in at least 10 characters.';
  return errors;
}

const Label: React.FC<{ htmlFor: string; children: React.ReactNode }> = ({ htmlFor, children }) => (
  <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#334155]">
    {children}
  </label>
);

const FieldError: React.FC<{ message?: string }> = ({ message }) =>
  message ? (
    <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#DC2626]">
      <AlertCircle className="w-3 h-3" />
      {message}
    </p>
  ) : null;

export const ContactPage: React.FC = () => {
  usePageMeta({
    title: 'Contact & Support — RoomLedger',
    description:
      'Contact the RoomLedger team about accounts, room access, billing (none today), bug reports or data deletion requests.',
  });

  const [values, setValues] = useState<ContactPayload>({ name: '', email: '', subject: '', message: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const setField = (field: Field, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (status !== 'idle') setStatus('idle');
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setStatus('sending');
    setErrorMessage('');

    const result = await submitContactForm(values);
    if (result.status === 'sent') {
      setStatus('sent');
      setValues({ name: '', email: '', subject: '', message: '' });
      return;
    }
    if (result.status === 'not-configured') {
      setStatus('not-configured');
      return;
    }
    setStatus('error');
    setErrorMessage(result.message);
  };

  return (
    <SiteLayout>
      <PageHero
        eyebrow="Contact"
        title="Talk to the people who build it"
        description="Questions about access, invitations, your register or deleting your data — send them here. No support bot, no ticket maze."
      />

      <Section tone="white">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14">
            <div>
              <form onSubmit={handleSubmit} noValidate className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-[0_20px_50px_-36px_rgba(15,23,42,0.4)]">
                <h2 className="text-lg font-bold text-[#0F172A]">Send a message</h2>
                <p className="mt-1 text-[13px] text-[#64748B]">
                  All fields are required. We reply from a real inbox.
                </p>

                {status === 'sent' && (
                  <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#16A34A]/30 bg-[#F0FDF4] p-4">
                    <CheckCircle2 className="mt-0.5 w-4 h-4 shrink-0 text-[#16A34A]" />
                    <div>
                      <p className="text-[13px] font-semibold text-[#15803D]">Message sent.</p>
                      <p className="mt-0.5 text-[12px] text-[#15803D]/80">
                        Thanks — we have received your message and will reply to the email you provided.
                      </p>
                    </div>
                  </div>
                )}

                {status === 'not-configured' && (
                  <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#FFFBEB] p-4">
                    <Info className="mt-0.5 w-4 h-4 shrink-0 text-[#B45309]" />
                    <div>
                      <p className="text-[13px] font-semibold text-[#B45309]">Email delivery is not configured yet.</p>
                      <p className="mt-1 text-[12px] leading-relaxed text-[#92400E]">
                        This form is validated and ready, but no email service is connected to the deployment, so the
                        message was not sent. Continue by email instead:
                      </p>
                      <a
                        href={buildMailtoLink(values)}
                        className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-bold text-[#92400E] underline underline-offset-2"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        Open your mail app with this message
                      </a>
                    </div>
                  </div>
                )}

                {status === 'error' && (
                  <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#DC2626]/30 bg-[#FEF2F2] p-4">
                    <AlertCircle className="mt-0.5 w-4 h-4 shrink-0 text-[#DC2626]" />
                    <div>
                      <p className="text-[13px] font-semibold text-[#DC2626]">Message not sent.</p>
                      <p className="mt-0.5 text-[12px] text-[#DC2626]/80">{errorMessage}</p>
                    </div>
                  </div>
                )}

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="contact-name">Name</Label>
                    <input
                      id="contact-name"
                      type="text"
                      autoComplete="name"
                      value={values.name}
                      onChange={(event) => setField('name', event.target.value)}
                      placeholder="Your full name"
                      aria-invalid={Boolean(errors.name)}
                      className={`${FIELD_CLASS} ${errors.name ? 'border-[#DC2626]' : 'border-[#E2E8F0]'}`}
                    />
                    <FieldError message={errors.name} />
                  </div>

                  <div>
                    <Label htmlFor="contact-email">Email</Label>
                    <input
                      id="contact-email"
                      type="email"
                      autoComplete="email"
                      value={values.email}
                      onChange={(event) => setField('email', event.target.value)}
                      placeholder="you@example.com"
                      aria-invalid={Boolean(errors.email)}
                      className={`${FIELD_CLASS} ${errors.email ? 'border-[#DC2626]' : 'border-[#E2E8F0]'}`}
                    />
                    <FieldError message={errors.email} />
                  </div>
                </div>

                <div className="mt-4">
                  <Label htmlFor="contact-subject">Subject</Label>
                  <input
                    id="contact-subject"
                    type="text"
                    value={values.subject}
                    onChange={(event) => setField('subject', event.target.value)}
                    placeholder="What is this about?"
                    aria-invalid={Boolean(errors.subject)}
                    className={`${FIELD_CLASS} ${errors.subject ? 'border-[#DC2626]' : 'border-[#E2E8F0]'}`}
                  />
                  <FieldError message={errors.subject} />
                </div>

                <div className="mt-4">
                  <Label htmlFor="contact-message">Message</Label>
                  <textarea
                    id="contact-message"
                    rows={6}
                    value={values.message}
                    onChange={(event) => setField('message', event.target.value)}
                    placeholder="Describe the issue or question, including your room name if relevant."
                    aria-invalid={Boolean(errors.message)}
                    className={`${FIELD_CLASS} resize-y min-h-[140px] ${errors.message ? 'border-[#DC2626]' : 'border-[#E2E8F0]'}`}
                  />
                  <FieldError message={errors.message} />
                </div>

                <button
                  type="submit"
                  disabled={status === 'sending'}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4338CA] px-6 py-3.5 text-sm font-semibold text-white min-h-[50px] shadow-[0_10px_30px_-14px_rgba(67,56,202,0.7)] transition-colors hover:bg-[#3730A3] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {status === 'sending' ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending…
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Send message
                    </>
                  )}
                </button>

                <p className="mt-3 text-center text-[11px] text-[#94A3B8]">
                  Never send passwords, wallet balances or full card numbers through this form.
                </p>
              </form>
            </div>

            <aside className="space-y-4">
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FCFDFF] p-6">
                <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#94A3B8]">Direct email</h3>
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="mt-2 inline-flex items-center gap-2 text-sm font-semibold text-[#4338CA] hover:text-[#3730A3] break-all"
                >
                  <Mail className="w-4 h-4 shrink-0" />
                  {SUPPORT_EMAIL}
                </a>
                <p className="mt-3 text-[12px] leading-relaxed text-[#64748B]">
                  Replies usually arrive within a few business days. Include your room name and the email address you
                  signed up with.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                <h3 className="text-[13px] font-bold uppercase tracking-wider text-[#94A3B8]">Faster answers</h3>
                <ul className="mt-3 space-y-2.5 text-[13px]">
                  <li>
                    <Link to="/faq" className="text-[#334155] hover:text-[#4338CA]">
                      FAQ — rooms, splits and permissions
                    </Link>
                  </li>
                  <li>
                    <Link to="/how-it-works" className="text-[#334155] hover:text-[#4338CA]">
                      How invitations and roles work
                    </Link>
                  </li>
                  <li>
                    <Link to="/privacy" className="text-[#334155] hover:text-[#4338CA]">
                      Privacy policy and data deletion
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-6">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 w-4 h-4 shrink-0 text-[#4338CA]" />
                  <p className="text-[12px] leading-relaxed text-[#64748B]">
                    Account and data deletion requests are handled manually. Email from the address attached to the
                    account so the request can be verified.
                  </p>
                </div>
              </div>

              {!isContactEndpointConfigured && (
                <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">Setup note</p>
                  <p className="mt-2 text-[11px] leading-relaxed text-[#64748B]">
                    This form stays in “not sent” mode until an email endpoint is configured. Set
                    <code className="mx-1 rounded bg-[#F1F5F9] px-1 py-0.5 text-[10px] text-[#334155]">
                      VITE_CONTACT_ENDPOINT
                    </code>
                    to a form endpoint that accepts a JSON POST.
                  </p>
                </div>
              )}
            </aside>
          </div>
        </Container>
      </Section>
    </SiteLayout>
  );
};
