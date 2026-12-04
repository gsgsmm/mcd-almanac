import { astro, version as iztroVersion } from 'iztro';
import { Lunar } from 'lunar-javascript';
import { calculateTimeCorrection, civilTimestamp, pad, parseSolarDate, toCivil } from './time';
import { InputError } from './types';
import type {
  BirthInput,
  CandidateChart,
  ChartResult,
  CivilDateTime,
  PalaceData,
  PeriodData,
  StarData,
  TraceStep,
  TransformationData,
} from './types';

const ENGINE_VERSION = '0.1.0';
const MUTAGENS = ['禄', '权', '科', '忌'];
const CANDIDATE_TIMES = [
  '00:30', '01:30', '03:30', '05:30', '07:30', '09:30', '11:30',
  '13:30', '15:30', '17:30', '19:30', '21:30', '23:30',
];

interface RawStar {
  name: string;
  type: string;
  brightness?: string;
  mutagen?: string;
}

function mapStar(star: RawStar): StarData {
  return {
    name: star.name,
    type: star.type,
    brightness: star.brightness || undefined,
    mutagen: star.mutagen || undefined,
  };
}

function parseDateParts(date: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new InputError('date', '日期格式应为 YYYY-MM-DD。');
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

function normalizeCivilSolar(input: BirthInput): { civil: CivilDateTime; lunarInput?: string } {
  if (input.calendar === 'solar') {
    parseSolarDate(input.date);
    return { civil: toCivil(input.date, input.time) };
  }

  const { year, month, day } = parseDateParts(input.date);
  const time = toCivil('2000-01-01', input.time);
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 30) {
    throw new InputError('date', '请输入有效的农历日期，原型支持 1900–2100 年。');
  }
  const signedMonth = input.isLeapMonth ? -month : month;
  const lunar = (() => {
    try {
      return Lunar.fromYmdHms(year, signedMonth, day, time.hour, time.minute, 0);
    } catch {
      throw new InputError('date', input.isLeapMonth ? '该年没有这个闰月，或闰月日期不存在。' : '这个农历日期不存在。');
    }
  })();
  if (lunar.getYear() !== year || lunar.getMonth() !== signedMonth || lunar.getDay() !== day) {
    throw new InputError('date', input.isLeapMonth ? '该年没有这个闰月，或闰月日期不存在。' : '这个农历日期不存在。');
  }
  const solar = lunar.getSolar();
  return {
    civil: {
      year: solar.getYear(), month: solar.getMonth(), day: solar.getDay(),
      hour: time.hour, minute: time.minute, second: 0,
    },
    lunarInput: `${year} 年${input.isLeapMonth ? '闰' : ''}${month} 月${day} 日`,
  };
}

function validateInput(input: BirthInput): void {
  if (!Number.isFinite(input.longitude) || input.longitude < -180 || input.longitude > 180) {
    throw new InputError('longitude', '出生地经度应在 -180 到 180 之间。');
  }
  if (!Number.isFinite(input.timezoneOffset) || input.timezoneOffset < -12 || input.timezoneOffset > 14) {
    throw new InputError('timezoneOffset', '时区偏移应在 UTC-12 到 UTC+14 之间。');
  }
  if (!Number.isInteger(input.targetYear) || input.targetYear < 1900 || input.targetYear > 2100) {
    throw new InputError('targetYear', '运限年份应在 1900–2100 年之间。');
  }
  if (input.timeUnknown) throw new InputError('time', '时间不确定时请使用候选盘模式。');
}

function fnv1a(value: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function mapPeriod(period: {
  index: number;
  heavenlyStem: string;
  earthlyBranch: string;
  palaceNames: string[];
  mutagen: string[];
  nominalAge?: number;
}): PeriodData {
  return {
    index: period.index,
    heavenlyStem: period.heavenlyStem,
    earthlyBranch: period.earthlyBranch,
    palaceNames: [...period.palaceNames],
    mutagen: [...period.mutagen],
    nominalAge: period.nominalAge,
  };
}

function findStarPalace(palaces: PalaceData[], starName: string): { index: number; name: string } | null {
  const palace = palaces.find((item) => [...item.majorStars, ...item.minorStars].some((star) => star.name === starName));
  return palace ? { index: palace.index, name: palace.name } : null;
}

function buildTransformations(palaces: PalaceData[], decadal: PeriodData, yearly: PeriodData): TransformationData[] {
  const origin = palaces.flatMap((palace) => [...palace.majorStars, ...palace.minorStars]
    .filter((star) => star.mutagen)
    .map((star) => ({
      star: star.name,
      mutagen: star.mutagen as string,
      palaceIndex: palace.index,
      palaceName: palace.name,
      scope: '本命' as const,
    })));
  const periods = ([['大限', decadal], ['流年', yearly]] as const).flatMap(([scope, period]) =>
    period.mutagen.map((star, index) => {
      const location = findStarPalace(palaces, star);
      return {
        star,
        mutagen: MUTAGENS[index],
        palaceIndex: location?.index ?? null,
        palaceName: location?.name ?? '未在本盘找到',
        scope,
      };
    }));
  return [...origin, ...periods];
}

function round(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)} 分钟`;
}

export function buildChart(input: BirthInput): ChartResult {
  validateInput(input);
  const { civil, lunarInput } = normalizeCivilSolar(input);
  if (civilTimestamp(civil) > Date.now()) throw new InputError('date', '出生日期不能晚于当前时间。');

  const correction = calculateTimeCorrection(civil, input.longitude, input.timezoneOffset, input.autoChinaDst);
  const yearDivide = input.rules.yearBoundary === 'lichun' ? 'exact' : 'normal';
  const dayDivide = input.rules.ziHour === 'nextDay23' ? 'forward' : 'current';
  const fixLeap = input.rules.leapMonth === 'split15';
  const ruleSetId = `p0-${input.rules.algorithm}-${input.rules.leapMonth}-${input.rules.ziHour}-${input.rules.yearBoundary}`;

  const astrolabe = astro.withOptions({
    type: 'solar',
    dateStr: correction.correctedDate,
    timeIndex: correction.timeIndex,
    gender: input.gender,
    fixLeap,
    config: {
      language: 'zh-CN',
      dayDivide,
      yearDivide,
      horoscopeDivide: yearDivide,
      algorithm: input.rules.algorithm,
    },
  });

  const palaces: PalaceData[] = astrolabe.palaces.map((palace) => ({
    index: palace.index,
    name: palace.name,
    heavenlyStem: palace.heavenlyStem,
    earthlyBranch: palace.earthlyBranch,
    isBodyPalace: palace.isBodyPalace,
    isOriginalPalace: palace.isOriginalPalace,
    majorStars: palace.majorStars.map(mapStar),
    minorStars: palace.minorStars.map(mapStar),
    adjectiveStars: palace.adjectiveStars.map(mapStar),
    changsheng12: palace.changsheng12,
    boshi12: palace.boshi12,
    decadal: { ...palace.decadal },
    ages: [...palace.ages],
  }));
  const horoscope = astrolabe.horoscope(`${input.targetYear}-06-15`).toJSON();
  const decadal = mapPeriod(horoscope.decadal);
  const yearly = mapPeriod(horoscope.yearly);
  const canonical = JSON.stringify({
    date: correction.correctedDate,
    timeIndex: correction.timeIndex,
    gender: input.gender,
    targetYear: input.targetYear,
    ruleSetId,
    core: iztroVersion,
  });
  const trace: TraceStep[] = [
    {
      id: 'input', title: '01 · 输入归一化', summary: `${input.calendar === 'solar' ? '公历' : '农历'}输入 → 公历 ${correction.originalSolar}`,
      details: [
        `姓名：${input.name || '未命名'}`,
        `性别：${input.gender}`,
        lunarInput ? `农历输入：${lunarInput}` : '未进行农历日期换算',
        `原始公历：${pad(civil.year, 4)}-${pad(civil.month)}-${pad(civil.day)}`,
      ],
    },
    {
      id: 'time', title: '02 · 真太阳时校正', summary: `${correction.originalSolar} → ${correction.correctedSolar}`,
      details: [
        `出生地：${input.place}，经度 ${input.longitude}°，UTC${input.timezoneOffset >= 0 ? '+' : ''}${input.timezoneOffset}`,
        `经度修正：${round(correction.longitudeMinutes)}（地方平太阳时）`,
        `均时差：${round(correction.equationOfTimeMinutes)}（NOAA 分钟级近似）`,
        `历史夏令时：${correction.dstMinutes ? '减去 60 分钟' : '未启用或不适用'}`,
        `合计修正：${round(correction.totalMinutes)}`,
      ],
    },
    {
      id: 'rules', title: '03 · 规则与边界', summary: `${correction.timeName} · ${ruleSetId}`,
      details: [
        `时辰索引：${correction.timeIndex}（${correction.timeName}）`,
        `晚子时：${input.rules.ziHour === 'nextDay23' ? '23:00 起算次日' : '午夜才换日'}`,
        `闰月：${input.rules.leapMonth === 'split15' ? '十五日前算本月，十六日起算下月' : '整个闰月按本月'}`,
        `年界：${input.rules.yearBoundary === 'lichun' ? '立春' : '正月初一'}`,
        `安星算法：${input.rules.algorithm === 'zhongzhou' ? '中州派' : '通行版'}`,
        correction.boundaryWarning ? '警告：校正后距时辰边界不超过 5 分钟，请核对出生记录与经纬度。' : '未触发时辰边界警告',
      ],
    },
    {
      id: 'chart', title: '04 · 安星与运限', summary: `${astrolabe.lunarDate} · ${astrolabe.fiveElementsClass} · ${input.targetYear} 年`,
      details: [
        `命宫：${astrolabe.earthlyBranchOfSoulPalace}，身宫：${astrolabe.earthlyBranchOfBodyPalace}`,
        `干支：${astrolabe.chineseDate}`,
        `大限：${decadal.heavenlyStem}${decadal.earthlyBranch}，流年：${yearly.heavenlyStem}${yearly.earthlyBranch}`,
        `运限查询锚点：${input.targetYear}-06-15（只取年度信息）`,
      ],
    },
  ];

  return {
    schemaVersion: '1.0',
    engine: {
      name: '紫微内观 P0',
      version: ENGINE_VERSION,
      core: 'iztro',
      coreVersion: iztroVersion,
      ruleSetId,
      inputHash: fnv1a(canonical),
    },
    input: JSON.parse(JSON.stringify(input)) as BirthInput,
    normalized: {
      civilSolarDate: `${pad(civil.year, 4)}-${pad(civil.month)}-${pad(civil.day)}`,
      lunarInput,
      place: input.place,
      longitude: input.longitude,
      timezoneOffset: input.timezoneOffset,
    },
    correction,
    solarDate: astrolabe.solarDate,
    lunarDate: astrolabe.lunarDate,
    chineseDate: astrolabe.chineseDate,
    time: astrolabe.time,
    timeRange: astrolabe.timeRange,
    gender: input.gender,
    zodiac: astrolabe.zodiac,
    sign: astrolabe.sign,
    fiveElementsClass: astrolabe.fiveElementsClass,
    earthlyBranchOfSoulPalace: astrolabe.earthlyBranchOfSoulPalace,
    earthlyBranchOfBodyPalace: astrolabe.earthlyBranchOfBodyPalace,
    soul: astrolabe.soul,
    body: astrolabe.body,
    palaces,
    targetYear: input.targetYear,
    decadal,
    yearly,
    nominalAge: horoscope.age.nominalAge,
    transformations: buildTransformations(palaces, decadal, yearly),
    trace,
  };
}

export function buildCandidateCharts(input: BirthInput): CandidateChart[] {
  if (!input.timeUnknown) return [];
  return CANDIDATE_TIMES.map((representativeTime) => ({
    representativeTime,
    chart: buildChart({ ...input, time: representativeTime, timeUnknown: false }),
  }));
}
