/* 产品与价格页：数据通过 Api.products 读写 */
(function () {
  const App = window.App;
  if (!App.isBoss) return;

  const money = function (n) { return '¥ ' + Number(n).toFixed(2); };
  const productBody = document.getElementById('productBody');
  const priceBody = document.getElementById('priceBody');
  const modal = document.getElementById('addModal');
  const form = document.getElementById('addForm');
  const formError = document.getElementById('formError');
  const searchInput = document.getElementById('searchInput');

  let products = [];
  let keyword = '';

  function filtered() {
    if (keyword === '') return products;
    return products.filter(function (p) {
      return (p.name + ' ' + p.unit).toLowerCase().indexOf(keyword) !== -1;
    });
  }

  function render() {
    const list = filtered();

    if (list.length === 0) {
      productBody.innerHTML = '<tr><td colspan="5" class="empty">没有找到匹配的品类，换个词试试</td></tr>';
      priceBody.innerHTML = '<tr><td colspan="6" class="empty">没有找到匹配的品类，换个词试试</td></tr>';
      return;
    }

    productBody.innerHTML = list.map(function (p) {
      const margin = p.price > 0 ? ((p.price - p.cost) / p.price * 100).toFixed(0) : '0';
      return '<tr>' +
        '<td>' + escapeHtml(p.name) + '</td>' +
        '<td>按' + escapeHtml(p.unit) + '</td>' +
        '<td class="num">' + money(p.price) + '</td>' +
        '<td class="num">' + money(p.cost) + '</td>' +
        '<td class="num">' + margin + '%</td>' +
      '</tr>';
    }).join('');

    priceBody.innerHTML = list.map(function (p) {
      return '<tr>' +
        '<td>' + escapeHtml(p.name) + '</td>' +
        '<td class="num">' + money(p.price) + '</td>' +
        '<td class="num">×' + p.urgent + '</td>' +
        '<td class="num">×' + p.bulk + '</td>' +
        '<td class="num">×' + p.old + '</td>' +
        '<td class="num">' + money(p.cost) + '</td>' +
      '</tr>';
    }).join('');
  }

  searchInput.addEventListener('input', function () {
    keyword = searchInput.value.trim().toLowerCase();
    render();
  });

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

  function closeModal() { modal.hidden = true; }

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

    if (name === '') { formError.textContent = '品类名称不能为空'; return; }
    if (products.some(function (p) { return p.name === name; })) {
      formError.textContent = '这个品类已经存在了';
      return;
    }
    if (!(price > 0)) { formError.textContent = '基准单价必须大于 0'; return; }
    if (!(cost >= 0)) { formError.textContent = '成本底线不能为负'; return; }
    if (cost >= price) { formError.textContent = '成本底线不能高于或等于基准单价'; return; }
    if (!(urgent > 0) || !(bulk > 0) || !(old > 0)) {
      formError.textContent = '三个调整系数都必须大于 0';
      return;
    }

    Api.products.create({
      name: name, unit: unit, price: price, cost: cost,
      urgent: urgent, bulk: bulk, old: old
    })
      .then(function () { return Api.products.list(); })
      .then(function (list) {
        products = list;
        render();
        closeModal();
        alert('已新增「' + name + '」，员工报价页立即可选');
      })
      .catch(function (error) {
        formError.textContent = error.message;
      });
  });

  /* ---------- 初始化：支持从全局搜索带 ?q= 进来自动筛选 ---------- */
  Api.products.list()
    .then(function (list) {
      products = list;
      const fromUrl = new URLSearchParams(location.search).get('q');
      if (fromUrl) {
        searchInput.value = fromUrl;
        keyword = fromUrl.trim().toLowerCase();
      }
      render();
    })
    .catch(function (error) {
      productBody.innerHTML = '<tr><td colspan="5" class="empty">加载失败：' + escapeHtml(error.message) + '</td></tr>';
    });
})();
