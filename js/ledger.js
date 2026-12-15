/* 收支与欠款：两个 tab 的数据渲染与账龄计算 */
(function () {
  const App = window.App;
  if (!App.isBoss) return;

  const money = function (n) { return '¥ ' + Number(n).toLocaleString('zh-CN'); };

  function startOfToday() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function daysSince(dateStr) {
    const d = new Date(dateStr);
    return Math.floor((startOfToday() - d) / (24 * 60 * 60 * 1000));
  }

  /* ---------- 项目收支 ---------- */
  const income = ZZ.load('income').slice().sort(function (a, b) {
    return a.date < b.date ? 1 : -1;
  });

  const statusClass = { '已结清': 'tag-success', '未付': 'tag-danger', '定金': 'tag-warning' };

  document.getElementById('incomeBody').innerHTML = income.map(function (item) {
    return '<tr>' +
      '<td>' + item.date + '</td>' +
      '<td>' + item.customer + '</td>' +
      '<td>' + item.category + '</td>' +
      '<td class="num">' + money(item.amount) + '</td>' +
      '<td class="num">' + money(item.cost) + '</td>' +
      '<td><span class="tag ' + (statusClass[item.status] || 'tag-neutral') + '">' + item.status + '</span></td>' +
    '</tr>';
  }).join('');

  const incomeSum = income.reduce(function (sum, i) { return sum + i.amount; }, 0);
  const costSum = income.reduce(function (sum, i) { return sum + i.cost; }, 0);
  document.getElementById('incomeSum').textContent =
    '合计收入 ' + money(incomeSum) + '，合计成本 ' + money(costSum) + '，毛利 ' + money(incomeSum - costSum);

  /* ---------- 往来欠款 ---------- */
  const debts = ZZ.load('debts');

  function renderDebts(type, tbodyId) {
    const list = debts.filter(function (d) { return d.type === type; });
    document.getElementById(tbodyId).innerHTML = list.map(function (d) {
      const days = daysSince(d.since);
      const over = days > 30;
      const color = over ? 'var(--color-danger)' : 'var(--color-warning)';
      const tagCls = over ? 'tag-danger' : 'tag-warning';
      return '<tr>' +
        '<td>' + d.name + '</td>' +
        '<td class="num">' + money(d.amount) + '</td>' +
        '<td>' + d.since + '</td>' +
        '<td class="num" style="color: ' + color + '; font-weight: 500;">' + days + ' 天</td>' +
        '<td><span class="tag ' + tagCls + '">' + (over ? '超 30 天' : '30 天内') + '</span></td>' +
      '</tr>';
    }).join('');
  }

  renderDebts('客户尾款', 'debtCustomerBody');
  renderDebts('供应商垫款', 'debtSupplierBody');

  const customerSum = debts.filter(function (d) { return d.type === '客户尾款'; })
    .reduce(function (s, d) { return s + d.amount; }, 0);
  const supplierSum = debts.filter(function (d) { return d.type === '供应商垫款'; })
    .reduce(function (s, d) { return s + d.amount; }, 0);
  document.getElementById('debtSum').textContent =
    '客户尾款合计 ' + money(customerSum) + '，供应商垫款合计 ' + money(supplierSum);

  /* ---------- 双 tab ---------- */
  const tabIncome = document.getElementById('tabIncome');
  const tabDebt = document.getElementById('tabDebt');
  const panelIncome = document.getElementById('panelIncome');
  const panelDebt = document.getElementById('panelDebt');

  tabIncome.addEventListener('click', function () {
    tabIncome.classList.add('is-active');
    tabDebt.classList.remove('is-active');
    panelIncome.hidden = false;
    panelDebt.hidden = true;
  });

  tabDebt.addEventListener('click', function () {
    tabDebt.classList.add('is-active');
    tabIncome.classList.remove('is-active');
    panelDebt.hidden = false;
    panelIncome.hidden = true;
  });

  // 支持 ledger.html#debt 直接打开欠款页签，方便演示与测试
  if (window.location.hash === '#debt') {
    tabDebt.click();
  }
})();
