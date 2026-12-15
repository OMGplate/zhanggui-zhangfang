/* 模拟数据：页面只负责渲染，数据统一从这里取
 * 首次读取时写入 localStorage，之后新增/成交等操作都改 localStorage
 */
(function () {
  const seed = {
    users: [
      { account: 'admin', password: '123456', role: 'boss', roleText: '老板' },
      { account: 'staff', password: '123456', role: 'employee', roleText: '员工' }
    ],
    products: [
      { id: 'p1', name: '喷绘', unit: '平米', price: 25, cost: 18, urgent: 1.3, bulk: 0.75, old: 0.92 },
      { id: 'p2', name: '写真', unit: '平米', price: 45, cost: 30, urgent: 1.3, bulk: 0.8, old: 0.92 },
      { id: 'p3', name: 'KT 板', unit: '张', price: 60, cost: 38, urgent: 1.3, bulk: 0.8, old: 0.92 },
      { id: 'p4', name: '名片', unit: '盒', price: 30, cost: 18, urgent: 1.3, bulk: 0.8, old: 0.9 },
      { id: 'p5', name: '横幅', unit: '米', price: 12, cost: 7, urgent: 1.3, bulk: 0.8, old: 0.92 },
      { id: 'p6', name: '展架', unit: '套', price: 80, cost: 55, urgent: 1.3, bulk: 0.85, old: 0.92 }
    ],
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

  const PREFIX = 'zzkf.';

  function load(key) {
    const text = localStorage.getItem(PREFIX + key);
    if (text === null) {
      return JSON.parse(JSON.stringify(seed[key]));
    }
    try {
      return JSON.parse(text);
    } catch (error) {
      return JSON.parse(JSON.stringify(seed[key]));
    }
  }

  function save(key, value) {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  }

  window.ZZ = { seed: seed, load: load, save: save };
})();
