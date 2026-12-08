import { useEffect, useState } from 'react';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { buildWhatsAppUrl, formatSom, getLocalizedFormatLabel, getLocalizedItemName } from '../data/menu';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { CartItem } from '../types';
import { ResilientImage } from './ResilientImage';
import {
  OrderDetails,
  OrderDetailsFields,
  ORDER_DETAILS_TEXT,
  formatOrderDetails,
  getMissingFields,
} from './OrderDetails';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  lang: Language;
  orderText: string;
  name: string;
  phone: string;
  details: OrderDetails;
  onNameChange: (v: string) => void;
  onPhoneChange: (v: string) => void;
  onDetailsChange: (v: OrderDetails) => void;
  onSent: () => void;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
}

const CHECKOUT_TEXT = {
  ru: {
    title: 'Данные для заказа',
    name: 'Ваше имя',
    phone: 'Телефон',
    comment: 'Комментарий (необязательно)',
    afterSend:
      'После отправки мы подтвердим заказ в WhatsApp. Оплатите по QR-коду и пришлите чек в этот же чат.',
    msgClient: 'Имя',
    msgPhone: 'Телефон',
    msgComment: 'Комментарий',
    msgPay: 'После подтверждения оплачу по QR-коду и пришлю чек сюда.',
  },
  ky: {
    title: 'Буюртма маалыматтары',
    name: 'Атыңыз',
    phone: 'Телефон',
    comment: 'Кошумча (милдеттүү эмес)',
    afterSend:
      'Жөнөткөндөн кийин буюртманы WhatsApp’та ырастайбыз. QR-код аркылуу төлөп, чекти ошол эле чатка жөнөтүңүз.',
    msgClient: 'Аты',
    msgPhone: 'Телефон',
    msgComment: 'Кошумча',
    msgPay: 'Ырастагандан кийин QR-код аркылуу төлөп, чекти ушул жерге жөнөтөм.',
  },
} as const;

export function CartDrawer({
  open,
  items,
  lang,
  orderText,
  name,
  phone,
  details,
  onNameChange,
  onPhoneChange,
  onDetailsChange,
  onSent,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
}: CartDrawerProps) {
  const t = TRANSLATIONS[lang].cart;
  const modalT = TRANSLATIONS[lang].modal;
  const c = CHECKOUT_TEXT[lang];

  const [comment, setComment] = useState('');
  const [showError, setShowError] = useState(false);
  const missing = getMissingFields(details, lang, { name, phone });
  const isComplete = missing.length === 0;

  const buildFullMessage = () => {
    const lines = [
      `${c.msgClient}: ${name.trim()}`,
      `${c.msgPhone}: ${phone.trim()}`,
      ...formatOrderDetails(details, lang),
      ...(comment.trim() ? [`${c.msgComment}: ${comment.trim()}`] : []),
    ];
    return `${orderText}\n\n${lines.join('\n')}\n\n${c.msgPay}`;
  };

  const handleSend = () => {
    if (!isComplete) {
      setShowError(true);
      document.getElementById('cart-checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const url = buildWhatsAppUrl(buildFullMessage());
    const win = window.open(url, '_blank');
    if (win) win.opener = null;
    else window.location.href = url;
    onSent();
  };

  const inputCls =
    'mt-1 w-full rounded-lg border border-[#123C2D]/20 bg-white px-3 py-2.5 text-sm text-[#1F2421] outline-none focus:border-[#123C2D]';
  const labelCls = 'block text-xs font-medium text-[#56615B]';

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

              <section
                id="cart-checkout"
                className="scroll-mt-4 rounded-2xl border border-[#123C2D]/12 bg-white p-4"
              >
                <h3 className="font-display text-lg font-semibold text-[#123C2D]">{c.title}</h3>

                <div className="mt-3 space-y-3">
                  <label className={labelCls}>
                    {c.name}
                    <input className={inputCls} value={name} onChange={(e) => onNameChange(e.target.value)} autoComplete="name" />
                  </label>
                  <label className={labelCls}>
                    {c.phone}
                    <input
                      className={inputCls}
                      type="tel"
                      inputMode="tel"
                      placeholder="+996"
                      value={phone}
                      onChange={(e) => onPhoneChange(e.target.value)}
                      autoComplete="tel"
                    />
                  </label>

                  <OrderDetailsFields
                    value={details}
                    onChange={onDetailsChange}
                    lang={lang}
                    inputClassName={inputCls}
                    labelClassName={labelCls}
                  />

                  <label className={labelCls}>
                    {c.comment}
                    <textarea
                      className={`${inputCls} min-h-[70px] resize-y`}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                    />
                  </label>

                  {showError && !isComplete && (
                    <p className="rounded-lg bg-[#F3ECE0] px-3 py-2 text-xs font-medium text-[#8A3B12]">
                      {ORDER_DETAILS_TEXT[lang].missing} {missing.join(', ')}.
                    </p>
                  )}
                </div>
              </section>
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

            <p className="text-[11px] leading-relaxed text-[#56615B]">
              {c.afterSend}
            </p>

            <button
              type="button"
              onClick={handleSend}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#123C2D] px-5 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22]"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{t.sendWhatsappBtn}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
