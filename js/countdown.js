/* 倒计时：打开页面时目标时间 = 当前本地时间 + 配置中的偏移量（默认一小时） */
(() => {
  window.ZenReady.then(cfg => {
    const C = cfg.countdown;
    const cap = document.getElementById('countdownCaption'), digits = document.getElementById('digits'), dateLabel = document.getElementById('dateLabel');
    const target = document.getElementById('targetInput');
    const pad = n => String(n).padStart(2, '0');
    const toLocalInput = d => {
      const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
      return local.toISOString().slice(0, 16);
    };

    const now = new Date();
    if (C.roundToMinute) now.setSeconds(0, 0);
    else now.setMilliseconds(0);
    target.value = toLocalInput(new Date(now.getTime() + C.defaultOffsetMinutes * 60000));
    let targetTime = new Date(target.value).getTime();

    function tick() {
      const diff = Math.max(0, targetTime - Date.now());
      let s = Math.floor(diff / 1000), d = Math.floor(s / 86400); s %= 86400;
      const hh = Math.floor(s / 3600); s %= 3600;
      const mm = Math.floor(s / 60); const ss = s % 60;
      digits.innerHTML = (d ? `${d}天 ` : '') + `${pad(hh)}<span>:</span>${pad(mm)}<span>:</span>${pad(ss)}`;
      dateLabel.textContent = diff === 0 ? C.expiredLabel : C.dateLabel;
    }
    setInterval(tick, C.tickMs); tick();
    cap.textContent = cfg.defaults.captionInput;

    document.getElementById('applyText').onclick = () => {
      cap.textContent = document.getElementById('captionInput').value || C.fallbackCaption;
      targetTime = new Date(target.value).getTime();
      const color = document.getElementById('textColor').value;
      document.documentElement.style.setProperty('--ink', color);
      window.FloatPhysics?.setText(document.getElementById('floatInput').value, color, +document.getElementById('speedInput').value);
    };
  });
})();
