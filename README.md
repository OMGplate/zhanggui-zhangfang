# 掌柜账房 —— 小微生意的报价与账务一体管家

> 前端第一轮任务 · 原生 HTML / CSS / JavaScript 静态原型
> 面向图文广告等小微个体户：统一报价、按项目记账、往来欠款追踪、年度盈亏汇总

## 一、页面与角色

| 页面 | 文件 | 老板 | 员工 | 说明 |
|---|---|---|---|---|
| 登录 / 注册 | `login.html` | ✅ | ✅ | 账号密码登录，双角色卡片；注册老板需邀请码 |
| 首页总览 | `index.html` | ✅ | ✅ | 4 张统计卡 + 逾期提醒条；员工看不到利润 |
| 产品与价格 | `products.html` | ✅ | — | 双 tab（产品种类 / 价格标准）+ 新增品类弹窗 |
| 员工报价 | `quote.html` | ✅ | ✅ | 选品类→带出单位单价→实时算价→低于底线锁定→成交 |
| 后台待办 | `todo.html` | ✅ | ✅ | 自动生成的待办，逾期置顶标红，勾选完成；员工只看自己的 |
| 收支与欠款 | `ledger.html` | ✅ | — | 双 tab：项目收支流水 / 往来欠款（30 天内橙、超 30 天红） |
| 年度报表 | `report.html` | ✅ | — | ECharts 饼图 + 柱状图，CDN 失败时退回 CSS 条形图 |

> 权限说明：侧边栏按角色过滤；员工直接输入老板页面地址会被“当前身份无权访问”拦住。
> **演示阶段权限判断只在前端**，真实上线必须由后端接口校验。

## 二、本地打开

- 用 VS Code 打开本目录，右键 `login.html` → **Open with Live Server**
- 不要直接双击文件（`file://` 下个别浏览器会限制 localStorage）
- 演示账号：
  - 老板 `admin` / `123456`
  - 员工 `staff` / `123456`
  - 注册老板需要邀请码 `8888`
- 访问 `login.html#register` 可直接打开注册页

## 三、演示主线

1. 登录页选「员工」→ 进入
2. 「员工报价」选喷绘、填 12 平米、勾加急 → 实时出价 ¥390.00 → 点「成交并生成待办」
3. 自动生成 3 条待办，进「后台待办」查看（逾期项置顶标红）
4. 退出登录，切「老板」身份 → 首页可见利润，进「年度报表」看品类利润
5. 老板进「产品与价格」可新增品类，员工报价页立即可选

## 四、目录结构

```
├── index.html / login.html / products.html / quote.html
├── todo.html / ledger.html / report.html
├── css/
│   ├── variables.css   设计变量：色板、字号、间距、圆角、控件高度
│   ├── base.css        全局重置、按钮、卡片、状态标签
│   └── layout.css      应用外壳（侧边栏/顶栏）、表格、表单、弹窗等通用样式
├── js/
│   ├── data.js         模拟数据 seed + localStorage 读写（页面与数据分离）
│   ├── config.js       接口开关：mode = local / http，apiBase
│   ├── api.js          统一接口层 Api.xxx()（本地模拟 + HTTP 两套适配器）
│   ├── app.js          登录守卫、角色导航、顶栏、退出
│   ├── login.js        登录 / 注册
│   ├── index.js        首页统计（从数据计算）
│   ├── products.js     产品与价格
│   ├── quote.js        报价计算与成交联动
│   ├── todo.js         待办
│   ├── ledger.js       收支与欠款
│   └── report.js       报表
├── assets/preview/     各页面验收截图
├── assets/ip/          原创 IP「喵掌柜」像素素材：xiaomao.png（96 网格）、xiaomao@2x.png、头像、高清原图备份
├── assets/fonts/       像素字体 fusion-pixel-12px.woff2（SIL OFL 1.1）
├── docs/
│   ├── 后端与数据库评估.md   阿里云接库方案与接口清单
│   └── IP形象设计.md         IP 定位、使用规则与考核话术
├── 登录页教学笔记.md
└── .gitignore
```

## 五、数据与接口层（为接后端预留）

现在的数据链路是：

```
页面脚本 → Api.xxx() → js/api.js（mode=local）→ localStorage
```

- 页面**不直接读写 localStorage**，全部走 `window.Api`
- [js/config.js](js/config.js) 只有两个字段：`mode`（`local` / `http`）和 `apiBase`
- 接真实后端时：写好接口，把 `mode` 改成 `'http'`、填上 `apiBase`，页面代码不用动
- 接口清单、请求/响应结构、阿里云（FC/RDS）方案评估与安全注意事项，见 `docs/后端与数据库评估.md`

## 五、模拟数据说明

- 数据集中在 `js/data.js` 的 `seed`；首次访问时写入 `localStorage`（键前缀 `zzkf.`），之后新增品类、成交、勾选待办都会改本地数据，刷新不丢
- 页面只负责渲染与交互，数据与展示分离，便于第二轮迁移到 Vue
- 清空数据：F12 → Console 执行 `Object.keys(localStorage).filter(k => k.startsWith('zzkf.')).forEach(k => localStorage.removeItem(k))` 后刷新
- 所有页面标注「模拟演示」，未接任何真实接口；密码为明文演示，真实项目必须后端加密存储

## 五点八、搜索

- 顶栏有全局搜索（`Ctrl+K`），一次搜产品品类、待办任务、收支流水、往来欠款，点击结果跳到对应页面并自动带上筛选条件
- 产品 / 待办 / 收支欠款 三个列表页各自也有搜索框；员工只能搜到自己的待办，产品结果会跳到报价页并自动选中该品类

## 六、设计规范

- 视觉风格：**星露谷式像素农场风**——羊皮纸底、深木色粗描边、硬投影、草绿点缀；全站像素字体 Fusion Pixel 12px（SIL OFL 1.1，在 `assets/fonts/`）
- 色板、字号（24/18/14/12）、间距（4/8/12/16/24/32/48）、直角、控件高 40px 全部来自 `css/variables.css`，改一处全站生效
- 状态色只做标签：已结清绿 / 逾期欠款红 / 待审批橙
- 窄屏（375px）：侧边栏变顶部横向导航，两栏布局自动堆叠，无横向滚动

## 七、部署（GitHub Pages）

1. 在 GitHub 新建仓库（例如 `zhanggui-zhangfang`），不要勾选 README
2. 本地执行：

```bash
git remote add origin https://github.com/<你的用户名>/zhanggui-zhangfang.git
git push -u origin master
```

3. 仓库 **Settings → Pages**：Source 选 `Deploy from a branch`，Branch 选 `master` / `/ (root)`，保存
4. 1—2 分钟后访问 `https://<你的用户名>.github.io/zhanggui-zhangfang/login.html`
5. 检查：资源路径是否 200、各页面跳转是否正常、刷新是否 404

> 本项目是纯静态站点，所有路径均为相对路径，可直接放在 GitHub Pages 子路径下。

## 七点五、IP 指引人物「喵掌柜」

- 形象来源：你的原创猫咪插画（紫粉虎斑 + 头顶绿芽 + 算盘/¥日历），已去底并像素化为 96 网格素材，位于 `assets/ip/`
- 定位：**指引人物**，不是装饰——登录页气泡、首页提示卡、待办空状态、报价提示、无权访问页五处出现
- 登录页效果：像素猫咪为 CSS 3D 跟随鼠标倾斜（`js/ip-3d.js`），叠层 + 投影 + 像素式悬浮动画；触屏与“减少动效”自动降级
- 风格规则：一屏只出现一次、不遮挡操作、不改变宽高比；小尺寸（侧边栏、favicon）只用头像
- 详细规则与考核话术见 `docs/IP形象设计.md`

## 八、已知限制 / 下一步

- 无后端、无真实登录；密码明文存本地
- 未做定时器、加载/空/失败三态、Excel 真实导出（按钮为模拟提示）
- 第二轮计划迁移 Vue 3，可复用 `js/data.js` 的数据结构与 `css/variables.css` 的设计变量
- 第一阶段目标：7 个页面 + 角色权限 + 完整演示主线 + GitHub Pages 上线
