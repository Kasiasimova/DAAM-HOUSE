import { useEffect, useRef } from 'react';
import { BRAND_ASSETS, DishItem, FormatOption, SHOWS_OTHER_DISH, formatSom } from '../data/menu';
import { Language, TRANSLATIONS } from '../i18n/translations';

interface PhotoVideoProps {
  lang: Language;
  dishes: DishItem[];
  onOpenDish: (dish: DishItem) => void;
}

const TEXT = {
  ru: { title: 'Фото и видео блюд', sub: 'Нажмите на фото, чтобы увидеть его крупно, состав и цену.', from: 'от' },
  ky: { title: 'Тамактардын сүрөтү жана видеосу', sub: 'Чоңойтуп көрүү, курамын жана баасын билүү үчүн сүрөттү басыңыз.', from: 'баштап' },
};

const price = (formats: FormatOption[], lang: Language) => {
  const list = formats.flatMap((f) => (f.price === null ? [] : [f.price]));
  if (!list.length) return TRANSLATIONS[lang].menu.priceOnRequestShort;
  const min = formatSom(Math.min(...list));
  if (list.length === 1) return min;
  return lang === 'ky' ? `${min} ${TEXT.ky.from}` : `${TEXT.ru.from} ${min}`;
};

// Видео играет, только пока его видно
function Clip({ src, poster, title }: { src: string; poster: string; title: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = video.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) el.play().catch(() => undefined);
      else el.pause();
    }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <figure className="photos-video">
      <video ref={video} src={src} poster={poster} muted loop playsInline controls preload="none" aria-label={title} />
      <figcaption>{title}</figcaption>
    </figure>
  );
}

export function PhotoVideo({ lang, dishes, onOpenDish }: PhotoVideoProps) {
  const t = TEXT[lang];

  return (
    <section id="photos" className="photos">
      <div className="photos-in">
        <h2>{t.title}</h2>
        <p>{t.sub}</p>
        <div className="photos-grid">
          {BRAND_ASSETS.videos.map((v) => <Clip key={v.src} src={v.src} poster={v.poster} title={v.title[lang]} />)}
          {dishes.filter((d) => d.image && !SHOWS_OTHER_DISH.has(d.id)).map((d) => (
            <button key={d.id} type="button" onClick={() => onOpenDish(d)}>
              <img src={d.image} alt={d.name[lang]} loading="lazy" />
              <span>{d.name[lang]}</span>
              <strong>{price(d.formats, lang)}</strong>
            </button>
          ))}
        </div>
        <div className="photos-serving">
          {BRAND_ASSETS.servingPhotos.map((src) => <img key={src} src={src} alt={TRANSLATIONS[lang].menu.servingAlt} loading="lazy" />)}
        </div>
      </div>
    </section>
  );
}
