/* 后台待办：按项目合并展示 + 项目进度 + 取消完成二次确认 */
(function () {
  const App = window.App;
  const Body = document.getElementById('todoGroups');
  const Empty = document.getElementById('emptyText');
  const Reminder = document.getElementById('overdueBar');
  const Search = document.getElementById('searchInput');
  const ConfirmModal = document.getElementById('confirmModal');
  const ConfirmText = document.getElementById('confirmText');
  const ConfirmSub = document.getElementById('confirmSub');
  const ConfirmOk = document.getElementById('confirmOk');

  let filter = 'all';
  let keyword = '';
  let allTodos = [];
  let pendingUncheck = null;

  function startOfToday() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function isOverdue(todo) {
    return !todo.done && new Date(todo.due) < startOfToday();
  }

  function statusOf(todo) {
    if (todo.done) return { text: '已完成', cls: 'tag-success' };
    if (isOverdue(todo)) return { text: '已逾期', cls: 'tag-danger' };
    return { text: '待处理', cls: 'tag-neutral' };
  }

  function byDue(a, b) {
    return a.due < b.due ? -1 : (a.due > b.due ? 1 : 0);
  }

  function matchRow(t) {
    if (keyword === '') return true;
    return (t.task + ' ' + t.project + ' ' + t.customer + ' ' + t.ownerName + ' ' + t.due)
      .toLowerCase().indexOf(keyword) !== -1;
  }

  function taskChip(t, next) {
    let cls = 'project-task';
    let mark = '· ';
    if (t.done) {
      cls += ' is-done';
      mark = '✓ ';
    } else if (isOverdue(t)) {
      cls += ' is-overdue';
      mark = '! ';
    } else if (next && t === next) {
      cls += ' is-next';
      mark = '▶ ';
    }
    return '<span class="' + cls + '">' + mark + escapeHtml(t.task) + '</span>';
  }

  function render() {
    // 角色可见的任务
    let visible = allTodos.slice();
    if (App.isEmployee) {
      visible = visible.filter(function (t) { return t.owner === App.user.account; });
    }

    // 项目范围：员工看到自己参与的项目，但进度用整个项目的任务算
    const projectNames = [];
    visible.forEach(function (t) {
      if (projectNames.indexOf(t.project) === -1) projectNames.push(t.project);
    });

    const groups = projectNames.map(function (name) {
      const allTasks = allTodos.filter(function (t) { return t.project === name; }).sort(byDue);
      const done = allTasks.filter(function (t) { return t.done; }).length;
      const overdue = allTasks.filter(isOverdue).length;
      const next = allTasks.find(function (t) { return !t.done; }) || null;
      return {
        name: name,
        allTasks: allTasks,
        rows: visible.filter(function (t) { return t.project === name; }),
        total: allTasks.length,
        done: done,
        overdue: overdue,
        next: next,
        allDone: allTasks.length > 0 && done === allTasks.length
      };
    }).map(function (g) {
      // 关键词 + 页签只筛任务行，项目进度仍按整个项目算
      let rows = g.rows.filter(matchRow);
      if (filter === 'pending') rows = rows.filter(function (t) { return !t.done; });
      if (filter === 'done') rows = rows.filter(function (t) { return t.done; });
      g.rows = rows.sort(byDue);
      return g;
    }).filter(function (g) { return g.rows.length > 0; });

    groups.sort(function (a, b) {
      const rankA = a.allDone ? 2 : (a.overdue > 0 ? 0 : 1);
      const rankB = b.allDone ? 2 : (b.overdue > 0 ? 0 : 1);
      if (rankA !== rankB) return rankA - rankB;
      return byDue(a.allTasks[0], b.allTasks[0]);
    });

    Body.innerHTML = groups.map(function (g) {
      const percent = g.total > 0 ? Math.round(g.done / g.total * 100) : 0;

      let tagHtml;
      if (g.allDone) tagHtml = '<span class="tag tag-success">已完结</span>';
      else if (g.overdue > 0) tagHtml = '<span class="tag tag-danger">有逾期 ' + g.overdue + ' 项</span>';
      else if (g.done === 0) tagHtml = '<span class="tag tag-neutral">未开始</span>';
      else tagHtml = '<span class="tag tag-primary">进行中</span>';

      const stageText = g.allDone
        ? '全部 ' + g.total + ' 项任务都已完成'
        : (g.done === 0
          ? '还没开始，下一步：' + escapeHtml(g.next.task)
          : '已完成 ' + g.done + '/' + g.total + '，下一步：' + escapeHtml(g.next.task));

      const chips = g.allTasks.map(function (t) { return taskChip(t, g.next); }).join('');

      const rowsHtml = g.rows.map(function (t) {
        const status = statusOf(t);
        const overdue = isOverdue(t);
        const doneStyle = t.done ? ' style="color: var(--color-text-placeholder); text-decoration: line-through;"' : '';
        const dueStyle = overdue ? ' style="color: var(--color-danger); font-weight: 500;"' : '';
        return '<tr' + (overdue ? ' class="is-overdue"' : '') + '>' +
          '<td><input type="checkbox" data-id="' + escapeHtml(t.id) + '"' + (t.done ? ' checked' : '') + ' aria-label="标记完成"></td>' +
          '<td' + doneStyle + '>' + escapeHtml(t.task) + '</td>' +
          '<td>' + escapeHtml(t.ownerName) + '</td>' +
          '<td' + dueStyle + '>' + escapeHtml(t.due) + '</td>' +
          '<td><span class="tag ' + status.cls + '">' + status.text + '</span></td>' +
        '</tr>';
      }).join('');

      let groupCls = 'project-group';
      if (g.allDone) groupCls += ' is-done';
      if (g.overdue > 0) groupCls += ' is-overdue';

      return '<article class="' + groupCls + '">' +
        '<div class="project-group-head">' +
          '<div class="project-group-top">' +
            '<h2 class="project-group-title">' + escapeHtml(g.name) + '</h2>' +
            tagHtml +
          '</div>' +
          '<p class="project-group-meta">' + stageText + ' · 共 ' + g.total + ' 项，已完成 ' + g.done + ' 项' +
            (g.overdue > 0 ? '，逾期 ' + g.overdue + ' 项' : '') + '</p>' +
          '<div class="project-bar"><span class="project-bar-fill" style="width: ' + percent + '%;"></span></div>' +
          '<div class="project-tasks">' + chips + '</div>' +
        '</div>' +
        '<div class="table-wrap">' +
          '<table class="data-table">' +
            '<thead><tr>' +
              '<th style="width: 56px;">完成</th>' +
              '<th>任务</th>' +
              '<th>负责人</th>' +
              '<th>截止日</th>' +
              '<th>状态</th>' +
            '</tr></thead>' +
            '<tbody>' + rowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
      '</article>';
    }).join('');

    Empty.querySelector('p').textContent = keyword !== ''
      ? '没有找到匹配的任务，换个词试试。'
      : (filter === 'done' ? '还没有已完成的任务。' : '暂无任务。去「员工报价」成交一单，这里会自动生成待办。');
    Empty.hidden = groups.length > 0;

    // 逾期提醒条（不受筛选影响，员工只统计自己的任务）
    const overdueAll = allTodos
      .filter(function (t) { return !App.isEmployee || t.owner === App.user.account; })
      .filter(isOverdue);
    Reminder.hidden = overdueAll.length === 0;
    if (overdueAll.length > 0) {
      Reminder.innerHTML = '<span>有 ' + overdueAll.length + ' 项任务已逾期，已置顶标红</span>';
    }
  }

  function reload() {
    return Api.todos.list().then(function (list) {
      allTodos = list;
      render();
    });
  }

  /* ---------- 勾选：勾选直接生效；取消勾选先弹确认 ---------- */
  Body.addEventListener('change', function (event) {
    const checkbox = event.target;
    const id = checkbox.dataset.id;
    if (!id) return;

    const todo = allTodos.find(function (t) { return t.id === id; });
    if (!todo) return;

    if (checkbox.checked) {
      Api.todos.setDone(id, true)
        .then(reload)
        .catch(function (error) {
          checkbox.checked = false;
          alert('操作失败：' + error.message);
        });
      return;
    }

    // 取消勾选：先把界面还原，等用户确认
    checkbox.checked = true;
    pendingUncheck = { id: id, task: todo.task, project: todo.project };
    ConfirmText.textContent = '确定把「' + todo.task + '」改回未完成吗？';
    ConfirmSub.textContent = '项目：' + todo.project + '。改回后它可能会重新变成逾期任务。';
    ConfirmModal.hidden = false;
    document.getElementById('confirmCancel').focus();
  });

  function closeConfirm() {
    ConfirmModal.hidden = true;
    pendingUncheck = null;
  }

  document.getElementById('confirmCancel').addEventListener('click', closeConfirm);
  document.getElementById('confirmClose').addEventListener('click', closeConfirm);
  ConfirmModal.addEventListener('click', function (event) {
    if (event.target === ConfirmModal) closeConfirm();
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !ConfirmModal.hidden) closeConfirm();
  });

  ConfirmOk.addEventListener('click', function () {
    if (!pendingUncheck) { closeConfirm(); return; }
    const target = pendingUncheck;
    ConfirmOk.disabled = true;
    Api.todos.setDone(target.id, false)
      .then(function () {
        ConfirmOk.disabled = false;
        closeConfirm();
        return reload();
      })
      .catch(function (error) {
        ConfirmOk.disabled = false;
        closeConfirm();
        alert('操作失败：' + error.message);
      });
  });

  /* ---------- 搜索 & 页签 ---------- */
  Search.addEventListener('input', function () {
    keyword = Search.value.trim().toLowerCase();
    render();
  });

  const tabs = document.querySelectorAll('.tab[data-filter]');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      filter = tab.dataset.filter;
      tabs.forEach(function (t) { t.classList.toggle('is-active', t === tab); });
      render();
    });
  });

  // 支持从全局搜索带 ?q= 进来自动筛选
  const fromUrl = new URLSearchParams(location.search).get('q');
  if (fromUrl) {
    Search.value = fromUrl;
    keyword = fromUrl.trim().toLowerCase();
  }

  reload().catch(function (error) {
    Body.innerHTML = '<p class="empty">加载失败：' + escapeHtml(error.message) + '</p>';
  });
})();
