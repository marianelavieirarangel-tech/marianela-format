import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import editorialImage from '@/assets/filosofia-lenceria.jpg';
import { newsletterDismissed, newsletterSubscribed, rememberNewsletterDismissal } from '@/lib/newsletter';
import NewsletterSignup, { type NewsletterSignupProps } from './NewsletterSignup';

const closeLabel = {
  es: 'Cerrar',
  en: 'Close',
  pt: 'Fechar',
  fr: 'Fermer',
  it: 'Chiudi',
  de: 'Schließen',
  nl: 'Sluiten',
};

export default function NewsletterPopup({
  enabled,
  language,
  subscribed,
  onSubscribed,
}: NewsletterSignupProps & { enabled: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const [dismissed, setDismissed] = useState(newsletterDismissed);

  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    if (!enabled) {
      modal.close();
      return;
    }
    if (dismissed || subscribed || modal.open) return;

    let waited = false;
    const showWhenEngaged = () => {
      if (!waited || modal.open || document.hidden || newsletterDismissed() || newsletterSubscribed()) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"], dialog[open]') ||
        document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')) return;

      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const progress = window.scrollY / scrollable;
      if (progress < 0.3 || progress >= 0.8) return;

      modal.showModal();
    };

    const timer = window.setTimeout(() => {
      waited = true;
      showWhenEngaged();
    }, 20_000);
    window.addEventListener('scroll', showWhenEngaged, { passive: true });
    document.addEventListener('visibilitychange', showWhenEngaged);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', showWhenEngaged);
      document.removeEventListener('visibilitychange', showWhenEngaged);
    };
  }, [enabled, dismissed, subscribed]);

  useEffect(() => {
    const modal = dialog.current;
    if (!subscribed || !modal?.open) return;

    const timer = window.setTimeout(() => modal.close(), 2800);
    return () => window.clearTimeout(timer);
  }, [subscribed]);

  function dismiss() {
    setDismissed(true);
    rememberNewsletterDismissal();
    dialog.current?.close();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={headingId}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto overscroll-contain border-0 bg-ink-900 p-0 text-sand-50 shadow-2xl backdrop:bg-ink-900/65"
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div className="relative grid grid-cols-1 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <img src={editorialImage} alt="" loading="lazy" className="hidden h-full w-full object-cover sm:block" />
        <button
          type="button"
          aria-label={closeLabel[language]}
          onClick={dismiss}
          className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center text-sand-50 hover:bg-ink-800"
        >
          <X size={19} aria-hidden="true" />
        </button>
        <NewsletterSignup
          language={language}
          subscribed={subscribed}
          onSubscribed={onSubscribed}
          popupHeadingId={headingId}
        />
      </div>
    </dialog>
  );
}
