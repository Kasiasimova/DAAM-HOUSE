// Ссылка из QR-кода Demir Bank (PayQR). На телефоне открывает список банковских приложений.
export const ELQR_PAYLOAD =
  '00020101021132590015qr.demirbank.kg01047001101611800003921861621202111302125204482953034175909DEMIRBANK6304135F';
export const PAYQR_URL = `https://pay.payqr.kg/#${ELQR_PAYLOAD}`;
// Прямые ссылки в приложения банков (формат ELQR: префикс банка + # + данные QR).
// Работают без сайта pay.payqr.kg. Префиксы из библиотеки @qr-kg/elqr-js.
export const BANK_APP_LINKS = [
  { name: 'MBANK', href: `https://app.mbank.kg/qr/#${ELQR_PAYLOAD}` },
  { name: 'O!Деньги', href: `https://api.dengi.o.kg/#${ELQR_PAYLOAD}` },
  { name: 'Bakai', href: `https://bakai.app/#${ELQR_PAYLOAD}` },
];
