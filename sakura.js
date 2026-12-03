/* ================= САКУРА =================
   Лепестки падают бесконечно поверх сайта: кружатся, их сносит ветром,
   курсор их сдувает, а при прокрутке они чуть уезжают вместе со страницей.
   Сколько лепестков — PETALS (на телефоне меньше). */
(() => {
  const mobile = matchMedia('(max-width: 700px)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PETALS = calm ? 20 : mobile ? 50 : 100;

  const cv = document.createElement('canvas');
  cv.id = 'sakura';
  cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv);
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size();
  addEventListener('resize', size);

  // заранее рисуем несколько лепестков разного оттенка, потом только крутим картинки
  const TONES = [['#ffc9da', '#ee8fae'], ['#ffd6e3', '#e97fa2'], ['#ffbfd3', '#de6f94'], ['#ffe1ea', '#f29bb8']];
  const sprites = TONES.map(([light, deep]) => {
    const s = 64, c = document.createElement('canvas');
    c.width = c.height = s;
    const g = c.getContext('2d');
    g.translate(s / 2, s / 2);
    // лепесток сакуры: округлый, с маленькой выемкой на конце
    const p = new Path2D();
    p.moveTo(0, 26);
    p.bezierCurveTo(-20, 14, -22, -12, -8, -24);
    p.lineTo(0, -18);
    p.lineTo(8, -24);
    p.bezierCurveTo(22, -12, 20, 14, 0, 26);
    const grad = g.createLinearGradient(0, 26, 0, -24);
    grad.addColorStop(0, deep);
    grad.addColorStop(.55, light);
    grad.addColorStop(1, light);
    g.fillStyle = grad;
    g.fill(p);
    // тонкая жилка
    g.strokeStyle = '#ffffff55';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, 22); g.quadraticCurveTo(2, 0, 0, -16); g.stroke();
    return c;
  });

  const rnd = (a, b) => a + Math.random() * (b - a);
  function petal(anywhere) {
    const z = rnd(.35, 1);              // глубина: дальние меньше, медленнее и бледнее
    return {
      x: rnd(-40, W + 40), y: anywhere ? rnd(-H * .1, H) : rnd(-80, -20),
      z, size: rnd(20, 34) * (.5 + z * .6),
      vy: rnd(.35, .8) * (.5 + z * .7), vx: rnd(-.15, .25),
      rot: rnd(0, Math.PI * 2), vr: rnd(-.02, .02),
      flip: rnd(0, Math.PI * 2), vf: rnd(.012, .035),   // переворот лепестка в воздухе
      sway: rnd(0, Math.PI * 2), vs: rnd(.006, .016), amp: rnd(.3, .9),
      pushX: 0, pushY: 0,
      img: sprites[Math.floor(Math.random() * sprites.length)],
      alpha: rnd(.75, 1) * (.55 + z * .45)
    };
  }
  const petals = Array.from({ length: PETALS }, () => petal(true));

  // курсор сдувает, прокрутка уносит вверх/вниз
  let mx = -9999, my = -9999;
  addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
  addEventListener('pointerleave', () => { mx = my = -9999; });
  let lastY = scrollY, scrollPush = 0;
  addEventListener('scroll', () => { scrollPush += (scrollY - lastY) * .35; lastY = scrollY; }, { passive: true });

  let wind = 0, windGoal = 0, t = 0, last = performance.now();
  setInterval(() => { windGoal = rnd(-.35, .7); }, 4000);   // порывы ветра

  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const k = Math.min(3, (now - last) / 16.7);   // одинаковая скорость при любой частоте экрана
    last = now;
    t += k;
    wind += (windGoal - wind) * .01 * k;
    const sp = scrollPush; scrollPush *= .85;

    ctx.clearRect(0, 0, W, H);
    for (const p of petals) {
      p.sway += p.vs * k;
      p.flip += p.vf * k;
      p.rot += p.vr * k;
      // курсор отталкивает близкие лепестки
      const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
      if (d2 < 14000) {
        const f = (1 - d2 / 14000) * 1.6;
        const d = Math.sqrt(d2) || 1;
        p.pushX += dx / d * f; p.pushY += dy / d * f;
      }
      p.pushX *= .94; p.pushY *= .94;
      p.x += (p.vx + Math.sin(p.sway) * p.amp + wind * (.4 + p.z) + p.pushX) * k;
      p.y += (p.vy + p.pushY) * k - sp * p.z * .12;

      // улетел за край — появляется заново сверху (а если его унесло прокруткой вверх — снизу)
      if (p.y < -160) Object.assign(p, petal(false), { y: H + 30 });
      else if (p.y > H + 40 || p.x < -80 || p.x > W + 80) Object.assign(p, petal(false));

      const sx = Math.cos(p.flip);                 // ребром — тонкий, плашмя — широкий
      ctx.save();
      ctx.globalAlpha = p.alpha * (.65 + Math.abs(sx) * .35);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(Math.max(.12, Math.abs(sx)), 1);
      ctx.drawImage(p.img, -p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    }
  }
  requestAnimationFrame(frame);
})();
