import {
  AmbientLight, BufferAttribute, CanvasTexture, Color, DirectionalLight, DoubleSide, Group,
  InstancedBufferAttribute, InstancedBufferGeometry, LatheGeometry, LinearMipmapLinearFilter, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, NoColorSpace, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  Scene, ShaderMaterial, SRGBColorSpace, Texture, TextureLoader, TorusGeometry, Vector2, Vector3,
  WebGLRenderer, CircleGeometry, CylinderGeometry, InstancedMesh, Matrix4, Quaternion, Euler, SphereGeometry, RingGeometry, RepeatWrapping,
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
  /** Чаша с фото плаката вместо собранной из кусочков */
  heroBowl?: string;
}

export interface SceneApi {
  resize(): void;
  setLabels(labels: Record<string, string[]>): void;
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
  lettuce: 1.3, tomato: 0.98, cucumber: 0.9, onion: 0.95, pepper: 1.0, egg: 0.86, chicken: 1.0, meat: 0.92, feta: 0.66,
  mozzarella: 0.72, beet: 0.7, potato: 0.64, carrot: 0.66, pickle: 0.68, sausage: 0.8, bologna: 0.7, herring: 0.86,
  eggplant: 0.74, zucchini: 1.2, broccoli: 0.8, crouton: 0.66, orange: 0.9, olive: 0.46, pea: 0.56, garlic: 0.46, dill: 0.95,
  salmon: 0.88, jelly: 0.6, spinach: 0.95, cherry: 0.66,
  mandarin: 0.74, orangew: 0.88, appler: 0.88, appleg: 0.86, pear: 0.98, grapeg: 1.05, grapeb: 1.05, kiwi: 0.66, banana: 1.2,
  pineapple: 1.75, grapefruit: 0.96, lemonw: 0.76, parmesan: 0.78, gouda: 0.82, dorblu: 0.82, chechil: 0.84, walnut: 0.56,
  cracker: 0.62, stick: 0.9, honey: 0.86, zucroll: 0.86, rollg: 0.8, rollo: 0.8, rollb: 0.8, boorsok: 0.72, pumpkin: 0.6,
  apricot: 0.52, prune: 0.5, hibiscus: 0.62, raspberry: 0.52, buckthorn: 0.86, currant: 0.76, lemon: 0.68, mint: 0.72,
  ginger: 0.74, cinnamon: 0.78, appleslice: 0.68, cranberry: 0.66, orangeslice: 0.74, dipper: 0.95,
};
const FLY_COUNT: Partial<Record<SpriteName, number>> = {
  arugula: 2, noodle: 2, cheese: 2, oil: 1, soy: 1, mayo: 1, pomsauce: 1, sesame: 2, lettuce: 4, tomato: 4, cucumber: 5,
  onion: 4, pepper: 4, egg: 4, chicken: 4, meat: 4, feta: 6, mozzarella: 5, beet: 6, potato: 6, carrot: 6, pickle: 5,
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
const UPRIGHT = new Set<SpriteName>(['arugula', 'oil', 'soy', 'mayo', 'pomsauce', 'chicken', 'zucroll', 'rollg', 'rollo', 'rollb', 'pineapple', 'honey', 'basket', 'basketfront', 'bottle', 'pear', 'dipper']);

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
  /** порядок слоёв корзины: 0 задняя стенка, 1 лежит внутри, 2 передняя стенка, 3 летит перед ней */
  tier?: number;
  /** бутылка: её номер в ряду */
  bottle?: number;
}
interface Built {
  item: SceneItem;
  el: HTMLElement;
  group: Group;
  pieces: Piece[];
  anchors: Vector3[];
  labels: { root: HTMLElement; line: SVGLineElement; dot: SVGCircleElement; w?: number }[];
  tiles: Mesh[];
  cake?: Group;
  garnish?: (ReturnType<typeof makePiece> & { shade: number })[][];
  focus: number;
  bump: number;
  bowl: 'glass' | 'photo' | null;
  loaded: boolean;
}

const RIM_Y = 1.18;
const BOWL_R = 1.62;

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

function buildBowlPieces(item: SceneItem, seed: number): { pieces: Piece[]; anchors: Vector3[] } {
  const r = rng(seed);
  const layers = item.recipe!.layers;
  const pieces: Piece[] = [];
  const anchors: Vector3[] = [];
  const n = layers.length;
  const isCake = item.kind === 'cake';
  const top = isCake ? 5.7 : 5.55;
  const bottom = isCake ? 2.35 : n === 1 ? 5.5 : item.recipe!.fill ? 2.3 : 1.95;
  const isPhotoBowl = !!item.heroBowl;
  const solids = layers.filter(([s]) => !SAUCE.has(s) && s !== 'sesame');

  // Содержимое чаши: каждый продукт своей группой, как на реальной подаче
  // Боорсок целиком висит в воздухе и ссыпается в контейнер
  const rain = item.recipe!.fill?.[0] === 'boorsok';
  const cloud = () => {
    const a = r() * 6.283, h = r(), rad = Math.sqrt(r()) * mix(1.15, 1.75, h);
    return new Vector3(Math.cos(a) * rad, mix(1.75, 4.9, h), Math.sin(a) * rad);
  };
  const flyIn = (y: number) => ({
    from: new Vector3((r() < 0.5 ? -1 : 1) * (2.4 + r() * 3.4), y + 1.5 + r() * 4, 1 + r() * 5), delay: r() * 0.5,
  });
  if (!isPhotoBowl && !isCake) {
    const inside: [SpriteName, number, SpriteName?][] = item.recipe!.fill ? [[item.recipe!.fill[0], 0]] : solids;
    const sector = (Math.PI * 2) / inside.length;
    inside.forEach(([name, , extra], si) => {
      const names: SpriteName[] = item.recipe!.fill ?? (extra ? [name, extra] : [name]);
      const a0 = si * sector + 0.5;
      const big = CLUSTER.has(name);
      const step = big ? 0.6 : clamp((SIZE[name] ?? 0.55) * 0.62, 0.26, 0.5);
      const maxTop = big ? 1.15 : 0.78;
      let k = 0;
      for (let rad = 0.22; rad < (big ? 1.2 : 1.36); rad += step) {
        const cnt = Math.max(1, Math.round((rad * sector) / step));
        for (let j = 0; j < cnt; j++) {
          const a = a0 + ((j + 0.5) / cnt) * sector + (r() - 0.5) * 0.1;
          const rr = rad + (r() - 0.5) * 0.12;
          const p = makePiece(names[k % names.length], k, r);
          const fit = Math.min(1, maxTop / Math.max(Math.abs(p.w), p.h));
          pieces.push({
            ...p, w: p.w * fit, h: p.h * fit, shade: 0.8 + r() * 0.2,
            rest: new Vector3(Math.cos(a) * rr, 1.02 + 0.42 * (1 - (rr / 1.5) ** 2) + r() * 0.08, Math.sin(a) * rr),
            open: rain ? cloud() : null, ...flyIn(1), fadeAtRest: false,
          });
          k++;
        }
      }
      // То, что видно сквозь стенку
      for (let lv = big ? 1 : 0; lv < 3; lv++) {
        const y = 0.22 + lv * 0.3;
        const wall = [0.82, 1.0, 1.18][lv];
        const cnt = Math.max(1, Math.round((wall * sector) / (big ? 0.55 : step)));
        for (let j = 0; j < cnt; j++) {
          const a = a0 + ((j + 0.5 + (lv % 2 ? 0.28 : -0.22) + (r() - 0.5) * 0.3) / cnt) * sector;
          const p = makePiece(names[k % names.length], k, r);
          const fit = Math.min(1, (big ? 0.7 : 0.6) / Math.max(Math.abs(p.w), p.h));
          pieces.push({
            ...p, w: p.w * fit, h: p.h * fit, rot: p.rot + (r() - 0.5) * 1.1, shade: [0.42, 0.58, 0.74][lv] + r() * 0.08,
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
    const s = li % 2 ? -1 : 1;
    const mark = new Vector3(-9, y, 0);
    for (let i = 0; i < cnt; i++) {
      const p = makePiece(names[i % names.length], i, r);
      // ровный круг с одним кусочком в середине: между кусочками остаётся воздух
      const ring = cnt >= 6 ? cnt - 1 : cnt;
      const a = (i / ring) * 6.283 + li * 1.3 + (r() - 0.5) * 0.3;
      const rad = i >= ring ? 0.1 : R * (0.86 + r() * 0.14);
      const open = new Vector3(Math.cos(a) * rad * 1.12, y + (r() - 0.5) * 0.2, Math.sin(a) * rad * 0.9);
      const edge = s * open.x + Math.abs(p.w) * (CLUSTER.has(name) || WIDE.has(name) ? 0.36 : 0.26);
      if (edge > mark.x) mark.set(edge, open.y - (CLUSTER.has(name) ? p.h * 0.18 : 0), open.z);
      const sa = si < 0 ? r() * 6.28 : ((si + 0.2 + r() * 0.6) / solids.length) * Math.PI * 2 + 0.5;
      const sr = 0.25 + r() * 0.85;
      const rest = isCake ? new Vector3(open.x * 0.7, 1.5, open.z * 0.7) : isPhotoBowl
        ? new Vector3(open.x * 0.8, 1.35 + r() * 0.2, 0.2)
        : new Vector3(Math.cos(sa) * sr, 1.32 + 0.36 * (1 - (sr / 1.5) ** 2) + r() * 0.1, Math.sin(sa) * sr);
      if (SAUCE.has(name)) rest.set(0, 1.5, 0.1);
      const side = r() < 0.5 ? -1 : 1;
      pieces.push({
        ...p, shade: 1, rest, open,
        from: new Vector3(side * (2.6 + r() * 3.6), y + (r() - 0.3) * 4, 3 + r() * 5.5),
        delay: (li / n) * 0.35 + r() * 0.25,
        fadeAtRest: isPhotoBowl || isCake || !!item.recipe!.fill || SAUCE.has(name),
      });
    }
    anchors.push(new Vector3(s * mark.x, mark.y, mark.z));
  });
  return { pieces, anchors };
}

function buildPhotoPieces(item: SceneItem, seed: number, half: number): { pieces: Piece[]; anchors: Vector3[] } {
  const r = rng(seed);
  const layers = item.recipe?.layers ?? [];
  const pieces: Piece[] = [];
  const anchors: Vector3[] = [];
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
    anchors.push(new Vector3(x, cy + (row === 0 ? 0.98 : -1.14), 0.6));
  });
  return { pieces, anchors };
}

/** Сеты: продукты висят слева и справа, потом сами складываются в контейнер, корзину или встают рядом с бутылками */
function buildPairs(item: SceneItem, seed: number, wide: boolean): { pieces: Piece[]; anchors: Vector3[] } {
  const r = rng(seed);
  const layers = item.recipe!.layers;
  const pieces: Piece[] = [];
  const anchors: Vector3[] = [];
  const basket = item.kind === 'basket', bottles = item.kind === 'bottles';
  const rows = Math.ceil(layers.length / 2);
  const side = basket ? (wide ? (window.innerWidth < 1280 ? 1.6 : 1.95) : 1.08) : bottles ? (wide ? 1.3 : 0.75) : wide ? 0.86 : 0.7;
  const heap: { p: Piece; big: number }[] = [];
  layers.forEach(([name, , extra], li) => {
    const row = Math.floor(li / 2), s = li % 2 ? -1 : 1;
    const y = bottles ? 4.95 : basket ? mix(5.05, 0.7, row / (rows - 1)) - (li % 2) * 0.25 : mix(5.35, 2.15, row / (rows - 1)) - (li % 2) * 0.22;
    const names: SpriteName[] = extra ? [name, extra] : [name];
    const cnt = bottles ? 7 : (PAIR_COUNT[name] ?? 3);
    let ext = 0;
    for (let i = 0; i < cnt; i++) {
      const p = makePiece(names[i % names.length], i, r);
      const a = i * 2.39996 + li;
      const rad = cnt === 1 ? 0 : (basket ? 0.42 : bottles ? 0.6 : 0.3) * Math.sqrt((i + 0.5) / cnt) + 0.08;
      const open = new Vector3(s * side + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.62, 0.3 + r() * 0.7);
      ext = Math.max(ext, s * open.x + Math.abs(p.w) * 0.42);
      const from = r() * 6.28;
      const piece: Piece = {
        ...p, rot: basket ? p.rot * 0.35 : p.rot, shade: 1, open, rest: new Vector3(0, 1.4, -0.6),
        // со всех сторон: сверху, снизу, слева, справа и прямо из экрана
        from: new Vector3(Math.cos(from) * (4 + r() * 3), 2.8 + Math.sin(from) * (4 + r() * 3), r() * 7), delay: r() * 0.5, fadeAtRest: bottles,
      };
      pieces.push(piece);
      heap.push({ p: piece, big: Math.max(Math.abs(p.w), p.h) + (name === 'pineapple' ? 5 : 0) });
    }
    anchors.push(new Vector3(s * Math.max(0.3, ext - 0.12), y, 0.5));
  });
  if (basket) {
    // Крупное сзади и выше, мелкое впереди, как в настоящей корзине
    heap.sort((a, b) => b.big - a.big);
    const spots: [number, number][] = [];
    [[4, 2.42, 0.8], [6, 2.06, 0.98], [7, 1.72, 0.98], [8, 1.42, 0.8]].forEach(([n, y, x]) => {
      for (let i = 0; i < n; i++) spots.push([mix(-x, x, n === 1 ? 0.5 : i / (n - 1)), y + (r() - 0.5) * 0.08]);
    });
    heap.forEach(({ p }, i) => {
      const [x, y] = i === 0 ? [-0.55, 2.62] : spots[i % spots.length];
      p.rest.set(x, y, 0.02 * i);
      p.tier = 1;
    });
    const [, , bw, bh] = RECTS.basket[0];
    const w = 3.3, h = (w * bh) / bw;
    for (const [n, tier] of [['basket', 0], ['basketfront', 2]] as [SpriteName, number][]) {
      const c = new Vector3(0, h / 2 - 0.42, 0);
      pieces.push({ ...makePiece(n, 0, r), w, h, rot: 0, spin: 0, tumble: 0, shade: 1, rest: c, open: null, from: c, delay: -1, fadeAtRest: false, tier });
    }
  } else if (bottles) {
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
    const rings: [number, number, number][] = [[9, 0.3, 0.72], [13, 0.7, 1.05], [14, 1.14, 1.08], [8, 1.48, 0.62], [3, 1.74, 0.16]];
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
      heap[i].p.rest.set(Math.cos(a) * rad, 1.62 - rad * 0.25, Math.sin(a) * rad);
    }
  }
  return { pieces, anchors };
}

const SPRITE_VERT = /* glsl */ `
  attribute vec3 iPos; attribute vec3 iSize; attribute vec4 iUv; attribute vec3 iFx; attribute vec3 iTilt;
  varying vec2 vUv; varying vec3 vFx; varying vec4 vRect; varying vec4 vRot; varying float vAtlas;
  void main(){
    vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
    float c = cos(iSize.z), s = sin(iSize.z);
    vec2 q = position.xy * iSize.xy;
    vec2 r2 = vec2(q.x*c - q.y*s, q.x*s + q.y*c);
    // поворот вокруг двух осей: кусочек кувыркается в объёме, а не лежит плоско на экране
    vec3 r3 = vec3(r2.x*cos(iTilt.y), r2.y*cos(iTilt.x), r2.x*sin(iTilt.y) + r2.y*sin(iTilt.x));
    mv.xyz += r3;
    vRect = iUv; vRot = vec4(c, s, iTilt.y, iTilt.x); vAtlas = iTilt.z;
    vUv = vec2(iUv.x + uv.x*iUv.z, iUv.y + (1.0-uv.y)*iUv.w);
    vFx = iFx;
    gl_Position = projectionMatrix * mv;
  }`;
const SPRITE_FRAG = /* glsl */ `
  uniform sampler2D map; uniform sampler2D map2; uniform float has2; uniform vec2 light;
  varying vec2 vUv; varying vec3 vFx; varying vec4 vRect; varying vec4 vRot; varying float vAtlas;
  vec4 tx(vec2 uv, float b){ return vAtlas > .5 ? texture2D(map2, uv, b) : texture2D(map, uv, b); }
  float cov(vec2 d){ vec2 u = clamp(vUv + d, vRect.xy, vRect.xy + vRect.zw); return tx(u, 2.4).a; }
  void main(){
    vec4 t = tx(vUv, vFx.z - 0.6);
    float a = t.a * vFx.x * mix(1., has2, step(.5, vAtlas));
    if (a < 0.01) discard;
    // объём: по краям силуэта поверхность «заворачивается», свет скользит по ней
    vec2 p = (vUv - vRect.xy) / vRect.zw * 2. - 1.;
    vec2 e = vRect.zw * .09;
    vec2 g = vec2(cov(vec2(-e.x,0.)) - cov(vec2(e.x,0.)), cov(vec2(0.,e.y)) - cov(vec2(0.,-e.y)));
    vec2 n2 = g * .8 + vec2(p.x, -p.y) * .32;
    n2 = vec2(n2.x*vRot.x - n2.y*vRot.y, n2.x*vRot.y + n2.y*vRot.x) + vRot.zw * .7;
    vec3 n = normalize(vec3(n2, 1.));
    vec3 L = normalize(vec3(light, .85));
    float dif = dot(n, L);
    float lum = dot(t.rgb, vec3(.3,.55,.15));
    float spec = pow(max(dot(n, normalize(L + vec3(0.,0.,1.))), 0.), 26.) * (.1 + lum * .34);
    float rim = pow(1. - n.z, 2.) * max(n.y + .3, 0.) * .5;
    // снимок уже освещён студийным светом, сцена лишь слегка оживляет его
    t.rgb = t.rgb * mix(1., .66 + .5 * dif, .38) + vec3(1.,.95,.84) * (spec * .3 + rim * .1);
    if (a < 0.01) discard;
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
  overlay: HTMLElement,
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
  const MAX = 700;
  const quad = new PlaneGeometry(1, 1);
  const geo = new InstancedBufferGeometry();
  geo.index = quad.index;
  geo.setAttribute('position', quad.getAttribute('position') as BufferAttribute);
  geo.setAttribute('uv', quad.getAttribute('uv') as BufferAttribute);
  const attr = (n: number) => {
    const a = new InstancedBufferAttribute(new Float32Array(MAX * n), n);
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
  const atlasTex = loader.load('/assets/3d/studio-s.webp', () => {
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
    const t = loader.load('/assets/3d/studio.webp', () => {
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
    const t = loader.load(small ? '/assets/3d/sets-s.webp' : '/assets/3d/sets.webp', () => {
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

  // --- целый круглый торт ---
  const CAKE_R = 1.46, CAKE_H = 1.62;
  const makeCake = (name: 'shuba' | 'nezhnost') => {
    const g = new Group();
    // Пока не пришли обе текстуры, торт не показываем
    let waiting = 2;
    g.visible = false;
    const done = () => { if (--waiting === 0) g.visible = true; };
    const side = tex(`/assets/3d/cake-${name}-side.webp`, false, done);
    side.wrapS = RepeatWrapping;
    side.repeat.set(3, 1);
    const top = tex(`/assets/3d/cake-${name}-top.webp`, false, done);
    const mat = (map: Texture, relief: number) => new MeshPhysicalMaterial({
      map, bumpMap: map, bumpScale: 3, displacementMap: map, displacementScale: relief, displacementBias: -relief / 2,
      roughness: name === 'shuba' ? 0.38 : 0.6, specularIntensity: 0.4, clearcoat: name === 'shuba' ? 0.18 : 0.08, clearcoatRoughness: 0.35, envMapIntensity: 0.7,
    });
    const body = new Mesh(new CylinderGeometry(CAKE_R, CAKE_R + 0.03, CAKE_H + 0.06, small ? 160 : 288, small ? 40 : 72, true), mat(side, 0.1));
    body.position.y = CAKE_H / 2 + 0.05;
    const lid = new Mesh(new RingGeometry(0, CAKE_R + 0.02, small ? 64 : 96, small ? 24 : 40), mat(top, 0.12));
    lid.rotation.x = -Math.PI / 2;
    lid.position.y = CAKE_H + 0.03;
    g.add(body, lid);
    const r = rng(name === 'shuba' ? 5 : 9);
    const m4 = new Matrix4(), q4 = new Quaternion();
    if (name === 'shuba') {
      // кубики желе: настоящие объёмные тела, ловят блики при повороте
      const n = small ? 130 : 190;
      const jelly = new InstancedMesh(new RoundedBoxGeometry(0.19, 0.19, 0.19, 3, 0.055), new MeshPhysicalMaterial({
        color: '#7d0010', emissive: '#250002', roughness: 0.3, specularIntensity: 0.6, clearcoat: 0.6, clearcoatRoughness: 0.08, envMapIntensity: 0.5,
      }), n);
      for (let i = 0; i < n; i++) {
        const a = i * 2.39996, rad = (CAKE_R - 0.08) * Math.sqrt((i + 0.5) / n);
        q4.setFromEuler(new Euler((r() - 0.5) * 1.7, r() * 6.28, (r() - 0.5) * 1.7));
        const s = 0.75 + r() * 0.45;
        m4.compose(new Vector3(Math.cos(a) * rad, CAKE_H + 0.1 + r() * 0.08, Math.sin(a) * rad), q4, new Vector3(s, s, s));
        jelly.setMatrixAt(i, m4);
      }
      g.add(jelly);
    } else {
      const n = 90;
      const roe = new InstancedMesh(new SphereGeometry(0.062, 16, 12), new MeshPhysicalMaterial({
        color: '#f0480c', emissive: '#7a1500', roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.92, envMapIntensity: 1.6,
      }), n);
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n, a = i * 2.39996, rad = 0.46 * Math.sqrt(k);
        m4.makeTranslation(Math.cos(a) * rad, CAKE_H + 0.1 + 0.17 * (1 - k) + r() * 0.02, Math.sin(a) * rad);
        roe.setMatrixAt(i, m4);
      }
      // хлопья тёртого яйца по верху и краю
      const f = small ? 260 : 420;
      const flakes = new InstancedMesh(new RoundedBoxGeometry(0.1, 0.045, 0.05, 1, 0.018), new MeshPhysicalMaterial({ color: '#fffaf0', roughness: 0.55, envMapIntensity: 0.9 }), f);
      const white = new Color('#fffaf0'), yolk = new Color('#ffd257');
      for (let i = 0; i < f; i++) {
        const a = r() * 6.283, rad = i % 3 ? mix(1.3, CAKE_R + 0.05, r()) : mix(0.8, CAKE_R, r());
        q4.setFromEuler(new Euler(r() * 3, r() * 6, r() * 3));
        const s = 0.7 + r() * 0.7;
        m4.compose(new Vector3(Math.cos(a) * rad, CAKE_H + 0.08 + r() * 0.05 - (rad > CAKE_R ? 0.05 : 0), Math.sin(a) * rad), q4, new Vector3(s, s, s));
        flakes.setMatrixAt(i, m4);
        flakes.setColorAt(i, r() < 0.2 ? yolk : white);
      }
      g.add(roe, flakes);
    }
    return g;
  };

  // --- прозрачная чаша ---
  const profile = [[0, 0.02], [0.9, 0.0], [1.0, 0.04], [1.13, 0.22], [1.3, 0.52], [1.45, 0.82], [1.55, 1.06], [1.6, RIM_Y]].map(([x, y]) => new Vector2(x, y));
  const lathe = new LatheGeometry(profile, 96);
  const glass = (side: typeof BackSide | typeof FrontSide, k: number) =>
    new ShaderMaterial({ vertexShader: GLASS_VERT, fragmentShader: GLASS_FRAG, uniforms: { k: { value: k } }, transparent: true, depthWrite: false, side });
  const backMat = glass(BackSide, 0.8), frontMat = glass(FrontSide, 1.35), rimMat = glass(FrontSide, 3.4);
  const lip = new TorusGeometry(BOWL_R + 0.02, 0.05, 10, 128);
  const lip2 = new TorusGeometry(BOWL_R - 0.06, 0.018, 8, 128);
  const makeBowl = () => {
    const g = new Group();
    const add = (geom: LatheGeometry | TorusGeometry, mat: ShaderMaterial, order: number, y = 0, half = 0) => {
      let ge = geom as LatheGeometry | TorusGeometry;
      if (half) ge = new TorusGeometry(geom === lip ? BOWL_R + 0.02 : BOWL_R - 0.06, geom === lip ? 0.05 : 0.018, 10, 96, Math.PI);
      const m = new Mesh(ge, mat);
      if (geom !== lathe) m.rotation.x = half > 0 ? Math.PI / 2 : -Math.PI / 2;
      m.position.y = y;
      m.renderOrder = order;
      g.add(m);
    };
    add(lathe, backMat, 2);
    add(lathe, frontMat, 7);
    for (const l of [lip, lip2]) {
      add(l, rimMat, 2, RIM_Y, -1);
      add(l, rimMat, 8, RIM_Y, 1);
    }
    return g;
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
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  overlay.appendChild(svg);
  const built: Built[] = items.map(({ item, el }) => ({
    item, el, group: new Group(), pieces: [], anchors: [], labels: [], tiles: [], focus: 0, bump: 0, bowl: null, loaded: false,
  }));
  let labelText: Record<string, string[]> = {};

  const load = (b: Built, idx: number) => {
    b.loaded = true;
    const { item, group } = b;
    if (item.kind === 'cubes' || Object.values(item.recipe ?? {}).flat(2).some((x) => typeof x === 'string' && x in PREMIUM) || item.kind === 'basket' || item.kind === 'bottles') askPremium();
    if (item.kind === 'cake') {
      Object.assign(b, buildBowlPieces(item, idx * 977 + 13));
      const m = makeCake(item.recipe!.cake!);
      b.cake = m;
      group.add(m);
      addShadow(group, 1.05, 0.02);
    } else if (item.kind === 'basket' || item.kind === 'bottles') {
      Object.assign(b, buildPairs(item, idx * 977 + 13, wide));
      addShadow(group, 1, -0.02);
    } else if (item.kind === 'bowl') {
      Object.assign(b, item.recipe!.pairs ? buildPairs(item, idx * 977 + 13, wide) : buildBowlPieces(item, idx * 977 + 13));
      addShadow(group);
      if (item.heroBowl) {
        // Чаша с плаката: ось фото совпадает с осью камеры, поэтому плоскость всегда лицом
        const w = (BOWL_R + 0.07) * 2 * (675 / 652);
        const m = new Mesh(new PlaneGeometry(w, (w * 425) / 675), new MeshBasicMaterial({ map: tex(item.heroBowl), transparent: true, depthWrite: false, toneMapped: false }));
        m.renderOrder = 4;
        b.tiles.push(m);
        group.add(m);
        b.bowl = 'photo';
      } else {
        group.add(makeBowl());
        b.bowl = 'glass';
      }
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
    b.anchors.forEach(() => {
      const root = document.createElement('span');
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '4');
      svg.append(line, dot);
      overlay.appendChild(root);
      b.labels.push({ root, line, dot });
    });
    applyLabels(b);
    scene.add(group);
  };
  const applyLabels = (b: Built) => {
    const list = labelText[b.item.id] ?? [];
    b.labels.forEach((l, i) => {
      const text = list[i] ?? '';
      // на телефоне рядом с парами мало места: «Крекеры или хлебные палочки» → «Крекеры»
      l.root.textContent = b.item.recipe?.pairs && !wide ? text.replace(/\s(или|же)\s.*/, '') : text;
      l.root.style.maxWidth = '';
      l.w = l.root.offsetWidth;
    });
  };

  let stageMid = 0, teaGap = 0, W = 1, H = 1, wide = true, viewH = 6.6, cx = 0.5;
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
    const bot = wide ? H - (dock && W < 1500 ? 152 : 74) : Math.min(H * 0.6, H - 304 - cartBar);
    stageMid = (top + bot) / 2;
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
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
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
        b.labels.forEach((l) => { l.root.style.opacity = '0'; l.line.style.opacity = '0'; l.dot.style.opacity = '0'; });
        smoothT.delete(b);
        return;
      }
      any = true;
      const pin = clamp(-rect.top / Math.max(1, rect.height - H));
      // Первый слайд начинается ещё на первом экране, его ход считаем по панели блюда
      const inner = b.item.heroBowl ? b.el.querySelector<HTMLElement>('.slide-inner')?.getBoundingClientRect() : undefined;
      const raw = inner ? clamp(-inner.top / Math.max(1, inner.height - H), -1, 1) : pin - enter;
      const prev = smoothT.get(b) ?? raw;
      const q = opts.reduced || snap ? raw : prev + (raw - prev) * 0.14;
      smoothT.set(b, q);
      // Пока видна полоска с объявлением, первый экран чуть ниже
      const notice = bi === 0 ? Math.max(0, rect.top - 64) : 0;
      const off = (leave - enter - notice / H) * viewH;
      b.group.position.copy(up).multiplyScalar(off);
      const finale = !opts.reduced && (b.item.kind === 'bowl' || b.item.kind === 'cake' || b.item.kind === 'basket') ? smooth(0.68, 1, q) : 0;
      const zoom = 1 + finale * (b.item.kind === 'basket' ? 0.22 : 0.42) * (wide ? 1 : 0.55);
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
        let x = p.rest.x, y = p.rest.y, z = p.rest.z, a = 1, bl = 0, rot = p.rot, tx = 0, ty = 0, sh = p.shade, tier = p.tier;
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
          // в полёте кувыркается сильнее, в чаше успокаивается
          const live = 1 - dr;
          tx = (Math.sin(time * 0.7 + p.phase) * p.tumble * 0.75 + (1 - o) * p.spin * 0.5 + Math.sin(dr * 3.14) * p.tumble * 1.4) * (live * 0.9 + 0.1);
          ty = (Math.cos(time * 0.55 + p.phase * 1.7) * p.tumble + (1 - o) * p.spin * 0.6) * (live * 0.9 + 0.1);
          if (p.tier !== undefined) tier = dr > 0.5 ? 1 : 3;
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
        const d = v.y * Math.sin(0.33) + v.z * Math.cos(0.33) + (tier === undefined ? 0 : tier * 20);
        buf.push({ p, x: v.x + b.group.position.x, y: v.y + b.group.position.y, z: v.z + b.group.position.z, rot, a, sh, bl, d, tx, ty, k: zoom });
      }

      if (b.cake) {
        b.cake.rotation.y = opts.reduced ? 0.4 : q * 2.2 + time * 0.16;
        const inn = opts.reduced ? 1 : smooth(-0.8, -0.05, q);
        b.cake.scale.setScalar(mix(0.55, 1, inn) * bounce * (1 + Math.sin(drop * 3.14) * 0.03));
      }
      if (b.bowl === 'photo') {
        const m = b.tiles[0];
        m.quaternion.copy(cam.quaternion);
        m.position.copy(up).multiplyScalar(-0.03).add(v.set(0, 0.62, 0));
        m.scale.setScalar(bounce);
      } else if (b.item.kind === 'photo') {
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

      // подписи с тонкими линиями, как на плакате
      const wait = b.pieces.some((p) => p.prem) && !spriteMat.uniforms.has2.value;
      const show = wait ? 0 : opts.reduced ? (selfFill ? 0 : 1) : (bi === 0 ? smooth(-0.4, 0, q) : smooth(0.02, 0.16, q)) * (1 - smooth(0.58, 0.7, q));
      const isBowl = b.item.kind !== 'photo';
      const mid = cx * W;
      const below = [-99, -99]; // нижний край предыдущей подписи слева и справа
      b.labels.forEach((l, i) => {
        const an = b.anchors[i];
        if (selfFill || b.item.kind === 'photo') v.copy(an);
        else v.set(an.x * cs + an.z * sn, an.y, -an.x * sn + an.z * cs);
        v.add(b.group.position).project(cam);
        const px = (v.x * 0.5 + 0.5) * W, py = (-v.y * 0.5 + 0.5) * H;
        const o = String(show);
        l.root.style.opacity = o;
        if (isBowl) {
          const s = i % 2 ? -1 : 1;
          const reach = wide ? Math.max(Math.min(W * 0.155, 240), Math.abs(px - mid) + 26) : W * 0.5 - 12;
          // подписи слева не должны заходить на текст блюда
          const panelRight = Math.max(0, (W - 1240) / 2) + 24 + 430 + 18;
          const tx = mid + s * reach;
          const inner = wide ? tx : px + s * 14;
          l.line.setAttribute('x1', String(px)); l.line.setAttribute('y1', String(py));
          l.line.setAttribute('x2', String(inner));
          l.dot.setAttribute('cx', String(px)); l.dot.setAttribute('cy', String(py));
          l.line.style.opacity = o; l.dot.style.opacity = o;
          const room = wide ? 0 : s > 0 ? W - inner - 14 : inner - 14;
          const over = wide ? 0 : Math.max(0, Math.min(l.w ?? 0, 96) - room);
          l.root.style.maxWidth = wide ? `${Math.max(70, Math.min(190, s > 0 ? W - tx - 20 : tx - 8 - panelRight))}px` : `${Math.max(96, room)}px`;
          l.root.style.textAlign = s > 0 ? 'left' : 'right';
          // на телефоне подписи в две строки не наезжают друг на друга
          const half = wide ? 0 : Math.ceil(((l.w ?? 0) + 4) / Math.max(96, room)) * 8.5;
          const ty = wide ? py : Math.max(py, below[i % 2] + half);
          below[i % 2] = ty + half;
          l.line.setAttribute('y2', String(ty));
          l.root.style.transform = `translate(${inner + s * (8 - over)}px, ${ty}px) translate(${s > 0 ? '0' : '-100%'}, -50%)`;
        } else {
          l.line.style.opacity = '0'; l.dot.style.opacity = '0';
          l.root.style.maxWidth = wide ? '170px' : `${W * 0.235}px`;
          l.root.style.textAlign = 'center';
          l.root.style.transform = `translate(${px}px, ${py}px) translate(-50%, ${an.y > 2.75 ? '-65%' : '-35%'})`;
        }
      });
    });

    const n = Math.min(buf.length, MAX);
    order.length = 0;
    for (let i = 0; i < n; i++) order.push({ d: buf[i].d, i });
    order.sort((a, b2) => a.d - b2.d);
    for (let k = 0; k < n; k++) {
      const e = buf[order[k].i];
      aPos.setXYZ(k, e.x, e.y, e.z);
      aSize.setXYZ(k, e.p.w * e.k, e.p.h * e.k, e.rot);
      aTilt.setXYZ(k, e.tx, e.ty, e.p.prem);
      aUv.setXYZW(k, ...e.p.uv);
      aFx.setXYZ(k, e.a, e.sh, e.bl);
    }
    geo.instanceCount = n;
    aPos.needsUpdate = aSize.needsUpdate = aUv.needsUpdate = aFx.needsUpdate = aTilt.needsUpdate = true;
    canvas.style.visibility = any ? 'visible' : 'hidden';
    if (any) renderer.render(scene, cam);
  };

  resize();
  window.addEventListener('resize', resize);
  raf = requestAnimationFrame(frame);
  const api: SceneApi & { __draw: typeof draw; __stop: () => void } = {
    resize,
    setLabels(l) { labelText = l; built.forEach(applyLabels); dirty = true; },
    focus(id, i) { const b = built.find((x) => x.item.id === id); if (b) b.focus = i; dirty = true; },
    bump(id) { const b = built.find((x) => x.item.id === id); if (b && !opts.reduced) b.bump = 1; dirty = true; },
    dispose() { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); window.removeEventListener('pointermove', onPointer); overlay.replaceChildren(); renderer.dispose(); },
    __draw: draw,
    __stop: () => cancelAnimationFrame(raf),
  };
  return api;
}
