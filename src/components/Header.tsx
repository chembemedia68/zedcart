import { useEffect, useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';

interface HeaderProps {
  cartCount: number;
  userEmail: string | null;
  isAdmin?: boolean;
  onOpenCart: () => void;
  onOpenTrackOrder: () => void;
  onOpenSell: () => void;
  onOpenHelp: () => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onOpenAdmin?: () => void;
  onSignOut: () => void;
  onJumpToCategories: () => void;
  onJumpToDeals: () => void;
}

export function Header({
  cartCount,
  userEmail,
  isAdmin = false,
  onOpenCart,
  onOpenTrackOrder,
  onOpenSell,
  onOpenHelp,
  onOpenAuth,
  onOpenProfile,
  onOpenAdmin,
  onSignOut,
  onJumpToCategories,
  onJumpToDeals,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItemClass =
    'relative text-sm font-medium text-on-surface-variant hover:text-on-background transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer py-1 after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[1.5px] after:bg-primary after:scale-x-0 hover:after:scale-x-100 after:origin-left after:transition-transform after:duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded-sm';

  const handleMobileAction = (fn: () => void) => {
    setMobileOpen(false);
    fn();
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-200 border-b ${
        scrolled
          ? 'bg-surface-lowest/95 backdrop-blur-md border-outline-variant/70 shadow-[0_1px_12px_rgba(17,24,28,0.04)]'
          : 'bg-surface border-outline-variant/40'
      }`}
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-6 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          className="font-display text-[1.35rem] font-extrabold tracking-[-0.03em] text-primary whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary rounded"
        >
          ZedCart
        </a>

        {/* Zone 2: Concise Single-Line Navigation Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-5 lg:gap-7"
        >
          <button
            type="button"
            onClick={onJumpToCategories}
            className={navItemClass}
          >
            Categories
          </button>
          <button
            type="button"
            onClick={onJumpToDeals}
            className={navItemClass}
          >
            Deals
          </button>
          <button
            type="button"
            onClick={onOpenTrackOrder}
            className={navItemClass}
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={onOpenSell}
            className={navItemClass}
          >
            Sell
          </button>
          <button
            type="button"
            onClick={onOpenHelp}
            className={navItemClass}
          >
            Help
          </button>
          <span className="h-4 w-px bg-outline-variant/70 hidden lg:block" aria-hidden="true" />
          {userEmail ? (
            <>
              {isAdmin && onOpenAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className={`${navItemClass} text-secondary hover:text-secondary font-semibold after:bg-secondary`}
                >
                  Admin
                </button>
              )}
              <button
                type="button"
                onClick={onOpenProfile}
                title={`View profile (${userEmail})`}
                className={`${navItemClass} text-primary hover:text-primary font-semibold`}
              >
                Profile
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className={`${navItemClass} text-primary hover:text-primary font-semibold`}
            >
              Sign In
            </button>
          )}
        </nav>

        {/* Zone 3: Single Primary Action (Cart) + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping cart with ${cartCount} items`}
            className="inline-flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-primary-container active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={2} />
            <span>Cart</span>
            <span className="tabular-nums text-primary-fixed font-bold text-xs pl-1 border-l border-white/25">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation sheet */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-outline-variant/40 bg-surface-lowest px-4 py-3 flex flex-col gap-1"
        >
          <button
            type="button"
            onClick={() => handleMobileAction(onJumpToCategories)}
            className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-low"
          >
            Shop Categories
          </button>
          <button
            type="button"
            onClick={() => handleMobileAction(onJumpToDeals)}
            className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-low"
          >
            Hot Deals
          </button>
          <button
            type="button"
            onClick={() => handleMobileAction(onOpenTrackOrder)}
            className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-low"
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={() => handleMobileAction(onOpenSell)}
            className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-low"
          >
            Sell on ZedCart
          </button>
          <button
            type="button"
            onClick={() => handleMobileAction(onOpenHelp)}
            className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-low"
          >
            Help & Support
          </button>
          {userEmail ? (
            <>
              {isAdmin && onOpenAdmin && (
                <button
                  type="button"
                  onClick={() => handleMobileAction(onOpenAdmin)}
                  className="text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-secondary hover:bg-surface-low"
                >
                  Admin Console
                </button>
              )}
              <button
                type="button"
                onClick={() => handleMobileAction(onOpenProfile)}
                className="text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-primary hover:bg-surface-low"
              >
                My Profile
              </button>
              <button
                type="button"
                onClick={() => handleMobileAction(onSignOut)}
                className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-low"
              >
                Sign Out ({userEmail})
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => handleMobileAction(onOpenAuth)}
              className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-primary hover:bg-surface-low"
            >
              Sign In / Sign Up
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
