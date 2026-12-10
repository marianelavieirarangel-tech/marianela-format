/* Paste into the Shopify custom pixel for Marianela Vieira. */
(() => {
  const measurementId = 'G-MGFDKT8L7M';
  if (!/^G-[A-Z0-9]+$/.test(measurementId)) return;

  let configuredId;
  let consent = init.customerPrivacy?.analyticsProcessingAllowed === true;
  api.customerPrivacy.subscribe('visitorConsentCollected', (event) => {
    consent = event.customerPrivacy?.analyticsProcessingAllowed === true;
    window[`ga-disable-${measurementId}`] = !consent;
    if (configuredId) gtag('consent', 'update', { analytics_storage: consent ? 'granted' : 'denied' });
  });

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  const sent = new Set();

  function load(clientId) {
    if (!configuredId) {
      gtag('consent', 'default', {
        analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
      });
      gtag('js', new Date());
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
      document.head.appendChild(script);
    }
    if (configuredId !== clientId) {
      gtag('config', measurementId, {
        client_id: clientId,
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
      });
      configuredId = clientId;
    }
  }

  async function send(checkoutEvent, name) {
    const checkout = checkoutEvent.data?.checkout;
    const clientId = checkout?.attributes?.find(({ key }) => key === 'mv_analytics_client_id')?.value;
    const value = Number(checkout?.subtotalPrice?.amount);
    if (!consent || typeof clientId !== 'string' || !/^\d{1,12}\.\d{1,12}$/.test(clientId) ||
        !checkout?.token || !checkout.currencyCode || !Number.isFinite(value)) return;

    const key = `mv-ga4:${name}:${checkout.token}`;
    if (sent.has(key)) return;
    sent.add(key);
    const seen = await browser.sessionStorage.getItem(key).catch(() => null);
    if (seen || !consent) {
      if (!consent) sent.delete(key);
      return;
    }
    await browser.sessionStorage.setItem(key, '1').catch(() => {});
    if (!consent) {
      sent.delete(key);
      await browser.sessionStorage.removeItem(key).catch(() => {});
      return;
    }

    const items = (checkout.lineItems || []).flatMap((line) => {
      const id = line.variant?.id?.split('/').pop();
      const price = Number(line.finalLinePrice?.amount) / line.quantity;
      if (!id || !Number.isFinite(price) || line.quantity <= 0) return [];
      return [{ item_id: id, price, quantity: line.quantity }];
    });
    load(clientId);
    gtag('event', name, {
      currency: checkout.currencyCode,
      value,
      items,
      page_location: 'https://www.marianelavieira.com/checkout',
    });
  }

  analytics.subscribe('checkout_shipping_info_submitted', (event) => send(event, 'add_shipping_info'));
  analytics.subscribe('payment_info_submitted', (event) => send(event, 'add_payment_info'));
  // A signed orders/paid webhook is the source of purchase events.
})();
