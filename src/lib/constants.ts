import type {
  BudgetLevel,
  PeopleOption,
  PreferenceTag,
  TimeWindowOption,
  TransportOption,
} from "@/lib/types";

export const preferenceMeta: Record<
  PreferenceTag,
  { label: string; hint: string; accent: string }
> = {
  waterfront: {
    label: "海边",
    hint: "海风、海岸线、适合傍晚散步",
    accent: "bg-sky-100 text-sky-900",
  },
  greenery: {
    label: "绿意",
    hint: "公园、步道、压力更低的自然感",
    accent: "bg-lime-100 text-lime-950",
  },
  coffee: {
    label: "咖啡",
    hint: "适合慢一点开始，也方便坐下来休息",
    accent: "bg-amber-100 text-amber-950",
  },
  art: {
    label: "艺术",
    hint: "创意园区、展览空间、街区氛围",
    accent: "bg-rose-100 text-rose-950",
  },
  food: {
    label: "好吃",
    hint: "吃喝密度更高，不容易饿着",
    accent: "bg-orange-100 text-orange-950",
  },
  photo: {
    label: "出片",
    hint: "镜头感更强，适合拍照留念",
    accent: "bg-fuchsia-100 text-fuchsia-950",
  },
  nightlife: {
    label: "夜生活",
    hint: "更适合日落后继续待着的路线",
    accent: "bg-slate-200 text-slate-950",
  },
  "family-friendly": {
    label: "亲子",
    hint: "更友好、更平缓，也更容易照顾小孩",
    accent: "bg-yellow-100 text-yellow-950",
  },
  shopping: {
    label: "逛街",
    hint: "适合边逛边停，顺手买点东西",
    accent: "bg-cyan-100 text-cyan-950",
  },
  walkable: {
    label: "好走",
    hint: "换乘更少，适合把路线走顺",
    accent: "bg-emerald-100 text-emerald-950",
  },
};

export const budgetMeta: Record<
  BudgetLevel,
  { label: string; hint: string; targetMax: number }
> = {
  light: {
    label: "省一点",
    hint: "以轻消费为主，吃喝和交通都更克制",
    targetMax: 220,
  },
  balanced: {
    label: "刚刚好",
    hint: "城市一日出行最稳妥的预算区间",
    targetMax: 420,
  },
  treat: {
    label: "放开玩",
    hint: "允许更好的咖啡、晚餐和打车",
    targetMax: 760,
  },
};

export const peopleMeta: Record<PeopleOption, { label: string; hint: string }> = {
  solo: {
    label: "一个人",
    hint: "调整快，路线自由度最高",
  },
  pair: {
    label: "两个人",
    hint: "适合约会或和熟朋友一起出门",
  },
  "small-group": {
    label: "3-4 人",
    hint: "需要更顺的动线和更宽松的停留点",
  },
  family: {
    label: "带娃家庭",
    hint: "更短的跳转、更柔和的节奏",
  },
};

export const transportMeta: Record<
  TransportOption,
  { label: string; hint: string; speedKmh: number; modeLabel: string }
> = {
  metro: {
    label: "地铁优先",
    hint: "成本更低，但会多走一点路",
    speedKmh: 21,
    modeLabel: "地铁 + 步行",
  },
  taxi: {
    label: "打车优先",
    hint: "转场更省心，但预算更高",
    speedKmh: 28,
    modeLabel: "打车",
  },
  drive: {
    label: "自驾",
    hint: "范围更灵活，但要考虑停车",
    speedKmh: 31,
    modeLabel: "自驾",
  },
  mixed: {
    label: "都可以",
    hint: "按每一段路程选择更合适的方式",
    speedKmh: 25,
    modeLabel: "混合交通",
  },
};

export const timeWindowMeta: Record<
  TimeWindowOption,
  {
    label: string;
    startMinutes: number;
    stopCount: number;
    hint: string;
  }
> = {
  early: {
    label: "早出门",
    startMinutes: 9 * 60,
    stopCount: 5,
    hint: "尽量把白天用满，适合安排一个更长的公园停留",
  },
  classic: {
    label: "经典一日",
    startMinutes: 10 * 60,
    stopCount: 5,
    hint: "走走停停和吃喝穿插得更均衡",
  },
  slow: {
    label: "慢慢来",
    startMinutes: 11 * 60,
    stopCount: 4,
    hint: "点位更少，但停留时间更长",
  },
  night: {
    label: "下午到晚上",
    startMinutes: 14 * 60,
    stopCount: 4,
    hint: "把最有感觉的部分留到黄昏和晚上",
  },
};

export const cityLabels = {
  shenzhen: "深圳",
  guangzhou: "广州",
  shanghai: "上海",
  beijing: "北京",
} as const;

export const upcomingCityMessage =
  "WeekendGo 当前只正式支持深圳，其他城市先保留在页面上，明确告诉你路线图，而不是假装已经上线。";

export const sourceLabels = {
  live: "瀹炴椂鏁版嵁",
  rules: "规则生成",
  cache: "缓存命中",
  ai: "AI 润色",
} as const;

export const categoryLabels: Record<string, string> = {
  Cafe: "鍜栧暋棣?",
  Park: "公园",
  Museum: "展馆",
  Plaza: "广场",
  "Historic District": "历史街区",
  "Creative District": "创意园区",
  "Theme Park": "主题乐园",
  "Waterfront Mall": "滨海商业区",
  "City Walk": "城市步行轴",
  "Food Street": "美食街区",
  "Retail District": "商业街区",
  "Culture Walk": "文化散步线",
  "Pedestrian District": "步行街",
  "Botanical Garden": "植物园",
  Beach: "海滨公园",
  Promenade: "海边步道",
  "Viewpoint Park": "观景公园",
  Boardwalk: "海岸木栈道",
};
