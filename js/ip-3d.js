/* 登录页 3D 喵掌柜：跟随鼠标倾斜 + 轻微视差（CSS 3D 变换，不依赖任何库） */
(function () {
  const stage = document.getElementById('ipStage');
  const card = document.getElementById('ip3d');
  if (!stage || !card) return;

  // 用户系统开了“减少动效”或触屏设备，就不绑定鼠标跟随
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  let targetX = 0; // -1 ~ 1，鼠标在舞台中心左/右
  let targetY = 0; // -1 ~ 1，鼠标在舞台中心上/下
  let curX = 0;
  let curY = 0;
  let raf = null;

  const MAX_TILT = 14; // 最大倾斜角度
  const shadow = stage.querySelector('.ip-3d-shadow');

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function render() {
    // 缓动：cur 慢慢追上 target，鼠标停下时不会硬邦邦地跳
    curX += (targetX - curX) * 0.12;
    curY += (targetY - curY) * 0.12;

    const rotateY = curX * MAX_TILT;
    const rotateX = -curY * MAX_TILT;

    // 倾斜 + 向鼠标方向轻微平移
    card.style.transform =
      'rotateX(' + rotateX.toFixed(2) + 'deg) rotateY(' + rotateY.toFixed(2) + 'deg) ' +
      'translate3d(' + (curX * 8).toFixed(2) + 'px,' + (curY * 6).toFixed(2) + 'px, 0)';

    if (shadow) {
      shadow.style.transform = 'translateX(' + (curX * 10).toFixed(2) + 'px) scale(' + (1 - Math.abs(curX) * 0.08).toFixed(3) + ')';
    }

    if (Math.abs(targetX - curX) > 0.001 || Math.abs(targetY - curY) > 0.001) {
      raf = requestAnimationFrame(render);
    } else {
      raf = null;
    }
  }

  function kick() {
    if (raf === null) raf = requestAnimationFrame(render);
  }

  window.addEventListener('mousemove', function (event) {
    const rect = stage.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    // 以“舞台中心到屏幕边缘”的距离归一化，鼠标离猫越远倾斜越大
    targetX = clamp((event.clientX - cx) / (window.innerWidth / 2), -1, 1);
    targetY = clamp((event.clientY - cy) / (window.innerHeight / 2), -1, 1);
    kick();
  });

  // 鼠标离开窗口时回正
  document.addEventListener('mouseleave', function () {
    targetX = 0;
    targetY = 0;
    kick();
  });
})();
