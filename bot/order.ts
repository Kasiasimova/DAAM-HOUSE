// Логика заказа без сети: что выбрано, чего не хватает, сколько стоит, какими словами отвечаем.
// Цены и названия всегда берутся из меню сайта, а не из ответа нейросети.
import { ALL_DISHES, formatSom, type DishItem, type FormatOption } from '../src/data/menu.js';
import { BANK_APP_LINKS } from '../src/data/payment.js';

export type Lang = 'ru' | 'ky';
export type Stage = 'collecting' | 'confirm' | 'awaiting_receipt' | 'review' | 'done';

export interface DraftItem {
  id: string;
  format: string;
  qty: number;
}

export interface Draft {
  items: DraftItem[];
  date?: string; // ГГГГ-ММ-ДД
  time?: string; // ЧЧ:ММ
  method?: 'delivery' | 'pickup';
  address?: string;
  comment?: string;
}

/** То, что нейросеть поняла из сообщения. Поля, о которых клиент не говорил, равны null. */
export interface Extraction {
  lang: Lang;
  intent: 'order' | 'question' | 'confirm' | 'paid' | 'cancel' | 'human' | 'other';
  items: DraftItem[] | null;
  date: string | null;
  time: string | null;
  method: 'delivery' | 'pickup' | null;
  address: string | null;
  comment: string | null;
  answer: string | null;
}

export type Problem = 'date' | 'time' | 'items';

const MAX_DAYS_AHEAD = 90;

/** Дата в Бишкеке (UTC+6, без перевода часов). */
export function bishkekDate(now: Date, addDays = 0): string {
  return new Date(now.getTime() + (6 * 60 + addDays * 1440) * 60_000).toISOString().slice(0, 10);
}

function find(item: DraftItem): { dish: DishItem; format: FormatOption } | null {
  const dish = ALL_DISHES.find((d) => d.id === item.id);
  const format = dish?.formats.find((f) => f.label === item.format);
  return dish && format ? { dish, format } : null;
}

export function applyExtraction(draft: Draft, e: Extraction, now: Date): { draft: Draft; problems: Problem[] } {
  const next: Draft = { ...draft };
  const problems: Problem[] = [];

  if (e.items) {
    const merged = new Map<string, DraftItem>();
    for (const raw of e.items) {
      const qty = Math.floor(Number(raw.qty));
      if (!find(raw) || !(qty >= 1 && qty <= 99)) {
        if (!problems.includes('items')) problems.push('items');
        continue;
      }
      const key = `${raw.id}|${raw.format}`;
      merged.set(key, { id: raw.id, format: raw.format, qty: (merged.get(key)?.qty ?? 0) + qty });
    }
    // Если ничего не распознали, прежний набор не стираем.
    if (merged.size > 0 || e.items.length === 0) next.items = [...merged.values()];
  }
  if (e.date) {
    const real = /^\d{4}-\d{2}-\d{2}$/.test(e.date) && !Number.isNaN(Date.parse(e.date));
    if (real && e.date >= bishkekDate(now, 1) && e.date <= bishkekDate(now, MAX_DAYS_AHEAD)) next.date = e.date;
    else problems.push('date');
  }
  if (e.time) {
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(e.time) && e.time >= '09:00' && e.time <= '20:00') next.time = e.time;
    else problems.push('time');
  }
  if (e.method) next.method = e.method;
  if (e.address?.trim()) {
    next.address = e.address.trim().slice(0, 500);
    if (!e.method) next.method = 'delivery';
  }
  if (e.comment?.trim()) next.comment = e.comment.trim().slice(0, 500);
  return { draft: next, problems };
}

export type Missing = 'items' | 'date' | 'time' | 'method' | 'address';

export function missingFields(d: Draft, now: Date): Missing[] {
  const m: Missing[] = [];
  if (d.items.length === 0) m.push('items');
  if (!d.date || d.date < bishkekDate(now, 1)) m.push('date');
  if (!d.time) m.push('time');
  if (!d.method) m.push('method');
  if (d.method === 'delivery' && !d.address) m.push('address');
  return m;
}

export function orderTotal(items: DraftItem[]): number {
  return items.reduce((s, i) => s + (find(i)?.format.price ?? 0) * i.qty, 0);
}

/** Позиции в том же виде, в каком их пишет сайт в таблицу orders. */
export function orderRows(items: DraftItem[]) {
  return items.flatMap((i) => {
    const f = find(i);
    return f
      ? [{ id: i.id, name: f.dish.name.ru, format: f.format.label, unit_price: f.format.price, quantity: i.qty }]
      : [];
  });
}

export function menuForPrompt(): string {
  return ALL_DISHES.map(
    (d) =>
      `${d.id} | ${d.name.ru} | ${d.name.ky} | ${d.formats
        .map((f) => `format="${f.label}" — ${f.price === null ? 'цена по запросу' : `${f.price} сом`}`)
        .join('; ')}`,
  ).join('\n');
}

export function humanDate(iso: string): string {
  return iso.split('-').reverse().join('.');
}

export function itemLines(items: DraftItem[], lang: Lang): string[] {
  return items.flatMap((i) => {
    const f = find(i);
    if (!f) return [];
    const label = lang === 'ky' && f.format.labelKy ? f.format.labelKy : f.format.label;
    const price = f.format.price === null ? '' : ` — ${formatSom(f.format.price * i.qty)}`;
    return [`• ${f.dish.name[lang]}, ${label} × ${i.qty}${price}`];
  });
}

export function detailLines(d: Draft, lang: Lang): string[] {
  const l =
    lang === 'ky'
      ? { date: 'Күнү', time: 'Убактысы', address: 'Дарек', pickup: 'Өзүңүз алып кетесиз', comment: 'Кошумча' }
      : { date: 'Дата', time: 'Время', address: 'Адрес', pickup: 'Самовывоз', comment: 'Комментарий' };
  return [
    d.date ? `${l.date}: ${humanDate(d.date)}` : '',
    d.time ? `${l.time}: ${d.time}` : '',
    d.method === 'pickup' ? l.pickup : d.address ? `${l.address}: ${d.address}` : '',
    d.comment ? `${l.comment}: ${d.comment}` : '',
  ].filter(Boolean);
}

export const TEXT = {
  ru: {
    welcome: (site: string) =>
      `Здравствуйте! Это DAAM HOUSE 🌿 Приму ваш заказ прямо здесь.\n\nНапишите, что хотите заказать, на какую дату и время. Меню с фото и ценами: ${site}`,
    ask: {
      items: `Что хотите заказать? Напишите название и количество, например: «Оливье 1 кг, Цезарь 0,5 кг».`,
      date: 'На какую дату? Заказы принимаем минимум за сутки.',
      time: 'К какому времени? Работаем с 09:00 до 20:00.',
      method: 'Отправить с курьером или заберёте сами? Доставка оплачивается отдельно.',
      address: 'Напишите адрес: улица, дом, подъезд, квартира.',
    },
    problem: {
      date: 'На эту дату принять не сможем: заказы принимаем минимум за сутки.',
      time: 'Работаем с 09:00 до 20:00, выберите время в этом промежутке.',
      items: 'Часть позиций я не нашёл в меню, проверьте список.',
    },
    soFar: 'Записал:',
    total: 'Сумма',
    courier: 'Доставка курьером оплачивается отдельно, в сумму она не входит.',
    checkTitle: 'Проверьте заказ:',
    checkButtons: 'Всё верно?',
    yes: 'Всё верно',
    edit: 'Изменить',
    whatToEdit: 'Напишите, что изменить: блюда, дату, время или адрес.',
    pay: (code: string, sum: string) =>
      `Заказ ${code}\nК оплате: ${sum}\n\nОтсканируйте QR-код или нажмите на свой банк, введите сумму ${sum}:\n${BANK_APP_LINKS.map((b) => `${b.name}: ${b.href}`).join('\n')}\n\nПосле оплаты пришлите сюда чек (скриншот или PDF). Без чека заказ не подтверждается.`,
    waitReceipt: (sum: string) => `Жду чек об оплате на ${sum}: скриншот или PDF.`,
    notReceipt: 'Не вижу здесь чека. Пришлите, пожалуйста, скриншот или PDF из банка, где видны сумма, дата и статус платежа.',
    payFirst: 'Чек получил. Сначала закончим с заказом, потом проверю оплату.',
    lessPaid: (paid: string, total: string) =>
      `В чеке ${paid}, а сумма заказа ${total}. Доплатите разницу по тому же QR-коду и пришлите второй чек.`,
    review: 'Спасибо, чек получили! Проверяем поступление денег и напишем вам сюда.',
    stillReview: 'Мы проверяем вашу оплату. Напишем сюда, как только деньги поступят.',
    paid: (code: string) => `Оплата получена ✅ Заказ ${code} подтверждён.`,
    thanks: 'Спасибо, что выбрали DAAM HOUSE!',
    notPaid: (code: string) =>
      `По заказу ${code} мы пока не видим поступления. Проверьте, пожалуйста, что платёж прошёл, и пришлите чек ещё раз.`,
    human: 'Передал ваше сообщение менеджеру, вам ответят в этом чате.',
    cancelled: 'Заказ отменён. Если захотите оформить новый, просто напишите.',
    unsupported: 'Я понимаю текст, голосовые сообщения и фото чека. Напишите, пожалуйста, словами.',
  },
  ky: {
    welcome: (site: string) =>
      `Саламатсызбы! Бул DAAM HOUSE 🌿 Буюртмаңызды ушул жерден кабыл алам.\n\nЭмне буюртма кылгыңыз келет, кайсы күнгө жана саатка — жазыңыз. Сүрөттөрү жана баалары менен меню: ${site}`,
    ask: {
      items: 'Эмне буюртма кыласыз? Атын жана санын жазыңыз, мисалы: «Оливье 1 кг, Цезарь 0,5 кг».',
      date: 'Кайсы күнгө? Буюртмаларды эң аз 1 сутка мурун кабыл алабыз.',
      time: 'Саат канчага? 09:00дөн 20:00гө чейин иштейбиз.',
      method: 'Курьер менен жөнөтөлүбү же өзүңүз алып кетесизби? Жеткирүү өзүнчө төлөнөт.',
      address: 'Даректи жазыңыз: көчө, үй, подъезд, батир.',
    },
    problem: {
      date: 'Бул күнгө кабыл ала албайбыз: буюртмалар эң аз 1 сутка мурун кабыл алынат.',
      time: '09:00дөн 20:00гө чейин иштейбиз, ушул аралыктагы убакытты тандаңыз.',
      items: 'Айрым тамактарды менюдан тапкан жокмун, тизмени текшериңиз.',
    },
    soFar: 'Жазып алдым:',
    total: 'Суммасы',
    courier: 'Курьердин жеткирүүсү өзүнчө төлөнөт, бул суммага кирбейт.',
    checkTitle: 'Буюртманы текшериңиз:',
    checkButtons: 'Баары туурабы?',
    yes: 'Баары туура',
    edit: 'Өзгөртүү',
    whatToEdit: 'Эмнени өзгөртөбүз: тамактарды, күндү, убакытты же даректи? Жазыңыз.',
    pay: (code: string, sum: string) =>
      `Буюртма ${code}\nТөлөнүүчү сумма: ${sum}\n\nQR-кодду сканерлеңиз же банкыңызды басып, ${sum} суммасын жазыңыз:\n${BANK_APP_LINKS.map((b) => `${b.name}: ${b.href}`).join('\n')}\n\nТөлөгөндөн кийин чекти ушул жерге жөнөтүңүз (скриншот же PDF). Чексиз буюртма ырасталбайт.`,
    waitReceipt: (sum: string) => `${sum} төлөмдүн чегин күтүп жатам: скриншот же PDF.`,
    notReceipt: 'Бул жерден чек көрүнбөй жатат. Суммасы, күнү жана төлөмдүн абалы көрүнгөн банктын скриншотун же PDF жөнөтүңүз.',
    payFirst: 'Чекти алдым. Адегенде буюртманы бүтүрөлү, анан төлөмдү текшерем.',
    lessPaid: (paid: string, total: string) =>
      `Чекте ${paid}, буюртманын суммасы ${total}. Калганын ошол эле QR-код менен төлөп, экинчи чекти жөнөтүңүз.`,
    review: 'Рахмат, чекти алдык! Акчанын түшкөнүн текшерип, ушул жерге жазабыз.',
    stillReview: 'Төлөмүңүздү текшерип жатабыз. Акча түшөрү менен ушул жерге жазабыз.',
    paid: (code: string) => `Төлөм келди ✅ ${code} буюртмаңыз ырасталды.`,
    thanks: 'DAAM HOUSE тандаганыңыз үчүн рахмат!',
    notPaid: (code: string) =>
      `${code} буюртмасы боюнча төлөм азырынча көрүнбөй жатат. Төлөм өткөнүн текшерип, чекти кайра жөнөтүңүз.`,
    human: 'Билдирүүңүздү менеджерге өткөрүп бердим, ушул чатта жооп беришет.',
    cancelled: 'Буюртма жокко чыгарылды. Жаңысын бергиңиз келсе, жазып коюңуз.',
    unsupported: 'Мен текстти, үн билдирүүнү жана чектин сүрөтүн түшүнөм. Сураныч, сөз менен жазыңыз.',
  },
} as const;
