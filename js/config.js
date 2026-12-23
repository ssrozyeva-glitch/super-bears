// Данные миров. Координаты в метрах: x — вправо, z — вперёд.
export const worlds = {
  town:  { name:'Черепахоград',  price:0,     reward:5,   sky:'#9fd6f2', ground:'#7dbb62', road:'#8b8f96', walk:'#d9cdb4', leaf:'#3f9950',
           cages:[[-2,13],[3,23],[-4,34]], keys:[[-5,8],[5,18],[0,30]] },
  snow:  { name:'Снежная долина', price:1000, reward:50,  sky:'#c4e2f4', ground:'#eef5f8', road:'#a9bccb', walk:'#dbe7ee', leaf:'#5f8f88',
           cages:[[-3,14],[4,25],[-4,37]], keys:[[4,8],[-5,20],[2,32]] },
  beach: { name:'Страшный пляж', price:50000, reward:100, sky:'#86c4d8', ground:'#e6d18b', road:'#b79a6a', walk:'#d6be8a', leaf:'#4f8a52',
           cages:[[-2,15],[4,27],[-4,39]], keys:[[4,8],[-5,21],[2,34]] }
};
// Дома: центр x, центр z, ширина, глубина, цвет стен, цвет крыши
export const houses = [
  { x:-5.3, z:18, w:4.2, d:5, wall:'#f2c879', roof:'#b9503f' },
  { x:5.4,  z:31, w:4.6, d:5, wall:'#a9cfe0', roof:'#4d5f8a' },
  { x:5.8,  z:10, w:4,   d:4, wall:'#f1a58c', roof:'#6f7f45' }
];
export const lava = { x1:-9.6, x2:-7, z1:25, z2:30 };
export const bounds = { x:9, z1:0, z2:48 };
