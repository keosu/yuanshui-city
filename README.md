# 沅水之城

以常德为舞台的原创开放世界驾驶游戏，浏览器运行（Three.js）。

## 运行
```
npm install
npm run dev
```
浏览器会自动打开 http://127.0.0.1:5178 。`npm run build` 打包到 `dist/`，`npm run preview` 预览。

## 操作
| 按键 | 作用 |
|---|---|
| WASD / 鼠标 / 滚轮 | 移动或驾驶 / 转视角 / 调镜头远近 |
| Shift、空格 | 奔跑、跳跃（驾驶时空格为手刹） |
| F | 上车、下车 |
| C | 切换驾驶视角：追尾、远景、车头 |
| V、B | 叫一辆共享车、换车型（轿车、出租车、越野车、面包车、轻卡、超跑、电动车、自行车） |
| M | 地图：搜索、导航、传送到任意地点 |
| E、X | 接任务、放弃任务 |
| N、J | 换电台、下一首 |
| P | 举起相机；C 换人像或风景，滚轮变焦，空格或点击按快门 |
| K、G | 换天气；打卡和测速任务中直接去下一个地点 |
| T、H、R、Esc | 按住快进时间、喇叭、回到路上、菜单（任务、角色、车库、地图、电台、设置） |

## 任务
- 早粉快跑：老西门附近出发，送到市一中、步行街、武陵阁
- 高铁接站：常德站附近出发，按时间和平稳度计分
- 环湖夜驰：柳叶湖边 5 个检查点
- 沅江游泳：从武陵阁西侧下水点出发，顺水穿过 5 道浮标再上岸。平时沿岸坡走进江里或湖里也能游
- 网红打卡：8 处地标拍照评分，照片存进相册，可以保存到电脑
- 定点测速：6 处真实路段，开车经过测速杆就记成绩，不接任务也算
- 游泳和超速只限游戏里，现实中请勿模仿

## 地图
- 地图有青绿、夜色、素色三种风格，右上角“风格”切换，小地图跟着变
- 打卡点（拍）、测速点（速）、任务点（任）都标在地图、列表和小地图上，点一下就能导航或传送

## 角色和天气
- 菜单“角色”里有 10 位主角，选择会记住
- 天气有晴、多云、小雨、雷雨、大雾、下雪，也可以自动变化。雨雪天路面变滑，行人会打伞
- 每晚 20:00 到 20:36 柳叶湖边放烟花，湖上的木栈桥可以走上去看，也能骑车上去

## 待办
- [ ] **参考真实照片优化建模**：把地标实景照片放进 `refs/地点名/`，逐个对照调整外观、比例、颜色和周边环境。优先顺序：市一中（校内各楼）、武陵阁、常德站、诗墙、大小河街、老西门、四个公园、柳叶湖摩天轮
- [ ] 按实景照片细调自动填充的楼房（目前只是风格接近）

## 哪些是真的，哪些是估计的
- 真实：路网、水系、铁路、站台、学校边界、406 栋建筑轮廓（OpenStreetMap）；万达广场和体育中心按真实轮廓建；沅江隧道是真实线位的水下隧道，双管单向，最深处在水面下约 19 米，禁行货车、公交、摩托车和非机动车
- 市一中校园可以走进去：楼的位置和轮廓是真实数据，立面为估计；滨湖、白马湖、丁玲、屈原四个公园按公开资料重建，丁玲公园湖岸由桥和园路反推，屈原公园轮廓和各景点位置为近似
- 按实景照片重建外观：常德站、市一中校门、武陵阁、诗墙、步行街、老西门、大小河街、司马楼、摩天轮、体育中心、万达广场、桃花源大桥、沅水大桥、城投新熙里和朝阳公馆
- 程序生成：其余约 5.9 万栋楼（按片区统一款式：米黄翻新老楼、面砖老楼、咖红面砖高层、浅色高层等，风格接近，不对应具体楼栋）、店铺和店名、行道树、路灯、花坛、停放的车、红绿灯位置
- 位置为近似：老西门、司马楼
- 虚构：柳叶湖摩天轮边的木栈桥和烟花表演、摩天轮的灯光花样
- 尺寸或布局为估计：桃花源大桥塔高、摩天轮直径和朝向、新熙里和朝阳公馆的楼层数与排布、体育中心主看台的朝向、司马楼前的亲水平台、防洪纪念碑
- 把实景照片放进 `refs/` 可以据此调整

## 工具
- `node tools/fetch-osm.mjs` 下载地图原始数据（有缓存，`--force` 重下）；`npm run map` 重新生成地图（会沿用现有 `map.json` 里的楼和树；重建前先用 `git show b83e5c2:public/map/map.json` 恢复旧图，否则公园的树会加两遍）
- `node tools/fetch-people.mjs` 下载人物原始模型，`node tools/build-people.mjs` 换脸、压缩成网页用的文件
- `node tools/build-car.mjs` 处理超跑模型（原文件 `CarConcept.glb` 放在 `data/raw/car/`）
- `node tools/folk.mjs` 合成两首本地民谣，再用 `node tools/build-music.mjs folk` 转成 AAC；`node tools/build-music.mjs` 把 `data/raw/music/mp3/` 的曲子转成 AAC；`python -I tools/build-font.py` 生成毛笔字体子集；`node tools/build-art.mjs` 拍载入图和任务图
- 以下都需要先 `npm run dev`：`node tools/shot.mjs "名称=at=station&h=15"` 截图；`playtest.mjs base|noodle|taxi|lake|tunnel` 玩法；`crash.mjs a|b` 碰撞和交通；`uitest.mjs` 界面；`perf.mjs mid` 帧率；`calls.mjs`、`abtest.mjs` 性能分析

## 数据与素材
地图数据 © OpenStreetMap contributors（ODbL）。材质贴图来自 Poly Haven（CC0）。人物模型和动作来自 [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox)（MIT，许可文件在 `public/people/LICENSE.txt`）。超跑改自 Khronos 的 [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept)（CC BY 4.0，已去除标志并简化，说明在 `public/models/LICENSE.txt`）。《马桑树儿搭灯台》是湖南桑植传统民歌，配器和合成为本项目自制；《沅水船歌》为本项目原创，仿澧水船工号子。其余背景音乐由 Kevin MacLeod（[incompetech.com](https://incompetech.com)）创作，以 [CC BY 4.0](http://creativecommons.org/licenses/by/4.0/) 许可使用，已转为 AAC（曲目见 `public/music/LICENSE.txt`）。标题字体为 [Ma Shan Zheng](https://github.com/googlefonts/mashanzheng)（SIL OFL 1.1，已裁剪字符，许可见 `src/ui/OFL.txt`）。其余车辆、楼房、植物、店招和音效均由代码生成；店名是虚构的通用名称，车辆不对应任何真实品牌。
`public/map/map.json` 由 OpenStreetMap 数据加工而来，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。

## 发布
`npm run deploy` 会构建并推送到 `gh-pages` 分支，GitHub Pages 随后自动更新。
