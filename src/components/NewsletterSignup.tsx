import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { translateLabel, type LanguageCode } from '@/lib/language';

const copy = {
  es: {
    title: 'Suscríbete al boletín',
    offer: 'Obtén un 10 % de descuento en tu primera compra al suscribirte.',
    email: 'Correo electrónico',
    subscribe: 'Suscribirme',
    submitting: 'Enviando…',
    consent: 'Al suscribirte, aceptas recibir novedades y promociones por correo.',
    success: 'Tu suscripción está confirmada.',
    error: 'No pudimos completar la suscripción. Intenta de nuevo.',
  },
  en: {
    title: 'Join our newsletter',
    offer: 'Subscribe to get 10% off your first purchase.',
    email: 'Email address',
    subscribe: 'Subscribe',
    submitting: 'Submitting…',
    consent: 'By subscribing, you agree to receive news and offers by email.',
    success: 'Your subscription is confirmed.',
    error: 'We could not complete your subscription. Please try again.',
  },
  pt: {
    title: 'Assine nossa newsletter',
    offer: 'Assine e ganhe 10% de desconto na sua primeira compra.',
    email: 'E-mail',
    subscribe: 'Assinar',
    submitting: 'Enviando…',
    consent: 'Ao assinar, você concorda em receber novidades e ofertas por e-mail.',
    success: 'Sua inscrição foi confirmada.',
    error: 'Não foi possível concluir sua inscrição. Tente novamente.',
  },
  fr: {
    title: 'Inscrivez-vous à notre newsletter',
    offer: 'Inscrivez-vous pour profiter de 10 % de réduction sur votre premier achat.',
    email: 'Adresse e-mail',
    subscribe: 'S’inscrire',
    submitting: 'Envoi…',
    consent: 'En vous inscrivant, vous acceptez de recevoir nos nouveautés et offres par e-mail.',
    success: 'Votre inscription est confirmée.',
    error: 'Votre inscription a échoué. Veuillez réessayer.',
  },
  it: {
    title: 'Iscriviti alla newsletter',
    offer: 'Iscriviti per ottenere il 10% di sconto sul tuo primo acquisto.',
    email: 'Indirizzo e-mail',
    subscribe: 'Iscrivimi',
    submitting: 'Invio…',
    consent: 'Iscrivendoti, accetti di ricevere novità e offerte via e-mail.',
    success: 'La tua iscrizione è confermata.',
    error: 'Non è stato possibile completare l’iscrizione. Riprova.',
  },
  de: {
    title: 'Newsletter abonnieren',
    offer: 'Melde dich an und erhalte 10 % Rabatt auf deinen ersten Einkauf.',
    email: 'E-Mail-Adresse',
    subscribe: 'Abonnieren',
    submitting: 'Wird gesendet…',
    consent: 'Mit deiner Anmeldung stimmst du dem Erhalt von Neuigkeiten und Angeboten per E-Mail zu.',
    success: 'Dein Abonnement ist bestätigt.',
    error: 'Deine Anmeldung konnte nicht abgeschlossen werden. Bitte versuche es erneut.',
  },
  nl: {
    title: 'Schrijf je in voor de nieuwsbrief',
    offer: 'Schrijf je in en krijg 10% korting op je eerste aankoop.',
    email: 'E-mailadres',
    subscribe: 'Inschrijven',
    submitting: 'Bezig met verzenden…',
    consent: 'Door je in te schrijven, ga je akkoord met nieuws en aanbiedingen per e-mail.',
    success: 'Je inschrijving is bevestigd.',
    error: 'Je inschrijving kon niet worden voltooid. Probeer het opnieuw.',
  },
};

export type NewsletterSignupProps = {
  language: LanguageCode;
  subscribed: boolean;
  onSubscribed: () => void;
};

export default function NewsletterSignup({
  language,
  subscribed,
  onSubscribed,
  popupHeadingId,
}: NewsletterSignupProps & { popupHeadingId?: string }) {
  const text = copy[language];
  const fieldId = useId();
  const headingId = popupHeadingId || `${fieldId}-heading`;
  const consentId = `${fieldId}-consent`;
  const isPopup = Boolean(popupHeadingId);
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'error'>('idle');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'submitting') return;

    setStatus('submitting');
    try {
      const response = await fetch('/api/shopify/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), consent: true }),
      });
      const result = await response.json();
      if (!response.ok || result?.subscribed !== true) {
        setStatus('error');
        return;
      }
      setStatus('idle');
      onSubscribed();
    } catch {
      setStatus('error');
    }
  }

  return (
    <section
      id={isPopup ? undefined : 'boletin'}
      aria-labelledby={headingId}
      className={isPopup ? 'w-full' : 'border-b border-ink-700'}
    >
      <div className={isPopup
        ? 'flex flex-col gap-5 px-6 pb-8 pt-10 sm:p-10'
        : 'mx-auto flex max-w-7xl flex-col gap-5 px-6 py-10 sm:flex-row sm:items-start sm:justify-between lg:px-10'}
      >
        <div>
          <h2 id={headingId} className="font-serif text-3xl font-light text-sand-50">
            {text.title}
          </h2>
          {!subscribed && <p className="mt-2 text-sm leading-relaxed text-sand-200">{text.offer}</p>}
        </div>
        <div className="w-full sm:max-w-md">
          {subscribed ? (
            <p role="status" className="text-sm text-sand-50">{text.success}</p>
          ) : (
            <form onSubmit={handleSubmit}>
              <label htmlFor={fieldId} className="sr-only">{text.email}</label>
              <div className="flex flex-col gap-2 min-[360px]:flex-row">
                <input
                  id={fieldId}
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  value={email}
                  disabled={status === 'submitting'}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder={text.email}
                  aria-describedby={consentId}
                  className="min-w-0 flex-1 border border-ink-600 bg-transparent px-3 py-3 text-base text-sand-50 placeholder:text-ink-400 focus:border-sand-100 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="bg-sand-50 px-4 py-3 text-xs uppercase tracking-widest text-ink-900 hover:bg-sand-200 disabled:opacity-60"
                >
                  {status === 'submitting' ? text.submitting : text.subscribe}
                </button>
              </div>
              <p id={consentId} className="mt-3 text-xs leading-relaxed text-sand-200">
                {text.consent}{' '}
                <Link to="/policies/privacy-policy" className="underline underline-offset-2">
                  {translateLabel(language, 'Política de Privacidad')}
                </Link>
              </p>
              {status === 'error' && <p role="alert" className="mt-3 text-sm text-blush-200">{text.error}</p>}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
