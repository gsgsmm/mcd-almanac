// assets/charts.js
(function () {
  var style = getComputedStyle(document.documentElement);
  var accent = style.getPropertyValue('--accent').trim();
  var accent2 = style.getPropertyValue('--accent2').trim();
  var ink = style.getPropertyValue('--ink').trim();
  var muted = style.getPropertyValue('--muted').trim();
  var rule = style.getPropertyValue('--rule').trim();
  var bg2 = style.getPropertyValue('--bg2').trim();
  var jade = style.getPropertyValue('--jade').trim();

  function baseGrid() {
    return { left: 58, right: 32, top: 44, bottom: 44, containLabel: true };
  }

  // --- Chart: market size ---
  var elMarket = document.getElementById('chart-market');
  if (elMarket) {
    var market = echarts.init(elMarket, null, { renderer: 'svg' });
    market.setOption({
      animation: false,
      backgroundColor: 'transparent',
      grid: baseGrid(),
      tooltip: {
        appendToBody: true,
        backgroundColor: '#162044',
        borderColor: 'rgba(201,162,39,.35)',
        textStyle: { color: ink, fontSize: 12 },
        formatter: function (p) { return p[0].axisValue + '<br/>市场规模：' + p[0].value + ' 十亿美元'; }
      },
      xAxis: {
        type: 'category',
        data: ['2024', '2025', '2026E'],
        axisLine: { lineStyle: { color: rule } },
        axisTick: { show: false },
        axisLabel: { color: muted, fontSize: 12, fontFamily: 'GeistMono' }
      },
      yAxis: {
        type: 'value',
        name: '十亿美元',
        nameTextStyle: { color: muted, fontSize: 11, padding: [0, 0, 0, 10] },
        min: 0,
        max: 6.5,
        splitLine: { lineStyle: { color: 'rgba(237,230,214,.08)' } },
        axisLabel: { color: muted, fontSize: 11, fontFamily: 'GeistMono' }
      },
      series: [{
        type: 'bar',
        data: [3.94, 4.73, 5.69],
        barWidth: '42%',
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: accent },
            { offset: 1, color: 'rgba(201,162,39,.28)' }
          ])
        },
        label: {
          show: true,
          position: 'top',
          color: ink,
          fontSize: 13,
          fontFamily: 'GeistMono',
          formatter: '${c}B'
        }
      }]
    });
    window.addEventListener('resize', function () { market.resize(); });
  }

  // --- Chart: rating vs review count ---
  var elRating = document.getElementById('chart-rating');
  if (elRating) {
    var rating = echarts.init(elRating, null, { renderer: 'svg' });
    var ratingData = [
      { name: '文墨天机', value: [16000, 4.9, 50], color: jade },
      { name: '测测', value: [35600, 4.5, 500], color: accent },
      { name: '科技紫微', value: [900, 4.9, 20], color: jade },
      { name: '紫微斗数', value: [32000, 4.8, 200], color: accent2 },
      { name: '易仙紫微', value: [5, 3.6, 1], color: accent2 }
    ];
    rating.setOption({
      animation: false,
      backgroundColor: 'transparent',
      grid: { left: 58, right: 80, top: 44, bottom: 48, containLabel: true },
      tooltip: {
        appendToBody: true,
        backgroundColor: '#162044',
        borderColor: 'rgba(201,162,39,.35)',
        textStyle: { color: ink, fontSize: 12 },
        formatter: function (p) {
          return p.data.name + '<br/>评分：' + p.value[1] + '<br/>评分数量：' + p.value[0].toLocaleString();
        }
      },
      xAxis: {
        type: 'log',
        name: '评分数量（对数）',
        nameTextStyle: { color: muted, fontSize: 11 },
        min: 1,
        max: 100000,
        axisLine: { lineStyle: { color: rule } },
        splitLine: { lineStyle: { color: 'rgba(237,230,214,.06)' } },
        axisLabel: { color: muted, fontSize: 11, fontFamily: 'GeistMono' }
      },
      yAxis: {
        type: 'value',
        name: '评分',
        nameTextStyle: { color: muted, fontSize: 11 },
        min: 3,
        max: 5.2,
        splitLine: { lineStyle: { color: 'rgba(237,230,214,.08)' } },
        axisLabel: { color: muted, fontSize: 11, fontFamily: 'GeistMono' }
      },
      series: [{
        type: 'scatter',
        data: ratingData.map(function (d) {
          return { name: d.name, value: d.value, itemStyle: { color: d.color, opacity: 0.85 } };
        }),
        symbolSize: function (val) {
          var s = Math.sqrt(val[2]) * 5.2;
          return Math.max(14, Math.min(52, s));
        },
        label: {
          show: true,
          position: 'right',
          color: ink,
          fontSize: 11,
          formatter: function (p) { return p.data.name; }
        },
        itemStyle: {
          borderColor: 'rgba(237,230,214,.45)',
          borderWidth: 1
        },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { color: 'rgba(201,162,39,.28)', type: 'dashed' },
          label: { color: muted, fontSize: 10, formatter: '4.5 分' },
          data: [{ yAxis: 4.5 }]
        }
      }]
    });
    window.addEventListener('resize', function () { rating.resize(); });
  }

  // --- Chart: pain intensity ---
  var elPain = document.getElementById('chart-pain');
  if (elPain) {
    var pain = echarts.init(elPain, null, { renderer: 'svg' });
    var painLabels = [
      '排盘 / 日期错误',
      '收费不透明 / 付费墙',
      '解读模板化 / 笼统',
      '看不懂 / 门槛高',
      '隐私 / 数据被改',
      '广告 / 强推送',
      '闪退 / 更新问题',
      '客服缺失'
    ];
    var painValues = [5.0, 5.0, 4.5, 4.0, 3.8, 3.0, 2.8, 2.5];
    pain.setOption({
      animation: false,
      backgroundColor: 'transparent',
      grid: { left: 150, right: 50, top: 30, bottom: 36, containLabel: false },
      tooltip: {
        appendToBody: true,
        backgroundColor: '#162044',
        borderColor: 'rgba(201,162,39,.35)',
        textStyle: { color: ink, fontSize: 12 },
        formatter: function (p) { return p.name + '<br/>痛点强度：' + p.value + ' / 5'; }
      },
      xAxis: {
        type: 'value',
        min: 0,
        max: 5,
        splitLine: { lineStyle: { color: 'rgba(237,230,214,.07)' } },
        axisLabel: { color: muted, fontSize: 11, fontFamily: 'GeistMono' },
        axisLine: { show: false }
      },
      yAxis: {
        type: 'category',
        data: painLabels,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#D6CEBC', fontSize: 11.5 }
      },
      series: [{
        type: 'bar',
        data: painValues.map(function (v, i) {
          return {
            value: v,
            itemStyle: {
              color: i < 3 ? accent2 : (i < 5 ? accent : jade)
            }
          };
        }),
        barWidth: '46%',
        label: {
          show: true,
          position: 'right',
          color: muted,
          fontSize: 11,
          fontFamily: 'GeistMono',
          formatter: '{c}'
        }
      }]
    });
    window.addEventListener('resize', function () { pain.resize(); });
  }
})();
