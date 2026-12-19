import { supabase } from '../supabaseClient.js';
import {
  resolveProductImageUrl,
  type ProductImageBucket,
} from './supabaseStorage';
import type {
  CategoryId,
  OrderRecord,
  PaymentMethod,
  Product,
} from '../types/marketplace';

export const CATEGORY_LABELS: Record<Exclude<CategoryId, 'all'>, string> = {
  phones: 'Phones & Tech',
  home: 'Home & Kitchen',
  fashion: 'Fashion & Footwear',
  solar: 'Power & Solar',
};

export const ORDER_STATUS_STEPS = [
  'Order Confirmed',
  'Packed at Lusaka Hub',
  'Out for Delivery',
  'Delivered',
] as const;

export function makeProductSlug(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'product'}-${suffix}`;
}

function isValidCategory(value: unknown): value is Exclude<CategoryId, 'all'> {
  return value === 'phones' || value === 'home' || value === 'fashion' || value === 'solar';
}

function isValidPayment(value: unknown): value is PaymentMethod {
  return value === 'mtn_momo' || value === 'airtel_money' || value === 'cod';
}

function isValidBucket(value: unknown): value is ProductImageBucket {
  return value === 'product-images' || value === 'app-files';
}

function formatOrderDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recent';
  return date.toLocaleDateString('en-ZM', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// ---------- ADMIN CHECK ----------

export async function checkIsAdmin(userId: string): Promise<boolean> {
  if (!userId) return false;
  const { data, error } = await supabase
    .from('admin_users')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) return false;
  return Boolean(data?.user_id);
}

/**
 * Returns true if at least one admin exists in public.admin_users,
 * false if setup is still unclaimed, or null if the SQL migration has not been run yet.
 */
export async function checkAdminExists(): Promise<boolean | null> {
  const { data, error } = await supabase.rpc('admin_exists');
  if (error) return null;
  return Boolean(data);
}

/**
 * One-time RPC: grants admin privileges to the currently signed-in user
 * ONLY when public.admin_users is completely empty.
 */
export async function claimInitialAdmin(): Promise<boolean> {
  const { data, error } = await supabase.rpc('claim_initial_admin');
  if (error) throw error;
  return Boolean(data);
}

// ---------- PRODUCTS ----------

interface DbProductRow {
  id: string;
  slug: string;
  brand: string;
  name: string;
  category: string;
  category_label: string;
  price: number | string;
  original_price: number | string | null;
  badge_text: string | null;
  is_hot_deal: boolean;
  rating: number | string;
  review_count: number;
  in_stock: boolean;
  warranty: string;
  description: string;
  highlights: unknown;
  specs: unknown;
  variants: unknown;
  image_path: string | null;
  image_bucket: string | null;
}

async function mapRowToProduct(
  row: DbProductRow,
  viewerUserId?: string | null
): Promise<Product> {
  const cat = isValidCategory(row.category) ? row.category : 'phones';
  const bucket = isValidBucket(row.image_bucket) ? row.image_bucket : null;
  let imageUrl: string | undefined;

  if (row.image_path && bucket) {
    const resolved = await resolveProductImageUrl(row.image_path, bucket, viewerUserId);
    if (resolved) imageUrl = resolved;
  }

  return {
    id: row.id,
    slug: row.slug,
    brand: row.brand,
    name: row.name,
    category: cat,
    categoryLabel: row.category_label || CATEGORY_LABELS[cat],
    price: Number(row.price),
    originalPrice:
      row.original_price !== null && Number(row.original_price) > 0
        ? Number(row.original_price)
        : undefined,
    badgeText: row.badge_text ?? undefined,
    isHotDeal: Boolean(row.is_hot_deal),
    rating: Number(row.rating ?? 5),
    reviewCount: Number(row.review_count ?? 0),
    inStock: Boolean(row.in_stock),
    warranty: row.warranty || '12-Month Local Warranty',
    description: row.description || '',
    highlights: Array.isArray(row.highlights)
      ? row.highlights.filter((h): h is string => typeof h === 'string')
      : [],
    specs:
      row.specs && typeof row.specs === 'object' && !Array.isArray(row.specs)
        ? (row.specs as Record<string, string>)
        : {},
    variants:
      Array.isArray(row.variants) && row.variants.length > 0
        ? (row.variants as Product['variants'])
        : [{ label: 'Standard' }],
    imageUrl,
    imagePath: row.image_path,
    imageBucket: bucket,
    isCustom: true,
  };
}

export async function loadDbProducts(viewerUserId?: string | null): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select(
      'id, slug, brand, name, category, category_label, price, original_price, badge_text, is_hot_deal, rating, review_count, in_stock, warranty, description, highlights, specs, variants, image_path, image_bucket'
    )
    .order('created_at', { ascending: false });

  if (error) throw error;
  const rows = (data ?? []) as DbProductRow[];
  return Promise.all(rows.map((row) => mapRowToProduct(row, viewerUserId)));
}

export interface ProductWriteInput {
  slug?: string;
  brand: string;
  name: string;
  category: Exclude<CategoryId, 'all'>;
  price: number;
  originalPrice?: number | null;
  badgeText?: string | null;
  isHotDeal: boolean;
  inStock: boolean;
  warranty: string;
  description: string;
  highlights?: string[];
  specs?: Record<string, string>;
  variants?: Product['variants'];
  imagePath?: string | null;
  imageBucket?: ProductImageBucket | null;
}

export async function createDbProduct(
  userId: string,
  input: ProductWriteInput
): Promise<Product> {
  const computedPrice = Math.max(0, Number(input.price));
  const computedOriginal =
    input.originalPrice && input.originalPrice > computedPrice
      ? Number(input.originalPrice)
      : null;

  const autoBadge =
    input.badgeText?.trim() ||
    (computedOriginal
      ? `${Math.round(((computedOriginal - computedPrice) / computedOriginal) * 100)}% OFF`
      : null);

  const { data, error } = await supabase
    .from('products')
    .insert({
      slug: input.slug?.trim() || makeProductSlug(input.name),
      brand: input.brand.trim(),
      name: input.name.trim(),
      category: input.category,
      category_label: CATEGORY_LABELS[input.category],
      price: computedPrice,
      original_price: computedOriginal,
      badge_text: autoBadge,
      is_hot_deal: input.isHotDeal,
      in_stock: input.inStock,
      warranty: input.warranty.trim() || '12-Month Local Warranty',
      description: input.description.trim(),
      highlights: input.highlights ?? [],
      specs: input.specs ?? {},
      variants:
        input.variants && input.variants.length > 0
          ? input.variants
          : [{ label: 'Standard' }],
      image_path: input.imagePath ?? null,
      image_bucket: input.imageBucket ?? null,
      created_by: userId,
    })
    .select(
      'id, slug, brand, name, category, category_label, price, original_price, badge_text, is_hot_deal, rating, review_count, in_stock, warranty, description, highlights, specs, variants, image_path, image_bucket'
    )
    .single();

  if (error) throw error;
  return mapRowToProduct(data as DbProductRow, userId);
}

export async function updateDbProduct(
  productId: string,
  userId: string,
  input: Partial<ProductWriteInput>
): Promise<Product> {
  const payload: Record<string, unknown> = {};

  if (input.brand !== undefined) payload.brand = input.brand.trim();
  if (input.name !== undefined) payload.name = input.name.trim();
  if (input.category !== undefined) {
    payload.category = input.category;
    payload.category_label = CATEGORY_LABELS[input.category];
  }
  if (input.price !== undefined) {
    payload.price = Math.max(0, Number(input.price));
  }
  if (input.originalPrice !== undefined) {
    payload.original_price =
      input.originalPrice && input.originalPrice > 0
        ? Number(input.originalPrice)
        : null;
  }
  if (input.badgeText !== undefined) {
    payload.badge_text = input.badgeText?.trim() || null;
  }
  if (input.isHotDeal !== undefined) payload.is_hot_deal = input.isHotDeal;
  if (input.inStock !== undefined) payload.in_stock = input.inStock;
  if (input.warranty !== undefined) {
    payload.warranty = input.warranty.trim() || '12-Month Local Warranty';
  }
  if (input.description !== undefined) payload.description = input.description.trim();
  if (input.highlights !== undefined) payload.highlights = input.highlights;
  if (input.specs !== undefined) payload.specs = input.specs;
  if (input.variants !== undefined) payload.variants = input.variants;
  if (input.imagePath !== undefined) payload.image_path = input.imagePath;
  if (input.imageBucket !== undefined) payload.image_bucket = input.imageBucket;

  const { data, error } = await supabase
    .from('products')
    .update(payload)
    .eq('id', productId)
    .select(
      'id, slug, brand, name, category, category_label, price, original_price, badge_text, is_hot_deal, rating, review_count, in_stock, warranty, description, highlights, specs, variants, image_path, image_bucket'
    )
    .single();

  if (error) throw error;
  return mapRowToProduct(data as DbProductRow, userId);
}

export async function deleteDbProduct(productId: string): Promise<void> {
  const { error } = await supabase.from('products').delete().eq('id', productId);
  if (error) throw error;
}

// ---------- ADMIN ORDERS ----------

export async function loadAllOrders(): Promise<OrderRecord[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(
      'user_id, order_number, created_at, status_step, status_label, items, subtotal, discount, shipping_fee, total, zone_label, payment_method, customer_name, phone, address'
    )
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.order_number,
    userId: row.user_id,
    createdAt: formatOrderDate(row.created_at),
    statusStep: Number(row.status_step),
    statusLabel: row.status_label,
    items: Array.isArray(row.items) ? row.items : [],
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    shippingFee: Number(row.shipping_fee),
    total: Number(row.total),
    zoneLabel: row.zone_label,
    paymentMethod: isValidPayment(row.payment_method) ? row.payment_method : 'mtn_momo',
    customerName: row.customer_name,
    phone: row.phone,
    address: row.address,
  }));
}

export async function adminUpdateOrderStatus(
  orderNumber: string,
  ownerUserId: string | undefined,
  statusStep: number
): Promise<string> {
  const clampedStep = Math.max(0, Math.min(3, Math.round(statusStep)));
  const statusLabel = ORDER_STATUS_STEPS[clampedStep];

  let query = supabase
    .from('orders')
    .update({ status_step: clampedStep, status_label: statusLabel })
    .eq('order_number', orderNumber);

  if (ownerUserId) {
    query = query.eq('user_id', ownerUserId);
  }

  const { error } = await query;
  if (error) throw error;
  return statusLabel;
}

export async function adminDeleteOrder(
  orderNumber: string,
  ownerUserId: string | undefined
): Promise<void> {
  let query = supabase.from('orders').delete().eq('order_number', orderNumber);
  if (ownerUserId) {
    query = query.eq('user_id', ownerUserId);
  }
  const { error } = await query;
  if (error) throw error;
}

// ---------- MERCHANT ONBOARDING REQUESTS ----------

export type MerchantRequestStatus = 'pending' | 'reviewing' | 'approved' | 'declined';

export const MERCHANT_STATUS_LABELS: Record<MerchantRequestStatus, string> = {
  pending: 'Pending',
  reviewing: 'Reviewing',
  approved: 'Approved',
  declined: 'Declined',
};

export interface MerchantRequest {
  id: string;
  userId: string | null;
  businessName: string;
  category: string;
  phone: string;
  status: MerchantRequestStatus;
  adminNotes: string;
  createdAt: string;
}

function isValidMerchantStatus(value: unknown): value is MerchantRequestStatus {
  return (
    value === 'pending' ||
    value === 'reviewing' ||
    value === 'approved' ||
    value === 'declined'
  );
}

export async function submitMerchantRequest(input: {
  businessName: string;
  category: string;
  phone: string;
  userId?: string | null;
}): Promise<void> {
  const businessName = input.businessName.trim();
  const category = input.category.trim();
  const phone = input.phone.trim();

  if (businessName.length < 2 || businessName.length > 120) {
    throw new Error('Please enter a valid business name (2–120 characters).');
  }
  if (category.length < 2 || category.length > 80) {
    throw new Error('Please select a product category.');
  }
  const phoneDigits = phone.replace(/\D/g, '');
  if (phoneDigits.length < 9 || phone.length > 30) {
    throw new Error('Please enter a valid WhatsApp phone number.');
  }

  const { error } = await supabase.from('merchant_requests').insert({
    user_id: input.userId ?? null,
    business_name: businessName,
    category,
    phone,
    status: 'pending',
    admin_notes: '',
  });

  if (error) throw error;
}

export async function loadMerchantRequests(): Promise<MerchantRequest[]> {
  const { data, error } = await supabase
    .from('merchant_requests')
    .select('id, user_id, business_name, category, phone, status, admin_notes, created_at')
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id ?? null,
    businessName: row.business_name,
    category: row.category,
    phone: row.phone,
    status: isValidMerchantStatus(row.status) ? row.status : 'pending',
    adminNotes: typeof row.admin_notes === 'string' ? row.admin_notes : '',
    createdAt: formatOrderDate(row.created_at),
  }));
}

export async function adminUpdateMerchantRequest(
  id: string,
  updates: { status?: MerchantRequestStatus; adminNotes?: string }
): Promise<void> {
  const payload: Record<string, unknown> = {};
  if (updates.status !== undefined) {
    payload.status = updates.status;
  }
  if (updates.adminNotes !== undefined) {
    payload.admin_notes = updates.adminNotes.trim().slice(0, 500);
  }
  const { error } = await supabase
    .from('merchant_requests')
    .update(payload)
    .eq('id', id);

  if (error) throw error;
}

export async function adminDeleteMerchantRequest(id: string): Promise<void> {
  const { error } = await supabase
    .from('merchant_requests')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

