import analyticsConfig from '../../api/_lib/analytics-config.json';
import type { Product } from '@/data/catalog';
import { siteOrigin } from '@/lib/seo';
import { requestedVariant } from '@/lib/variants';

const measurementOverride = import.meta.env.VITE_GA4_MEASUREMENT_ID?.trim();
const storeHosts = new Set([new URL(siteOrigin).hostname, new URL(siteOrigin).hostname.replace(/^www\./, '')]);

function activeMeasurementId() {
  if (typeof window === 'undefined') return undefined;
  const id = measurementOverride || (storeHosts.has(window.location.hostname) ? analyticsConfig.measurementId : undefined);
  return id && /^G-[A-Z0-9]+$/.test(id) ? id : undefined;
}
export const preferencesKey = 'marianela-cookie-preferences';

type GtagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

const campaignKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_term', 'utm_content'];
let landingCampaign: URLSearchParams | undefined;

export function rememberAnalyticsCampaign(search: string) {
  const query = new URLSearchParams(search);
  const campaign = new URLSearchParams();
  for (const key of campaignKeys) {
    const value = query.get(key)?.trim();
    if (value && /^[\p{L}\p{N} _.-]{1,100}$/u.test(value) && !/\d{7}|(?:gmail|hotmail|outlook|yahoo)\./i.test(value)) {
      campaign.set(key, value);
    }
  }
  if (campaign.size) landingCampaign = campaign;
}

function permitted() {
  try {
    return JSON.parse(localStorage.getItem(preferencesKey) || 'null')?.analytics === true;
  } catch {
    return false;
  }
}

export function updateAnalyticsConsent(allowed: boolean) {
  const measurementId = activeMeasurementId();
  if (measurementId) {
    Reflect.set(window, `ga-disable-${measurementId}`, !allowed);
    (window as GtagWindow).gtag?.('consent', 'update', { analytics_storage: allowed ? 'granted' : 'denied' });
  }
}

export function track(name: string, fields: Record<string, unknown> = {}) {
  const measurementId = activeMeasurementId();
  if (!measurementId || !permitted()) return false;
  const browser = window as GtagWindow;
  const pageLocation = new URL(siteOrigin);
  pageLocation.pathname = window.location.pathname;
  if (name === 'page_view' && landingCampaign) {
    pageLocation.search = landingCampaign.toString();
    landingCampaign = undefined;
  }
  let pageReferrer = '';
  if (document.referrer) {
    try { pageReferrer = new URL(document.referrer).origin; } catch { /* Omit malformed referrers. */ }
  }
  if (!browser.gtag) {
    browser.dataLayer ??= [];
    browser.gtag = function () {
      // The Google tag reads the arguments object from the data layer.
      // eslint-disable-next-line prefer-rest-params
      browser.dataLayer!.push(arguments);
    };
    Reflect.set(window, `ga-disable-${measurementId}`, false);
    browser.gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    });
    browser.gtag('js', new Date());
    browser.gtag('config', measurementId, {
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      page_location: pageLocation.href, page_referrer: pageReferrer,
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.append(script);
  }
  browser.gtag('event', name, {
    ...fields,
    page_location: pageLocation.href,
    page_referrer: pageReferrer,
    page_title: document.title,
  });
  return true;
}

export function checkoutAnalyticsClientId(): Promise<string | undefined> {
  const tag = typeof window !== 'undefined' ? (window as GtagWindow).gtag : undefined;
  const measurementId = activeMeasurementId();
  if (!measurementId || !tag || !permitted()) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const timeout = window.setTimeout(() => resolve(undefined), 250);
    tag('get', measurementId, 'client_id', (id: unknown) => {
      window.clearTimeout(timeout);
      resolve(typeof id === 'string' && /^\d{1,12}\.\d{1,12}$/.test(id) && permitted() ? id : undefined);
    });
  });
}

export function analyticItem(product: Product, quantity = 1, variant?: string) {
  const selected = requestedVariant(product, variant);
  return {
    item_id: variant?.split('/').pop() || product.id,
    item_name: product.name,
    item_category: product.category,
    item_brand: 'Marianela Vieira',
    price: selected?.price ?? product.price,
    quantity,
  };
}
