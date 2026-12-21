/* 员工报价页：大图块选品类 → 实时报价单 → 成交生成待办 */
(function () {
  const App = window.App;
  const money = function (n) { return '¥ ' + Number(n).toFixed(2); };

  const productGrid = document.getElementById('productGrid');
  const qtyInput = document.getElementById('qty');
  const qtyMinus = document.getElementById('qtyMinus');
  const qtyPlus = document.getElementById('qtyPlus');
  const customerInput = document.getElementById('customer');
  const unitText = document.getElementById('unitText');

  const chkUrgent = document.getElementById('chkUrgent');
  const chkBulk = document.getElementById('chkBulk');
  const chkOld = document.getElementById('chkOld');
  const tileUrgent = document.getElementById('tileUrgent');
  const tileBulk = document.getElementById('tileBulk');
  const tileOld = document.getElementById('tileOld');

  const slipProduct = document.getElementById('slipProduct');
  const slipQty = document.getElementById('slipQty');
  const slipOptions = document.getElementById('slipOptions');
  const slipCustomer = document.getElementById('slipCustomer');
  const totalText = document.getElementById('totalText');
  const formulaText = document.getElementById('formulaText');
  const bossRows = document.getElementById('bossRows');
  const floorText = document.getElementById('floorText');
  const profitText = document.getElementById('profitText');
  const warnText = document.getElementById('warnText');
  const errorText = document.getElementById('quoteError');
  const dealBtn = document.getElementById('dealBtn');
  const resetBtn = document.getElementById('resetBtn');
  const quoteCard = document.getElementById('quoteCard');
  const quoteCardBody = document.getElementById('quoteCardBody');
  const todoChips = document.getElementById('todoChips');

  let products = [];
  let currentProductId = '';
  let lastCalc = null;

  function currentProduct() {
    return products.find(function (p) { return p.id === currentProductId; }) || null;
  }

  function optionNames() {
    const names = [];
    if (chkUrgent.checked) names.push('加急');
    if (chkBulk.checked) names.push('量大');
    if (chkOld.checked) names.push('老客户');
    return names.length ? names.join(' + ') : '无';
  }

  function renderProducts() {
    productGrid.innerHTML = products.map(function (p) {
      const active = p.id === currentProductId;
      return '<button type="button" class="product-tile' + (active ? ' is-active' : '') + '" data-id="' + p.id + '">' +
        '<span class="tile-name">' + escapeHtml(p.name) + '</span>' +
        '<span class="tile-meta">按' + escapeHtml(p.unit) + '</span>' +
        '<span class="tile-price">' + money(p.price) + ' / ' + escapeHtml(p.unit) + '</span>' +
        (active ? '<span class="tile-check">✓ 已选</span>' : '') +
      '</button>';
    }).join('');
  }

  function syncProduct() {
    const p = currentProduct();
    if (!p) return;
    unitText.textContent = p.unit;
    document.getElementById('hintUrgent').textContent = '×' + p.urgent;
    document.getElementById('hintBulk').textContent = '×' + p.bulk;
    document.getElementById('hintOld').textContent = '×' + p.old;
    bossRows.hidden = !App.isBoss;
    calc();
  }

  function calc() {
    const p = currentProduct();
    const qty = Number(qtyInput.value);
    const validQty = !!p && qty > 0;
    const customer = customerInput.value.trim() || '散客';

    tileUrgent.classList.toggle('is-active', chkUrgent.checked);
    tileBulk.classList.toggle('is-active', chkBulk.checked);
    tileOld.classList.toggle('is-active', chkOld.checked);
    slipCustomer.textContent = customer;

    if (!p) {
      slipProduct.textContent = '—';
      slipQty.textContent = '—';
      slipOptions.textContent = '无';
      totalText.textContent = money(0);
      formulaText.textContent = '请先选择品类';
      warnText.textContent = '暂无可用品类';
      dealBtn.disabled = true;
      lastCalc = null;
      return;
    }

    slipProduct.textContent = p.name + '（按' + p.unit + '）';
    slipQty.textContent = validQty ? qty + ' ' + p.unit : '—';
    slipOptions.textContent = optionNames();

    let coef = 1;
    if (chkUrgent.checked) coef *= p.urgent;
    if (chkBulk.checked) coef *= p.bulk;
    if (chkOld.checked) coef *= p.old;

    const total = validQty ? Math.round(p.price * qty * coef * 100) / 100 : 0;
    const floor = p.cost * qty;
    const profit = total - floor;
    const below = validQty && total < floor;

    totalText.textContent = money(total);
    totalText.classList.toggle('is-danger', below);
    formulaText.textContent = validQty
      ? p.price + ' 元/' + p.unit + ' × ' + qty + ' × ' + (Math.round(coef * 1000) / 1000)
      : '填个数量就能看到报价';

    floorText.textContent = money(floor);
    profitText.textContent = money(profit);
    profitText.classList.toggle('is-danger', validQty && profit < 0);
    bossRows.hidden = !App.isBoss;

    errorText.textContent = '';

    warnText.classList.toggle('is-hint', !validQty);

    if (!validQty) {
      warnText.textContent = '';
      dealBtn.disabled = true;
      dealBtn.textContent = '成交，生成待办';
    } else if (below) {
      warnText.textContent = App.isBoss
        ? '低于成本底线，老板可特批成交'
        : '低于成本底线，需要老板审批，暂时不能成交';
      dealBtn.disabled = !App.isBoss;
      dealBtn.textContent = App.isBoss ? '特批成交' : '需老板审批';
    } else {
      warnText.textContent = '';
      dealBtn.disabled = false;
      dealBtn.textContent = '成交，生成待办';
    }

    lastCalc = { p: p, qty: qty, coef: coef, total: total, floor: floor, below: below, validQty: validQty };
  }

  /* ---------- 事件 ---------- */
  productGrid.addEventListener('click', function (event) {
    const tile = event.target.closest('.product-tile');
    if (!tile) return;
    currentProductId = tile.dataset.id;
    renderProducts();
    syncProduct();
    qtyInput.focus();
  });

  qtyInput.addEventListener('input', calc);
  customerInput.addEventListener('input', calc);
  chkUrgent.addEventListener('change', calc);
  chkBulk.addEventListener('change', calc);
  chkOld.addEventListener('change', calc);

  qtyMinus.addEventListener('click', function () {
    const v = Number(qtyInput.value) || 0;
    qtyInput.value = v > 0 ? v - 1 : 0;
    calc();
  });

  qtyPlus.addEventListener('click', function () {
    const v = Number(qtyInput.value) || 0;
    qtyInput.value = v + 1;
    calc();
  });

  resetBtn.addEventListener('click', function () {
    customerInput.value = '';
    qtyInput.value = '';
    chkUrgent.checked = false;
    chkBulk.checked = false;
    chkOld.checked = false;
    quoteCard.hidden = true;
    calc();
  });

  /* ---------- 成交 ---------- */
  dealBtn.addEventListener('click', function () {
    const c = lastCalc;
    if (!c || !c.validQty) {
      errorText.textContent = '先选品类并填一个大于 0 的数量';
      qtyInput.focus();
      return;
    }
    if (c.below && !App.isBoss) {
      errorText.textContent = '报价低于成本底线，需要老板审批';
      return;
    }

    const customer = customerInput.value.trim() || '散客';
    dealBtn.disabled = true;

    Api.quote.deal({
      customer: customer,
      productId: c.p.id,
      qty: c.qty,
      options: {
        urgent: chkUrgent.checked,
        bulk: chkBulk.checked,
        old: chkOld.checked
      }
    })
      .then(function (result) {
        const q = result.quote;
        quoteCardBody.innerHTML =
          '<div class="slip-row"><span>单号</span><span>' + escapeHtml(q.number) + '</span></div>' +
          '<div class="slip-row"><span>客户</span><span>' + escapeHtml(q.customer) + '</span></div>' +
          '<div class="slip-row"><span>品类</span><span>' + escapeHtml(q.productName) + '（按' + escapeHtml(q.unit) + '）</span></div>' +
          '<div class="slip-row"><span>数量</span><span>' + q.qty + ' ' + escapeHtml(q.unit) + '</span></div>' +
          '<div class="slip-row"><span>调整项</span><span>' + escapeHtml(q.optionsText) + '</span></div>' +
          '<div class="slip-row"><span>合计报价</span><span>' + money(q.total) + '</span></div>';

        todoChips.innerHTML = result.todos.map(function (t) {
          return '<span class="todo-chip">' + escapeHtml(t.task) + '<em>' + escapeHtml(t.due) + '</em></span>';
        }).join('');

        quoteCard.hidden = false;
        calc();
      })
      .catch(function (error) {
        calc();
        errorText.textContent = error.message;
      });
  });

  /* ---------- 初始化：默认选中第一个品类，直接进入报价状态 ---------- */
  Api.products.list()
    .then(function (list) {
      products = list;
      if (products.length > 0) {
        currentProductId = products[0].id;
      }
      // 支持从全局搜索带 ?q= 进来，自动选中匹配的品类
      const fromUrl = new URLSearchParams(location.search).get('q');
      if (fromUrl) {
        const exact = products.find(function (p) { return p.name === fromUrl; });
        const fuzzy = products.find(function (p) {
          return p.name.indexOf(fromUrl) !== -1 || fromUrl.indexOf(p.name) !== -1;
        });
        const matched = exact || fuzzy;
        if (matched) currentProductId = matched.id;
      }
      renderProducts();
      syncProduct();
    })
    .catch(function (error) {
      productGrid.innerHTML = '<p class="empty">加载品类失败：' + escapeHtml(error.message) + '</p>';
      errorText.textContent = '加载品类失败：' + error.message;
    });
})();
