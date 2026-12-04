export interface CityPreset {
  name: string;
  longitude: number;
  timezoneOffset: number;
}

export const CITY_PRESETS: CityPreset[] = [
  { name: '北京', longitude: 116.4074, timezoneOffset: 8 },
  { name: '上海', longitude: 121.4737, timezoneOffset: 8 },
  { name: '广州', longitude: 113.2644, timezoneOffset: 8 },
  { name: '深圳', longitude: 114.0579, timezoneOffset: 8 },
  { name: '成都', longitude: 104.0665, timezoneOffset: 8 },
  { name: '西安', longitude: 108.9398, timezoneOffset: 8 },
  { name: '乌鲁木齐', longitude: 87.6168, timezoneOffset: 8 },
  { name: '香港', longitude: 114.1694, timezoneOffset: 8 },
  { name: '台北', longitude: 121.5654, timezoneOffset: 8 },
  { name: '新加坡', longitude: 103.8198, timezoneOffset: 8 },
  { name: '东京', longitude: 139.6917, timezoneOffset: 9 },
  { name: '伦敦', longitude: -0.1276, timezoneOffset: 0 },
  { name: '纽约', longitude: -74.006, timezoneOffset: -5 },
];

export const BRANCH_GRID = [
  '巳', '午', '未', '申',
  '辰', null, null, '酉',
  '卯', null, null, '戌',
  '寅', '丑', '子', '亥',
] as const;

export const DEFAULT_RULES = {
  ziHour: 'nextDay23',
  leapMonth: 'split15',
  yearBoundary: 'springFestival',
  algorithm: 'default',
} as const;

export function createDefaultInput() {
  return {
    name: '我的命盘',
    calendar: 'solar' as const,
    date: '2000-08-16',
    time: '04:30',
    timeUnknown: false,
    isLeapMonth: false,
    gender: '女' as const,
    place: '上海',
    longitude: 121.4737,
    timezoneOffset: 8,
    autoChinaDst: true,
    targetYear: 2026,
    rules: { ...DEFAULT_RULES },
  };
}
