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
      className="pt-10 pb-16 md:pt-16 md:pb-24 px-4 sm:px-8 max-w-[1280px] mx-auto"
    >
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
        {/* Copy Column */}
        <div className="lg:col-span-6 flex flex-col justify-center gap-7">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-secondary">
            <span>Verified Zambian Marketplace</span>
            <span aria-hidden="true">·</span>
            <span>Lusaka & Nationwide</span>
          </div>

          <h1 className="font-display text-[clamp(2.2rem,4.1vw,3.35rem)] leading-[1.1] tracking-[-0.025em] font-bold text-on-background">
            Everything You Need,{' '}
            <span className="text-primary">Delivered Straight</span> to Your Door.
          </h1>

          <p className="text-base sm:text-lg text-on-surface-variant leading-relaxed max-w-xl">
            Shop phones, home essentials, fashion, and solar power. Pay effortlessly with MTN MoMo or Airtel Money — with swift delivery across Lusaka, the Copperbelt, and nationwide.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1">
            <button
              type="button"
              onClick={onStartShopping}
              className="inline-flex items-center gap-2 bg-tertiary text-white px-7 py-3.5 rounded-xl text-sm sm:text-base font-semibold hover:bg-tertiary-container active:scale-[0.98] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tertiary"
            >
              <span>Start Shopping</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onViewDeals}
              className="inline-flex items-center border-2 border-primary text-primary px-7 py-3 rounded-xl text-sm sm:text-base font-semibold hover:bg-primary hover:text-white active:scale-[0.98] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              View Today&apos;s Deals
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-outline-variant/50">
            <div className="flex items-center gap-2.5 text-sm font-medium text-on-surface-variant">
              <Smartphone className="w-4 h-4 text-secondary shrink-0" />
              <span>MoMo &amp; Airtel Money</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm font-medium text-on-surface-variant">
              <Truck className="w-4 h-4 text-secondary shrink-0" />
              <span>Lusaka Same-Day</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm font-medium text-on-surface-variant">
              <ShieldCheck className="w-4 h-4 text-secondary shrink-0" />
              <span>100% Genuine Stock</span>
            </div>
          </div>
        </div>

        {/* Media Column */}
        <div className="lg:col-span-6 relative min-h-[340px] sm:min-h-[440px] lg:min-h-[520px] rounded-3xl overflow-hidden bg-surface-container">
          <img
            src={ASSETS.heroDelivery}
            alt="ZedCart courier in deep teal polo handing a packaged order to a smiling customer in a sunlit Lusaka office"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent pointer-events-none" />

          <div className="absolute bottom-5 left-5 right-5 sm:bottom-6 sm:left-6 sm:right-6 bg-surface-lowest/95 backdrop-blur-md p-4 rounded-2xl flex items-center justify-between gap-4 border border-white/60 animate-float-gentle">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-secondary-container flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5 text-on-secondary-container" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-on-surface truncate">
                  Fastest Delivery in Lusaka
                </p>
                <p className="text-xs text-on-surface-variant truncate tabular-nums">
                  Same-day dispatch · Under 4 hours
                </p>
              </div>
            </div>
            <div className="text-right shrink-0 hidden sm:block">
              <p className="text-xs font-semibold text-secondary tabular-nums">
                Free over K1,000
              </p>
              <p className="text-xs text-on-surface-variant">
                Flat K35 standard
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
