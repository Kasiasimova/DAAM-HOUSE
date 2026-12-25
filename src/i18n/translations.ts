export type Language = 'ru' | 'ky';

export interface Translations {
  brandTagline: string;
  notice: { title: string; text: string; promise: string };
  nav: {
    menu: string;
    sets: string;
    howItWorks: string;
    checkout: string;
    contacts: string;
    order: string;
    openMenu: string;
    closeMenu: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    facts: string;
    preorder: string;
    imageAlt: string;
  };
  menu: {
    eyebrow: string;
    title: string;
    subtitle: string;
    filterAll: string;
    tabSalads: string;
    tabSets: string;
    tabBakery: string;
    priceOnRequest: string;
    priceOnRequestShort: string;
    ingredientsAndWeights: string;
    ingredientsSummary: (count: number) => string;
    techCardTag: string;
    onOrderTag: string;
    addToOrder: string;
    addShort: string;
    moreDetails: string;
    otherSaladsTitle: string;
    otherSaladsNote: string;
    bakeryTitle: string;
    bakeryNote: string;
    bakeryFormatSubtitle: string;
    detailsAria: (name: string) => string;
    decreaseQtyAria: (name: string) => string;
    increaseQtyAria: (name: string) => string;
    groupTitles: Record<'salads' | 'snacks' | 'hot' | 'bakery' | 'boards' | 'pizza' | 'drinks', string>;
    groupNotes: Record<'salads' | 'snacks' | 'hot' | 'bakery' | 'boards' | 'pizza' | 'drinks', string>;
    photoSoon: string;
    servingAlt: string;
    servingCaption: string;
  };
  sets: {
    eyebrow: string;
    title: string;
    subtitle: string;
    highlightsSummary: (count: number) => string;
    preOrderShort: string;
    addToOrderCta: string;
    requestCta: string;
  };
  howItWorks: {
    eyebrow: string;
    title: string;
    phoneImageAlt: string;
    containerImageAlt: string;
  };
  processVideo: {
    eyebrow: string;
    title: string;
    subtitle: string;
    play: string;
    pause: string;
    restart: string;
    downloadBtn: string;
    exportingLabel: (percent: number) => string;
    downloadReady: string;
    exportUnsupported: string;
    exportError: string;
    outroLine: string;
    scenes: Array<{
      step: string;
      title: string;
      caption: string;
    }>;
  };
  contacts: {
    eyebrow: string;
    title: string;
    subtitle: string;
    cityLabel: string;
    cityValue: string;
    phoneLabel: string;
    instagramLabel: string;
    hoursLabel: string;
    hoursValue: string;
    whatsappTitle: string;
    whatsappDesc: string;
    whatsappBtn: string;
    whatsappQrAlt: string;
  };
  form: {
    title: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    insertCartBtn: string;
    submitBtn: string;
    helperNote: string;
    errorRequired: string;
    defaultMessage: string;
    submittedTitle: (id: string) => string;
    submittedTime: (time: string) => string;
    sendToWhatsappBtn: string;
    newLeadBtn: string;
  };
  orderSummary: {
    title: string;
    clearBtn: string;
    emptyTitle: string;
    emptyDesc: string;
    goToMenuBtn: string;
    totalKnownLabel: string;
    totalRequestVal: string;
    partialNote: string;
    unpricedOnlyNote: string;
    dockPrefix: string;
    dockAction: string;
    dockOpenList: string;
    countLabel: (count: number) => string;
  };
  modal: {
    closeAria: string;
    chooseFormat: string;
    priceConfirmedOnOrder: string;
    ingredientsTitle: string;
    costLabel: string;
    onRequestShort: string;
    addBtn: string;
    decreaseAria: string;
    increaseAria: string;
  };
  cart: {
    dialogAria: string;
    title: string;
    closeAria: string;
    emptySubtitle: string;
    countSubtitle: (count: number) => string;
    emptyTitle: string;
    emptyDesc: string;
    goToMenuBtn: string;
    removeAria: (name: string) => string;
    byCalculation: string;
    clearBtn: string;
    preliminaryLabel: string;
    calculationByComposition: string;
    unpricedWithTotalNote: string;
    unpricedOnlyNote: string;
    submitOrderBtn: string;
    sendWhatsappBtn: string;
    payCardBtn: string;
    payCardLoading: string;
    payCardTestNote: string;
    payCardOnlyPriced: string;
    paymentSuccess: string;
    paymentCancel: string;
    mobileBarCount: (count: number) => string;
    mobileBarAction: string;
  };
  payment: {
    title: string;
    steps: string[];
    qrAlt: string;
    cartNote: string;
    reminderTitle: string;
    lockedText: string;
    reminderText: string;
  };
  orderMessage: {
    greeting: string;
    priceOnRequest: string;
    partialTotal: (sum: string) => string;
    fullTotal: (sum: string) => string;
    askCalculation: string;
    clientNoteLabel: string;
    setInquiry: (code: string, name: string, guests: string) => string;
    leadWhatsappHeader: (id: string, name: string, phone: string, message: string) => string;
  };
  done: {
    title: (id: string) => string;
    amountLabel: string;
    unpricedNote: string;
    paidLine: string;
    orderTitle: string;
    orderText: string;
    payTitle: string;
    sendTitle: string;
    sendText: string;
    sendBtn: string;
    sendUnpaidBtn: string;
    paidStatus: string;
    unpaidStatus: string;
    step2Text: (sum: string) => string;
    step2TextNoSum: string;
    bankAppBtn: string;
    bankAppCallout: string;
    bankAppHint: string;
    otherBankBtn: string;
    saveQrBtn: string;
    saveQrHint: string;
    payCommentHint: (code: string) => string;
    detailsTitle: string;
  };
  footer: {
    tagline: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  ru: {
    brandTagline: 'Весь стол под ключ',
    notice: {
      title: 'Дорогие гости, предупреждаем заранее',
      text:
        'Из-за перебоев с электричеством часть выпечки временно убрали из меню. Говорим об этом честно и сразу, потому что дорожим вашим доверием и не хотим ставить вас в неловкое положение.',
      promise: 'Салаты готовим и отправляем с курьером вовремя.',
    },
    nav: {
      menu: 'Меню',
      sets: 'Наборы',
      howItWorks: 'Как заказать',
      contacts: 'Контакты',
      order: 'Заказ',
      checkout: 'Оформить заказ',
      openMenu: 'Открыть меню',
      closeMenu: 'Закрыть меню',
    },
    hero: {
      eyebrow: 'Онлайн-кухня в Бишкеке · Весь стол под ключ',
      title: 'Свежие салаты по 1 кг и готовый стол на заказ',
      subtitle:
        'Готовим салаты по 1 кг, закуски и торты-салаты, боорсок, сырные и фруктовые сеты и фруктовые чаи под ваш заказ в Бишкеке. Мы только начали добавлять блюда на сайт и постепенно будем пополнять меню, чтобы вы могли заказать у нас весь стол.',
      primaryCta: 'Выбрать блюда',
      secondaryCta: 'Оформить заказ',
      facts: 'Салаты 1 кг и 0,5 кг · Закуски и торты-салаты · Сеты, боорсок и фруктовые чаи',
      preorder: 'Все заказы принимаются заранее — за 24–48 часов',
      imageAlt: 'Свежие салаты DAAM HOUSE в фирменной упаковке',
    },
    menu: {
      eyebrow: 'Меню и стоимость',
      title: 'Соберите свой стол',
      subtitle:
        'Заказы принимаем за 24–48 часов. Отметьте блюда и количество — заказ соберётся в корзине. Салаты, закуски, боорсок, сеты и фруктовые чаи. Мы только начали добавлять блюда на сайт, меню будем постепенно пополнять. Где цена не указана, уточним её при подтверждении заказа. Соусы и заправки кладём отдельно.',
      filterAll: 'Все',
      tabSalads: 'Салаты',
      tabSets: 'Праздничные наборы',
      tabBakery: 'Боорсок и чаи',
      priceOnRequest: 'Цена по запросу',
      priceOnRequestShort: 'по запросу',
      ingredientsAndWeights: 'Состав и веса',
      ingredientsSummary: (count) => `Состав — ${count} ингр.`,
      techCardTag: 'По техкарте',
      onOrderTag: 'На заказ',
      addToOrder: 'В заказ',
      addShort: 'В заказ',
      moreDetails: 'Подробнее',
      otherSaladsTitle: 'Салаты по техкартам',
      otherSaladsNote: '1 кг и 0,5 кг · Стоимость уточняется при заказе',
      bakeryTitle: 'Боорсок и фруктовые чаи',
      bakeryNote: 'Готовим под заказ к семейному и праздничному столу · Цена по запросу',
      bakeryFormatSubtitle: 'Под заказ · цена уточняется при согласовании',
      detailsAria: (name) => `Подробнее о блюде ${name}`,
      decreaseQtyAria: (name) => `Уменьшить количество ${name}`,
      increaseQtyAria: (name) => `Увеличить количество ${name}`,
      groupTitles: {
        salads: 'Салаты',
        snacks: 'Закуски и рулеты',
        hot: 'Горячее',
        bakery: 'Выпечка',
        boards: 'Сеты',
        pizza: 'Пицца',
        drinks: 'Замороженные фруктовые чаи',
      },
      groupNotes: {
        salads: '1 кг, 0,5 кг · в прозрачном контейнере, соус отдельно',
        snacks: 'Рулетики, торты-салаты и закуски к праздничному столу',
        hot: 'Запекаем в день доставки',
        bakery: 'Печём под заказ',
        boards: 'Сырные и фруктовые сеты · размеры S / M / L',
        pizza: '30 см и 40 см · цена по запросу',
        drinks: 'Готовим под заказ · чай 145 сом за 1 шт',
      },
      photoSoon: 'Фото скоро',
      servingAlt: 'Подача салатов DAAM HOUSE по 1 кг',
      servingCaption: 'Так мы собираем заказ: продукты выложены отдельными группами в прозрачных контейнерах по 1 кг.',
    },
    sets: {
      eyebrow: 'Весь стол под ключ · Предзаказ за 24–48 часов',
      title: 'Праздничные наборы',
      subtitle:
        'Подбираем салаты, закуски и горячее под количество гостей и формат вашего вечера. Итоговая стоимость рассчитывается индивидуально по составу.',
      highlightsSummary: (count) => `Что входит — ${count} пункта`,
      preOrderShort: 'Предзаказ 24–48 ч',
      addToOrderCta: 'В заказ',
      requestCta: 'Уточнить в заявке',
    },
    howItWorks: {
      eyebrow: 'Три простых шага',
      title: 'Как всё работает',
      phoneImageAlt: 'Оформление заказа в DAAM HOUSE со смартфона',
      containerImageAlt: 'Фирменный контейнер DAAM HOUSE салат 1 кг',
    },
    processVideo: {
      eyebrow: 'Видео о подаче и упаковке',
      title: 'От заказа до подачи гостям',
      subtitle:
        'Посмотрите, как мы собираем заказ: ингредиенты аккуратно разложены в прозрачных контейнерах, соусы, масло, соль и специи упакованы отдельно — вам остаётся только заправить, перемешать и подать к столу.',
      play: 'Смотреть',
      pause: 'Пауза',
      restart: 'Сначала',
      downloadBtn: 'Скачать видео',
      exportingLabel: (percent) => `Запись видео… ${percent}%`,
      downloadReady: 'Видео сохранено на устройство',
      exportUnsupported:
        'Ваш браузер не поддерживает запись видео. Откройте сайт в Chrome или Safari, чтобы скачать файл.',
      exportError: 'Не удалось сохранить видео. Попробуйте ещё раз.',
      outroLine: 'DAAM HOUSE · Весь стол под ключ · Бишкек',
      scenes: [
        {
          step: '01',
          title: 'Принимаем ваш заказ',
          caption:
            'Выбираете блюда на сайте или в WhatsApp — мы сразу передаём заказ на кухню.',
        },
        {
          step: '02',
          title: 'Прозрачные контейнеры, всё по секциям',
          caption:
            'Свежие нарезанные ингредиенты аккуратно разложены отдельно, чтобы каждый продукт сохранил свежесть и вид.',
        },
        {
          step: '03',
          title: 'Соусы, масло, соль и специи — отдельно',
          caption:
            'Заправки и масло в герметичных соусниках, соль и специи — в аккуратных маленьких пакетиках.',
        },
        {
          step: '04',
          title: 'Перемешайте и подавайте гостям',
          caption:
            'Вам остаётся только соединить ингредиенты с соусом и специями по вкусу и красиво подать к столу.',
        },
      ],
    },
    contacts: {
      eyebrow: 'Контакты',
      title: 'Свяжитесь с DAAM HOUSE',
      subtitle:
        'Напишите в WhatsApp Business — поможем подобрать блюда и рассчитать стол под ваше число гостей.',
      cityLabel: 'Город',
      cityValue: 'Бишкек',
      phoneLabel: 'Телефон и WhatsApp',
      instagramLabel: 'Instagram',
      hoursLabel: 'График приёма заказов',
      hoursValue: 'с 09:00 до 20:00 · Заказ минимум за 1 сутки, лучше за 2 дня',
      whatsappTitle: 'WhatsApp Business',
      whatsappDesc:
        'Отсканируйте QR-код камерой телефона или откройте чат напрямую по кнопке.',
      whatsappBtn: 'Написать в WhatsApp',
      whatsappQrAlt: 'QR-код WhatsApp Business DAAM HOUSE',
    },
    form: {
      title: 'Оформление заказа',
      subtitle:
        'Проверьте блюда и сумму, укажите дату, время и адрес — заявка уйдёт к нам в WhatsApp.',
      nameLabel: 'Имя',
      namePlaceholder: 'Как к вам обращаться',
      phoneLabel: 'Телефон',
      phonePlaceholder: '+996 (___) __-__-__',
      messageLabel: 'Комментарий (необязательно)',
      messagePlaceholder:
        'Пожелания к заказу, количество гостей, ориентир для курьера',
      insertCartBtn: 'Вставить блюда из корзины',
      submitBtn: 'Оформить заказ и перейти к оплате',
      helperNote:
        'После нажатия появится QR-код с суммой. Оплатите и отправьте заказ с чеком в WhatsApp.',
      errorRequired: 'Пожалуйста, укажите имя и номер телефона для связи.',
      defaultMessage: 'Запрос на обратную связь и подбор меню.',
      submittedTitle: (id) => `Заказ ${id} открыт в WhatsApp — нажмите там «Отправить»`,
      submittedTime: (time) => `Время отправки: ${time}`,
      sendToWhatsappBtn: 'WhatsApp не открылся? Нажмите здесь',
      newLeadBtn: 'Новый заказ',
    },
    orderSummary: {
      title: 'Ваш заказ и стоимость',
      clearBtn: 'Очистить',
      emptyTitle: 'Заказ пока пустой',
      emptyDesc:
        'Отметьте нужные салаты, закуски, боорсок, сеты или фруктовые чаи в меню выше — они сразу появятся здесь с расчётом стоимости.',
      goToMenuBtn: 'Перейти к меню',
      totalKnownLabel: 'Итого по указанным ценам',
      totalRequestVal: 'По запросу',
      partialNote:
        'В заказе есть позиции с ценой по запросу — итоговую сумму подтвердим при согласовании.',
      unpricedOnlyNote:
        'Стоимость выбранных позиций рассчитывается по составу и размеру при подтверждении заказа.',
      dockPrefix: 'В заказе',
      dockAction: 'Оформить заказ',
      dockOpenList: 'Список',
      countLabel: (count) => {
        const mod10 = count % 10;
        const mod100 = count % 100;
        if (mod10 === 1 && mod100 !== 11) return `${count} позиция`;
        if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} позиции`;
        return `${count} позиций`;
      },
    },
    modal: {
      closeAria: 'Закрыть окно',
      chooseFormat: 'Выберите формат',
      priceConfirmedOnOrder: 'Цена уточняется при подтверждении заказа.',
      ingredientsTitle: 'Состав по техкарте',
      costLabel: 'Стоимость',
      onRequestShort: 'По запросу',
      addBtn: 'Добавить в заказ',
      decreaseAria: 'Уменьшить количество',
      increaseAria: 'Увеличить количество',
    },
    cart: {
      dialogAria: 'Корзина заказа',
      title: 'Ваш заказ',
      closeAria: 'Закрыть корзину',
      emptySubtitle: 'Корзина пока пуста',
      countSubtitle: (count) => `Выбрано позиций: ${count}`,
      emptyTitle: 'Выберите блюда для стола',
      emptyDesc:
        'Добавьте салаты по 1 кг, закуски, боорсок, сеты или фруктовые чаи, затем укажите дату, время и отправьте заказ в WhatsApp.',
      goToMenuBtn: 'Перейти к меню',
      removeAria: (name) => `Удалить ${name}`,
      byCalculation: 'По расчёту',
      clearBtn: 'Очистить список',
      preliminaryLabel: 'Предварительно',
      calculationByComposition: 'Расчёт по составу',
      unpricedWithTotalNote:
        'В списке есть позиции с ценой по запросу — точную сумму подтвердим при согласовании.',
      unpricedOnlyNote: 'Итоговую стоимость выбранных позиций подтвердим при согласовании заказа.',
      submitOrderBtn: 'Оформить заявку',
      sendWhatsappBtn: 'Оформить заказ и перейти к оплате',
      payCardBtn: 'Оплатить картой',
      payCardLoading: 'Открываем оплату…',
      payCardTestNote: 'Тестовый режим: деньги не списываются. Тестовая карта 4242 4242 4242 4242.',
      payCardOnlyPriced: 'Оплата картой доступна, когда у всех позиций в корзине указана цена.',
      paymentSuccess: 'Оплата прошла (тестовый режим). Мы свяжемся с вами, чтобы уточнить время отправки.',
      paymentCancel: 'Оплата отменена. Корзину можно собрать заново или отправить заказ через WhatsApp.',
      mobileBarCount: (count) => `В заказе: ${count}`,
      mobileBarAction: 'Оформить',
    },
    payment: {
      title: 'Оплата по QR-коду',
      steps: [
        'Соберите заказ на сайте, укажите дату, время и адрес.',
        'Оплатите сумму заказа по QR-коду в приложении банка.',
        'Отправьте заказ и чек в WhatsApp — мы подтвердим заказ.',
      ],
      qrAlt: 'QR-код для оплаты заказа DAAM HOUSE через Demir Bank',
      cartNote: 'Оплата по QR-коду после согласования заказа с менеджером.',
      lockedText: 'QR-код с суммой появится после того, как вы оформите заказ: выберите блюда и заполните форму выше.',
      reminderTitle: 'Не забудьте отправить чек',
      reminderText:
        'После оплаты обязательно пришлите чек в WhatsApp, в тот же чат, где ваш заказ. Так мы сразу увидим оплату и передадим заказ в работу.',
    },
    orderMessage: {
      greeting: 'Здравствуйте! Хочу оформить заказ:',
      priceOnRequest: 'цена по запросу',
      partialTotal: (sum) =>
        `\nПредварительно по позициям с ценой: ${sum} (+ позиции по расчёту).`,
      fullTotal: (sum) => `\nПредварительная сумма: ${sum}.`,
      askCalculation: '\nПрошу рассчитать стоимость выбранных позиций.',
      clientNoteLabel: 'Комментарий клиента:',
      setInquiry: (code, name, guests) =>
        `Здравствуйте! Интересует ${code} «${name}» (${guests}).\nДата мероприятия и пожелания по составу: `,
      leadWhatsappHeader: (id, name, phone, message) =>
        `Заявка ${id}\nИмя: ${name}\nТелефон: ${phone}\n\n${message}`,
    },
    done: {
      title: (id) => `Заказ ${id} оформлен`,
      amountLabel: 'Сумма к оплате:',
      unpricedNote: 'В заказе есть позиции с ценой по запросу — итог подтвердим в WhatsApp.',
      paidLine: 'Оплатил(а) по QR-коду, чек отправляю следующим сообщением.',
      orderTitle: 'Шаг 1. Отправьте заказ в WhatsApp',
      orderText: 'WhatsApp открылся с вашим заказом? Нажмите там «Отправить», чтобы мы его получили. Если не открылся, нажмите кнопку ниже.',
      payTitle: 'Шаг 2. Оплатите по QR-коду',
      sendTitle: 'Шаг 3. После оплаты отправьте чек',
      sendText: 'Оплатили? Вернитесь на эту страницу и нажмите кнопку ниже: откроется WhatsApp с пометкой об оплате, нажмите там «Отправить» и следом пришлите скриншот чека.',
      sendBtn: 'Я оплатил(а), отправить чек в WhatsApp',
      sendUnpaidBtn: 'Отправить заказ в WhatsApp',
      paidStatus: '[ОПЛАТА НА ПРОВЕРКЕ] Оплатил(а), чек отправляю следующим сообщением',
      unpaidStatus: '[НЕ ОПЛАЧЕНО]',
      step2Text: (sum) => `Оплатите ${sum}. С телефона нажмите на свой банк — приложение откроется сразу с получателем DAAM HOUSE. С компьютера отсканируйте QR-код камерой телефона.`,
      step2TextNoSum: 'Сумму подтвердим в WhatsApp, после этого отсканируйте QR-код в приложении банка и оплатите.',
      bankAppBtn: 'Оплатить в приложении банка',
      bankAppCallout: '👇 Чтобы оплатить, нажмите на свой банк',
      bankAppHint: 'Другой банк (Optima24, KICB, DemirBank и др.): нажмите «Другой банк» — QR-код сохранится в галерею. Откройте приложение своего банка → «Оплата по QR» → выберите картинку из галереи. Получатель — DAAM HOUSE.',
      otherBankBtn: 'Другой банк',
      saveQrBtn: 'Сохранить QR-код в галерею',
      saveQrHint: 'Если кнопка банка не открылась: сохраните QR-код, откройте приложение своего банка → «Оплата по QR» → выберите картинку из галереи.',
      payCommentHint: (code) => `В комментарии к платежу укажите номер заказа: ${code}. Так мы сразу найдём вашу оплату.`,
      detailsTitle: 'Ваш заказ',
    },
    footer: {
      tagline: 'Весь стол под ключ · Бишкек',
    },
  },
  ky: {
    brandTagline: 'Бүт дасторкон даяр',
    notice: {
      title: 'Урматтуу коноктор, алдын ала эскертебиз',
      text:
        'Электр энергиясы өчүп жаткандыктан, бышырмалардын бир бөлүгүн менюдан убактылуу алып койдук. Ишенимиңизди баалайбыз жана сизди ыңгайсыз абалда калтыргыбыз келбейт, ошондуктан муну ачык айтып жатабыз.',
      promise: 'Салаттарды өз убагында даярдап, курьер менен жөнөтөбүз.',
    },
    nav: {
      menu: 'Меню',
      sets: 'Топтомдор',
      howItWorks: 'Кантип буюртма берем',
      contacts: 'Байланыш',
      order: 'Буюртма',
      checkout: 'Буюртма берүү',
      openMenu: 'Менюну ачуу',
      closeMenu: 'Менюну жабуу',
    },
    hero: {
      eyebrow: 'Бишкектеги онлайн-ашкана · Бүт дасторкон даяр',
      title: '1 кг жаңы салаттар жана даяр дасторкон',
      subtitle:
        'Бишкек боюнча 1 кг салаттарды, закускаларды жана торт-салаттарды, боорсокту, сыр жана жемиш сеттерин, жемиш чайларын буюртма менен даярдайбыз. Сайтка тамактарды жаңы гана кошо баштадык, бүт дасторконду буюртма кыла алышыңыз үчүн менюну акырындык менен толуктайбыз.',
      primaryCta: 'Тамактарды тандоо',
      secondaryCta: 'Буюртма берүү',
      facts: 'Салаттар 1 кг жана 0,5 кг · Закускалар жана торт-салаттар · Сеттер, боорсок жана жемиш чайлары',
      preorder: 'Бардык буюртмалар алдын ала кабыл алынат — 24–48 саат мурун',
      imageAlt: 'DAAM HOUSE фирмалык таңгактагы жаңы салаттары, Бишкек',
    },
    menu: {
      eyebrow: 'Меню жана баалар',
      title: 'Дасторконуңузду түзүңүз',
      subtitle:
        'Тамактарды жана санын белгилеңиз — буюртма себетке чогулат. Салаттар, закускалар, боорсок, сеттер жана жемиш чайлары. Сайтка тамактарды жаңы гана кошо баштадык, менюну акырындык менен толуктайбыз. Баасы көрсөтүлбөгөн позициялардын баасын буюртманы ырастоодо тактайбыз. Соустар өзүнчө салынат.',
      filterAll: 'Баары',
      tabSalads: 'Салаттар',
      tabSets: 'Майрамдык топтомдор',
      tabBakery: 'Боорсок жана чайлар',
      priceOnRequest: 'Баасы суроо боюнча',
      priceOnRequestShort: 'суроо боюнча',
      ingredientsAndWeights: 'Курамы жана салмагы',
      ingredientsSummary: (count) => `Курамы — ${count} азык`,
      techCardTag: 'Техкарта боюнча',
      onOrderTag: 'Буюртма менен',
      addToOrder: 'Буюртмага',
      addShort: 'Буюртмага',
      moreDetails: 'Кененирээк',
      otherSaladsTitle: 'Техкарта боюнча салаттар',
      otherSaladsNote: '1 кг жана 0,5 кг · Баасы буюртмада такталат',
      bakeryTitle: 'Боорсок жана жемиш чайлары',
      bakeryNote: 'Үй-бүлөлүк жана майрамдык дасторконго буюртма менен даярдалат · Баасы суроо боюнча',
      bakeryFormatSubtitle: 'Буюртма боюнча · баасы макулдашууда такталат',
      detailsAria: (name) => `${name} тууралуу кененирээк`,
      decreaseQtyAria: (name) => `${name} санын азайтуу`,
      increaseQtyAria: (name) => `${name} санын көбөйтүү`,
      groupTitles: {
        salads: 'Салаттар',
        snacks: 'Закускалар жана рулеттер',
        hot: 'Ысык тамактар',
        bakery: 'Бышырмалар',
        boards: 'Сеттер',
        pizza: 'Пицца',
        drinks: 'Тоңдурулган жемиш чайлары',
      },
      groupNotes: {
        salads: '1 кг, 0,5 кг · тунук контейнерде, соусу өзүнчө',
        snacks: 'Майрамдык дасторконго рулеттер, торт-салаттар жана закускалар',
        hot: 'Жеткирүү күнү бышырабыз',
        bakery: 'Буюртма менен бышырабыз',
        boards: 'Сыр жана жемиш сеттери · S / M / L өлчөмдөрү',
        pizza: '30 см жана 40 см · баасы суроо боюнча',
        drinks: 'Буюртма менен даярдайбыз · чай 1 даана 145 сом',
      },
      photoSoon: 'Сүрөт жакында',
      servingAlt: 'DAAM HOUSE 1 кг салаттарынын берилиши',
      servingCaption: 'Буюртманы ушинтип чогултабыз: азыктар 1 кг тунук контейнерде өзүнчө топ-топ болуп салынат.',
    },
    sets: {
      eyebrow: 'Бүт дасторкон даяр · 24–48 саат мурун алдын ала буюртма',
      title: 'Майрамдык топтомдор',
      subtitle:
        'Коноктордун санына жана иш-чараңызга ылайык салаттарды, жеңил тамактарды жана ысык тамактарды тандап беребиз. Баасы курамына жараша жекече эсептелет.',
      highlightsSummary: (count) => `Ичине кирет — ${count} бөлүк`,
      preOrderShort: 'Алдын ала 24–48 саат',
      addToOrderCta: 'Буюртмага',
      requestCta: 'Өтүнмөдө тактоо',
    },
    howItWorks: {
      eyebrow: 'Үч жөнөкөй кадам',
      title: 'Кантип иштейт',
      phoneImageAlt: 'DAAM HOUSE сайты аркылуу телефондон буюртма берүү',
      containerImageAlt: 'DAAM HOUSE 1 кг салат салынган фирмалык идиш',
    },
    processVideo: {
      eyebrow: 'Таңгактоо жана сунуштоо видеосу',
      title: 'Буюртмадан дасторконго чейин',
      subtitle:
        'Буюртма кантип чогултуларын көрүңүз: бардык азыктар тунук контейнерлерге тыкан тизилет, соустар, май, туз жана татымалдар өзүнчө баштыкчаларда келет — сизге аралаштырып, конокторго коюу гана калат.',
      play: 'Көрүү',
      pause: 'Тыныгуу',
      restart: 'Башынан',
      downloadBtn: 'Видеону жүктөп алуу',
      exportingLabel: (percent) => `Видео жазылууда… ${percent}%`,
      downloadReady: 'Видео түзмөгүңүзгө сакталды',
      exportUnsupported:
        'Бул браузер видео жаздырууну колдобойт. Жүктөп алуу үчүн Chrome же Safari аркылуу ачыңыз.',
      exportError: 'Видеону сактоо мүмкүн болгон жок. Кайра аракет кылыңыз.',
      outroLine: 'DAAM HOUSE · Бүт дасторкон даяр · Бишкек',
      scenes: [
        {
          step: '01',
          title: 'Буюртмаңызды кабыл алабыз',
          caption:
            'Сайттан же WhatsApp аркылуу тамактарды тандайсыз — дароо ашканага өткөрөбүз.',
        },
        {
          step: '02',
          title: 'Тунук контейнерлерде тыкан тизилет',
          caption:
            'Жаңы тууралган азыктар ар бири өз ордунда бөлүнүп салынат, ошондуктан жаңылыгы сакталат.',
        },
        {
          step: '03',
          title: 'Соус, май, туз жана татымалдар — өзүнчө',
          caption:
            'Соустар менен май жабык идиштерде, ал эми туз жана татымалдар кичинекей баштыкчаларда жиберилет.',
        },
        {
          step: '04',
          title: 'Аралаштырып, конокторго коюңуз',
          caption:
            'Сизге азыктарды соус жана татымалдар менен даамына жараша аралаштырып, дасторконго сунуу гана калат.',
        },
      ],
    },
    contacts: {
      eyebrow: 'Байланыш',
      title: 'DAAM HOUSE менен байланышыңыз',
      subtitle:
        'WhatsApp Business’ке жазыңыз — тамактарды тандап, коноктордун санына жараша дасторконду эсептеп беребиз.',
      cityLabel: 'Шаар',
      cityValue: 'Бишкек',
      phoneLabel: 'Телефон жана WhatsApp',
      instagramLabel: 'Instagram',
      hoursLabel: 'Буюртма кабыл алуу убактысы',
      hoursValue: '09:00дөн 20:00гө чейин · Буюртма эң аз 1 сутка мурун, 2 күн мурун жакшы',
      whatsappTitle: 'WhatsApp Business',
      whatsappDesc:
        'Телефонуңуздун камерасы менен QR-кодду сканерлеңиз же баскыч аркылуу чатка дароо өтүңүз.',
      whatsappBtn: 'WhatsApp’ка жазуу',
      whatsappQrAlt: 'DAAM HOUSE WhatsApp Business QR-коду',
    },
    form: {
      title: 'Буюртма берүү',
      subtitle:
        'Тамактарды жана сумманы текшерип, күнүн, убактысын жана дарегин көрсөтүңүз — өтүнмө WhatsApp аркылуу бизге келет.',
      nameLabel: 'Атыңыз',
      namePlaceholder: 'Сизге кантип кайрылалы',
      phoneLabel: 'Телефонуңуз',
      phonePlaceholder: '+996 (___) __-__-__',
      messageLabel: 'Кошумча (милдеттүү эмес)',
      messagePlaceholder:
        'Буюртма боюнча каалоолор, коноктордун саны, курьер үчүн белги',
      insertCartBtn: 'Себеттеги тамактарды кошуу',
      submitBtn: 'Буюртманы тариздеп, төлөмгө өтүү',
      helperNote:
        'Баскычты баскандан кийин сумма менен QR-код чыгат. Төлөп, буюртманы чек менен WhatsApp’ка жөнөтүңүз.',
      errorRequired: 'Байланыш үчүн атыңызды жана телефон номериңизди жазыңыз.',
      defaultMessage: 'Кайра байланыш жана меню тандоо боюнча суроо.',
      submittedTitle: (id) => `${id} буюртмасы WhatsApp’та ачылды — ал жерден «Жөнөтүү» басыңыз`,
      submittedTime: (time) => `Убактысы: ${time}`,
      sendToWhatsappBtn: 'WhatsApp ачылбадыбы? Бул жерди басыңыз',
      newLeadBtn: 'Жаңы буюртма',
    },
    orderSummary: {
      title: 'Сиздин буюртмаңыз жана баасы',
      clearBtn: 'Тазалоо',
      emptyTitle: 'Буюртма азырынча бош',
      emptyDesc:
        'Жогорудагы менюдан керектүү салаттарды, закускаларды, боорсокту, сеттерди же жемиш чайларын белгилеңиз — алар дароо баа эсеби менен ушул жерге түшөт.',
      goToMenuBtn: 'Менюга өтүү',
      totalKnownLabel: 'Баасы көрсөтүлгөндөр боюнча жалпы',
      totalRequestVal: 'Суроо боюнча',
      partialNote:
        'Буюртмада баасы суроо боюнча позициялар бар — так сумманы макулдашууда ырастайбыз.',
      unpricedOnlyNote:
        'Тандалган позициялардын баасы курамына жана өлчөмүнө жараша буюртманы ырастаганда эсептелет.',
      dockPrefix: 'Буюртмада',
      dockAction: 'Тариздөө',
      dockOpenList: 'Тизме',
      countLabel: (count) => `${count} позиция`,
    },
    modal: {
      closeAria: 'Терезени жабуу',
      chooseFormat: 'Өлчөмүн тандаңыз',
      priceConfirmedOnOrder: 'Баасы буюртманы ырастоо учурунда такталат.',
      ingredientsTitle: 'Техкарта боюнча курамы',
      costLabel: 'Баасы',
      onRequestShort: 'Суроо боюнча',
      addBtn: 'Буюртмага кошуу',
      decreaseAria: 'Санын азайтуу',
      increaseAria: 'Санын көбөйтүү',
    },
    cart: {
      dialogAria: 'Буюртма себети',
      title: 'Сиздин буюртмаңыз',
      closeAria: 'Себетти жабуу',
      emptySubtitle: 'Себет азырынча бош',
      countSubtitle: (count) => `Тандалган позициялар: ${count}`,
      emptyTitle: 'Дасторкон үчүн тамактарды тандаңыз',
      emptyDesc:
        '1 кг салаттарды, закускаларды, боорсокту, сеттерди же жемиш чайларын кошуңуз, андан кийин күнүн, убактысын көрсөтүп, буюртманы WhatsApp’ка жөнөтүңүз.',
      goToMenuBtn: 'Менюга өтүү',
      removeAria: (name) => `${name} өчүрүү`,
      byCalculation: 'Эсептөө боюнча',
      clearBtn: 'Тизмени тазалоо',
      preliminaryLabel: 'Болжолдуу сумма',
      calculationByComposition: 'Курамына жараша эсептелет',
      unpricedWithTotalNote:
        'Тизмеде баасы суроо боюнча позициялар бар — так сумманы макулдашууда ырастайбыз.',
      unpricedOnlyNote:
        'Тандалган позициялардын так баасын буюртманы макулдашуу учурунда ырастайбыз.',
      submitOrderBtn: 'Өтүнмөнү тариздөө',
      sendWhatsappBtn: 'Буюртманы тариздеп, төлөмгө өтүү',
      payCardBtn: 'Карта менен төлөө',
      payCardLoading: 'Төлөм ачылууда…',
      payCardTestNote: 'Тест режими: акча чегерилбейт. Тест картасы 4242 4242 4242 4242.',
      payCardOnlyPriced: 'Себеттеги бардык позициялардын баасы көрсөтүлгөндө карта менен төлөөгө болот.',
      paymentSuccess: 'Төлөм өттү (тест режими). Жөнөтүү убактысын тактоо үчүн сиз менен байланышабыз.',
      paymentCancel: 'Төлөм жокко чыгарылды. Себетти кайра чогултуп же буюртманы WhatsApp аркылуу жөнөтсөңүз болот.',
      mobileBarCount: (count) => `Буюртмада: ${count}`,
      mobileBarAction: 'Тариздөө',
    },
    payment: {
      title: 'QR-код аркылуу төлөө',
      steps: [
        'Сайтта буюртма чогултуп, күнүн, убактысын жана дарегин көрсөтүңүз.',
        'Буюртманын суммасын банк тиркемесинде QR-код аркылуу төлөңүз.',
        'Буюртманы жана чекти WhatsApp’ка жөнөтүңүз — биз ырастайбыз.',
      ],
      qrAlt: 'DAAM HOUSE буюртмасын Demir Bank аркылуу төлөө үчүн QR-код',
      cartNote: 'Буюртма менеджер менен макулдашылгандан кийин QR-код аркылуу төлөнөт.',
      lockedText: 'Сумма менен QR-код буюртманы тариздегенден кийин чыгат: тамактарды тандап, жогорудагы форманы толтуруңуз.',
      reminderTitle: 'Чекти жөнөтүүнү унутпаңыз',
      reminderText:
        'Төлөгөндөн кийин чекти сөзсүз WhatsApp’ка, буюртмаңыз турган чатка жөнөтүңүз. Ошентип төлөмдү дароо көрүп, буюртманы ишке беребиз.',
    },
    orderMessage: {
      greeting: 'Саламатсызбы! Буюртма бергим келет:',
      priceOnRequest: 'баасы суроо боюнча',
      partialTotal: (sum) =>
        `\nБаасы көрсөтүлгөн позициялар боюнча: ${sum} (+ кошумча эсептелүүчү позициялар).`,
      fullTotal: (sum) => `\nБолжолдуу сумма: ${sum}.`,
      askCalculation: '\nТандалган позициялардын баасын эсептеп берүүңүздү суранам.',
      clientNoteLabel: 'Кардардын кошумчасы:',
      setInquiry: (code, name, guests) =>
        `Саламатсызбы! ${code} «${name}» (${guests}) тууралуу билгим келет.\nИш-чаранын күнү жана курамы боюнча каалоолор: `,
      leadWhatsappHeader: (id, name, phone, message) =>
        `Өтүнмө ${id}\nАты: ${name}\nТелефон: ${phone}\n\n${message}`,
    },
    done: {
      title: (id) => `${id} буюртмасы даярдалды`,
      amountLabel: 'Төлөнүүчү сумма:',
      unpricedNote: 'Буюртмада баасы суроо боюнча позициялар бар — жалпы сумманы WhatsApp’та ырастайбыз.',
      paidLine: 'QR-код аркылуу төлөдүм, чекти кийинки билдирүү менен жөнөтөм.',
      orderTitle: '1-кадам. Буюртманы WhatsApp’ка жөнөтүңүз',
      orderText: 'WhatsApp буюртмаңыз менен ачылдыбы? Биз аны алышыбыз үчүн ал жерден «Жөнөтүү» басыңыз. Ачылбаса, төмөнкү баскычты басыңыз.',
      payTitle: '2-кадам. QR-код аркылуу төлөңүз',
      sendTitle: '3-кадам. Төлөгөндөн кийин чекти жөнөтүңүз',
      sendText: 'Төлөдүңүзбү? Ушул баракка кайтып, төмөнкү баскычты басыңыз: төлөм жөнүндө белги менен WhatsApp ачылат, ал жерден «Жөнөтүү» басып, андан кийин чектин скриншотун жөнөтүңүз.',
      sendBtn: 'Төлөдүм, чекти WhatsApp’ка жөнөтүү',
      sendUnpaidBtn: 'Буюртманы WhatsApp’ка жөнөтүү',
      paidStatus: '[ТӨЛӨМ ТЕКШЕРҮҮДӨ] Төлөдүм, чекти кийинки билдирүү менен жөнөтөм',
      unpaidStatus: '[ТӨЛӨНӨ ЭЛЕК]',
      step2Text: (sum) => `${sum} төлөңүз. Телефондон банкыңызды басыңыз — тиркеме дароо DAAM HOUSE алуучусу менен ачылат. Компьютерден QR-кодду телефондун камерасы менен сканерлеңиз.`,
      step2TextNoSum: 'Сумманы WhatsApp’та ырастайбыз, андан кийин банк тиркемесинде QR-кодду сканерлеп төлөңүз.',
      bankAppBtn: 'Банк тиркемесинде төлөө',
      bankAppCallout: '👇 Төлөө үчүн банкыңызды басыңыз',
      bankAppHint: 'Башка банк (Optima24, KICB, DemirBank ж.б.): «Башка банк» баскычын басыңыз — QR-код галереяга сакталат. Банкыңыздын тиркемесин ачып → «QR менен төлөө» → галереядан сүрөттү тандаңыз. Алуучу — DAAM HOUSE.',
      otherBankBtn: 'Башка банк',
      saveQrBtn: 'QR-кодду галереяга сактоо',
      saveQrHint: 'Банк баскычы ачылбаса: QR-кодду сактап, банкыңыздын тиркемесин ачыңыз → «QR менен төлөө» → галереядан сүрөттү тандаңыз.',
      payCommentHint: (code) => `Төлөмдүн комментарийине буюртманын номерин жазыңыз: ${code}. Ошондо төлөмүңүздү дароо табабыз.`,
      detailsTitle: 'Сиздин буюртмаңыз',
    },
    footer: {
      tagline: 'Бүт дасторкон даяр · Бишкек',
    },
  },
};
