/* 多层次视差镜头：缓慢自行转头/前行 + 鼠标触摸陀螺仪视角，负责把图片坐标投影到屏幕 */
(() => {
  window.ZenReady.then(cfg => {
    const C = cfg.camera, D = C.depth;
    const plates = [...document.querySelectorAll('.plate')];
    let w = innerWidth, h = innerHeight, imgW = C.imageSize[0], imgH = C.imageSize[1];
    let yaw = 0, pitch = 0, targetYaw = 0, targetPitch = 0, scale = C.baseScale;
    let auto = C.autoOrbit, pointerX = 0, pointerY = 0, gyroX = 0, gyroY = 0;
    let tx = 0, ty = 0;

    function onResize() { w = innerWidth; h = innerHeight; }
    addEventListener('resize', onResize, { passive: true });

    addEventListener('pointermove', e => {
      pointerX = (e.clientX / w - .5) * 2;
      pointerY = (e.clientY / h - .5) * 2;
    }, { passive: true });
    addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; });
    addEventListener('deviceorientation', e => {
      if (e.gamma == null) return;
      gyroX = Math.max(-1, Math.min(1, e.gamma / 35));
      gyroY = Math.max(-1, Math.min(1, (e.beta - 45) / 45));
    }, { passive: true });

    function frame(now) {
      const t = now / 1000;
      const orbit = auto && C.autoOrbit ? Math.sin(t * 2 * Math.PI / C.orbitPeriodSec) * .78 : 0;
      const manual = (pointerX + gyroX * C.gyroStrength) * C.pointerStrength;
      targetYaw = Math.max(-1, Math.min(1, orbit + manual));
      targetPitch = Math.max(-.8, Math.min(.8, (pointerY * .35 + gyroY * C.gyroStrength * .35) * C.pointerStrength));
      yaw += (targetYaw - yaw) * (auto ? .02 : C.pointerSmoothing * 2);
      pitch += (targetPitch - pitch) * C.pointerSmoothing * 2;
      scale = C.baseScale + (auto && C.autoOrbit ? Math.sin(t * 2 * Math.PI / C.dollyPeriodSec) * C.dollyAmplitude : 0);
      // 平移量限制在放大余量内，任何时候都不会露出底边
      tx = -yaw * (scale - 1) * w / 2 * .92;
      ty = -pitch * (scale - 1) * h / 2 * .92;
      const transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      for (const p of plates) p.style.transform = transform;
      requestAnimationFrame(frame);
    }

    /** 把 0~1 的图片归一化坐标投影成屏幕坐标；depth 越大越靠近镜头、移动越快 */
    function project(nx, ny, depth = D.backdrop) {
      const c = Math.max(w / imgW, h / imgH);
      const drawW = imgW * c, drawH = imgH * c;
      const px = (w - drawW) / 2 + nx * drawW;
      const py = (h - drawH) / 2 + ny * drawH;
      const s = 1 + (scale - 1) * depth;
      return {
        x: w / 2 + (px - w / 2) * s + tx * depth,
        y: h / 2 + (py - h / 2) * s + ty * depth,
        pxPerUnitX: drawW * s,   // 1 归一化单位在此深度对应的屏幕像素
        pxPerUnitY: drawH * s
      };
    }

    window.ZenCamera = {
      project,
      get yaw() { return yaw; },
      get scale() { return scale; },
      get tx() { return tx; },
      get ty() { return ty; },
      get size() { return { w, h, imgW, imgH }; },
      depth: D,
      setAutoOrbit(v) { auto = !!v; },
      get autoOrbit() { return auto; }
    };
    requestAnimationFrame(frame);
  });
})();
