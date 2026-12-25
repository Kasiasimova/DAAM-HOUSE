import assert from 'node:assert/strict';
import test from 'node:test';
import { handleIncoming, ownerDecision, pauseForOwner, type Deps, type Effect, type Incoming, type ReceiptReading, type Session } from './engine.js';
import type { Extraction } from './order.js';
import { parseWebhook } from './whatsapp.js';

const PHONE = '996555000111';
const NOW = new Date('2026-12-28T06:00:00Z');

function setup() {
  const sessions = new Map<string, { session: Session; version: number }>();
  const events = new Set<string>();
  const claimed = new Map<string, string>();
  const log: Effect[] = [];
  const next: { e?: Partial<Extraction> | Error; r?: Partial<ReceiptReading>; bytes: string; failRun?: string } = { bytes: 'a' };
  let n = 0;
  const deps: Deps = {
    now: () => NOW,
    siteUrl: 'https://site',
    claimEvent: async (id) => !events.has(id) && Boolean(events.add(id)),
    releaseEvent: async (id) => void events.delete(id),
    loadSession: async (p) => structuredClone(sessions.get(p) ?? null),
    saveSession: async (p, session, version) => {
      if ((sessions.get(p)?.version ?? 0) !== version) return false;
      sessions.set(p, structuredClone({ session, version: version + 1 }));
      return true;
    },
    claimReceipt: async (keys, code) => {
      let other: string | null = null;
      for (const k of keys) {
        if (claimed.has(k) && claimed.get(k) !== code) other = claimed.get(k)!;
        else claimed.set(k, code);
      }
      return other;
    },
    understand: async () => {
      if (next.e instanceof Error) throw next.e;
      return { lang: 'ru', intent: 'order', items: null, date: null, time: null, method: null, address: null, comment: null, answer: null, ...next.e };
    },
    readReceipt: async () => ({ isReceipt: true, amount: null, date: '2026-12-28', status: 'success', transactionId: null, ...next.r }),
    download: async () => Buffer.from(next.bytes),
    run: async (_p, e) => {
      if (e.kind === next.failRun) throw new Error('fail');
      log.push(e);
    },
  };
  const send = async (m: Partial<Incoming>, from = PHONE) => {
    log.length = 0;
    await handleIncoming(deps, { id: `m${(n += 1)}`, from, profileName: 'Айгуль', kind: 'text', text: 'текст', ...m });
    return [...log];
  };
  const say = (e: Partial<Extraction>, from?: string) => ((next.e = e), send({}, from));
  const photo = (r: Partial<ReceiptReading>, bytes: string, from?: string) =>
    ((next.r = r), (next.bytes = bytes), send({ kind: 'image', mediaId: `media-${bytes}`, mime: 'image/jpeg', text: '' }, from));
  const session = (p = PHONE) => sessions.get(p)!.session;
  return { deps, log, next, send, say, photo, session };
}

const FULL: Partial<Extraction> = {
  items: [{ id: 'salad-olivie', format: '1 кг', qty: 2 }, { id: 'salad-caesar', format: '0,5 кг', qty: 1 }],
  date: '2026-12-31', time: '15:00', address: 'ул. Киевская, 95',
};
const TOTAL = 2 * 1450 + 750;
const kinds = (l: Effect[]) => l.map((e) => e.kind);
// Числа в меню пишутся с неразрывным пробелом.
const textOf = (e: Effect | undefined) =>
  (e && 'text' in e ? e.text : e && 'caption' in e ? e.caption : '').replace(/\u00a0/g, ' ');
const yes = { kind: 'button', buttonId: 'yes', text: 'Всё верно' } as const;

test('полный путь: заказ, QR, чек, заявка, подтверждение владельца', async () => {
  const b = setup();
  const [ask] = await b.say({ items: FULL.items });
  assert.match(textOf(ask), /Оливье.*2 900/s);
  assert.match(textOf(ask), /На какую дату/);
  const [check] = await b.say({ ...FULL, items: null });
  assert.equal(check.kind, 'buttons');
  assert.match(textOf(check), /31\.12\.2026[^]*15:00[^]*Киевская[^]*3 650 сом/);

  const pay = await b.send(yes);
  assert.deepEqual(kinds(pay), ['order', 'qr']);
  assert.equal(pay[0].kind === 'order' && pay[0].order.total, TOTAL);
  assert.ok(textOf(pay[1]).length <= 1024);

  const done = await b.photo({ amount: TOTAL, transactionId: 'T1' }, 'r1');
  assert.deepEqual(kinds(done), ['text', 'owner']);
  assert.doesNotMatch(textOf(done[0]), /подтверждён/);
  const owner = textOf(done[1]);
  for (const part of ['Айгуль', PHONE, 'Оливье', 'Цезарь', '3 650 сом', '31.12.2026', '15:00', 'Киевская', 'Чек на нужную сумму']) {
    assert.ok(owner.includes(part), part);
  }

  const code = b.session().code!;
  b.log.length = 0;
  assert.equal(await ownerDecision(b.deps, PHONE, code, true), true);
  assert.deepEqual(kinds(b.log), ['orderStatus', 'text']);
  assert.match(textOf(b.log[1]), /Оплата получена/);
  assert.equal(await ownerDecision(b.deps, PHONE, code, true), false);
});

test('повторная доставка сообщения не создаёт вторую заявку', async () => {
  const b = setup();
  await b.say(FULL);
  await b.send({ ...yes, id: 'same' });
  assert.equal((await b.send({ ...yes, id: 'same' })).length, 0);
});

test('цены и блюда только из меню, даты минимум за сутки', async () => {
  const b = setup();
  const [r] = await b.say({ items: [{ id: 'pizza', format: '1 кг', qty: 1 }], date: '2026-12-28', time: '23:00' });
  assert.match(textOf(r), /минимум за сутки[^]*09:00 до 20:00|не нашёл в меню/);
  const d = b.session().draft;
  assert.deepEqual([d.items, d.date, d.time], [[], undefined, undefined]);
});

test('недоплата: второй чек складывается, повтор того же чека нет', async () => {
  const b = setup();
  await b.say(FULL);
  await b.send(yes);
  assert.match(textOf((await b.photo({ amount: 2000, transactionId: 'A' }, 'a'))[0]), /Доплатите/);
  assert.match(textOf((await b.photo({ amount: 2000, transactionId: 'A' }, 'a2'))[0]), /Доплатите/);
  const out = await b.photo({ amount: TOTAL - 2000, transactionId: 'B' }, 'b');
  assert.deepEqual(kinds(out), ['text', 'owner']);
  assert.equal(out[1].kind === 'owner' && out[1].media?.length, 2);
});

test('чек от другого заказа, старая дата и незавершённый платёж видны владельцу', async () => {
  const b = setup();
  await b.say(FULL);
  await b.send(yes);
  await b.photo({ amount: TOTAL, transactionId: 'X' }, 'x');
  const other = '996700222333';
  await b.say(FULL, other);
  await b.send(yes, other);
  const out = await b.photo({ amount: TOTAL, transactionId: 'X', date: '2026-12-20', status: 'pending' }, 'x2', other);
  assert.match(textOf(out[1]), /уже присылали к заказу/);
  assert.match(textOf(out[1]), /20\.12\.2026/);
  assert.match(textOf(out[1]), /не видно, что платёж завершён/);
});

test('клиент с сайта: чек до подтверждения и прежний номер заявки', async () => {
  const b = setup();
  b.next.e = { ...FULL, address: null };
  await b.send({ text: 'Заявка DH-12345\nОливье' });
  assert.match(textOf((await b.photo({ amount: TOTAL }, 's'))[0]), /Чек получил/);
  await b.say({ address: 'ул. Киевская, 95' });
  const out = await b.send(yes);
  assert.deepEqual(kinds(out), ['order', 'text', 'owner']);
  assert.equal(b.session().code, 'DH-12345');
  // Следующий заказ получает свой номер.
  await ownerDecision(b.deps, PHONE, 'DH-12345', true);
  await b.say(FULL);
  await b.send(yes);
  assert.match(b.session().code!, /^WA-\d{6}$/);
});

test('деньги не пришли: клиента просят прислать чек ещё раз', async () => {
  const b = setup();
  await b.say(FULL);
  await b.send(yes);
  await b.photo({ amount: TOTAL }, 'r');
  await ownerDecision(b.deps, PHONE, b.session().code!, false);
  assert.equal(b.session().stage, 'awaiting_receipt');
  assert.equal(b.session().receipts.length, 0);
});

test('когда отвечает владелец, бот молчит, но чек принимает', async () => {
  const b = setup();
  await b.say(FULL);
  await b.send(yes);
  await pauseForOwner(b.deps, PHONE);
  assert.equal((await b.say({ intent: 'question', answer: 'ответ' })).length, 0);
  assert.equal((await b.photo({ isReceipt: false }, 'cat')).length, 0);
  assert.deepEqual(kinds(await b.photo({ amount: TOTAL }, 'r')), ['text', 'owner']);
});

test('изменение после чека и сбой нейросети уходят человеку', async () => {
  const b = setup();
  await b.say(FULL);
  await b.send(yes);
  await b.photo({ amount: TOTAL }, 'r');
  assert.match(textOf((await b.say({ date: '2026-12-30' }))[1]), /изменить или отменить/);
  const c = setup();
  c.next.e = new Error('down');
  assert.deepEqual(kinds(await c.send({})), ['text', 'owner']);
});

test('заказ не записался в таблицу: клиент получает QR, владелец узнаёт', async () => {
  const b = setup();
  await b.say(FULL);
  b.next.failRun = 'order';
  const out = await b.send(yes);
  assert.deepEqual(kinds(out), ['qr', 'owner']);
  assert.match(textOf(out[1]), /не записался/);
});

test('кыргызский и правка заказа после QR', async () => {
  const b = setup();
  assert.match(textOf((await b.say({ ...FULL, lang: 'ky' }))[0]), /Буюртманы текшериңиз/);
  await b.send(yes);
  const [again] = await b.say({ lang: 'ky', time: '17:00' });
  assert.equal(again.kind, 'buttons');
  const code = b.session().code;
  await b.send(yes);
  assert.equal(b.session().code, code);
});

test('разбор вебхука: сообщения, статусы и ответы владельца', () => {
  const wrap = (value: object) => ({ entry: [{ changes: [{ value }] }] });
  const { messages } = parseWebhook(
    wrap({
      contacts: [{ wa_id: PHONE, profile: { name: 'Айгуль' } }],
      messages: [
        { id: '1', from: PHONE, type: 'text', text: { body: 'Салам' } },
        { id: '2', from: PHONE, type: 'image', image: { id: 'i', mime_type: 'image/jpeg' } },
        { id: '3', from: PHONE, type: 'interactive', interactive: { button_reply: { id: 'yes', title: 'Да' } } },
        { id: '4', from: PHONE, type: 'reaction', reaction: {} },
      ],
    }),
  );
  assert.deepEqual(messages.map((m) => [m.kind, m.profileName]), [['text', 'Айгуль'], ['image', 'Айгуль'], ['button', 'Айгуль']]);
  assert.deepEqual(parseWebhook(wrap({ message_echoes: [{ to: PHONE }] })).ownerRepliedTo, [PHONE]);
  assert.deepEqual(parseWebhook(wrap({ statuses: [{}] })), { messages: [], ownerRepliedTo: [] });
  assert.deepEqual(parseWebhook(null), { messages: [], ownerRepliedTo: [] });
});
