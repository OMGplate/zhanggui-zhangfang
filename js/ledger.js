/* 收支与欠款：数据通过 Api.ledger 取，页面只负责渲染与筛选 */
(function () {
  const App = window.App;
  if (!App.isBoss) return;

  const money = function (n) { return '¥ ' + Number(n).toLocaleString('zh-CN'); };
  const Search = document.getElementById('searchInput');

  let keyword = '';
  let allIncome = [];
  let allDebts = [];

  function startOfToday() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function daysSince(dateStr) {
    const d = new Date(dateStr);
    return Math.floor((startOfToday() - d) / (24 * 60 * 60 * 1000));
  }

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

  const params = new URLSearchParams(location.search);
  if (params.get('tab') === 'debt' || window.location.hash === '#debt') {
    tabDebt.click();
  }

  /* ---------- 渲染 ---------- */
  const statusClass = { '已结清': 'tag-success', '未付': 'tag-danger', '定金': 'tag-warning' };

  function renderIncome(income) {
    if (income.length === 0) {
      document.getElementById('incomeBody').innerHTML =
        '<tr><td colspan="6" class="empty">没有找到匹配的流水，换个词试试</td></tr>';
    } else {
      document.getElementById('incomeBody').innerHTML = income.map(function (item) {
        return '<tr>' +
          '<td>' + escapeHtml(item.date) + '</td>' +
          '<td>' + escapeHtml(item.customer) + '</td>' +
          '<td>' + escapeHtml(item.category) + '</td>' +
          '<td class="num">' + money(item.amount) + '</td>' +
          '<td class="num">' + money(item.cost) + '</td>' +
          '<td><span class="tag ' + (statusClass[item.status] || 'tag-neutral') + '">' + escapeHtml(item.status) + '</span></td>' +
        '</tr>';
      }).join('');
    }

    const incomeSum = income.reduce(function (sum, i) { return sum + i.amount; }, 0);
    const costSum = income.reduce(function (sum, i) { return sum + i.cost; }, 0);
    document.getElementById('incomeSum').textContent =
      '合计收入 ' + money(incomeSum) + '，合计成本 ' + money(costSum) + '，毛利 ' + money(incomeSum - costSum);
  }

  function renderDebts(debts, type, tbodyId) {
    const list = debts.filter(function (d) { return d.type === type; });
    if (list.length === 0) {
      document.getElementById(tbodyId).innerHTML =
        '<tr><td colspan="5" class="empty">没有找到匹配的欠款，换个词试试</td></tr>';
      return;
    }
    document.getElementById(tbodyId).innerHTML = list.map(function (d) {
      const days = daysSince(d.since);
      const over = days > 30;
      const color = over ? 'var(--color-danger)' : 'var(--color-warning)';
      const tagCls = over ? 'tag-danger' : 'tag-warning';
      return '<tr>' +
        '<td>' + escapeHtml(d.name) + '</td>' +
        '<td class="num">' + money(d.amount) + '</td>' +
        '<td>' + escapeHtml(d.since) + '</td>' +
        '<td class="num" style="color: ' + color + '; font-weight: 500;">' + days + ' 天</td>' +
        '<td><span class="tag ' + tagCls + '">' + (over ? '超 30 天' : '30 天内') + '</span></td>' +
      '</tr>';
    }).join('');
  }

  function renderDebtSum(debts) {
    const customerSum = debts.filter(function (d) { return d.type === '客户尾款'; })
      .reduce(function (s, d) { return s + d.amount; }, 0);
    const supplierSum = debts.filter(function (d) { return d.type === '供应商垫款'; })
      .reduce(function (s, d) { return s + d.amount; }, 0);
    document.getElementById('debtSum').textContent =
      '客户尾款合计 ' + money(customerSum) + '，供应商垫款合计 ' + money(supplierSum);
  }

  function render() {
    const income = allIncome.filter(function (item) {
      return keyword === '' ||
        (item.date + ' ' + item.customer + ' ' + item.category + ' ' + item.amount + ' ' + item.status)
          .toLowerCase().indexOf(keyword) !== -1;
    });
    const debts = allDebts.filter(function (d) {
      return keyword === '' ||
        (d.name + ' ' + d.type + ' ' + d.amount + ' ' + d.since)
          .toLowerCase().indexOf(keyword) !== -1;
    });

    renderIncome(income);
    renderDebts(debts, '客户尾款', 'debtCustomerBody');
    renderDebts(debts, '供应商垫款', 'debtSupplierBody');
    renderDebtSum(debts);
  }

  Search.addEventListener('input', function () {
    keyword = Search.value.trim().toLowerCase();
    render();
  });

  // 支持从全局搜索带 ?q= 进来自动筛选
  const fromUrl = params.get('q');
  if (fromUrl) {
    Search.value = fromUrl;
    keyword = fromUrl.trim().toLowerCase();
  }

  Promise.all([Api.ledger.income(), Api.ledger.debts()])
    .then(function (result) {
      allIncome = result[0];
      allDebts = result[1];
      render();
    })
    .catch(function (error) {
      document.getElementById('incomeBody').innerHTML =
        '<tr><td colspan="6" class="empty">加载失败：' + escapeHtml(error.message) + '</td></tr>';
    });
})();
