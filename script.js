const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Мобільне меню ----------
const burger = document.querySelector('.burger');
const nav = document.getElementById('nav');

burger.addEventListener('click', () => {
  const open = nav.classList.toggle('is-open');
  burger.setAttribute('aria-expanded', open);
});
nav.querySelectorAll('a').forEach((link) =>
  link.addEventListener('click', () => {
    nav.classList.remove('is-open');
    burger.setAttribute('aria-expanded', false);
  })
);

// ---------- FAQ: відкритий лише один пункт ----------
const faqItems = document.querySelectorAll('.faq details');
faqItems.forEach((item) =>
  item.addEventListener('toggle', () => {
    if (item.open) faqItems.forEach((other) => other !== item && (other.open = false));
  })
);

// ---------- Hero: старт анімації після завантаження шрифтів ----------
const start = () => requestAnimationFrame(() => document.body.classList.add('is-loaded'));
(document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
setTimeout(start, 1200); // запасний варіант

// ---------- Заголовки секцій: розбиваємо на слова ----------
function splitWords(el) {
  let i = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) return frag.append(part);
          const w = document.createElement('span');
          w.className = 'w';
          const inner = document.createElement('span');
          inner.style.setProperty('--i', i++);
          inner.textContent = part;
          w.append(inner);
          frag.append(w);
        });
        child.replaceWith(frag);
      } else {
        walk(child);
      }
    });
  };
  walk(el);
  el.classList.add('split');
}
if (!reduceMotion) document.querySelectorAll('.h2').forEach(splitWords);

// ---------- Поява при скролі ----------
const fadeTargets = document.querySelectorAll('.card, .why__item, .work, .stat, .faq__list, .contact__inner');
const clipTargets = document.querySelectorAll('.h2, .work__img');

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          io.unobserve(e.target);
          setTimeout(() => (e.target.style.transitionDelay = ''), 1200);
        }
      }),
    { threshold: 0, rootMargin: '0px 0px -8% 0px' }
  );
  fadeTargets.forEach((el, idx) => {
    el.classList.add('reveal');
    // каскад для карток в одному ряду
    el.style.transitionDelay = `${(idx % 4) * 80}ms`;
    io.observe(el);
  });
  clipTargets.forEach((el) => io.observe(el));
} else {
  [...fadeTargets, ...clipTargets].forEach((el) => el.classList.add('is-visible'));
}

// ---------- Процес: сайт збирається по кроках (тільки десктоп) ----------
const steps = [...document.querySelectorAll('.step')];
const build = document.querySelector('.build');
const layers = build ? [...build.querySelectorAll('[data-l]')] : [];
const desktop = window.matchMedia('(min-width: 900px)');
let stage = -1;

function updateSteps() {
  if (!build) return;
  // активний — останній крок, чий центр уже піднявся вище 60% висоти екрана
  // на телефоні текст кроків нижче закріпленого вікна, тому лінія нижче
  const line = window.innerHeight * (desktop.matches ? 0.6 : 0.74);
  let next = 0;
  steps.forEach((step, i) => {
    const r = step.getBoundingClientRect();
    if (r.top + r.height / 2 < line) next = i + 1;
  });
  if (next === stage) return;
  stage = next;
  build.dataset.stage = stage;
  layers.forEach((l) => l.classList.toggle('on', +l.dataset.l <= stage));
  steps.forEach((s, i) => s.classList.toggle('is-active', i + 1 === stage));
}
window.addEventListener('resize', updateSteps);

// ---------- Один спільний цикл requestAnimationFrame ----------
let ticking = false;
window.addEventListener(
  'scroll',
  () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => {
        updateSteps();
        ticking = false;
      });
    }
  },
  { passive: true }
);
updateSteps();

// ---------- «Магнітні» кнопки (тільки миша) ----------
if (!reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.btn--accent').forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - r.left - r.width / 2) * 0.2;
      const dy = (e.clientY - r.top - r.height / 2) * 0.3;
      btn.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    btn.addEventListener('mouseleave', () => (btn.style.transform = ''));
  });
}

// ---------- Форма (поки без відправки — підключимо пошту / Telegram-бота пізніше) ----------
const form = document.getElementById('form');
const status = form.querySelector('.form__status');

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (form.website.value) return; // спам-бот

  let valid = true;
  ['name', 'contact'].forEach((name) => {
    const field = form[name].closest('.field');
    const empty = !form[name].value.trim();
    field.classList.toggle('is-invalid', empty);
    if (empty) valid = false;
  });

  if (!valid) {
    status.textContent = "Заповніть, будь ласка, ім'я та контакт.";
    return;
  }

  status.textContent = 'Дякую! Я напишу вам протягом дня.';
  form.reset();
});

// ================================================================
// Куб: маленькі куби в бігучому рядку (SVG) і великий «технічний» куб у hero (canvas)
// ================================================================
const CUBE_V = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
const CUBE_E = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
const CUBE_F = [[0,1,2,3],[4,5,6,7],[0,1,5,4],[3,2,6,7],[0,3,7,4],[1,2,6,5]];

function rotate([x, y, z], ax, ay) {
  let c = Math.cos(ay), s = Math.sin(ay);
  const x1 = x * c + z * s, z1 = -x * s + z * c;
  c = Math.cos(ax); s = Math.sin(ax);
  return [x1, y * c - z1 * s, y * s + z1 * c];
}
// перспектива: z > 0 — далі від глядача
const project = (p, scale, d) => { const k = d / (d + p[2]); return [p[0] * scale * k, p[1] * scale * k, p[2], k]; };
const depthAlpha = (z) => 0.25 + 0.75 * (1 - (z + 1.8) / 3.6);

// ---------- Маленькі куби (бігучий рядок) ----------
const NS = 'http://www.w3.org/2000/svg';
const logos = [...document.querySelectorAll('svg[data-cube]')].map((svg) => {
  svg.innerHTML = '';
  const lines = CUBE_E.map(() => { const l = document.createElementNS(NS, 'line'); l.setAttribute('class', 'edge'); svg.append(l); return l; });
  const dots = CUBE_V.map((_, i) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('class', i === 0 ? 'pt pt--accent' : 'pt'); svg.append(c); return c; });
  return { lines, dots };
});

function drawLogos(t) {
  const ay = t * 0.0009, ax = -0.6 + Math.sin(t * 0.0005) * 0.25;
  const P = CUBE_V.map((v) => project(rotate(v, ax, ay), 6.4, 6));
  logos.forEach(({ lines, dots }) => {
    CUBE_E.forEach(([a, b], i) => {
      const l = lines[i];
      l.setAttribute('x1', P[a][0].toFixed(2)); l.setAttribute('y1', P[a][1].toFixed(2));
      l.setAttribute('x2', P[b][0].toFixed(2)); l.setAttribute('y2', P[b][1].toFixed(2));
      l.style.opacity = depthAlpha((P[a][2] + P[b][2]) / 2).toFixed(2);
    });
    P.forEach((p, i) => {
      const c = dots[i];
      c.setAttribute('cx', p[0].toFixed(2)); c.setAttribute('cy', p[1].toFixed(2));
      c.setAttribute('r', ((i === 0 ? 2.3 : 1.3) * p[3]).toFixed(2));
      c.style.opacity = depthAlpha(p[2]).toFixed(2);
    });
  });
}

// ---------- Фігури з крапок для hero ----------
// крапка: [x, y, z, акцент?, тьмяна?]
const MORPH_N = 360;
const MORPH_SEQ = ['cube', 'browser', 'phone', 'letter'];

function line(out, x1, y1, x2, y2, step = 0.08, z = 0, acc = 0, dim = 0) {
  const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
  for (let i = 0; i <= n; i++) out.push([x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n, z, acc, dim]);
}
function rect(out, x1, y1, x2, y2, step, z = 0, acc = 0, dim = 0) {
  line(out, x1, y1, x2, y1, step, z, acc, dim); line(out, x2, y1, x2, y2, step, z, acc, dim);
  line(out, x2, y2, x1, y2, step, z, acc, dim); line(out, x1, y2, x1, y1, step, z, acc, dim);
}
function fill(out, x1, y1, x2, y2, step, z = 0, acc = 0, dim = 0) {
  for (let x = x1; x <= x2 + 1e-6; x += step) for (let y = y1; y <= y2 + 1e-6; y += step) out.push([x, y, z, acc, dim]);
}

function shapeCube() {
  const o = [];
  CUBE_E.forEach(([a, b]) => {
    const A = CUBE_V[a], B = CUBE_V[b];
    for (let i = 0; i <= 10; i++) { const u = i / 10; o.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u, 0, 0]); }
  });
  CUBE_F.forEach((f) => {
    const [a, b, , d] = f.map((i) => CUBE_V[i]);
    for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) {
      const u = i / 6, v = j / 6;
      o.push([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * u + (d[k] - a[k]) * v).concat([1, 1]));
    }
  });
  const v0 = CUBE_V[0];
  for (let i = 0; i < 8; i++) o.push([v0[0], v0[1], v0[2], 1, 0]);
  return o;
}
function shapeBrowser() {
  const o = [];
  rect(o, -1.6, -1.1, 1.6, 1.1, 0.09);
  line(o, -1.6, -0.78, 1.6, -0.78, 0.09);
  [-1.42, -1.27, -1.12].forEach((x) => fill(o, x - 0.03, -0.97, x + 0.03, -0.91, 0.06, 0, 1));
  line(o, -1.3, -0.45, 0.05, -0.45, 0.07);
  line(o, -1.3, -0.28, -0.3, -0.28, 0.07);
  line(o, -1.3, -0.05, -0.15, -0.05, 0.1, 0, 0, 1);
  fill(o, -1.3, 0.12, -0.55, 0.3, 0.06, 0, 1);
  rect(o, 0.3, -0.55, 1.35, 0.35, 0.08, 0, 1);
  line(o, 0.3, -0.55, 1.35, 0.35, 0.1, 0, 1, 1);
  line(o, 1.35, -0.55, 0.3, 0.35, 0.1, 0, 1, 1);
  [-1.3, -0.4, 0.5].forEach((x) => rect(o, x, 0.55, x + 0.8, 0.92, 0.1, 0, 0, 1));
  return o;
}
function shapePhone() {
  const o = [];
  rect(o, -0.68, -1.3, 0.68, 1.3, 0.08);
  line(o, -0.18, -1.15, 0.18, -1.15, 0.06);
  line(o, -0.48, -0.85, 0.35, -0.85, 0.07);
  line(o, -0.48, -0.68, 0.1, -0.68, 0.07);
  line(o, -0.48, -0.5, 0.2, -0.5, 0.1, 0, 0, 1);
  fill(o, -0.48, -0.32, 0.48, -0.14, 0.06, 0, 1);
  fill(o, -0.48, 0.02, 0.48, 0.85, 0.12, 0, 1, 1);
  line(o, -0.22, 1.13, 0.22, 1.13, 0.06);
  return o;
}
function shapeLetter() {
  const o = [];
  [-0.18, 0.18].forEach((z) => {
    fill(o, -1.0, -1.25, -0.52, 1.25, 0.12, z);
    fill(o, -0.4, 0.77, 0.6, 1.25, 0.12, z);
    o.push([1.0, 1.04, z, 1, 0]);
    for (let a = 0; a < Math.PI * 2; a += 0.52) o.push([1.0 + Math.cos(a) * 0.11, 1.04 + Math.sin(a) * 0.11, z, 1, 0]);
    for (let a = 0; a < Math.PI * 2; a += 0.3) o.push([1.0 + Math.cos(a) * 0.22, 1.04 + Math.sin(a) * 0.22, z, 1, 0]);
  });
  return o;
}
function shapeCloud() {
  const o = [];
  for (let i = 0; i < MORPH_N; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 1.2 + Math.random() * 1.4;
    const s = Math.sqrt(1 - u * u);
    o.push([Math.cos(a) * s * r, u * r, Math.sin(a) * s * r, Math.random() < 0.15 ? 1 : 0, 1]);
  }
  return o;
}
// рівно MORPH_N крапок: зайві відкидаємо випадково, бракує — дублюємо з легким зсувом
function toN(pts) {
  const a = pts.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  if (a.length >= MORPH_N) return a.slice(0, MORPH_N);
  const out = a.slice();
  while (out.length < MORPH_N) {
    const p = a[out.length % a.length];
    out.push([p[0] + (Math.random() - 0.5) * 0.04, p[1] + (Math.random() - 0.5) * 0.04, p[2], p[3], p[4]]);
  }
  return out;
}
const MORPH_SHAPES = {
  cloud: toN(shapeCloud()),
  cube: toN(shapeCube()),
  browser: toN(shapeBrowser()),
  phone: toN(shapePhone()),
  letter: toN(shapeLetter()),
};
const morph = {
  t0: null, last: 0, rotY: 0.6, rotX: -0.55, mouse: null,
  delay: Array.from({ length: MORPH_N }, () => Math.random() * 0.35),
  noise: Array.from({ length: MORPH_N }, () => { const a = Math.random() * 6.28, u = Math.random() * 2 - 1, s = Math.sqrt(1 - u * u); return [Math.cos(a) * s, u, Math.sin(a) * s]; }),
  ox: new Float32Array(MORPH_N), oy: new Float32Array(MORPH_N),
};
const HOLD = 2800, MORPH_MS = 1600, INTRO = 300;
function morphTimeline(el) {
  if (reduceMotion) return { fromKey: 'cube', toKey: 'cube', to: 0, phase: 1 };
  el -= INTRO;
  if (el < 0) return { fromKey: 'cloud', toKey: 'cloud', to: 0, phase: 0 };
  const seg = Math.floor(el / (HOLD + MORPH_MS)), within = el % (HOLD + MORPH_MS);
  const to = seg % MORPH_SEQ.length;
  const fromKey = seg === 0 ? 'cloud' : MORPH_SEQ[(seg - 1) % MORPH_SEQ.length];
  return { fromKey, toKey: MORPH_SEQ[to], to, phase: Math.min(within / MORPH_MS, 1) };
}

// ---------- Великий куб у hero ----------
const orbCanvas = document.querySelector('.orb__canvas');
const rotLabel = document.querySelector('[data-rot]');
const numLabel = document.querySelector('.orb__label--br');
const rootStyle = getComputedStyle(document.documentElement);
const COL = {
  accent: rootStyle.getPropertyValue('--accent-text').trim() || '#ffd43b',
  text: rootStyle.getPropertyValue('--text').trim() || '#f7f0f1',
  violet: rootStyle.getPropertyValue('--violet').trim() || '#ffd43b',
};
const ctx = orbCanvas && orbCanvas.getContext('2d');
let W = 0, dpr = 1, orbVisible = true;
let tilt = { x: 0, y: 0 }, tiltTarget = { x: 0, y: 0 };
// обертання мишкою / пальцем: накопичений кут + інерція після відпускання
const spin = { x: 0, y: 0, vx: 0, vy: 0, dragging: false, lx: 0, ly: 0 };

function sizeOrb() {
  if (!orbCanvas) return;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = orbCanvas.clientWidth;
  orbCanvas.width = W * dpr; orbCanvas.height = W * dpr;
}

function drawOrb(t) {
  if (!ctx || !W) return;
  const R = W / 2;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, W);
  ctx.save();
  ctx.translate(R, R);

  // перехрестя з рисками
  ctx.strokeStyle = 'rgba(240,228,232,.1)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-R, 0); ctx.lineTo(R, 0); ctx.moveTo(0, -R); ctx.lineTo(0, R); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,228,232,.25)';
  ctx.beginPath();
  for (let i = -R * 0.9; i <= R * 0.9; i += R * 0.06) { ctx.moveTo(i, -3); ctx.lineTo(i, 3); ctx.moveTo(-3, i); ctx.lineTo(3, i); }
  ctx.stroke();

  // кільця
  ctx.strokeStyle = 'rgba(240,228,232,.14)';
  ctx.beginPath(); ctx.arc(0, 0, R * 0.9, 0, Math.PI * 2); ctx.stroke();

  // крапкове кільце
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2 + t * 0.00004;
    ctx.fillStyle = i % 8 === 0 ? COL.accent : 'rgba(240,228,232,.35)';
    ctx.beginPath(); ctx.arc(Math.cos(a) * R * 0.97, Math.sin(a) * R * 0.97, i % 8 === 0 ? 2 : 1, 0, Math.PI * 2); ctx.fill();
  }

  // пунктир, що обертається
  ctx.save(); ctx.rotate(t * 0.00015);
  ctx.setLineDash([2, 7]); ctx.strokeStyle = 'rgba(255,212,59,.55)';
  ctx.beginPath(); ctx.arc(0, 0, R * 0.78, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // акцентні дуги в протилежний бік
  ctx.save(); ctx.rotate(-t * 0.00025);
  ctx.strokeStyle = COL.accent; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, R * 0.68, 0, 1.1); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, R * 0.68, Math.PI, Math.PI + 0.45); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.restore();

  // супутник на орбіті
  const sa = t * 0.0005;
  ctx.fillStyle = COL.accent; ctx.shadowColor = COL.accent; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.arc(Math.cos(sa) * R * 0.78, Math.sin(sa) * R * 0.78, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;

  // ---- хмара крапок, що збирається у фігури ----
  const now = t, dt = Math.min(Math.max(now - (morph.last || now), 0), 50);
  morph.last = now;
  if (morph.t0 == null) morph.t0 = now;
  const tl = morphTimeline(now - morph.t0);

  // автоповорот: куб крутиться, пласкі фігури повертаються обличчям і ледь гойдаються
  const flat = MORPH_SEQ[tl.to] !== 'cube';
  if (!flat) {
    morph.rotY += dt * 0.00035;
    morph.rotX += (-0.55 + Math.sin(now * 0.0003) * 0.15 - morph.rotX) * 0.04;
  } else {
    const base = Math.round(morph.rotY / (Math.PI * 2)) * Math.PI * 2;
    morph.rotY += (base + Math.sin(now * 0.0007) * 0.4 - morph.rotY) * 0.03;
    morph.rotX += (-0.12 + Math.sin(now * 0.0005) * 0.08 - morph.rotX) * 0.03;
  }

  tilt.x += (tiltTarget.x - tilt.x) * 0.05;
  tilt.y += (tiltTarget.y - tilt.y) * 0.05;
  if (!spin.dragging) {
    spin.x += spin.vx; spin.y += spin.vy;
    spin.vx *= 0.95; spin.vy *= 0.95;
    // після кидка фігура повільно повертається у свою позу
    if (Math.abs(spin.vx) + Math.abs(spin.vy) < 0.002) {
      spin.y = Math.atan2(Math.sin(spin.y), Math.cos(spin.y));
      spin.x *= 0.97; spin.y *= 0.97;
    }
  }
  const ay = morph.rotY + tilt.y + spin.y, ax = morph.rotX + tilt.x + spin.x;
  const S = R * 0.3, D = 5;

  const A = MORPH_SHAPES[tl.fromKey], B = MORPH_SHAPES[tl.toKey];
  for (let i = 0; i < MORPH_N; i++) {
    const pa = A[i], pb = B[i];
    let k = (tl.phase - morph.delay[i]) / (1 - 0.35);
    k = k < 0 ? 0 : k > 1 ? 1 : k;
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    const bulge = Math.sin(Math.PI * e) * 0.7;
    const n = morph.noise[i];
    const v = [
      pa[0] + (pb[0] - pa[0]) * e + n[0] * bulge,
      pa[1] + (pb[1] - pa[1]) * e + n[1] * bulge,
      pa[2] + (pb[2] - pa[2]) * e + n[2] * bulge,
    ];
    const q = project(rotate(v, ax, ay), S, D);

    // курсор розштовхує крапки
    let tx = 0, ty = 0;
    if (morph.mouse && !spin.dragging) {
      const dx = q[0] + morph.ox[i] - morph.mouse.x, dy = q[1] + morph.oy[i] - morph.mouse.y;
      const d = Math.hypot(dx, dy), rad = R * 0.22;
      if (d < rad && d > 0.01) { const f = (1 - d / rad) * R * 0.12; tx = (dx / d) * f; ty = (dy / d) * f; }
    }
    morph.ox[i] += (tx - morph.ox[i]) * 0.12;
    morph.oy[i] += (ty - morph.oy[i]) * 0.12;

    const src = e < 0.5 ? pa : pb;
    const al = depthAlpha(q[2]) * (src[4] ? 0.55 : 1);
    ctx.globalAlpha = al;
    ctx.fillStyle = src[3] ? COL.accent : COL.text;
    ctx.beginPath();
    ctx.arc(q[0] + morph.ox[i], q[1] + morph.oy[i], (src[4] ? 1.2 : 1.7) * q[3], 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (numLabel) numLabel.textContent = 'N° 0' + (tl.to + 1);

  ctx.restore();

  if (rotLabel) rotLabel.textContent = String(Math.round(((((ay * 180) / Math.PI) % 360) + 360) % 360)).padStart(3, '0');
}

if (orbCanvas) {
  sizeOrb();
  window.addEventListener('resize', () => { sizeOrb(); if (reduceMotion) drawOrb(1200); });
  new IntersectionObserver(([e]) => (orbVisible = e.isIntersecting)).observe(orbCanvas);
  // тягнемо куб: горизонтально — навколо вертикальної осі, вертикально — нахил
  const hint = document.querySelector('.orb__label--bl');
  const hintText = hint ? hint.textContent : '';
  orbCanvas.addEventListener('pointerdown', (e) => {
    spin.dragging = true; spin.lx = e.clientX; spin.ly = e.clientY; spin.vx = spin.vy = 0;
    try { orbCanvas.setPointerCapture(e.pointerId); } catch (_) {}
    orbCanvas.classList.add('is-dragging');
  });
  orbCanvas.addEventListener('pointermove', (e) => {
    if (!spin.dragging) return;
    const dx = e.clientX - spin.lx, dy = e.clientY - spin.ly;
    spin.lx = e.clientX; spin.ly = e.clientY;
    spin.vy = -dx * 0.012; spin.vx = dy * 0.012;
    spin.y += spin.vy; spin.x += spin.vx;
    if (reduceMotion) drawOrb(1200);
  });
  const release = () => {
    spin.dragging = false;
    orbCanvas.classList.remove('is-dragging');
    if (reduceMotion) { spin.vx = spin.vy = 0; }
  };
  orbCanvas.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = orbCanvas.getBoundingClientRect();
    morph.mouse = { x: e.clientX - r.left - W / 2, y: e.clientY - r.top - W / 2 };
  });
  orbCanvas.addEventListener('pointerleave', () => (morph.mouse = null));
  orbCanvas.addEventListener('pointerup', release);
  orbCanvas.addEventListener('pointercancel', release);
  if (hint) {
    orbCanvas.addEventListener('pointerenter', () => (hint.textContent = '[ покрутіть мене ]'));
    orbCanvas.addEventListener('pointerleave', () => (hint.textContent = hintText));
  }

  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelector('.hero').addEventListener('pointermove', (e) => {
      if (spin.dragging) return;
      tiltTarget.y = (e.clientX / window.innerWidth - 0.5) * 0.8;
      tiltTarget.x = -(e.clientY / window.innerHeight - 0.5) * 0.5;
    });
  }
}

// куби в бігучому рядку крутяться лише, коли рядок видно
let cubesVisible = true;
const marqueeEl = document.querySelector('.marquee');
if (marqueeEl) new IntersectionObserver(([e]) => (cubesVisible = e.isIntersecting)).observe(marqueeEl);

if (reduceMotion) {
  drawLogos(1200);
  drawOrb(1200);
} else {
  (function cubeLoop(t) {
    if (!document.hidden) {
      if (cubesVisible) drawLogos(t);
      if (orbVisible) drawOrb(t);
    }
    requestAnimationFrame(cubeLoop);
  })(0);
}

// ---------- Картки: світло за курсором ----------
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.card, .why__item').forEach((el) =>
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    })
  );
}

// ---------- Підхід: міні-демо в картках ----------
(() => {
  const items = [...document.querySelectorAll('.why__item')].filter((el) => el.querySelector('.why__demo'));
  if (!items.length) return;

  function setOn(item, on) {
    clearInterval(item._typer);
    item.classList.toggle('is-on', on);
    item.classList.remove('is-typed');
    const t = item.querySelector('[data-type]');
    if (!t) return;
    if (!on) { t.textContent = t.dataset.from; return; }
    const target = t.dataset.type;
    if (reduceMotion) { t.textContent = target; item.classList.add('is-typed'); return; }
    // спершу стираємо старий текст, потім друкуємо новий
    let text = t.dataset.from, phase = text ? 'erase' : 'type';
    item._typer = setInterval(() => {
      if (phase === 'erase') {
        text = text.slice(0, -1);
        if (!text) phase = 'type';
      } else {
        text = target.slice(0, text.length + 1);
        if (text === target) { clearInterval(item._typer); item.classList.add('is-typed'); }
      }
      t.textContent = text;
    }, phase === 'erase' ? 28 : 45);
  }

  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    items.forEach((item) => {
      item.addEventListener('mouseenter', () => setOn(item, true));
      item.addEventListener('mouseleave', () => setOn(item, false));
    });
  } else {
    // телефон: програємо, коли картка доїхала до середини екрана
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { setTimeout(() => setOn(e.target, true), 300); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -35% 0px' });
    items.forEach((item) => io.observe(item));
  }
})();

// ---------- Hero: «рентген» — під лінзою видно каркас і код ----------
(() => {
  const box = document.querySelector('.xray');
  const view = box && box.querySelector('.xray__view');
  if (!view) return;
  const R = () => Math.round(view.clientWidth * 0.2);
  let hovering = false, raf = 0;
  const set = (x, y, r) => {
    box.style.setProperty('--mx', x + 'px');
    box.style.setProperty('--my', y + 'px');
    if (r != null) box.style.setProperty('--r', r + 'px');
  };

  // поки ніхто не наводить — лінза сама повільно «оглядає» сайт
  function roam(t) {
    if (!hovering) {
      const w = view.clientWidth, h = view.clientHeight;
      set(w * (0.5 + 0.32 * Math.sin(t * 0.00045)), h * (0.5 + 0.3 * Math.sin(t * 0.0007 + 1)), Math.round(R() * 0.75));
    }
    raf = requestAnimationFrame(roam);
  }
  if (reduceMotion) {
    set(view.clientWidth * 0.68, view.clientHeight * 0.42, Math.round(R() * 0.75));
  } else {
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(roam);
    }).observe(view);
  }

  const move = (e) => {
    const r = view.getBoundingClientRect();
    set(e.clientX - r.left, e.clientY - r.top, R());
  };
  view.addEventListener('pointerenter', (e) => { hovering = true; move(e); });
  view.addEventListener('pointermove', (e) => { hovering = true; move(e); });
  view.addEventListener('pointerleave', () => { hovering = false; });
})();
