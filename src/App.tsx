import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { track } from './lib/pixel';
import {
  ArrowRight,
  Check,
  Bell,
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
import { PaymentSection } from './components/PaymentSection';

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
import { MenuFilm } from './components/MenuFilm';
import { KitchenVideo } from './components/KitchenVideo';
import { ProcessVideoPlayer } from './components/ProcessVideoPlayer';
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
  FormatOption,
  formatSom,
  getLocalizedFormatLabel,
  getLocalizedItemName,
  MenuSectionTab,
  SALADS,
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
  const [isOrderVisible, setIsOrderVisible] = useState(false);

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
  const orderSectionRef = useRef<HTMLElement | null>(null);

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
      if (window.innerWidth >= 1280) setMobileMenuOpen(false);
    };
    window.addEventListener('resize', closeOnResize);
    return () => window.removeEventListener('resize', closeOnResize);
  }, [mobileMenuOpen]);

  useEffect(() => {
    const target = orderSectionRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsOrderVisible(entry.isIntersecting);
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
      { href: '#photos', label: 'Видео' },
      { href: '#how-it-works', label: t.nav.howItWorks },
      { href: '#order', label: t.nav.checkout },
      { href: '#payment', label: lang === 'ky' ? 'Төлөм' : 'Оплата' },
      { href: '#contacts', label: t.nav.contacts },
    ],
    [t, lang],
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

  const scrollToMenuSection = () => {
    document.getElementById('menu')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleNavClick = () => setMobileMenuOpen(false);

  const scrollToOrderAndFocus = (prefillMessage?: string) => {
    if (prefillMessage !== undefined) {
      setClientMessage(prefillMessage);
      setSubmittedLead(null);
      setFormError(null);
    }
    const section = document.getElementById('order');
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
    scrollToOrderAndFocus(summary);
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
      courier: orderDetails.method === 'delivery',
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
  return (
    <div className="min-h-screen bg-[#072E23] text-[#F8F1E2]">
      {/* Top Navigation Bar — Strict 3-Zone Single Row */}
      <header className="sticky top-0 z-40 bg-[#03251D]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-2 px-4 sm:gap-8 sm:px-6">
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
            <span className={`font-display text-[15px] ${cartCount > 0 ? 'max-[439px]:hidden' : 'max-[379px]:hidden'} font-semibold text-[#F8F1E2] sm:text-2xl`}>
              DAAM HOUSE
            </span>
          </a>

          <nav
            aria-label={lang === 'ky' ? 'Негизги навигация' : 'Основная навигация'}
            className="hidden items-center gap-6 xl:flex"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="shrink-0 text-sm font-medium whitespace-nowrap text-[#F8F1E2] transition-colors hover:text-[#F8F1E2]"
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
              className="inline-flex h-11 shrink-0 items-center rounded-lg border border-[#F8F1E2]/15 bg-[#0C3E2F] p-0.5"
            >
              <button
                type="button"
                onClick={() => setLang('ru')}
                aria-pressed={lang === 'ru'}
                className={`h-full rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  lang === 'ru'
                    ? 'bg-[#F8F1E2] text-[#05291F]'
                    : 'text-[#BCCBC0] hover:text-[#F8F1E2]'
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
                    ? 'bg-[#F8F1E2] text-[#05291F]'
                    : 'text-[#BCCBC0] hover:text-[#F8F1E2]'
                }`}
              >
                КЫР
              </button>
            </div>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg bg-[#F8F1E2] px-3.5 text-sm font-semibold whitespace-nowrap text-[#05291F] transition-colors hover:bg-white sm:px-4"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">{t.nav.order}</span>
              {cartCount > 0 && (
                <span className="tabular-nums text-[#9A4B00]">({cartCount})</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-[#F8F1E2]/15 bg-[#0C3E2F] text-[#F8F1E2] xl:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Panel */}
        {mobileMenuOpen && (
          <nav
            aria-label={lang === 'ky' ? 'Мобилдик навигация' : 'Мобильная навигация'}
            className="border-t border-[#F8F1E2]/10 bg-[#072E23] px-4 py-3 xl:hidden"
          >
            <div className="flex flex-col divide-y divide-[#F8F1E2]/10">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={handleNavClick}
                  className="flex min-h-[48px] items-center justify-between text-base font-medium text-[#F8F1E2] hover:text-[#F8F1E2]"
                >
                  <span>{link.label}</span>
                  <ArrowRight className="h-4 w-4 text-[#F8F1E2]/60" />
                </a>
              ))}
            </div>
          </nav>
        )}
      </header>

      <main id="top">
        {/* 1–3. Первый экран, меню и «Как всё работает» одной 3D-сценой */}
        <MenuFilm
          lang={lang}
          groups={menuGroups}
          cart={cart}
          getItemKey={getItemKey}
          getActiveFormat={getActiveFormat}
          onSelectFormat={(dish, format) =>
            setSelectedFormats((prev) => ({ ...prev, [dish.id]: format.label }))
          }
          onAdd={(dish, format) => addDishToCart(dish, format, 1)}
          onQty={updateCartQty}
          onOpenDish={setSelectedDish}
        />

        <KitchenVideo lang={lang} />

        <section className="relative z-10 bg-[#03251D] pb-16 sm:pb-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <ProcessVideoPlayer lang={lang} />
          </div>
        </section>

        {/* 4. Оформление заказа: расчёт и форма */}
        <section
          ref={orderSectionRef}
          id="order"
          className="scroll-mt-20 border-t border-[#F8F1E2]/10 bg-[#0A3628] py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl">
                <div>
                  <h2 className="font-display text-3xl leading-tight font-semibold text-[#F8F1E2] sm:text-5xl">
                    {t.form.title}
                  </h2>
                  <p className="mt-3 text-base text-[#BCCBC0]">{t.form.subtitle}</p>
                </div>

            </div>

            {/* 1. Заказ: блюда, сумма и данные клиента */}
            <div className="mx-auto mt-8 max-w-3xl">
                <div className="rounded-2xl border border-[#F8F1E2]/12 bg-[#0C3E2F] p-6 sm:p-8 lg:p-10">
                  {/* Встроенный расчёт заказа (как #orderCart у Munduz) */}
                  {!submittedLead && (
                    <div
                      id="orderCart"
                      className="rounded-xl border border-[#F8F1E2]/14 bg-[#072E23] p-4 sm:p-5"
                    >
                      {cart.length === 0 ? (
                        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                          <div>
                            <p className="text-sm font-semibold text-[#F8F1E2]">
                              {t.orderSummary.emptyTitle}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[#BCCBC0]">
                              {t.orderSummary.emptyDesc}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => scrollToMenuSection()}
                            className="min-h-[40px] shrink-0 rounded-lg border border-[#F8F1E2]/25 bg-[#0C3E2F] px-4 text-xs font-semibold text-[#F8F1E2] transition-colors hover:bg-[#F8F1E2] hover:text-[#05291F]"
                          >
                            {t.orderSummary.goToMenuBtn}
                          </button>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-center justify-between gap-2 border-b border-[#F8F1E2]/10 pb-3">
                            <p className="text-sm font-semibold text-[#F8F1E2]">
                              {t.orderSummary.title}{' '}
                              <span className="font-normal tabular-nums text-[#BCCBC0]">
                                · {t.orderSummary.countLabel(cartCount)}
                              </span>
                            </p>
                            <button
                              type="button"
                              onClick={() => setCart([])}
                              className="text-xs font-medium text-[#BCCBC0] underline-offset-4 hover:text-[#F8F1E2] hover:underline"
                            >
                              {t.orderSummary.clearBtn}
                            </button>
                          </div>

                          <ul className="divide-y divide-[#F8F1E2]/10">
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
                                    <p className="truncate text-sm font-semibold text-[#F8F1E2]">
                                      {localizedName}
                                    </p>
                                    <p className="mt-0.5 text-xs tabular-nums text-[#BCCBC0]">
                                      {localizedFormat} ·{' '}
                                      {item.unitPrice !== null
                                        ? formatSom(item.unitPrice)
                                        : t.menu.priceOnRequest}
                                    </p>
                                  </div>

                                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                                    <div className="flex items-center rounded-lg border border-[#F8F1E2]/15 bg-[#0C3E2F]">
                                      <button
                                        type="button"
                                        onClick={() => updateCartQty(item.key, -1)}
                                        aria-label={t.menu.decreaseQtyAria(localizedName)}
                                        className="flex h-9 w-9 items-center justify-center text-[#F8F1E2] hover:bg-white/10"
                                      >
                                        <Minus className="h-3.5 w-3.5" />
                                      </button>
                                      <span className="w-7 text-center text-xs font-semibold tabular-nums text-[#F8F1E2]">
                                        {item.quantity}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => updateCartQty(item.key, 1)}
                                        aria-label={t.menu.increaseQtyAria(localizedName)}
                                        className="flex h-9 w-9 items-center justify-center text-[#F8F1E2] hover:bg-white/10"
                                      >
                                        <Plus className="h-3.5 w-3.5" />
                                      </button>
                                    </div>

                                    <span className="min-w-[82px] text-right text-sm font-semibold tabular-nums text-[#F8F1E2]">
                                      {lineTotal}
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() => removeCartItem(item.key)}
                                      aria-label={t.cart.removeAria(localizedName)}
                                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#BCCBC0] transition-colors hover:bg-white/10 hover:text-[#F8F1E2]"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>

                          <div className="mt-1 border-t border-[#F8F1E2]/12 pt-3">
                            <div className="flex items-baseline justify-between gap-4">
                              <span className="text-sm font-medium text-[#BCCBC0]">
                                {t.orderSummary.totalKnownLabel}
                              </span>
                              <span className="text-lg font-semibold tabular-nums text-[#F8F1E2]">
                                {cartKnownTotal > 0
                                  ? formatSom(cartKnownTotal)
                                  : t.orderSummary.totalRequestVal}
                              </span>
                            </div>
                            {hasUnpricedCartItems && (
                              <p className="mt-1.5 text-xs leading-relaxed text-[#BCCBC0]">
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
                    <div id="order-done" className="scroll-mt-24 space-y-4">
                      <div className="rounded-xl bg-[#0E4B39] p-5 text-[#F8F1E2]">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C9A45C] text-[#05291F]">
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
                        {submittedLead.courier && (
                          <p className="mt-2 text-sm font-medium text-[#FAF7F2]">{ORDER_DETAILS_TEXT[lang].courierPaid}</p>
                        )}
                        {submittedLead.hasUnpriced && (
                          <p className="mt-1 text-xs text-[#FAF7F2]/70">{t.done.unpricedNote}</p>
                        )}
                      </div>

                      <div className="rounded-xl border border-[#F8F1E2]/15 bg-[#0C3E2F] p-5">
                        <p className="text-sm font-semibold text-[#F8F1E2]">{t.done.payTitle}</p>
                        <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                          <img
                            src="/assets/daam/qr-demir-bank.png"
                            alt={t.payment.qrAlt}
                            className="h-56 w-56 shrink-0 rounded-xl border border-[#123C2D]/10 bg-white object-contain p-2"
                          />
                          <div className="order-first w-full space-y-3 sm:order-none">
                            <p className="text-base font-semibold text-[#F8F1E2]">{t.done.bankAppCallout}</p>
                            <p className="text-sm leading-relaxed text-[#BCCBC0]">
                              {submittedLead.total
                                ? t.done.step2Text(formatSom(submittedLead.total))
                                : t.done.step2TextNoSum}
                            </p>
                            <div className="grid grid-cols-2 gap-2">
                              {BANK_APP_LINKS.map((bank) => (
                                <a
                                  key={bank.name}
                                  href={bank.href}
                                  className="flex min-h-[50px] items-center justify-center rounded-lg bg-[#F8F1E2] px-3 text-base font-semibold text-[#05291F] transition-colors hover:bg-white"
                                >
                                  {bank.name}
                                </a>
                              ))}
                              <a
                                href="/assets/daam/qr-demir-bank.png"
                                download="DAAM-HOUSE-QR-oplata.png"
                                className="flex min-h-[50px] items-center justify-center rounded-lg border-2 border-[#F8F1E2] bg-[#0C3E2F] px-3 text-base font-semibold text-[#F8F1E2] transition-colors hover:bg-white/10"
                              >
                                {t.done.otherBankBtn}
                              </a>
                            </div>
                            <p className="text-xs leading-relaxed text-[#BCCBC0]">{t.done.bankAppHint}</p>
                            <p className="rounded-lg bg-[#0A3628] px-3 py-2 text-sm font-semibold text-[#F8F1E2]">
                              {t.done.payCommentHint(submittedLead.id)}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#F8F1E2]/15 bg-[#072E23] p-5">
                        <p className="text-sm font-semibold text-[#F8F1E2]">{t.done.sendTitle}</p>
                        <p className="mt-1 text-sm text-[#BCCBC0]">{t.done.sendText}</p>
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
                          className="mt-2 flex min-h-[46px] items-center justify-center rounded-lg border border-[#F8F1E2]/30 bg-[#0C3E2F] px-5 text-sm font-semibold text-[#F8F1E2] transition-colors hover:bg-white/10"
                        >
                          {t.done.sendUnpaidBtn}
                        </a>
                      </div>

                      <details className="rounded-xl border border-[#F8F1E2]/10 bg-[#0C3E2F] p-4 text-sm">
                        <summary className="cursor-pointer font-semibold text-[#F8F1E2]">{t.done.detailsTitle}</summary>
                        <p className="mt-3 whitespace-pre-line text-[#F8F1E2]">{submittedLead.message}</p>
                      </details>

                      <button
                        type="button"
                        onClick={() => {
                          setSubmittedLead(null);
                          setClientMessage('');
                        }}
                        className="min-h-[46px] w-full rounded-lg border border-[#F8F1E2]/25 bg-[#0C3E2F] px-5 text-sm font-semibold text-[#F8F1E2] transition-colors hover:bg-white/10"
                      >
                        {t.form.newLeadBtn}
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleLeadSubmit} noValidate className="mt-6 space-y-5">
                      <div>
                        <label
                          htmlFor="lead-name"
                          className="block text-sm font-semibold text-[#F8F1E2]"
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
                          className="mt-2 block min-h-[48px] w-full rounded-lg border border-[#F8F1E2]/20 bg-[#072E23] px-4 text-base text-[#F8F1E2] placeholder:text-[#BCCBC0]/70 focus:border-[#F8F1E2] focus:bg-[#0C3E2F] focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="lead-phone"
                          className="block text-sm font-semibold text-[#F8F1E2]"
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
                          className="mt-2 block min-h-[48px] w-full rounded-lg border border-[#F8F1E2]/20 bg-[#072E23] px-4 text-base tabular-nums text-[#F8F1E2] placeholder:text-[#BCCBC0]/70 focus:border-[#F8F1E2] focus:bg-[#0C3E2F] focus:outline-none"
                        />
                      </div>

                      <OrderDetailsFields
                        value={orderDetails}
                        onChange={setOrderDetails}
                        lang={lang}
                        labelClassName="block text-sm font-semibold text-[#F8F1E2]"
                        inputClassName="mt-2 block min-h-[48px] w-full rounded-lg border border-[#F8F1E2]/20 bg-[#072E23] px-4 text-base text-[#F8F1E2] placeholder:text-[#BCCBC0]/70 focus:border-[#F8F1E2] focus:bg-[#0C3E2F] focus:outline-none"
                      />

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="lead-message"
                            className="block text-sm font-semibold text-[#F8F1E2]"
                          >
                            {t.form.messageLabel}
                          </label>
                          {cart.length > 0 && !clientMessage && (
                            <button
                              type="button"
                              onClick={() => setClientMessage(buildOrderMessage(cart, lang))}
                              className="text-xs font-medium text-[#F8F1E2] underline underline-offset-4"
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
                          className="mt-2 block w-full rounded-lg border border-[#F8F1E2]/20 bg-[#072E23] px-4 py-3 text-base text-[#F8F1E2] placeholder:text-[#BCCBC0]/70 focus:border-[#F8F1E2] focus:bg-[#0C3E2F] focus:outline-none"
                        />
                      </div>

                      {formError && (
                        <p role="alert" className="text-sm font-medium text-[#FFA596]">
                          {formError}
                        </p>
                      )}

                      <button
                        type="submit"
                        className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-lg bg-[#F8F1E2] px-6 text-base font-semibold text-[#05291F] transition-colors hover:bg-white"
                      >
                        <span>{t.form.submitBtn}</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>

                      <p className="text-xs leading-relaxed text-[#BCCBC0]">
                        {t.form.helperNote}
                      </p>
                    </form>
                  )}
                </div>
            </div>

          </div>
        </section>

        <PaymentSection
          lang={lang}
          banks={[...BANK_APP_LINKS.map((b) => b.name), 'DemirBank', 'Optima24', 'KICB']}
          total={cartKnownTotal}
          hasOrder={!!submittedLead}
        />

        {/* 5. Контакты: напоминание про чек, WhatsApp, телефон */}
        <section id="contacts" className="scroll-mt-20 bg-[#0A3628] py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl space-y-5">
              <div className="pb-3">
                <h2 className="font-display text-3xl leading-tight font-semibold text-[#F8F1E2] sm:text-5xl">
                  {t.contacts.title}
                </h2>
                <p className="mt-3 text-base text-[#BCCBC0]">{t.contacts.subtitle}</p>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-[#C9A45C]/50 bg-[#123F2D] p-5">
                <Bell className="mt-0.5 h-5 w-5 shrink-0 text-[#E3B964]" strokeWidth={1.8} />
                <div>
                  <p className="text-sm font-semibold text-[#F8F1E2]">{t.payment.reminderTitle}</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#BCCBC0]">{t.payment.reminderText}</p>
                </div>
              </div>

                {/* Официальный QR WhatsApp Business */}
                <div className="flex flex-col items-start gap-5 rounded-2xl border border-[#F8F1E2]/12 bg-[#0C3E2F] p-5 sm:flex-row sm:items-center">
                  <div className="h-36 w-36 shrink-0 overflow-hidden rounded-xl border border-[#F8F1E2]/10 bg-[#121716] p-1">
                    <img
                      src={BRAND_ASSETS.whatsappQr}
                      alt={t.contacts.whatsappQrAlt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F8F1E2]">
                      <MessageCircle className="h-4 w-4" />
                      <span>{t.contacts.whatsappTitle}</span>
                    </div>
                    <p className="text-sm leading-relaxed text-[#BCCBC0]">
                      {t.contacts.whatsappDesc}
                    </p>
                    <a
                      href={CONTACT_INFO.whatsappUrl}
                      onClick={() => track('Contact', { method: 'whatsapp' })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#F8F1E2] px-4 text-sm font-semibold text-[#05291F] transition-colors hover:bg-white"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>{t.contacts.whatsappBtn}</span>
                    </a>
                  </div>
                </div>

              {/* 3. Контакты */}
                <dl className="space-y-4 border-t border-[#F8F1E2]/12 pt-6 text-sm">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#F8F1E2]" strokeWidth={1.7} />
                    <div>
                      <dt className="font-semibold text-[#F8F1E2]">{t.contacts.cityLabel}</dt>
                      <dd className="mt-0.5 text-[#BCCBC0]">{CONTACT_INFO.city[lang]}</dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#F8F1E2]" strokeWidth={1.7} />
                    <div>
                      <dt className="font-semibold text-[#F8F1E2]">{t.contacts.phoneLabel}</dt>
                      <dd className="mt-0.5">
                        <a
                          href={CONTACT_INFO.phoneHref}
                          onClick={() => track('Contact', { method: 'phone' })}
                          className="font-medium tabular-nums text-[#F8F1E2] underline-offset-4 hover:underline"
                        >
                          {CONTACT_INFO.phoneDisplay}
                        </a>
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Instagram
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#F8F1E2]"
                      strokeWidth={1.7}
                    />
                    <div>
                      <dt className="font-semibold text-[#F8F1E2]">{t.contacts.instagramLabel}</dt>
                      <dd className="mt-0.5">
                        <a
                          href={CONTACT_INFO.instagramUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-[#F8F1E2] underline-offset-4 hover:underline"
                        >
                          {CONTACT_INFO.instagramHandle}
                        </a>
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#F8F1E2]" strokeWidth={1.7} />
                    <div>
                      <dt className="font-semibold text-[#F8F1E2]">{t.contacts.hoursLabel}</dt>
                      <dd className="mt-0.5 tabular-nums text-[#BCCBC0]">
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
      <footer className="border-t border-[#F8F1E2]/10 bg-[#072E23] py-10 pb-24 md:pb-20">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div>
            <p className="font-display text-2xl font-semibold text-[#F8F1E2]">DAAM HOUSE</p>
            <p className="mt-1 text-sm text-[#BCCBC0]">{t.footer.tagline}</p>
          </div>

          <nav
            aria-label={lang === 'ky' ? 'Төмөнкү навигация' : 'Навигация в подвале'}
            className="flex flex-wrap gap-x-6 gap-y-2"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-[#BCCBC0] transition-colors hover:text-[#F8F1E2]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <p className="text-xs text-[#BCCBC0]">© 2026 DAAM HOUSE</p>
        </div>
      </footer>

      {/* Плавающая панель заказа (Desktop bottom-left + Mobile sticky bottom bar) */}
      {cartCount > 0 && !isOrderVisible && (
        <div
          id="orderDock"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-[#F8F1E2]/15 bg-[#072E23]/95 p-3 backdrop-blur-md md:inset-x-auto md:bottom-5 md:left-6 md:rounded-2xl md:border md:bg-[#0C3E2F] md:p-3.5 md:shadow-xl"
        >
          <div className="flex items-center justify-between gap-3 md:gap-5">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex min-h-[44px] items-center gap-2.5 rounded-lg px-2 text-left transition-colors hover:bg-white/10"
            >
              <ShoppingBag className="h-4 w-4 shrink-0 text-[#F8F1E2]" />
              <div>
                <p className="text-xs font-medium text-[#BCCBC0] tabular-nums">
                  {t.orderSummary.dockPrefix}: {t.orderSummary.countLabel(cartCount)}
                </p>
                <p className="text-sm font-semibold tabular-nums text-[#F8F1E2]">
                  {cartKnownTotal > 0
                    ? formatSom(cartKnownTotal)
                    : t.orderSummary.totalRequestVal}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => scrollToOrderAndFocus()}
              className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg bg-[#F8F1E2] px-4 text-sm font-semibold text-[#05291F] transition-colors hover:bg-white"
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
              ? 'border-[#F8F1E2]/20 bg-[#0E4B39] text-[#F8F1E2]'
              : 'border-[#A63D2F]/20 bg-[#3A2320] text-[#FFC4B8]'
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
        onTransferSummaryToForm={(summary) => scrollToOrderAndFocus(summary)}
      />
    </div>
  );
}
