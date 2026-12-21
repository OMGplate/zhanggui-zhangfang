/* ============================================================
   接口层：页面只调用 Api.xxx()，不再直接读写 localStorage
   ------------------------------------------------------------
   mode='local' 时用下面的本地适配器（localStorage 模拟，第一轮演示）
   mode='http'  时用 HTTP 适配器，请求 js/config.js 里 apiBase 指向的后端
   两种模式的方法名、返回结构完全一致；页面代码不用改
   ============================================================ */
(function () {
  const cfg = window.APP_CONFIG || { mode: 'local', apiBase: '' };

  function fail(message, code) {
    const error = new Error(message);
    if (code) error.code = code;
    return error;
  }

  /* ---------- 会话（两种模式共用） ---------- */
  function readSession() {
    const text = localStorage.getItem('user');
    if (text === null) return null;
    try { return JSON.parse(text); } catch (error) { return null; }
  }

  function saveSession(user) {
    const session = {
      account: user.account,
      role: user.role,
      roleText: user.roleText,
      shopId: user.shopId || '',
      loginAt: new Date().toLocaleString('zh-CN')
    };
    localStorage.setItem('role', user.role);
    localStorage.setItem('user', JSON.stringify(session));
    return session;
  }

  function clearSession() {
    localStorage.removeItem('user');
    localStorage.removeItem('role');
    localStorage.removeItem('token');
  }

  function todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function addDays(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function startOfToday() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function money(n) { return '¥ ' + Number(n).toFixed(2); }

  /* ================= 本地模拟适配器 ================= */
  const local = {
    auth: {
      currentUser: readSession,

      login: function (account, password, role, shopId) {
        return new Promise(function (resolve, reject) {
          const users = ZZ.load('users').map(function (u) {
            if (!u.shopId) u.shopId = 's1';
            return u;
          });
          const user = users.find(function (u) { return u.account === account; });
          if (!user) { reject(fail('这个账号还没注册，点上面的「注册」先建一个')); return; }
          if (user.password !== password) { reject(fail('密码不对，再试一次')); return; }
          if (shopId && user.shopId !== shopId) {
            reject(fail('这个账号不属于所选公司/店铺，请重新选择'));
            return;
          }
          if (user.role !== role) {
            reject(fail('这个账号注册的身份是「' + user.roleText + '」，请选择对应身份'));
            return;
          }
          localStorage.setItem('zzkf.currentShopId', user.shopId);
          resolve(saveSession(user));
        });
      },

      register: function (payload) {
        return new Promise(function (resolve, reject) {
          const users = ZZ.load('users').map(function (u) {
            if (!u.shopId) u.shopId = 's1';
            return u;
          });
          if (users.some(function (u) { return u.account === payload.account; })) {
            reject(fail('这个账号已经注册过了，直接登录吧'));
            return;
          }
          if (payload.role === 'boss' && payload.inviteCode !== '8888') {
            reject(fail('老板邀请码不对，演示邀请码是 8888'));
            return;
          }
          const shop = ZZ.findShop(payload.shopId);
          if (!shop || shop.id !== payload.shopId) {
            reject(fail('请先选择公司/店铺'));
            return;
          }
          const user = {
            account: payload.account,
            password: payload.password,
            role: payload.role,
            roleText: payload.role === 'boss' ? '老板' : '员工',
            shopId: shop.id,
            createdAt: new Date().toLocaleString('zh-CN')
          };
          users.push(user);
          ZZ.save('users', users);
          localStorage.setItem('zzkf.currentShopId', shop.id);
          resolve(saveSession(user));
        });
      },

      // 登录页「新建公司」：同时创建公司 + 老板账号
      registerCompany: function (payload) {
        return new Promise(function (resolve, reject) {
          const shopName = String(payload.shopName || '').trim();
          const account = String(payload.account || '').trim();
          if (shopName === '') { reject(fail('请填写公司名称')); return; }
          if (account === '') { reject(fail('请填写老板账号')); return; }
          if (String(payload.password || '').length < 6) { reject(fail('密码至少 6 位')); return; }

          const shops = ZZ.shops();
          if (shops.some(function (s) { return s.name === shopName; })) {
            reject(fail('已经有同名公司了'));
            return;
          }

          const mod = window.ZZ_MODULES && window.ZZ_MODULES[payload.moduleId];
          if (!mod) { reject(fail('请选择一个经营场景')); return; }
          if (mod.status !== 'ready') { reject(fail('这个经营场景还在准备中')); return; }

          const users = ZZ.load('users').map(function (u) {
            if (!u.shopId) u.shopId = 's1';
            return u;
          });
          if (users.some(function (u) { return u.account === account; })) {
            reject(fail('这个账号已经被使用了，换一个账号名'));
            return;
          }

          const shop = {
            id: 's' + Date.now(),
            name: shopName,
            moduleId: mod.id,
            createdAt: new Date().toLocaleString('zh-CN')
          };
          shops.push(shop);
          ZZ.save('shops', shops);

          ZZ.saveShop(shop.id, 'products', ZZ.deepCopy(mod.products || []));
          ZZ.saveShop(shop.id, 'todos', []);
          ZZ.saveShop(shop.id, 'income', []);
          ZZ.saveShop(shop.id, 'debts', []);

          const user = {
            account: account,
            password: payload.password,
            role: 'boss',
            roleText: '老板',
            shopId: shop.id,
            createdAt: new Date().toLocaleString('zh-CN')
          };
          users.push(user);
          ZZ.save('users', users);
          localStorage.setItem('zzkf.currentShopId', shop.id);
          resolve(saveSession(user));
        });
      },

      logout: function () {
        clearSession();
        return Promise.resolve();
      }
    },

    products: {
      list: function () {
        return Promise.resolve(ZZ.loadActive('products'));
      },

      create: function (data) {
        return new Promise(function (resolve, reject) {
          const list = ZZ.loadActive('products');
          if (data.name === '') { reject(fail('品类名称不能为空')); return; }
          if (list.some(function (p) { return p.name === data.name; })) {
            reject(fail('这个品类已经存在了'));
            return;
          }
          if (!(data.price > 0)) { reject(fail('基准单价必须大于 0')); return; }
          if (!(data.cost >= 0)) { reject(fail('成本底线不能为负')); return; }
          if (data.cost >= data.price) { reject(fail('成本底线不能高于或等于基准单价')); return; }
          if (!(data.urgent > 0) || !(data.bulk > 0) || !(data.old > 0)) {
            reject(fail('三个调整系数都必须大于 0'));
            return;
          }
          const product = {
            id: 'p' + Date.now(),
            name: data.name,
            unit: data.unit,
            price: data.price,
            cost: data.cost,
            urgent: data.urgent,
            bulk: data.bulk,
            old: data.old
          };
          list.push(product);
          ZZ.saveActive('products', list);
          resolve(product);
        });
      }
    },

    quote: {
      // 成交：算价 → 校验成本底线 → 生成待办 / 流水 / 欠款
      deal: function (payload) {
        return new Promise(function (resolve, reject) {
          const user = readSession();
          const products = ZZ.loadActive('products');
          const p = products.find(function (item) { return item.id === payload.productId; });
          if (!p) { reject(fail('品类不存在')); return; }
          if (!(payload.qty > 0)) { reject(fail('请输入大于 0 的数量')); return; }

          const options = payload.options || {};
          const urgent = !!options.urgent;
          const bulk = !!options.bulk;
          const old = !!options.old;

          let coef = 1;
          if (urgent) coef *= p.urgent;
          if (bulk) coef *= p.bulk;
          if (old) coef *= p.old;

          const total = Math.round(p.price * payload.qty * coef * 100) / 100;
          const floor = Math.round(p.cost * payload.qty * 100) / 100;

          if (total < floor && (!user || user.role !== 'boss')) {
            reject(fail('报价低于成本底线，需老板审批', 'NEED_APPROVAL'));
            return;
          }

          const customer = payload.customer || '散客';
          const projectName = customer + ' - ' + p.name + ' ' + payload.qty + p.unit;

          // 待办流程来自当前店铺所属的行业模块（广告：安排设计→制作生产→收尾款）
          const mod = ZZ.activeModule();
          const taskPlan = (mod && mod.taskPlan) || [
            { task: '安排设计', days: 2 },
            { task: '制作生产', days: 5 },
            { task: '收尾款', days: 9 }
          ];
          const todoLines = taskPlan.map(function (line) {
            return { task: line.task, due: addDays(line.days) };
          });

          // 待办负责人 = 当前登录账号（修复原来写死成 staff/小李的问题）
          const ownerAccount = user ? user.account : 'staff';
          const ownerName = user ? user.account : '小李';

          const todos = ZZ.loadActive('todos');
          const created = todoLines.map(function (line, index) {
            const todo = {
              id: 't' + Date.now() + index,
              project: projectName,
              customer: customer,
              task: line.task,
              owner: ownerAccount,
              ownerName: ownerName,
              due: line.due,
              done: false
            };
            todos.push(todo);
            return todo;
          });
          ZZ.saveActive('todos', todos);

          const income = ZZ.loadActive('income');
          income.push({
            id: 'i' + Date.now(),
            date: todayStr(),
            customer: customer,
            category: p.name,
            amount: total,
            cost: floor,
            status: '未付'
          });
          ZZ.saveActive('income', income);

          const debts = ZZ.loadActive('debts');
          debts.push({
            id: 'd' + Date.now(),
            name: customer,
            type: '客户尾款',
            amount: total,
            since: todayStr()
          });
          ZZ.saveActive('debts', debts);

          const optionNames = [];
          if (urgent) optionNames.push('加急');
          if (bulk) optionNames.push('量大');
          if (old) optionNames.push('老客户');

          // 单号按成交时间生成：BJ + 年月日 + "-" + 时分秒，例如 BJ20261216-220358
          const now = new Date();
          const pad2 = function (n) { return String(n).padStart(2, '0'); };
          const stamp =
            now.getFullYear() + pad2(now.getMonth() + 1) + pad2(now.getDate()) +
            '-' + pad2(now.getHours()) + pad2(now.getMinutes()) + pad2(now.getSeconds());

          resolve({
            quote: {
              number: 'BJ-' + String(ZZ.activeShopId()).toUpperCase() + '-' + stamp,
              customer: customer,
              productName: p.name,
              unit: p.unit,
              qty: payload.qty,
              coef: Math.round(coef * 1000) / 1000,
              optionsText: optionNames.length ? optionNames.join(' + ') : '无',
              total: total,
              date: todayStr()
            },
            todos: created
          });
        });
      }
    },

    todos: {
      list: function () {
        return Promise.resolve(ZZ.loadActive('todos'));
      },

      setDone: function (id, done) {
        return new Promise(function (resolve, reject) {
          const todos = ZZ.loadActive('todos');
          const todo = todos.find(function (t) { return t.id === id; });
          if (!todo) { reject(fail('任务不存在')); return; }
          todo.done = done;
          ZZ.saveActive('todos', todos);
          resolve(todo);
        });
      }
    },

    ledger: {
      income: function () {
        const list = ZZ.loadActive('income').slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
        return Promise.resolve(list);
      },
      debts: function () {
        return Promise.resolve(ZZ.loadActive('debts'));
      }
    },

    overview: function () {
      const user = readSession();
      const income = ZZ.loadActive('income');
      const debts = ZZ.loadActive('debts');
      const todos = ZZ.loadActive('todos');

      const monthIncome = income.reduce(function (s, i) { return s + i.amount; }, 0);
      const monthProfit = income.reduce(function (s, i) { return s + (i.amount - i.cost); }, 0);
      const receivable = debts
        .filter(function (d) { return d.type === '客户尾款'; })
        .reduce(function (s, d) { return s + d.amount; }, 0);

      const overdue = todos.filter(function (t) {
        return !t.done && new Date(t.due) < startOfToday();
      });
      const myTodoCount = todos.filter(function (t) {
        return !t.done && user !== null && t.owner === user.account;
      }).length;

      return Promise.resolve({
        monthIncome: monthIncome,
        monthProfit: monthProfit,
        receivable: receivable,
        overdueCount: overdue.length,
        overdueList: overdue.map(function (t) { return { project: t.project, task: t.task }; }),
        myTodoCount: myTodoCount
      });
    },

    report: {
      summary: function () {
        const income = ZZ.loadActive('income');
        const map = {};
        income.forEach(function (item) {
          if (!map[item.category]) {
            map[item.category] = { name: item.category, revenue: 0, cost: 0, profit: 0 };
          }
          map[item.category].revenue += item.amount;
          map[item.category].cost += item.cost;
          map[item.category].profit += item.amount - item.cost;
        });
        let rows = Object.keys(map).map(function (key) { return map[key]; });
        rows.sort(function (a, b) { return b.revenue - a.revenue; });
        if (rows.length > 6) {
          const head = rows.slice(0, 6);
          const rest = rows.slice(6).reduce(function (acc, item) {
            acc.revenue += item.revenue;
            acc.cost += item.cost;
            acc.profit += item.profit;
            return acc;
          }, { name: '其他', revenue: 0, cost: 0, profit: 0 });
          head.push(rest);
          rows = head;
        }
        const totalRevenue = rows.reduce(function (s, r) { return s + r.revenue; }, 0);
        const totalCost = rows.reduce(function (s, r) { return s + r.cost; }, 0);
        const totalProfit = totalRevenue - totalCost;
        return Promise.resolve({
          rows: rows,
          totalRevenue: totalRevenue,
          totalCost: totalCost,
          totalProfit: totalProfit,
          margin: totalRevenue > 0 ? totalProfit / totalRevenue * 100 : 0
        });
      }
    },

    shops: {
      list: function () {
        return Promise.resolve(ZZ.shops());
      },

      currentId: function () {
        return Promise.resolve(ZZ.activeShopId());
      },

      setCurrent: function (id) {
        return new Promise(function (resolve, reject) {
          const shop = ZZ.findShop(id);
          if (!shop || shop.id !== id) {
            reject(fail('店铺不存在'));
            return;
          }
          localStorage.setItem('zzkf.currentShopId', id);
          resolve(shop);
        });
      },

      create: function (data) {
        return new Promise(function (resolve, reject) {
          const name = String(data.name || '').trim();
          if (name === '') { reject(fail('店铺名称不能为空')); return; }

          const list = ZZ.shops();
          if (list.some(function (s) { return s.name === name; })) {
            reject(fail('已经有同名店铺了'));
            return;
          }

          const mod = window.ZZ_MODULES && window.ZZ_MODULES[data.moduleId];
          if (!mod) { reject(fail('模块不存在')); return; }
          if (mod.status !== 'ready') { reject(fail('这个模块还在准备中')); return; }

          const shop = {
            id: 's' + Date.now(),
            name: name,
            moduleId: mod.id,
            createdAt: new Date().toLocaleString('zh-CN')
          };
          list.push(shop);
          ZZ.save('shops', list);

          // 新店铺按模块默认品类初始化，其余业务数据从空开始
          ZZ.saveShop(shop.id, 'products', ZZ.deepCopy(mod.products || []));
          ZZ.saveShop(shop.id, 'todos', []);
          ZZ.saveShop(shop.id, 'income', []);
          ZZ.saveShop(shop.id, 'debts', []);

          resolve(shop);
        });
      }
    },

    modules: {
      list: function () {
        const map = window.ZZ_MODULES || {};
        return Promise.resolve(Object.keys(map).map(function (key) { return map[key]; }));
      }
    }
  };

  /* ================= HTTP 适配器（接真实后端时用） ================= */
  function request(method, path, body) {
    const base = (cfg.apiBase || '').replace(/\/$/, '');
    if (base === '') {
      return Promise.reject(fail('还没有配置 apiBase，请在 js/config.js 里填后端地址'));
    }
    const headers = { 'Content-Type': 'application/json' };
    const token = localStorage.getItem('token');
    if (token) headers.Authorization = 'Bearer ' + token;

    const init = { method: method, headers: headers };
    if (body !== undefined) init.body = JSON.stringify(body);

    return fetch(base + path, init).then(function (res) {
      return res.text().then(function (text) {
        let data = {};
        try { data = text ? JSON.parse(text) : {}; } catch (error) { data = {}; }
        if (!res.ok) {
          throw fail(data.message || ('接口错误 ' + res.status));
        }
        return data;
      });
    });
  }

  const http = {
    auth: {
      currentUser: readSession,

      login: function (account, password, role, shopId) {
        return request('POST', '/auth/login', { account: account, password: password, role: role, shopId: shopId })
          .then(function (res) {
            if (res.token) localStorage.setItem('token', res.token);
            return saveSession(res.user || res);
          });
      },

      register: function (payload) {
        return request('POST', '/auth/register', payload)
          .then(function (res) {
            if (res.token) localStorage.setItem('token', res.token);
            return saveSession(res.user || res);
          });
      },

      registerCompany: function (payload) {
        return request('POST', '/auth/register-company', payload)
          .then(function (res) {
            if (res.token) localStorage.setItem('token', res.token);
            return saveSession(res.user || res);
          });
      },

      logout: function () {
        const token = localStorage.getItem('token');
        clearSession();
        if (!token) return Promise.resolve();
        return request('POST', '/auth/logout').catch(function () { return null; });
      }
    },

    products: {
      list: function () { return request('GET', '/products'); },
      create: function (data) { return request('POST', '/products', data); }
    },

    quote: {
      deal: function (payload) { return request('POST', '/quotes/deal', payload); }
    },

    todos: {
      list: function () { return request('GET', '/todos'); },
      setDone: function (id, done) {
        return request('PATCH', '/todos/' + encodeURIComponent(id), { done: done });
      }
    },

    ledger: {
      income: function () { return request('GET', '/ledger/income'); },
      debts: function () { return request('GET', '/ledger/debts'); }
    },

    overview: function () { return request('GET', '/overview'); },

    report: {
      summary: function () { return request('GET', '/report/summary'); }
    },

    shops: {
      list: function () { return request('GET', '/shops'); },
      currentId: function () {
        return request('GET', '/shops/current').then(function (res) {
          return res.shopId || res.id;
        });
      },
      setCurrent: function (id) { return request('PATCH', '/shops/current', { shopId: id }); },
      create: function (data) { return request('POST', '/shops', data); }
    },

    modules: {
      list: function () { return request('GET', '/modules'); }
    }
  };

  const impl = cfg.mode === 'http' ? http : local;

  window.Api = {
    mode: cfg.mode,
    auth: impl.auth,
    products: impl.products,
    quote: impl.quote,
    todos: impl.todos,
    ledger: impl.ledger,
    overview: impl.overview,
    report: impl.report,
    shops: impl.shops,
    modules: impl.modules,
    helpers: { money: money, todayStr: todayStr, addDays: addDays }
  };
})();
