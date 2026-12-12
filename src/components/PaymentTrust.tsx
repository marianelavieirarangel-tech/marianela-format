import { LockKeyhole } from 'lucide-react';

export default function PaymentTrust() {
  return (
    <p className="flex gap-2 text-sm leading-relaxed text-ink-700">
      <LockKeyhole size={15} strokeWidth={1.5} className="mt-1 shrink-0" aria-hidden="true" />
      <span>
        <span className="font-medium">Pago seguro con Izipay</span>
        <span className="block text-ink-600">Visa, Mastercard y American Express</span>
      </span>
    </p>
  );
}
