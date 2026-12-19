import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Heart,
  Loader2,
  MessageCircle,
  Minus,
  Plus,
  Scale,
  Search,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { formatZmw } from '../data/catalog';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  safeWhatsappHref,
  type StorefrontSettings,
} from '../lib/storefrontSettings';
import { submitMerchantRequest } from '../lib/supabaseAdmin';
import type { OrderRecord, Product, ProductReview } from '../types/marketplace';
import { ProductArtwork } from './ProductArtwork';
import { ProductReviewsPanel } from './ProductReviewsPanel';

interface ProductModalProps {
  product: Product | null;
  isWishlisted: boolean;
  isCompared: boolean;
  reviews?: ProductReview[];
  defaultAuthorName?: string;
  currentUserId?: string | null;
  isAdmin?: boolean;
  initialOpenReviews?: boolean;
  onClose: () => void;
  onToggleWishlist: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onAddToCart: (product: Product, variantLabel: string, qty: number, unitPrice: number) => void;
  onReviewAdded?: (review: ProductReview, savedToDatabase: boolean) => void;
  onReviewDeleted?: (productId: string, reviewId: string) => void;
}

export function ProductModal({
  product,
  isWishlisted,
  isCompared,
  reviews = [],
  defaultAuthorName = '',
  currentUserId,
  isAdmin = false,
  initialOpenReviews = false,
  onClose,
  onToggleWishlist,
  onToggleCompare,
  onAddToCart,
  onReviewAdded,
  onReviewDeleted,
}: ProductModalProps) {
  const [variantIdx, setVariantIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!product || !initialOpenReviews) return;
    const timer = window.setTimeout(() => {
      const target = scrollContainerRef.current?.querySelector('#product-reviews-section');
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [product, initialOpenReviews]);

  if (!product) return null;

  const selectedVariant = product.variants[variantIdx] ?? product.variants[0];
  const unitPrice = product.price + (selectedVariant.priceDelta ?? 0);

  const jumpToReviews = () => {
    const target = scrollContainerRef.current?.querySelector('#product-reviews-section');
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={product.name}>
      <button
        type="button"
        aria-label="Close product dialog"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[1px] cursor-pointer"
      />

      <div className="relative z-10 w-full max-w-3xl bg-surface-lowest rounded-3xl shadow-2xl overflow-hidden animate-modal-in">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-30 w-9 h-9 rounded-xl bg-surface-lowest/95 border border-outline-variant/60 flex items-center justify-center text-on-surface hover:bg-surface-low cursor-pointer shadow-sm"
        >
          <X className="w-4 h-4" />
        </button>

        <div
          ref={scrollContainerRef}
          className="max-h-[90vh] overflow-y-auto"
        >
        <div className="grid md:grid-cols-2">
          {/* Left Image */}
          <div className="bg-surface-low aspect-[4/3] md:aspect-auto md:min-h-[420px] relative overflow-hidden">
            <ProductArtwork product={product} />
          </div>

          {/* Right Purchase Module */}
          <div className="p-6 sm:p-8 flex flex-col gap-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-outline mb-1.5">
                <span className="font-semibold text-on-surface-variant">
                  {product.brand}
                </span>
                <span aria-hidden="true">·</span>
                <span>{product.categoryLabel}</span>
              </div>
              <h2 className="font-display text-2xl font-bold text-on-background mb-2 pr-8">
                {product.name}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant tabular-nums">
                <button
                  type="button"
                  onClick={jumpToReviews}
                  className="inline-flex items-center gap-1.5 hover:text-primary transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1 font-semibold text-tertiary">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    {product.rating.toFixed(1)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="underline decoration-outline-variant underline-offset-2">
                    {product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'}
                  </span>
                </button>
                <span aria-hidden="true">·</span>
                <span className="text-secondary font-semibold">
                  {product.inStock ? 'In Stock' : 'Out of Stock'}
                </span>
              </div>
            </div>

            <div className="flex items-baseline gap-3 tabular-nums">
              <span className="font-display text-3xl font-bold text-primary">
                {formatZmw(unitPrice)}
              </span>
              {product.originalPrice && (
                <span className="text-sm text-outline line-through">
                  {formatZmw(product.originalPrice + (selectedVariant.priceDelta ?? 0))}
                </span>
              )}
            </div>

            <p className="text-sm text-on-surface-variant leading-relaxed">
              {product.description}
            </p>

            {/* Variants */}
            <div>
              <p className="text-xs font-semibold text-on-surface-variant mb-2">
                Option
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v, idx) => (
                  <button
                    key={v.label}
                    type="button"
                    onClick={() => setVariantIdx(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      idx === variantIdx
                        ? 'border-primary bg-primary text-white'
                        : 'border-outline-variant/80 text-on-surface hover:border-primary'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Key Highlights */}
            {product.highlights.length > 0 && (
              <ul className="space-y-1.5 text-xs text-on-surface-variant border-t border-outline-variant/40 pt-4">
                {product.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-secondary shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            )}

            {/* Quantity + Add to Cart */}
            <div className="mt-auto pt-2 flex items-center gap-2.5">
              <div className="inline-flex items-center border border-outline-variant/80 rounded-xl">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-11 flex items-center justify-center hover:bg-surface-low rounded-l-xl cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="w-10 h-11 flex items-center justify-center hover:bg-surface-low rounded-r-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onAddToCart(product, selectedVariant.label, qty, unitPrice);
                  onClose();
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add to Cart</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleCompare(product.id)}
                aria-label={isCompared ? 'Remove from comparison' : 'Add to comparison'}
                aria-pressed={isCompared}
                title={isCompared ? 'Remove from comparison' : 'Compare item'}
                className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  isCompared
                    ? 'border-secondary bg-secondary-container/70 text-on-secondary-container'
                    : 'border-outline-variant/80 text-on-surface-variant hover:bg-surface-low hover:border-primary/50 hover:text-primary'
                }`}
              >
                <Scale className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label={isWishlisted ? 'Remove from saved' : 'Save product'}
                className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  isWishlisted
                    ? 'border-momo-airtel/40 bg-red-50 text-momo-airtel'
                    : 'border-outline-variant/80 text-on-surface-variant hover:bg-surface-low'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] text-outline pt-1">
              <span className="inline-flex items-center gap-1">
                <Truck className="w-3.5 h-3.5" /> Lusaka same-day K35
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> {product.warranty}
              </span>
            </div>
          </div>
        </div>

        {/* Customer Reviews & Rating Submission */}
        <ProductReviewsPanel
          product={product}
          reviews={reviews}
          defaultAuthorName={defaultAuthorName}
          currentUserId={currentUserId}
          isAdmin={isAdmin}
          initialFormOpen={initialOpenReviews}
          onReviewAdded={(review, savedToDatabase) =>
            onReviewAdded?.(review, savedToDatabase)
          }
          onReviewDeleted={(reviewId) => onReviewDeleted?.(product.id, reviewId)}
        />
        </div>
      </div>
    </div>
  );
}

interface TrackOrderModalProps {
  isOpen: boolean;
  orders: OrderRecord[];
  initialOrderId?: string;
  settings?: StorefrontSettings['trackOrder'];
  onClose: () => void;
}

export function TrackOrderModal({
  isOpen,
  orders,
  initialOrderId,
  settings = DEFAULT_STOREFRONT_SETTINGS.trackOrder,
  onClose,
}: TrackOrderModalProps) {
  const defaultId = initialOrderId || settings.sampleOrderId;
  const [query, setQuery] = useState(defaultId);
  const [activeId, setActiveId] = useState(defaultId);

  if (!isOpen) return null;

  const matchedOrder = orders.find(
    (o) => o.id.toLowerCase() === activeId.trim().toLowerCase()
  );

  const handleLookup = (e: FormEvent) => {
    e.preventDefault();
    setActiveId(query.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Track order">
      <button
        type="button"
        aria-label="Close track order modal"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[1px] cursor-pointer"
      />

      <div className="relative z-10 w-full max-w-lg bg-surface-lowest rounded-3xl p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto animate-modal-in">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-xl font-bold text-on-background">
            {settings.heading}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-low cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleLookup} className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={settings.placeholder}
              aria-label="Order ID"
              className="w-full pl-10 pr-3 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl uppercase focus:outline-none focus:border-primary"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container cursor-pointer shrink-0"
          >
            Track
          </button>
        </form>

        {/* Quick Select recent orders */}
        <div className="flex flex-wrap gap-2 mb-6 text-xs">
          <span className="text-outline py-1">Recent IDs:</span>
          {orders.slice(0, 4).map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => {
                setQuery(o.id);
                setActiveId(o.id);
              }}
              className={`px-2.5 py-1 rounded-lg border font-medium tabular-nums cursor-pointer ${
                activeId.toLowerCase() === o.id.toLowerCase()
                  ? 'border-primary text-primary bg-primary/5'
                  : 'border-outline-variant/70 text-on-surface-variant hover:text-primary'
              }`}
            >
              {o.id}
            </button>
          ))}
        </div>

        {matchedOrder ? (
          <div className="space-y-6">
            <div className="bg-surface-low rounded-2xl p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-outline">Order {matchedOrder.id}</p>
                <p className="font-display text-base font-bold text-on-background">
                  {matchedOrder.statusLabel}
                </p>
              </div>
              <span className="text-xs font-semibold text-secondary">
                {matchedOrder.zoneLabel}
              </span>
            </div>

            <ol className="space-y-4">
              {settings.steps.map((label, idx) => {
                const done = idx <= matchedOrder.statusStep;
                return (
                  <li key={label} className="flex items-center gap-3.5">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        done
                          ? 'bg-secondary text-white'
                          : 'bg-surface-container text-outline'
                      }`}
                    >
                      {done ? '✓' : idx + 1}
                    </span>
                    <div>
                      <p
                        className={`text-sm font-semibold ${
                          done ? 'text-on-background' : 'text-outline'
                        }`}
                      >
                        {label}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="border-t border-outline-variant/40 pt-4 space-y-2 text-xs">
              <p className="font-semibold text-on-surface-variant">
                Receipt Summary
              </p>
              {matchedOrder.items.map((item) => (
                <div
                  key={`${item.name}-${item.variantLabel}`}
                  className="flex justify-between text-on-surface-variant tabular-nums"
                >
                  <span>
                    {item.quantity}× {item.name} ({item.variantLabel})
                  </span>
                  <span>{formatZmw(item.unitPrice * item.quantity)}</span>
                </div>
              ))}
              <div className="flex justify-between text-sm font-bold text-on-background pt-2 border-t border-outline-variant/40 tabular-nums">
                <span>Total Paid</span>
                <span>{formatZmw(matchedOrder.total)}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-surface-low rounded-2xl p-6 text-center text-sm text-on-surface-variant">
            No order found matching <strong>{activeId}</strong>. Try sample ID{' '}
            <strong>{settings.sampleOrderId}</strong>.
          </div>
        )}
      </div>
    </div>
  );
}

interface SellModalProps {
  isOpen: boolean;
  userId?: string | null;
  settings?: StorefrontSettings['sell'];
  onClose: () => void;
}

export function SellModal({
  isOpen,
  userId,
  settings = DEFAULT_STOREFRONT_SETTINGS.sell,
  onClose,
}: SellModalProps) {
  const [business, setBusiness] = useState('');
  const [category, setCategory] = useState(
    settings.categories[0] ?? 'Phones & Accessories'
  );
  const [phone, setPhone] = useState('+260 ');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const activeCategory = settings.categories.includes(category)
    ? category
    : (settings.categories[0] ?? 'Phones & Accessories');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!business.trim() || submitting) return;
    setError('');
    setSubmitting(true);
    try {
      await submitMerchantRequest({
        businessName: business,
        category: activeCategory,
        phone,
        userId,
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not submit your request. Please try again in a moment.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Sell on ZedCart">
      <button
        type="button"
        aria-label="Close sell modal"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[1px] cursor-pointer"
      />

      <div className="relative z-10 w-full max-w-md bg-surface-lowest rounded-3xl p-6 sm:p-8 shadow-2xl animate-modal-in">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-bold text-on-background">
            {settings.heading}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-low cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="text-center py-4 space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-secondary-container text-on-secondary-container flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="font-display text-lg font-bold text-on-background">
              Application Received
            </h3>
            <p className="text-sm text-on-surface-variant">
              Our Lusaka merchant desk will reach out to <strong>{business}</strong> on{' '}
              <span className="tabular-nums">{phone}</span> {settings.responseNote}.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setError('');
                setBusiness('');
                setPhone('+260 ');
                onClose();
              }}
              className="w-full py-2.5 rounded-xl bg-primary text-white text-sm font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-sm text-on-surface-variant">
              {settings.description}
            </p>

            <div>
              <label htmlFor="sell-biz" className="block text-xs font-semibold text-on-surface-variant mb-1">
                Business Name
              </label>
              <input
                id="sell-biz"
                type="text"
                required
                value={business}
                onChange={(e) => setBusiness(e.target.value)}
                placeholder="e.g. Lusaka Tech Depot"
                className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label htmlFor="sell-cat" className="block text-xs font-semibold text-on-surface-variant mb-1">
                Main Product Category
              </label>
              <select
                id="sell-cat"
                value={activeCategory}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
              >
                {settings.categories.map((cat) => (
                  <option key={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sell-phone" className="block text-xs font-semibold text-on-surface-variant mb-1">
                WhatsApp Phone Number
              </label>
              <input
                id="sell-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary tabular-nums"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs font-medium text-momo-airtel bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-tertiary text-white text-sm font-semibold hover:bg-tertiary-container transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Submitting...' : settings.ctaLabel}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

interface HelpModalProps {
  isOpen: boolean;
  settings?: StorefrontSettings['help'];
  onClose: () => void;
}

export function HelpModal({
  isOpen,
  settings = DEFAULT_STOREFRONT_SETTINGS.help,
  onClose,
}: HelpModalProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Help and Support">
      <button
        type="button"
        aria-label="Close help modal"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[1px] cursor-pointer"
      />

      <div className="relative z-10 w-full max-w-lg bg-surface-lowest rounded-3xl p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto animate-modal-in">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-xl font-bold text-on-background">
            {settings.heading}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-low cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5 mb-6">
          {settings.faqs.map((faq, idx) => {
            const expanded = openIdx === idx;
            return (
              <div
                key={`${faq.q}-${idx}`}
                className="border border-outline-variant/60 rounded-2xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(expanded ? null : idx)}
                  aria-expanded={expanded}
                  className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 text-sm font-semibold text-on-background hover:bg-surface-low cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-outline transition-transform ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expanded && (
                  <p className="px-4 pb-4 text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="bg-surface-low rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-on-background">
              Need direct assistance?
            </p>
            <p className="text-xs text-on-surface-variant tabular-nums">
              {settings.phone} · {settings.email}
            </p>
          </div>
          <a
            href={safeWhatsappHref(settings.whatsappNumber)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-whatsapp text-white text-xs font-semibold hover:opacity-90 shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
