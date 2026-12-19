import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  HelpCircle,
  ImagePlus,
  LayoutGrid,
  Loader2,
  MapPin,
  Plus,
  RotateCcw,
  Store,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  safeImageUrl,
  saveStorefrontSettings,
  type StorefrontSettings,
} from '../lib/storefrontSettings';
import {
  PROFILE_AVATAR_ACCEPT,
  deleteProductImage,
  uploadCategoryImage,
  type ProductImageBucket,
} from '../lib/supabaseStorage';

export type StorefrontSectionKey =
  | 'categories'
  | 'deals'
  | 'trackOrder'
  | 'sell'
  | 'help';

export const STOREFRONT_ROW_ITEMS: {
  id: StorefrontSectionKey;
  label: string;
  icon: typeof LayoutGrid;
}[] = [
  { id: 'categories', label: 'Categories', icon: LayoutGrid },
  { id: 'deals', label: 'Deals', icon: Tag },
  { id: 'trackOrder', label: 'Track Order', icon: MapPin },
  { id: 'sell', label: 'Sell', icon: Store },
  { id: 'help', label: 'Help', icon: HelpCircle },
];

interface AdminStorefrontEditorProps {
  section: StorefrontSectionKey;
  userId: string;
  settings: StorefrontSettings;
  onSettingsSaved: (next: StorefrontSettings) => void;
  onNotice: (message: string) => void;
}

interface StorageRef {
  path: string;
  bucket: ProductImageBucket;
}

export function AdminStorefrontEditor({
  section,
  userId,
  settings,
  onSettingsSaved,
  onNotice,
}: AdminStorefrontEditorProps) {
  const [draft, setDraft] = useState<StorefrontSettings>(settings);
  const [sellCatsText, setSellCatsText] = useState(settings.sell.categories.join('\n'));
  const [saving, setSaving] = useState(false);
  const [uploadingCatId, setUploadingCatId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const pendingUploadsRef = useRef<StorageRef[]>([]);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    setDraft(settings);
    setSellCatsText(settings.sell.categories.join('\n'));
  }, [settings]);

  const removeUnsavedUpload = (path?: string | null, bucket?: ProductImageBucket | null) => {
    if (!path || !bucket) return;
    const isPending = pendingUploadsRef.current.some(
      (ref) => ref.path === path && ref.bucket === bucket
    );
    if (!isPending) return;
    pendingUploadsRef.current = pendingUploadsRef.current.filter(
      (ref) => !(ref.path === path && ref.bucket === bucket)
    );
    void deleteProductImage(path, bucket, userId).catch(() => {});
  };

  const handleCategoryImageSelect = async (
    idx: number,
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const tile = draft.categories.items[idx];
    if (!file || !tile) return;

    setError('');
    setUploadingCatId(tile.id);
    const prevPath = tile.imagePath ?? null;
    const prevBucket = tile.imageBucket ?? null;

    try {
      const uploaded = await uploadCategoryImage(file, userId, tile.id);
      pendingUploadsRef.current.push({
        path: uploaded.path,
        bucket: uploaded.bucket,
      });

      setDraft((c) => ({
        ...c,
        categories: {
          ...c.categories,
          items: c.categories.items.map((item, i) =>
            i === idx
              ? {
                  ...item,
                  image: uploaded.url,
                  imagePath: uploaded.path,
                  imageBucket: uploaded.bucket,
                }
              : item
          ),
        },
      }));

      // Only delete previous image immediately if it was an unsaved upload
      if (prevPath !== uploaded.path) {
        removeUnsavedUpload(prevPath, prevBucket);
      }

      onNotice(
        uploaded.bucket === 'product-images'
          ? `Uploaded picture for ${tile.title}. Click Save Changes to publish.`
          : `Uploaded ${tile.title} picture to private app-files bucket. Click Save Changes to publish.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to upload category picture.'
      );
    } finally {
      setUploadingCatId(null);
    }
  };

  const handleRemoveCategoryImage = (idx: number) => {
    const tile = draft.categories.items[idx];
    const defaultItem = DEFAULT_STOREFRONT_SETTINGS.categories.items[idx];
    if (!tile || !defaultItem) return;

    removeUnsavedUpload(tile.imagePath, tile.imageBucket);

    setDraft((c) => ({
      ...c,
      categories: {
        ...c.categories,
        items: c.categories.items.map((item, i) =>
          i === idx
            ? {
                ...item,
                image: defaultItem.image,
                imagePath: null,
                imageBucket: null,
              }
            : item
        ),
      },
    }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedSellCats = sellCatsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload: StorefrontSettings = {
      ...draft,
      deals: {
        ...draft.deals,
        promoCode: draft.deals.promoCode.trim().toUpperCase() || 'ZED100',
        promoDiscount: Math.max(0, Number(draft.deals.promoDiscount) || 0),
        promoMinOrder: Math.max(0, Number(draft.deals.promoMinOrder) || 0),
      },
      sell: {
        ...draft.sell,
        categories:
          parsedSellCats.length > 0
            ? parsedSellCats
            : DEFAULT_STOREFRONT_SETTINGS.sell.categories,
      },
      help: {
        ...draft.help,
        faqs: draft.help.faqs.filter((f) => f.q.trim() && f.a.trim()),
      },
    };

    setSaving(true);
    try {
      const saved = await saveStorefrontSettings(userId, payload);

      // Delete any previously saved category images that were replaced or removed
      const nextPaths = new Set(
        saved.categories.items
          .map((item) => (item.imagePath && item.imageBucket ? `${item.imageBucket}:${item.imagePath}` : null))
          .filter((v): v is string => Boolean(v))
      );
      settings.categories.items.forEach((prevItem) => {
        if (
          prevItem.imagePath &&
          prevItem.imageBucket &&
          !nextPaths.has(`${prevItem.imageBucket}:${prevItem.imagePath}`)
        ) {
          void deleteProductImage(prevItem.imagePath, prevItem.imageBucket, userId).catch(() => {});
        }
      });
      // Saved uploads are no longer pending
      pendingUploadsRef.current = [];

      setDraft(saved);
      setSellCatsText(saved.sell.categories.join('\n'));
      onSettingsSaved(saved);
      const label = STOREFRONT_ROW_ITEMS.find((i) => i.id === section)?.label ?? 'Storefront';
      onNotice(`${label} settings saved to storefront.`);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Could not save settings. Run the updated supabase/admin_setup.sql first.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetSection = () => {
    const def = DEFAULT_STOREFRONT_SETTINGS;
    if (section === 'categories') {
      draft.categories.items.forEach((item) =>
        removeUnsavedUpload(item.imagePath, item.imageBucket)
      );
      setDraft((c) => ({ ...c, categories: def.categories }));
    } else if (section === 'deals') {
      setDraft((c) => ({ ...c, deals: def.deals }));
    } else if (section === 'trackOrder') {
      setDraft((c) => ({ ...c, trackOrder: def.trackOrder }));
    } else if (section === 'sell') {
      setDraft((c) => ({ ...c, sell: def.sell }));
      setSellCatsText(def.sell.categories.join('\n'));
    } else if (section === 'help') {
      setDraft((c) => ({ ...c, help: def.help }));
    }
  };

  return (
    <section className="space-y-5">
      {/* Active Section Form */}
      <form
        onSubmit={handleSave}
        className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-on-background">
              Edit {STOREFRONT_ROW_ITEMS.find((i) => i.id === section)?.label}
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
              Changes save to Supabase and update the live ZedCart storefront right away.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetSection}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-outline-variant/80 text-xs font-semibold text-on-surface-variant hover:text-on-surface hover:bg-surface-low cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset defaults</span>
          </button>
        </div>

        {/* 1. CATEGORIES */}
        {section === 'categories' && (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="st-cat-heading" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Section Heading
                </label>
                <input
                  id="st-cat-heading"
                  type="text"
                  value={draft.categories.heading}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      categories: { ...c.categories, heading: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="st-cat-sub" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Section Subtitle
                </label>
                <input
                  id="st-cat-sub"
                  type="text"
                  value={draft.categories.subtitle}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      categories: { ...c.categories, subtitle: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              {draft.categories.items.map((cat, idx) => {
                const isUploading = uploadingCatId === cat.id;
                return (
                  <div
                    key={cat.id}
                    className="border border-outline-variant/50 rounded-2xl p-4 space-y-3 bg-surface/50"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-surface-low border border-outline-variant/50 shrink-0 relative">
                        <img
                          src={safeImageUrl(cat.image, DEFAULT_STOREFRONT_SETTINGS.categories.items[idx].image)}
                          alt={cat.title}
                          className="w-full h-full object-cover"
                        />
                        {isUploading && (
                          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                            <Loader2 className="w-5 h-5 text-white animate-spin" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-outline">
                            Tile: {cat.id}
                          </p>
                          <input
                            type="text"
                            value={cat.title}
                            aria-label={`${cat.id} title`}
                            onChange={(e) => {
                              const value = e.target.value;
                              setDraft((c) => ({
                                ...c,
                                categories: {
                                  ...c.categories,
                                  items: c.categories.items.map((item, i) =>
                                    i === idx ? { ...item, title: value } : item
                                  ),
                                },
                              }));
                            }}
                            className="w-full mt-1 px-3 py-1.5 text-sm font-semibold bg-surface-lowest border border-outline-variant/70 rounded-lg focus:outline-none focus:border-primary"
                          />
                        </div>

                        <input
                          ref={(el) => {
                            fileInputRefs.current[cat.id] = el;
                          }}
                          type="file"
                          accept={PROFILE_AVATAR_ACCEPT}
                          onChange={(e) => handleCategoryImageSelect(idx, e)}
                          className="sr-only"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isUploading || saving}
                            onClick={() => fileInputRefs.current[cat.id]?.click()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-primary text-primary text-xs font-semibold hover:bg-primary hover:text-white transition-colors disabled:opacity-60 cursor-pointer"
                          >
                            {isUploading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <ImagePlus className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {isUploading
                                ? 'Uploading...'
                                : cat.imagePath
                                  ? 'Change Picture'
                                  : 'Upload Picture'}
                            </span>
                          </button>
                          {cat.imagePath && (
                            <button
                              type="button"
                              disabled={isUploading || saving}
                              onClick={() => handleRemoveCategoryImage(idx)}
                              aria-label={`Remove uploaded picture for ${cat.title}`}
                              className="w-8 h-8 rounded-lg border border-outline-variant/80 text-outline hover:text-momo-airtel hover:bg-red-50 flex items-center justify-center cursor-pointer disabled:opacity-60"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-on-surface-variant mb-1">
                        Subtitle
                      </label>
                      <input
                        type="text"
                        value={cat.subtitle}
                        onChange={(e) => {
                          const value = e.target.value;
                          setDraft((c) => ({
                            ...c,
                            categories: {
                              ...c.categories,
                              items: c.categories.items.map((item, i) =>
                                i === idx ? { ...item, subtitle: value } : item
                              ),
                            },
                          }));
                        }}
                        className="w-full px-3 py-1.5 text-xs bg-surface-lowest border border-outline-variant/70 rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="text-[11px] font-semibold text-on-surface-variant">
                          Image URL (or upload above)
                        </label>
                        <span className="text-[10px] text-outline">
                          JPG, PNG, WEBP · max 5 MB
                        </span>
                      </div>
                      <input
                        type="text"
                        value={cat.image}
                        onChange={(e) => {
                          const value = e.target.value;
                          removeUnsavedUpload(cat.imagePath, cat.imageBucket);
                          setDraft((c) => ({
                            ...c,
                            categories: {
                              ...c.categories,
                              items: c.categories.items.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      image: value,
                                      imagePath: null,
                                      imageBucket: null,
                                    }
                                  : item
                              ),
                            },
                          }));
                        }}
                        className="w-full px-3 py-1.5 text-xs bg-surface-lowest border border-outline-variant/70 rounded-lg focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. DEALS */}
        {section === 'deals' && (
          <div className="space-y-4 max-w-2xl">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="st-deals-heading" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Deals Section Heading
                </label>
                <input
                  id="st-deals-heading"
                  type="text"
                  value={draft.deals.heading}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      deals: { ...c.deals, heading: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="st-deals-filter" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Filter Button Label
                </label>
                <input
                  id="st-deals-filter"
                  type="text"
                  value={draft.deals.filterLabel}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      deals: { ...c.deals, filterLabel: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label htmlFor="st-deals-sub" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                Deals Subtitle
              </label>
              <input
                id="st-deals-sub"
                type="text"
                value={draft.deals.subtitle}
                onChange={(e) =>
                  setDraft((c) => ({
                    ...c,
                    deals: { ...c.deals, subtitle: e.target.value },
                  }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label htmlFor="st-promo-code" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Promo Code
                </label>
                <input
                  id="st-promo-code"
                  type="text"
                  value={draft.deals.promoCode}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      deals: { ...c.deals, promoCode: e.target.value.toUpperCase() },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm uppercase bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="st-promo-disc" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Discount Amount (K)
                </label>
                <input
                  id="st-promo-disc"
                  type="number"
                  min="0"
                  value={draft.deals.promoDiscount}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      deals: { ...c.deals, promoDiscount: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm tabular-nums bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="st-promo-min" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Min Order (K)
                </label>
                <input
                  id="st-promo-min"
                  type="number"
                  min="0"
                  value={draft.deals.promoMinOrder}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      deals: { ...c.deals, promoMinOrder: Number(e.target.value) },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm tabular-nums bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>
        )}

        {/* 3. TRACK ORDER */}
        {section === 'trackOrder' && (
          <div className="space-y-4 max-w-2xl">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="st-track-heading" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Modal Heading
                </label>
                <input
                  id="st-track-heading"
                  type="text"
                  value={draft.trackOrder.heading}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      trackOrder: { ...c.trackOrder, heading: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="st-track-sample" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Sample Order ID
                </label>
                <input
                  id="st-track-sample"
                  type="text"
                  value={draft.trackOrder.sampleOrderId}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      trackOrder: { ...c.trackOrder, sampleOrderId: e.target.value.toUpperCase() },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm uppercase bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label htmlFor="st-track-ph" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                Search Input Placeholder
              </label>
              <input
                id="st-track-ph"
                type="text"
                value={draft.trackOrder.placeholder}
                onChange={(e) =>
                  setDraft((c) => ({
                    ...c,
                    trackOrder: { ...c.trackOrder, placeholder: e.target.value },
                  }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-2.5 pt-2">
              <p className="text-xs font-semibold text-on-surface-variant">
                4 Delivery Timeline Steps
              </p>
              {draft.trackOrder.steps.map((step, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full bg-surface-container text-xs font-bold text-on-surface flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={step}
                    aria-label={`Tracking step ${idx + 1}`}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraft((c) => ({
                        ...c,
                        trackOrder: {
                          ...c.trackOrder,
                          steps: c.trackOrder.steps.map((s, i) => (i === idx ? val : s)),
                        },
                      }));
                    }}
                    className="flex-1 px-3.5 py-2 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. SELL */}
        {section === 'sell' && (
          <div className="space-y-4 max-w-2xl">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="st-sell-heading" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Sell Modal Heading
                </label>
                <input
                  id="st-sell-heading"
                  type="text"
                  value={draft.sell.heading}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      sell: { ...c.sell, heading: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="st-sell-cta" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Submit Button Text
                </label>
                <input
                  id="st-sell-cta"
                  type="text"
                  value={draft.sell.ctaLabel}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      sell: { ...c.sell, ctaLabel: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label htmlFor="st-sell-desc" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                Merchant Pitch Description
              </label>
              <textarea
                id="st-sell-desc"
                rows={3}
                value={draft.sell.description}
                onChange={(e) =>
                  setDraft((c) => ({
                    ...c,
                    sell: { ...c.sell, description: e.target.value },
                  }))
                }
                className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary resize-none"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="st-sell-cats" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Seller Categories (one per line)
                </label>
                <textarea
                  id="st-sell-cats"
                  rows={4}
                  value={sellCatsText}
                  onChange={(e) => setSellCatsText(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary resize-none"
                />
              </div>
              <div>
                <label htmlFor="st-sell-note" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Response Time Note
                </label>
                <input
                  id="st-sell-note"
                  type="text"
                  value={draft.sell.responseNote}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      sell: { ...c.sell, responseNote: e.target.value },
                    }))
                  }
                  placeholder="within 1 business day"
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>
        )}

        {/* 5. HELP */}
        {section === 'help' && (
          <div className="space-y-5 max-w-2xl">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="st-help-heading" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Help Modal Heading
                </label>
                <input
                  id="st-help-heading"
                  type="text"
                  value={draft.help.heading}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      help: { ...c.help, heading: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="st-help-email" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Support Email
                </label>
                <input
                  id="st-help-email"
                  type="email"
                  value={draft.help.email}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      help: { ...c.help, email: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="st-help-phone" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  Display Phone Number
                </label>
                <input
                  id="st-help-phone"
                  type="tel"
                  value={draft.help.phone}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      help: { ...c.help, phone: e.target.value },
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm tabular-nums bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label htmlFor="st-help-wa" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                  WhatsApp Number (digits only)
                </label>
                <input
                  id="st-help-wa"
                  type="text"
                  value={draft.help.whatsappNumber}
                  onChange={(e) =>
                    setDraft((c) => ({
                      ...c,
                      help: {
                        ...c.help,
                        whatsappNumber: e.target.value.replace(/\D/g, ''),
                      },
                    }))
                  }
                  placeholder="260767486515"
                  className="w-full px-3.5 py-2.5 text-sm tabular-nums bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-on-surface-variant">
                  Help FAQs ({draft.help.faqs.length})
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((c) => ({
                      ...c,
                      help: {
                        ...c.help,
                        faqs: [...c.help.faqs, { q: '', a: '' }],
                      },
                    }))
                  }
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add FAQ</span>
                </button>
              </div>

              {draft.help.faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="border border-outline-variant/50 rounded-2xl p-4 space-y-2.5 bg-surface/50"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={faq.q}
                      placeholder="Question..."
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((c) => ({
                          ...c,
                          help: {
                            ...c.help,
                            faqs: c.help.faqs.map((f, i) =>
                              i === idx ? { ...f, q: val } : f
                            ),
                          },
                        }));
                      }}
                      className="flex-1 px-3 py-2 text-sm font-semibold bg-surface-lowest border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((c) => ({
                          ...c,
                          help: {
                            ...c.help,
                            faqs: c.help.faqs.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      aria-label="Remove FAQ"
                      className="w-9 h-9 rounded-xl border border-outline-variant/80 text-outline hover:text-momo-airtel hover:bg-red-50 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={faq.a}
                    placeholder="Answer..."
                    onChange={(e) => {
                      const val = e.target.value;
                      setDraft((c) => ({
                        ...c,
                        help: {
                          ...c.help,
                          faqs: c.help.faqs.map((f, i) =>
                            i === idx ? { ...f, a: val } : f
                          ),
                        },
                      }));
                    }}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-surface-lowest border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary resize-none"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="text-xs font-medium text-momo-airtel bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
          >
            {error}
          </p>
        )}

        <div className="pt-2 border-t border-outline-variant/40 flex items-center gap-3">
          <button
            type="submit"
            disabled={saving || uploadingCatId !== null}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
