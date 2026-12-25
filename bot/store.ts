// Состояние диалогов и заказы в Supabase (таблицы: supabase/schema.sql и supabase/whatsapp-bot.sql).
import type { OrderRecord, Session } from './engine.js';
import { orderRows } from './order.js';

async function db(path: string, init: { method?: string; body?: unknown; prefer?: string } = {}): Promise<any[]> {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL)?.trim().replace(/\/$/, '');
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)?.trim();
  if (!url || !key) throw new Error('Supabase is not configured');
  const res = await fetch(`${url}/rest/v1/${path}`, {
    method: init.method ?? 'GET',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: init.prefer ?? 'return=representation',
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(10_000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Supabase ${path.split('?')[0]} ${res.status}: ${text.slice(0, 300)}`);
  return text ? (JSON.parse(text) as any[]) : [];
}

const eq = (v: string | number) => `eq.${encodeURIComponent(v)}`;

/** Вставляет запись, если такой ещё нет. true — вставили именно мы. */
async function claim(id: string, ref: string | null = null): Promise<boolean> {
  const rows = await db('bot_events?on_conflict=id', {
    method: 'POST',
    body: { id, ref },
    prefer: 'resolution=ignore-duplicates,return=representation',
  });
  return rows.length > 0;
}

export const claimEvent = (id: string) => claim(`msg:${id}`);

export async function releaseEvent(id: string): Promise<void> {
  await db(`bot_events?id=${eq(`msg:${id}`)}`, { method: 'DELETE' });
}

export async function claimReceipt(keys: string[], code: string): Promise<string | null> {
  let other: string | null = null;
  for (const key of keys) {
    if (await claim(key, code)) continue;
    const [row] = await db(`bot_events?id=${eq(key)}&select=ref`);
    if (row?.ref && row.ref !== code) other = row.ref as string;
  }
  return other;
}

export async function loadSession(phone: string): Promise<{ session: Session; version: number } | null> {
  const [row] = await db(`bot_sessions?phone=${eq(phone)}&select=data,version`);
  return row ? { session: row.data as Session, version: row.version as number } : null;
}

export async function saveSession(phone: string, session: Session, version: number): Promise<boolean> {
  const row = { phone, data: session, version: version + 1, updated_at: new Date().toISOString() };
  const rows =
    version === 0
      ? await db('bot_sessions?on_conflict=phone', {
          method: 'POST',
          body: row,
          prefer: 'resolution=ignore-duplicates,return=representation',
        })
      : await db(`bot_sessions?phone=${eq(phone)}&version=${eq(version)}`, { method: 'PATCH', body: row });
  return rows.length > 0;
}

const OWNER = 'owner_chat';

export async function ownerChat(): Promise<string | null> {
  const [row] = await db(`bot_events?id=${eq(OWNER)}&select=ref`);
  return (row?.ref as string | undefined) ?? null;
}

export async function setOwnerChat(chatId: string): Promise<void> {
  await db('bot_events?on_conflict=id', {
    method: 'POST',
    body: { id: OWNER, ref: chatId },
    prefer: 'resolution=merge-duplicates,return=representation',
  });
}

const lastDigits = (phone: string) => phone.replace(/\D/g, '').slice(-9);

/** Заказ этого клиента с таким номером: коды с сайта короткие и могут повторяться у разных людей. */
async function findOrder(code: string, phone: string): Promise<string | null> {
  const rows = await db(`orders?order_code=${eq(code)}&select=id,client_phone&order=created_at.desc&limit=20`);
  const row = rows.find((r) => lastDigits(String(r.client_phone)) === lastDigits(phone));
  return row ? (row.id as string) : null;
}

export async function saveOrder(o: OrderRecord): Promise<void> {
  const items = orderRows(o.draft.items);
  const row = {
    items,
    total: o.total,
    has_unpriced: items.some((i) => i.unit_price === null),
    pickup_date: o.draft.date ?? null,
    pickup_time: o.draft.time ?? null,
    method: o.draft.method ?? null,
    address: o.draft.method === 'delivery' ? (o.draft.address ?? null) : null,
    comment: o.draft.comment ?? null,
    lang: o.lang,
  };
  const id = await findOrder(o.code, o.phone);
  if (id) {
    // Имя и телефон из формы сайта не трогаем.
    await db(`orders?id=${eq(id)}`, { method: 'PATCH', body: row });
    return;
  }
  const phone = `+${o.phone}`;
  const [client] = await db('clients?on_conflict=phone', {
    method: 'POST',
    body: { name: o.name, phone },
    prefer: 'resolution=merge-duplicates,return=representation',
  });
  await db('orders', {
    method: 'POST',
    body: { ...row, order_code: o.code, client_id: client?.id ?? null, client_name: o.name, client_phone: phone },
  });
}

export async function setOrderStatus(code: string, phone: string, status?: string, payment?: string): Promise<void> {
  const id = await findOrder(code, phone);
  if (!id) throw new Error(`order ${code} not found`);
  await db(`orders?id=${eq(id)}`, {
    method: 'PATCH',
    body: { ...(status ? { status } : {}), ...(payment ? { payment_status: payment } : {}) },
  });
}
