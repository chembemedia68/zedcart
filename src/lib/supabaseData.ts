import { supabase } from '../supabaseClient.js';
import type {
  CartItem,
  CustomerProfile,
  OrderRecord,
  PaymentMethod,
  ShippingZoneId,
} from '../types/marketplace';

function isValidZone(value: unknown): value is ShippingZoneId {
  return value === 'lusaka' || value === 'copperbelt' || value === 'provinces';
}

function isValidPayment(value: unknown): value is PaymentMethod {
  return value === 'mtn_momo' || value === 'airtel_money' || value === 'cod';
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

function isMissingAvatarColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === '42703' ||
    error.code === 'PGRST204' ||
    Boolean(error.message?.toLowerCase().includes('avatar_path'))
  );
}

// ---------- PROFILES ----------

export async function loadProfile(userId: string): Promise<CustomerProfile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('full_name, phone, shipping_zone, address, preferred_payment, avatar_path')
    .eq('id', userId)
    .maybeSingle();

  if (isMissingAvatarColumnError(error)) {
    const fallback = await supabase
      .from('profiles')
      .select('full_name, phone, shipping_zone, address, preferred_payment')
      .eq('id', userId)
      .maybeSingle();

    if (fallback.error) throw fallback.error;
    if (!fallback.data) return null;

    return {
      fullName: fallback.data.full_name ?? '',
      phone: fallback.data.phone?.trim() ? fallback.data.phone : '+260 ',
      zone: isValidZone(fallback.data.shipping_zone) ? fallback.data.shipping_zone : 'lusaka',
      address: fallback.data.address ?? '',
      preferredPayment: isValidPayment(fallback.data.preferred_payment)
        ? fallback.data.preferred_payment
        : 'mtn_momo',
      avatarPath: null,
    };
  }

  if (error) throw error;
  if (!data) return null;

  return {
    fullName: data.full_name ?? '',
    phone: data.phone?.trim() ? data.phone : '+260 ',
    zone: isValidZone(data.shipping_zone) ? data.shipping_zone : 'lusaka',
    address: data.address ?? '',
    preferredPayment: isValidPayment(data.preferred_payment)
      ? data.preferred_payment
      : 'mtn_momo',
    avatarPath: typeof data.avatar_path === 'string' ? data.avatar_path : null,
  };
}

export async function upsertProfile(
  userId: string,
  profile: CustomerProfile
): Promise<CustomerProfile> {
  const basePayload = {
    id: userId,
    full_name: profile.fullName.trim(),
    phone: profile.phone.trim() || '+260 ',
    shipping_zone: profile.zone,
    address: profile.address.trim(),
    preferred_payment: profile.preferredPayment,
  };

  const payloadWithAvatar =
    profile.avatarPath !== undefined
      ? { ...basePayload, avatar_path: profile.avatarPath }
      : basePayload;

  const { data, error } = await supabase
    .from('profiles')
    .upsert(payloadWithAvatar, { onConflict: 'id' })
    .select('full_name, phone, shipping_zone, address, preferred_payment, avatar_path')
    .single();

  if (isMissingAvatarColumnError(error)) {
    const fallback = await supabase
      .from('profiles')
      .upsert(basePayload, { onConflict: 'id' })
      .select('full_name, phone, shipping_zone, address, preferred_payment')
      .single();

    if (fallback.error) throw fallback.error;

    return {
      fullName: fallback.data.full_name,
      phone: fallback.data.phone,
      zone: isValidZone(fallback.data.shipping_zone) ? fallback.data.shipping_zone : 'lusaka',
      address: fallback.data.address,
      preferredPayment: isValidPayment(fallback.data.preferred_payment)
        ? fallback.data.preferred_payment
        : 'mtn_momo',
      avatarPath: profile.avatarPath ?? null,
    };
  }

  if (error) throw error;

  return {
    fullName: data.full_name,
    phone: data.phone,
    zone: isValidZone(data.shipping_zone) ? data.shipping_zone : 'lusaka',
    address: data.address,
    preferredPayment: isValidPayment(data.preferred_payment)
      ? data.preferred_payment
      : 'mtn_momo',
    avatarPath: typeof data.avatar_path === 'string' ? data.avatar_path : null,
  };
}

export async function updateProfileAvatarPath(
  userId: string,
  avatarPath: string | null
): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .upsert({ id: userId, avatar_path: avatarPath }, { onConflict: 'id' });

  if (error) throw error;
}

// ---------- CART ITEMS ----------

export async function loadCartItems(userId: string): Promise<CartItem[]> {
  const { data, error } = await supabase
    .from('cart_items')
    .select('product_id, variant_label, quantity, unit_price')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    productId: row.product_id,
    variantLabel: row.variant_label,
    quantity: Number(row.quantity),
    unitPrice: Number(row.unit_price),
  }));
}

export async function saveCartItem(userId: string, item: CartItem): Promise<void> {
  const { error } = await supabase.from('cart_items').upsert(
    {
      user_id: userId,
      product_id: item.productId,
      variant_label: item.variantLabel,
      quantity: Math.max(1, Math.min(99, Math.round(item.quantity))),
      unit_price: Math.max(0, Number(item.unitPrice)),
    },
    { onConflict: 'user_id,product_id,variant_label' }
  );

  if (error) throw error;
}

export async function updateCartItemQuantity(
  userId: string,
  productId: string,
  variantLabel: string,
  quantity: number
): Promise<void> {
  if (quantity <= 0) {
    await deleteCartItem(userId, productId, variantLabel);
    return;
  }

  const { error } = await supabase
    .from('cart_items')
    .update({ quantity: Math.min(99, Math.round(quantity)) })
    .eq('user_id', userId)
    .eq('product_id', productId)
    .eq('variant_label', variantLabel);

  if (error) throw error;
}

export async function deleteCartItem(
  userId: string,
  productId: string,
  variantLabel: string
): Promise<void> {
  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('user_id', userId)
    .eq('product_id', productId)
    .eq('variant_label', variantLabel);

  if (error) throw error;
}

export async function clearCartItems(userId: string): Promise<void> {
  const { error } = await supabase.from('cart_items').delete().eq('user_id', userId);
  if (error) throw error;
}

// ---------- WISHLIST ITEMS ----------

export async function loadWishlistIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('wishlist_items')
    .select('product_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map((row) => row.product_id);
}

export async function addWishlistItem(userId: string, productId: string): Promise<void> {
  const { error } = await supabase
    .from('wishlist_items')
    .upsert({ user_id: userId, product_id: productId }, { onConflict: 'user_id,product_id' });

  if (error) throw error;
}

export async function deleteWishlistItem(userId: string, productId: string): Promise<void> {
  const { error } = await supabase
    .from('wishlist_items')
    .delete()
    .eq('user_id', userId)
    .eq('product_id', productId);

  if (error) throw error;
}

// ---------- COMPARE ITEMS ----------

export async function loadCompareIds(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('compare_items')
    .select('product_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data ?? []).map((row) => row.product_id);
}

export async function addCompareItem(userId: string, productId: string): Promise<void> {
  const { error } = await supabase
    .from('compare_items')
    .upsert({ user_id: userId, product_id: productId }, { onConflict: 'user_id,product_id' });

  if (error) throw error;
}

export async function deleteCompareItem(userId: string, productId: string): Promise<void> {
  const { error } = await supabase
    .from('compare_items')
    .delete()
    .eq('user_id', userId)
    .eq('product_id', productId);

  if (error) throw error;
}

export async function clearCompareItems(userId: string): Promise<void> {
  const { error } = await supabase.from('compare_items').delete().eq('user_id', userId);
  if (error) throw error;
}

// ---------- ORDERS ----------

export async function loadOrders(userId: string): Promise<OrderRecord[]> {
  const { data, error } = await supabase
    .from('orders')
    .select(
      'order_number, created_at, status_step, status_label, items, subtotal, discount, shipping_fee, total, zone_label, payment_method, customer_name, phone, address'
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  return (data ?? []).map((row) => ({
    id: row.order_number,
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

export async function createOrder(userId: string, order: OrderRecord): Promise<OrderRecord> {
  const { data, error } = await supabase
    .from('orders')
    .insert({
      user_id: userId,
      order_number: order.id,
      status_step: order.statusStep,
      status_label: order.statusLabel,
      items: order.items,
      subtotal: Math.max(0, Number(order.subtotal)),
      discount: Math.max(0, Number(order.discount)),
      shipping_fee: Math.max(0, Number(order.shippingFee)),
      total: Math.max(0, Number(order.total)),
      zone_label: order.zoneLabel,
      payment_method: order.paymentMethod,
      customer_name: order.customerName.trim(),
      phone: order.phone.trim(),
      address: order.address.trim(),
    })
    .select(
      'order_number, created_at, status_step, status_label, items, subtotal, discount, shipping_fee, total, zone_label, payment_method, customer_name, phone, address'
    )
    .single();

  if (error) throw error;

  return {
    id: data.order_number,
    createdAt: formatOrderDate(data.created_at),
    statusStep: Number(data.status_step),
    statusLabel: data.status_label,
    items: Array.isArray(data.items) ? data.items : [],
    subtotal: Number(data.subtotal),
    discount: Number(data.discount),
    shippingFee: Number(data.shipping_fee),
    total: Number(data.total),
    zoneLabel: data.zone_label,
    paymentMethod: isValidPayment(data.payment_method) ? data.payment_method : 'mtn_momo',
    customerName: data.customer_name,
    phone: data.phone,
    address: data.address,
  };
}

export async function updateOrder(
  userId: string,
  orderNumber: string,
  updates: Partial<Pick<OrderRecord, 'statusStep' | 'statusLabel' | 'phone' | 'address'>>
): Promise<void> {
  const payload: Record<string, string | number> = {};
  if (updates.statusStep !== undefined) payload.status_step = updates.statusStep;
  if (updates.statusLabel !== undefined) payload.status_label = updates.statusLabel;
  if (updates.phone !== undefined) payload.phone = updates.phone.trim();
  if (updates.address !== undefined) payload.address = updates.address.trim();

  if (Object.keys(payload).length === 0) return;

  const { error } = await supabase
    .from('orders')
    .update(payload)
    .eq('user_id', userId)
    .eq('order_number', orderNumber);

  if (error) throw error;
}

export async function deleteOrder(userId: string, orderNumber: string): Promise<void> {
  const { error } = await supabase
    .from('orders')
    .delete()
    .eq('user_id', userId)
    .eq('order_number', orderNumber);

  if (error) throw error;
}

// ---------- COUNTS ----------

export interface UserItemCounts {
  ordersCount: number | null;
  savedCount: number | null;
}

export async function loadUserCounts(userId: string): Promise<UserItemCounts> {
  const [ordersRes, wishlistRes] = await Promise.all([
    supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId),
    supabase
      .from('wishlist_items')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId),
  ]);

  return {
    ordersCount: ordersRes.error ? null : (ordersRes.count ?? 0),
    savedCount: wishlistRes.error ? null : (wishlistRes.count ?? 0),
  };
}
