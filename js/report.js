/* 年度报表：按品类汇总收入/成本/利润，画饼图和柱状图；CDN 加载失败时退回 CSS 条形图 */
(function () {
  const App = window.App;
  if (!App.isBoss) return;

  const money = function (n) { return '¥ ' + Number(n).toLocaleString('zh-CN'); };
  const income = ZZ.load('income');

  // 按品类汇总
  const map = {};
  income.forEach(function (item) {
    if (!map[item.category]) {
      map[item.category] = { name: item.category, revenue: 0, cost: 0 };
    }
    map[item.category].revenue += item.amount;
    map[item.category].cost += item.cost;
  });

  let rows = Object.keys(map).map(function (key) {
    const item = map[key];
    item.profit = item.revenue - item.cost;
    return item;
  });
  rows.sort(function (a, b) { return b.revenue - a.revenue; });

  // 超过 6 类，其余归「其他」
  if (rows.length > 6) {
    const head = rows.slice(0, 6);
    const rest = rows.slice(6).reduce(function (acc, item) {
      acc.revenue += item.revenue;
      acc.cost += item.cost;
      acc.profit += item.profit;
      return acc;
    }, { name: '其他', revenue: 0, cost: 0, profit: 0 });
    head.push(rest);
    rows = head;
  }

  const totalRevenue = rows.reduce(function (s, r) { return s + r.revenue; }, 0);
  const totalCost = rows.reduce(function (s, r) { return s + r.cost; }, 0);
  const totalProfit = totalRevenue - totalCost;
  const margin = totalRevenue > 0 ? (totalProfit / totalRevenue * 100).toFixed(1) : '0.0';

  document.getElementById('reportStats').innerHTML =
    '<div class="stat-card"><p class="stat-label">年度收入</p><p class="stat-value">' + money(totalRevenue) + '</p></div>' +
    '<div class="stat-card"><p class="stat-label">年度成本</p><p class="stat-value">' + money(totalCost) + '</p></div>' +
    '<div class="stat-card"><p class="stat-label">净利润</p><p class="stat-value is-success">' + money(totalProfit) + '</p></div>' +
    '<div class="stat-card"><p class="stat-label">毛利率</p><p class="stat-value">' + margin + '%</p></div>';

  const COLORS = ['#1F4E79', '#5B8FF9', '#A8C6E5'];

  function drawWithECharts() {
    const pie = echarts.init(document.getElementById('pieChart'));
    pie.setOption({
      color: COLORS,
      tooltip: { trigger: 'item', formatter: '{b}：{c} 元（{d}%）' },
      legend: { bottom: 0, textStyle: { fontSize: 12 } },
      series: [{
        type: 'pie',
        radius: ['40%', '68%'],
        center: ['50%', '44%'],
        avoidLabelOverlap: true,
        label: { formatter: '{b}\n{d}%', fontSize: 12 },
        data: rows.map(function (r) { return { name: r.name, value: r.profit }; })
      }]
    });

    const bar = echarts.init(document.getElementById('barChart'));
    bar.setOption({
      color: [COLORS[0]],
      tooltip: { trigger: 'axis', formatter: function (p) { return p[0].name + '：' + p[0].value + ' 元'; } },
      grid: { left: 48, right: 16, top: 24, bottom: 40 },
      xAxis: { type: 'category', data: rows.map(function (r) { return r.name; }), axisLabel: { fontSize: 12 } },
      yAxis: { type: 'value', axisLabel: { fontSize: 12 } },
      series: [{
        type: 'bar',
        barMaxWidth: 36,
        data: rows.map(function (r) { return r.revenue; })
      }]
    });

    window.addEventListener('resize', function () {
      pie.resize();
      bar.resize();
    });
  }

  // 退路：CDN 不可用时用 CSS 条形图，保证页面永远能看
  function drawFallback() {
    function barHtml(title, list, maxValue, suffix) {
      return '<div class="bar-list">' + list.map(function (item) {
        const percent = maxValue > 0 ? Math.round(item.value / maxValue * 100) : 0;
        return '<div class="bar-row">' +
          '<span>' + item.name + '</span>' +
          '<span class="bar-track"><span class="bar-fill" style="width: ' + percent + '%;"></span></span>' +
          '<span style="text-align: right;">' + item.value + suffix + '</span>' +
        '</div>';
      }).join('') + '</div>';
    }

    const maxProfit = Math.max.apply(null, rows.map(function (r) { return r.profit; }));
    const maxRevenue = Math.max.apply(null, rows.map(function (r) { return r.revenue; }));

    document.getElementById('pieChart').innerHTML =
      barHtml('利润', rows.map(function (r) { return { name: r.name, value: r.profit }; }), maxProfit, ' 元') +
      '<p class="note" style="margin-top: 12px;">（ECharts 加载失败，已退回 CSS 条形图）</p>';
    document.getElementById('barChart').innerHTML =
      barHtml('收入', rows.map(function (r) { return { name: r.name, value: r.revenue }; }), maxRevenue, ' 元');
  }

  if (typeof echarts === 'undefined') {
    drawFallback();
  } else {
    try {
      drawWithECharts();
    } catch (error) {
      drawFallback();
    }
  }

  document.getElementById('exportBtn').addEventListener('click', function () {
    alert('模拟演示：真实项目里这里会导出 Excel / CSV。');
  });
})();
