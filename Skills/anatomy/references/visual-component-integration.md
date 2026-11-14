# Visual Component 对 Anatomy 的本地增强规范（2.5D）

## 定位与优先级

此项目的 2.5D Skill 以 Anatomy 原生 `kit/`、`references/`、`scripts/` 为唯一绘图工具链，不再维护旧的 `visual-component-generator` 或 `*.component.mjs` 兼容层。原始上游指令位于 `references/upstream-SKILL.md`。3D 保留 `../teardown/`，不修改、不迁移。

**最高质量优先**：作品要在整体构图（1×）、结构细部（4×）、重要机械连接和特效边缘（必要时 8×–16×）经得起检查。40–80、80–150 等数量只是最低细节规划的参考，**不是部件数量上限、不是达到数字便宣布完成的指标**。复杂对象要充分增加具有真实装配关系的螺丝、导轨、法兰、管路、刻度、接口、轴承、通风栅、纹理和结构层级。拒绝用大块面、粗糙线稿或笼统文字代替可建模的真实细节。

质量优先不等于随机添加视觉噪声：每个细部都应与几何、结构、物理或可观察材质相关，正确固定到所属部件、拥有接缝与端点，并在关键状态下保持一致。无法证实的结构要明确标示为推断，不能把虚构尺寸和仪表值称为真实实测。

## 原生开发策略

1. **梳理对象**：明确参考来源、尺寸、功能、装配层级、运动自由度、关键连接点和假设；先输出零件清单，再设计坐标与相机。
2. **复用原生 Geometry Kit**：以 `kit/iso-kit.mjs`（正交、面和 SVG）、`kit/lathe.mjs`（旋转件）、`kit/tube.mjs`（管路和线束）为基础。真实几何记录交给 `kit/audit.mjs`；不要为了一个新组件重新造 Canvas2D/Three.js 渲染器。
3. **单一状态真值**：将物理/业务参数放在可重复执行的纯模型里，让装配姿态、SVG、指示灯、仪表和文案读取同一状态。禁止只靠 CSS 动画伪造实际运行结果。
4. **按场景使用 WebGL**：主体优先原生 SVG，只有火焰、流体、光晕等 SVG 不适合的局部才引入 `kit/gl.mjs`。必须同步相机与视差，确保 WebGL 关闭时 SVG 主体仍可正常阅读。
5. **组件资产而非一次性截图**：正式入 `../../components/` 的 2.5D 资产，应附 `component.json`（或等价导出）记录 `id/name/version/category`、单位/局部空间尺寸、可配置参数、真实支持的状态、装配部件索引、来源与推断、源码及导出位置。存在连接关系时提供局部端口 `ports`（方向/语义/位置），无连接关系时不伪造端口。该元信息不强制所有绘图示例实现一个新的运行时接口。
6. **输出**：可编辑原生几何源码、离线 HTML、可独立 SVG、适用时 React/Next.js 组件；图片仅是验收证据。

## 独立质量门禁

- **结构**：参数有限且有效、坐标系正确、无非法退化曲面，实际绘制形状与记录的形状一致。
- **几何**：线束/管路不悬空或错误穿透；连接点、支撑、间隙与零件贴合准确；具有复杂圆角/管线的图应运行原生 `--audit`，任何 FAIL 不得绕过。审计是可重复的有限样本检测，不等于已证明所有连续姿态绝对无干涉。
- **运动**：既检验静止/拆解最终位，也检验中间姿态、快速反向、限位与选中反馈。读数和零件必须共用模型。
- **视觉**：正常尺寸以及 4× 全部关键局部截图逐张目视复核；暗/亮主题、移动视口、操作中间态和图层顺序均验证。不能因为浏览器加载成功就宣告视觉 PASS。
- **可达性**：鼠标、键盘、触摸、降低动态效果的偏好；有 WebGL 时必测无 WebGL 回退。
- **对抗性验证**：注入错误的管线、浮空端点或深度顺序，确认对应检查能 FAIL；禁止缩小记录实体、关闭检查器、滥用例外或改变展示掩盖 Bug。
- **交付**：分别记录结构验证、实际浏览器行为、视觉质量、运动/物理假设，保留失败和未测试范围。

## 使用与验证命令

```powershell
cd 'D:\Project\Visual Component\Skills\anatomy'
node examples/dial-indicator/build.mjs
node examples/dial-indicator/build.mjs --light
node examples/arcade-cabinet/build.mjs --light
node examples/arcade-cabinet/build.mjs --audit
node scripts/capture.mjs examples/dial-indicator/dial-indicator-light.html --out shots/dial-light.png
node scripts/drive.mjs examples/arcade-cabinet/arcade-cabinet-light.html '[["wait",500],["shot","shots/arcade.png"]]'
```

以上是复现入口而非已验收声明；只有实际完成的步骤才填 PASS。Chrome/Chromium、GPU 和环境受限时记录 NOT_RUN 与原因。

## 与 Teardown 的边界

本 Skill 负责**高精细等距 SVG 与局部 GPU 特效**、机械解释图和可复用 2.5D 图元。需要复杂自由镜头、完整 3D 机械运动与大规模三维实体场景时使用 `../teardown/SKILL.md`。可以共享材料、设计语义、来源与验收原则，不能为了统一而强制共享渲染实现。Anatomy 自带实验性 3D 模块不替换 Teardown。
