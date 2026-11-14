/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { RoomProvider, useRoom } from './context/RoomContext';
import { Navbar } from './components/layout/Navbar';
import { MonthlyRegisterView } from './components/register/MonthlyRegisterView';
import { SettingsView } from './components/settings/SettingsView';
import { LoginView } from './components/auth/LoginView';
import { NoRoomView } from './components/rooms/NoRoomView';
import { useServiceWorkerUpdate } from './lib/pwa';
import { Wallet, RefreshCw } from 'lucide-react';
import { RouterProvider, useRouter } from './lib/router';
import { usePageMeta } from './lib/usePageMeta';

// Marketing pages are split out of the dashboard bundle: a signed-in user never downloads them.
const LandingPage = React.lazy(() => import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })));
const FeaturesPage = React.lazy(() => import('./pages/FeaturesPage').then((m) => ({ default: m.FeaturesPage })));
const HowItWorksPage = React.lazy(() =>
  import('./pages/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage }))
);
const PricingPage = React.lazy(() => import('./pages/PricingPage').then((m) => ({ default: m.PricingPage })));
const FaqPage = React.lazy(() => import('./pages/FaqPage').then((m) => ({ default: m.FaqPage })));
const AboutPage = React.lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ContactPage = React.lazy(() => import('./pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const PrivacyPage = React.lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.PrivacyPage })));
const TermsPage = React.lazy(() => import('./pages/LegalPages').then((m) => ({ default: m.TermsPage })));
const NotFoundPage = React.lazy(() => import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));

import { AuthPage, ResetLinkPage, VerifyEmailPage } from './pages/AuthPages';
const LoadingScreen: React.FC<{ label: string }> = ({ label }) => (
  <div className="min-h-screen bg-[#F7F9FC] flex flex-col items-center justify-center gap-3 text-[#172B4D]">
    <div className="w-12 h-12 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center shadow-md animate-pulse">
      <Wallet className="w-6 h-6" />
    </div>
    <span className="text-xs font-semibold text-[#64748B]">{label}</span>
  </div>
);

const RedirectTo: React.FC<{ to: string }> = ({ to }) => {
  const { navigate } = useRouter();
  useEffect(() => {
    navigate(to, { replace: true });
  }, [to, navigate]);
  return <LoadingScreen label="Opening…" />;
};

/**
 * The authenticated application. Markup intentionally unchanged from the
 * pre-website build so financial views, the navbar and the footer behave exactly
 * as they did before the public site was added.
 */
const DashboardShell: React.FC = () => {
  const { activePage, room, members } = useRoom();
  const { updateReady, applyUpdate } = useServiceWorkerUpdate();

  usePageMeta({
    title: `${room.name} — RoomLedger`,
    description: 'Your household expense register.',
    indexable: false,
  });

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col text-[#172B4D] antialiased selection:bg-[#2563EB] selection:text-white">
      {/* Shown once after a deploy: the cached app shell predates the new sign-in flow. */}
      {updateReady && (
        <div className="fixed bottom-[calc(0.75rem_+_var(--safe-bottom))] left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1.5rem)] max-w-md bg-[#142B4A] text-white rounded-xl shadow-lg px-3.5 py-3 flex items-center gap-3">
          <RefreshCw className="w-4 h-4 shrink-0 text-[#93C5FD]" />
          <p className="flex-1 text-[11px] leading-snug">
            A new RoomLedger version is available — sign-in was upgraded. Reload to continue.
          </p>
          <button
            type="button"
            onClick={applyUpdate}
            className="shrink-0 px-3 py-1.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-semibold rounded-lg cursor-pointer"
          >
            Reload
          </button>
        </div>
      )}

      {/* Top Navbar with Page 1 / Page 2 switcher and Month Navigation */}
      <Navbar />

      {/* Main Container: Exact 2 Pages */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 overflow-x-hidden">
        {activePage === 'register' && <MonthlyRegisterView />}
        {activePage === 'settings' && <SettingsView />}
      </main>

      {/* Clean Fintech Footer */}
      <footer className="bg-white border-t border-[#E2E8F0] py-3.5 sm:py-4 text-center text-xs text-[#64748B]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#142B4A]">RoomLedger</span>
            <span className="text-[#CBD5E1]">•</span>
            <span>{room.name}</span>
          </div>
          <p className="text-[#94A3B8] text-[11px] sm:text-xs">
            Participant-based splitting · {members.length || 0} members · All records in Pakistani
            Rupee (PKR)
          </p>
        </div>
      </footer>
    </div>
  );
};

/** Signed-in entry point: shows the register, or the create/join room screen. */
const DashboardRoute: React.FC = () => {
  const { authMode, rooms, workspaceLoading } = useRoom();

  if (authMode === 'supabase' && rooms.length === 0) {
    return workspaceLoading ? <LoadingScreen label="Loading your rooms…" /> : <NoRoomView />;
  }

  return <DashboardShell />;
};

const SESSION_STORAGE_KEY = 'roomledger_auth_session';

/**
 * Anonymous visitors should see the marketing site immediately instead of a
 * "restoring session" splash. The stored session is only used as a hint for
 * whether waiting is worthwhile — access control still comes from Supabase.
 */
function hasStoredSessionHint(): boolean {
  try {
    return Boolean(window.localStorage.getItem(SESSION_STORAGE_KEY));
  } catch {
    return false;
  }
}

const AppRoutes: React.FC = () => {
  const { isAuthenticated, authLoading, passwordRecovery } = useRoom();
  const { path, navigate } = useRouter();

  // A recovery link must land on the password form even if the app opened elsewhere.
  useEffect(() => {
    if (authLoading) return;
    if (passwordRecovery && path !== '/reset-password') {
      navigate('/reset-password', { replace: true });
    }
  }, [authLoading, passwordRecovery, path, navigate]);

  // Only block the first paint when a session is likely to exist.
  if (authLoading && hasStoredSessionHint()) return <LoadingScreen label="Restoring your session…" />;

  // Password recovery takes over the whole app until the new password is saved.
  if (passwordRecovery) return <LoginView />;

  switch (path) {
    case '/':
      return isAuthenticated ? <DashboardRoute /> : <LandingPage />;

    // Public website home: always the marketing page, even when signed in.
    case '/home':
      return <LandingPage />;

    case '/dashboard':
    case '/app':
      return isAuthenticated ? <DashboardRoute /> : <RedirectTo to="/login" />;

    case '/login':
      return isAuthenticated ? <RedirectTo to="/" /> : <AuthPage screen="signin" />;

    case '/signup':
      return isAuthenticated ? <RedirectTo to="/" /> : <AuthPage screen="signup" />;

    case '/forgot-password':
      return <AuthPage screen="forgot" />;

    case '/reset-password':
      return <ResetLinkPage />;

    case '/verify-email':
      return <VerifyEmailPage />;

    case '/features':
      return <FeaturesPage />;

    case '/how-it-works':
      return <HowItWorksPage />;

    case '/pricing':
      return <PricingPage />;

    case '/faq':
      return <FaqPage />;

    case '/about':
      return <AboutPage />;

    case '/contact':
      return <ContactPage />;

    case '/privacy':
      return <PrivacyPage />;

    case '/terms':
      return <TermsPage />;

    default:
      return <NotFoundPage />;
  }
};

export default function App() {
  return (
    <RouterProvider>
      <RoomProvider>
        <React.Suspense fallback={<LoadingScreen label="Loading…" />}>
          <AppRoutes />
        </React.Suspense>
      </RoomProvider>
    </RouterProvider>
  );
}
