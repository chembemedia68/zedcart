import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { checkAdminExists, checkIsAdmin, claimInitialAdmin } from '../lib/supabaseAdmin';
import { supabase } from '../supabaseClient.js';

interface AdminSignInProps {
  initialEmail?: string;
  successMessage?: string;
  onSuccess: () => void;
  onNavigate: (path: '/' | '/login' | '/admin' | '/admin/login' | '/admin/signup') => void;
}

export function AdminSignIn({
  initialEmail = '',
  successMessage = '',
  onSuccess,
  onNavigate,
}: AdminSignInProps) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [needsInitialSetup, setNeedsInitialSetup] = useState(false);

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  // If already signed in as a verified admin, go straight to /admin
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const user = data.session?.user;
      if (user) {
        const isAdmin = await checkIsAdmin(user.id);
        if (!active) return;
        if (isAdmin) {
          onSuccess();
          return;
        }
      }
      const exists = await checkAdminExists();
      if (!active) return;
      setNeedsInitialSetup(exists === false);
      setCheckingSession(false);
    });
    return () => {
      active = false;
    };
  }, [onSuccess]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanedEmail = email.trim();
    if (!cleanedEmail || !password) {
      setError('Please enter both your admin email address and password.');
      return;
    }

    setLoading(true);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: cleanedEmail,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      if (!data.session?.user) {
        setError('Check your email and confirm your account before signing in.');
        return;
      }

      let allowed = await checkIsAdmin(data.session.user.id);
      if (!allowed) {
        const exists = await checkAdminExists();
        if (exists === false) {
          allowed = await claimInitialAdmin();
        }
      }

      if (!allowed) {
        await supabase.auth.signOut();
        setError(
          'This account does not have admin access. Sign in with an authorized admin email.'
        );
        return;
      }

      onSuccess();
    } catch {
      setError('Unable to sign in right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center px-4">
        <div className="inline-flex items-center gap-2.5 text-sm font-medium text-on-surface-variant">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>Checking admin session...</span>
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
                <ShieldCheck className="w-5 h-5" />
              </div>
              <p className="font-display text-xl font-bold text-primary">
                ZedCart Admin
              </p>
            </div>
            <h1 className="font-display text-2xl font-bold text-on-background mb-1">
              Admin sign in
            </h1>
            <p className="text-sm text-on-surface-variant">
              Authorized staff only. Manage products, photos, prices, and customer orders.
            </p>
          </div>

          {successMessage && (
            <p
              role="status"
              className="mb-5 text-xs font-medium text-on-secondary-container bg-secondary-container/60 border border-secondary/25 rounded-xl px-3.5 py-2.5"
            >
              {successMessage}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="admin-signin-email"
                className="block text-xs font-semibold text-on-surface-variant mb-1.5"
              >
                Admin email address
              </label>
              <input
                id="admin-signin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@zedcart.com"
                className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label
                htmlFor="admin-signin-password"
                className="block text-xs font-semibold text-on-surface-variant mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-signin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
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

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{loading ? 'Verifying...' : 'Sign In to Admin'}</span>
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

          <div className="text-sm text-center text-on-surface-variant mt-6 pt-5 border-t border-outline-variant/40 space-y-2">
            {needsInitialSetup && (
              <p>
                First time here?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('/admin/signup')}
                  className="font-semibold text-secondary hover:underline cursor-pointer"
                >
                  Create initial admin account
                </button>
              </p>
            )}
            <p>
              Shopping as a customer?{' '}
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="font-semibold text-primary hover:underline cursor-pointer"
              >
                Customer sign in
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
