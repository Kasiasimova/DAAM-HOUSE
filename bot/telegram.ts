// Заявки владельцу приходят в Telegram: там нет 24-часового окна WhatsApp и есть кнопки.
export async function telegram(method: string, body: object | FormData): Promise<any> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not set');
  const form = body instanceof FormData;
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: form ? undefined : { 'Content-Type': 'application/json' },
    body: form ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json()) as { ok: boolean; result?: unknown; description?: string };
  if (!data.ok) throw new Error(`Telegram ${method}: ${data.description}`);
  return data.result;
}

export async function notifyOwner(
  chatId: string,
  phone: string,
  text: string,
  files: { data: Buffer; mime: string }[],
  review?: string,
): Promise<void> {
  await telegram('sendMessage', {
    chat_id: chatId,
    text: text.slice(0, 4096),
    link_preview_options: { is_disabled: true },
    ...(review
      ? {
          reply_markup: {
            inline_keyboard: [
              [
                { text: '✅ Деньги пришли', callback_data: `paid:${phone}:${review}` },
                { text: '❌ Не пришли', callback_data: `nopay:${phone}:${review}` },
              ],
            ],
          },
        }
      : {}),
  });
  for (const f of files) {
    const pdf = f.mime.startsWith('application/pdf');
    const form = new FormData();
    form.set('chat_id', chatId);
    if (review) form.set('caption', `Чек к заказу ${review}`);
    form.set(pdf ? 'document' : 'photo', new Blob([new Uint8Array(f.data)], { type: f.mime }), pdf ? 'chek.pdf' : 'chek.jpg');
    await telegram(pdf ? 'sendDocument' : 'sendPhoto', form);
  }
}
