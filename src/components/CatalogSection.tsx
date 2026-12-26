import { useMemo, useState } from 'react';
import { Check, Heart, Scale, Search, ShoppingCart, Star, X } from 'lucide-react';
import { formatZmw } from '../data/catalog';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  type StorefrontSettings,
} from '../lib/storefrontSettings';
import type { CategoryId, Product } from '../types/marketplace';
import { ProductArtwork } from './ProductArtwork';

interface CatalogSectionProps {
  products: Product[];
  selectedCategory: CategoryId;
  searchQuery: string;
  wishlistIds: string[];
  compareIds: string[];
  dealsSettings?: StorefrontSettings['deals'];
  onCategoryChange: (cat: CategoryId) => void;
  onSearchChange: (q: string) => void;
  onToggleWishlist: (productId: string) => void;
  onToggleCompare: (productId: string) => void;
  onOpenCompare: () => void;
  onAddToCart: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
  onOpenProductReviews?: (product: Product) => void;
  recentlyAddedId: string | null;
}

const FILTER_TABS: { id: CategoryId; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'phones', label: 'Phones & Tech' },
  { id: 'home', label: 'Home & Kitchen' },
  { id: 'fashion', label: 'Fashion' },
  { id: 'solar', label: 'Power & Solar' },
];

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating';

export function CatalogSection({
  products,
  selectedCategory,
  searchQuery,
  wishlistIds,
  compareIds,
  dealsSettings = DEFAULT_STOREFRONT_SETTINGS.deals,
  onCategoryChange,
  onSearchChange,
  onToggleWishlist,
  onToggleCompare,
  onOpenCompare,
  onAddToCart,
  onOpenProduct,
  onOpenProductReviews,
  recentlyAddedId,
}: CatalogSectionProps) {
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [dealsOnly, setDealsOnly] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const catMatch = selectedCategory === 'all' || p.category === selectedCategory;
      const dealMatch = !dealsOnly || Boolean(p.isHotDeal || p.originalPrice);
      const queryMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return catMatch && dealMatch && queryMatch;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'rating') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [products, selectedCategory, searchQuery, sortBy, dealsOnly]);

  return (
    <section
      id="deals"
      className="py-16 md:py-24 px-4 sm:px-8 max-w-[1280px] mx-auto reveal-section"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-on-background mb-1.5">
            {dealsSettings.heading}
          </h2>
          <p className="text-on-surface-variant text-sm sm:text-base">
            {dealsSettings.subtitle}
          </p>
        </div>

        {/* Inline search & sort toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search products or brands..."
              aria-label="Search products"
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-surface-lowest border border-outline-variant/70 rounded-xl text-on-surface placeholder:text-outline focus:outline-none focus:border-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-outline hover:text-on-surface cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort products"
            className="px-3.5 py-2.5 text-sm font-medium bg-surface-lowest border border-outline-variant/70 rounded-xl text-on-surface focus:outline-none focus:border-primary cursor-pointer"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      {/* Category & Deals Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-8 mb-8 border-b border-outline-variant/40">
        <div
          role="tablist"
          aria-label="Filter by category"
          className="flex flex-wrap items-center gap-1.5 p-1 bg-surface-container rounded-xl"
        >
          {FILTER_TABS.map((tab) => {
            const active = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(tab.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
          <button
            type="button"
            onClick={() => setDealsOnly((prev) => !prev)}
            className={`px-3.5 py-1.5 rounded-lg font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              dealsOnly
                ? 'bg-hot-deal text-white border-hot-deal'
                : 'bg-surface-lowest text-on-surface-variant border-outline-variant/70 hover:border-hot-deal hover:text-hot-deal'
            }`}
          >
            {dealsOnly ? dealsSettings.activeFilterLabel : dealsSettings.filterLabel}
          </button>

          {compareIds.length >= 2 && (
            <button
              type="button"
              onClick={onOpenCompare}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-semibold bg-primary text-white hover:bg-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              <span className="tabular-nums">Compare ({compareIds.length})</span>
            </button>
          )}

          <span className="text-on-surface-variant tabular-nums whitespace-nowrap">
            {filteredProducts.length}{' '}
            {filteredProducts.length === 1 ? 'item' : 'items'}
          </span>
        </div>
      </div>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-surface-lowest border border-outline-variant/60 rounded-3xl p-12 text-center">
          <p className="font-display text-lg font-semibold text-on-surface mb-2">
            No products matched your filter
          </p>
          <p className="text-sm text-on-surface-variant mb-6">
            Try clearing your search or switching back to all categories.
          </p>
          <button
            type="button"
            onClick={() => {
              onCategoryChange('all');
              onSearchChange('');
              setDealsOnly(false);
            }}
            className="bg-primary text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
          {filteredProducts.map((product) => {
            const isWishlisted = wishlistIds.includes(product.id);
            const isCompared = compareIds.includes(product.id);
            const justAdded = recentlyAddedId === product.id;

            return (
              <article
                key={product.id}
                className="bg-surface-lowest rounded-[22px] overflow-hidden flex flex-col border border-outline-variant/45 transition-all duration-200 hover:-translate-y-0.5 hover:border-outline-variant/80 hover:shadow-[0_14px_34px_rgba(17,24,28,0.08)]"
              >
                <button
                  type="button"
                  onClick={() => onOpenProduct(product)}
                  className="relative aspect-[4/3] w-full overflow-hidden bg-surface-low group cursor-pointer text-left"
                >
                  <ProductArtwork
                    product={product}
                    className="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                  {product.badgeText && (
                    <span className="absolute top-3.5 left-3.5 bg-surface-lowest/95 backdrop-blur-sm text-hot-deal px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-tight shadow-sm">
                      {product.badgeText}
                    </span>
                  )}
                </button>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs text-outline mb-2">
                    <span className="truncate font-medium text-on-surface-variant">
                      <span>{product.brand}</span>
                      <span aria-hidden="true" className="mx-1.5 text-outline-variant">·</span>
                      <span className="text-outline font-normal">{product.categoryLabel}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenProductReviews
                          ? onOpenProductReviews(product)
                          : onOpenProduct(product)
                      }
                      title="View reviews or rate this product"
                      aria-label={`Rated ${product.rating.toFixed(1)} out of 5 from ${product.reviewCount} reviews — click to read or add a review`}
                      className="inline-flex items-center gap-1 tabular-nums text-on-surface-variant hover:text-primary transition-colors cursor-pointer rounded-lg px-1.5 py-0.5 -mr-1.5 hover:bg-surface-low shrink-0 whitespace-nowrap"
                    >
                      <Star className="w-3.5 h-3.5 fill-tertiary text-tertiary" />
                      <span className="font-semibold text-on-background">
                        {product.rating.toFixed(1)}
                      </span>
                      <span className="text-outline">({product.reviewCount})</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenProduct(product)}
                    className="text-left font-display text-[1.0625rem] leading-snug font-bold text-on-background hover:text-primary transition-colors mb-1 cursor-pointer"
                  >
                    {product.name}
                  </button>

                  <p className="text-xs text-outline mb-5">
                    {product.warranty}
                  </p>

                  <div className="mt-auto pt-4 border-t border-outline-variant/35">
                    <div className="flex items-baseline gap-2.5 mb-3.5 tabular-nums">
                      <span className="font-display text-[1.4rem] font-bold tracking-[-0.02em] text-primary">
                        {formatZmw(product.price)}
                      </span>
                      {product.originalPrice && (
                        <span className="text-xs text-outline line-through">
                          {formatZmw(product.originalPrice)}
                        </span>
                      )}
                      {product.inStock && (
                        <span className="ml-auto text-[11px] font-semibold text-secondary">
                          In Stock
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onAddToCart(product)}
                        className={`flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl text-sm font-semibold transition-all duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                          justAdded
                            ? 'bg-secondary text-white'
                            : 'bg-primary text-white hover:bg-primary-container'
                        }`}
                      >
                        {justAdded ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="w-4 h-4" />
                            <span>Add to Cart</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleCompare(product.id)}
                        aria-label={
                          isCompared
                            ? `Remove ${product.name} from comparison`
                            : `Add ${product.name} to comparison`
                        }
                        aria-pressed={isCompared}
                        title={isCompared ? 'Remove from comparison' : 'Compare item'}
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                          isCompared
                            ? 'border-secondary bg-secondary-container/70 text-on-secondary-container'
                            : 'border-outline-variant/70 text-on-surface-variant hover:bg-surface-low hover:border-primary/50 hover:text-primary'
                        }`}
                      >
                        <Scale className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleWishlist(product.id)}
                        aria-label={
                          isWishlisted
                            ? `Remove ${product.name} from saved items`
                            : `Save ${product.name}`
                        }
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                          isWishlisted
                            ? 'border-momo-airtel/40 bg-red-50 text-momo-airtel'
                            : 'border-outline-variant/70 text-on-surface-variant hover:bg-surface-low'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`}
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
