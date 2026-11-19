---
name: teardown
description: 使用 Three.js 构建可离线运行的 3D 机械设备交互仿真，包含真实参数驱动的运动学、拆解、剖切、镜头和实时数据联动；需要 3D、exploded view、cutaway、机械运转原理、完整可交互仿真时使用。若只需要工业流程图、机柜、2.5D 等距设备图元，优先使用 visual-component-generator。
---

# Teardown · 3D 仿真 Skill（精简集成版）

这是对 [elvarofficial/teardown](https://github.com/elvarofficial/teardown) 的**精简集成**，不是整仓镜像。上游原始指令保留在 `references/upstream-SKILL.md`，许可证见 `LICENSE`。已迁入**全部三台示例机**（V8 四冲程、Cessna 337 起落架、Strandbeest 漫步者）的 `-shared/-live/-film` 全套源码与 `sims/beats.py`（迁移记录见 `references/upstream-manifest.json` 的 `migrations`）。仍未迁入：`docs/` 展示 GIF、`sfx/` 配乐渲染管线（`run_sfx.py`，因此各 `score.py` 仅为来源留档，不可直接运行）。不要把原始指令中未迁入的 sfx 命令当成当前可执行能力。

## 适用范围与原则

- 3D 模型内部确有层级、机构运动、拆解、剖切或需要自由观察时使用；简单 2.5D 元件不升级为 3D。
- 从来源图纸、可靠尺寸、物理约束或明确标注的简化假设开始；不得将猜测尺寸或教学模型说成实测物理数据。
- **一份状态模型**同时驱动几何、仪表和标签。模型/运动学独立于 Three.js；动画不应靠拍脑袋手工逐帧摆位置。
- 先验证单一主驱动量和运动几何，再加入切面、标记、UI；所有联动均可重复计算。为帧捕获提供 `render(t)`，相同输入需得到相同输出。
- 视觉与功能验收分开：代码能构建、页面能打开，不等于运动准确或截面没有穿模。保留失败证据。
- 许可及来源留在交付产物中；使用上游完整示例或声效时，先取得相应资源并遵守其许可要求。

## 安装与快速验证

在此 Skill 目录执行：

```powershell
npm ci
node sims/build.mjs cessna-live
node sims/build.mjs v8-live
node sims/build.mjs strandbeest-live
node sims/build.mjs cessna-film
```

`teardown-out/dist/<name>.html` 是可交互的离线页面（另有 `v8-film`、`strandbeest-film` 两个逐帧捕获入口）。**不要将 `-live` 页面直接传给 `sims/capture.mjs`**，因为交互版没有暴露帧捕获要求的 `window.SIM.render(t)`。

本机已有 Chrome 时，可以指定浏览器路径，不必重复下载 Chromium。Windows 示例：

```powershell
$env:CHROMIUM = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
node sims/capture.mjs cessna-film --still 3 --size 1600x900 --dpr 1 --out teardown-out/cessna-still.png
```

没有本机 Chrome 或其他可用 Chromium 时，先执行 `npx playwright install chromium`。npm/Playwright 依赖下载需要可用的软件源；仅生成互动 HTML 不需要音频或 ffmpeg，视频导出才需要 ffmpeg。

## 生成新 3D 仿真的工作流

1. **证据与模型**：先定义物理对象、准确或估计的几何尺寸、关节、自由度、初始位置和驱动参数。每一个推断都单独标明。
2. **选择最接近的模板**：参考 `sims/cessna-shared/{flight,gear,stage,console,live}.js` 与 `sims/cessna-live/main.js`。按职责拆分模型、几何、场景和 UI，不直接修改 `sims/kit` 的通用工具，除非发现可复用的新能力。
3. **建立模型真值**：将状态函数写成可独立测试的 JS，不让显示器或动画逻辑生成伪状态。机构闭环、限位和不可能构型要检查。
4. **建立几何与交互**：Three.js 负责真 3D、镜头、光照、剖面/隔离、遮挡；支持旋转缩放、进入某一子系统，非交互默认仍要显示合理对象。
5. **离线构建**：每个场景用 `sims/<name>-live/main.js` 作为入口，执行 `node sims/build.mjs <name>-live`。输出 HTML 不从网络加载 Three.js。
6. **验收与取证**：用 Playwright/Chromium 检查加载、按钮、数据同步、GPU 退化模式，保存关键帧，对照来源和机构约束核验；仅在看过实际截图后声明视觉通过。
7. **交付**：给出模型源码、来源与推断、可复现命令、实际验证结果、已知局限。模型若仅为示意，明确说明不适合工程计算。

## 目录与边界

- `sims/kit/`：上游通用运行时、3D 场景、HUD、导演、着色器预热。
- `sims/cessna-shared/`、`sims/v8-shared/`、`sims/strandbeest-shared/` 及各自 `-live`/`-film`：三台上游完整示例机——起落架收放、V8 四冲程内燃机（曲柄滑块/气门正时/示功图）、Strandbeest 风力漫步者（Jansen 连杆），共享同一套 kit 与构建/捕获管线。
- `sims/build.mjs`：打包单文件离线 HTML，`sims/capture.mjs`：帧截图及视频，`sims/beats.py`：上游音乐节拍工具（依赖 ffmpeg，供配乐剪辑参考）。
- `references/upstream-SKILL.md`：完整上游方法与更多案例的说明，不意味着资源均已同步。
- 未包含音效引擎、更多完整样例或演示 GIF。确有需要时再单独引入，不增加当前基础依赖。

上游项目采用 MIT 许可证，原始来源及贡献者说明见 `README.md` 和 `LICENSE`。若与 Visual Component 的 2.5D 组件共享资产，优先共享**业务语义和物理参数**，不要强行把两种渲染器混进同一个组件 API。
