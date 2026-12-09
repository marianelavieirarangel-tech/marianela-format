import { useEffect, useState, useRef } from 'react';
import { Routes, Route, useParams, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import CategoryGrid from '@/components/CategoryGrid';
import FeaturedProducts from '@/components/FeaturedProducts';
import EditorialBanner from '@/components/EditorialBanner';
import CategoryProducts from '@/components/CategoryProducts';
import ProductDetail from '@/components/ProductDetail';
import CheckoutPage from '@/components/CheckoutPage';
import Footer from '@/components/Footer';
import NewsletterPopup from '@/components/NewsletterPopup';
import QuickAddModal, { type CartItem } from '@/components/QuickAddModal';
import CartDrawer from '@/components/CartDrawer';
import SearchOverlay from '@/components/SearchOverlay';
import WishlistDrawer from '@/components/WishlistDrawer';
import InfoPage from '@/components/InfoPage';
import CookiePreferences from '@/components/CookiePreferences';
import GroupTripsPage from '@/components/GroupTripsPage';
import type { Product } from '@/data/catalog';
import { categorySlugs, navLinks, womenSubcategories, hiddenCategoryNames } from '@/data/catalog';
import { newsletterSubscribed, rememberNewsletterSubscription } from '@/lib/newsletter';
import { type CurrencyCode } from '@/lib/currency';
import { type LanguageCode, languageOptions } from '@/lib/language';
import { createShopifyCheckout, fetchShopifyProducts, isShopifyEnabled } from '@/lib/shopify';

const CART_STORAGE_KEY = 'marianela-cart';
const CART_DURATION_MS = 60 * 60 * 1000;
const CART_ID_STORAGE_KEY = 'marianela-cart-id';
const WISHLIST_STORAGE_KEY = 'marianela-wishlist';
const LANGUAGE_STORAGE_KEY = 'marianela-language';

const NO_INDEX_PATHS = [
  '/pages/envios-y-devoluciones',
  '/pages/guia-de-tallas',
  '/pages/cuidado-de-prendas',
  '/pages/preguntas-frecuentes',
  '/pages/contacto',
  '/pages/nuestra-historia',
  '/pages/sostenibilidad',
  '/pages/boutiques',
  '/pages/trabaja-con-nosotros',
  '/pages/terms-of-service',
  '/pages/privacy-policy',
  '/pages/cookie-policy',
  '/pages/legal-notice',
  '/pages/refund-policy',
  '/policies/terms-of-service',
  '/policies/privacy-policy',
  '/policies/cookie-policy',
  '/policies/legal-notice',
  '/policies/refund-policy',
  '/policies/envios-y-devoluciones',
];

function readStoredCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) || 'null');
    if (Array.isArray(stored)) return stored;
    if (stored && Array.isArray(stored.items) && Date.now() - stored.savedAt < CART_DURATION_MS) return stored.items;
    if (stored?.savedAt) window.localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  } catch {
    return [];
  }
}

function readStoredCartId(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(CART_ID_STORAGE_KEY);
}

function readStoredWishlist(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const stored = JSON.parse(window.localStorage.getItem(WISHLIST_STORAGE_KEY) || '[]');
    return new Set(Array.isArray(stored) ? stored : []);
  } catch {
    return new Set();
  }
}

function readStoredLanguage(): LanguageCode {
  if (typeof window === 'undefined') return 'es';
  const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY) as LanguageCode | null;
  return stored && languageOptions.includes(stored) ? stored : 'es';
}

export default function App() {
  const location = useLocation();
  const [quickAddProduct, setQuickAddProduct] = useState<Product | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [subscribed, setSubscribed] = useState(newsletterSubscribed);
  const [searchOpen, setSearchOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>(readStoredCart);
  const [cartId, setCartId] = useState<string | null>(readStoredCartId);
  const [wishlist, setWishlist] = useState<Set<string>>(readStoredWishlist);
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [currency, setCurrency] = useState<CurrencyCode>('PEN');
  const [language, setLanguage] = useState<LanguageCode>(readStoredLanguage);
  const prevPathRef = useRef<string>(location.pathname);

  useEffect(() => {
    prevPathRef.current = location.pathname;
  }, [location.pathname]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname]);

  useEffect(() => {
    const shouldNoIndex = NO_INDEX_PATHS.includes(location.pathname) ||
      location.pathname.startsWith('/pages/') ||
      location.pathname.startsWith('/policies/');

    let robotsMeta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.setAttribute('name', 'robots');
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute('content', shouldNoIndex ? 'noindex, follow' : 'index, follow');

    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }

    const canonicalUrl = location.pathname === '/'
      ? 'https://marianelavieira.com/'
      : `https://marianelavieira.com${location.pathname}`;
    canonicalLink.setAttribute('href', canonicalUrl);
  }, [location.pathname]);

  useEffect(() => {
    if (cart.length) {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items: cart, savedAt: Date.now() }));
    } else {
      window.localStorage.removeItem(CART_STORAGE_KEY);
    }
  }, [cart]);

  useEffect(() => {
    if (cartId) window.localStorage.setItem(CART_ID_STORAGE_KEY, cartId);
    else window.localStorage.removeItem(CART_ID_STORAGE_KEY);
  }, [cartId]);

  useEffect(() => {
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify([...wishlist]));
  }, [wishlist]);

  useEffect(() => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    if (!isShopifyEnabled()) {
      setCatalogError('El catálogo de Shopify no está configurado.');
      return;
    }
    fetchShopifyProducts()
      .then((shopifyProducts) => {
        const filteredShopifyProducts = shopifyProducts.filter((product) => !hiddenCategoryNames.has(product.category));
        if (filteredShopifyProducts.length === 0) {
          throw new Error('Shopify no devolvió productos publicados.');
        }
        setCatalogProducts(filteredShopifyProducts);
      })
      .catch((error) => {
        const message = error instanceof Error ? error.message : 'Error desconocido de Shopify.';
        setCatalogError(message);
        console.error('No se pudo cargar el catálogo de Shopify:', error);
      });
  }, []);

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const handleAddToCart = (item: CartItem) => {
    setCart((prev) => {
      const existing = prev.findIndex(
        (i) => i.product.id === item.product.id && i.size === item.size && i.color === item.color
      );
      if (existing >= 0) {
        const next = [...prev];
        next[existing] = { ...next[existing], quantity: next[existing].quantity + item.quantity };
        return next;
      }
      return [...prev, item];
    });
    setCartOpen(true);
    if (selectedProduct) {
      setSelectedProduct(null);
    }
  };

  const handleUpdateQty = (index: number, qty: number) => {
    setCart((prev) => prev.map((item, i) => (i === index ? { ...item, quantity: qty } : item)));
  };

  const handleRemove = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleWishlist = (id: string) => {
    setWishlist((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openQuickAdd = (product: Product) => {
    setSelectedProduct(product);
  };

  const handleDirectCheckout = async () => {
    if (!cart.length) return;
    const items = cart.map((item) => ({
      variantId: item.product.shopifyVariantId,
      quantity: item.quantity,
    }));
    if (items.some((item) => !item.variantId)) {
      throw new Error('Este producto no tiene una variante de Shopify disponible.');
    }
    const checkout = await createShopifyCheckout(items, cartId);
    if (checkout.cartId && checkout.cartId !== cartId) setCartId(checkout.cartId);
    window.location.href = checkout.checkoutUrl;
  };

  function ProductPage() {
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const product = catalogProducts.find((p) => p.id === id);
    if (!product) return <div className="p-8">Producto no encontrado.</div>;
    return (
      <ProductDetail
        product={product}
        currency={currency}
        onAddToCart={handleAddToCart}
        isWishlisted={wishlist.has(product.id)}
        onToggleWishlist={toggleWishlist}
        language={language}
        initialColor={searchParams.get('color') ?? undefined}
      />
    );
  }

  function CategoryRoute() {
    const { slug } = useParams();
    const navigate = useNavigate();
    const deslug = (s = '') =>
      s
        .toString()
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    // try to match existing category names first
    const candidates = [...womenSubcategories, ...navLinks.map((n) => n.label)];
    const match = candidates.find((c) => (categorySlugs[c] ?? c) === slug);
    const categoryName = slug === 'coleccion-2026' ? 'Colección 2026' : (match || deslug(slug));

    return (
      <CategoryProducts
        categoryName={categoryName}
        products={catalogProducts}
        currency={currency}
        onQuickAdd={openQuickAdd}
        onToggleWishlist={toggleWishlist}
        wishlist={wishlist}
        onBack={() => navigate(-1)}
        language={language}
      />
    );
  }

  const newsletter = {
    subscribed,
    onSubscribed: () => {
      setSubscribed(true);
      rememberNewsletterSubscription();
    },
  };

  const homeContent = (
    <>
      {catalogError && (
        <div className="bg-blush-100 px-6 py-3 text-center text-sm text-ink-800">
          No se pudo cargar Shopify: {catalogError}. Mostrando catálogo de respaldo.
        </div>
      )}
      <Hero language={language} />
      <CategoryGrid language={language} />
      <FeaturedProducts language={language} products={catalogProducts} currency={currency} onQuickAdd={openQuickAdd} onToggleWishlist={toggleWishlist} wishlist={wishlist} />
      <EditorialBanner language={language} />
    </>
  );

  return (
    <div className="min-h-screen bg-white">
      <Header
        cartCount={cartCount}
        currency={currency}
        language={language}
        onCurrencyChange={setCurrency}
        onLanguageChange={setLanguage}
        onOpenCart={() => setCartOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
      />

      <main className={`${
        location.pathname === '/' || location.pathname === '/pages/viajes-grupales' || location.pathname === '/collections/coleccion-2026'
          ? 'pt-0'
          : location.pathname.startsWith('/product/')
            ? 'pt-[109px] lg:pt-[121px]'
            : 'pt-[128px] lg:pt-[140px]'
      }`}>
        <div
          key={location.pathname}
          className={`page-route-enter ${location.pathname === '/pages/viajes-grupales' ? 'page-route-immersive' : ''}`}
        >
        <Routes>
          <Route
            path="/"
            element={checkoutOpen ? (
                <CheckoutPage
                  items={cart}
                  currency={currency}
                  onClose={() => setCheckoutOpen(false)}
                  onUpdateQty={handleUpdateQty}
                  onRemove={handleRemove}
                />
              ) : (
                homeContent
              )}
          />

          <Route path="/category/:slug" element={<CategoryRoute />} />
          <Route path="/collections/:slug" element={<CategoryRoute />} />
          <Route path="/collection/:slug" element={<CategoryRoute />} />
          <Route path="/:slug" element={<CategoryRoute />} />

          <Route path="/product/:id" element={<ProductPage />} />
          <Route path="/pages/viajes-grupales" element={<GroupTripsPage language={language} />} />
          <Route path="/pages/:slug" element={<InfoPage />} />
          <Route path="/policies/:slug" element={<InfoPage />} />
        </Routes>
        </div>
      </main>

      <Footer language={language} newsletter={newsletter} />
      <NewsletterPopup
        language={language}
        enabled={location.pathname === '/' && !checkoutOpen && !cartOpen && !searchOpen && !wishlistOpen && !quickAddProduct}
        {...newsletter}
      />

      {/* Overlays */}
      <QuickAddModal
        product={quickAddProduct}
        currency={currency}
        onClose={() => setQuickAddProduct(null)}
        onAddToCart={handleAddToCart}
      />
      <CartDrawer
        open={cartOpen}
        items={cart}
        currency={currency}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemove}
        onCheckout={handleDirectCheckout}
        language={language}
      />
      <SearchOverlay
        products={catalogProducts}
        open={searchOpen}
        currency={currency}
        onClose={() => setSearchOpen(false)}
        onSelect={(p) => {
          setSearchOpen(false);
          setQuickAddProduct(p);
        }}
      />
      <WishlistDrawer
        products={catalogProducts}
        open={wishlistOpen}
        wishlist={wishlist}
        currency={currency}
        onClose={() => setWishlistOpen(false)}
        language={language}
        onSelect={(p) => {
          setWishlistOpen(false);
          setQuickAddProduct(p);
        }}
      />
      {!checkoutOpen && location.pathname === '/' && <CookiePreferences />}
    </div>
  );
}
