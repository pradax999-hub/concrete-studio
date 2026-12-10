// Контент сайту: проєкти лабораторії, сектори, матеріали.
// Проєкти — концептуальні дослідження, змодельовані для сайту; цифри — проєктні.

const img = (slug, shot) => `img/${slug}-${shot}.webp`;

export const PROJECTS = [
  {
    slug: 'brutalist-villa', no: '01', title: 'Бруталістська вілла', lines: ['Бруталістська', 'вілла'], sector: 'Архітектура',
    typology: 'Приватна резиденція', area: '640 м²', levels: '3', material: 'Бетон у дощатій опалубці', year: '2026', layout: 'a', ratio: '16 / 10',
    text: 'Двадцятичотириметровий брус із бетону в дощатій опалубці лежить на заскленому першому поверсі та одній стіні-пілоні, а далі виносить консоль на шість метрів і затіняє басейн. Стрічкове вікно тягнеться вздовж усього верхнього поверху; кімната на даху обрамлює один квадрат неба.',
    palette: ['concrete', 'concreteSmooth', 'oak', 'glass', 'steel'],
  },
  {
    slug: 'concrete-residence', no: '02', title: 'Бетонна резиденція', lines: ['Бетонна', 'резиденція'], sector: 'Дизайн екстер’єру',
    typology: 'Одноповерховий будинок', area: '1 120 м²', levels: '1 + крило', material: 'Литі бетонні ребра', year: '2026', layout: 'b', ratio: '4 / 5',
    text: 'Двадцять вісім бетонних ребер із кроком 1,25 м прикривають скляну залу на темному цоколі. Уранці ребра креслять на підлозі рухомий годинник тіней; глухе крило позаду ховає приватні кімнати.',
    palette: ['concrete', 'concreteDark', 'oak', 'glass', 'gravel'],
  },
  {
    slug: 'japanese-house', no: '03', title: 'Японський мінімалістичний дім', lines: ['Японський', 'мінімалізм'], sector: 'Архітектура',
    typology: 'Дім і чайний павільйон', area: '310 м²', levels: '1', material: 'Обпалений кедр, хінокі', year: '2025', layout: 'c', ratio: '3 / 4',
    text: 'Два низькі павільйони під плитами даху завтовшки шістнадцять сантиметрів, з’єднані критою галереєю. Обпалений кедр закриває тил; сьодзі та скло відкривають фасад до саду з прочесаного гравію та трьох каменів.',
    palette: ['charred', 'hinoki', 'shoji', 'raked', 'concreteSmooth'],
  },
  {
    slug: 'luxury-penthouse', no: '04', title: 'Розкішний пентхаус', lines: ['Розкішний', 'пентхаус'], sector: 'Дизайн інтер’єру',
    typology: 'Резиденція на даху вежі', area: '540 м² + тераси', levels: '2', material: 'Скло, травертин', year: '2026', layout: 'd', ratio: '4 / 3',
    text: 'Два засклені рівні на даху вежі під бетонним навісом на чотирьох тонких колонах. Інфініті-басейн тягнеться південним краєм, тож у сутінках місто опиняється просто під лінією води.',
    palette: ['travertine', 'oak', 'glass', 'water', 'fabric'],
  },
  {
    slug: 'modern-interior', no: '05', title: 'Сучасний інтер’єр', lines: ['Сучасний', 'інтер’єр'], sector: 'Дизайн інтер’єру',
    typology: 'Вітальня подвійної висоти', area: '126 м²', levels: '1 + антресоль', material: 'Травертин, бетон', year: '2026', layout: 'e', ratio: '4 / 5',
    text: 'Семиметрова зала зі шліфованого травертину та бетону в дощатій опалубці. Засклена східна стіна щоранку кидає на підлогу сітку імпостів; щілина в даху омиває бетонну стіну світлом згори; вогонь горить низько в стіні.',
    palette: ['travertine', 'concrete', 'concreteSmooth', 'fabric', 'oak'],
  },
  {
    slug: 'experimental-landscape', no: '06', title: 'Експериментальний ландшафт', lines: ['Експериментальний', 'ландшафт'], sector: 'Ландшафтна архітектура',
    typology: 'Публічний рельєф', area: '2,8 га', levels: '8 терас', material: 'Бетонні борти, гравій', year: '2025', layout: 'f', ratio: '2 / 1',
    text: 'Вісім терас із перепадом 0,9 м, утримані бетонними бортами, піднімаються до однієї прямої лінії: п’ятдесятиметрової кладки, що сходить із вершини й обривається в повітрі над ставком.',
    palette: ['raked', 'concrete', 'gravel', 'water', 'leaf'],
  },
  {
    slug: 'organic-architecture', no: '07', title: 'Органічна архітектура', lines: ['Органічна', 'архітектура'], sector: '3D-візуалізація',
    typology: 'Багатофункціональна вежа', area: '2 900 м²', levels: '7', material: 'Плити з вапняної штукатурки', year: '2026', layout: 'g', ratio: '1 / 1',
    text: 'Сім штукатурених плит, кожна з контуром, повернутим відносно нижньої, огортають скляні ядра та озеленені краї. Жодні два поверхи не мають однакового обрису, і кожна тераса затіняє ту, що під нею.',
    palette: ['plaster', 'glass', 'white', 'leaf', 'oak'],
  },
  {
    slug: 'material-experiments', no: '08', title: 'Досліди з матеріалами', lines: ['Досліди з', 'матеріалами'], sector: 'Дослідження матеріалів',
    typology: 'Випробувальна зала', area: '330 м²', levels: '1', material: 'Вісім зразків', year: '2026', layout: 'h', ratio: '4 / 5',
    text: 'Випробувальна зала для восьми поверхонь під одним скісним світлом: бетон, травертин, дуб радіального розпилу, воронована сталь, тераццо, низькозалізисте скло, кортен-сталь і обпалений кедр. Торкніться зразка в моделі, щоб прочитати його дані.',
    palette: ['concrete', 'travertine', 'oak', 'steel', 'terrazzo'],
  },
].map(p => ({ ...p, cover: img(p.slug, 'cover'), wide: img(p.slug, 'wide'), detail: img(p.slug, 'detail') }));

export const projectBySlug = Object.fromEntries(PROJECTS.map(p => [p.slug, p]));

export const SECTORS = [
  { name: 'Архітектура', short: 'Будівлі цілком — від об’єму до вузла.', img: 'img/brutalist-villa-wide.webp', to: '#project-brutalist-villa' },
  { name: 'Дизайн інтер’єру', short: 'Простори, налаштовані на світло, матеріал і життя.', img: 'img/modern-interior-cover.webp', to: '#project-modern-interior' },
  { name: 'Дизайн екстер’єру', short: 'Фасади, екрани, пороги та підходи до дому.', img: 'img/concrete-residence-cover.webp', to: '#project-concrete-residence' },
  { name: 'Ландшафтна архітектура', short: 'Рельєф, сформований так само ретельно, як стіни.', img: 'img/experimental-landscape-cover.webp', to: '#project-experimental-landscape' },
  { name: '3D-візуалізація', short: 'Кожна модель освітлена, розрізана й відрендерена наживо.', img: 'img/organic-architecture-detail.webp', to: '#project-organic-architecture' },
  { name: 'Дослідження матеріалів', short: 'Поверхні, перевірені одним скісним світлом.', img: 'img/material-experiments-detail.webp', to: '#project-material-experiments' },
  { name: 'AI-лабораторія дизайну', short: 'Плани, згенеровані за брифом і доопрацьовані вручну.', img: 'img/plan-generated.webp', to: '#studio' },
];

// Типові довідкові значення; конкретні продукти відрізняються.
export const MATERIAL_CARDS = [
  { key: 'concrete', name: 'Бетон у дощатій опалубці', img: 'img/mat-concrete.webp', finish: 'Опалубка з необрізної дошки', density: '2 400', lambda: '1,7', note: 'Дошки 150 мм, отвори від стяжок у сітці 600 × 1200.' },
  { key: 'travertine', name: 'Шліфований травертин', img: 'img/mat-travertine.webp', finish: 'Шліфований, розпил по жилах', density: '2 450', lambda: '1,7', note: 'Розпил уздовж нашарувань відкриває довгі жилки.' },
  { key: 'oak', name: 'Дуб радіального розпилу', img: 'img/mat-oak.webp', finish: 'Радіальний розпил, олія', density: '710', lambda: '0,17', note: 'Радіальний розпил зберігає волокна прямими й стабільними.' },
  { key: 'steel', name: 'Воронована сталь', img: 'img/mat-steel.webp', finish: 'Хімічне воронування, віск', density: '7 850', lambda: '50', note: 'Ручна обробка: кожен лист виглядає трохи інакше.' },
  { key: 'terrazzo', name: 'Тераццо', img: 'img/mat-terrazzo.webp', finish: 'Шліфоване й поліроване', density: '2 300', lambda: '1,8', note: 'Мармурова й базальтова крихта в сірій цементній матриці.' },
  { key: 'glass', name: 'Низькозалізисте скло', img: 'img/mat-glass.webp', finish: 'Ламіноване, низький вміст заліза', density: '2 500', lambda: '1,0', note: 'Мало заліза — немає зеленого відтінку на торці.' },
  { key: 'corten', name: 'Кортен-сталь', img: 'img/mat-corten.webp', finish: 'Попередньо сформована патина', density: '7 850', lambda: '50', note: 'Патина захищає лист — фарба не потрібна.' },
  { key: 'charred', name: 'Обпалений кедр', img: 'img/mat-charred.webp', finish: 'Обпалений, брашований', density: '370', lambda: '0,11', note: 'Обпалення сповільнює старіння й захищає від комах.' },
];

export const materialByKey = Object.fromEntries(MATERIAL_CARDS.map(m => [m.key, m]));
