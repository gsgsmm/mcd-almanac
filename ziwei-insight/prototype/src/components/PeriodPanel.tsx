import type { CandidateChart, ChartResult } from '../engine/types';

export function PeriodPanel({ chart }: { chart: ChartResult }) {
  const decadalPalace = chart.palaces[chart.decadal.index];
  const yearlyPalace = chart.palaces[chart.yearly.index];
  return (
    <div className="period-layout">
      <section className="period-summary">
        <div className="section-title"><span className="eyebrow">PERIODS</span><h3>{chart.targetYear} 年运限</h3></div>
        <div className="period-cards">
          <article>
            <span>当前大限</span>
            <strong>{chart.decadal.heavenlyStem}{chart.decadal.earthlyBranch}</strong>
            <p>{decadalPalace.name} · {decadalPalace.heavenlyStem}{decadalPalace.earthlyBranch}宫</p>
            <small>{decadalPalace.decadal.range[0]}–{decadalPalace.decadal.range[1]} 虚岁</small>
          </article>
          <article>
            <span>{chart.targetYear} 流年</span>
            <strong>{chart.yearly.heavenlyStem}{chart.yearly.earthlyBranch}</strong>
            <p>流年命宫 · {yearlyPalace.heavenlyStem}{yearlyPalace.earthlyBranch}宫</p>
            <small>虚岁 {chart.nominalAge}</small>
          </article>
        </div>
      </section>

      <section className="transform-section">
        <div className="section-title"><span className="eyebrow">FOUR TRANSFORMATIONS</span><h3>四化落宫</h3></div>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead><tr><th>口径</th><th>星曜</th><th>四化</th><th>落入本命宫位</th></tr></thead>
            <tbody>
              {chart.transformations.map((item, index) => {
                const palace = item.palaceIndex === null ? null : chart.palaces[item.palaceIndex];
                return (
                  <tr key={`${item.scope}-${item.star}-${item.mutagen}-${index}`}>
                    <td>{item.scope}</td><td><strong>{item.star}</strong></td>
                    <td><span className={`mutagen-badge mutagen-${item.mutagen}`}>{item.mutagen}</span></td>
                    <td>{item.palaceName}{palace ? ` · ${palace.heavenlyStem}${palace.earthlyBranch}` : ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="decadal-section">
        <div className="section-title"><span className="eyebrow">12 DECADES</span><h3>十二宫大限</h3></div>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead><tr><th>本命宫</th><th>干支</th><th>大限虚岁</th><th>状态</th></tr></thead>
            <tbody>
              {[...chart.palaces].sort((a, b) => a.decadal.range[0] - b.decadal.range[0]).map((palace) => (
                <tr key={palace.index} className={chart.decadal.index === palace.index ? 'active-row' : ''}>
                  <td><strong>{palace.name}</strong> · {palace.earthlyBranch}</td>
                  <td>{palace.decadal.heavenlyStem}{palace.decadal.earthlyBranch}</td>
                  <td>{palace.decadal.range[0]}–{palace.decadal.range[1]}</td>
                  <td>{chart.decadal.index === palace.index ? `${chart.targetYear} 所在大限` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="panel-note">运限查询锚点固定为所选年份的 6 月 15 日，只取年度信息；本命盘不会随年份改变。</p>
    </div>
  );
}

export function CandidateList({ candidates, selectedHash, onSelect }: {
  candidates: CandidateChart[];
  selectedHash?: string;
  onSelect: (candidate: CandidateChart) => void;
}) {
  if (!candidates.length) return null;
  return (
    <section className="candidate-section">
      <div className="section-title">
        <span className="eyebrow">BIRTH TIME UNCERTAIN</span>
        <h3>13 张候选盘</h3>
        <p>每张盘使用该时辰中段作为代表时间，再独立做真太阳时校正。点击比较；不要仅凭“看起来像”直接定盘。</p>
      </div>
      <div className="candidate-grid">
        {candidates.map((candidate) => {
          const { chart } = candidate;
          const ming = chart.palaces.find((palace) => palace.name === '命宫');
          return (
            <button
              type="button"
              key={candidate.chart.engine.inputHash}
              className={selectedHash === chart.engine.inputHash ? 'active' : ''}
              onClick={() => onSelect(candidate)}
            >
              <span>{chart.time}</span>
              <strong>命宫 {chart.earthlyBranchOfSoulPalace} · {chart.fiveElementsClass}</strong>
              <small>代表时间 {candidate.representativeTime} → {chart.correction.correctedTime}</small>
              <p>{ming?.majorStars.map((star) => star.name).join('、') || '命宫无主星'}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
