# 精密伺服滑台 · Anatomy 原生 2.5D 验收样本

这是用于检验 Visual Component 2.5D Skill 的一件**新创作、可编辑、可交互的参数化作品**，不是把上游静态示例改个名字。实体几何由 Anatomy 的 `iso-kit.mjs` 与 `lathe.mjs` 生成；按 `kit/audit.mjs` 记录并审计 52 个静态零件，同时记录 10 个移动实体，对 5 个关键运动姿态进行离散干涉检查。HTML 和 SVG 均可离线使用。

## 资产和交互

| 文件 | 用途 |
| --- | --- |
| `model.mjs` | 来源、尺寸、单位、端口、参数、状态和行程限制的单一真值（`META` 和 `stateAt`） |
| `build.mjs` | Anatomy 原生可编辑几何源码；输出 HTML/SVG，支持 `--position`、`--dark`、`--audit` |
| `live.js` | 使用同一状态模型的滑台位置、读数和键盘/滑块交互 |
| `style.css` | 局部显示、移动端布局和降低动画效果 |
| `test.mjs` | 边界、状态、读数、确定性和全行程约束 |
| `qa-actions.json` | 32→33→70→0→88→87 的桌面浏览器动作、截图及断言 |
| `qa-mobile-actions.json` | 移动端不横向溢出、无 WebGL 依赖、降低动态效果、限位断言 |
| `precision-servo-stage-light.html` | 已生成的浅色离线交互预览 |
| `precision-servo-stage.svg` | 可独立使用、可矢量编辑的 SVG 输出 |

模型包含底座与减振脚、双导轨和刻度、散热片电机、轴承/联轴器/丝杆、滑台与参考靶、光学读头和控制器。原生零件和接缝在 1× 与 4× 可观察，刻度与参数是真正的可编辑几何数据，不是贴图。设计尺寸采用毫米作为**演示约定单位**，并非来自真实设备图纸，不可用于生产、公差或者机械安全计算。

## 构建与验证

在 `D:\Project\Visual Component` 下：

```powershell
node --test components/precision-servo-stage/test.mjs
node components/precision-servo-stage/build.mjs --light --position 32 --audit
node components/precision-servo-stage/build.mjs --dark --position 44 --audit

cd Skills/anatomy
node scripts/lines.mjs ../../components/precision-servo-stage/precision-servo-stage-light.html --out anatomy-out/qa/servo-line-final.png
node scripts/drive.mjs ../../components/precision-servo-stage/precision-servo-stage-light.html --actions ../../components/precision-servo-stage/qa-actions.json
node scripts/drive.mjs ../../components/precision-servo-stage/precision-servo-stage-light.html --width 390 --height 800 --reduced --no-webgl --actions ../../components/precision-servo-stage/qa-mobile-actions.json
```

完整 Anatomy 回归：`cd Skills/anatomy; node scripts/full-regression.mjs`；中断后执行 `node scripts/full-regression.mjs --resume`，已通过的文件从检查点复用，失败项会重跑。报告输出在 `Skills/anatomy/anatomy-out/qa/regression-full.json`。浏览器检查需要 Chrome/Edge；核心 SVG 生成与模型测试不依赖 npm。

## 验收边界

- `--audit` 对 **52 个已记录静态实体**检测支撑、干涉、遮挡、接触及绘图记录一致性，并对 **10 个移动实体 × 5 个关键姿态**执行离散空间穿透检查。它不等于整个连续时间范围内的数学无碰撞证明。
- `validateTravelEnvelope` 以 0.5 mm 步长验证机械止挡的 X 向间隙，`solidClearances` 对关键中间姿态检测移动实体与固定零件的穿插；二者都是概念模型的可复核约束，不是经过认证的动力学或 CAD 仿真。
- 原生线条检查覆盖所输出 SVG 上的标注线条和刻度；动画互动由浏览器脚本验证。截图需在 1×、4× 与移动端分别人工查看。
- 线束为外观和连接概念示意，**尚未进行电气规格或走线弯曲半径的工程认证**。对于需要精确 CAD/运动学的设备，使用独立 3D 流程并引入真实工程参数。
- 任何验收状态均以本轮实际执行日志为准，`node --check` 或构建成功不代表图像/动态验收通过。
