import React from 'react';
import { MailCheck, KeyRound, ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';
import { LoginView } from '../components/auth/LoginView';
import { Link, useRouter } from '../lib/router';
import { usePageMeta } from '../lib/usePageMeta';
import { SiteLayout } from '../components/site/SiteLayout';
import { Container } from '../components/ui/Layout';
import { Button } from '../components/ui/Button';

type AuthScreen = 'signin' | 'signup' | 'forgot';

const ROUTES: Record<AuthScreen, string> = {
  signin: '/login',
  signup: '/signup',
  forgot: '/forgot-password',
};

const META: Record<AuthScreen, { title: string; description: string }> = {
  signin: {
    title: 'Log In — RoomLedger',
    description: 'Sign in to your RoomLedger account to open your household register.',
  },
  signup: {
    title: 'Create Your Account — RoomLedger',
    description: 'Create a free RoomLedger account to start a shared household expense register.',
  },
  forgot: {
    title: 'Reset Your Password — RoomLedger',
    description: 'Request a secure password reset link for your RoomLedger account.',
  },
};

/** /login, /signup and /forgot-password share one panel; the route decides which form opens. */
export const AuthPage: React.FC<{ screen: AuthScreen }> = ({ screen }) => {
  const { navigate } = useRouter();
  usePageMeta({ ...META[screen], indexable: false });

  return (
    <LoginView
      initialScreen={screen}
      onScreenChange={(next) => {
        if (next === 'signin' || next === 'signup' || next === 'forgot') {
          navigate(ROUTES[next], { replace: true });
        }
      }}
    />
  );
};

/** Post-signup screen: instructions for confirming the email address. */
export const VerifyEmailPage: React.FC = () => {
  usePageMeta({
    title: 'Confirm Your Email — RoomLedger',
    description: 'Confirm your email address to finish creating your RoomLedger account.',
    indexable: false,
  });

  return (
    <SiteLayout>
      <Container className="py-28 sm:py-32">
        <div className="mx-auto max-w-md">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-7 sm:p-8 shadow-[0_24px_60px_-40px_rgba(15,23,42,0.4)]">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#4338CA]">
              <MailCheck className="w-6 h-6" />
            </span>
            <h1 className="mt-5 text-xl font-extrabold tracking-tight text-[#0F172A]">Confirm your email address</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-[#64748B]">
              We send a confirmation link when an account is created. Open that link on this device, then sign in with
              the same email address and password.
            </p>

            <ul className="mt-5 space-y-2.5 text-[12px] text-[#475569]">
              {[
                'Check the inbox of the address you signed up with — and the spam folder.',
                'The link opens the app and confirms your address automatically.',
                'Until it is confirmed, signing in returns you to the sign-in form.',
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#4338CA]" />
                  {item}
                </li>
              ))}
            </ul>

            <div className="mt-7 space-y-2.5">
              <Button to="/login" size="lg" fullWidth>
                Go to sign in
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button to="/contact" variant="secondary" size="lg" fullWidth>
                I did not receive the email
              </Button>
            </div>
          </div>

          <p className="mt-5 text-center text-[11px] text-[#94A3B8]">
            Still stuck? Write to support from the{' '}
            <Link to="/contact" className="font-semibold text-[#4338CA]">
              contact page
            </Link>
            .
          </p>
        </div>
      </Container>
    </SiteLayout>
  );
};

/** /reset-password opened without a recovery session. */
export const ResetLinkPage: React.FC = () => {
  usePageMeta({
    title: 'Reset Your Password — RoomLedger',
    description: 'Open the password reset link from your email to choose a new password.',
    indexable: false,
  });

  return (
    <SiteLayout>
      <Container className="py-28 sm:py-32">
        <div className="mx-auto max-w-md">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-7 sm:p-8 shadow-[0_24px_60px_-40px_rgba(15,23,42,0.4)]">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#4338CA]">
              <KeyRound className="w-6 h-6" />
            </span>
            <h1 className="mt-5 text-xl font-extrabold tracking-tight text-[#0F172A]">This page opens from your email</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-[#64748B]">
              Password resets must start from the link we email you — that link verifies the request. If you arrived
              here directly, request a new one.
            </p>

            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <ShieldCheck className="mt-0.5 w-4 h-4 shrink-0 text-[#4338CA]" />
              <p className="text-[12px] leading-relaxed text-[#64748B]">
                Reset links expire after a short period. If yours has expired, request another below.
              </p>
            </div>

            <div className="mt-7 space-y-2.5">
              <Button to="/forgot-password" size="lg" fullWidth>
                Request a new reset link
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button to="/login" variant="secondary" size="lg" fullWidth>
                <ArrowLeft className="w-4 h-4" />
                Back to sign in
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </SiteLayout>
  );
};
