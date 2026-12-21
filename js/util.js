/* 通用工具：把用户输入转义后再拼进 HTML，防止破坏页面结构（基础 XSS 防护） */
(function () {
  window.escapeHtml = function (text) {
    return String(text == null ? '' : text).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  };
})();
