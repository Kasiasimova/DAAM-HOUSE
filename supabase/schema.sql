-- DAAM HOUSE CRM: таблицы для Supabase.
-- Запуск: Supabase → SQL Editor → New query → вставить весь файл → Run.

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null,                 -- номер с сайта, например DH-03109
  project text not null default 'DAAM HOUSE',
  client_id uuid references public.clients(id) on delete set null,
  client_name text not null,
  client_phone text not null,
  items jsonb not null default '[]'::jsonb, -- блюда: название, формат, цена, количество
  total integer not null default 0,         -- сумма в сомах
  has_unpriced boolean not null default false,
  pickup_date date,
  pickup_time text,
  method text check (method in ('delivery', 'pickup')),
  address text,
  comment text,
  message text,                             -- полный текст заказа, как в WhatsApp
  status text not null default 'Новый'
    check (status in ('Новый', 'Подтверждён', 'Готовится', 'Готов', 'Выполнен', 'Отменён')),
  payment_status text not null default 'Не оплачен'
    check (payment_status in ('Не оплачен', 'Предоплата', 'Оплачен полностью', 'Возврат')),
  lang text,
  created_at timestamptz not null default now()
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_pickup_date_idx on public.orders (pickup_date);

-- Доступ только с сервера (ключ service_role). Из браузера таблицы не читаются и не пишутся.
alter table public.clients enable row level security;
alter table public.orders enable row level security;
