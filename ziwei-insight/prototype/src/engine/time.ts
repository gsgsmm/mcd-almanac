import { InputError } from './types';
import type { CivilDateTime, TimeCorrection } from './types';

const TIME_NAMES = [
  '早子时', '丑时', '寅时', '卯时', '辰时', '巳时', '午时',
  '未时', '申时', '酉时', '戌时', '亥时', '晚子时',
];

const CHINA_DST_PERIODS: Record<number, [string, string]> = {
  1986: ['05-04', '09-14'],
  1987: ['04-12', '09-13'],
  1988: ['04-10', '09-11'],
  1989: ['04-16', '09-17'],
  1990: ['04-15', '09-16'],
  1991: ['04-14', '09-15'],
};

export function pad(value: number, length = 2): string {
  return String(value).padStart(length, '0');
}

export function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

export function daysInSolarMonth(year: number, month: number): number {
  return [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
}

export function parseSolarDate(date: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) throw new InputError('date', '日期格式应为 YYYY-MM-DD。');
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || year > 2100) throw new InputError('date', '原型支持 1900–2100 年的出生日期。');
  if (month < 1 || month > 12 || day < 1 || day > daysInSolarMonth(year, month)) {
    throw new InputError('date', '这个公历日期不存在，请检查月份与日期。');
  }
  return { year, month, day };
}

export function parseTime(time: string): { hour: number; minute: number } {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) throw new InputError('time', '时间格式应为 HH:mm。');
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) throw new InputError('time', '请输入有效的 24 小时制时间。');
  return { hour, minute };
}

export function toCivil(date: string, time: string): CivilDateTime {
  return { ...parseSolarDate(date), ...parseTime(time), second: 0 };
}

export function civilTimestamp(value: CivilDateTime): number {
  return Date.UTC(value.year, value.month - 1, value.day, value.hour, value.minute, value.second);
}

export function fromTimestamp(timestamp: number): CivilDateTime {
  const date = new Date(timestamp);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    second: date.getUTCSeconds(),
  };
}

export function formatDate(value: CivilDateTime): string {
  return `${pad(value.year, 4)}-${pad(value.month)}-${pad(value.day)}`;
}

export function formatTime(value: CivilDateTime, withSeconds = false): string {
  const base = `${pad(value.hour)}:${pad(value.minute)}`;
  return withSeconds ? `${base}:${pad(value.second)}` : base;
}

export function formatDateTime(value: CivilDateTime): string {
  return `${formatDate(value)} ${formatTime(value, true)}`;
}

export function addMinutes(value: CivilDateTime, minutes: number): CivilDateTime {
  return fromTimestamp(civilTimestamp(value) + Math.round(minutes * 60 * 1000));
}

export function dayOfYear(value: CivilDateTime): number {
  const start = Date.UTC(value.year, 0, 0);
  const current = Date.UTC(value.year, value.month - 1, value.day);
  return Math.floor((current - start) / 86_400_000);
}

/** NOAA 的低精度均时差近似，足够用于分钟级校正与边界提示。 */
export function equationOfTime(value: CivilDateTime): number {
  const gamma = (2 * Math.PI / 365) * (dayOfYear(value) - 1 + (value.hour - 12) / 24);
  return 229.18 * (
    0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma)
  );
}

export function chinaDstMinutes(value: CivilDateTime): number {
  const period = CHINA_DST_PERIODS[value.year];
  if (!period) return 0;
  const start = toCivil(`${value.year}-${period[0]}`, '02:00');
  const end = toCivil(`${value.year}-${period[1]}`, '02:00');
  const timestamp = civilTimestamp(value);
  return timestamp >= civilTimestamp(start) && timestamp < civilTimestamp(end) ? 60 : 0;
}

export function timeIndexFor(value: CivilDateTime): number {
  if (value.hour === 23) return 12;
  if (value.hour === 0) return 0;
  return Math.floor((value.hour + 1) / 2);
}

export function isNearTimeBoundary(value: CivilDateTime): boolean {
  const minute = value.hour * 60 + value.minute;
  const boundaries = [60, 180, 300, 420, 600, 780, 900, 1020, 1140, 1260, 1380];
  return boundaries.some((boundary) => Math.abs(minute - boundary) <= 5);
}

export function calculateTimeCorrection(
  civil: CivilDateTime,
  longitude: number,
  timezoneOffset: number,
  autoChinaDst: boolean,
): TimeCorrection {
  const dstMinutes = autoChinaDst && timezoneOffset === 8 ? chinaDstMinutes(civil) : 0;
  const equationOfTimeMinutes = equationOfTime(civil);
  const longitudeMinutes = (longitude - timezoneOffset * 15) * 4;
  const totalMinutes = longitudeMinutes + equationOfTimeMinutes - dstMinutes;
  const corrected = addMinutes(civil, totalMinutes);
  const timeIndex = timeIndexFor(corrected);
  return {
    originalSolar: formatDateTime(civil),
    correctedSolar: formatDateTime(corrected),
    correctedDate: formatDate(corrected),
    correctedTime: formatTime(corrected, true),
    equationOfTimeMinutes,
    longitudeMinutes,
    dstMinutes,
    totalMinutes,
    timeIndex,
    timeName: TIME_NAMES[timeIndex],
    boundaryWarning: isNearTimeBoundary(corrected),
  };
}
