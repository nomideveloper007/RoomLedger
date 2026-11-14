import React, { useState } from 'react';
import { AuthService, AuthUser } from '../../lib/auth';
import { useRoom } from '../../context/RoomContext';
import {
  Wallet,
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  UserRound,
  MailCheck,
  KeyRound,
  ArrowLeft,
} from 'lucide-react';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { Link } from '../../lib/router';

type Screen = 'signin' | 'signup' | 'forgot' | 'recovery';

interface LoginViewProps {
  onSuccess?: (user: AuthUser) => void;
  roomName?: string;
  /** Lets the public /login and /signup routes drive which form is shown. */
  initialScreen?: Screen;
  /** Reported back so the route can mirror the visible form. */
  onScreenChange?: (screen: Screen) => void;
}

const inputCls =
  'w-full pl-9 pr-3.5 py-3 bg-white border border-[#CBD5E1] rounded-lg text-sm text-[#172B4D] placeholder-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-transparent transition-all min-h-[46px]';
const submitCls =
  'w-full py-3 px-4 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-[#CBD5E1] text-white font-semibold text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer mt-2 min-h-[46px] touch-manipulation';

const Shell: React.FC<{ subtitle: string; children: React.ReactNode }> = ({ subtitle, children }) => (
  <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center px-4 py-14 sm:py-16 relative text-[#0F172A]">
    <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between gap-3">
      <Link
        to="/home"
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[11px] font-semibold text-[#475569] hover:text-[#0F172A] hover:border-[#CBD5E1] transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to home
      </Link>
      <PWAInstallButton compact />
    </div>
    <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[350px] bg-[#EEF2FF] rounded-full blur-3xl pointer-events-none" />
    <div className="w-full max-w-md relative z-10 space-y-6">
      <div className="text-center space-y-2">
        <Link to="/home" className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-[#4338CA] to-[#7C3AED] text-white shadow-[0_12px_28px_-14px_rgba(67,56,202,0.9)] mb-1">
          <Wallet className="w-7 h-7" />
        </Link>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0F172A]">RoomLedger</h1>
        <p className="text-xs text-[#64748B]">{subtitle}</p>
      </div>
      {children}
    </div>
  </div>
);

const Banner: React.FC<{ type: 'error' | 'success'; children: React.ReactNode }> = ({ type, children }) =>
  type === 'error' ? (
    <div className="p-3.5 bg-[#FEF2F2] border border-[#DC2626]/30 rounded-xl text-xs text-[#DC2626] flex items-start gap-2.5">
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
      <div className="flex-1 font-medium">{children}</div>
    </div>
  ) : (
    <div className="p-3.5 bg-[#F0FDF4] border border-[#16A34A]/30 rounded-xl text-xs text-[#15803D] flex items-start gap-2.5">
      <MailCheck className="w-4 h-4 shrink-0 mt-0.5" />
      <div className="flex-1 font-medium">{children}</div>
    </div>
  );

/** Original single-account flow. Kept until the Supabase flow passes every acceptance test. */
const LegacyPanel: React.FC<LoginViewProps> = ({ onSuccess, roomName = 'RoomLedger' }) => {
  const { login } = useRoom();
  const authorizedEmail = AuthService.getAuthorizedEmail();

  const [email, setEmail] = useState(() => authorizedEmail || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const res = await login(email, password);
      if (res.success) {
        const curUser = AuthService.getCurrentUser();
        if (curUser && onSuccess) onSuccess(curUser);
      } else {
        setError(res.error || 'Invalid credentials.');
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Shell subtitle={`Premium Household Expense Register · ${roomName}`}>
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-[0_4px_20px_rgba(0,0,0,0.04)] space-y-5">
        <div className="border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#142B4A] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#2563EB]" />
              <span>Authorized Sign In</span>
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EFF6FF] text-[#2563EB] border border-[#CBD5E1]/60">
              Legacy Mode
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            Enter your room member or admin credentials to access the register:
          </p>
        </div>

        {error && <Banner type="error">{error}</Banner>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#142B4A] uppercase tracking-wider mb-1.5">
              Login Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                required
                autoFocus={!email}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={`${inputCls} font-mono text-xs sm:text-sm`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#142B4A] uppercase tracking-wider mb-1.5">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoFocus={Boolean(email)}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`${inputCls} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#94A3B8] hover:text-[#172B4D] transition-colors cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'View password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4 text-[#2563EB]" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={isLoading} className={submitCls}>
            {isLoading ? (
              <span>Verifying credentials...</span>
            ) : (
              <>
                <span>Sign In to Register</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="pt-2 border-t border-[#E2E8F0] text-center space-y-1">
          <div className="text-[11px] text-[#64748B] flex items-center justify-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#2563EB]" />
            <span className="font-medium">Legacy mode — set VITE_AUTH_MODE=supabase to migrate</span>
          </div>
          <p className="text-[10px] text-[#94A3B8]">
            New authentication is being rolled out with PostgreSQL Row-Level Security
          </p>
        </div>
      </div>
    </Shell>
  );
};

/** Real Supabase Auth: sign in, sign up with email confirmation, password reset + recovery. */
const SupabasePanel: React.FC<LoginViewProps> = ({ roomName = 'RoomLedger', initialScreen, onScreenChange }) => {
  const { login, signUp, resetPassword, completePasswordRecovery, passwordRecovery, authLoading } =
    useRoom();

  const [localScreen, setLocalScreen] = useState<Screen>('signin');
  const screen: Screen = passwordRecovery ? 'recovery' : initialScreen ?? localScreen;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const recoveryActive = passwordRecovery || screen === 'recovery';

  const resetMessages = () => {
    setError(null);
    setNotice(null);
  };

  const goTo = (next: Screen) => {
    resetMessages();
    setPassword('');
    setConfirm('');
    setLocalScreen(next);
    onScreenChange?.(next);
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setIsLoading(true);
    try {
      const res = await login(email, password);
      if (!res.success) setError(res.error || 'Could not sign in.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!acceptedTerms) {
      setError('Please accept the Terms of Service and Privacy Policy to create an account.');
      return;
    }
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await signUp(email, password, fullName);
      if (!res.success) {
        setError(res.error || 'Could not create the account.');
      } else if (res.needsEmailConfirmation) {
        setNotice(
          `Account created. We sent a confirmation link to ${email.trim().toLowerCase()} — open it, then sign in here.`
        );
        setPassword('');
        setConfirm('');
        setAcceptedTerms(false);
        // Mirror the switch in the URL without clearing the confirmation notice.
        setLocalScreen('signin');
        onScreenChange?.('signin');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    setIsLoading(true);
    try {
      const res = await resetPassword(email);
      if (res.success) {
        setNotice(`Password reset link sent to ${email.trim().toLowerCase()}. Check your inbox.`);
      } else {
        setError(res.error || 'Could not send the reset link.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await completePasswordRecovery(password);
      if (!res.success) setError(res.error || 'Could not update the password.');
    } finally {
      setIsLoading(false);
    }
  };

  const heading = recoveryActive
    ? 'Set a New Password'
    : screen === 'signup'
    ? 'Create Your Account'
    : screen === 'forgot'
    ? 'Reset Your Password'
    : 'Sign In';

  return (
    <Shell subtitle={`Multi-room household register · ${roomName}`}>
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 shadow-[0_4px_20px_rgba(0,0,0,0.04)] space-y-5">
        <div className="border-b border-[#E2E8F0] pb-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#142B4A] flex items-center gap-2">
              {recoveryActive ? (
                <KeyRound className="w-5 h-5 text-[#2563EB]" />
              ) : (
                <ShieldCheck className="w-5 h-5 text-[#2563EB]" />
              )}
              <span>{heading}</span>
            </h2>
            {!recoveryActive && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EFF6FF] text-[#2563EB] border border-[#CBD5E1]/60">
                Secure Auth
              </span>
            )}
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            {recoveryActive
              ? 'Choose a new password for your account.'
              : screen === 'signup'
              ? 'Register with your email — we will send a confirmation link.'
              : screen === 'forgot'
              ? 'We will email you a secure link to set a new password.'
              : 'Email and password, protected by Supabase Auth and Row-Level Security.'}
          </p>
        </div>

        {error && <Banner type="error">{error}</Banner>}
        {notice && <Banner type="success">{notice}</Banner>}

        {recoveryActive ? (
          <form onSubmit={handleRecovery} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#142B4A] uppercase tracking-wider mb-1.5">
                New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className={`${inputCls} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#94A3B8] hover:text-[#172B4D] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'View password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4 text-[#2563EB]" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#142B4A] uppercase tracking-wider mb-1.5">
                Confirm New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repeat the password"
                  className={inputCls}
                />
              </div>
            </div>
            <button type="submit" disabled={isLoading || authLoading} className={submitCls}>
              {isLoading ? 'Saving…' : 'Save New Password'}
            </button>
          </form>
        ) : screen === 'signin' ? (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#142B4A] uppercase tracking-wider mb-1.5">
                Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-[#142B4A] uppercase tracking-wider">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => goTo('forgot')}
                  className="text-[11px] font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                >
                  Forgot?
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputCls} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#94A3B8] hover:text-[#172B4D] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'View password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4 text-[#2563EB]" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={isLoading} className={submitCls}>
              {isLoading ? (
                <span>Signing in…</span>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        ) : screen === 'signup' ? (
          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#142B4A] uppercase tracking-wider mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                  <UserRound className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Noman Ahmed"
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#142B4A] uppercase tracking-wider mb-1.5">
                Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputCls}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#142B4A] uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className={`${inputCls} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#94A3B8] hover:text-[#172B4D] cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'View password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4 text-[#2563EB]" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#142B4A] uppercase tracking-wider mb-1.5">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repeat the password"
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <input
                id="accept-terms"
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => {
                  setAcceptedTerms(e.target.checked);
                  if (e.target.checked) setError(null);
                }}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#CBD5E1] accent-[#4338CA]"
              />
              <label htmlFor="accept-terms" className="text-[11px] leading-relaxed text-[#64748B]">
                I agree to the{' '}
                <Link to="/terms" className="font-semibold text-[#4338CA] hover:text-[#3730A3]">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link to="/privacy" className="font-semibold text-[#4338CA] hover:text-[#3730A3]">
                  Privacy Policy
                </Link>
                .
              </label>
            </div>
            <button type="submit" disabled={isLoading} className={submitCls}>
              {isLoading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleForgot} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#142B4A] uppercase tracking-wider mb-1.5">
                Account Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#94A3B8]">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputCls}
                />
              </div>
            </div>
            <button type="submit" disabled={isLoading} className={submitCls}>
              {isLoading ? 'Sending…' : 'Send Reset Link'}
            </button>
          </form>
        )}

        {!recoveryActive && (
          <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2 text-[11px]">
            {screen === 'signin' ? (
              <button
                type="button"
                onClick={() => goTo('signup')}
                className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
              >
                New here? Create an account
              </button>
            ) : (
              <button
                type="button"
                onClick={() => goTo('signin')}
                className="font-semibold text-[#64748B] hover:text-[#172B4D] cursor-pointer inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3 h-3" /> Back to sign in
              </button>
            )}
            <span className="inline-flex items-center gap-1 text-[#94A3B8]">
              <Lock className="w-3 h-3" /> Supabase Auth
            </span>
          </div>
        )}
      </div>

      <p className="text-center text-[10px] text-[#94A3B8]">
        Access to room data is enforced in PostgreSQL by Row-Level Security, not by this form.
      </p>
    </Shell>
  );
};

export const LoginView: React.FC<LoginViewProps> = (props) => {
  const { authMode } = useRoom();
  return authMode === 'supabase' ? <SupabasePanel {...props} /> : <LegacyPanel {...props} />;
};
