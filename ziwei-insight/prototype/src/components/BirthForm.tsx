import { CITY_PRESETS } from '../engine/presets';
import type { BirthInput, Gender, RuleSet } from '../engine/types';

interface BirthFormProps {
  input: BirthInput;
  onChange: (input: BirthInput) => void;
  onCalculate: () => void;
  onReset: () => void;
  error: string;
}

const NON_CHINA_CITIES = new Set(['新加坡', '东京', '伦敦', '纽约']);

export function BirthForm({ input, onChange, onCalculate, onReset, error }: BirthFormProps) {
  const update = <K extends keyof BirthInput>(key: K, value: BirthInput[K]) => onChange({ ...input, [key]: value });
  const updateRule = <K extends keyof RuleSet>(key: K, value: RuleSet[K]) => onChange({
    ...input,
    rules: { ...input.rules, [key]: value },
  });
  const isPreset = CITY_PRESETS.some((city) => city.name === input.place);

  return (
    <form className="birth-form" onSubmit={(event) => { event.preventDefault(); onCalculate(); }}>
      <div className="form-heading">
        <div><span className="eyebrow">BIRTH DATA</span><h2>出生信息</h2></div>
        <button type="button" className="text-button" onClick={onReset}>重置</button>
      </div>

      <label className="field">
        <span>档案名称</span>
        <input value={input.name} onChange={(event) => update('name', event.target.value)} placeholder="我的命盘" />
      </label>

      <div className="field">
        <span>历法</span>
        <div className="segmented">
          <button type="button" className={input.calendar === 'solar' ? 'active' : ''} onClick={() => update('calendar', 'solar')}>公历</button>
          <button type="button" className={input.calendar === 'lunar' ? 'active' : ''} onClick={() => update('calendar', 'lunar')}>农历</button>
        </div>
      </div>

      <div className="field-row">
        <label className="field grow">
          <span>{input.calendar === 'solar' ? '出生日期' : '农历日期'}</span>
          <input type="date" value={input.date} min="1900-01-01" max="2100-12-31" onChange={(event) => update('date', event.target.value)} />
        </label>
        <label className="field time-field">
          <span>时间</span>
          <input type="time" value={input.time} disabled={input.timeUnknown} onChange={(event) => update('time', event.target.value)} />
        </label>
      </div>

      {input.calendar === 'lunar' && (
        <label className="check-field">
          <input type="checkbox" checked={input.isLeapMonth} onChange={(event) => update('isLeapMonth', event.target.checked)} />
          <span>这是闰月</span>
        </label>
      )}
      <label className="check-field">
        <input type="checkbox" checked={input.timeUnknown} onChange={(event) => update('timeUnknown', event.target.checked)} />
        <span>出生时间不确定，生成 13 张候选盘（含早/晚子时）</span>
      </label>

      <div className="field">
        <span>性别 <small>用于大限顺逆</small></span>
        <div className="segmented">
          {(['男', '女'] as Gender[]).map((gender) => (
            <button key={gender} type="button" className={input.gender === gender ? 'active' : ''} onClick={() => update('gender', gender)}>{gender}</button>
          ))}
        </div>
      </div>

      <label className="field">
        <span>出生地点</span>
        <select
          value={isPreset ? input.place : 'custom'}
          onChange={(event) => {
            const city = CITY_PRESETS.find((item) => item.name === event.target.value);
            if (city) {
              onChange({
                ...input, place: city.name, longitude: city.longitude, timezoneOffset: city.timezoneOffset,
                autoChinaDst: !NON_CHINA_CITIES.has(city.name),
              });
            } else {
              update('place', '自定义地点');
            }
          }}
        >
          {CITY_PRESETS.map((city) => <option key={city.name} value={city.name}>{city.name}</option>)}
          <option value="custom">自定义地点</option>
        </select>
      </label>
      {!isPreset && (
        <label className="field"><span>地点名称</span><input value={input.place} onChange={(event) => update('place', event.target.value)} /></label>
      )}

      <div className="field-row">
        <label className="field grow">
          <span>经度</span>
          <input type="number" step="0.0001" min="-180" max="180" value={input.longitude} onChange={(event) => update('longitude', Number(event.target.value))} />
        </label>
        <label className="field grow">
          <span>时区偏移</span>
          <input type="number" step="0.5" min="-12" max="14" value={input.timezoneOffset} onChange={(event) => update('timezoneOffset', Number(event.target.value))} />
        </label>
      </div>
      <p className="field-help">东经为正，西经为负；时区按出生当时的标准时填写。</p>
      <label className="check-field">
        <input type="checkbox" checked={input.autoChinaDst} onChange={(event) => update('autoChinaDst', event.target.checked)} />
        <span>自动校正中国 1986–1991 年夏令时</span>
      </label>

      <label className="field">
        <span>查看大限 / 流年</span>
        <input type="number" min="1900" max="2100" value={input.targetYear} onChange={(event) => update('targetYear', Number(event.target.value))} />
      </label>

      <details className="advanced">
        <summary>排盘口径 <span>{input.rules.algorithm === 'default' ? '通行版' : '中州派'}</span></summary>
        <label className="field">
          <span>晚子时</span>
          <select value={input.rules.ziHour} onChange={(event) => updateRule('ziHour', event.target.value as RuleSet['ziHour'])}>
            <option value="nextDay23">23:00 起算次日</option>
            <option value="midnight">午夜才换日</option>
          </select>
        </label>
        <label className="field">
          <span>闰月</span>
          <select value={input.rules.leapMonth} onChange={(event) => updateRule('leapMonth', event.target.value as RuleSet['leapMonth'])}>
            <option value="split15">十五日前本月，十六日起下月</option>
            <option value="currentMonth">整个闰月按本月</option>
          </select>
        </label>
        <label className="field">
          <span>年界</span>
          <select value={input.rules.yearBoundary} onChange={(event) => updateRule('yearBoundary', event.target.value as RuleSet['yearBoundary'])}>
            <option value="springFestival">正月初一</option>
            <option value="lichun">立春</option>
          </select>
        </label>
        <label className="field">
          <span>安星算法</span>
          <select value={input.rules.algorithm} onChange={(event) => updateRule('algorithm', event.target.value as RuleSet['algorithm'])}>
            <option value="default">通行版</option>
            <option value="zhongzhou">中州派</option>
          </select>
        </label>
      </details>

      {error && <div className="form-error" role="alert">{error}</div>}
      <button className="primary-button" type="submit">生成 / 更新命盘</button>
      <p className="privacy-note">输入仅保存在当前浏览器；排盘无需网络，不会上传出生数据。</p>
    </form>
  );
}
