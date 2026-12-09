const SUBSCRIBED_KEY = 'mv_newsletter_subscribed';
const DISMISSED_KEY = 'mv_newsletter_dismissed';

export function newsletterSubscribed() {
  try {
    return window.localStorage.getItem(SUBSCRIBED_KEY) === '1';
  } catch {
    return false;
  }
}

export function rememberNewsletterSubscription() {
  try {
    window.localStorage.setItem(SUBSCRIBED_KEY, '1');
  } catch {
    // The current page can still remember the subscription in React state.
  }
}

export function newsletterDismissed() {
  try {
    return window.sessionStorage.getItem(DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function rememberNewsletterDismissal() {
  try {
    window.sessionStorage.setItem(DISMISSED_KEY, '1');
  } catch {
    // The current page can still remember the dismissal in React state.
  }
}
