/* 首页总览：统计数字由接口层计算，页面只负责渲染 */
(function () {
  const App = window.App;
  const money = function (n) { return '¥ ' + Number(n).toLocaleString('zh-CN'); };

  Api.overview().then(function (data) {
    const cards = [
      { label: '本月成交', value: money(data.monthIncome) },
      { label: '待收尾款', value: money(data.receivable), danger: true }
    ];

    if (App.isBoss) {
      cards.push({ label: '本月利润', value: money(data.monthProfit), success: true });
      cards.push({ label: '逾期任务', value: data.overdueCount + ' 项', danger: data.overdueCount > 0 });
    } else {
      cards.push({ label: '我的待办', value: data.myTodoCount + ' 项' });
    }

    document.getElementById('statGrid').innerHTML = cards.map(function (c) {
      const cls = c.danger ? ' is-danger' : (c.success ? ' is-success' : '');
      return '<div class="stat-card">' +
        '<p class="stat-label">' + c.label + '</p>' +
        '<p class="stat-value' + cls + '">' + c.value + '</p>' +
      '</div>';
    }).join('');

    const reminder = document.getElementById('reminder');
    if (data.overdueCount > 0) {
      reminder.hidden = false;
      reminder.innerHTML =
        '<span>有 ' + data.overdueCount + ' 项任务已逾期：' +
        data.overdueList.slice(0, 3).map(function (t) { return escapeHtml(t.project) + ' · ' + escapeHtml(t.task); }).join('，') +
        '</span>' +
        '<a class="btn btn-sm" href="todo.html">去处理</a>';
    } else {
      reminder.hidden = true;
    }
  }).catch(function (error) {
    document.getElementById('statGrid').innerHTML =
      '<div class="empty">加载失败：' + escapeHtml(error.message) + '</div>';
  });

  document.getElementById('roleHint').textContent =
    App.user.account + '（' + App.user.roleText + '）';
})();
