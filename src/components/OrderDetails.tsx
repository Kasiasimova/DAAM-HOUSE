import type { Language } from '../i18n/translations';

export interface OrderDetails {
  date: string;
  time: string;
  method: 'delivery' | 'pickup';
  street: string;
  entrance: string;
  apartment: string;
  floor: string;
}

export const EMPTY_ORDER_DETAILS: OrderDetails = {
  date: '',
  time: '',
  method: 'delivery',
  street: '',
  entrance: '',
  apartment: '',
  floor: '',
};

export const ORDER_TIME_SLOTS = [
  '09:00', '10:00', '11:00', '12:00', '13:00', '14:00',
  '15:00', '16:00', '17:00', '18:00', '19:00', '20:00',
];

export const ORDER_DETAILS_TEXT = {
  ru: {
    hint: 'Заказы принимаем заранее: минимум за 1 сутки, а лучше за 2 дня. Выберите в календаре удобную дату и время с 09:00 до 20:00.',
    date: 'Дата',
    time: 'Время',
    timePlaceholder: 'Выберите',
    method: 'Как получить заказ',
    delivery: 'С курьером',
    courierNote: 'Отправим заказ с курьером. Доставка оплачивается отдельно, в сумму заказа она не входит.',
    courierPaid: 'Доставка курьером оплачивается отдельно, в эту сумму она не входит.',
    msgCourier: 'с курьером, доставка оплачивается отдельно',
    pickup: 'Самовывоз',
    street: 'Улица и номер дома',
    streetPlaceholder: 'Например: ул. Киевская, 95',
    entrance: 'Подъезд',
    apartment: 'Квартира',
    floor: 'Этаж',
    optionalHint: 'Для частного дома подъезд и квартиру можно не заполнять.',
    missing: 'Заполните, пожалуйста:',
    fieldName: 'имя',
    fieldPhone: 'телефон',
    msgDate: 'Дата',
    msgTime: 'Время',
    msgMethod: 'Получение',
    msgAddress: 'Адрес',
    msgEntrance: 'подъезд',
    msgApartment: 'кв.',
    msgFloor: 'этаж',
    locale: 'ru-RU',
  },
  ky: {
    hint: 'Буюртмалар алдын ала кабыл алынат: эң аз 1 сутка мурун, 2 күн мурун берсеңиз андан жакшы. Календардан ыңгайлуу күндү жана 09:00дөн 20:00гө чейинки убакытты тандаңыз.',
    date: 'Күнү',
    time: 'Убактысы',
    timePlaceholder: 'Тандаңыз',
    method: 'Буюртманы кантип аласыз',
    delivery: 'Курьер менен',
    courierNote: 'Буюртманы курьер менен жөнөтөбүз. Жеткирүү өзүнчө төлөнөт, буюртманын суммасына кирбейт.',
    courierPaid: 'Курьердин жеткирүүсү өзүнчө төлөнөт, бул суммага кирбейт.',
    msgCourier: 'курьер менен, жеткирүү өзүнчө төлөнөт',
    pickup: 'Өзүм алып кетем',
    street: 'Көчө жана үйдүн номери',
    streetPlaceholder: 'Мисалы: Киев көч., 95',
    entrance: 'Подъезд',
    apartment: 'Батир',
    floor: 'Кабат',
    optionalHint: 'Жеке үй болсо, подъезд жана батирди толтурбасаңыз болот.',
    missing: 'Сураныч, толтуруңуз:',
    fieldName: 'аты',
    fieldPhone: 'телефон',
    msgDate: 'Күнү',
    msgTime: 'Убактысы',
    msgMethod: 'Алуу',
    msgAddress: 'Дарек',
    msgEntrance: 'подъезд',
    msgApartment: 'батир',
    msgFloor: 'кабат',
    locale: 'ky-KG',
  },
} as const;

function toIsoDate(d: Date) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function getMinOrderDate() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return toIsoDate(tomorrow);
}

/** Список незаполненных обязательных полей (пустой — всё заполнено). */
export function getMissingFields(
  d: OrderDetails,
  lang: Language,
  contact?: { name: string; phone: string },
): string[] {
  const c = ORDER_DETAILS_TEXT[lang];
  const missing: string[] = [];
  if (contact && !contact.name.trim()) missing.push(c.fieldName);
  if (contact && !contact.phone.trim()) missing.push(c.fieldPhone);
  if (!d.date || d.date < getMinOrderDate()) missing.push(c.date.toLowerCase());
  if (!d.time) missing.push(c.time.toLowerCase());
  if (d.method === 'delivery' && !d.street.trim()) missing.push(c.street.toLowerCase());
  return missing;
}

export function formatOrderDetails(d: OrderDetails, lang: Language): string[] {
  const c = ORDER_DETAILS_TEXT[lang];
  const [y, m, day] = d.date.split('-').map(Number);
  const weekday = new Date(y, m - 1, day).toLocaleDateString(c.locale, { weekday: 'long' });
  const lines = [
    `${c.msgDate}: ${String(day).padStart(2, '0')}.${String(m).padStart(2, '0')}.${y} (${weekday})`,
    `${c.msgTime}: ${d.time}`,
    `${c.msgMethod}: ${d.method === 'delivery' ? c.msgCourier : c.pickup}`,
  ];
  if (d.method === 'delivery') {
    const parts = [d.street.trim()];
    if (d.entrance.trim()) parts.push(`${c.msgEntrance} ${d.entrance.trim()}`);
    if (d.floor.trim()) parts.push(`${c.msgFloor} ${d.floor.trim()}`);
    if (d.apartment.trim()) parts.push(`${c.msgApartment} ${d.apartment.trim()}`);
    lines.push(`${c.msgAddress}: ${parts.join(', ')}`);
  }
  return lines;
}

interface FieldsProps {
  value: OrderDetails;
  onChange: (next: OrderDetails) => void;
  lang: Language;
  inputClassName: string;
  labelClassName: string;
}

export function OrderDetailsFields({ value, onChange, lang, inputClassName, labelClassName }: FieldsProps) {
  const c = ORDER_DETAILS_TEXT[lang];
  const set = <K extends keyof OrderDetails>(key: K, v: OrderDetails[K]) => onChange({ ...value, [key]: v });

  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-[#0A3628] px-3 py-2 text-xs leading-relaxed text-[#F8F1E2]">{c.hint}</p>

      <div className="grid grid-cols-2 gap-3">
        <label className={labelClassName}>
          {c.date}
          <input
            className={inputClassName}
            type="date"
            min={getMinOrderDate()}
            value={value.date}
            onChange={(e) => set('date', e.target.value)}
          />
        </label>
        <label className={labelClassName}>
          {c.time}
          <select className={inputClassName} value={value.time} onChange={(e) => set('time', e.target.value)}>
            <option value="">{c.timePlaceholder}</option>
            {ORDER_TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div>
        <span className={labelClassName}>{c.method}</span>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(['delivery', 'pickup'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={value.method === m}
              onClick={() => set('method', m)}
              className={`min-h-[46px] rounded-lg border text-sm font-semibold transition-colors ${
                value.method === m
                  ? 'border-[#F8F1E2] bg-[#F8F1E2] text-[#05291F]'
                  : 'border-[#F8F1E2]/20 bg-[#0C3E2F] text-[#F8F1E2] hover:border-[#F8F1E2]'
              }`}
            >
              {m === 'delivery' ? c.delivery : c.pickup}
            </button>
          ))}
        </div>
      </div>

      {value.method === 'delivery' && (
        <div className="space-y-3">
          <p className="rounded-lg bg-[#072E23] px-3 py-2.5 text-sm leading-relaxed font-semibold text-[#F8F1E2]">{c.courierNote}</p>
          <label className={labelClassName}>
            {c.street}
            <input
              className={inputClassName}
              value={value.street}
              placeholder={c.streetPlaceholder}
              onChange={(e) => set('street', e.target.value)}
              autoComplete="street-address"
            />
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className={labelClassName}>
              {c.entrance}
              <input className={inputClassName} inputMode="numeric" value={value.entrance} onChange={(e) => set('entrance', e.target.value)} />
            </label>
            <label className={labelClassName}>
              {c.floor}
              <input className={inputClassName} inputMode="numeric" value={value.floor} onChange={(e) => set('floor', e.target.value)} />
            </label>
            <label className={labelClassName}>
              {c.apartment}
              <input className={inputClassName} value={value.apartment} onChange={(e) => set('apartment', e.target.value)} />
            </label>
          </div>
          <p className="text-[11px] text-[#BCCBC0]">{c.optionalHint}</p>
        </div>
      )}
    </div>
  );
}
