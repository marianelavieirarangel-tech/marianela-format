import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, Routes, Route, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import CategoryGrid from '@/components/CategoryGrid';
import FeaturedProducts from '@/components/FeaturedProducts';
import EditorialBanner from '@/components/EditorialBanner';
import CategoryProducts, { type CatalogView } from '@/components/CategoryProducts';
import ProductDetail from '@/components/ProductDetail';
import CheckoutPage from '@/components/CheckoutPage';
import Footer from '@/components/Footer';
import NewsletterPopup from '@/components/NewsletterPopup';
import QuickAddModal, { type CartItem } from '@/components/QuickAddModal';
import InfoPage from '@/components/InfoPage';
import GroupTripsPage from '@/components/GroupTripsPage';
import CookiePreferences from '@/components/CookiePreferences';
import type { Product } from '@/data/catalog';
import { hiddenCategoryNames } from '@/data/catalog';
import { newsletterSubscribed, rememberNewsletterSubscription } from '@/lib/newsletter';
import { type CurrencyCode } from '@/lib/currency';
import { type LanguageCode, languageOptions } from '@/lib/language';
import { createShopifyCheckout, fetchShopifyProducts } from '@/lib/shopify';

import { categoryProducts, getPage, publishedSpecialtyCollections, siteOrigin } from '@/lib/seo';
import { analyticItem, rememberAnalyticsCampaign, track } from '@/lib/analytics';
import { relatedProducts } from '@/lib/product-presentation';
import { checkoutVariant, requestedVariant, selectVariant } from '@/lib/variants';

const CartDrawer = lazy(() => import('@/components/CartDrawer'));
const SearchOverlay = lazy(() => import('@/components/SearchOverlay'));
const WishlistDrawer = lazy(() => import('@/components/WishlistDrawer'));

const CART_STORAGE_KEY = 'marianela-cart';
const CART_DURATION_MS = 60 * 60 * 1000;
const CART_ID_STORAGE_KEY = 'marianela-cart-id';
const WISHLIST_STORAGE_KEY = 'marianela-wishlist';
const LANGUAGE_STORAGE_KEY = 'marianela-language';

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

export default function App({ initialProducts, partialCatalog = false }: { initialProducts?: Product[]; partialCatalog?: boolean }) {
  const location = useLocation();
  const initialPath = useRef(location.pathname);
  const collectionViews = useRef(new Map<string, CatalogView>());
  const [quickAddProduct, setQuickAddProduct] = useState<Product | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartId, setCartId] = useState<string | null>(null);
  const [wishlist, setWishlist] = useState<Set<string>>(() => new Set());
  const [catalogProducts, setCatalogProducts] = useState<Product[]>(initialProducts ?? []);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [fullCatalogLoaded, setFullCatalogLoaded] = useState(Boolean(initialProducts) && !partialCatalog);
  const [currency, setCurrency] = useState<CurrencyCode>('PEN');
  const [language, setLanguage] = useState<LanguageCode>('es');
  const [storageLoaded, setStorageLoaded] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const page = getPage(location.pathname, catalogProducts);
  const navigatingWithPartialCatalog = partialCatalog && !fullCatalogLoaded && location.pathname !== initialPath.current;
  const needsCatalog = !initialProducts || navigatingWithPartialCatalog || (partialCatalog && (searchOpen || wishlistOpen));

  useEffect(() => {
    setCart(readStoredCart());
    setCartId(readStoredCartId());
    setWishlist(readStoredWishlist());
    setLanguage(readStoredLanguage());
    setSubscribed(newsletterSubscribed());
    setStorageLoaded(true);
  }, []);

  const isCollection = Boolean(page.category);
  useEffect(() => {
    if (!isCollection) window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [location.pathname, isCollection]);

  useEffect(() => {
    if (navigatingWithPartialCatalog) return;
    document.title = page.title;
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = siteOrigin + page.path;
    const meta = (key: string, value: string) => {
      document.querySelector(`meta[name="${key}"], meta[property="${key}"]`)?.setAttribute('content', value);
    };
    meta('description', page.description);
    meta('robots', page.index ? 'index, follow' : 'noindex, follow');
    meta('og:title', page.title);
    meta('og:type', page.product ? 'product' : 'website');
    meta('og:description', page.description);
    meta('og:url', siteOrigin + page.path);
    meta('og:image', page.image);
    meta('og:image:alt', page.imageAlt);
    meta('twitter:title', page.title);
    meta('twitter:description', page.description);
    meta('twitter:image', page.image);
    if (document.body.dataset.serverPath !== page.path) {
      document.querySelector('#structured-data')?.remove();
    }
  }, [navigatingWithPartialCatalog, page.title, page.description, page.path, page.index, page.image, page.imageAlt, page.product]);

  const lastAnalyticsPath = useRef('');
  useEffect(() => {
    rememberAnalyticsCampaign(location.search);
  }, [location.search]);

  useEffect(() => {
    const trackPage = () => {
      if (navigatingWithPartialCatalog || (!initialProducts && catalogProducts.length === 0) || lastAnalyticsPath.current === page.path) return;
      if (!track('page_view')) return;
      lastAnalyticsPath.current = page.path;
      if (page.product) {
        const variant = requestedVariant(page.product, searchParams.get('variant') ?? undefined);
        const item = analyticItem(page.product, 1, variant?.id);
        track('view_item', { currency: variant?.currency || 'PEN', value: item.price, items: [item] });
      }
      if (page.category || page.path === '/') {
        const items = page.category ? categoryProducts(catalogProducts, page.category.name, page.category.collectionHandle) : catalogProducts.slice(0, 8);
        if (items.length) track('view_item_list', { item_list_id: page.path, items: items.map((item) => analyticItem(item)) });
      }
    };
    trackPage();
    window.addEventListener('marianela-analytics-consent', trackPage);
    return () => window.removeEventListener('marianela-analytics-consent', trackPage);
  }, [initialProducts, catalogProducts, navigatingWithPartialCatalog, page.path, page.product, page.category, searchParams]);

  useEffect(() => {
    if (!storageLoaded) return;
    if (cart.length) {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items: cart, savedAt: Date.now() }));
    } else {
      window.localStorage.removeItem(CART_STORAGE_KEY);
    }
  }, [cart, storageLoaded]);

  useEffect(() => {
    if (!storageLoaded) return;
    if (cartId) window.localStorage.setItem(CART_ID_STORAGE_KEY, cartId);
    else window.localStorage.removeItem(CART_ID_STORAGE_KEY);
  }, [cartId, storageLoaded]);

  useEffect(() => {
    if (!storageLoaded) return;
    window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify([...wishlist]));
  }, [wishlist, storageLoaded]);

  useEffect(() => {
    if (!storageLoaded) return;
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    document.documentElement.lang = language;
  }, [language, storageLoaded]);

  useEffect(() => {
    if (!needsCatalog || fullCatalogLoaded) return;
    let active = true;
    setCatalogError(null);
    fetchShopifyProducts()
      .then((shopifyProducts) => {
        if (!active) return;
        const filteredShopifyProducts = shopifyProducts.filter((product) => !hiddenCategoryNames.has(product.category));
        if (filteredShopifyProducts.length === 0) {
          throw new Error('Shopify no devolvió productos publicados.');
        }
        setCatalogProducts(filteredShopifyProducts);
        setFullCatalogLoaded(true);
      })
      .catch((error) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : 'Error desconocido de Shopify.';
        setCatalogError(message);
        console.error('No se pudo cargar el catálogo de Shopify:', error);
      });
    return () => { active = false; };
  }, [needsCatalog, fullCatalogLoaded]);

  const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0);

  const handleAddToCart = (selection: CartItem) => {
    const variant = selectVariant(selection.product, selection.size, selection.color);
    if (selection.product.variants?.length && !variant) return;
    const item = variant ? { ...selection, product: { ...selection.product, price: variant.price } } : selection;
    track('add_to_cart', { currency: 'PEN', value: item.product.price * item.quantity, items: [analyticItem(item.product, item.quantity, variant?.id)] });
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
    const item = cart[index];
    if (item && qty !== item.quantity) {
      const quantity = Math.abs(qty - item.quantity);
      track(qty > item.quantity ? 'add_to_cart' : 'remove_from_cart', {
        currency: 'PEN', value: item.product.price * quantity,
        items: [analyticItem(item.product, quantity, checkoutVariant(item.product, item.size, item.color))],
      });
    }
    setCart((prev) => prev.map((item, i) => (i === index ? { ...item, quantity: qty } : item)));
  };

  const handleRemove = (index: number) => {
    const item = cart[index];
    if (item) track('remove_from_cart', {
      currency: 'PEN', value: item.product.price * item.quantity,
      items: [analyticItem(item.product, item.quantity, checkoutVariant(item.product, item.size, item.color))],
    });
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
      variantId: checkoutVariant(catalogProducts.find((product) => product.id === item.product.id) ?? item.product, item.size, item.color),
      quantity: item.quantity,
    }));
    if (items.some((item) => !item.variantId)) {
      throw new Error('Este producto no tiene una variante de Shopify disponible.');
    }
    const checkout = await createShopifyCheckout(items, cartId);
    if (checkout.cartId && checkout.cartId !== cartId) setCartId(checkout.cartId);
    track('begin_checkout', {
      currency: 'PEN', value: cart.reduce((total, item) => total + item.product.price * item.quantity, 0),
      items: cart.map((item, index) => analyticItem(item.product, item.quantity, items[index].variantId)),
    });
    window.location.href = checkout.checkoutUrl;
  };

  const notFound = (
    <section className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="mb-5 font-serif text-5xl">Página no encontrada</h1>
      <Link to="/" className="underline underline-offset-4">Volver a la tienda</Link>
    </section>
  );

  const productPage = page.product ? (
    <ProductDetail
      product={page.product}
      related={relatedProducts(page.product, catalogProducts)}
      currency={currency}
      onAddToCart={handleAddToCart}
      isWishlisted={wishlist.has(page.product.id)}
      onToggleWishlist={toggleWishlist}
      language={language}
      initialColor={searchParams.get('color') ?? undefined}
      initialVariant={searchParams.get('variant') ?? undefined}
    />
  ) : notFound;

  const categoryPage = page.category ? (
    <CategoryProducts
      categoryKey={page.path}
      views={collectionViews.current}
      categoryName={page.category.name}
      collectionHandle={page.category.collectionHandle}
      description={page.category.description}
      products={catalogProducts}
      currency={currency}
      onToggleWishlist={toggleWishlist}
      wishlist={wishlist}
      onBack={() => navigate(-1)}
      language={language}
    />
  ) : notFound;

  const newsletter = {
    subscribed,
    onSubscribed: () => {
      setSubscribed(true);
      rememberNewsletterSubscription();
    },
  };

  const specialtyCollections = publishedSpecialtyCollections(catalogProducts);
  const homeContent = (
    <>
      {catalogError && (
        <div className="bg-blush-100 px-6 py-3 text-center text-sm text-ink-800">
          No se pudo cargar Shopify: {catalogError}. Mostrando catálogo de respaldo.
        </div>
      )}
      <Hero language={language} />
      <CategoryGrid language={language} />
      {specialtyCollections.length > 0 && <nav aria-label="Colecciones especializadas" className="mx-auto flex max-w-7xl flex-wrap gap-5 px-6 py-6 text-sm">
        {specialtyCollections.map((collection) => <Link key={collection.path} className="underline underline-offset-4" to={collection.path}>{collection.name}</Link>)}
      </nav>}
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
        onOpenCart={() => {
          if (!cartOpen) track('view_cart', {
            currency: 'PEN', value: cart.reduce((total, item) => total + item.product.price * item.quantity, 0),
            items: cart.map((item) => analyticItem(item.product, item.quantity, checkoutVariant(item.product, item.size, item.color))),
          });
          setCartOpen(true);
        }}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenWishlist={() => setWishlistOpen(true)}
      />

      <main className={`${
        location.pathname === '/' || location.pathname === '/pages/viajes-grupales' || location.pathname === '/collections/coleccion-2026'
          ? 'pt-0'
          : location.pathname.startsWith('/product/')
            ? 'pt-[var(--site-header-height)]'
            : 'pt-[calc(var(--site-header-height)+19px)]'
      }`}>
        <div
          key={location.pathname}
          className={`page-route-enter ${location.pathname === '/pages/viajes-grupales' ? 'page-route-immersive' : ''}`}
        >
        {navigatingWithPartialCatalog ? (
          <p role="status" className="mx-auto max-w-3xl px-6 py-20">
            {catalogError ? 'No se pudo cargar el catálogo. Actualiza la página para reintentar.' : 'Cargando catálogo…'}
          </p>
        ) : <Routes>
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

          <Route path="/category/:slug" element={categoryPage} />
          <Route path="/collections/:slug" element={categoryPage} />
          <Route path="/collection/:slug" element={categoryPage} />
          <Route path="/:slug" element={categoryPage} />

          <Route path="/product/:id" element={productPage} />
          <Route path="/products/:id" element={productPage} />
          <Route path="/pages/viajes-grupales" element={<GroupTripsPage language={language} />} />
          <Route path="/pages/:slug" element={page.status === 404 ? notFound : <InfoPage />} />
          <Route path="/policies/:slug" element={page.status === 404 ? notFound : <InfoPage />} />
          <Route path="*" element={notFound} />
        </Routes>}
        </div>
      </main>

      <Footer language={language} newsletter={newsletter} />
      <NewsletterPopup
        language={language}
        enabled={storageLoaded && location.pathname === '/' && !checkoutOpen && !cartOpen && !searchOpen && !wishlistOpen && !quickAddProduct}
        {...newsletter}
      />

      {/* Overlays */}
      <QuickAddModal
        product={quickAddProduct}
        currency={currency}
        onClose={() => setQuickAddProduct(null)}
        onAddToCart={handleAddToCart}
      />
      <Suspense fallback={null}>
      {cartOpen && <CartDrawer
        open={cartOpen}
        items={cart}
        currency={currency}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemove}
        onCheckout={handleDirectCheckout}
        language={language}
      />}
      {searchOpen && <SearchOverlay
        products={catalogProducts}
        open={searchOpen}
        loading={partialCatalog && !fullCatalogLoaded && !catalogError}
        error={partialCatalog && !fullCatalogLoaded && Boolean(catalogError)}
        currency={currency}
        onClose={() => setSearchOpen(false)}
        onSelect={(p) => {
          setSearchOpen(false);
          setQuickAddProduct(p);
        }}
      />}
      {wishlistOpen && <WishlistDrawer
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
      />}
      </Suspense>
      {!checkoutOpen && <CookiePreferences />}
    </div>
  );
}
