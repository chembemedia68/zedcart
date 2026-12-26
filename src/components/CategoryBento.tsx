import { ChevronRight } from 'lucide-react';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  safeImageUrl,
  type StorefrontSettings,
} from '../lib/storefrontSettings';
import type { CategoryId } from '../types/marketplace';

interface CategoryBentoProps {
  onSelectCategory: (category: CategoryId) => void;
  settings?: StorefrontSettings['categories'];
}

export function CategoryBento({
  onSelectCategory,
  settings = DEFAULT_STOREFRONT_SETTINGS.categories,
}: CategoryBentoProps) {
  const [phones, home, fashion, solar] = settings.items;
  const fallbackItems = DEFAULT_STOREFRONT_SETTINGS.categories.items;

  return (
    <section
      id="categories"
      className="py-16 md:py-22 px-4 sm:px-8 max-w-[1280px] mx-auto reveal-section"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-on-background mb-1.5">
            {settings.heading}
          </h2>
          <p className="text-on-surface-variant text-sm sm:text-base">
            {settings.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectCategory('all')}
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:text-primary-container transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto group"
        >
          <span>View All Products</span>
          <ChevronRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:h-[536px]">
        {/* Phones & Accessories — 2x2 hero tile */}
        <button
          type="button"
          onClick={() => onSelectCategory('phones')}
          className="sm:col-span-2 lg:row-span-2 relative min-h-[300px] rounded-[26px] overflow-hidden text-left group cursor-pointer shadow-[0_8px_28px_rgba(17,24,28,0.06)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <img
            src={safeImageUrl(phones.image, fallbackItems[0].image)}
            alt={phones.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/5" />
          <div className="relative z-10 h-full flex flex-col justify-end p-7 sm:p-8">
            <h3 className="font-display text-2xl sm:text-[1.65rem] font-bold tracking-[-0.02em] text-white mb-1.5">
              {phones.title}
            </h3>
            <p className="text-sm text-white/85 mb-5 max-w-sm leading-relaxed">
              {phones.subtitle}
            </p>
            <span className="inline-flex self-start items-center gap-1.5 bg-surface-lowest text-on-background px-5 py-2.5 rounded-xl text-sm font-semibold group-hover:bg-primary group-hover:text-white transition-colors duration-200">
              <span>Shop Now</span>
              <ChevronRight className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </span>
          </div>
        </button>

        {/* Home & Kitchen — 2x1 wide tile */}
        <button
          type="button"
          onClick={() => onSelectCategory('home')}
          className="sm:col-span-2 relative min-h-[240px] rounded-[26px] overflow-hidden text-left group cursor-pointer shadow-[0_8px_28px_rgba(17,24,28,0.06)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <img
            src={safeImageUrl(home.image, fallbackItems[1].image)}
            alt={home.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/30 to-black/5" />
          <div className="relative z-10 h-full flex flex-col justify-end p-6 sm:p-7">
            <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.015em] text-white mb-1">
              {home.title}
            </h3>
            <p className="text-sm text-white/85 max-w-md">{home.subtitle}</p>
          </div>
        </button>

        {/* Fashion & Footwear — 1x1 */}
        <button
          type="button"
          onClick={() => onSelectCategory('fashion')}
          className="relative min-h-[240px] rounded-[26px] overflow-hidden text-left group cursor-pointer shadow-[0_8px_28px_rgba(17,24,28,0.06)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <img
            src={safeImageUrl(fashion.image, fallbackItems[2].image)}
            alt={fashion.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/5" />
          <div className="relative z-10 h-full flex flex-col justify-end p-6">
            <h3 className="font-display text-lg font-bold tracking-[-0.015em] text-white mb-0.5">
              {fashion.title}
            </h3>
            <p className="text-xs text-white/85 leading-relaxed">{fashion.subtitle}</p>
          </div>
        </button>

        {/* Power & Solar — 1x1 */}
        <button
          type="button"
          onClick={() => onSelectCategory('solar')}
          className="relative min-h-[240px] rounded-[26px] overflow-hidden text-left group cursor-pointer shadow-[0_8px_28px_rgba(17,24,28,0.06)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <img
            src={safeImageUrl(solar.image, fallbackItems[3].image)}
            alt={solar.title}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/5" />
          <div className="relative z-10 h-full flex flex-col justify-end p-6">
            <h3 className="font-display text-lg font-bold tracking-[-0.015em] text-white mb-0.5">
              {solar.title}
            </h3>
            <p className="text-xs text-white/85 leading-relaxed">{solar.subtitle}</p>
          </div>
        </button>
      </div>
    </section>
  );
}
