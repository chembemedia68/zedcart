import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  BadgeDollarSign,
  Check,
  ImagePlus,
  Loader2,
  LogOut,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { AdminMerchantRequests } from '../components/AdminMerchantRequests';
import {
  AdminStorefrontEditor,
  STOREFRONT_ROW_ITEMS,
  type StorefrontSectionKey,
} from '../components/AdminStorefrontEditor';
import { ProductArtwork } from '../components/ProductArtwork';
import { formatZmw } from '../data/catalog';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  loadStorefrontSettings,
  type StorefrontSettings,
} from '../lib/storefrontSettings';
import {
  CATEGORY_LABELS,
  ORDER_STATUS_STEPS,
  adminDeleteOrder,
  adminUpdateOrderStatus,
  checkIsAdmin,
  createDbProduct,
  deleteDbProduct,
  loadAllOrders,
  loadDbProducts,
  loadMerchantRequests,
  makeProductSlug,
  updateDbProduct,
  type MerchantRequest,
} from '../lib/supabaseAdmin';
import {
  PROFILE_AVATAR_ACCEPT,
  deleteProductImage,
  uploadProductImage,
  type ProductImageBucket,
} from '../lib/supabaseStorage';
import { supabase } from '../supabaseClient.js';
import type { CategoryId, OrderRecord, Product } from '../types/marketplace';

interface AdminPageProps {
  catalogProducts: Product[];
  storefrontSettings?: StorefrontSettings;
  onStorefrontSettingsSaved?: (next: StorefrontSettings) => void;
  onProductsChanged: (dbProducts: Product[]) => void;
  onNavigate: (path: '/' | '/login' | '/signup' | '/profile' | '/admin' | '/admin/login') => void;
  onSignOut: () => void;
}

type AdminTab = 'products' | 'prices' | 'orders' | 'merchants' | 'storefront';

interface ProductFormState {
  editingId: string | null;
  slug: string;
  name: string;
  brand: string;
  category: Exclude<CategoryId, 'all'>;
  price: string;
  originalPrice: string;
  warranty: string;
  description: string;
  variantsText: string;
  inStock: boolean;
  isHotDeal: boolean;
  imagePath: string | null;
  imageBucket: ProductImageBucket | null;
  imagePreviewUrl: string | null;
}

const EMPTY_FORM: ProductFormState = {
  editingId: null,
  slug: '',
  name: '',
  brand: '',
  category: 'phones',
  price: '',
  originalPrice: '',
  warranty: '12-Month Local Warranty',
  description: '',
  variantsText: 'Standard',
  inStock: true,
  isHotDeal: false,
  imagePath: null,
  imageBucket: null,
  imagePreviewUrl: null,
};

function formatPaymentLabel(method: OrderRecord['paymentMethod']): string {
  if (method === 'mtn_momo') return 'MTN MoMo';
  if (method === 'airtel_money') return 'Airtel Money';
  return 'Cash on Delivery';
}

export function Admin({
  catalogProducts,
  storefrontSettings: storefrontSettingsProp,
  onStorefrontSettingsSaved,
  onProductsChanged,
  onNavigate,
  onSignOut,
}: AdminPageProps) {
  const [authState, setAuthState] = useState<'checking' | 'unauthorized' | 'ready'>('checking');
  const [adminUserId, setAdminUserId] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string>('');
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [storefrontSection, setStorefrontSection] = useState<StorefrontSectionKey>('categories');
  const [localStorefrontSettings, setLocalStorefrontSettings] = useState<StorefrontSettings>(
    storefrontSettingsProp ?? DEFAULT_STOREFRONT_SETTINGS
  );

  useEffect(() => {
    if (storefrontSettingsProp) {
      setLocalStorefrontSettings(storefrontSettingsProp);
    }
  }, [storefrontSettingsProp]);

  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [merchantRequests, setMerchantRequests] = useState<MerchantRequest[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');
  const [statusNotice, setStatusNotice] = useState('');

  // Product Form State
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [formSaving, setFormSaving] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [formError, setFormError] = useState('');
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Filters & Price Check inline edits
  const [productSearch, setProductSearch] = useState('');
  const [priceSearch, setPriceSearch] = useState('');
  const [priceCategory, setPriceCategory] = useState<CategoryId>('all');
  const [priceDealsOnly, setPriceDealsOnly] = useState(false);
  const [inlinePrices, setInlinePrices] = useState<
    Record<string, { price: string; originalPrice: string }>
  >({});
  const [savingPriceId, setSavingPriceId] = useState<string | null>(null);

  // Orders filters & actions
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | number>('all');
  const [updatingOrderKey, setUpdatingOrderKey] = useState<string | null>(null);
  const [confirmDeleteOrderKey, setConfirmDeleteOrderKey] = useState<string | null>(null);

  const showNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((curr) => (curr === msg ? '' : curr));
    }, 3000);
  }, []);

  const refreshAllData = useCallback(
    async (userId: string) => {
      setLoadingData(true);
      setDataError('');
      try {
        const [productsRes, ordersRes, settingsRes, merchantsRes] = await Promise.allSettled([
          loadDbProducts(userId),
          loadAllOrders(),
          loadStorefrontSettings(userId),
          loadMerchantRequests(),
        ]);

        const errs: string[] = [];
        if (productsRes.status === 'fulfilled') {
          setDbProducts(productsRes.value);
          onProductsChanged(productsRes.value);
        } else {
          errs.push('Run supabase/admin_setup.sql to enable the products table.');
        }

        if (ordersRes.status === 'fulfilled') {
          setOrders(ordersRes.value);
        } else {
          errs.push('Run supabase/admin_setup.sql to enable admin order tracking.');
        }

        if (settingsRes.status === 'fulfilled') {
          setLocalStorefrontSettings(settingsRes.value);
          onStorefrontSettingsSaved?.(settingsRes.value);
        }

        if (merchantsRes.status === 'fulfilled') {
          setMerchantRequests(merchantsRes.value);
        } else {
          errs.push('Run the latest supabase/admin_setup.sql to enable merchant onboarding requests.');
        }

        if (errs.length > 0) {
          setDataError(errs.join(' '));
        }
      } finally {
        setLoadingData(false);
      }
    },
    [onProductsChanged, onStorefrontSettingsSaved]
  );

  // Auth & Admin Role Check
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const user = data.session?.user;
      if (!user) {
        onNavigate('/admin/login');
        return;
      }

      setAdminUserId(user.id);
      setAdminEmail(user.email ?? '');

      const allowed = await checkIsAdmin(user.id);
      if (!active) return;

      if (!allowed) {
        setAuthState('unauthorized');
        return;
      }

      setAuthState('ready');
      void refreshAllData(user.id);
    });

    return () => {
      active = false;
    };
  }, [onNavigate, refreshAllData]);

  // Realtime sync for customer orders and merchant onboarding requests
  useEffect(() => {
    if (authState !== 'ready' || !adminUserId) return;

    const channel = supabase
      .channel('admin-orders-and-merchants-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          loadAllOrders()
            .then((nextOrders) => setOrders(nextOrders))
            .catch(() => {
              // Keep existing order list
            });
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'merchant_requests' },
        () => {
          loadMerchantRequests()
            .then((nextRequests) => setMerchantRequests(nextRequests))
            .catch(() => {
              // Keep existing request list
            });
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [authState, adminUserId]);

  const allProducts = useMemo(
    () => [...dbProducts, ...catalogProducts],
    [dbProducts, catalogProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return allProducts;
    return allProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q)
    );
  }, [allProducts, productSearch]);

  const filteredPriceProducts = useMemo(() => {
    const q = priceSearch.trim().toLowerCase();
    return allProducts.filter((p) => {
      const catOk = priceCategory === 'all' || p.category === priceCategory;
      const dealOk = !priceDealsOnly || Boolean(p.originalPrice && p.originalPrice > p.price);
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q);
      return catOk && dealOk && qOk;
    });
  }, [allProducts, priceSearch, priceCategory, priceDealsOnly]);

  const priceStats = useMemo(() => {
    if (allProducts.length === 0) {
      return { min: 0, max: 0, avg: 0, deals: 0 };
    }
    const prices = allProducts.map((p) => p.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const avg = prices.reduce((s, v) => s + v, 0) / prices.length;
    const deals = allProducts.filter(
      (p) => p.originalPrice && p.originalPrice > p.price
    ).length;
    return { min, max, avg, deals };
  }, [allProducts]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((order) => {
      const statusOk =
        orderStatusFilter === 'all' || order.statusStep === orderStatusFilter;
      const qOk =
        !q ||
        order.id.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.phone.toLowerCase().includes(q) ||
        order.zoneLabel.toLowerCase().includes(q);
      return statusOk && qOk;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const totalRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + o.total, 0),
    [orders]
  );
  const activeOrdersCount = useMemo(
    () => orders.filter((o) => o.statusStep < 3).length,
    [orders]
  );

  // Handlers
  const openCreateForm = () => {
    setForm(EMPTY_FORM);
    setFormError('');
    setFormOpen(true);
  };

  const openEditForm = (product: Product) => {
    setForm({
      editingId: product.id,
      slug: product.slug ?? makeProductSlug(product.name),
      name: product.name,
      brand: product.brand,
      category: product.category,
      price: String(product.price),
      originalPrice: product.originalPrice ? String(product.originalPrice) : '',
      warranty: product.warranty,
      description: product.description,
      variantsText: product.variants.map((v) => v.label).join(', '),
      inStock: product.inStock,
      isHotDeal: Boolean(product.isHotDeal),
      imagePath: product.imagePath ?? null,
      imageBucket: product.imageBucket ?? null,
      imagePreviewUrl: product.imageUrl ?? null,
    });
    setFormError('');
    setFormOpen(true);
    setActiveTab('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCopyToDbForm = (product: Product) => {
    setForm({
      editingId: null,
      slug: makeProductSlug(product.name),
      name: product.name,
      brand: product.brand,
      category: product.category,
      price: String(product.price),
      originalPrice: product.originalPrice ? String(product.originalPrice) : '',
      warranty: product.warranty,
      description: product.description,
      variantsText: product.variants.map((v) => v.label).join(', '),
      inStock: product.inStock,
      isHotDeal: Boolean(product.isHotDeal),
      imagePath: null,
      imageBucket: null,
      imagePreviewUrl: product.imageUrl ?? null,
    });
    setFormError('');
    setFormOpen(true);
    setActiveTab('products');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !adminUserId) return;

    setFormError('');
    setImageUploading(true);
    const slugForPath = form.slug || makeProductSlug(form.name || 'product');
    const prevPath = form.imagePath;
    const prevBucket = form.imageBucket;

    try {
      const uploaded = await uploadProductImage(file, adminUserId, slugForPath);
      setForm((curr) => ({
        ...curr,
        slug: slugForPath,
        imagePath: uploaded.path,
        imageBucket: uploaded.bucket,
        imagePreviewUrl: uploaded.url,
      }));
      showNotice(
        uploaded.bucket === 'product-images'
          ? 'Product photo uploaded to public store bucket.'
          : 'Photo uploaded to private app-files bucket (fallback).'
      );

      if (prevPath && prevBucket && prevPath !== uploaded.path && !form.editingId) {
        void deleteProductImage(prevPath, prevBucket, adminUserId).catch(() => {});
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to upload product photo.');
    } finally {
      setImageUploading(false);
    }
  };

  const handleRemoveFormImage = async () => {
    if (!adminUserId) return;
    const { imagePath, imageBucket, editingId } = form;
    setForm((curr) => ({
      ...curr,
      imagePath: null,
      imageBucket: null,
      imagePreviewUrl: null,
    }));
    if (imagePath && imageBucket && !editingId) {
      void deleteProductImage(imagePath, imageBucket, adminUserId).catch(() => {});
    }
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminUserId) return;
    setFormError('');

    const name = form.name.trim();
    const brand = form.brand.trim();
    const price = Number(form.price);
    const originalPrice = form.originalPrice.trim() ? Number(form.originalPrice) : null;

    if (!name || !brand) {
      setFormError('Please enter both a product name and brand.');
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setFormError('Please enter a valid selling price greater than 0.');
      return;
    }
    if (originalPrice !== null && (!Number.isFinite(originalPrice) || originalPrice < 0)) {
      setFormError('Please enter a valid original price.');
      return;
    }

    const variants = form.variantsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label) => ({ label }));

    const badgeText =
      originalPrice && originalPrice > price
        ? `${Math.round(((originalPrice - price) / originalPrice) * 100)}% OFF`
        : null;

    setFormSaving(true);
    try {
      if (form.editingId) {
        const prevProduct = dbProducts.find((p) => p.id === form.editingId);
        const updated = await updateDbProduct(form.editingId, adminUserId, {
          brand,
          name,
          category: form.category,
          price,
          originalPrice,
          badgeText,
          isHotDeal: form.isHotDeal,
          inStock: form.inStock,
          warranty: form.warranty,
          description: form.description,
          variants: variants.length > 0 ? variants : [{ label: 'Standard' }],
          imagePath: form.imagePath,
          imageBucket: form.imageBucket,
        });

        const nextList = dbProducts.map((p) => (p.id === updated.id ? updated : p));
        setDbProducts(nextList);
        onProductsChanged(nextList);

        if (
          prevProduct?.imagePath &&
          prevProduct.imageBucket &&
          prevProduct.imagePath !== updated.imagePath
        ) {
          void deleteProductImage(
            prevProduct.imagePath,
            prevProduct.imageBucket,
            adminUserId
          ).catch(() => {});
        }
        showNotice(`Updated "${updated.name}".`);
      } else {
        const created = await createDbProduct(adminUserId, {
          slug: form.slug || makeProductSlug(name),
          brand,
          name,
          category: form.category,
          price,
          originalPrice,
          badgeText,
          isHotDeal: form.isHotDeal,
          inStock: form.inStock,
          warranty: form.warranty,
          description: form.description,
          variants: variants.length > 0 ? variants : [{ label: 'Standard' }],
          imagePath: form.imagePath,
          imageBucket: form.imageBucket,
        });

        const nextList = [created, ...dbProducts];
        setDbProducts(nextList);
        onProductsChanged(nextList);
        showNotice(`Added "${created.name}" to the storefront.`);
      }

      setFormOpen(false);
      setForm(EMPTY_FORM);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Could not save product. Make sure supabase/admin_setup.sql has been run.'
      );
    } finally {
      setFormSaving(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!adminUserId) return;
    try {
      await deleteDbProduct(product.id);
      if (product.imagePath && product.imageBucket) {
        void deleteProductImage(product.imagePath, product.imageBucket, adminUserId).catch(
          () => {}
        );
      }
      const nextList = dbProducts.filter((p) => p.id !== product.id);
      setDbProducts(nextList);
      onProductsChanged(nextList);
      setConfirmDeleteProductId(null);
      showNotice(`Deleted "${product.name}".`);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to delete product.');
    }
  };

  const handleQuickPriceSave = async (product: Product) => {
    if (!adminUserId || !product.isCustom) return;
    const draft = inlinePrices[product.id];
    if (!draft) return;

    const nextPrice = Number(draft.price);
    const nextOriginal = draft.originalPrice.trim() ? Number(draft.originalPrice) : null;
    if (!Number.isFinite(nextPrice) || nextPrice <= 0) {
      setDataError('Price must be greater than 0.');
      return;
    }

    const badgeText =
      nextOriginal && nextOriginal > nextPrice
        ? `${Math.round(((nextOriginal - nextPrice) / nextOriginal) * 100)}% OFF`
        : null;

    setSavingPriceId(product.id);
    setDataError('');
    try {
      const updated = await updateDbProduct(product.id, adminUserId, {
        price: nextPrice,
        originalPrice: nextOriginal,
        badgeText,
      });
      const nextList = dbProducts.map((p) => (p.id === updated.id ? updated : p));
      setDbProducts(nextList);
      onProductsChanged(nextList);
      setInlinePrices((curr) => {
        const copy = { ...curr };
        delete copy[product.id];
        return copy;
      });
      showNotice(`Updated price for "${updated.name}".`);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to update price.');
    } finally {
      setSavingPriceId(null);
    }
  };

  const handleOrderStatusChange = async (order: OrderRecord, nextStep: number) => {
    const key = `${order.userId ?? 'local'}-${order.id}`;
    setUpdatingOrderKey(key);
    setDataError('');
    try {
      const nextLabel = await adminUpdateOrderStatus(order.id, order.userId, nextStep);
      setOrders((curr) =>
        curr.map((o) =>
          o.id === order.id && o.userId === order.userId
            ? { ...o, statusStep: nextStep, statusLabel: nextLabel }
            : o
        )
      );
      showNotice(`Order ${order.id} marked "${nextLabel}".`);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to update order status.');
    } finally {
      setUpdatingOrderKey(null);
    }
  };

  const handleDeleteOrder = async (order: OrderRecord) => {
    const key = `${order.userId ?? 'local'}-${order.id}`;
    setUpdatingOrderKey(key);
    setDataError('');
    try {
      await adminDeleteOrder(order.id, order.userId);
      setOrders((curr) =>
        curr.filter((o) => !(o.id === order.id && o.userId === order.userId))
      );
      setConfirmDeleteOrderKey(null);
      showNotice(`Removed order ${order.id}.`);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to delete order.');
    } finally {
      setUpdatingOrderKey(null);
    }
  };

  if (authState === 'checking') {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center px-4">
        <div className="inline-flex items-center gap-2.5 text-sm font-medium text-on-surface-variant">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>Verifying admin access...</span>
        </div>
      </div>
    );
  }

  if (authState === 'unauthorized') {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center px-4 py-12">
        <div className="max-w-lg w-full bg-surface-lowest border border-outline-variant/60 rounded-3xl p-8 space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-momo-airtel flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-on-background mb-1.5">
              Admin access required
            </h1>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Your account (<strong>{adminEmail}</strong>) does not have admin privileges yet. Run{' '}
              <code className="text-xs bg-surface-low px-1.5 py-0.5 rounded">
                supabase/admin_setup.sql
              </code>{' '}
              in your Supabase SQL Editor, or grant your account access with:
            </p>
          </div>
          <pre className="bg-surface-low border border-outline-variant/50 rounded-2xl p-4 text-xs overflow-x-auto text-on-surface">
{`INSERT INTO public.admin_users (user_id)
SELECT id FROM auth.users
WHERE LOWER(email) = '${adminEmail.toLowerCase()}'
ON CONFLICT DO NOTHING;`}
          </pre>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container cursor-pointer"
            >
              Back to Storefront
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="px-5 py-2.5 rounded-xl border border-outline-variant/80 text-sm font-semibold text-on-surface hover:bg-surface-low cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface pb-20">
      {/* Slim Top Navigation */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-outline-variant/50">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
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
              Admin Console
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => adminUserId && void refreshAllData(adminUserId)}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant/80 text-xs sm:text-sm font-semibold text-on-surface hover:bg-surface-low transition-colors disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant/80 text-xs sm:text-sm font-semibold text-on-surface hover:bg-surface-low transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1280px] mx-auto px-4 sm:px-8 pt-8 sm:pt-10 space-y-8">
        {/* Heading + Status */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-background">
              ZedCart Admin
            </h1>
            <p className="text-sm text-on-surface-variant mt-1">
              Manage products, Kwacha prices, customer orders, and storefront sections.
            </p>
          </div>
          {statusNotice && (
            <p
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-secondary-container bg-secondary-container/70 px-3.5 py-2 rounded-xl self-start sm:self-auto"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{statusNotice}</span>
            </p>
          )}
        </div>

        {dataError && (
          <div
            role="alert"
            className="text-xs sm:text-sm font-medium text-momo-airtel bg-red-50 border border-red-200 rounded-2xl px-4 py-3"
          >
            {dataError}
          </div>
        )}

        {/* Summary KPI Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          <div className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-5">
            <p className="text-xs font-medium text-outline mb-1">Total Products</p>
            <p className="font-display text-2xl sm:text-3xl font-bold text-on-background">
              {allProducts.length}
            </p>
            <p className="text-[11px] text-on-surface-variant mt-1">
              {dbProducts.length} in database
            </p>
          </div>
          <div className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-5">
            <p className="text-xs font-medium text-outline mb-1">Active Discounts</p>
            <p className="font-display text-2xl sm:text-3xl font-bold text-tertiary">
              {priceStats.deals}
            </p>
            <p className="text-[11px] text-on-surface-variant mt-1">
              Avg price {formatZmw(priceStats.avg)}
            </p>
          </div>
          <div className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-5">
            <p className="text-xs font-medium text-outline mb-1">Active Orders</p>
            <p className="font-display text-2xl sm:text-3xl font-bold text-secondary">
              {activeOrdersCount}
            </p>
            <p className="text-[11px] text-on-surface-variant mt-1">
              {orders.length} total orders
            </p>
          </div>
          <div className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-5">
            <p className="text-xs font-medium text-outline mb-1">Order Volume</p>
            <p className="font-display text-2xl sm:text-3xl font-bold text-primary">
              {formatZmw(totalRevenue)}
            </p>
            <p className="text-[11px] text-on-surface-variant mt-1">
              All customer orders
            </p>
          </div>
        </section>

        {/* Tabs & Storefront Sections Row */}
        <div className="space-y-3">
          <div
            role="tablist"
            aria-label="Admin sections"
            className="flex flex-wrap items-center gap-1.5 p-1 bg-surface-container rounded-xl w-fit"
          >
            {[
              { id: 'products' as AdminTab, label: `Products (${allProducts.length})`, icon: Package },
              { id: 'prices' as AdminTab, label: 'Price Check', icon: BadgeDollarSign },
              { id: 'orders' as AdminTab, label: `Orders (${orders.length})`, icon: Truck },
              {
                id: 'merchants' as AdminTab,
                label: `Merchants (${merchantRequests.filter((r) => r.status === 'pending').length || merchantRequests.length})`,
                icon: Store,
              },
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

          {/* Dedicated Storefront Editing Row: Categories · Deals · Track Order · Sell · Help */}
          <div className="flex flex-wrap items-center gap-2 bg-surface-lowest border border-outline-variant/50 rounded-2xl px-3 py-2">
            <span className="text-xs font-semibold text-outline px-1.5 whitespace-nowrap">
              Edit Storefront:
            </span>
            <div
              role="tablist"
              aria-label="Edit storefront sections"
              className="flex flex-wrap items-center gap-1.5"
            >
              {STOREFRONT_ROW_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === 'storefront' && storefrontSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setStorefrontSection(item.id);
                      setActiveTab('storefront');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-primary text-white shadow-sm'
                        : 'text-on-surface-variant hover:bg-surface-low hover:text-primary'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* TAB 1: PRODUCTS & PHOTO UPLOADS */}
        {activeTab === 'products' && (
          <section className="space-y-6">
            {formOpen && (
              <form
                onSubmit={handleSaveProduct}
                className="bg-surface-lowest border border-primary/30 rounded-3xl p-6 sm:p-8 space-y-6"
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-on-background">
                      {form.editingId ? 'Edit Product' : 'Add New Product'}
                    </h2>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      Uploaded products sync straight to the ZedCart storefront catalog.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setFormOpen(false);
                      setForm(EMPTY_FORM);
                      setFormError('');
                    }}
                    aria-label="Close product form"
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-outline hover:bg-surface-low cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid lg:grid-cols-12 gap-6">
                  {/* Photo Upload Column */}
                  <div className="lg:col-span-4 space-y-3">
                    <p className="text-xs font-semibold text-on-surface-variant">
                      Product Photo
                    </p>
                    <div className="aspect-[4/3] rounded-2xl bg-surface-low border border-dashed border-outline-variant/90 overflow-hidden flex items-center justify-center relative">
                      {form.imagePreviewUrl ? (
                        <img
                          src={form.imagePreviewUrl}
                          alt="Product preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-center p-4 space-y-2 text-outline">
                          <ImagePlus className="w-8 h-8 mx-auto" />
                          <p className="text-xs">JPG, PNG, or WEBP · max 5 MB</p>
                        </div>
                      )}
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={PROFILE_AVATAR_ACCEPT}
                      onChange={handleImageSelect}
                      className="sr-only"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={imageUploading}
                        className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-primary text-primary text-xs font-semibold hover:bg-primary hover:text-white transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        {imageUploading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ImagePlus className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {imageUploading
                            ? 'Uploading...'
                            : form.imagePreviewUrl
                              ? 'Change Photo'
                              : 'Upload Photo'}
                        </span>
                      </button>
                      {form.imagePreviewUrl && (
                        <button
                          type="button"
                          onClick={handleRemoveFormImage}
                          disabled={imageUploading}
                          aria-label="Remove product photo"
                          className="w-10 h-10 rounded-xl border border-outline-variant/80 text-outline hover:text-momo-airtel hover:bg-red-50 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Fields Column */}
                  <div className="lg:col-span-8 space-y-4">
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="adm-name" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                          Product Name
                        </label>
                        <input
                          id="adm-name"
                          type="text"
                          required
                          value={form.name}
                          onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))}
                          placeholder="e.g. Samsung Galaxy A15 128GB"
                          className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label htmlFor="adm-brand" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                          Brand
                        </label>
                        <input
                          id="adm-brand"
                          type="text"
                          required
                          value={form.brand}
                          onChange={(e) => setForm((c) => ({ ...c, brand: e.target.value }))}
                          placeholder="e.g. Samsung"
                          className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-4">
                      <div>
                        <label htmlFor="adm-cat" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                          Category
                        </label>
                        <select
                          id="adm-cat"
                          value={form.category}
                          onChange={(e) =>
                            setForm((c) => ({
                              ...c,
                              category: e.target.value as Exclude<CategoryId, 'all'>,
                            }))
                          }
                          className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary cursor-pointer"
                        >
                          {Object.entries(CATEGORY_LABELS).map(([id, label]) => (
                            <option key={id} value={id}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="adm-price" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                          Selling Price (K)
                        </label>
                        <input
                          id="adm-price"
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          value={form.price}
                          onChange={(e) => setForm((c) => ({ ...c, price: e.target.value }))}
                          placeholder="e.g. 2450"
                          className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary tabular-nums"
                        />
                      </div>
                      <div>
                        <label htmlFor="adm-orig" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                          Compare-at Price (K)
                        </label>
                        <input
                          id="adm-orig"
                          type="number"
                          min="0"
                          step="0.01"
                          value={form.originalPrice}
                          onChange={(e) =>
                            setForm((c) => ({ ...c, originalPrice: e.target.value }))
                          }
                          placeholder="Optional"
                          className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="adm-warranty" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                          Warranty
                        </label>
                        <input
                          id="adm-warranty"
                          type="text"
                          value={form.warranty}
                          onChange={(e) =>
                            setForm((c) => ({ ...c, warranty: e.target.value }))
                          }
                          placeholder="12-Month Local Warranty"
                          className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label htmlFor="adm-variants" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                          Variants (comma-separated)
                        </label>
                        <input
                          id="adm-variants"
                          type="text"
                          value={form.variantsText}
                          onChange={(e) =>
                            setForm((c) => ({ ...c, variantsText: e.target.value }))
                          }
                          placeholder="Black, Silver"
                          className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="adm-desc" className="block text-xs font-semibold text-on-surface-variant mb-1.5">
                        Description
                      </label>
                      <textarea
                        id="adm-desc"
                        rows={3}
                        value={form.description}
                        onChange={(e) =>
                          setForm((c) => ({ ...c, description: e.target.value }))
                        }
                        placeholder="Short product description shown in the storefront dialog..."
                        className="w-full px-3.5 py-2.5 text-sm bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary resize-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-6 text-sm text-on-surface">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.inStock}
                          onChange={(e) =>
                            setForm((c) => ({ ...c, inStock: e.target.checked }))
                          }
                          className="accent-secondary w-4 h-4"
                        />
                        <span>In Stock</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.isHotDeal}
                          onChange={(e) =>
                            setForm((c) => ({ ...c, isHotDeal: e.target.checked }))
                          }
                          className="accent-hot-deal w-4 h-4"
                        />
                        <span>Feature as Hot Deal</span>
                      </label>
                    </div>
                  </div>
                </div>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-momo-airtel bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                    {formError}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-outline-variant/40">
                  <button
                    type="submit"
                    disabled={formSaving || imageUploading}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container disabled:opacity-60 cursor-pointer"
                  >
                    {formSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {formSaving
                        ? 'Saving...'
                        : form.editingId
                          ? 'Update Product'
                          : 'Publish Product'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormOpen(false);
                      setForm(EMPTY_FORM);
                      setFormError('');
                    }}
                    className="px-5 py-2.5 rounded-xl border border-outline-variant/80 text-sm font-semibold text-on-surface hover:bg-surface-low cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Product Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search products or brands..."
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-surface-lowest border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>

              <button
                type="button"
                onClick={openCreateForm}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-sm font-semibold hover:bg-primary-container cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <article
                  key={product.id}
                  className="bg-surface-lowest border border-outline-variant/50 rounded-3xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] w-full bg-surface-low relative overflow-hidden">
                    <ProductArtwork product={product} />
                    <span className="absolute top-3 left-3 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-surface-lowest/95 text-on-surface shadow-sm">
                      {product.isCustom ? 'Database' : 'Built-in'}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col gap-3">
                    <div>
                      <p className="text-xs text-outline">
                        {product.brand} · {product.categoryLabel}
                      </p>
                      <h3 className="font-display text-base font-bold text-on-background mt-0.5">
                        {product.name}
                      </h3>
                    </div>
                    <div className="flex items-baseline gap-2.5 tabular-nums">
                      <span className="font-display text-xl font-bold text-primary">
                        {formatZmw(product.price)}
                      </span>
                      {product.originalPrice && (
                        <span className="text-xs text-outline line-through">
                          {formatZmw(product.originalPrice)}
                        </span>
                      )}
                      <span
                        className={`ml-auto text-xs font-semibold ${
                          product.inStock ? 'text-secondary' : 'text-momo-airtel'
                        }`}
                      >
                        {product.inStock ? 'In Stock' : 'Out of Stock'}
                      </span>
                    </div>

                    <div className="mt-auto pt-2 flex items-center gap-2 border-t border-outline-variant/40">
                      {product.isCustom ? (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditForm(product)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-outline-variant/80 text-xs font-semibold text-on-surface hover:border-primary hover:text-primary cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          {confirmDeleteProductId === product.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(product)}
                                className="px-3 py-2 rounded-xl bg-momo-airtel text-white text-xs font-semibold cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProductId(null)}
                                className="px-2.5 py-2 rounded-xl border border-outline-variant/80 text-xs font-semibold text-on-surface cursor-pointer"
                              >
                                No
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProductId(product.id)}
                              aria-label={`Delete ${product.name}`}
                              className="w-9 h-9 rounded-xl border border-outline-variant/80 text-outline hover:text-momo-airtel hover:bg-red-50 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openCopyToDbForm(product)}
                          className="w-full py-2 rounded-xl border border-primary/50 text-xs font-semibold text-primary hover:bg-primary hover:text-white transition-colors cursor-pointer"
                        >
                          Copy to Database to Edit
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* TAB 2: PRICE CHECK */}
        {activeTab === 'prices' && (
          <section className="space-y-6">
            <div className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4 tabular-nums">
              <div className="flex flex-wrap gap-6 text-sm">
                <div>
                  <p className="text-xs text-outline">Lowest</p>
                  <p className="font-display font-bold text-on-background">
                    {formatZmw(priceStats.min)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-outline">Highest</p>
                  <p className="font-display font-bold text-on-background">
                    {formatZmw(priceStats.max)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-outline">Average</p>
                  <p className="font-display font-bold text-primary">
                    {formatZmw(priceStats.avg)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-outline">Discounted Items</p>
                  <p className="font-display font-bold text-secondary">
                    {priceStats.deals}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-52">
                  <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={priceSearch}
                    onChange={(e) => setPriceSearch(e.target.value)}
                    placeholder="Filter product..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                  />
                </div>
                <select
                  value={priceCategory}
                  onChange={(e) => setPriceCategory(e.target.value as CategoryId)}
                  aria-label="Filter price check by category"
                  className="px-3 py-2 text-xs bg-surface-low border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary cursor-pointer"
                >
                  <option value="all">All Categories</option>
                  {Object.entries(CATEGORY_LABELS).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setPriceDealsOnly((v) => !v)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    priceDealsOnly
                      ? 'bg-hot-deal text-white border-hot-deal'
                      : 'border-outline-variant/70 text-on-surface-variant hover:border-hot-deal'
                  }`}
                >
                  Deals Only
                </button>
              </div>
            </div>

            <div className="bg-surface-lowest border border-outline-variant/50 rounded-3xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-outline-variant/50 bg-surface-low text-xs font-semibold text-on-surface-variant">
                      <th className="py-3.5 px-5">Product</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Price (K)</th>
                      <th className="py-3.5 px-4">Compare-at (K)</th>
                      <th className="py-3.5 px-4">Discount</th>
                      <th className="py-3.5 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPriceProducts.map((product) => {
                      const draft = inlinePrices[product.id];
                      const currentPriceVal = draft ? draft.price : String(product.price);
                      const currentOrigVal = draft
                        ? draft.originalPrice
                        : product.originalPrice
                          ? String(product.originalPrice)
                          : '';
                      const numPrice = Number(currentPriceVal);
                      const numOrig = currentOrigVal.trim() ? Number(currentOrigVal) : 0;
                      const discountPct =
                        numOrig > numPrice && numPrice > 0
                          ? Math.round(((numOrig - numPrice) / numOrig) * 100)
                          : 0;
                      const savings = numOrig > numPrice ? numOrig - numPrice : 0;

                      return (
                        <tr
                          key={product.id}
                          className="border-b border-outline-variant/30 last:border-b-0"
                        >
                          <td className="py-3.5 px-5">
                            <p className="font-semibold text-on-background">{product.name}</p>
                            <p className="text-xs text-outline">
                              {product.brand} · {product.isCustom ? 'Database' : 'Built-in'}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-on-surface-variant">
                            {product.categoryLabel}
                          </td>
                          <td className="py-3.5 px-4">
                            {product.isCustom ? (
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={currentPriceVal}
                                onChange={(e) =>
                                  setInlinePrices((curr) => ({
                                    ...curr,
                                    [product.id]: {
                                      price: e.target.value,
                                      originalPrice: currentOrigVal,
                                    },
                                  }))
                                }
                                aria-label={`Price for ${product.name}`}
                                className="w-28 px-2.5 py-1.5 text-xs bg-surface-low border border-outline-variant/70 rounded-lg focus:outline-none focus:border-primary"
                              />
                            ) : (
                              <span className="font-bold text-primary">
                                {formatZmw(product.price)}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            {product.isCustom ? (
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={currentOrigVal}
                                placeholder="—"
                                onChange={(e) =>
                                  setInlinePrices((curr) => ({
                                    ...curr,
                                    [product.id]: {
                                      price: currentPriceVal,
                                      originalPrice: e.target.value,
                                    },
                                  }))
                                }
                                aria-label={`Compare-at price for ${product.name}`}
                                className="w-28 px-2.5 py-1.5 text-xs bg-surface-low border border-outline-variant/70 rounded-lg focus:outline-none focus:border-primary"
                              />
                            ) : (
                              <span className="text-xs text-outline">
                                {product.originalPrice ? formatZmw(product.originalPrice) : '—'}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            {discountPct > 0 ? (
                              <span className="text-xs font-semibold text-hot-deal">
                                -{discountPct}% ({formatZmw(savings)})
                              </span>
                            ) : (
                              <span className="text-xs text-outline">—</span>
                            )}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            {product.isCustom ? (
                              <button
                                type="button"
                                disabled={!draft || savingPriceId === product.id}
                                onClick={() => handleQuickPriceSave(product)}
                                className="px-3.5 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary-container disabled:opacity-40 cursor-pointer whitespace-nowrap"
                              >
                                {savingPriceId === product.id ? 'Saving...' : 'Save'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openCopyToDbForm(product)}
                                className="px-3 py-1.5 rounded-lg border border-outline-variant/80 text-xs font-semibold text-on-surface hover:border-primary hover:text-primary cursor-pointer whitespace-nowrap"
                              >
                                Copy to DB
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* TAB 3: ORDERS & TRACKING */}
        {activeTab === 'orders' && (
          <section className="space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search Order ID, name, phone, or region..."
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-surface-lowest border border-outline-variant/70 rounded-xl focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setOrderStatusFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    orderStatusFilter === 'all'
                      ? 'bg-primary text-white border-primary'
                      : 'border-outline-variant/70 text-on-surface-variant hover:border-primary'
                  }`}
                >
                  All
                </button>
                {ORDER_STATUS_STEPS.map((label, step) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setOrderStatusFilter(step)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                      orderStatusFilter === step
                        ? 'bg-primary text-white border-primary'
                        : 'border-outline-variant/70 text-on-surface-variant hover:border-primary'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-10 text-center">
                <p className="font-display text-lg font-semibold text-on-background mb-1">
                  No orders found
                </p>
                <p className="text-sm text-on-surface-variant">
                  Customer orders placed in the storefront will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => {
                  const orderKey = `${order.userId ?? 'local'}-${order.id}`;
                  const isBusy = updatingOrderKey === orderKey;
                  return (
                    <article
                      key={orderKey}
                      className="bg-surface-lowest border border-outline-variant/50 rounded-3xl p-6 space-y-4"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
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
                          <p className="text-xs sm:text-sm text-on-surface-variant">
                            <strong>{order.customerName}</strong> ·{' '}
                            <span className="tabular-nums">{order.phone}</span> ·{' '}
                            {order.zoneLabel} · {formatPaymentLabel(order.paymentMethod)}
                          </p>
                          <p className="text-xs text-outline">{order.address}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                          <span className="font-display text-lg font-bold text-primary tabular-nums mr-1">
                            {formatZmw(order.total)}
                          </span>
                          <select
                            aria-label={`Update status for order ${order.id}`}
                            value={order.statusStep}
                            disabled={isBusy}
                            onChange={(e) =>
                              handleOrderStatusChange(order, Number(e.target.value))
                            }
                            className="px-3 py-2 text-xs font-semibold bg-surface-low border border-outline-variant/80 rounded-xl focus:outline-none focus:border-primary disabled:opacity-60 cursor-pointer"
                          >
                            {ORDER_STATUS_STEPS.map((label, step) => (
                              <option key={label} value={step}>
                                {step + 1}. {label}
                              </option>
                            ))}
                          </select>

                          {confirmDeleteOrderKey === orderKey ? (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeleteOrder(order)}
                                className="px-3 py-2 rounded-xl bg-momo-airtel text-white text-xs font-semibold cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteOrderKey(null)}
                                className="px-2.5 py-2 rounded-xl border border-outline-variant/80 text-xs font-semibold cursor-pointer"
                              >
                                No
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteOrderKey(orderKey)}
                              aria-label={`Delete order ${order.id}`}
                              className="w-9 h-9 rounded-xl border border-outline-variant/80 text-outline hover:text-momo-airtel hover:bg-red-50 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-outline-variant/40 flex flex-wrap gap-x-6 gap-y-1 text-xs text-on-surface-variant tabular-nums">
                        {order.items.map((item, idx) => (
                          <span key={`${item.name}-${idx}`}>
                            {item.quantity}× {item.name} ({item.variantLabel}) —{' '}
                            {formatZmw(item.unitPrice * item.quantity)}
                          </span>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
        {/* TAB 4: SELL ON ZEDCART — MERCHANT ONBOARDING REQUESTS */}
        {activeTab === 'merchants' && (
          <AdminMerchantRequests
            requests={merchantRequests}
            onRequestsChanged={setMerchantRequests}
            onError={setDataError}
            onNotice={showNotice}
          />
        )}

        {/* TAB 5: EDIT STOREFRONT (Categories, Deals, Track Order, Sell, Help) */}
        {activeTab === 'storefront' && adminUserId && (
          <AdminStorefrontEditor
            section={storefrontSection}
            userId={adminUserId}
            settings={localStorefrontSettings}
            onSettingsSaved={(next) => {
              setLocalStorefrontSettings(next);
              onStorefrontSettingsSaved?.(next);
            }}
            onNotice={showNotice}
          />
        )}
      </main>
    </div>
  );
}
