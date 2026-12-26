import { useState } from 'react';
import {
  BadgeCheck,
  BadgeDollarSign,
  Banknote,
  Boxes,
  Briefcase,
  Clock,
  Gift,
  Globe,
  GraduationCap,
  Leaf,
  Lock,
  MapPin,
  MessageCircle,
  RotateCcw,
  Search,
  Smartphone,
  Store,
  Sun,
  TabletSmartphone,
  Truck,
  Wallet,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { TWENTY_FEATURES } from '../data/catalog';
import type { FeatureItem } from '../types/marketplace';

const ICON_MAP: Record<string, LucideIcon> = {
  Smartphone,
  Wallet,
  Lock,
  Zap,
  Globe,
  MapPin,
  BadgeCheck,
  RotateCcw,
  MessageCircle,
  Banknote,
  Store,
  Boxes,
  GraduationCap,
  Sun,
  BadgeDollarSign,
  Leaf,
  TabletSmartphone,
  Gift,
  Briefcase,
  Clock,
};

type FeatureFilter = 'all' | FeatureItem['group'];

const FEATURE_TABS: { id: FeatureFilter; label: string }[] = [
  { id: 'all', label: 'All 20' },
  { id: 'payments', label: 'Payments' },
  { id: 'delivery', label: 'Delivery' },
  { id: 'guarantees', label: 'Guarantees' },
  { id: 'rewards', label: 'Rewards' },
];

export function FeaturesSection() {
  const [group, setGroup] = useState<FeatureFilter>('all');

  const visibleFeatures =
    group === 'all'
      ? TWENTY_FEATURES
      : TWENTY_FEATURES.filter((item) => item.group === group);

  return (
    <>
      {/* How It Works */}
      <section
        id="how-it-works"
        className="bg-surface-lowest border-y border-outline-variant/45 py-16 md:py-22 px-4 sm:px-8 reveal-section"
      >
        <div className="max-w-[1280px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-on-background mb-2">
                Shopping Made Simple
              </h2>
              <p className="text-on-surface-variant text-sm sm:text-base max-w-xl">
                Get your favorite items in three straightforward steps, designed around how Zambia shops.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-8 lg:gap-12 divide-y md:divide-y-0 md:divide-x divide-outline-variant/50">
            <div className="pt-6 first:pt-0 md:pt-0 md:pr-8 group">
              <div className="flex items-center justify-between mb-6">
                <span className="font-display text-3xl font-bold text-primary/25 tabular-nums group-hover:text-primary transition-colors">
                  01
                </span>
                <div className="w-11 h-11 rounded-xl bg-surface-low flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors duration-200">
                  <Search className="w-5 h-5" strokeWidth={1.85} />
                </div>
              </div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-on-background mb-2">
                Browse &amp; Add
              </h3>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                Find electronics, home goods, fashion, or solar kits and add them to your cart.
              </p>
            </div>

            <div className="pt-8 md:pt-0 md:px-8 group">
              <div className="flex items-center justify-between mb-6">
                <span className="font-display text-3xl font-bold text-primary/25 tabular-nums group-hover:text-primary transition-colors">
                  02
                </span>
                <div className="w-11 h-11 rounded-xl bg-surface-low flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors duration-200">
                  <Smartphone className="w-5 h-5" strokeWidth={1.85} />
                </div>
              </div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-on-background mb-2">
                MoMo Checkout
              </h3>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                Pay instantly with MTN MoMo, Airtel Money, or Cash on Delivery in Lusaka.
              </p>
            </div>

            <div className="pt-8 md:pt-0 md:pl-8 group">
              <div className="flex items-center justify-between mb-6">
                <span className="font-display text-3xl font-bold text-primary/25 tabular-nums group-hover:text-primary transition-colors">
                  03
                </span>
                <div className="w-11 h-11 rounded-xl bg-surface-low flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors duration-200">
                  <Truck className="w-5 h-5" strokeWidth={1.85} />
                </div>
              </div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-on-background mb-2">
                Fast Delivery
              </h3>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                Track dispatch milestones while our couriers bring your parcel to your doorstep.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose ZedCart — Editorial Hairline Feature Matrix */}
      <section
        id="features"
        className="py-16 md:py-22 px-4 sm:px-8 max-w-[1280px] mx-auto reveal-section"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-outline-variant/60">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-on-background mb-1.5">
              Why Choose ZedCart?
            </h2>
            <p className="text-on-surface-variant text-sm sm:text-base max-w-xl">
              Twenty practical guarantees built around local payments, warranty protection, and reliable nationwide fulfillment.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter ZedCart features"
            className="flex flex-wrap items-center gap-1 p-1 bg-surface-container rounded-xl self-start md:self-auto"
          >
            {FEATURE_TABS.map((tab) => {
              const active = group === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setGroup(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-surface-lowest text-primary shadow-sm'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-0">
          {visibleFeatures.map((feature) => {
            const Icon = ICON_MAP[feature.iconName] ?? BadgeCheck;
            return (
              <div
                key={feature.id}
                className="py-6 border-b border-outline-variant/45 flex items-start gap-3.5 group"
              >
                <div className="w-9 h-9 rounded-lg bg-surface-lowest border border-outline-variant/60 flex items-center justify-center text-primary shrink-0 mt-0.5 group-hover:border-primary/40 transition-colors">
                  <Icon className="w-[17px] h-[17px]" strokeWidth={1.85} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2 mb-1">
                    <h3 className="text-sm font-bold text-on-background leading-snug">
                      {feature.title}
                    </h3>
                    <span className="text-[11px] font-medium text-outline/80 tabular-nums shrink-0">
                      {String(feature.id).padStart(2, '0')}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
