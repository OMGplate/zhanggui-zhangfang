/* ============================================================
   login.html 的交互脚本（登录 + 注册）
   ------------------------------------------------------------
   结构：
     1. 演示数据（首次打开时写入两个账号）
     2. 几个小工具函数：读用户表 / 存用户表 / 按账号找人 / 存登录态
     3. 登录 / 注册 页签切换
     4. 选身份
     5. 提交：先做公共校验，再分开走登录或注册

   今天新借的工具（12/9 正好讲）：
     函数、for 循环、数组 push、对象的属性
   ============================================================ */

/* ---------- 1. 演示账号：只在本地还没有用户表时写入一次 ---------- */
const USERS_KEY = 'users';

if (localStorage.getItem(USERS_KEY) === null) {
  const demoUsers = [
    { account: 'admin', password: '123456', role: 'boss', roleText: '老板' },
    { account: 'staff', password: '123456', role: 'employee', roleText: '员工' }
  ];
  localStorage.setItem(USERS_KEY, JSON.stringify(demoUsers));
}

/* ---------- 2. 四个小函数 ---------- */
// 读用户表：localStorage 里存的是字符串，要先转回数组
function readUsers() {
  const text = localStorage.getItem(USERS_KEY);
  return text === null ? [] : JSON.parse(text);
}

// 存用户表：数组不能直接存，要先转成字符串
function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// 按账号找人：找到就返回那个用户对象，找不到返回 null
function findUser(account) {
  const users = readUsers();
  for (let i = 0; i < users.length; i++) {
    if (users[i].account === account) {
      return users[i];
    }
  }
  return null;
}

// 存登录态并跳首页
function saveSession(user) {
  const session = {
    account: user.account,
    role: user.role,
    roleText: user.roleText,
    loginAt: new Date().toLocaleString('zh-CN')
  };
  localStorage.setItem('role', user.role);
  localStorage.setItem('user', JSON.stringify(session));
  window.location.href = 'index.html';
}

/* ---------- 3. 抓元素 ---------- */
const tabLogin = document.getElementById('tabLogin');
const tabRegister = document.getElementById('tabRegister');
const panelTitle = document.getElementById('panelTitle');
const panelSub = document.getElementById('panelSub');
const demoHint = document.getElementById('demoHint');
const submitBtn = document.getElementById('submitBtn');

const roleCards = document.querySelectorAll('.role-card');
const loginForm = document.getElementById('loginForm');
const accountInput = document.getElementById('account');
const passwordInput = document.getElementById('password');
const confirmField = document.getElementById('confirmField');
const confirmInput = document.getElementById('confirmPassword');
const inviteField = document.getElementById('inviteField');
const inviteInput = document.getElementById('inviteCode');
const errorText = document.getElementById('errorText');

/* ---------- 4. 两个状态变量 ---------- */
let mode = 'login'; // 'login' 或 'register'
let currentRole = ''; // 'boss' 或 'employee'，空字符串 = 没选

/* ---------- 5. 页签切换：同一个表单，换的是文案和隐藏的字段 ---------- */
function switchMode(next) {
  mode = next;
  const isRegister = mode === 'register';

  tabLogin.classList.toggle('is-active', !isRegister);
  tabRegister.classList.toggle('is-active', isRegister);

  panelTitle.textContent = isRegister ? '创建账号' : '欢迎回来';
  panelSub.textContent = isRegister
    ? '选好身份再注册，账号存进浏览器的本地用户表。'
    : '先选身份，再进工作台。身份决定你进来能看到什么。';

  confirmField.hidden = !isRegister;
  submitBtn.textContent = isRegister ? '注册并进入' : '进入工作台';
  demoHint.textContent = isRegister
    ? '老板账号需要邀请码，演示邀请码：8888'
    : '演示账号：admin / staff，密码都是 123456';

  // 邀请码只有「注册 + 老板」才需要
  inviteField.hidden = !(isRegister && currentRole === 'boss');

  errorText.textContent = '';
  passwordInput.setAttribute('autocomplete', isRegister ? 'new-password' : 'current-password');
}

tabLogin.addEventListener('click', function () {
  switchMode('login');
});

tabRegister.addEventListener('click', function () {
  switchMode('register');
});

/* ---------- 6. 选身份 ---------- */
roleCards.forEach(function (card) {
  card.addEventListener('click', function () {
    roleCards.forEach(function (item) {
      item.classList.remove('is-active');
    });
    card.classList.add('is-active');
    currentRole = card.dataset.role;

    // 选中老板、且当前在注册页，才把邀请码露出来
    inviteField.hidden = !(mode === 'register' && currentRole === 'boss');
    errorText.textContent = '';
  });
});

/* ---------- 7. 提交 ---------- */
loginForm.addEventListener('submit', function (event) {
  event.preventDefault();

  const account = accountInput.value.trim();
  const password = passwordInput.value;

  // 7.1 三种身份下都要校验的公共项
  if (currentRole === '') {
    errorText.textContent = '请先选择「我是老板」或「我是员工」';
    return;
  }
  if (account === '') {
    errorText.textContent = '账号不能为空';
    accountInput.focus();
    return;
  }
  if (account.length < 2) {
    errorText.textContent = '账号至少 2 个字符';
    accountInput.focus();
    return;
  }
  if (password.length < 6) {
    errorText.textContent = '密码至少 6 位';
    passwordInput.focus();
    return;
  }

  // 7.2 分岔：登录 or 注册
  if (mode === 'login') {
    const user = findUser(account);

    if (user === null) {
      errorText.textContent = '这个账号还没注册，点上面的「注册」先建一个';
      return;
    }
    if (user.password !== password) {
      errorText.textContent = '密码不对，再试一次';
      passwordInput.focus();
      return;
    }
    if (user.role !== currentRole) {
      // 注册时是员工，登录时却点了老板，必须拦住
      errorText.textContent = '这个账号注册的身份是「' + user.roleText + '」，请选择对应身份';
      return;
    }

    saveSession(user);
    return;
  }

  // 7.3 注册
  const confirmPassword = confirmInput.value;

  if (confirmPassword !== password) {
    errorText.textContent = '两次输入的密码不一致';
    confirmInput.focus();
    return;
  }
  if (currentRole === 'boss' && inviteInput.value.trim() !== '8888') {
    errorText.textContent = '老板邀请码不对，演示邀请码是 8888';
    inviteInput.focus();
    return;
  }
  if (findUser(account) !== null) {
    errorText.textContent = '这个账号已经注册过了，直接登录吧';
    return;
  }

  const users = readUsers();
  users.push({
    account: account,
    password: password,
    role: currentRole,
    roleText: currentRole === 'boss' ? '老板' : '员工',
    createdAt: new Date().toLocaleString('zh-CN')
  });
  saveUsers(users);

  // 注册完直接帮用户登进去，省一次输入
  saveSession({
    account: account,
    role: currentRole,
    roleText: currentRole === 'boss' ? '老板' : '员工'
  });
});

/* ---------- 8. 支持 login.html#register 直接打开注册页 ---------- */
if (window.location.hash === '#register') {
  switchMode('register');
}
