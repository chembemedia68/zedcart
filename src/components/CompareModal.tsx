import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Plus,
  Scale,
  ShoppingCart,
  Star,
  X,
} from 'lucide-react';
import { formatZmw } from '../data/catalog';
import type { Product } from '../types/marketplace';
import { ProductArtwork } from './ProductArtwork';

interface CompareTrayProps {
  products: Product[];
  onRemove: (productId: string) => void;
  onClear: () => void;
  onOpenCompare: () => void;
}

export function CompareTray({
  products,
  onRemove,
  onClear,
  onOpenCompare,
}: CompareTrayProps) {
  if (products.length === 0) return null;

  const canCompare = products.length >= 2;

  return (
    <div
      role="region"
      aria-label="Product comparison bar"
      className="fixed bottom-4 left-4 right-4 z-30 flex justify-center pointer-events-none"
    >
      <div className="pointer-events-auto w-full max-w-[920px] bg-on-background text-white rounded-2xl shadow-2xl border border-white/15 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-white/90 shrink-0 whitespace-nowrap">
            <Scale className="w-4 h-4 text-secondary-fixed" />
            <span className="tabular-nums">Compare ({products.length}/4)</span>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto py-0.5">
            {products.map((product) => (
              <div
                key={product.id}
                className="relative w-10 h-10 rounded-lg overflow-hidden bg-surface-low shrink-0 border border-white/20 group"
                title={product.name}
              >
                <ProductArtwork product={product} />
                <button
                  type="button"
                  onClick={() => onRemove(product.id)}
                  aria-label={`Remove ${product.name} from comparison`}
                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 flex items-center justify-center text-white transition-opacity cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            {!canCompare && (
              <span className="text-xs text-white/70 whitespace-nowrap pl-1">
                Pick 1 more item
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClear}
            className="px-3 py-2 text-xs font-medium text-white/75 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={onOpenCompare}
            disabled={!canCompare}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
              canCompare
                ? 'bg-secondary-fixed text-on-secondary-fixed hover:bg-secondary-container cursor-pointer'
                : 'bg-white/15 text-white/50 cursor-not-allowed'
            }`}
          >
            Compare{canCompare ? ` (${products.length})` : ''}
          </button>
        </div>
      </div>
    </div>
  );
}

interface CompareModalProps {
  isOpen: boolean;
  selectedProducts: Product[];
  allProducts: Product[];
  recentlyAddedId: string | null;
  onClose: () => void;
  onRemove: (productId: string) => void;
  onAddProduct: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
}

export function CompareModal({
  isOpen,
  selectedProducts,
  allProducts,
  recentlyAddedId,
  onClose,
  onRemove,
  onAddProduct,
  onAddToCart,
  onOpenProduct,
}: CompareModalProps) {
  const [differencesOnly, setDifferencesOnly] = useState(false);

  const specKeys = useMemo(() => {
    const keys = new Set<string>();
    selectedProducts.forEach((p) => {
      Object.keys(p.specs).forEach((k) => keys.add(k));
    });
    return Array.from(keys);
  }, [selectedProducts]);

  if (!isOpen) return null;

  const minPrice =
    selectedProducts.length > 0
      ? Math.min(...selectedProducts.map((p) => p.price))
      : 0;
  const maxRating =
    selectedProducts.length > 0
      ? Math.max(...selectedProducts.map((p) => p.rating))
      : 0;

  const remainingProducts = allProducts.filter(
    (p) => !selectedProducts.some((sel) => sel.id === p.id)
  );

  const allEqual = (values: string[]) => {
    if (values.length <= 1) return false;
    return values.every((v) => v === values[0]);
  };

  const rows: {
    id: string;
    label: string;
    values: string[];
    renderCell: (p: Product) => React.ReactNode;
  }[] = [
    {
      id: 'price',
      label: 'Price',
      values: selectedProducts.map((p) => String(p.price)),
      renderCell: (p) => {
        const isLowest = selectedProducts.length > 1 && p.price === minPrice;
        const savings = p.originalPrice ? p.originalPrice - p.price : 0;
        return (
          <div className="tabular-nums">
            <div className="flex flex-wrap items-baseline gap-2">
              <span
                className={`font-display text-lg font-bold ${
                  isLowest ? 'text-secondary' : 'text-primary'
                }`}
              >
                {formatZmw(p.price)}
              </span>
              {p.originalPrice && (
                <span className="text-xs text-outline line-through">
                  {formatZmw(p.originalPrice)}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] mt-0.5">
              {isLowest && (
                <span className="font-semibold text-secondary">Lowest price</span>
              )}
              {savings > 0 && (
                <span className="text-hot-deal font-medium">
                  Save {formatZmw(savings)}
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      id: 'rating',
      label: 'Rating',
      values: selectedProducts.map((p) => `${p.rating.toFixed(1)}-${p.reviewCount}`),
      renderCell: (p) => {
        const isTop =
          selectedProducts.length > 1 &&
          p.rating === maxRating &&
          !selectedProducts.every((other) => other.rating === maxRating);
        return (
          <div className="tabular-nums">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-on-background">
              <Star className="w-4 h-4 fill-tertiary text-tertiary shrink-0" />
              <span>{p.rating.toFixed(1)}</span>
              <span className="text-xs font-normal text-outline">
                ({p.reviewCount} reviews)
              </span>
            </div>
            {isTop && (
              <span className="text-[11px] font-semibold text-secondary block mt-0.5">
                Highest rated
              </span>
            )}
          </div>
        );
      },
    },
    {
      id: 'category',
      label: 'Category',
      values: selectedProducts.map((p) => p.categoryLabel),
      renderCell: (p) => <span className="text-sm text-on-surface">{p.categoryLabel}</span>,
    },
    {
      id: 'availability',
      label: 'Availability',
      values: selectedProducts.map((p) => (p.inStock ? 'In Stock' : 'Out of Stock')),
      renderCell: (p) => (
        <span
          className={`text-sm font-medium ${
            p.inStock ? 'text-secondary' : 'text-momo-airtel'
          }`}
        >
          {p.inStock ? 'In Stock · Ready in Lusaka' : 'Out of Stock'}
        </span>
      ),
    },
    {
      id: 'warranty',
      label: 'Warranty',
      values: selectedProducts.map((p) => p.warranty),
      renderCell: (p) => <span className="text-sm text-on-surface">{p.warranty}</span>,
    },
    {
      id: 'options',
      label: 'Options',
      values: selectedProducts.map((p) => p.variants.map((v) => v.label).join(', ')),
      renderCell: (p) => (
        <span className="text-xs text-on-surface-variant leading-relaxed">
          {p.variants.map((v) => v.label).join(' · ')}
        </span>
      ),
    },
    ...specKeys.map((key) => ({
      id: `spec-${key}`,
      label: key,
      values: selectedProducts.map((p) => p.specs[key] ?? '—'),
      renderCell: (p: Product) => (
        <span className="text-sm text-on-surface">{p.specs[key] ?? '—'}</span>
      ),
    })),
    {
      id: 'highlights',
      label: 'Key Highlights',
      values: selectedProducts.map((p) => p.highlights.join('|')),
      renderCell: (p) => (
        <ul className="space-y-1.5 text-xs text-on-surface-variant leading-relaxed">
          {p.highlights.map((h) => (
            <li key={h} className="flex items-start gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-secondary shrink-0 mt-0.5" />
              <span>{h}</span>
            </li>
          ))}
        </ul>
      ),
    },
  ];

  const visibleRows = differencesOnly
    ? rows.filter((row) => !allEqual(row.values))
    : rows;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Side-by-side product comparison"
    >
      <button
        type="button"
        aria-label="Close comparison dialog"
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[1px] cursor-pointer"
      />

      <div className="relative z-10 w-full max-w-[1160px] bg-surface-lowest rounded-3xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-modal-in">
        {/* Modal Header */}
        <div className="px-5 sm:px-7 py-4 border-b border-outline-variant/50 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-on-background">
                Compare Products
              </h2>
              <p className="text-xs text-on-surface-variant tabular-nums">
                Side-by-side specs, pricing, and ratings ({selectedProducts.length} of 4)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-on-surface-variant cursor-pointer select-none">
              <input
                type="checkbox"
                checked={differencesOnly}
                onChange={(e) => setDifferencesOnly(e.target.checked)}
                className="w-4 h-4 rounded accent-primary cursor-pointer"
              />
              <span>Differences only</span>
            </label>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close comparison"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-low cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Comparison Table Body */}
        <div className="flex-1 overflow-auto">
          {selectedProducts.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-display text-lg font-semibold text-on-background mb-2">
                No products selected
              </p>
              <p className="text-sm text-on-surface-variant mb-6">
                Pick items from the catalog to compare specs, prices, and ratings side by side.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="bg-primary text-white px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary-container cursor-pointer"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="border-b border-outline-variant/60 bg-surface-low/60">
                  <th
                    scope="col"
                    className="w-44 min-w-[160px] p-5 text-xs font-semibold text-outline align-bottom sticky left-0 bg-surface-low z-10 border-r border-outline-variant/40"
                  >
                    {selectedProducts.length < 4 && remainingProducts.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-1 text-on-surface-variant">
                          <Plus className="w-3.5 h-3.5" />
                          Add item
                        </span>
                        <select
                          defaultValue=""
                          aria-label="Add product to comparison"
                          onChange={(e) => {
                            if (e.target.value) {
                              onAddProduct(e.target.value);
                              e.target.value = '';
                            }
                          }}
                          className="w-full px-2.5 py-1.5 text-xs font-medium bg-surface-lowest border border-outline-variant/70 rounded-lg text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                        >
                          <option value="">Choose product...</option>
                          {remainingProducts.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({formatZmw(p.price)})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </th>

                  {selectedProducts.map((product) => {
                    const justAdded = recentlyAddedId === product.id;
                    return (
                      <th
                        key={product.id}
                        scope="col"
                        className="p-5 align-top font-normal border-r last:border-r-0 border-outline-variant/30 min-w-[210px]"
                      >
                        <div className="flex flex-col gap-3">
                          <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-surface-container">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenProduct(product);
                              }}
                              className="w-full h-full block cursor-pointer"
                            >
                              <ProductArtwork product={product} />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemove(product.id)}
                              aria-label={`Remove ${product.name} from comparison`}
                              className="absolute top-2.5 right-2.5 w-7 h-7 rounded-lg bg-surface-lowest/95 border border-outline-variant/60 flex items-center justify-center text-on-surface-variant hover:text-momo-airtel cursor-pointer shadow-sm"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div>
                            <p className="text-[11px] font-semibold text-outline mb-0.5">
                              {product.brand}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenProduct(product);
                              }}
                              className="text-left font-display text-sm font-bold text-on-background hover:text-primary transition-colors cursor-pointer line-clamp-2"
                            >
                              {product.name}
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => onAddToCart(product)}
                            className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                              justAdded
                                ? 'bg-secondary text-white'
                                : 'bg-primary text-white hover:bg-primary-container'
                            }`}
                          >
                            {justAdded ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Added</span>
                              </>
                            ) : (
                              <>
                                <ShoppingCart className="w-3.5 h-3.5" />
                                <span>Add to Cart</span>
                              </>
                            )}
                          </button>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="divide-y divide-outline-variant/40">
                {visibleRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={selectedProducts.length + 1}
                      className="p-10 text-center text-sm text-on-surface-variant"
                    >
                      All specs match across these items. Uncheck &ldquo;Differences only&rdquo; to view all rows.
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row, idx) => (
                    <tr
                      key={row.id}
                      className={idx % 2 === 1 ? 'bg-surface-low/40' : 'bg-surface-lowest'}
                    >
                      <th
                        scope="row"
                        className="p-4 sm:px-5 text-xs font-semibold text-on-surface-variant align-top sticky left-0 z-10 border-r border-outline-variant/40 bg-inherit"
                      >
                        {row.label}
                      </th>
                      {selectedProducts.map((product) => (
                        <td
                          key={product.id}
                          className="p-4 sm:px-5 align-top border-r last:border-r-0 border-outline-variant/30"
                        >
                          {row.renderCell(product)}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
