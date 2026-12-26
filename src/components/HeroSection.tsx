import { ArrowRight, ShieldCheck, Smartphone, Truck, Zap } from 'lucide-react';
import { ASSETS } from '../data/catalog';

interface HeroSectionProps {
  onStartShopping: () => void;
  onViewDeals: () => void;
}

export function HeroSection({ onStartShopping, onViewDeals }: HeroSectionProps) {
  return (
    <section
      id="top"
      className="relative overflow-hidden bg-surface-lowest border-b border-outline-variant/45"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-10 pb-14 md:pt-16 md:pb-20">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
          {/* Copy Column */}
          <div className="lg:col-span-6 flex flex-col justify-center gap-6">
            <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-secondary">
              <span>Verified Zambian Marketplace</span>
              <span aria-hidden="true" className="text-outline-variant">·</span>
              <span>Lusaka &amp; Nationwide</span>
            </div>

            <h1 className="font-display text-[clamp(2.25rem,4.2vw,3.5rem)] leading-[1.08] tracking-[-0.03em] font-bold text-on-background">
              Everything You Need,{' '}
              <span className="text-primary">Delivered Straight</span> to Your Door.
            </h1>

            <p className="text-base sm:text-[1.0625rem] text-on-surface-variant leading-relaxed max-w-[54ch]">
              Shop phones, home essentials, fashion, and solar power. Pay effortlessly with MTN MoMo or Airtel Money with swift delivery across Lusaka, the Copperbelt, and nationwide
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={onStartShopping}
                className="inline-flex items-center gap-2 bg-tertiary text-white px-7 py-3.5 rounded-xl text-sm sm:text-base font-semibold hover:bg-tertiary-container active:scale-[0.98] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_6px_18px_rgba(144,72,0,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tertiary"
              >
                <span>Start Shopping</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onViewDeals}
                className="inline-flex items-center border border-outline-variant text-on-background bg-surface-lowest px-7 py-3.5 rounded-xl text-sm sm:text-base font-semibold hover:border-primary hover:text-primary active:scale-[0.98] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                View Today&apos;s Deals
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 mt-2 border-t border-outline-variant/50">
              <div className="flex items-center gap-2.5 text-sm font-medium text-on-surface-variant">
                <Smartphone className="w-4 h-4 text-primary shrink-0" strokeWidth={2} />
                <span className="whitespace-nowrap">MoMo &amp; Airtel Money</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm font-medium text-on-surface-variant">
                <Truck className="w-4 h-4 text-primary shrink-0" strokeWidth={2} />
                <span className="whitespace-nowrap">Lusaka Same-Day</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm font-medium text-on-surface-variant">
                <ShieldCheck className="w-4 h-4 text-primary shrink-0" strokeWidth={2} />
                <span className="whitespace-nowrap">100% Genuine Stock</span>
              </div>
            </div>
          </div>

          {/* Media Column — hero image preserved untouched */}
          <div className="lg:col-span-6 relative min-h-[340px] sm:min-h-[440px] lg:min-h-[520px] rounded-[28px] overflow-hidden bg-surface-container shadow-[0_20px_50px_rgba(17,24,28,0.08)]">
            <img
              src={ASSETS.heroDelivery}
              alt="ZedCart courier in deep teal polo handing a packaged order to a smiling customer in a sunlit Lusaka office"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent pointer-events-none" />

            <div className="absolute bottom-4 left-4 right-4 sm:bottom-5 sm:left-5 sm:right-5 bg-surface-lowest/95 backdrop-blur-md p-4 rounded-2xl flex items-center justify-between gap-4 shadow-lg">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-secondary text-white flex items-center justify-center shrink-0">
                  <Zap className="w-5 h-5" strokeWidth={2} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-on-background truncate">
                    Fastest Delivery in Lusaka
                  </p>
                  <p className="text-xs text-on-surface-variant truncate tabular-nums">
                    Same-day dispatch · Under 4 hours
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0 hidden sm:block pl-4 border-l border-outline-variant/50">
                <p className="text-xs font-bold text-secondary tabular-nums">
                  Free over K1,000
                </p>
                <p className="text-xs text-on-surface-variant tabular-nums">
                  Flat K35 standard
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
