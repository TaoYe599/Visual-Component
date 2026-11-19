# Teardown · 3D Skill（精简集成）

来源：[elvarofficial/teardown](https://github.com/elvarofficial/teardown)；上游 `main` commit `a91262ac1109051e014662d42ecb0b7bc1f113b1`（2026-10-31）。这是用于 Visual Component 的**精简源码集成**，不是完整仓库镜像。

已保留：

- `SKILL.md`：适用于当前目录的 3D 生成流程，原版指令在 `references/upstream-SKILL.md`。
- `sims/kit/`：上游运行时、3D 场景、HUD、导演和着色器预热。
- **上游全部三台示例机**（2026-11-16 应用户要求补齐，迁移记录见 `references/upstream-manifest.json`）：
  - `sims/cessna-live/`、`sims/cessna-film/`、`sims/cessna-shared/`：Cessna 337 起落架收放机构。
  - `sims/v8-live/`、`sims/v8-film/`、`sims/v8-shared/`：V8 四冲程内燃机（曲柄滑块、气门正时、示功图）。
  - `sims/strandbeest-live/`、`sims/strandbeest-film/`、`sims/strandbeest-shared/`：Strandbeest 风力漫步者（Jansen 连杆、风驱传动）。
- `sims/beats.py`：上游音乐节拍工具（依赖 ffmpeg）。
- `sims/build.mjs`、`sims/capture.mjs`、`package.json`、`package-lock.json`、`paths.mjs`：构建及帧截图必需工具。
- `LICENSE`：上游 MIT 许可证。原版 README 保留在 `references/upstream-README.md`。

**未复制**展示 GIF 与 `sfx/` 音频流水线（`run_sfx.py`）——各 `score.py` 仅为来源留档，配乐渲染命令不适用于本集成。

## 使用

```powershell
cd 'D:\Project\Visual Component\Skills\teardown'
npm ci
node sims/build.mjs cessna-live
node sims/build.mjs v8-live
node sims/build.mjs strandbeest-live
node sims/build.mjs cessna-film

# 使用系统中已安装的 Chrome（无需重复下载 Chromium）
$env:CHROMIUM = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
node sims/capture.mjs cessna-film --still 3 --size 1600x900 --dpr 1 --out teardown-out/cessna-still.png
```

构建后的 `teardown-out/dist/cessna-live.html` 为交互版离线 HTML；截图必须使用 `cessna-film`，不能直接使用 `cessna-live`。若没有可用的 Chrome，可执行 `npx playwright install chromium`。生成其他设备时，参考 `SKILL.md` 创建场景入口，并通过 `sims/build.mjs` 构建。

该 Skill 需要安装上游锁定的 Node 依赖。若环境不能下载 `three`、`esbuild` 或 Playwright，不应宣称已完成构建、截图或渲染验收。仅生成页面不需要音频工具。

## 许可与技术边界

原项目 MIT 许可证，代码及原始资料归原作者和贡献者所有；集成保留许可证，不代表拥有或修改上游仓库。仿真示例为了教学展示可以采用简化物理模型，用户使用时需核对来源和运动约束，不得视为经过工程认证的结果。
