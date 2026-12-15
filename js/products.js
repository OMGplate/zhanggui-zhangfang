/* 产品与价格页：数据从 ZZ.load('products') 来，页面只负责渲染和交互 */
(function () {
  const App = window.App;
  if (!App.isBoss) {
    // 无权限时 app.js 已经把内容换成提示，这里不再执行
    return;
  }

  const money = function (n) { return '¥ ' + Number(n).toFixed(2); };
  const productBody = document.getElementById('productBody');
  const priceBody = document.getElementById('priceBody');
  const modal = document.getElementById('addModal');
  const form = document.getElementById('addForm');
  const formError = document.getElementById('formError');

  function products() { return ZZ.load('products'); }

  function render() {
    const list = products();

    productBody.innerHTML = list.map(function (p) {
      const margin = p.price > 0 ? ((p.price - p.cost) / p.price * 100).toFixed(0) : '0';
      return '<tr>' +
        '<td>' + p.name + '</td>' +
        '<td>按' + p.unit + '</td>' +
        '<td class="num">' + money(p.price) + '</td>' +
        '<td class="num">' + money(p.cost) + '</td>' +
        '<td class="num">' + margin + '%</td>' +
      '</tr>';
    }).join('');

    priceBody.innerHTML = list.map(function (p) {
      return '<tr>' +
        '<td>' + p.name + '</td>' +
        '<td class="num">' + money(p.price) + '</td>' +
        '<td class="num">×' + p.urgent + '</td>' +
        '<td class="num">×' + p.bulk + '</td>' +
        '<td class="num">×' + p.old + '</td>' +
        '<td class="num">' + money(p.cost) + '</td>' +
      '</tr>';
    }).join('');
  }

  /* ---------- 双 tab ---------- */
  const tabProducts = document.getElementById('tabProducts');
  const tabPrice = document.getElementById('tabPrice');
  const panelProducts = document.getElementById('panelProducts');
  const panelPrice = document.getElementById('panelPrice');

  function switchTab(which) {
    const isProducts = which === 'products';
    tabProducts.classList.toggle('is-active', isProducts);
    tabPrice.classList.toggle('is-active', !isProducts);
    panelProducts.hidden = !isProducts;
    panelPrice.hidden = isProducts;
  }

  tabProducts.addEventListener('click', function () { switchTab('products'); });
  tabPrice.addEventListener('click', function () { switchTab('price'); });

  /* ---------- 弹窗 ---------- */
  function openModal() {
    form.reset();
    document.getElementById('fUrgent').value = '1.3';
    document.getElementById('fBulk').value = '0.8';
    document.getElementById('fOld').value = '0.92';
    formError.textContent = '';
    modal.hidden = false;
    document.getElementById('fName').focus();
  }

  function closeModal() {
    modal.hidden = true;
  }

  document.getElementById('openAddBtn').addEventListener('click', openModal);
  document.getElementById('closeModalBtn').addEventListener('click', closeModal);
  document.getElementById('cancelBtn').addEventListener('click', closeModal);

  modal.addEventListener('click', function (event) {
    if (event.target === modal) closeModal();
  });

  /* ---------- 保存新品类 ---------- */
  form.addEventListener('submit', function (event) {
    event.preventDefault();

    const name = document.getElementById('fName').value.trim();
    const unit = document.getElementById('fUnit').value;
    const price = Number(document.getElementById('fPrice').value);
    const cost = Number(document.getElementById('fCost').value);
    const urgent = Number(document.getElementById('fUrgent').value);
    const bulk = Number(document.getElementById('fBulk').value);
    const old = Number(document.getElementById('fOld').value);

    const list = products();

    if (name === '') {
      formError.textContent = '品类名称不能为空';
      return;
    }
    if (list.some(function (p) { return p.name === name; })) {
      formError.textContent = '这个品类已经存在了';
      return;
    }
    if (!(price > 0)) {
      formError.textContent = '基准单价必须大于 0';
      return;
    }
    if (!(cost >= 0)) {
      formError.textContent = '成本底线不能为负';
      return;
    }
    if (cost >= price) {
      formError.textContent = '成本底线不能高于或等于基准单价';
      return;
    }
    if (!(urgent > 0) || !(bulk > 0) || !(old > 0)) {
      formError.textContent = '三个调整系数都必须大于 0';
      return;
    }

    list.push({
      id: 'p' + Date.now(),
      name: name,
      unit: unit,
      price: price,
      cost: cost,
      urgent: urgent,
      bulk: bulk,
      old: old
    });
    ZZ.save('products', list);

    render();
    closeModal();
    alert('已新增「' + name + '」，员工报价页立即可选');
  });

  render();
})();
