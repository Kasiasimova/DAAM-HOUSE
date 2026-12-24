import {
  CircleGeometry,  AmbientLight, BufferAttribute, CanvasTexture, Color, DirectionalLight, DoubleSide, Group,
  InstancedBufferAttribute, InstancedBufferGeometry, LatheGeometry, LinearMipmapLinearFilter, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, NoColorSpace, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  Scene, ShaderMaterial, SRGBColorSpace, Texture, TextureLoader, TorusGeometry, Vector2, Vector3,
  WebGLRenderer,
  AdditiveBlending, BufferGeometry, Points, BackSide, FrontSide, DynamicDrawUsage, Shape, ExtrudeGeometry,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import atlas from './atlas.json';
import atlasPremium from './atlas-premium.json';
import type { Recipe, SpriteName } from './recipes';

/** Один «слайд» сцены, привязанный к секции страницы. */
export interface SceneItem {
  id: string;
  kind: 'bowl' | 'cake' | 'basket' | 'bottles' | 'photo' | 'cubes' | 'fan';
  recipe?: Recipe;
  images?: string[];
  /** cubes: что кружит вокруг каждого кубика */
  garnish?: SpriteName[][];
  /** Первый слайд: начинается ещё на первом экране */
  first?: boolean;
}

export interface SceneApi {
  resize(): void;
  focus(id: string, index: number): void;
  bump(id: string): void;
  dispose(): void;
}

type Rects = Record<SpriteName, [number, number, number, number][]>;
const PREMIUM = atlasPremium.rects as unknown as Rects;
const RECTS = { ...(atlas.rects as unknown as Rects), ...PREMIUM };
/** Высота кусочка в сцене (радиус чаши 1.62) */
const SIZE: Partial<Record<SpriteName, number>> = {
  arugula: 2.1, noodle: 2.1, cheese: 1.95, oil: 1.05, soy: 1.05, mayo: 1.05, pomsauce: 1.05, sesame: 1.0,
  lettuce: 1.3, tomato: 0.98, cucumber: 0.9, onion: 0.95, onionw: 0.95, pepper: 1.0, egg: 0.86, chicken: 1.0, meat: 0.92, feta: 0.66,
  mozzarella: 0.72, beet: 0.7, potato: 0.64, carrot: 0.66, pickle: 0.68, sausage: 0.8, bologna: 0.7, herring: 0.86,
  eggplant: 0.74, zucchini: 1.2, broccoli: 0.8, crouton: 0.66, orange: 0.9, olive: 0.46, pea: 0.56, garlic: 0.46, dill: 0.95,
  salmon: 0.88, jelly: 0.6, spinach: 0.95, cherry: 0.66,
  mandarin: 0.74, orangew: 0.88, appler: 0.88, appleg: 0.86, pear: 0.98, grapeg: 1.05, grapeb: 1.05, kiwi: 0.66, banana: 1.2,
  pineapple: 1.75, grapefruit: 0.96, lemonw: 0.76, parmesan: 0.78, gouda: 0.82, dorblu: 0.82, chechil: 0.84, walnut: 0.56,
  cracker: 0.62, stick: 0.9, honey: 0.86, zucroll: 0.86, rollg: 0.8, rollo: 0.8, rollb: 0.8, boorsok: 0.72, pumpkin: 0.6,
  apricot: 0.56, prune: 0.54, appledry: 0.66, hibiscus: 0.72, raspberry: 0.52, buckthorn: 0.86, currant: 0.76, lemon: 0.68, mint: 0.72,
  ginger: 0.74, cinnamon: 0.78, appleslice: 0.68, cranberry: 0.66, orangeslice: 0.74, dipper: 0.95,
};
const FLY_COUNT: Partial<Record<SpriteName, number>> = {
  arugula: 2, noodle: 2, cheese: 2, oil: 1, soy: 1, mayo: 1, pomsauce: 1, sesame: 2, lettuce: 4, tomato: 4, cucumber: 5,
  onion: 4, onionw: 4, pepper: 4, egg: 4, chicken: 4, meat: 4, feta: 6, mozzarella: 5, beet: 6, potato: 6, carrot: 6, pickle: 5,
  sausage: 5, bologna: 6, herring: 5, eggplant: 6, zucchini: 4, broccoli: 5, crouton: 6, orange: 5, olive: 7, pea: 6, garlic: 5,
  dill: 4, salmon: 5, jelly: 7, spinach: 5, cherry: 6, pumpkin: 9,
};
/** Сколько штук каждого продукта летит в сете */
const PAIR_COUNT: Partial<Record<SpriteName, number>> = {
  pineapple: 1, banana: 1, grapeg: 2, honey: 1, pear: 2, appler: 3, grapefruit: 2, orangew: 2, mandarin: 4, kiwi: 3, lemonw: 2, olive: 9, walnut: 5, feta: 10, mozzarella: 6, parmesan: 4, gouda: 4, dorblu: 4, cracker: 4,
};
const WIDE = new Set<SpriteName>(['oil', 'soy', 'mayo', 'pomsauce', 'sesame']);
const SAUCE = new Set<SpriteName>(['oil', 'soy', 'mayo', 'pomsauce']);
/** Вырезаны целой горкой, а не по одному кусочку */
const CLUSTER = new Set<SpriteName>(['arugula', 'noodle', 'cheese']);
const UPRIGHT = new Set<SpriteName>(['arugula', 'oil', 'soy', 'mayo', 'pomsauce', 'chicken', 'zucroll', 'rollg', 'rollo', 'rollb', 'pineapple', 'honey', 'bottle', 'pear', 'dipper']);

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Piece {
  uv: [number, number, number, number];
  w: number;
  h: number;
  rot: number;
  spin: number;
  shade: number;
  /** покой в чаше */
  rest: Vector3;
  /** место в разлетевшемся слое; null — кусочек всегда лежит в чаше */
  open: Vector3 | null;
  from: Vector3;
  delay: number;
  fadeAtRest: boolean;
  phase: number;
  /** из какого атласа */
  prem: number;
  /** насколько кусочек кувыркается в объёме */
  tumble: number;
  /** бутылка: её номер в ряду */
  bottle?: number;
}
interface Built {
  item: SceneItem;
  el: HTMLElement;
  group: Group;
  pieces: Piece[];
  tiles: Mesh[];
  cake?: Group;
  /** снимок корзины с фруктами, проступает, когда они легли */
  full?: Mesh;
  /** зелёная крышка контейнера: у салата встаёт сзади, под тортом служит дном */
  lid?: Mesh;
  /** прозрачный верх, который накрывает торт */
  dome?: Group;
  garnish?: (ReturnType<typeof makePiece> & { shade: number })[][];
  focus: number;
  bump: number;
  loaded: boolean;
}

/** Контейнер Daam House: низкий и широкий, в четыре с лишним раза шире своей высоты */
const RIM_Y = 0.86;
const LIP_R = 1.9;
const FLUTES = 44;

function makePiece(name: SpriteName, i: number, r: () => number): Pick<Piece, 'uv' | 'w' | 'h' | 'rot' | 'spin' | 'phase' | 'prem' | 'tumble'> {
  const list = RECTS[name];
  const [x, y, w, h] = list[i % list.length];
  const size = (SIZE[name] ?? 0.55) * (0.9 + r() * 0.22);
  const k = size / (WIDE.has(name) ? w / 2.1 : Math.max(w, h));
  const calm = UPRIGHT.has(name);
  const prem = name in PREMIUM;
  const [aw, ah] = (prem ? atlasPremium : atlas).size;
  // Продукты сняты лежащими горизонтально, поэтому сильно их не вращаем: слой читается как на съёмке
  const flat = !prem;
  return {
    uv: [x / aw, y / ah, w / aw, h / ah],
    w: w * k * (calm && !SAUCE.has(name) && i % 2 ? -1 : 1),
    h: h * k,
    rot: calm || flat ? (r() - 0.5) * 0.4 : (r() - 0.5) * 1.5,
    spin: calm ? 0.15 : (r() - 0.5) * (flat ? 1.5 : 2.4),
    phase: r() * 6.28,
    prem: prem ? 1 : 0,
    tumble: SAUCE.has(name) ? 0.12 : CLUSTER.has(name) ? 0.14 : calm || flat ? 0.26 : 0.55,
  };
}

function buildBowlPieces(item: SceneItem, seed: number): { pieces: Piece[] } {
  const r = rng(seed);
  const layers = item.recipe!.layers;
  const pieces: Piece[] = [];
  const n = layers.length;
  const isCake = item.kind === 'cake';
  const top = isCake ? 5.7 : 5.55;
  const bottom = isCake ? 2.35 : n === 1 ? 5.5 : item.recipe!.fill ? 2.1 : 1.75;
  const solids = layers.filter(([s]) => !SAUCE.has(s) && s !== 'sesame');

  // Содержимое чаши: каждый продукт своей группой, как на реальной подаче
  // Боорсок целиком висит в воздухе и ссыпается в контейнер
  const rain = item.recipe!.fill?.[0] === 'boorsok';
  const cloud = () => {
    const a = r() * 6.283, h = r(), rad = Math.sqrt(r()) * mix(1.15, 1.75, h);
    return new Vector3(Math.cos(a) * rad, mix(1.5, 4.9, h), Math.sin(a) * rad);
  };
  const flyIn = (y: number) => ({
    from: new Vector3((r() < 0.5 ? -1 : 1) * (2.4 + r() * 3.4), y + 1.5 + r() * 4, 1 + r() * 5), delay: r() * 0.5,
  });
  if (!isCake) {
    const inside: [SpriteName, number, SpriteName?][] = item.recipe!.fill ? [[item.recipe!.fill[0], 0]] : solids;
    const sector = (Math.PI * 2) / inside.length;
    inside.forEach(([name, , extra], si) => {
      const names: SpriteName[] = item.recipe!.fill ?? (extra ? [name, extra] : [name]);
      const a0 = si * sector + 0.5;
      const big = CLUSTER.has(name);
      const step = big ? 0.5 : clamp((SIZE[name] ?? 0.55) * 0.62, 0.26, 0.5);
      const maxTop = big ? 0.98 : 0.72;
      let k = 0;
      for (let rad = 0.22; rad < (big ? 1.28 : 1.4); rad += step) {
        const cnt = Math.max(1, Math.round((rad * sector) / step));
        for (let j = 0; j < cnt; j++) {
          const a = a0 + ((j + 0.5) / cnt) * sector + (r() - 0.5) * 0.1;
          const rr = rad + (r() - 0.5) * 0.12;
          const p = makePiece(names[k % names.length], k, r);
          const fit = Math.min(1, maxTop / Math.max(Math.abs(p.w), p.h));
          pieces.push({
            ...p, w: p.w * fit, h: p.h * fit, shade: 0.8 + r() * 0.2,
            rest: new Vector3(Math.cos(a) * rr, 0.7 + 0.36 * (1 - (rr / 1.6) ** 2) + r() * 0.08, Math.sin(a) * rr),
            open: rain ? cloud() : null, ...flyIn(1), fadeAtRest: false,
          });
          k++;
        }
      }
      // То, что видно сквозь стенку
      for (let lv = 0; lv < 2; lv++) {
        const y = 0.26 + lv * 0.26;
        const wall = [1.2, 1.32][lv];
        const cnt = Math.max(1, Math.round((wall * sector) / (big ? 0.4 : step)));
        for (let j = 0; j < cnt; j++) {
          const a = a0 + ((j + 0.5 + (lv % 2 ? 0.28 : -0.22) + (r() - 0.5) * 0.3) / cnt) * sector;
          const p = makePiece(names[k % names.length], k, r);
          const fit = Math.min(1, (big ? 0.62 : 0.52) / Math.max(Math.abs(p.w), p.h));
          pieces.push({
            ...p, w: p.w * fit, h: p.h * fit, rot: p.rot + (r() - 0.5) * 1.1, shade: rain ? 0.9 + r() * 0.1 : [0.62, 0.8][lv] + r() * 0.08,
            rest: new Vector3(Math.cos(a) * wall, Math.max(y + (r() - 0.35) * 0.18, p.h * fit * 0.5 + 0.02), Math.sin(a) * wall),
            open: rain && j % 2 ? cloud() : null, ...flyIn(0.4), fadeAtRest: false,
          });
          k++;
        }
      }
    });
  }

  layers.forEach(([name, , extra], li) => {
    const y = n === 1 ? bottom : mix(top, bottom, li / (n - 1));
    const names: SpriteName[] = extra ? [name, extra] : [name];
    const base = FLY_COUNT[name] ?? 7;
    const cnt = n > 6 ? Math.max(1, Math.round(base * 0.8)) : base;
    const si = solids.findIndex(([s]) => s === name);
    const R = SAUCE.has(name) || cnt === 1 ? 0 : name === 'arugula' || name === 'sesame' ? 0.32 : cnt <= 2 ? 0.55 : 1.02;
    for (let i = 0; i < cnt; i++) {
      const p = makePiece(names[i % names.length], i, r);
      // ровный круг с одним кусочком в середине: между кусочками остаётся воздух
      const ring = cnt >= 6 ? cnt - 1 : cnt;
      const a = (i / ring) * 6.283 + li * 1.3 + (r() - 0.5) * 0.3;
      const rad = i >= ring ? 0.1 : R * (0.86 + r() * 0.14);
      const open = new Vector3(Math.cos(a) * rad * 1.12, y + (r() - 0.5) * 0.2, Math.sin(a) * rad * 0.9);
      const sa = si < 0 ? r() * 6.28 : ((si + 0.2 + r() * 0.6) / solids.length) * Math.PI * 2 + 0.5;
      const sr = 0.25 + r() * 1.05;
      const rest = isCake ? new Vector3(open.x * 0.7, 1.5, open.z * 0.7)
        : new Vector3(Math.cos(sa) * sr, 0.94 + 0.34 * (1 - (sr / 1.6) ** 2) + r() * 0.1, Math.sin(sa) * sr);
      if (WIDE.has(name)) rest.set((r() - 0.5) * 0.3, 1.3, 0.1);
      const side = r() < 0.5 ? -1 : 1;
      pieces.push({
        ...p, shade: 1, rest, open,
        from: new Vector3(side * (2.6 + r() * 3.6), y + (r() - 0.3) * 4, 3 + r() * 5.5),
        delay: (li / n) * 0.35 + r() * 0.25,
        fadeAtRest: isCake || !!item.recipe!.fill || SAUCE.has(name),
      });
    }
  });
  return { pieces };
}

function buildPhotoPieces(item: SceneItem, seed: number, half: number): { pieces: Piece[] } {
  const r = rng(seed);
  const layers = item.recipe?.layers ?? [];
  const pieces: Piece[] = [];
  const n = layers.length;
  layers.forEach(([name, , extra], li) => {
    // Продукты висят группами вокруг фото блюда: сверху и снизу
    const cols = Math.ceil(n / 2);
    const row = li % 2;
    const col = Math.floor(li / 2);
    const x = cols === 1 ? (n === 1 ? 0 : 0) : mix(-1.55, 1.55, col / (cols - 1));
    const cy = row === 0 ? 2.75 + half + 0.5 : 2.75 - half - 0.5;
    const names: SpriteName[] = extra ? [name, extra] : [name];
    const cnt = Math.min(FLY_COUNT[name] ?? 5, 5);
    for (let i = 0; i < cnt; i++) {
      const p = makePiece(names[i % names.length], i, r);
      const a = i * 2.39996;
      const rad = cnt <= 2 ? 0.16 : 0.42 * Math.sqrt((i + 0.4) / cnt);
      const open = new Vector3(x + Math.cos(a) * rad * 1.25, cy + Math.sin(a) * rad * 0.8, 0.5 + r() * 0.9);
      const side = x === 0 ? (r() < 0.5 ? -1 : 1) : Math.sign(x);
      pieces.push({
        ...p, w: p.w * 0.86, h: p.h * 0.86, shade: 1, open,
        rest: new Vector3(x * 0.35, 2.75 + (r() - 0.5) * 0.6, -0.7),
        from: new Vector3(side * (3 + r() * 3), cy + (r() - 0.5) * 3, 4 + r() * 4),
        delay: r() * 0.4, fadeAtRest: true,
      });
    }
  });
  return { pieces };
}

/**
 * Корзина снята целиком (korzina.webp) и пустой (korzina-pustaya.webp), 1024 на 1280 точек.
 * Где на снимке лежит каждый фрукт: центр, наибольшая сторона, наклон. Туда он и прилетает.
 */
const BASKET_W = 3.5;
const BASKET_PX = 1024;
const BASKET_SPOTS: [name: SpriteName, x: number, y: number, size: number, rot: number, view: number][] = [
  ['pineapple', 285, 325, 640, 0.06, 0], ['appler', 475, 365, 180, 0, 0], ['grapefruit', 705, 392, 275, 0, 0], ['mandarin', 855, 440, 150, 0, 0],
  ['pear', 165, 545, 285, 0.12, 1], ['banana', 480, 540, 470, -1.05, 0], ['appleg', 790, 530, 200, 0, 0], ['pear', 915, 630, 270, -0.15, 1],
  ['mandarin', 155, 722, 190, 0, 0], ['orangew', 648, 632, 195, 0, 1], ['grapeb', 570, 715, 260, 0.5, 0], ['lemonw', 828, 700, 210, -0.6, 0],
  ['mandarin', 505, 855, 150, 0, 1], ['kiwi', 628, 845, 165, 0, 1], ['appler', 770, 795, 215, 0, 0], ['grapeg', 330, 865, 500, 0.1, 0],
];

/** Фрукты висят вокруг пустой корзины и ложатся каждый на своё место */
function buildBasket(seed: number, wide: boolean): { pieces: Piece[] } {
  const r = rng(seed);
  const k = BASKET_W / BASKET_PX;
  const tilt = (19 * Math.PI) / 180;
  const n = BASKET_SPOTS.length;
  const near = window.innerWidth < 1280;
  return {
    pieces: BASKET_SPOTS.map(([name, px, py, size, rot, view], i) => {
      const p = makePiece(name, view, r);
      const f = (size * k) / Math.max(Math.abs(p.w), p.h);
      const up = (1205 - py) * k - 0.42;
      // над корзиной и по бокам, ближе к той стороне, где фрукт лежит
      const s = px < 512 ? -1 : 1;
      const row = Math.floor(i / 2) / (n / 2 - 1);
      const a = r() * 6.28;
      return {
        ...p, w: Math.abs(p.w) * f, h: p.h * f, rot, spin: p.spin * 0.6, tumble: 0.1, shade: 1,
        rest: new Vector3((px - BASKET_PX / 2) * k, up * Math.cos(tilt), -up * Math.sin(tilt) + 0.01 * i),
        open: new Vector3(s * (wide ? (near ? 1.75 : 2.15) + (i % 2 ? 0.42 : -0.3) : 1.3 + (i % 2 ? 0.25 : -0.2)), mix(5.0, 0.85, row) + (r() - 0.5) * 0.3, 0.4 + r() * 0.7),
        from: new Vector3(Math.cos(a) * (4 + r() * 3), 2.8 + Math.sin(a) * (4 + r() * 3), r() * 7), delay: (i / n) * 0.25, fadeAtRest: false,
      };
    }),
  };
}

/** Сеты: продукты висят слева и справа, потом сами складываются в контейнер или встают рядом с бутылками */
function buildPairs(item: SceneItem, seed: number, wide: boolean): { pieces: Piece[] } {
  const r = rng(seed);
  const layers = item.recipe!.layers;
  const pieces: Piece[] = [];
  const bottles = item.kind === 'bottles';
  const rows = Math.ceil(layers.length / 2);
  const side = wide ? 0.86 : 0.7;
  const heap: { p: Piece; big: number }[] = [];
  layers.forEach(([name, , extra], li) => {
    const row = Math.floor(li / 2), s = li % 2 ? -1 : 1;
    const y = bottles ? 4.95 : mix(5.35, 2.15, row / (rows - 1)) - (li % 2) * 0.22;
    const names: SpriteName[] = extra ? [name, extra] : [name];
    // над бутылками в ряд: у каждого продукта своя кучка
    const cx = bottles ? (li - (layers.length - 1) / 2) * 1.08 : s * side;
    const cnt = bottles ? 3 : (PAIR_COUNT[name] ?? 3);
    for (let i = 0; i < cnt; i++) {
      const p = makePiece(names[i % names.length], i, r);
      const a = i * 2.39996 + li;
      const rad = cnt === 1 ? 0 : (bottles ? 0.42 : 0.3) * Math.sqrt((i + 0.5) / cnt) + 0.08;
      const open = new Vector3(cx + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.62, 0.3 + r() * 0.7);
      const from = r() * 6.28;
      const piece: Piece = {
        ...p, shade: 1, open, rest: new Vector3(0, 1.4, -0.6),
        // со всех сторон: сверху, снизу, слева, справа и прямо из экрана
        from: new Vector3(Math.cos(from) * (4 + r() * 3), 2.8 + Math.sin(from) * (4 + r() * 3), r() * 7), delay: r() * 0.5, fadeAtRest: bottles,
      };
      pieces.push(piece);
      heap.push({ p: piece, big: Math.max(Math.abs(p.w), p.h) });
    }
  });
  if (bottles) {
    const [, , bw, bh] = RECTS.bottle[0];
    const h = 4.0, w = (h * bw) / bh;
    for (let i = 0; i < 3; i++) {
      const rest = new Vector3((i - 1) * 1.32, h / 2 - 0.12, i === 1 ? 0.75 : 0);
      pieces.push({ ...makePiece('bottle', 0, r), w, h, rot: 0, spin: 0, tumble: 0, shade: 1, rest, open: null, from: rest, delay: 0, fadeAtRest: false, bottle: i });
    }
  } else {
    // Контейнер: мелкое вниз, крупные куски сыра и виноград сверху
    heap.sort((a, b) => a.big - b.big);
    for (let i = 0; i < heap.length - 4; i += 3) [heap[i], heap[i + 3]] = [heap[i + 3], heap[i]];
    const rings: [number, number, number][] = [[8, 0.3, 0.7], [15, 0.36, 1.2], [16, 0.78, 1.26], [10, 0.98, 0.76], [4, 1.18, 0.25]];
    let i = 0;
    for (const [n, y, rad] of rings) {
      for (let j = 0; j < n && i < heap.length; j++, i++) {
        const a = (j / n) * 6.283 + y * 3;
        heap[i].p.rest.set(Math.cos(a) * rad, y + r() * 0.08, Math.sin(a) * rad);
      }
    }
    // остальное ложится сверху между кусками
    for (; i < heap.length; i++) {
      const a = r() * 6.283, rad = 0.2 + r() * 0.8;
      heap[i].p.rest.set(Math.cos(a) * rad, 1.16 - rad * 0.2, Math.sin(a) * rad);
    }
  }
  return { pieces };
}

const SPRITE_VERT = /* glsl */ `
  attribute vec3 iPos; attribute vec3 iSize; attribute vec4 iUv; attribute vec3 iFx; attribute vec3 iTilt;
  varying vec2 vUv; varying vec3 vFx; varying vec4 vRect; varying vec4 vRot; varying float vAtlas;
  void main(){
    vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
    float c = cos(iSize.z), s = sin(iSize.z);
    float g = iFx.y < 0. ? 1.36 : 1.; // тени нужен запас по краям
    vec2 q = position.xy * iSize.xy * g;
    vec2 r2 = vec2(q.x*c - q.y*s, q.x*s + q.y*c);
    // поворот вокруг двух осей: кусочек кувыркается в объёме, а не лежит плоско на экране
    vec3 r3 = vec3(r2.x*cos(iTilt.y), r2.y*cos(iTilt.x), r2.x*sin(iTilt.y) + r2.y*sin(iTilt.x));
    mv.xyz += r3;
    vRect = iUv; vRot = vec4(c, s, iTilt.y, iTilt.x); vAtlas = iTilt.z;
    vec2 w = (uv - .5) * g + .5;
    vUv = vec2(iUv.x + w.x*iUv.z, iUv.y + (1.0-w.y)*iUv.w);
    vFx = iFx;
    gl_Position = projectionMatrix * mv;
  }`;
const SPRITE_FRAG = /* glsl */ `
  uniform sampler2D map; uniform sampler2D map2; uniform float has2; uniform vec2 light;
  varying vec2 vUv; varying vec3 vFx; varying vec4 vRect; varying vec4 vRot; varying float vAtlas;
  vec4 tx(vec2 uv, float b){ return vAtlas > .5 ? texture2D(map2, uv, b) : texture2D(map, uv, b); }
  void main(){
    if (vFx.y < 0.) { // тень: размытый силуэт самого кусочка
      vec2 u = clamp(vUv, vRect.xy, vRect.xy + vRect.zw);
      vec2 o = max(vRect.xy - vUv, vUv - vRect.xy - vRect.zw) / vRect.zw;
      vec2 e = 1. - smoothstep(-.16, .17, o); // мягко гаснет к краям, чтобы не было видно прямоугольника
      float s = tx(u, 4.2).a * e.x * e.y;
      gl_FragColor = vec4(.02, .03, .015, s * vFx.x * mix(1., has2, step(.5, vAtlas)));
      return;
    }
    vec4 t = tx(vUv, vFx.z - 0.6);
    float a = t.a * vFx.x * mix(1., has2, step(.5, vAtlas));
    if (a < 0.01) discard;
    // снимок уже освещён, поэтому блики не добавляем: только едва заметно меняется свет, когда кусочек поворачивается
    vec2 p = (vUv - vRect.xy) / vRect.zw * 2. - 1.;
    vec2 q = vec2(p.x*vRot.x + p.y*vRot.y, p.x*vRot.y - p.y*vRot.x);
    float turn = dot(q * .5 + vRot.zw, normalize(light));
    t.rgb *= 1. + .13 * clamp(turn, -1., 1.);
    gl_FragColor = vec4(t.rgb * vFx.y, a);
  }`;

const GLASS_VERT = /* glsl */ `
  varying vec3 vN; varying vec3 vV; varying vec3 vP;
  void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = -mv.xyz; vP = position; gl_Position = projectionMatrix*mv; }`;
const GLASS_FRAG = /* glsl */ `
  uniform float k; varying vec3 vN; varying vec3 vV; varying vec3 vP;
  float box(vec3 d, vec3 c, vec2 s){ vec3 r = normalize(cross(vec3(0.,1.,0.), c)); vec3 u = cross(c, r);
    float z = dot(d,c); vec2 p = vec2(dot(d,r), dot(d,u))/max(z,.001); vec2 e = smoothstep(s, s*.72, abs(p)); return z>0.? e.x*e.y : 0.; }
  void main(){
    vec3 v = normalize(vV); vec3 n = normalize(vN); if(dot(n,v)<0.) n = -n;
    float f = pow(1.0 - clamp(dot(n,v),0.,1.), 2.6);
    vec3 r = reflect(-v, n);
    float s = box(r, normalize(vec3(-.75,.55,.6)), vec2(.42,.62))*.62 + box(r, normalize(vec3(.95,.25,.35)), vec2(.16,.8))*.55 + box(r, normalize(vec3(.1,.95,.3)), vec2(.7,.22))*.35;
    float a = (.035 + f*.42 + s*.5) * k;
    vec3 col = mix(vec3(.72,.86,.80), vec3(1.), clamp(s+f*.5,0.,1.));
    gl_FragColor = vec4(col, clamp(a,0.,.85));
  }`;

export function createScene(
  canvas: HTMLCanvasElement,
  items: { item: SceneItem; el: HTMLElement }[],
  opts: { reduced: boolean; onReady?: () => void },
): SceneApi {
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const cam = new PerspectiveCamera(28, 1, 0.5, 60);
  const pm = new PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  pm.dispose();
  const sun = new DirectionalLight(new Color('#fff2dc'), 1.6);
  sun.position.set(-4, 7, 6);
  const rimLight = new DirectionalLight(new Color('#ffcf87'), 1.1);
  rimLight.position.set(5, 3, -4);
  scene.add(sun, rimLight, new AmbientLight(0xffffff, 0.45));

  const loader = new TextureLoader();
  let dirty = true;
  const tex = (url: string, raw = false, done?: () => void): Texture => {
    const t = loader.load(url, () => { dirty = true; done?.(); });
    t.colorSpace = raw ? NoColorSpace : SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  // --- кусочки продуктов: один вызов отрисовки на всё ---
  const MAX = 1000;
  const quad = new PlaneGeometry(1, 1);
  const geo = new InstancedBufferGeometry();
  geo.index = quad.index;
  geo.setAttribute('position', quad.getAttribute('position') as BufferAttribute);
  geo.setAttribute('uv', quad.getAttribute('uv') as BufferAttribute);
  const attr = (n: number) => {
    const a = new InstancedBufferAttribute(new Float32Array(MAX * 2 * n), n);
    a.setUsage(DynamicDrawUsage);
    return a;
  };
  const aPos = attr(3), aSize = attr(3), aUv = attr(4), aFx = attr(3), aTilt = attr(3);
  geo.setAttribute('iPos', aPos);
  geo.setAttribute('iSize', aSize);
  geo.setAttribute('iUv', aUv);
  geo.setAttribute('iFx', aFx);
  geo.setAttribute('iTilt', aTilt);
  let ready = false;
  const atlasTex = loader.load('/assets/3d/studio-v2-s.webp', () => {
    ready = true;
    dirty = true;
    introAt = performance.now();
    // второй атлас подгружаем заранее, как только первый экран готов
    window.setTimeout(askPremium, 1500);
    if (!small) sharpen();
    opts.onReady?.();
  });
  atlasTex.flipY = false;
  atlasTex.colorSpace = NoColorSpace;
  atlasTex.minFilter = LinearMipmapLinearFilter;
  atlasTex.anisotropy = 4;
  const spriteMat = new ShaderMaterial({
    uniforms: { map: { value: atlasTex }, map2: { value: atlasTex }, has2: { value: 0 }, light: { value: new Vector2(-0.5, 0.7) } }, vertexShader: SPRITE_VERT, fragmentShader: SPRITE_FRAG,
    transparent: true, depthWrite: false, side: DoubleSide,
  });
  const sprites = new Mesh(geo, spriteMat);
  sprites.frustumCulled = false;
  sprites.renderOrder = 5;
  scene.add(sprites);

  // На большом экране сцена стартует с лёгкой версией, чёткая подменяет её, как только придёт
  const sharpen = () => {
    const t = loader.load('/assets/3d/studio-v2.webp', () => {
      spriteMat.uniforms.map.value = t;
      atlasTex.dispose();
      dirty = true;
    });
    t.flipY = false;
    t.colorSpace = NoColorSpace;
    t.minFilter = LinearMipmapLinearFilter;
    t.anisotropy = 4;
  };

  // Второй атлас (фрукты, сыры, рулеты, чаи) грузим, только когда до него долистали
  let premiumAsked = false;
  const askPremium = () => {
    if (premiumAsked) return;
    premiumAsked = true;
    const t = loader.load(small ? '/assets/3d/sets-v6-s.webp' : '/assets/3d/sets-v6.webp', () => {
      spriteMat.uniforms.map2.value = t;
      spriteMat.uniforms.has2.value = 1;
      dirty = true;
    });
    t.flipY = false;
    t.colorSpace = NoColorSpace;
    t.minFilter = LinearMipmapLinearFilter;
    t.anisotropy = 4;
  };

  // --- золотая пыль в луче света ---
  const DUST = small ? 60 : 120;
  const dustGeo = new BufferGeometry();
  const dr0 = rng(77);
  dustGeo.setAttribute('position', new BufferAttribute(new Float32Array(Array.from({ length: DUST }, () => [(dr0() - 0.5) * 9, dr0() * 9 - 1.5, (dr0() - 0.4) * 8]).flat()), 3));
  dustGeo.setAttribute('seed', new BufferAttribute(new Float32Array(Array.from({ length: DUST }, () => dr0())), 1));
  const dustMat = new ShaderMaterial({
    uniforms: { t: { value: 0 }, sc: { value: 0 }, px: { value: 100 } }, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float seed; uniform float t, sc, px; varying float vA;
      void main(){
        vec3 p = position; p.y = mod(p.y + 1.5 + t*(.05+seed*.08) + sc*(1.+seed*2.), 9.) - 1.5; p.x += sin(t*.2 + seed*40.)*.4;
        vec4 mv = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*mv;
        gl_PointSize = px*(.02 + seed*seed*seed*.12)*(18./-mv.z);
        vA = (.35+.65*sin(t*(.5+seed)+seed*30.)*.5+.3) * mix(.6,.2,seed);
      }`,
    fragmentShader: /* glsl */ `varying float vA; void main(){ float d = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(vec3(1.,.8,.45), smoothstep(1.,.1,d)*vA*.6); }`,
  });
  const dust = new Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  dust.renderOrder = 0;
  scene.add(dust);

  // --- целый круглый торт: студийный снимок, который чуть поворачивается к зрителю ---
  const CAKE_W = 3.15;
  /** во сколько раз купол торта выше контейнера для салата */
  const DOME = 1.75;
  const makeCake = (name: 'shuba' | 'nezhnost-v2') => {
    const g = new Group();
    g.visible = false;
    const map = tex(`/assets/3d/tort-${name}.webp`, false, () => {
      const im = map.image as HTMLImageElement;
      m.scale.y = (CAKE_W * im.height) / im.width;
      m.position.y = m.scale.y / 2;
      g.visible = true;
    });
    const m = new Mesh(new PlaneGeometry(CAKE_W, 1), new MeshBasicMaterial({ map, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
    m.renderOrder = 4;
    g.add(m);
    return g;
  };

  // --- корзина: два снимка одной плоскостью, пустая и с фруктами ---
  const makeBasket = (): [Group, Mesh] => {
    const g = new Group();
    const h = (BASKET_W * 1280) / BASKET_PX;
    const plane = new PlaneGeometry(BASKET_W, h);
    const [empty, full] = ['korzina-pustaya', 'korzina'].map((n, i) => {
      const m = new Mesh(plane, new MeshBasicMaterial({ map: tex(`/assets/3d/${n}.webp`), transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
      m.position.y = h / 2 - ((1280 - 1205) * BASKET_W) / BASKET_PX;
      m.renderOrder = i ? 4 : 3;
      return m;
    });
    g.add(empty, full);
    return [g, full];
  };

  // --- контейнер: прозрачный рифлёный пластик, зелёная крышка ---
  /** Тело вращения с вертикальными рёбрами; flute: глубина ребра в каждой точке профиля */
  const fluted = (points: [x: number, y: number, flute: number][]) => {
    const seg = FLUTES * (small ? 8 : 12);
    // шов спрятан сзади
    const g = new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), seg, Math.PI);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const [x, , flute] = points[i % points.length];
      const a = (Math.floor(i / points.length) / seg) * Math.PI * 2;
      const k = 1 + (flute * (Math.abs(Math.cos((a * FLUTES) / 2)) - 0.6)) / Math.max(x, 0.01);
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
    g.computeVertexNormals();
    return g;
  };
  const tub = fluted([
    [0, 0.05, 0], [1.3, 0.05, 0], [1.36, 0.0, 0], [1.5, 0.0, 0.02], [1.58, 0.05, 0.06], [1.62, 0.16, 0.085], [1.67, 0.36, 0.085], [1.72, 0.56, 0.085],
    [1.75, 0.68, 0.07], [1.77, 0.73, 0], [1.8, 0.75, 0], [1.81, RIM_Y - 0.02, 0], [1.84, RIM_Y, 0], [LIP_R, RIM_Y, 0], [LIP_R + 0.01, RIM_Y - 0.05, 0],
  ]);
  const glass = (side: typeof BackSide | typeof FrontSide, k: number) =>
    new ShaderMaterial({ vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, uniforms: { k: { value: k } }, transparent: true, depthWrite: false, side });
  const backMat = glass(BackSide, 0.85), frontMat = glass(FrontSide, 1.35), rimMat = glass(FrontSide, 3.2);
  const makeTub = () => {
    const g = new Group();
    const add = (geom: LatheGeometry | TorusGeometry, mat: ShaderMaterial, order: number) => {
      const m = new Mesh(geom, mat);
      m.renderOrder = order;
      g.add(m);
      return m;
    };
    add(tub, backMat, 2);
    add(tub, frontMat, 7);
    for (const [r, y, t] of [[LIP_R, RIM_Y, 0.02], [1.8, 0.75, 0.012]]) {
      const half = new TorusGeometry(r, t, 8, 96, Math.PI);
      for (const front of [false, true]) {
        const m = add(half, rimMat, front ? 8 : 2);
        m.rotation.x = front ? Math.PI / 2 : -Math.PI / 2;
        m.position.y = y;
      }
    }
    return g;
  };

  // Крышка по фото KASI: борт с защёлками, а верх с рельефом и наклейкой, приклеенной в углублении
  const TOP_R = 1.66;
  const lidGeo = new LatheGeometry(([
    [TOP_R, 0.0], [1.72, 0.07], [1.8, 0.085], [1.9, 0.085], [1.94, 0.06], [1.95, -0.06], [1.99, -0.08],
  ] as const).map(([x, y]) => new Vector2(x, y)), small ? 144 : 288, Math.PI);
  const lp = lidGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), z = lp.getZ(i), r = Math.hypot(x, z);
    if (r < 1.85 || r > 1.945) continue;
    const seg = ((Math.atan2(z, x) / (Math.PI * 2)) * 20 + 20) % 1;
    lp.setY(i, lp.getY(i) - 0.05 * Math.min(1, Math.max(0, (0.27 - Math.abs(seg - 0.5)) * 12)));
  }
  lidGeo.computeVertexNormals();
  const lidLook = { roughness: 0.42, specularIntensity: 0.3, clearcoat: 0.24, clearcoatRoughness: 0.25, envMapIntensity: 0.7, side: DoubleSide } as const;
  const lidMat = new MeshPhysicalMaterial({ color: '#032a20', ...lidLook });
  const flatTex = (src: string, raw = false) => {
    const t = loader.load(src, () => { dirty = true; });
    t.colorSpace = raw ? NoColorSpace : SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const topGeo = new CircleGeometry(TOP_R, small ? 96 : 160);
  const topMat = new MeshPhysicalMaterial({ map: flatTex('/assets/3d/kryshka.webp'), normalMap: flatTex('/assets/3d/kryshka-n.webp', true), ...lidLook });
  const makeLid = (label = false) => {
    const m = new Mesh(lidGeo, lidMat);
    m.renderOrder = 1;
    const top = new Mesh(topGeo, label ? topMat : lidMat);
    top.rotation.x = -Math.PI / 2;
    top.renderOrder = 1;
    m.add(top);
    return m;
  };
  // На куполе торта наклейка рисуется после торта, иначе он её закрывает
  const labelGeo = new PlaneGeometry(1.7, 1.7);
  const labelMat = new MeshPhysicalMaterial({ map: flatTex('/assets/3d/nakleyka.webp'), ...lidLook, transparent: true, depthTest: false });
  const makeLabel = () => {
    const m = new Mesh(labelGeo, labelMat);
    m.rotation.set(-Math.PI / 2, 0, 0.05);
    m.position.y = -0.012;
    m.renderOrder = 6;
    return m;
  };

  // --- мягкая тень ---
  const sc = document.createElement('canvas');
  sc.width = sc.height = 128;
  const sx = sc.getContext('2d')!;
  const gr = sx.createRadialGradient(64, 64, 8, 64, 64, 64);
  gr.addColorStop(0, 'rgba(0,8,5,.85)');
  gr.addColorStop(0.55, 'rgba(0,8,5,.42)');
  gr.addColorStop(1, 'rgba(0,8,5,0)');
  sx.fillStyle = gr;
  sx.fillRect(0, 0, 128, 128);
  const shadowTex = new CanvasTexture(sc);
  const shadowGeo = new PlaneGeometry(5.2, 5.2);
  const shadowMat = new MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false });
  const addShadow = (g: Group, s = 1, y = -0.02) => {
    const m = new Mesh(shadowGeo, shadowMat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    m.scale.setScalar(s);
    m.renderOrder = 1;
    g.add(m);
  };

  // --- объёмная плитка с фото ---
  const edgeMat = new MeshPhysicalMaterial({ color: '#efe4cd', roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  const makeTile = (url: string, w: number, h: number, rad = 0.16) => {
    const s = new Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + rad, y); s.lineTo(x + w - rad, y); s.absarc(x + w - rad, y + rad, rad, -Math.PI / 2, 0, false);
    s.lineTo(x + w, y + h - rad); s.absarc(x + w - rad, y + h - rad, rad, 0, Math.PI / 2, false);
    s.lineTo(x + rad, y + h); s.absarc(x + rad, y + h - rad, rad, Math.PI / 2, Math.PI, false);
    s.lineTo(x, y + rad); s.absarc(x + rad, y + rad, rad, Math.PI, Math.PI * 1.5, false);
    const g = new ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 12 });
    const uv = g.getAttribute('uv') as BufferAttribute, p = g.getAttribute('position') as BufferAttribute;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x) / w, (p.getY(i) - y) / h);
    const map = tex(url);
    const cover = () => {
      const im = map.image as HTMLImageElement | undefined;
      if (!im?.width) return;
      const ia = im.width / im.height, ta = w / h;
      if (ia > ta) { map.repeat.set(ta / ia, 1); map.offset.set((1 - ta / ia) / 2, 0); } else { map.repeat.set(1, ia / ta); map.offset.set(0, (1 - ia / ta) / 2); }
    };
    const m = new Mesh(g, [new MeshBasicMaterial({ map, toneMapped: false }), edgeMat]);
    m.onBeforeRender = cover;
    m.renderOrder = 3;
    return m;
  };

  const cubeGeo = new RoundedBoxGeometry(1, 1, 1, 8, 0.13);
  const iceMat = glass(FrontSide, 1.25);
  const makeCube = (url: string) => {
    const map = tex(url, false, () => { m.visible = true; });
    map.repeat.set(0.62, 0.82);
    map.offset.set(0.19, 0.09);
    const m = new Mesh(cubeGeo, new MeshPhysicalMaterial({ map, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.5 }));
    m.renderOrder = 3;
    m.visible = false;
    // ледяная оболочка с бликами поверх напитка
    const ice = new Mesh(cubeGeo, iceMat);
    ice.scale.setScalar(1.045);
    ice.renderOrder = 4;
    m.add(ice);
    return m;
  };

  // --- сборка слайдов (тяжёлое грузим, только когда слайд рядом) ---
  const built: Built[] = items.map(({ item, el }) => ({
    item, el, group: new Group(), pieces: [], tiles: [], focus: 0, bump: 0, loaded: false,
  }));

  const load = (b: Built, idx: number) => {
    b.loaded = true;
    const { item, group } = b;
    if (item.kind === 'cubes' || Object.values(item.recipe ?? {}).flat(2).some((x) => typeof x === 'string' && x in PREMIUM) || item.kind === 'basket' || item.kind === 'bottles') askPremium();
    if (item.kind === 'cake') {
      Object.assign(b, buildBowlPieces(item, idx * 977 + 13));
      const m = makeCake(item.recipe!.cake!);
      b.cake = m;
      group.add(m);
      b.lid = makeLid();
      // торт снят чуть круче, чем смотрит камера, поэтому дно и купол слегка наклонены
      b.lid.position.y = 0.28;
      b.lid.rotation.x = 0.1;
      b.dome = makeTub();
      b.dome.scale.set(1, -DOME, 1);
      b.dome.rotation.x = 0.1;
      b.dome.add(makeLabel());
      group.add(b.lid, b.dome);
      addShadow(group, 1.05, -0.02);
    } else if (item.kind === 'basket') {
      Object.assign(b, buildBasket(idx * 977 + 13, wide));
      const [g, full] = makeBasket();
      b.cake = g;
      b.full = full;
      group.add(g);
      addShadow(group, 1, -0.02);
    } else if (item.kind === 'bottles') {
      Object.assign(b, buildPairs(item, idx * 977 + 13, wide));
      addShadow(group, 1, -0.02);
    } else if (item.kind === 'bowl') {
      Object.assign(b, item.recipe!.pairs ? buildPairs(item, idx * 977 + 13, wide) : buildBowlPieces(item, idx * 977 + 13));
      addShadow(group);
      b.lid = makeLid(true);
      group.add(makeTub(), b.lid);
    } else if (item.kind === 'photo') {
      const [w, h] = item.recipe?.layers.length ? [3.05, 2.3] : [4.3, 3.24];
      Object.assign(b, buildPhotoPieces(item, idx * 977 + 13, h / 2));
      const m = makeTile(item.images![0], w, h);
      m.position.set(0, 2.75, 0);
      b.tiles.push(m);
      group.add(m);
      addShadow(group, 0.8, 0.35);
    } else if (item.kind === 'cubes') {
      item.images!.forEach((u) => {
        const m = makeCube(u);
        b.tiles.push(m);
        group.add(m);
      });
      addShadow(group, 1.05, -0.02);
      const r = rng(41);
      b.garnish = (item.garnish ?? []).map((names) => Array.from({ length: names.length * 2 }, (_, i) => ({ ...makePiece(names[i % names.length], i, r), shade: 1 })));
    } else {
      item.images!.forEach((u) => {
        const m = makeTile(u, 2.05, 2.5, 0.14);
        b.tiles.push(m);
        group.add(m);
      });
      addShadow(group, 1.1, 0.3);
    }
    scene.add(group);
  };
  let stageMid = 0, stageH = 1, teaGap = 0, W = 1, H = 1, wide = true, viewH = 6.6, cx = 0.5;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    wide = W >= 900 && W / H > 1.05;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2));
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    // Между шапкой и панелью должно помещаться всё: от кунжута до дна чаши
    const top = 68;
    // На телефоне под панелью блюда ещё стоит строка корзины, когда в ней что-то есть
    const dock = !!document.getElementById('orderDock');
    const cartBar = dock ? (H < 720 ? 14 : 64) : 0;
    teaGap = dock ? 68 : 0;
    const bot = wide ? H - (dock && W < 1500 ? 152 : 74) : Math.min(H * 0.575, H - (H < 700 ? 358 : 366) - cartBar);
    stageMid = (top + bot) / 2;
    stageH = bot - top;
    viewH = Math.max((6.75 * H) / (bot - top), wide ? 0 : 4.15 / cam.aspect);
    const d = viewH / (2 * Math.tan((14 * Math.PI) / 180));
    camBase.d = d;
    camBase.el = (19 * Math.PI) / 180;
    dustMat.uniforms.px.value = (H / viewH) * renderer.getPixelRatio();
    const el = (19 * Math.PI) / 180;
    const cy = 2.78;
    cam.position.set(0, cy + Math.sin(el) * d, Math.cos(el) * d);
    cam.lookAt(0, cy, 0);
    cx = wide ? (W < 1280 ? 0.7 : 0.675) : 0.5;
    const oy = ((top + bot) / 2 - H / 2) / H;
    cam.setViewOffset(W, H, -(cx - 0.5) * W, -oy * H, W, H);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    dirty = true;
  };

  const v = new Vector3(), up = new Vector3(), order: { d: number; i: number }[] = [];
  const buf: { p: Pick<Piece, 'uv' | 'w' | 'h' | 'prem'>; x: number; y: number; z: number; rot: number; a: number; sh: number; bl: number; d: number; tx: number; ty: number; k: number }[] = [];
  // Камера чуть следует за курсором и дышит сама
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  const onPointer = (e: PointerEvent) => { if (e.pointerType === 'mouse') { ptr.x = (e.clientX / innerWidth) * 2 - 1; ptr.y = (e.clientY / innerHeight) * 2 - 1; } };
  if (!opts.reduced) window.addEventListener('pointermove', onPointer, { passive: true });
  const camBase = { d: 10, el: 0.33, cy: 2.78 };
  let introAt = 0;
  let raf = 0;
  let lastScroll = -1;
  const smoothT = new Map<Built, number>();

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (document.hidden || !ready) return;
    const sy = window.scrollY;
    if (opts.reduced && !dirty && sy === lastScroll) return;
    lastScroll = sy;
    draw(now);
  };

  const draw = (now: number, snap = false) => {
    dirty = false;
    const time = opts.reduced ? 0 : now / 1000;
    buf.length = 0;
    let any = false;
    if (!opts.reduced) {
      ptr.sx += (ptr.x - ptr.sx) * 0.05;
      ptr.sy += (ptr.y - ptr.sy) * 0.05;
      const az = ptr.sx * 0.1 + Math.sin(time * 0.3) * 0.045, el = camBase.el - ptr.sy * 0.035;
      cam.position.set(Math.sin(az) * Math.cos(el) * camBase.d, camBase.cy + Math.sin(el) * camBase.d, Math.cos(az) * Math.cos(el) * camBase.d);
      cam.lookAt(0, camBase.cy, 0);
      cam.updateMatrixWorld();
      spriteMat.uniforms.light.value.set(-0.45 + ptr.sx * 0.5 + Math.sin(time * 0.5) * 0.25, 0.75 - ptr.sy * 0.3);
      dustMat.uniforms.t.value = time;
      dustMat.uniforms.sc.value = window.scrollY / H * 0.6;
    }
    up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    built.forEach((b, bi) => {
      const rect = b.el.getBoundingClientRect();
      const near = rect.top < H * 2.2 && rect.bottom > -H * 1.2;
      if (near && !b.loaded) load(b, bi);
      const enter = bi === 0 ? 0 : clamp(rect.top / H);
      const leave = clamp(1 - rect.bottom / H);
      const vis = b.loaded && enter < 1 && leave < 1;
      b.group.visible = vis;
      if (!vis) {
        smoothT.delete(b);
        return;
      }
      any = true;
      const pin = clamp(-rect.top / Math.max(1, rect.height - H));
      // Первый слайд начинается ещё на первом экране, его ход считаем по панели блюда
      const inner = b.item.first ? b.el.querySelector<HTMLElement>('.slide-inner')?.getBoundingClientRect() : undefined;
      const raw = inner ? clamp(-inner.top / Math.max(1, inner.height - H), -1, 1) : pin - enter;
      const prev = smoothT.get(b) ?? raw;
      const q = opts.reduced || snap ? raw : prev + (raw - prev) * 0.14;
      smoothT.set(b, q);
      // Пока видна полоска с объявлением, первый экран чуть ниже
      const notice = bi === 0 ? Math.max(0, rect.top - 64) : 0;
      // Высокое объявление (телефон) забирает место у сцены: первое блюдо становится меньше и сдвигается вниз
      const extra = Math.max(0, notice - 44), fit = 1 - Math.min(0.6, extra / stageH);
      const off = (leave - enter - (notice - extra / 2) / H) * viewH;
      b.group.position.copy(up).multiplyScalar(off);
      const finale = !opts.reduced && (b.item.kind === 'bowl' || b.item.kind === 'cake' || b.item.kind === 'basket') ? smooth(0.68, 1, q) : 0;
      const zoom = fit * (1 + finale * (b.item.kind === 'basket' ? 0.22 : 0.34) * (wide ? 1 : 0.35));
      b.group.position.addScaledVector(up, 2.78 * (1 - fit));
      if (b.item.kind !== 'cubes') b.group.scale.setScalar(zoom);
      if (finale) b.group.position.addScaledVector(up, finale * (b.item.kind === 'basket' ? -0.1 : 0.35));
      const intro = bi === 0 && !opts.reduced ? smooth(0, 1, (now - introAt) / 1900) : 1;
      if (b.bump > 0) b.bump = Math.max(0, b.bump - 0.02);
      const kick = Math.sin(b.bump * Math.PI) * 0.12;

      // open: 0 — кусочки за экраном, 1 — зависли слоями; drop: 1 — легли в чашу
      const open = opts.reduced ? 1 : bi === 0 ? intro : smooth(-0.62, 0.1, q);
      const selfFill = !!b.item.recipe?.pairs;
      const drop = opts.reduced ? (selfFill || b.item.recipe?.fill?.[0] === 'boorsok' ? 1 : 0) : Math.max(smooth(0.62, 0.95, q), 0);
      const spin = opts.reduced ? 0.2 : (q - 0.3) * 0.7 + Math.sin(time * 0.35) * 0.05;
      const cs = Math.cos(spin), sn = Math.sin(spin);
      const bounce = 1 + kick;

      for (const p of b.pieces) {
        let x = p.rest.x, y = p.rest.y, z = p.rest.z, a = 1, bl = 0, rot = p.rot, tx = 0, ty = 0, sh = p.shade;
        if (p.open) {
          const o = smooth(p.delay, p.delay + 0.42, open);
          const dr = smooth(p.delay * 0.7, p.delay * 0.7 + 0.55, drop);
          const bob = Math.sin(time * 0.9 + p.phase) * 0.045 * (1 - dr);
          const fall = dr * dr;
          x = mix(mix(p.from.x, p.open.x, o), p.rest.x, dr);
          y = mix(mix(p.from.y, p.open.y, o), p.rest.y, fall) + bob + kick * 2;
          z = mix(mix(p.from.z, p.open.z, o), p.rest.z, dr);
          bl = clamp((z - 2.2) / 5) * 3.2;
          rot += (1 - o) * p.spin * 1.6 + dr * p.spin * 0.5 + Math.sin(time * 0.5 + p.phase) * 0.05;
          a = smooth(0, 0.12, o + 0.001);
          if (p.fadeAtRest) a *= 1 - smooth(0.62, 0.98, dr);
          // фрукт исчезает, только когда снимок корзины уже проступил под ним
          if (b.full) a *= 1 - smooth(0.76, 0.95, drop);
          // в полёте кувыркается сильнее, в чаше успокаивается
          const live = 1 - dr;
          tx = (Math.sin(time * 0.7 + p.phase) * p.tumble * 0.75 + (1 - o) * p.spin * 0.5 + Math.sin(dr * 3.14) * p.tumble * 1.4) * (live * 0.9 + 0.1);
          ty = (Math.cos(time * 0.55 + p.phase * 1.7) * p.tumble + (1 - o) * p.spin * 0.6) * (live * 0.9 + 0.1);
        } else if (p.bottle !== undefined) {
          // бутылки облетают круг и встают в ряд
          const o = opts.reduced ? 1 : smooth(p.bottle * 0.07, 0.72 + p.bottle * 0.12, clamp((q + 0.75) / 0.95));
          const go = 1 - o;
          const a0 = Math.atan2(p.rest.z + 0.001, p.rest.x);
          const ang = a0 + go * 9.2 + go * p.bottle * 0.5;
          const rad = mix(Math.hypot(p.rest.x, p.rest.z), 2.7, Math.sin(go * 3.14) * 0.75 + go * 0.25);
          x = Math.cos(ang) * rad;
          z = Math.sin(ang) * rad;
          y = p.rest.y + go * go * 3.2 + Math.sin(go * 3.14) * 0.5;
          rot = Math.sin(go * 7) * 0.42 * Math.min(1, go * 3) + Math.sin(time * 0.8 + p.bottle) * 0.006;
          ty = Math.sin(ang) * 0.35 * Math.min(1, go * 4);
          a = smooth(0, 0.08, o);
          sh = 0.92 + 0.08 * (z / 2.7);
        } else if (p.delay >= 0) {
          // содержимое чаши слетается, пока слайд въезжает
          const o = smooth(p.delay, p.delay + 0.42, open);
          if (o < 1) {
            x = mix(p.from.x, p.rest.x, o);
            y = mix(p.from.y, p.rest.y, o * o);
            z = mix(p.from.z, p.rest.z, o);
            rot += (1 - o) * p.spin * 1.5;
            tx = (1 - o) * p.spin * 0.6;
            a = smooth(0, 0.15, o);
          }
        }
        const flat = b.item.kind === 'basket' || b.item.kind === 'bottles';
        const rx = flat ? x : x * cs + z * sn, rz = flat ? z : -x * sn + z * cs;
        v.set(rx * bounce, y, rz * bounce).multiplyScalar(zoom);
        const d = v.y * Math.sin(0.33) + v.z * Math.cos(0.33);
        buf.push({ p, x: v.x + b.group.position.x, y: v.y + b.group.position.y, z: v.z + b.group.position.z, rot, a, sh, bl, d, tx, ty, k: zoom });
      }

      if (b.lid && !b.cake) {
        // когда салат собран, крышка опускается сверху и встаёт за контейнером
        const l = opts.reduced ? drop : smooth(0.74, 0.98, q);
        b.lid.visible = l > 0.001;
        b.lid.position.set(0.5, mix(8, 1.78, l), -1.95);
        b.lid.rotation.set(mix(0.4, 1.2, l), 0, mix(0.9, -0.12, l));
      }
      if (b.dome) {
        const l = opts.reduced ? 0 : smooth(0.74, 0.98, q);
        b.dome.visible = l > 0.001;
        b.dome.position.y = mix(7, 0.32 + RIM_Y * DOME, l);
      }
      if (b.cake) {
        b.cake.quaternion.copy(cam.quaternion);
        if (!opts.reduced && !b.full) b.cake.rotateZ(Math.sin(time * 0.5) * 0.012);
        b.cake.position.copy(up).multiplyScalar(b.full ? -0.42 : -0.32);
        const inn = opts.reduced ? 1 : smooth(-0.8, -0.05, q);
        b.cake.scale.setScalar(mix(0.55, 1, inn) * bounce * (1 + Math.sin(drop * 3.14) * 0.03));
      }
      if (b.full) {
        // фрукты долетели: их место занимает снимок с настоящими тенями между ними
        const f = opts.reduced ? 1 : smooth(0.6, 0.78, drop);
        b.full.visible = f > 0.001;
        (b.full.material as MeshBasicMaterial).opacity = f;
      }
      if (b.item.kind === 'photo') {
        const m = b.tiles[0];
        m.rotation.set(-0.1 + Math.sin(time * 0.6) * 0.025, opts.reduced ? -0.25 : mix(-0.75, 0.42, clamp((q + 0.6) / 1.6)) + Math.sin(time * 0.45) * 0.04, 0);
        m.scale.setScalar(mix(0.72, 1, smooth(-0.8, 0.05, q)) * mix(1, 1.12, drop) * bounce);
      } else if (b.item.kind === 'cubes') {
        const n = b.tiles.length;
        b.tiles.forEach((m, i) => {
          const f = i === b.focus ? 1 : 0;
          m.userData.f = mix(m.userData.f ?? 0, f, opts.reduced || snap ? 1 : 0.1);
          const ff = m.userData.f as number;
          const ang = (i / n) * 6.283 + (opts.reduced ? 0 : q * 1.4 + time * 0.12);
          const assembled = opts.reduced ? 1 : smooth(-0.7 + i * 0.05, 0 + i * 0.05, q);
          const x = Math.cos(ang) * 1.45, z = Math.sin(ang) * 1.45;
          m.position.set(mix(mix((i % 2 ? 5 : -5), x, assembled), 0, ff), mix(mix(5.5, 1.35 + (i % 3) * 0.95, assembled), 3.15, ff) + Math.sin(time * 0.8 + i) * 0.06, mix(mix(5, z, assembled), 2.0, ff));
          m.rotation.set(0.35 + (1 - assembled) * 3 + i, mix(ang * 1.2 + i, 0.5 + time * 0.5, ff), mix(0.15 * i, 0.08, ff));
          if (ff > 0.5) m.rotation.x = 0.28;
          m.scale.setScalar(mix(0.92, 1.35, ff) * bounce);
        });
        if (!wide) {
          // На телефоне список чаёв высокий, кубики занимают место над ним
          const unit = H / viewH;
          const room = Math.max(64, H - 68 - 440 - teaGap);
          const k2 = clamp(room / (4.4 * unit), 0.2, 1.1);
          b.group.scale.setScalar(k2);
          b.group.position.addScaledVector(up, (stageMid - (68 + room / 2)) / unit + 2.78 - 2.55 * k2);
        }
        // ягоды, мята и цитрусы кружат вокруг выбранного кубика и проходят за ним
        const gs = b.group.scale.x;
        b.garnish?.forEach((ps, ti) => {
          const f = (b.tiles[ti]?.userData.f as number) ?? 0;
          if (f < 0.02) return;
          ps.forEach((p, i) => {
            const a = (i / ps.length) * 6.283 + time * 0.42 + (1 - f) * 2.5;
            const rad = mix(3.6, 1.42 + (i % 2) * 0.34, f);
            const gx = Math.cos(a) * rad, gy = 3.15 + Math.sin(a * 2 + i) * 0.28 + ((i % 3) - 1) * 0.62, gz = 2 + Math.sin(a) * rad * 0.85;
            v.set(gx, gy, gz).multiplyScalar(gs).add(b.group.position);
            buf.push({
              p, x: v.x, y: v.y, z: v.z, rot: p.rot + Math.sin(time * 0.6 + p.phase) * 0.25, a: f, sh: mix(0.72, 1, clamp(Math.sin(a) + 0.6)), bl: 0,
              d: gy * 0.32 + gz * 0.95, tx: Math.sin(time * 0.8 + p.phase) * p.tumble, ty: Math.cos(time * 0.7 + p.phase) * p.tumble, k: gs,
            });
          });
        });
      } else if (b.item.kind === 'fan') {
        b.tiles.forEach((m, i) => {
          const k = i - 1;
          const as = opts.reduced ? 1 : smooth(-0.7, 0.15, q);
          const drift = opts.reduced ? 0 : (q - 0.4) * 0.5;
          m.position.set(k * mix(3.4, 1.2, as) - drift, 2.75 - Math.abs(k) * 0.18 + k * drift * 0.5 + Math.sin(time * 0.6 + i) * 0.04, k === 0 ? 0.7 : -0.35 - i * 0.05);
          m.rotation.set(-0.08, -k * mix(1.4, 0.42, as) + Math.sin(time * 0.4 + i) * 0.04, -k * 0.06);
        });
      }
    });

    const n = Math.min(buf.length, MAX);
    order.length = 0;
    for (let i = 0; i < n; i++) order.push({ d: buf[i].d, i });
    order.sort((a, b2) => a.d - b2.d);
    let k = 0;
    const put = (e: (typeof buf)[number], x: number, y: number, z: number, a: number, sh: number) => {
      aPos.setXYZ(k, x, y, z);
      aSize.setXYZ(k, e.p.w * e.k, e.p.h * e.k, e.rot);
      aTilt.setXYZ(k, e.tx, e.ty, e.p.prem);
      aUv.setXYZW(k, ...e.p.uv);
      aFx.setXYZ(k, a, sh, e.bl);
      k++;
    };
    for (const { i } of order) {
      const e = buf[i];
      // тень падает вправо вниз на то, что лежит за кусочком
      const s = Math.min(Math.abs(e.p.w), e.p.h) * e.k * 0.1;
      if (e.bl < 0.4) put(e, e.x + s, e.y - s * 1.25, e.z, e.a * 0.5, -1);
      put(e, e.x, e.y, e.z, e.a, e.sh);
    }
    geo.instanceCount = k;
    aPos.needsUpdate = aSize.needsUpdate = aUv.needsUpdate = aFx.needsUpdate = aTilt.needsUpdate = true;
    canvas.style.visibility = any ? 'visible' : 'hidden';
    if (any) renderer.render(scene, cam);
  };

  resize();
  window.addEventListener('resize', resize);
  raf = requestAnimationFrame(frame);
  const api: SceneApi & { __draw: typeof draw; __stop: () => void } = {
    resize,
    focus(id, i) { const b = built.find((x) => x.item.id === id); if (b) b.focus = i; dirty = true; },
    bump(id) { const b = built.find((x) => x.item.id === id); if (b && !opts.reduced) b.bump = 1; dirty = true; },
    dispose() { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.removeEventListener('pointermove', onPointer); renderer.dispose(); },
    __draw: draw,
    __stop: () => cancelAnimationFrame(raf),
  };
  return api;
}
