/* 经营场景选择页：按模块渲染卡片，广告制作可进入，其它场景待补充 */
(function () {
  const grid = document.getElementById('sceneGrid');

  Api.modules.list()
    .then(function (mods) {
      grid.innerHTML = mods.map(function (m) {
        const ready = m.status === 'ready';
        return '<article class="scene-card' + (ready ? '' : ' is-coming') + '">' +
          '<div class="scene-head">' +
            '<h2>' + escapeHtml(m.name) + '</h2>' +
            (ready ? '<span class="tag tag-success">可进入</span>' : '<span class="tag tag-neutral">待补充</span>') +
          '</div>' +
          '<p class="scene-desc">' + escapeHtml(m.desc || '') + '</p>' +
          (ready
            ? '<a class="btn btn-primary" href="index.html">进入经营</a>'
            : '<button class="btn" type="button" disabled>待补充</button>') +
        '</article>';
      }).join('');
    })
    .catch(function (error) {
      grid.innerHTML = '<p class="empty">场景加载失败：' + escapeHtml(error.message) + '</p>';
    });
})();
