/* 登录 / 注册：先选公司（归属校验），成功后进入经营场景页 */
(function () {
  const panelTitle = document.getElementById('panelTitle');
  const panelSub = document.getElementById('panelSub');
  const demoHint = document.getElementById('demoHint');
  const submitBtn = document.getElementById('submitBtn');

  const companySelect = document.getElementById('companySelect');
  const companyModal = document.getElementById('companyModal');
  const companyError = document.getElementById('companyError');
  const roleCards = document.querySelectorAll('.role-card');
  const loginForm = document.getElementById('loginForm');
  const accountInput = document.getElementById('account');
  const passwordInput = document.getElementById('password');
  const confirmField = document.getElementById('confirmField');
  const confirmInput = document.getElementById('confirmPassword');
  const inviteField = document.getElementById('inviteField');
  const inviteInput = document.getElementById('inviteCode');
  const errorText = document.getElementById('errorText');
  const tabLogin = document.getElementById('tabLogin');
  const tabRegister = document.getElementById('tabRegister');

  let mode = 'login';
  let currentRole = '';
  let companies = [];
  let modules = [];
  const NEXT_PAGE = 'scenes.html';

  /* ---------- 公司/店铺列表 ---------- */
  Promise.all([Api.shops.list(), Api.shops.currentId(), Api.modules.list()])
    .then(function (res) {
      companies = res[0];
      const currentId = res[1];
      modules = res[2];
      companySelect.innerHTML = companies.map(function (s) {
        const mod = modules.find(function (m) { return m.id === s.moduleId; });
        const label = s.name + '（' + (mod ? mod.name : s.moduleId) + '）';
        return '<option value="' + s.id + '"' + (s.id === currentId ? ' selected' : '') + '>' + escapeHtml(label) + '</option>';
      }).join('');
    })
    .catch(function (error) {
      errorText.textContent = '公司列表加载失败：' + error.message;
    });

  companySelect.addEventListener('change', function () {
    errorText.textContent = '';
  });

  /* ---------- 登录 / 注册页签 ---------- */
  function switchMode(next) {
    mode = next;
    const isRegister = mode === 'register';

    tabLogin.classList.toggle('is-active', !isRegister);
    tabRegister.classList.toggle('is-active', isRegister);

    panelTitle.textContent = isRegister ? '创建账号' : '欢迎回来';
    panelSub.textContent = isRegister
      ? '账号会归属到上面选中的公司，登录时也要选同一家公司。'
      : '先选公司和身份，再进经营场景。';

    confirmField.hidden = !isRegister;
    submitBtn.textContent = isRegister ? '注册并进入' : '进入经营场景';
    demoHint.textContent = isRegister
      ? '注册到当前选中的公司；注册老板需要邀请码 8888'
      : '演示账号 admin / staff 属于「掌柜广告店」，密码 123456';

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

  /* ---------- 提交登录 / 注册 ---------- */
  loginForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const shopId = companySelect.value;
    const account = accountInput.value.trim();
    const password = passwordInput.value;

    if (shopId === '') {
      errorText.textContent = '请先选择公司 / 店铺';
      return;
    }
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
      Api.auth.login(account, password, currentRole, shopId)
        .then(function () { window.location.href = NEXT_PAGE; })
        .catch(function (error) { errorText.textContent = error.message; });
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
      inviteCode: inviteInput.value.trim(),
      shopId: shopId
    })
      .then(function () { window.location.href = NEXT_PAGE; })
      .catch(function (error) { errorText.textContent = error.message; });
  });

  /* ---------- 新建公司（同时创建老板账号） ---------- */
  function renderModuleOptions() {
    const container = document.getElementById('companyModuleOptions');
    const firstReady = modules.find(function (m) { return m.status === 'ready'; });
    container.innerHTML = modules.map(function (m) {
      const ready = m.status === 'ready';
      const checked = ready && m === firstReady;
      return '<label class="module-option' + (ready ? '' : ' is-disabled') + '">' +
        '<input type="radio" name="newCompanyModule" value="' + m.id + '"' + (ready ? '' : ' disabled') + (checked ? ' checked' : '') + '>' +
        '<span class="module-name">' + escapeHtml(m.name) + '</span>' +
        '<span class="module-desc">' + escapeHtml(m.desc || '') + '</span>' +
        (ready ? '' : '<span class="tag tag-neutral">待补充</span>') +
      '</label>';
    }).join('');
  }

  function openCompanyModal() {
    document.getElementById('newCompanyName').value = '';
    document.getElementById('newBossAccount').value = '';
    document.getElementById('newBossPassword').value = '';
    companyError.textContent = '';
    renderModuleOptions();
    companyModal.hidden = false;
    document.getElementById('newCompanyName').focus();
  }

  function closeCompanyModal() {
    companyModal.hidden = true;
  }

  document.getElementById('newCompanyBtn').addEventListener('click', openCompanyModal);
  document.getElementById('companyModalClose').addEventListener('click', closeCompanyModal);
  document.getElementById('companyCancel').addEventListener('click', closeCompanyModal);
  companyModal.addEventListener('click', function (event) {
    if (event.target === companyModal) closeCompanyModal();
  });

  document.getElementById('companyCreate').addEventListener('click', function () {
    const shopName = document.getElementById('newCompanyName').value.trim();
    const account = document.getElementById('newBossAccount').value.trim();
    const password = document.getElementById('newBossPassword').value;
    const checked = document.querySelector('input[name="newCompanyModule"]:checked');

    if (shopName === '') { companyError.textContent = '请填写公司名称'; return; }
    if (!checked) { companyError.textContent = '请选择一个经营场景'; return; }
    if (account === '') { companyError.textContent = '请填写老板账号'; return; }
    if (password.length < 6) { companyError.textContent = '密码至少 6 位'; return; }

    Api.auth.registerCompany({
      shopName: shopName,
      moduleId: checked.value,
      account: account,
      password: password
    })
      .then(function () { window.location.href = NEXT_PAGE; })
      .catch(function (error) { companyError.textContent = error.message; });
  });

  if (window.location.hash === '#register') {
    switchMode('register');
  }
})();
