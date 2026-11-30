export const MOVEMENT_LAYOUT = {
  module: 0.05,
  centers: {
    barrel: [-1.9, 0.6245],
    center: [0, 0],
    third: [2.25, 0],
    fourth: [3.3125, 1.8403],
    escape: [5.4375, 1.8403],
    pallet: [5.45, -0.9],
    balance: [5.6, -4.2],
  },
};

export const MODEL_META = {
  id: 'AW-01',
  name: 'AUREL CALIBRE AW–01',
  type: 'Automatic mechanical movement / 自动机械机芯',
  movementDiameter: 25.6,
  movementThickness: 4.6,
  caseDiameter: 40,
  caseThickness: 10.8,
  lugWidth: 20,
  frequency: 28800,
  jewels: 25,
  powerReserve: 38,
  gearTrain: [
    { id: 'barrel', teeth: 64, pinion: 16, rpm: -1 / 240 },
    { id: 'center-wheel', teeth: 80, pinion: 16, rpm: 1 / 60 },
    { id: 'third-wheel', teeth: 75, pinion: 10, rpm: -8 / 60 },
    { id: 'fourth-wheel', teeth: 80, pinion: 10, rpm: 60 / 60 },
    { id: 'escape-wheel', teeth: 15, pinion: 5, rpm: -960 / 60 },
  ],
  disclaimer: '程序化教学重建，不是某一品牌的 1:1 CAD。尺寸与频率参考常见自动机芯公开规格，齿数比用于演示轮系关系。',
};

export const ASSEMBLIES = [
  {
    id: 'exterior', index: '01', cn: '表壳与外观', en: 'CASE & EXTERIOR', color: '#77e4dc',
    description: '40 mm 精钢表壳包含中框、底盖、表圈、蓝宝石表镜、密封圈、表冠与精钢表链。拆解时各层沿装配轴分离，便于观察密封与固定关系。',
    metrics: [['表壳直径', '40.0 mm'], ['表壳厚度', '10.8 mm'], ['表耳宽度', '20.0 mm'], ['表镜', '蓝宝石水晶']],
  },
  {
    id: 'dial', index: '02', cn: '表盘与指针', en: 'DIAL & HANDS', color: '#9ac9e8',
    description: '深蓝放射纹表盘、立体时标、夜光指针、日期盘与独立秒针。表盘从机芯上方抬起后，可直接看到轮系、夹板和自动陀。',
    metrics: [['盘面直径', '34.6 mm'], ['时标', '立体金属 + 夜光'], ['日历', '3 点位单历'], ['指针', '时 / 分 / 独立秒']],
  },
  {
    id: 'winding', index: '03', cn: '发条与上链', en: 'MAINSPRING & WINDING', color: '#d5b36c',
    description: '发条盒储存弹性势能，棘轮与逆轮把自动陀的输入单向传递至发条。钥匙机构和上链小齿轮位于表冠一侧。',
    metrics: [['发条盒齿数', '64 T'], ['中心轮小齿轴', '16 T'], ['上链形式', '自动双向'], ['动力流向', '发条盒 → 轮系']],
  },
  {
    id: 'gear', index: '04', cn: '轮系与擒纵', en: 'GEAR TRAIN & ESCAPEMENT', color: '#e4c67e',
    description: '中心轮、三轮、四轮与擒纵轮按固定传动比运行。四轮每秒转一圈，擒纵轮把连续扭矩拆成 28,800 次/小时的脉冲。',
    metrics: [['中心轮', '80 T · 1 r/h'], ['三轮', '75 T · 8 r/h'], ['四轮', '80 T · 60 r/h'], ['擒纵轮', '15 T · 960 r/h']],
  },
  {
    id: 'regulation', index: '05', cn: '调速与擒纵机构', en: 'REGULATION', color: '#7de8d3',
    description: '摆轮与游丝构成谐振系统，叉瓦式擒纵机构交替锁止和释放擒纵轮。演示以 4 Hz 振动显示摆轮、游丝和叉瓦的运动关系。',
    metrics: [['振动频率', '4 Hz'], ['每小时振动', '28,800 VPH'], ['摆轮振幅', '约 ±260°（演示）'], ['调频方式', '游丝有效长度']],
  },
  {
    id: 'auto', index: '06', cn: '自动上链系统', en: 'AUTOMATIC WINDING', color: '#d8b96f',
    description: '偏心自动陀随手腕运动绕中心轴承摆动，换向轮把双向旋转整理成单向上链方向，再通过减速轮系给发条补充能量。',
    metrics: [['自动陀', '半圆形配重'], ['轴承', '滚珠式'], ['换向器', '双换向轮'], ['运动展示', '慢速摆动']],
  },
  {
    id: 'structure', index: '07', cn: '夹板与轴承', en: 'BRIDGES & JEWELS', color: '#a8c7c9',
    description: '主夹板、轮系夹板、发条夹板和摆轮夹板固定各轴榫。25 颗红宝石轴承降低枢轴摩擦，蓝钢螺丝独立建模并可逐颗拆解。',
    metrics: [['主夹板', '鱼鳞纹'], ['夹板', '日内瓦条纹'], ['宝石轴承', '25 颗'], ['蓝钢螺丝', '25 颗独立件']],
  },
];

const P = (id, assembly, cn, en, spec, description, pos, explode, tier = 2, extra = {}) => ({
  id, assembly, cn, en, spec, description, pos, explode, tier, metrics: [], label: false, fastener: false, ...extra,
});
const at = (id, y) => [MOVEMENT_LAYOUT.centers[id][0], y, MOVEMENT_LAYOUT.centers[id][1]];

export const PART_DEFS = [
  P('case-middle', 'exterior', '精钢中框', 'CASE MIDDLE', 'Ø40 mm · 拉丝精钢', '中框是整只腕表的承载结构，固定表镜、机芯、表冠与表耳。内圈设置机芯定位环，外部保留细密拉丝与倒角。', [0, 0, 0], [0, 0, 0], 0, { label: true }),
  P('case-back', 'exterior', '旋入式底盖', 'SCREW-DOWN CASEBACK', '精钢 · 6 颗螺丝', '底盖保护机芯背部，内侧设有密封圈与机芯固定环。模型底盖带有可读的机芯铭文。', [0, -4.45, 0], [0, -13, 0], 1, { label: true }),
  P('case-back-gasket', 'exterior', '底盖密封圈', 'CASEBACK GASKET', '氟橡胶 · 环形', '弹性密封圈压缩在底盖与中框之间，形成防水边界。拆解时与底盖分层展示。', [0, -3.83, 0], [0, -10, 0], 1),
  P('bezel', 'exterior', '抛光表圈', 'POLISHED BEZEL', '精钢 · 环形倒角', '表圈压紧表镜与表镜密封圈，外缘采用高光倒角，与中框的拉丝表面形成对比。', [0, 4.28, 0], [0, 18, 0], 1),
  P('sapphire', 'exterior', '蓝宝石表镜', 'SAPPHIRE CRYSTAL', '双面防反射 · Ø35.8 mm', '透明蓝宝石晶体保护表盘。模型使用低粗糙度物理材质与轻量反射，展示时保持内部结构可见。', [0, 4.93, 0], [0, 24, 0], 0, { label: true }),
  P('crystal-gasket', 'exterior', '表镜密封圈', 'CRYSTAL GASKET', '黑色弹性体', '表镜下方的环形密封件，压紧后阻止水分进入表壳。', [0, 4.46, 0], [0, 21, 0], 1),
  P('crown', 'exterior', '上链表冠', 'WINDING CROWN', '精钢 · 滚花 · 3 档位', '表冠用于手动上链和调整日历/时间。滚花由 36 个独立齿组成，外侧刻有品牌符号。', [21.25, 0, 0], [11, 1, 0], 1, { label: true }),
  P('crown-tube', 'exterior', '表冠管', 'CROWN TUBE', '精钢 · 密封管', '表冠管贯穿中框，支撑柄轴并提供密封界面。', [18.3, 0, 0], [6, 0, 0], 2),
  P('stem', 'exterior', '柄轴', 'SETTING STEM', '钢 · 上链 / 拨档', '柄轴把表冠的旋转传入上链小齿轮，拉出时驱动钥匙机构切换日历与时间。', [14.8, 0, 0], [7, 0, 0], 2),
  P('lug-fl', 'exterior', '左上表耳', 'LUG · FRONT LEFT', '精钢 · 倒角', '表耳连接表壳与表链，并固定弹簧杆。', [-15.2, -0.25, -20.3], [-2, -1, -5], 2),
  P('lug-fr', 'exterior', '右上表耳', 'LUG · FRONT RIGHT', '精钢 · 倒角', '表耳连接表壳与表链，并固定弹簧杆。', [15.2, -0.25, -20.3], [2, -1, -5], 2),
  P('lug-bl', 'exterior', '左下表耳', 'LUG · BACK LEFT', '精钢 · 倒角', '表耳连接表壳与表链，并固定弹簧杆。', [-15.2, -0.25, 20.3], [-2, -1, 5], 2),
  P('lug-br', 'exterior', '右下表耳', 'LUG · BACK RIGHT', '精钢 · 倒角', '表耳连接表壳与表链，并固定弹簧杆。', [15.2, -0.25, 20.3], [2, -1, 5], 2),
  P('spring-bar-front', 'exterior', '前段弹簧杆', 'SPRING BAR · FRONT', '钢 · 双肩', '弹簧杆横向固定在 12 点方向表耳之间，连接第一节表链。', [0, -1.2, -24], [0, -3, -7], 3),
  P('spring-bar-back', 'exterior', '后段弹簧杆', 'SPRING BAR · BACK', '钢 · 双肩', '弹簧杆横向固定在 6 点方向表耳之间，连接第一节表链。', [0, -1.2, 24], [0, -3, 7], 3),
  P('bracelet-front', 'exterior', '精钢表链 · 12 点侧', 'BRACELET · 12 O’CLOCK', '8 节三排链 · 折叠扣', '三排精钢表链由拉丝中节、抛光外节与独立针销组成，向 12 点方向自然下垂。', [0, -3.0, 27], [0, -4, 10], 2),
  P('bracelet-back', 'exterior', '精钢表链 · 6 点侧', 'BRACELET · 6 O’CLOCK', '8 节三排链 · 折叠扣', '三排精钢表链向 6 点方向展开，末端包含折叠表扣与品牌铭牌。', [0, -3.0, -27], [0, -4, -10], 2),

  P('dial-plate', 'dial', '放射纹表盘', 'SUNRAY DIAL', 'Ø34.6 mm · 深蓝', '表盘采用放射纹细线、立体金属字标和 3 点位日历窗。纹理由 Canvas 程序化绘制，无外部贴图。', [0, 3.12, 0], [0, 12, 0], 1, { label: true }),
  P('chapter-ring', 'dial', '分钟刻度环', 'CHAPTER RING', '金属 · 60 刻度', '章节环承载 60 分钟刻度，与表盘印刷刻度共同形成清晰的时间读取界面。', [0, 3.25, 0], [0, 13, 0], 1),
  P('hour-markers', 'dial', '立体时标', 'APPLIED HOUR MARKERS', '12 枚 · 夜光镶嵌', '12 枚金属时标独立建模，12 点采用双时标，其余时标嵌入夜光材料。', [0, 3.39, 0], [0, 14, 0], 1),
  P('minute-track', 'dial', '分钟轨道', 'MINUTE TRACK', '60 个独立刻度', '60 个细小刻度构成分钟轨道；模型保留真实几何而非贴图。', [0, 3.34, 0], [0, 14, 0], 2),
  P('hour-hand', 'dial', '时针', 'HOUR HAND', '剑形 · 夜光', '时针以中心轮输出驱动，演示从 10:10:35 开始走时。', [0, 3.72, 0], [0, 16, 0], 0),
  P('minute-hand', 'dial', '分针', 'MINUTE HAND', '剑形 · 夜光', '分针由分轮驱动，长度为表盘半径的 72%。', [0, 3.99, 0], [0, 18, 0], 0),
  P('second-hand', 'dial', '独立秒针', 'SMALL SECONDS HAND', '中央秒针 · 青色针尖', '中央秒针与四轮同轴，以每分钟一圈的速度连续旋转。', [0, 4.2, 0], [0, 20, 0], 0),
  P('date-disc', 'dial', '日历盘', 'DATE DISC', '31 日期 · 白底黑字', '日历盘位于表盘下方，通过日历窗显示日期。日期数字由程序化纹理生成。', [0, 2.86, 0], [0, 9, 0], 2),
  P('date-window', 'dial', '日历窗', 'DATE WINDOW', '3 点位 · 金属边框', '表盘在 3 点位开窗，金色边框包围当前日期“25”。', [8.15, 3.29, 0], [4, 13, 0], 1),

  P('barrel', 'winding', '发条盒', 'MAINSPRING BARREL', '64 齿 · 黄铜', '发条盒储存主条释放的能量，外圈齿轮把扭矩传给中心轮。', at('barrel', -0.05), [-3, 2, -1], 2, { label: true }),
  P('barrel-lid', 'winding', '发条盒盖', 'BARREL LID', '黄铜 · 圆形盖板', '发条盒盖封闭主条并保持润滑，拆开后可观察内部螺旋主条。', at('barrel', 0.48), [-3, 5, -1], 2),
  P('mainspring', 'winding', '主发条', 'MAINSPRING', '合金弹簧钢 · 6.5 圈', '主发条以螺旋薄带储存弹性势能，是机芯的动力源。演示模型使用螺旋管线表达其形态。', at('barrel', 0.2), [-3, 4, -1], 3),
  P('ratchet-wheel', 'winding', '棘轮', 'RATCHET WHEEL', '钢 · 单向棘齿', '棘轮在上链时旋转并收紧发条，释放动力时由棘爪锁止。', [0, 1.62, 0], [0, 6, 0], 2),
  P('crown-wheel', 'winding', '上链轮', 'CROWN WHEEL', '钢 · 斜齿', '上链轮把表冠或自动上链系统的旋转传递至棘轮。', [1.8, 1.28, 0], [2, 5, 0], 2),
  P('winding-pinion', 'winding', '上链小齿轮', 'WINDING PINION', '钢 · 滑动齿轮', '上链小齿轮与柄轴联动，拉出表冠时切换到拨档状态。', [13.3, 0.08, 0], [7, 2, 0], 3),
  P('yoke', 'winding', '摇杆', 'SETTING YOKE', '钢 · 叉形', '摇杆在拉出表冠时移动，建立拨档与上链之间的机械联锁。', [11.7, 0.52, -1.5], [6, 3, -2], 3),
  P('setting-lever', 'winding', '拨档杆', 'SETTING LEVER', '钢 · 弹性片', '拨档杆把柄轴的轴向位移转换为摇杆与日历机构的动作。', [10.2, 0.45, 1.6], [6, 3, 2], 3),

  P('center-wheel', 'gear', '中心轮', 'CENTER WHEEL', '80 T · 1 r/h', '中心轮每小时旋转一圈，是连接走时轮系与分针的关键齿轮。', at('center', -0.38), [0, 2, 0], 2, { label: true }),
  P('third-wheel', 'gear', '三轮', 'THIRD WHEEL', '75 T · 8 r/h', '三轮由中心轮驱动，提高转速并继续把动力传给四轮。', at('third', -0.08), [2, 3, 0], 2),
  P('fourth-wheel', 'gear', '四轮 / 秒轮', 'FOURTH WHEEL', '80 T · 60 r/h', '四轮每分钟旋转一圈，与中央秒针同轴，是秒针的直接动力来源。', at('fourth', 0.12), [4, 4, 2], 2),
  P('escape-wheel', 'gear', '擒纵轮', 'ESCAPE WHEEL', '15 T · 960 r/h', '擒纵轮被叉瓦交替锁止，每次释放半齿，向摆轮提供能量脉冲。', at('escape', 0.28), [5, 5, 3], 2, { label: true }),
  P('pallet-fork', 'gear', '叉瓦式擒纵叉', 'PALLET FORK', '双叉瓦 · 8 Hz 切换', '擒纵叉在两个位置间往复，使擒纵轮逐齿释放并给摆轮补充能量。', at('pallet', 0.55), [5, 6, 4], 2),
  P('gear-arbors', 'gear', '轮系轴榫', 'GEAR TRAIN ARBORS', '钢 · 多级枢轴', '细长轴榫支撑各齿轮，并在红宝石轴承中低摩擦旋转。', [0, 0, 0], [0, 1, 0], 3),

  P('balance-wheel', 'regulation', '摆轮', 'BALANCE WHEEL', '4 Hz · ±260°', '摆轮与游丝形成调速谐振系统。模型以 4 Hz 往复旋转，边缘配重螺丝可直观看到。', at('balance', 0.12), [4, 5, -5], 1, { label: true }),
  P('hairspring', 'regulation', '游丝', 'HAIRSPRING', '蓝钢 · 6.5 圈', '游丝提供回复力，与摆轮共同决定振荡周期。演示中游丝随摆轮呼吸式收放。', at('balance', 0.52), [4, 7, -5], 1),
  P('balance-staff', 'regulation', '摆轴', 'BALANCE STAFF', '钢 · 双端轴榫', '摆轴贯穿摆轮中心，两端由宝石轴承支撑。', at('balance', 0.15), [4, 3, -5], 2),
  P('impulse-jewel', 'regulation', '冲击宝石', 'IMPULSE JEWEL', '红宝石 · 滚盘', '冲击宝石位于摆轮滚盘，周期性进入擒纵叉叉口传递脉冲。', at('balance', 0.55), [4, 6, -5], 2),
  P('shock-setting', 'regulation', '避震器', 'SHOCK SETTING', '金色弹簧 · 红宝石帽', '避震器保护摆轴轴榫，金属弹性环在受冲击时限制横向位移。', at('balance', 0.92), [4, 8, -5], 1),

  P('rotor', 'auto', '偏心自动陀', 'OSCILLATING WEIGHT', '半圆配重 · 黄铜外层', '自动陀利用重力与惯性摆动，把腕部运动转换为上链能量。金色配重与镂空臂膀清晰可辨。', [0, 2.38, 0], [0, 12, 0], 1, { label: true }),
  P('rotor-bearing', 'auto', '自动陀轴承', 'ROTOR BEARING', '滚珠轴承 · 中心轴', '中心滚珠轴承支撑自动陀，减少旋转摩擦并保持同心。', [0, 2.94, 0], [0, 9, 0], 1),
  P('reverser-a', 'auto', '换向轮 A', 'REVERSER WHEEL A', '钢 · 双向上链', '换向轮 A 与 B 组成整流机构，使自动陀顺、逆时针摆动都能上链。', [-2.8, 1.73, 2.4], [-3, 7, 2], 2),
  P('reverser-b', 'auto', '换向轮 B', 'REVERSER WHEEL B', '钢 · 双向上链', '第二换向轮与第一轮协作，把双向输入整理为单向上链方向。', [2.8, 1.73, -2.4], [3, 7, -2], 2),

  P('mainplate', 'structure', '主夹板', 'MAINPLATE', 'Ø25.6 mm · 鱼鳞纹', '主夹板是机芯的基础骨架，定位轮系轴榫、宝石轴承和自动上链机构。', [0, -1.88, 0], [0, -4, 0], 2, { label: true }),
  P('train-bridge', 'structure', '轮系夹板', 'TRAIN WHEEL BRIDGE', '日内瓦纹 · 3 螺丝', '轮系夹板固定中心轮、三轮、四轮和擒纵轮的上轴榫。', [1.0, 0.96, 0.7], [2, 5, 1], 1),
  P('barrel-bridge', 'structure', '发条夹板', 'BARREL BRIDGE', '日内瓦纹 · 3 螺丝', '发条夹板覆盖发条盒和上链轮系，保持润滑并提供稳定的轴榫定位。', [-3.4, 1.1, -0.1], [-3, 6, -1], 1),
  P('balance-cock', 'structure', '摆轮夹板', 'BALANCE COCK', '日内瓦纹 · 避震器', '摆轮夹板固定摆轴上端，并承载避震器和快慢针。', at('balance', 1.2), [4, 7, -5], 1),
  P('jewel-set', 'structure', '红宝石轴承组', 'JEWEL BEARINGS · 25', '合成红宝石 · 25 钻', '25 颗红宝石轴承分布在关键旋转枢轴处，降低摩擦与磨损。模型按功能位置布置。', [0, 0.82, 0], [0, 4, 0], 2),
  P('movement-holder', 'structure', '机芯固定环', 'MOVEMENT HOLDER', '钢 · 4 点定位', '固定环把机芯锁紧在中框内，避免表冠操作时产生相对位移。', [0, -1.1, 0], [0, -2, 0], 2),
];

const screwPositions = [];
for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
  screwPositions.push({ id: `caseback-screw-${i + 1}`, assembly: 'exterior', cn: `底盖蓝钢螺丝 ${i + 1}`, en: `CASEBACK SCREW ${i + 1}`, pos: [Math.cos(a) * 15.2, -5.03, Math.sin(a) * 15.2], explode: [Math.cos(a) * 4, -15, Math.sin(a) * 4], tier: 2, flip: true, radius: 0.5 });
}
for (let i = 0; i < 4; i++) {
  const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
  screwPositions.push({ id: `holder-screw-${i + 1}`, assembly: 'structure', cn: `固定环螺丝 ${i + 1}`, en: `HOLDER SCREW ${i + 1}`, pos: [Math.cos(a) * 11.85, -0.85, Math.sin(a) * 11.85], explode: [Math.cos(a) * 3, -4, Math.sin(a) * 3], tier: 3, radius: 0.4 });
}
const [balanceX, balanceZ] = MOVEMENT_LAYOUT.centers.balance;
const bridgeScrews = [
  ['barrel-screw-1', 'structure', '发条夹板螺丝 1', [-6.4, 1.56, -2.8], [-4, 8, -3]],
  ['barrel-screw-2', 'structure', '发条夹板螺丝 2', [-5.5, 1.56, 3.0], [-4, 8, 3]],
  ['barrel-screw-3', 'structure', '发条夹板螺丝 3', [-1.5, 1.56, -4.5], [-2, 8, -5]],
  ['train-screw-1', 'structure', '轮系夹板螺丝 1', [0.0, 1.45, 4.7], [0, 7, 5]],
  ['train-screw-2', 'structure', '轮系夹板螺丝 2', [5.5, 1.45, -1.7], [5, 7, -2]],
  ['train-screw-3', 'structure', '轮系夹板螺丝 3', [6.1, 1.45, 4.7], [6, 7, 5]],
  ['balance-screw-1', 'structure', '摆轮夹板螺丝 1', [balanceX - 2.6, 1.68, balanceZ - 1.6], [2, 9, -6]],
  ['balance-screw-2', 'structure', '摆轮夹板螺丝 2', [balanceX + 2.4, 1.68, balanceZ - 2.1], [6, 9, -7]],
];
for (const [id, assembly, cn, pos, explode] of bridgeScrews) {
  screwPositions.push({ id, assembly, cn, pos, explode, tier: 1, radius: 0.42 });
}
for (let i = 0; i < 3; i++) {
  const a = (i / 3) * Math.PI * 2 + 0.4;
  screwPositions.push({ id: `rotor-screw-${i + 1}`, assembly: 'auto', cn: `自动陀轴承螺丝 ${i + 1}`, pos: [Math.cos(a) * 1.65, 3.12, Math.sin(a) * 1.65], explode: [Math.cos(a) * 2, 11, Math.sin(a) * 2], tier: 1, radius: 0.34 });
}
for (let i = 0; i < 4; i++) {
  const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
  screwPositions.push({ id: `dial-screw-${i + 1}`, assembly: 'dial', cn: `表盘定位螺丝 ${i + 1}`, pos: [Math.cos(a) * 14.6, 3.44, Math.sin(a) * 14.6], explode: [Math.cos(a) * 3, 14, Math.sin(a) * 3], tier: 2, radius: 0.32 });
}

for (const s of screwPositions) {
  PART_DEFS.push(P(s.id, s.assembly, s.cn, (s.en || s.id.replaceAll('-', ' ')).toUpperCase(), '蓝钢 · 独立建模', '独立建模的精密蓝钢紧固件，包含螺杆、螺钉头和一字槽。可在全拆解状态逐颗选择。', s.pos, s.explode, s.tier, { fastener: true, screw: { radius: s.radius, flip: !!s.flip } }));
}

export const PART_BY_ID = new Map(PART_DEFS.map((part) => [part.id, part]));

export const GUIDE_STEPS = [
  { title: '整表总览', en: 'COMPLETE WATCH', part: null, explode: 0.08, camera: [38, 54, 68], target: [0, 1.8, 0], text: '从完整腕表开始，认识表壳、表冠与三排精钢表链。' },
  { title: '表盘界面', en: 'DIAL & HANDS', part: 'dial-plate', explode: 0.0, camera: [0, 67, 24], target: [0, 3.2, 0], text: '观察放射纹表盘、立体时标、夜光指针和 3 点位日历。' },
  { title: '机芯分层', en: 'MOVEMENT LAYERS', part: 'rotor', explode: 0.72, camera: [26, 40, 38], target: [0, 2.8, 0], text: '表镜、表盘和自动陀依次抬升，露出夹板与轮系。' },
  { title: '动力轮系', en: 'GEAR TRAIN', part: 'center-wheel', explode: 0.82, camera: [12, 28, 26], target: [1.7, 1.6, 0.7], text: '跟随发条盒 → 中心轮 → 三轮 → 四轮 → 擒纵轮。' },
  { title: '调速核心', en: 'REGULATION', part: 'balance-wheel', explode: 0.9, camera: [12, 23, 1], target: [5.6, 2.2, -4.2], text: '4 Hz 摆轮、游丝与叉瓦共同决定走时节拍。' },
  { title: '完整拆解', en: 'FULL EXPLODED VIEW', part: null, explode: 1, camera: [40, 50, 62], target: [0, 4.5, 0], text: '所有装配层展开，点击任意零件查看结构、参数与装配关系。' },
];

export const LABEL_IDS = ['case-middle', 'sapphire', 'crown', 'dial-plate', 'rotor', 'barrel', 'center-wheel', 'balance-wheel', 'escape-wheel', 'case-back'];
