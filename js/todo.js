/* 后台待办：数据通过 Api.todos 读写 */
(function () {
  const App = window.App;
  const Body = document.getElementById('todoBody');
  const Empty = document.getElementById('emptyText');
  const Reminder = document.getElementById('overdueBar');
  const Search = document.getElementById('searchInput');
  const ProjectCard = document.getElementById('projectCard');
  const ProjectBox = document.getElementById('projectProgress');
  let filter = 'all';
  let keyword = '';
  let allTodos = [];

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

  /* ---------- 项目进度：按同一 project 聚合，按截止日排出阶段顺序 ---------- */
  function renderProjects() {
    // 员工：只要项目里有自己的任务，就能看到该项目全部任务算出的进度
    let source = allTodos.slice();
    if (App.isEmployee) {
      const mine = {};
      allTodos.forEach(function (t) {
        if (t.owner === App.user.account) mine[t.project] = true;
      });
      source = allTodos.filter(function (t) { return mine[t.project]; });
    }

    const groups = {};
    source.forEach(function (t) {
      if (!groups[t.project]) groups[t.project] = [];
      groups[t.project].push(t);
    });

    let projects = Object.keys(groups).map(function (name) {
      const tasks = groups[name].slice().sort(function (a, b) {
        return a.due < b.due ? -1 : (a.due > b.due ? 1 : 0);
      });
      const done = tasks.filter(function (t) { return t.done; }).length;
      const overdue = tasks.filter(isOverdue).length;
      const next = tasks.find(function (t) { return !t.done; }) || null;
      return {
        name: name,
        tasks: tasks,
        total: tasks.length,
        done: done,
        overdue: overdue,
        next: next,
        allDone: done === tasks.length
      };
    });

    if (keyword !== '') {
      projects = projects.filter(function (p) {
        const text = p.name + ' ' + p.tasks.map(function (t) { return t.task; }).join(' ');
        return text.toLowerCase().indexOf(keyword) !== -1;
      });
    }

    projects.sort(function (a, b) {
      const rankA = a.allDone ? 2 : (a.overdue > 0 ? 0 : 1);
      const rankB = b.allDone ? 2 : (b.overdue > 0 ? 0 : 1);
      if (rankA !== rankB) return rankA - rankB;
      return a.tasks[0].due < b.tasks[0].due ? -1 : (a.tasks[0].due > b.tasks[0].due ? 1 : 0);
    });

    ProjectCard.hidden = projects.length === 0;

    ProjectBox.innerHTML = projects.map(function (p) {
      const percent = p.total > 0 ? Math.round(p.done / p.total * 100) : 0;

      let tagHtml;
      if (p.allDone) tagHtml = '<span class="tag tag-success">已完结</span>';
      else if (p.overdue > 0) tagHtml = '<span class="tag tag-danger">有逾期 ' + p.overdue + ' 项</span>';
      else if (p.done === 0) tagHtml = '<span class="tag tag-neutral">未开始</span>';
      else tagHtml = '<span class="tag tag-primary">进行中</span>';

      const stageText = p.allDone
        ? '全部 ' + p.total + ' 项任务都已完成'
        : (p.done === 0
          ? '还没开始，下一步：' + p.next.task
          : '已完成 ' + p.done + '/' + p.total + '，下一步：' + p.next.task);

      const taskChips = p.tasks.map(function (t) {
        let cls = 'project-task';
        let mark = '· ';
        if (t.done) {
          cls += ' is-done';
          mark = '✓ ';
        } else if (isOverdue(t)) {
          cls += ' is-overdue';
          mark = '! ';
        } else if (p.next && t === p.next) {
          cls += ' is-next';
          mark = '▶ ';
        }
        return '<span class="' + cls + '">' + mark + t.task + '</span>';
      }).join('');

      let cardCls = 'project-card';
      if (p.allDone) cardCls += ' is-done';
      if (p.overdue > 0) cardCls += ' is-overdue';

      return '<article class="' + cardCls + '">' +
        '<div class="project-head">' +
          '<h3>' + p.name + '</h3>' +
          tagHtml +
        '</div>' +
        '<p class="project-stage">' + stageText + '</p>' +
        '<div class="project-bar"><span class="project-bar-fill" style="width: ' + percent + '%;"></span></div>' +
        '<div class="project-tasks">' + taskChips + '</div>' +
        '<p class="project-meta">共 ' + p.total + ' 项任务，已完成 ' + p.done + ' 项' +
          (p.overdue > 0 ? '，逾期 ' + p.overdue + ' 项' : '') + '</p>' +
      '</article>';
    }).join('');
  }

  function render() {
    let list = allTodos.slice();

    // 员工只看自己的任务
    if (App.isEmployee) {
      list = list.filter(function (t) { return t.owner === App.user.account; });
    }

    if (keyword !== '') {
      list = list.filter(function (t) {
        return (t.task + ' ' + t.project + ' ' + t.customer + ' ' + t.ownerName + ' ' + t.due)
          .toLowerCase().indexOf(keyword) !== -1;
      });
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
      return '<tr' + (overdue ? ' class="is-overdue"' : '') + '>' +
        '<td><input type="checkbox" data-id="' + t.id + '"' + (t.done ? ' checked' : '') + ' aria-label="标记完成"></td>' +
        '<td' + doneStyle + '>' + t.task + '</td>' +
        '<td' + doneStyle + '>' + t.project + '</td>' +
        '<td>' + t.ownerName + '</td>' +
        '<td' + dueStyle + '>' + t.due + '</td>' +
        '<td><span class="tag ' + status.cls + '">' + status.text + '</span></td>' +
      '</tr>';
    }).join('');

    Empty.querySelector('p').textContent = keyword !== ''
      ? '没有找到匹配的任务，换个词试试。'
      : '暂无任务。去「员工报价」成交一单，这里会自动生成待办。';
    Empty.hidden = list.length > 0;

    // 逾期提醒条（不受筛选影响，但员工只统计自己的任务）
    const overdueAll = allTodos
      .filter(function (t) { return !App.isEmployee || t.owner === App.user.account; })
      .filter(isOverdue);
    Reminder.hidden = overdueAll.length === 0;
    if (overdueAll.length > 0) {
      Reminder.innerHTML = '<span>有 ' + overdueAll.length + ' 项任务已逾期，已置顶标红</span>';
    }

    renderProjects();
  }

  function reload() {
    return Api.todos.list().then(function (list) {
      allTodos = list;
      render();
    });
  }

  Body.addEventListener('change', function (event) {
    const id = event.target.dataset.id;
    if (!id) return;
    Api.todos.setDone(id, event.target.checked)
      .then(reload)
      .catch(function (error) { alert('操作失败：' + error.message); });
  });

  const tabs = document.querySelectorAll('.tab[data-filter]');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      filter = tab.dataset.filter;
      tabs.forEach(function (t) { t.classList.toggle('is-active', t === tab); });
      render();
    });
  });

  Search.addEventListener('input', function () {
    keyword = Search.value.trim().toLowerCase();
    render();
  });

  // 支持从全局搜索带 ?q= 进来自动筛选
  const fromUrl = new URLSearchParams(location.search).get('q');
  if (fromUrl) {
    Search.value = fromUrl;
    keyword = fromUrl.trim().toLowerCase();
  }

  reload().catch(function (error) {
    Body.innerHTML = '<tr><td colspan="6" class="empty">加载失败：' + error.message + '</td></tr>';
  });
})();
