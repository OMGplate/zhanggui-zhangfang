/* 登录 / 注册：校验在页面上做体验层提示，账号数据交给接口层 Api.auth */
(function () {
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

  let mode = 'login';
  let currentRole = '';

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

    inviteField.hidden = !(isRegister && currentRole === 'boss');
    errorText.textContent = '';
    passwordInput.setAttribute('autocomplete', isRegister ? 'new-password' : 'current-password');
  }

  tabLogin.addEventListener('click', function () { switchMode('login'); });
  tabRegister.addEventListener('click', function () { switchMode('register'); });

  roleCards.forEach(function (card) {
    card.addEventListener('click', function () {
      roleCards.forEach(function (item) { item.classList.remove('is-active'); });
      card.classList.add('is-active');
      currentRole = card.dataset.role;
      inviteField.hidden = !(mode === 'register' && currentRole === 'boss');
      errorText.textContent = '';
    });
  });

  loginForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const account = accountInput.value.trim();
    const password = passwordInput.value;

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

    if (mode === 'login') {
      Api.auth.login(account, password, currentRole)
        .then(function () {
          window.location.href = 'index.html';
        })
        .catch(function (error) {
          errorText.textContent = error.message;
        });
      return;
    }

    // 注册
    if (confirmInput.value !== password) {
      errorText.textContent = '两次输入的密码不一致';
      confirmInput.focus();
      return;
    }
    if (currentRole === 'boss' && inviteInput.value.trim() !== '8888') {
      errorText.textContent = '老板邀请码不对，演示邀请码是 8888';
      inviteInput.focus();
      return;
    }

    Api.auth.register({
      account: account,
      password: password,
      role: currentRole,
      inviteCode: inviteInput.value.trim()
    })
      .then(function () {
        window.location.href = 'index.html';
      })
      .catch(function (error) {
        errorText.textContent = error.message;
      });
  });

  if (window.location.hash === '#register') {
    switchMode('register');
  }
})();
