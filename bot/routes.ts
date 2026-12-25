import { createHash, timingSafeEqual } from 'node:crypto';
import type { Express, Request } from 'express';
import { waitUntil } from '@vercel/functions';
import { handleIncoming, ownerDecision, pauseForOwner, type Deps, type Effect, type Incoming } from './engine.js';
import { readReceipt, understand } from './llm.js';
import * as store from './store.js';
import { notifyOwner, telegram } from './telegram.js';
import * as wa from './whatsapp.js';

const SITE_URL = 'https://daam-house.vercel.app';
const QR_IMAGE = `${SITE_URL}/assets/daam/qr-demir-bank.png`;

const webhookKey = () => process.env.BOT_WEBHOOK_KEY?.trim() ?? '';

// Telegram и заголовки HTTP принимают не все символы, поэтому наружу уходит хеш ключа, а не сам ключ.
const hookSecret = () => createHash('sha256').update(webhookKey()).digest('hex');

/** Без ключа в настройках бот закрыт для всех. */
function matches(given: unknown, secret: string): boolean {
  const expected = Buffer.from(secret);
  const actual = Buffer.from(typeof given === 'string' ? given : '');
  return Buffer.byteLength(webhookKey()) >= 16 && expected.length === actual.length && timingSafeEqual(expected, actual);
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function run(phone: string, e: Effect): Promise<void> {
  if (e.kind === 'text') return wa.sendText(phone, e.text);
  if (e.kind === 'buttons') return wa.sendButtons(phone, e.text, e.buttons);
  if (e.kind === 'qr') return wa.sendImage(phone, QR_IMAGE, e.caption);
  if (e.kind === 'order') return store.saveOrder(e.order);
  if (e.kind === 'orderStatus') return store.setOrderStatus(e.code, e.phone, e.status, e.payment);

  const chat = await store.ownerChat();
  if (!chat) throw new Error('owner Telegram chat is not linked');
  const files: { data: Buffer; mime: string }[] = [];
  let text = e.text;
  for (const m of e.media ?? []) {
    try {
      files.push({ data: await wa.download(m.id), mime: m.mime });
    } catch (err) {
      console.error('[bot] media for owner failed', err);
      text += '\n\n📎 Фото не загрузилось, откройте его в WhatsApp.';
    }
  }
  await notifyOwner(chat, phone, text, files, e.review);
}

export function registerBot(app: Express, knowledge: string) {
  const deps: Deps = {
    now: () => new Date(),
    siteUrl: SITE_URL,
    claimEvent: store.claimEvent,
    releaseEvent: store.releaseEvent,
    loadSession: store.loadSession,
    saveSession: store.saveSession,
    claimReceipt: store.claimReceipt,
    understand: (s, m, audio) => understand(s, m, audio, knowledge, new Date()),
    readReceipt: (data, mime) => readReceipt(data, mime, new Date()),
    download: wa.download,
    run,
  };

  // 360dialog ждёт ответ не дольше 5 секунд, поэтому отвечаем сразу, а разбираем сообщение после.
  const process1 = async (m: Incoming) => {
    try {
      await handleIncoming(deps, m).catch(() => handleIncoming(deps, m));
    } catch (err) {
      console.error('[bot] message failed', err);
      await run(m.from, {
        kind: 'owner',
        text: `⚠️ Бот не обработал сообщение, ответьте сами.\n📞 https://wa.me/${m.from}\n\n«${m.text.slice(0, 500)}»`,
      }).catch((e) => console.error('[bot] owner alert failed', e));
    }
  };

  app.post('/api/whatsapp', (req, res) => {
    if (!matches(req.headers.authorization?.replace(/^Bearer /, ''), hookSecret())) {
      res.sendStatus(401);
      return;
    }
    const { messages, ownerRepliedTo } = wa.parseWebhook(req.body);
    waitUntil(
      (async () => {
        await Promise.all(
          ownerRepliedTo.map((p) => pauseForOwner(deps, p).catch((err) => console.error('[bot] pause failed', err))),
        );
        // По очереди, чтобы ответы шли в том же порядке, что и сообщения.
        for (const m of messages) await process1(m);
      })(),
    );
    res.sendStatus(200);
  });

  app.post('/api/telegram', async (req, res) => {
    if (!matches(req.headers['x-telegram-bot-api-secret-token'], hookSecret())) {
      res.sendStatus(401);
      return;
    }
    try {
      await onTelegram(deps, req);
    } catch (err) {
      console.error('[bot] telegram update failed', err);
    }
    res.sendStatus(200);
  });

  // Открывается один раз после настройки ключей: подключает оба вебхука и показывает, чего не хватает.
  app.get('/api/bot-setup', async (req, res) => {
    if (!matches(req.query.key, webhookKey())) {
      res.sendStatus(401);
      return;
    }
    const lines: string[] = [];
    const step = async (name: string, fn: () => Promise<string | void>) => {
      try {
        lines.push(`✅ ${name}${(await fn()) ?? ''}`);
      } catch (err) {
        lines.push(`❌ ${name}: ${err instanceof Error ? err.message : 'ошибка'}`);
      }
    };
    const secret = hookSecret();
    let ownerLink = '';
    await step('База заказов', async () => {
      await store.ownerChat();
    });
    await step('Нейросеть', async () => {
      if (!process.env.GEMINI_API_KEY?.trim()) throw new Error('нет GEMINI_API_KEY');
    });
    await step('WhatsApp', () => wa.setWebhook(`${SITE_URL}/api/whatsapp`, secret));
    await step('Telegram', async () => {
      await telegram('setWebhook', {
        url: `${SITE_URL}/api/telegram`,
        secret_token: secret,
        allowed_updates: ['message', 'callback_query'],
      });
      const me = await telegram('getMe', {});
      if (await store.ownerChat()) return ': чат для заявок подключён';
      ownerLink = `https://t.me/${me.username}?start=${secret}`;
      return ': осталось подключить чат для заявок';
    });
    const button = ownerLink
      ? `<p><a href="${escapeHtml(ownerLink)}" target="_blank" rel="noreferrer">Открыть Telegram и нажать «Старт»</a></p>`
      : '';
    res
      .set('Cache-Control', 'no-store')
      .type('html')
      .send(
        `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Бот DAAM HOUSE</title><body style="font:18px/1.6 sans-serif;margin:24px;background:#fff;color:#111">${lines.map((l) => `<div>${escapeHtml(l)}</div>`).join('')}${button}</body></html>`,
      );
  });
}

async function onTelegram(deps: Deps, req: Request): Promise<void> {
  const update = req.body as Record<string, any>;
  const message = update.message;
  if (typeof message?.text === 'string' && message.chat?.type === 'private') {
    const [cmd, key] = message.text.trim().split(/\s+/);
    if (cmd !== '/start' || !matches(key, hookSecret())) return;
    await store.setOwnerChat(String(message.chat.id));
    await telegram('sendMessage', { chat_id: message.chat.id, text: 'Готово! Заявки DAAM HOUSE будут приходить сюда.' });
    return;
  }

  const cb = update.callback_query;
  if (!cb?.data || !cb.message) return;
  const chatId = String(cb.message.chat.id);
  if (chatId !== (await store.ownerChat())) return;
  const m = /^(paid|nopay):(\d+):([\w-]+)$/.exec(String(cb.data));
  if (!m) return;
  const paid = m[1] === 'paid';
  let note: string;
  try {
    note = (await ownerDecision(deps, m[2], m[3], paid))
      ? paid
        ? '✅ Оплата подтверждена, клиенту написали.'
        : '❌ Клиента попросили проверить платёж и прислать чек ещё раз.'
      : 'Эта заявка уже обработана.';
  } catch (err) {
    console.error('[bot] owner decision failed', err);
    await telegram('answerCallbackQuery', { callback_query_id: cb.id, text: 'Не получилось, нажмите ещё раз.', show_alert: true });
    return;
  }
  await telegram('answerCallbackQuery', { callback_query_id: cb.id }).catch(() => undefined);
  await telegram('editMessageText', {
    chat_id: chatId,
    message_id: cb.message.message_id,
    text: `${cb.message.text ?? ''}\n\n${note}`.slice(0, 4096),
    link_preview_options: { is_disabled: true },
  });
}
