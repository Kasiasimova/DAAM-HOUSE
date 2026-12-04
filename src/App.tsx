import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Instagram,
  MapPin,
  Menu,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  ShoppingBag,
  X,
} from 'lucide-react';
import { CartDrawer } from './components/CartDrawer';
import { ChatBotsWidget } from './components/ChatBotsWidget';
import { DishDetailModal } from './components/DishDetailModal';
import { ProcessVideoPlayer } from './components/ProcessVideoPlayer';
import { ResilientImage } from './components/ResilientImage';
import {
  ALL_DISHES,
  BRAND_ASSETS,
  buildWhatsAppUrl,
  CONTACT_INFO,
  DishItem,
  FESTIVE_SETS,
  FestiveSet,
  FormatOption,
  formatSom,
  HOW_IT_WORKS_STEPS,
  MenuSectionTab,
  PIZZAS,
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
    const dish = ALL_DISHES.find((d) => d.id === item.id);
    const localizedName = dish ? dish.name[lang] : item.name;
    const pricePart =
      item.unitPrice !== null
        ? formatSom(item.unitPrice * item.quantity)
        : msgT.priceOnRequest;
    return `• ${localizedName} (${item.formatLabel}) × ${item.quantity} — ${pricePart}`;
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
  const [activeTab, setActiveTab] = useState<MenuSectionTab>('salads');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedDish, setSelectedDish] = useState<DishItem | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);

  // 3-field inquiry form state: Имя / Атыңыз, Телефон, Сообщение / Билдирүү
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientMessage, setClientMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedLead, setSubmittedLead] = useState<LeadSubmission | null>(null);

  const nameInputRef = useRef<HTMLInputElement | null>(null);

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

  const navLinks = useMemo(
    () => [
      { href: '#menu', label: t.nav.menu },
      { href: '#sets', label: t.nav.sets },
      { href: '#how-it-works', label: t.nav.howItWorks },
      { href: '#contacts', label: t.nav.contacts },
    ],
    [t],
  );

  const featuredSalads = useMemo(() => SALADS.filter((item) => Boolean(item.image)), []);
  const additionalSalads = useMemo(() => SALADS.filter((item) => !item.image), []);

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

  const getItemKey = (id: string, formatLabel: string) => `${id}__${formatLabel}`;

  const addDishToCart = (dish: DishItem, format: FormatOption, quantity = 1) => {
    const key = getItemKey(dish.id, format.label);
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

  const handleLeadSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = clientName.trim();
    const trimmedPhone = clientPhone.trim();
    const trimmedMessage = clientMessage.trim();

    if (!trimmedName || !trimmedPhone) {
      setFormError(t.form.errorRequired);
      return;
    }

    setFormError(null);
    const submission: LeadSubmission = {
      id: `DH-${Date.now().toString().slice(-5)}`,
      name: trimmedName,
      phone: trimmedPhone,
      message: trimmedMessage || t.form.defaultMessage,
      createdAt: new Date().toLocaleTimeString(lang === 'ky' ? 'ky-KG' : 'ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setSubmittedLead(submission);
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
                  onClick={() => setMobileMenuOpen(false)}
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

        {/* 2. Меню: Салаты по 1 кг и Пицца */}
        <section
          id="menu"
          className="scroll-mt-20 border-t border-[#123C2D]/10 bg-white py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-[0.16em] text-[#56615B] uppercase">
                  {t.menu.eyebrow}
                </p>
                <h2 className="font-display mt-2 text-3xl leading-tight font-semibold text-[#123C2D] sm:text-5xl">
                  {t.menu.title}
                </h2>
                <p className="mt-3 text-base text-[#56615B]">{t.menu.subtitle}</p>
              </div>

              <div
                role="tablist"
                aria-label={t.menu.eyebrow}
                className="inline-flex w-full rounded-lg border border-[#123C2D]/15 bg-[#FAF7F2] p-1 sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'salads'}
                  onClick={() => setActiveTab('salads')}
                  className={`min-h-[44px] flex-1 rounded-md px-5 text-sm font-semibold whitespace-nowrap transition-colors sm:flex-initial ${
                    activeTab === 'salads'
                      ? 'bg-[#123C2D] text-[#FAF7F2]'
                      : 'text-[#1F2421] hover:text-[#123C2D]'
                  }`}
                >
                  {t.menu.tabSalads} ({SALADS.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'pizza'}
                  onClick={() => setActiveTab('pizza')}
                  className={`min-h-[44px] flex-1 rounded-md px-5 text-sm font-semibold whitespace-nowrap transition-colors sm:flex-initial ${
                    activeTab === 'pizza'
                      ? 'bg-[#123C2D] text-[#FAF7F2]'
                      : 'text-[#1F2421] hover:text-[#123C2D]'
                  }`}
                >
                  {t.menu.tabPizza} ({PIZZAS.length})
                </button>
              </div>
            </div>

            {activeTab === 'salads' ? (
              <>
                <div className="mt-10 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
                  {featuredSalads.map((dish) => {
                    const defaultFormat = dish.formats[0];
                    const itemKey = getItemKey(dish.id, defaultFormat.label);
                    const inCart = cart.find((c) => c.key === itemKey);
                    const dishName = dish.name[lang];

                    return (
                      <article
                        key={dish.id}
                        className="group flex flex-col overflow-hidden rounded-2xl border border-[#123C2D]/12 bg-[#FAF7F2] transition-colors hover:border-[#123C2D]/30"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedDish(dish)}
                          className="block aspect-[4/3] w-full overflow-hidden bg-[#EDE5D8] text-left"
                          aria-label={t.menu.detailsAria(dishName)}
                        >
                          <ResilientImage
                            src={dish.image}
                            alt={dishName}
                            cropMode={dish.cropMode ?? 'full'}
                          />
                        </button>

                        <div className="flex flex-1 flex-col p-5">
                          <div className="flex items-baseline justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => setSelectedDish(dish)}
                              className="text-left"
                            >
                              <h3 className="font-display text-2xl leading-snug font-semibold text-[#123C2D] transition-colors group-hover:text-[#0D2D22]">
                                {dishName}
                              </h3>
                            </button>
                            <span className="shrink-0 text-xs font-medium tabular-nums text-[#56615B]">
                              {defaultFormat.label}
                            </span>
                          </div>

                          <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-[#56615B]">
                            {dish.shortDescription[lang]}
                          </p>

                          <div className="mt-auto pt-5">
                            <div className="flex items-center justify-between gap-3 border-t border-[#123C2D]/10 pt-4">
                              <div>
                                <p className="text-lg font-semibold tabular-nums text-[#123C2D]">
                                  {defaultFormat.price !== null
                                    ? formatSom(defaultFormat.price)
                                    : t.menu.priceOnRequest}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setSelectedDish(dish)}
                                  className="mt-0.5 text-xs font-medium text-[#56615B] underline-offset-4 hover:text-[#123C2D] hover:underline"
                                >
                                  {t.menu.ingredientsAndWeights}
                                </button>
                              </div>

                              {inCart ? (
                                <div className="flex items-center rounded-lg border border-[#123C2D]/20 bg-white">
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(itemKey, -1)}
                                    aria-label={t.menu.decreaseQtyAria(dishName)}
                                    className="flex h-11 w-10 items-center justify-center text-[#123C2D] hover:bg-[#F3ECE0]"
                                  >
                                    <Minus className="h-4 w-4" />
                                  </button>
                                  <span className="w-7 text-center text-sm font-semibold tabular-nums text-[#1F2421]">
                                    {inCart.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(itemKey, 1)}
                                    aria-label={t.menu.increaseQtyAria(dishName)}
                                    className="flex h-11 w-10 items-center justify-center text-[#123C2D] hover:bg-[#F3ECE0]"
                                  >
                                    <Plus className="h-4 w-4" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => addDishToCart(dish, defaultFormat, 1)}
                                  className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#123C2D] px-4 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22]"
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
                  })}
                </div>

                {/* Additional Tech-Card Salads */}
                <div className="mt-12 rounded-2xl border border-[#123C2D]/12 bg-[#FAF7F2] p-6 sm:p-8">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
                    <h3 className="font-display text-2xl font-semibold text-[#123C2D] sm:text-3xl">
                      {t.menu.otherSaladsTitle}
                    </h3>
                    <p className="text-sm text-[#56615B]">{t.menu.otherSaladsNote}</p>
                  </div>

                  <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
                    {additionalSalads.map((dish) => {
                      const defaultFormat = dish.formats[0];
                      return (
                        <div
                          key={dish.id}
                          className="flex items-start justify-between gap-4 border-t border-[#123C2D]/10 pt-4"
                        >
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => setSelectedDish(dish)}
                              className="text-left text-base font-semibold text-[#123C2D] hover:underline"
                            >
                              {dish.name[lang]}
                            </button>
                            <p className="mt-1 text-sm leading-relaxed text-[#56615B]">
                              {dish.shortDescription[lang]}
                            </p>
                            <p className="mt-1.5 text-xs text-[#56615B]">
                              {dish.formats.map((f) => f.label).join(' · ')} · {t.menu.priceOnRequest}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => addDishToCart(dish, defaultFormat, 1)}
                            className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-[#123C2D]/25 bg-white px-3.5 text-sm font-semibold text-[#123C2D] transition-colors hover:bg-[#123C2D] hover:text-[#FAF7F2]"
                          >
                            <Plus className="h-4 w-4" />
                            <span>{t.menu.addShort}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <div className="mt-10">
                <div className="rounded-2xl border border-[#123C2D]/12 bg-[#FAF7F2] p-6 sm:p-8">
                  <div className="flex flex-col justify-between gap-2 pb-6 sm:flex-row sm:items-baseline">
                    <h3 className="font-display text-2xl font-semibold text-[#123C2D] sm:text-3xl">
                      {t.menu.pizzaTitle}
                    </h3>
                    <p className="text-sm text-[#56615B]">{t.menu.pizzaNote}</p>
                  </div>

                  <div className="grid grid-cols-1 gap-x-10 gap-y-6 md:grid-cols-2">
                    {PIZZAS.map((pizza) => (
                      <article
                        key={pizza.id}
                        className="flex flex-col justify-between border-t border-[#123C2D]/12 pt-5"
                      >
                        <div>
                          <div className="flex items-baseline justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => setSelectedDish(pizza)}
                              className="text-left"
                            >
                              <h4 className="font-display text-2xl font-semibold text-[#123C2D] hover:underline">
                                {pizza.name[lang]}
                              </h4>
                            </button>
                            <span className="shrink-0 text-xs font-medium text-[#56615B]">
                              {t.menu.priceOnRequest}
                            </span>
                          </div>
                          <p className="mt-2 text-sm leading-relaxed text-[#56615B]">
                            {pizza.shortDescription[lang]}
                          </p>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2">
                          {pizza.formats.map((format) => {
                            const key = getItemKey(pizza.id, format.label);
                            const existing = cart.find((item) => item.key === key);
                            return (
                              <button
                                key={format.label}
                                type="button"
                                onClick={() => addDishToCart(pizza, format, 1)}
                                className={`flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 text-sm font-medium tabular-nums transition-colors ${
                                  existing
                                    ? 'border-[#123C2D] bg-[#123C2D] text-[#FAF7F2]'
                                    : 'border-[#123C2D]/20 bg-white text-[#123C2D] hover:border-[#123C2D]'
                                }`}
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span>{format.label}</span>
                                {existing && (
                                  <span className="ml-1 text-xs text-[#C9A45C]">
                                    ({existing.quantity})
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 2б. Праздничные наборы «Весь стол под ключ» */}
        <section
          id="sets"
          className="scroll-mt-20 border-t border-[#123C2D]/10 bg-[#F3ECE0] py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#56615B] uppercase">
                {t.sets.eyebrow}
              </p>
              <h2 className="font-display mt-2 text-3xl leading-tight font-semibold text-[#123C2D] sm:text-5xl">
                {t.sets.title}
              </h2>
              <p className="mt-3 text-base text-[#56615B]">{t.sets.subtitle}</p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-3">
              {FESTIVE_SETS.map((setItem) => (
                <article
                  key={setItem.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#123C2D]/12 bg-[#FAF7F2]"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EDE5D8]">
                    <ResilientImage
                      src={setItem.image}
                      alt={`${setItem.code[lang]} ${setItem.name[lang]}`}
                    />
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-xs font-semibold tracking-[0.14em] text-[#56615B] uppercase">
                      {setItem.code[lang]} · {setItem.guests[lang]}
                    </p>
                    <h3 className="font-display mt-2 text-3xl font-semibold text-[#123C2D]">
                      {setItem.name[lang]}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#56615B]">
                      {setItem.composition[lang]}
                    </p>

                    <div className="mt-auto pt-6">
                      <div className="border-t border-[#123C2D]/10 pt-4">
                        <p className="text-sm font-semibold text-[#123C2D]">
                          {setItem.priceNote[lang]}
                        </p>
                        <p className="mt-1 text-xs text-[#56615B]">
                          {setItem.preOrderNote[lang]}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleRequestFestiveSet(setItem)}
                          className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#123C2D] px-5 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22]"
                        >
                          <span>{t.sets.requestCta}</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Как всё работает — 3 шага */}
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

        {/* 4. Контакты и форма заявки (строго 3 поля) */}
        <section
          id="contacts"
          className="scroll-mt-20 border-t border-[#123C2D]/10 bg-[#F3ECE0] py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Левая колонка: Контакты и QR WhatsApp Business */}
              <div className="space-y-8 lg:col-span-5">
                <div>
                  <p className="text-xs font-semibold tracking-[0.16em] text-[#56615B] uppercase">
                    {t.contacts.eyebrow}
                  </p>
                  <h2 className="font-display mt-2 text-3xl leading-tight font-semibold text-[#123C2D] sm:text-5xl">
                    {t.contacts.title}
                  </h2>
                  <p className="mt-3 text-base text-[#56615B]">{t.contacts.subtitle}</p>
                </div>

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
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#123C2D] px-4 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>{t.contacts.whatsappBtn}</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Правая колонка: Форма заявки (строго 3 поля) */}
              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-[#123C2D]/12 bg-white p-6 sm:p-8 lg:p-10">
                  <h3 className="font-display text-3xl font-semibold text-[#123C2D]">
                    {t.form.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#56615B]">{t.form.subtitle}</p>

                  {submittedLead ? (
                    <div className="mt-6 rounded-xl border border-[#123C2D]/20 bg-[#FAF7F2] p-6">
                      <div className="flex items-center gap-2.5 text-[#123C2D]">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#123C2D] text-[#FAF7F2]">
                          <Check className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="font-semibold">
                            {t.form.submittedTitle(submittedLead.id)}
                          </p>
                          <p className="text-xs text-[#56615B]">
                            {t.form.submittedTime(submittedLead.createdAt)}
                          </p>
                        </div>
                      </div>

                      <dl className="mt-5 space-y-2.5 border-t border-[#123C2D]/10 pt-4 text-sm">
                        <div>
                          <dt className="text-xs text-[#56615B]">{t.form.nameLabel}</dt>
                          <dd className="font-medium text-[#1F2421]">{submittedLead.name}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#56615B]">{t.form.phoneLabel}</dt>
                          <dd className="font-medium tabular-nums text-[#1F2421]">
                            {submittedLead.phone}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs text-[#56615B]">{t.form.messageLabel}</dt>
                          <dd className="whitespace-pre-line text-[#1F2421]">
                            {submittedLead.message}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                        <a
                          href={buildWhatsAppUrl(
                            t.orderMessage.leadWhatsappHeader(
                              submittedLead.id,
                              submittedLead.name,
                              submittedLead.phone,
                              submittedLead.message,
                            ),
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#123C2D] px-5 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#0D2D22]"
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>{t.form.sendToWhatsappBtn}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setSubmittedLead(null);
                            setClientMessage('');
                          }}
                          className="min-h-[46px] rounded-lg border border-[#123C2D]/25 bg-white px-5 text-sm font-semibold text-[#123C2D] transition-colors hover:bg-[#F3ECE0]"
                        >
                          {t.form.newLeadBtn}
                        </button>
                      </div>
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
                          rows={5}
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
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#123C2D]/10 bg-[#FAF7F2] py-10 pb-24 md:pb-10">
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
                className="text-sm text-[#56615B] transition-colors hover:text-[#123C2D]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <p className="text-xs text-[#56615B]">© 2026 DAAM HOUSE</p>
        </div>
      </footer>

      {/* Mobile Sticky Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#123C2D]/15 bg-[#FAF7F2]/95 p-3 backdrop-blur-md md:hidden">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex min-h-[48px] w-full items-center justify-between rounded-lg bg-[#123C2D] px-5 text-sm font-semibold text-[#FAF7F2]"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              <span className="tabular-nums">{t.cart.mobileBarCount(cartCount)}</span>
            </span>
            <span className="tabular-nums text-[#C9A45C]">
              {cartKnownTotal > 0 ? formatSom(cartKnownTotal) : t.cart.mobileBarAction}
            </span>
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
        whatsappHref={buildWhatsAppUrl(buildOrderMessage(cart, lang))}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemove={removeCartItem}
        onClear={() => setCart([])}
        onTransferToForm={handleTransferCartToForm}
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
