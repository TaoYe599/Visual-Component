# SYDNEY — Jacaranda Days · 3D 街角微缩景观

十一月 spring 的悉尼历史街角：**悬浮的方形微缩切片**上，一栋 1862 年的三层圆角老建筑被蓝花楹环抱。绘本微缩模型 × 独立印刷杂志的双重质感——左侧是编辑部式排版，右侧是可用鼠标环视、滚轮推近的 3D 街角；日光 / 黄金时刻 / 入夜三种光线氛围无缝切换，并有两段可进入的叙事特写。

**打开方式：双击 `jacaranda-days.html`** —— 单文件（three.js 0.186.1、字体、全部纹理与封面画作均已内联），无网络、无依赖，`file://` 直接可用。

![日光总览](shots/day.png)

## 交互

| 操作 | 行为 |
|---|---|
| 拖拽 | 环绕街角（自定义轨道相机，带阻尼） |
| 滚轮 / 双指 | 推近拉远（半径 9.5–46） |
| `01 · Under the jacaranda.` 或点击紫色长椅 | 镜头推向长椅，背景虚化，浮现白框海港油画（歌剧院 + 海港大桥），移动鼠标触发画框 / 风景 / 花枝三层 2.5D 视差 |
| `02 · Stories from the street.` 或点击杂志架 / 墙面画框 | 镜头推近长椅、鹅颈灯与两幅装裱封面的斜侧特写；右侧滑出米白纸感卡片《THE CORNER EDIT》，可翻页浏览 01/02《The Studio》与 02/02《Vogue》 |
| `Overview` / `By the bench` / `Slow orbit 360°` | 三组视角；Slow orbit 为持续缓速环绕，拖拽即接管 |
| `DAYLIGHT` / `GOLDEN HOUR` / `AFTER DARK` | 三种光线氛围（1.35 s 平滑过渡；3D 灯光、天空、材质、UI 墨色同步） |
| `Esc` / 点击遮罩 / `← Back to the street` | 关闭叙事层并回到街角 |
| `←` / `→` | 特写卡片翻页 |

每个氛围的 UI 色板（墨色、辅色、纸底、分割线）与场景灯光共用同一组参数，日夜切换时左侧排版栏会自动从深灰墨色过渡到暖白。

## 场景清单

**建筑（1862）**
- 奶油米白微颗粒灰泥三层立面，楼层腰线、齿饰檐口；临街转角圆弧过渡，女儿墙在转角向上拱起，弧形石膏带上刻深色复古数字 `1862`。
- 二层弧形阳台：深灰波纹铁雨棚、纤细白铁柱与柱头托架、白色维多利亚铸铁雕花栏杆（程序化 Sydney Filigree 镂空贴图 + 对应深度材质），檐下三盏暖光黑吊灯。
- 一层弧形转角设两对白色法式双开玻璃门、石质门槛与门头线脚；三只垂吊陶盆绿植藤蔓。
- 四面多格白色木框窗（含百叶与窗楣），窗内为暖色书店剪影；白天叠加冷调天空反光（sheen），夜间转为琥珀室内光。
- 左墙黑色鹅颈壁灯；两扇底层窗上装裱《The Studio》1893 黑白新艺术封面与复古水彩《Vogue》封面。
- 屋面烟囱、陶土烟囱帽、波纹水罐、通风帽。

**街道与树木**
- 24.8 单位方形悬浮切片：深炭灰沥青马路 + 白色虚线、路缘排水箅子、抬高的圆角浅石砖人行道（程序化 4×4 圆角石板网格）、树池、约 3,100 片实例化落瓣与落花团。
- 6 棵高低错落的蓝花楹：曲线渐变枝干 + 抓地树根；树冠由数千个实例化「立体花簇」（多向交叉面片、随机三轴朝向）组成，内层深靛紫 → 中层蓝花楹紫 → 外层浅丁香粉紫，带微风摇曳与透明镂空投影（`customDepthMaterial`）。左前树冠探向长椅，右后方主树高耸越过屋顶。
- 紫色木条黑钢架公园长椅（椅面落瓣）、三层木框杂志架、白色陶瓷绿植盆栽、木质 A 字黑板、带花篮的白色复古单车、4 盏纤细黑色路灯。
- 约 330 片持续翻滚飘落的 3D 花瓣。

**天空与光**
- 自定义渐变天空穹顶（天顶 / 中层 / 地平线 + 日晕 + 雾霭带），画面中后方一轮柔和巨大的半透明圆月，夜间 820 颗微闪星辰。
- ACESFilmic 色调映射 + 轻量 UnrealBloom；夜间 4 盏路灯以聚光灯穿透树冠，在人行道与沥青上投出镂空斑驳树影（其中 3 盏投射阴影，后侧一盏只提供光池以节省阴影通道）。

## 文件结构

```
components/jacaranda-days/
├── main.js          # 渲染器 / 后期链 / 模块编排 / 拾取 / 自适应分辨率 / window.__APP QA 钩子
├── geometry.js      # 程序化几何工具（管道、带状墙、扫掠雨棚、挤出平面…）
├── textures.js      # 全部 Canvas 程序化纹理（灰泥、石砖、沥青、雕花、封面、油画、月亮…）
├── materials.js     # 材质库 + 风场 uniform + 花冠深度材质
├── layout.js        # 总平面：地块、建筑、树、长椅、杂志架、单车、路灯坐标
├── world.js         # 悬浮切片、道路、人行道、树池、落瓣
├── trees.js         # 蓝花楹递归生长、实例化花冠、落叶
├── building.js      # 1862 建筑（批量静态几何 + 圆弧转角 + 阳台 + 雕花 + 封面）
├── props.js         # 长椅 / 杂志架 / 盆栽 / A 字板 / 单车 / 路灯
├── petals.js        # 飘落花瓣
├── camera.js        # 自定义轨道相机 + 视角缓动 + 360° 环绕
├── environment.js   # 天空穹顶 shader、日/月/星、雾、主光与补光
├── theme.js         # 三种氛围参数与插值（灯光 / 天空 / 材质 / CSS 变量）
├── ui.js            # 编辑部排版栏
├── overlays.js      # 海港油画（2.5D 视差 + 生成式花枝）与《THE CORNER EDIT》卡片
├── style.css        # 杂志版式、叙事层、动效与响应式
├── fonts.css        # 内联字体（Playfair Display / Cormorant Garamond / Ephesis / JetBrains Mono）
├── tools/           # 字体抓取、构建、截图 QA、帧率/过渡探针、黑屏复现、局部裁切、视角调参
└── jacaranda-days.html  # ★ 打包产物（1.27 MB 单文件离线）
```

## 构建与 QA

```powershell
cd components/jacaranda-days

# 生产构建（压缩）
node tools/build.mjs

# 开发构建（可读、便于断点）
$env:JACARANDA_DEBUG='1'; node tools/build.mjs

# Playwright 截图矩阵 + 控制台检查（Chrome D3D11）
node tools/shoot.mjs

# 帧率探针：DPR、采样秒数（可选视口宽高）
node tools/perf.mjs 2 6
```

`tools/shoot.mjs` 使用 `Skills/teardown/node_modules` 中的 Playwright 与本机 Chrome（`--use-angle=d3d11 --ignore-gpu-blocklist --enable-gpu-rasterization`），以 `file://` 打开离线 HTML，等待 `window.__APP.ready` 后输出：

- 桌面 1440×900：`day / golden / night / bench / harbour / harbour-parallax / edit-1 / edit-2`
- 移动 390×844：`mobile-day / mobile-night / mobile-edit`
- 控制台错误汇总（本次交付：clean）

构建脚本把 three.js、全部字体与脚本内联进单个 HTML；`</script` 已转义。页面暴露 `window.__APP`（`setMood/setView/openHarbour/openEdit/closeOverlays/current/rig/theme` 等）便于 QA；也支持 `?mood=night&view=bench&overlay=harbour&page=2` 直接进入指定状态。

## 性能

首发版在 1440×900、`devicePixelRatio = 2`（实际渲染 2160×1350，Playwright + Chrome D3D11）下只有 9–11 fps；优化后同一条件约 50–60 fps（帧时间 p50 ≈ 17 ms），氛围切换期间约 54–57 fps，竖屏 390×844 约 100 fps；冷启动约 4 s，12 张 QA 截图的视觉效果基本不变。

- **后期链独立分辨率**：`EffectComposer` 固定按 1× CSS 像素渲染，Bloom 只需 60% 内部分辨率；画布仍以最高 1.5× DPR 输出。
- **更轻的花冠材质**：花冠、叶片、地面落花改为 `MeshLambertMaterial`，保留风动着色器注入、`alphaTest` 与 `customDepthMaterial` 镂空阴影。
- **固定 10 盏灯常驻**：4 盏路灯、阳台吊灯、室内暖光、鹅颈灯、太阳、半球光与补光。氛围切换只插值强度，不再切换 `visible` —— 增删灯光会触发 three.js 重编译全部受光材质，首次入夜会冻结 2 s 以上。
- **阴影节流**：`shadowMap.autoUpdate = false`，静止时每 12 帧刷新一次，拖动视角时降到每 30 帧（冻结的斑驳边缘在运动中几乎不可见）；4 盏路灯中 3 盏投射阴影（后侧路灯最省），鹅颈灯不投射阴影。氛围切换不改变阴影，因此沿用同一节奏。
- **过渡期降分辨率**：1.35 s 的氛围补间是全屏色彩渐变，这期间后期链临时降到 74% 渲染，结束后立刻恢复全分辨率——肉眼几乎看不出软化，却把切换时的帧率从约 42–48 fps 拉回 54–57 fps，与静止日光一致。
- **UI 字色节流**：主题色 CSS 变量在过渡中最多每 70 ms 写一次（结束时强制写一次），避免每帧重排整列排版；实测 CSS 重算从 0.162 s/2 s 降到可忽略。
- **叙事层暂停渲染**：油画 / 刊物卡片打开且相机补间结束后停止 `composer.render()`，仅保留 CSS 模糊的最后一帧。
- **自适应画质**：每 2.5 s 采样一次；低于 46 fps（或单窗口低于 30 fps）时按 1 → 0.85 → 0.72 → 0.6 降低后期分辨率，连续两个窗口高于 57 fps 自动回升；`?quality=1` 可固定不降档。

复测：`node tools/perf.mjs 2 6`（参数依次为 DPR、秒数、可选视口宽高）；`node tools/perf.mjs 1 2 1440 900 tween` 量化切换帧率（还有 `night-instant`、`tween-nocss`、`night-nobloom` 等隔离模式）；`node tools/trace.mjs` 采样日夜过渡的主题值与帧间隔；`node tools/repro.mjs` 走真实 UI 按钮切换日夜并打开两段叙事，检查 NaN、黑屏与可返回性；`node tools/mood-ui.mjs` 连续点按三档氛围，确认补间结束后后期分辨率回到 1×。截图 QA 使用 `?quality=1` 固定后期分辨率，避免截图停顿触发自适应降档。

## 实现备注

- 全部纹理（灰泥、石板、沥青、铸铁雕花、两本封面、海港油画、月亮、花瓣）均由 Canvas / 2D API 程序化绘制，无外部图片。
- 静态建筑构件按材质合并为少量 draw call；花冠、落叶、花瓣分别使用 `InstancedMesh`。
- 花冠摆动通过 `onBeforeCompile` 注入顶点位移，并配合同构的 `customDepthMaterial`，使阴影同样带镂空与风动。
- 移动端：窄屏按 `camera.zoom` + `setFrameScale` 重新构图，竖屏采用单独 target / phi，使整块切片落在底部排版栏之上。
- 已知取舍：树冠为风格化「花簇」而非逐朵建模；封面、油画与手绘花枝为程序化插画，非扫描档案。

## 来源与许可

- three.js 0.186.1 — MIT，构建时内联。
- Playfair Display、Cormorant Garamond、Ephesis、JetBrains Mono — SIL Open Font License 1.1，`tools/fetch-fonts.mjs` 抓取 latin woff2 并以 data URI 内联。
- 建筑、街景、杂志封面与油画均为本项目程序化原创，向 1890s《The Studio》与早期《Vogue》的印刷气质致意，未使用其扫描件。
