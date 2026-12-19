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
        className="bg-surface-low py-16 md:py-24 px-4 sm:px-8 reveal-section"
      >
        <div className="max-w-[1280px] mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-on-background mb-3">
              Shopping Made Simple
            </h2>
            <p className="text-on-surface-variant text-sm sm:text-base">
              Get your favorite items in three straightforward steps, designed around how Zambia shops.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-10 relative">
            <div
              aria-hidden="true"
              className="hidden md:block absolute top-11 left-[18%] right-[18%] h-px bg-outline-variant/80"
            />

            <div className="relative flex flex-col items-center text-center group">
              <div className="w-[88px] h-[88px] rounded-3xl bg-surface-lowest border border-outline-variant/50 shadow-sm flex items-center justify-center mb-6 text-primary group-hover:bg-primary group-hover:text-white group-hover:-translate-y-1 transition-all duration-200 z-10">
                <Search className="w-9 h-9" strokeWidth={1.75} />
              </div>
              <h3 className="font-display text-lg sm:text-xl font-semibold text-on-background mb-2">
                1. Browse &amp; Add
              </h3>
              <p className="text-sm text-on-surface-variant max-w-xs leading-relaxed">
                Find electronics, home goods, fashion, or solar kits and add them to your cart.
              </p>
            </div>

            <div className="relative flex flex-col items-center text-center group">
              <div className="w-[88px] h-[88px] rounded-3xl bg-surface-lowest border border-outline-variant/50 shadow-sm flex items-center justify-center mb-6 text-primary group-hover:bg-primary group-hover:text-white group-hover:-translate-y-1 transition-all duration-200 z-10">
                <Smartphone className="w-9 h-9" strokeWidth={1.75} />
              </div>
              <h3 className="font-display text-lg sm:text-xl font-semibold text-on-background mb-2">
                2. MoMo Checkout
              </h3>
              <p className="text-sm text-on-surface-variant max-w-xs leading-relaxed">
                Pay instantly with MTN MoMo, Airtel Money, or Cash on Delivery in Lusaka.
              </p>
            </div>

            <div className="relative flex flex-col items-center text-center group">
              <div className="w-[88px] h-[88px] rounded-3xl bg-surface-lowest border border-outline-variant/50 shadow-sm flex items-center justify-center mb-6 text-primary group-hover:bg-primary group-hover:text-white group-hover:-translate-y-1 transition-all duration-200 z-10">
                <Truck className="w-9 h-9" strokeWidth={1.75} />
              </div>
              <h3 className="font-display text-lg sm:text-xl font-semibold text-on-background mb-2">
                3. Fast Delivery
              </h3>
              <p className="text-sm text-on-surface-variant max-w-xs leading-relaxed">
                Track dispatch milestones while our couriers bring your parcel to your doorstep.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose ZedCart — Full 20 Features */}
      <section
        id="features"
        className="py-16 md:py-24 px-4 sm:px-8 max-w-[1280px] mx-auto reveal-section"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-on-background mb-1.5">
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
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {visibleFeatures.map((feature) => {
            const Icon = ICON_MAP[feature.iconName] ?? BadgeCheck;
            return (
              <div
                key={feature.id}
                className="bg-surface-lowest border border-outline-variant/45 rounded-2xl p-5 flex flex-col gap-3 hover:border-primary/45 hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-surface-low flex items-center justify-center text-primary">
                    <Icon className="w-[18px] h-[18px]" strokeWidth={1.85} />
                  </div>
                  <span className="text-[11px] font-medium text-outline tabular-nums">
                    {String(feature.id).padStart(2, '0')}
                  </span>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-on-background mb-1 leading-snug">
                    {feature.title}
                  </h3>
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
