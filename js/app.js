/* 应用外壳：登录守卫、侧边导航、顶部栏、退出登录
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

  /* ---------- 顶部栏 ---------- */
  const topbar = document.getElementById('topbar');
  topbar.innerHTML =
    '<h1 class="topbar-title">' + pageTitle + '</h1>' +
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
