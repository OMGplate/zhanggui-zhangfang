/* 员工报价页：品类从 Api.products 来，成交走 Api.quote.deal */
(function () {
  const App = window.App;
  const money = function (n) { return '¥ ' + Number(n).toFixed(2); };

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

  let products = [];
  let lastCalc = null;

  function currentProduct() {
    return products.find(function (p) { return p.id === select.value; });
  }

  function syncProduct() {
    const p = currentProduct();
    if (!p) return;
    unitText.textContent = p.unit;
    priceLabel.textContent = '基准单价（元/' + p.unit + '）';
    priceValue.textContent = money(p.price);
    document.getElementById('hintUrgent').textContent = '×' + p.urgent;
    document.getElementById('hintBulk').textContent = '×' + p.bulk;
    document.getElementById('hintOld').textContent = '×' + p.old;

    // 成本底线与毛利只让老板看到
    floorRow.hidden = !App.isBoss;
    profitRow.hidden = !App.isBoss;
  }

  function calc() {
    const p = currentProduct();
    if (!p) return;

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

    const customer = document.getElementById('customer').value.trim() || '散客';
    dealBtn.disabled = true;

    Api.quote.deal({
      customer: customer,
      productId: calcResult.p.id,
      qty: calcResult.qty,
      options: {
        urgent: chkUrgent.checked,
        bulk: chkBulk.checked,
        old: chkOld.checked
      }
    })
      .then(function (result) {
        const quote = result.quote;
        document.getElementById('quoteBody').innerHTML =
          '<div class="quote-result"><span class="label">单号</span><span style="font-variant-numeric: tabular-nums;">' + quote.number + '</span></div>' +
          '<div class="quote-result"><span class="label">客户</span><span>' + quote.customer + '</span></div>' +
          '<div class="quote-result"><span class="label">品类</span><span>' + quote.productName + '（按' + quote.unit + '）</span></div>' +
          '<div class="quote-result"><span class="label">数量</span><span>' + quote.qty + ' ' + quote.unit + '</span></div>' +
          '<div class="quote-result"><span class="label">调整项</span><span>' + quote.optionsText + '</span></div>' +
          '<div class="quote-result"><span class="label">合计报价</span><span class="value">' + money(quote.total) + '</span></div>' +
          '<p class="note" style="margin-top: 12px;">已自动生成 ' + result.todos.length + ' 条待办：' +
          result.todos.map(function (t) { return t.task + '（' + t.due + '）'; }).join('，') + '</p>';

        document.getElementById('quoteCard').hidden = false;
        dealBtn.disabled = false;
        errorText.textContent = '';
      })
      .catch(function (error) {
        dealBtn.disabled = false;
        errorText.textContent = error.message;
      });
  });

  /* ---------- 初始化：先取品类，再绑事件 ---------- */
  Api.products.list()
    .then(function (list) {
      products = list;
      select.innerHTML = products.map(function (p) {
        return '<option value="' + p.id + '">' + p.name + '</option>';
      }).join('');
      syncProduct();
      calc();
    })
    .catch(function (error) {
      errorText.textContent = '加载品类失败：' + error.message;
    });
})();
