import type { ChartResult } from '../engine/types';

function signedMinutes(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)} 分钟`;
}

export function TracePanel({ chart }: { chart: ChartResult }) {
  return (
    <div className="trace-layout">
      <section>
        <div className="section-title"><span className="eyebrow">TIME CORRECTION</span><h3>真太阳时预览</h3></div>
        {chart.correction.boundaryWarning && (
          <div className="boundary-warning" role="alert">
            校正后的时间距时辰边界不超过 5 分钟。请核对出生证明、出生地和时区；不要忽略这项差异。
          </div>
        )}
        <div className="correction-flow">
          <div><span>民用时间</span><strong>{chart.correction.originalSolar}</strong></div>
          <i>→</i>
          <div><span>真太阳时</span><strong>{chart.correction.correctedSolar}</strong></div>
          <i>→</i>
          <div><span>用于排盘</span><strong>{chart.time} · {chart.timeRange}</strong></div>
        </div>
        <div className="correction-metrics">
          <div><span>经度修正</span><strong>{signedMinutes(chart.correction.longitudeMinutes)}</strong></div>
          <div><span>均时差</span><strong>{signedMinutes(chart.correction.equationOfTimeMinutes)}</strong></div>
          <div><span>夏令时</span><strong>{chart.correction.dstMinutes ? '-60.00 分钟' : '不适用'}</strong></div>
          <div><span>合计</span><strong>{signedMinutes(chart.correction.totalMinutes)}</strong></div>
        </div>
      </section>

      <section>
        <div className="section-title"><span className="eyebrow">CALCULATION TRACE</span><h3>这张盘怎么来的</h3></div>
        <div className="trace-steps">
          {chart.trace.map((step) => (
            <details key={step.id} open={step.id === 'rules'}>
              <summary><strong>{step.title}</strong><span>{step.summary}</span></summary>
              <ul>{step.details.map((detail) => <li key={detail}>{detail}</li>)}</ul>
            </details>
          ))}
        </div>
      </section>

      <section>
        <div className="section-title"><span className="eyebrow">REPRODUCIBILITY</span><h3>版本与复现</h3></div>
        <dl className="engine-meta">
          <div><dt>引擎</dt><dd>{chart.engine.name} v{chart.engine.version}</dd></div>
          <div><dt>排盘规则底座</dt><dd>{chart.engine.core} v{chart.engine.coreVersion} · MIT</dd></div>
          <div><dt>规则集 ID</dt><dd>{chart.engine.ruleSetId}</dd></div>
          <div><dt>输入哈希</dt><dd className="mono">{chart.engine.inputHash}</dd></div>
          <div><dt>导出结构</dt><dd>schema v{chart.schemaVersion} · 含完整输入、盘面、运限与 trace</dd></div>
        </dl>
      </section>

      <section className="prototype-limits">
        <div className="section-title"><span className="eyebrow">KNOWN LIMITS</span><h3>原型边界</h3></div>
        <ul>
          <li>安星、庙旺与四化由 iztro 2.6.5 提供；当前是规则适配与回归验证，<strong>尚未完成三套独立引擎的逐项零差异验证</strong>。</li>
          <li>均时差采用 NOAA 分钟级近似；夏令时自动规则只覆盖中国 1986–1991 年，海外出生地需手工确认历史时区。</li>
          <li>时间不确定模式用于比较候选盘，不是定盘结论；事件校准属于后续 P1。</li>
          <li>本页只呈现结构化盘面，不生成命运断言，也不替代医疗、法律或投资等专业意见。</li>
        </ul>
      </section>
    </div>
  );
}
