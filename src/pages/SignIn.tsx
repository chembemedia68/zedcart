import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import { supabase } from '../supabaseClient.js';

interface SignInProps {
  initialEmail?: string;
  successMessage?: string;
  onSuccess: (message?: string) => void;
  onNavigate: (path: '/' | '/login' | '/signup') => void;
}

export function SignIn({
  initialEmail = '',
  successMessage = '',
  onSuccess,
  onNavigate,
}: SignInProps) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanedEmail = email.trim();
    if (!cleanedEmail || !password) {
      setError('Please enter both your email address and password.');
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

      if (!data.session) {
        setError('Check your email and confirm your account before logging in.');
        return;
      }

      onSuccess('Signed in successfully');
    } catch {
      setError('Unable to sign in right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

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
            <p className="font-display text-2xl font-bold text-primary mb-2">
              ZedCart
            </p>
            <h1 className="font-display text-2xl font-bold text-on-background mb-1">
              Sign in to your account
            </h1>
            <p className="text-sm text-on-surface-variant">
              Access your saved items, cart, and order tracking.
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
                htmlFor="signin-email"
                className="block text-xs font-semibold text-on-surface-variant mb-1.5"
              >
                Email address
              </label>
              <input
                id="signin-email"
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
                htmlFor="signin-password"
                className="block text-xs font-semibold text-on-surface-variant mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="signin-password"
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
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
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

          <p className="text-sm text-center text-on-surface-variant mt-6 pt-5 border-t border-outline-variant/40">
            New to ZedCart?{' '}
            <button
              type="button"
              onClick={() => onNavigate('/signup')}
              className="font-semibold text-primary hover:underline cursor-pointer"
            >
              Create an account
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
