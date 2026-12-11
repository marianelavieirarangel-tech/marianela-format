import { Share2 } from 'lucide-react';
import { useState } from 'react';
import { translateLabel, type LanguageCode } from '@/lib/language';

export default function ProductShare({ title, url, language }: { title: string; url: string; language: LanguageCode }) {
  const [status, setStatus] = useState<'copied' | 'manual'>();
  const shareLabel = translateLabel(language, 'Compartir');

  const share = async () => {
    setStatus(undefined);
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  };

  return (
    <>
      <button type="button" onClick={share} className="inline-flex min-h-11 items-center gap-1.5 text-ink-700 underline underline-offset-4 hover:text-ink-900">
        <Share2 size={14} aria-hidden="true" />
        {shareLabel}
      </button>
      {status === 'copied' && <span role="status" className="self-center">{translateLabel(language, 'Enlace copiado')}</span>}
      {status === 'manual' && (
        <label className="w-full">
          {translateLabel(language, 'Copia este enlace')}
          <input readOnly onFocus={(event) => event.currentTarget.select()} value={url} className="mt-1 w-full border border-ink-200 p-2" />
        </label>
      )}
    </>
  );
}
