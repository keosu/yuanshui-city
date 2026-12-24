// 地标坐标（WGS84）。工具脚本和游戏共用。局部坐标：x 向东，z 向南，单位米。
export const LAT0 = 29.04, LON0 = 111.69;
export const ll = (la, lo) => [(lo - LON0) * 97325, (LAT0 - la) * 110850];
export const BOUND = { x0: -6800, x1: 6800, z0: -6640, z1: 6640 };
const P = (id, name, la, lo, r, rot = 0, approx = false) => { const [x, z] = ll(la, lo); return { id, name, x, z, r, rot, approx }; };
// r：禁止程序化楼房进入的半径；approx：公开资料里没有精确坐标，为近似位置
export const PLACES = [
  P('station', '常德站', 29.07407, 111.68934, 0, -0.228),
  P('yizhong', '常德市一中', 29.0374, 111.6930, 0, Math.PI / 2),
  P('bridge1', '沅水大桥', 29.0236, 111.6973, 0),
  P('bridge3', '桃花源大桥', 29.0233, 111.6535, 0),
  P('shiqiang', '常德诗墙', 29.0262, 111.6944, 0),
  P('wulingge', '武陵阁', 29.0287, 111.6893, 42, 0, true),
  P('buxing', '武陵阁步行街', 29.0310, 111.6884, 0),
  P('laoximen', '老西门', 29.0340, 111.6832, 95, 0, true),
  P('hejie', '大小河街', 29.0512, 111.7132, 0),
  P('wheel', '柳叶湖摩天轮', 29.0752, 111.7439, 75, 0),
  P('simalou', '司马楼', 29.0672, 111.7315, 40, 0, true),
  P('stadium', '常德市体育运动中心', 29.0532, 111.6897, 135),
  P('mall', '万达广场', 29.0592, 111.6755, 98),
];
export const place = id => PLACES.find(p => p.id === id);
