# Visual Component

正式使用 `Skills/anatomy/` 作为高精细 2.5D Skill，`Skills/teardown/` 作为 3D Skill。**质量与真实细节优先**：1× 整体、4× 部件细节、重要接缝必要时 8–16× 审查。部件数量不设上限，不因够数而降低精细度。

## 目录与边界

- `Skills/anatomy/SKILL.md`：本地增强的正式 2.5D Skill；Anatomy 原生 SVG、Kit、交互、几何审计、局部 WebGL。
- `Skills/anatomy/references/visual-component-integration.md`：高精细、参数、状态、可选端口、来源记录、对抗审查及交付要求。
- `Skills/anatomy/references/upstream-SKILL.md`：上游原版 Skill，供后续升级对照。
- `Skills/teardown/SKILL.md`：正式 3D Skill，本轮不修改。
- `Skills/img2threejs/SKILL.md`：图像→程序化 Three.js 建模 Skill（参考图重建为代码构建的、带质量门与分阶段流水线的 Three.js 模型）。上游 v2.0.1 整仓迁入、未做本地适配；上游快照与逐文件 blob SHA 见 `Skills/img2threejs/references/`。
- `Skills/threejs-skills/`：three.js r186 / R3F 9.8 / drei 10.7 / gltf-transform 4.5 的 13 个知识型 Skill 集合（API 速查 + 常见过时模式清单）。上游整仓迁入、未做本地适配；provenance 见 `Skills/threejs-skills/references/upstream-manifest.json`。适用范围：teardown 与一般 three 组件（teardown 即 three 0.186.1）；**不适用于 img2threejs**——其管线刻意锁定 three@0.169.0 并自带实测材质常量，勿用 r186 口径改写其模板。
- `components/planetary-engine/`：既有 3D 行星发动机作品，本轮不修改。
- `components/coffee-machine/`：Teardown 3D 互动组件——德龙 Dedica EC685 泵压意式咖啡机：101 项注册零件（含每颗螺丝）、**自动导览（虚拟光标全自动演示：萃取/打奶/液路/拆解，可接管可恢复）**、演示序列操作栏（播放/进度/倍速）、液路状态原理图卡、液路透视模式、WebAudio 合成音效、深色/白模双主题；真值与推断标注、复现命令与验收记录见其 `README.md`。
- `components/precision-servo-stage/`：新建的 Anatomy 原生 2.5D 高精细验收组件，包含参数模型、可编辑 SVG、离线 HTML、交互与几何审计；复现命令参见其 `README.md`。
- `components/oil-refinery/`：Teardown 3D 互动组件——石油炼化全流程厂区（2026-11-16）：9 装置区 + 公用工程 **54 个可点击单元**（储运/电脱盐/常减压/FCC/加氢/重整/焦化/Claus 硫回收/调和），单元级拆解动画（塔盘展开、两器旋风分离器、催化剂床层、炉管火嘴、浮盘等）、34 条介质流线 + 开车序列、2D 全厂原理图卡、9 节拍自动巡览、WebAudio 全合成声景、黄昏/日景双主题；开发前以 `DESIGN.md` + 总平面/UI 效果图确定知识与视觉口径，参数为典型设计值（教学演示用）。复现与 QA 见其 `README.md`。
- `components/jacaranda-days/`：Three.js 3D 街角微缩景观——1862 年悉尼圆角老建筑、蓝花楹树群、悬浮切片与落瓣（2026-11-20）。绘本微缩模型 × 编辑部杂志排版：日光 / 黄金时刻 / 入夜三种光线氛围，海港油画 2.5D 视差特写与《THE CORNER EDIT》翻页卡片，全部纹理 / 封面 / 字体程序化内联，单文件离线 HTML（1.26 MB）；复现与 QA 见其 `README.md`。

Anatomy 原生方案替代旧的 `visual-component-generator`，不再维护旧的 `*.component.mjs` 兼容渲染器。原 2.5D 中可复用的参数化、局部空间、版本、状态、端口与结构质量思想已融入本地规范。

## 2.5D 快速开始

```powershell
cd 'D:\Project\Visual Component\Skills\anatomy'
node examples/dial-indicator/build.mjs --light
node examples/arcade-cabinet/build.mjs --light --audit
```

正式组件要保留可编辑源码、真实参数和来源、可选连接端口、离线 HTML/SVG、实际验证证据；截图不是可复用组件资产。浏览器视觉和交互审查参见 `Skills/anatomy/references/verify.md`。

## 2.5D 验收结果（2026-11-14）

Anatomy 原生回归已分组实测 **45 个测试文件、290 项测试全部 PASS**；新建的精密伺服滑台完成 5 项模型测试、52 个静态实体审计、10 个运动实体 × 5 个关键姿态、220 个线条端点、桌面及移动端 Chrome 交互、无 WebGL 回退和 1×/4× 视觉截图验证。**各类结果均有独立证据；不声称经过机械工程安全认证。**

详细执行结果、复现命令与未验证边界：`Skills/anatomy/references/2026-11-14-2.5d-acceptance.md`。已验证的 45 组回归摘要保存在 `Skills/anatomy/references/regression-verified.json`；本地原始记录可由 `cd Skills/anatomy; node scripts/verify-regression-reports.mjs` 汇总复核；若需要重新执行全部测试，使用 `node scripts/full-regression.mjs`。

## 来源与许可证

Anatomy：[wheresryan22/anatomy](https://github.com/wheresryan22/anatomy)，当前导入上游版本 `1482e8469b0a9e0d8cc18ea2740a01423d29ae80`，MIT 许可。Teardown：[elvarofficial/teardown](https://github.com/elvarofficial/teardown)，保持原独立工作流。img2threejs：[img2threejs/img2threejs](https://github.com/img2threejs/img2threejs)，当前导入上游版本 `0c0c49bc168e648dbaf9c8c080474de0b3a941b6`（v2.0.1），Apache-2.0 许可，provenance 见 `Skills/img2threejs/references/upstream-manifest.json`。threejs-skills：[CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills)，当前导入上游版本 `0e181866f095b5f06d005133876e926515390d95`（2026-10-19），MIT 许可，provenance 见 `Skills/threejs-skills/references/upstream-manifest.json`。
