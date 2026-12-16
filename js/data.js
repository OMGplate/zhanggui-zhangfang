/* 本地数据层：支持多店铺 + 行业模块
 * 店铺列表存在 zzkf.shops，当前店铺 id 存在 zzkf.currentShopId
 * 每个店铺的 business 数据存在 zzkf.<shopId>.products / todos / income / debts
 * 账号表 zzkf.users 是全局的（同一个浏览器里共享）
 */
(function () {
  const PREFIX = 'zzkf.';

  const seed = {
    users: [
      { account: 'admin', password: '123456', role: 'boss', roleText: '老板', shopId: 's1' },
      { account: 'staff', password: '123456', role: 'employee', roleText: '员工', shopId: 's1' }
    ],
    // 默认店铺 s1（广告制作店）的演示数据
    todos: [
      { id: 't1', project: '张先生 - 喷绘 12㎡', customer: '张先生', task: '安排设计', owner: 'staff', ownerName: '小李', due: '2026-12-12', done: false },
      { id: 't2', project: '张先生 - 喷绘 12㎡', customer: '张先生', task: '制作生产', owner: 'wang', ownerName: '王师傅', due: '2026-12-13', done: false },
      { id: 't3', project: '李女士 - 名片 20 盒', customer: '李女士', task: '出样确认', owner: 'staff', ownerName: '小李', due: '2026-12-16', done: false },
      { id: 't4', project: '李女士 - 名片 20 盒', customer: '李女士', task: '收尾款', owner: 'staff', ownerName: '小李', due: '2026-12-18', done: false },
      { id: 't5', project: '王先生 - 展架 4 套', customer: '王先生', task: '交付安装', owner: 'wang', ownerName: '王师傅', due: '2026-12-14', done: false },
      { id: 't6', project: '王先生 - 展架 4 套', customer: '王先生', task: '收定金', owner: 'staff', ownerName: '小李', due: '2026-12-15', done: true }
    ],
    income: [
      { id: 'i1', date: '2026-12-02', customer: '张先生', category: '喷绘', amount: 390, cost: 216, status: '已结清' },
      { id: 'i2', date: '2026-12-05', customer: '李女士', category: '名片', amount: 600, cost: 360, status: '未付' },
      { id: 'i3', date: '2026-12-08', customer: '王先生', category: '展架', amount: 320, cost: 220, status: '定金' },
      { id: 'i4', date: '2026-12-09', customer: '赵女士', category: '写真', amount: 540, cost: 360, status: '已结清' },
      { id: 'i5', date: '2026-12-11', customer: '孙先生', category: '横幅', amount: 144, cost: 84, status: '未付' },
      { id: 'i6', date: '2026-12-12', customer: '周女士', category: 'KT 板', amount: 720, cost: 456, status: '已结清' },
      { id: 'i7', date: '2026-12-14', customer: '张先生', category: '喷绘', amount: 780, cost: 432, status: '未付' },
      { id: 'i8', date: '2026-12-15', customer: '李女士', category: '名片', amount: 300, cost: 180, status: '已结清' }
    ],
    debts: [
      { id: 'd1', name: '张先生', type: '客户尾款', amount: 390, since: '2026-11-20' },
      { id: 'd2', name: '李女士', type: '客户尾款', amount: 600, since: '2026-11-05' },
      { id: 'd3', name: '王先生', type: '客户尾款', amount: 240, since: '2026-12-01' },
      { id: 'd4', name: '恒美材料', type: '供应商垫款', amount: 1200, since: '2026-10-28' },
      { id: 'd5', name: '喷绘耗材店', type: '供应商垫款', amount: 450, since: '2026-12-05' }
    ]
  };

  function deepCopy(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function load(key) {
    const text = localStorage.getItem(PREFIX + key);
    if (text === null) {
      return Object.prototype.hasOwnProperty.call(seed, key) ? deepCopy(seed[key]) : null;
    }
    try {
      return JSON.parse(text);
    } catch (error) {
      return Object.prototype.hasOwnProperty.call(seed, key) ? deepCopy(seed[key]) : null;
    }
  }

  function save(key, value) {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  }

  /* ---------- 默认店铺 & 旧数据迁移（只在第一次运行时做） ---------- */
  (function ensureDefaultShop() {
    if (localStorage.getItem(PREFIX + 'shops') !== null) return;

    const defaultShop = {
      id: 's1',
      name: '掌柜广告店',
      moduleId: 'ad',
      createdAt: '2026-12-16'
    };
    localStorage.setItem(PREFIX + 'shops', JSON.stringify([defaultShop]));
    localStorage.setItem(PREFIX + 'currentShopId', 's1');

    // 旧版本存在 zzkf.products / todos / income / debts，迁进默认店铺
    ['products', 'todos', 'income', 'debts'].forEach(function (key) {
      const old = localStorage.getItem(PREFIX + key);
      if (old !== null && localStorage.getItem(PREFIX + 's1.' + key) === null) {
        localStorage.setItem(PREFIX + 's1.' + key, old);
      }
      localStorage.removeItem(PREFIX + key);
    });
  })();

  function shops() {
    const list = load('shops');
    return Array.isArray(list) ? list : [];
  }

  function findShop(id) {
    const list = shops();
    return list.find(function (s) { return s.id === id; }) || list[0] || null;
  }

  function activeShopId() {
    const stored = localStorage.getItem(PREFIX + 'currentShopId');
    const list = shops();
    if (stored && list.some(function (s) { return s.id === stored; })) return stored;
    return list.length ? list[0].id : '';
  }

  function activeShop() {
    return findShop(activeShopId());
  }

  function moduleOf(shop) {
    if (!shop || !window.ZZ_MODULES) return null;
    return window.ZZ_MODULES[shop.moduleId] || null;
  }

  function activeModule() {
    return moduleOf(activeShop());
  }

  /* ---------- 店铺级数据：zzkf.<shopId>.<key> ---------- */
  function seedShopData(shopId, key) {
    const shop = findShop(shopId);
    const mod = moduleOf(shop);

    if (key === 'products') {
      return mod && mod.status === 'ready' && mod.products ? deepCopy(mod.products) : [];
    }
    if (shopId === 's1') {
      if (key === 'todos') return deepCopy(seed.todos);
      if (key === 'income') return deepCopy(seed.income);
      if (key === 'debts') return deepCopy(seed.debts);
    }
    return [];
  }

  function loadShop(shopId, key) {
    const text = localStorage.getItem(PREFIX + shopId + '.' + key);
    if (text === null) return seedShopData(shopId, key);
    try {
      return JSON.parse(text);
    } catch (error) {
      return seedShopData(shopId, key);
    }
  }

  function saveShop(shopId, key, value) {
    localStorage.setItem(PREFIX + shopId + '.' + key, JSON.stringify(value));
  }

  function loadActive(key) {
    return loadShop(activeShopId(), key);
  }

  function saveActive(key, value) {
    saveShop(activeShopId(), key, value);
  }

  window.ZZ = {
    seed: seed,
    load: load,
    save: save,
    shops: shops,
    findShop: findShop,
    activeShopId: activeShopId,
    activeShop: activeShop,
    activeModule: activeModule,
    loadShop: loadShop,
    saveShop: saveShop,
    loadActive: loadActive,
    saveActive: saveActive,
    deepCopy: deepCopy
  };
})();
