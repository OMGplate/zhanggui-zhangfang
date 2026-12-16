/* 行业模块注册表：每个模块定义自己的默认品类、待办模板等
 * 现在只有「广告制作」是可用的；后续加行业只要在这里补一个对象即可
 */
window.ZZ_MODULES = {
  ad: {
    id: 'ad',
    name: '广告制作店',
    desc: '喷绘、写真、KT 板、名片、横幅、展架',
    status: 'ready',
    unitOptions: ['平米', '张', '盒', '米', '套'],
    products: [
      { id: 'p1', name: '喷绘', unit: '平米', price: 25, cost: 18, urgent: 1.3, bulk: 0.75, old: 0.92 },
      { id: 'p2', name: '写真', unit: '平米', price: 45, cost: 30, urgent: 1.3, bulk: 0.8, old: 0.92 },
      { id: 'p3', name: 'KT 板', unit: '张', price: 60, cost: 38, urgent: 1.3, bulk: 0.8, old: 0.92 },
      { id: 'p4', name: '名片', unit: '盒', price: 30, cost: 18, urgent: 1.3, bulk: 0.8, old: 0.9 },
      { id: 'p5', name: '横幅', unit: '米', price: 12, cost: 7, urgent: 1.3, bulk: 0.8, old: 0.92 },
      { id: 'p6', name: '展架', unit: '套', price: 80, cost: 55, urgent: 1.3, bulk: 0.85, old: 0.92 }
    ],
    taskPlan: [
      { task: '安排设计', days: 2 },
      { task: '制作生产', days: 5 },
      { task: '收尾款', days: 9 }
    ]
  },
  repair: {
    id: 'repair',
    name: '维修服务店',
    desc: '家电 / 设备维修（即将开放）',
    status: 'coming'
  }
};
