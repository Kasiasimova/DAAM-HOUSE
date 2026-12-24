/**
 * Из каких вырезанных фото складывается каждое блюдо в 3D-сцене.
 * Слои идут сверху вниз. Второе значение — номер ингредиента в dish.ingredients,
 * оттуда берётся подпись, поэтому состав всегда совпадает с меню.
 */
export type SpriteName =
  | 'arugula' | 'beet' | 'broccoli' | 'carrot' | 'cheese' | 'chicken' | 'crouton' | 'cucumber'
  | 'dill' | 'egg' | 'eggplant' | 'feta' | 'garlic' | 'herring' | 'jelly' | 'lettuce' | 'mayo'
  | 'meat' | 'mozzarella' | 'noodle' | 'oil' | 'olive' | 'onion' | 'orange' | 'pea' | 'pepper'
  | 'pickle' | 'pomsauce' | 'potato' | 'salmon' | 'sausage' | 'sesame' | 'soy'
  | 'spinach' | 'tomato' | 'zucchini' | 'cherry' | 'bologna' | 'onionw'
  // atlas-premium: целые фрукты, сыры, рулеты, ягоды к чаю
  | 'mandarin' | 'orangew' | 'appler' | 'appleg' | 'pear' | 'grapeg' | 'grapeb' | 'kiwi' | 'banana' | 'pineapple'
  | 'grapefruit' | 'lemonw' | 'parmesan' | 'gouda' | 'dorblu' | 'chechil' | 'walnut' | 'cracker' | 'stick' | 'honey'
  | 'zucroll' | 'rollg' | 'rollo' | 'rollb' | 'boorsok' | 'pumpkin' | 'bottle' | 'apricot' | 'prune' | 'hibiscus'
  | 'basket' | 'basketfront' | 'raspberry' | 'buckthorn' | 'currant' | 'lemon' | 'mint' | 'ginger' | 'cinnamon'
  | 'appleslice' | 'cranberry' | 'orangeslice' | 'dipper';

export type Layer = [sprite: SpriteName, ingredient: number, alsoSprite?: SpriteName];

export interface Recipe {
  /**
   * bowl — прозрачный контейнер, cake — целый круглый торт, basket — корзина с фруктами,
   * bottles — бутылки, photo — фото блюда объёмной плиткой (для блюд без своего рецепта)
   */
  kind: 'bowl' | 'cake' | 'basket' | 'bottles' | 'photo';
  layers: Layer[];
  /** Чем наполнен контейнер, если это не сами продукты (готовые рулеты, боорсок) */
  fill?: SpriteName[];
  /** Продукты летят парами слева и справа и сами наполняют контейнер */
  pairs?: boolean;
  cake?: 'shuba' | 'nezhnost';
}

export const RECIPES: Record<string, Recipe> = {
  'salad-apelsinka': { kind: 'bowl', layers: [['sesame', 4], ['oil', 5], ['feta', 3], ['orange', 2], ['beet', 1], ['arugula', 0]] },
  'salad-dollar': { kind: 'bowl', layers: [['sesame', 7], ['soy', 6], ['dill', 4, 'garlic'], ['onion', 5], ['pepper', 3], ['tomato', 2], ['cucumber', 1], ['meat', 0]] },
  'salad-funcheza': { kind: 'bowl', layers: [['garlic', 6], ['carrot', 5], ['pepper', 3], ['cucumber', 4], ['broccoli', 2], ['meat', 0], ['noodle', 1]] },
  'salad-vinegret': { kind: 'bowl', layers: [['oil', 7], ['dill', 6], ['pea', 4], ['onion', 5], ['pickle', 3], ['carrot', 1], ['potato', 0], ['beet', 2]] },
  'salad-baklazhany': { kind: 'bowl', layers: [['sesame', 5], ['pomsauce', 4], ['dill', 6], ['feta', 3], ['cherry', 2], ['eggplant', 0], ['arugula', 1]] },
  'salad-grecheskiy': { kind: 'bowl', layers: [['oil', 5], ['olive', 4], ['feta', 3], ['pepper', 1], ['tomato', 0, 'cucumber'], ['lettuce', 2]] },
  'salad-ohotnichiy': { kind: 'bowl', layers: [['cheese', 3], ['egg', 2], ['cherry', 1], ['sausage', 0], ['lettuce', 4, 'dill']] },
  'salad-shuba': { kind: 'bowl', layers: [['jelly', 5], ['mayo', 4], ['beet', 1], ['onion', 3], ['potato', 2, 'carrot'], ['herring', 0]] },
  'salad-caesar': { kind: 'bowl', layers: [['mayo', 6], ['cheese', 3], ['crouton', 5], ['egg', 4], ['cherry', 2], ['chicken', 1], ['lettuce', 0]] },
  'salad-olivie': { kind: 'bowl', layers: [['mayo', 6], ['pea', 3], ['egg', 2], ['pickle', 4], ['bologna', 5], ['carrot', 1], ['potato', 0]] },
  'salad-rukkola-mozzarella': { kind: 'bowl', layers: [['pomsauce', 4], ['oil', 3], ['mozzarella', 2], ['cherry', 1], ['arugula', 0]] },
  'snack-kabachkovye-rulety': { kind: 'bowl', fill: ['zucroll'], layers: [['garlic', 2], ['tomato', 1], ['dill', 3, 'lettuce'], ['zucchini', 0]] },
  'snack-cvetnye-rulety': { kind: 'bowl', fill: ['rollg', 'rollo', 'rollb'], layers: [['mayo', 1], ['egg', 2], ['salmon', 4], ['herring', 7], ['carrot', 5], ['beet', 6], ['spinach', 0]] },
  'snack-tort-pod-shuboy': { kind: 'cake', cake: 'shuba', layers: [['mayo', 6], ['onion', 5], ['egg', 4], ['carrot', 2], ['potato', 1], ['herring', 0], ['beet', 3]] },
  'snack-tort-nezhnost': { kind: 'cake', cake: 'nezhnost', layers: [['mayo', 6], ['onionw', 4], ['cheese', 5], ['cucumber', 3], ['egg', 1], ['potato', 2], ['chicken', 0]] },
  'bakery-boorsok-tykva': { kind: 'bowl', fill: ['boorsok'], layers: [['pumpkin', 0]] },
  'board-syrnyi': { kind: 'bowl', pairs: true, layers: [['grapeg', 8], ['olive', 9], ['walnut', 7], ['honey', 6], ['cracker', 10, 'stick'], ['chechil', 5], ['mozzarella', 0], ['feta', 4], ['gouda', 2], ['parmesan', 1], ['dorblu', 3]] },
  'board-frukty-ng': { kind: 'basket', pairs: true, layers: [['pineapple', 7], ['banana', 6], ['grapeg', 4, 'grapeb'], ['pear', 3], ['appler', 2, 'appleg'], ['grapefruit', 8], ['orangew', 1], ['mandarin', 0], ['kiwi', 5], ['lemonw', 9]] },
  'tea-kompot': { kind: 'bottles', pairs: true, layers: [['apricot', 0, 'prune'], ['hibiscus', 1]] },
};

/** Что кружит вокруг кубика каждого чая: только то, что есть в его составе */
export const TEA_GARNISH: Record<string, SpriteName[]> = {
  'tea-malina': ['raspberry', 'mint', 'raspberry', 'lemon'],
  'tea-oblepikha': ['buckthorn', 'mint', 'buckthorn', 'lemon'],
  'tea-smorodina': ['currant', 'mint', 'currant', 'lemon'],
  'tea-limon': ['lemon', 'ginger', 'lemon', 'dipper'],
  'tea-yabloko': ['appleslice', 'ginger', 'lemon', 'cinnamon'],
  'tea-oblepikha-apelsin': ['buckthorn', 'orangeslice', 'dipper', 'orangeslice'],
  'tea-klyukva': ['cranberry', 'orangeslice', 'cinnamon', 'cranberry'],
};

/** Подпись без скобок: «Соус «Цезарь» (чеснок, …)» → «Соус «Цезарь»». Полный состав остаётся в тексте. */
export const shortLabel = (s: string) => s.replace(/\s*\(.*\)\s*/, '').trim();
