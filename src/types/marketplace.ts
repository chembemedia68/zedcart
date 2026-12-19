export type CategoryId =
  | 'all'
  | 'phones'
  | 'home'
  | 'fashion'
  | 'solar';

export type PaymentMethod = 'mtn_momo' | 'airtel_money' | 'cod';

export type ShippingZoneId = 'lusaka' | 'copperbelt' | 'provinces';

export interface ProductVariant {
  label: string;
  priceDelta?: number;
}

export interface Product {
  id: string;
  brand: string;
  name: string;
  category: Exclude<CategoryId, 'all'>;
  categoryLabel: string;
  price: number;
  originalPrice?: number;
  badgeText?: string;
  isHotDeal?: boolean;
  rating: number;
  reviewCount: number;
  inStock: boolean;
  warranty: string;
  description: string;
  highlights: string[];
  specs: Record<string, string>;
  variants: ProductVariant[];
  imageUrl?: string;
  artworkId?: 'laptop-stand' | 'kettle' | 'inverter';
  imagePosition?: string;
}

export interface CartItem {
  productId: string;
  variantLabel: string;
  quantity: number;
  unitPrice: number;
}

export interface ShippingZone {
  id: ShippingZoneId;
  label: string;
  subtitle: string;
  cost: number;
  freeOver?: number;
  eta: string;
}

export interface OrderRecord {
  id: string;
  createdAt: string;
  statusStep: number; // 0: Confirmed, 1: Packed, 2: Out for Delivery, 3: Delivered
  statusLabel: string;
  items: {
    name: string;
    variantLabel: string;
    quantity: number;
    unitPrice: number;
  }[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  zoneLabel: string;
  paymentMethod: PaymentMethod;
  customerName: string;
  phone: string;
  address: string;
}

export interface FeatureItem {
  id: number;
  title: string;
  description: string;
  group: 'payments' | 'delivery' | 'guarantees' | 'rewards';
  iconName: string;
}

export interface CustomerProfile {
  fullName: string;
  phone: string;
  zone: ShippingZoneId;
  address: string;
  preferredPayment: PaymentMethod;
  avatarPath?: string | null;
}

