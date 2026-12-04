import { useEffect, useState } from 'react';
import { BirthForm } from './components/BirthForm';
import { ChartBoard, PalaceDetails } from './components/ChartBoard';
import { CandidateList, PeriodPanel } from './components/PeriodPanel';
import { TracePanel } from './components/TracePanel';
import { buildCandidateCharts, buildChart } from './engine/chart';
import { createDefaultInput } from './engine/presets';
import type { BirthInput, CandidateChart, ChartResult } from './engine/types';

const STORAGE_KEY = 'ziwei-innerview-p0-input';
type Tab = 'chart' | 'periods' | 'trace';

function loadInput(): BirthInput {
  const fallback = createDefaultInput();
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return fallback;
    const parsed = JSON.parse(stored) as Partial<BirthInput>;
    return { ...fallback, ...parsed, rules: { ...fallback.rules, ...parsed.rules } };
  } catch {
    return fallback;
  }
}

export default function App() {
  const [input, setInput] = useState<BirthInput>(loadInput);
  const [chart, setChart] = useState<ChartResult | null>(null);
  const [candidates, setCandidates] = useState<CandidateChart[]>([]);
  const [selectedPalace, setSelectedPalace] = useState(0);
  const [tab, setTab] = useState<Tab>('chart');
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);

  const calculate = () => {
    try {
      setError('');
      if (input.timeUnknown) {
        const result = buildCandidateCharts(input);
        setCandidates(result);
        const first = result[0]?.chart ?? null;
        setChart(first);
        setSelectedPalace(first?.palaces.find((palace) => palace.name === '命宫')?.index ?? 0);
      } else {
        const result = buildChart(input);
        setChart(result);
        setCandidates([]);
        setSelectedPalace(result.palaces.find((palace) => palace.name === '命宫')?.index ?? 0);
      }
      setDirty(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '排盘失败，请检查输入。');
    }
  };

  useEffect(() => { calculate(); }, []);
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(input)); } catch { /* 隐私模式下仍可使用，只是不保存 */ }
  }, [input]);

  const updateInput = (next: BirthInput) => {
    setInput(next);
    setDirty(true);
  };

  const exportChart = () => {
    if (!chart) return;
    const blob = new Blob([JSON.stringify(chart, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${chart.input.name || 'ziwei-chart'}-${chart.engine.inputHash}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <div className="brand-mark">紫</div>
          <div><h1>紫微内观</h1><span>个人命盘工作台 · P0 工程原型</span></div>
        </div>
        <div className="header-status">
          <span className="local-badge">LOCAL FIRST</span>
          <span>核心 iztro 2.6.5</span>
          <button type="button" className="secondary-button" onClick={exportChart} disabled={!chart}>导出 JSON</button>
        </div>
      </header>

      <div className="workspace">
        <aside className="sidebar">
          <BirthForm
            input={input}
            onChange={updateInput}
            onCalculate={calculate}
            onReset={() => updateInput({ ...createDefaultInput(), targetYear: new Date().getFullYear() })}
            error={error}
          />
        </aside>

        <main className="main-content">
          {chart ? (
            <>
              <div className="content-heading">
                <div>
                  <span className="eyebrow">CURRENT ASTROLABE</span>
                  <h2>{chart.input.name || '未命名命盘'}</h2>
                  <p>{chart.solarDate} · {chart.time} · {chart.gender} · {chart.input.place}</p>
                </div>
                <div className="hash-block">
                  {dirty && <span className="stale-badge">输入已修改，当前仍是旧盘</span>}
                  <span>INPUT HASH</span><strong>{chart.engine.inputHash}</strong>
                </div>
              </div>

              <CandidateList
                candidates={candidates}
                selectedHash={chart.engine.inputHash}
                onSelect={(candidate) => {
                  setChart(candidate.chart);
                  setSelectedPalace(candidate.chart.palaces.find((palace) => palace.name === '命宫')?.index ?? 0);
                  setTab('chart');
                }}
              />

              <nav className="content-tabs" aria-label="命盘视图">
                <button type="button" className={tab === 'chart' ? 'active' : ''} onClick={() => setTab('chart')}>命盘与宫位</button>
                <button type="button" className={tab === 'periods' ? 'active' : ''} onClick={() => setTab('periods')}>四化与运限</button>
                <button type="button" className={tab === 'trace' ? 'active' : ''} onClick={() => setTab('trace')}>计算依据</button>
              </nav>

              {tab === 'chart' && (
                <div className="chart-view">
                  <ChartBoard chart={chart} selectedIndex={selectedPalace} onSelect={setSelectedPalace} />
                  <PalaceDetails chart={chart} selectedIndex={selectedPalace} onSelect={setSelectedPalace} />
                </div>
              )}
              {tab === 'periods' && <PeriodPanel chart={chart} />}
              {tab === 'trace' && <TracePanel chart={chart} />}
            </>
          ) : (
            <div className="empty-state">
              <span className="eyebrow">READY</span><h2>输入出生信息，生成第一张可核对的盘</h2>
              <p>排盘在本地完成。若时间不确定，可先比较 13 张候选盘。</p>
            </div>
          )}
        </main>
      </div>
      <footer className="app-footer">
        <span>紫微内观 P0 · 盘面数据可追溯、可导出</span>
        <span>工程原型 · 尚未完成三独立引擎交叉验证</span>
      </footer>
    </div>
  );
}
