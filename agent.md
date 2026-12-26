# 沅水之城：开发交接

给接手开发的人和 AI 助手看的。先读这一篇，再按需要翻 `README.md`（玩法、素材出处、哪些内容是估计的）和代码。

## 1. 这是什么
- 以湖南常德为舞台的原创开放世界驾驶游戏，浏览器直接玩。Vite 8 + Three.js 0.188（WebGL2），纯 JavaScript，没有框架和物理引擎。
- 线上地址：https://keosu.github.io/yuanshui-city/ （`gh-pages` 分支）；源码在 `main` 分支；实景照片由用户放在 `ref` 分支。
- 世界约 13×13 公里，1:1，路网、水系、铁路来自 OpenStreetMap。
- 名字、角色、界面、任务都是原创，不用其他游戏的内容，也不用真实车标和商户名。

## 2. 做事的优先顺序
1. **城市和地标的真实感最重要。** 地标要照实景照片做，位置对照卫星图。参考过 zhuhai.ynot.games 的完成度，只看质量，不拿它的素材。
2. 玩法从简，但竞速要好玩。
3. 人物都是中国人，动作要和载具配合（骑车握把、蹬踏板，打伞举手）。
4. 界面要像正式上线的游戏，各页风格统一。文案用平实的中文，任务名用有画面感的短语，真实地名不能删字（穿紫河就是穿紫河）。
5. 测试只做关键项，精力留给画面和体验。
6. 真实与估计要分清：拿不准的写进 README 的“哪些是真的，哪些是估计的”，不要编造人名、题字、碑文。

## 3. 跑起来
```
npm install
npm run dev        # http://127.0.0.1:5178
npm run build      # 输出 dist/
```
网址参数：`?at=地点id`、`h=钟点`、`cam=x,y,z,tx,ty,tz`、`q=low|mid|high`、`wx=天气`、`manual`（不自动渲染，由脚本调用 `G.frame(dt)`）、`auto`（跳过标题页）。

控制台里的 `window.G` 有 `game world sky weather renderer camera scene PLACES frame THREE`。常用：`G.game.teleport('yizhong')`、`G.game.warpTo(x, z)`、`G.game.summon('bicycle')`、`G.game.missions.start(def)`、`G.sky.hour = 20`。改完钟点设 `G.sky.last = -9`，环境反光会立刻重算。`G.game.rig.free = [相机, 看向]` 固定镜头。

## 4. 目录
| 位置 | 内容 |
|---|---|
| `src/main.js` | 启动、加载进度、主循环、画质档位、网址参数 |
| `src/world/` | `world.js` 地面、道路、水面、楼房、碰撞、分块；`places.js` 地标坐标（工具和游戏共用）；`facade.js` 楼房立面；`street.js` `props.js` 街道设施；`flora.js` 植物；`signs.js` 店招；`sky.js` `weather.js` 天空和天气；`fountain.js` 喷泉；`mural.js` 画墙；`nightshow.js` 柳叶湖夜景；`route.js` 游船航线；`lean.js` 手机省内存 |
| `src/landmarks/` | `index.js` 总入口；`kit.js` 建模工具箱；`parts.js` 桥、亭、石、雕像等共用件；`yizhong.js` 市一中总图，`school.js` 校内各楼和大将亭等景点；其余一个文件一处地标 |
| `src/game/` | `game.js` 主角、按键、上下车；`vehicle.js` 汽车和两轮车的操控；`boards.js` 滑板、水翼、飞剑；`cars.js` `bikes.js` 车辆外形和参数表 `SPEC`；`traffic.js` 车流和行人；`people.js` 人物动作；`missions.js` `race.js` `tour.js` `swim.js` `photo.js` `traps.js` 各种玩法；`phys.js` `smash.js` `dents.js` `fx.js` 碰撞、撞飞、凹痕、特效；`sound.js` `music.js` 声音；`title.js` 标题画面 |
| `src/ui/` | `hud.js` 游戏内界面；`ride.js` 选车条；`menu.js` 菜单各页；`garage.js` 车库和角色展厅；`map.js` 地图；`help.js` 操作页；`touch.js` 触控；`style.css` `pages.css` `touch.css` |
| `public/` | 约 49 MB：`map/map.json` 地图数据，`people/` 人物，`models/` 超跑，`music/`，`tex/` 贴图，`ui/` 缩略图和图标，`sw.js` 离线缓存 |
| `tools/` | 数据生成、截图、测试、发布脚本 |
| `data/raw/` `shots/` `refs/` | 原始下载、截图、参考资料。前两个不进仓库，换电脑后要重新下载 |

## 5. 坐标和约定
- x 向东，z 向南，y 向上，单位米。原点是北纬 29.04、东经 111.69；`ll(纬, 经)` 换算。高德、百度坐标要先转成 WGS84。
- 朝向 θ：前方是 `(sinθ, cosθ)`，右手边是 `(−cosθ, sinθ)`。
- `Kit(world, x, z, ry, y)`：局部 +x 是 `(cos ry, −sin ry)`，+z 是 `(sin ry, cos ry)`，正面一般朝 +z。`k.box/cyl/surf/roof/text/solid`，最后 `k.done(可见距离)`。`{ col: 1 }` 加碰撞，`walk: true` 表示人能站上去，`solid()` 只有碰撞没有形状。
- `map.json` 里坐标是分米整数。
- 顶点色数值大于 1.5 的面当作灯，夜里会亮。灯带颜色别超过约 2，否则会发白。
- 代码风格：紧凑，一行写多句，注释用中文。**不要在一行代码中间插 `//` 注释**，后半行会被注释掉。
- 数据文件带内容指纹（`vite.config.js` 和 `asset.js`），取 `public/` 里的文件要用 `asset('路径')`。
- 毛笔字体是裁剪过的。改了任务名、车名、地名、菜单字后运行 `python -I tools/build-font.py`，需要 `data/raw/font/MaShanZheng-Regular.ttf`。没收录的字会退回系统楷体，看起来深浅不一。

## 6. 常见改动怎么做
- **照照片改地标**：从 `ref` 分支取照片 → 对照卫星图定位置和朝向 → 改 `src/landmarks/` → `node tools/views.mjs 名字 3 '[["a",[相机],[看向]], ...]'` 拍几个角度和照片对比 → 检查脚底、碰撞和夜景 → 更新 README 的真假说明。
- **加载具**：`cars.js` 的 `SPEC` 加参数，`models.js` 接外形，`game.js` 的 `KINDS`、`PAINT`、`fits()`（哪些地方能叫出来），`ride.js` 的 `WORD`（一句话介绍）和 `GROUP`，再用 `node tools/build-art.mjs card` 拍缩略图。它会重写全部 `v_*`、`h_*`，只留需要的几张。
- **加任务**：`missions.js` 的 `def`，配图 `public/ui/m_id.jpg`（`build-art.mjs`）。
- **选车条**：V 打开，只列当前位置能用的。实例是 `game.pick`；`game.ride(v)` 是另一个函数，表示踏上滑板、水翼或飞剑，两者不要重名。
- **重建地图**：先 `git show b83e5c2:public/map/map.json > public/map/map.json` 恢复旧图，再 `npm run map`，否则公园的树会加两遍。

## 7. 测试（先开 `npm run dev`）
| 命令 | 查什么 |
|---|---|
| `node --check 文件` | 语法 |
| `node tools/uitest.mjs [网址]` | 菜单、地图、选车、开车 |
| `node tools/touchtest.mjs [网址] [844x390]` | 手机触控 |
| `node tools/racetest.mjs 网址 ride`、`… race` | 滑板、水翼、飞剑、四场竞速 |
| `node tools/crash.mjs a`、`b` | 碰撞和交通 |
| `node tools/playtest.mjs base`（或 `noodle taxi lake tunnel`） | 走路、上车、任务 |
| `node tools/ground.mjs 0/2`、`1/2` | 脚底和地面是否对得上 |
| `node tools/perf.mjs mid` | 1080p 帧率，单独跑才准 |
| `npm run build` 后 `node tools/pwatest.mjs` | 安装和离线，单独跑 |

测试用 `puppeteer-core` 调用本机 Edge，路径写在脚本里。同时最多开两个浏览器，三个会让结果不可靠。Radeon 890M 核显、1080p 中画质的参考值是 40 到 48 帧左右。

## 8. 发布
```
git push origin main
npm run deploy     # 构建，提交到 gh-pages 并推送
```
推送没有凭据时，用 GitHub CLI 提供：`git -c credential.helper= -c credential.helper='!gh auth git-credential' push origin main gh-pages`。推送后一两分钟生效；看线上 `index.html` 里的 `assets/index-*.js` 是否已换新，再用线上网址跑一遍 `uitest` 和 `touchtest`。

## 9. 踩过的坑
- **iPhone Safari**：画布总量和单页内存有上限。贴图上传显卡后释放画布（`lean.js`），手机用小一号贴图。只在电脑的 WebKit 里验证过，没有真机结果。
- **手机路面发黑**：路面着色和白天光照已重做，再改 `world.js` 的路面材质后要用触控模式再看一遍。
- **半透明的门发白**：要透出后面的门洞，用真实洞口（`archHole`），不要用不透明的白板。
- **楼层和台阶**：平台之间留了缝（出现过 0.7 米的），人会直接掉到地面，要补 `walk` 的实体。
- **车轮高速倒转**：每帧转角有上限，转快后换成模糊盘。
- **路面标线闪动**：同一高度的面会抢深度，标线要抬高或合进路面贴图。
- **车辆突然消失**：车流只在镜头外回收，改 `traffic.js` 时别破坏这一点。
- **换头角色的颈口**：头和身体来自不同模型时，后领到颈口可能缺一块面，从背后能看穿。在 `tools/build-people.mjs` 里给这个人物加 `nape: 1` 重新生成，只重做一个人用 `node tools/build-people.mjs ayuan`。
- **加色发光**：白天叠在亮背景上会过曝，任务光圈按距离变淡。

## 10. 现状和待办
已完成：路网和约 6 万栋楼、20 多处地标、市一中照片级重建、4 场竞速和 8 个任务、11 种载具、10 位主角、天气昼夜、电台、手机触控、离线安装。

待办：
- [ ] 按照片细化其余地标，顺序：武陵阁、常德站、诗墙、大小河街、老西门、四个公园、摩天轮。等 `ref` 分支有新照片再做。
- [ ] 按实景细调自动填充的楼房。
- [ ] iPhone 真机验证。
- [ ] 大将亭：底座生平的原文、匾额落款的人名在照片里看不清，拿到近照后替换。
- [ ] 文华堂楹联下半截被栏杆挡住，只刻了看得见的部分。
