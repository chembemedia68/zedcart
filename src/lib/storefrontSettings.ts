import { CATEGORIES, HELP_FAQS } from '../data/catalog';
import { supabase } from '../supabaseClient.js';
import { resolveProductImageUrl, type ProductImageBucket } from './supabaseStorage';
import type { CategoryId } from '../types/marketplace';

export interface CategoryTileSetting {
  id: Exclude<CategoryId, 'all'>;
  title: string;
  subtitle: string;
  image: string;
  imagePath?: string | null;
  imageBucket?: ProductImageBucket | null;
}

export interface FaqSetting {
  q: string;
  a: string;
}

export interface StorefrontSettings {
  categories: {
    heading: string;
    subtitle: string;
    items: CategoryTileSetting[];
  };
  deals: {
    heading: string;
    subtitle: string;
    filterLabel: string;
    activeFilterLabel: string;
    promoCode: string;
    promoDiscount: number;
    promoMinOrder: number;
  };
  trackOrder: {
    heading: string;
    placeholder: string;
    sampleOrderId: string;
    steps: string[];
  };
  sell: {
    heading: string;
    description: string;
    categories: string[];
    ctaLabel: string;
    responseNote: string;
  };
  help: {
    heading: string;
    phone: string;
    email: string;
    whatsappNumber: string;
    faqs: FaqSetting[];
  };
}

export const SETTINGS_KEY = 'storefront';

export const DEFAULT_STOREFRONT_SETTINGS: StorefrontSettings = {
  categories: {
    heading: 'Shop by Category',
    subtitle: 'Curated essentials built for the modern Zambian lifestyle.',
    items: CATEGORIES.map((c) => ({
      id: c.id,
      title: c.title,
      subtitle: c.subtitle,
      image: c.image,
    })),
  },
  deals: {
    heading: 'Hot Deals & Catalog',
    subtitle: 'Genuine products stocked locally in Lusaka with transparent Kwacha pricing.',
    filterLabel: 'Filter Deals Only',
    activeFilterLabel: 'Showing Deals Only',
    promoCode: 'ZED100',
    promoDiscount: 100,
    promoMinOrder: 300,
  },
  trackOrder: {
    heading: 'Track Your Order',
    placeholder: 'Enter Order ID (e.g. ZED-1042)',
    sampleOrderId: 'ZED-1042',
    steps: [
      'Order Confirmed',
      'Packed at Lusaka Hub',
      'Out for Delivery',
      'Delivered',
    ],
  },
  sell: {
    heading: 'Sell on ZedCart',
    description:
      'Reach shoppers across Lusaka, the Copperbelt, and nationwide with integrated MoMo checkout and courier pickup.',
    categories: [
      'Phones & Accessories',
      'Home & Kitchen',
      'Fashion & Footwear',
      'Power & Solar',
    ],
    ctaLabel: 'Request Merchant Onboarding',
    responseNote: 'within 1 business day',
  },
  help: {
    heading: 'Help & WhatsApp Care',
    phone: '+260 767486515',
    email: 'support@zedcart.com',
    whatsappNumber: '260767486515',
    faqs: HELP_FAQS.map((f) => ({ q: f.q, a: f.a })),
  },
};

/** Allow only safe http(s) URLs or root-relative local asset paths for images */
export function safeImageUrl(raw: string, fallback: string): string {
  const value = raw.trim();
  if (!value) return fallback;
  if (value.startsWith('/')) return value;
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return value;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

/** Build a safe WhatsApp chat link from digits only */
export function safeWhatsappHref(rawNumber: string): string {
  const digits = rawNumber.replace(/\D/g, '') || '260767486515';
  return `https://wa.me/${digits}`;
}

function mergeSettings(raw: unknown): StorefrontSettings {
  const d = DEFAULT_STOREFRONT_SETTINGS;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return d;
  const obj = raw as Partial<StorefrontSettings>;

  const rawCatItems = Array.isArray(obj.categories?.items) ? obj.categories.items : [];
  const mergedItems: CategoryTileSetting[] = d.categories.items.map((defItem) => {
    const match = rawCatItems.find((item) => item && item.id === defItem.id);
    if (!match) return defItem;
    const rawPath =
      typeof match.imagePath === 'string' &&
      match.imagePath.trim() &&
      !match.imagePath.includes('..') &&
      !match.imagePath.includes('\\')
        ? match.imagePath.trim()
        : null;
    const rawBucket: ProductImageBucket | null =
      rawPath && (match.imageBucket === 'product-images' || match.imageBucket === 'app-files')
        ? match.imageBucket
        : null;
    return {
      id: defItem.id,
      title: typeof match.title === 'string' && match.title.trim() ? match.title : defItem.title,
      subtitle: typeof match.subtitle === 'string' ? match.subtitle : defItem.subtitle,
      image: typeof match.image === 'string' ? safeImageUrl(match.image, defItem.image) : defItem.image,
      imagePath: rawBucket ? rawPath : null,
      imageBucket: rawBucket,
    };
  });

  const rawSteps = Array.isArray(obj.trackOrder?.steps) ? obj.trackOrder.steps : [];
  const mergedSteps = d.trackOrder.steps.map((defStep, idx) =>
    typeof rawSteps[idx] === 'string' && rawSteps[idx].trim() ? rawSteps[idx] : defStep
  );

  const rawSellCats = Array.isArray(obj.sell?.categories)
    ? obj.sell.categories.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
    : [];

  const rawFaqs = Array.isArray(obj.help?.faqs)
    ? obj.help.faqs.filter(
        (f): f is FaqSetting =>
          Boolean(f) && typeof f.q === 'string' && typeof f.a === 'string' && f.q.trim().length > 0
      )
    : [];

  return {
    categories: {
      heading:
        typeof obj.categories?.heading === 'string' && obj.categories.heading.trim()
          ? obj.categories.heading
          : d.categories.heading,
      subtitle:
        typeof obj.categories?.subtitle === 'string'
          ? obj.categories.subtitle
          : d.categories.subtitle,
      items: mergedItems,
    },
    deals: {
      heading:
        typeof obj.deals?.heading === 'string' && obj.deals.heading.trim()
          ? obj.deals.heading
          : d.deals.heading,
      subtitle:
        typeof obj.deals?.subtitle === 'string' ? obj.deals.subtitle : d.deals.subtitle,
      filterLabel:
        typeof obj.deals?.filterLabel === 'string' && obj.deals.filterLabel.trim()
          ? obj.deals.filterLabel
          : d.deals.filterLabel,
      activeFilterLabel:
        typeof obj.deals?.activeFilterLabel === 'string' && obj.deals.activeFilterLabel.trim()
          ? obj.deals.activeFilterLabel
          : d.deals.activeFilterLabel,
      promoCode:
        typeof obj.deals?.promoCode === 'string' && obj.deals.promoCode.trim()
          ? obj.deals.promoCode.trim().toUpperCase()
          : d.deals.promoCode,
      promoDiscount:
        typeof obj.deals?.promoDiscount === 'number' && Number.isFinite(obj.deals.promoDiscount)
          ? Math.max(0, obj.deals.promoDiscount)
          : d.deals.promoDiscount,
      promoMinOrder:
        typeof obj.deals?.promoMinOrder === 'number' && Number.isFinite(obj.deals.promoMinOrder)
          ? Math.max(0, obj.deals.promoMinOrder)
          : d.deals.promoMinOrder,
    },
    trackOrder: {
      heading:
        typeof obj.trackOrder?.heading === 'string' && obj.trackOrder.heading.trim()
          ? obj.trackOrder.heading
          : d.trackOrder.heading,
      placeholder:
        typeof obj.trackOrder?.placeholder === 'string'
          ? obj.trackOrder.placeholder
          : d.trackOrder.placeholder,
      sampleOrderId:
        typeof obj.trackOrder?.sampleOrderId === 'string' && obj.trackOrder.sampleOrderId.trim()
          ? obj.trackOrder.sampleOrderId.trim().toUpperCase()
          : d.trackOrder.sampleOrderId,
      steps: mergedSteps,
    },
    sell: {
      heading:
        typeof obj.sell?.heading === 'string' && obj.sell.heading.trim()
          ? obj.sell.heading
          : d.sell.heading,
      description:
        typeof obj.sell?.description === 'string' ? obj.sell.description : d.sell.description,
      categories: rawSellCats.length > 0 ? rawSellCats : d.sell.categories,
      ctaLabel:
        typeof obj.sell?.ctaLabel === 'string' && obj.sell.ctaLabel.trim()
          ? obj.sell.ctaLabel
          : d.sell.ctaLabel,
      responseNote:
        typeof obj.sell?.responseNote === 'string'
          ? obj.sell.responseNote
          : d.sell.responseNote,
    },
    help: {
      heading:
        typeof obj.help?.heading === 'string' && obj.help.heading.trim()
          ? obj.help.heading
          : d.help.heading,
      phone:
        typeof obj.help?.phone === 'string' && obj.help.phone.trim()
          ? obj.help.phone
          : d.help.phone,
      email:
        typeof obj.help?.email === 'string' && obj.help.email.trim()
          ? obj.help.email
          : d.help.email,
      whatsappNumber:
        typeof obj.help?.whatsappNumber === 'string' && obj.help.whatsappNumber.replace(/\D/g, '')
          ? obj.help.whatsappNumber.replace(/\D/g, '')
          : d.help.whatsappNumber,
      faqs: rawFaqs.length > 0 ? rawFaqs : d.help.faqs,
    },
  };
}

async function resolveCategoryImages(
  settings: StorefrontSettings,
  viewerUserId?: string | null
): Promise<StorefrontSettings> {
  const resolvedItems = await Promise.all(
    settings.categories.items.map(async (item, idx) => {
      if (!item.imagePath || !item.imageBucket) return item;
      const resolvedUrl = await resolveProductImageUrl(
        item.imagePath,
        item.imageBucket,
        viewerUserId
      );
      if (resolvedUrl) {
        return { ...item, image: resolvedUrl };
      }
      if (item.imageBucket === 'app-files') {
        const fallback = DEFAULT_STOREFRONT_SETTINGS.categories.items[idx]?.image ?? item.image;
        return { ...item, image: fallback };
      }
      return item;
    })
  );

  return {
    ...settings,
    categories: {
      ...settings.categories,
      items: resolvedItems,
    },
  };
}

export async function loadStorefrontSettings(
  viewerUserId?: string | null
): Promise<StorefrontSettings> {
  const { data, error } = await supabase
    .from('site_settings')
    .select('value')
    .eq('key', SETTINGS_KEY)
    .maybeSingle();

  if (error || !data) {
    return DEFAULT_STOREFRONT_SETTINGS;
  }

  return resolveCategoryImages(mergeSettings(data.value), viewerUserId);
}

export async function saveStorefrontSettings(
  userId: string,
  settings: StorefrontSettings
): Promise<StorefrontSettings> {
  const normalized = mergeSettings(settings);
  const { data, error } = await supabase
    .from('site_settings')
    .upsert(
      {
        key: SETTINGS_KEY,
        value: normalized,
        updated_by: userId,
      },
      { onConflict: 'key' }
    )
    .select('value')
    .single();

  if (error) throw error;
  return mergeSettings(data.value);
}
