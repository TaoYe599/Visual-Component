export const ZONES = [
  {
    id: "tankfarm",
    label: "原油罐区",
    en: "Crude & Product Tank Farm",
    color: "#B98243",
    description: "承担原油接收、切水均质、产品调和与成品储存，是炼化物流的起点和终点。"
  },
  {
    id: "primary",
    label: "一次加工",
    en: "Primary Processing",
    color: "#2F80ED",
    description: "通过脱盐、常压与减压蒸馏，将原油按沸点分割为石脑油、馏分油和渣油。"
  },
  {
    id: "conversion",
    label: "二次加工",
    en: "Conversion & Treating",
    color: "#E88735",
    description: "利用催化裂化、加氢、重整与烷基化提高轻质油收率，并完成脱硫和产品提质。"
  },
  {
    id: "petrochem",
    label: "石油化工",
    en: "Petrochemicals",
    color: "#8B5CF6",
    description: "以石脑油裂解、烯烃分离和芳烃抽提为基础，生产乙烯、丙烯及聚合物。"
  },
  {
    id: "utilities",
    label: "公用工程",
    en: "Utilities & Flare",
    color: "#2BAE66",
    description: "集中供应蒸汽、电力、循环冷却水、氮气与仪表风，并安全收集非正常工况气体。"
  }
];

export const UNITS = [
  {
    id: "CRUDE-001",
    name: "原油接收与罐区",
    en: "Crude Oil Receiving & Storage",
    zone: "tankfarm",
    type: "罐区",
    description: "按油种接收、切水、均质和储存原油，为脱盐装置提供流量与品质稳定的原料。",
    status: "稳态运行",
    metrics: [
      { label: "原油罐区周转天数", value: "15–30", unit: "d（教学范围）" },
      { label: "原油接收方式", value: "2–3", unit: "种（教学配置）" },
      { label: "单罐公称容积", value: "5–20", unit: "万m³（教学范围）" }
    ],
    inputs: ["海运或管道来料", "不同密度与含硫量原油", "压舱水及机械杂质"],
    outputs: ["均质原油", "罐区排污水", "切水与机械杂质"],
    process: [
      "按油种与批次卸油，防止不同原油无序混装。",
      "切水、除杂并检测密度、含水率和硫含量。",
      "按配方转入均质罐，稳定原油 API 度与硫含量。",
      "经外输泵和流量计连续送往电脱盐装置。"
    ],
    parts: [
      { name: "原油储罐", kind: "shell", description: "提供原料缓冲与分品种储存空间。" },
      { name: "浮顶与密封", kind: "structure", description: "减少原油蒸发损耗并降低火灾风险。" },
      { name: "切水罐", kind: "equipment", description: "利用密度差分离游离水和沉积杂质。" },
      { name: "外输泵与流量计", kind: "piping", description: "建立稳定输送并计量原油外输量。" },
      { name: "泡沫消防系统", kind: "utilities", description: "为储罐区提供火灾防护能力。" }
    ],
    tags: ["原油", "储运", "均质", "罐区"]
  },
  {
    id: "DESALT-101",
    name: "原油电脱盐",
    en: "Crude Oil Electrostatic Desalting",
    zone: "primary",
    type: "电化学分离",
    description: "通过注水、破乳与电场聚并脱除原油中的盐类和悬浮水，保护蒸馏及催化剂系统。",
    status: "稳态运行",
    metrics: [
      { label: "脱盐混合温度", value: "110–150", unit: "°C（教学范围）" },
      { label: "注水体积比例", value: "3–8", unit: "vol%（教学范围）" },
      { label: "原油脱盐率", value: "90–99", unit: "%（教学范围）" }
    ],
    inputs: ["含水原油", "脱盐淡水", "破乳剂"],
    outputs: ["脱盐原油", "含盐污水"],
    process: [
      "将淡水与破乳剂均匀混入原油。",
      "换热至适宜温度，降低油水界面张力。",
      "施加电场使微水滴聚并成可分离的大水滴。",
      "按油水界面排出污水，并将脱盐原油送往下游。"
    ],
    parts: [
      { name: "电脱盐罐", kind: "shell", description: "在压力容器内完成油水聚并与分离。" },
      { name: "混合阀", kind: "equipment", description: "使注水、破乳剂与原油充分接触。" },
      { name: "高压电极", kind: "internals", description: "建立电场并促进水滴聚并。" },
      { name: "油水界面控制器", kind: "equipment", description: "根据界面高度调节排水阀门。" },
      { name: "污水处理接口", kind: "utilities", description: "接收含盐污水并送往水处理系统。" }
    ],
    tags: ["脱盐", "电场", "破乳", "预处理"]
  },
  {
    id: "CDU-201",
    name: "常压蒸馏",
    en: "Atmospheric Distillation Unit",
    zone: "primary",
    type: "分馏",
    description: "利用沸点差在常压下将脱盐原油分离为轻质油气、石脑油、煤油、柴油和常压渣油。",
    status: "稳态运行",
    metrics: [
      { label: "加热炉出口温度", value: "370–400", unit: "°C（教学范围）" },
      { label: "分馏塔操作压力", value: "0.1–0.3", unit: "MPa(G)（教学范围）" },
      { label: "柴油馏分切料温度", value: "200–320", unit: "°C（教学切料范围）" }
    ],
    inputs: ["脱盐原油", "汽提与稀释蒸汽"],
    outputs: ["石脑油与干气", "煤油馏分", "轻质与重质柴油", "常压渣油"],
    process: [
      "原油与热物流换热回收热量。",
      "加热炉使原油部分汽化后进入分馏塔。",
      "塔内多次冷凝与汽化，按沸点分离各馏分。",
      "侧线汽提、冷却稳定，塔底渣油送减压蒸馏。"
    ],
    parts: [
      { name: "原油加热炉", kind: "shell", description: "提供原油升温与部分汽化所需热量。" },
      { name: "常压分馏塔", kind: "shell", description: "完成汽液逆流接触与馏分切割。" },
      { name: "塔盘或填料", kind: "internals", description: "增加气液传质面积并改善分馏效率。" },
      { name: "侧线汽提塔", kind: "equipment", description: "用蒸汽脱除侧线馏分中的轻组分。" },
      { name: "塔顶冷凝系统", kind: "piping", description: "冷凝并提供塔顶回流以维持操作。" }
    ],
    tags: ["常压", "分馏", "石脑油", "柴油"]
  },
  {
    id: "VDU-202",
    name: "减压蒸馏",
    en: "Vacuum Distillation Unit",
    zone: "primary",
    type: "真空分馏",
    description: "在深真空条件下蒸馏常压渣油，避免高温裂化并获得蜡油和减压渣油。",
    status: "稳态运行",
    metrics: [
      { label: "减压炉出口温度", value: "390–455", unit: "°C（教学范围）" },
      { label: "塔底绝对压力", value: "1–4", unit: "kPa(A)（教学范围）" },
      { label: "重质蜡油切料温度", value: "350–420", unit: "°C（教学切料范围）" }
    ],
    inputs: ["常压渣油", "汽提蒸汽", "冷却与真空系统介质"],
    outputs: ["减压蜡油", "重质减压瓦斯油", "减压渣油", "不凝气体"],
    process: [
      "常压渣油经换热后进入减压加热炉。",
      "在低绝压下使重馏分汽化并抑制热裂解。",
      "在洗涤段与分馏段回收轻重蜡油。",
      "塔底排出减压渣油，顶部气体接入真空系统。"
    ],
    parts: [
      { name: "减压加热炉", kind: "shell", description: "在较低压力下提供温和汽化条件。" },
      { name: "减压分馏塔", kind: "shell", description: "在深真空环境中完成重油分馏。" },
      { name: "蒸汽喷射器", kind: "equipment", description: "建立并维持塔内低压环境。" },
      { name: "洗涤填料段", kind: "internals", description: "减少雾沫夹带并改善重油分离。" },
      { name: "循环回流系统", kind: "piping", description: "移出热量并优化塔内温度分布。" }
    ],
    tags: ["减压", "渣油", "蜡油", "真空"]
  },
  {
    id: "FCC-301",
    name: "催化裂化",
    en: "Fluid Catalytic Cracking Unit",
    zone: "conversion",
    type: "催化转化",
    description: "以沸石催化剂将重质馏分转化为汽油、液化气和轻循环油，并循环再生催化剂。",
    status: "稳态运行",
    metrics: [
      { label: "提升管出口温度", value: "500–540", unit: "°C（教学范围）" },
      { label: "再生器密相温度", value: "650–760", unit: "°C（教学范围）" },
      { label: "原料转化率", value: "65–85", unit: "%（教学范围）" }
    ],
    inputs: ["减压瓦斯油", "常压渣油", "循环催化剂"],
    outputs: ["催化裂化汽油", "液化气与烯烃", "轻循环油", "干气"],
    process: [
      "原料雾化后与高温再生催化剂接触。",
      "在提升管内发生裂化、异构化与芳构化。",
      "失活催化剂经汽提后送再生器烧焦。",
      "油气经分馏与气体回收得到汽油、LPG 等产品。"
    ],
    parts: [
      { name: "提升管反应器", kind: "shell", description: "提供短停留时间的催化裂化空间。" },
      { name: "催化剂再生器", kind: "shell", description: "烧除焦炭并恢复催化剂活性。" },
      { name: "主分馏塔", kind: "shell", description: "按沸点分离裂化油气与循环油。" },
      { name: "催化剂循环管线", kind: "piping", description: "连接反应器与再生器并输送催化剂。" },
      { name: "沸石催化剂", kind: "catalyst", description: "提供裂化与择形催化活性。" },
      { name: "主风机组", kind: "equipment", description: "为再生器提供燃烧空气。" }
    ],
    tags: ["催化裂化", "提升管", "再生器", "汽油"]
  },
  {
    id: "LPG-602",
    name: "轻烃回收与异构化",
    en: "Light Ends Recovery & Isomerization",
    zone: "conversion",
    type: "精馏与异构化",
    description: "回收催化裂化液化气中的 C3/C4 组分，并将正丁烷异构为烷基化所需的异丁烷。",
    status: "稳态运行",
    metrics: [
      { label: "脱丙烷塔塔顶压力", value: "1.5–2.2", unit: "MPa(G)（教学范围）" },
      { label: "丁烷异构化温度", value: "120–180", unit: "°C（教学范围）" },
      { label: "异丁烷回收率", value: "90–98", unit: "%（教学范围）" }
    ],
    inputs: ["FCC 液化气", "正丁烷补充料", "装置循环轻烃"],
    outputs: ["C3/C4 混合烯烃", "异丁烷", "外卖液化气"],
    process: [
      "液化气经稳定和精馏切割为 C3 与 C4 馏分。",
      "C4 烯烃与饱和丁烷分离，烯烃送往烷基化。",
      "正丁烷在低温异构催化剂上转化为异丁烷。",
      "异丁烷循环回烷基化，剩余丙烷和丁烷作为 LPG 产品。"
    ],
    parts: [
      { name: "液化气稳定塔", kind: "shell", description: "脱除轻质气体并稳定液化气组成。" },
      { name: "脱丙烷与脱丁烷塔", kind: "shell", description: "按沸点分离丙烷和丁烷馏分。" },
      { name: "丁烷异构化反应器", kind: "catalyst", description: "将正丁烷转化为支链异丁烷。" },
      { name: "循环压缩与回流系统", kind: "piping", description: "维持精馏回流和异构化循环。" },
      { name: "液化气罐区接口", kind: "utilities", description: "连接压力储罐和外运装车系统。" }
    ],
    tags: ["轻烃", "异丁烷", "异构化", "液化气"]
  },
  {
    id: "H2-502",
    name: "制氢与氢气提纯",
    en: "Hydrogen Production & Purification",
    zone: "conversion",
    type: "蒸汽转化与 PSA",
    description: "通过天然气蒸汽转化、变换和变压吸附生产氢气，补充加氢、重整与乙炔加氢的净氢消耗。",
    status: "稳态运行",
    metrics: [
      { label: "转化炉出口温度", value: "780–900", unit: "°C（教学范围）" },
      { label: "变压吸附氢气纯度", value: "99.9–99.999", unit: "vol%（教学范围）" },
      { label: "氢气回收率", value: "75–90", unit: "%（教学范围）" }
    ],
    inputs: ["天然气", "工艺蒸汽", "工艺空气", "锅炉给水"],
    outputs: ["净化氢气", "PSA 解吸气", "变换二氧化碳"],
    process: [
      "脱硫天然气与蒸汽在转化炉中生成合成气。",
      "高温变换将一氧化碳转化为二氧化碳并释放氢气。",
      "变压吸附分离氢气与二氧化碳等杂质。",
      "氢气压缩后进入全厂氢气管网，解吸气回收作燃料。"
    ],
    parts: [
      { name: "脱硫与转化炉", kind: "shell", description: "净化原料并通过吸热转化生成合成气。" },
      { name: "转化催化剂管", kind: "catalyst", description: "促进甲烷蒸汽转化和抗积碳反应。" },
      { name: "高温变换反应器", kind: "equipment", description: "将 CO 转化为 CO₂ 并增加氢气产量。" },
      { name: "变压吸附塔组", kind: "equipment", description: "周期切换吸附与再生，获得高纯氢气。" },
      { name: "氢气压缩机与管网", kind: "piping", description: "增压并向加氢和烯烃系统分配氢气。" }
    ],
    tags: ["制氢", "PSA", "天然气", "氢气管网"]
  },
  {
    id: "HDT-401",
    name: "加氢精制",
    en: "Hydrotreating Unit",
    zone: "conversion",
    type: "固定床加氢",
    description: "在氢气与催化剂作用下脱除馏分油中的硫、氮和烯烃，提高产品色泽与稳定性。",
    status: "稳态运行",
    metrics: [
      { label: "反应器入口温度", value: "280–380", unit: "°C（教学范围）" },
      { label: "氢气分压", value: "3–10", unit: "MPa（教学范围）" },
      { label: "氢油体积比", value: "50–300", unit: "Nm³/m³（教学范围）" }
    ],
    inputs: ["含硫石脑油或柴油", "氢气"],
    outputs: ["精制石脑油与柴油", "富硫化氢酸性气", "轻质烃气体"],
    process: [
      "原料与氢气混合，经换热和加热进入反应器。",
      "在固定床催化剂上完成加氢脱硫、脱氮与烯烃饱和。",
      "高压分离器分出循环氢与液态产品。",
      "产品汽提稳定，酸性气送往硫回收装置。"
    ],
    parts: [
      { name: "进料加热炉", kind: "shell", description: "将原料与氢气加热至反应所需温度。" },
      { name: "保护床", kind: "internals", description: "截留杂质并保护主催化剂。" },
      { name: "加氢反应器", kind: "shell", description: "提供高压下的固定床加氢反应空间。" },
      { name: "高压分离器", kind: "equipment", description: "分离氢气、液态产品和酸性气。" },
      { name: "循环氢压缩机", kind: "equipment", description: "将未反应氢气增压后循环使用。" },
      { name: "产品汽提塔", kind: "shell", description: "脱除轻组分并稳定精制产品。" }
    ],
    tags: ["加氢", "脱硫", "清洁燃料", "固定床"]
  },
  {
    id: "HCU-402",
    name: "加氢裂化",
    en: "Hydrocracking Unit",
    zone: "conversion",
    type: "催化加氢裂化",
    description: "在高氢压和双功能催化剂作用下将重质油转化为石脑油与优质柴油，同时深度脱硫。",
    status: "稳态运行",
    metrics: [
      { label: "反应器入口温度", value: "300–400", unit: "°C（教学范围）" },
      { label: "氢气分压", value: "8–15", unit: "MPa（教学范围）" },
      { label: "原料转化率", value: "70–95", unit: "%（教学范围）" }
    ],
    inputs: ["减压瓦斯油", "催化裂化循环油", "氢气"],
    outputs: ["加氢裂化石脑油", "优质柴油", "未转化油", "轻质气体"],
    process: [
      "原料与氢气混合并预热至反应温度。",
      "金属与酸性位点协同完成加氢和分子裂化。",
      "高压分离并循环利用未反应氢气。",
      "通过分馏与汽提获得石脑油、柴油和未转化油。"
    ],
    parts: [
      { name: "进出料换热器", kind: "shell", description: "回收反应产物热量并预热进料。" },
      { name: "加氢裂化反应器", kind: "shell", description: "容纳高氢压下的多床层催化反应。" },
      { name: "催化剂床层", kind: "catalyst", description: "提供加氢、裂化与择形功能。" },
      { name: "高压分离器", kind: "equipment", description: "实现氢气、油相与轻气体的分离。" },
      { name: "循环氢压缩机", kind: "equipment", description: "维持系统氢分压和循环流量。" },
      { name: "产品分馏塔", kind: "shell", description: "切割石脑油、柴油与未转化重油。" }
    ],
    tags: ["加氢裂化", "重油转化", "氢气", "柴油"]
  },
  {
    id: "REFORM-501",
    name: "催化重整",
    en: "Catalytic Reforming Unit",
    zone: "conversion",
    type: "催化重整",
    description: "将低辛烷值重石脑油转化为高辛烷值重整油，并副产芳烃和氢气。",
    status: "稳态运行",
    metrics: [
      { label: "反应器入口温度", value: "480–530", unit: "°C（教学范围）" },
      { label: "反应压力", value: "0.8–3.0", unit: "MPa(G)（教学范围）" },
      { label: "重整油研究法辛烷值", value: "95–108", unit: "RON（教学范围）" }
    ],
    inputs: ["重质石脑油", "氢气"],
    outputs: ["高辛烷值重整油", "副产氢气", "轻质气体"],
    process: [
      "石脑油与循环氢混合并加热至重整温度。",
      "在铂基催化剂上发生脱氢、环化与异构化。",
      "反应产物冷却并分离副产氢气。",
      "重整油经稳定与分馏得到高辛烷值调和组分。"
    ],
    parts: [
      { name: "进料加热炉", kind: "shell", description: "为重整反应提供并维持热量。" },
      { name: "固定床反应器", kind: "shell", description: "提供连续的催化重整反应空间。" },
      { name: "铂基重整催化剂", kind: "catalyst", description: "促进脱氢、环化和异构化反应。" },
      { name: "氢气分离器", kind: "equipment", description: "分离并回收副产氢气。" },
      { name: "重整油稳定塔", kind: "shell", description: "脱除轻组分并稳定重整油。" },
      { name: "循环氢压缩机", kind: "equipment", description: "维持反应所需循环氢流量。" }
    ],
    tags: ["重整", "辛烷值", "芳烃", "制氢"]
  },
  {
    id: "ALK-601",
    name: "烷基化",
    en: "Alkylation Unit",
    zone: "conversion",
    type: "酸催化烷基化",
    description: "使异丁烷与 C3/C4 烯烃在强酸催化下反应，生产高辛烷值、低蒸气压的烷基化油。",
    status: "稳态运行",
    metrics: [
      { label: "硫酸法反应温度", value: "0–15", unit: "°C（教学范围）" },
      { label: "异丁烷与烯烃摩尔比", value: "5–15", unit: "mol/mol（教学范围）" },
      { label: "烷基化油研究法辛烷值", value: "93–98", unit: "RON（教学范围）" }
    ],
    inputs: ["异丁烷", "C3/C4混合烯烃", "硫酸或氢氟酸催化剂"],
    outputs: ["烷基化油", "轻质气体", "外运再生的废硫酸"],
    process: [
      "异丁烷与 C3/C4 烯烃在强酸催化下生成烷基化油。",
      "控制乳化、酸浓度与反应温度，维持酸烃分离。",
      "产物经碱洗、水洗和稳定处理。",
      "分馏回收轻组分，废酸作为界外服务送酸再生装置。"
    ],
    parts: [
      { name: "烷基化反应器", kind: "shell", description: "提供酸、烯烃与异丁烷的反应空间。" },
      { name: "酸循环泵", kind: "equipment", description: "维持催化剂循环与传质。" },
      { name: "酸烃分离器", kind: "internals", description: "促进乳化液破乳并分离酸相。" },
      { name: "碱洗水洗塔", kind: "shell", description: "中和残余酸并减少产物带酸。" },
      { name: "稳定分馏塔", kind: "shell", description: "脱除轻组分并回收异丁烷。" },
      { name: "酸储罐", kind: "utilities", description: "储存催化剂并连接界外酸再生与补充服务。" }
    ],
    tags: ["烷基化", "辛烷值", "异丁烷", "酸催化"]
  },
  {
    id: "SRU-701",
    name: "硫回收",
    en: "Sulfur Recovery Unit",
    zone: "conversion",
    type: "克劳斯硫回收",
    description: "将炼厂酸性气中的硫化氢转化为元素硫，并通过尾气处理降低二氧化硫排放。",
    status: "稳态运行",
    metrics: [
      { label: "含尾气处理的硫回收率", value: "95–99.9", unit: "%（教学范围）" },
      { label: "酸性气硫化氢含量", value: "30–90", unit: "vol%（教学范围）" },
      { label: "处理后尾气硫化氢含量", value: "50–500", unit: "ppm（教学范围）" }
    ],
    inputs: ["富硫化氢酸性气", "燃烧空气", "补充燃料气"],
    outputs: ["元素硫", "处理后的尾气", "回收蒸汽"],
    process: [
      "酸气与空气、燃料气按比例进入反应炉。",
      "部分硫化氢燃烧生成二氧化硫，并与剩余硫化氢反应。",
      "催化转化段继续生成硫并冷凝回收。",
      "尾气经加氢、吸收等处理后焚烧或回用。"
    ],
    parts: [
      { name: "克劳斯反应炉", kind: "shell", description: "完成酸性气部分燃烧与初步硫转化。" },
      { name: "催化转化器", kind: "catalyst", description: "促进硫化氢与二氧化硫生成单质硫。" },
      { name: "硫冷凝器", kind: "equipment", description: "冷却气流并回收副产蒸汽。" },
      { name: "尾气处理装置", kind: "equipment", description: "进一步脱除尾气中的含硫组分。" },
      { name: "液硫储罐", kind: "shell", description: "储存并外运液态元素硫。" },
      { name: "尾气焚烧炉", kind: "structure", description: "处理残余含硫气体并降低排放。" }
    ],
    tags: ["硫回收", "克劳斯", "酸性气", "环保"]
  },
  {
    id: "CRACK-801",
    name: "蒸汽裂解炉",
    en: "Steam Cracking Furnace",
    zone: "petrochem",
    type: "高温裂解",
    description: "以高温、短停留和蒸汽稀释将石脑油等原料裂解为乙烯、丙烯及裂解汽油。",
    status: "稳态运行",
    metrics: [
      { label: "裂解温度", value: "750–900", unit: "°C（教学范围）" },
      { label: "气相停留时间", value: "0.1–0.5", unit: "s（教学范围）" },
      { label: "蒸汽与原料质量比", value: "0.3–0.8", unit: "kg/kg（教学范围）" }
    ],
    inputs: ["石脑油", "稀释蒸汽"],
    outputs: ["裂解气", "裂解汽油", "裂解燃料油"],
    process: [
      "石脑油与稀释蒸汽混合后进入辐射段炉管。",
      "在高温和极短停留时间内发生自由基裂解。",
      "裂解气经输送管换热器快速急冷。",
      "分离重质副产物，并将裂解气送往急冷压缩单元。"
    ],
    parts: [
      { name: "辐射段炉管", kind: "shell", description: "在高温下提供受控停留时间的反应通道。" },
      { name: "底部燃烧器", kind: "equipment", description: "为裂解炉提供均匀而稳定的热量。" },
      { name: "输送管换热器", kind: "equipment", description: "快速终止二次反应并回收高位热量。" },
      { name: "蒸汽过热段", kind: "utilities", description: "提供高过热度的稀释蒸汽。" },
      { name: "引风机与烟道", kind: "structure", description: "排出燃烧烟气并维持炉膛负压。" },
      { name: "裂解气急冷接口", kind: "piping", description: "将高温裂解气安全送往急冷系统。" }
    ],
    tags: ["蒸汽裂解", "乙烯", "短停留", "石脑油"]
  },
  {
    id: "QUENCH-811",
    name: "急冷与压缩",
    en: "Quench & Cracked Gas Compression",
    zone: "petrochem",
    type: "急冷压缩",
    description: "快速冷却裂解气、回收重质副产物和稀释蒸汽，并将净化后的气体压缩至分离压力。",
    status: "稳态运行",
    metrics: [
      { label: "急冷后物流温度", value: "80–150", unit: "°C（教学范围）" },
      { label: "压缩机出口压力", value: "3.5–4.5", unit: "MPa(G)（教学范围）" },
      { label: "压缩段数", value: "4–6", unit: "段（教学配置）" }
    ],
    inputs: ["高温裂解气", "急冷油或急冷水", "碱洗溶液"],
    outputs: ["压缩裂解气", "裂解汽油", "重质芳烃油", "急冷水"],
    process: [
      "采用间接或直接急冷迅速终止二次反应。",
      "分离重质芳烃油、裂解汽油与稀释蒸汽。",
      "裂解气经多段压缩和级间冷却升压。",
      "碱洗、干燥后送入烯烃分离单元。"
    ],
    parts: [
      { name: "急冷塔", kind: "shell", description: "冷却裂解气并分离重质液体。" },
      { name: "裂解气压缩机", kind: "equipment", description: "多段压缩裂解气以满足分离要求。" },
      { name: "级间冷却器", kind: "equipment", description: "移除压缩热并控制段间温度。" },
      { name: "碱洗塔", kind: "shell", description: "脱除裂解气中的酸性杂质。" },
      { name: "干燥器", kind: "internals", description: "降低裂解气含水并防止低温冻堵。" },
      { name: "急冷油循环泵", kind: "piping", description: "维持急冷介质循环和热量回收。" }
    ],
    tags: ["急冷", "压缩", "裂解气", "汽油"]
  },
  {
    id: "SEP-821",
    name: "烯烃分离",
    en: "Olefin Separation Unit",
    zone: "petrochem",
    type: "精馏分离",
    description: "通过前分离、乙炔加氢和多塔精馏，从裂解气中回收聚合级乙烯和丙烯。",
    status: "稳态运行",
    metrics: [
      { label: "乙烯回收率", value: "95–99", unit: "%（教学范围）" },
      { label: "丙烯回收率", value: "95–99", unit: "%（教学范围）" },
      { label: "精馏压力范围", value: "1.5–3.5", unit: "MPa(G)（教学范围）" }
    ],
    inputs: ["干燥净化后的裂解气", "乙炔加氢用氢气", "制冷介质"],
    outputs: ["聚合级乙烯", "聚合级丙烯", "混合C4馏分", "乙烷与丙烷循环料"],
    process: [
      "前分离系统依次脱除甲烷、乙烷和丙烷等组分。",
      "乙炔选择性加氢，避免聚合催化剂中毒。",
      "乙烯精馏塔分离乙烯与乙烷。",
      "丙烯精馏塔分离丙烯与丙烷，并回收 C4 馏分。"
    ],
    parts: [
      { name: "脱甲烷与脱乙烷塔", kind: "shell", description: "按挥发性完成裂解气前分离。" },
      { name: "乙炔加氢反应器", kind: "catalyst", description: "选择性脱除乙烯物流中的乙炔。" },
      { name: "乙烯精馏塔", kind: "shell", description: "生产符合聚合要求的乙烯产品。" },
      { name: "丙烯精馏塔", kind: "shell", description: "分离丙烯与丙烷并获得聚合级丙烯。" },
      { name: "塔器填料", kind: "internals", description: "改善气液接触并降低压降。" },
      { name: "乙烯制冷系统", kind: "utilities", description: "为深冷分离提供冷量。" }
    ],
    tags: ["烯烃分离", "精馏", "乙烯", "丙烯"]
  },
  {
    id: "PE-901",
    name: "聚乙烯",
    en: "Polyethylene Unit",
    zone: "petrochem",
    type: "聚合与造粒",
    description: "以乙烯和少量共聚单体生产不同密度的聚乙烯树脂，经脱气、造粒后包装出厂。",
    status: "稳态运行",
    metrics: [
      { label: "气相法床层温度", value: "70–110", unit: "°C（教学范围）" },
      { label: "气相法反应压力", value: "1–3", unit: "MPa(G)（教学范围）" },
      { label: "乙烯单程转化率", value: "80–95", unit: "%（教学范围）" }
    ],
    inputs: ["聚合级乙烯", "α-烯烃共聚单体", "聚合催化剂", "氢链转移剂"],
    outputs: ["聚乙烯树脂", "未反应乙烯循环气", "装置弛放气"],
    process: [
      "将催化剂与氢气连续加入聚合反应区。",
      "乙烯在流化床或浆液中聚合，共聚单体调节密度。",
      "聚合物脱气、稳定并分离未反应单体。",
      "熔融造粒、干燥、筛分后包装为 PE 产品。"
    ],
    parts: [
      { name: "流化床反应器", kind: "shell", description: "提供气固接触与颗粒聚合空间。" },
      { name: "催化剂加料器", kind: "catalyst", description: "精确控制催化剂加入速率与分布。" },
      { name: "单体循环冷却器", kind: "equipment", description: "移出聚合热并循环回收乙烯。" },
      { name: "聚合物脱气罐", kind: "equipment", description: "脱除树脂中残留单体与挥发物。" },
      { name: "水下切粒机", kind: "equipment", description: "将熔融聚合物切割成均匀颗粒。" },
      { name: "树脂料仓", kind: "structure", description: "缓冲、储存并转运成品树脂。" }
    ],
    tags: ["聚乙烯", "PE", "聚合", "造粒"]
  },
  {
    id: "PP-951",
    name: "聚丙烯",
    en: "Polypropylene Unit",
    zone: "petrochem",
    type: "聚合与造粒",
    description: "以丙烯为主原料进行配位聚合，生产均聚或共聚聚丙烯，并控制分子量与颗粒形态。",
    status: "稳态运行",
    metrics: [
      { label: "聚合反应温度", value: "60–85", unit: "°C（教学范围）" },
      { label: "聚合反应压力", value: "2–4", unit: "MPa(G)（教学范围）" },
      { label: "等规指数", value: "95–99", unit: "%（教学范围）" }
    ],
    inputs: ["聚合级丙烯", "乙烯共聚单体", "齐格勒-纳塔或茂金属催化剂", "氢链转移剂"],
    outputs: ["聚丙烯颗粒", "未反应丙烯循环气", "装置弛放气"],
    process: [
      "催化剂经配制后进入预聚合或聚合反应系统。",
      "丙烯在环管或气相反应器中发生配位聚合。",
      "按产品牌号引入共聚单体并用氢调节分子量。",
      "脱气、稳定、造粒、筛分与包装得到 PP 产品。"
    ],
    parts: [
      { name: "环管反应器", kind: "shell", description: "在高固含下实现连续丙烯聚合。" },
      { name: "气相反应器", kind: "equipment", description: "完成后续均聚或无规共聚反应。" },
      { name: "催化剂配制与加料系统", kind: "catalyst", description: "控制催化活性与产品牌号。" },
      { name: "循环气冷却器", kind: "equipment", description: "移除聚合热并冷凝循环丙烯。" },
      { name: "造粒与筛分机组", kind: "equipment", description: "形成尺寸均匀的 PP 颗粒。" },
      { name: "成品料仓", kind: "structure", description: "储存不同牌号的聚丙烯树脂。" }
    ],
    tags: ["聚丙烯", "PP", "配位聚合", "树脂"]
  },
  {
    id: "ARO-1001",
    name: "芳烃抽提",
    en: "Aromatics Extraction Unit",
    zone: "petrochem",
    type: "液液抽提与精馏",
    description: "利用选择性溶剂从重整油或裂解汽油中回收苯、甲苯和二甲苯等芳烃。",
    status: "稳态运行",
    metrics: [
      { label: "抽提温度", value: "30–60", unit: "°C（教学范围）" },
      { label: "芳烃回收率", value: "90–98", unit: "%（教学范围）" },
      { label: "溶剂与原料体积比", value: "3–6", unit: "m³/m³（教学范围）" }
    ],
    inputs: ["催化重整油", "裂解汽油", "选择性抽提溶剂"],
    outputs: ["混合芳烃", "非芳烃抽余油", "循环溶剂"],
    process: [
      "原料与选择性溶剂逆流接触，芳烃优先进入溶剂相。",
      "经洗涤与澄清减少抽余油夹带。",
      "汽提和精馏从富芳烃溶剂中回收芳烃与溶剂。",
      "芳烃再经分馏得到苯、甲苯和二甲苯产品。"
    ],
    parts: [
      { name: "液液抽提塔", kind: "shell", description: "提供溶剂与原料充分接触的空间。" },
      { name: "洗涤塔", kind: "shell", description: "回收抽余油中夹带的芳烃。" },
      { name: "溶剂汽提塔", kind: "shell", description: "将芳烃从溶剂相中解吸出来。" },
      { name: "芳烃分馏塔", kind: "shell", description: "切割苯、甲苯和二甲苯。" },
      { name: "塔内填料", kind: "internals", description: "强化传质并降低设备压降。" },
      { name: "溶剂储罐", kind: "utilities", description: "储存并补充循环使用的选择性溶剂。" }
    ],
    tags: ["芳烃", "抽提", "苯", "二甲苯"]
  },
  {
    id: "PRODUCT-1101",
    name: "成品油罐区",
    en: "Finished Product Blending & Storage",
    zone: "tankfarm",
    type: "调和与罐区",
    description: "按牌号调和、检验、储存和装运汽油、柴油及航空煤油，防止错混并保持产品质量。",
    status: "稳态运行",
    metrics: [
      { label: "成品罐周转周期", value: "15–45", unit: "d（教学范围）" },
      { label: "单批次调和量", value: "200–5,000", unit: "m³（教学配置）" },
      { label: "质量检验频次", value: "1–2", unit: "次/批（教学配置）" }
    ],
    inputs: ["精制汽油调和组分", "优质柴油调和组分", "航空煤油调和组分", "外卖液化气", "减压渣油", "重质芳烃油"],
    outputs: ["合格汽油", "合格柴油", "合格航空煤油", "外卖液化气", "重质燃料油"],
    process: [
      "按配方将各组分送入专用调和系统或调和罐。",
      "循环混合并在线监测密度与关键质量指标。",
      "抽样化验合格后按牌号隔离储存。",
      "经计量、装车或装船系统出厂，并保持批次可追溯。"
    ],
    parts: [
      { name: "成品油储罐", kind: "shell", description: "按油品牌号提供独立储存空间。" },
      { name: "浮顶与呼吸阀", kind: "structure", description: "控制蒸发损耗与罐内压力。" },
      { name: "调和泵与阀门组", kind: "piping", description: "实现多组分定量调和与输送。" },
      { name: "质量流量计", kind: "equipment", description: "计量调和、输送和出厂油品数量。" },
      { name: "铁路或公路装车鹤管", kind: "piping", description: "完成成品油的密闭装运。" },
      { name: "罐区消防设施", kind: "utilities", description: "提供冷却、泡沫灭火与事故防护。" }
    ],
    tags: ["成品油", "调和", "储运", "质量"]
  },
  {
    id: "CHEM-1002",
    name: "化工品罐区与仓库",
    en: "Petrochemical Storage & Distribution",
    zone: "petrochem",
    type: "罐区与仓储",
    description: "分类储存和发运芳烃、聚乙烯、聚丙烯及硫磺，形成与成品油罐区独立的化工产品物流边界。",
    status: "稳态运行",
    metrics: [
      { label: "树脂袋装线能力", value: "20–80", unit: "t/h（教学配置）" },
      { label: "芳烃储罐周转周期", value: "10–30", unit: "d（教学范围）" },
      { label: "固体硫磺包装能力", value: "10–40", unit: "t/h（教学配置）" }
    ],
    inputs: ["混合芳烃", "聚乙烯与聚丙烯颗粒", "液态元素硫"],
    outputs: ["苯甲苯二甲苯", "PE 与 PP 树脂", "固体或液态硫磺"],
    process: [
      "芳烃按品种进入专用储罐，聚合物进入隔离料仓。",
      "硫磺经冷却、造粒或制片后分类包装。",
      "取样检验并建立产品批次与储位台账。",
      "通过槽车、集装袋或包装线发运化工产品。"
    ],
    parts: [
      { name: "芳烃储罐组", kind: "shell", description: "隔离储存不同芳烃产品并控制蒸发。" },
      { name: "聚合物树脂料仓", kind: "structure", description: "防止树脂吸湿、污染和不同牌号错混。" },
      { name: "硫磺成型与包装线", kind: "equipment", description: "将液硫冷却成型并计量包装。" },
      { name: "化工品装运设施", kind: "piping", description: "连接槽车、集装袋和包装发运工位。" },
      { name: "罐区安全与消防系统", kind: "utilities", description: "提供静电接地、泄漏收集与消防保护。" }
    ],
    tags: ["芳烃", "聚合物", "硫磺", "仓储"]
  },
  {
    id: "UTIL-1201",
    name: "公用工程与火炬",
    en: "Utilities & Flare System",
    zone: "utilities",
    type: "公用工程",
    description: "向各装置提供蒸汽、电力、循环冷却水和工业气体，并通过火炬系统安全处理释放气。",
    status: "稳态运行",
    metrics: [
      { label: "公用蒸汽压力等级", value: "1.0–4.5", unit: "MPa（教学范围）" },
      { label: "火炬气回收利用率", value: "90–99", unit: "%（教学范围）" },
      { label: "循环水浓缩倍数", value: "3–6", unit: "倍（教学范围）" }
    ],
    inputs: ["锅炉给水", "燃料气", "循环冷却回水", "空分与制氮原料空气"],
    outputs: ["各级蒸汽", "电力", "氮气与仪表风", "安全处理后的尾气"],
    process: [
      "动力站燃烧燃料气，产生蒸汽并驱动发电设备。",
      "循环冷却与水处理系统维持装置热量平衡。",
      "空分或制氮系统提供氮气、仪表风和工厂风。",
      "火炬收集非正常工况释放气，优先回收并安全焚烧。"
    ],
    parts: [
      { name: "蒸汽锅炉", kind: "equipment", description: "产生不同压力等级的工艺与动力蒸汽。" },
      { name: "循环冷却塔", kind: "structure", description: "将工艺热量扩散至环境并回收冷却水。" },
      { name: "空压与制氮装置", kind: "equipment", description: "生产仪表风、工厂风和氮气。" },
      { name: "总变电所", kind: "utilities", description: "变换电压并分配全厂电力。" },
      { name: "火炬分液罐", kind: "equipment", description: "分离释放气中的液体并防止液滴带出。" },
      { name: "火炬塔与点火系统", kind: "structure", description: "安全燃烧无法回收的非正常工况气体。" }
    ],
    tags: ["公用工程", "蒸汽", "火炬", "安全"]
  }
];

export const PROCESS_STAGES = [
  {
    id: "crude-receipt",
    label: "原油接收",
    short: "接收与储存",
    description: "海运与管道来料经切水、均质和罐区调度，为常减压装置连续供料。",
    unitIds: ["CRUDE-001"]
  },
  {
    id: "desalting-exchange",
    label: "脱盐与换热",
    short: "脱盐与预热",
    description: "注水破乳和电场聚并脱除盐类，同时通过换热网络回收热量。",
    unitIds: ["DESALT-101"]
  },
  {
    id: "atmospheric-vacuum",
    label: "常减压分馏",
    short: "常减压分馏",
    description: "按沸点切出石脑油、煤油、柴油和蜡油，并将渣油送往下游转化。",
    unitIds: ["CDU-201", "VDU-202"]
  },
  {
    id: "fcc",
    label: "催化裂化",
    short: "催化裂化",
    description: "以循环催化剂将重质油转化为汽油、LPG 和轻循环油。",
    unitIds: ["FCC-301"]
  },
  {
    id: "hydrotreating-reforming",
    label: "加氢与重整",
    short: "加氢与重整",
    description: "通过加氢精制、加氢裂化和催化重整实现脱硫、重油转化与辛烷值提升，并由公用工程与火炬系统提供支撑。",
    unitIds: ["HDT-401", "HCU-402", "REFORM-501", "H2-502", "SRU-701", "UTIL-1201"]
  },
  {
    id: "alkylation-blending",
    label: "烷基化与调合",
    short: "烷基化调合",
    description: "生产高辛烷值烷基化油，并按产品标准完成成品油调和、检验和储存。",
    unitIds: ["LPG-602", "ALK-601", "PRODUCT-1101"]
  },
  {
    id: "steam-cracking",
    label: "蒸汽裂解",
    short: "蒸汽裂解",
    description: "石脑油经高温短停留裂解、急冷和压缩，形成富含乙烯丙烯的裂解气。",
    unitIds: ["CRACK-801", "QUENCH-811"]
  },
  {
    id: "olefin-separation",
    label: "烯烃分离",
    short: "烯烃分离",
    description: "通过前分离、乙炔加氢和多塔精馏获得聚合级乙烯与丙烯。",
    unitIds: ["SEP-821"]
  },
  {
    id: "polymers-products",
    label: "聚合物与产品",
    short: "聚合物产品",
    description: "乙烯、丙烯分别聚合为 PE 和 PP，芳烃抽提同步回收高附加值化工产品。",
    unitIds: ["PE-901", "PP-951", "ARO-1001", "CHEM-1002"]
  }
];

export const PRODUCTS = [
  {
    id: "gasoline",
    name: "汽油",
    en: "Gasoline",
    color: "#F4B942",
    share: 38.6,
    annual: 2316,
    unit: "kt/a",
    description: "由催化裂化石脑油、重整油和烷基化油等调和；按 6 Mt/a 教学情景测算，非实际收率。"
  },
  {
    id: "diesel",
    name: "柴油",
    en: "Diesel",
    color: "#4A90E2",
    share: 29.4,
    annual: 1764,
    unit: "kt/a",
    description: "以直馏和转化柴油为原料，经加氢精制后调和；按 6 Mt/a 教学情景测算，非实际收率。"
  },
  {
    id: "jet",
    name: "航空煤油",
    en: "Jet fuel",
    color: "#67C4E8",
    share: 8.2,
    annual: 492,
    unit: "kt/a",
    description: "由适宜煤油馏分经精制与调和生产；按 6 Mt/a 教学情景测算，非实际收率。"
  },
  {
    id: "lpg",
    name: "液化石油气",
    en: "LPG",
    color: "#F28C28",
    share: 4.8,
    annual: 288,
    unit: "kt/a",
    description: "主要含丙烷和丁烷，可作燃料或化工原料；按 6 Mt/a 教学情景测算，非实际收率。"
  },
  {
    id: "ethylene",
    name: "乙烯",
    en: "Ethylene",
    color: "#8E6CCF",
    share: 7.2,
    annual: 432,
    unit: "kt/a",
    description: "蒸汽裂解与精馏得到的基础烯烃，可用于聚乙烯等生产；按 6 Mt/a 教学情景测算，非实际收率。"
  },
  {
    id: "propylene",
    name: "丙烯",
    en: "Propylene",
    color: "#C77DBB",
    share: 5.4,
    annual: 324,
    unit: "kt/a",
    description: "来自裂解气或催化裂化气体，是聚丙烯的重要原料；按 6 Mt/a 教学情景测算，非实际收率。"
  },
  {
    id: "aromatics",
    name: "芳烃",
    en: "Aromatics",
    color: "#D65A8A",
    share: 3.4,
    annual: 204,
    unit: "kt/a",
    description: "主要包括苯、甲苯和二甲苯，可由重整与抽提获得；按 6 Mt/a 教学情景测算，非实际收率。"
  },
  {
    id: "sulfur",
    name: "硫磺",
    en: "Sulfur",
    color: "#E4C84A",
    share: 0.4,
    annual: 24,
    unit: "kt/a",
    description: "由酸性气经克劳斯硫回收生产；按 6 Mt/a 教学情景测算，非实际收率。"
  },
  {
    id: "other",
    name: "其他产品",
    en: "Others",
    color: "#90A0AE",
    share: 2.6,
    annual: 156,
    unit: "kt/a",
    description: "包括重质芳烃油、非芳烃抽余油、燃料气与其他炼化副产物；按 6 Mt/a 教学情景测算，非实际收率。"
  }
];

export const SOURCES = [
  {
    title: "Refining Crude Oil: The Refining Process",
    org: "U.S. Energy Information Administration",
    url: "https://www.eia.gov/energyexplained/oil-and-petroleum-products/refining-crude-oil-the-refining-process.php"
  },
  {
    title: "Crude Oil Properties and Processing",
    org: "The Pennsylvania State University",
    url: "https://courses.ems.psu.edu/fsc432/node/534"
  },
  {
    title: "Catalytic Cracking",
    org: "The Pennsylvania State University",
    url: "https://courses.ems.psu.edu/fsc432/node/712"
  },
  {
    title: "Hydrotreating and Hydrocracking",
    org: "The Pennsylvania State University",
    url: "https://courses.ems.psu.edu/fsc432/node/715"
  },
  {
    title: "Catalytic Reforming",
    org: "The Pennsylvania State University",
    url: "https://courses.ems.psu.edu/fsc432/node/551"
  },
  {
    title: "Alkylation",
    org: "The Pennsylvania State University",
    url: "https://courses.ems.psu.edu/fsc432/node/724"
  },
  {
    title: "The Future of Petrochemicals",
    org: "International Energy Agency",
    url: "https://www.iea.org/reports/the-future-of-petrochemicals"
  },
  {
    title: "Fire and Explosion",
    org: "Occupational Safety and Health Administration",
    url: "https://www.osha.gov/otm/section-4-safety-hazards/chapter-2"
  },
  {
    title: "Process Safety Management of Highly Hazardous Chemicals",
    org: "Occupational Safety and Health Administration",
    url: "https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.119"
  }
];

export const TOURS = [
  {
    id: "fuel-tour",
    title: "从原油到清洁燃料",
    subtitle: "沿原油到汽油和柴油的典型路线，理解分馏、转化、加氢与调和。",
    steps: [
      {
        title: "原油接收与均质",
        description: "按品种接收来油，切水除杂并均质，认识原油罐区的缓冲与计量作用。",
        unitId: "CRUDE-001",
        routeStage: "crude-receipt",
        explode: false,
        view: "overview"
      },
      {
        title: "电脱盐保护下游",
        description: "在 110–150°C 教学范围内注水破乳，以电场促使水滴聚并，减少设备腐蚀与结垢。",
        unitId: "DESALT-101",
        routeStage: "desalting-exchange",
        explode: false,
        view: "process"
      },
      {
        title: "常压分馏初切割",
        description: "原油经约 370–400°C 教学范围加热并部分汽化，按沸点切出石脑油、煤油和柴油。",
        unitId: "CDU-201",
        routeStage: "atmospheric-vacuum",
        explode: true,
        view: "process"
      },
      {
        title: "减压回收重馏分",
        description: "减压炉约 390–455°C、塔底绝压约 1–4 kPa，教学范围下分离蜡油并减少热裂化。",
        unitId: "VDU-202",
        routeStage: "atmospheric-vacuum",
        explode: true,
        view: "equipment"
      },
      {
        title: "催化裂化增产汽油",
        description: "提升管约 500–540°C、再生器约 650–760°C，将重质油转化为汽油、LPG 与轻循环油。",
        unitId: "FCC-301",
        routeStage: "fcc",
        explode: true,
        view: "process"
      },
      {
        title: "全厂氢气平衡",
        description: "催化重整副产氢与天然气制氢共同进入氢气管网，补充加氢裂化和乙炔加氢的净氢消耗。",
        unitId: "H2-502",
        routeStage: "hydrotreating-reforming",
        explode: true,
        view: "equipment"
      },
      {
        title: "加氢精制提质",
        description: "在氢气作用下脱除硫氮并饱和烯烃，使裂化石脑油与柴油满足清洁燃料要求。",
        unitId: "HDT-401",
        routeStage: "hydrotreating-reforming",
        explode: true,
        view: "equipment"
      },
      {
        title: "回收异丁烷",
        description: "FCC 液化气经精馏和丁烷异构化提供异丁烷与 C3/C4 烯烃，形成烷基化的双进料。",
        unitId: "LPG-602",
        routeStage: "alkylation-blending",
        explode: true,
        view: "equipment"
      },
      {
        title: "烷基化与调和",
        description: "异丁烷与 C3/C4 烯烃经酸催化生成高辛烷值烷基化油，再与清洁组分调和。",
        unitId: "ALK-601",
        routeStage: "alkylation-blending",
        explode: false,
        view: "insights"
      },
      {
        title: "成品储存与出厂",
        description: "调和油按牌号隔离储存，经抽样验证和计量装运，形成面向市场的汽油和柴油。",
        unitId: "PRODUCT-1101",
        routeStage: "alkylation-blending",
        explode: true,
        view: "overview"
      }
    ]
  },
  {
    id: "material-tour",
    title: "从石脑油到聚合物",
    subtitle: "跟随石脑油到乙烯、丙烯，再到聚乙烯和聚丙烯的材料路线。",
    steps: [
      {
        title: "获取石脑油原料",
        description: "常减压分馏切出适宜的石脑油馏分，经质量调整后作为蒸汽裂解进料。",
        unitId: "CDU-201",
        routeStage: "atmospheric-vacuum",
        explode: false,
        view: "overview"
      },
      {
        title: "高温短停留裂解",
        description: "在约 750–900°C、停留约 0.1–0.5 s 的教学范围内，使烃类断裂生成乙烯和丙烯等小分子。",
        unitId: "CRACK-801",
        routeStage: "steam-cracking",
        explode: true,
        view: "process"
      },
      {
        title: "急冷与气体压缩",
        description: "快速终止二次反应，回收热量并分离重质副产物，再压缩和净化裂解气。",
        unitId: "QUENCH-811",
        routeStage: "steam-cracking",
        explode: true,
        view: "equipment"
      },
      {
        title: "分离聚合级烯烃",
        description: "经脱甲烷、乙炔加氢与精馏获得聚合级乙烯和丙烯，同时回收 C4 及乙烷、丙烷。",
        unitId: "SEP-821",
        routeStage: "olefin-separation",
        explode: false,
        view: "insights"
      },
      {
        title: "乙烯聚合生产 PE",
        description: "乙烯在催化剂作用下聚合，通过共聚、脱气、造粒与干燥得到聚乙烯树脂。",
        unitId: "PE-901",
        routeStage: "polymers-products",
        explode: true,
        view: "equipment"
      },
      {
        title: "丙烯聚合生产 PP",
        description: "丙烯经配位聚合生成等规聚丙烯，控制分子量与共聚组成后造粒包装，形成最终材料。",
        unitId: "PP-951",
        routeStage: "polymers-products",
        explode: false,
        view: "insights"
      },
      {
        title: "化工产品储存发运",
        description: "PE、PP 与芳烃在独立化工品罐区完成检验、防污染储存和包装发运，与成品油物流分离。",
        unitId: "CHEM-1002",
        routeStage: "polymers-products",
        explode: false,
        view: "overview"
      }
    ]
  }
];
