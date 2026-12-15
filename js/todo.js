/* 后台待办：列表渲染 / 逾期置顶标红 / 勾选完成 / 角色过滤 */
(function () {
  const App = window.App;
  const Body = document.getElementById('todoBody');
  const Empty = document.getElementById('emptyText');
  const Reminder = document.getElementById('overdueBar');
  let filter = 'all';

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

  function render() {
    let list = ZZ.load('todos');

    // 员工只看自己的任务
    if (App.isEmployee) {
      list = list.filter(function (t) { return t.owner === App.user.account; });
    }

    if (filter === 'pending') list = list.filter(function (t) { return !t.done; });
    if (filter === 'done') list = list.filter(function (t) { return t.done; });

    // 排序：逾期最前，其次按截止日，已完成排最后
    list.sort(function (a, b) {
      const rankA = a.done ? 2 : (isOverdue(a) ? 0 : 1);
      const rankB = b.done ? 2 : (isOverdue(b) ? 0 : 1);
      if (rankA !== rankB) return rankA - rankB;
      return a.due < b.due ? -1 : (a.due > b.due ? 1 : 0);
    });

    Body.innerHTML = list.map(function (t) {
      const status = statusOf(t);
      const overdue = isOverdue(t);
      const doneStyle = t.done ? ' style="color: var(--color-text-placeholder); text-decoration: line-through;"' : '';
      const dueStyle = overdue ? ' style="color: var(--color-danger); font-weight: 500;"' : '';
      return '<tr>' +
        '<td><input type="checkbox" data-id="' + t.id + '"' + (t.done ? ' checked' : '') + ' aria-label="标记完成"></td>' +
        '<td' + doneStyle + '>' + t.task + '</td>' +
        '<td' + doneStyle + '>' + t.project + '</td>' +
        '<td>' + t.ownerName + '</td>' +
        '<td' + dueStyle + '>' + t.due + '</td>' +
        '<td><span class="tag ' + status.cls + '">' + status.text + '</span></td>' +
      '</tr>';
    }).join('');

    Empty.hidden = list.length > 0;

    // 逾期提醒条（不受筛选影响）
    const all = ZZ.load('todos').filter(isOverdue);
    Reminder.hidden = all.length === 0;
    if (all.length > 0) {
      Reminder.innerHTML = '<span>有 ' + all.length + ' 项任务已逾期，已置顶标红</span>';
    }
  }

  Body.addEventListener('change', function (event) {
    const id = event.target.dataset.id;
    if (!id) return;
    const todos = ZZ.load('todos');
    const todo = todos.find(function (t) { return t.id === id; });
    if (todo) {
      todo.done = event.target.checked;
      ZZ.save('todos', todos);
      render();
    }
  });

  const tabs = document.querySelectorAll('.tab[data-filter]');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      filter = tab.dataset.filter;
      tabs.forEach(function (t) { t.classList.toggle('is-active', t === tab); });
      render();
    });
  });

  render();
})();
