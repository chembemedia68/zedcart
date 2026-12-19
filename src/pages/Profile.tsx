import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Heart,
  Loader2,
  LogOut,
  MapPin,
  Package,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { SHIPPING_ZONES, formatZmw } from '../data/catalog';
import { loadUserCounts, updateProfileAvatarPath, upsertProfile } from '../lib/supabaseData';
import {
  PROFILE_AVATAR_ACCEPT,
  PROFILE_AVATAR_FEATURE,
  deleteAppFile,
  getSignedFileUrl,
  uploadAppFile,
} from '../lib/supabaseStorage';
import { supabase } from '../supabaseClient.js';
import type {
  CustomerProfile,
  OrderRecord,
  PaymentMethod,
  Product,
  ShippingZoneId,
} from '../types/marketplace';
import { ProductArtwork } from '../components/ProductArtwork';

interface ProfilePageProps {
  user: {
    id: string;
    email: string;
    createdAt?: string;
    emailConfirmed?: boolean;
  } | null;
  profile: CustomerProfile;
  orders: OrderRecord[];
  wishlistProducts: Product[];
  onProfileSaved: (nextProfile: CustomerProfile) => void;
  onNavigate: (path: '/' | '/login' | '/signup' | '/profile') => void;
  onSignOut: () => void;
  onTrackOrder: (orderId: string) => void;
  onAddToCart: (product: Product) => void;
  onRemoveWishlist: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
}

type ProfileTab = 'details' | 'orders' | 'saved';

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.split('@')[0] || 'ZC';
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatMemberSince(iso?: string): string {
  if (!iso) return 'Active member';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Active member';
  return `Member since ${date.toLocaleDateString('en-ZM', {
    month: 'short',
    year: 'numeric',
  })}`;
}

export function Profile({
  user,
  profile,
  orders,
  wishlistProducts,
  onProfileSaved,
  onNavigate,
  onSignOut,
  onTrackOrder,
  onAddToCart,
  onRemoveWishlist,
  onOpenProduct,
}: ProfilePageProps) {
  const [activeTab, setActiveTab] = useState<ProfileTab>('details');
  const [fullName, setFullName] = useState(profile.fullName);
  const [phone, setPhone] = useState(profile.phone || '+260 ');
  const [zone, setZone] = useState<ShippingZoneId>(profile.zone);
  const [address, setAddress] = useState(profile.address);
  const [preferredPayment, setPreferredPayment] = useState<PaymentMethod>(
    profile.preferredPayment
  );
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [avatarMessage, setAvatarMessage] = useState('');
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);

  const [checkingSession, setCheckingSession] = useState(true);
  const [dbOrdersCount, setDbOrdersCount] = useState<number | null>(null);
  const [dbSavedCount, setDbSavedCount] = useState<number | null>(null);

  useEffect(() => {
    setFullName(profile.fullName);
    setPhone(profile.phone || '+260 ');
    setZone(profile.zone);
    setAddress(profile.address);
    setPreferredPayment(profile.preferredPayment);
  }, [profile]);

  // Load a temporary signed URL whenever the user's private avatar_path changes
  useEffect(() => {
    let active = true;
    const avatarPath = profile.avatarPath;

    if (!user?.id || !avatarPath) {
      setAvatarUrl(null);
      setAvatarLoadFailed(false);
      return;
    }

    setAvatarLoadFailed(false);
    getSignedFileUrl(avatarPath, user.id)
      .then((signedUrl) => {
        if (active) setAvatarUrl(signedUrl);
      })
      .catch(() => {
        if (active) {
          setAvatarUrl(null);
          setAvatarLoadFailed(true);
        }
      });

    return () => {
      active = false;
    };
  }, [profile.avatarPath, user?.id]);

  // Keep counts synced with local additions/deletions inside the app
  useEffect(() => {
    setDbOrdersCount(orders.length);
  }, [orders.length]);

  useEffect(() => {
    setDbSavedCount(wishlistProducts.length);
  }, [wishlistProducts.length]);

  // Fetch exact counts for the authenticated user via getUser() and subscribe to changes
  useEffect(() => {
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    const refreshCounts = async (userId: string) => {
      try {
        const counts = await loadUserCounts(userId);
        if (!active) return;
        if (counts.ordersCount !== null) setDbOrdersCount(counts.ordersCount);
        if (counts.savedCount !== null) setDbSavedCount(counts.savedCount);
      } catch {
        // Keep existing state counts if the database tables are unavailable
      }
    };

    supabase.auth.getUser().then(({ data, error }) => {
      if (!active || error || !data.user) return;
      const userId = data.user.id;
      void refreshCounts(userId);

      channel = supabase
        .channel(`profile-counts-${userId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'orders',
            filter: `user_id=eq.${userId}`,
          },
          () => {
            void refreshCounts(userId);
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'wishlist_items',
            filter: `user_id=eq.${userId}`,
          },
          () => {
            void refreshCounts(userId);
          }
        )
        .subscribe();
    });

    return () => {
      active = false;
      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (!data.session) {
        onNavigate('/login');
        return;
      }
      setCheckingSession(false);
    });
    return () => {
      active = false;
    };
  }, [onNavigate]);

  if (checkingSession || !user) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center px-4">
        <div className="inline-flex items-center gap-2.5 text-sm font-medium text-on-surface-variant">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>Checking your session...</span>
        </div>
      </div>
    );
  }

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;

    setAvatarError('');
    setAvatarMessage('');
    setAvatarBusy(true);

    const previousPath = profile.avatarPath ?? null;
    let uploadedPath: string | null = null;

    try {
      uploadedPath = await uploadAppFile(file, {
        userId: user.id,
        featureName: PROFILE_AVATAR_FEATURE,
        itemId: user.id,
        imagesOnly: true,
      });

      await updateProfileAvatarPath(user.id, uploadedPath);
      const signedUrl = await getSignedFileUrl(uploadedPath, user.id);

      setAvatarUrl(signedUrl);
      setAvatarLoadFailed(false);
      onProfileSaved({ ...profile, avatarPath: uploadedPath });
      setAvatarMessage('Profile photo updated.');

      if (previousPath && previousPath !== uploadedPath) {
        void deleteAppFile(previousPath, user.id).catch(() => {
          // Old file cleanup failed silently without disrupting the new photo
        });
      }
    } catch (err) {
      if (uploadedPath) {
        void deleteAppFile(uploadedPath, user.id).catch(() => {});
      }
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Could not upload profile photo. Please try again.';
      setAvatarError(message);
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user || !profile.avatarPath) return;

    setAvatarError('');
    setAvatarMessage('');
    setAvatarBusy(true);

    const currentPath = profile.avatarPath;

    try {
      await deleteAppFile(currentPath, user.id);
      await updateProfileAvatarPath(user.id, null);
      setAvatarUrl(null);
      setAvatarLoadFailed(false);
      onProfileSaved({ ...profile, avatarPath: null });
      setAvatarMessage('Profile photo removed.');
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Could not remove profile photo. Please try again.';
      setAvatarError(message);
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError('');
    setSaveMessage('');

    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();
    const trimmedAddress = address.trim();

    if (trimmedName.length > 80) {
      setSaveError('Please enter a shorter display name.');
      return;
    }
    if (trimmedPhone && trimmedPhone !== '+260' && trimmedPhone.replace(/\D/g, '').length < 9) {
      setSaveError('Please enter a valid Zambian phone number.');
      return;
    }

    const effectivePayment =
      preferredPayment === 'cod' && zone !== 'lusaka'
        ? 'mtn_momo'
        : preferredPayment;

    setSaving(true);
    try {
      const savedProfile = await upsertProfile(user.id, {
        fullName: trimmedName,
        phone: trimmedPhone,
        zone,
        address: trimmedAddress,
        preferredPayment: effectivePayment,
        avatarPath: profile.avatarPath ?? null,
      });

      onProfileSaved(savedProfile);
      setPreferredPayment(savedProfile.preferredPayment);
      setSaveMessage('Profile saved to your account.');
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Unable to save your profile right now. Please try again.';
      setSaveError(message);
    } finally {
      setSaving(false);
    }
  };

  const initials = getInitials(fullName || profile.fullName, user.email);

  return (
    <div className="min-h-screen bg-surface pb-20">
      {/* Slim Top Navigation */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-outline-variant/50">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-on-surface-variant hover:text-primary transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Storefront</span>
            </button>
            <span className="text-outline-variant" aria-hidden="true">/</span>
            <span className="font-display text-sm sm:text-base font-bold text-primary truncate">
              My Profile
            </span>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-outline-variant/80 text-xs sm:text-sm font-semibold text-on-surface hover:bg-surface-low transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <main className="max-w-[1120px] mx-auto px-4 sm:px-8 pt-8 sm:pt-12 space-y-8">
        {/* Profile Summary Card */}
        <section className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5 min-w-0">
            <div className="relative shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary text-white font-display text-2xl sm:text-3xl font-bold flex items-center justify-center overflow-hidden">
                {avatarUrl && !avatarLoadFailed ? (
                  <img
                    src={avatarUrl}
                    alt={`${profile.fullName || user.email.split('@')[0]} profile photo`}
                    onError={() => setAvatarLoadFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept={PROFILE_AVATAR_ACCEPT}
                onChange={handleAvatarChange}
                className="sr-only"
                aria-label="Choose profile photo"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={avatarBusy}
                aria-label={profile.avatarPath ? 'Change profile photo' : 'Upload profile photo'}
                title={profile.avatarPath ? 'Change profile photo' : 'Upload profile photo'}
                className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-xl bg-surface-lowest border border-outline-variant/80 text-on-surface hover:text-primary hover:border-primary shadow-sm flex items-center justify-center transition-colors disabled:opacity-60 cursor-pointer"
              >
                {avatarBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-background truncate">
                {profile.fullName || user.email.split('@')[0]}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-on-surface-variant mt-1">
                <span className="truncate">{user.email}</span>
                <span aria-hidden="true">·</span>
                <span>{formatMemberSince(user.createdAt)}</span>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-semibold ${
                    user.emailConfirmed ? 'text-secondary' : 'text-tertiary'
                  }`}
                >
                  {user.emailConfirmed ? 'Verified email' : 'Verification pending'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={avatarBusy}
                  className="font-semibold text-primary hover:underline disabled:opacity-60 cursor-pointer"
                >
                  {profile.avatarPath ? 'Change photo' : 'Upload photo'}
                </button>
                {profile.avatarPath && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    disabled={avatarBusy}
                    className="font-semibold text-outline hover:text-momo-airtel disabled:opacity-60 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
                {avatarBusy && (
                  <span className="text-on-surface-variant">Updating photo...</span>
                )}
                {avatarMessage && !avatarBusy && (
                  <span className="text-secondary font-medium">{avatarMessage}</span>
                )}
              </div>
              {avatarError && (
                <p role="alert" className="text-xs font-medium text-momo-airtel mt-1.5">
                  {avatarError}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-6 pt-4 sm:pt-0 border-t sm:border-t-0 border-outline-variant/40 text-center shrink-0 tabular-nums">
            <div>
              <p className="font-display text-2xl font-bold text-on-background">
                {dbOrdersCount ?? orders.length}
              </p>
              <p className="text-xs text-outline">Orders</p>
            </div>
            <div className="w-px h-8 bg-outline-variant/50" aria-hidden="true" />
            <div>
              <p className="font-display text-2xl font-bold text-on-background">
                {dbSavedCount ?? wishlistProducts.length}
              </p>
              <p className="text-xs text-outline">Saved</p>
            </div>
          </div>
        </section>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Profile sections"
          className="flex flex-wrap items-center gap-1.5 p-1 bg-surface-container rounded-xl self-start w-fit"
        >
          {[
            { id: 'details' as ProfileTab, label: 'Personal Details', icon: MapPin },
            { id: 'orders' as ProfileTab, label: `Orders (${dbOrdersCount ?? orders.length})`, icon: Package },
            { id: 'saved' as ProfileTab, label: `Saved (${dbSavedCount ?? wishlistProducts.length})`, icon: Heart },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-surface-lowest text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Personal Details & Delivery Defaults */}
        {activeTab === 'details' && (
          <section className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="font-display text-xl font-bold text-on-background mb-1">
                Personal Details &amp; Delivery Defaults
              </h2>
              <p className="text-sm text-on-surface-variant">
                Saved directly to your ZedCart account and pre-filled automatically at checkout.
              </p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-6 max-w-2xl" noValidate>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="prof-name"
                    className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Mwansa Mulenga"
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl text-on-surface focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label
                    htmlFor="prof-phone"
                    className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                  >
                    Phone Number (MoMo / Courier SMS)
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+260 97 123 4567"
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl text-on-surface focus:outline-none focus:border-primary tabular-nums"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="prof-zone"
                    className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                  >
                    Default Delivery Region
                  </label>
                  <select
                    id="prof-zone"
                    value={zone}
                    onChange={(e) => setZone(e.target.value as ShippingZoneId)}
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                  >
                    {SHIPPING_ZONES.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="prof-payment"
                    className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                  >
                    Preferred Payment Method
                  </label>
                  <select
                    id="prof-payment"
                    value={preferredPayment}
                    onChange={(e) => setPreferredPayment(e.target.value as PaymentMethod)}
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl text-on-surface focus:outline-none focus:border-primary cursor-pointer"
                  >
                    <option value="mtn_momo">MTN MoMo</option>
                    <option value="airtel_money">Airtel Money</option>
                    <option value="cod" disabled={zone !== 'lusaka'}>
                      Cash on Delivery (Lusaka only)
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="prof-address"
                  className="block text-xs font-semibold text-on-surface-variant mb-1.5"
                >
                  Default Delivery Address &amp; Landmark
                </label>
                <textarea
                  id="prof-address"
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Plot number, street, area, or nearby landmark..."
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl text-on-surface focus:outline-none focus:border-primary resize-none"
                />
              </div>

              {saveError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-momo-airtel bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5"
                >
                  {saveError}
                </p>
              )}

              {saveMessage && (
                <p
                  role="status"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-on-secondary-container bg-secondary-container/60 rounded-xl px-3.5 py-2.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{saveMessage}</span>
                </p>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Tab 2: Order History */}
        {activeTab === 'orders' && (
          <section className="space-y-4">
            {orders.length === 0 ? (
              <div className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-10 text-center">
                <p className="font-display text-lg font-semibold text-on-background mb-1.5">
                  No orders yet
                </p>
                <p className="text-sm text-on-surface-variant mb-5">
                  Your confirmed ZedCart orders will appear here for easy tracking.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container cursor-pointer"
                >
                  Browse Store
                </button>
              </div>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-sm">
                      <span className="font-display font-bold text-on-background tabular-nums">
                        {order.id}
                      </span>
                      <span className="text-outline" aria-hidden="true">·</span>
                      <span className="font-semibold text-secondary">
                        {order.statusLabel}
                      </span>
                      <span className="text-outline" aria-hidden="true">·</span>
                      <span className="text-xs text-outline">{order.createdAt}</span>
                    </div>
                    <p className="text-xs text-on-surface-variant">
                      {order.items
                        .map((item) => `${item.quantity}× ${item.name}`)
                        .join(', ')}
                    </p>
                    <p className="text-xs text-outline">
                      {order.zoneLabel} ·{' '}
                      {order.paymentMethod === 'mtn_momo'
                        ? 'MTN MoMo'
                        : order.paymentMethod === 'airtel_money'
                          ? 'Airtel Money'
                          : 'Cash on Delivery'}
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <span className="font-display text-lg font-bold text-primary tabular-nums">
                      {formatZmw(order.total)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onTrackOrder(order.id)}
                      className="px-4 py-2 rounded-xl border border-primary text-primary text-xs font-semibold hover:bg-primary hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Track Order
                    </button>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* Tab 3: Saved Wishlist Items */}
        {activeTab === 'saved' && (
          <section>
            {wishlistProducts.length === 0 ? (
              <div className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-10 text-center">
                <p className="font-display text-lg font-semibold text-on-background mb-1.5">
                  No saved items yet
                </p>
                <p className="text-sm text-on-surface-variant mb-5">
                  Tap the heart icon on any product to keep it here for later.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container cursor-pointer"
                >
                  Explore Products
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {wishlistProducts.map((product) => (
                  <article
                    key={product.id}
                    className="bg-surface-lowest border border-outline-variant/50 rounded-3xl overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('/');
                        onOpenProduct(product);
                      }}
                      className="aspect-[4/3] w-full bg-surface-low overflow-hidden cursor-pointer"
                    >
                      <ProductArtwork product={product} />
                    </button>
                    <div className="p-5 flex-1 flex flex-col">
                      <p className="text-xs font-semibold text-outline mb-0.5">
                        {product.brand}
                      </p>
                      <h3 className="font-display text-base font-bold text-on-background mb-2">
                        {product.name}
                      </h3>
                      <p className="font-display text-xl font-bold text-primary tabular-nums mb-4 mt-auto">
                        {formatZmw(product.price)}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onAddToCart(product)}
                          className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>Add to Cart</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveWishlist(product.id)}
                          aria-label={`Remove ${product.name} from saved`}
                          className="w-10 h-10 rounded-xl border border-outline-variant/70 text-outline hover:text-momo-airtel hover:bg-red-50 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
