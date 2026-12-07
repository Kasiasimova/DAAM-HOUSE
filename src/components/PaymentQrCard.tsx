import { QrCode } from 'lucide-react';
import { Language, TRANSLATIONS } from '../i18n/translations';

// Оплата по QR-коду Demir Bank — после того, как заказ согласован с менеджером.
export function PaymentQrCard({ lang, className = '' }: { lang: Language; className?: string }) {
  const t = TRANSLATIONS[lang].payment;
  return (
    <div
      className={`flex flex-col items-start gap-5 rounded-2xl border border-[#123C2D]/12 bg-white p-5 sm:flex-row sm:items-center ${className}`}
    >
      <div className="h-40 w-40 shrink-0 overflow-hidden rounded-xl border border-[#123C2D]/10 bg-white p-1.5">
        <img
          src="/assets/daam/qr-demir-bank.png"
          alt={t.qrAlt}
          className="h-full w-full object-contain"
        />
      </div>
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#123C2D]">
          <QrCode className="h-4 w-4" />
          <span>{t.title}</span>
        </div>
        <ol className="list-decimal space-y-1 pl-4 text-sm leading-relaxed text-[#56615B]">
          {t.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="text-xs text-[#56615B]">{t.recipient}</p>
      </div>
    </div>
  );
}
