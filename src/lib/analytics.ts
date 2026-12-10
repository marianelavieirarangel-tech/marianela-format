import type { Product } from '@/data/catalog';
import { siteOrigin } from '@/lib/seo';

const measurementId = import.meta.env.VITE_GA4_MEASUREMENT_ID?.trim();
const measurementConfigured = Boolean(measurementId && /^G-[A-Z0-9]+$/.test(measurementId));
export const preferencesKey = 'marianela-cookie-preferences';

type GtagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

function permitted() {
  try {
    return JSON.parse(localStorage.getItem(preferencesKey) || 'null')?.analytics === true;
  } catch {
    return false;
  }
}

export function updateAnalyticsConsent(allowed: boolean) {
  if (measurementId && typeof window !== 'undefined') {
    Reflect.set(window, `ga-disable-${measurementId}`, !allowed);
  }
}

export function track(name: string, fields: Record<string, unknown> = {}) {
  if (!measurementConfigured || !permitted()) return false;
  const browser = window as GtagWindow;
  if (!browser.gtag) {
    browser.dataLayer ??= [];
    browser.gtag = function () {
      // The Google tag reads the arguments object from the data layer.
      // eslint-disable-next-line prefer-rest-params
      browser.dataLayer!.push(arguments);
    };
    updateAnalyticsConsent(true);
    browser.gtag('js', new Date());
    browser.gtag('config', measurementId, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.append(script);
  }
  browser.gtag('event', name, {
    ...fields,
    page_location: siteOrigin + window.location.pathname,
    page_title: document.title,
  });
  return true;
}

export function checkoutAnalyticsClientId(): Promise<string | undefined> {
  const tag = typeof window !== 'undefined' ? (window as GtagWindow).gtag : undefined;
  if (!measurementConfigured || !tag || !permitted()) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const timeout = window.setTimeout(() => resolve(undefined), 250);
    tag('get', measurementId, 'client_id', (id: unknown) => {
      window.clearTimeout(timeout);
      resolve(typeof id === 'string' && /^\d{1,12}\.\d{1,12}$/.test(id) && permitted() ? id : undefined);
    });
  });
}

export function analyticItem(product: Product, quantity = 1, variant?: string) {
  return {
    item_id: variant?.split('/').pop() || product.id,
    item_name: product.name,
    item_category: product.category,
    item_brand: 'Marianela Vieira',
    price: product.price,
    quantity,
  };
}
