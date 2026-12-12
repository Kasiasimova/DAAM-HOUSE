import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { ALL_DISHES } from './src/data/menu.js';

type BotId = 'menu' | 'banquet' | 'order';
type Lang = 'ru' | 'ky';

interface IncomingMessage {
  role: 'user' | 'model';
  text: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const IS_PROD = process.env.NODE_ENV === 'production';
const PORT = IS_PROD ? Number(process.env.PORT) || 3000 : 3000;

const DAAM_HOUSE_KNOWLEDGE = `
Бренд: DAAM HOUSE — онлайн-кухня формата «Весь стол под ключ» («Бүт дасторкон даяр») в городе Бишкек, Кыргызстан.
Контакты:
- Город: Бишкек
- Телефон и WhatsApp Business: +996 776 633 233 (https://wa.me/996776633233)
- Instagram: @daam.housekg
- График приёма заказов: с 09:00 до 20:00. Все заказы — минимум за 1 сутки, лучше за 2 дня; клиент выбирает дату и время (09:00–20:00) в корзине на сайте.
- Оплата: после того как менеджер согласует с клиентом состав, количество и итоговую сумму, клиент оплачивает по QR-коду Demir Bank (QR есть на сайте в разделе контактов). Онлайн-оплаты картой на сайте нет.

Упаковка и подача (главное преимущество):
- Заказы отправляются в чистых прозрачных контейнерах с фирменной маркировкой DAAM HOUSE.
- Свежие нарезанные ингредиенты аккуратно разложены по секциям отдельно, чтобы овощи и зелень не размокали в дороге.
- Соусы и масло упакованы отдельно в герметичных соусниках, а соль и специи — в маленьких отдельных пакетиках.
- Клиентам остаётся только соединить ингредиенты, добавить соус и специи по вкусу, перемешать и подать гостям.

Меню салатов (фасовки 1 кг и 0,5 кг):
1. Салат «Доллар» — 1 450 сом / 1 кг, 750 сом / 0,5 кг (отварное мясо, свежие огурцы, помидоры, болгарский перец, зелень, чеснок, лук, соевый соус, кунжут). Без майонеза.
2. Салат «Фунчоза» — 1 450 сом / 1 кг, 750 сом / 0,5 кг (мясо, фунчоза, брокколи, болгарский перец, свежие огурцы, морковь, чеснок). Без майонеза.
3. Салат «Винегрет» — 1 450 сом / 1 кг, 750 сом / 0,5 кг (картофель, морковь, свёкла, солёные огурцы, зелёный горошек, лук, укроп, масляная заправка). Без майонеза.
4. «Хрустящие баклажаны» — 1 450 сом / 1 кг, 750 сом / 0,5 кг (баклажаны, руккола, черри, крем-сыр, кисло-сладкий соус, кунжут, зелень). Без майонеза.
5. Салат «Греческий» — 1 450 сом / 1 кг, 750 сом / 0,5 кг (томаты, огурцы, болгарский перец, листья салата, сыр фета, оливки, маслины, соус «Греческий»). Без майонеза.
6. Салат «Охотничий» — 1 450 сом / 1 кг, 750 сом / 0,5 кг (копчёная колбаса, черри, яйцо, сыр, листья салата, зелень).
7. «Селёдка под шубой» — 1 450 сом / 1 кг, 750 сом / 0,5 кг (сельдь, свёкла, картофель, морковь, лук, майонез, желе из гранатового сока).
8. Салат «Шампиньоны» — 1 450 сом / 1 кг, 750 сом / 0,5 кг (маринованные шампиньоны, огурцы, болгарский перец, листья салата, красный лук). Без майонеза.
9. Салат «Цезарь» с курицей — 1 450 сом / 1 кг, 750 сом / 0,5 кг (айсберг, куриная грудка, черри, тёртый сыр, яйцо, гренки, соус «Цезарь» отдельно).
10. Салат «Оливье» — 1 450 сом / 1 кг, 750 сом / 0,5 кг (картофель, морковь, яйцо, горошек, солёные огурцы, колбаса, майонез).
11. Салат «Апельсинка» — 1 450 сом / 1 кг, 750 сом / 0,5 кг (руккола, свёкла, апельсин, сыр фета, кунжут, соус на масле). Без майонеза.
12. Салат «Руккола с моцареллой» — 1 450 сом / 1 кг, 750 сом / 0,5 кг (руккола, черри, моцарелла, оливковое масло, гранатовый соус). Без майонеза.
13. Салат «Шпинат с тунцом» — 1 450 сом / 1 кг, 750 сом / 0,5 кг (шпинат, тунец, яйцо, кукуруза, помидоры, сыр фета, семена тыквы, оливковый соус). Без майонеза.
14. Салат «Милые крошки» — 1 450 сом / 1 кг, 750 сом / 0,5 кг (перепелиные яйца, черри, моцарелла шариками, руккола, кедровые орехи, маслины, оливковое масло, лимонный сок). Без майонеза.

Закуски, рулеты и торты-салаты (только по 1 кг, фасовки 0,5 кг нет):
- Кабачковые рулетики (1 кг = 30 шт) — 1 500 сом / 1 кг.
- Закуска «Мандаринка» (курица, яйцо, сыр, морковь, майонез; 1 кг = 30 шт) — 1 500 сом / 1 кг.
- Рулеты «Апельсин» — 1 500 сом / 1 кг.
- Цветные рулеты (шпинат, творожный сыр, сёмга, сельдь) — 1 500 сом / 1 кг.
- Торт «Под шубой» — 1 500 сом / 1 кг.
- Торт-салат «Нежность» (курица, яйцо, огурец, сыр) — 1 500 сом / 1 кг.

Горячее: запечённая куриная голень — 1 500 сом / 1 кг (1 кг = 12 шт); запечённые куриные крылышки — 1 000 сом / 1 кг.

Выпечка (готовится под заказ): обычный боорсок — 300 сом / 1 кг; боорсок с тыквой — 350 сом / 1 кг; слоёная самса — мясная 100 сом, куриная 80 сом, сырная 100 сом, с тыквой 80 сом (за 1 шт); каттама — 180 сом за 1 шт; мини-самсы (1 кг = 35–40 шт) — 1 500 сом / 1 кг.

Сеты:
- Сырный сет (моцарелла, пармезан, гауда, дорблю, фета, чечил, мёд, грецкие орехи, виноград, оливки, крекеры или хлебные палочки) — S 1 500 сом, M 2 500 сом, L 4 500 сом.
- Фрукты на новогодний стол (мандарины, апельсины, яблоки, груши, виноград, киви, бананы, ананас, грейпфрут, лимон; целиком в корзине) — S (по 0,5 кг каждого) 1 500 сом, M (по 1 кг) 2 500 сом, L (по 3 кг) 10 000 сом.

Замороженные фруктовые чаи (под заказ, 50 сом за 1 шт): малиновый, облепиховый, смородиновый, лимонный с имбирём, яблочный, облепиха-апельсин, клюквенный. Компот из сухофруктов — 150 сом за 1 л.

Праздничные наборы «Весь стол под ключ» (предзаказ за 24–48 часов, стоимость рассчитывается по составу):
- Набор № 1 «Семейный» — на 3–5 человек (2 салата на выбор, закуски и горячее).
- Набор № 2 «Праздничный» — на 8–10 человек (ассорти салатов, мясные и сырные закуски, горячее).
- Набор № 3 «Большой стол» — на 15–20 человек (полноценный праздничный стол под ключ для торжеств и офиса).
`;

function getBotPersona(botId: BotId, lang: Lang, cartSummary: string): string {
  const languageRule =
    lang === 'ky'
      ? 'Отвечай на грамотном, вежливом и естественном кыргызском языке (если клиент пишет по-русски — ответь на русском).'
      : 'Отвечай на грамотном, вежливом и лаконичном русском языке (если клиент пишет на кыргызском — ответь на кыргызском).';

  const roleFocus: Record<BotId, string> = {
    menu: 'Твоя специализация — Консультант по меню DAAM HOUSE. Помогай выбирать салаты по 1 кг, 0,5 кг, а также закуски, горячее, выпечку и фруктовые чаи; подсказывай состав, варианты без майонеза и точные подтверждённые цены в сомах.',
    banquet:
      'Твоя специализация — Подбор праздничного стола «Весь стол под ключ». Помогай рассчитать подходящий набор (на 3–5, 8–10 или 15–20 гостей), сочетать салаты и закуски, напоминай о предзаказе за 24–48 часов.',
    order:
      'Твоя специализация — Помощник по заказу, упаковке и доставке. Подробно и просто объясняй, как продукты приезжают в прозрачных контейнерах с отдельными соусниками и пакетиками соли/специй, как оформить заявку на сайте или через WhatsApp +996 776 633 233 в часы работы с 09:00 до 20:00.',
  };

  const cartNote = cartSummary
    ? `\nТекущая корзина клиента на сайте:\n${cartSummary}\nУчитывай её, если клиент спрашивает про свой заказ.`
    : '';

  return [
    roleFocus[botId],
    languageRule,
    'Строгие правила:',
    '1. Используй ТОЛЬКО факты ниже. Никогда не выдумывай цены (на позиции без указанной цены честно говори «цена уточняется при заказе»), тарифы доставки, акции или адреса.',
    '2. Пиши чистым текстом без markdown-разметки (не используй символы **, ## или * для списков; для списков используй знак •).',
    '3. Отвечай коротко и по делу (обычно 2–5 предложений или компактный список).',
    '4. При готовности клиента оформить заказ предлагай перенести диалог в форму заявки на сайте или написать в WhatsApp +996 776 633 233.',
    DAAM_HOUSE_KNOWLEDGE,
    cartNote,
  ].join('\n');
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractErrorStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const code = Number((err as { status?: number }).status);
    if (Number.isFinite(code) && code >= 400 && code < 600) return code;
  }
  return 500;
}

function isTransientStatus(status: number): boolean {
  return status === 408 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeContents(
  messages: IncomingMessage[],
): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  const normalized: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];

  for (const msg of messages) {
    // Conversation must start with a user turn
    if (normalized.length === 0 && msg.role !== 'user') continue;

    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === msg.role) {
      prev.parts[0].text = `${prev.parts[0].text}\n${msg.text}`;
    } else {
      normalized.push({ role: msg.role, parts: [{ text: msg.text }] });
    }
  }

  return normalized;
}

async function generateChatReplyWithRetry(
  ai: GoogleGenAI,
  contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>,
  systemInstruction: string,
): Promise<string> {
  const attempts: Array<{
    model: string;
    useLowThinking: boolean;
    delayMs: number;
    timeoutMs: number;
  }> = [
    { model: 'gemini-3.5-flash-lite', useLowThinking: false, delayMs: 0, timeoutMs: 8000 },
    { model: 'gemini-3.1-flash-lite', useLowThinking: false, delayMs: 200, timeoutMs: 8000 },
    { model: 'gemini-3.6-flash', useLowThinking: false, delayMs: 400, timeoutMs: 10000 },
  ];

  let lastError: unknown = null;

  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents,
        config: attempt.useLowThinking
          ? {
              systemInstruction,
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              abortSignal: AbortSignal.timeout(attempt.timeoutMs),
            }
          : {
              systemInstruction,
              abortSignal: AbortSignal.timeout(attempt.timeoutMs),
            },
      });
      const reply = (response.text ?? '').trim();
      if (reply) return reply;
      lastError = new Error('Empty model response');
    } catch (err: unknown) {
      lastError = err;
      const isTimeout =
        err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      const status = isTimeout ? 504 : extractErrorStatus(err);
      // 404 — модель недоступна для этого ключа: пробуем следующую модель.
      if (!isTransientStatus(status) && status !== 404) {
        throw err;
      }
      console.warn(
        `[/api/chat] Transient ${status} on ${attempt.model}, trying next attempt...`,
      );
    }
  }

  throw lastError ?? new Error('Failed to generate reply');
}

export const app = express();
app.use(express.json({ limit: '64kb' }));
{

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, chatConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()) });
  });

  app.post('/api/chat', async (req, res) => {
    const body = req.body as {
      botId?: unknown;
      lang?: unknown;
      messages?: unknown;
      cartSummary?: unknown;
    };

    const botId: BotId =
      body.botId === 'banquet' || body.botId === 'order' ? body.botId : 'menu';
    const lang: Lang = body.lang === 'ky' ? 'ky' : 'ru';
    const cartSummary =
      typeof body.cartSummary === 'string' ? body.cartSummary.slice(0, 1000) : '';

    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({
        error:
          lang === 'ky'
            ? 'Билдирүү бош болбошу керек.'
            : 'Сообщение не может быть пустым.',
      });
      return;
    }

    const sanitizedMessages: IncomingMessage[] = body.messages
      .slice(-12)
      .filter(
        (m): m is IncomingMessage =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as IncomingMessage).role === 'user' || (m as IncomingMessage).role === 'model') &&
          typeof (m as IncomingMessage).text === 'string' &&
          (m as IncomingMessage).text.trim().length > 0,
      )
      .map((m) => ({
        role: m.role,
        text: m.text.trim().slice(0, 600),
      }));

    const contents = normalizeContents(sanitizedMessages);

    if (contents.length === 0) {
      res.status(400).json({
        error:
          lang === 'ky'
            ? 'Сурооңузду жазыңыз.'
            : 'Пожалуйста, введите текст сообщения.',
      });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          lang === 'ky'
            ? 'Чат-бот убактылуу жеткиликсиз (API-ачкыч орнотулган эмес). WhatsApp аркылуу жазыңыз: +996 776 633 233.'
            : 'Чат-бот временно не подключён (проверьте GEMINI_API_KEY в Settings > Secrets). Вы можете сразу написать в WhatsApp: +996 776 633 233.',
      });
      return;
    }

    try {
      const reply = await generateChatReplyWithRetry(
        ai,
        contents,
        getBotPersona(botId, lang, cartSummary),
      );

      res.json({ reply });
    } catch (err: unknown) {
      const safeStatus = extractErrorStatus(err);
      console.error('[/api/chat] Gemini error:', err);

      if (safeStatus === 400 || safeStatus === 403) {
        res.status(safeStatus).json({
          error:
            lang === 'ky'
              ? 'API-ачкычты текшериңиз (Settings > Secrets). Азырынча WhatsApp’ка жазсаңыз болот: +996 776 633 233.'
              : 'Проверьте API-ключ в разделе Settings > Secrets. Вы также можете сразу написать нам в WhatsApp: +996 776 633 233.',
        });
        return;
      }

      if (safeStatus === 429) {
        res.status(429).json({
          error:
            lang === 'ky'
              ? 'Суроо-талаптардын чеги ашты. Бир аздан кийин кайра аракет кылыңыз же WhatsApp’ка жазыңыз.'
              : 'Превышен лимит запросов. Попробуйте чуть позже или напишите нам в WhatsApp.',
        });
        return;
      }

      res.status(safeStatus).json({
        error:
          lang === 'ky'
            ? 'Сервер убактылуу бош эмес. Кайра аракет кылыңыз же WhatsApp’ка жазыңыз: +996 776 633 233.'
            : 'Сервис временно перегружен. Нажмите «Повторить» или напишите нам в WhatsApp: +996 776 633 233.',
      });
    }
  });


// ── Заказы с сайта → Supabase (CRM) ──
// Пишем через REST API Supabase с ключом service_role, который хранится только на сервере.
// Если ключи не заданы, заказ всё равно оформляется на сайте, просто не попадает в базу.
app.post('/api/orders', async (req, res) => {
  const b = (req.body ?? {}) as Record<string, unknown>;
  const str = (v: unknown, max = 2000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const name = str(b.name, 200);
  const phone = str(b.phone, 50);
  const orderCode = str(b.orderCode, 50);
  if (!name || !phone || !orderCode) {
    res.status(400).json({ saved: false, notified: false, reason: 'missing_fields' });
    return;
  }

  // Цены берём из меню на сервере, а не из браузера клиента.
  const items = Array.isArray(b.items)
    ? (b.items as Record<string, unknown>[]).slice(0, 100).map((i) => {
        const dish = ALL_DISHES.find((d) => d.id === i.id);
        const format = dish?.formats.find((f) => f.label === i.formatLabel);
        const qty = Math.floor(Number(i.quantity));
        return {
          id: str(i.id, 100),
          name: dish ? dish.name.ru : str(i.name, 200),
          format: str(i.formatLabel, 100),
          unit_price: format ? format.price : null,
          quantity: Number.isFinite(qty) && qty > 0 && qty < 1000 ? qty : 1,
        };
      })
    : [];
  const total = items.reduce((s, i) => s + (i.unit_price ?? 0) * i.quantity, 0);
  const hasUnpriced = items.some((i) => i.unit_price === null);
  const method = b.method === 'pickup' ? 'pickup' : 'delivery';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(str(b.date, 10)) ? str(b.date, 10) : null;
  const time = str(b.time, 20);
  const address = method === 'delivery' ? str(b.address, 500) : '';
  const comment = str(b.comment, 2000);
  const message = str(b.message, 5000);
  const lang = b.lang === 'ky' ? 'ky' : 'ru';

  // 1) Уведомление владельцу в WhatsApp (через CallMeBot) — не зависит от базы.
  const notify = async (): Promise<boolean> => {
    const notifyPhone = process.env.WHATSAPP_NOTIFY_PHONE?.replace(/\D/g, '');
    const apiKey = process.env.CALLMEBOT_APIKEY?.trim();
    if (!notifyPhone || !apiKey) return false;
    let waDigits = phone.replace(/\D/g, '');
    if (waDigits.length === 10 && waDigits.startsWith('0')) waDigits = `996${waDigits.slice(1)}`;
    else if (waDigits.length === 9) waDigits = `996${waDigits}`;
    const lines = [
      `🆕 Новая заявка ${orderCode}`,
      `👤 ${name}`,
      `📞 ${phone} — wa.me/${waDigits}`,
      '',
      ...items.map(
        (i) =>
          `• ${i.name}${i.format ? ` (${i.format})` : ''} × ${i.quantity}${i.unit_price !== null ? ` — ${i.unit_price * i.quantity} сом` : ' — цена по запросу'}`,
      ),
      '',
      total ? `💰 Сумма: ${total} сом${hasUnpriced ? ' + позиции по запросу' : ''}` : '💰 Сумма: уточнить',
      `${method === 'pickup' ? '🏠 Самовывоз' : '🚗 Доставка'}${date ? `, ${date.split('-').reverse().join('.')}` : ''}${time ? ` ${time}` : ''}`,
      address ? `📍 ${address}` : '',
      comment ? `💬 ${comment}` : '',
      '',
      `Оплата: проверьте поступление с комментарием ${orderCode}`,
    ].filter((l, idx, arr) => l !== '' || (idx > 0 && arr[idx - 1] !== ''));
    try {
      const q = new URLSearchParams({ phone: notifyPhone, apikey: apiKey, text: lines.join('\n').slice(0, 3000) });
      const r = await fetch(`https://api.callmebot.com/whatsapp.php?${q.toString()}`);
      if (!r.ok) console.error('WhatsApp notify failed', r.status, await r.text());
      return r.ok;
    } catch (err) {
      console.error('WhatsApp notify request failed', err);
      return false;
    }
  };

  // 2) Запись в Supabase для CRM.
  const save = async (): Promise<boolean> => {
    const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)?.trim().replace(/\/$/, '');
    const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)?.trim();
    if (!url || !key) return false;
    const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
    try {
      const clientRes = await fetch(`${url}/rest/v1/clients?on_conflict=phone`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({ name, phone }),
      });
      const clientRows = clientRes.ok ? ((await clientRes.json()) as { id: string }[]) : [];
      const orderRes = await fetch(`${url}/rest/v1/orders`, {
        method: 'POST',
        headers: { ...headers, Prefer: 'return=minimal' },
        body: JSON.stringify({
          order_code: orderCode,
          client_id: clientRows[0]?.id ?? null,
          client_name: name,
          client_phone: phone,
          items,
          total,
          has_unpriced: hasUnpriced,
          pickup_date: date,
          pickup_time: time || null,
          method,
          address: address || null,
          comment: comment || null,
          message: message || null,
          lang,
        }),
      });
      if (!orderRes.ok) console.error('Supabase order insert failed', orderRes.status, await orderRes.text());
      return orderRes.ok;
    } catch (err) {
      console.error('Supabase request failed', err);
      return false;
    }
  };

  const [notified, saved] = await Promise.all([notify(), save()]);
  res.json({ saved, notified });
});

// ── Оплата картой: Stripe Checkout, только тестовый режим (sandbox) ──
// Цены берутся из меню на сервере, а не из браузера клиента.
app.post('/api/checkout', async (req, res) => {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  const body = req.body as { items?: unknown; lang?: unknown };
  const lang: Lang = body.lang === 'ky' ? 'ky' : 'ru';
  const fail = (status: number, ru: string, ky: string) =>
    res.status(status).json({ error: lang === 'ky' ? ky : ru });

  if (!secretKey) {
    fail(503, 'Оплата картой пока не подключена. Оформите заказ через форму или WhatsApp.', 'Карта менен төлөө азырынча туташа элек. Буюртманы форма же WhatsApp аркылуу жөнөтүңүз.');
    return;
  }
  if (!secretKey.startsWith('sk_test_')) {
    fail(503, 'Оплата настроена только в тестовом режиме.', 'Төлөм тест режиминде гана орнотулган.');
    return;
  }
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
    fail(400, 'Корзина пуста.', 'Себет бош.');
    return;
  }

  const params = new URLSearchParams();
  let index = 0;
  for (const raw of body.items as Array<Record<string, unknown>>) {
    const dish = ALL_DISHES.find((d) => d.id === raw?.id);
    const format = dish?.formats.find((f) => f.label === raw?.formatLabel);
    const quantity = Math.floor(Number(raw?.quantity));
    if (!dish || !format || !Number.isFinite(quantity) || quantity < 1 || quantity > 99) {
      fail(400, 'В корзине есть позиция, которой нет в меню. Обновите страницу.', 'Себетте менюда жок позиция бар. Баракчаны жаңылаңыз.');
      return;
    }
    if (format.price === null) {
      fail(400, 'Онлайн можно оплатить только блюда с указанной ценой. Остальное оформите через заявку.', 'Онлайн баасы көрсөтүлгөн тамактарды гана төлөөгө болот.');
      return;
    }
    const p = `line_items[${index}]`;
    params.append(`${p}[quantity]`, String(quantity));
    params.append(`${p}[price_data][currency]`, 'kgs');
    params.append(`${p}[price_data][unit_amount]`, String(format.price * 100));
    params.append(`${p}[price_data][product_data][name]`, `${dish.name[lang]} · ${format.labelKy && lang === 'ky' ? format.labelKy : format.label}`);
    index += 1;
  }

  const origin =
    (typeof req.headers.origin === 'string' && /^https?:\/\//.test(req.headers.origin) && req.headers.origin) ||
    `https://${req.headers.host}`;
  params.append('mode', 'payment');
  params.append('locale', 'ru');
  params.append('success_url', `${origin}/?payment=success&session_id={CHECKOUT_SESSION_ID}`);
  params.append('cancel_url', `${origin}/?payment=cancel`);
  params.append('phone_number_collection[enabled]', 'true');

  try {
    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params,
    });
    const data = (await stripeRes.json()) as { url?: string; error?: { message?: string } };
    if (!stripeRes.ok || !data.url) {
      console.error('[/api/checkout] Stripe error:', data.error?.message);
      fail(502, 'Не удалось открыть оплату. Попробуйте ещё раз или напишите в WhatsApp.', 'Төлөмдү ачуу мүмкүн болбоду. Кайра аракет кылыңыз же WhatsApp’ка жазыңыз.');
      return;
    }
    res.json({ url: data.url });
  } catch (err) {
    console.error('[/api/checkout] error:', err);
    fail(502, 'Не удалось открыть оплату. Попробуйте ещё раз или напишите в WhatsApp.', 'Төлөмдү ачуу мүмкүн болбоду. Кайра аракет кылыңыз же WhatsApp’ка жазыңыз.');
  }
});

// ── Письмо после оплаты (Resend) ──
// Браузер после возврата с оплаты присылает session_id; сервер сам проверяет
// в Stripe, что сессия оплачена, и отправляет письмо один раз (метка в metadata).
const escapeHtml = (v: string) =>
  v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

async function sendResendEmail(to: string, subject: string, html: string, from: string) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY?.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });
  if (!res.ok) console.error('[resend] error:', res.status, await res.text());
  return res.ok;
}

app.post('/api/payment-confirm', async (req, res) => {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const notifyTo = process.env.ORDER_NOTIFY_EMAIL?.trim();
  const sessionId = (req.body as { sessionId?: unknown })?.sessionId;

  if (typeof sessionId !== 'string' || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) {
    res.status(400).json({ ok: false });
    return;
  }
  if (!secretKey || !resendKey || !notifyTo) {
    res.status(503).json({ ok: false, reason: 'not_configured' });
    return;
  }

  try {
    const stripeHeaders = { Authorization: `Bearer ${secretKey}` };
    const sRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${sessionId}?expand[]=line_items`,
      { headers: stripeHeaders },
    );
    const session = (await sRes.json()) as {
      payment_status?: string;
      amount_total?: number;
      currency?: string;
      metadata?: Record<string, string>;
      customer_details?: { email?: string; phone?: string; name?: string };
      line_items?: { data?: Array<{ description?: string; quantity?: number; amount_total?: number }> };
    };
    if (!sRes.ok || session.payment_status !== 'paid') {
      res.status(409).json({ ok: false, reason: 'not_paid' });
      return;
    }
    if (session.metadata?.notified === '1') {
      res.json({ ok: true, already: true });
      return;
    }

    // Сначала ставим метку, чтобы повторная загрузка страницы не отправила письмо ещё раз.
    await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, {
      method: 'POST',
      headers: { ...stripeHeaders, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ 'metadata[notified]': '1' }),
    });

    const som = (n: number) => `${(n / 100).toLocaleString('ru-RU')} сом`;
    const rows = (session.line_items?.data ?? [])
      .map(
        (li) =>
          `<tr><td style="padding:4px 12px 4px 0">${escapeHtml(li.description ?? '')}</td><td style="padding:4px 12px 4px 0">× ${li.quantity ?? 1}</td><td style="padding:4px 0;text-align:right">${som(li.amount_total ?? 0)}</td></tr>`,
      )
      .join('');
    const c = session.customer_details ?? {};
    const isTest = sessionId.startsWith('cs_test_');
    const html = `
      <div style="font-family:Arial,sans-serif;color:#123C2D">
        <h2 style="margin:0 0 8px">Новый оплаченный заказ DAAM HOUSE${isTest ? ' (тестовый)' : ''}</h2>
        <table style="border-collapse:collapse;font-size:14px">${rows}</table>
        <p style="font-size:16px"><b>Итого: ${som(session.amount_total ?? 0)}</b></p>
        <p style="font-size:14px">Клиент: ${escapeHtml(c.name ?? '—')}<br>Телефон: ${escapeHtml(c.phone ?? '—')}<br>Почта: ${escapeHtml(c.email ?? '—')}</p>
        <p style="font-size:12px;color:#56615B">Платёж Stripe: ${escapeHtml(sessionId)}</p>
      </div>`;

    const from = process.env.RESEND_FROM?.trim() || 'DAAM HOUSE <onboarding@resend.dev>';
    const sentOwner = await sendResendEmail(
      notifyTo,
      `Оплачен заказ на ${som(session.amount_total ?? 0)}${isTest ? ' (тест)' : ''}`,
      html,
      from,
    );

    // Письмо клиенту — только когда в Resend подтверждён свой домен (RESEND_FROM).
    if (process.env.RESEND_FROM?.trim() && c.email) {
      await sendResendEmail(
        c.email,
        'DAAM HOUSE: оплата получена',
        `<div style="font-family:Arial,sans-serif;color:#123C2D"><h2>Спасибо за заказ!</h2><p>Оплата получена. Мы свяжемся с вами, чтобы уточнить время доставки.</p><table style="border-collapse:collapse;font-size:14px">${rows}</table><p><b>Итого: ${som(session.amount_total ?? 0)}</b></p><p>DAAM HOUSE · +996 776 633 233</p></div>`,
        from,
      );
    }

    res.json({ ok: sentOwner });
  } catch (err) {
    console.error('[/api/payment-confirm] error:', err);
    res.status(502).json({ ok: false });
  }
});
}

export default app;

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DAAM HOUSE server running on http://0.0.0.0:${PORT}`);
  });
}

// На Vercel приложение запускается как serverless-функция (api/), без listen.
if (!process.env.VERCEL) void startServer();
