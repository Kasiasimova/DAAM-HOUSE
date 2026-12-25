// WhatsApp через 360dialog: формат сообщений тот же, что у WhatsApp Cloud API.
// Номер остаётся в приложении WhatsApp Business (режим Coexistence).
import type { Incoming } from './engine.js';

const API = 'https://waba-v2.360dialog.io';
const MAX_MEDIA_BYTES = 15 * 1024 * 1024;

function headers(): Record<string, string> {
  const key = process.env.D360_API_KEY?.trim();
  if (!key) throw new Error('D360_API_KEY is not set');
  return { 'D360-API-KEY': key };
}

async function post(path: string, body: unknown): Promise<void> {
  const res = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { ...headers(), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`360dialog ${path} ${res.status}: ${(await res.text()).slice(0, 300)}`);
}

const send = (to: string, message: object) =>
  post('/messages', { messaging_product: 'whatsapp', recipient_type: 'individual', to, ...message });

export const sendText = (to: string, text: string) =>
  send(to, { type: 'text', text: { body: text.slice(0, 4096), preview_url: false } });

export const sendButtons = (to: string, text: string, buttons: { id: string; title: string }[]) =>
  send(to, {
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text },
      action: { buttons: buttons.map((b) => ({ type: 'reply', reply: b })) },
    },
  });

export const sendImage = (to: string, link: string, caption: string) =>
  send(to, { type: 'image', image: { link, caption } });

export const setWebhook = (url: string, key: string) =>
  post('/waba_webhook', { url, headers: { Authorization: `Bearer ${key}` }, override_all: true });

export async function download(mediaId: string): Promise<Buffer> {
  const signal = AbortSignal.timeout(20_000);
  const meta = await fetch(`${API}/${encodeURIComponent(mediaId)}`, { headers: headers(), signal });
  if (!meta.ok) throw new Error(`360dialog media ${meta.status}`);
  const { url } = (await meta.json()) as { url?: string };
  if (!url) throw new Error('360dialog media: no url');
  // Файл отдаёт сам 360dialog; ключ на другие адреса не отправляем.
  const source = new URL(url);
  const file = await fetch(`${API}${source.pathname}${source.search}`, { headers: headers(), signal });
  if (!file.ok) throw new Error(`360dialog media file ${file.status}`);
  const data = Buffer.from(await file.arrayBuffer());
  if (data.length === 0 || data.length > MAX_MEDIA_BYTES) throw new Error(`media size ${data.length}`);
  return data;
}

type Json = Record<string, any>;

/** Разбирает вебхук: сообщения клиентов и номера чатов, где владелец ответил сам. */
export function parseWebhook(body: unknown): { messages: Incoming[]; ownerRepliedTo: string[] } {
  const messages: Incoming[] = [];
  const ownerRepliedTo = new Set<string>();
  const list = (v: unknown): Json[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);

  for (const entry of list((body as Json | null)?.entry)) {
    for (const change of list(entry.changes)) {
      const value: Json = change.value ?? {};
      for (const echo of list(value.message_echoes)) if (echo.to) ownerRepliedTo.add(String(echo.to));

      for (const m of list(value.messages)) {
        if (!m.id || !m.from || m.type === 'reaction' || m.type === 'sticker' || m.type === 'system') continue;
        const contact = list(value.contacts).find((c) => c.wa_id === m.from);
        const base = {
          id: String(m.id),
          from: String(m.from),
          profileName: String(contact?.profile?.name ?? '').slice(0, 100),
          text: '',
        };
        if (m.type === 'text') messages.push({ ...base, kind: 'text', text: String(m.text?.body ?? '') });
        else if (m.type === 'interactive' && m.interactive?.button_reply) {
          const b = m.interactive.button_reply;
          messages.push({ ...base, kind: 'button', buttonId: String(b.id), text: String(b.title ?? '') });
        } else if (m.type === 'location') {
          const l = m.location ?? {};
          const place = [l.name, l.address].filter(Boolean).join(', ');
          const map = `https://maps.google.com/?q=${Number(l.latitude)},${Number(l.longitude)}`;
          messages.push({ ...base, kind: 'location', text: [place, map].filter(Boolean).join(' ') });
        } else if (['image', 'document', 'audio'].includes(m.type) && m[m.type]?.id) {
          const media = m[m.type];
          messages.push({
            ...base,
            kind: m.type,
            mediaId: String(media.id),
            mime: String(media.mime_type ?? ''),
            text: String(media.caption ?? ''),
          });
        } else messages.push({ ...base, kind: 'other' });
      }
    }
  }
  return { messages, ownerRepliedTo: [...ownerRepliedTo] };
}
