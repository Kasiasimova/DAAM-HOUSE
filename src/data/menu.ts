import type { Language } from '../i18n/translations';
import type { PhotoCropMode } from '../types';
import {
  SHEET_SALADS,
  SNACK_ITEMS as SHEET_SNACK_ITEMS,
  HOT_ITEMS as SHEET_HOT_ITEMS,
  SHEET_BAKERY,
  PIZZA_ITEMS,
  DRINK_ITEMS,
  BOARD_ITEMS,
} from './sheetMenu.js';

export type MenuSectionTab = 'salads' | 'snacks' | 'hot' | 'bakery' | 'boards' | 'pizza' | 'drinks';
export type MenuFilterCategory = 'all' | 'sets' | MenuSectionTab;

export interface LocalizedText {
  ru: string;
  ky: string;
}

export interface FormatOption {
  label: string;
  labelKy?: string;
  weight?: string;
  price: number | null; // null = цена уточняется при заказе
  priceNote?: LocalizedText;
}

export interface DishItem {
  id: string;
  category: LocalizedText;
  categoryTab: MenuSectionTab;
  name: LocalizedText;
  shortDescription: LocalizedText;
  ingredients: Record<Language, string[]>;
  formats: FormatOption[];
  image?: string;
  cropMode?: PhotoCropMode;
  note?: LocalizedText;
}

export interface FestiveSet {
  id: string;
  code: LocalizedText;
  name: LocalizedText;
  guests: LocalizedText;
  composition: LocalizedText;
  highlights: Record<Language, string[]>;
  priceNote: LocalizedText;
  preOrderNote: LocalizedText;
  image: string;
}

export interface WorkflowStep {
  number: string;
  title: LocalizedText;
  description: LocalizedText;
}

export const BRAND_ASSETS = {
  logo: '/assets/daam/logo-daam-house.png',
  hero: '/assets/aistudio/____________ChatGPT_28_____._2026__.__12_07_24_91136cb3.png',
  container1kg: '/assets/aistudio/photo_2026-11-28_14-52-20_aba94527.jpg',
  bowlsAssortment: '/assets/aistudio/____________ChatGPT_28_____._2026__.__12_07_40_c0ac4855.png',
  phoneOrder: '/assets/aistudio/____________ChatGPT_28_____._2026__.__12_08_36_c20980a0.png',
  instagramPoster: '/assets/aistudio/DAAM_HOUSE_-_Instagram_3d3ee375.png',
  whatsappQr: '/assets/aistudio/photo_2026-11-28_14-11-45_a6ef5e32.jpg',
  whatsappPreview: '/assets/aistudio/DAAM_HOUSE_-________WhatsApp_Business_c54c463e.png',
  caesarPhoto: '/assets/aistudio/__________________283c445f.png',
  videos: [
    { src: '/assets/video/gotovim-i-upakovyvaem.mp4', poster: '/assets/video/gotovim-i-upakovyvaem.jpg', title: { ru: 'Видео: готовим и упаковываем', ky: 'Видео: даярдап, таңгактайбыз' } },
    { src: '/assets/video/sborka-zakaza.mp4', poster: '/assets/video/sborka-zakaza.jpg', title: { ru: 'Видео: собираем заказ', ky: 'Видео: буйрутманы чогултабыз' } },
  ],
  servingPhotos: [
    '/assets/daam/podacha-1.jpg',
    '/assets/daam/podacha-2.jpg',
    '/assets/daam/podacha-3.jpg',
  ],
} as const;

/**
 * Блюда, чьё фото пока расходится с составом (икра на «Нежности», апельсины и мята в компоте).
 * Их фото не показываем, пока нет новых снимков.
 */
export const SHOWS_OTHER_DISH = new Set(['snack-tort-nezhnost', 'tea-kompot']);

export const CONTACT_INFO = {
  city: { ru: 'Бишкек', ky: 'Бишкек' },
  phoneDisplay: '+996 776 633 233',
  phoneHref: 'tel:+996776633233',
  whatsappNumber: '996776633233',
  whatsappUrl: 'https://wa.me/996776633233',
  instagramHandle: '@daam.housekg',
  instagramUrl: 'https://www.instagram.com/daam.housekg/',
  workingHours: { ru: 'с 09:00 до 20:00', ky: '09:00дөн 20:00гө чейин' },
} as const;

export function buildWhatsAppUrl(text?: string): string {
  if (!text) return CONTACT_INFO.whatsappUrl;
  return `${CONTACT_INFO.whatsappUrl}?text=${encodeURIComponent(text)}`;
}

const PRICE_ON_ORDER_NOTE: LocalizedText = {
  ru: 'Цена уточняется при заказе',
  ky: 'Баасы буюртмада такталат',
};

const PRICE_ON_REQUEST_NOTE: LocalizedText = {
  ru: 'Цена по запросу',
  ky: 'Баасы суроо боюнча',
};

const CAT_SALADS: LocalizedText = { ru: 'Салаты', ky: 'Салаттар' };
const CAT_BAKERY: LocalizedText = { ru: 'Выпечка', ky: 'Бышырмалар' };

const BASE_SALADS: DishItem[] = [
  {
    id: 'salad-dollar',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: 'Салат «Доллар»', ky: '«Доллар» салаты' },
    shortDescription: {
      ru: 'Отварное мясо со свежими овощами, зеленью, чесноком, соевым соусом и кунжутом.',
      ky: 'Бышкан эт, жаңы жашылчалар, көк чөптөр, сарымсак, соя соусу жана кунжут.',
    },
    ingredients: {
      ru: [
        'Отварное мясо',
        'Свежие огурцы',
        'Помидоры',
        'Болгарский перец',
        'Зелень и чеснок',
        'Лук',
        'Соевый соус',
        'Кунжут',
      ],
      ky: [
        'Бышкан эт',
        'Жаңы бадыраң',
        'Помидор',
        'Болгар калемпири',
        'Көк чөптөр жана сарымсак',
        'Пияз',
        'Соя соусу',
        'Кунжут',
      ],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1450 },
      { label: '0,5 кг', weight: '0,5 кг', price: 750 },
    ],
    image: '/assets/daam/salat-dollar.jpg',
    cropMode: 'full',
  },
  {
    id: 'salad-funcheza',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: 'Салат «Фунчоза»', ky: '«Фунчоза» салаты' },
    shortDescription: {
      ru: 'Мясо, фунчоза, брокколи, болгарский перец, свежие огурцы, морковь и чеснок.',
      ky: 'Эт, фунчоза, брокколи, болгар калемпири, жаңы бадыраң, сабиз жана сарымсак.',
    },
    ingredients: {
      ru: ['Мясо', 'Фунчоза', 'Брокколи', 'Болгарский перец', 'Свежие огурцы', 'Морковь', 'Чеснок'],
      ky: ['Эт', 'Фунчоза', 'Брокколи', 'Болгар калемпири', 'Жаңы бадыраң', 'Сабиз', 'Сарымсак'],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1450 },
      { label: '0,5 кг', weight: '0,5 кг', price: 750 },
    ],
    image: '/assets/daam/salat-funchoza.jpg',
    cropMode: 'full',
  },
  {
    id: 'salad-vinegret',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: 'Салат «Винегрет»', ky: '«Винегрет» салаты' },
    shortDescription: {
      ru: 'Классический овощной салат из картофеля, моркови, свёклы, солёных огурцов и горошка.',
      ky: 'Картошка, сабиз, кызылча, туздалган бадыраң жана жашыл буурчактан жасалган классикалык салат.',
    },
    ingredients: {
      ru: [
        'Картофель',
        'Морковь',
        'Свёкла',
        'Солёные огурцы',
        'Зелёный горошек',
        'Лук',
        'Укроп',
        'Масляная заправка',
      ],
      ky: [
        'Картошка',
        'Сабиз',
        'Кызылча',
        'Туздалган бадыраң',
        'Жашыл буурчак',
        'Пияз',
        'Укроп',
        'Өсүмдүк майы',
      ],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1450 },
      { label: '0,5 кг', weight: '0,5 кг', price: 750 },
    ],
    image: '/assets/daam/salat-vinegret.jpg',
    cropMode: 'full',
  },
  {
    id: 'salad-baklazhany',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: '«Хрустящие баклажаны»', ky: '«Кытырак баклажан» салаты' },
    shortDescription: {
      ru: 'Тёплые баклажаны с рукколой, черри, крем-сыром, кисло-сладким соусом и кунжутом.',
      ky: 'Кытырак баклажан, руккола, черри помидору, крем-сыр, таттуу-кычкыл соус жана кунжут.',
    },
    ingredients: {
      ru: [
        'Баклажаны',
        'Руккола',
        'Помидоры черри',
        'Крем-сыр',
        'Кисло-сладкий соус',
        'Кунжут',
        'Свежая зелень',
      ],
      ky: [
        'Баклажан',
        'Руккола',
        'Черри помидору',
        'Крем-сыр',
        'Таттуу-кычкыл соус',
        'Кунжут',
        'Жаңы көк чөптөр',
      ],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1450 },
      { label: '0,5 кг', weight: '0,5 кг', price: 750 },
    ],
    image: '/assets/daam/salat-baklazhany.jpg',
    cropMode: 'full',
  },
  {
    id: 'salad-grecheskiy',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: 'Салат «Греческий»', ky: '«Грек» салаты' },
    shortDescription: {
      ru: 'Свежие томаты, огурцы, болгарский перец, сыр фета, оливки, маслины и греческий соус.',
      ky: 'Жаңы помидор, бадыраң, болгар калемпири, фета сыры, зайтун жана грек соусу.',
    },
    ingredients: {
      ru: [
        'Томаты и свежие огурцы',
        'Болгарский перец',
        'Листья салата',
        'Сыр фета',
        'Оливки и маслины',
        'Соус «Греческий» (оливковое масло, орегано, базилик, бальзамик)',
      ],
      ky: [
        'Помидор жана жаңы бадыраң',
        'Болгар калемпири',
        'Салат жалбырактары',
        'Фета сыры',
        'Жашыл жана кара зайтун',
        '«Грек» соусу (зайтун майы, орегано, райкан, бальзамик)',
      ],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1450 },
      { label: '0,5 кг', weight: '0,5 кг', price: 750 },
    ],
    image: '/assets/daam/salat-grecheskiy.jpg',
    cropMode: 'full',
  },
  {
    id: 'salad-ohotnichiy',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: 'Салат «Охотничий»', ky: '«Охотничий» салаты' },
    shortDescription: {
      ru: 'Сытный салат с копчёной колбасой, томатами черри, яйцом, тёртым сыром и зеленью.',
      ky: 'Ышталган колбаса, черри помидору, жумуртка, кыргычтан өткөрүлгөн сыр жана көк чөп кошулган тоюмдуу салат.',
    },
    ingredients: {
      ru: ['Копчёная колбаса', 'Помидоры черри', 'Яйцо', 'Сыр', 'Листья салата и зелень'],
      ky: ['Ышталган колбаса', 'Черри помидору', 'Жумуртка', 'Сыр', 'Салат жалбырактары жана көк чөп'],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1450 },
      { label: '0,5 кг', weight: '0,5 кг', price: 750 },
    ],
    image: '/assets/daam/salat-ohotnichiy.jpg',
    cropMode: 'full',
  },
  {
    id: 'salad-shuba',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: '«Селёдка под шубой»', ky: '«Селёдка под шубой» салаты' },
    shortDescription: {
      ru: 'Классический слоёный салат из сельди и отварных овощей под желе из гранатового сока, удобный формат 1 кг для стола.',
      ky: 'Сельдь балыгы жана бышкан жашылчалардан даярдалган, анар ширесинен желе менен капталган классикалык катмарлуу салат, дасторконго ыңгайлуу 1 кг өлчөм.',
    },
    ingredients: {
      ru: ['Сельдь', 'Отварная свёкла', 'Картофель и морковь', 'Лук', 'Майонезная заправка', 'Желе из гранатового сока'],
      ky: ['Сельдь балыгы', 'Бышкан кызылча', 'Картошка жана сабиз', 'Пияз', 'Майонез', 'Анар ширесинен желе'],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1450 },
      { label: '0,5 кг', weight: '0,5 кг', price: 750 },
    ],
    image: '/assets/daam/salat-shuba.jpg',
    cropMode: 'full',
  },
  {
    id: 'salad-shampinony',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: 'Салат «Шампиньоны»', ky: '«Шампиньон» салаты' },
    shortDescription: {
      ru: 'Маринованные шампиньоны со свежими огурцами, сладким перцем, листьями салата и красным луком.',
      ky: 'Маринаддалган шампиньон козу карыны, жаңы бадыраң, таттуу калемпир, салат жалбырагы жана кызыл пияз.',
    },
    ingredients: {
      ru: ['Маринованные шампиньоны', 'Свежие огурцы', 'Болгарский перец', 'Листья салата', 'Красный лук'],
      ky: ['Маринаддалган шампиньон', 'Жаңы бадыраң', 'Болгар калемпири', 'Салат жалбырагы', 'Кызыл пияз'],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1450 },
      { label: '0,5 кг', weight: '0,5 кг', price: 750 },
    ],
    image: '/assets/daam/salat-shampinony.jpg',
    cropMode: 'full',
  },
  {
    id: 'salad-caesar',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: 'Салат «Цезарь» с курицей', ky: 'Тоок эти кошулган «Цезарь» салаты' },
    shortDescription: {
      ru: 'Куриная грудка, айсберг, черри, тёртый сыр, яйцо, хрустящие гренки и фирменный соус «Цезарь».',
      ky: 'Тоок төш эти, айсберг, черри помидору, сыр, жумуртка, кытырак нан жана фирмалык «Цезарь» соусу.',
    },
    ingredients: {
      ru: [
        'Айсберг и салатный лист',
        'Куриная грудка',
        'Помидоры черри',
        'Тёртый сыр',
        'Яйцо',
        'Хрустящие гренки',
        'Соус «Цезарь» (чеснок, анчоус, горчица, каперсы, пармезан, лимон, эстрагон)',
      ],
      ky: [
        'Айсберг жана салат жалбырагы',
        'Тоок төш эти',
        'Черри помидору',
        'Кыргычтан өткөрүлгөн сыр',
        'Жумуртка',
        'Кытырак нан (гренки)',
        '«Цезарь» соусу (сарымсак, анчоус, горчица, каперс, пармезан, лимон, эстрагон)',
      ],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1450 },
      { label: '0,5 кг', weight: '0,5 кг', price: 750 },
    ],
    note: {
      ru: 'Подаётся с соусом отдельно, чтобы листья и гренки оставались свежими до подачи.',
      ky: 'Жалбырактар менен кытырак нан жаңы бойдон сакталышы үчүн соусу өзүнчө берилет.',
    },
    image: '/assets/daam/salat-caesar.jpg',
    cropMode: 'full',
  },
  {
    id: 'salad-olivie',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: 'Салат «Оливье»', ky: '«Оливье» салаты' },
    shortDescription: {
      ru: 'Картофель, морковь, яйцо, зелёный горошек, солёные огурцы, колбаса и майонез.',
      ky: 'Картошка, сабиз, жумуртка, жашыл буурчак, туздалган бадыраң, колбаса жана майонез.',
    },
    ingredients: {
      ru: ['Картофель', 'Морковь', 'Яйцо', 'Зелёный горошек', 'Солёные огурцы', 'Колбаса', 'Майонез'],
      ky: ['Картошка', 'Сабиз', 'Жумуртка', 'Жашыл буурчак', 'Туздалган бадыраң', 'Колбаса', 'Майонез'],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1450 },
      { label: '0,5 кг', weight: '0,5 кг', price: 750 },
    ],
    image: '/assets/daam/salat-olivie.jpg',
    cropMode: 'full',
  },
  {
    id: 'salad-apelsinka',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: 'Салат «Апельсинка»', ky: '«Апельсинка» салаты' },
    shortDescription: {
      ru: 'Руккола, печёная свёкла, свежий апельсин, сыр фета, кунжут и соус на масле.',
      ky: 'Руккола, бышкан кызылча, жаңы апельсин, фета сыры, кунжут жана майлуу соус.',
    },
    ingredients: {
      ru: ['Руккола', 'Свёкла', 'Апельсин', 'Сыр фета', 'Кунжут', 'Соус на масле'],
      ky: ['Руккола', 'Кызылча', 'Апельсин', 'Фета сыры', 'Кунжут', 'Майлуу соус'],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1450 },
      { label: '0,5 кг', weight: '0,5 кг', price: 750 },
    ],
    image: '/assets/daam/salat-apelsinka.jpg',
    cropMode: 'full',
  },
  {
    id: 'salad-rukkola-mozzarella',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: 'Салат «Руккола с моцареллой»', ky: '«Моцарелла кошулган руккола» салаты' },
    shortDescription: {
      ru: 'Свежая руккола, помидоры черри, сыр моцарелла, оливковое масло и гранатовый соус.',
      ky: 'Жаңы руккола, черри помидору, моцарелла сыры, зайтун майы жана анар соусу.',
    },
    ingredients: {
      ru: ['Руккола', 'Помидоры черри', 'Сыр моцарелла', 'Оливковое масло', 'Гранатовый соус'],
      ky: ['Руккола', 'Черри помидору', 'Моцарелла сыры', 'Зайтун майы', 'Анар соусу'],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1450 },
      { label: '0,5 кг', weight: '0,5 кг', price: 750 },
    ],
    image: '/assets/daam/salat-rukkola.jpg',
    cropMode: 'full',
  },
  {
    id: 'salad-shpinat-tunets',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: 'Салат «Шпинат с тунцом»', ky: '«Тунец кошулган шпинат» салаты' },
    shortDescription: {
      ru: 'Свежий шпинат, тунец, яйцо, кукуруза, томаты, сыр фета, семена тыквы и оливковый соус.',
      ky: 'Жаңы шпинат, тунец балыгы, жумуртка, жүгөрү, помидор, фета сыры, ашкабак уругу жана зайтун соусу.',
    },
    ingredients: {
      ru: ['Шпинат', 'Тунец', 'Яйцо', 'Кукуруза', 'Помидоры', 'Сыр фета', 'Семена тыквы', 'Оливковый соус'],
      ky: ['Шпинат', 'Тунец балыгы', 'Жумуртка', 'Жүгөрү', 'Помидор', 'Фета сыры', 'Ашкабак уругу', 'Зайтун соусу'],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1450 },
      { label: '0,5 кг', weight: '0,5 кг', price: 750 },
    ],
    image: '/assets/daam/salat-shpinat-tunets.jpg',
    cropMode: 'full',
  },
];

const BASE_BAKERY: DishItem[] = [
  {
    id: 'extra-vypechka',
    category: CAT_BAKERY,
    categoryTab: 'bakery',
    name: { ru: 'Выпечка', ky: 'Бышырмалар' },
    shortDescription: {
      ru: 'Свежая домашняя выпечка к столу и чаю. Ассортимент и количество согласуются при заказе.',
      ky: 'Дасторконго жана чайга үй шартындагы жаңы бышырмалар. Түрү жана саны буюртмада макулдашылат.',
    },
    ingredients: { ru: [], ky: [] },
    formats: [
      {
        label: 'На заказ',
        labelKy: 'Буюртма боюнча',
        price: null,
        priceNote: PRICE_ON_REQUEST_NOTE,
      },
    ],
  },
];

// Ремарка о перебоях с электричеством вверху сайта (текст: notice в translations.ts).
// Когда свет наладится, замените true на false.
// Чат-бот знает о перебоях из server.ts (DAAM_HOUSE_KNOWLEDGE), там строку нужно убрать отдельно.
export const SHOW_POWER_NOTICE: boolean = true;

// Временно скрыты с сайта по просьбе владельца (не успевает готовить).
// Чтобы вернуть блюдо, удалите его id из этого списка.
export const HIDDEN_DISH_IDS = new Set<string>([
  'salad-shampinony',
  'salad-shpinat-tunets',
  'salad-milye-kroshki',
  'snack-mandarinka',
  'snack-rulety-apelsin',
  'hot-golen',
  'hot-krylyshki',
  'bakery-boorsok',
  'bakery-samsa',
  'bakery-mini-samsy-kurica',
  'bakery-kattama',
]);
const visible = (items: DishItem[]) => items.filter((d) => !HIDDEN_DISH_IDS.has(d.id));

export const SALADS: DishItem[] = visible([...BASE_SALADS, ...SHEET_SALADS]);
// «Выпечка» (общая карточка) скрыта по просьбе владельца.
export const BAKERY_ITEMS: DishItem[] = visible([...SHEET_BAKERY]);
export const HIDDEN_BAKERY = BASE_BAKERY;
export const SNACK_ITEMS: DishItem[] = visible(SHEET_SNACK_ITEMS);
export const HOT_ITEMS: DishItem[] = visible(SHEET_HOT_ITEMS);
export { PIZZA_ITEMS, DRINK_ITEMS, BOARD_ITEMS };

export const ALL_DISHES: DishItem[] = [
  ...SALADS,
  ...SNACK_ITEMS,
  ...HOT_ITEMS,
  ...BAKERY_ITEMS,
  ...BOARD_ITEMS,
  ...PIZZA_ITEMS,
  ...DRINK_ITEMS,
];

// Праздничные наборы временно скрыты с сайта. Чтобы вернуть, замените FESTIVE_SETS = [] на HIDDEN_FESTIVE_SETS.
export const HIDDEN_FESTIVE_SETS: FestiveSet[] = [
  {
    id: 'set-family',
    code: { ru: 'Набор № 1', ky: 'Топтом № 1' },
    name: { ru: 'Семейный', ky: 'Үй-бүлөлүк' },
    guests: { ru: 'На 3–5 человек', ky: '3–5 кишиге' },
    composition: {
      ru: '2 салата на выбор, закуски и горячее блюдо для домашнего ужина или встречи близких.',
      ky: 'Тандоо боюнча 2 салат, жеңил тамактар жана үй-бүлөлүк кечки тамакка ысык тамак.',
    },
    highlights: {
      ru: [
        '2 салата на ваш выбор',
        'Закуски для общего стола',
        'Горячее блюдо',
        'Ингредиенты в прозрачных контейнерах, соусы и специи отдельно',
      ],
      ky: [
        'Тандооңуз боюнча 2 салат',
        'Дасторконго жеңил тамактар',
        'Ысык тамак',
        'Азыктар тунук контейнерде, соус жана татымалдар өзүнчө',
      ],
    },
    priceNote: {
      ru: 'Цена уточняется после расчёта состава',
      ky: 'Баасы курамы эсептелгенден кийин такталат',
    },
    preOrderNote: {
      ru: 'Предзаказ за 24–48 часов',
      ky: '24–48 саат мурун алдын ала буюртма',
    },
    image: BRAND_ASSETS.container1kg,
  },
  {
    id: 'set-festive',
    code: { ru: 'Набор № 2', ky: 'Топтом № 2' },
    name: { ru: 'Праздничный', ky: 'Майрамдык' },
    guests: { ru: 'На 8–10 человек', ky: '8–10 кишиге' },
    composition: {
      ru: 'Ассорти салатов, мясные и сырные закуски и горячее — готовый стол к приходу гостей.',
      ky: 'Салаттардын ассортиси, эт жана сыр тилимдери, ысык тамак — коноктордун келишине даяр дасторкон.',
    },
    highlights: {
      ru: [
        'Ассорти салатов на компанию',
        'Мясные и сырные закуски',
        'Горячее блюдо',
        'Раздельные соусы, масло и специи к каждому салату',
      ],
      ky: [
        'Конокторго ылайык салаттардын ассортиси',
        'Эт жана сыр тилимдери',
        'Ысык тамак',
        'Ар бир салатка өзүнчө соус, май жана татымалдар',
      ],
    },
    priceNote: {
      ru: 'Цена рассчитывается по составу',
      ky: 'Баасы курамына жараша эсептелет',
    },
    preOrderNote: {
      ru: 'Предзаказ за 24–48 часов',
      ky: '24–48 саат мурун алдын ала буюртма',
    },
    image: BRAND_ASSETS.bowlsAssortment,
  },
  {
    id: 'set-big-table',
    code: { ru: 'Набор № 3', ky: 'Топтом № 3' },
    name: { ru: 'Большой стол', ky: 'Чоң дасторкон' },
    guests: { ru: 'На 15–20 человек', ky: '15–20 кишиге' },
    composition: {
      ru: 'Полноценный праздничный стол под ключ для семейных торжеств, мероприятий и офиса.',
      ky: 'Үй-бүлөлүк салтанаттар, иш-чаралар жана кеңсе үчүн толук кандуу даяр майрамдык дасторкон.',
    },
    highlights: {
      ru: [
        'Расширенный набор салатов',
        'Праздничные закуски на 15–20 гостей',
        'Горячие блюда для большого стола',
        'Индивидуальный подбор меню и времени подачи',
      ],
      ky: [
        'Кеңейтилген салаттар топтому',
        '15–20 конокко жеңил тамактар',
        'Чоң дасторконго ысык тамактар',
        'Менюну жана жеткирүү убактысын жекече макулдашуу',
      ],
    },
    priceNote: {
      ru: 'Индивидуальный расчёт',
      ky: 'Жекече эсептөө',
    },
    preOrderNote: {
      ru: 'Предзаказ за 24–48 часов',
      ky: '24–48 саат мурун алдын ала буюртма',
    },
    image: BRAND_ASSETS.hero,
  },
];
export const FESTIVE_SETS: FestiveSet[] = [];

export function getLocalizedItemName(id: string, fallback: string, lang: Language): string {
  const dish = ALL_DISHES.find((d) => d.id === id);
  if (dish) return dish.name[lang];
  const setItem = FESTIVE_SETS.find((s) => s.id === id);
  if (setItem) return `${setItem.code[lang]} «${setItem.name[lang]}»`;
  return fallback;
}

export function getLocalizedFormatLabel(id: string, fallback: string, lang: Language): string {
  const setItem = FESTIVE_SETS.find((s) => s.id === id);
  if (setItem) return setItem.guests[lang];
  const dish = ALL_DISHES.find((d) => d.id === id);
  const matched = dish?.formats.find((f) => f.label === fallback);
  if (matched) return lang === 'ky' && matched.labelKy ? matched.labelKy : matched.label;
  return fallback;
}

export const HOW_IT_WORKS_STEPS: WorkflowStep[] = [
  {
    number: '01',
    title: {
      ru: 'Выбираете блюда',
      ky: 'Тамактарды тандайсыз',
    },
    description: {
      ru: 'Добавьте в заказ салаты по 1 кг, закуски и торты-салаты, боорсок, сырные или фруктовые сеты и фруктовые чаи по числу гостей и отправьте заявку через сайт или WhatsApp.',
      ky: 'Коноктордун санына жараша 1 кг салаттарды, закускаларды жана торт-салаттарды, боорсокту, сыр же жемиш сеттерин жана жемиш чайларын тандап, сайт же WhatsApp аркылуу өтүнмө жөнөтүңүз.',
    },
  },
  {
    number: '02',
    title: {
      ru: 'Согласуем состав и время',
      ky: 'Курамын жана убактысын макулдашабыз',
    },
    description: {
      ru: 'Уточняем вес, итоговую стоимость, предпочтения по составу и удобное время доставки по Бишкеку. Заказы принимаем заранее, за 24–48 часов.',
      ky: 'Салмагын, жалпы баасын, курамы боюнча каалооңузду жана Бишкек боюнча ыңгайлуу жеткирүү убактысын тактайбыз. Буюртмалар 24–48 саат мурун кабыл алынат.',
    },
  },
  {
    number: '03',
    title: {
      ru: 'Готовим под заказ и доставляем',
      ky: 'Буюртмага жаңы даярдап жеткиребиз',
    },
    description: {
      ru: 'Блюда готовятся под ваш заказ и приезжают в аккуратной фирменной упаковке DAAM HOUSE — остаётся только подать к столу.',
      ky: 'Тамактар сиздин буюртмаңызга жаңы даярдалып, DAAM HOUSE фирмалык таңгагында жеткирилет — дасторконго коюу гана калат.',
    },
  },
];

export function formatSom(value: number): string {
  return `${value.toLocaleString('ru-RU')} сом`;
}
