/* 员工报价页：实时算价 / 成本底线校验 / 成交生成待办 */
(function () {
  const App = window.App;
  const todayStr = function () {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  const addDays = function (n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  const money = function (n) { return '¥ ' + Number(n).toFixed(2); };

  const products = ZZ.load('products');
  const select = document.getElementById('productSelect');
  const unitText = document.getElementById('unitText');
  const priceLabel = document.getElementById('priceLabel');
  const priceValue = document.getElementById('priceValue');
  const qtyInput = document.getElementById('qty');
  const chkUrgent = document.getElementById('chkUrgent');
  const chkBulk = document.getElementById('chkBulk');
  const chkOld = document.getElementById('chkOld');
  const coefText = document.getElementById('coefText');
  const totalText = document.getElementById('totalText');
  const floorRow = document.getElementById('floorRow');
  const floorText = document.getElementById('floorText');
  const profitRow = document.getElementById('profitRow');
  const profitText = document.getElementById('profitText');
  const warnText = document.getElementById('warnText');
  const errorText = document.getElementById('quoteError');
  const dealBtn = document.getElementById('dealBtn');

  select.innerHTML = products.map(function (p) {
    return '<option value="' + p.id + '">' + p.name + '</option>';
  }).join('');

  function currentProduct() {
    return products.find(function (p) { return p.id === select.value; });
  }

  let lastCalc = null;

  function syncProduct() {
    const p = currentProduct();
    unitText.textContent = p.unit;
    priceLabel.textContent = '基准单价（元/' + p.unit + '）';
    priceValue.textContent = money(p.price);
    document.getElementById('hintUrgent').textContent = '×' + p.urgent;
    document.getElementById('hintBulk').textContent = '×' + p.bulk;
    document.getElementById('hintOld').textContent = '×' + p.old;

    // 成本底线与毛利只让老板看到
    const showCost = App.isBoss;
    floorRow.hidden = !showCost;
    profitRow.hidden = !showCost;
  }

  function calc() {
    const p = currentProduct();
    const qty = Number(qtyInput.value);
    const urgent = chkUrgent.checked;
    const bulk = chkBulk.checked;
    const old = chkOld.checked;

    let coef = 1;
    if (urgent) coef *= p.urgent;
    if (bulk) coef *= p.bulk;
    if (old) coef *= p.old;

    const validQty = qty > 0;
    const total = validQty ? Math.round(p.price * qty * coef * 100) / 100 : 0;
    const floor = p.cost * qty;
    const profit = total - floor;
    const below = validQty && total < floor;

    coefText.textContent = '×' + (Math.round(coef * 1000) / 1000);
    totalText.textContent = money(total);
    totalText.classList.toggle('is-danger', below);
    floorText.textContent = money(floor);
    profitText.textContent = money(profit);
    profitText.classList.toggle('is-danger', profit < 0);
    errorText.textContent = '';

    if (!validQty) {
      warnText.textContent = '请输入大于 0 的数量';
      dealBtn.disabled = true;
    } else if (below) {
      warnText.textContent = App.isBoss
        ? '低于成本底线，老板可特批成交'
        : '报价低于成本底线，需老板审批，暂时不能提交';
      dealBtn.disabled = !App.isBoss;
    } else {
      warnText.textContent = '';
      dealBtn.disabled = false;
    }

    lastCalc = { p: p, qty: qty, coef: coef, total: total, floor: floor, below: below, validQty: validQty };
  }

  select.addEventListener('change', function () { syncProduct(); calc(); });
  qtyInput.addEventListener('input', calc);
  chkUrgent.addEventListener('change', calc);
  chkBulk.addEventListener('change', calc);
  chkOld.addEventListener('change', calc);

  document.getElementById('resetBtn').addEventListener('click', function () {
    document.getElementById('customer').value = '';
    qtyInput.value = '';
    chkUrgent.checked = false;
    chkBulk.checked = false;
    chkOld.checked = false;
    document.getElementById('quoteCard').hidden = true;
    calc();
  });

  /* ---------- 成交 ---------- */
  document.getElementById('quoteForm').addEventListener('submit', function (event) {
    event.preventDefault();
    const calcResult = lastCalc;
    if (!calcResult || !calcResult.validQty) {
      errorText.textContent = '请输入大于 0 的数量';
      return;
    }
    if (calcResult.below && !App.isBoss) {
      errorText.textContent = '报价低于成本底线，需老板审批';
      return;
    }

    const p = calcResult.p;
    const qty = calcResult.qty;
    const customer = document.getElementById('customer').value.trim() || '散客';
    const coefParts = [];
    if (chkUrgent.checked) coefParts.push('加急');
    if (chkBulk.checked) coefParts.push('量大');
    if (chkOld.checked) coefParts.push('老客户');

    /* 1. 生成待办 */
    const todos = ZZ.load('todos');
    const base = Math.abs(hashCode(customer + p.name + qty + Date.now())) % 9000 + 1000;
    const project = customer + ' - ' + p.name + ' ' + qty + p.unit;
    const lines = [
      { task: '安排设计', due: addDays(2) },
      { task: '制作生产', due: addDays(5) },
      { task: '收尾款', due: addDays(9) }
    ];
    lines.forEach(function (line, index) {
      todos.push({
        id: 't' + Date.now() + index,
        project: project,
        customer: customer,
        task: line.task,
        owner: 'staff',
        ownerName: '小李',
        due: line.due,
        done: false
      });
    });
    ZZ.save('todos', todos);

    /* 2. 记一笔收支（未付） */
    const income = ZZ.load('income');
    income.push({
      id: 'i' + Date.now(),
      date: todayStr(),
      customer: customer,
      category: p.name,
      amount: calcResult.total,
      cost: Math.round(calcResult.floor * 100) / 100,
      status: '未付'
    });
    ZZ.save('income', income);

    /* 3. 记一笔客户尾款 */
    const debts = ZZ.load('debts');
    debts.push({
      id: 'd' + Date.now(),
      name: customer,
      type: '客户尾款',
      amount: calcResult.total,
      since: todayStr()
    });
    ZZ.save('debts', debts);

    /* 4. 渲染报价单 */
    document.getElementById('quoteBody').innerHTML =
      '<div class="quote-result"><span class="label">单号</span><span style="font-variant-numeric: tabular-nums;">BJ' + base + '</span></div>' +
      '<div class="quote-result"><span class="label">客户</span><span>' + customer + '</span></div>' +
      '<div class="quote-result"><span class="label">品类</span><span>' + p.name + '（按' + p.unit + '）</span></div>' +
      '<div class="quote-result"><span class="label">数量</span><span>' + qty + ' ' + p.unit + '</span></div>' +
      '<div class="quote-result"><span class="label">调整项</span><span>' + (coefParts.length ? coefParts.join(' + ') : '无') + '</span></div>' +
      '<div class="quote-result"><span class="label">合计报价</span><span class="value">' + money(calcResult.total) + '</span></div>' +
      '<p class="note" style="margin-top: 12px;">已自动生成 ' + lines.length + ' 条待办：' +
      lines.map(function (l) { return l.task + '（' + l.due + '）'; }).join('，') + '</p>';

    document.getElementById('quoteCard').hidden = false;
    errorText.textContent = '';
  });

  function hashCode(text) {
    let h = 0;
    for (let i = 0; i < text.length; i++) {
      h = (h * 31 + text.charCodeAt(i)) | 0;
    }
    return h;
  }

  syncProduct();
  calc();
})();
