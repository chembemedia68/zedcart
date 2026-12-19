import { useState } from 'react';
import { CheckCircle2, Lock, Smartphone } from 'lucide-react';
import { SHIPPING_ZONES, formatZmw } from '../data/catalog';
import type { ShippingZoneId } from '../types/marketplace';

interface TrustAndMomoSectionProps {
  selectedZone: ShippingZoneId;
  onSelectZone: (zone: ShippingZoneId) => void;
}

type Provider = 'mtn' | 'airtel';

export function TrustAndMomoSection({
  selectedZone,
  onSelectZone,
}: TrustAndMomoSectionProps) {
  const [provider, setProvider] = useState<Provider>('mtn');
  const [demoState, setDemoState] = useState<'ready' | 'pending' | 'approved'>(
    'approved'
  );

  const runPromptPreview = (nextProvider: Provider) => {
    setProvider(nextProvider);
    setDemoState('pending');
    window.setTimeout(() => {
      setDemoState('approved');
    }, 650);
  };

  const isMtn = provider === 'mtn';

  return (
    <section
      id="shipping"
      className="py-16 md:py-24 px-4 sm:px-8 bg-on-background text-white reveal-section"
    >
      <div className="max-w-[1280px] mx-auto grid lg:grid-cols-12 gap-12 lg:gap-16 items-center">
        {/* Left: Copy + Providers + Transparent Shipping */}
        <div className="lg:col-span-7">
          <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight mb-5 tracking-tight">
            No card? No stress.
            <br />
            We&apos;ve got you covered.
          </h2>
          <p className="text-base sm:text-lg text-white/75 max-w-xl leading-relaxed mb-9">
            ZedCart is built for Zambia. Pay straight from your MTN MoMo or Airtel Money wallet with an instant phone prompt — or choose Cash on Delivery inside Lusaka.
          </p>

          {/* Interactive Provider Selector */}
          <div className="flex flex-wrap gap-4 mb-10">
            <button
              type="button"
              onClick={() => runPromptPreview('mtn')}
              className={`flex items-center gap-3.5 px-5 py-3.5 rounded-2xl border transition-all cursor-pointer ${
                isMtn
                  ? 'bg-white/12 border-momo-mtn'
                  : 'bg-white/5 border-white/15 hover:bg-white/10'
              }`}
            >
              <span className="w-11 h-11 rounded-xl bg-momo-mtn text-on-background font-display font-extrabold text-sm flex items-center justify-center shrink-0">
                MTN
              </span>
              <span className="text-left">
                <span className="block text-sm font-semibold text-white">
                  MTN MoMo
                </span>
                <span className="block text-xs text-white/65">
                  Instant prompt checkout
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => runPromptPreview('airtel')}
              className={`flex items-center gap-3.5 px-5 py-3.5 rounded-2xl border transition-all cursor-pointer ${
                !isMtn
                  ? 'bg-white/12 border-momo-airtel'
                  : 'bg-white/5 border-white/15 hover:bg-white/10'
              }`}
            >
              <span className="w-11 h-11 rounded-xl bg-momo-airtel text-white font-display font-extrabold text-xs tracking-tight flex items-center justify-center shrink-0">
                airtel
              </span>
              <span className="text-left">
                <span className="block text-sm font-semibold text-white">
                  Airtel Money
                </span>
                <span className="block text-xs text-white/65">
                  Zero-fee wallet approval
                </span>
              </span>
            </button>
          </div>

          {/* Transparent Shipping Panel */}
          <div className="bg-white/6 border border-white/12 rounded-3xl p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4 mb-5">
              <h3 className="font-display text-lg sm:text-xl font-semibold">
                Transparent Shipping
              </h3>
              <span className="text-xs text-white/60">
                Select default cart zone
              </span>
            </div>

            <div className="divide-y divide-white/10">
              {SHIPPING_ZONES.map((zone) => {
                const active = selectedZone === zone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => onSelectZone(zone.id)}
                    className={`w-full py-4 px-3 -mx-3 rounded-xl flex items-center justify-between gap-4 text-left transition-colors cursor-pointer ${
                      active ? 'bg-white/10' : 'hover:bg-white/5'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">
                        {zone.label}
                      </p>
                      <p className="text-xs text-white/65 mt-0.5 truncate">
                        {zone.subtitle}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p
                        className={`text-sm font-bold ${
                          zone.freeOver ? 'text-secondary-fixed' : 'text-white'
                        }`}
                      >
                        {formatZmw(zone.cost)}
                        {zone.freeOver ? ' (Free > K1,000)' : ''}
                      </p>
                      <p className="text-xs text-white/60">{zone.eta}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Interactive Mobile Money Phone Mockup */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="w-full max-w-[330px] rounded-[36px] bg-[#0e1217] border-[6px] border-[#29323b] p-4 shadow-2xl">
            <div className="w-20 h-1.5 bg-[#29323b] rounded-full mx-auto mb-5" />

            <div className="rounded-2xl bg-surface-lowest text-on-background overflow-hidden">
              {/* Top network band */}
              <div
                className={`px-5 py-4 flex items-center justify-between ${
                  isMtn ? 'bg-momo-mtn text-on-background' : 'bg-momo-airtel text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4" />
                  <span className="font-display font-bold text-sm">
                    {isMtn ? 'MTN MoMo Pay' : 'Airtel Money'}
                  </span>
                </div>
                <Lock className="w-3.5 h-3.5 opacity-80" />
              </div>

              {/* Payment Body */}
              <div className="p-6 text-center">
                <div className="w-14 h-14 rounded-2xl mx-auto mb-4 flex items-center justify-center bg-secondary-container text-on-secondary-container">
                  <CheckCircle2
                    className={`w-7 h-7 transition-opacity duration-200 ${
                      demoState === 'pending' ? 'opacity-40' : 'opacity-100'
                    }`}
                  />
                </div>

                <p className="text-xs font-medium text-outline mb-1">
                  {demoState === 'pending'
                    ? 'Sending wallet prompt...'
                    : 'Transaction Complete'}
                </p>
                <p className="font-display text-3xl font-bold text-on-background tabular-nums mb-1">
                  K485
                </p>
                <p className="text-xs text-on-surface-variant mb-6">
                  ZedCart Marketplace · Ref ZED-1042
                </p>

                <div className="border-t border-outline-variant/40 pt-4 space-y-2.5 text-xs text-left mb-6">
                  <div className="flex justify-between">
                    <span className="text-outline">Order item</span>
                    <span className="font-medium text-on-surface">
                      30,000mAh Power Bank
                    </span>
                  </div>
                  <div className="flex justify-between tabular-nums">
                    <span className="text-outline">Lusaka delivery</span>
                    <span className="font-medium text-on-surface">K35</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-outline">Dispatch window</span>
                    <span className="font-semibold text-secondary">
                      Same-day (&lt; 4 hrs)
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => runPromptPreview(isMtn ? 'airtel' : 'mtn')}
                  className="w-full py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer"
                >
                  Preview {isMtn ? 'Airtel Money' : 'MTN MoMo'} Prompt
                </button>
              </div>
            </div>

            <div className="w-24 h-1 bg-[#29323b] rounded-full mx-auto mt-5" />
          </div>
        </div>
      </div>
    </section>
  );
}
