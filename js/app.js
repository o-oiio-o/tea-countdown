/* 场景切换、控制面板（同一按钮开合）、全屏与快捷键 */
(() => {
  window.ZenReady.then(cfg => {
    const scenes = [...document.querySelectorAll('.scene')];
    const nameEl = document.getElementById('sceneName');
    const panel = document.getElementById('panel');
    const reveal = document.getElementById('reveal');
    const P = cfg.panel;
    let current = cfg.scene.startIndex || 0, timer = null;

    function setScene(i) {
      current = (i + scenes.length) % scenes.length;
      scenes.forEach((s, n) => s.classList.toggle('active', n === current));
      const s = cfg.scenes[current];
      nameEl.textContent = s ? s.name : '';
      document.querySelectorAll('[data-preset]').forEach(b => b.classList.toggle('selected', +b.dataset.preset === current));
      window.ZenNature?.setScene(current);
    }
    function schedule() {
      clearInterval(timer);
      if (document.getElementById('sceneMode').value === 'auto' && cfg.scene.autoAdvance) {
        const ms = +document.getElementById('sceneInterval').value * 1000;
        timer = setInterval(() => setScene(current + 1), ms);
      }
    }
    document.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => setScene(+b.dataset.preset)));
    document.getElementById('sceneMode').addEventListener('change', schedule);
    document.getElementById('sceneInterval').addEventListener('input', e => {
      window.ZenSyncOutput?.(e.target); schedule();
    });
    document.getElementById('cameraMode').addEventListener('change', e => {
      window.ZenCamera?.setAutoOrbit(e.target.value === 'auto');
    });

    function setPanel(open) {
      panel.classList.toggle('open', open);
      panel.setAttribute('aria-hidden', String(!open));
      reveal.setAttribute('aria-expanded', String(open));
      reveal.setAttribute('aria-label', open ? '收起设置' : '打开设置');
      reveal.textContent = open ? P.collapseIcon : P.revealIcon;
      reveal.classList.toggle('is-open', open);
    }
    // 同一个按钮同时负责展开与收起
    reveal.addEventListener('click', () => setPanel(!panel.classList.contains('open')));
    document.getElementById('fullscreen').onclick = () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
      else document.exitFullscreen?.();
    };
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') setPanel(false);
      if (e.key.toLowerCase() === P.fullscreenHotkey && !/input|select|textarea/i.test(e.target.tagName)) document.getElementById('fullscreen').click();
    });

    setScene(current);
    schedule();
    window.ZenApp = { setScene, get current() { return current; }, cfg };
  });
})();
