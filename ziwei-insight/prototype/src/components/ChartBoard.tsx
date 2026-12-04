import { BRANCH_GRID } from '../engine/presets';
import type { ChartResult, PalaceData, StarData } from '../engine/types';

interface ChartBoardProps {
  chart: ChartResult;
  selectedIndex: number;
  onSelect: (index: number) => void;
}

function StarText({ star }: { star: StarData }) {
  return (
    <span className={`star-text ${star.mutagen ? `mutagen-${star.mutagen}` : ''}`}>
      {star.name}
      {star.brightness && <sup>{star.brightness}</sup>}
      {star.mutagen && <b>{star.mutagen}</b>}
    </span>
  );
}

export function ChartBoard({ chart, selectedIndex, onSelect }: ChartBoardProps) {
  const related = new Set([
    selectedIndex,
    (selectedIndex + 4) % 12,
    (selectedIndex + 8) % 12,
    (selectedIndex + 6) % 12,
  ]);
  const palaceFor = (branch: string) => chart.palaces.find((palace) => palace.earthlyBranch === branch);

  return (
    <div className="chart-scroll">
      <div className="chart-board" aria-label="紫微斗数十二宫命盘">
        {BRANCH_GRID.map((branch, gridIndex) => {
          if (!branch) {
            if (gridIndex !== 5) return null;
            return (
              <div className="chart-center" key="center">
                <span className="eyebrow">ZIWEI INNERVIEW · P0</span>
                <h2>{chart.input.name || '未命名命盘'}</h2>
                <p>{chart.lunarDate}</p>
                <p>{chart.chineseDate}</p>
                <div className="center-tags">
                  <span>{chart.fiveElementsClass}</span>
                  <span>命宫 {chart.earthlyBranchOfSoulPalace}</span>
                  <span>身宫 {chart.earthlyBranchOfBodyPalace}</span>
                </div>
                <dl>
                  <div><dt>真太阳时</dt><dd>{chart.correction.correctedSolar}</dd></div>
                  <div><dt>时辰</dt><dd>{chart.time} · {chart.timeRange}</dd></div>
                  <div><dt>运限</dt><dd>{chart.targetYear} 年 · 虚岁 {chart.nominalAge}</dd></div>
                  <div><dt>命主 / 身主</dt><dd>{chart.soul} / {chart.body}</dd></div>
                </dl>
              </div>
            );
          }
          const palace = palaceFor(branch);
          if (!palace) return null;
          const classes = [
            'palace-cell',
            selectedIndex === palace.index ? 'selected' : '',
            related.has(palace.index) && selectedIndex !== palace.index ? 'related' : '',
            chart.decadal.index === palace.index ? 'active-decadal' : '',
            chart.yearly.index === palace.index ? 'active-yearly' : '',
          ].filter(Boolean).join(' ');
          return (
            <button
              type="button"
              className={classes}
              key={branch}
              onClick={() => onSelect(palace.index)}
              aria-label={`${palace.name}，${palace.heavenlyStem}${palace.earthlyBranch}宫`}
            >
              <span className="palace-topline">
                <span className="palace-name">{palace.name}</span>
                <span className="palace-badges">
                  {palace.isBodyPalace && <i>身</i>}
                  {palace.isOriginalPalace && <i className="origin">因</i>}
                  {chart.decadal.index === palace.index && <i className="decadal">限</i>}
                  {chart.yearly.index === palace.index && <i className="yearly">年</i>}
                </span>
              </span>
              <span className="major-stars">
                {palace.majorStars.length ? palace.majorStars.map((star) => <StarText key={star.name} star={star} />) : <em>借星安宫</em>}
              </span>
              <span className="minor-stars">
                {palace.minorStars.slice(0, 4).map((star) => <span key={star.name}>{star.name}{star.mutagen || ''}</span>)}
              </span>
              <span className="palace-footer">
                <b>{palace.heavenlyStem}{palace.earthlyBranch}</b>
                <small>{palace.decadal.range[0]}–{palace.decadal.range[1]} 岁</small>
              </span>
            </button>
          );
        })}
      </div>
      <div className="chart-legend">
        <span><i className="legend-box selected" />当前宫位</span>
        <span><i className="legend-box related" />三方四正</span>
        <span><i className="legend-tag decadal">限</i>当前大限</span>
        <span><i className="legend-tag yearly">年</i>{chart.targetYear} 流年</span>
        <span>禄 / 权 / 科 / 忌按四化着色</span>
      </div>
    </div>
  );
}

interface PalaceDetailsProps {
  chart: ChartResult;
  selectedIndex: number;
  onSelect: (index: number) => void;
}

function StarGroup({ title, stars }: { title: string; stars: StarData[] }) {
  return (
    <div className="star-group">
      <h4>{title}<span>{stars.length}</span></h4>
      {stars.length ? (
        <div className="star-list">
          {stars.map((star, index) => (
            <div className="star-row" key={`${star.name}-${index}`}>
              <strong>{star.name}</strong>
              <span>{star.brightness || '—'}</span>
              <span className={star.mutagen ? `mutagen-text mutagen-${star.mutagen}` : 'muted'}>{star.mutagen || '—'}</span>
            </div>
          ))}
        </div>
      ) : <p className="empty-copy">无</p>}
    </div>
  );
}

export function PalaceDetails({ chart, selectedIndex, onSelect }: PalaceDetailsProps) {
  const palace = chart.palaces[selectedIndex];
  if (!palace) return null;
  const related: { label: string; palace: PalaceData }[] = [
    { label: '本宫', palace },
    { label: '对宫', palace: chart.palaces[(selectedIndex + 6) % 12] },
    { label: '三合', palace: chart.palaces[(selectedIndex + 4) % 12] },
    { label: '三合', palace: chart.palaces[(selectedIndex + 8) % 12] },
  ];
  return (
    <section className="palace-details">
      <div className="details-heading">
        <div><span className="eyebrow">PALACE DETAIL</span><h3>{palace.name} · {palace.heavenlyStem}{palace.earthlyBranch}宫</h3></div>
        <div className="detail-tags">{palace.isBodyPalace && <span>身宫</span>}{palace.isOriginalPalace && <span>来因宫</span>}</div>
      </div>
      <div className="related-palaces">
        {related.map(({ label, palace: item }) => (
          <button type="button" key={`${label}-${item.index}`} onClick={() => onSelect(item.index)}>
            <small>{label}</small><strong>{item.name}</strong><span>{item.heavenlyStem}{item.earthlyBranch}</span>
          </button>
        ))}
      </div>
      <div className="palace-meta-grid">
        <div><span>大限</span><strong>{palace.decadal.range[0]}–{palace.decadal.range[1]} 岁 · {palace.decadal.heavenlyStem}{palace.decadal.earthlyBranch}</strong></div>
        <div><span>长生十二神</span><strong>{palace.changsheng12}</strong></div>
        <div><span>博士十二神</span><strong>{palace.boshi12}</strong></div>
        <div><span>小限虚岁</span><strong>{palace.ages.join('、')}</strong></div>
      </div>
      <div className="star-groups">
        <StarGroup title="主星" stars={palace.majorStars} />
        <StarGroup title="辅星" stars={palace.minorStars} />
        <StarGroup title="杂曜" stars={palace.adjectiveStars} />
      </div>
    </section>
  );
}
