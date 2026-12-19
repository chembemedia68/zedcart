import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { SHIPPING_ZONES, formatZmw } from '../data/catalog';
import type {
  CartItem,
  CustomerProfile,
  OrderRecord,
  PaymentMethod,
  Product,
  ShippingZoneId,
} from '../types/marketplace';
import { ProductArtwork } from './ProductArtwork';

interface CartDrawerProps {
  isOpen: boolean;
  items: CartItem[];
  products: Product[];
  selectedZone: ShippingZoneId;
  promoCode: string;
  customerProfile?: CustomerProfile;
  promoConfig?: { code: string; discount: number; minOrder: number };
  onClose: () => void;
  onUpdateQty: (productId: string, variantLabel: string, delta: number) => void;
  onRemoveItem: (productId: string, variantLabel: string) => void;
  onZoneChange: (zone: ShippingZoneId) => void;
  onPromoChange: (code: string) => void;
  onPlaceOrder: (order: OrderRecord) => void;
  onTrackOrder: (orderId: string) => void;
}

export function CartDrawer({
  isOpen,
  items,
  products,
  selectedZone,
  promoCode,
  customerProfile,
  promoConfig = { code: 'ZED100', discount: 100, minOrder: 300 },
  onClose,
  onUpdateQty,
  onRemoveItem,
  onZoneChange,
  onPromoChange,
  onPlaceOrder,
  onTrackOrder,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoMessage, setPromoMessage] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    customerProfile?.preferredPayment ?? 'mtn_momo'
  );
  const [customerName, setCustomerName] = useState(customerProfile?.fullName ?? '');
  const [phone, setPhone] = useState(customerProfile?.phone || '+260 ');
  const [address, setAddress] = useState(customerProfile?.address ?? '');
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    setPromoInput(promoCode);
  }, [promoCode]);

  useEffect(() => {
    if (!customerProfile) return;
    setCustomerName((prev) => prev || customerProfile.fullName);
    setPhone((prev) => (prev === '+260 ' || !prev.trim() ? customerProfile.phone || '+260 ' : prev));
    setAddress((prev) => prev || customerProfile.address);
    if (customerProfile.preferredPayment === 'cod' && selectedZone !== 'lusaka') {
      setPaymentMethod('mtn_momo');
    } else {
      setPaymentMethod(customerProfile.preferredPayment);
    }
  }, [customerProfile, selectedZone]);

  if (!isOpen) return null;

  const zone =
    SHIPPING_ZONES.find((z) => z.id === selectedZone) ?? SHIPPING_ZONES[0];

  const enriched = items
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      return { item, product };
    })
    .filter((entry): entry is { item: CartItem; product: Product } => entry !== null);

  const subtotal = enriched.reduce(
    (sum, entry) => sum + entry.item.unitPrice * entry.item.quantity,
    0
  );
  const activePromoCode = promoConfig.code.trim().toUpperCase() || 'ZED100';
  const discount =
    promoCode.trim().toUpperCase() === activePromoCode && subtotal >= promoConfig.minOrder
      ? promoConfig.discount
      : 0;
  const freeLusaka = selectedZone === 'lusaka' && subtotal >= 1000;
  const shippingFee = enriched.length === 0 ? 0 : freeLusaka ? 0 : zone.cost;
  const total = Math.max(0, subtotal - discount + shippingFee);
  const lusakaRemaining = Math.max(0, 1000 - subtotal);

  const handleClose = () => {
    setStep('cart');
    setFormError('');
    onClose();
  };

  const handleApplyPromo = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = promoInput.trim().toUpperCase();
    if (cleaned === activePromoCode) {
      onPromoChange(activePromoCode);
      setPromoMessage(
        `${formatZmw(promoConfig.discount)} discount applied (orders ${formatZmw(promoConfig.minOrder)}+).`
      );
    } else if (!cleaned) {
      onPromoChange('');
      setPromoMessage('');
    } else {
      setPromoMessage(`Invalid code. Try ${activePromoCode} for ${formatZmw(promoConfig.discount)} off.`);
    }
  };

  const handleConfirmOrder = (e: FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 9) {
      setFormError('Please enter a valid Zambian phone number.');
      return;
    }
    if (address.trim().length < 5) {
      setFormError('Please enter your delivery address or landmark.');
      return;
    }
    if (paymentMethod === 'cod' && selectedZone !== 'lusaka') {
      setFormError('Cash on Delivery is only available inside Lusaka.');
      return;
    }

    setFormError('');
    const orderId = `ZED-${Math.floor(1000 + Math.random() * 9000)}`;
    const newOrder: OrderRecord = {
      id: orderId,
      createdAt: 'Just now',
      statusStep: 0,
      statusLabel: 'Order Confirmed',
      items: enriched.map(({ item, product }) => ({
        name: product.name,
        variantLabel: item.variantLabel,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
      subtotal,
      discount,
      shippingFee,
      total,
      zoneLabel: zone.label,
      paymentMethod,
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
    };

    onPlaceOrder(newOrder);
    setConfirmedOrder(newOrder);
    setStep('confirmed');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <button
        type="button"
        aria-label="Close cart overlay"
        onClick={handleClose}
        className="absolute inset-0 bg-black/45 backdrop-blur-[1px] cursor-pointer"
      />

      <aside className="relative z-10 w-full max-w-md bg-surface-lowest h-full flex flex-col shadow-2xl animate-drawer-in">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-outline-variant/50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                aria-label="Back to cart"
                className="p-1.5 -ml-1.5 rounded-lg text-on-surface-variant hover:bg-surface-low cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-lg font-bold text-on-background">
              {step === 'cart'
                ? 'Your Cart'
                : step === 'checkout'
                  ? 'Checkout'
                  : 'Order Confirmed'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close cart"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-low cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Cart Contents */}
        {step === 'cart' && (
          <>
            {enriched.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <div className="w-16 h-16 rounded-2xl bg-surface-low flex items-center justify-center text-outline mb-4">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <h3 className="font-display text-lg font-semibold text-on-background mb-1.5">
                  Your cart is empty
                </h3>
                <p className="text-sm text-on-surface-variant mb-6 max-w-xs">
                  Add phones, solar lighting, kitchen appliances, or fashion items to get started.
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="bg-primary text-white px-6 py-2.5 rounded-xl text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
                >
                  Browse Products
                </button>
              </div>
            ) : (
              <>
                {/* Lusaka free delivery bar */}
                {selectedZone === 'lusaka' && (
                  <div className="px-6 py-3 bg-surface-low border-b border-outline-variant/40 text-xs">
                    <div className="flex items-center gap-2 text-on-surface mb-1.5 font-medium">
                      <Truck className="w-4 h-4 text-secondary shrink-0" />
                      {freeLusaka ? (
                        <span className="text-secondary font-semibold">
                          Unlocked free Lusaka same-day delivery!
                        </span>
                      ) : (
                        <span>
                          Add{' '}
                          <strong className="tabular-nums">
                            {formatZmw(lusakaRemaining)}
                          </strong>{' '}
                          more for free Lusaka delivery
                        </span>
                      )}
                    </div>
                    <div className="h-1.5 w-full bg-surface-variant rounded-full overflow-hidden">
                      <div
                        className="h-full bg-secondary transition-transform origin-left duration-300"
                        style={{
                          transform: `scaleX(${Math.min(1, subtotal / 1000)})`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                  {enriched.map(({ item, product }) => (
                    <div
                      key={`${item.productId}-${item.variantLabel}`}
                      className="flex gap-3.5 pb-4 border-b border-outline-variant/40"
                    >
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-surface-low shrink-0">
                        <ProductArtwork product={product} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-on-background truncate">
                            {product.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.productId, item.variantLabel)}
                            aria-label={`Remove ${product.name}`}
                            className="p-1 text-outline hover:text-momo-airtel cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-xs text-outline mb-2.5 truncate">
                          {item.variantLabel}
                        </p>
                        <div className="flex items-center justify-between">
                          <div className="inline-flex items-center border border-outline-variant/70 rounded-lg">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQty(item.productId, item.variantLabel, -1)
                              }
                              aria-label="Decrease quantity"
                              className="w-7 h-7 flex items-center justify-center text-on-surface hover:bg-surface-low rounded-l-lg cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQty(item.productId, item.variantLabel, 1)
                              }
                              aria-label="Increase quantity"
                              className="w-7 h-7 flex items-center justify-center text-on-surface hover:bg-surface-low rounded-r-lg cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-bold text-primary tabular-nums">
                            {formatZmw(item.unitPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Shipping zone picker */}
                  <div className="pt-1">
                    <label
                      htmlFor="cart-zone"
                      className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                    >
                      Delivery Region
                    </label>
                    <select
                      id="cart-zone"
                      value={selectedZone}
                      onChange={(e) => onZoneChange(e.target.value as ShippingZoneId)}
                      className="w-full px-3 py-2 text-sm bg-surface-low border border-outline-variant/60 rounded-xl focus:outline-none focus:border-primary"
                    >
                      {SHIPPING_ZONES.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.label} — {formatZmw(z.cost)}
                          {z.freeOver ? ' (Free > K1,000)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Promo Code */}
                  <form onSubmit={handleApplyPromo} className="pt-1">
                    <label
                      htmlFor="promo-code"
                      className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                    >
                      Promo Code (Try {activePromoCode})
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="promo-code"
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder={activePromoCode}
                        className="flex-1 px-3 py-2 text-sm bg-surface-low border border-outline-variant/60 rounded-xl uppercase focus:outline-none focus:border-primary"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold rounded-xl border border-primary text-primary hover:bg-primary hover:text-white transition-colors cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                    {promoMessage && (
                      <p className="text-xs text-on-surface-variant mt-1.5">
                        {promoMessage}
                      </p>
                    )}
                  </form>
                </div>

                {/* Subtotal & CTA */}
                <div className="px-6 py-5 border-t border-outline-variant/50 bg-surface-low space-y-2.5">
                  <div className="flex justify-between text-sm text-on-surface-variant tabular-nums">
                    <span>Subtotal</span>
                    <span>{formatZmw(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-sm text-secondary font-medium tabular-nums">
                      <span>Promo ({activePromoCode})</span>
                      <span>-{formatZmw(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm text-on-surface-variant tabular-nums">
                    <span>Delivery ({zone.eta})</span>
                    <span>{shippingFee === 0 ? 'Free' : formatZmw(shippingFee)}</span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-on-background pt-2 border-t border-outline-variant/40 tabular-nums">
                    <span>Total</span>
                    <span>{formatZmw(total)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="w-full mt-2 py-3 rounded-xl bg-tertiary text-white text-sm font-semibold hover:bg-tertiary-container transition-colors cursor-pointer"
                  >
                    Proceed to Checkout · {formatZmw(total)}
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {/* Step 2: Checkout Form */}
        {step === 'checkout' && (
          <form onSubmit={handleConfirmOrder} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              <div>
                <p className="text-xs font-semibold text-on-surface-variant mb-2.5">
                  Select Payment Method
                </p>
                <div className="space-y-2">
                  {[
                    {
                      id: 'mtn_momo' as PaymentMethod,
                      label: 'MTN MoMo',
                      desc: 'Approve prompt directly on your phone',
                    },
                    {
                      id: 'airtel_money' as PaymentMethod,
                      label: 'Airtel Money',
                      desc: 'Instant wallet confirmation',
                    },
                    {
                      id: 'cod' as PaymentMethod,
                      label: 'Cash on Delivery',
                      desc:
                        selectedZone === 'lusaka'
                          ? 'Pay our courier upon Lusaka delivery'
                          : 'Available for Lusaka addresses only',
                      disabled: selectedZone !== 'lusaka',
                    },
                  ].map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      disabled={option.disabled}
                      onClick={() => setPaymentMethod(option.id)}
                      className={`w-full p-3.5 rounded-xl border text-left transition-colors ${
                        option.disabled
                          ? 'opacity-45 cursor-not-allowed border-outline-variant/50'
                          : paymentMethod === option.id
                            ? 'border-primary bg-primary/5 cursor-pointer'
                            : 'border-outline-variant/70 hover:bg-surface-low cursor-pointer'
                      }`}
                    >
                      <span className="block text-sm font-semibold text-on-background">
                        {option.label}
                      </span>
                      <span className="block text-xs text-on-surface-variant">
                        {option.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label htmlFor="co-name" className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Full Name
                  </label>
                  <input
                    id="co-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Mutale Banda"
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label htmlFor="co-phone" className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Mobile Number (MoMo / Delivery SMS)
                  </label>
                  <input
                    id="co-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+260 97 123 4567"
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary tabular-nums"
                  />
                </div>

                <div>
                  <label htmlFor="co-address" className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Delivery Address &amp; Landmark
                  </label>
                  <textarea
                    id="co-address"
                    required
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street, area, plot number, or nearby landmark..."
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary resize-none"
                  />
                </div>
              </div>

              {formError && (
                <p className="text-xs font-medium text-momo-airtel bg-red-50 border border-red-200 rounded-xl p-3">
                  {formError}
                </p>
              )}
            </div>

            <div className="px-6 py-5 border-t border-outline-variant/50 bg-surface-low space-y-3">
              <div className="flex justify-between text-sm font-bold text-on-background tabular-nums">
                <span>Amount Due</span>
                <span>{formatZmw(total)}</span>
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
              >
                Place Order · {formatZmw(total)}
              </button>
              <p className="text-[11px] text-center text-outline">
                Demo checkout — no real money will be charged.
              </p>
            </div>
          </form>
        )}

        {/* Step 3: Confirmation Receipt */}
        {step === 'confirmed' && confirmedOrder && (
          <div className="flex-1 overflow-y-auto p-6 flex flex-col justify-between">
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-2xl bg-secondary-container text-on-secondary-container flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="font-display text-2xl font-bold text-on-background mb-1">
                Order #{confirmedOrder.id} Confirmed
              </h3>
              <p className="text-sm text-on-surface-variant mb-6">
                Thank you, {confirmedOrder.customerName}. We&apos;re preparing your shipment for {confirmedOrder.zoneLabel}.
              </p>

              <div className="bg-surface-low rounded-2xl p-5 text-left space-y-2.5 text-sm border border-outline-variant/40">
                <div className="flex justify-between tabular-nums">
                  <span className="text-outline">Items</span>
                  <span className="font-medium text-on-surface">
                    {confirmedOrder.items.reduce((s, i) => s + i.quantity, 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-outline">Payment</span>
                  <span className="font-medium text-on-surface">
                    {confirmedOrder.paymentMethod === 'mtn_momo'
                      ? 'MTN MoMo'
                      : confirmedOrder.paymentMethod === 'airtel_money'
                        ? 'Airtel Money'
                        : 'Cash on Delivery'}
                  </span>
                </div>
                <div className="flex justify-between tabular-nums pt-2 border-t border-outline-variant/40 font-bold text-on-background">
                  <span>Total</span>
                  <span>{formatZmw(confirmedOrder.total)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  const id = confirmedOrder.id;
                  handleClose();
                  onTrackOrder(id);
                }}
                className="w-full py-3 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container transition-colors cursor-pointer"
              >
                Track Order #{confirmedOrder.id}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="w-full py-3 rounded-xl border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-low transition-colors cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
