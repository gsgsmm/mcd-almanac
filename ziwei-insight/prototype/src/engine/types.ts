export type Gender = '男' | '女';
export type CalendarType = 'solar' | 'lunar';
export type ZiHourRule = 'nextDay23' | 'midnight';
export type LeapMonthRule = 'split15' | 'currentMonth';
export type YearBoundary = 'springFestival' | 'lichun';
export type Algorithm = 'default' | 'zhongzhou';

export interface RuleSet {
  ziHour: ZiHourRule;
  leapMonth: LeapMonthRule;
  yearBoundary: YearBoundary;
  algorithm: Algorithm;
}

export interface BirthInput {
  name: string;
  calendar: CalendarType;
  date: string;
  time: string;
  timeUnknown: boolean;
  isLeapMonth: boolean;
  gender: Gender;
  place: string;
  longitude: number;
  timezoneOffset: number;
  autoChinaDst: boolean;
  targetYear: number;
  rules: RuleSet;
}

export interface CivilDateTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export interface StarData {
  name: string;
  type: string;
  brightness?: string;
  mutagen?: string;
}

export interface PalaceData {
  index: number;
  name: string;
  heavenlyStem: string;
  earthlyBranch: string;
  isBodyPalace: boolean;
  isOriginalPalace: boolean;
  majorStars: StarData[];
  minorStars: StarData[];
  adjectiveStars: StarData[];
  changsheng12: string;
  boshi12: string;
  decadal: {
    range: [number, number];
    heavenlyStem: string;
    earthlyBranch: string;
  };
  ages: number[];
}

export interface PeriodData {
  index: number;
  heavenlyStem: string;
  earthlyBranch: string;
  palaceNames: string[];
  mutagen: string[];
  nominalAge?: number;
}

export interface TransformationData {
  star: string;
  mutagen: string;
  palaceIndex: number | null;
  palaceName: string;
  scope: '本命' | '大限' | '流年';
}

export interface TraceStep {
  id: string;
  title: string;
  summary: string;
  details: string[];
}

export interface TimeCorrection {
  originalSolar: string;
  correctedSolar: string;
  correctedDate: string;
  correctedTime: string;
  equationOfTimeMinutes: number;
  longitudeMinutes: number;
  dstMinutes: number;
  totalMinutes: number;
  timeIndex: number;
  timeName: string;
  boundaryWarning: boolean;
}

export interface ChartResult {
  schemaVersion: '1.0';
  engine: {
    name: string;
    version: string;
    core: string;
    coreVersion: string;
    ruleSetId: string;
    inputHash: string;
  };
  input: BirthInput;
  normalized: {
    civilSolarDate: string;
    lunarInput?: string;
    place: string;
    longitude: number;
    timezoneOffset: number;
  };
  correction: TimeCorrection;
  solarDate: string;
  lunarDate: string;
  chineseDate: string;
  time: string;
  timeRange: string;
  gender: Gender;
  zodiac: string;
  sign: string;
  fiveElementsClass: string;
  earthlyBranchOfSoulPalace: string;
  earthlyBranchOfBodyPalace: string;
  soul: string;
  body: string;
  palaces: PalaceData[];
  targetYear: number;
  decadal: PeriodData;
  yearly: PeriodData;
  nominalAge: number;
  transformations: TransformationData[];
  trace: TraceStep[];
}

export interface CandidateChart {
  representativeTime: string;
  chart: ChartResult;
}

export class InputError extends Error {
  field: string;

  constructor(field: string, message: string) {
    super(message);
    this.name = 'InputError';
    this.field = field;
  }
}
