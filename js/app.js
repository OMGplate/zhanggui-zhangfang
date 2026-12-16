/* 应用外壳：登录守卫、侧边导航、顶部栏、全局搜索、退出登录
 * 每个业务页在 body 上写 data-page（对应 NAV 的 key）和 data-title（顶部标题）
 */
(function () {
  const NAV = [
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
        '<p class="brand-sub">模拟演示版</p>' +
      '</div>' +
    '</div>' +
    '<nav class="nav">' + links + '</nav>' +
    '<p class="sidebar-foot">数据只存在本机浏览器</p>';

  /* ---------- 顶部栏：标题 + 全局搜索 + 用户 ---------- */
  const topbar = document.getElementById('topbar');
  topbar.innerHTML =
    '<h1 class="topbar-title">' + pageTitle + '</h1>' +
    '<div class="topbar-search">' +
      '<input id="globalSearch" type="search" placeholder="搜品类、待办、收支、欠款…（Ctrl+K）" autocomplete="off" aria-label="全局搜索">' +
      '<div class="search-results" id="searchResults" hidden></div>' +
    '</div>' +
    '<div class="topbar-user">' +
      '<span class="user-chip">' + user.account + '</span>' +
      '<span class="tag ' + (isBoss ? 'tag-warning' : 'tag-success') + '">' + user.roleText + '</span>' +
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

  /* ---------- 权限守卫：无权的页面直接显示提示，不加载页面脚本 ---------- */
  if (current && current.roles.indexOf(user.role) === -1) {
    const content = document.querySelector('.page-content');
    if (content) {
      content.innerHTML =
        '<section class="card ip-tip">' +
          '<img class="ip-tip-figure" src="assets/ip/xiaomao-head.png" alt="喵掌柜">' +
          '<div>' +
            '<h2 class="card-title">当前身份无权访问</h2>' +
            '<p class="note">「' + current.label + '」只对老板开放。当前登录身份：' + user.roleText + '。</p>' +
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
