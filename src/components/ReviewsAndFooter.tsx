import { useState, type FormEvent } from 'react';
import { Check, MessageCircle, Send, Star } from 'lucide-react';
import { CUSTOMER_REVIEWS, formatZmw } from '../data/catalog';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  type StorefrontSettings,
} from '../lib/storefrontSettings';

interface ReviewsAndFooterProps {
  helpSettings?: StorefrontSettings['help'];
  dealsSettings?: StorefrontSettings['deals'];
  onOpenTrackOrder: () => void;
  onOpenSell: () => void;
  onOpenHelp: () => void;
  onOpenAdminLogin?: () => void;
  onJumpToShipping: () => void;
  onApplyPromoCode: (code: string) => void;
}

export function ReviewsAndFooter({
  helpSettings = DEFAULT_STOREFRONT_SETTINGS.help,
  dealsSettings = DEFAULT_STOREFRONT_SETTINGS.deals,
  onOpenTrackOrder,
  onOpenSell,
  onOpenHelp,
  onOpenAdminLogin,
  onJumpToShipping,
  onApplyPromoCode,
}: ReviewsAndFooterProps) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [emailError, setEmailError] = useState('');

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!cleaned || !cleaned.includes('@') || !cleaned.includes('.')) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setEmailError('');
    setSubscribed(true);
    onApplyPromoCode(dealsSettings.promoCode);
  };

  return (
    <>
      {/* Customer Reviews */}
      <section className="py-16 md:py-22 px-4 sm:px-8 max-w-[1280px] mx-auto reveal-section">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-on-background mb-1.5">
              What Our Customers Say
            </h2>
            <p className="text-sm sm:text-base text-on-surface-variant">
              Verified deliveries across Lusaka and the Copperbelt.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {CUSTOMER_REVIEWS.map((review) => (
            <figure
              key={review.id}
              className="bg-surface-lowest rounded-[24px] border border-outline-variant/55 p-8 flex flex-col justify-between gap-6"
            >
              <div>
                <div className="flex items-center gap-0.5 text-tertiary mb-5" aria-label="5 out of 5 stars">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-current" />
                  ))}
                </div>
                <blockquote className="text-base sm:text-[1.0625rem] text-on-background leading-relaxed">
                  &ldquo;{review.quote}&rdquo;
                </blockquote>
              </div>

              <figcaption className="flex items-center justify-between gap-4 pt-5 border-t border-outline-variant/40">
                <div className="flex items-center gap-3.5">
                  <div
                    className={`w-10 h-10 rounded-full font-display font-bold text-xs flex items-center justify-center shrink-0 ${review.avatarClass}`}
                  >
                    {review.initials}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-on-background">
                      {review.name}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      {review.location}
                    </p>
                  </div>
                </div>
                <span className="text-xs text-outline hidden sm:inline text-right">
                  {review.purchase}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-surface-lowest border-t border-outline-variant/60">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-4">
            <a
              href="#top"
              className="font-display text-2xl font-extrabold tracking-[-0.03em] text-primary inline-block"
            >
              ZedCart
            </a>
            <p className="text-sm text-on-surface-variant leading-relaxed max-w-sm">
              Reliable Zambian e-commerce bridging modern retail with fast local delivery and Mobile Money convenience.
            </p>
            <button
              type="button"
              onClick={onOpenHelp}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-whatsapp text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Care · {helpSettings.phone}</span>
            </button>
          </div>

          {/* Marketplace Links */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="font-display text-sm font-bold text-on-background">
              Marketplace
            </h4>
            <ul className="space-y-2 text-sm text-on-surface-variant">
              <li>
                <a href="#categories" className="hover:text-primary transition-colors">
                  Shop Categories
                </a>
              </li>
              <li>
                <a href="#deals" className="hover:text-primary transition-colors">
                  Today&apos;s Deals
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenTrackOrder}
                  className="hover:text-primary transition-colors cursor-pointer"
                >
                  Track Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSell}
                  className="hover:text-primary transition-colors cursor-pointer"
                >
                  Sell on ZedCart
                </button>
              </li>
              {onOpenAdminLogin && (
                <li>
                  <button
                    type="button"
                    onClick={onOpenAdminLogin}
                    className="hover:text-primary transition-colors cursor-pointer"
                  >
                    Admin Sign In
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Support Links */}
          <div className="md:col-span-2 space-y-3">
            <h4 className="font-display text-sm font-bold text-on-background">
              Support
            </h4>
            <ul className="space-y-2 text-sm text-on-surface-variant">
              <li>
                <button
                  type="button"
                  onClick={onJumpToShipping}
                  className="hover:text-primary transition-colors cursor-pointer"
                >
                  Shipping Rates
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenHelp}
                  className="hover:text-primary transition-colors cursor-pointer"
                >
                  Returns &amp; Help
                </button>
              </li>
              <li className="tabular-nums">{helpSettings.phone}</li>
              <li>{helpSettings.email}</li>
            </ul>
          </div>

          {/* Newsletter Promo */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="font-display text-sm font-bold text-on-background">
              Stay Updated
            </h4>
            <p className="text-sm text-on-surface-variant">
              Subscribe to unlock{' '}
              <strong className="text-on-surface">
                {formatZmw(dealsSettings.promoDiscount)} off
              </strong>{' '}
              your first order.
            </p>

            {subscribed ? (
              <div className="bg-secondary-container/60 text-on-secondary-container rounded-xl p-4 flex items-start gap-3">
                <Check className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <p className="font-bold">Promo code unlocked and applied!</p>
                  <p className="mt-0.5">
                    Use <span className="font-mono font-bold">{dealsSettings.promoCode}</span> at
                    checkout to save {formatZmw(dealsSettings.promoDiscount)}.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} noValidate className="space-y-2">
                <div className="flex">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    aria-label="Email address for K100 discount"
                    className="flex-1 min-w-0 bg-surface-lowest border border-outline-variant/80 border-r-0 rounded-l-xl px-3.5 py-2.5 text-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
                  />
                  <button
                    type="submit"
                    aria-label="Subscribe for K100 off"
                    className="bg-primary text-white px-4 rounded-r-xl hover:bg-primary-container transition-colors flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
                {emailError && (
                  <p className="text-xs text-momo-airtel">{emailError}</p>
                )}
              </form>
            )}
          </div>
        </div>

        <div className="border-t border-outline-variant/50 py-5 px-4 sm:px-8">
          <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-outline">
            <span>© {new Date().getFullYear()} ZedCart Zambia. All rights reserved.</span>
            <span>Built by Chembe Mulila</span>
          </div>
        </div>
      </footer>
    </>
  );
}
