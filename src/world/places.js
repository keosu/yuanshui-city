// 地标坐标（WGS84）。工具脚本和游戏共用。局部坐标：x 向东，z 向南，单位米。
export const LAT0 = 29.04, LON0 = 111.69;
export const ll = (la, lo) => [(lo - LON0) * 97325, (LAT0 - la) * 110850];
export const BOUND = { x0: -6800, x1: 6800, z0: -6640, z1: 6640 };
const P = (id, name, la, lo, r, rot = 0, approx = false) => { const [x, z] = ll(la, lo); return { id, name, x, z, r, rot, approx }; }, X = (id, name, x, z, r, rot = 0, approx = false) => ({ id, name, x, z, r, rot, approx });
// r：禁止程序化楼房进入的半径；approx：公开资料里没有精确坐标，为近似位置
export const PLACES = [
  P('station', '常德站', 29.07407, 111.68934, 0, -0.228),
  P('yizhong', '常德市一中', 29.0374, 111.6930, 0, Math.PI / 2),
  X('campus', '市一中校园', 214, 232, 0),
  P('bridge1', '沅水大桥', 29.0236, 111.6973, 0),
  P('bridge3', '桃花源大桥', 29.0233, 111.6535, 0),
  P('shiqiang', '常德诗墙', 29.0262, 111.6944, 0),
  X('wulingge', '武陵阁', -450.7, 1005.6, 66, 2.751),
  X('xinxili', '城投新熙里', -790, -600, 0, .03),
  X('tunnel', '沅江隧道', -1506, 200, 0),
  P('buxing', '武陵阁步行街', 29.0310, 111.6884, 0),
  P('laoximen', '老西门', 29.0340, 111.6832, 95, 0, true),
  P('hejie', '大小河街', 29.0512, 111.7132, 0),
  P('wheel', '柳叶湖摩天轮', 29.0752, 111.7439, 75, 0),
  P('simalou', '司马楼', 29.0672, 111.7315, 40, 0, true),
  P('stadium', '常德市体育运动中心', 29.0532, 111.6897, 135),
  P('mall', '万达广场', 29.0592, 111.6755, 98),
];
export const XXL = { x: -872, z: -513, ry: .03 }; // 城投新熙里地块原点（路口东北角），局部 x 向东、-z 向北
const loc = (o, lx, lz) => [o.x + lx * Math.cos(o.ry) + lz * Math.sin(o.ry), o.z - lx * Math.sin(o.ry) + lz * Math.cos(o.ry)];
const pit = (id, o, lx, lz, hw, hd, y, y2 = y) => { const [x, z] = loc(o, lx, lz); return { id, x, z, hw, hd, ry: o.ry, y, y2 }; };
const LX = PLACES.find(p => p.id === 'laoximen');
// 地面开洞：下沉广场、水街。y 为 -z 侧标高，y2 为 +z 侧标高（台阶）
export const PITS = [pit('court', XXL, 84, -96, 25, 17, -5), pit('stair', XXL, 84, -73, 6, 6, -5, 0), pit('canal', { x: LX.x, z: LX.z, ry: 0 }, 12, 0, 62, 4.2, -2.4)];
export const TUNNEL = { ids: [958797832, 824029766], depth: 19, mouth: 6.4 };
export const place = id => PLACES.find(p => p.id === id);
