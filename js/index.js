/* 首页总览：所有数字都从 data.js 的数据算出来 */
(function () {
  const App = window.App;
  const money = function (n) { return '¥ ' + Number(n).toLocaleString('zh-CN'); };

  const income = ZZ.load('income');
  const debts = ZZ.load('debts');
  const todos = ZZ.load('todos');
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const monthIncome = income.reduce(function (sum, item) { return sum + item.amount; }, 0);
  const monthProfit = income.reduce(function (sum, item) { return sum + (item.amount - item.cost); }, 0);
  const receivable = debts.filter(function (d) { return d.type === '客户尾款'; })
    .reduce(function (sum, d) { return sum + d.amount; }, 0);

  function isOverdue(todo) {
    return !todo.done && new Date(todo.due) < today;
  }
  const overdue = todos.filter(isOverdue);
  const myTodos = todos.filter(function (t) {
    return t.owner === App.user.account && !t.done;
  });

  const cards = [
    { label: '本月成交', value: money(monthIncome) },
    { label: '待收尾款', value: money(receivable), danger: true }
  ];
  if (App.isBoss) {
    cards.push({ label: '本月利润', value: money(monthProfit), success: true });
    cards.push({ label: '逾期任务', value: overdue.length + ' 项', danger: overdue.length > 0 });
  } else {
    cards.push({ label: '我的待办', value: myTodos.length + ' 项' });
  }

  document.getElementById('statGrid').innerHTML = cards.map(function (c) {
    const cls = c.danger ? ' is-danger' : (c.success ? ' is-success' : '');
    return '<div class="stat-card">' +
      '<p class="stat-label">' + c.label + '</p>' +
      '<p class="stat-value' + cls + '">' + c.value + '</p>' +
    '</div>';
  }).join('');

  if (overdue.length > 0) {
    const reminder = document.getElementById('reminder');
    reminder.hidden = false;
    reminder.innerHTML =
      '<span>有 ' + overdue.length + ' 项任务已逾期：' +
      overdue.slice(0, 3).map(function (t) { return t.project + ' · ' + t.task; }).join('，') +
      '</span>' +
      '<a class="btn btn-sm" href="todo.html">去处理</a>';
  }

  document.getElementById('roleHint').textContent =
    App.user.account + '（' + App.user.roleText + '）';
})();
