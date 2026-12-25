-- Бот заказов в WhatsApp: состояние диалогов и защита от повторов.
-- Запуск один раз: Supabase → SQL Editor → New query → вставить весь файл → Run.

create table if not exists public.bot_sessions (
  phone text primary key,
  data jsonb not null,
  version integer not null,
  updated_at timestamptz not null default now()
);

-- Обработанные сообщения, уже присланные чеки и Telegram-чат владельца.
create table if not exists public.bot_events (
  id text primary key,
  ref text,
  created_at timestamptz not null default now()
);

-- Доступ только с сервера (ключ service_role).
alter table public.bot_sessions enable row level security;
alter table public.bot_events enable row level security;
