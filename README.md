# 沅水之城

以常德为舞台的原创开放世界驾驶游戏，浏览器运行（Three.js）。

## 运行
```
npm install
npm run dev
```
浏览器会自动打开 http://127.0.0.1:5178 。`npm run build` 打包到 `dist/`，`npm run preview` 预览。

## 操作
WASD 移动/驾驶，鼠标转视角，Shift 奔跑，空格 跳跃/手刹，F 上下车，V 叫共享车，C 换车型，
E 接任务，X 放弃任务，M 地图（点击设导航点），T 快进时间，H 喇叭，R 回到路上，Esc 菜单（可传送、改画质）。

## 任务
- 早粉快跑：老西门附近出发，送到市一中、步行街、武陵阁
- 接站：常德站附近出发，按时间和平稳度计分
- 环湖夜驰：柳叶湖边 5 个检查点

## 哪些是真的，哪些是估计的
- 真实：路网、水系、铁路、站台、学校边界、406 栋建筑轮廓（OpenStreetMap）
- 程序生成：其余约 5.9 万栋楼、行道树、路灯
- 位置为近似：武陵阁、老西门、司马楼
- 外观或尺寸为估计：市一中校门、摩天轮、桃花源大桥的塔高和主跨、武陵阁高度、防洪纪念碑
- 把实景照片放进 `refs/` 可以据此调整

## 工具
- `node tools/fetch-osm.mjs` 下载地图原始数据（有缓存，`--force` 重下）；`npm run map` 重新生成地图
- `node tools/shot.mjs 名称=at=station&h=15` 截图；`node tools/playtest.mjs base|noodle|taxi|lake` 玩法测试；`node tools/perf.mjs mid` 帧率（都需要先 `npm run dev`）

## 数据与素材
地图数据 © OpenStreetMap contributors（ODbL）。材质贴图来自 Poly Haven（CC0）。其余模型、立面、音效均由代码生成。
`public/map/map.json` 由 OpenStreetMap 数据加工而来，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。

## 发布
`npm run deploy` 会构建并推送到 `gh-pages` 分支，GitHub Pages 随后自动更新。
