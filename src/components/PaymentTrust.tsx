import { LockKeyhole } from 'lucide-react';

export default function PaymentTrust() {
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-relaxed text-ink-700">
      <LockKeyhole size={15} strokeWidth={1.5} aria-hidden="true" />
      <span>Pago seguro con Izipay</span>
      <span className="text-ink-600">· Visa, Mastercard y American Express</span>
    </p>
  );
}
