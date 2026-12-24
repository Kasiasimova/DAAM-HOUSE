import { formatSom } from '../data/menu';
import { Language, TRANSLATIONS } from '../i18n/translations';

interface PaymentSectionProps {
  lang: Language;
  banks: string[];
  total: number;
  hasOrder: boolean;
}

const TEXT = {
  ru: {
    title: 'Оплата',
    sub: 'Оплатить можно с телефона, в приложении вашего банка.',
    any: 'и любой другой банк по QR-коду',
    stepTitles: ['Оформите заказ', 'Нажмите на свой банк', 'Отправьте чек'],
    empty: 'Выбрать блюда',
    cart: (sum: string) => `Оформить и оплатить ${sum}`,
    paid: 'Перейти к оплате заказа',
  },
  ky: {
    title: 'Төлөм',
    sub: 'Телефондон, өз банкыңыздын тиркемесинде төлөй аласыз.',
    any: 'жана QR-код менен башка бардык банктар',
    stepTitles: ['Буюртма бериңиз', 'Банкыңызды басыңыз', 'Чекти жөнөтүңүз'],
    empty: 'Тамак тандоо',
    cart: (sum: string) => `Буюртма берип, ${sum} төлөө`,
    paid: 'Буюртманы төлөөгө өтүү',
  },
};

/** Как оплатить: видно всегда. Сам QR с номером заказа появляется после оформления, чтобы не платили без заказа. */
export function PaymentSection({ lang, banks, total, hasOrder }: PaymentSectionProps) {
  const t = TEXT[lang];
  const steps = TRANSLATIONS[lang].payment.steps;
  const [href, label] = hasOrder
    ? ['#order-done', t.paid]
    : total > 0
      ? ['#order-form', t.cart(formatSom(total))]
      : ['#menu', t.empty];
  return (
    <section id="payment" className="pay">
      <div className="pay-in">
        <h2>{t.title}</h2>
        <p className="pay-sub">{t.sub}</p>
        <ul className="pay-banks">
          {banks.map((b) => <li key={b}><a href={href}>{b}</a></li>)}
          <li className="pay-any">{t.any}</li>
        </ul>
        <ol className="pay-steps">
          {steps.map((s, i) => (
            <li key={s}>
              <b>{t.stepTitles[i]}</b>
              <span>{s}</span>
            </li>
          ))}
        </ol>
        <a className="buy" href={href}>{label}</a>
      </div>
    </section>
  );
}
