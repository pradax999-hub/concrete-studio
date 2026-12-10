// Object catalogue (plain data, no three.js). cat: interior | exterior | landscape.
// layer 'surface' = flat ground pieces drawn under everything else.
// mats: materials offered in the inspector ([] hides the picker).

const IN = ['fabric', 'fabricLight', 'oak', 'travertine', 'steel', 'concrete', 'white', 'black', 'terrazzo'];
const WOOD = ['oak', 'hinoki', 'charred', 'white', 'black', 'steel'];
const STONE = ['concrete', 'concreteSmooth', 'concreteDark', 'travertine', 'corten', 'steel'];
const CUSH = ['fabricLight', 'fabric', 'white', 'black'];

export const CATALOG = {
  // Interior · living
  sofa: { name: 'Диван', cat: 'interior', group: 'Вітальня', w: 2.6, d: 0.95, h: 0.72, mat: 'fabric', mats: IN },
  sectional: { name: 'Кутовий диван', cat: 'interior', group: 'Вітальня', w: 3.2, d: 2.2, h: 0.72, mat: 'fabricLight', mats: IN },
  armchair: { name: 'Крісло', cat: 'interior', group: 'Вітальня', w: 0.85, d: 0.85, h: 0.72, mat: 'fabric', mats: IN },
  coffee: { name: 'Журнальний столик', cat: 'interior', group: 'Вітальня', w: 1.3, d: 0.75, h: 0.32, mat: 'travertine', mats: IN },
  side: { name: 'Приставний столик', cat: 'interior', group: 'Вітальня', w: 0.5, d: 0.5, h: 0.5, mat: 'travertine', mats: IN },
  rug: { name: 'Килим', cat: 'interior', group: 'Вітальня', w: 3.0, d: 2.2, h: 0.02, mat: 'fabricLight', mats: IN, layer: 'floor' },
  media: { name: 'ТВ-тумба', cat: 'interior', group: 'Вітальня', w: 2.2, d: 0.45, h: 0.45, mat: 'oak', mats: WOOD },
  shelf: { name: 'Стелаж', cat: 'interior', group: 'Вітальня', w: 2.4, d: 0.4, h: 2.2, mat: 'oak', mats: WOOD },
  fireplace: { name: 'Камін', cat: 'interior', group: 'Вітальня', w: 1.6, d: 0.5, h: 1.1, mat: 'concrete', mats: STONE },
  lamp: { name: 'Торшер', cat: 'interior', group: 'Вітальня', w: 0.4, d: 0.4, h: 1.75, mat: 'steel', mats: ['steel', 'black', 'white'] },
  pendant: { name: 'Підвісний світильник', cat: 'interior', group: 'Вітальня', w: 0.5, d: 0.5, h: 2.7, mat: 'steel', mats: ['steel', 'black', 'white'] },
  artwork: { name: 'Картина на стіні', cat: 'interior', group: 'Вітальня', w: 1.2, d: 0.05, h: 0.9, mat: 'travertine', mats: ['travertine', 'terrazzo', 'corten', 'oak', 'white', 'concrete'] },
  plant: { name: 'Рослина в горщику', cat: 'interior', group: 'Вітальня', w: 0.7, d: 0.7, h: 1.4, mat: 'concrete', mats: STONE },
  // Interior · dining + kitchen
  dining: { name: 'Обідній стіл', cat: 'interior', group: 'Їдальня та кухня', w: 2.4, d: 1.0, h: 0.75, mat: 'oak', mats: IN },
  roundtable: { name: 'Круглий стіл', cat: 'interior', group: 'Їдальня та кухня', w: 1.3, d: 1.3, h: 0.75, mat: 'travertine', mats: IN },
  chair: { name: 'Стілець', cat: 'interior', group: 'Їдальня та кухня', w: 0.48, d: 0.52, h: 0.8, mat: 'oak', mats: IN },
  stool: { name: 'Барний стілець', cat: 'interior', group: 'Їдальня та кухня', w: 0.4, d: 0.4, h: 0.75, mat: 'oak', mats: IN },
  sideboard: { name: 'Буфет', cat: 'interior', group: 'Їдальня та кухня', w: 2.0, d: 0.5, h: 0.8, mat: 'oak', mats: WOOD },
  kitchen: { name: 'Кухонний гарнітур', cat: 'interior', group: 'Їдальня та кухня', w: 3.6, d: 0.65, h: 0.92, mat: 'concreteSmooth', mats: STONE },
  island: { name: 'Кухонний острів', cat: 'interior', group: 'Їдальня та кухня', w: 2.4, d: 1.0, h: 0.92, mat: 'travertine', mats: STONE },
  upper: { name: 'Верхні шафи', cat: 'interior', group: 'Їдальня та кухня', w: 2.4, d: 0.35, h: 0.7, mat: 'oak', mats: WOOD.concat(['concreteSmooth']) },
  hood: { name: 'Витяжка', cat: 'interior', group: 'Їдальня та кухня', w: 0.9, d: 0.5, h: 1.1, mat: 'steel', mats: ['steel', 'white', 'black', 'concrete'] },
  fridge: { name: 'Висока шафа', cat: 'interior', group: 'Їдальня та кухня', w: 0.9, d: 0.65, h: 2.3, mat: 'oak', mats: WOOD },
  // Interior · sleep + work + bath
  bed: { name: 'Двоспальне ліжко', cat: 'interior', group: 'Спальня та ванна', w: 1.8, d: 2.1, h: 0.5, mat: 'fabricLight', mats: IN },
  singlebed: { name: 'Односпальне ліжко', cat: 'interior', group: 'Спальня та ванна', w: 0.95, d: 2.05, h: 0.5, mat: 'fabricLight', mats: IN },
  nightstand: { name: 'Приліжкова тумба', cat: 'interior', group: 'Спальня та ванна', w: 0.5, d: 0.4, h: 0.5, mat: 'oak', mats: WOOD },
  wardrobe: { name: 'Шафа', cat: 'interior', group: 'Спальня та ванна', w: 2.0, d: 0.62, h: 2.4, mat: 'oak', mats: WOOD },
  dresser: { name: 'Комод', cat: 'interior', group: 'Спальня та ванна', w: 1.4, d: 0.5, h: 0.8, mat: 'oak', mats: WOOD },
  desk: { name: 'Письмовий стіл', cat: 'interior', group: 'Спальня та ванна', w: 1.6, d: 0.75, h: 0.74, mat: 'oak', mats: IN },
  officechair: { name: 'Робоче крісло', cat: 'interior', group: 'Спальня та ванна', w: 0.62, d: 0.62, h: 1.0, mat: 'fabric', mats: IN },
  bath: { name: 'Ванна', cat: 'interior', group: 'Спальня та ванна', w: 1.7, d: 0.8, h: 0.55, mat: 'white', mats: ['white', 'travertine', 'terrazzo', 'concreteSmooth', 'black'] },
  shower: { name: 'Душ', cat: 'interior', group: 'Спальня та ванна', w: 1.0, d: 1.0, h: 2.1, mat: 'concreteSmooth', mats: ['concreteSmooth', 'travertine', 'terrazzo', 'white'] },
  wc: { name: 'Унітаз', cat: 'interior', group: 'Спальня та ванна', w: 0.4, d: 0.62, h: 0.8, mat: 'white', mats: ['white', 'black'] },
  basin: { name: 'Умивальник зі стільницею', cat: 'interior', group: 'Спальня та ванна', w: 1.4, d: 0.5, h: 0.85, mat: 'travertine', mats: ['travertine', 'terrazzo', 'concreteSmooth', 'oak', 'white'] },
  washer: { name: 'Пральна машина', cat: 'interior', group: 'Спальня та ванна', w: 0.6, d: 0.6, h: 0.85, mat: 'white', mats: ['white', 'black', 'steel'] },
  mirror: { name: 'Дзеркало', cat: 'interior', group: 'Спальня та ванна', w: 0.8, d: 0.04, h: 1.0, mat: 'steel', mats: ['steel', 'black', 'oak', 'white'] },
  stair: { name: 'Сходи', cat: 'interior', group: 'Конструкції', w: 1.0, d: 3.6, h: 3.0, mat: 'concrete', mats: STONE.concat(['oak']) },
  column: { name: 'Колона', cat: 'interior', group: 'Конструкції', w: 0.4, d: 0.4, h: 3.0, mat: 'concrete', mats: STONE },

  // Exterior · around the house
  car: { name: 'Автомобіль', cat: 'exterior', group: 'В’їзд', w: 4.7, d: 1.9, h: 1.42, mat: 'paint', mats: ['paint', 'white', 'steel', 'concreteDark', 'corten'] },
  carport: { name: 'Навіс для авто', cat: 'exterior', group: 'В’їзд', w: 5.6, d: 3.2, h: 2.5, mat: 'concrete', mats: ['concrete', 'steel', 'corten', 'oak'] },
  gate: { name: 'Ворота', cat: 'exterior', group: 'В’їзд', w: 3.2, d: 0.3, h: 1.9, mat: 'steel', mats: ['steel', 'corten', 'oak', 'charred'] },
  mailbox: { name: 'Поштова скринька', cat: 'exterior', group: 'В’їзд', w: 0.35, d: 0.3, h: 1.15, mat: 'corten', mats: ['corten', 'steel', 'concrete'] },
  bollard: { name: 'Світильник-стовпчик', cat: 'exterior', group: 'В’їзд', w: 0.18, d: 0.18, h: 0.8, mat: 'concreteDark', mats: ['concreteDark', 'steel', 'corten'] },
  streetlamp: { name: 'Садовий ліхтар', cat: 'exterior', group: 'В’їзд', w: 0.9, d: 0.3, h: 3.6, mat: 'steel', mats: ['steel', 'corten', 'black'] },
  fence: { name: 'Ламельний паркан', cat: 'exterior', group: 'Огорожі', w: 3.0, d: 0.1, h: 1.8, mat: 'charred', mats: ['charred', 'oak', 'hinoki', 'steel', 'corten'] },
  gardenwall: { name: 'Садова стіна', cat: 'exterior', group: 'Огорожі', w: 4.0, d: 0.3, h: 1.2, mat: 'concrete', mats: STONE },
  steps: { name: 'Вуличні сходи', cat: 'exterior', group: 'Огорожі', w: 2.0, d: 1.2, h: 0.45, mat: 'concreteSmooth', mats: STONE.concat(['oak']) },
  pergola: { name: 'Пергола', cat: 'exterior', group: 'Відпочинок надворі', w: 4.2, d: 3.2, h: 2.6, mat: 'oak', mats: ['oak', 'charred', 'steel', 'concrete', 'white'] },
  outdoorsofa: { name: 'Вуличний диван', cat: 'exterior', group: 'Відпочинок надворі', w: 2.2, d: 0.9, h: 0.7, mat: 'fabricLight', mats: CUSH },
  lounger: { name: 'Шезлонг', cat: 'exterior', group: 'Відпочинок надворі', w: 0.72, d: 2.0, h: 0.75, mat: 'fabricLight', mats: CUSH },
  parasol: { name: 'Парасоля', cat: 'exterior', group: 'Відпочинок надворі', w: 2.8, d: 2.8, h: 2.5, mat: 'fabricLight', mats: CUSH },
  outdoortable: { name: 'Вуличний стіл', cat: 'exterior', group: 'Відпочинок надворі', w: 2.2, d: 0.95, h: 0.75, mat: 'hinoki', mats: WOOD.concat(['concrete', 'travertine']) },
  grill: { name: 'Літня кухня', cat: 'exterior', group: 'Відпочинок надворі', w: 2.4, d: 0.7, h: 0.92, mat: 'concrete', mats: STONE },
  firepit: { name: 'Вогнище', cat: 'exterior', group: 'Відпочинок надворі', w: 1.2, d: 1.2, h: 0.4, mat: 'corten', mats: ['corten', 'concrete', 'steel', 'travertine'] },
  hottub: { name: 'Гаряча купіль', cat: 'exterior', group: 'Відпочинок надворі', w: 2.2, d: 2.2, h: 0.9, mat: 'charred', mats: ['charred', 'oak', 'concrete', 'travertine'] },
  bench: { name: 'Садова лава', cat: 'exterior', group: 'Відпочинок надворі', w: 1.8, d: 0.45, h: 0.45, mat: 'oak', mats: WOOD.concat(['concrete']) },
  pool: { name: 'Басейн', cat: 'exterior', group: 'Відпочинок надворі', w: 8.0, d: 3.0, h: 0.1, mat: 'water', mats: [], layer: 'surface' },
  monolith: { name: 'Скульптура', cat: 'exterior', group: 'Відпочинок надворі', w: 0.8, d: 0.8, h: 2.2, mat: 'concrete', mats: STONE.concat(['white', 'black']) },

  // Landscape · trees and planting
  tree: { name: 'Кругле дерево', cat: 'landscape', group: 'Дерева', w: 3.0, d: 3.0, h: 6.0, mat: 'leaf', mats: [] },
  multitree: { name: 'Багатостовбурне дерево', cat: 'landscape', group: 'Дерева', w: 3.6, d: 3.6, h: 5.6, mat: 'leaf', mats: [] },
  maple: { name: 'Японський клен', cat: 'landscape', group: 'Дерева', w: 3.2, d: 3.2, h: 3.8, mat: 'leaf', mats: [] },
  cypress: { name: 'Кипарис', cat: 'landscape', group: 'Дерева', w: 1.4, d: 1.4, h: 7.5, mat: 'leaf', mats: [] },
  palm: { name: 'Пальма', cat: 'landscape', group: 'Дерева', w: 4.0, d: 4.0, h: 6.5, mat: 'leaf', mats: [] },
  shrub: { name: 'Кущ', cat: 'landscape', group: 'Насадження', w: 1.4, d: 1.4, h: 1.0, mat: 'leaf', mats: [] },
  hedge: { name: 'Стрижений живопліт', cat: 'landscape', group: 'Насадження', w: 3.0, d: 0.8, h: 1.4, mat: 'leaf', mats: [] },
  grasses: { name: 'Декоративна трава', cat: 'landscape', group: 'Насадження', w: 1.0, d: 1.0, h: 0.9, mat: 'straw', mats: [] },
  flowerbed: { name: 'Клумба', cat: 'landscape', group: 'Насадження', w: 2.4, d: 1.0, h: 0.4, mat: 'concreteSmooth', mats: STONE },
  planter: { name: 'Кашпо', cat: 'landscape', group: 'Насадження', w: 1.6, d: 0.6, h: 0.6, mat: 'concrete', mats: STONE },
  boulder: { name: 'Валун', cat: 'landscape', group: 'Камінь і вода', w: 1.6, d: 1.2, h: 0.8, mat: 'concreteDark', mats: ['concreteDark', 'concrete', 'travertine'] },
  stones: { name: 'Група каменів', cat: 'landscape', group: 'Камінь і вода', w: 2.6, d: 1.6, h: 0.7, mat: 'concreteDark', mats: ['concreteDark', 'concrete', 'travertine'] },
  pond: { name: 'Ставок', cat: 'landscape', group: 'Камінь і вода', w: 5.0, d: 3.2, h: 0.05, mat: 'water', mats: [], layer: 'surface' },
  // Landscape · ground
  lawn: { name: 'Газон', cat: 'landscape', group: 'Покриття', w: 8.0, d: 6.0, h: 0.03, mat: 'grass', mats: ['grass', 'earth'], layer: 'surface' },
  paving: { name: 'Плитка', cat: 'landscape', group: 'Покриття', w: 5.0, d: 4.0, h: 0.05, mat: 'pavers', mats: ['pavers', 'concreteSmooth', 'travertine', 'terrazzo', 'concreteDark'], layer: 'surface' },
  deck: { name: 'Дерев’яний настил', cat: 'landscape', group: 'Покриття', w: 5.0, d: 3.5, h: 0.12, mat: 'hinoki', mats: ['hinoki', 'oak', 'charred'], layer: 'surface' },
  gravelbed: { name: 'Гравій', cat: 'landscape', group: 'Покриття', w: 4.0, d: 3.0, h: 0.04, mat: 'gravel', mats: ['gravel', 'raked'], layer: 'surface' },
  path: { name: 'Доріжка з каменів', cat: 'landscape', group: 'Покриття', w: 0.9, d: 5.0, h: 0.05, mat: 'travertine', mats: ['travertine', 'concreteSmooth', 'concreteDark'], layer: 'surface' },
};

export const CATS = [['interior', 'Інтер’єр'], ['exterior', 'Екстер’єр'], ['landscape', 'Ландшафт'], ['sets', 'Набори'], ['rooms', 'Кімнати']];
export const isSurface = (type) => CATALOG[type]?.layer === 'surface';

// Ready-made sets: [type, dx, dy, rot, overrides] relative to the click point.
export const SETS = {
  living: { name: 'Вітальня', cat: 'interior', note: 'Кутовий диван, килим, крісло, ТВ-зона', items: [['rug', 0, 0.2, 0, { w: 3.6, d: 2.8 }], ['sectional', -0.2, -0.6, 0], ['coffee', -0.4, 0.5, 0], ['armchair', 1.6, 1.2, -110], ['media', -0.2, 2.5, 180], ['lamp', -1.9, -1.3, 0], ['plant', 2.0, -1.3, 0], ['side', 1.6, -1.0, 0]] },
  diningset: { name: 'Їдальня', cat: 'interior', note: 'Стіл на шістьох, підвісні світильники, буфет', items: [['rug', 0, 0, 0, { w: 3.4, d: 2.4 }], ['dining', 0, 0, 0], ['chair', -0.7, -0.75, 0], ['chair', 0, -0.75, 0], ['chair', 0.7, -0.75, 0], ['chair', -0.7, 0.75, 180], ['chair', 0, 0.75, 180], ['chair', 0.7, 0.75, 180], ['pendant', -0.6, 0, 0], ['pendant', 0.6, 0, 0], ['sideboard', 0, -2.0, 0]] },
  bedroom: { name: 'Спальня', cat: 'interior', note: 'Ліжко, тумби, шафа, килим', items: [['rug', 0, 0.4, 0, { w: 2.6, d: 2.2 }], ['bed', 0, 0, 0], ['nightstand', -1.25, -0.8, 0], ['nightstand', 1.25, -0.8, 0], ['wardrobe', 0, 2.6, 180], ['armchair', 1.9, 1.3, -60]] },
  office: { name: 'Домашній кабінет', cat: 'interior', note: 'Стіл, робоче крісло, стелаж', items: [['desk', 0, 0, 0], ['officechair', 0, 0.6, 180], ['shelf', 0, -0.8, 0, { w: 2 }], ['lamp', 1.2, -0.3, 0], ['plant', -1.2, 0.2, 0]] },
  bathroom: { name: 'Ванна кімната', cat: 'interior', note: 'Ванна, душ, умивальник, унітаз', items: [['bath', -0.6, -0.9, 0], ['shower', 1.2, -0.8, 0], ['basin', -0.6, 0.95, 180], ['wc', 0.9, 1.0, 180]] },
  terrace: { name: 'Тераса', cat: 'exterior', note: 'Настил, вуличний диван, шезлонги, парасоля', items: [['deck', 0, 0, 0, { w: 7, d: 4 }], ['outdoorsofa', -1.8, -0.9, 0], ['coffee', -1.8, 0.2, 0, { mat: 'concrete' }], ['lounger', 1.6, 0.2, 0], ['lounger', 2.6, 0.2, 0], ['parasol', 2.1, -1.0, 0], ['planter', -3.0, 1.5, 90]] },
  poolgarden: { name: 'Сад із басейном', cat: 'exterior', note: 'Басейн у плитці, шезлонги, пальма', items: [['paving', 0, 0, 0, { w: 12, d: 7 }], ['pool', 0, -0.6, 0, { w: 9, d: 3.4 }], ['lounger', -2.8, 2.4, 90], ['lounger', -0.6, 2.4, 90], ['lounger', 1.6, 2.4, 90], ['parasol', 3.8, 2.2, 0], ['palm', 5.4, -2.6, 0], ['planter', -5.2, 2.6, 0]] },
  driveway: { name: 'Під’їзна доріжка', cat: 'exterior', note: 'Плитка, авто, стовпчики, скринька', items: [['paving', 0, 0, 0, { w: 4, d: 9 }], ['car', 0, 0.4, 90], ['bollard', -2.2, -3.8, 0], ['bollard', 2.2, -3.8, 0], ['bollard', -2.2, 3.8, 0], ['bollard', 2.2, 3.8, 0], ['mailbox', 2.6, 4.3, 0], ['hedge', -2.6, 0, 90, { w: 7 }]] },
  carportset: { name: 'Навіс для авто', cat: 'exterior', note: 'Крите паркування на одне авто', items: [['paving', 0, 0.4, 0, { w: 6.4, d: 4.4 }], ['carport', 0, 0, 0], ['car', 0, 0, 0], ['streetlamp', 3.4, 2.2, 0]] },
  outdoorkitchen: { name: 'Літня кухня', cat: 'exterior', note: 'Пергола, гриль-стійка, стіл', items: [['paving', 0, 0, 0, { w: 6, d: 5 }], ['pergola', 0, 0.2, 0], ['grill', 0, -1.9, 0], ['outdoortable', 0, 0.6, 0], ['bench', 0, -0.1, 0, { w: 1.8 }], ['bench', 0, 1.3, 0, { w: 1.8 }]] },
  firelounge: { name: 'Зона з вогнищем', cat: 'exterior', note: 'Крісла навколо вогнища на гравії', items: [['gravelbed', 0, 0, 0, { w: 5, d: 5 }], ['firepit', 0, 0, 0], ['armchair', 0, -1.6, 0, { mat: 'fabricLight' }], ['armchair', 1.6, 0, -90, { mat: 'fabricLight' }], ['armchair', 0, 1.6, 180, { mat: 'fabricLight' }], ['armchair', -1.6, 0, 90, { mat: 'fabricLight' }], ['grasses', 2.2, -2.2, 0], ['grasses', -2.2, 2.2, 0]] },
  zen: { name: 'Японський сад', cat: 'landscape', note: 'Прочесаний гравій, камені, клен', items: [['gravelbed', 0, 0, 0, { w: 7, d: 5, mat: 'raked' }], ['boulder', -1.6, -0.6, 20], ['stones', 1.4, 0.8, -30], ['maple', 2.6, -1.6, 0], ['path', -3.1, 0, 0, { d: 4.6 }], ['shrub', -2.4, 1.8, 0]] },
  frontgarden: { name: 'Палісадник', cat: 'landscape', note: 'Газон, доріжка, дерева, живопліт', items: [['lawn', 0, 0, 0, { w: 10, d: 7 }], ['path', 0, 0, 0, { d: 6.6 }], ['multitree', -3.2, -1.2, 0], ['tree', 3.4, 1.0, 0], ['hedge', -2.5, 3.2, 0, { w: 4.6 }], ['hedge', 2.5, 3.2, 0, { w: 4.6 }], ['flowerbed', 3.0, -2.4, 0], ['shrub', -4, 2, 0]] },
  orchard: { name: 'Гай', cat: 'landscape', note: 'Дев’ять дерев на сітці 4 м', items: [-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => [(i + j) % 2 ? 'multitree' : 'tree', i * 4, j * 4, 0, { h: 5 + ((i + 2) * (j + 3)) % 3 }])).concat([['lawn', 0, 0, 0, { w: 13, d: 13 }]]) },
  cypressrow: { name: 'Алея кипарисів', cat: 'landscape', note: 'Два ряди кипарисів на гравії', items: [['gravelbed', 0, 0, 0, { w: 4, d: 16 }], ...[-6, -3, 0, 3, 6].flatMap(y => [['cypress', -2.6, y, 0], ['cypress', 2.6, y, 0]])] },
};
