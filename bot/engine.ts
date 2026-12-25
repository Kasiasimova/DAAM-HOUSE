// Сценарий диалога. Сначала решаем и сохраняем состояние, потом отправляем сообщения:
// так повторная доставка вебхука или два сообщения подряд не дают двойных заявок.
import { createHash } from 'node:crypto';
import { formatSom } from '../src/data/menu.js';
import {
  applyExtraction,
  bishkekDate,
  detailLines,
  itemLines,
  missingFields,
  orderTotal,
  TEXT,
  type Draft,
  type Extraction,
  type Lang,
  type Stage,
} from './order.js';

export interface Incoming {
  id: string;
  from: string;
  profileName: string;
  kind: 'text' | 'button' | 'image' | 'document' | 'audio' | 'location' | 'other';
  text: string;
  buttonId?: string;
  mediaId?: string;
  mime?: string;
}

export interface ReceiptReading {
  isReceipt: boolean;
  amount: number | null;
  date: string | null; // ГГГГ-ММ-ДД
  status: 'success' | 'pending' | 'failed' | 'unknown';
  transactionId: string | null;
}

export interface Receipt extends ReceiptReading {
  hash: string;
  mediaId: string;
  mime: string;
}

export interface Session {
  stage: Stage;
  lang: Lang;
  name: string;
  draft: Draft;
  history: { role: 'client' | 'bot'; text: string }[];
  code: string | null;
  receipts: Receipt[];
  badPhotos: number;
  pausedUntil: number;
  updatedAt: number;
}

export interface OrderRecord {
  code: string;
  phone: string;
  name: string;
  lang: Lang;
  draft: Draft;
  total: number;
}

export type Effect =
  | { kind: 'order'; order: OrderRecord }
  | { kind: 'orderStatus'; code: string; phone: string; status?: string; payment?: string }
  | { kind: 'text'; text: string }
  | { kind: 'buttons'; text: string; buttons: { id: string; title: string }[] }
  | { kind: 'qr'; caption: string }
  | { kind: 'owner'; text: string; media?: { id: string; mime: string }[]; review?: string };

export interface Deps {
  now(): Date;
  siteUrl: string;
  /** false, если это сообщение уже обрабатывали. */
  claimEvent(id: string): Promise<boolean>;
  releaseEvent(id: string): Promise<void>;
  loadSession(phone: string): Promise<{ session: Session; version: number } | null>;
  /** false, если состояние успело измениться в другом запросе. */
  saveSession(phone: string, session: Session, version: number): Promise<boolean>;
  /** Запоминает чек. Возвращает номер другого заказа, если такой чек уже присылали. */
  claimReceipt(keys: string[], code: string): Promise<string | null>;
  understand(session: Session, msg: Incoming, audio: { data: Buffer; mime: string } | null): Promise<Extraction>;
  readReceipt(data: Buffer, mime: string): Promise<ReceiptReading>;
  download(mediaId: string): Promise<Buffer>;
  run(phone: string, effect: Effect): Promise<void>;
}

const PAUSE_MS = 12 * 3600_000;
const STALE_MS = 3 * 86400_000;

function newSession(now: number, name: string): Session {
  return {
    stage: 'collecting',
    lang: 'ru',
    name,
    draft: { items: [] },
    history: [],
    code: null,
    receipts: [],
    badPhotos: 0,
    pausedUntil: 0,
    updatedAt: now,
  };
}

function startOver(s: Session) {
  s.stage = 'collecting';
  s.draft = { items: [] };
  s.code = null;
  s.receipts = [];
  s.badPhotos = 0;
  // Иначе новый заказ получил бы номер старой заявки с сайта из переписки.
  s.history = s.history.slice(-1);
}

const receiptKeys = (r: Receipt) => [`hash:${r.hash}`, ...(r.transactionId ? [`txn:${r.transactionId}`] : [])];
const paidSum = (s: Session) => s.receipts.reduce((sum, r) => sum + (r.amount ?? 0), 0);
const phoneLine = (phone: string) => `📞 +${phone} — https://wa.me/${phone}`;

/** Продолжаем заявку с сайта под её же номером, чтобы в таблице не было двух строк на один заказ. */
function makeCode(msgText: string, history: Session['history'], msgId: string): string {
  const site = [...history.filter((h) => h.role === 'client').map((h) => h.text), msgText]
    .join('\n')
    .match(/DH-\d{5}/g);
  if (site) return site[site.length - 1];
  const n = parseInt(createHash('sha256').update(msgId).digest('hex').slice(0, 8), 16) % 1_000_000;
  return `WA-${String(n).padStart(6, '0')}`;
}

export async function handleIncoming(deps: Deps, msg: Incoming): Promise<void> {
  if (!(await deps.claimEvent(msg.id))) return;
  let effects: Effect[] | null = null;
  try {
    for (let attempt = 0; attempt < 4 && !effects; attempt += 1) {
      const stored = await deps.loadSession(msg.from);
      const now = deps.now().getTime();
      const s = structuredClone(stored?.session ?? newSession(now, msg.profileName));
      if (now - s.updatedAt > STALE_MS && s.stage !== 'review') {
        startOver(s);
        s.history = [];
      }
      const paused = s.pausedUntil > now;
      // Пока в чате отвечает владелец, бот молчит, но чек по ждущему оплаты заказу всё равно принимает.
      const isPhoto = msg.kind === 'image' || msg.kind === 'document';
      if (paused && !(isPhoto && s.stage === 'awaiting_receipt')) return;
      if (msg.profileName) s.name = msg.profileName;
      const out = await decide(deps, s, msg);
      if (paused && s.stage !== 'review') return;
      for (const e of out) {
        const said = e.kind === 'qr' ? e.caption : e.kind === 'text' || e.kind === 'buttons' ? e.text : '';
        if (said) s.history.push({ role: 'bot', text: said.slice(0, 1500) });
      }
      s.history = s.history.slice(-12);
      s.updatedAt = now;
      if (await deps.saveSession(msg.from, s, stored?.version ?? 0)) effects = out;
    }
    if (!effects) throw new Error('session conflict');
  } catch (err) {
    // Ничего не отправляли, поэтому сообщение можно обработать заново при повторной доставке.
    await deps.releaseEvent(msg.id).catch(() => undefined);
    throw err;
  }
  await runEffects(deps, msg.from, effects);
}

/** Сбой одного действия не должен отменять остальные: владелец узнаёт о нём отдельно. */
export async function runEffects(deps: Pick<Deps, 'run'>, phone: string, effects: Effect[]) {
  const failed: string[] = [];
  for (const e of effects) {
    try {
      await deps.run(phone, e);
    } catch (err) {
      console.error('[bot] effect failed', e.kind, err);
      failed.push(e.kind);
    }
  }
  const lost = failed.filter((k) => k !== 'owner');
  if (lost.length === 0) return;
  const what = lost.some((k) => k === 'order' || k === 'orderStatus')
    ? 'заказ не записался в таблицу'
    : 'сообщение клиенту не ушло, напишите сами';
  await deps
    .run(phone, { kind: 'owner', text: `⚠️ Сбой бота: ${what}.\n${phoneLine(phone)}` })
    .catch((err) => console.error('[bot] owner alert failed', err));
}

async function decide(deps: Deps, s: Session, msg: Incoming): Promise<Effect[]> {
  const t = () => TEXT[s.lang];

  if (msg.kind === 'button' && msg.buttonId === 'edit' && s.stage === 'confirm') {
    s.stage = 'collecting';
    return [{ kind: 'text', text: t().whatToEdit }];
  }
  if (msg.kind === 'button' && msg.buttonId === 'yes' && s.stage === 'confirm') return confirm(deps, s, msg);

  if (msg.kind === 'image' || msg.kind === 'document') return onPhoto(deps, s, msg);

  if (msg.kind === 'other') return [{ kind: 'text', text: t().unsupported }];

  let e: Extraction;
  if (msg.kind === 'location') {
    e = {
      lang: s.lang, intent: 'order', items: null, date: null, time: null,
      method: 'delivery', address: msg.text, comment: null, answer: null,
    };
  } else {
    try {
      const audio =
        msg.kind === 'audio' && msg.mediaId
          ? { data: await deps.download(msg.mediaId), mime: msg.mime || 'audio/ogg' }
          : null;
      e = await deps.understand(s, msg, audio);
    } catch (err) {
      console.error('[bot] understand failed', err);
      return handOff(deps, s, msg, '⚠️ Бот не смог разобрать сообщение, ответьте клиенту сами.');
    }
  }
  s.lang = e.lang;
  s.history.push({ role: 'client', text: msg.text.slice(0, 3000) || '[голосовое сообщение]' });

  if (e.intent === 'human') return handOff(deps, s, msg, '🙋 Клиент просит человека.');

  if (s.stage === 'review') {
    // Чек уже у владельца: любые изменения решает человек, вопросы бот закрывает сам.
    if (e.intent === 'cancel' || e.intent === 'order' || e.items || e.date || e.time || e.address || e.method) {
      return handOff(deps, s, msg, `✏️ Клиент хочет изменить или отменить заказ ${s.code}, чек уже прислан.`);
    }
    return [{ kind: 'text', text: e.answer || t().stillReview }];
  }

  if (s.stage === 'done') {
    if (e.intent === 'cancel') {
      return handOff(deps, s, msg, `✏️ Клиент хочет отменить оплаченный заказ ${s.code}.`);
    }
    if (!e.items?.length) {
      // Правка даты или адреса уже оплаченного заказа, а не новый заказ.
      if (e.date || e.time || e.address || e.method) {
        return handOff(deps, s, msg, `✏️ Клиент хочет изменить оплаченный заказ ${s.code}.`);
      }
      if (e.intent !== 'order') return [{ kind: 'text', text: e.answer || t().thanks }];
    }
    startOver(s);
  }

  if (e.intent === 'cancel') {
    const wasSaved = s.stage === 'awaiting_receipt' && s.code;
    const effects: Effect[] = wasSaved
      ? [{ kind: 'orderStatus', code: s.code as string, phone: msg.from, status: 'Отменён' }]
      : [];
    startOver(s);
    return [...effects, { kind: 'text', text: t().cancelled }];
  }

  const before = JSON.stringify(s.draft);
  const { draft, problems } = applyExtraction(s.draft, e, deps.now());
  s.draft = draft;
  const changed = JSON.stringify(draft) !== before;
  const notes = [e.answer, ...problems.map((p) => t().problem[p])].filter(Boolean).join('\n\n');
  const say = (text: string) => (notes ? `${notes}\n\n${text}` : text);

  if (s.stage === 'awaiting_receipt' && !changed) {
    return [{ kind: 'text', text: say(t().waitReceipt(formatSom(orderTotal(draft.items) - paidSum(s)))) }];
  }
  if (s.stage === 'confirm' && !changed) {
    if (e.intent === 'confirm' && problems.length === 0) return confirm(deps, s, msg);
    // Вопрос перед подтверждением: отвечаем и снова показываем кнопки.
    return [checkButtons(s, say(t().checkButtons))];
  }

  const missing = missingFields(draft, deps.now());
  if (missing.length > 0) {
    s.stage = 'collecting';
    if (draft.items.length === 0 && !draft.date && !draft.time) {
      return [{ kind: 'text', text: notes ? say(t().ask.items) : t().welcome(deps.siteUrl) }];
    }
    const ask = missing.slice(0, 2).map((m) => t().ask[m]).join('\n');
    const recap =
      changed && draft.items.length > 0
        ? `${t().soFar}\n${itemLines(draft.items, s.lang).join('\n')}\n${t().total}: ${formatSom(orderTotal(draft.items))}\n\n`
        : '';
    return [{ kind: 'text', text: say(`${recap}${ask}`) }];
  }

  s.stage = 'confirm';
  const summary = [
    t().checkTitle,
    ...itemLines(draft.items, s.lang),
    '',
    ...detailLines(draft, s.lang),
    '',
    `${t().total}: ${formatSom(orderTotal(draft.items))}`,
    ...(draft.method === 'delivery' ? [t().courier] : []),
  ].join('\n');
  const text = say(summary);
  // В сообщении с кнопками WhatsApp допускает 1024 знака.
  return text.length > 950
    ? [{ kind: 'text', text }, checkButtons(s, t().checkButtons)]
    : [checkButtons(s, `${text}\n\n${t().checkButtons}`)];
}

function checkButtons(s: Session, text: string): Effect {
  const t = TEXT[s.lang];
  return {
    kind: 'buttons',
    text: text.slice(0, 1024),
    buttons: [{ id: 'yes', title: t.yes }, { id: 'edit', title: t.edit }],
  };
}

async function confirm(deps: Deps, s: Session, msg: Incoming): Promise<Effect[]> {
  const t = TEXT[s.lang];
  // Сводку могли подтвердить на следующий день, когда дата уже не подходит.
  const missing = missingFields(s.draft, deps.now());
  if (missing.length > 0) {
    s.stage = 'collecting';
    const late = missing.includes('date') && s.draft.date ? `${t.problem.date}\n\n` : '';
    delete s.draft.date;
    return [{ kind: 'text', text: late + missing.slice(0, 2).map((m) => t.ask[m]).join('\n') }];
  }
  s.code ??= makeCode(msg.text, s.history, msg.id);
  s.stage = 'awaiting_receipt';
  const total = orderTotal(s.draft.items);
  const save: Effect = {
    kind: 'order',
    order: { code: s.code, phone: msg.from, name: s.name || `+${msg.from}`, lang: s.lang, draft: s.draft, total },
  };
  // Клиент с сайта мог прислать чек раньше, чем подтвердил заказ.
  if (s.receipts.length > 0) return [save, ...(await checkPayment(deps, s, msg))];
  return [save, { kind: 'qr', caption: t.pay(s.code, formatSom(total)) }];
}

async function onPhoto(deps: Deps, s: Session, msg: Incoming): Promise<Effect[]> {
  const t = TEXT[s.lang];
  const mime = msg.mime ?? '';
  const mediaId = msg.mediaId as string;
  if (!/^image\/|^application\/pdf/.test(mime)) return [{ kind: 'text', text: t.unsupported }];
  if (msg.text) s.history.push({ role: 'client', text: msg.text.slice(0, 3000) });

  if (s.stage === 'review' || s.stage === 'done') {
    return [
      { kind: 'owner', text: `📎 Клиент прислал ещё одно фото к заказу ${s.code}.\n${phoneLine(msg.from)}`, media: [{ id: mediaId, mime }] },
      { kind: 'text', text: s.stage === 'review' ? t.stillReview : t.human },
    ];
  }

  let reading: ReceiptReading;
  let hash: string;
  try {
    const data = await deps.download(mediaId);
    hash = createHash('sha256').update(data).digest('hex');
    reading = await deps.readReceipt(data, mime);
  } catch (err) {
    console.error('[bot] receipt reading failed', err);
    if (s.stage !== 'awaiting_receipt') {
      return handOff(deps, s, msg, '⚠️ Бот не смог открыть фото от клиента.', [{ id: mediaId, mime }]);
    }
    // Чек не прочитался по нашей вине: клиента не задерживаем, проверяет владелец.
    reading = { isReceipt: true, amount: null, date: null, status: 'unknown', transactionId: null };
    hash = mediaId;
  }

  if (!reading.isReceipt) {
    s.badPhotos += 1;
    if (s.badPhotos >= 2) return handOff(deps, s, msg, '🖼 Клиент присылает фото, бот не видит в них чека.', [{ id: mediaId, mime }]);
    return [{ kind: 'text', text: t.notReceipt }];
  }

  const receipt: Receipt = { ...reading, hash, mediaId, mime };
  const known = new Set(s.receipts.flatMap(receiptKeys));
  if (!receiptKeys(receipt).some((k) => known.has(k))) s.receipts.push(receipt);

  if (s.stage === 'confirm') return confirm(deps, s, msg);
  if (s.stage === 'collecting') {
    const missing = missingFields(s.draft, deps.now());
    return [{ kind: 'text', text: `${t.payFirst}\n\n${missing.slice(0, 2).map((m) => t.ask[m]).join('\n') || t.whatToEdit}` }];
  }
  return checkPayment(deps, s, msg);
}

/** Сверяет чеки с суммой. Деньги подтверждает только владелец: картинку чека можно подделать. */
async function checkPayment(deps: Deps, s: Session, msg: Incoming): Promise<Effect[]> {
  const t = TEXT[s.lang];
  const code = s.code as string;
  const total = orderTotal(s.draft.items);
  const paid = paidSum(s);
  const allRead = s.receipts.every((r) => r.amount !== null);

  if (allRead && paid < total && s.receipts.length < 3) {
    return [{ kind: 'text', text: t.lessPaid(formatSom(paid), formatSom(total)) }];
  }

  const flags: string[] = [];
  if (!allRead) flags.push('сумма на чеке не читается');
  else if (paid !== total) flags.push(`в чеке ${formatSom(paid)}, а заказ на ${formatSom(total)}`);
  const today = bishkekDate(deps.now());
  const oldest = bishkekDate(deps.now(), -2);
  for (const r of s.receipts) {
    if (r.status !== 'success') flags.push(r.status === 'failed' ? 'в чеке платёж не прошёл' : 'в чеке не видно, что платёж завершён');
    if (!r.date) flags.push('на чеке не видно даты');
    else if (r.date < oldest || r.date > today) flags.push(`дата на чеке ${r.date.split('-').reverse().join('.')}`);
    const other = await deps.claimReceipt(receiptKeys(r), code);
    if (other) flags.push(`этот чек уже присылали к заказу ${other}`);
  }

  s.stage = 'review';
  const lines = [
    `🆕 Заявка ${code}`,
    `👤 ${s.name || 'без имени'}`,
    phoneLine(msg.from),
    '',
    ...itemLines(s.draft.items, 'ru'),
    '',
    `💰 Сумма: ${formatSom(total)}`,
    ...detailLines(s.draft, 'ru'),
    ...(s.draft.method === 'delivery' ? ['Доставка курьером, оплачивается отдельно'] : []),
    '',
    flags.length > 0
      ? `⚠️ Проверьте чек: ${[...new Set(flags)].join('; ')}.`
      : '🧾 Чек на нужную сумму, дата свежая.',
    'Деньги пришли на счёт? Посмотрите в банке и нажмите кнопку.',
  ];
  return [
    { kind: 'text', text: t.review },
    { kind: 'owner', text: lines.join('\n'), media: s.receipts.map((r) => ({ id: r.mediaId, mime: r.mime })), review: code },
  ];
}

function handOff(deps: Deps, s: Session, msg: Incoming, why: string, media?: { id: string; mime: string }[]): Effect[] {
  s.pausedUntil = deps.now().getTime() + PAUSE_MS;
  s.badPhotos = 0;
  return [
    { kind: 'text', text: TEXT[s.lang].human },
    {
      kind: 'owner',
      text: `${why}\n👤 ${s.name || 'без имени'}\n${phoneLine(msg.from)}${msg.text ? `\n\n«${msg.text.slice(0, 800)}»` : ''}\n\nБот молчит в этом чате 12 часов.`,
      media,
    },
  ];
}

/** Владелец сам ответил клиенту из приложения WhatsApp Business: бот уступает чат. */
export async function pauseForOwner(deps: Deps, phone: string): Promise<void> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const stored = await deps.loadSession(phone);
    const now = deps.now().getTime();
    const s = stored?.session ?? newSession(now, '');
    s.pausedUntil = now + PAUSE_MS;
    s.updatedAt = now;
    if (await deps.saveSession(phone, s, stored?.version ?? 0)) return;
  }
  throw new Error('session conflict');
}

/** Ответ владельца на вопрос «Деньги пришли?». false — заявка уже обработана. */
export async function ownerDecision(deps: Deps, phone: string, code: string, paid: boolean): Promise<boolean> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const stored = await deps.loadSession(phone);
    if (!stored || stored.session.code !== code || stored.session.stage !== 'review') return false;
    const s = stored.session;
    const t = TEXT[s.lang];
    const effects: Effect[] = [];
    if (paid) {
      s.stage = 'done';
      effects.push(
        { kind: 'orderStatus', code, phone, status: 'Подтверждён', payment: 'Оплачен полностью' },
        { kind: 'text', text: [t.paid(code), ...detailLines(s.draft, s.lang), t.thanks].join('\n') },
      );
    } else {
      s.stage = 'awaiting_receipt';
      s.receipts = [];
      effects.push({ kind: 'text', text: t.notPaid(code) });
    }
    s.updatedAt = deps.now().getTime();
    if (await deps.saveSession(phone, s, stored.version)) {
      await runEffects(deps, phone, effects);
      return true;
    }
  }
  throw new Error('session conflict');
}
