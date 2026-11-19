import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * De'Longhi Dedica Style EC685.M 程序化整机模型。
 * 单位：mm（1 world unit = 1 mm），Y 轴向上，+Z 朝向使用者。
 * 官方外形尺寸 149 × 330 × 303 mm（宽×深×高）。
 *
 * 结构依据（详见 README「来源与推断」）：
 * - 官方说明书 A1–A15 / B1–B7 / C1–C10 部件命名（EC685/EC695/EC785 联合说明书 5413218631/04.15）
 * - Hackaday.io「Dismantling a De'Longhi Dedica Style EC685M」拆解日志：
 *   背部螺丝 → 2 条侧面板条 → 金属卡扣 → 不锈钢外罩；顶部滑锁；内部“部件塔”；
 *   细水管 U 型卡、粗水管环形快接；底盖 PH2 + T20 防盗梅花；加热元件塑料卡扣；泵弹扣固定
 * - 备件编号：热块 5513220931、热块接头 5313218931、蒸汽阀总成 7313281219
 */

const TAU = Math.PI * 2;
const V3 = THREE.Vector3;

/* ------------------------------------------------------------------ */
/* 总成定义（部件清单面板按此分组）                                      */
/* ------------------------------------------------------------------ */

export const ASSEMBLIES = [
  {
    id: 'housing', index: '01', cn: '外壳与底盘', en: 'HOUSING & CHASSIS',
    spec: '149 × 330 × 303 mm · 不锈钢拉丝',
    detail:
      '钢制底盘承托内部“部件塔”，外覆不锈钢拉丝侧板、背板、前面板与顶部温杯盘。' +
      '顶部不用螺丝，靠后缘滑锁锁紧（拉起后向后滑出）；两条侧面装饰条由金属卡扣固定；' +
      '底盖为黑色 ABS，用 4 颗十字盘头 PH2 螺丝 + 2 颗 T20 防盗梅花螺丝固定。',
    metrics: [['外形尺寸', '149 × 330 × 303 mm'], ['净重', '约 4.2 kg'], ['顶部固定', '滑锁（无螺丝）'], ['底盖螺丝', 'PH2 ×4 + T20 ×2']],
  },
  {
    id: 'water', index: '02', cn: '水箱与供水', en: 'WATER TANK & SUPPLY',
    spec: '1.1 L · 后置上提式',
    detail:
      '1.1 L 透明水箱从机器后上方提出（A2 提取把手）。箱底两只单向阀（说明书故障表：' +
      '“水箱未插到位、底部阀门未打开”即指此处）被压下后供水；进水硅胶管自阀口引向泵入口。',
    metrics: [['容量', '1.1 L'], ['箱底单向阀', '2 只（压下开阀）'], ['提取方式', '垂直上提'], ['可选软水滤芯', 'C7（选配）']],
  },
  {
    id: 'pump', index: '03', cn: '振动泵组', en: 'VIBRATORY PUMP',
    spec: 'ULKA 型 15 bar（标称）',
    detail:
      '意大利 ULKA 型电磁振动泵（推断：EP5 级，约 48 W），黄铜泵体 + 黑色塑料接线端盖。' +
      '泵坐在橡胶减震座上，由一枚弹簧钢弹扣压紧——Hackaday 拆解中“用工具把泵从卡扣里撬出”即此弹扣。' +
      '出口为塑料弯头接黑色高压软管去热块，入口接水箱进水管。',
    metrics: [['标称最大压力', '15 bar'], ['型式', '电磁振动泵（推断 EP5 级）'], ['功率', '约 48 W（推断）'], ['固定方式', '橡胶减震座 + 钢弹扣']],
  },
  {
    id: 'thermoblock', index: '04', cn: '铝加热块', en: 'THERMOBLOCK',
    spec: '1300 W · 备件号 5513220931',
    detail:
      '整块铸铝加热块（备件号 5513220931），1300 W 环形加热元件嵌入铝体底部，' +
      '顶部两只铝盖温控器：右前为冲煮温控器、左后为过热保护温控，另串有热熔断体。' +
      '加热元件外护板用塑料卡扣固定（拆解日志称这是最难拆的一步）。' +
      '进水口在底部接泵，咖啡出口向前接冲煮头阀，蒸汽出口在顶部接蒸汽阀。',
    metrics: [['额定功率', '1300 W'], ['备件号', '5513220931'], ['温控器', '2 只铝盖温控 + 热熔断体'], ['元件固定', '塑料卡扣 ×4']],
  },
  {
    id: 'group', index: '05', cn: '冲煮头组', en: 'GROUP HEAD',
    spec: '51 mm · 防滴阀 + 双嘴出口',
    detail:
      '冲煮头（grouphead）位于塔架前上方，热块出来的热水经 grouphead 阀进入冲煮腔，' +
      '穿过 51 mm 粉碗后由防滴阀（维修高频故障件）控制，最终从镀铬双嘴咖啡出口（A5）流出。' +
      '出口边缘为 51 mm 密封圈，手柄以此为卡口向右旋转锁紧。',
    metrics: [['口径', '51 mm'], ['出口', '镀铬双嘴 A5'], ['防滴阀', '弹簧止滴阀（易损件）'], ['密封圈', '51 mm 橡胶圈']],
  },
  {
    id: 'steam', index: '06', cn: '蒸汽与奶泡系统', en: 'STEAM & FROTHER',
    spec: '蒸汽阀 7313281219 · panarello',
    detail:
      '热块顶部蒸汽经铜管进入蒸汽阀总成（备件号 7313281219），由前面板右侧蒸汽旋钮（A11）控制开度；' +
      '阀后为热水/蒸汽分配器（A12），管末端为热机蒸汽棒（A15）。' +
      '棒上套装 panarello 奶泡调节环（A14）：拨至 CAPPUCCINO 吸入空气打奶，HOT MILK 仅加热。',
    metrics: [['蒸汽阀备件号', '7313281219'], ['旋钮', 'A11 蒸汽/热水旋钮'], ['奶泡调节环', 'A14 panarello'], ['蒸汽棒', 'A15 镀铬 + 橡胶护套']],
  },
  {
    id: 'control', index: '07', cn: '控制与电气', en: 'CONTROL & WIRING',
    spec: '3 软触键 + 除垢灯 · 主控板',
    detail:
      '主控板（继电器/可控硅 + 降压变压器）竖装于塔架前侧，控制泵、加热元件与电磁阀。' +
      '按键板（PH0 螺丝固定）提供 B1 单杯 / B3 双杯 / B5 蒸汽三枚白光软触键与 B7 橙色除垢灯；' +
      '电源经后部插座与主开关（A6 右侧拨杆）进入。全机走线用扎带与接插端子连接。',
    metrics: [['按键', 'B1 单杯 / B3 双杯 / B5 蒸汽'], ['指示灯', 'B2/B4/B6 白光 + B7 除垢橙光'], ['主开关', 'A6 右侧拨杆'], ['按键板固定', 'PH0 螺丝 ×2']],
  },
  {
    id: 'plumbing', index: '08', cn: '液路管件', en: 'TUBING & CLIPS',
    spec: '硅胶管 + U 型卡/环形快接',
    detail:
      '细水管（Ø6–8 白色硅胶）用 U 型弹卡固定，粗水管用环形快接头（拔取时捏住两端沿管推离）。' +
      '泵出口为黑色高压软管。管路走向：水箱底阀 → 泵入口；泵出口 → 热块底部；' +
      '热块咖啡出口 → 冲煮头；热块蒸汽口 → 蒸汽阀 → 分配器 → 蒸汽棒。',
    metrics: [['细管固定', 'U 型弹卡 ×2'], ['粗管固定', '环形快接 ×1'], ['高压段', '泵→热块 黑色软管'], ['走向', '箱底阀→泵→热块→冲煮头/蒸汽阀']],
  },
  {
    id: 'tray', index: '09', cn: '集水盘组', en: 'DRIP TRAY',
    spec: '红色浮标水位指示',
    detail:
      '黑色 ABS 集水盘（A9）承托不锈钢杯格栅（A7）；盘内红色浮标（A8）随水位升起，' +
      '露出格栅即提醒清倒（说明书 11.1 节）。拿掉集水盘后底部留有马克杯托盘（A10），可放高杯直接萃取。',
    metrics: [['集水盘', 'A9 黑色 ABS'], ['杯格栅', 'A7 不锈钢条栅'], ['水位指示', 'A8 红色浮标'], ['托盘', 'A10 马克杯/玻璃杯托盘']],
  },
  {
    id: 'portafilter', index: '10', cn: '手柄与配件', en: 'PORTAFILTER & KIT',
    spec: '51 mm 卡口 · 双份粉碗',
    detail:
      '镀铬冲煮手柄（C1）以 51 mm 卡口接入冲煮头，向右旋紧到位；' +
      '标配 1 杯粉碗（C2）、2 杯粉碗（C3）与咖啡粉量勺/压粉锤（C5/C6，部分型号随附）。' +
      '萃取时手柄双嘴向下对准杯组。',
    metrics: [['卡口直径', '51 mm'], ['粉碗', 'C2 单杯 / C3 双杯'], ['量勺/压粉锤', 'C5 / C6（部分型号）'], ['安装', '向右旋转到位']],
  },
  {
    id: 'demo', index: '11', cn: '演示道具组', en: 'DEMO PROPS',
    spec: '磨豆机 · 杯组 · 拉花缸',
    detail:
      '磨豆机（锥刀磨，演示用）：豆仓落豆、磨出咖啡粉接入手柄粉碗，随后压粉、装回机器萃取。' +
      '浓缩咖啡杯放在杯格栅上承接萃取液，拉花缸用于打奶演示。这些是流程演示道具，不属于整机零件。',
    metrics: [['磨豆机', '锥刀磨（演示）'], ['浓缩杯', '陶瓷 60 ml'], ['拉花缸', '350 ml（演示用）'], ['粉碗容量', '约 7 g 一份']],
  },
];

/* ------------------------------------------------------------------ */
/* 零件注册表。explode = 全拆解位移向量（mm），tier = 拆解层级           */
/* ------------------------------------------------------------------ */

export const PART_DEFS = [
  // 01 外壳与底盘
  { id: 'base-frame', group: 'housing', cn: '钢制底盘框架', en: 'BASE CHASSIS', spec: '钢板折弯 · 承托部件塔', explode: [0, 0, 0], tier: 0, anchor: [0, 20, -30] },
  { id: 'tower', group: 'housing', cn: '内部部件塔', en: 'INTERNAL TOWER', spec: '中央钢架 · 全部核心件挂装面', explode: [0, 34, 0], tier: 3, anchor: [0, 130, -10] },
  { id: 'side-left', group: 'housing', cn: '左侧板', en: 'LEFT SIDE PANEL', spec: '不锈钢拉丝 · 后缘 PH2 ×2', explode: [-95, 0, 0], tier: 1, anchor: [-72, 170, -30] },
  { id: 'side-right', group: 'housing', cn: '右侧板', en: 'RIGHT SIDE PANEL', spec: '不锈钢拉丝 · 后缘 PH2 ×2', explode: [95, 0, 0], tier: 1, anchor: [72, 170, -30] },
  { id: 'strip-left', group: 'housing', cn: '左侧装饰条', en: 'LEFT PANEL STRIP', spec: '金属卡扣 ×3 固定', explode: [-60, -40, 0], tier: 1, anchor: [-73, 46, -30] },
  { id: 'strip-right', group: 'housing', cn: '右侧装饰条', en: 'RIGHT PANEL STRIP', spec: '金属卡扣 ×3 固定', explode: [60, -40, 0], tier: 1, anchor: [73, 46, -30] },
  { id: 'front-panel', group: 'housing', cn: '前面板', en: 'FRONT PANEL', spec: '不锈钢拉丝 · 按键/旋钮/出口开孔', explode: [0, 0, 70], tier: 1, anchor: [0, 180, 85] },
  { id: 'back-panel', group: 'housing', cn: '背板', en: 'BACK PANEL', spec: '钢板 · 四角 PH2 ×4 · 电源线卡', explode: [0, 0, -95], tier: 1, anchor: [0, 160, -147] },
  { id: 'top-lid', group: 'housing', cn: '温杯盘顶盖', en: 'CUP WARMER LID (A4)', spec: '后缘滑锁固定 · 拉起后滑', explode: [0, 70, -35], tier: 1, anchor: [0, 301, 20] },
  { id: 'top-latch', group: 'housing', cn: '顶盖滑锁', en: 'SLIDING LATCH', spec: '拉起→后滑 的卡锁机构', explode: [0, 95, -65], tier: 1, anchor: [0, 292, -60] },
  { id: 'bottom-cover', group: 'housing', cn: '底盖', en: 'BOTTOM COVER', spec: '黑色 ABS · PH2 ×4 + T20 ×2', explode: [0, -80, 0], tier: 1, anchor: [0, 9, -30] },
  { id: 'badge', group: 'housing', cn: '型号铭牌', en: 'NAMEPLATE', spec: 'dedica style', explode: [0, 0, 45], tier: 1, anchor: [0, 122, 88] },
  { id: 'switch-main', group: 'housing', cn: '主开关 A6', en: 'MAIN SWITCH (A6)', spec: '右侧拨杆 ON/OFF', explode: [55, 0, 0], tier: 1, anchor: [75, 130, -60] },
  { id: 'cord', group: 'housing', cn: '电源线与插座', en: 'POWER CORD & SOCKET', spec: '后部插座 · 线卡固定', explode: [0, -30, -70], tier: 2, anchor: [-40, 50, -146] },
  { id: 'foot-fl', group: 'housing', cn: '橡胶脚垫（左前）', en: 'RUBBER FOOT FL', spec: 'Ø21 橡胶', explode: [-30, -55, 30], tier: 2, anchor: [-55, 4, 65] },
  { id: 'foot-fr', group: 'housing', cn: '橡胶脚垫（右前）', en: 'RUBBER FOOT FR', spec: 'Ø21 橡胶', explode: [30, -55, 30], tier: 2, anchor: [55, 4, 65] },
  { id: 'foot-rl', group: 'housing', cn: '橡胶脚垫（左后）', en: 'RUBBER FOOT RL', spec: 'Ø21 橡胶', explode: [-30, -55, -30], tier: 2, anchor: [-55, 4, -130] },
  { id: 'foot-rr', group: 'housing', cn: '橡胶脚垫（右后）', en: 'RUBBER FOOT RR', spec: 'Ø21 橡胶', explode: [30, -55, -30], tier: 2, anchor: [55, 4, -130] },
  // 02 水箱
  { id: 'tank', group: 'water', cn: '水箱 A3', en: 'WATER TANK (A3)', spec: '1.1 L · 透明 PET', explode: [0, 60, -55], tier: 2, anchor: [0, 190, -103] },
  { id: 'tank-lid', group: 'water', cn: '水箱盖 A1', en: 'TANK LID (A1)', spec: '深色 ABS + 密封胶圈', explode: [0, 130, -40], tier: 1, anchor: [0, 264, -103] },
  { id: 'tank-handle', group: 'water', cn: '水箱提取把手 A2', en: 'TANK HANDLE (A2)', spec: '上提出箱的提带', explode: [0, 115, -75], tier: 1, anchor: [0, 258, -64] },
  { id: 'tank-valve-l', group: 'water', cn: '箱底单向阀（左）', en: 'TANK VALVE L', spec: '压下开阀式供水阀', explode: [-30, -50, -40], tier: 3, anchor: [-30, 60, -95] },
  { id: 'tank-valve-r', group: 'water', cn: '箱底单向阀（右）', en: 'TANK VALVE R', spec: '压下开阀式供水阀', explode: [30, -50, -40], tier: 3, anchor: [30, 60, -95] },
  { id: 'tank-water', group: 'water', cn: '水箱存水', en: 'TANK WATER', spec: '1.1 L 容量指示', explode: [0, 60, -55], tier: 2, anchor: [0, 130, -103], dynamic: 'tank' },
  // 03 泵
  { id: 'pump', group: 'pump', cn: '振动泵', en: 'VIBRATORY PUMP', spec: 'ULKA 型 · 黄铜泵体', explode: [-40, -70, 40], tier: 3, anchor: [-30, 62, 8] },
  { id: 'pump-clip', group: 'pump', cn: '泵固定弹扣', en: 'PUMP SPRING CLIP', spec: '弹簧钢 · 撬出式', explode: [-70, -40, 40], tier: 3, anchor: [-30, 80, 6] },
  { id: 'pump-mount', group: 'pump', cn: '泵橡胶减震座', en: 'PUMP RUBBER MOUNT', spec: '橡胶底座 + M4 ×2', explode: [-40, -110, 40], tier: 3, anchor: [-30, 38, 6] },
  { id: 'pump-elbow', group: 'pump', cn: '泵出口弯头', en: 'PUMP OUTLET ELBOW', spec: '塑料弯头 → 高压管', explode: [-10, -90, 60], tier: 3, anchor: [-20, 74, 34] },
  // 04 热块
  { id: 'thermoblock', group: 'thermoblock', cn: '铸铝加热块', en: 'THERMOBLOCK BODY', spec: '5513220931 · M4 ×4 固定', explode: [0, 110, 0], tier: 3, anchor: [0, 168, 4] },
  { id: 'heater', group: 'thermoblock', cn: '加热元件', en: 'HEATING ELEMENT', spec: '1300 W · 底部环形嵌入', explode: [0, 150, 40], tier: 4, anchor: [0, 116, 4] },
  { id: 'heater-clips', group: 'thermoblock', cn: '元件护板卡扣 ×4', en: 'HEATER PLASTIC CLIPS ×4', spec: '塑料卡扣（最难拆）', explode: [0, 170, 55], tier: 4, anchor: [28, 108, 28] },
  { id: 'heater-connector', group: 'thermoblock', cn: '元件接线端子', en: 'ELEMENT CONNECTOR', spec: '白色护套 + 插片', explode: [40, 140, 30], tier: 4, anchor: [27, 116, -12] },
  { id: 'stat-brew', group: 'thermoblock', cn: '冲煮温控器', en: 'BREW THERMOSTAT', spec: '铝盖温控 · 右前', explode: [60, 130, 10], tier: 4, anchor: [20, 220, 8] },
  { id: 'stat-limit', group: 'thermoblock', cn: '过热保护温控', en: 'HIGH-LIMIT THERMOSTAT', spec: '铝盖温控 · 左后', explode: [20, 150, -30], tier: 4, anchor: [-2, 222, -16] },
  { id: 'tb-inlet', group: 'thermoblock', cn: '热块进水接头', en: 'THERMOBLOCK INLET', spec: '5313218931 接头', explode: [-30, 90, 30], tier: 4, anchor: [-24, 108, 14] },
  // 05 冲煮头
  { id: 'grouphead', group: 'group', cn: '冲煮头', en: 'GROUPHEAD', spec: '铝铸 · M4 ×3 固定', explode: [0, -20, 95], tier: 3, anchor: [0, 192, 56] },
  { id: 'group-valve', group: 'group', cn: '冲煮头阀', en: 'GROUPHEAD VALVE', spec: '热块→冲煮腔 配水阀', explode: [0, 60, 75], tier: 3, anchor: [0, 206, 34] },
  { id: 'anti-drip', group: 'group', cn: '防滴阀', en: 'ANTI-DRIP VALVE', spec: '弹簧止滴 · 易损件', explode: [0, -55, 105], tier: 4, anchor: [0, 156, 72] },
  { id: 'spout', group: 'group', cn: '咖啡双嘴出口 A5', en: 'COFFEE SPOUTS (A5)', spec: '镀铬双嘴', explode: [0, -80, 125], tier: 2, anchor: [0, 142, 90] },
  { id: 'group-gasket', group: 'group', cn: '冲煮密封圈', en: 'GROUP GASKET', spec: '51 mm 橡胶圈', explode: [0, -20, 135], tier: 4, anchor: [0, 163, 66] },
  { id: 'shower', group: 'group', cn: '分水网盘', en: 'SHOWER SCREEN', spec: '51 mm 多孔分水', explode: [0, -40, 145], tier: 4, anchor: [0, 160, 66] },
  // 06 蒸汽
  { id: 'steam-valve', group: 'steam', cn: '蒸汽阀总成', en: 'STEAM VALVE', spec: '7313281219', explode: [80, 30, 0], tier: 3, anchor: [46, 220, -8] },
  { id: 'steam-dial', group: 'steam', cn: '蒸汽旋钮 A11', en: 'STEAM DIAL (A11)', spec: '前面板右侧旋钮', explode: [55, 0, 70], tier: 1, anchor: [48, 235, 92] },
  { id: 'steam-line', group: 'steam', cn: '蒸汽铜管', en: 'STEAM COPPER LINE', spec: '热块顶 → 阀 → 分配器', explode: [60, 80, -20], tier: 4, anchor: [40, 230, 6] },
  { id: 'dispenser', group: 'steam', cn: '热水/蒸汽分配器 A12', en: 'DISPENSER (A12)', spec: '阀后固定座 · 右侧穿出', explode: [85, -10, 30], tier: 3, anchor: [80, 208, 30] },
  { id: 'wand', group: 'steam', cn: '蒸汽棒 A15', en: 'STEAM WAND (A15)', spec: '镀铬 · 橡胶护套 · 右侧下垂', explode: [125, -25, 10], tier: 2, anchor: [84, 190, 46] },
  { id: 'panarello', group: 'steam', cn: '奶泡调节环 A14', en: 'FROTHER DIAL (A14)', spec: 'HOT MILK / CAPPUCCINO', explode: [140, -45, 15], tier: 2, anchor: [88, 145, 61] },
  // 07 控制
  { id: 'pcb', group: 'control', cn: '主控板', en: 'MAIN PCB', spec: '继电器/可控硅 · M3 ×4', explode: [0, -40, 80], tier: 3, anchor: [-12, 96, 46] },
  { id: 'button-panel', group: 'control', cn: '按键板', en: 'BUTTON PANEL', spec: 'B1/B3/B5 + 灯 · PH0 ×2', explode: [0, 0, 90], tier: 1, anchor: [0, 262, 89] },
  { id: 'harness', group: 'control', cn: '线束与接插件', en: 'WIRING HARNESS', spec: '红色元件线 + 扎带 ×2', explode: [-55, 20, 55], tier: 4, anchor: [-40, 150, 20] },
  { id: 'terminal', group: 'control', cn: '电源接线排', en: 'POWER TERMINAL', spec: '火/零/地 接线排', explode: [-45, -60, -30], tier: 4, anchor: [-45, 50, -110] },
  // 08 管件
  { id: 'hose-inlet', group: 'plumbing', cn: '进水硅胶管', en: 'INLET SILICONE HOSE', spec: '箱底阀 → 泵 · U 型卡', explode: [-75, 10, -10], tier: 3, anchor: [-42, 48, -50] },
  { id: 'hose-pressure', group: 'plumbing', cn: '高压软管', en: 'HIGH-PRESSURE HOSE', spec: '泵 → 热块 · 环形快接', explode: [-60, -30, 70], tier: 4, anchor: [-22, 90, 26] },
  { id: 'hose-brew', group: 'plumbing', cn: '冲煮水管', en: 'BREW HOSE', spec: '热块 → 冲煮头 · U 型卡', explode: [40, 45, 60], tier: 4, anchor: [3, 202, 48] },
  { id: 'uclip-1', group: 'plumbing', cn: 'U 型弹卡（进水）', en: 'U-CLIP (INLET)', spec: '细管固定', explode: [-85, 0, -20], tier: 4, anchor: [-42, 47, -52] },
  { id: 'uclip-2', group: 'plumbing', cn: 'U 型弹卡（冲煮）', en: 'U-CLIP (BREW)', spec: '细管固定', explode: [50, 60, 70], tier: 4, anchor: [4, 203, 50] },
  { id: 'ringclip-1', group: 'plumbing', cn: '环形快接（高压段）', en: 'RING CLIP', spec: '粗管固定', explode: [-70, -50, 80], tier: 4, anchor: [-22, 86, 30] },
  { id: 'tie-1', group: 'plumbing', cn: '线缆扎带 ×2', en: 'CABLE TIES', spec: '拆解时剪断', explode: [-60, 30, 30], tier: 4, anchor: [-41, 164, 12] },
  // 09 集水盘
  { id: 'drip-tray', group: 'tray', cn: '集水盘 A9', en: 'DRIP TRAY (A9)', spec: '黑色 ABS', explode: [0, -10, 95], tier: 0, anchor: [0, 34, 116] },
  { id: 'grille', group: 'tray', cn: '杯格栅 A7', en: 'CUP GRILLE (A7)', spec: '不锈钢条栅', explode: [0, 20, 125], tier: 0, anchor: [0, 51, 114] },
  { id: 'float', group: 'tray', cn: '水位浮标 A8', en: 'LEVEL FLOAT (A8)', spec: '红色 · 升起即需清倒', explode: [30, 45, 120], tier: 0, anchor: [18, 55, 118] },
  { id: 'mug-tray', group: 'tray', cn: '马克杯托盘 A10', en: 'MUG TRAY (A10)', spec: '取下集水盘后放高杯', explode: [0, -30, 70], tier: 0, anchor: [0, 19, 114] },
  // 10 手柄与配件
  { id: 'portafilter', group: 'portafilter', cn: '冲煮手柄 C1', en: 'FILTER HOLDER (C1)', spec: '51 mm 卡口 · 镀铬', explode: [0, -30, 150], tier: 0, anchor: [0, 158, 110] },
  { id: 'basket-single', group: 'portafilter', cn: '单杯粉碗 C2', en: '1-CUP FILTER (C2)', spec: '51 mm 加压粉碗', explode: [-55, -45, 165], tier: 0, anchor: [-95, 12, 100] },
  { id: 'basket-double', group: 'portafilter', cn: '双杯粉碗 C3', en: '2-CUP FILTER (C3)', spec: '51 mm 传统粉碗', explode: [0, -45, 185], tier: 0, anchor: [-95, 13, 145] },
  { id: 'tamper', group: 'portafilter', cn: '压粉锤 C6', en: 'TAMPER (C6)', spec: '51 mm 平底压粉', explode: [80, -55, 120], tier: 0, anchor: [108, 22, 120] },
  { id: 'scoop', group: 'portafilter', cn: '量勺 C5', en: 'SCOOP (C5)', spec: '约 7 g 一勺', explode: [110, -55, 80], tier: 0, anchor: [122, 12, 88] },
  // 11 演示杯组
  { id: 'cup', group: 'demo', cn: '浓缩咖啡杯', en: 'ESPRESSO CUP', spec: '陶瓷 60 ml（演示道具）', explode: [-30, -10, 150], tier: 0, anchor: [0, 74, 112] },
  { id: 'jug', group: 'demo', cn: '拉花缸', en: 'MILK JUG', spec: '350 ml（演示道具）', explode: [55, -10, 80], tier: 0, anchor: [92, 40, 78] },
  { id: 'grinder', group: 'demo', cn: '磨豆机（演示）', en: 'BURR GRINDER', spec: '锥刀磨 · 豆仓 + 接粉座', explode: [-70, -10, 40], tier: 0, anchor: [-150, 84, 46] },
];

/* 每颗单独注册的紧固件（型号/位置依据拆解日志，见 README） */
export const FASTENERS = [
  { id: 'fw-bottom-1', group: 'housing', cn: '底盖螺丝 PH2 №1', en: 'BOTTOM SCREW PH2 #1', spec: '十字盘头 · 左前', explode: [-40, -110, 30], tier: 2, anchor: [-52, 7, 60] },
  { id: 'fw-bottom-2', group: 'housing', cn: '底盖螺丝 PH2 №2', en: 'BOTTOM SCREW PH2 #2', spec: '十字盘头 · 右前', explode: [40, -110, 30], tier: 2, anchor: [52, 7, 60] },
  { id: 'fw-bottom-3', group: 'housing', cn: '底盖螺丝 PH2 №3', en: 'BOTTOM SCREW PH2 #3', spec: '十字盘头 · 左后', explode: [-40, -110, -30], tier: 2, anchor: [-52, 7, -120] },
  { id: 'fw-bottom-4', group: 'housing', cn: '底盖螺丝 PH2 №4', en: 'BOTTOM SCREW PH2 #4', spec: '十字盘头 · 右后', explode: [40, -110, -30], tier: 2, anchor: [52, 7, -120] },
  { id: 'fw-t20-1', group: 'housing', cn: '防盗梅花螺丝 T20 №1', en: 'SECURITY TORX T20 #1', spec: '带中心柱 · 左侧中位', explode: [-70, -90, 0], tier: 2, anchor: [-58, 7, -30] },
  { id: 'fw-t20-2', group: 'housing', cn: '防盗梅花螺丝 T20 №2', en: 'SECURITY TORX T20 #2', spec: '带中心柱 · 右侧中位', explode: [70, -90, 0], tier: 2, anchor: [58, 7, -30] },
  { id: 'fw-back-1', group: 'housing', cn: '背板螺丝 PH2 №1', en: 'BACK SCREW PH2 #1', spec: '十字盘头 · 左上', explode: [-30, 30, -110], tier: 1, anchor: [-58, 250, -148] },
  { id: 'fw-back-2', group: 'housing', cn: '背板螺丝 PH2 №2', en: 'BACK SCREW PH2 #2', spec: '十字盘头 · 右上', explode: [30, 30, -110], tier: 1, anchor: [58, 250, -148] },
  { id: 'fw-back-3', group: 'housing', cn: '背板螺丝 PH2 №3', en: 'BACK SCREW PH2 #3', spec: '十字盘头 · 左下', explode: [-30, -40, -110], tier: 1, anchor: [-58, 60, -148] },
  { id: 'fw-back-4', group: 'housing', cn: '背板螺丝 PH2 №4', en: 'BACK SCREW PH2 #4', spec: '十字盘头 · 右下', explode: [30, -40, -110], tier: 1, anchor: [58, 60, -148] },
  { id: 'fw-side-l1', group: 'housing', cn: '左侧板螺丝 PH2 №1', en: 'SIDE SCREW PH2 L1', spec: '后缘上', explode: [-110, 40, -20], tier: 1, anchor: [-73, 255, -136] },
  { id: 'fw-side-l2', group: 'housing', cn: '左侧板螺丝 PH2 №2', en: 'SIDE SCREW PH2 L2', spec: '后缘下', explode: [-110, -40, -20], tier: 1, anchor: [-73, 60, -136] },
  { id: 'fw-side-r1', group: 'housing', cn: '右侧板螺丝 PH2 №1', en: 'SIDE SCREW PH2 R1', spec: '后缘上', explode: [110, 40, -20], tier: 1, anchor: [73, 255, -136] },
  { id: 'fw-side-r2', group: 'housing', cn: '右侧板螺丝 PH2 №2', en: 'SIDE SCREW PH2 R2', spec: '后缘下', explode: [110, -40, -20], tier: 1, anchor: [73, 60, -136] },
  { id: 'fw-btn-1', group: 'control', cn: '按键板螺丝 PH0 №1', en: 'PANEL SCREW PH0 #1', spec: '精密十字 · 左', explode: [-45, 10, 105], tier: 1, anchor: [-56, 262, 90] },
  { id: 'fw-btn-2', group: 'control', cn: '按键板螺丝 PH0 №2', en: 'PANEL SCREW PH0 #2', spec: '精密十字 · 右', explode: [45, 10, 105], tier: 1, anchor: [56, 262, 90] },
  { id: 'fw-pcb-1', group: 'control', cn: '主控板螺丝 M3 №1', en: 'PCB SCREW M3 #1', spec: '左上', explode: [-50, -20, 90], tier: 3, anchor: [-32, 128, 47] },
  { id: 'fw-pcb-2', group: 'control', cn: '主控板螺丝 M3 №2', en: 'PCB SCREW M3 #2', spec: '左下', explode: [-50, -60, 90], tier: 3, anchor: [-32, 64, 47] },
  { id: 'fw-pcb-3', group: 'control', cn: '主控板螺丝 M3 №3', en: 'PCB SCREW M3 #3', spec: '右上', explode: [30, -20, 90], tier: 3, anchor: [8, 128, 47] },
  { id: 'fw-pcb-4', group: 'control', cn: '主控板螺丝 M3 №4', en: 'PCB SCREW M3 #4', spec: '右下', explode: [30, -60, 90], tier: 3, anchor: [8, 64, 47] },
  { id: 'fw-tb-1', group: 'thermoblock', cn: '热块固定螺丝 M4 №1', en: 'THERMOBLOCK SCREW M4 #1', spec: '内六角 · 左前', explode: [-70, 110, 40], tier: 3, anchor: [-30, 126, 32] },
  { id: 'fw-tb-2', group: 'thermoblock', cn: '热块固定螺丝 M4 №2', en: 'THERMOBLOCK SCREW M4 #2', spec: '内六角 · 右前', explode: [70, 110, 40], tier: 3, anchor: [30, 126, 32] },
  { id: 'fw-tb-3', group: 'thermoblock', cn: '热块固定螺丝 M4 №3', en: 'THERMOBLOCK SCREW M4 #3', spec: '内六角 · 左后', explode: [-70, 110, -40], tier: 3, anchor: [-30, 126, -24] },
  { id: 'fw-tb-4', group: 'thermoblock', cn: '热块固定螺丝 M4 №4', en: 'THERMOBLOCK SCREW M4 #4', spec: '内六角 · 右后', explode: [70, 110, -40], tier: 3, anchor: [30, 126, -24] },
  { id: 'fw-group-1', group: 'group', cn: '冲煮头螺丝 M4 №1', en: 'GROUP SCREW M4 #1', spec: '内六角 · 左', explode: [-90, -20, 90], tier: 3, anchor: [-27, 210, 60] },
  { id: 'fw-group-2', group: 'group', cn: '冲煮头螺丝 M4 №2', en: 'GROUP SCREW M4 #2', spec: '内六角 · 中上', explode: [0, -10, 130], tier: 3, anchor: [0, 214, 70] },
  { id: 'fw-group-3', group: 'group', cn: '冲煮头螺丝 M4 №3', en: 'GROUP SCREW M4 #3', spec: '内六角 · 右', explode: [90, -20, 90], tier: 3, anchor: [27, 210, 60] },
  { id: 'fw-steam-1', group: 'steam', cn: '蒸汽阀螺丝 №1', en: 'VALVE SCREW #1', spec: '十字 · 上', explode: [95, 60, 10], tier: 3, anchor: [52, 234, -8] },
  { id: 'fw-steam-2', group: 'steam', cn: '蒸汽阀螺丝 №2', en: 'VALVE SCREW #2', spec: '十字 · 下', explode: [95, -20, 10], tier: 3, anchor: [52, 206, -8] },
  { id: 'fw-pump-1', group: 'pump', cn: '减震座螺丝 M4 №1', en: 'MOUNT SCREW M4 #1', spec: '左', explode: [-90, -110, 40], tier: 3, anchor: [-49, 40, 6] },
  { id: 'fw-pump-2', group: 'pump', cn: '减震座螺丝 M4 №2', en: 'MOUNT SCREW M4 #2', spec: '右', explode: [-20, -110, 80], tier: 3, anchor: [-11, 40, 6] },
  { id: 'fw-latch', group: 'housing', cn: '滑锁固定螺丝', en: 'LATCH SCREW', spec: '十字盘头 ×1', explode: [0, 110, -80], tier: 1, anchor: [22, 292, -60] },
];

/* ------------------------------------------------------------------ */
/* 几何小工具                                                           */
/* ------------------------------------------------------------------ */

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt, rb, h, seg = 28, open = false) => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
/** 竖放圆角长方体：w(x) × d(z) 截面圆角，h 为 y 向高。几何以原点为中心。 */
function rbox(w, h, d, r, seg = 3) {
  const s = new THREE.Shape();
  const x = w / 2 - r, z = d / 2 - r;
  s.absarc(x, z, r, 0, Math.PI / 2);
  s.absarc(-x, z, r, Math.PI / 2, Math.PI);
  s.absarc(-x, -z, r, Math.PI, Math.PI * 1.5);
  s.absarc(x, -z, r, Math.PI * 1.5, TAU);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.6, bevelSegments: 1, curveSegments: seg });
  g.rotateX(-Math.PI / 2);
  g.translate(0, -h / 2, 0); // 挤出后 y ∈ [0, h]，平移回居中
  return g;
}
/** 绕 y 的回转体：profile = [[r, y], ...] */
const lathe = (profile, seg = 40) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.001), y)), seg);

/** 十字盘头螺丝 */
function screwPH(r = 2.4, head = 4.6) {
  const geos = [];
  const headG = lathe([[head, 0], [head, 1.4], [head - 0.7, 2.0], [0.8, 2.4]], 16);
  geos.push(headG);
  const shank = cyl(r, r, 9, 12);
  shank.translate(0, -4.5, 0);
  geos.push(shank);
  const cross = box(head * 0.72, 0.7, 1.1);
  geos.push(cross);
  const cross2 = box(1.1, 0.7, head * 0.72);
  cross2.translate(0, 0.7, 0);
  geos.push(cross2);
  return mergeGeometries(geos);
}
/** 内六角圆柱头螺丝 */
function screwHex(r = 2.1, head = 3.4, len = 10) {
  const geos = [];
  const headG = new THREE.CylinderGeometry(head, head, 2.8, 6);
  headG.translate(0, 1.4, 0);
  geos.push(headG);
  const hole = new THREE.CylinderGeometry(head * 0.45, head * 0.45, 1.2, 6);
  hole.translate(0, 2.4, 0);
  geos.push(hole);
  const shank = cyl(r, r, len, 12);
  shank.translate(0, -len / 2, 0);
  geos.push(shank);
  return mergeGeometries(geos);
}
/** 防盗梅花 T20（中心带柱） */
function screwTorx() {
  const geos = [];
  const headG = lathe([[5.2, 0], [5.2, 2.0], [4.4, 2.8], [1.2, 3.2]], 14);
  geos.push(headG);
  const shank = cyl(2.2, 2.2, 9, 12);
  shank.translate(0, -4.5, 0);
  geos.push(shank);
  const pin = cyl(0.9, 0.9, 1.2, 8);
  pin.translate(0, 3.5, 0);
  geos.push(pin);
  return mergeGeometries(geos);
}
/** U 型水管弹卡 */
function uClip() {
  const s = new THREE.Shape();
  s.moveTo(-6, -4);
  s.lineTo(6, -4);
  s.lineTo(6, 3);
  s.lineTo(4.4, 3);
  s.lineTo(4.4, -2.4);
  s.lineTo(-4.4, -2.4);
  s.lineTo(-4.4, 3);
  s.lineTo(-6, 3);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 2.4, bevelEnabled: false });
}

const GEO = {
  ph2: screwPH(2.4, 4.6),
  ph0: screwPH(1.5, 3.0),
  m3: screwHex(1.5, 2.6, 8),
  m4: screwHex(2.0, 3.4, 10),
  t20: screwTorx(),
  uclip: uClip(),
};

/** 液路锚点（世界坐标，flow.js 用它走管路/粒子） */
export const FLOW_POINTS = {
  tankValve: [-30, 54, -95],
  pumpInlet: [-37, 48, 2],
  pumpOutlet: [-20, 74, 36],
  tbInlet: [-24, 106, 14],
  tbBrewOut: [0, 202, 38],
  groupIn: [0, 196, 56],
  spoutL: [-7, 144, 90],
  spoutR: [7, 144, 90],
  cup: [0, 58, 112],
  tbSteamOut: [14, 226, -6],
  steamValve: [46, 222, -8],
  wandTip: [91, 126, 68],
  jug: [92, 64, 78],
  grinderSpout: [-150, 76, 100],
  grinderDock: [-150, 62, 100],
};

function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

/**
 * 把一组 mesh 归位到某个 partId 的“拆解槽”。
 * 槽组是 part.group 的唯一内容，explode 平移只作用于槽，不破坏装配局部坐标。
 */
function slot(parent, partId, ...children) {
  const wrap = new THREE.Group();
  wrap.name = `slot-${partId}`;
  wrap.userData.slotFor = partId;
  parent.add(wrap);
  for (const c of children) {
    if (!c) continue;
    parent.remove(c);
    wrap.add(c);
  }
  wrap.traverse((o) => {
    if (o.isMesh) {
      o.userData.partId = partId;
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return wrap;
}

/* ------------------------------------------------------------------ */
/* 各总成构建                                                           */
/* ------------------------------------------------------------------ */

const BUILDERS = {
  housing(g, M) {
    // 底盘 + 塔架
    const frame = new THREE.Group();
    frame.add(mesh(rbox(136, 10, 218, 4), M.frameSteel, 0, 16, -32));
    frame.add(mesh(box(128, 4, 200), M.frameDark, 0, 23, -32));
    slot(frame, 'base-frame', frame.children[0], frame.children[1]);
    g.add(frame);

    const tower = new THREE.Group();
    tower.add(mesh(rbox(84, 6, 104, 4), M.frameSteel, 0, 28, -2));
    tower.add(mesh(box(6, 200, 84), M.frameSteel, -40, 130, -2));
    tower.add(mesh(box(6, 200, 84), M.frameSteel, 40, 130, -2));
    tower.add(mesh(box(74, 150, 6), M.frameSteel, 0, 100, -40));
    tower.add(mesh(box(74, 60, 6), M.frameDark, 0, 60, 36));
    slot(tower, 'tower', ...tower.children.slice());
    g.add(tower);

    // 侧板 + 装饰条
    for (const s of [-1, 1]) {
      const side = new THREE.Group();
      const panel = mesh(rbox(2.4, 280, 226, 1.2, 4), M.steelBrushed, s * 73.2, 164, -31);
      side.add(panel);
      side.add(mesh(box(10, 2.4, 226), M.frameDark, s * 69, 299, -31));
      side.add(mesh(box(10, 2.4, 226), M.frameDark, s * 69, 33, -31));
      const strip = new THREE.Group();
      strip.add(mesh(rbox(2.2, 34, 200, 1), M.plastic, s * 73.6, 46, -30));
      const clips = [];
      for (const zc of [-110, -30, 50]) {
        const cl = mesh(box(4.6, 14, 6), M.frameSteel, s * 70.8, 46, zc);
        clips.push(cl);
        strip.add(cl);
      }
      slot(side, s < 0 ? 'side-left' : 'side-right', panel, side.children[1], side.children[2]);
      slot(side, s < 0 ? 'strip-left' : 'strip-right', strip.children[0], ...clips);
      g.add(side);
    }

    // 前面板
    const front = new THREE.Group();
    const fpanel = mesh(rbox(142, 280, 3, 2, 4), M.steelBrushed, 0, 164, 84);
    front.add(fpanel);
    // 托盘槽口黑色内衬
    front.add(mesh(box(140, 8, 6), M.plastic, 0, 46, 82));
    slot(front, 'front-panel', fpanel, front.children[1]);
    g.add(front);

    // 背板 + 电源线卡
    const back = new THREE.Group();
    const bpanel = mesh(rbox(142, 280, 2.4, 1.2, 4), M.steelBrushed, 0, 164, -149);
    back.add(bpanel);
    back.add(mesh(box(120, 40, 2), M.plastic, 0, 60, -147.6));
    const clamp = mesh(rbox(16, 24, 8, 2), M.plastic, -40, 52, -146);
    back.add(clamp);
    slot(back, 'back-panel', bpanel, back.children[1]);
    slot(back, 'cord', clamp);
    g.add(back);

    // 顶盖（温杯盘 A4）
    const lid = new THREE.Group();
    const lidTop = mesh(rbox(143, 3, 122, 2), M.steel, 0, 301, 24);
    lid.add(lidTop);
    const ribs = [];
    for (let z = -20; z <= 70; z += 9) {
      const rib = mesh(box(138, 1.2, 2.4), M.chrome, 0, 302.9, z);
      ribs.push(rib);
      lid.add(rib);
    }
    lid.add(mesh(box(143, 3, 8), M.frameDark, 0, 301, 80));
    slot(lid, 'top-lid', lidTop, ...ribs, lid.children[lid.children.length - 1]);
    g.add(lid);

    // 滑锁
    const latch = new THREE.Group();
    const latchBody = mesh(box(60, 6, 16), M.plastic, 0, 292, -60);
    latch.add(latchBody);
    const latchRail = mesh(box(50, 3, 6), M.frameSteel, 0, 296, -66);
    latch.add(latchRail);
    slot(latch, 'top-latch', latchBody, latchRail);
    g.add(latch);

    // 底盖
    const cover = new THREE.Group();
    const coverPlate = mesh(rbox(132, 4, 212, 3), M.plastic, 0, 9, -32);
    cover.add(coverPlate);
    for (const [fx, fz] of [[-52, 60], [52, 60], [-52, -120], [52, -120], [-58, -30], [58, -30]]) {
      cover.add(mesh(cyl(5.2, 5.2, 1.2, 14), M.plasticMatte, fx, 11.2, fz));
    }
    slot(cover, 'bottom-cover', coverPlate, ...cover.children.slice(1));
    g.add(cover);

    // 主开关 A6（右侧拨杆）
    const sw = new THREE.Group();
    const swBase = mesh(rbox(20, 26, 6, 2), M.plastic, 72.6, 130, -60);
    sw.add(swBase);
    const swLever = mesh(rbox(8, 14, 5, 1.5), M.absBlack, 76.5, 130, -59);
    sw.add(swLever);
    slot(sw, 'switch-main', swBase, swLever);
    g.add(sw);

    // 铭牌
    const badge = new THREE.Group();
    const plate = mesh(rbox(46, 14, 1.4, 2), M.absBlack, 0, 122, 88.2);
    badge.add(plate);
    const txt = textPlate('dedica  style', 42, 10);
    txt.position.set(0, 122, 89.2);
    badge.add(txt);
    slot(badge, 'badge', plate, txt);
    g.add(badge);

    // 脚垫 ×4
    for (const [id, fx, fz] of [['foot-fl', -55, 65], ['foot-fr', 55, 65], ['foot-rl', -55, -130], ['foot-rr', 55, -130]]) {
      const foot = new THREE.Group();
      const f = mesh(cyl(10.5, 12, 7, 18), M.rubber, fx, 3.5, fz);
      foot.add(f);
      slot(foot, id, f);
      g.add(foot);
    }
  },

  water(g, M) {
    // 水箱 y 68..258, x ±52, z -148..-58（rbox 几何居中，y 给中心值）
    const tank = new THREE.Group();
    const body = mesh(rbox(104, 190, 90, 8), M.tankGlass, 0, 163, -103);
    tank.add(body);
    const inner = mesh(rbox(98, 184, 84, 7), M.tankGlass, 0, 165, -103);
    tank.add(inner);
    const base = mesh(rbox(104, 26, 90, 8), M.plastic, 0, 81, -103);
    tank.add(base);
    const seatL = mesh(cyl(7, 9, 8, 16), M.plasticMatte, -30, 60, -95);
    tank.add(seatL);
    const seatR = mesh(cyl(7, 9, 8, 16), M.plasticMatte, 30, 60, -95);
    tank.add(seatR);
    slot(tank, 'tank', body, base, seatL, seatR);
    g.add(tank);

    // 水体（动态：几何底锚定，scale.y = 液位）
    const water = new THREE.Group();
    const wm = mesh(rbox(94, 150, 80, 6), M.water, 0, 96, -103);
    wm.geometry.translate(0, 75, 0);
    wm.castShadow = false;
    water.add(wm);
    slot(water, 'tank-water', wm);
    g.add(water);

    // 盖 + 提手
    const lid = new THREE.Group();
    const lidBody = mesh(rbox(96, 10, 82, 6), M.plastic, 0, 263, -103);
    lid.add(lidBody);
    const lidGasket = mesh(rbox(80, 3, 66, 4), M.rubber, 0, 258.6, -103);
    lid.add(lidGasket);
    slot(lid, 'tank-lid', lidBody, lidGasket);
    g.add(lid);

    const handle = new THREE.Group();
    const hBar = mesh(box(56, 5, 10), M.plastic, 0, 262, -64);
    handle.add(hBar);
    const hStrap = mesh(box(46, 18, 3), M.absBlack, 0, 252, -60);
    handle.add(hStrap);
    slot(handle, 'tank-handle', hBar, hStrap);
    g.add(handle);

    // 箱底阀 ×2
    for (const [id, vx] of [['tank-valve-l', -30], ['tank-valve-r', 30]]) {
      const valve = new THREE.Group();
      const vBody = mesh(cyl(6.4, 6.4, 10, 14), M.plastic, vx, 62, -95);
      valve.add(vBody);
      const vTip = mesh(cyl(3, 3, 8, 10), M.rubber, vx, 54, -95);
      valve.add(vTip);
      const vSpring = mesh(cyl(4.4, 4.4, 2, 10), M.frameSteel, vx, 59, -95);
      valve.add(vSpring);
      slot(valve, id, vBody, vTip, vSpring);
      g.add(valve);
    }
  },

  pump(g, M) {
    // ULKA 泵：黄铜体 Ø32×62，轴沿 z，x≈-30, y≈62
    const pump = new THREE.Group();
    const body = mesh(cyl(16, 16, 62, 24), M.copper, -30, 62, 6);
    body.rotation.x = Math.PI / 2;
    pump.add(body);
    const head = mesh(lathe([[0, 0], [10, 0.5], [14, 3], [15, 8], [15, 16]], 24), M.absBlack, -30, 62, -25);
    head.rotation.x = Math.PI / 2;
    pump.add(head);
    const cap = mesh(lathe([[0, 0], [11, 1], [15, 4], [15.4, 10]], 24), M.absBlack, -30, 62, 37);
    cap.rotation.x = -Math.PI / 2;
    pump.add(cap);
    const pin1 = mesh(box(5, 3.4, 0.8), M.copper, -36, 68, 40);
    pump.add(pin1);
    const pin2 = mesh(box(5, 3.4, 0.8), M.copper, -24, 68, 40);
    pump.add(pin2);
    slot(pump, 'pump', body, head, cap, pin1, pin2);
    g.add(pump);

    // 弹扣
    const clip = new THREE.Group();
    const c = mesh(new THREE.TorusGeometry(17.5, 2, 8, 24, Math.PI), M.frameSteel, -30, 80, 6);
    c.rotation.set(Math.PI / 2, 0, 0);
    clip.add(c);
    slot(clip, 'pump-clip', c);
    g.add(clip);

    // 橡胶减震座
    const mount = new THREE.Group();
    const mBase = mesh(rbox(46, 10, 30, 4), M.rubber, -30, 40, 6);
    mount.add(mBase);
    slot(mount, 'pump-mount', mBase);
    g.add(mount);

    // 出口弯头（竖直向上再拐向热块）
    const elbow = new THREE.Group();
    const e1 = mesh(cyl(4.4, 4.4, 14, 14), M.plastic, -22, 70, 34);
    elbow.add(e1);
    const e2 = mesh(cyl(4.4, 4.4, 12, 14), M.plastic, -20, 78, 40);
    e2.rotation.z = Math.PI / 3.2;
    elbow.add(e2);
    slot(elbow, 'pump-elbow', e1, e2);
    g.add(elbow);
  },

  thermoblock(g, M) {
    // 铸铝热块 y 120..216, x ±34, z -29..37
    const tb = new THREE.Group();
    const body = mesh(rbox(68, 96, 66, 6), M.aluminiumCast, 0, 168, 4);
    tb.add(body);
    const dome = mesh(lathe([[0, 12], [22, 9], [26, 3], [27, -6]], 30), M.aluminium, 12, 220, -6);
    tb.add(dome);
    const fins = [];
    for (let i = 0; i < 6; i++) {
      const fin = mesh(box(70, 1.6, 4), M.aluminium, 0, 122 + i * 13, 36);
      fins.push(fin);
      tb.add(fin);
    }
    const outPad = mesh(cyl(9, 11, 8, 18), M.aluminium, 0, 202, 36);
    outPad.rotation.x = Math.PI / 2;
    tb.add(outPad);
    const inPad = mesh(cyl(7, 9, 8, 16), M.copper, -24, 108, 14);
    inPad.rotation.x = Math.PI / 3;
    tb.add(inPad);
    slot(tb, 'thermoblock', body, dome, ...fins, outPad);
    slot(tb, 'tb-inlet', inPad);
    g.add(tb);

    // 加热元件（底部环带）
    const heater = new THREE.Group();
    const band = mesh(cyl(34, 34, 14, 28), M.frameDark, 0, 116, 4);
    heater.add(band);
    const bandRing = mesh(cyl(34.8, 34.8, 2.4, 28), M.copper, 0, 121, 4);
    heater.add(bandRing);
    slot(heater, 'heater', band, bandRing);
    g.add(heater);

    // 4 个塑料卡扣（护板四角，扣住元件带）
    const clips = new THREE.Group();
    const clipMeshes = [];
    for (const [cx, cz] of [[-28, 30], [28, 30], [-28, -22], [28, -22]]) {
      const cl = mesh(rbox(7, 5, 7, 1.4), M.plasticMatte, cx, 109, cz);
      clipMeshes.push(cl);
      clips.add(cl);
    }
    slot(clips, 'heater-clips', ...clipMeshes);
    g.add(clips);

    // 元件接线端子
    const conn = new THREE.Group();
    const connBody = mesh(rbox(18, 12, 10, 2), M.plastic, 27, 116, -14);
    conn.add(connBody);
    const connP1 = mesh(box(4, 3, 0.8), M.copper, 27, 120, -20);
    conn.add(connP1);
    const connP2 = mesh(box(4, 3, 0.8), M.copper, 27, 113, -20);
    conn.add(connP2);
    slot(conn, 'heater-connector', connBody, connP1, connP2);
    g.add(conn);

    // 温控器 ×2
    const statB = new THREE.Group();
    const sB = mesh(cyl(8.5, 8.5, 12, 18), M.aluminium, 20, 220, 8);
    statB.add(sB);
    const sBp = mesh(box(4, 3, 0.8), M.copper, 20, 228, 8);
    statB.add(sBp);
    slot(statB, 'stat-brew', sB, sBp);
    g.add(statB);

    const statL = new THREE.Group();
    const sL = mesh(cyl(8.5, 8.5, 12, 18), M.aluminium, -2, 222, -16);
    statL.add(sL);
    const sLp = mesh(box(4, 3, 0.8), M.copper, -2, 230, -16);
    statL.add(sLp);
    slot(statL, 'stat-limit', sL, sLp);
    g.add(statL);
  },

  group(g, M) {
    // 冲煮头 y 172..212, z 34..78
    const head = new THREE.Group();
    const body = mesh(rbox(62, 40, 44, 5), M.aluminium, 0, 192, 56);
    head.add(body);
    const cone = mesh(lathe([[0, -18], [12, -18], [25.5, -8], [25.5, 0]], 30), M.chrome, 0, 182, 66);
    head.add(cone);
    const inlet = mesh(cyl(5, 6, 10, 14), M.aluminium, 0, 198, 36);
    inlet.rotation.x = Math.PI / 2;
    head.add(inlet);
    slot(head, 'grouphead', body, cone, inlet);
    g.add(head);

    // grouphead 阀
    const valve = new THREE.Group();
    const vBody = mesh(cyl(8, 8, 14, 16), M.chrome, 0, 202, 34);
    valve.add(vBody);
    const vCap = mesh(cyl(9.5, 9.5, 3, 16), M.copper, 0, 211, 34);
    valve.add(vCap);
    slot(valve, 'group-valve', vBody, vCap);
    g.add(valve);

    // 防滴阀（出口锥下）
    const ad = new THREE.Group();
    const adBody = mesh(lathe([[0, 0], [6, 0], [7, -3], [7, -12]], 18), M.plastic, 0, 160, 66);
    ad.add(adBody);
    const adPin = mesh(cyl(2.6, 2.6, 8, 10), M.frameSteel, 0, 152, 66);
    ad.add(adPin);
    slot(ad, 'anti-drip', adBody, adPin);
    g.add(ad);

    // 双嘴出口 A5（前面板出口窗）
    const spout = new THREE.Group();
    const spBody = mesh(rbox(30, 12, 10, 3), M.chrome, 0, 148, 88);
    spout.add(spBody);
    const spL = mesh(cyl(4.6, 2.4, 10, 12), M.chrome, -7, 140, 90);
    spout.add(spL);
    const spR = mesh(cyl(4.6, 2.4, 10, 12), M.chrome, 7, 140, 90);
    spout.add(spR);
    slot(spout, 'spout', spBody, spL, spR);
    g.add(spout);

    // 密封圈 + 分水网
    const gasket = new THREE.Group();
    const gk = mesh(new THREE.TorusGeometry(24, 3.4, 10, 30), M.rubber, 0, 163, 66);
    gk.rotation.x = Math.PI / 2;
    gasket.add(gk);
    slot(gasket, 'group-gasket', gk);
    g.add(gasket);

    const shower = new THREE.Group();
    const sh = mesh(cyl(22, 22, 1.4, 30), M.chrome, 0, 160, 66);
    shower.add(sh);
    const holes = [];
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      const h = mesh(cyl(0.7, 0.7, 2.6, 6), M.frameSteel, Math.cos(a) * 13, 160.8, 66 + Math.sin(a) * 13);
      holes.push(h);
      shower.add(h);
    }
    slot(shower, 'shower', sh, ...holes);
    g.add(shower);
  },

  steam(g, M) {
    // 蒸汽阀总成（塔右上）
    const valve = new THREE.Group();
    const vBody = mesh(rbox(30, 34, 24, 4), M.copper, 46, 220, -8);
    valve.add(vBody);
    const vShaft = mesh(cyl(5, 5, 30, 12), M.chrome, 46, 224, 4);
    vShaft.rotation.x = Math.PI / 2.2;
    valve.add(vShaft);
    slot(valve, 'steam-valve', vBody, vShaft);
    g.add(valve);

    // 旋钮 A11（前面板右，z 向前突出）
    const dial = new THREE.Group();
    const knob = mesh(lathe([[0, 12], [20, 10], [22, 6], [22, 0]], 28), M.absBlack, 48, 235, 84);
    knob.rotation.x = Math.PI / 2;
    dial.add(knob);
    const mark = mesh(box(3, 9, 4), M.chrome, 48, 252, 90);
    dial.add(mark);
    slot(dial, 'steam-dial', knob, mark);
    g.add(dial);

    // 蒸汽铜管（热块顶 → 阀 → 穿右侧板至分配器）
    const line = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new V3(14, 228, -6), new V3(30, 236, 0), new V3(52, 226, 12), new V3(74, 216, 26),
    ]);
    const tube = mesh(new THREE.TubeGeometry(curve, 24, 3.4, 10), M.copper, 0, 0, 0);
    line.add(tube);
    slot(line, 'steam-line', tube);
    g.add(line);

    // 分配器 A12（阀后，穿出右侧板的固定座）
    const disp = new THREE.Group();
    const dBody = mesh(rbox(14, 26, 14, 3), M.absBlack, 80, 208, 30);
    disp.add(dBody);
    slot(disp, 'dispenser', dBody);
    g.add(disp);

    // 蒸汽棒 A15（右侧板外，前倾下垂——实机布局）
    const wand = new THREE.Group();
    const wcurve = new THREE.CatmullRomCurve3([
      new V3(78, 216, 32), new V3(82, 196, 44), new V3(85, 168, 54), new V3(86, 148, 58),
    ]);
    const wube = mesh(new THREE.TubeGeometry(wcurve, 20, 4.4, 12), M.chrome, 0, 0, 0);
    wand.add(wube);
    const grip = mesh(cyl(5.4, 5.4, 22, 12), M.rubber, 84.5, 188, 48);
    grip.rotation.set(-0.72, 0, 0.14);
    wand.add(grip);
    slot(wand, 'wand', wube, grip);
    g.add(wand);

    // panarello A14（套在棒下半段，杆外可见）
    const pan = new THREE.Group();
    const sleeve = mesh(cyl(7.2, 7.2, 24, 14), M.plasticMatte, 86, 152, 59);
    sleeve.rotation.set(-0.72, 0, 0.14);
    pan.add(sleeve);
    const ring = mesh(cyl(7.8, 7.8, 3.2, 14), M.plastic, 89.5, 137, 65);
    ring.rotation.set(-0.72, 0, 0.14);
    pan.add(ring);
    slot(pan, 'panarello', sleeve, ring);
    g.add(pan);
  },

  control(g, M) {
    // 主控板（塔前，z=46 竖板）
    const pcb = new THREE.Group();
    const board = mesh(box(52, 74, 2.4), M.pcb, -12, 96, 46);
    pcb.add(board);
    const chips = [
      mesh(box(14, 10, 6), M.chip, -20, 112, 46),
      mesh(box(10, 8, 8), M.chip, 2, 110, 46),
      mesh(box(8, 26, 10), M.chip, -2, 76, 46),
      mesh(cyl(4, 4, 8, 12), M.chip, 10, 120, 46),
    ];
    for (const c of chips) pcb.add(c);
    const pins = [];
    for (let i = 0; i < 5; i++) {
      const p = mesh(box(2.4, 2.4, 5), M.copper, -30 + i * 12, 84, 46);
      pins.push(p);
      pcb.add(p);
    }
    slot(pcb, 'pcb', board, ...chips, ...pins);
    g.add(pcb);

    // 按键板（前面板上部）：B1 单杯 / B3 双杯 / B5 蒸汽 + B7 除垢灯
    const panel = new THREE.Group();
    const plate = mesh(rbox(126, 26, 3, 3), M.plastic, 0, 262, 88);
    panel.add(plate);
    const buttons = [];
    const ledMats = [];
    const btnIds = ['b1', 'b3', 'b5'];
    for (let i = 0; i < 3; i++) {
      const bx = -34 + i * 34;
      const key = mesh(lathe([[0, 3], [10, 3], [11, 1.4], [11, 0]], 24), M.plasticMatte, bx, 262, 89.6);
      key.rotation.x = Math.PI / 2;
      panel.add(key);
      const ledMat = M.ledWhite.clone();
      ledMat.emissiveIntensity = 0.12;
      const led = mesh(new THREE.TorusGeometry(8.6, 1.5, 8, 24), ledMat, bx, 262, 90.6);
      panel.add(led);
      ledMats.push(ledMat);
      buttons.push({ id: btnIds[i], mesh: key, led });
    }
    const orangeMat = M.ledOrange.clone();
    orangeMat.emissiveIntensity = 0.1;
    const ledO = mesh(new THREE.TorusGeometry(5, 1.2, 8, 20), orangeMat, 54, 262, 90.6);
    panel.add(ledO);
    ledMats.push(orangeMat);
    panel.userData.ledMats = ledMats;
    slot(panel, 'button-panel', plate, ...panel.children.slice(1));
    panel.traverse((o) => {
      if (o.isMesh && o.userData.partId === 'button-panel') o.userData.buttons = buttons;
    });
    g.add(panel);

    // 线束
    const harness = new THREE.Group();
    const w1 = mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new V3(-30, 120, 40), new V3(-44, 150, 20), new V3(-40, 190, 0), new V3(-30, 210, -20),
      ]), 24, 1.7, 8), M.plastic, 0, 0, 0);
    harness.add(w1);
    const w2 = mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new V3(-26, 116, 42), new V3(-40, 140, 26), new V3(-36, 180, 6), new V3(22, 224, -10),
      ]), 24, 1.4, 8), M.hose, 0, 0, 0);
    harness.add(w2);
    slot(harness, 'harness', w1, w2);
    g.add(harness);

    // 接线排
    const term = new THREE.Group();
    const tBody = mesh(rbox(26, 12, 10, 2), M.plastic, -45, 50, -112);
    term.add(tBody);
    const tPins = [];
    for (let i = 0; i < 3; i++) {
      const p = mesh(cyl(1.4, 1.4, 4, 8), M.copper, -53 + i * 8, 57, -112);
      tPins.push(p);
      term.add(p);
    }
    slot(term, 'terminal', tBody, ...tPins);
    g.add(term);
  },

  plumbing(g, M) {
    // 进水管：箱底左阀 → 泵入口
    const hoseIn = new THREE.Group();
    const h1 = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new V3(-30, 52, -95), new V3(-38, 46, -70), new V3(-42, 46, -40), new V3(-40, 47, -14), new V3(-37, 48, 0),
    ]), 32, 4, 12), M.silicone, 0, 0, 0);
    hoseIn.add(h1);
    slot(hoseIn, 'hose-inlet', h1);
    g.add(hoseIn);

    // 高压管：泵出口 → 热块进水
    const hp = new THREE.Group();
    const h2 = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new V3(-20, 80, 40), new V3(-22, 90, 32), new V3(-24, 98, 22), new V3(-24, 106, 15),
    ]), 16, 3.4, 12), M.hose, 0, 0, 0);
    hp.add(h2);
    slot(hp, 'hose-pressure', h2);
    g.add(hp);

    // 冲煮水管：热块出口 → 冲煮头阀
    const br = new THREE.Group();
    const h3 = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new V3(0, 204, 40), new V3(4, 206, 46), new V3(2, 202, 52), new V3(0, 198, 58),
    ]), 12, 3.2, 10), M.silicone, 0, 0, 0);
    br.add(h3);
    slot(br, 'hose-brew', h3);
    g.add(br);

    // U 型卡 ×2
    for (const [id, x, y, z, ry] of [['uclip-1', -41, 47, -55, 0], ['uclip-2', 3, 203, 49, Math.PI / 2]]) {
      const clip = new THREE.Group();
      const uc = mesh(GEO.uclip, M.frameSteel, x, y, z);
      uc.rotation.y = ry;
      clip.add(uc);
      slot(clip, id, uc);
      g.add(clip);
    }

    // 环形快接（高压管上）
    const ring = new THREE.Group();
    const rc = mesh(cyl(6.2, 6.2, 5, 18), M.plasticMatte, -22, 88, 30);
    rc.rotation.z = Math.PI / 3;
    ring.add(rc);
    slot(ring, 'ringclip-1', rc);
    g.add(ring);

    // 扎带 ×2
    const ties = new THREE.Group();
    const t1 = mesh(new THREE.TorusGeometry(4.4, 1, 8, 20), M.plasticMatte, -43, 150, 21);
    t1.rotation.x = Math.PI / 2;
    ties.add(t1);
    const t2 = mesh(new THREE.TorusGeometry(4.4, 1, 8, 20), M.plasticMatte, -38, 182, 3);
    t2.rotation.x = Math.PI / 2;
    ties.add(t2);
    slot(ties, 'tie-1', t1, t2);
    g.add(ties);
  },

  tray(g, M) {
    // 集水盘 A9（前伸，y 22..44）
    const tray = new THREE.Group();
    const pan = mesh(rbox(128, 22, 62, 5), M.plastic, 0, 33, 116);
    tray.add(pan);
    const pit = mesh(rbox(114, 16, 48, 4), M.plasticMatte, 0, 33, 114);
    tray.add(pit);
    slot(tray, 'drip-tray', pan, pit);
    g.add(tray);

    // 杯格栅 A7
    const grille = new THREE.Group();
    const gPlate = mesh(rbox(124, 3, 56, 2), M.chrome, 0, 50, 114);
    grille.add(gPlate);
    const bars = [];
    for (let z = 92; z <= 136; z += 7.4) {
      const b = mesh(box(118, 2, 3), M.chrome, 0, 52.6, z);
      bars.push(b);
      grille.add(b);
    }
    slot(grille, 'grille', gPlate, ...bars);
    g.add(grille);

    // 红色浮标 A8
    const float = new THREE.Group();
    const f = mesh(cyl(5, 5, 8, 12), M.accent, 18, 54, 118);
    float.add(f);
    slot(float, 'float', f);
    g.add(float);

    // 马克杯托盘 A10
    const mug = new THREE.Group();
    const mPlate = mesh(rbox(124, 3, 52, 2), M.plasticMatte, 0, 18, 114);
    mug.add(mPlate);
    const mBars = [];
    for (let z = 96; z <= 132; z += 9) {
      const b = mesh(box(116, 1.6, 2.4), M.plastic, 0, 19.6, z);
      mBars.push(b);
      mug.add(b);
    }
    slot(mug, 'mug-tray', mPlate, ...mBars);
    g.add(mug);
  },

  portafilter(g, M) {
    // 手柄 C1：卡口锁在冲煮头下，手柄向前
    const pf = new THREE.Group();
    const head = mesh(cyl(30, 33, 9, 30), M.chrome, 0, 158, 78);
    pf.add(head);
    const neck = mesh(box(18, 8, 26), M.chrome, 0, 158, 93);
    pf.add(neck);
    const grip = mesh(lathe([[0, 0], [9, 0], [11, 6], [11, 62], [9, 66], [0, 66]], 20), M.absBlack, 0, 158, 102);
    grip.rotation.x = Math.PI / 2;
    pf.add(grip);
    const spL = mesh(cyl(5, 3, 9, 12), M.chrome, -9, 149, 84);
    pf.add(spL);
    const spR = mesh(cyl(5, 3, 9, 12), M.chrome, 9, 149, 84);
    pf.add(spR);
    // 粉碗内的咖啡粉饼（接粉后出现，压粉后压实变深；预浸泡时变湿）
    const puckMat = M.coffee.clone();
    puckMat.roughness = 0.92;
    const puck = mesh(cyl(18.5, 18.5, 5, 26), puckMat, 0, 163.6, 78);
    puck.geometry.translate(0, 2.5, 0);
    puck.scale.y = 0.001;
    puck.visible = false;
    pf.add(puck);
    pf.userData.puck = puck;
    pf.userData.puckMat = puckMat;
    slot(pf, 'portafilter', head, neck, grip, spL, spR, puck);
    g.add(pf);

    // 单杯粉碗 C2（地面配件区）
    const b1 = new THREE.Group();
    const b1m = mesh(lathe([[0, 4], [16, 4], [20, 10], [25, 10], [25.5, 8], [17, 0], [0, 0]], 26), M.chrome, -95, 0, 100);
    b1.add(b1m);
    slot(b1, 'basket-single', b1m);
    g.add(b1);

    // 双杯粉碗 C3
    const b2 = new THREE.Group();
    const b2m = mesh(lathe([[0, 5], [20, 5], [25, 12], [30, 12], [30.5, 10], [21, 0], [0, 0]], 26), M.chrome, -95, 0, 145);
    b2.add(b2m);
    slot(b2, 'basket-double', b2m);
    g.add(b2);

    // 压粉锤 C6
    const tamper = new THREE.Group();
    const tBase = mesh(lathe([[0, 0], [24, 0], [25.5, 3], [25.5, 6]], 26), M.chrome, 108, 0, 120);
    tamper.add(tBase);
    const tKnob = mesh(lathe([[0, 40], [11, 38], [13, 30], [13, 8], [10, 4], [0, 4]], 22), M.absBlack, 108, 6, 120);
    tamper.add(tKnob);
    slot(tamper, 'tamper', tBase, tKnob);
    g.add(tamper);

    // 量勺 C5
    const scoop = new THREE.Group();
    const sCup = mesh(lathe([[0, 0], [12, 2], [16, 8], [15, 9], [10, 4], [0, 3]], 22), M.plasticMatte, 122, 0, 84);
    scoop.add(sCup);
    const sHandle = mesh(box(3, 2, 26), M.plasticMatte, 122, 3, 100);
    scoop.add(sHandle);
    slot(scoop, 'scoop', sCup, sHandle);
    g.add(scoop);
  },

  demo(g, M) {
    // 磨豆机（左侧地面）：底座 + 磨腔 + 透明豆仓（豆子） + 出粉嘴
    const grinder = new THREE.Group();
    grinder.add(mesh(rbox(58, 58, 58, 5), M.plastic, -150, 29, 40));
    grinder.add(mesh(cyl(15, 17, 30, 20), M.plasticMatte, -150, 73, 40));
    const hopper = mesh(cyl(24, 12, 52, 20), M.tankGlass, -150, 114, 40);
    grinder.add(hopper);
    const hopperLid = mesh(cyl(25, 25, 3, 20), M.absBlack, -150, 141, 40);
    grinder.add(hopperLid);
    // 出粉嘴（斜向前下方，指向接粉座）
    const chute = mesh(box(10, 8, 26), M.plasticMatte, -150, 74, 84);
    chute.rotation.x = -0.5;
    grinder.add(chute);
    const chuteTip = mesh(cyl(5.5, 4, 7, 12), M.plastic, -150, 70, 98);
    chuteTip.rotation.x = Math.PI / 2.4;
    grinder.add(chuteTip);
    // 豆仓里的咖啡豆（实例化小球，椭圆压扁）
    const beanGeo = new THREE.SphereGeometry(3.1, 8, 6);
    beanGeo.scale(1, 0.72, 0.82);
    const beans = new THREE.InstancedMesh(beanGeo, M.coffee, 46);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 46; i++) {
      const a = (i * 2.399) % TAU;
      const rr = 3 + (i % 4) * 4.4;
      dummy.position.set(-150 + Math.cos(a) * rr, 96 + ((i * 7.3) % 42), 40 + Math.sin(a) * rr);
      dummy.rotation.set((i * 1.7) % TAU, (i * 0.9) % TAU, 0);
      dummy.updateMatrix();
      beans.setMatrixAt(i, dummy.matrix);
    }
    beans.castShadow = true;
    grinder.add(beans);
    // 接粉座（手柄停泊位）
    grinder.add(mesh(rbox(46, 8, 46, 3), M.plasticMatte, -150, 4, 100));
    grinder.userData.beanMesh = beans;
    slot(grinder, 'grinder', ...grinder.children.filter((c) => c !== beans), beans);
    g.add(grinder);

    // 浓缩杯（杯格栅上）
    const cup = new THREE.Group();
    const cupBody = mesh(lathe([[0, 0], [22, 0], [24, 2], [26, 14], [27, 40], [24, 42], [24, 6], [22, 4], [0, 4]], 28), M.plasticMatte, 0, 54, 112);
    cup.add(cupBody);
    const liquid = mesh(cyl(19, 16, 30, 24), M.coffee, 0, 58, 112);
    liquid.geometry.translate(0, 15, 0);
    liquid.castShadow = false;
    liquid.scale.y = 0.001;
    cup.add(liquid);
    // crema：接近满杯时出现的浅棕油脂层
    const cremaMat = M.coffee.clone();
    cremaMat.color = new THREE.Color('#b07a3a');
    cremaMat.roughness = 0.5;
    const crema = mesh(cyl(18.4, 17.6, 3, 24), cremaMat, 0, 58.6, 112);
    crema.geometry.translate(0, 1.5, 0);
    crema.castShadow = false;
    crema.scale.set(0.001, 1, 0.001);
    cup.add(crema);
    cup.userData.liquid = liquid;
    cup.userData.crema = crema;
    cup.userData.cremaMat = cremaMat;
    const cupHandle = mesh(new THREE.TorusGeometry(9, 2.6, 8, 18, Math.PI), M.plasticMatte, 20, 72, 112);
    cupHandle.rotation.y = Math.PI / 2;
    cupHandle.rotation.z = -Math.PI / 2;
    cup.add(cupHandle);
    slot(cup, 'cup', cupBody, liquid, crema, cupHandle);
    g.add(cup);

    // 拉花缸（右侧地面，蒸汽棒下方）
    const jug = new THREE.Group();
    const jBody = mesh(lathe([[0, 0], [30, 0], [34, 4], [38, 40], [40, 60], [36, 62], [33, 44], [29, 8], [0, 8]], 28), M.chrome, 92, 0, 78);
    jug.add(jBody);
    const jSpout = mesh(box(10, 2, 14), M.chrome, 92, 56, 62);
    jSpout.rotation.x = -0.35;
    jug.add(jSpout);
    const jHandle = mesh(box(4, 26, 3), M.chrome, 74, 52, 68);
    jHandle.rotation.z = -0.25;
    jug.add(jHandle);
    slot(jug, 'jug', jBody, jSpout, jHandle);
    g.add(jug);
  },
};

/** 小字铭文板（canvas 纹理） */
function textPlate(text, w, h) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 64);
  ctx.fillStyle = '#dedede';
  ctx.font = '500 30px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  try { ctx.letterSpacing = '9px'; } catch (e) { /* 旧浏览器忽略 */ }
  ctx.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9 }));
  return m;
}

/** 紧固件布置：id → {geo, pos, rot, matKey}（在 buildMachine 里生成实例） */
const FASTENER_LAYOUT = {
  'fw-bottom-1': { geo: 'ph2', pos: [-52, 7, 60], rot: [Math.PI, 0, 0], mat: 'screwSteel' },
  'fw-bottom-2': { geo: 'ph2', pos: [52, 7, 60], rot: [Math.PI, 0, 0], mat: 'screwSteel' },
  'fw-bottom-3': { geo: 'ph2', pos: [-52, 7, -120], rot: [Math.PI, 0, 0], mat: 'screwSteel' },
  'fw-bottom-4': { geo: 'ph2', pos: [52, 7, -120], rot: [Math.PI, 0, 0], mat: 'screwSteel' },
  'fw-t20-1': { geo: 't20', pos: [-58, 7, -30], rot: [Math.PI, 0, 0], mat: 'screwSteel' },
  'fw-t20-2': { geo: 't20', pos: [58, 7, -30], rot: [Math.PI, 0, 0], mat: 'screwSteel' },
  'fw-back-1': { geo: 'ph2', pos: [-58, 250, -147], rot: [0, 0, 0], mat: 'screwSteel' },
  'fw-back-2': { geo: 'ph2', pos: [58, 250, -147], rot: [0, 0, 0], mat: 'screwSteel' },
  'fw-back-3': { geo: 'ph2', pos: [-58, 60, -147], rot: [0, 0, 0], mat: 'screwSteel' },
  'fw-back-4': { geo: 'ph2', pos: [58, 60, -147], rot: [0, 0, 0], mat: 'screwSteel' },
  'fw-side-l1': { geo: 'ph2', pos: [-72.5, 255, -136], rot: [0, -Math.PI / 2, 0], mat: 'screwSteel' },
  'fw-side-l2': { geo: 'ph2', pos: [-72.5, 60, -136], rot: [0, -Math.PI / 2, 0], mat: 'screwSteel' },
  'fw-side-r1': { geo: 'ph2', pos: [72.5, 255, -136], rot: [0, Math.PI / 2, 0], mat: 'screwSteel' },
  'fw-side-r2': { geo: 'ph2', pos: [72.5, 60, -136], rot: [0, Math.PI / 2, 0], mat: 'screwSteel' },
  'fw-btn-1': { geo: 'ph0', pos: [-56, 262, 89.4], rot: [0, 0, 0], mat: 'screwSteel' },
  'fw-btn-2': { geo: 'ph0', pos: [56, 262, 89.4], rot: [0, 0, 0], mat: 'screwSteel' },
  'fw-pcb-1': { geo: 'm3', pos: [-32, 128, 47.4], rot: [Math.PI / 2, 0, 0], mat: 'screwBlack' },
  'fw-pcb-2': { geo: 'm3', pos: [-32, 64, 47.4], rot: [Math.PI / 2, 0, 0], mat: 'screwBlack' },
  'fw-pcb-3': { geo: 'm3', pos: [8, 128, 47.4], rot: [Math.PI / 2, 0, 0], mat: 'screwBlack' },
  'fw-pcb-4': { geo: 'm3', pos: [8, 64, 47.4], rot: [Math.PI / 2, 0, 0], mat: 'screwBlack' },
  'fw-tb-1': { geo: 'm4', pos: [-30, 126, 34], rot: [0, 0, 0], mat: 'screwSteel' },
  'fw-tb-2': { geo: 'm4', pos: [30, 126, 34], rot: [0, 0, 0], mat: 'screwSteel' },
  'fw-tb-3': { geo: 'm4', pos: [-30, 126, -26], rot: [0, 0, 0], mat: 'screwSteel' },
  'fw-tb-4': { geo: 'm4', pos: [30, 126, -26], rot: [0, 0, 0], mat: 'screwSteel' },
  'fw-group-1': { geo: 'm4', pos: [-27, 210, 62], rot: [Math.PI / 2, 0, 0], mat: 'screwSteel' },
  'fw-group-2': { geo: 'm4', pos: [0, 214, 70], rot: [Math.PI / 2, 0, 0], mat: 'screwSteel' },
  'fw-group-3': { geo: 'm4', pos: [27, 210, 62], rot: [Math.PI / 2, 0, 0], mat: 'screwSteel' },
  'fw-steam-1': { geo: 'ph2', pos: [52, 234, -8], rot: [0, Math.PI / 2, 0], mat: 'screwSteel' },
  'fw-steam-2': { geo: 'ph2', pos: [52, 206, -8], rot: [0, Math.PI / 2, 0], mat: 'screwSteel' },
  'fw-pump-1': { geo: 'm4', pos: [-49, 40, 6], rot: [Math.PI, 0, 0], mat: 'screwSteel' },
  'fw-pump-2': { geo: 'm4', pos: [-11, 40, 6], rot: [Math.PI, 0, 0], mat: 'screwSteel' },
  'fw-latch': { geo: 'ph2', pos: [22, 292.5, -60], rot: [Math.PI / 2, 0, 0], mat: 'screwSteel' },
};

/**
 * 构建整机。
 * 返回 { root, parts, byId, assemblies, flowPoints, leds, tankWater, cup, buttonPanel, stats, bounds }
 */
export function buildMachine(materials) {
  const M = materials;
  const root = new THREE.Group();
  root.name = 'dedica-ec685';

  // 1) 总成几何 + 拆解槽
  const slotMap = new Map();
  for (const key of Object.keys(BUILDERS)) {
    const g = new THREE.Group();
    BUILDERS[key](g, M);
    g.traverse((o) => {
      if (o.userData && o.userData.slotFor) slotMap.set(o.userData.slotFor, o);
    });
    root.add(g);
  }

  // 2) 紧固件实例（挂在各自 slot 旁的独立总成组里）
  const fastenerRoot = new THREE.Group();
  fastenerRoot.name = 'fasteners';
  for (const def of FASTENERS) {
    const lay = FASTENER_LAYOUT[def.id];
    const holder = new THREE.Group();
    holder.name = `fw-${def.id}`;
    if (lay) {
      const m = mesh(GEO[lay.geo], M[lay.mat], ...lay.pos);
      m.rotation.set(...lay.rot);
      holder.add(m);
    }
    fastenerRoot.add(holder);
    slotMap.set(def.id, holder);
  }
  root.add(fastenerRoot);

  // 3) part.group ← slot 映射
  const defs = [...PART_DEFS, ...FASTENERS.map((f) => ({ ...f, fastener: true }))];
  const parts = defs.map((def) => {
    const group = new THREE.Group();
    group.name = `part-${def.id}`;
    group.userData.partId = def.id;
    const holder = slotMap.get(def.id);
    if (holder) {
      holder.parent.remove(holder);
      group.add(holder);
    }
    root.add(group);
    return {
      ...def,
      assembly: def.group, // 总成 id（def.group 已被下面的 Object3D 覆盖）
      group,
      anchorLocal: new V3(...def.anchor),
      explodeVec: new V3(...def.explode),
      exploded: 0,
      target: 0,
    };
  });

  // 4) 动态引用
  let leds = null;
  const buttonPanel = parts.find((p) => p.id === 'button-panel');
  if (buttonPanel) {
    buttonPanel.group.traverse((o) => {
      if (o.userData && o.userData.ledMats) leds = o.userData.ledMats;
    });
  }
  const tankWater = parts.find((p) => p.id === 'tank-water');
  const cup = parts.find((p) => p.id === 'cup');

  const bounds = new THREE.Box3();
  for (const p of parts) bounds.expandByObject(p.group);

  return {
    root,
    parts,
    byId: Object.fromEntries(parts.map((p) => [p.id, p])),
    assemblies: ASSEMBLIES,
    flowPoints: FLOW_POINTS,
    leds,
    buttonPanel,
    tankWater,
    cup,
    stats: { parts: parts.length, assemblies: ASSEMBLIES.length },
    bounds,
  };
}

/** 部件世界锚点（标注/镜头聚焦用） */
export function getPartWorldAnchor(part, target = new V3()) {
  return target.copy(part.anchorLocal).applyMatrix4(part.group.matrixWorld);
}
