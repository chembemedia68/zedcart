import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, ShieldCheck } from 'lucide-react';
import {
  checkAdminExists,
  checkIsAdmin,
  claimInitialAdmin,
} from '../lib/supabaseAdmin';
import { supabase } from '../supabaseClient.js';

interface AdminSignUpProps {
  onSuccess: () => void;
  onSignUpComplete: (email: string) => void;
  onNavigate: (path: '/' | '/login' | '/admin' | '/admin/login' | '/admin/signup') => void;
}

export function AdminSignUp({
  onSuccess,
  onSignUpComplete,
  onNavigate,
}: AdminSignUpProps) {
  const [setupState, setSetupState] = useState<'checking' | 'open' | 'locked' | 'missing_sql'>(
    'checking'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    checkAdminExists().then((exists) => {
      if (!active) return;
      if (exists === null) {
        setSetupState('missing_sql');
      } else if (exists) {
        setSetupState('locked');
      } else {
        setSetupState('open');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanedEmail = email.trim();
    if (!cleanedEmail || !cleanedEmail.includes('@') || !cleanedEmail.includes('.')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Please choose a strong password of at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const stillExists = await checkAdminExists();
      if (stillExists === true) {
        setSetupState('locked');
        return;
      }

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: cleanedEmail,
        password,
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      // If email confirmation is required, do not claim yet — direct to /admin/login
      if (!data.session?.user) {
        setPassword('');
        setConfirmPassword('');
        onSignUpComplete(cleanedEmail);
        return;
      }

      // Session exists immediately: attempt atomic one-time initial admin claim
      const claimed = await claimInitialAdmin();
      const verified = claimed || (await checkIsAdmin(data.session.user.id));

      if (!verified) {
        await supabase.auth.signOut();
        setSetupState('locked');
        return;
      }

      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Unable to complete admin setup right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (setupState === 'checking') {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center px-4">
        <div className="inline-flex items-center gap-2.5 text-sm font-medium text-on-surface-variant">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>Checking admin setup status...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col justify-center px-4 py-12">
      <div className="w-full max-w-md mx-auto">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-on-surface-variant hover:text-primary mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to ZedCart</span>
        </button>

        <div className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-7 sm:p-9 shadow-sm">
          <div className="mb-7">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                {setupState === 'locked' ? (
                  <Lock className="w-5 h-5" />
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
              </div>
              <p className="font-display text-xl font-bold text-primary">
                ZedCart Admin
              </p>
            </div>
            <h1 className="font-display text-2xl font-bold text-on-background mb-1">
              {setupState === 'locked'
                ? 'Admin signup is closed'
                : setupState === 'missing_sql'
                  ? 'Finish database setup first'
                  : 'Create initial admin account'}
            </h1>
            <p className="text-sm text-on-surface-variant">
              {setupState === 'locked'
                ? 'An admin account has already been configured. For security, sign up closes permanently once the first admin exists.'
                : setupState === 'missing_sql'
                  ? 'Run the updated /supabase/admin_setup.sql in your Supabase SQL Editor first, then refresh this page.'
                  : 'One-time setup for the store owner. This form locks automatically once your admin account is claimed.'}
            </p>
          </div>

          {setupState === 'locked' || setupState === 'missing_sql' ? (
            <button
              type="button"
              onClick={() => onNavigate('/admin/login')}
              className="w-full py-3 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
            >
              Go to Admin Sign In
            </button>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="admin-signup-email"
                  className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                >
                  Admin email address
                </label>
                <input
                  id="admin-signup-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-signup-password"
                  className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                >
                  Password (8+ characters)
                </label>
                <div className="relative">
                  <input
                    id="admin-signup-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Choose a strong password"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-outline hover:text-on-surface cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-signup-confirm"
                  className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                >
                  Confirm password
                </label>
                <input
                  id="admin-signup-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat your password"
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{loading ? 'Creating admin account...' : 'Create Admin Account'}</span>
              </button>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-medium text-momo-airtel bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
                >
                  {error}
                </p>
              )}
            </form>
          )}

          <p className="text-sm text-center text-on-surface-variant mt-6 pt-5 border-t border-outline-variant/40">
            Already have an admin account?{' '}
            <button
              type="button"
              onClick={() => onNavigate('/admin/login')}
              className="font-semibold text-primary hover:underline cursor-pointer"
            >
              Admin sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
