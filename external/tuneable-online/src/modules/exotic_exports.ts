import { SeedRandomNumberGenerator } from '../util/rng'
import * as misc from '../util/misc'

function get_exotic_exports_vehicle_model(veh: number): string {
  const vehicle_map: Record<number, string> =  {
    0: '特卢菲 灵蛇',
    1: '傲弗拉 独裁者',
    2: '悠游 长轴行者 LE',
    3: '冒险家 女妖 900R',
    4: '古罗帝 野兽 GTS',
    5: '兰帕达缇 诺瓦克',
    6: '古罗帝 猎豹经典版',
    7: '菲斯特 陆上彗星 SR',
    8: '非凡 艳妇',
    9: '培罗 艾梅鲁斯',
    10: '古罗帝 狂热',
    11: '埃努斯 亨特利 S',
    12: '佩嘉西 炼狱魔经典版',
    13: '古罗帝 义塔力 GTO',
    14: '贝飞特 武夫',
    15: '欧斯洛 蝗虫',
    16: '绝致 曼巴',
    17: '佩嘉西 门罗',
    18: '维沙 尼欧',
    19: '菲斯特 霓虹',
    20: '特卢菲 尼罗',
    21: '埃努斯 帕拉贡 R',
    22: '欧斯洛 穿刺者',
    23: '菲斯特 811',
    24: '佩嘉西 死神',
    25: '海岬 拉斯顿',
    26: '爱尼仕 S80RR',
    27: '绝品 SC1',
    28: '贝飞特 施瓦兹',
    29: '浪子 柒-70',
    30: '埃努斯 斯塔福德',
    31: '古罗帝 史汀格 GT',
    32: '贝飞特 速雷',
    33: '欧斯洛 放荡者',
    34: '培罗 T20',
    35: '雪佛 泰斑',
    36: '佩嘉西 风暴',
    37: '兰帕达缇 虎狮兽',
    38: '佩嘉西 斗牛',
    39: '古罗帝 远途 R',
    40: '傲弗拉 统治者',
    41: '冒险家 迷失者',
    42: '兰帕达缇 维瑟瑞斯',
    43: '古罗帝 幻象',
    44: '埃努斯 温莎',
    45: '特卢菲 Z 型',
    46: '欧斯洛 XA-21',
    47: '傲弗拉 本质 XF',
    48: '古罗帝 汗血宝马',
    49: '浪子 典范',
    50: '菲斯特 陆上彗星',
    51: '威皮 子弹',
    52: '埃努斯 金钻耀星',
    53: '佩嘉西 炼狱魔',
    54: '普林西比 蹂躏者 8',
    55: '浪子 马萨克罗',
    56: '浪子 幽鬼',
    57: '欧斯洛 F620',
    58: '非凡 艳妇黑鳍',
    59: '贝飞特 迪布达',
    60: '麦克斯韦 反社会',
    61: '古罗帝 精力霸 R/A',
    62: '亚班尼 风流海盗改装版',
    63: '威皮 公路霸者 GTX',
    64: '爱尼仕 挽歌怀旧改装版',
    65: '旋风 斗殴者',
    66: '威皮 闪电 GT',
    67: '冒险家 铁腕地狱火',
    68: '威尼 天威经典版',
    69: '欧斯洛 扼喉',
    70: '卡尼斯 卡马乔',
    71: '兰帕达缇 科莫达',
    72: '英庞提 暗夜魅影',
    73: '威皮 佩优特改装版',
    74: '英庞提 不死鸟',
    75: '旋风 雷电',
    76: '威皮 随行者',
    77: '奥北 小辣椒',
    78: '英庞提 灭世暴徒',
    79: '绝致 军刀涡轮改装版',
    80: '爱尼仕 萨维斯特拉',
    81: '威皮 奇诺改装版',
    82: '卢恩 切布列克',
    83: '亚班尼 骑兵',
    84: '冒险家 猛牛 S',
    85: '亚班尼 阿尔法',
    86: '丁卡 旅行家羽黑',
    87: '卡林 骷髅马',
    88: '绝品 卫士经典宽体版',
    89: '卡林 王者经典版',
    90: '绝致 漂移约塞米蒂',
    91: '卡林 190z',
    92: '欧斯洛 胡狼',
    93: '亚班尼 V-STR',
    94: '麦克斯韦 流浪者',
    95: '绝致 瓦魔狮',
    96: '绝致 漂移坦帕',
    97: '绝致 龙卷风改装版',
    98: '兰帕达缇 逐波雷厉',
    99: '绝致 郁金'
}
  return vehicle_map[veh] || veh.toString()
}

function get_vehicle_order(order_index: number): number {
  const iVar0 = Array.from({ length: 10 }, (_, i) => i)
  let iVar12 = 9n
  while (iVar12 >= 1n) {
    const iVar13 = misc.get_seed_value() % (iVar12 + 1n)
    misc.swap_int(iVar0, Number(iVar12), Number(iVar13))
    iVar12 = iVar12 - 1n
  }
  return iVar0[order_index]
}

function populate_exotic_exports_vehicles(veh_index: number): string {
  const iVar0 = Array.from({ length: 100 }, (_, i) => i)
  let iVar101 = 99n
  const rng = new SeedRandomNumberGenerator(misc.get_seed_value())
  while (iVar101 >= 1n) {
    const iVar102 = rng.get_random_int_ranged(0n, iVar101)
    misc.swap_int(iVar0, Number(iVar101), Number(iVar102))
    iVar101 = iVar101 - 1n
  }
  return get_exotic_exports_vehicle_model(iVar0[get_vehicle_order(veh_index)])
}

export function create_exotic_exports_message(): string {
  let message = '- \n---今日进出口车辆---\n'
  for (let i = 0; i <= 9; i++) {
    message += `- ${populate_exotic_exports_vehicles(i)}\n`
  }
  message += "地图上随机蓝点出现或抢街车，运送至港口区可获得$25000。"
  return message
}