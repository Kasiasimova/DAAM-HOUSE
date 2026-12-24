import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Clock, List, Minus, Plus, X, Zap } from 'lucide-react';
import {
  BRAND_ASSETS, DishItem, FormatOption, HOW_IT_WORKS_STEPS, MenuSectionTab, SHOWS_OTHER_DISH, SHOW_POWER_NOTICE, formatSom,
} from '../data/menu';
import { Language, TRANSLATIONS } from '../i18n/translations';
import { RECIPES, TEA_GARNISH } from '../three/recipes';
import type { SceneApi, SceneItem } from '../three/scene';
import { CartItem } from '../types';

interface MenuFilmProps {
  lang: Language;
  groups: { id: MenuSectionTab; items: DishItem[]; note: string }[];
  cart: CartItem[];
  getItemKey: (id: string, label: string) => string;
  getActiveFormat: (dish: DishItem) => FormatOption;
  onSelectFormat: (dish: DishItem, format: FormatOption) => void;
  onAdd: (dish: DishItem, format: FormatOption) => void;
  onQty: (key: string, delta: number) => void;
  onOpenDish: (dish: DishItem) => void;
}

const HERO_ID = 'salad-apelsinka';
const TEAS_ID = 'teas';
const UI = {
  ru: { all: 'Все блюда', close: 'Закрыть список', composition: 'Состав', photo: 'Фото блюда', teas: 'Замороженные фруктовые чаи', sections: 'Разделы меню' },
  ky: { all: 'Бардык тамактар', close: 'Тизмени жабуу', composition: 'Курамы', photo: 'Тамактын сүрөтү', teas: 'Тоңдурулган жемиш чайлары', sections: 'Меню бөлүмдөрү' },
};

function webglWorks(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}

export function MenuFilm(props: MenuFilmProps) {
  const { lang, groups, cart, getItemKey, getActiveFormat, onSelectFormat, onAdd, onQty, onOpenDish } = props;
  const t = TRANSLATIONS[lang];
  const ui = UI[lang];
  const [flat, setFlat] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [tea, setTea] = useState(0);
  const [current, setCurrent] = useState<string>('');
  const [scene, setScene] = useState<string>(HERO_ID);
  const [shown, setShown] = useState<string[]>([]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const apiRef = useRef<SceneApi | null>(null);

  // «Апельсинка» открывает сайт, поэтому в меню она идёт первой
  const ordered = useMemo(
    () =>
      groups
        .filter((g) => g.items.length > 0)
        .map((g) => ({ ...g, items: [...g.items].sort((a, b) => Number(b.id === HERO_ID) - Number(a.id === HERO_ID)) })),
    [groups],
  );
  // Чаи по 50 сом показываем одним слайдом, остальное — по одному блюду на слайд
  const isTea = (d: DishItem) => d.categoryTab === 'drinks' && !RECIPES[d.id];
  const teas = useMemo(() => ordered.flatMap((g) => g.items).filter(isTea), [ordered]);

  const sceneItems = useMemo<SceneItem[]>(() => {
    const list: SceneItem[] = [];
    let teasDone = false;
    for (const d of ordered.flatMap((g) => g.items)) {
      if (isTea(d)) {
        if (!teasDone) list.push({ id: TEAS_ID, kind: 'cubes', images: teas.map((x) => x.image ?? ''), garnish: teas.map((x) => TEA_GARNISH[x.id] ?? []) });
        teasDone = true;
        continue;
      }
      const recipe = RECIPES[d.id] ?? { kind: 'photo' as const, layers: [] };
      list.push({
        id: d.id, kind: recipe.kind, recipe, images: [d.image ?? BRAND_ASSETS.logo],
        first: d.id === HERO_ID,
      });
    }
    list.push({ id: 'how-it-works', kind: 'fan', images: [...BRAND_ASSETS.servingPhotos] });
    return list;
  }, [ordered, teas]);
  const sceneKey = sceneItems.map((s) => s.id).join();

  useEffect(() => {
    if (!webglWorks()) {
      setFlat(true);
      return;
    }
    let dead = false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    import('../three/scene')
      .then(({ createScene }) => {
        if (dead || !canvasRef.current) return;
        const bound = sceneItems.flatMap((item) => {
          const el = document.querySelector<HTMLElement>(`[data-scene="${item.id}"]`);
          return el ? [{ item, el }] : [];
        });
        apiRef.current = createScene(canvasRef.current, bound, { reduced });
        (window as unknown as { __film?: SceneApi }).__film = apiRef.current;
      })
      .catch(() => setFlat(true));
    return () => {
      dead = true;
      apiRef.current?.dispose();
      apiRef.current = null;
    };
    // Сцена пересобирается, только если поменялся набор блюд
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneKey]);

  const hasCart = cart.length > 0;
  useEffect(() => {
    apiRef.current?.resize();
  }, [hasCart]);

  useEffect(() => {
    apiRef.current?.focus(TEAS_ID, tea);
  }, [tea]);

  // Какой раздел сейчас на экране
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-group]'));
    const scenes = Array.from(document.querySelectorAll<HTMLElement>('[data-scene]'));
    const update = () => {
      const at = scenes.find((el) => {
        const r = el.getBoundingClientRect();
        return r.top < window.innerHeight * 0.55 && r.bottom > window.innerHeight * 0.55;
      });
      if (at?.dataset.scene) setScene(at.dataset.scene);
      const mid = window.innerHeight / 2;
      const on = els.find((el) => {
        const r = el.getBoundingClientRect();
        return r.top < mid && r.bottom > mid;
      });
      setCurrent(on?.dataset.group ?? '');
    };
    update();
    // Высота страницы меняется и без прокрутки: загрузились стили, открыли объявление
    const ro = new ResizeObserver(update);
    ro.observe(document.body);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [sceneKey]);

  // Фото блюда на заднем фоне: новое проявляется поверх прошлого
  const backdropOf = (id: string) => {
    if (id === TEAS_ID) return teas[tea]?.image ?? '';
    if (SHOWS_OTHER_DISH.has(id)) return '';
    return ordered.flatMap((g) => g.items).find((d) => d.id === id)?.image ?? '';
  };
  const backdrop = backdropOf(scene);
  useEffect(() => {
    setShown((prev) => (prev[prev.length - 1] === backdrop ? prev : [...prev.filter((s) => s !== backdrop), backdrop].slice(-2)));
  }, [backdrop]);

  // Объявление раскрыто всегда, поэтому первый экран подстраивается под его высоту
  const noticeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = noticeRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => el.parentElement?.style.setProperty('--notice', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const tabsRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = tabsRef.current;
    const tab = nav?.querySelector<HTMLElement>('[aria-current]');
    if (nav && tab) nav.scrollTo({ left: tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
  }, [current]);

  useEffect(() => {
    if (!listOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setListOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [listOpen]);

  const jump = (id: string) => {
    setListOpen(false);
    const el = document.getElementById(id);
    if (!el) return;
    // Сразу к моменту, когда продукты уже зависли слоями
    const y = el.getBoundingClientRect().top + window.scrollY + Math.max(0, el.offsetHeight - window.innerHeight) * 0.36;
    window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
  };

  const addAndBump = (dish: DishItem, format: FormatOption) => {
    onAdd(dish, format);
    apiRef.current?.bump(isTea(dish) ? TEAS_ID : dish.id);
  };

  const buyControl = (dish: DishItem, compact = false): ReactNode => {
    const f = getActiveFormat(dish);
    const key = getItemKey(dish.id, f.label);
    const inCart = cart.find((c) => c.key === key);
    const name = dish.name[lang];
    return inCart ? (
      <div className="stepper">
        <button type="button" onClick={() => onQty(key, -1)} aria-label={t.menu.decreaseQtyAria(name)}><Minus /></button>
        <span aria-live="polite">{inCart.quantity}</span>
        <button type="button" onClick={() => { onQty(key, 1); apiRef.current?.bump(isTea(dish) ? TEAS_ID : dish.id); }} aria-label={t.menu.increaseQtyAria(name)}><Plus /></button>
      </div>
    ) : (
      <button type="button" className={compact ? 'buy buy-s' : 'buy'} onClick={() => addAndBump(dish, f)} aria-label={`${t.menu.addToOrder}: ${name}`}>
        <Plus aria-hidden="true" />
        <span>{t.menu.addToOrder}</span>
      </button>
    );
  };

  const dishPanel = (dish: DishItem) => {
    const active = getActiveFormat(dish);
    const name = dish.name[lang];
    return (
      <div className="panel">
        <h3>{name}</h3>
        <p className="desc">{dish.shortDescription[lang]}</p>
        <p className="comp"><b>{ui.composition}:</b> {dish.ingredients[lang].join(', ')}</p>
        {dish.note && <p className="note">{dish.note[lang]}</p>}
        <div className="formats" role="group" aria-label={t.modal.chooseFormat}>
          {dish.formats.map((f) => (
            <button key={f.label} type="button" aria-pressed={f.label === active.label} onClick={() => onSelectFormat(dish, f)}>
              <span>{lang === 'ky' && f.labelKy ? f.labelKy : f.label}</span>
              <strong>{f.price !== null ? formatSom(f.price) : t.menu.priceOnRequestShort}</strong>
            </button>
          ))}
        </div>
        <div className="row">
          {buyControl(dish)}
          {SHOWS_OTHER_DISH.has(dish.id) ? (
            <button type="button" className="ghost ghost-text" onClick={() => onOpenDish(dish)} aria-label={t.menu.detailsAria(name)}>
              {ui.composition}
            </button>
          ) : dish.image && (
            <button type="button" className="shot" onClick={() => onOpenDish(dish)} aria-label={t.menu.detailsAria(name)}>
              <img src={dish.image} alt={name} loading="lazy" />
              <span>{ui.photo}</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  const flatStage = (src: string, alt: string) => (flat ? <div className="flat"><img src={src} alt={alt} loading="lazy" /></div> : null);

  const renderDish = (dish: DishItem): ReactNode => {
    if (isTea(dish)) {
      if (dish !== teas[0]) return null;
      return (
        <section key={TEAS_ID} id={TEAS_ID} data-scene={TEAS_ID} data-group={dish.categoryTab} className="slide slide-tea">
          <div className="pin">
            {flatStage(teas[tea].image ?? '', teas[tea].name[lang])}
            <div className="panel">
              <h3>{ui.teas}</h3>
              <ul className="teas">
                {teas.map((d, i) => (
                  <li key={d.id} data-on={i === tea || undefined}>
                    <button type="button" className="tea" onClick={() => setTea(i)} aria-pressed={i === tea}>
                      <span>{d.name[lang]}</span>
                      <small>{d.ingredients[lang].join(', ')}</small>
                    </button>
                    <strong>{d.formats[0].price !== null ? formatSom(d.formats[0].price) : t.menu.priceOnRequestShort}</strong>
                    {buyControl(d, true)}
                  </li>
                ))}
              </ul>
              <button type="button" className="ghost" onClick={() => onOpenDish(teas[tea])}>
                {teas[tea].image && <img src={teas[tea].image} alt="" />}
                <span>{ui.photo}: {teas[tea].name[lang]}</span>
              </button>
            </div>
          </div>
        </section>
      );
    }
    if (dish.id === HERO_ID) {
      return (
        <section key={dish.id} data-scene={dish.id} className="slide slide-hero">
          <div className="pin pin-hero">
            {flatStage(dish.image ?? '', dish.name[lang])}
            <div className="panel hero">
              <h1>{t.hero.title.replace(/1 кг/g, '1\u00a0кг')}</h1>
              <p className="desc full">{t.hero.subtitle}</p>
              <p className="desc short">{t.hero.facts}</p>
              <p className="pre"><Clock aria-hidden="true" /> {t.hero.preorder}</p>
              <div className="row">
                <button type="button" className="buy" onClick={() => jump(dish.id)}>
                  <span>{t.hero.primaryCta}</span><ArrowRight aria-hidden="true" />
                </button>
                <a className="ghost" href="#contacts">{t.hero.secondaryCta}</a>
              </div>
            </div>
          </div>
          <div id={dish.id} data-group={dish.categoryTab} className="slide-inner">
            <span id="menu" className="menu-mark" />
            <div className="pin">{dishPanel(dish)}</div>
          </div>
        </section>
      );
    }
    return (
      <section key={dish.id} id={dish.id} data-scene={dish.id} data-group={dish.categoryTab} className="slide">
        <div className="pin">
          {flatStage(dish.image ?? '', dish.name[lang])}
          {dishPanel(dish)}
        </div>
      </section>
    );
  };

  return (
    <div className={flat ? 'film film-flat' : 'film'}>
      {SHOW_POWER_NOTICE && (
        <div className="power" role="note" ref={noticeRef}>
          <Zap aria-hidden="true" />
          <p><b>{t.notice.title}.</b> {t.notice.text} <b>{t.notice.promise}</b></p>
        </div>
      )}
      <div className="backdrop" aria-hidden="true">
        {shown.map((src) => src && <img key={src} src={src} alt="" data-on={src === backdrop || undefined} />)}
      </div>
      <canvas ref={canvasRef} aria-hidden="true" />

      <div>
        {ordered.map((g) => (
          <div key={g.id} id={`menu-${g.id}`}>
            {g.items.map(renderDish)}
          </div>
        ))}
      </div>

      <section id="how-it-works" data-scene="how-it-works" className="slide slide-how">
        <div className="pin">
          {flatStage(BRAND_ASSETS.servingPhotos[0], t.menu.servingAlt)}
          <div className="panel">
            <h2>{t.howItWorks.title}</h2>
            <ol className="steps">
              {HOW_IT_WORKS_STEPS.map((s) => (
                <li key={s.number}><h3>{s.title[lang]}</h3><p>{s.description[lang]}</p></li>
              ))}
            </ol>
            <p className="note">{t.menu.servingCaption}</p>
          </div>
        </div>
      </section>

      <nav ref={tabsRef} className={current ? 'tabs on' : 'tabs'} aria-label={ui.sections}>
        <button type="button" className="all" aria-label={ui.all} onClick={() => setListOpen(true)}><List aria-hidden="true" /> <span>{ui.all}</span></button>
        {ordered.map((g) => (
          <button key={g.id} type="button" aria-current={current === g.id || undefined}
            onClick={() => jump(isTea(g.items[0]) ? TEAS_ID : g.items[0].id)}>
            {g.id === 'drinks' ? (lang === 'ky' ? 'Чайлар' : 'Чаи') : t.menu.groupTitles[g.id]}
          </button>
        ))}
      </nav>

      {listOpen && (
        <div className="list" role="dialog" aria-modal="true" aria-label={ui.all}>
          <div className="list-in">
            <header>
              <h2>{ui.all}</h2>
              <button type="button" className="x" onClick={() => setListOpen(false)} aria-label={ui.close} autoFocus><X /></button>
            </header>
            {ordered.map((g) => (
              <div key={g.id}>
                <h3>{t.menu.groupTitles[g.id]}</h3>
                <ul>
                  {g.items.map((d) => (
                    <li key={d.id}>
                      <button type="button" onClick={() => { if (isTea(d)) { setTea(teas.indexOf(d)); jump(TEAS_ID); } else jump(d.id); }}>
                        <span>{d.name[lang]}</span>
                        <span className="p">{d.formats.map((f) => (f.price !== null ? formatSom(f.price) : t.menu.priceOnRequestShort)).join(' / ')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
