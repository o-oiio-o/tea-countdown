/* 所有可调项统一来自 config/settings.json，本文件只负责加载与注入 */
(() => {
  // 注意：以下是「防白屏兜底」，不是配置项。正常 HTTP 部署不会走到这里；
  // 日常改文案、数值、场景、锚点、粒子参数一律只改 config/settings.json。
  const FALLBACK = {
    meta: { title: '松风茶境 · Zen Music', themeColor: '#07120f', lang: 'zh-CN' },
    brand: { seal: '放<br>鬆', main: '茶', en: 'zen<br>music', vertical: '韵清音' },
    palette: { ink: '#f7f0df', gold: '#d8bd8b', panel: 'rgba(8,18,16,.86)' },
    defaults: { sceneMode: 'auto', sceneInterval: 45, captionInput: '离美好时光还有', textColor: '#fff4df', speedInput: 34, floatInput: '心静茶香 · 云淡风轻 · 慢煮时光', volume: .65, shuffle: false, loop: true },
    ranges: { sceneInterval: { min: 15, max: 120, step: 1, unit: '秒' }, speedInput: { min: 0, max: 160, step: 1, unit: '' }, volume: { min: 0, max: 1, step: .01, unit: '' } },
    scene: { startIndex: 0, fadeMs: 2200, autoAdvance: true },
    camera: { baseScale: 1.18, autoOrbit: true, orbitPeriodSec: 96, dollyAmplitude: .022, dollyPeriodSec: 31, pointerStrength: .55, gyroStrength: .6, pointerSmoothing: .045, imageSize: [2048, 1152], depth: { far: .55, backdrop: 1, mid: 1.35, near: 1.9 } },
    countdown: { defaultOffsetMinutes: 60, roundToMinute: true, tickMs: 250, dateLabel: '静心 · 品茶 · 听风', expiredLabel: '美好时刻，已经开始', fallbackCaption: '距离目标还有' },
    floatText: { alpha: .76, sizeMin: 16, sizeMax: 25, shadowBlur: 8, pad: 45, separator: '[·|，,]' },
    particles: {
      smoke: { count: 26, rise: 26, drift: 12, sway: .9, radius: [5, 12], grow: .018, life: 150, color: '232,238,232', maxAlpha: .12 },
      petal: { count: 36, fall: [22, 48], wind: [8, 22], size: [2, 5], alpha: .72, spin: .02 },
      rain: { count: 90, fall: [420, 700], wind: [40, 90], alpha: .22, length: 14 },
      haze: { count: 6, alpha: .05 }
    },
    player: { playlist: 'music/playlist.json', playlistCandidates: ['music/playlist.json', 'Music/playlist.json'], scanDirs: ['music/', 'Music/'], audioExt: ['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac', '.opus', '.webm'], trackSub: '松风入耳 · 静心聆听', emptyTitle: '尚未选择音乐', emptySub: '将音乐文件放入 music 文件夹', emptyHint: '未发现曲目：请确认音乐文件与 playlist.json 位于 music/ 目录' },
    panel: { fullscreenHotkey: 'f', revealIcon: '☰', collapseIcon: '✕', sceneNamesAsButtons: true },
    scenes: [
      { name: '梅庭听雪', image: 'assets/scenes/scene-0.jpg', filter: 'saturate(.9) brightness(.84)', incense: [.45, .742], blooms: [[.78, .40, .10]], branches: [], effects: ['smoke', 'petal', 'haze'], wind: [10, -1], fallTo: .97, petalColor: '#f6e8df' }
    ]
  };

  function inject(cfg) {
    const root = document.documentElement;
    root.lang = cfg.meta.lang || 'zh-CN';
    document.title = cfg.meta.title;
    document.querySelector('meta[name="theme-color"]').content = cfg.meta.themeColor;
    root.style.setProperty('--ink', cfg.palette.ink);
    root.style.setProperty('--gold', cfg.palette.gold);
    root.style.setProperty('--panel', cfg.palette.panel);
    root.style.setProperty('--scene-fade', cfg.scene.fadeMs + 'ms');

    // brand.show = false 可一键隐藏右上角印章与「茶 / zen music / 韵清音」整组文字
    const brand = document.querySelector('.brand');
    if (brand) brand.style.display = cfg.brand.show === false ? 'none' : '';
    const seal = document.querySelector('.seal'), main = document.querySelector('.brand-main');
    const en = document.querySelector('.brand-en'), vert = document.querySelector('.brand-vertical');
    if (seal) seal.innerHTML = cfg.brand.seal;
    if (main) main.textContent = cfg.brand.main;
    if (en) en.innerHTML = cfg.brand.en;
    if (vert) vert.textContent = cfg.brand.vertical;

    // 数值控件范围与默认值全部来自 JSON
    const ranges = cfg.ranges || {};
    Object.keys(ranges).forEach(id => {
      const el = document.getElementById(id); if (!el) return;
      const r = ranges[id];
      if (r.min != null) el.min = r.min;
      if (r.max != null) el.max = r.max;
      if (r.step != null) el.step = r.step;
      el.dataset.unit = r.unit || '';
    });
    Object.keys(cfg.defaults).forEach(id => {
      const el = document.getElementById(id); if (!el) return;
      const v = cfg.defaults[id];
      if (el.type === 'checkbox') el.checked = !!v; else el.value = v;
      syncOutput(el);
    });

    // 场景按钮由场景列表生成，改名字只需改 JSON
    const box = document.getElementById('sceneButtons');
    if (box) {
      box.innerHTML = '';
      cfg.scenes.forEach((s, i) => {
        const b = document.createElement('button');
        b.dataset.preset = i;
        b.textContent = s.name;
        box.appendChild(b);
      });
    }
    // 背景图与色调滤镜也由 JSON 指定
    document.querySelectorAll('.scene').forEach((el, i) => {
      const s = cfg.scenes[i]; if (!s) return;
      const plate = el.querySelector('.plate');
      if (plate) plate.style.backgroundImage = `url("${s.image}")`;
      if (s.filter) el.style.setProperty('--scene-filter', s.filter);
    });
    root.style.setProperty('--ink-text', cfg.defaults.textColor);
  }

  function syncOutput(el) {
    const out = el.nextElementSibling;
    if (out && out.tagName === 'OUTPUT') out.value = el.value + (el.dataset.unit || '');
  }
  window.ZenSyncOutput = syncOutput;

  window.ZenReady = fetch('config/settings.json', { cache: 'no-cache' })
    .then(r => { if (!r.ok) throw new Error('settings.json ' + r.status); return r.json(); })
    .catch(() => {
      console.warn('[松风茶境] 未能读取 config/settings.json，使用内置最小配置。请通过 HTTP 访问（如 Cloudflare Pages 或本地静态服务器）。');
      return FALLBACK;
    })
    .then(cfg => { window.ZenConfig = cfg; inject(cfg); return cfg; });
})();
