// Данные миров. Координаты в метрах: x — вправо, z — вперёд.
export const worlds = {
  town:  { name:'Черепахоград',  price:0,     reward:5,   sky:'#9fd6f2', ground:'#7dbb62', road:'#8b8f96', walk:'#d9cdb4', leaf:'#3f9950',
           cages:[[-2,13],[3,23],[-4,34],[-6.5,22.5],[2.2,44]], keys:[[-5,8],[5,18],[0,30],[6,36],[-6.5,38]] },
  snow:  { name:'Снежная долина', price:50, reward:50,  sky:'#c4e2f4', ground:'#f1f7fb', road:'#b7cbdb', walk:'#dce9f2', leaf:'#5f8f88',
           cages:[[-3,14],[4,25],[-4,37],[-6.5,22.5],[2.2,44]], keys:[[2.4,7.4],[-1.5,20],[2,32],[6,36],[-6.5,38]] },
  beach: { name:'Страшный пляж', price:100, reward:100, sky:'#d8708a', ground:'#e8c583', road:'#a98457', walk:'#d2aa72', leaf:'#4f8a52',
           cages:[[-2,15],[4,27],[-4,39],[-6.5,22.5],[2.2,44]], keys:[[2.4,7.4],[-1.5,21],[2,34],[6,36],[-6.5,38]] }
};
// Цвета пар «ключ — клетка»
export const KEY_COLORS = ['#ff4d6d', '#2f8cff', '#ffb000', '#35c46a', '#b05cff'];
// Скины медведя: только внешний вид
export const skins = [
  { id:'classic', name:'Обычный', price:0 },
  { id:'panda', name:'Панда', price:30 },
  { id:'polar', name:'Белый медведь', price:50 },
  { id:'hero', name:'Супергерой', price:80 },
  { id:'pirate', name:'Пират', price:100 },
  // Брат открывается после победы (когда его вылечили)
  { id:'brother', name:'Брат', price:0, needsWin:true }
];
// Общий рейтинг. Это «публичный» ключ, он предназначен для сайтов.
export const supabase = {
  url: 'https://fjybpucygxdplkkgcjaq.supabase.co',
  key: 'sb_publishable_gd52MBzxe2YDg2lvJMIz4Q_HffO0R9t'
};
// Секреты и сюрпризы в городе (во всех мирах на одних местах)
export const secrets = {
  goldKey:   { x:6.2,  z:13.8 },   // спрятан за домом
  goldChest: { x:7.4,  z:20.5 },
  mushroom:  { x:-3.8, z:30.5 },
  rainbow:   { x:-6.5, z:10.5 }
};
export const GOLD_REWARD = 50, RAIN_REWARD = 20;
export const GROW_TIME = 8, MUSHROOM_WAIT = 20, DANCE_TIME = 2;
// Дома: центр x, центр z, ширина, глубина, цвет стен, цвет крыши
export const houses = [
  { x:-5.3, z:18, w:4.2, d:5, wall:'#f2c879', roof:'#b9503f' },
  { x:5.4,  z:31, w:4.6, d:5, wall:'#a9cfe0', roof:'#4d5f8a' },
  { x:5.8,  z:10, w:4,   d:4, wall:'#f1a58c', roof:'#6f7f45' },
  { x:5.8,  z:40, w:4.6, d:4, wall:'#9b5de5', roof:'#f15bb5', party:true }
];
// Скала с секретной дверью (такие же твёрдые стены, как у дома)
export const secretRock = { x:-7, z:45, w:4, d:4 };
// Комнаты за дверями: ширина от -half до half, глубина от 0 до depth
export const rooms = { half:5, depth:10, trampoline:{ x:2.8, z:5.5, r:1.3 }, chest:{ x:0, z:7.5 } };
export const chestCoins = { town:30, snow:60, beach:100 };
// Ширина дверного проёма и толщина стен
export const DOOR = 1.8, WALL_T = .2;
// Твёрдые стены дома: прямоугольники [x1, x2, z1, z2]. Дверь смотрит в сторону старта.
export function wallsOf({ x, z, w, d }) {
  const l = x - w/2, r = x + w/2, front = z - d/2, back = z + d/2;
  return [
    [l, l+WALL_T, front, back],
    [r-WALL_T, r, front, back],
    [l, r, back-WALL_T, back],
    [l, x-DOOR/2, front, front+WALL_T],
    [x+DOOR/2, r, front, front+WALL_T]
  ];
}
export const lava = { x1:-9.6, x2:-7, z1:25, z2:30 };
// Финал: лавовая яма поперёк дороги и три лепестка цветка клус
export const finalLava = { x1:-2.6, x2:2.6, z1:22.2, z2:24.8 };
export const petalSpots = [[-6,13],[6,26],[-4,42]];
export const bounds = { x:9, z1:0, z2:48 };
