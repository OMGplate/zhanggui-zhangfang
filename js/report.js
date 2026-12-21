/* 年度报表：汇总数据来自 Api.report，页面负责统计卡与画图 */
(function () {
  const App = window.App;
  if (!App.isBoss) return;

  const money = function (n) { return '¥ ' + Number(n).toLocaleString('zh-CN'); };
  const COLORS = ['#C98A3C', '#7DB35A', '#5A9BD4'];
  const FONT = 'Fusion Pixel, PingFang SC, Microsoft YaHei, sans-serif';

  function renderCharts(rows) {
    if (typeof echarts === 'undefined') {
      drawFallback(rows);
      return;
    }
    try {
      const pie = echarts.init(document.getElementById('pieChart'));
      pie.setOption({
        color: COLORS,
        textStyle: { fontFamily: FONT },
        tooltip: { trigger: 'item', formatter: function (p) { return escapeHtml(p.name) + '：' + p.value + ' 元（' + p.percent + '%）'; } },
        legend: { bottom: 0, textStyle: { fontSize: 14 } },
        series: [{
          type: 'pie',
          radius: ['40%', '68%'],
          center: ['50%', '44%'],
          avoidLabelOverlap: true,
          label: { formatter: '{b}\n{d}%', fontSize: 14 },
          data: rows.map(function (r) { return { name: r.name, value: r.profit }; })
        }]
      });

      const bar = echarts.init(document.getElementById('barChart'));
      bar.setOption({
        color: [COLORS[0]],
        textStyle: { fontFamily: FONT },
        tooltip: { trigger: 'axis', formatter: function (p) { return escapeHtml(p[0].name) + '：' + p[0].value + ' 元'; } },
        grid: { left: 48, right: 16, top: 24, bottom: 40 },
        xAxis: { type: 'category', data: rows.map(function (r) { return r.name; }), axisLabel: { fontSize: 14 } },
        yAxis: { type: 'value', axisLabel: { fontSize: 14 } },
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
    } catch (error) {
      drawFallback(rows);
    }
  }

  function drawFallback(rows) {
    function barHtml(list, maxValue) {
      return '<div class="bar-list">' + list.map(function (item) {
        const percent = maxValue > 0 ? Math.round(item.value / maxValue * 100) : 0;
        return '<div class="bar-row">' +
          '<span>' + escapeHtml(item.name) + '</span>' +
          '<span class="bar-track"><span class="bar-fill" style="width: ' + percent + '%;"></span></span>' +
          '<span style="text-align: right;">' + item.value + ' 元</span>' +
        '</div>';
      }).join('') + '</div>';
    }

    const maxProfit = Math.max.apply(null, rows.map(function (r) { return r.profit; }));
    const maxRevenue = Math.max.apply(null, rows.map(function (r) { return r.revenue; }));

    document.getElementById('pieChart').innerHTML =
      barHtml(rows.map(function (r) { return { name: r.name, value: r.profit }; }), maxProfit) +
      '<p class="note" style="margin-top: 12px;">（ECharts 加载失败，已退回 CSS 条形图）</p>';
    document.getElementById('barChart').innerHTML =
      barHtml(rows.map(function (r) { return { name: r.name, value: r.revenue }; }), maxRevenue);
  }

  Api.report.summary()
    .then(function (data) {
      document.getElementById('reportStats').innerHTML =
        '<div class="stat-card"><p class="stat-label">年度收入</p><p class="stat-value">' + money(data.totalRevenue) + '</p></div>' +
        '<div class="stat-card"><p class="stat-label">年度成本</p><p class="stat-value">' + money(data.totalCost) + '</p></div>' +
        '<div class="stat-card"><p class="stat-label">净利润</p><p class="stat-value is-success">' + money(data.totalProfit) + '</p></div>' +
        '<div class="stat-card"><p class="stat-label">毛利率</p><p class="stat-value">' + Number(data.margin).toFixed(1) + '%</p></div>';

      renderCharts(data.rows);
    })
    .catch(function (error) {
      document.getElementById('reportStats').innerHTML =
        '<div class="empty">加载失败：' + escapeHtml(error.message) + '</div>';
    });

  document.getElementById('exportBtn').addEventListener('click', function () {
    alert('模拟演示：真实项目里这里会导出 Excel / CSV。');
  });
})();
