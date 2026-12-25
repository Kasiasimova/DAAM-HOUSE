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
  onSubmitOrder: (comment: string) => void;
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
      'Дальше откроется WhatsApp с вашим заказом, нажмите там «Отправить». Потом вернитесь на сайт и оплатите по QR-коду.',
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
      'Андан кийин буюртмаңыз менен WhatsApp ачылат, ал жерден «Жөнөтүү» басыңыз. Анан сайтка кайтып, QR-код аркылуу төлөңүз.',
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
  onSubmitOrder,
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

  const handleSend = () => {
    if (!isComplete) {
      setShowError(true);
      document.getElementById('cart-checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    onSubmitOrder(comment);
  };

  const inputCls =
    'mt-1 w-full rounded-lg border border-[#F8F1E2]/20 bg-[#0C3E2F] px-3 py-2.5 text-sm text-[#F8F1E2] outline-none focus:border-[#F8F1E2]';
  const labelCls = 'block text-xs font-medium text-[#BCCBC0]';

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
      className="fixed inset-0 z-50 flex justify-end bg-[#01140F]/70 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.dialogAria}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-[#072E23] text-[#F8F1E2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#F8F1E2]/10 px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#F8F1E2]">
              {t.title}
            </h2>
            <p className="text-xs text-[#BCCBC0] tabular-nums">
              {totalCount === 0 ? t.emptySubtitle : t.countSubtitle(totalCount)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAria}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#F8F1E2]/15 bg-[#0C3E2F] text-[#F8F1E2] transition-colors hover:bg-[#F8F1E2] hover:text-[#05291F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0A3628] text-[#F8F1E2]">
                <ShoppingBag className="h-6 w-6" strokeWidth={1.6} />
              </div>
              <p className="font-display mt-4 text-2xl font-semibold text-[#F8F1E2]">
                {t.emptyTitle}
              </p>
              <p className="mt-2 max-w-xs text-sm text-[#BCCBC0]">{t.emptyDesc}</p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 min-h-[44px] rounded-lg bg-[#F8F1E2] px-6 text-sm font-semibold text-[#05291F] transition-colors hover:bg-white"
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
                    className="flex gap-3.5 rounded-xl border border-[#F8F1E2]/10 bg-[#0C3E2F] p-3.5"
                  >
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#0A3628]">
                      <ResilientImage
                        src={item.image}
                        alt={localizedName}
                        cropMode={item.cropMode ?? 'full'}
                      />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#F8F1E2]">
                            {localizedName}
                          </p>
                          <p className="mt-0.5 text-xs text-[#BCCBC0] tabular-nums">
                            {getLocalizedFormat(item)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemove(item.key)}
                          aria-label={t.removeAria(localizedName)}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#BCCBC0] transition-colors hover:bg-white/10 hover:text-[#F8F1E2]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="flex items-center rounded-lg border border-[#F8F1E2]/15 bg-[#072E23]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            aria-label={modalT.decreaseAria}
                            className="flex h-10 w-10 items-center justify-center text-[#F8F1E2] transition-colors hover:bg-white/10"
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
                            className="flex h-10 w-10 items-center justify-center text-[#F8F1E2] transition-colors hover:bg-white/10"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <p className="text-sm font-semibold tabular-nums text-[#F8F1E2]">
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
                  className="text-xs font-medium text-[#BCCBC0] underline-offset-4 hover:text-[#F8F1E2] hover:underline"
                >
                  {t.clearBtn}
                </button>
              </div>

              <section
                id="cart-checkout"
                className="scroll-mt-4 rounded-2xl border border-[#F8F1E2]/12 bg-[#0C3E2F] p-4"
              >
                <h3 className="font-display text-lg font-semibold text-[#F8F1E2]">{c.title}</h3>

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
                    <p className="rounded-lg bg-[#0A3628] px-3 py-2 text-xs font-medium text-[#FFC48A]">
                      {ORDER_DETAILS_TEXT[lang].missing} {missing.join(', ')}.
                    </p>
                  )}
                </div>
              </section>

              {/* Сумма и кнопка в конце, а не поверх формы: так клиент видит дату, время, адрес и комментарий */}
              <div className="space-y-3 pt-2">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-sm text-[#BCCBC0]">{t.preliminaryLabel}</span>
                  <span className="text-lg font-semibold tabular-nums text-[#F8F1E2]">
                    {pricedSubtotal > 0
                      ? formatSom(pricedSubtotal)
                      : t.calculationByComposition}
                  </span>
                </div>
                {hasUnpricedItems && (
                  <p className="text-xs leading-relaxed text-[#BCCBC0]">
                    {pricedSubtotal > 0 ? t.unpricedWithTotalNote : t.unpricedOnlyNote}
                  </p>
                )}

                <p className="text-[11px] leading-relaxed text-[#BCCBC0]">
                  {c.afterSend}
                </p>

                <button
                  type="button"
                  onClick={handleSend}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#F8F1E2] px-5 text-sm font-semibold text-[#05291F] transition-colors hover:bg-white"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>{t.sendWhatsappBtn}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
