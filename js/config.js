/* 接口配置：只改这个文件，就能在"本地模拟"和"真实后端"之间切换
 *
 * mode:
 *   'local' —— 使用 localStorage 模拟数据（当前第一轮演示用这个）
 *   'http'  —— 所有数据走 apiBase 指向的后端接口（阿里云函数计算 / ECS 上的 Node 服务等）
 *
 * apiBase 示例：
 *   'https://你的函数地址.cn-hangzhou.fcapp.run/api'
 *   'https://api.example.com/api'
 */
window.APP_CONFIG = {
  mode: 'local',
  apiBase: ''
};
