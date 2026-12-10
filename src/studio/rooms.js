// Готові дизайни кімнат: стіни, підлога, двері, вікна, меблі й матеріали.
// Координати в метрах від центру кімнати; y росте до фасаду (до дверей).
// Стіни: 0 — задня, 1 — права, 2 — передня, 3 — ліва.
// Вікна/двері: [стіна, координата центру вздовж стіни, вид, ширина, висота?, підвіконня?].
import { fromSpec, polyArea } from './plan.js';

export const ROOM_TYPES = [['all', 'Усі'], ['kitchen', 'Кухні'], ['living', 'Вітальні'], ['bedroom', 'Спальні'], ['bath', 'Ванні'], ['other', 'Інше']];

export const ROOM_DESIGNS = [
  {
    key: 'kitchen-island', type: 'kitchen', name: 'Кухня з островом', w: 6, d: 4.8, wall: 'plaster', floor: 'terrazzo',
    style: 'Мінімалізм · тераццо, дуб, травертин',
    openings: [[3, -0.6, 'window', 1.6, 1.5, 0.9], [1, 0, 'window', 2.0, 1.5, 0.9], [2, -1.8, 'door', 0.9]],
    items: [['fridge', -2.45, -1.975, 0], ['fridge', -1.55, -1.975, 0], ['kitchen', 0.7, -1.975, 0], ['upper', -0.275, -2.125, 0, { w: 1.65 }], ['hood', 1.0, -2.05, 0], ['upper', 1.975, -2.125, 0, { w: 1.05 }],
      ['island', 0.4, 0.2, 0], ['stool', -0.4, 0.95, 180], ['stool', 0.4, 0.95, 180], ['stool', 1.2, 0.95, 180], ['pendant', -0.4, 0.2, 0], ['pendant', 0.4, 0.2, 0], ['pendant', 1.2, 0.2, 0], ['plant', 2.5, 1.9, 0]],
  },
  {
    key: 'kitchen-l', type: 'kitchen', name: 'Кутова кухня з їдальнею', w: 5, d: 4.2, wall: 'concreteSmooth', floor: 'oak',
    style: 'Бетон і дуб · круглий стіл на чотирьох',
    openings: [[1, -0.5, 'window', 1.8, 1.5, 0.9], [2, -1.4, 'door', 0.9]],
    items: [['kitchen', -0.6, -1.675, 0], ['kitchen', -2.075, -0.25, 270, { w: 2.2 }], ['upper', -1.1, -1.825, 0, { w: 2.6 }], ['hood', 0.65, -1.75, 0], ['fridge', 1.65, -1.675, 0],
      ['roundtable', 0.9, 0.9, 0], ['chair', 0.9, 0.15, 0], ['chair', 0.9, 1.65, 180], ['chair', 0.15, 0.9, 270], ['chair', 1.65, 0.9, 90], ['pendant', 0.9, 0.9, 0], ['rug', 0.9, 0.9, 0, { w: 2.2, d: 2.2 }]],
  },
  {
    key: 'kitchen-living', type: 'kitchen', name: 'Кухня-вітальня', w: 8, d: 5.4, wall: 'plaster', floor: 'oak',
    style: 'Відкритий план · кухня, стіл на шістьох, диван',
    openings: [[0, 2.6, 'window', 2.4, 2.2, 0.3], [3, 0.5, 'window', 1.6, 1.5, 0.9], [2, -3.0, 'door', 0.9]],
    items: [['fridge', -3.45, -2.275, 0], ['fridge', -2.55, -2.275, 0], ['kitchen', -0.3, -2.275, 0], ['upper', -0.3, -2.425, 0, { w: 3.6 }],
      ['dining', -1.2, -0.2, 0], ['chair', -2.0, -0.95, 0], ['chair', -1.2, -0.95, 0], ['chair', -0.4, -0.95, 0], ['chair', -2.0, 0.55, 180], ['chair', -1.2, 0.55, 180], ['chair', -0.4, 0.55, 180], ['pendant', -1.8, -0.2, 0], ['pendant', -0.6, -0.2, 0],
      ['rug', 2.6, 0.6, 0], ['sofa', 1.4, 0.6, 270], ['coffee', 2.5, 0.6, 90], ['media', 3.675, 0.6, 90], ['armchair', 2.6, -0.9, 0], ['lamp', 1.3, -0.7, 0], ['plant', 3.4, 2.2, 0]],
  },
  {
    key: 'kitchen-galley', type: 'kitchen', name: 'Коридорна кухня', w: 3.2, d: 5.2, wall: 'concreteSmooth', floor: 'terrazzo',
    style: 'Два ряди шаф · вікно в торці',
    openings: [[0, 0, 'window', 1.6, 1.2, 1.0], [2, 0, 'door', 0.9]],
    items: [['kitchen', -1.175, -0.4, 270], ['upper', -1.325, -0.9, 270, { w: 2.4 }], ['kitchen', 1.175, -0.9, 90, { w: 2.6 }], ['hood', 1.25, -1.0, 90], ['fridge', 1.175, 0.85, 90], ['fridge', 1.175, 1.75, 90], ['pendant', 0, -1.0, 0], ['pendant', 0, 0.6, 0]],
  },
  {
    key: 'living-fireplace', type: 'living', name: 'Вітальня з каміном', w: 6.4, d: 5.2, wall: 'plaster', floor: 'oak',
    style: 'Тепло · камін, кутовий диван, стелажі',
    openings: [[3, 0.5, 'window', 2.4, 2.2, 0.3], [1, 0.3, 'window', 2.4, 2.2, 0.3], [2, 2.2, 'door', 0.9]],
    items: [['fireplace', 0, -2.25, 0], ['shelf', -2.0, -2.3, 0, { w: 1.6 }], ['shelf', 2.0, -2.3, 0, { w: 1.6 }], ['rug', 0, -0.3, 0, { w: 3.4, d: 2.6 }], ['sectional', 0.2, 0.9, 180], ['coffee', -0.3, -1.0, 0], ['armchair', -2.3, -0.6, 270], ['lamp', 2.6, 1.9, 0], ['plant', -2.7, 2.0, 0], ['side', 1.9, -0.2, 0]],
  },
  {
    key: 'living-media', type: 'living', name: 'Медіа-лаунж', w: 5.4, d: 4.6, wall: 'plaster', floor: 'concreteSmooth',
    style: 'Шліфований бетон · ТВ-стіна, крісла, бокові столики',
    openings: [[1, 0, 'window', 2.0, 2.2, 0.3], [2, -2.0, 'door', 0.9]],
    items: [['media', 0, -1.975, 0, { w: 2.4 }], ['rug', 0, 0.2, 0], ['sofa', 0, 1.4, 180], ['coffee', 0, 0.2, 0], ['armchair', -1.9, -0.4, 270], ['armchair', 1.9, -0.4, 90], ['side', -1.55, 1.6, 0], ['side', 1.55, 1.6, 0], ['lamp', 2.2, 1.8, 0], ['pendant', 0, 0.2, 0], ['plant', -2.2, -1.8, 0]],
  },
  {
    key: 'bedroom-master', type: 'bedroom', name: 'Головна спальня', w: 5, d: 4.6, wall: 'plaster', floor: 'oak',
    style: 'Спокій · льон, дуб, комод і крісло',
    openings: [[1, -0.9, 'window', 1.4, 1.6, 0.8], [2, -1.5, 'door', 0.9]],
    items: [['rug', 0, -0.4, 0], ['bed', 0, -1.1, 0], ['nightstand', -1.25, -1.95, 0], ['nightstand', 1.25, -1.95, 0], ['wardrobe', -2.09, 0.9, 270], ['dresser', 2.15, 0.9, 90], ['mirror', 2.28, 0.9, 90, { w: 0.9 }], ['armchair', 1.4, 1.5, 200]],
  },
  {
    key: 'kids', type: 'bedroom', name: 'Дитяча кімната', w: 4, d: 3.8, wall: 'plaster', floor: 'oak',
    style: 'Ліжко біля стіни · стіл для навчання, стелаж',
    openings: [[0, 1.0, 'window', 1.2, 1.4, 0.9], [2, 0.3, 'door', 0.8]],
    items: [['singlebed', -0.85, -1.325, 270], ['nightstand', 0.5, -1.55, 0], ['desk', 1.525, 0.0, 90], ['officechair', 0.95, 0.0, 270], ['shelf', -1.7, 0.7, 270, { w: 1.6, h: 1.8 }], ['rug', -0.5, 0.4, 0, { w: 2.0, d: 1.6 }], ['plant', 1.55, -1.5, 0, { w: 0.5, h: 1.0 }]],
  },
  {
    key: 'guest', type: 'bedroom', name: 'Гостьова спальня', w: 3.8, d: 3.6, wall: 'concreteSmooth', floor: 'oak',
    style: 'Два односпальні ліжка · шафа',
    openings: [[3, 0.4, 'window', 1.2, 1.4, 0.9], [2, -0.9, 'door', 0.8]],
    items: [['singlebed', -0.75, -0.675, 0], ['singlebed', 0.75, -0.675, 0], ['nightstand', 0, -1.5, 0], ['wardrobe', 1.0, 1.39, 180, { w: 1.6 }], ['armchair', -1.2, 1.1, 30]],
  },
  {
    key: 'bath-tub', type: 'bath', name: 'Ванна кімната', w: 3.4, d: 3.0, wall: 'travertine', floor: 'terrazzo',
    style: 'Травертин і тераццо · ванна, душ, умивальник',
    openings: [[0, -0.75, 'window', 1.0, 0.8, 1.4], [2, 0.2, 'door', 0.8]],
    items: [['bath', -0.75, -1.0, 0], ['shower', 1.1, -0.9, 0], ['basin', -1.35, 0.5, 270], ['mirror', -1.58, 0.5, 270, { w: 0.9 }], ['wc', 1.29, 0.7, 90]],
  },
  {
    key: 'shower-room', type: 'bath', name: 'Душова', w: 2.4, d: 2.4, wall: 'concreteSmooth', floor: 'terrazzo',
    style: 'Компактно · скляна душова, підвісний унітаз',
    openings: [[2, 0.4, 'door', 0.8]],
    items: [['shower', 0.6, -0.6, 0], ['basin', -0.55, -0.85, 0, { w: 1.0 }], ['mirror', -0.55, -1.08, 0, { w: 0.8 }], ['wc', -0.79, 0.5, 270]],
  },
  {
    key: 'office', type: 'other', name: 'Домашній кабінет', w: 3.8, d: 3.4, wall: 'plaster', floor: 'oak',
    style: 'Стіл біля вікна · стелаж і крісло для читання',
    openings: [[0, 0, 'window', 1.8, 1.5, 0.8], [2, -0.5, 'door', 0.8]],
    items: [['desk', 0, -1.225, 0], ['officechair', 0, -0.6, 180], ['shelf', -1.6, 0.3, 270, { w: 2.0 }], ['rug', 0, 0.2, 0, { w: 2.0, d: 1.6 }], ['armchair', 1.0, 0.8, 200], ['lamp', 1.5, 1.25, 0], ['plant', 1.45, -1.25, 0]],
  },
  {
    key: 'closet', type: 'other', name: 'Гардеробна', w: 3, d: 2.6, wall: 'plaster', floor: 'oak',
    style: 'Шафи з двох боків · дзеркало в торці',
    openings: [[2, 0, 'door', 0.8]],
    items: [['wardrobe', -1.09, -0.1, 270], ['wardrobe', 1.09, -0.1, 90], ['mirror', 0, -1.18, 0, { w: 0.8, h: 1.6 }], ['rug', 0, 0.1, 0, { w: 1.1, d: 1.6 }]],
  },
  {
    key: 'laundry', type: 'other', name: 'Пральня', w: 2.8, d: 2.2, wall: 'concreteSmooth', floor: 'terrazzo',
    style: 'Дві машини · мийка й шафа для зберігання',
    openings: [[2, -0.6, 'door', 0.8]],
    items: [['washer', -0.95, -0.7, 0], ['washer', -0.33, -0.7, 0], ['basin', 0.65, -0.75, 0, { w: 1.2 }], ['upper', 0, -0.825, 0, { w: 2.4 }], ['fridge', 0.975, 0.45, 90]],
  },
  {
    key: 'dining-room', type: 'other', name: 'Їдальня', w: 5, d: 4.4, wall: 'plaster', floor: 'oak',
    style: 'Стіл на шістьох · буфет і картина',
    openings: [[1, 0.2, 'window', 2.4, 2.2, 0.3], [2, -1.6, 'door', 0.9]],
    items: [['rug', 0, 0.2, 0, { w: 3.4, d: 2.4 }], ['dining', 0, 0.2, 0], ['chair', -0.7, -0.55, 0], ['chair', 0, -0.55, 0], ['chair', 0.7, -0.55, 0], ['chair', -0.7, 0.95, 180], ['chair', 0, 0.95, 180], ['chair', 0.7, 0.95, 180], ['pendant', -0.6, 0.2, 0], ['pendant', 0.6, 0.2, 0], ['sideboard', 0, -1.85, 0], ['artwork', 0, -2.07, 0], ['plant', -2.0, -1.7, 0], ['plant', 2.0, 1.7, 0]],
  },
  {
    key: 'hallway', type: 'other', name: 'Передпокій', w: 4.4, d: 2.2, wall: 'plaster', floor: 'terrazzo',
    style: 'Консоль, дзеркало, шафа для верхнього одягу',
    openings: [[2, 0.3, 'door', 1.0], [3, 0, 'door', 0.9]],
    items: [['sideboard', -0.6, -0.75, 0, { w: 1.6 }], ['mirror', -0.6, -0.98, 0, { w: 0.9 }], ['wardrobe', 1.79, 0, 90, { w: 1.6 }], ['plant', -1.75, -0.6, 0, { w: 0.5, h: 1.0 }], ['pendant', 0, 0, 0], ['rug', -0.3, 0.3, 0, { w: 2.4, d: 0.9 }]],
  },
];

export const designByKey = Object.fromEntries(ROOM_DESIGNS.map(r => [r.key, r]));
export const roomArea = (r) => r.w * r.d;

// Plan of one designed room centred on (cx, cy). cutaway drops the right and front walls (for renders).
export function designPlan(key, cx = 0, cy = 0, { cutaway = false } = {}) {
  const dz = designByKey[key];
  const hw = dz.w / 2, hd = dz.d / 2;
  const toPos = (wall, c) => (wall === 0 ? c + hw : wall === 1 ? c + hd : wall === 2 ? hw - c : hd - c);
  const p = fromSpec({
    name: dz.name, wallH: 2.8,
    loops: [{ pts: [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]], t: 0.2, mat: dz.wall }],
    openings: dz.openings.map(([wall, c, kind, w, h, sill]) => [wall, toPos(wall, c), kind, w, h, sill]),
    rooms: [[dz.name, dz.floor, -hw, -hd, dz.w, dz.d]],
    items: dz.items,
  });
  if (cutaway) {
    const drop = new Set([p.walls[1].id, p.walls[2].id]);
    p.walls = p.walls.filter(w => !drop.has(w.id));
    p.openings = p.openings.filter(o => !drop.has(o.wall));
  }
  for (const w of p.walls) { w.x1 += cx; w.x2 += cx; w.y1 += cy; w.y2 += cy; }
  for (const r of p.rooms) r.pts = r.pts.map(([x, y]) => [x + cx, y + cy]);
  for (const it of p.items) { it.x += cx; it.y += cy; }
  return p;
}

export const designArea = (key) => polyArea(designPlan(key).rooms[0].pts);
