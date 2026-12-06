import { Language } from '../i18n/translations';
import { PhotoCropMode } from '../types';

export type MenuSectionTab = 'salads' | 'bakery';
export type MenuFilterCategory = 'all' | 'salads' | 'sets' | 'bakery';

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
  logo: '/assets/aistudio/____________ChatGPT_29_____._2026__.__03_16_36_e1de6281.png',
  hero: '/assets/aistudio/____________ChatGPT_28_____._2026__.__12_07_24_91136cb3.png',
  container1kg: '/assets/aistudio/photo_2026-11-28_14-52-20_aba94527.jpg',
  bowlsAssortment: '/assets/aistudio/____________ChatGPT_28_____._2026__.__12_07_40_c0ac4855.png',
  phoneOrder: '/assets/aistudio/____________ChatGPT_28_____._2026__.__12_08_36_c20980a0.png',
  instagramPoster: '/assets/aistudio/DAAM_HOUSE_-_Instagram_3d3ee375.png',
  whatsappQr: '/assets/aistudio/photo_2026-11-28_14-11-45_a6ef5e32.jpg',
  whatsappPreview: '/assets/aistudio/DAAM_HOUSE_-________WhatsApp_Business_c54c463e.png',
  caesarPhoto: '/assets/aistudio/__________________283c445f.png',
} as const;

export const CONTACT_INFO = {
  city: { ru: 'Бишкек', ky: 'Бишкек' },
  phoneDisplay: '+996 776 633 233',
  phoneHref: 'tel:+996776633233',
  whatsappNumber: '996776633233',
  whatsappUrl: 'https://wa.me/996776633233',
  instagramHandle: '@daam.housekg',
  instagramUrl: 'https://www.instagram.com/daam.housekg/',
  workingHours: { ru: 'с 09:00 до 18:00', ky: '09:00дөн 18:00гө чейин' },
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
const CAT_BAKERY: LocalizedText = { ru: 'Выпечка и закуски', ky: 'Бышырма жана кошумчалар' };
const CAT_CHII: LocalizedText = { ru: 'Дополнения к столу', ky: 'Дасторконго кошумчалар' };

export const SALADS: DishItem[] = [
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
      { label: '1 кг', weight: '1 кг', price: 1500 },
      { label: '0,5 кг', weight: '0,5 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
      { label: '0,3 кг', weight: '0,3 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
    ],
    image: '/assets/aistudio/_______7_40cddc90.jpg',
    cropMode: 'single_wa',
  },
  {
    id: 'salad-funcheza',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: 'Салат «Фунчеза»', ky: '«Фунчеза» салаты' },
    shortDescription: {
      ru: 'Мясо, фунчоза, брокколи, болгарский перец, свежие огурцы, морковь и чеснок.',
      ky: 'Эт, фунчоза, брокколи, болгар калемпири, жаңы бадыраң, сабиз жана сарымсак.',
    },
    ingredients: {
      ru: ['Мясо', 'Фунчоза', 'Брокколи', 'Болгарский перец', 'Свежие огурцы', 'Морковь', 'Чеснок'],
      ky: ['Эт', 'Фунчоза', 'Брокколи', 'Болгар калемпири', 'Жаңы бадыраң', 'Сабиз', 'Сарымсак'],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1500 },
      { label: '0,5 кг', weight: '0,5 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
      { label: '0,3 кг', weight: '0,3 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
    ],
    image: '/assets/aistudio/______1_e9367b33.jpg',
    cropMode: 'bottom_pair',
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
      { label: '1 кг', weight: '1 кг', price: 1300 },
      { label: '0,5 кг', weight: '0,5 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
      { label: '0,3 кг', weight: '0,3 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
    ],
    image: '/assets/aistudio/______5_656bae8b.jpg',
    cropMode: 'bottom_pair',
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
      { label: '1 кг', weight: '1 кг', price: 1200 },
      { label: '0,5 кг', weight: '0,5 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
      { label: '0,3 кг', weight: '0,3 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
    ],
    image: '/assets/aistudio/______3_a6571b5f.jpg',
    cropMode: 'top_pair',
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
      { label: '1 кг', weight: '1 кг', price: 1200 },
      { label: '0,5 кг', weight: '0,5 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
      { label: '0,3 кг', weight: '0,3 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
    ],
    image: '/assets/aistudio/______3_a6571b5f.jpg',
    cropMode: 'bottom_pair',
  },
  {
    id: 'salad-gnezdo',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: 'Салат «Гнездо»', ky: '«Гнездо» салаты' },
    shortDescription: {
      ru: 'Курица, свежие огурцы, яйцо, кукуруза, хрустящий картофель пай и перепелиные яйца.',
      ky: 'Тоок эти, жаңы бадыраң, жумуртка, жүгөрү, кытырак пай картошкасы жана бөдөнө жумурткасы.',
    },
    ingredients: {
      ru: [
        'Курица',
        'Свежие огурцы',
        'Яйцо',
        'Кукуруза',
        'Хрустящий картофель пай',
        'Перепелиные яйца',
        'Майонез',
      ],
      ky: [
        'Тоок эти',
        'Жаңы бадыраң',
        'Жумуртка',
        'Жүгөрү',
        'Кытырак пай картошкасы',
        'Бөдөнө жумурткасы',
        'Майонез',
      ],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1200 },
      { label: '0,5 кг', weight: '0,5 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
      { label: '0,3 кг', weight: '0,3 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
    ],
    image: '/assets/aistudio/______5_656bae8b.jpg',
    cropMode: 'top_pair',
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
      { label: '1 кг', weight: '1 кг', price: 1200 },
      { label: '0,5 кг', weight: '0,5 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
    ],
    image: '/assets/aistudio/______1_e9367b33.jpg',
    cropMode: 'top_pair',
  },
  {
    id: 'salad-shuba',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: '«Селёдка под шубой»', ky: '«Селёдка под шубой» салаты' },
    shortDescription: {
      ru: 'Классический слоёный салат из сельди и отварных овощей, удобный формат 1 кг для стола.',
      ky: 'Сельдь балыгы жана бышкан жашылчалардан даярдалган классикалык катмарлуу салат, дасторконго ыңгайлуу 1 кг өлчөм.',
    },
    ingredients: {
      ru: ['Сельдь', 'Отварная свёкла', 'Картофель и морковь', 'Лук', 'Майонезная заправка'],
      ky: ['Сельдь балыгы', 'Бышкан кызылча', 'Картошка жана сабиз', 'Пияз', 'Майонез'],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: 1200 },
      { label: '0,5 кг', weight: '0,5 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
    ],
    image: '/assets/aistudio/______2_b25d9c30.jpg',
    cropMode: 'top_pair',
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
      { label: '1 кг', weight: '1 кг', price: 1200 },
      { label: '0,5 кг', weight: '0,5 кг', price: null, priceNote: PRICE_ON_ORDER_NOTE },
    ],
    image: '/assets/aistudio/______2_b25d9c30.jpg',
    cropMode: 'bottom_pair',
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
      { label: '1 кг', weight: '1 кг', price: null, priceNote: PRICE_ON_REQUEST_NOTE },
      { label: '0,5 кг', weight: '0,5 кг', price: null, priceNote: PRICE_ON_REQUEST_NOTE },
      { label: '0,3 кг', weight: '0,3 кг', price: null, priceNote: PRICE_ON_REQUEST_NOTE },
    ],
    image: BRAND_ASSETS.caesarPhoto,
    cropMode: 'full',
    note: {
      ru: 'Подаётся с соусом отдельно, чтобы листья и гренки оставались свежими до подачи.',
      ky: 'Жалбырактар менен кытырак нан жаңы бойдон сакталышы үчүн соусу өзүнчө берилет.',
    },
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
      { label: '1 кг', weight: '1 кг', price: null, priceNote: PRICE_ON_REQUEST_NOTE },
      { label: '0,5 кг', weight: '0,5 кг', price: null, priceNote: PRICE_ON_REQUEST_NOTE },
      { label: '0,3 кг', weight: '0,3 кг', price: null, priceNote: PRICE_ON_REQUEST_NOTE },
    ],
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
      { label: '1 кг', weight: '1 кг', price: null, priceNote: PRICE_ON_REQUEST_NOTE },
      { label: '0,5 кг', weight: '0,5 кг', price: null, priceNote: PRICE_ON_REQUEST_NOTE },
      { label: '0,3 кг', weight: '0,3 кг', price: null, priceNote: PRICE_ON_REQUEST_NOTE },
    ],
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
      { label: '1 кг', weight: '1 кг', price: null, priceNote: PRICE_ON_REQUEST_NOTE },
      { label: '0,5 кг', weight: '0,5 кг', price: null, priceNote: PRICE_ON_REQUEST_NOTE },
    ],
  },
  {
    id: 'salad-shpinat-tunets',
    category: CAT_SALADS,
    categoryTab: 'salads',
    name: { ru: 'Салат «Шпинат с тунцом»', ky: '«Тунец кошулган шпинат» салаты' },
    shortDescription: {
      ru: 'Свежий шпинат, тунец, яйцо, томаты, сыр фета, семена тыквы и оливковый соус.',
      ky: 'Жаңы шпинат, тунец балыгы, жумуртка, помидор, фета сыры, ашкабак уругу жана зайтун соусу.',
    },
    ingredients: {
      ru: ['Шпинат', 'Тунец', 'Яйцо', 'Помидоры', 'Сыр фета', 'Семена тыквы', 'Оливковый соус'],
      ky: ['Шпинат', 'Тунец балыгы', 'Жумуртка', 'Помидор', 'Фета сыры', 'Ашкабак уругу', 'Зайтун соусу'],
    },
    formats: [
      { label: '1 кг', weight: '1 кг', price: null, priceNote: PRICE_ON_REQUEST_NOTE },
      { label: '0,5 кг', weight: '0,5 кг', price: null, priceNote: PRICE_ON_REQUEST_NOTE },
    ],
  },
];

export const BAKERY_ITEMS: DishItem[] = [
  {
    id: 'extra-bursoki',
    category: CAT_BAKERY,
    categoryTab: 'bakery',
    name: { ru: 'Бурсоки', ky: 'Боорсок (Бурсоки)' },
    shortDescription: {
      ru: 'Традиционные свежие бурсоки к семейному и праздничному столу. Готовим под ваш заказ.',
      ky: 'Үй-бүлөлүк жана майрамдык дасторконго салттуу жаңы боорсок (бурсоки). Буюртма боюнча даярдалат.',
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
  {
    id: 'extra-samsy',
    category: CAT_BAKERY,
    categoryTab: 'bakery',
    name: { ru: 'Самсы', ky: 'Самсы' },
    shortDescription: {
      ru: 'Румяные самсы под заказ для семейного ужина, приёма гостей и офисного стола.',
      ky: 'Үй-бүлөлүк кечки тамакка, конокторго жана кеңсе дасторконуна буюртма менен бышырылган самсылар.',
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
  {
    id: 'extra-mini-samsy',
    category: CAT_BAKERY,
    categoryTab: 'bakery',
    name: { ru: 'Мини-самсы', ky: 'Мини-самсы' },
    shortDescription: {
      ru: 'Компактные мини-самсы — удобный формат для праздничного стола и большой компании.',
      ky: 'Майрамдык дасторконго жана конокторго ыңгайлуу чакан өлчөмдөгү мини-самсылар.',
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
  {
    id: 'extra-chii-fruktovye',
    category: CAT_CHII,
    categoryTab: 'bakery',
    name: { ru: 'Чии фруктовые', ky: 'Чии фруктовые' },
    shortDescription: {
      ru: 'Позиция к семейному и праздничному столу. Состав, объём и стоимость уточняются при подтверждении заказа.',
      ky: 'Үй-бүлөлүк жана майрамдык дасторконго кошумча позиция. Курамы, көлөмү жана баасы буюртмада такталат.',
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

export const ALL_DISHES: DishItem[] = [...SALADS, ...BAKERY_ITEMS];

export const FESTIVE_SETS: FestiveSet[] = [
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
      ru: 'Выбираете блюда или набор',
      ky: 'Тамактарды же топтомду тандайсыз',
    },
    description: {
      ru: 'Добавьте в заказ салаты по 1 кг, выпечку, самсы, бурсоки, чии фруктовые или праздничный набор по числу гостей и отправьте заявку через сайт или WhatsApp.',
      ky: '1 кг салаттарды, бышырма, самсы, боорсок, чии фруктовые же коноктордун санына жараша майрамдык топтомду тандап, сайт же WhatsApp аркылуу өтүнмө жөнөтүңүз.',
    },
  },
  {
    number: '02',
    title: {
      ru: 'Согласуем состав и время',
      ky: 'Курамын жана убактысын макулдашабыз',
    },
    description: {
      ru: 'Уточняем вес, итоговую стоимость, предпочтения по составу и удобное время доставки по Бишкеку. Для праздничных наборов принимаем предзаказ за 24–48 часов.',
      ky: 'Салмагын, жалпы баасын, курамы боюнча каалооңузду жана Бишкек боюнча ыңгайлуу жеткирүү убактысын тактайбыз. Майрамдык топтомдорго 24–48 саат мурун алдын ала буюртма кабыл алынат.',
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
