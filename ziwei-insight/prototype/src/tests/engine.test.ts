import { describe, expect, it } from 'vitest';
import { buildCandidateCharts, buildChart } from '../engine/chart';
import { createDefaultInput } from '../engine/presets';
import { calculateTimeCorrection, timeIndexFor, toCivil } from '../engine/time';
import type { BirthInput } from '../engine/types';

function input(overrides: Partial<BirthInput> = {}): BirthInput {
  return { ...createDefaultInput(), ...overrides, rules: { ...createDefaultInput().rules, ...overrides.rules } };
}

const MAIN_STARS = ['紫微', '天机', '太阳', '武曲', '天同', '廉贞', '天府', '太阴', '贪狼', '巨门', '天相', '天梁', '七杀', '破军'];

describe('真太阳时与时辰边界', () => {
  it('按民用时区中央经线计算经度修正', () => {
    const correction = calculateTimeCorrection(toCivil('2024-06-01', '12:00'), 90, 8, false);
    expect(correction.longitudeMinutes).toBe(-120);
    expect(correction.correctedDate).toBe('2024-06-01');
    expect(correction.correctedTime.startsWith('10:')).toBe(true);
  });

  it('自动扣除中国 1990 年夏令时的一小时', () => {
    const civil = toCivil('1990-07-01', '12:00');
    const withDst = calculateTimeCorrection(civil, 120, 8, true);
    const withoutDst = calculateTimeCorrection(civil, 120, 8, false);
    expect(withDst.dstMinutes).toBe(60);
    expect(withoutDst.dstMinutes).toBe(0);
    expect(withDst.totalMinutes).toBeCloseTo(withoutDst.totalMinutes - 60, 8);
  });

  it('不会把 1992 年以后的中国日期误判为夏令时', () => {
    expect(calculateTimeCorrection(toCivil('1992-07-01', '12:00'), 120, 8, true).dstMinutes).toBe(0);
  });

  it.each([
    ['00:30', 0], ['01:00', 1], ['02:59', 1], ['03:00', 2],
    ['12:00', 6], ['21:59', 11], ['22:00', 11], ['23:00', 12],
  ])('%s 对应时辰索引 %i', (time, index) => {
    expect(timeIndexFor(toCivil('2024-01-01', time))).toBe(index);
  });

  it('校正后接近时辰边界时给出警告', () => {
    expect(calculateTimeCorrection(toCivil('2024-06-01', '03:00'), 120, 8, false).boundaryWarning).toBe(true);
    expect(calculateTimeCorrection(toCivil('2024-06-01', '04:00'), 120, 8, false).boundaryWarning).toBe(false);
  });
});

describe('P0 排盘引擎', () => {
  it('复现公开示例的命宫、五行局与主星', () => {
    const chart = buildChart(input({ longitude: 120, autoChinaDst: false }));
    expect(chart.solarDate).toBe('2000-08-16');
    expect(chart.lunarDate).toBe('二〇〇〇年七月十七');
    expect(chart.earthlyBranchOfSoulPalace).toBe('午');
    expect(chart.earthlyBranchOfBodyPalace).toBe('戌');
    expect(chart.fiveElementsClass).toBe('木三局');
    expect(chart.palaces).toHaveLength(12);
    expect(chart.palaces.find((palace) => palace.name === '命宫')?.majorStars.map((star) => star.name)).toEqual(['紫微']);
    expect(chart.palaces.find((palace) => palace.earthlyBranch === '丑')?.majorStars.map((star) => [star.name, star.mutagen])).toContainEqual(['天同', '忌']);
  });

  it('每张盘都恰好包含十四主星且只出现一次', () => {
    const chart = buildChart(input());
    const stars = chart.palaces.flatMap((palace) => palace.majorStars.map((star) => star.name)).sort();
    expect(stars).toEqual([...MAIN_STARS].sort());
  });

  it('同一输入完全确定，并生成同一输入哈希', () => {
    const first = buildChart(input());
    const second = buildChart(input());
    expect(second).toEqual(first);
    expect(second.engine.inputHash).toBe(first.engine.inputHash);
  });

  it('等价的公历与农历输入得到同一盘', () => {
    const solar = buildChart(input());
    const lunar = buildChart(input({ calendar: 'lunar', date: '2000-07-17' }));
    expect(lunar.engine.inputHash).toBe(solar.engine.inputHash);
    expect(lunar.palaces).toEqual(solar.palaces);
  });

  it('晚子时换日规则会改变命盘，而不是只改文案', () => {
    const lateZi = input({ date: '2000-08-16', time: '23:30', longitude: 120, autoChinaDst: false });
    const nextDay = buildChart(lateZi);
    const midnight = buildChart(input({ ...lateZi, rules: { ...lateZi.rules, ziHour: 'midnight' } }));
    expect(nextDay.engine.inputHash).not.toBe(midnight.engine.inputHash);
    expect(nextDay.lunarDate).not.toBe(midnight.lunarDate);
  });

  it('立春与春节年界会产生不同年干支', () => {
    const boundaryInput = input({ date: '2024-02-05', time: '12:00', longitude: 120, autoChinaDst: false });
    const springFestival = buildChart(boundaryInput);
    const lichun = buildChart(input({ ...boundaryInput, rules: { ...boundaryInput.rules, yearBoundary: 'lichun' } }));
    expect(springFestival.chineseDate.startsWith('癸卯')).toBe(true);
    expect(lichun.chineseDate.startsWith('甲辰')).toBe(true);
  });

  it('闰月十五日拆分规则可切换且影响命盘', () => {
    const leapDate = input({
      calendar: 'lunar', date: '2023-02-20', isLeapMonth: true,
      time: '12:00', longitude: 120, autoChinaDst: false,
    });
    const split = buildChart(leapDate);
    const wholeMonth = buildChart(input({ ...leapDate, rules: { ...leapDate.rules, leapMonth: 'currentMonth' } }));
    expect(split.engine.inputHash).not.toBe(wholeMonth.engine.inputHash);
    expect(split.palaces).not.toEqual(wholeMonth.palaces);
    expect(split.fiveElementsClass).toBe('水二局');
    expect(wholeMonth.fiveElementsClass).toBe('木三局');
    expect(split.lunarDate).toBe(wholeMonth.lunarDate);
  });

  it('目标年份只改变运限，不改变本命盘', () => {
    const chart2025 = buildChart(input({ targetYear: 2025 }));
    const chart2026 = buildChart(input({ targetYear: 2026 }));
    expect(chart2025.palaces).toEqual(chart2026.palaces);
    expect(chart2025.yearly).not.toEqual(chart2026.yearly);
    expect(chart2026.nominalAge - chart2025.nominalAge).toBe(1);
  });

  it('时间不确定模式返回含早晚子时的 13 张候选盘', () => {
    const candidates = buildCandidateCharts(input({ timeUnknown: true }));
    expect(candidates).toHaveLength(13);
    expect(new Set(candidates.map((candidate) => candidate.chart.engine.inputHash)).size).toBe(13);
    for (const candidate of candidates) {
      expect(candidate.chart.palaces).toHaveLength(12);
      expect(candidate.chart.palaces.flatMap((palace) => palace.majorStars)).toHaveLength(14);
    }
  });

  it('拒绝不存在的农历闰月', () => {
    expect(() => buildChart(input({ calendar: 'lunar', date: '2022-02-01', isLeapMonth: true }))).toThrow('该年没有这个闰月');
  });

  it('拒绝非法经度、公历日期与未来出生日期', () => {
    expect(() => buildChart(input({ longitude: 181 }))).toThrow('经度');
    expect(() => buildChart(input({ date: '2023-02-29' }))).toThrow('不存在');
    expect(() => buildChart(input({ date: '2100-01-01' }))).toThrow('晚于当前时间');
  });
});
