/* 应用外壳：登录守卫、侧边导航、顶部栏、全局搜索、退出登录
 * 每个业务页在 body 上写 data-page（对应 NAV 的 key）和 data-title（顶部标题）
 */
(function () {
  const NAV = [
    { key: 'scenes', label: '经营场景', href: 'scenes.html', roles: ['boss', 'employee'] },
    { key: 'index', label: '首页总览', href: 'index.html', roles: ['boss', 'employee'] },
    { key: 'products', label: '产品与价格', href: 'products.html', roles: ['boss'] },
    { key: 'quote', label: '员工报价', href: 'quote.html', roles: ['boss', 'employee'] },
    { key: 'todo', label: '后台待办', href: 'todo.html', roles: ['boss', 'employee'] },
    { key: 'ledger', label: '收支与欠款', href: 'ledger.html', roles: ['boss'] },
    { key: 'report', label: '年度报表', href: 'report.html', roles: ['boss'] }
  ];

  const user = Api.auth.currentUser();
  if (user === null) {
    window.location.replace('login.html');
    return;
  }

  const isBoss = user.role === 'boss';
  const pageKey = document.body.dataset.page || '';
  const pageTitle = document.body.dataset.title || '工作台';
  const current = NAV.find(function (item) { return item.key === pageKey; });

  /* ---------- 侧边导航：按角色过滤 ---------- */
  const sidebar = document.getElementById('sidebar');
  const links = NAV.filter(function (item) {
    return item.roles.indexOf(user.role) !== -1;
  }).map(function (item) {
    const active = item.key === pageKey ? ' is-active' : '';
    return '<a class="nav-link' + active + '" href="' + item.href + '">' + item.label + '</a>';
  }).join('');

  sidebar.innerHTML =
    '<div class="brand">' +
      '<span class="brand-logo is-ip"><img class="ip-avatar" src="assets/ip/xiaomao-head.png" alt="喵掌柜"></span>' +
      '<div>' +
        '<p class="brand-name">掌柜账房</p>' +
        '<p class="brand-sub" id="brandSub">模拟演示版</p>' +
      '</div>' +
    '</div>' +
    '<nav class="nav">' + links + '</nav>' +
    '<p class="sidebar-foot">数据只存在本机浏览器</p>';

  /* ---------- 顶部栏：标题 + 全局搜索 + 用户 ---------- */
  const topbar = document.getElementById('topbar');
  topbar.innerHTML =
    '<h1 class="topbar-title">' + pageTitle + '</h1>' +
    '<div class="topbar-shop">' +
      '<select id="shopSelect" class="shop-select" aria-label="选择店铺"></select>' +
      '<button class="btn btn-sm" id="newShopBtn" type="button" hidden>＋ 新店铺</button>' +
    '</div>' +
    '<div class="topbar-search">' +
      '<input id="globalSearch" type="search" placeholder="搜品类、待办、收支、欠款…（Ctrl+K）" autocomplete="off" aria-label="全局搜索">' +
      '<div class="search-results" id="searchResults" hidden></div>' +
    '</div>' +
    '<div class="topbar-user">' +
      '<span class="user-chip">' + escapeHtml(user.account) + '</span>' +
      '<span class="tag ' + (isBoss ? 'tag-warning' : 'tag-success') + '">' + escapeHtml(user.roleText) + '</span>' +
      '<button class="btn btn-sm" id="logoutBtn" type="button">退出</button>' +
    '</div>';

  document.getElementById('logoutBtn').addEventListener('click', function () {
    Api.auth.logout().then(function () {
      window.location.replace('login.html');
    });
  });

  /* ---------- 全局搜索 ---------- */
  const searchInput = document.getElementById('globalSearch');
  const searchResults = document.getElementById('searchResults');
  let searchTimer = null;

  function esc(text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function matches(fields, keyword) {
    return fields.some(function (value) {
      return String(value == null ? '' : value).toLowerCase().indexOf(keyword) !== -1;
    });
  }

  function runSearch(keyword) {
    const jobs = [Api.products.list(), Api.todos.list()];
    if (isBoss) {
      jobs.push(Api.ledger.income(), Api.ledger.debts());
    }

    Promise.all(jobs).then(function (res) {
      // 异步回来时输入可能已经变了，以最新输入为准
      if (searchInput.value.trim().toLowerCase() !== keyword) return;

      const raw = searchInput.value.trim();
      const q = encodeURIComponent(raw);

      const products = res[0].filter(function (p) {
        return matches([p.name, p.unit], keyword);
      });

      // 员工只能搜到自己的待办
      const todoList = res[1].filter(function (t) {
        return isBoss || t.owner === user.account;
      });
      const todos = todoList.filter(function (t) {
        return matches([t.task, t.project, t.customer, t.ownerName, t.due], keyword);
      });

      const income = (res[2] || []).filter(function (item) {
        return matches([item.customer, item.category, item.date, item.status, item.amount], keyword);
      });
      const debts = (res[3] || []).filter(function (item) {
        return matches([item.name, item.type, item.amount, item.since], keyword);
      });

      const groups = [];

      if (products.length) {
        groups.push({
          title: '产品品类（' + products.length + '）',
          items: products.slice(0, 6).map(function (p) {
            return {
              label: p.name + '（按' + p.unit + '）',
              meta: '¥' + p.price + '/' + p.unit,
              href: (isBoss ? 'products.html' : 'quote.html') + '?q=' + encodeURIComponent(p.name)
            };
          })
        });
      }

      if (todos.length) {
        groups.push({
          title: '待办任务（' + todos.length + '）',
          items: todos.slice(0, 6).map(function (t) {
            return {
              label: t.project + ' · ' + t.task,
              meta: t.ownerName + ' / ' + t.due,
              href: 'todo.html?q=' + q
            };
          })
        });
      }

      if (income.length) {
        groups.push({
          title: '收支流水（' + income.length + '）',
          items: income.slice(0, 6).map(function (item) {
            return {
              label: item.date + ' ' + item.customer + ' · ' + item.category,
              meta: '¥' + item.amount + ' / ' + item.status,
              href: 'ledger.html?q=' + q
            };
          })
        });
      }

      if (debts.length) {
        groups.push({
          title: '往来欠款（' + debts.length + '）',
          items: debts.slice(0, 6).map(function (item) {
            return {
              label: item.name + ' · ' + item.type,
              meta: '¥' + item.amount,
              href: 'ledger.html?q=' + q + '&tab=debt'
            };
          })
        });
      }

      if (!groups.length) {
        searchResults.innerHTML = '<p class="search-empty">没有找到和「' + esc(raw) + '」相关的内容</p>';
      } else {
        searchResults.innerHTML = groups.map(function (group) {
          return '<div class="search-group">' +
            '<p class="search-group-title">' + group.title + '</p>' +
            group.items.map(function (item) {
              return '<a class="search-item" href="' + item.href + '">' +
                '<span>' + esc(item.label) + '</span>' +
                '<small>' + esc(item.meta) + '</small>' +
              '</a>';
            }).join('') +
          '</div>';
        }).join('');
      }
      searchResults.hidden = false;
    }).catch(function () {
      searchResults.innerHTML = '<p class="search-empty">搜索失败，稍后再试</p>';
      searchResults.hidden = false;
    });
  }

  searchInput.addEventListener('input', function () {
    const keyword = searchInput.value.trim().toLowerCase();
    if (searchTimer) clearTimeout(searchTimer);
    if (keyword === '') {
      searchResults.hidden = true;
      searchResults.innerHTML = '';
      return;
    }
    searchTimer = setTimeout(function () { runSearch(keyword); }, 120);
  });

  searchInput.addEventListener('focus', function () {
    if (searchInput.value.trim() !== '') searchInput.dispatchEvent(new Event('input'));
  });

  document.addEventListener('click', function (event) {
    if (!event.target.closest('.topbar-search')) searchResults.hidden = true;
  });

  searchResults.addEventListener('click', function (event) {
    if (event.target.closest('a')) searchResults.hidden = true;
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      searchResults.hidden = true;
      searchInput.blur();
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      searchInput.focus();
    }
  });

  /* ---------- 店铺切换 & 新建店铺（行业模块） ---------- */
  const shopSelect = document.getElementById('shopSelect');
  const newShopBtn = document.getElementById('newShopBtn');
  const brandSub = document.getElementById('brandSub');
  let shopList = [];
  let moduleList = [];

  function loadShops() {
    return Promise.all([Api.shops.list(), Api.shops.currentId(), Api.modules.list()])
      .then(function (res) {
        shopList = res[0];
        const currentId = res[1];
        moduleList = res[2];

        shopSelect.innerHTML = shopList.map(function (s) {
          const mod = moduleList.find(function (m) { return m.id === s.moduleId; });
          const label = s.name + '（' + (mod ? mod.name : s.moduleId) + '）';
          return '<option value="' + s.id + '"' + (s.id === currentId ? ' selected' : '') + '>' + esc(label) + '</option>';
        }).join('');

        const currentShop = shopList.find(function (s) { return s.id === currentId; });
        if (currentShop && brandSub) brandSub.textContent = currentShop.name;

        if (isBoss) newShopBtn.hidden = false;
      })
      .catch(function () { /* 店铺加载失败时不影响页面基本使用 */ });
  }

  loadShops();

  shopSelect.addEventListener('change', function () {
    Api.shops.setCurrent(shopSelect.value)
      .then(function () { window.location.reload(); })
      .catch(function (error) { alert(error.message); });
  });

  if (isBoss) {
    // 新建店铺弹窗：先选模块，再起名
    const modalHost = document.createElement('div');
    modalHost.innerHTML =
      '<div class="modal-mask" id="shopModal" hidden>' +
        '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="shopModalTitle">' +
          '<div class="modal-head">' +
            '<h2 id="shopModalTitle">新建店铺</h2>' +
            '<button class="btn btn-sm" id="shopModalClose" type="button">关闭</button>' +
          '</div>' +
          '<div class="modal-body">' +
            '<label class="form-item">' +
              '<span class="form-label"><span class="req">*</span>店铺名称</span>' +
              '<input class="form-control" id="shopNameInput" type="text" maxlength="16" placeholder="例如：分店 / 二楼广告店">' +
            '</label>' +
            '<div class="form-item" style="margin-top: 16px;">' +
              '<span class="form-label"><span class="req">*</span>行业模块</span>' +
              '<div class="module-options" id="moduleOptions"></div>' +
            '</div>' +
            '<p class="error-text" id="shopError" role="alert"></p>' +
          '</div>' +
          '<div class="modal-foot">' +
            '<button class="btn" id="shopCancel" type="button">取消</button>' +
            '<button class="btn btn-primary" id="shopCreate" type="button">创建店铺</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modalHost.firstChild);

    const shopModal = document.getElementById('shopModal');

    function renderModuleOptions() {
      const container = document.getElementById('moduleOptions');
      const firstReady = moduleList.find(function (m) { return m.status === 'ready'; });
      container.innerHTML = moduleList.map(function (m) {
        const ready = m.status === 'ready';
        const checked = ready && m === firstReady;
        return '<label class="module-option' + (ready ? '' : ' is-disabled') + '">' +
          '<input type="radio" name="shopModule" value="' + m.id + '"' + (ready ? '' : ' disabled') + (checked ? ' checked' : '') + '>' +
          '<span class="module-name">' + esc(m.name) + '</span>' +
          '<span class="module-desc">' + esc(m.desc || '') + '</span>' +
          (ready ? '' : '<span class="tag tag-neutral">即将开放</span>') +
        '</label>';
      }).join('');
    }

    function openShopModal() {
      document.getElementById('shopNameInput').value = '';
      document.getElementById('shopError').textContent = '';
      renderModuleOptions();
      shopModal.hidden = false;
      document.getElementById('shopNameInput').focus();
    }

    function closeShopModal() {
      shopModal.hidden = true;
    }

    newShopBtn.addEventListener('click', openShopModal);
    document.getElementById('shopModalClose').addEventListener('click', closeShopModal);
    document.getElementById('shopCancel').addEventListener('click', closeShopModal);
    shopModal.addEventListener('click', function (event) {
      if (event.target === shopModal) closeShopModal();
    });

    document.getElementById('shopCreate').addEventListener('click', function () {
      const name = document.getElementById('shopNameInput').value.trim();
      const errorEl = document.getElementById('shopError');
      if (name === '') { errorEl.textContent = '先给店铺起个名字'; return; }
      const checked = document.querySelector('input[name="shopModule"]:checked');
      if (!checked) { errorEl.textContent = '请选择一个行业模块'; return; }

      Api.shops.create({ name: name, moduleId: checked.value })
        .then(function (shop) { return Api.shops.setCurrent(shop.id); })
        .then(function () { window.location.reload(); })
        .catch(function (error) { errorEl.textContent = error.message; });
    });
  }

  /* ---------- 权限守卫：无权的页面直接显示提示，不加载页面脚本 ---------- */
  if (current && current.roles.indexOf(user.role) === -1) {
    const content = document.querySelector('.page-content');
    if (content) {
      content.innerHTML =
        '<section class="card ip-tip">' +
          '<img class="ip-tip-figure" src="assets/ip/xiaomao-head.png" alt="喵掌柜">' +
          '<div>' +
            '<h2 class="card-title">当前身份无权访问</h2>' +
            '<p class="note">「' + escapeHtml(current.label) + '」只对老板开放。当前登录身份：' + escapeHtml(user.roleText) + '。</p>' +
            '<div class="page-actions" style="margin-top: 16px;">' +
              '<a class="btn btn-primary" href="index.html">返回首页</a>' +
              '<a class="btn" href="login.html">切换身份</a>' +
            '</div>' +
          '</div>' +
        '</section>';
    }
  }

  window.App = {
    user: user,
    isBoss: isBoss,
    isEmployee: !isBoss,
    allowed: !current || current.roles.indexOf(user.role) !== -1,
    nav: NAV
  };
})();
