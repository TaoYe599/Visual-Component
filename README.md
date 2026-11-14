# Visual Component

正式使用 `Skills/anatomy/` 作为高精细 2.5D Skill，`Skills/teardown/` 作为 3D Skill。**质量与真实细节优先**：1× 整体、4× 部件细节、重要接缝必要时 8–16× 审查。部件数量不设上限，不因够数而降低精细度。

## 目录与边界

- `Skills/anatomy/SKILL.md`：本地增强的正式 2.5D Skill；Anatomy 原生 SVG、Kit、交互、几何审计、局部 WebGL。
- `Skills/anatomy/references/visual-component-integration.md`：高精细、参数、状态、可选端口、来源记录、对抗审查及交付要求。
- `Skills/anatomy/references/upstream-SKILL.md`：上游原版 Skill，供后续升级对照。
- `Skills/teardown/SKILL.md`：正式 3D Skill，本轮不修改。
- `components/planetary-engine/`：既有 3D 行星发动机作品，本轮不修改。
- `components/precision-servo-stage/`：新建的 Anatomy 原生 2.5D 高精细验收组件，包含参数模型、可编辑 SVG、离线 HTML、交互与几何审计；复现命令参见其 `README.md`。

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

Anatomy：[wheresryan22/anatomy](https://github.com/wheresryan22/anatomy)，当前导入上游版本 `1482e8469b0a9e0d8cc18ea2740a01423d29ae80`，MIT 许可。Teardown：[elvarofficial/teardown](https://github.com/elvarofficial/teardown)，保持原独立工作流。
