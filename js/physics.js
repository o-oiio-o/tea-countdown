/* 锚点驱动的氛围层：香烟、花瓣、雨丝、薄雾、前景枝条，均跟随场景实际位置与镜头 */
(() => {
  window.ZenReady.then(cfg => {
    const canvas = document.getElementById('nature'), ctx = canvas.getContext('2d');
    const fc = document.getElementById('floatText'), fctx = fc.getContext('2d');
    const P = cfg.particles, F = cfg.floatText, IMG = cfg.camera.imageSize, D = cfg.camera.depth;
    let w = 0, h = 0, dpr = 1;
    let sceneIndex = +document.querySelector('.scene.active')?.dataset.scene || 0;
    let scene = cfg.scenes[sceneIndex] || cfg.scenes[0];
    let smokes = [], petals = [], rains = [], hazes = [], floaters = [];
    let floatString = cfg.defaults.floatInput, floatColor = cfg.defaults.textColor, floatSpeed = +cfg.defaults.speedInput;
    const rand = (a, b) => a + Math.random() * (b - a);
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const proj = (nx, ny, depth) => window.ZenCamera.project(nx, ny, depth);

    function resize() {
      dpr = Math.min(devicePixelRatio || 1, 2); w = innerWidth; h = innerHeight;
      [canvas, fc].forEach(c => {
        c.width = w * dpr; c.height = h * dpr; c.style.width = w + 'px'; c.style.height = h + 'px';
        c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
      });
    }

    /* ---------- 粒子：坐标一律用「图片归一化坐标」，渲染时再投影，天然与镜头同步 ---------- */
    function newSmoke() {
      const a = scene.incense || [.5, .75];
      return { nx: a[0] + rand(-.003, .003), ny: a[1] - rand(0, .012), age: 0,
        r: rand(P.smoke.radius[0], P.smoke.radius[1]), seed: rand(0, 6.28),
        fall: rand(.8, 1.25), life: P.smoke.life * rand(.7, 1.15) };
    }
    function newPetal(startInside) {
      const b = scene.blooms?.length ? pick(scene.blooms) : [.5, .2, .1];
      return { nx: b[0] + rand(-b[2], b[2]), ny: (startInside ? rand(b[1], scene.fallTo || .95) : b[1] + rand(-b[2] * .5, b[2] * .5)),
        fall: rand(P.petal.fall[0], P.petal.fall[1]), wind: rand(P.petal.wind[0], P.petal.wind[1]),
        r: rand(P.petal.size[0], P.petal.size[1]), a: rand(0, 6.28), va: rand(-P.petal.spin, P.petal.spin),
        seed: rand(0, 6.28), t: 0 };
    }
    function newRain(inside) {
      return { nx: rand(-.1, 1.1), ny: inside ? rand(0, 1) : rand(-.25, 0),
        fall: rand(P.rain.fall[0], P.rain.fall[1]), wind: rand(P.rain.wind[0], P.rain.wind[1]) };
    }
    function newHaze(inside) {
      return { nx: inside ? rand(0, 1) : rand(-.2, 1.2), ny: rand(.45, .85),
        rx: rand(.12, .3), ry: rand(.04, .1), v: rand(-.006, .006) };
    }
    function resetParticles() {
      const fx = scene.effects || [];
      smokes = fx.includes('smoke') ? Array.from({ length: P.smoke.count }, newSmoke) : [];
      petals = fx.includes('petal') ? Array.from({ length: P.petal.count }, () => newPetal(true)) : [];
      rains = fx.includes('rain') ? Array.from({ length: P.rain.count }, () => newRain(true)) : [];
      hazes = fx.includes('haze') ? Array.from({ length: P.haze.count }, () => newHaze(true)) : [];
    }

    /* ---------- 漂浮文字（UI 层，与场景无关） ---------- */
    function resetFloat() {
      floaters = [];
      const words = floatString.split(new RegExp(F.separator)).map(s => s.trim()).filter(Boolean);
      for (let i = 0; i < Math.max(3, words.length); i++) {
        const a = rand(0, Math.PI * 2), v = floatSpeed * .012;
        floaters.push({ text: words[i % words.length], x: rand(80, Math.max(81, w - 100)), y: rand(100, Math.max(101, h - 70)),
          vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: rand(F.sizeMin, F.sizeMax) });
      }
    }
    function setText(t, c, s) {
      floatString = t || floatString; floatColor = c || floatColor;
      if (s != null) floatSpeed = +s;
      resetFloat();
    }
    window.FloatPhysics = { setText };

    /* ---------- 绘制 ---------- */
    function drawHaze() {
      ctx.save();
      for (const z of hazes) {
        const p = proj(z.nx, z.ny, D.far);
        const rw = z.rx * p.pxPerUnitX, rh = z.ry * p.pxPerUnitY;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, Math.max(rw, rh));
        g.addColorStop(0, `rgba(226,234,228,${P.haze.alpha})`);
        g.addColorStop(1, 'rgba(226,234,228,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(p.x, p.y, rw, rh, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    function drawSmoke(dt) {
      ctx.save();
      for (const s of smokes) {
        s.age += dt * 60; s.t = (s.t || 0) + dt;
        s.ny -= P.smoke.rise * s.fall / IMG[1] * dt;
        s.nx += ((scene.wind?.[0] || 0) + Math.sin(s.t * P.smoke.sway * 2 + s.seed) * P.smoke.drift) / IMG[0] * dt;
        s.r += P.smoke.grow * dt * 60;
        if (s.age > s.life || s.ny < scene.incense[1] - .3) Object.assign(s, newSmoke());
        const p = proj(s.nx, s.ny, 1);
        const r = Math.max(1, s.r * p.pxPerUnitX / IMG[0] * 1.6);
        const alpha = Math.max(0, P.smoke.maxAlpha * (1 - s.age / s.life));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        g.addColorStop(0, `rgba(${P.smoke.color},${alpha})`);
        g.addColorStop(1, `rgba(${P.smoke.color},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    function drawPetals(dt) {
      const col = scene.petalColor || '#f6e8df';
      ctx.save();
      for (const p of petals) {
        p.t += dt; p.a += p.va * dt * 60;
        p.ny += p.fall / IMG[1] * dt;
        p.nx += ((scene.wind?.[0] || 0) * .6 + Math.sin(p.t * 1.4 + p.seed) * p.wind) / IMG[0] * dt;
        if (p.ny > (scene.fallTo || .96) || p.nx > 1.1 || p.nx < -.1) Object.assign(p, newPetal(false));
        const q = proj(p.nx, p.ny, 1);
        const r = p.r * q.pxPerUnitX / IMG[0] * 1.3;
        const fade = Math.min(1, ((scene.fallTo || .96) - p.ny) / .12);
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(p.a);
        ctx.globalAlpha = Math.max(0, P.petal.alpha * fade * .9);
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.ellipse(0, 0, Math.max(1, r * 1.35), Math.max(.6, r * .72), .2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
    function drawRain(dt) {
      ctx.save();
      ctx.strokeStyle = `rgba(214,230,232,${P.rain.alpha})`;
      ctx.lineWidth = 1;
      for (const r of rains) {
        r.ny += r.fall / IMG[1] * dt;
        r.nx += r.wind / IMG[0] * dt;
        if (r.ny > 1.05 || r.nx > 1.2) Object.assign(r, newRain(false));
        const p = proj(r.nx, r.ny, D.mid);
        const L = P.rain.length;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - r.wind / IMG[0] * p.pxPerUnitX * .02, p.y - L); ctx.stroke();
      }
      ctx.restore();
    }
    function drawBranches(now) {
      const list = scene.branches || [];
      if (!list.length) return;
      const t = now / 1000;
      const yaw = window.ZenCamera.yaw;
      ctx.save(); ctx.lineCap = 'round';
      list.forEach((b, i) => {
        const root = proj(b.x, b.y, D.near);
        const len = b.len * root.pxPerUnitX;
        const sway = Math.sin(t * .55 + i * 1.3) * 14 + Math.sin(t * 1.3 + i) * 4 + yaw * 16;
        ctx.strokeStyle = scene.branchColor || '#2b3a33';
        ctx.globalAlpha = .46;
        if (b.kind === 'willow') {
          // 从画面上方垂下的柳条，末端随风摆动
          for (let k = 0; k < 6; k++) {
            const ox = (k - 2.5) * len * .075;
            const L = len * (.72 + k * .06);
            const ex = root.x + ox + sway * (1 + k * .12), ey = root.y + L;
            ctx.lineWidth = Math.max(1.4, 2.4 - k * .16);
            ctx.beginPath(); ctx.moveTo(root.x + ox, root.y);
            ctx.bezierCurveTo(root.x + ox + sway * .3, root.y + L * .35, ex - sway * .2, root.y + L * .7, ex, ey); ctx.stroke();
            // 柳条只保留线条本身，不再叠加虚拟椭圆叶片（与背景真实柳叶冲突会显假）
          }
        } else {
          const ang = b.angle ?? 3;
          const ex = root.x + Math.cos(ang) * len + sway, ey = root.y + Math.sin(ang) * len + sway * .35;
          ctx.lineWidth = 4.6;
          ctx.beginPath(); ctx.moveTo(root.x, root.y);
          ctx.bezierCurveTo(root.x + Math.cos(ang) * len * .3, root.y + Math.sin(ang) * len * .3 - 18,
            root.x + Math.cos(ang) * len * .7 + sway * .5, root.y + Math.sin(ang) * len * .7, ex, ey); ctx.stroke();
          for (let k = 1; k <= 9; k++) {
            const u = k / 10;
            const x = root.x + (ex - root.x) * u + Math.sin(u * Math.PI) * sway * .4;
            const y = root.y + (ey - root.y) * u - Math.sin(u * Math.PI) * 14;
            const flutter = Math.sin(t * 1.1 + k + i) * 4;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x + flutter, y - 16, x + 12 + flutter, y - 32 - k % 3 * 6); ctx.stroke();
            if (b.kind === 'bamboo') {
              ctx.fillStyle = scene.bloomColor || '#cfe0bf'; ctx.globalAlpha = .44;
              for (let j = 0; j < 3; j++) {
                ctx.save(); ctx.translate(x + 6 + flutter, y - 12 - j * 8); ctx.rotate((j - 1) * .5 + flutter * .02);
                ctx.beginPath(); ctx.ellipse(0, 0, 2.2, 10, .3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
              }
            } else {
              ctx.fillStyle = scene.bloomColor || '#f4ece2'; ctx.globalAlpha = .55;
              for (let j = 0; j < 5; j++) {
                const a = j / 5 * Math.PI * 2, fx = x + 12 + flutter + Math.cos(a) * 3.6, fy = y - 32 - k % 3 * 6 + Math.sin(a) * 3.6;
                ctx.beginPath(); ctx.arc(fx, fy, 3.1, 0, Math.PI * 2); ctx.fill();
              }
            }
            ctx.globalAlpha = .46;
          }
        }
      });
      ctx.restore();
    }
    function drawFloat() {
      const pad = F.pad;
      for (const f of floaters) {
        f.x += f.vx; f.y += f.vy;
        if (f.x < pad) { f.x = pad; f.vx = Math.abs(f.vx); } else if (f.x > w - pad) { f.x = w - pad; f.vx = -Math.abs(f.vx); }
        if (f.y < pad) { f.y = pad; f.vy = Math.abs(f.vy); } else if (f.y > h - pad) { f.y = h - pad; f.vy = -Math.abs(f.vy); }
        fctx.font = `${f.size}px "Noto Serif SC",serif`;
        const tw = fctx.measureText(f.text).width;
        if (f.x + tw > w - pad) { f.x = w - pad - tw; f.vx = -Math.abs(f.vx); }
        fctx.fillStyle = floatColor; fctx.globalAlpha = F.alpha;
        fctx.shadowColor = '#000'; fctx.shadowBlur = F.shadowBlur;
        fctx.fillText(f.text, f.x, f.y);
      }
    }

    let last = performance.now();
    function frame(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      ctx.clearRect(0, 0, w, h); fctx.clearRect(0, 0, w, h);
      if (window.ZenCamera) {
        drawHaze(); drawRain(dt); drawSmoke(dt); drawPetals(dt); drawBranches(now);
      }
      drawFloat();
      requestAnimationFrame(frame);
    }

    window.ZenNature = {
      setScene(i) { sceneIndex = i; scene = cfg.scenes[i] || cfg.scenes[0]; resetParticles(); }
    };
    addEventListener('resize', () => { resize(); resetFloat(); }, { passive: true });
    resize(); resetParticles(); resetFloat();
    document.documentElement.style.setProperty('--ink', cfg.defaults.textColor);
    requestAnimationFrame(frame);
  });
})();
