const $ = (s) => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const feed = $('#feed');
const music = $('#music');
const VIDEO_COUNT = 7;
const SIDES = ['left', 'right', 'wide'];
const RATIOS = [16 / 9, 4 / 3, 16 / 9, 16 / 9, 16 / 9, 4 / 3, 982 / 720];

let started = false;
let rowIndex = 0;
let pinIndex = 0;
const pendingGlow = [];   // ряды, созданные до запуска свечения
let glowRef = null;

/* ================= БЕСКОНЕЧНАЯ ЛЕНТА ================= */
const videoWatcher = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const v = e.target;
    if (e.isIntersecting) {
      if (!v.src) v.src = v.dataset.src;
      if (started) v.play().catch(() => {});
    } else if (v.src) {
      // далёкие видео выгружаются, чтобы бесконечная лента не тормозила
      v.pause();
      v.removeAttribute('src');
      v.load();
    }
  }
}, { rootMargin: '60% 0px' });

// ряды плавно проявляются из темноты
const reveal = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('seen'); reveal.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px' });

function addRow() {
  const i = rowIndex++;
  const n = i % VIDEO_COUNT;
  const side = SIDES[i % SIDES.length];
  const row = document.createElement('section');
  row.className = `row ${side}`;

  const frame = document.createElement('div');
  frame.className = 'frame';
  frame.innerHTML = `
    <canvas class="glow" width="32" height="18"></canvas>
    <div class="screen" style="aspect-ratio:${RATIOS[n]}">
      <video muted loop playsinline preload="metadata" data-src="assets/video/${n + 1}.mp4"></video>
    </div>`;
  const video = frame.querySelector('video');
  video.muted = true;
  row.append(frame);
  videoWatcher.observe(video);
  if (glowRef) glowRef.observe(frame);
  else pendingGlow.push(frame);

  // один пин в ряду, на свободной стороне от видео
  if (CONFIG.pins.length) {
    const pin = makePin(CONFIG.pins[pinIndex++ % CONFIG.pins.length]);
    const free = side === 'right' ? 'left' : 'right';
    pin.style[free] = `${rnd(3, 6)}vw`;
    pin.style.top = i === 0 && free === 'right' ? '17vw' : `${rnd(0, 10)}vh`;   // первый не под глазом
    row.append(pin);
  }

  feed.append(row);
  reveal.observe(row);
  addLine(i);
}

// печать букв для строчек-терминалов
const typer = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    typer.unobserve(e.target);
    const out = e.target.querySelector('.typed'), full = e.target.dataset.text;
    let n = 0;
    (function step() {
      out.textContent = full.slice(0, ++n);
      if (n < full.length) setTimeout(step, 28 + Math.random() * 40);
    })();
  }
});

// тексты едут вместе со страницей и плавно гаснут только у самых краёв экрана
const linesOnScreen = new Set();
const lineReveal = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (e.isIntersecting) { linesOnScreen.add(e.target); e.target.classList.add('seen'); }
    else { linesOnScreen.delete(e.target); e.target.style.setProperty('--o', 0); }
  }
  fadeLines();
});
const ramp = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
let fadeQueued = false;
function fadeLines() {
  fadeQueued = false;
  for (const box of linesOnScreen) {
    const r = box.getBoundingClientRect();
    const top = r.top / innerHeight, bottom = r.bottom / innerHeight;
    // снизу появляется за короткий участок, сверху гаснет, когда уже почти ушёл за край
    const o = Math.min(ramp(1 - top, 0, .12), ramp(bottom, 0, .14));
    box.style.setProperty('--o', o.toFixed(3));
  }
}
addEventListener('scroll', () => { if (!fadeQueued) { fadeQueued = true; requestAnimationFrame(fadeLines); } }, { passive: true });
addEventListener('resize', fadeLines);

// строчка текста между видео: сначала про тебя, потом цитаты по кругу.
// Текст «прилипает» к середине экрана, пока прокручиваешь его участок, — успеваешь прочитать
let lineIndex = 0;
function addLine(i) {
  const about = CONFIG.about || [], quotes = CONFIG.quotes || [];
  const k = lineIndex++;
  let text, who = '';
  if (k < about.length) text = about[k];
  else if (quotes.length) [text, who] = quotes[(k - about.length) % quotes.length];
  else return;
  const line = document.createElement('section');
  const box = document.createElement('div');
  box.className = 'txt';
  line.append(box);

  if (text === '#languages') {
    // ряд языков: каждый загорается по очереди, как буквы на терминале
    line.className = 'line c langs';
    (CONFIG.languages || []).forEach((name, j) => {
      const b = document.createElement('b');
      b.textContent = name;
      b.style.setProperty('--d', `${j * .12}s`);
      box.append(b);
    });
  } else if (text.startsWith('> ')) {
    // строчка-терминал: печатается сама, когда до неё докрутили
    line.className = 'line c term';
    const p = document.createElement('p');
    p.dataset.text = text.slice(2);
    p.innerHTML = '<i>&gt;</i> <span class="typed"></span><u></u>';
    box.append(p);
    typer.observe(p);
  } else {
    line.className = `line ${['l', 'r', 'c'][i % 3]}${k < about.length ? ' me' : ''}`;
    const p = document.createElement('p');
    p.textContent = text;
    box.append(p);
    if (who) {
      const s = document.createElement('span');
      s.className = 'who';
      s.textContent = `— ${who}`;
      box.append(s);
    }
  }
  feed.append(line);
  lineReveal.observe(box);
}

function makePin(p) {
  const pin = document.createElement('div');
  pin.className = `pin ${p.style || 'cut'}`;
  pin.style.animationDelay = `-${rnd(0, 9)}s`;
  pin.style.animationDuration = `${rnd(8, 12)}s`;
  pin.style.width = `clamp(150px, ${p.w || 22}vw, ${Math.round((p.w || 22) * 16)}px)`;
  const img = document.createElement('img');
  img.className = 'art';
  img.src = p.src;
  img.alt = '';
  img.loading = 'lazy';
  img.decoding = 'async';
  pin.append(img);
  if (p.secret) pin.addEventListener('click', () => showSecret(p.secret));
  return pin;
}

function fill() {
  while (document.documentElement.scrollHeight - scrollY - innerHeight < innerHeight * 2.5 && rowIndex < 5000) addRow();
}
addEventListener('scroll', fill, { passive: true });
for (let i = 0; i < 6; i++) addRow();

/* ================= ПЛАВНАЯ ПРОКРУТКА ================= */
let scrollGoal = 0, scrollCur = 0, smoothing = false;
addEventListener('wheel', (e) => {
  if (e.ctrlKey) return;
  e.preventDefault();
  if (!smoothing) scrollGoal = scrollCur = scrollY;
  const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1;
  const max = document.documentElement.scrollHeight - innerHeight;
  scrollGoal = Math.max(0, Math.min(max, scrollGoal + e.deltaY * unit));
  if (!smoothing) { smoothing = true; lastSet = 0; requestAnimationFrame(smoothStep); }
}, { passive: false });
let lastSet = 0;
function smoothStep() {
  // страницу сдвинули ползунком или клавишами — не мешаем
  if (Math.abs(scrollY - lastSet) > 3 && lastSet) { smoothing = false; lastSet = 0; return; }
  scrollCur += (scrollGoal - scrollCur) * .085;
  if (Math.abs(scrollGoal - scrollCur) < .5) scrollCur = scrollGoal;
  scrollTo(0, scrollCur);
  lastSet = scrollY;
  if (scrollCur !== scrollGoal) requestAnimationFrame(smoothStep);
  else { smoothing = false; lastSet = 0; }
}

/* ================= ГЛАЗ (рисуется на canvas) ================= */
const eyebox = $('#eyebox');
const eyeCv = $('#eye');
const EW = 600, EH = 400, OY = -95, VH = 300;      // рисуем в 600×400, показываем полосу высотой 300
eyeCv.width = EW;
eyeCv.height = VH;
const eg = eyeCv.getContext('2d');
const mk = (w = EW, h = EH) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ebuf = mk(EW, VH);
const eb = ebuf.getContext('2d');

const CX = 300, CY = 250, IR = 74;
const LC = [70, 262], RC = [540, 232];               // уголки глаза (внутренний слева)
const UP_OPEN = [[180, 202], [400, 140]], UP_SHUT = [[210, 308], [420, 298]];
const LO_OPEN = [[210, 318], [420, 308]], LO_SHUT = [[210, 306], [420, 296]];
let eseed = 1337;
const sr = () => (eseed = (eseed * 16807) % 2147483647) / 2147483647;
const bz = (a, b, c, d, t) => { const m = 1 - t; return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d; };
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

// кожа вокруг: поры, синяки, морщинки под глазом и у уголка
const face = (() => {
  const c = mk(), g = c.getContext('2d');
  g.save();
  g.translate(300, 245);
  g.scale(1, 150 / 295);
  const sk = g.createRadialGradient(0, 0, 0, 0, 0, 295);
  sk.addColorStop(0, '#3d2c34');
  sk.addColorStop(.5, '#251921');
  sk.addColorStop(.82, 'rgba(18,10,18,.65)');
  sk.addColorStop(1, 'rgba(7,1,13,0)');
  g.fillStyle = sk;
  g.beginPath(); g.arc(0, 0, 295, 0, TAU); g.fill();
  g.restore();
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 6000; i++) {
    const v = sr() < .5 ? 0 : 150;
    g.fillStyle = `rgba(${v},${v * .7},${v * .8},${sr() * .08})`;
    g.fillRect(sr() * EW, sr() * EH, 1 + sr() * 1.6, 1 + sr() * 1.6);
  }
  const sock = g.createRadialGradient(CX, CY + 10, 40, CX, CY + 10, 230);
  sock.addColorStop(0, 'rgba(0,0,0,.75)');
  sock.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sock;
  g.fillRect(0, 0, EW, EH);
  const red = g.createRadialGradient(CX, CY + 20, 60, CX, CY + 20, 210);
  red.addColorStop(0, 'rgba(140,20,40,.45)');
  red.addColorStop(1, 'rgba(140,20,40,0)');
  g.fillStyle = red;
  g.fillRect(0, 0, EW, EH);
  g.lineCap = 'round';
  // мешки под глазом
  for (let k = 0; k < 3; k++) {
    const y = 338 + k * 13;
    g.strokeStyle = `rgba(0,0,0,${.32 - k * .07})`;
    g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(140 + k * 15, y - 10); g.quadraticCurveTo(300, y + 12, 470 - k * 20, y - 30); g.stroke();
    g.strokeStyle = `rgba(255,220,220,${.05 - k * .012})`;
    g.beginPath(); g.moveTo(140 + k * 15, y - 7); g.quadraticCurveTo(300, y + 15, 470 - k * 20, y - 27); g.stroke();
  }
  // гусиные лапки у внешнего уголка
  for (let k = 0; k < 5; k++) {
    const a = -.5 + k * .25;
    g.strokeStyle = `rgba(0,0,0,${.18 + sr() * .12})`;
    g.lineWidth = 1 + sr();
    g.beginPath();
    g.moveTo(555, 232);
    g.quadraticCurveTo(555 + Math.cos(a) * 18, 232 + Math.sin(a) * 18 - 4, 555 + Math.cos(a) * (32 + sr() * 14), 232 + Math.sin(a) * (32 + sr() * 14));
    g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
  return c;
})();

// белок с красными жилками и влажным блеском
const sclera = (() => {
  const c = mk(), g = c.getContext('2d');
  const s = g.createRadialGradient(CX, CY, 20, CX, CY, 270);
  s.addColorStop(0, '#dcc6bd');
  s.addColorStop(.42, '#b98e86');
  s.addColorStop(1, '#5c1a26');
  g.fillStyle = s;
  g.fillRect(0, 0, EW, EH);
  for (let i = 0; i < 2500; i++) {
    g.fillStyle = `rgba(${150 + sr() * 80 | 0},40,50,${sr() * .06})`;
    g.fillRect(40 + sr() * 520, 120 + sr() * 230, 1 + sr() * 3, 1 + sr() * 2);
  }
  const vein = (x, y, ang, len, w) => {
    const col = `rgba(${150 + sr() * 70 | 0},${sr() * 20 | 0},${20 + sr() * 15 | 0},${.3 + sr() * .4})`;
    const steps = 6 + (sr() * 6 | 0);
    g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < steps; i++) {
      ang += (sr() - .5) * .9;
      x += Math.cos(ang) * len / steps;
      y += Math.sin(ang) * len / steps;
      g.lineTo(x, y);
      if (w > .5 && sr() < .22) {
        g.strokeStyle = col; g.lineWidth = w; g.stroke();
        vein(x, y, ang + (sr() - .5) * 1.8, len * .5, w * .6);
        g.beginPath(); g.moveTo(x, y);
      }
    }
    g.strokeStyle = col; g.lineWidth = w; g.stroke();
  };
  for (let i = 0; i < 26; i++) vein(70 + sr() * 50, 230 + sr() * 60, (sr() - .5) * 1.1, 110 + sr() * 110, 1 + sr() * 1.6);
  for (let i = 0; i < 26; i++) vein(490 + sr() * 50, 200 + sr() * 60, Math.PI + (sr() - .5) * 1.1, 110 + sr() * 110, 1 + sr() * 1.6);
  for (let i = 0; i < 14; i++) vein(150 + sr() * 300, 320, -Math.PI / 2 + (sr() - .5), 60 + sr() * 50, .8 + sr());
  for (const [x, y, r] of [[175, 238, 70], [430, 222, 60]]) {
    const wet = g.createRadialGradient(x, y, 0, x, y, r);
    wet.addColorStop(0, 'rgba(255,255,255,.16)');
    wet.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = wet;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  return c;
})();

// радужка: волокна, борозды, складки, крипты, крапинки
const iris = (() => {
  const s = IR * 2 + 8, c = mk(s, s), g = c.getContext('2d'), m = s / 2;
  let gr = g.createRadialGradient(m, m, 0, m, m, IR);
  gr.addColorStop(0, '#f4d64c');
  gr.addColorStop(.3, '#c79a1c');
  gr.addColorStop(.48, '#3aa85a');
  gr.addColorStop(.8, '#0c5533');
  gr.addColorStop(1, '#02120a');
  g.fillStyle = gr;
  g.beginPath(); g.arc(m, m, IR, 0, TAU); g.fill();
  g.save();
  g.clip();
  const fiber = (n, light) => {
    for (let i = 0; i < n; i++) {
      const a = sr() * TAU, r0 = IR * (.16 + sr() * .12), r1 = IR * (.5 + sr() * .5), w = (sr() - .5) * .12;
      g.strokeStyle = light
        ? (sr() < .5 ? `rgba(255,232,130,${.06 + sr() * .18})` : `rgba(160,255,190,${.04 + sr() * .1})`)
        : `rgba(0,16,6,${.15 + sr() * .3})`;
      g.lineWidth = light ? .4 + sr() * .8 : .8 + sr() * 1.4;
      g.beginPath();
      g.moveTo(m + Math.cos(a) * r0, m + Math.sin(a) * r0);
      g.quadraticCurveTo(m + Math.cos(a + w) * (r0 + r1) / 2, m + Math.sin(a + w) * (r0 + r1) / 2, m + Math.cos(a + w * 2) * r1, m + Math.sin(a + w * 2) * r1);
      g.stroke();
    }
  };
  fiber(300, false);
  fiber(1100, true);
  // кольцевые складки у края
  for (let k = 0; k < 4; k++) {
    for (let j = 0; j < 9; j++) {
      const a0 = sr() * TAU;
      g.strokeStyle = `rgba(0,10,4,${.15 + sr() * .2})`;
      g.lineWidth = 1 + sr();
      g.beginPath(); g.arc(m, m, IR * (.62 + k * .08) + (sr() - .5) * 3, a0, a0 + .2 + sr() * .5); g.stroke();
    }
  }
  // воротничок вокруг зрачка
  g.strokeStyle = 'rgba(255,200,60,.45)';
  g.lineWidth = 3;
  g.beginPath();
  for (let i = 0; i <= 80; i++) {
    const a = i / 80 * TAU, r = IR * .37 + (sr() - .5) * 7;
    g[i ? 'lineTo' : 'moveTo'](m + Math.cos(a) * r, m + Math.sin(a) * r);
  }
  g.stroke();
  // крипты — тёмные ямки со светлым краем
  for (let i = 0; i < 34; i++) {
    const a = sr() * TAU, r = IR * (.4 + sr() * .42);
    const x = m + Math.cos(a) * r, y = m + Math.sin(a) * r;
    g.fillStyle = `rgba(0,12,5,${.3 + sr() * .35})`;
    g.beginPath(); g.ellipse(x, y, 3 + sr() * 6, 1.2 + sr() * 2.2, a, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,225,130,.14)';
    g.lineWidth = .8;
    g.stroke();
  }
  // крапинки
  for (let i = 0; i < 16; i++) {
    const a = sr() * TAU, r = IR * (.45 + sr() * .4);
    g.fillStyle = `rgba(${140 + sr() * 50 | 0},${60 + sr() * 30 | 0},10,${.4 + sr() * .3})`;
    g.beginPath(); g.arc(m + Math.cos(a) * r, m + Math.sin(a) * r, 1.2 + sr() * 2.4, 0, TAU); g.fill();
  }
  gr = g.createRadialGradient(m, m, IR * .76, m, m, IR);
  gr.addColorStop(0, 'rgba(0,0,0,0)');
  gr.addColorStop(1, 'rgba(0,0,0,.95)');
  g.fillStyle = gr;
  g.fillRect(0, 0, s, s);
  g.restore();
  return c;
})();

// неровные ресницы сверху и короткие снизу
const lashes = Array.from({ length: 80 }, (_, i) => ({
  t: .04 + (i + sr() * .8) / 80 * .92,
  len: .6 + sr() * .7,
  curl: 4 + sr() * 14,
  w: .7 + sr() * 1.5,
  tilt: (sr() - .5) * .5
}));
const lowLashes = Array.from({ length: 34 }, (_, i) => ({
  t: .14 + (i + sr() * .8) / 34 * .78,
  len: 4 + sr() * 7,
  w: .5 + sr() * .8,
  tilt: (sr() - .5) * .6
}));
const ruff = Array.from({ length: 48 }, () => sr());   // неровный край зрачка

let open = 0, target = 1;            // 0 закрыт, 1 открыт
let gx = 0, gy = 0, aimX = 0, aimY = 0, sacX = 0, sacY = 0;
let dartX = 0, dartY = 0, darting = false;   // отводит взгляд
let ticUntil = 0;                            // дёргается нижнее веко
let squeeze = 0, squeezeGoal = 0;            // нервный прищур
// злость (пасхалка): растёт от кликов, сама остывает
let anger = 0, furyUntil = 0, shutHold = false, turnedAway = 0, sulking = false;
let lastFilter = '';

function lidPath(u, l) {
  const p = new Path2D();
  p.moveTo(LC[0], LC[1]);
  p.bezierCurveTo(u[0][0], u[0][1], u[1][0], u[1][1], RC[0], RC[1]);
  p.bezierCurveTo(l[1][0], l[1][1], l[0][0], l[0][1], LC[0], LC[1]);
  return p;
}
function curve(c, u, dy = 0) {
  c.beginPath();
  c.moveTo(LC[0], LC[1] + dy);
  c.bezierCurveTo(u[0][0], u[0][1] + dy, u[1][0], u[1][1] + dy, RC[0], RC[1] + dy);
}

function drawEye(now) {
  const furious = now < furyUntil;
  if (!sulking) anger = Math.max(0, anger - .0015);
  const A = furious ? 1 : anger;
  open += (target - open) * .3;
  let lookX = darting ? dartX : aimX, lookY = darting ? dartY : aimY;
  if (now < turnedAway) { lookX = aimX > 0 ? -58 : 58; lookY = 16; }      // обиделся и смотрит в сторону
  if (furious) { lookX = aimX; lookY = aimY; }                          // в ярости смотрит прямо на тебя
  const shake = .8 + A * 2.5 + (furious ? 4 : 0);
  gx += (lookX + (furious ? 0 : sacX) - gx) * .35 + rnd(-shake, shake);
  gy += (lookY + (furious ? 0 : sacY) - gy) * .35 + rnd(-shake * .6, shake * .6);
  squeeze += (squeezeGoal - squeeze) * .12;
  const o = open;
  const tic = now < ticUntil ? Math.abs(Math.sin(now / 28)) * 14 : 0;
  const u = UP_OPEN.map((p, i) => [lerp(UP_SHUT[i][0], p[0], o), lerp(UP_SHUT[i][1], p[1], o) + squeeze * 18]);
  const l = LO_OPEN.map((p, i) => [lerp(LO_SHUT[i][0], p[0], o), lerp(LO_SHUT[i][1], p[1], o) - tic - squeeze * 10]);
  // злой прищур: веко опускается у переносицы
  u[0][1] += A * 50 * o;
  u[1][1] += A * 14 * o;
  l[0][1] -= A * 8 * o;
  l[1][1] -= A * 6 * o;
  const path = lidPath(u, l);
  const ix = CX + gx, iy = CY + gy;

  eb.setTransform(1, 0, 0, 1, 0, 0);
  eb.clearRect(0, 0, EW, VH);
  eb.setTransform(1, 0, 0, 1, 0, OY);
  eb.drawImage(face, 0, 0);
  // складка века и светлая полоска кожи над ресницами
  eb.strokeStyle = `rgba(0,0,0,${.25 + .3 * o})`;
  eb.lineWidth = 3;
  curve(eb, u, -26 * o - 4);
  eb.stroke();
  eb.strokeStyle = 'rgba(255,225,225,.07)';
  eb.lineWidth = 7;
  curve(eb, u, -10);
  eb.stroke();

  eb.save();
  eb.clip(path);
  eb.drawImage(sclera, 0, 0);
  eb.drawImage(iris, ix - iris.width / 2, iy - iris.height / 2);
  // зрачок: в злости сужается
  const pr = Math.max(7, (darting ? 17 : 21) - A * 11 + Math.sin(now / 900) * 2.5 + Math.sin(now / 137) * .8);
  eb.strokeStyle = 'rgba(120,62,12,.85)';
  eb.lineWidth = 2.4;
  eb.beginPath();
  for (let i = 0; i <= ruff.length; i++) {
    const a = i / ruff.length * TAU, r = pr + 1.5 + ruff[i % ruff.length] * 2.5;
    eb[i ? 'lineTo' : 'moveTo'](ix + Math.cos(a) * r, iy + Math.sin(a) * r);
  }
  eb.stroke();
  eb.fillStyle = '#020102';
  eb.beginPath(); eb.arc(ix, iy, pr, 0, TAU); eb.fill();
  const soft = eb.createRadialGradient(ix, iy, pr * .9, ix, iy, pr + 4);
  soft.addColorStop(0, 'rgba(2,1,2,.9)');
  soft.addColorStop(1, 'rgba(2,1,2,0)');
  eb.fillStyle = soft;
  eb.beginPath(); eb.arc(ix, iy, pr + 4, 0, TAU); eb.fill();
  // жилки наливаются кровью
  if (A > .03) {
    eb.fillStyle = `rgba(170,0,22,${A * .24 * (.6 + .4 * Math.sin(now / 110))})`;
    eb.fillRect(0, 100, EW, 300);
  }
  // отражение окна в роговице
  eb.fillStyle = 'rgba(255,255,255,.88)';
  for (const [dx, dy] of [[0, 0], [12, 0], [0, 9], [12, 9]]) eb.fillRect(ix + 12 + dx, iy - 36 + dy, 10, 7);
  eb.fillStyle = 'rgba(255,255,255,.5)';
  eb.beginPath(); eb.arc(ix - 20, iy + 22, 3, 0, TAU); eb.fill();
  eb.strokeStyle = 'rgba(255,255,255,.16)';
  eb.lineWidth = 6;
  eb.beginPath(); eb.arc(ix, iy, IR * .8, 2.1, 2.9); eb.stroke();
  // тень от верхнего века
  for (const [w, dy, a] of [[46, -10, .25], [30, -6, .3], [16, -3, .35]]) {
    eb.strokeStyle = `rgba(0,0,0,${a})`;
    eb.lineWidth = w;
    curve(eb, u, dy + 6);
    eb.stroke();
  }
  // розовый уголок глаза
  const car = eb.createRadialGradient(LC[0] + 22, LC[1] - 4, 2, LC[0] + 22, LC[1] - 4, 26);
  car.addColorStop(0, 'rgba(225,95,105,.95)');
  car.addColorStop(1, 'rgba(160,30,50,0)');
  eb.fillStyle = car;
  eb.fillRect(LC[0] - 10, LC[1] - 40, 70, 70);
  eb.fillStyle = 'rgba(255,255,255,.35)';
  eb.beginPath(); eb.arc(LC[0] + 18, LC[1] - 8, 2.5, 0, TAU); eb.fill();
  // слеза у нижнего века
  eb.strokeStyle = `rgba(255,255,255,${.28 + .18 * Math.sin(now / 400)})`;
  eb.lineWidth = 3;
  curve(eb, l, -6);
  eb.stroke();
  const vig = eb.createRadialGradient(CX, CY + 20, 60, CX, CY + 20, 270);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(10,0,6,.9)');
  eb.fillStyle = vig;
  eb.fillRect(0, 0, EW, EH);
  eb.restore();

  // края век
  eb.lineCap = 'round';
  eb.strokeStyle = '#060204';
  eb.lineWidth = 6;
  curve(eb, u);
  eb.stroke();
  eb.strokeStyle = 'rgba(20,6,12,.95)';
  eb.lineWidth = 2.5;
  curve(eb, l);
  eb.stroke();
  eb.strokeStyle = 'rgba(215,80,95,.75)';
  eb.lineWidth = 3;
  curve(eb, l, 2);
  eb.stroke();
  eb.strokeStyle = 'rgba(190,60,80,.5)';
  eb.lineWidth = 2;
  curve(eb, u, 3);
  eb.stroke();

  // ресницы
  const dir = o > .3 ? 1 : -1;
  eb.strokeStyle = '#040103';
  for (const ls of lashes) {
    const t = ls.t;
    const x = bz(LC[0], u[0][0], u[1][0], RC[0], t), y = bz(LC[1], u[0][1], u[1][1], RC[1], t);
    const x2 = bz(LC[0], u[0][0], u[1][0], RC[0], t + .01), y2 = bz(LC[1], u[0][1], u[1][1], RC[1], t + .01);
    let nx = y2 - y, ny = -(x2 - x);
    const nl = Math.hypot(nx, ny) || 1;
    nx = nx / nl * dir; ny = ny / nl * dir;
    const c = Math.cos(ls.tilt), sn = Math.sin(ls.tilt);
    [nx, ny] = [nx * c - ny * sn, nx * sn + ny * c];
    const len = (8 + 20 * Math.sin(t * Math.PI) ** .7) * ls.len;
    eb.lineWidth = ls.w;
    eb.beginPath();
    eb.moveTo(x, y);
    eb.quadraticCurveTo(x + nx * len * .6, y + ny * len * .6, x + nx * len + ls.curl * t, y + ny * len - ls.curl * .3 * dir);
    eb.stroke();
  }
  if (o > .3) {
    eb.strokeStyle = 'rgba(10,3,6,.85)';
    for (const ls of lowLashes) {
      const t = ls.t;
      const x = bz(LC[0], l[0][0], l[1][0], RC[0], t), y = bz(LC[1], l[0][1], l[1][1], RC[1], t);
      const x2 = bz(LC[0], l[0][0], l[1][0], RC[0], t + .01), y2 = bz(LC[1], l[0][1], l[1][1], RC[1], t + .01);
      let nx = -(y2 - y), ny = x2 - x;
      const nl = Math.hypot(nx, ny) || 1;
      nx /= nl; ny /= nl;
      eb.lineWidth = ls.w;
      eb.beginPath();
      eb.moveTo(x, y + 2);
      eb.lineTo(x + (nx + ls.tilt) * ls.len, y + 2 + ny * ls.len);
      eb.stroke();
    }
  }

  eg.clearRect(0, 0, EW, VH);
  eg.drawImage(ebuf, 0, 0);

  // цвет проступает, когда он злится
  const f = `grayscale(${(1 - A * .95).toFixed(2)}) contrast(1.15)` + (A > .02 ? ` drop-shadow(0 0 ${(6 + A * 22) | 0}px rgba(200,0,30,${(A * .75).toFixed(2)}))` : '');
  if (f !== lastFilter) { eyeCv.style.filter = f; lastFilter = f; }
  requestAnimationFrame(drawEye);
}
requestAnimationFrame(drawEye);

const calm = () => !shutHold && performance.now() > furyUntil;
function blink() {
  if (!calm()) return;
  target = 0;
  setTimeout(() => { if (!shutHold) target = 1; }, rnd(120, 230));
}
(function blinkLoop() {
  setTimeout(() => {
    if (calm()) {
      const r = Math.random();
      if (r < .08) {                       // зажмуривается, будто больно
        target = 0;
        setTimeout(() => { if (!shutHold) target = 1; }, rnd(700, 1600));
      } else if (r < .35) {                // нервная серия морганий
        blink();
        setTimeout(blink, 260);
        setTimeout(blink, 520);
      } else {
        blink();
        if (r > .8) setTimeout(blink, 300);
      }
    }
    blinkLoop();
  }, rnd(1200, 3400));
})();

// микродвижения, как у живого глаза
(function saccade() {
  sacX = rnd(-8, 8);
  sacY = rnd(-4, 4);
  setTimeout(saccade, rnd(250, 900));
})();

// ему не по себе: отводит взгляд, бегает глазами, дёргается веко, щурится
(function unease() {
  setTimeout(() => {
    const r = Math.random();
    if (!calm() || performance.now() < turnedAway) {
      // сейчас не до этого
    } else if (r < .55) {
      darting = true;
      let hops = 1 + (Math.random() * 3 | 0);
      (function hop() {
        dartX = rnd(-62, 62) || 40;
        dartY = rnd(-20, 20);
        if (--hops > 0) setTimeout(hop, rnd(180, 380));
        else setTimeout(() => (darting = false), rnd(300, 800));
      })();
    } else if (r < .8) {
      ticUntil = performance.now() + rnd(400, 900);
    } else {
      squeezeGoal = 1;
      setTimeout(() => (squeezeGoal = 0), rnd(500, 1200));
    }
    unease();
  }, rnd(1200, 4000));
})();

addEventListener('pointermove', (e) => {
  const r = eyeCv.getBoundingClientRect();
  const dx = e.clientX - (r.left + r.width * CX / EW);
  const dy = e.clientY - (r.top + r.height * (CY + OY) / VH);
  aimX = Math.max(-62, Math.min(62, dx / 7));
  aimY = Math.max(-22, Math.min(22, dy / 9));
});

// ПАСХАЛКА: не тыкай в глаз. Он вздрагивает и злится,
// на пятый раз приходит в ярость, зажмуривается и обижается
eyebox.addEventListener('click', () => {
  if (sulking) return;
  anger = Math.min(1, anger + .22);
  darting = false;
  target = 0;
  setTimeout(() => { if (!shutHold) target = 1; }, 90);
  eyebox.classList.remove('flinch');
  void eyebox.offsetWidth;
  eyebox.classList.add('flinch');
  if (anger >= 1) fury();
});

function fury() {
  sulking = true;
  furyUntil = performance.now() + 1600;
  target = 1;
  eyebox.classList.add('rage');
  document.body.classList.add('fury');
  setTimeout(() => {
    eyebox.classList.remove('rage');
    document.body.classList.remove('fury');
    shutHold = true;                       // зажмурился
    target = 0;
    setTimeout(() => {
      shutHold = false;
      target = 1;
      turnedAway = performance.now() + 5000;   // и смотрит в сторону
      anger = .5;
      sulking = false;
    }, 3500);
  }, 1600);
}

/* ================= ПАСХАЛКИ ================= */
function showSecret(key) {
  const text = CONFIG.secrets[key];
  if (!text) return;
  document.querySelector('.secret')?.remove();
  const box = document.createElement('div');
  box.className = 'secret';
  box.setAttribute('role', 'dialog');
  box.innerHTML = '<p></p><button type="button">забыть</button>';
  box.querySelector('p').textContent = text;
  box.querySelector('button').addEventListener('click', () => box.remove());
  document.body.append(box);
}
$('#dot').addEventListener('click', () => showSecret('dot'));

let typed = '';
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') document.querySelector('.secret')?.remove();
  if (e.key.length !== 1) return;
  typed = (typed + e.key.toLowerCase()).slice(-CONFIG.secretWord.length);
  if (typed === CONFIG.secretWord) showSecret('typed');
});

/* ================= АТМОСФЕРА ================= */
// свечение от видео: кадр рисуется в крошечный холст, а тот размыт за видео
const glowing = new Set();
const glowWatch = new IntersectionObserver((entries) => {
  for (const e of entries) e.isIntersecting ? glowing.add(e.target) : glowing.delete(e.target);
});
pendingGlow.forEach((f) => glowWatch.observe(f));
glowRef = glowWatch;
let beat = 0;
setInterval(() => {
  if (document.hidden) return;
  for (const f of glowing) {
    const v = f.querySelector('video'), c = f.querySelector('.glow');
    if (v.readyState >= 2) c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    c.style.opacity = (.55 + beat * .45).toFixed(2);
  }
}, 110);

// мягкий свет следует за курсором, вокруг темнее
const light = $('#light');
let lx = innerWidth / 2, ly = innerHeight / 2, ltx = lx, lty = ly;
addEventListener('pointermove', (e) => { ltx = e.clientX; lty = e.clientY; });
(function lightLoop() {
  lx += (ltx - lx) * .07;
  ly += (lty - ly) * .07;
  const size = Math.max(innerWidth, innerHeight) * 3;
  light.style.width = light.style.height = `${size}px`;
  light.style.transform = `translate(${lx - size / 2}px, ${ly - size / 2}px)`;
  light.style.opacity = (.9 + beat * .25).toFixed(2);
  requestAnimationFrame(lightLoop);
})();

// пины на разной глубине: при прокрутке едут чуть медленнее видео
const pinsOnScreen = new Set();
const pinWatch = new IntersectionObserver((entries) => {
  for (const e of entries) e.isIntersecting ? pinsOnScreen.add(e.target) : pinsOnScreen.delete(e.target);
}, { rootMargin: '30% 0px' });
new MutationObserver(() => document.querySelectorAll('.pin:not([data-watched])').forEach((p) => {
  p.dataset.watched = '1';
  pinWatch.observe(p);
})).observe(feed, { childList: true });
document.querySelectorAll('.pin').forEach((p) => { p.dataset.watched = '1'; pinWatch.observe(p); });
let parallaxQueued = false;
function parallax() {
  parallaxQueued = false;
  for (const p of pinsOnScreen) {
    const r = p.parentElement.getBoundingClientRect();
    p.style.transform = `translateY(${((r.top + r.height / 2 - innerHeight / 2) * -.14).toFixed(1)}px)`;
  }
}
addEventListener('scroll', () => { if (!parallaxQueued) { parallaxQueued = true; requestAnimationFrame(parallax); } }, { passive: true });

// пульс под музыку (работает, когда сайт открыт с сервера или в интернете;
// у файла с компьютера браузер не даёт читать звук, тогда просто без пульса)
let analyser = null, freq = null, audioCtx = null;
// На телефонах пульс выключен: там звук через анализатор может заглохнуть
// (iPhone глушит его кнопкой «без звука», а после блокировки экрана он засыпает)
const desktop = matchMedia('(hover: hover) and (pointer: fine)').matches;
function setupAudio() {
  if (analyser || !desktop || !/^https?:$/.test(location.protocol)) return;
  try {
    audioCtx = new AudioContext();
    const src = audioCtx.createMediaElementSource(music);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);
    analyser.connect(audioCtx.destination);
    freq = new Uint8Array(analyser.frequencyBinCount);
    audioCtx.resume();
  } catch (e) { analyser = null; }
}
(function beatLoop() {
  let b = 0;
  if (analyser) {
    analyser.getByteFrequencyData(freq);
    for (let i = 1; i < 7; i++) b += freq[i];
    b = Math.max(0, b / 6 / 255 - .35) / .65;
  }
  beat += (b - beat) * .25;
  requestAnimationFrame(beatLoop);
})();

/* ================= СРАЗУ СТАРТ ================= */
// браузеры не дают сами включать звук и полный экран — только после действия человека.
// Поэтому музыка пробует стартовать сразу, а полный экран и звук (если не начался)
// включаются при первом клике, касании или клавише
started = true;
const tg = $('#tg');
if (CONFIG.telegram) {
  tg.href = `https://t.me/${CONFIG.telegram}`;
  tg.textContent = `tg: ${CONFIG.telegram}`;
} else tg.remove();
// Музыка включается при первом нажатии. На телефоне «нажатие» засчитывается только
// когда палец отпущен (касание-прокрутка не считается), поэтому слушаем и touchend, и click.
// Если музыка остановилась (заблокировал экран, свернул браузер) — включится снова
// сама или при следующем касании.
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
let fullscreenDone = false, wantMusic = true;
function onGesture(e) {
  if (e && e.type === 'keydown' && e.key === 'Escape') return;
  const el = document.documentElement;
  if (!fullscreenDone && !document.fullscreenElement && el.requestFullscreen) {
    el.requestFullscreen().then(() => { fullscreenDone = true; }).catch(() => {});
  }
  setupAudio();
  playMusic();
}
function playMusic() {
  if (audioCtx && audioCtx.state !== 'running') audioCtx.resume().catch(() => {});
  if (!music.paused) return disarm();
  music.play().then(disarm).catch(arm);
}
function arm() { for (const ev of GESTURES) addEventListener(ev, onGesture, { passive: true }); }
function disarm() { if (fullscreenDone || document.fullscreenElement) for (const ev of GESTURES) removeEventListener(ev, onGesture); }
// музыку остановил телефон, а не человек — ждём следующего касания
music.addEventListener('pause', () => { if (wantMusic && !music.ended) arm(); });
arm();
music.play().catch(() => {});
document.querySelectorAll('video[src]').forEach((v) => v.play().catch(() => {}));
fill();

// вернулся на вкладку — видео снова играют
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  document.querySelectorAll('video[src]').forEach((v) => v.play().catch(() => {}));
  if (wantMusic) playMusic();
});
addEventListener('pageshow', () => { if (wantMusic) playMusic(); });
