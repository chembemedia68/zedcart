import { useEffect, useMemo, useRef, useState } from 'react';
import { CatalogSection } from './components/CatalogSection';
import { CategoryBento } from './components/CategoryBento';
import { CartDrawer } from './components/CartDrawer';
import { CompareModal, CompareTray } from './components/CompareModal';
import { FeaturesSection } from './components/FeaturesSection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import {
  HelpModal,
  ProductModal,
  SellModal,
  TrackOrderModal,
} from './components/Modals';
import { ReviewsAndFooter } from './components/ReviewsAndFooter';
import { TrustAndMomoSection } from './components/TrustAndMomoSection';
import { PRODUCTS, SAMPLE_ORDERS } from './data/catalog';
import {
  computeProductRating,
  groupReviewsByProduct,
  loadAllProductReviews,
} from './lib/productReviews';
import {
  DEFAULT_STOREFRONT_SETTINGS,
  loadStorefrontSettings,
  type StorefrontSettings,
} from './lib/storefrontSettings';
import { checkIsAdmin, loadDbProducts } from './lib/supabaseAdmin';
import {
  addCompareItem,
  addWishlistItem,
  clearCartItems,
  clearCompareItems,
  createOrder,
  deleteCartItem,
  deleteCompareItem,
  deleteWishlistItem,
  loadCartItems,
  loadCompareIds,
  loadOrders,
  loadProfile,
  loadWishlistIds,
  saveCartItem,
  updateCartItemQuantity,
} from './lib/supabaseData';
import { Admin } from './pages/Admin';
import { AdminSignIn } from './pages/AdminSignIn';
import { AdminSignUp } from './pages/AdminSignUp';
import { Profile } from './pages/Profile';
import { SignIn } from './pages/SignIn';
import { SignUp } from './pages/SignUp';
import { supabase } from './supabaseClient.js';
import type {
  CartItem,
  CategoryId,
  CustomerProfile,
  OrderRecord,
  PaymentMethod,
  Product,
  ProductReview,
  ShippingZoneId,
} from './types/marketplace';

type AppRoute = '/' | '/login' | '/signup' | '/profile' | '/admin' | '/admin/login' | '/admin/signup';

function getInitialRoute(): AppRoute {
  const path = window.location.pathname;
  if (path === '/login' || path === '/signin') return '/login';
  if (path === '/signup') return '/signup';
  if (path === '/profile') return '/profile';
  if (path === '/admin/signup') return '/admin/signup';
  if (path === '/admin/login' || path === '/admin/signin') return '/admin/login';
  if (path === '/admin') return '/admin';
  return '/';
}

const DEFAULT_PROFILE: CustomerProfile = {
  fullName: '',
  phone: '+260 ',
  zone: 'lusaka',
  address: '',
  preferredPayment: 'mtn_momo',
  avatarPath: null,
};

function extractProfile(metadata?: Record<string, unknown>): CustomerProfile {
  if (!metadata) return DEFAULT_PROFILE;
  const zoneVal = metadata.shipping_zone;
  const validZone: ShippingZoneId =
    zoneVal === 'lusaka' || zoneVal === 'copperbelt' || zoneVal === 'provinces'
      ? zoneVal
      : 'lusaka';
  const payVal = metadata.preferred_payment;
  const validPay: PaymentMethod =
    payVal === 'mtn_momo' || payVal === 'airtel_money' || payVal === 'cod'
      ? payVal
      : 'mtn_momo';
  return {
    fullName: typeof metadata.full_name === 'string' ? metadata.full_name : '',
    phone: typeof metadata.phone === 'string' && metadata.phone.trim() ? metadata.phone : '+260 ',
    zone: validZone,
    address: typeof metadata.address === 'string' ? metadata.address : '',
    preferredPayment: validPay,
    avatarPath: typeof metadata.avatar_path === 'string' ? metadata.avatar_path : null,
  };
}

interface AuthUserSummary {
  id: string;
  email: string;
  createdAt?: string;
  emailConfirmed?: boolean;
}

const STORAGE_CART_KEY = 'zedcart_cart_v1';
const STORAGE_WISHLIST_KEY = 'zedcart_wishlist_v1';
const STORAGE_ORDERS_KEY = 'zedcart_orders_v1';
const STORAGE_COMPARE_KEY = 'zedcart_compare_v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(getInitialRoute);
  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [storefrontSettings, setStorefrontSettings] = useState<StorefrontSettings>(
    DEFAULT_STOREFRONT_SETTINGS
  );
  const [signupPrefillEmail, setSignupPrefillEmail] = useState('');
  const [signupSuccessMessage, setSignupSuccessMessage] = useState('');
  const [adminPrefillEmail, setAdminPrefillEmail] = useState('');
  const [adminSuccessMessage, setAdminSuccessMessage] = useState('');
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile>(DEFAULT_PROFILE);
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedZone, setSelectedZone] = useState<ShippingZoneId>('lusaka');
  const [promoCode, setPromoCode] = useState('');

  const [cart, setCart] = useState<CartItem[]>(() =>
    readJson<CartItem[]>(STORAGE_CART_KEY, [])
  );
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_WISHLIST_KEY, [])
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readJson<OrderRecord[]>(STORAGE_ORDERS_KEY, SAMPLE_ORDERS)
  );
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    readJson<string[]>(STORAGE_COMPARE_KEY, [])
  );

  const [cartOpen, setCartOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);
  const [trackInitialId, setTrackInitialId] = useState('ZED-1042');
  const [sellOpen, setSellOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [openProductToReviews, setOpenProductToReviews] = useState(false);
  const [reviewsByProduct, setReviewsByProduct] = useState<Record<string, ProductReview[]>>({});
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const authUserIdRef = useRef<string | null>(null);
  const cartRef = useRef<CartItem[]>(cart);
  const wishlistRef = useRef<string[]>(wishlistIds);
  const compareRef = useRef<string[]>(compareIds);

  useEffect(() => {
    authUserIdRef.current = authUser?.id ?? null;
  }, [authUser]);

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  useEffect(() => {
    wishlistRef.current = wishlistIds;
  }, [wishlistIds]);

  useEffect(() => {
    compareRef.current = compareIds;
  }, [compareIds]);

  // Persist guest storefront state to localStorage when signed out
  useEffect(() => {
    if (authUser) return;
    try {
      window.localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart, authUser]);

  useEffect(() => {
    if (authUser) return;
    try {
      window.localStorage.setItem(STORAGE_WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [wishlistIds, authUser]);

  useEffect(() => {
    if (authUser) return;
    try {
      window.localStorage.setItem(STORAGE_ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota issues
    }
  }, [orders, authUser]);

  useEffect(() => {
    if (authUser) return;
    try {
      window.localStorage.setItem(STORAGE_COMPARE_KEY, JSON.stringify(compareIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [compareIds, authUser]);

  // Keep route synced with browser history
  useEffect(() => {
    const onPopState = () => setRoute(getInitialRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Load storefront section settings (Categories, Deals, Track Order, Sell, Help)
  useEffect(() => {
    let active = true;
    loadStorefrontSettings(authUser?.id ?? null)
      .then((next) => {
        if (active) setStorefrontSettings(next);
      })
      .catch(() => {
        // Fallback to default storefront settings
      });
    return () => {
      active = false;
    };
  }, [authUser?.id]);

  // Load customer product reviews for live catalog & modal ratings
  useEffect(() => {
    let active = true;
    loadAllProductReviews()
      .then((list) => {
        if (active) setReviewsByProduct(groupReviewsByProduct(list));
      })
      .catch(() => {
        // Leave baseline ratings untouched if reviews fail to load
      });
    return () => {
      active = false;
    };
  }, []);

  // Track Supabase Auth session and load user-owned database records
  useEffect(() => {
    let active = true;

    const loadUserData = async (
      sessionUserId: string,
      metadata?: Record<string, unknown>
    ) => {
      const [
        profileRes,
        cartRes,
        wishlistRes,
        compareRes,
        ordersRes,
      ] = await Promise.allSettled([
        loadProfile(sessionUserId),
        loadCartItems(sessionUserId),
        loadWishlistIds(sessionUserId),
        loadCompareIds(sessionUserId),
        loadOrders(sessionUserId),
      ]);

      if (!active || authUserIdRef.current !== sessionUserId) return;

      if (profileRes.status === 'fulfilled') {
        const nextProfile = profileRes.value ?? extractProfile(metadata);
        setCustomerProfile(nextProfile);
        setSelectedZone(nextProfile.zone);
      } else {
        const fallbackProfile = extractProfile(metadata);
        setCustomerProfile(fallbackProfile);
        setSelectedZone(fallbackProfile.zone);
      }

      if (cartRes.status === 'fulfilled') {
        setCart(cartRes.value);
      }
      if (wishlistRes.status === 'fulfilled') {
        setWishlistIds(wishlistRes.value);
      }
      if (compareRes.status === 'fulfilled') {
        setCompareIds(compareRes.value);
      }
      if (ordersRes.status === 'fulfilled') {
        setOrders(ordersRes.value);
      }
    };

    const applySessionUser = (sessionUser: {
      id: string;
      email?: string;
      created_at?: string;
      email_confirmed_at?: string | null;
      user_metadata?: Record<string, unknown>;
    } | null) => {
      if (!active) return;
      if (sessionUser?.email) {
        authUserIdRef.current = sessionUser.id;
        setAuthUser({
          id: sessionUser.id,
          email: sessionUser.email,
          createdAt: sessionUser.created_at,
          emailConfirmed: Boolean(sessionUser.email_confirmed_at),
        });
        const initialProfile = extractProfile(sessionUser.user_metadata);
        setCustomerProfile(initialProfile);
        setSelectedZone(initialProfile.zone);
        void loadUserData(sessionUser.id, sessionUser.user_metadata);
        void checkIsAdmin(sessionUser.id).then((allowed) => {
          if (active && authUserIdRef.current === sessionUser.id) {
            setIsAdmin(allowed);
          }
        });
        void loadDbProducts(sessionUser.id)
          .then((list) => {
            if (active) setDbProducts(list);
          })
          .catch(() => {
            // Products table may not be created yet
          });
      } else {
        const wasSignedIn = authUserIdRef.current !== null;
        authUserIdRef.current = null;
        setAuthUser(null);
        setIsAdmin(false);
        setCustomerProfile(DEFAULT_PROFILE);
        void loadDbProducts(null)
          .then((list) => {
            if (active) setDbProducts(list);
          })
          .catch(() => {
            // Products table may not be created yet
          });
        if (wasSignedIn) {
          setCart(readJson<CartItem[]>(STORAGE_CART_KEY, []));
          setWishlistIds(readJson<string[]>(STORAGE_WISHLIST_KEY, []));
          setOrders(readJson<OrderRecord[]>(STORAGE_ORDERS_KEY, SAMPLE_ORDERS));
          setCompareIds(readJson<string[]>(STORAGE_COMPARE_KEY, []));
        }
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      applySessionUser(data.session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      applySessionUser(session?.user ?? null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Protect private /profile and /admin routes via getSession()
  useEffect(() => {
    if (route !== '/profile' && route !== '/admin') return;
    let active = true;
    const redirectTarget: AppRoute = route === '/admin' ? '/admin/login' : '/login';
    supabase.auth.getSession().then(({ data }) => {
      if (active && !data.session) {
        if (window.location.pathname !== redirectTarget) {
          window.history.replaceState({}, '', redirectTarget);
        }
        setRoute(redirectTarget);
      }
    });
    return () => {
      active = false;
    };
  }, [route]);

  // Smooth scroll reveal animations matching Stitch Animated Version 1 & 2
  useEffect(() => {
    if (route !== '/') return;
    const sections = document.querySelectorAll('.reveal-section');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );

    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [route]);

  // Close overlays on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCartOpen(false);
        setCompareOpen(false);
        setTrackOpen(false);
        setSellOpen(false);
        setHelpOpen(false);
        setActiveProduct(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  };

  const scrollToElement = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectCategory = (cat: CategoryId) => {
    setSelectedCategory(cat);
    scrollToElement('deals');
  };

  const handleAddToCart = (
    product: Product,
    variantLabel?: string,
    qty = 1,
    unitPrice?: number
  ) => {
    const chosenVariant = variantLabel ?? product.variants[0]?.label ?? 'Standard';
    const price = unitPrice ?? product.price;
    const prevCart = cartRef.current;
    const existingIdx = prevCart.findIndex(
      (item) => item.productId === product.id && item.variantLabel === chosenVariant
    );
    const nextItem: CartItem =
      existingIdx >= 0
        ? { ...prevCart[existingIdx], quantity: prevCart[existingIdx].quantity + qty }
        : { productId: product.id, variantLabel: chosenVariant, quantity: qty, unitPrice: price };
    const nextCart =
      existingIdx >= 0
        ? prevCart.map((item, idx) => (idx === existingIdx ? nextItem : item))
        : [...prevCart, nextItem];

    setCart(nextCart);
    const userId = authUserIdRef.current;
    if (userId) {
      void saveCartItem(userId, nextItem).catch(() => {
        showToast('Could not sync cart to Supabase');
      });
    }

    setRecentlyAddedId(product.id);
    window.setTimeout(() => {
      setRecentlyAddedId((curr) => (curr === product.id ? null : curr));
    }, 1200);
    showToast(`Added ${product.name} to cart`);
  };

  const handleUpdateQty = (productId: string, variantLabel: string, delta: number) => {
    const prevCart = cartRef.current;
    const target = prevCart.find(
      (item) => item.productId === productId && item.variantLabel === variantLabel
    );
    if (!target) return;

    const nextQty = target.quantity + delta;
    const nextCart = prevCart
      .map((item) =>
        item.productId === productId && item.variantLabel === variantLabel
          ? { ...item, quantity: nextQty }
          : item
      )
      .filter((item) => item.quantity > 0);

    setCart(nextCart);
    const userId = authUserIdRef.current;
    if (userId) {
      void updateCartItemQuantity(userId, productId, variantLabel, nextQty).catch(() => {
        showToast('Could not update cart item');
      });
    }
  };

  const handleRemoveItem = (productId: string, variantLabel: string) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.variantLabel === variantLabel)
      )
    );
    const userId = authUserIdRef.current;
    if (userId) {
      void deleteCartItem(userId, productId, variantLabel).catch(() => {
        showToast('Could not remove cart item');
      });
    }
  };

  const handleToggleWishlist = (productId: string) => {
    const exists = wishlistRef.current.includes(productId);
    setWishlistIds((prev) =>
      exists ? prev.filter((id) => id !== productId) : [productId, ...prev.filter((id) => id !== productId)]
    );
    showToast(exists ? 'Removed from saved items' : 'Saved to wishlist');

    const userId = authUserIdRef.current;
    if (userId) {
      const op = exists
        ? deleteWishlistItem(userId, productId)
        : addWishlistItem(userId, productId);
      void op.catch(() => {
        showToast('Could not sync wishlist to Supabase');
      });
    }
  };

  const handleToggleCompare = (productId: string) => {
    const prev = compareRef.current;
    const userId = authUserIdRef.current;

    if (prev.includes(productId)) {
      setCompareIds((curr) => curr.filter((id) => id !== productId));
      showToast('Removed from comparison');
      if (userId) {
        void deleteCompareItem(userId, productId).catch(() => {
          showToast('Could not update comparison list');
        });
      }
      return;
    }

    if (prev.length >= 4) {
      showToast('Compare up to 4 products at a time');
      return;
    }

    const next = [...prev, productId];
    setCompareIds(next);
    showToast(
      next.length === 1
        ? 'Added to compare — pick 1 more item'
        : `Added to compare (${next.length}/4)`
    );
    if (userId) {
      void addCompareItem(userId, productId).catch(() => {
        showToast('Could not sync comparison list');
      });
    }
  };

  const handlePlaceOrder = (order: OrderRecord) => {
    const userId = authUserIdRef.current;
    setOrders((prev) => [order, ...prev]);
    setCart([]);
    setPromoCode('');
    showToast(`Order ${order.id} placed`);

    if (userId) {
      void createOrder(userId, order)
        .then((saved) => {
          setOrders((prev) =>
            prev.map((entry) => (entry.id === order.id ? saved : entry))
          );
          return clearCartItems(userId);
        })
        .catch(() => {
          showToast('Order shown locally — run schema.sql in Supabase to persist');
        });
    }
  };

  const handleOpenTrack = (orderId = storefrontSettings.trackOrder.sampleOrderId || 'ZED-1042') => {
    setTrackInitialId(orderId);
    setTrackOpen(true);
  };

  const navigate = (path: AppRoute) => {
    if (path !== '/login') {
      setSignupPrefillEmail('');
      setSignupSuccessMessage('');
    }
    if (path !== '/admin/login') {
      setAdminPrefillEmail('');
      setAdminSuccessMessage('');
    }
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(path);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleAdminSignUpComplete = (email: string) => {
    setAdminPrefillEmail(email);
    setAdminSuccessMessage(
      'Your admin account has been created. Please verify your email, then sign in here to complete initial admin setup.'
    );
    if (window.location.pathname !== '/admin/login') {
      window.history.pushState({}, '', '/admin/login');
    }
    setRoute('/admin/login');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSignUpComplete = (email: string) => {
    setSignupPrefillEmail(email);
    setSignupSuccessMessage(
      'Your account has been created. Please check your email and verify your address before logging in.'
    );
    if (window.location.pathname !== '/login') {
      window.history.pushState({}, '', '/login');
    }
    setRoute('/login');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleAuthSuccess = (message?: string) => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setSignupPrefillEmail('');
        setSignupSuccessMessage('');
        navigate('/');
        if (message) showToast(message);
      }
    });
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    showToast('Signed out');
  };

  const storeProducts = useMemo(() => {
    return [...dbProducts, ...PRODUCTS].map((product) => {
      const productReviews = reviewsByProduct[product.id];
      if (!productReviews || productReviews.length === 0) return product;
      const { rating, reviewCount } = computeProductRating(product, productReviews);
      return { ...product, rating, reviewCount };
    });
  }, [dbProducts, reviewsByProduct]);

  const resolvedActiveProduct = useMemo(() => {
    if (!activeProduct) return null;
    return storeProducts.find((p) => p.id === activeProduct.id) ?? activeProduct;
  }, [activeProduct, storeProducts]);

  const defaultReviewAuthorName = useMemo(() => {
    if (customerProfile.fullName.trim()) return customerProfile.fullName.trim();
    if (authUser?.email) return authUser.email.split('@')[0];
    return '';
  }, [customerProfile.fullName, authUser?.email]);

  const handleOpenProductModal = (product: Product, jumpToReviews = false) => {
    setOpenProductToReviews(jumpToReviews);
    setActiveProduct(product);
  };

  const handleReviewAdded = (review: ProductReview, savedToDatabase: boolean) => {
    setReviewsByProduct((curr) => ({
      ...curr,
      [review.productId]: [review, ...(curr[review.productId] ?? [])],
    }));
    showToast(
      savedToDatabase
        ? 'Thank you! Your review has been posted.'
        : 'Review posted locally — run schema.sql to sync across devices.'
    );
  };

  const handleReviewDeleted = (productId: string, reviewId: string) => {
    setReviewsByProduct((curr) => ({
      ...curr,
      [productId]: (curr[productId] ?? []).filter((r) => r.id !== reviewId),
    }));
    showToast('Review removed');
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const comparedProducts = compareIds
    .map((id) => storeProducts.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));
  const wishlistProducts = wishlistIds
    .map((id) => storeProducts.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  const handleProfileSaved = (nextProfile: CustomerProfile) => {
    setCustomerProfile(nextProfile);
    setSelectedZone(nextProfile.zone);
    showToast('Profile saved');
  };

  if (route === '/login') {
    return (
      <SignIn
        initialEmail={signupPrefillEmail}
        successMessage={signupSuccessMessage}
        onSuccess={handleAuthSuccess}
        onNavigate={navigate}
      />
    );
  }

  if (route === '/signup') {
    return (
      <SignUp
        onSignUpComplete={handleSignUpComplete}
        onNavigate={navigate}
      />
    );
  }

  if (route === '/profile') {
    return (
      <>
        <Profile
          user={authUser}
          profile={customerProfile}
          orders={orders}
          wishlistProducts={wishlistProducts}
          onProfileSaved={handleProfileSaved}
          onNavigate={navigate}
          onSignOut={async () => {
            await handleSignOut();
            navigate('/');
          }}
          onTrackOrder={(orderId) => handleOpenTrack(orderId)}
          onAddToCart={(product) => handleAddToCart(product)}
          onRemoveWishlist={handleToggleWishlist}
          onOpenProduct={(product) => setActiveProduct(product)}
        />
        <TrackOrderModal
          key={`track-${trackInitialId}-${trackOpen}`}
          isOpen={trackOpen}
          orders={orders}
          initialOrderId={trackInitialId}
          settings={storefrontSettings.trackOrder}
          onClose={() => setTrackOpen(false)}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-on-background text-white px-5 py-2.5 rounded-xl text-sm font-medium shadow-xl pointer-events-none"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  if (route === '/admin/signup') {
    return (
      <AdminSignUp
        onSuccess={() => {
          setIsAdmin(true);
          navigate('/admin');
        }}
        onSignUpComplete={handleAdminSignUpComplete}
        onNavigate={navigate}
      />
    );
  }

  if (route === '/admin/login') {
    return (
      <AdminSignIn
        initialEmail={adminPrefillEmail}
        successMessage={adminSuccessMessage}
        onSuccess={() => {
          setAdminPrefillEmail('');
          setAdminSuccessMessage('');
          setIsAdmin(true);
          navigate('/admin');
        }}
        onNavigate={navigate}
      />
    );
  }

  if (route === '/admin') {
    return (
      <Admin
        catalogProducts={PRODUCTS}
        storefrontSettings={storefrontSettings}
        onStorefrontSettingsSaved={setStorefrontSettings}
        onProductsChanged={setDbProducts}
        onNavigate={navigate}
        onSignOut={async () => {
          await handleSignOut();
          navigate('/admin/login');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <Header
        cartCount={cartCount}
        userEmail={authUser?.email ?? null}
        isAdmin={isAdmin}
        onOpenCart={() => setCartOpen(true)}
        onOpenTrackOrder={() => handleOpenTrack(orders[0]?.id ?? 'ZED-1042')}
        onOpenSell={() => setSellOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
        onOpenAuth={() => navigate('/login')}
        onOpenProfile={() => navigate('/profile')}
        onOpenAdmin={() => navigate('/admin')}
        onSignOut={handleSignOut}
        onJumpToCategories={() => scrollToElement('categories')}
        onJumpToDeals={() => scrollToElement('deals')}
      />

      <main className="flex-1">
        <HeroSection
          onStartShopping={() => scrollToElement('deals')}
          onViewDeals={() => handleSelectCategory('all')}
        />

        <CategoryBento
          settings={storefrontSettings.categories}
          onSelectCategory={handleSelectCategory}
        />

        <CatalogSection
          products={storeProducts}
          selectedCategory={selectedCategory}
          searchQuery={searchQuery}
          wishlistIds={wishlistIds}
          compareIds={compareIds}
          dealsSettings={storefrontSettings.deals}
          onCategoryChange={setSelectedCategory}
          onSearchChange={setSearchQuery}
          onToggleWishlist={handleToggleWishlist}
          onToggleCompare={handleToggleCompare}
          onOpenCompare={() => setCompareOpen(true)}
          onAddToCart={(product) => handleAddToCart(product)}
          onOpenProduct={(product) => handleOpenProductModal(product, false)}
          onOpenProductReviews={(product) => handleOpenProductModal(product, true)}
          recentlyAddedId={recentlyAddedId}
        />

        <FeaturesSection />

        <TrustAndMomoSection
          selectedZone={selectedZone}
          onSelectZone={(z) => {
            setSelectedZone(z);
            showToast(`Shipping zone updated`);
          }}
        />

        <ReviewsAndFooter
          helpSettings={storefrontSettings.help}
          dealsSettings={storefrontSettings.deals}
          onOpenTrackOrder={() =>
            handleOpenTrack(orders[0]?.id ?? storefrontSettings.trackOrder.sampleOrderId)
          }
          onOpenSell={() => setSellOpen(true)}
          onOpenHelp={() => setHelpOpen(true)}
          onOpenAdminLogin={() => navigate('/admin/login')}
          onJumpToShipping={() => scrollToElement('shipping')}
          onApplyPromoCode={(code) => {
            setPromoCode(code);
            showToast(`Promo code ${code} applied to cart`);
          }}
        />
      </main>

      {/* Slide-over Cart & Checkout */}
      <CartDrawer
        isOpen={cartOpen}
        items={cart}
        products={storeProducts}
        selectedZone={selectedZone}
        promoCode={promoCode}
        promoConfig={{
          code: storefrontSettings.deals.promoCode,
          discount: storefrontSettings.deals.promoDiscount,
          minOrder: storefrontSettings.deals.promoMinOrder,
        }}
        customerProfile={authUser ? customerProfile : undefined}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onZoneChange={setSelectedZone}
        onPromoChange={setPromoCode}
        onPlaceOrder={handlePlaceOrder}
        onTrackOrder={(orderId) => handleOpenTrack(orderId)}
      />

      {/* Interactive Modals */}
      <ProductModal
        key={`${resolvedActiveProduct?.id ?? 'closed'}-${openProductToReviews}`}
        product={resolvedActiveProduct}
        isWishlisted={
          resolvedActiveProduct ? wishlistIds.includes(resolvedActiveProduct.id) : false
        }
        isCompared={
          resolvedActiveProduct ? compareIds.includes(resolvedActiveProduct.id) : false
        }
        reviews={
          resolvedActiveProduct ? (reviewsByProduct[resolvedActiveProduct.id] ?? []) : []
        }
        defaultAuthorName={defaultReviewAuthorName}
        currentUserId={authUser?.id ?? null}
        isAdmin={isAdmin}
        initialOpenReviews={openProductToReviews}
        onClose={() => {
          setActiveProduct(null);
          setOpenProductToReviews(false);
        }}
        onToggleWishlist={handleToggleWishlist}
        onToggleCompare={handleToggleCompare}
        onAddToCart={handleAddToCart}
        onReviewAdded={handleReviewAdded}
        onReviewDeleted={handleReviewDeleted}
      />

      <CompareTray
        products={comparedProducts}
        onRemove={(id) => handleToggleCompare(id)}
        onClear={() => {
          setCompareIds([]);
          showToast('Comparison cleared');
          const userId = authUserIdRef.current;
          if (userId) {
            void clearCompareItems(userId).catch(() => {
              showToast('Could not clear comparison list');
            });
          }
        }}
        onOpenCompare={() => setCompareOpen(true)}
      />

      <CompareModal
        isOpen={compareOpen}
        selectedProducts={comparedProducts}
        allProducts={storeProducts}
        recentlyAddedId={recentlyAddedId}
        onClose={() => setCompareOpen(false)}
        onRemove={(id) => handleToggleCompare(id)}
        onAddProduct={(id) => handleToggleCompare(id)}
        onAddToCart={(product) => handleAddToCart(product)}
        onOpenProduct={(product) => setActiveProduct(product)}
      />

      <TrackOrderModal
        key={`track-${trackInitialId}-${trackOpen}`}
        isOpen={trackOpen}
        orders={orders}
        initialOrderId={trackInitialId}
        settings={storefrontSettings.trackOrder}
        onClose={() => setTrackOpen(false)}
      />

      <SellModal
        isOpen={sellOpen}
        userId={authUser?.id ?? null}
        settings={storefrontSettings.sell}
        onClose={() => setSellOpen(false)}
      />

      <HelpModal
        isOpen={helpOpen}
        settings={storefrontSettings.help}
        onClose={() => setHelpOpen(false)}
      />

      {/* Subtle Toast Confirmation */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 -translate-x-1/2 z-50 bg-on-background text-white px-5 py-2.5 rounded-xl text-sm font-medium shadow-xl pointer-events-none transition-all duration-200 ${
            comparedProducts.length > 0 ? 'bottom-22' : 'bottom-6'
          }`}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
