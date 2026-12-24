import { useEffect, useRef } from 'react';
import { BRAND_ASSETS } from '../data/menu';
import { Language, TRANSLATIONS } from '../i18n/translations';

const TITLE = {
  ru: 'Как мы готовим и подаём',
  ky: 'Кантип даярдап, тартуулайбыз',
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

export function KitchenVideo({ lang }: { lang: Language }) {
  return (
    <section id="photos" className="photos">
      <div className="photos-in">
        <h2>{TITLE[lang]}</h2>
        <div className="photos-grid">
          {BRAND_ASSETS.videos.map((v) => <Clip key={v.src} src={v.src} poster={v.poster} title={v.title[lang]} />)}
          <div className="photos-serving">
            {BRAND_ASSETS.servingPhotos.map((src) => <img key={src} src={src} alt={TRANSLATIONS[lang].menu.servingAlt} loading="lazy" />)}
          </div>
        </div>
      </div>
    </section>
  );
}
