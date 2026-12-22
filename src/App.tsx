import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { track } from './lib/pixel';
import {
  ArrowRight,
  Check,
  Bell,
  ChevronDown,
  Clock,
  Instagram,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { CartDrawer } from './components/CartDrawer';
import {
  EMPTY_ORDER_DETAILS,
  ORDER_DETAILS_TEXT,
  OrderDetails,
  OrderDetailsFields,
  formatOrderDetails,
  getMissingFields,
} from './components/OrderDetails';
import { PaymentQrCard } from './components/PaymentQrCard';

// Ссылка из QR-кода Demir Bank (PayQR). На телефоне открывает список банковских приложений.
const ELQR_PAYLOAD =
  '00020101021132590015qr.demirbank.kg01047001101611800003921861621202111302125204482953034175909DEMIRBANK6304135F';
const PAYQR_URL = `https://pay.payqr.kg/#${ELQR_PAYLOAD}`;
// Прямые ссылки в приложения банков (формат ELQR: префикс банка + # + данные QR).
// Работают без сайта pay.payqr.kg. Префиксы из библиотеки @qr-kg/elqr-js.
const BANK_APP_LINKS = [
  { name: 'MBANK', href: `https://app.mbank.kg/qr/#${ELQR_PAYLOAD}` },
  { name: 'O!Деньги', href: `https://api.dengi.o.kg/#${ELQR_PAYLOAD}` },
  { name: 'Bakai', href: `https://bakai.app/#${ELQR_PAYLOAD}` },
];
import { ChatBotsWidget } from './components/ChatBotsWidget';
import { DishDetailModal } from './components/DishDetailModal';
import { ProcessVideoPlayer } from './components/ProcessVideoPlayer';
import { ResilientImage } from './components/ResilientImage';
import {
  BAKERY_ITEMS,
  BOARD_ITEMS,
  SNACK_ITEMS,
  HOT_ITEMS,
  PIZZA_ITEMS,
  DRINK_ITEMS,
  BRAND_ASSETS,
  buildWhatsAppUrl,
  CONTACT_INFO,
  DishItem,
  FESTIVE_SETS,
  FestiveSet,
  FormatOption,
  formatSom,
  getLocalizedFormatLabel,
  getLocalizedItemName,
  HOW_IT_WORKS_STEPS,
  MenuFilterCategory,
  MenuSectionTab,
  SALADS,
  SHOW_POWER_NOTICE,
} from './data/menu';
import { Language, TRANSLATIONS } from './i18n/translations';
import { CartItem, LeadSubmission } from './types';

function readInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem('daam_house_lang');
    if (saved === 'ky' || saved === 'ru') return saved;
  } catch {
    // Ignore storage errors in restricted contexts
  }
  return 'ru';
}

function buildOrderMessage(items: CartItem[], lang: Language): string {
  if (items.length === 0) return '';
  const msgT = TRANSLATIONS[lang].orderMessage;

  const lines = items.map((item) => {
    const localizedName = getLocalizedItemName(item.id, item.name, lang);
    const localizedFormat = getLocalizedFormatLabel(item.id, item.formatLabel, lang);
    const pricePart =
      item.unitPrice !== null
        ? formatSom(item.unitPrice * item.quantity)
        : msgT.priceOnRequest;
    return `• ${localizedName} (${localizedFormat}) × ${item.quantity} — ${pricePart}`;
  });

  const knownTotal = items.reduce(
    (sum, item) => sum + (item.unitPrice !== null ? item.unitPrice * item.quantity : 0),
    0,
  );
  const hasUnknown = items.some((item) => item.unitPrice === null);

  let footer = '';
  if (knownTotal > 0 && hasUnknown) {
    footer = msgT.partialTotal(formatSom(knownTotal));
  } else if (knownTotal > 0) {
    footer = msgT.fullTotal(formatSom(knownTotal));
  } else {
    footer = msgT.askCalculation;
  }

  return `${msgT.greeting}\n${lines.join('\n')}${footer}`;
}

export default function App() {
  const [lang, setLang] = useState<Language>(readInitialLanguage);
  const [menuCategory, setMenuCategory] = useState<MenuFilterCategory>('all');
  const [selectedFormats, setSelectedFormats] = useState<Record<string, string>>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedDish, setSelectedDish] = useState<DishItem | null>(null);

  useEffect(() => {
    if (selectedDish) {
      track('ViewContent', {
        content_type: 'product',
        content_ids: [selectedDish.id],
        content_name: selectedDish.name.ru,
        content_category: selectedDish.category.ru,
      });
    }
  }, [selectedDish]);
  const [cart, setCart] = useState<CartItem[]>([]);
  // Возврат со страницы оплаты Stripe: ?payment=success | cancel
  const [paymentStatus, setPaymentStatus] = useState<'success' | 'cancel' | null>(() => {
    if (typeof window === 'undefined') return null;
    const v = new URLSearchParams(window.location.search).get('payment');
    return v === 'success' || v === 'cancel' ? v : null;
  });
  useEffect(() => {
    if (!paymentStatus) return;
    const url = new URL(window.location.href);
    const sessionId = url.searchParams.get('session_id');
    if (paymentStatus === 'success' && sessionId) {
      // Сервер проверит оплату в Stripe и отправит письмо-уведомление
      void fetch('/api/payment-confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      }).catch(() => undefined);
    }
    url.searchParams.delete('payment');
    url.searchParams.delete('session_id');
    window.history.replaceState(null, '', url.toString());
  }, [paymentStatus]);
  const [isContactsVisible, setIsContactsVisible] = useState(false);

  // 3-field inquiry form state: Имя / Атыңыз, Телефон, Сообщение / Билдирүү
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientMessage, setClientMessage] = useState('');
  const [orderDetails, setOrderDetails] = useState<OrderDetails>(EMPTY_ORDER_DETAILS);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedLead, setSubmittedLead] = useState<LeadSubmission | null>(() => {
    try {
      const raw = localStorage.getItem('daam-last-order');
      return raw ? (JSON.parse(raw) as LeadSubmission) : null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    try {
      if (submittedLead) localStorage.setItem('daam-last-order', JSON.stringify(submittedLead));
      else localStorage.removeItem('daam-last-order');
    } catch {
      /* ignore */
    }
  }, [submittedLead]);
  // QR-код оплаты показываем только после того, как заказ ушёл в WhatsApp.
  const [orderSent, setOrderSent] = useState<boolean>(() => {
    try {
      return localStorage.getItem('daam-order-sent') === '1';
    } catch {
      return false;
    }
  });
  const markOrderSent = () => {
    setOrderSent(true);
    try {
      localStorage.setItem('daam-order-sent', '1');
    } catch {
      /* ignore */
    }
  };

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const contactsSectionRef = useRef<HTMLElement | null>(null);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem('daam_house_lang', lang);
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const closeOnResize = () => {
      if (window.innerWidth >= 768) setMobileMenuOpen(false);
    };
    window.addEventListener('resize', closeOnResize);
    return () => window.removeEventListener('resize', closeOnResize);
  }, [mobileMenuOpen]);

  useEffect(() => {
    const target = contactsSectionRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsContactsVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const navLinks = useMemo(
    () => [
      { href: '#menu', label: t.nav.menu },
      ...(FESTIVE_SETS.length > 0 ? [{ href: '#sets', label: t.nav.sets }] : []),
      { href: '#how-it-works', label: t.nav.howItWorks },
      { href: '#contacts', label: t.nav.contacts },
    ],
    [t],
  );


  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );
  const cartKnownTotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + (item.unitPrice !== null ? item.unitPrice * item.quantity : 0),
        0,
      ),
    [cart],
  );
  const hasUnpricedCartItems = useMemo(
    () => cart.some((item) => item.unitPrice === null),
    [cart],
  );

  const getItemKey = (id: string, formatLabel: string) => `${id}__${formatLabel}`;

  const getActiveFormat = (dish: DishItem): FormatOption => {
    const chosen = selectedFormats[dish.id];
    if (chosen) {
      const found = dish.formats.find((f) => f.label === chosen);
      if (found) return found;
    }
    return dish.formats[0];
  };

  const addDishToCart = (dish: DishItem, format: FormatOption, quantity = 1) => {
    // Новый заказ после уже оформленного: снова показываем форму с датой, временем и адресом.
    if (submittedLead) setSubmittedLead(null);
    const key = getItemKey(dish.id, format.label);
    track('AddToCart', {
      content_type: 'product',
      content_ids: [dish.id],
      content_name: dish.name.ru,
      value: format.price !== null ? format.price * quantity : undefined,
      currency: 'KGS',
    });
    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + quantity } : item,
        );
      }
      return [
        ...prev,
        {
          key,
          id: dish.id,
          name: dish.name[lang],
          category: dish.category[lang],
          formatLabel: format.label,
          unitPrice: format.price,
          priceHint: format.priceNote?.[lang],
          quantity,
          image: dish.image,
          cropMode: dish.cropMode,
        },
      ];
    });
  };

  const addFestiveSetToCart = (setItem: FestiveSet) => {
    // Новый заказ после уже оформленного: снова показываем форму с датой, временем и адресом.
    if (submittedLead) setSubmittedLead(null);
    const key = getItemKey(setItem.id, 'set');
    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [
        ...prev,
        {
          key,
          id: setItem.id,
          name: `${setItem.code[lang]} «${setItem.name[lang]}»`,
          category: t.menu.tabSets,
          formatLabel: setItem.guests[lang],
          unitPrice: null,
          priceHint: setItem.priceNote[lang],
          quantity: 1,
          image: setItem.image,
          cropMode: 'full',
        },
      ];
    });
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const removeCartItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const scrollToMenuSection = (category?: MenuFilterCategory) => {
    if (category) setMenuCategory(category);
    window.requestAnimationFrame(() => {
      const targetId = category === 'sets' ? 'sets' : 'menu';
      const el = document.getElementById(targetId) ?? document.getElementById('menu');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  const handleNavClick = (href: string) => {
    setMobileMenuOpen(false);
    if (href === '#sets') {
      scrollToMenuSection('sets');
    }
  };

  const scrollToContactsAndFocus = (prefillMessage?: string) => {
    if (prefillMessage !== undefined) {
      setClientMessage(prefillMessage);
      setSubmittedLead(null);
      setFormError(null);
    }
    const section = document.getElementById('contacts');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    window.setTimeout(() => {
      nameInputRef.current?.focus({ preventScroll: true });
    }, 450);
  };

  const handleTransferCartToForm = () => {
    const summary = buildOrderMessage(cart, lang);
    setCartOpen(false);
    scrollToContactsAndFocus(summary);
  };

  const handleRequestFestiveSet = (setItem: FestiveSet) => {
    const text = t.orderMessage.setInquiry(
      setItem.code[lang],
      setItem.name[lang],
      setItem.guests[lang],
    );
    scrollToContactsAndFocus(text);
  };

  // Единый шаг оформления — и из формы, и из корзины.
  const submitOrder = (comment: string): boolean => {
    const trimmedName = clientName.trim();
    const trimmedPhone = clientPhone.trim();
    const trimmedMessage = comment.trim();

    const missing = getMissingFields(orderDetails, lang, { name: trimmedName, phone: trimmedPhone });
    if (missing.length > 0) {
      setFormError(`${ORDER_DETAILS_TEXT[lang].missing} ${missing.join(', ')}.`);
      return false;
    }

    let finalMessage = trimmedMessage || t.form.defaultMessage;
    if (cart.length > 0) {
      const cartSummary = buildOrderMessage(cart, lang);
      if (!trimmedMessage) {
        finalMessage = cartSummary;
      } else if (!trimmedMessage.includes(t.orderMessage.greeting)) {
        finalMessage = `${cartSummary}\n\n${t.orderMessage.clientNoteLabel} ${trimmedMessage}`;
      }
    }
    finalMessage = `${finalMessage}\n\n${formatOrderDetails(orderDetails, lang).join('\n')}`;

    setFormError(null);
    const submission: LeadSubmission = {
      id: `DH-${Date.now().toString().slice(-5)}`,
      name: trimmedName,
      phone: trimmedPhone,
      message: finalMessage,
      createdAt: new Date().toLocaleTimeString(lang === 'ky' ? 'ky-KG' : 'ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      total: cart.reduce((sum, i) => sum + (i.unitPrice !== null ? i.unitPrice * i.quantity : 0), 0),
      hasUnpriced: cart.some((i) => i.unitPrice === null),
    };
    setSubmittedLead(submission);
    markOrderSent();
    track('Lead', {
      content_ids: cart.map((i) => i.id),
      num_items: cart.reduce((sum, i) => sum + i.quantity, 0),
      value: submission.total,
      currency: 'KGS',
    });

    // Сначала клиент оплачивает (экран оплаты остаётся открытым), потом одной кнопкой
    // отправляет заказ в WhatsApp. Сразу WhatsApp открываем только если есть позиции
    // с ценой по запросу: тогда сумму нужно сначала согласовать.
    if (submission.hasUnpriced) {
      const win = window.open(buildLeadWhatsAppUrl(submission, 'unpaid'), '_blank');
      if (win) win.opener = null;
    }

    // Сохраняем заказ в CRM (Supabase) и шлём уведомление владельцу в WhatsApp. Ошибка сохранения не мешает клиенту оплатить и отправить заказ.
    void fetch('/api/orders', {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderCode: submission.id,
        name: submission.name,
        phone: submission.phone,
        items: cart.map((i) => ({
          id: i.id,
          name: i.name,
          formatLabel: i.formatLabel,
          unitPrice: i.unitPrice,
          quantity: i.quantity,
        })),
        date: orderDetails.date,
        time: orderDetails.time,
        method: orderDetails.method,
        address: [orderDetails.street, orderDetails.entrance, orderDetails.floor, orderDetails.apartment]
          .filter(Boolean)
          .join(', '),
        comment: trimmedMessage,
        message: submission.message,
        lang,
      }),
    }).catch(() => undefined);

    // Показываем шаги «оплата по QR → заказ и чек в WhatsApp» сразу на месте формы.
    setTimeout(() => {
      document.getElementById('order-done')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
    return true;
  };

  const buildLeadWhatsAppUrl = (lead: LeadSubmission, payment: 'paid' | 'unpaid') => {
    const status = payment === 'paid' ? t.done.paidStatus : t.done.unpaidStatus;
    return buildWhatsAppUrl(
      `${status}\n${t.orderMessage.leadWhatsappHeader(lead.id, lead.name, lead.phone, lead.message)}`,
    );
  };

  const handleLeadSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitOrder(clientMessage);
  };

  const menuGroups: { id: MenuSectionTab; items: DishItem[]; note: string }[] = [
    { id: 'salads', items: SALADS, note: t.menu.groupNotes.salads },
    { id: 'snacks', items: SNACK_ITEMS, note: t.menu.groupNotes.snacks },
    { id: 'hot', items: HOT_ITEMS, note: t.menu.groupNotes.hot },
    { id: 'bakery', items: BAKERY_ITEMS, note: t.menu.groupNotes.bakery },
    { id: 'boards', items: BOARD_ITEMS, note: t.menu.groupNotes.boards },
    { id: 'pizza', items: PIZZA_ITEMS, note: t.menu.groupNotes.pizza },
    { id: 'drinks', items: DRINK_ITEMS, note: t.menu.groupNotes.drinks },
  ];
  const totalCatalogCount =
    menuGroups.reduce((sum, g) => sum + g.items.length, 0) + FESTIVE_SETS.length;
  const showGroup = (id: MenuSectionTab) => menuCategory === 'all' || menuCategory === id;
  const showSets = FESTIVE_SETS.length > 0 && (menuCategory === 'all' || menuCategory === 'sets');

  const renderDishCard = (dish: DishItem) => {
    const activeFormat = getActiveFormat(dish);
    const activeKey = getItemKey(dish.id, activeFormat.label);
    const inCart = cart.find((c) => c.key === activeKey);
    const anyFormatInCart = cart.some((c) => c.id === dish.id);
    const dishName = dish.name[lang];

    return (
      <article
        key={dish.id}
        className={`group flex flex-col overflow-hidden rounded-2xl border transition-all ${
          anyFormatInCart
            ? 'border-[#123C2D] bg-white ring-1 ring-[#123C2D]/15 shadow-sm'
            : 'border-[#123C2D]/12 bg-[#FAF7F2] hover:border-[#123C2D]/30'
        }`}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EDE5D8]">
          <button
            type="button"
            onClick={() => setSelectedDish(dish)}
            className="block h-full w-full text-left"
            aria-label={t.menu.detailsAria(dishName)}
          >
            <ResilientImage
              src={dish.image}
              alt={dishName}
              cropMode={dish.cropMode ?? 'full'}
            />
          </button>
          <span className="pointer-events-none absolute top-3 left-3 rounded-md bg-[#FAF7F2]/92 px-2.5 py-1 text-[11px] font-semibold tracking-[0.08em] text-[#123C2D] uppercase backdrop-blur-xs">
            {dish.category[lang]}
          </span>
          {!dish.image && (
            <span className="pointer-events-none absolute right-3 bottom-3 rounded-md bg-[#123C2D]/85 px-2.5 py-1 text-[11px] font-medium text-[#FAF7F2]">
              {t.menu.photoSoon}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-5">
          <p className="text-xs font-medium tabular-nums text-[#56615B]">
            {dish.formats.length === 1 && dish.formats[0].price === null && !dish.formats[0].weight
              ? t.menu.bakeryFormatSubtitle
              : dish.formats
                  .map((f) => (lang === 'ky' && f.labelKy ? f.labelKy : f.label))
                  .join(' · ')}
          </p>

          <button
            type="button"
            onClick={() => setSelectedDish(dish)}
            className="mt-1.5 text-left"
          >
            <h3 className="font-display text-2xl leading-snug font-semibold text-[#123C2D] transition-colors group-hover:text-[#0D2D22]">
              {dishName}
            </h3>
          </button>

          <p className="mt-2 text-sm leading-relaxed text-[#56615B]">
            {dish.shortDescription[lang]}
          </p>

          {dish.note && (
            <p className="mt-2.5 rounded-lg bg-[#F3ECE0]/70 px-2.5 py-1.5 text-[11px] leading-relaxed text-[#123C2D]">
              {dish.note[lang]}
            </p>
          )}

          {/* Inline Variant / Size Selector (size-row) */}
          <div
            role="group"
            aria-label={t.modal.chooseFormat}
            className={`mt-4 grid gap-2 ${dish.formats.length === 2 || dish.formats.length === 4 ? 'grid-cols-2' : dish.formats.length === 1 ? 'grid-cols-1' : 'grid-cols-3'}`}
          >
            {dish.formats.map((format) => {
              const isSelected = format.label === activeFormat.label;
              const formatLabel = lang === 'ky' && format.labelKy ? format.labelKy : format.label;
              const formatCart = cart.find(
                (c) => c.key === getItemKey(dish.id, format.label),
              );
              return (
                <button
                  key={format.label}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    setSelectedFormats((prev) => ({
                      ...prev,
                      [dish.id]: format.label,
                    }))
                  }
                  className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center text-sm font-medium tabular-nums transition-colors ${
                    isSelected
                      ? 'border-[#123C2D] bg-[#123C2D] text-[#FAF7F2]'
                      : 'border-[#123C2D]/18 bg-white text-[#1F2421] hover:border-[#123C2D]'
                  }`}
                >
                  <span className="leading-tight">{formatLabel}</span>
                  <span
                    className={`mt-0.5 text-xs font-semibold ${
                      isSelected ? 'text-[#C9A45C]' : 'text-[#123C2D]'
                    }`}
                  >
                    {format.price !== null
                      ? formatSom(format.price)
                      : t.menu.priceOnRequestShort}
                  </span>
                  {formatCart && (
                    <span
                      className={`ml-0.5 font-semibold ${
                        isSelected ? 'text-[#C9A45C]' : 'text-[#123C2D]'
                      }`}
                    >
                      ({formatCart.quantity})
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Card Footer: Price + Add / Stepper */}
          <div className="mt-auto pt-4">
            <div className="flex items-center justify-between gap-3 border-t border-[#123C2D]/10 pt-4">
              <div className="min-w-0">
                <p className="text-base font-semibold tabular-nums text-[#123C2D] sm:text-lg">
                  {activeFormat.price !== null
                    ? formatSom(activeFormat.price)
                    : t.menu.priceOnRequest}
                </p>
              </div>

              {inCart ? (
                <div className="flex shrink-0 items-center rounded-lg border border-[#123C2D]/25 bg-white">
                  <button
                    type="button"
                    onClick={() => updateCartQty(activeKey, -1)}
                    aria-label={t.menu.decreaseQtyAria(dishName)}
                    className="flex h-11 w-10 items-center justify-center text-[#123C2D] transition-colors hover:bg-[#F3ECE0]"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-7 text-center text-sm font-semibold tabular-nums text-[#1F2421]">
                    {inCart.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(activeKey, 1)}
                    aria-label={t.menu.increaseQtyAria(dishName)}
                    className="flex h-11 w-10 items-center justify-center text-[#123C2D] transition-colors hover:bg-[#F3ECE0]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => addDishToCart(dish, activeFormat, 1)}
                  className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg bg-[#123C2D] px-4 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{t.menu.addToOrder}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F2421]">
      {/* Top Navigation Bar — Strict 3-Zone Single Row */}
      <header className="sticky top-0 z-40 border-b border-[#123C2D]/10 bg-[#FAF7F2]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap sm:gap-3"
            onClick={() => setMobileMenuOpen(false)}
          >
            <img
              src={BRAND_ASSETS.logo}
              alt="DAAM HOUSE"
              referrerPolicy="no-referrer"
              className="h-9 w-9 shrink-0 rounded-full object-cover"
            />
            <span className="font-display text-xl font-semibold tracking-[0.04em] text-[#123C2D] sm:text-2xl">
              DAAM HOUSE
            </span>
          </a>

          <nav
            aria-label={lang === 'ky' ? 'Негизги навигация' : 'Основная навигация'}
            className="hidden items-center gap-7 lg:flex lg:gap-8"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  if (link.href === '#sets') {
                    e.preventDefault();
                    handleNavClick(link.href);
                  }
                }}
                className="shrink-0 text-sm font-medium whitespace-nowrap text-[#1F2421] transition-colors hover:text-[#123C2D]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {/* Language Switcher РУ / КЫР */}
            <div
              role="group"
              aria-label={lang === 'ky' ? 'Тилди тандоо' : 'Выбор языка'}
              className="inline-flex h-11 shrink-0 items-center rounded-lg border border-[#123C2D]/15 bg-white p-0.5"
            >
              <button
                type="button"
                onClick={() => setLang('ru')}
                aria-pressed={lang === 'ru'}
                className={`h-full rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  lang === 'ru'
                    ? 'bg-[#123C2D] text-[#FAF7F2]'
                    : 'text-[#56615B] hover:text-[#123C2D]'
                }`}
              >
                РУ
              </button>
              <button
                type="button"
                onClick={() => setLang('ky')}
                aria-pressed={lang === 'ky'}
                className={`h-full rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  lang === 'ky'
                    ? 'bg-[#123C2D] text-[#FAF7F2]'
                    : 'text-[#56615B] hover:text-[#123C2D]'
                }`}
              >
                КЫР
              </button>
            </div>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg bg-[#123C2D] px-3.5 text-sm font-semibold whitespace-nowrap text-[#FAF7F2] transition-colors hover:bg-[#0D2D22] sm:px-4"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">{t.nav.order}</span>
              {cartCount > 0 && (
                <span className="tabular-nums text-[#C9A45C]">({cartCount})</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#123C2D]/15 bg-white text-[#123C2D] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Panel */}
        {mobileMenuOpen && (
          <nav
            aria-label={lang === 'ky' ? 'Мобилдик навигация' : 'Мобильная навигация'}
            className="border-t border-[#123C2D]/10 bg-[#FAF7F2] px-4 py-3 lg:hidden"
          >
            <div className="flex flex-col divide-y divide-[#123C2D]/10">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    if (link.href === '#sets') {
                      e.preventDefault();
                    }
                    handleNavClick(link.href);
                  }}
                  className="flex min-h-[48px] items-center justify-between text-base font-medium text-[#1F2421] hover:text-[#123C2D]"
                >
                  <span>{link.label}</span>
                  <ArrowRight className="h-4 w-4 text-[#123C2D]/60" />
                </a>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main id="top">
        {SHOW_POWER_NOTICE && (
          <div role="note" className="border-b-4 border-[#C9A45C] bg-[#123C2D] text-[#FAF7F2]">
            <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 sm:flex-row sm:gap-5 sm:px-6 sm:py-8 lg:px-8">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#C9A45C] text-[#123C2D]">
                <Zap className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
              </span>
              <div className="max-w-3xl">
                <p className="font-display text-2xl leading-tight font-semibold sm:text-3xl">{t.notice.title}</p>
                <p className="mt-2 text-base leading-relaxed sm:text-lg">{t.notice.text}</p>
                <p className="mt-2 text-base leading-relaxed font-semibold text-[#E3C27E] sm:text-lg">{t.notice.promise}</p>
              </div>
            </div>
          </div>
        )}

        {/* 1. Первый экран (Hero) */}
        <section className="mx-auto max-w-6xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14 sm:pb-24 lg:px-8">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#56615B] uppercase">
                {t.hero.eyebrow}
              </p>
              <h1 className="font-display mt-4 text-4xl leading-[1.06] font-semibold text-[#123C2D] sm:text-5xl lg:text-[56px]">
                {t.hero.title}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#56615B] sm:text-lg">
                {t.hero.subtitle}
              </p>
              <p className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#C9A45C]/60 bg-[#FBF5E8] px-3.5 py-2 text-sm font-semibold text-[#123C2D]">
                <Clock className="h-4 w-4 shrink-0 text-[#8A6A2B]" strokeWidth={1.8} />
                <span>{t.hero.preorder}</span>
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <a
                  href="#menu"
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-[#123C2D] px-7 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22]"
                >
                  <span>{t.hero.primaryCta}</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#contacts"
                  className="flex min-h-[48px] items-center justify-center rounded-lg border border-[#123C2D]/25 bg-transparent px-7 text-sm font-semibold text-[#123C2D] transition-colors hover:bg-[#F3ECE0]"
                >
                  {t.hero.secondaryCta}
                </a>
              </div>

              <div className="mt-9 border-t border-[#123C2D]/12 pt-5">
                <p className="text-sm text-[#56615B]">{t.hero.facts}</p>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-[#EDE5D8] lg:aspect-auto lg:h-full lg:min-h-[440px]">
                <ResilientImage
                  src={BRAND_ASSETS.hero}
                  alt={t.hero.imageAlt}
                  loading="eager"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 2. Меню и стоимость: Салаты, Праздничные наборы, Выпечка и самсы */}
        <section
          id="menu"
          className="scroll-mt-20 border-t border-[#123C2D]/10 bg-white py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#56615B] uppercase">
                {t.menu.eyebrow}
              </p>
              <h2 className="font-display mt-2 text-3xl leading-tight font-semibold text-[#123C2D] sm:text-5xl">
                {t.menu.title}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[#56615B]">
                {t.menu.subtitle}
              </p>
            </div>

            {/* Так мы собираем заказ: реальные фото подачи DAAM HOUSE */}
            <div className="mt-8 grid grid-cols-3 gap-2 sm:gap-4">
              {BRAND_ASSETS.servingPhotos.map((src, i) => (
                <div key={src} className="aspect-[4/5] overflow-hidden rounded-xl bg-[#EDE5D8]">
                  <ResilientImage src={src} alt={`${t.menu.servingAlt} ${i + 1}`} />
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-[#56615B]">{t.menu.servingCaption}</p>

            {/* Category Filter Bar (Munduz filter-bar in DAAM HOUSE style) */}
            <div
              role="tablist"
              aria-label={t.menu.eyebrow}
              className="mt-8 flex flex-wrap gap-2"
            >
              {(
                [
                  { id: 'all', label: `${t.menu.filterAll} (${totalCatalogCount})` },
                  ...menuGroups.filter((g) => g.items.length > 0).map((g) => ({
                    id: g.id,
                    label: `${t.menu.groupTitles[g.id]} (${g.items.length})`,
                  })),
                  ...(FESTIVE_SETS.length > 0
                    ? [{ id: 'sets' as const, label: `${t.menu.tabSets} (${FESTIVE_SETS.length})` }]
                    : []),
                ] as { id: MenuFilterCategory; label: string }[]
              ).map((tab) => {
                const selected = menuCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setMenuCategory(tab.id)}
                    className={`min-h-[44px] rounded-lg border px-4 text-sm font-semibold whitespace-nowrap transition-colors ${
                      selected
                        ? 'border-[#123C2D] bg-[#123C2D] text-[#FAF7F2]'
                        : 'border-[#123C2D]/18 bg-[#FAF7F2] text-[#1F2421] hover:border-[#123C2D] hover:bg-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {menuGroups
              .filter((g) => g.id === 'salads' && showGroup(g.id) && g.items.length > 0)
              .map((g, idx) => (
                <div
                  key={g.id}
                  id={`menu-${g.id}`}
                  className={`scroll-mt-24 ${idx === 0 && g.id === 'salads' ? 'mt-10' : 'mt-14 border-t border-[#123C2D]/10 pt-12'}`}
                >
                  <div className="flex flex-col justify-between gap-2 border-b border-[#123C2D]/10 pb-3 sm:flex-row sm:items-baseline">
                    <h3 className="font-display text-2xl font-semibold text-[#123C2D] sm:text-3xl">
                      {t.menu.groupTitles[g.id]}
                    </h3>
                    <p className="text-sm text-[#56615B]">{g.note}</p>
                  </div>
                  <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {g.items.map((dish) => renderDishCard(dish))}
                  </div>
                </div>
              ))}

            {/* Group 2: Праздничные наборы */}
            {showSets && (
              <div
                id="sets"
                className="scroll-mt-24 mt-14 border-t border-[#123C2D]/10 pt-12"
              >
                <div className="flex flex-col justify-between gap-2 border-b border-[#123C2D]/10 pb-3 sm:flex-row sm:items-baseline">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.14em] text-[#56615B] uppercase">
                      {t.sets.eyebrow}
                    </p>
                    <h3 className="font-display mt-1 text-2xl font-semibold text-[#123C2D] sm:text-3xl">
                      {t.sets.title}
                    </h3>
                  </div>
                  <p className="max-w-md text-sm text-[#56615B]">{t.sets.subtitle}</p>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
                  {FESTIVE_SETS.map((setItem) => {
                    const setKey = getItemKey(setItem.id, 'set');
                    const inCart = cart.find((c) => c.key === setKey);
                    const setLabel = `${setItem.code[lang]} «${setItem.name[lang]}»`;
                    const setHighlights = setItem.highlights[lang];

                    return (
                      <article
                        key={setItem.id}
                        className={`flex flex-col overflow-hidden rounded-2xl border transition-all ${
                          inCart
                            ? 'border-[#123C2D] bg-white ring-1 ring-[#123C2D]/15 shadow-sm'
                            : 'border-[#123C2D]/12 bg-[#FAF7F2] hover:border-[#123C2D]/30'
                        }`}
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EDE5D8]">
                          <ResilientImage
                            src={setItem.image}
                            alt={setLabel}
                          />
                          <span className="pointer-events-none absolute top-3 left-3 rounded-md bg-[#FAF7F2]/92 px-2.5 py-1 text-[11px] font-semibold tracking-[0.08em] text-[#123C2D] uppercase backdrop-blur-xs">
                            {setItem.code[lang]}
                          </span>
                        </div>

                        <div className="flex flex-1 flex-col p-5">
                          <p className="text-xs font-medium text-[#56615B]">
                            {setItem.guests[lang]} · {t.sets.preOrderShort}
                          </p>
                          <h4 className="font-display mt-1.5 text-3xl font-semibold text-[#123C2D]">
                            {setItem.name[lang]}
                          </h4>
                          <p className="mt-2.5 text-sm leading-relaxed text-[#56615B]">
                            {setItem.composition[lang]}
                          </p>

                          <details className="group/details mt-3.5 rounded-xl border border-[#123C2D]/12 bg-white/80">
                            <summary className="flex min-h-[40px] cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2 text-xs font-semibold text-[#123C2D] select-none [&::-webkit-details-marker]:hidden">
                              <span>{t.sets.highlightsSummary(setHighlights.length)}</span>
                              <ChevronDown className="h-4 w-4 shrink-0 text-[#56615B] transition-transform duration-200 group-open/details:rotate-180" />
                            </summary>
                            <div className="border-t border-[#123C2D]/10 px-3.5 pt-2.5 pb-3">
                              <ul className="space-y-1 text-xs leading-relaxed text-[#56615B]">
                                {setHighlights.map((point) => (
                                  <li key={point} className="flex items-start gap-2">
                                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#C9A45C]" />
                                    <span>{point}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </details>

                          <div className="mt-auto pt-4">
                            <div className="flex items-center justify-between gap-3 border-t border-[#123C2D]/10 pt-4">
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[#123C2D]">
                                  {setItem.priceNote[lang]}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => handleRequestFestiveSet(setItem)}
                                  className="mt-0.5 text-xs font-medium text-[#56615B] underline-offset-4 hover:text-[#123C2D] hover:underline"
                                >
                                  {t.sets.requestCta}
                                </button>
                              </div>

                              {inCart ? (
                                <div className="flex shrink-0 items-center rounded-lg border border-[#123C2D]/25 bg-white">
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(setKey, -1)}
                                    aria-label={t.menu.decreaseQtyAria(setLabel)}
                                    className="flex h-11 w-10 items-center justify-center text-[#123C2D] transition-colors hover:bg-[#F3ECE0]"
                                  >
                                    <Minus className="h-4 w-4" />
                                  </button>
                                  <span className="w-7 text-center text-sm font-semibold tabular-nums text-[#1F2421]">
                                    {inCart.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(setKey, 1)}
                                    aria-label={t.menu.increaseQtyAria(setLabel)}
                                    className="flex h-11 w-10 items-center justify-center text-[#123C2D] transition-colors hover:bg-[#F3ECE0]"
                                  >
                                    <Plus className="h-4 w-4" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => addFestiveSetToCart(setItem)}
                                  className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg bg-[#123C2D] px-4 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22]"
                                >
                                  <Plus className="h-4 w-4" />
                                  <span>{t.sets.addToOrderCta}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {menuGroups
              .filter((g) => g.id !== 'salads' && showGroup(g.id) && g.items.length > 0)
              .map((g, idx) => (
                <div
                  key={g.id}
                  id={`menu-${g.id}`}
                  className={`scroll-mt-24 ${idx === 0 && g.id === 'salads' ? 'mt-10' : 'mt-14 border-t border-[#123C2D]/10 pt-12'}`}
                >
                  <div className="flex flex-col justify-between gap-2 border-b border-[#123C2D]/10 pb-3 sm:flex-row sm:items-baseline">
                    <h3 className="font-display text-2xl font-semibold text-[#123C2D] sm:text-3xl">
                      {t.menu.groupTitles[g.id]}
                    </h3>
                    <p className="text-sm text-[#56615B]">{g.note}</p>
                  </div>
                  <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {g.items.map((dish) => renderDishCard(dish))}
                  </div>
                </div>
              ))}

          </div>
        </section>

        {/* 3. Как всё работает — 3 шага + Видео процесса */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-t border-[#123C2D]/10 bg-[#FAF7F2] py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#56615B] uppercase">
                {t.howItWorks.eyebrow}
              </p>
              <h2 className="font-display mt-2 text-3xl leading-tight font-semibold text-[#123C2D] sm:text-5xl">
                {t.howItWorks.title}
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((step) => (
                <div
                  key={step.number}
                  className="flex flex-col border-t border-[#123C2D]/20 pt-6"
                >
                  <span className="font-display text-4xl font-semibold tabular-nums text-[#C9A45C]">
                    {step.number}
                  </span>
                  <h3 className="font-display mt-3 text-2xl font-semibold text-[#123C2D]">
                    {step.title[lang]}
                  </h3>
                  <p className="mt-3 text-base leading-relaxed text-[#56615B]">
                    {step.description[lang]}
                  </p>
                </div>
              ))}
            </div>

            <ProcessVideoPlayer lang={lang} />
          </div>
        </section>

        {/* 4. Контакты, расчёт заказа и форма заявки (строго 3 поля) */}
        <section
          ref={contactsSectionRef}
          id="contacts"
          className="scroll-mt-20 border-t border-[#123C2D]/10 bg-[#F3ECE0] py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl">
                <div>
                  <p className="text-xs font-semibold tracking-[0.16em] text-[#56615B] uppercase">
                    {t.contacts.eyebrow}
                  </p>
                  <h2 className="font-display mt-2 text-3xl leading-tight font-semibold text-[#123C2D] sm:text-5xl">
                    {t.contacts.title}
                  </h2>
                  <p className="mt-3 text-base text-[#56615B]">{t.contacts.subtitle}</p>
                </div>

            </div>

            {/* 1. Заказ: блюда, сумма и данные клиента */}
            <div className="mx-auto mt-8 max-w-3xl">
                <div className="rounded-2xl border border-[#123C2D]/12 bg-white p-6 sm:p-8 lg:p-10">
                  <h3 className="font-display text-3xl font-semibold text-[#123C2D]">
                    {t.form.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#56615B]">{t.form.subtitle}</p>

                  {/* Встроенный расчёт заказа (как #orderCart у Munduz) */}
                  {!submittedLead && (
                    <div
                      id="orderCart"
                      className="mt-6 rounded-xl border border-[#123C2D]/14 bg-[#FAF7F2] p-4 sm:p-5"
                    >
                      {cart.length === 0 ? (
                        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                          <div>
                            <p className="text-sm font-semibold text-[#123C2D]">
                              {t.orderSummary.emptyTitle}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[#56615B]">
                              {t.orderSummary.emptyDesc}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => scrollToMenuSection()}
                            className="min-h-[40px] shrink-0 rounded-lg border border-[#123C2D]/25 bg-white px-4 text-xs font-semibold text-[#123C2D] transition-colors hover:bg-[#123C2D] hover:text-[#FAF7F2]"
                          >
                            {t.orderSummary.goToMenuBtn}
                          </button>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center justify-between gap-2 border-b border-[#123C2D]/10 pb-3">
                            <p className="text-sm font-semibold text-[#123C2D]">
                              {t.orderSummary.title}{' '}
                              <span className="font-normal tabular-nums text-[#56615B]">
                                · {t.orderSummary.countLabel(cartCount)}
                              </span>
                            </p>
                            <button
                              type="button"
                              onClick={() => setCart([])}
                              className="text-xs font-medium text-[#56615B] underline-offset-4 hover:text-[#123C2D] hover:underline"
                            >
                              {t.orderSummary.clearBtn}
                            </button>
                          </div>

                          <ul className="divide-y divide-[#123C2D]/10">
                            {cart.map((item) => {
                              const localizedName = getLocalizedItemName(
                                item.id,
                                item.name,
                                lang,
                              );
                              const localizedFormat = getLocalizedFormatLabel(
                                item.id,
                                item.formatLabel,
                                lang,
                              );
                              const lineTotal =
                                item.unitPrice !== null
                                  ? formatSom(item.unitPrice * item.quantity)
                                  : '—';

                              return (
                                <li
                                  key={item.key}
                                  className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                                >
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold text-[#1F2421]">
                                      {localizedName}
                                    </p>
                                    <p className="mt-0.5 text-xs tabular-nums text-[#56615B]">
                                      {localizedFormat} ·{' '}
                                      {item.unitPrice !== null
                                        ? formatSom(item.unitPrice)
                                        : t.menu.priceOnRequest}
                                    </p>
                                  </div>

                                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                                    <div className="flex items-center rounded-lg border border-[#123C2D]/15 bg-white">
                                      <button
                                        type="button"
                                        onClick={() => updateCartQty(item.key, -1)}
                                        aria-label={t.menu.decreaseQtyAria(localizedName)}
                                        className="flex h-9 w-9 items-center justify-center text-[#123C2D] hover:bg-[#F3ECE0]"
                                      >
                                        <Minus className="h-3.5 w-3.5" />
                                      </button>
                                      <span className="w-7 text-center text-xs font-semibold tabular-nums text-[#1F2421]">
                                        {item.quantity}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => updateCartQty(item.key, 1)}
                                        aria-label={t.menu.increaseQtyAria(localizedName)}
                                        className="flex h-9 w-9 items-center justify-center text-[#123C2D] hover:bg-[#F3ECE0]"
                                      >
                                        <Plus className="h-3.5 w-3.5" />
                                      </button>
                                    </div>

                                    <span className="min-w-[82px] text-right text-sm font-semibold tabular-nums text-[#123C2D]">
                                      {lineTotal}
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() => removeCartItem(item.key)}
                                      aria-label={t.cart.removeAria(localizedName)}
                                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#56615B] transition-colors hover:bg-white hover:text-[#123C2D]"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>

                          <div className="mt-1 border-t border-[#123C2D]/12 pt-3">
                            <div className="flex items-baseline justify-between gap-4">
                              <span className="text-sm font-medium text-[#56615B]">
                                {t.orderSummary.totalKnownLabel}
                              </span>
                              <span className="text-lg font-semibold tabular-nums text-[#123C2D]">
                                {cartKnownTotal > 0
                                  ? formatSom(cartKnownTotal)
                                  : t.orderSummary.totalRequestVal}
                              </span>
                            </div>
                            {hasUnpricedCartItems && (
                              <p className="mt-1.5 text-xs leading-relaxed text-[#56615B]">
                                {cartKnownTotal > 0
                                  ? t.orderSummary.partialNote
                                  : t.orderSummary.unpricedOnlyNote}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {submittedLead ? (
                    <div id="order-done" className="mt-6 scroll-mt-24 space-y-4">
                      <div className="rounded-xl bg-[#123C2D] p-5 text-[#FAF7F2]">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C9A45C] text-[#123C2D]">
                            <Check className="h-5 w-5" />
                          </span>
                          <p className="font-semibold">{t.done.title(submittedLead.id)}</p>
                        </div>
                        {submittedLead.total ? (
                          <p className="mt-3 text-sm text-[#FAF7F2]/80">
                            {t.done.amountLabel}{' '}
                            <span className="text-2xl font-semibold tabular-nums text-[#FAF7F2]">
                              {formatSom(submittedLead.total)}
                            </span>
                          </p>
                        ) : null}
                        {submittedLead.hasUnpriced && (
                          <p className="mt-1 text-xs text-[#FAF7F2]/70">{t.done.unpricedNote}</p>
                        )}
                      </div>

                      <div className="rounded-xl border border-[#123C2D]/15 bg-white p-5">
                        <p className="text-sm font-semibold text-[#123C2D]">{t.done.payTitle}</p>
                        <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                          <img
                            src="/assets/daam/qr-demir-bank.png"
                            alt={t.payment.qrAlt}
                            className="h-56 w-56 shrink-0 rounded-xl border border-[#123C2D]/10 bg-white object-contain p-2"
                          />
                          <div className="order-first w-full space-y-3 sm:order-none">
                            <p className="text-base font-semibold text-[#123C2D]">{t.done.bankAppCallout}</p>
                            <p className="text-sm leading-relaxed text-[#56615B]">
                              {submittedLead.total
                                ? t.done.step2Text(formatSom(submittedLead.total))
                                : t.done.step2TextNoSum}
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                              {BANK_APP_LINKS.map((bank) => (
                                <a
                                  key={bank.name}
                                  href={bank.href}
                                  className="flex min-h-[50px] items-center justify-center rounded-lg bg-[#123C2D] px-3 text-base font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0E3024]"
                                >
                                  {bank.name}
                                </a>
                              ))}
                              <a
                                href="/assets/daam/qr-demir-bank.png"
                                download="DAAM-HOUSE-QR-oplata.png"
                                className="flex min-h-[50px] items-center justify-center rounded-lg border-2 border-[#123C2D] bg-white px-3 text-base font-semibold text-[#123C2D] transition-colors hover:bg-[#F3ECE0]"
                              >
                                {t.done.otherBankBtn}
                              </a>
                            </div>
                            <p className="text-xs leading-relaxed text-[#56615B]">{t.done.bankAppHint}</p>
                            <p className="rounded-lg bg-[#F3ECE0] px-3 py-2 text-sm font-semibold text-[#123C2D]">
                              {t.done.payCommentHint(submittedLead.id)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#123C2D]/15 bg-[#FAF7F2] p-5">
                        <p className="text-sm font-semibold text-[#123C2D]">{t.done.sendTitle}</p>
                        <p className="mt-1 text-sm text-[#56615B]">{t.done.sendText}</p>
                        <a
                          href={buildLeadWhatsAppUrl(submittedLead, 'paid')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 flex min-h-[50px] items-center justify-center gap-2 rounded-lg bg-[#1F8A4C] px-5 text-base font-semibold text-white transition-colors hover:bg-[#18703D]"
                        >
                          <MessageCircle className="h-5 w-5" />
                          <span>{t.done.sendBtn}</span>
                        </a>
                        <a
                          href={buildLeadWhatsAppUrl(submittedLead, 'unpaid')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 flex min-h-[46px] items-center justify-center rounded-lg border border-[#123C2D]/30 bg-white px-5 text-sm font-semibold text-[#123C2D] transition-colors hover:bg-[#F3ECE0]"
                        >
                          {t.done.sendUnpaidBtn}
                        </a>
                      </div>

                      <details className="rounded-xl border border-[#123C2D]/10 bg-white p-4 text-sm">
                        <summary className="cursor-pointer font-semibold text-[#123C2D]">{t.done.detailsTitle}</summary>
                        <p className="mt-3 whitespace-pre-line text-[#1F2421]">{submittedLead.message}</p>
                      </details>

                      <button
                        type="button"
                        onClick={() => {
                          setSubmittedLead(null);
                          setClientMessage('');
                        }}
                        className="min-h-[46px] w-full rounded-lg border border-[#123C2D]/25 bg-white px-5 text-sm font-semibold text-[#123C2D] transition-colors hover:bg-[#F3ECE0]"
                      >
                        {t.form.newLeadBtn}
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleLeadSubmit} noValidate className="mt-6 space-y-5">
                      <div>
                        <label
                          htmlFor="lead-name"
                          className="block text-sm font-semibold text-[#123C2D]"
                        >
                          {t.form.nameLabel}
                        </label>
                        <input
                          ref={nameInputRef}
                          id="lead-name"
                          name="name"
                          type="text"
                          required
                          autoComplete="name"
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          placeholder={t.form.namePlaceholder}
                          className="mt-2 block min-h-[48px] w-full rounded-lg border border-[#123C2D]/20 bg-[#FAF7F2] px-4 text-base text-[#1F2421] placeholder:text-[#56615B]/70 focus:border-[#123C2D] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="lead-phone"
                          className="block text-sm font-semibold text-[#123C2D]"
                        >
                          {t.form.phoneLabel}
                        </label>
                        <input
                          id="lead-phone"
                          name="phone"
                          type="tel"
                          required
                          autoComplete="tel"
                          value={clientPhone}
                          onChange={(e) => setClientPhone(e.target.value)}
                          placeholder={t.form.phonePlaceholder}
                          className="mt-2 block min-h-[48px] w-full rounded-lg border border-[#123C2D]/20 bg-[#FAF7F2] px-4 text-base tabular-nums text-[#1F2421] placeholder:text-[#56615B]/70 focus:border-[#123C2D] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <OrderDetailsFields
                        value={orderDetails}
                        onChange={setOrderDetails}
                        lang={lang}
                        labelClassName="block text-sm font-semibold text-[#123C2D]"
                        inputClassName="mt-2 block min-h-[48px] w-full rounded-lg border border-[#123C2D]/20 bg-[#FAF7F2] px-4 text-base text-[#1F2421] placeholder:text-[#56615B]/70 focus:border-[#123C2D] focus:bg-white focus:outline-none"
                      />

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="lead-message"
                            className="block text-sm font-semibold text-[#123C2D]"
                          >
                            {t.form.messageLabel}
                          </label>
                          {cart.length > 0 && !clientMessage && (
                            <button
                              type="button"
                              onClick={() => setClientMessage(buildOrderMessage(cart, lang))}
                              className="text-xs font-medium text-[#123C2D] underline underline-offset-4"
                            >
                              {t.form.insertCartBtn}
                            </button>
                          )}
                        </div>
                        <textarea
                          id="lead-message"
                          name="message"
                          rows={4}
                          value={clientMessage}
                          onChange={(e) => setClientMessage(e.target.value)}
                          placeholder={t.form.messagePlaceholder}
                          className="mt-2 block w-full rounded-lg border border-[#123C2D]/20 bg-[#FAF7F2] px-4 py-3 text-base text-[#1F2421] placeholder:text-[#56615B]/70 focus:border-[#123C2D] focus:bg-white focus:outline-none"
                        />
                      </div>

                      {formError && (
                        <p role="alert" className="text-sm font-medium text-[#8B2635]">
                          {formError}
                        </p>
                      )}

                      <button
                        type="submit"
                        className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-lg bg-[#123C2D] px-6 text-base font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22]"
                      >
                        <span>{t.form.submitBtn}</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>

                      <p className="text-xs leading-relaxed text-[#56615B]">
                        {t.form.helperNote}
                      </p>
                    </form>
                  )}
                </div>
            </div>

            {/* 2. Оплата: QR-код, WhatsApp и напоминание про чек */}
            <div className="mx-auto mt-10 max-w-3xl space-y-5">
              <div className="flex items-start gap-3 rounded-2xl border border-[#C9A45C]/50 bg-[#FBF5E8] p-5">
                <Bell className="mt-0.5 h-5 w-5 shrink-0 text-[#8A6A2B]" strokeWidth={1.8} />
                <div>
                  <p className="text-sm font-semibold text-[#123C2D]">{t.payment.reminderTitle}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#56615B]">{t.payment.reminderText}</p>
                </div>
              </div>

                {/* Официальный QR WhatsApp Business */}
                <div className="flex flex-col items-start gap-5 rounded-2xl border border-[#123C2D]/12 bg-white p-5 sm:flex-row sm:items-center">
                  <div className="h-36 w-36 shrink-0 overflow-hidden rounded-xl border border-[#123C2D]/10 bg-[#121716] p-1">
                    <img
                      src={BRAND_ASSETS.whatsappQr}
                      alt={t.contacts.whatsappQrAlt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#123C2D]">
                      <MessageCircle className="h-4 w-4" />
                      <span>{t.contacts.whatsappTitle}</span>
                    </div>
                    <p className="text-sm leading-relaxed text-[#56615B]">
                      {t.contacts.whatsappDesc}
                    </p>
                    <a
                      href={CONTACT_INFO.whatsappUrl}
                      onClick={() => track('Contact', { method: 'whatsapp' })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#123C2D] px-4 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>{t.contacts.whatsappBtn}</span>
                    </a>
                  </div>
                </div>

              {/* 3. Контакты */}
                <dl className="space-y-4 border-t border-[#123C2D]/12 pt-6 text-sm">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#123C2D]" strokeWidth={1.7} />
                    <div>
                      <dt className="font-semibold text-[#123C2D]">{t.contacts.cityLabel}</dt>
                      <dd className="mt-0.5 text-[#56615B]">{CONTACT_INFO.city[lang]}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#123C2D]" strokeWidth={1.7} />
                    <div>
                      <dt className="font-semibold text-[#123C2D]">{t.contacts.phoneLabel}</dt>
                      <dd className="mt-0.5">
                        <a
                          href={CONTACT_INFO.phoneHref}
                          onClick={() => track('Contact', { method: 'phone' })}
                          className="font-medium tabular-nums text-[#123C2D] underline-offset-4 hover:underline"
                        >
                          {CONTACT_INFO.phoneDisplay}
                        </a>
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Instagram
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#123C2D]"
                      strokeWidth={1.7}
                    />
                    <div>
                      <dt className="font-semibold text-[#123C2D]">{t.contacts.instagramLabel}</dt>
                      <dd className="mt-0.5">
                        <a
                          href={CONTACT_INFO.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-[#123C2D] underline-offset-4 hover:underline"
                        >
                          {CONTACT_INFO.instagramHandle}
                        </a>
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#123C2D]" strokeWidth={1.7} />
                    <div>
                      <dt className="font-semibold text-[#123C2D]">{t.contacts.hoursLabel}</dt>
                      <dd className="mt-0.5 tabular-nums text-[#56615B]">
                        {t.contacts.hoursValue}
                      </dd>
                    </div>
                  </div>
                </dl>

            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#123C2D]/10 bg-[#FAF7F2] py-10 pb-24 md:pb-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <p className="font-display text-2xl font-semibold text-[#123C2D]">DAAM HOUSE</p>
            <p className="mt-1 text-sm text-[#56615B]">{t.footer.tagline}</p>
          </div>

          <nav
            aria-label={lang === 'ky' ? 'Төмөнкү навигация' : 'Навигация в подвале'}
            className="flex flex-wrap gap-x-6 gap-y-2"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  if (link.href === '#sets') {
                    e.preventDefault();
                    handleNavClick(link.href);
                  }
                }}
                className="text-sm text-[#56615B] transition-colors hover:text-[#123C2D]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <p className="text-xs text-[#56615B]">© 2026 DAAM HOUSE</p>
        </div>
      </footer>

      {/* Плавающая панель заказа (Desktop bottom-left + Mobile sticky bottom bar) */}
      {cartCount > 0 && !isContactsVisible && (
        <div
          id="orderDock"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-[#123C2D]/15 bg-[#FAF7F2]/95 p-3 backdrop-blur-md md:inset-x-auto md:bottom-5 md:left-6 md:rounded-2xl md:border md:bg-white/95 md:p-3.5 md:shadow-xl"
        >
          <div className="flex items-center justify-between gap-3 md:gap-5">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-2 text-left transition-colors hover:bg-[#F3ECE0]"
            >
              <ShoppingBag className="h-4 w-4 shrink-0 text-[#123C2D]" />
              <div>
                <p className="text-xs font-medium text-[#56615B] tabular-nums">
                  {t.orderSummary.dockPrefix}: {t.orderSummary.countLabel(cartCount)}
                </p>
                <p className="text-sm font-semibold tabular-nums text-[#123C2D]">
                  {cartKnownTotal > 0
                    ? formatSom(cartKnownTotal)
                    : t.orderSummary.totalRequestVal}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => scrollToContactsAndFocus()}
              className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg bg-[#123C2D] px-4 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22]"
            >
              <span>{t.orderSummary.dockAction}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {paymentStatus && (
        <div
          role="status"
          className={`fixed inset-x-4 top-4 z-[60] mx-auto flex max-w-xl items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${
            paymentStatus === 'success'
              ? 'border-[#123C2D]/20 bg-[#EAF2EC] text-[#123C2D]'
              : 'border-[#A63D2F]/20 bg-[#FBEDEA] text-[#7A2A20]'
          }`}
        >
          <span className="flex-1 leading-relaxed">
            {paymentStatus === 'success' ? t.cart.paymentSuccess : t.cart.paymentCancel}
          </span>
          <button
            type="button"
            onClick={() => setPaymentStatus(null)}
            aria-label={t.cart.closeAria}
            className="-m-1 rounded p-1 hover:bg-black/5"
          >
            ×
          </button>
        </div>
      )}

      {/* Dish Detail Modal */}
      <DishDetailModal
        dish={selectedDish}
        lang={lang}
        onClose={() => setSelectedDish(null)}
        onAdd={(dish, format, qty) => addDishToCart(dish, format, qty)}
      />

      {/* Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        lang={lang}
        orderText={buildOrderMessage(cart, lang)}
        name={clientName}
        phone={clientPhone}
        details={orderDetails}
        onNameChange={setClientName}
        onPhoneChange={setClientPhone}
        onDetailsChange={setOrderDetails}
        onSubmitOrder={(comment) => {
          if (submitOrder(comment)) {
            setCartOpen(false);
          }
        }}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemove={removeCartItem}
        onClear={() => setCart([])}
      />

      {/* DAAM HOUSE Chat Bots Widget */}
      <ChatBotsWidget
        lang={lang}
        hasCartItems={cartCount > 0}
        cartSummary={buildOrderMessage(cart, lang)}
        onTransferSummaryToForm={(summary) => scrollToContactsAndFocus(summary)}
      />
    </div>
  );
}
