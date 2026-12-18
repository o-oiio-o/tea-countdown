/* 音乐播放器：曲库路径与文案来自 config/settings.json
   加载顺序：playlist.json 候选 → 目录扫描（本地静态服务器）→ 明确提示 */
(() => {
  window.ZenReady.then(cfg => {
    const P = cfg.player;
    const audio = document.getElementById('audio'), listEl = document.getElementById('playlist'),
      title = document.getElementById('trackTitle'), sub = document.getElementById('trackSub'),
      play = document.getElementById('play'), seek = document.getElementById('seek');
    sub.textContent = P.emptySub; title.textContent = P.emptyTitle;
    let tracks = [], index = 0, srcFixed = false;
    const fmt = t => { if (!Number.isFinite(t)) return '00:00'; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(Math.floor(t % 60)).padStart(2, '0'); };

    // playlist.json 的候选路径：首选 + 大小写兼容，去重
    const candidates = [...new Set([P.playlist, ...(P.playlistCandidates || [])].filter(Boolean))];
    const exts = (P.audioExt || ['.mp3']).map(e => e.toLowerCase());

    async function readPlaylist(url) {
      try {
        const r = await fetch(url, { cache: 'no-cache' });
        if (!r.ok) return [];
        const data = await r.json();
        if (!Array.isArray(data)) return [];
        const dir = url.slice(0, url.lastIndexOf('/') + 1);
        return data.filter(t => t && t.src).map(t => {
          const raw = String(t.src);
          // 只写文件名时补上曲库所在目录；已写路径的尊重原值（错误大小写由 error 兜底修正）
          const src = raw.includes('/') ? raw : dir + raw;
          return {
            title: t.title || decodeURIComponent(raw.split('/').pop().replace(/\.[^.]+$/, '')),
            src
          };
        });
      } catch (e) { return []; }
    }

    // 本地 python -m http.server 会返回目录列表 HTML，可据此自动发现音频，无需手写 playlist.json
    async function scanDir(dir) {
      try {
        const r = await fetch(dir, { cache: 'no-cache' });
        if (!r.ok) return [];
        const txt = await r.text();
        if (!/Directory listing/i.test(txt)) return [];   // Cloudflare Pages 无目录列表，安静跳过
        const doc = new DOMParser().parseFromString(txt, 'text/html');
        return [...doc.querySelectorAll('a[href]')]
          .map(a => a.getAttribute('href'))
          .filter(h => h && exts.some(e => h.toLowerCase().split('?')[0].endsWith(e)))
          .map(h => ({
            title: decodeURIComponent(h.split('/').pop().replace(/\.[^.]+$/, '')).replace(/[_-]+/g, ' '),
            src: dir + h
          }));
      } catch (e) { return []; }
    }

    async function load() {
      for (const url of candidates) {
        tracks = await readPlaylist(url);
        if (tracks.length) { console.info('[松风茶境] 曲库来自 ' + url + '，共 ' + tracks.length + ' 首'); break; }
      }
      if (!tracks.length) {
        for (const dir of (P.scanDirs || [])) {
          tracks = await scanDir(dir);
          if (tracks.length) { console.info('[松风茶境] 自动扫描 ' + dir + '，发现 ' + tracks.length + ' 首'); break; }
        }
      }
      render();
      if (tracks.length) choose(0, false);
    }

    function render() {
      listEl.innerHTML = '';
      if (!tracks.length) {
        const p = document.createElement('p');
        p.className = 'playlist-hint';
        p.textContent = P.emptyHint || '未发现曲目';
        listEl.appendChild(p);
        return;
      }
      tracks.forEach((t, i) => {
        const b = document.createElement('button');
        b.textContent = (i + 1) + '. ' + (t.title || t.src.split('/').pop());
        b.className = i === index ? 'current' : '';
        b.onclick = () => choose(i, true);
        listEl.appendChild(b);
      });
    }
    function choose(i, autoplay = true) {
      if (!tracks.length) return;
      index = (i + tracks.length) % tracks.length;
      srcFixed = false;
      audio.src = tracks[index].src;
      title.textContent = tracks[index].title || tracks[index].src.split('/').pop();
      sub.textContent = P.trackSub;
      render();
      if (autoplay) audio.play().then(() => play.textContent = 'Ⅱ').catch(() => {});
      else play.textContent = '▶';
    }
    function next() {
      if (!tracks.length) return;
      let n = index + 1;
      if (document.getElementById('shuffle').checked && tracks.length > 1) {
        do { n = Math.floor(Math.random() * tracks.length); } while (n === index);
      }
      if (n >= tracks.length) {
        if (!document.getElementById('loop').checked) { audio.pause(); play.textContent = '▶'; return; }
        n = 0;
      }
      choose(n, true);
    }
    // 目录名大小写不一致时，自动把 src 里的 music/ 与 Music/ 互换重试一次
    audio.addEventListener('error', async () => {
      if (srcFixed || !tracks.length) return;
      const cur = tracks[index].src;
      const alt = cur.includes('music/') ? cur.replace('music/', 'Music/')
        : cur.includes('Music/') ? cur.replace('Music/', 'music/') : '';
      if (!alt || alt === cur) return;
      // 先确认替代路径真的存在，避免把「文件损坏/格式不支持」误判成路径大小写问题
      try {
        const r = await fetch(alt, { method: 'HEAD' });
        if (!r.ok) return;
        const ct = r.headers.get('content-type') || '';
        if (ct && !/audio|octet-stream|ogg/i.test(ct)) return;
      } catch (e) { return; }
      srcFixed = true;
      console.info('[松风茶境] 曲目路径大小写不符，改用 ' + alt);
      tracks[index].src = alt; audio.src = alt;
    });
    document.getElementById('prev').onclick = () => choose(index - 1, true);
    document.getElementById('next').onclick = next;
    play.onclick = () => {
      if (!tracks.length) return;
      if (audio.paused) audio.play().then(() => play.textContent = 'Ⅱ').catch(() => {});
      else { audio.pause(); play.textContent = '▶'; }
    };
    audio.addEventListener('play', () => play.textContent = 'Ⅱ');
    audio.addEventListener('pause', () => play.textContent = '▶');
    audio.addEventListener('ended', next);
    audio.addEventListener('timeupdate', () => {
      seek.value = audio.duration ? audio.currentTime / audio.duration * 1000 : 0;
      document.getElementById('currentTime').textContent = fmt(audio.currentTime);
      document.getElementById('duration').textContent = fmt(audio.duration);
    });
    seek.oninput = () => { if (audio.duration) audio.currentTime = seek.value / 1000 * audio.duration; };
    document.getElementById('volume').oninput = e => audio.volume = +e.target.value;
    audio.volume = +cfg.defaults.volume;
    load();
  });
})();
