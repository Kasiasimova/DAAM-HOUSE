import { useEffect, useState } from 'react';
import { ArrowRight, CreditCard, MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { formatSom, getLocalizedFormatLabel, getLocalizedItemName } from '../data/menu';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { CartItem } from '../types';
import { ResilientImage } from './ResilientImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  lang: Language;
  whatsappHref: string;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
  onTransferToForm: () => void;
}

export function CartDrawer({
  open,
  items,
  lang,
  whatsappHref,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
  onTransferToForm,
}: CartDrawerProps) {
  const t = TRANSLATIONS[lang].cart;
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const modalT = TRANSLATIONS[lang].modal;

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const pricedSubtotal = items.reduce(
    (sum, item) => sum + (item.unitPrice !== null ? item.unitPrice * item.quantity : 0),
    0,
  );
  const hasUnpricedItems = items.some((item) => item.unitPrice === null);

  const handlePayCard = async () => {
    setPaying(true);
    setPayError(null);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lang,
          items: items.map((i) => ({ id: i.id, formatLabel: i.formatLabel, quantity: i.quantity })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (res.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      setPayError(data.error ?? t.payCardOnlyPriced);
    } catch {
      setPayError(t.payCardOnlyPriced);
    }
    setPaying(false);
  };

  const getLocalizedName = (item: CartItem) =>
    getLocalizedItemName(item.id, item.name, lang);

  const getLocalizedFormat = (item: CartItem) =>
    getLocalizedFormatLabel(item.id, item.formatLabel, lang);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#123C2D]/40 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.dialogAria}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-[#FAF7F2] text-[#1F2421] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#123C2D]/10 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#123C2D]">
              {t.title}
            </h2>
            <p className="text-xs text-[#56615B] tabular-nums">
              {totalCount === 0 ? t.emptySubtitle : t.countSubtitle(totalCount)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAria}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#123C2D]/15 bg-white text-[#123C2D] transition-colors hover:bg-[#123C2D] hover:text-[#FAF7F2]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F3ECE0] text-[#123C2D]">
                <ShoppingBag className="h-6 w-6" strokeWidth={1.6} />
              </div>
              <p className="font-display mt-4 text-2xl font-semibold text-[#123C2D]">
                {t.emptyTitle}
              </p>
              <p className="mt-2 max-w-xs text-sm text-[#56615B]">{t.emptyDesc}</p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 min-h-[44px] rounded-lg bg-[#123C2D] px-6 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22]"
              >
                {t.goToMenuBtn}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const localizedName = getLocalizedName(item);
                return (
                  <div
                    key={item.key}
                    className="flex gap-3.5 rounded-xl border border-[#123C2D]/10 bg-white p-3.5"
                  >
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#EDE5D8]">
                      <ResilientImage
                        src={item.image}
                        alt={localizedName}
                        cropMode={item.cropMode ?? 'full'}
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#1F2421]">
                            {localizedName}
                          </p>
                          <p className="mt-0.5 text-xs text-[#56615B] tabular-nums">
                            {getLocalizedFormat(item)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemove(item.key)}
                          aria-label={t.removeAria(localizedName)}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#56615B] transition-colors hover:bg-[#F3ECE0] hover:text-[#123C2D]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="flex items-center rounded-lg border border-[#123C2D]/15 bg-[#FAF7F2]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            aria-label={modalT.decreaseAria}
                            className="flex h-10 w-10 items-center justify-center text-[#123C2D] transition-colors hover:bg-[#123C2D]/10"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-7 text-center text-sm font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, 1)}
                            aria-label={modalT.increaseAria}
                            className="flex h-10 w-10 items-center justify-center text-[#123C2D] transition-colors hover:bg-[#123C2D]/10"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <p className="text-sm font-semibold tabular-nums text-[#123C2D]">
                          {item.unitPrice !== null
                            ? formatSom(item.unitPrice * item.quantity)
                            : t.byCalculation}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={onClear}
                  className="text-xs font-medium text-[#56615B] underline-offset-4 hover:text-[#123C2D] hover:underline"
                >
                  {t.clearBtn}
                </button>
              </div>
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="space-y-3 border-t border-[#123C2D]/10 bg-white px-6 py-5">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-sm text-[#56615B]">{t.preliminaryLabel}</span>
              <span className="text-lg font-semibold tabular-nums text-[#123C2D]">
                {pricedSubtotal > 0
                  ? formatSom(pricedSubtotal)
                  : t.calculationByComposition}
              </span>
            </div>
            {hasUnpricedItems && (
              <p className="text-xs leading-relaxed text-[#56615B]">
                {pricedSubtotal > 0 ? t.unpricedWithTotalNote : t.unpricedOnlyNote}
              </p>
            )}

            <button
              type="button"
              onClick={handlePayCard}
              disabled={paying || hasUnpricedItems}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#C9A45C] px-5 text-sm font-semibold text-[#123C2D] transition-colors hover:bg-[#B8934B] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CreditCard className="h-4 w-4" />
              <span>{paying ? t.payCardLoading : t.payCardBtn}</span>
            </button>
            <p className="text-[11px] leading-relaxed text-[#56615B]">
              {hasUnpricedItems ? t.payCardOnlyPriced : t.payCardTestNote}
            </p>
            {payError && (
              <p role="alert" className="text-xs leading-relaxed text-[#A63D2F]">
                {payError}
              </p>
            )}

            <button
              type="button"
              onClick={onTransferToForm}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#123C2D] px-5 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22]"
            >
              <span>{t.submitOrderBtn}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#123C2D]/25 bg-transparent px-5 text-sm font-medium text-[#123C2D] transition-colors hover:bg-[#F3ECE0]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{t.sendWhatsappBtn}</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
