/**
 * Hero data-pipeline animation (Canvas 2D, no dependencies).
 * Raw scattered points → cleaned into rows → clustered by a "model" → settle into a bar chart.
 * Exposes window.Pipeline.setFocus([stageIndexes]) so the role lens can emphasise stages.
 */
(function () {
  'use strict';

  const canvas = document.getElementById('pipelineCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const counterEl = document.getElementById('recordCount');

  const LANES = 7;
  const BARS = 7;
  const BAR_VALUES = [0.34, 0.5, 0.44, 0.63, 0.58, 0.8, 0.94]; // an upward trend
  // keyframe timings along t ∈ [0,1]
  const K = [0, 0.3, 0.44, 0.64, 0.9];

  let W = 0, H = 0, DPR = 1;
  let particles = [];
  let colors = {};
  let geo = {};
  let focus = [0, 1, 2, 3];
  let focusAnim = [1, 1, 1, 1];
  let mouse = { x: -9999, y: -9999 };
  let processed = 0;
  let running = false;
  let visible = true;
  let last = 0;

  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    const rgb = (name) => cs.getPropertyValue(name).trim().split(',').map(Number);
    colors = {
      series: [rgb('--accent-rgb'), rgb('--c2-rgb'), rgb('--c3-rgb')],
      raw: document.documentElement.getAttribute('data-theme') === 'light' ? [120, 126, 136] : [150, 156, 166],
      line: document.documentElement.getAttribute('data-theme') === 'light' ? 'rgba(10,12,16,0.09)' : 'rgba(255,255,255,0.07)',
      lineStrong: document.documentElement.getAttribute('data-theme') === 'light' ? 'rgba(10,12,16,0.18)' : 'rgba(255,255,255,0.16)',
    };
  }

  function layout() {
    const top = 70, bottom = H - 26;
    const span = bottom - top;
    geo.top = top; geo.bottom = bottom;
    geo.rawX = [W * 0.02, W * 0.24];
    geo.laneX1 = W * 0.33;
    geo.laneX2 = W * 0.47;
    geo.laneY = Array.from({ length: LANES }, (_, i) => top + span * ((i + 0.5) / LANES));
    geo.clusterX = W * 0.62;
    geo.clusterR = Math.min(26, span * 0.09);
    geo.clusters = [
      { x: geo.clusterX - W * 0.015, y: top + span * 0.22 },
      { x: geo.clusterX + W * 0.025, y: top + span * 0.52 },
      { x: geo.clusterX - W * 0.01, y: top + span * 0.82 },
    ];
    const chartL = W * 0.79, chartR = W * 0.975;
    const slot = (chartR - chartL) / BARS;
    geo.barW = slot * 0.62;
    geo.bars = BAR_VALUES.map((v, i) => ({
      x: chartL + slot * i + (slot - geo.barW) / 2,
      h: span * 0.92 * v,
    }));
    geo.baseY = bottom;
    geo.stageX = [W * 0.13, W * 0.4, W * 0.62, W * 0.88];
    geo.stageW = [W * 0.26, W * 0.2, W * 0.18, W * 0.22];
  }

  function rand(a, b) { return a + Math.random() * (b - a); }
  function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; }

  function spawn(p, initial) {
    const bar = Math.floor(Math.random() * BARS);
    const cluster = bar % 3;
    const lane = Math.floor(Math.random() * LANES);
    const b = geo.bars[bar];
    p.bar = bar; p.cluster = cluster;
    p.k = [
      { x: rand(geo.rawX[0], geo.rawX[1]), y: rand(geo.top, geo.bottom) },
      { x: geo.laneX1 + rand(-6, 6), y: geo.laneY[lane] },
      { x: geo.laneX2 + rand(-6, 6), y: geo.laneY[lane] },
      { x: geo.clusters[cluster].x + gauss() * geo.clusterR, y: geo.clusters[cluster].y + gauss() * geo.clusterR },
      { x: b.x + Math.random() * geo.barW, y: geo.baseY - Math.random() * b.h },
    ];
    p.t = initial ? Math.random() * 1.1 : rand(-0.12, 0);
    p.speed = rand(0.055, 0.085);
    p.size = rand(1.6, 2.8);
    p.phase = Math.random() * Math.PI * 2;
    p.counted = false;
  }

  function build() {
    const n = Math.round(Math.min(680, Math.max(220, (W * H) / 750)));
    particles = Array.from({ length: n }, () => { const p = {}; spawn(p, true); return p; });
  }

  function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  function position(p, time) {
    const t = Math.max(0, Math.min(1, p.t));
    let i = 0;
    while (i < K.length - 2 && t > K[i + 1]) i++;
    let x, y;
    if (t >= K[K.length - 1]) {
      x = p.k[4].x; y = p.k[4].y;
    } else {
      const a = p.k[i], b = p.k[i + 1];
      const local = ease((t - K[i]) / (K[i + 1] - K[i]));
      x = a.x + (b.x - a.x) * local;
      y = a.y + (b.y - a.y) * local;
    }
    // noise: strong while raw, gone once cleaned
    const noise = t < K[1] ? (1 - t / K[1]) * 9 + 1.5 : (t > K[2] && t < K[3] ? 1.2 : 0);
    x += Math.sin(time * 1.3 + p.phase) * noise;
    y += Math.cos(time * 1.1 + p.phase * 1.7) * noise;
    // mouse repel
    const dx = x - mouse.x, dy = y - mouse.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < 4900) {
      const d = Math.sqrt(d2) || 1;
      const f = (1 - d / 70) * 16;
      x += (dx / d) * f; y += (dy / d) * f;
    }
    return { x, y, t };
  }

  function drawGuides() {
    // focus bands
    for (let s = 0; s < 4; s++) {
      const a = focusAnim[s];
      if (a < 0.02) continue;
      const cx = geo.stageX[s], w = geo.stageW[s];
      const [r, gg, b] = colors.series[0];
      const g = ctx.createRadialGradient(cx, H * 0.45, 0, cx, H * 0.45, Math.max(w * 0.75, H * 0.6));
      g.addColorStop(0, `rgba(${r},${gg},${b},${0.075 * a})`);
      g.addColorStop(1, `rgba(${r},${gg},${b},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(cx - w, 0, w * 2, H);
    }
    // stage separators
    ctx.strokeStyle = colors.line;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 6]);
    [W * 0.28, W * 0.535, W * 0.755].forEach((x) => {
      ctx.beginPath(); ctx.moveTo(x, 14); ctx.lineTo(x, H - 14); ctx.stroke();
    });
    ctx.setLineDash([]);
    // lanes (table rows)
    ctx.strokeStyle = colors.line;
    geo.laneY.forEach((y) => {
      ctx.beginPath(); ctx.moveTo(geo.laneX1 - 10, y); ctx.lineTo(geo.laneX2 + 10, y); ctx.stroke();
    });
    // cluster rings
    geo.clusters.forEach((c, i) => {
      const [r, g, b] = colors.series[i];
      ctx.strokeStyle = `rgba(${r},${g},${b},0.22)`;
      ctx.beginPath(); ctx.arc(c.x, c.y, geo.clusterR * 2.1, 0, Math.PI * 2); ctx.stroke();
    });
    // bars outline + baseline
    ctx.strokeStyle = colors.lineStrong;
    ctx.beginPath(); ctx.moveTo(geo.bars[0].x - 8, geo.baseY + 0.5); ctx.lineTo(geo.bars[BARS - 1].x + geo.barW + 8, geo.baseY + 0.5); ctx.stroke();
    geo.bars.forEach((b, i) => {
      const [r, g, bl] = colors.series[i % 3];
      ctx.fillStyle = `rgba(${r},${g},${bl},0.07)`;
      ctx.fillRect(b.x, geo.baseY - b.h, geo.barW, b.h);
      ctx.fillStyle = `rgba(${r},${g},${bl},0.9)`;
      ctx.fillRect(b.x, geo.baseY - b.h - 1, geo.barW, 2);
    });
    // trend line over bars
    ctx.strokeStyle = colors.lineStrong;
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    geo.bars.forEach((b, i) => {
      const x = b.x + geo.barW / 2, y = geo.baseY - b.h - 10;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    render(now / 1000, dt);
    requestAnimationFrame(frame);
  }

  function render(time, dt) {
    for (let s = 0; s < 4; s++) {
      const target = focus.includes(s) ? 1 : 0;
      focusAnim[s] += (target - focusAnim[s]) * Math.min(1, dt * 4 || 1);
    }
    ctx.clearRect(0, 0, W, H);
    drawGuides();

    for (const p of particles) {
      p.t += p.speed * dt;
      if (p.t > 1.22) { spawn(p, false); continue; }
      if (!p.counted && p.t >= K[4]) { p.counted = true; processed++; }

      const pos = position(p, time);
      if (pos.t <= 0 && p.t < 0) continue;

      // colour: raw grey → series colour after cleaning
      const mix = Math.max(0, Math.min(1, (pos.t - K[1] * 0.8) / (K[2] - K[1] * 0.8)));
      const c = colors.series[p.cluster];
      const r = colors.raw[0] + (c[0] - colors.raw[0]) * mix;
      const g = colors.raw[1] + (c[1] - colors.raw[1]) * mix;
      const b = colors.raw[2] + (c[2] - colors.raw[2]) * mix;
      let alpha = 0.5 + 0.5 * mix;
      if (p.t < 0.04) alpha *= Math.max(0, p.t / 0.04);
      if (p.t > 1.12) alpha *= Math.max(0, (1.22 - p.t) / 0.1);
      // dim stages that are out of focus
      const stage = pos.t < 0.27 ? 0 : pos.t < 0.5 ? 1 : pos.t < 0.8 ? 2 : 3;
      alpha *= 0.4 + 0.6 * focusAnim[stage];

      ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${alpha})`;
      const s = p.size * (pos.t > 0.88 ? 1.05 : 1);
      ctx.beginPath(); ctx.arc(pos.x, pos.y, s / 2, 0, 6.2832); ctx.fill();
    }

    if (counterEl) counterEl.textContent = (12480 + processed).toLocaleString('en-US');
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = rect.width; H = rect.height;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    layout();
    build();
    if (reduceMotion) renderStatic();
  }

  function renderStatic() {
    particles.forEach((p) => { p.t = Math.random(); });
    render(0, 0);
  }

  function start() {
    if (running || reduceMotion || !visible || document.hidden) return;
    running = true; last = 0;
    requestAnimationFrame(frame);
  }
  function stop() { running = false; }

  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  canvas.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    visible ? start() : stop();
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  });
  window.addEventListener('themechange', () => { readColors(); if (reduceMotion) render(0, 0); });

  readColors();
  resize();
  start();

  window.Pipeline = {
    setFocus(stages) {
      focus = stages && stages.length ? stages : [0, 1, 2, 3];
      document.querySelectorAll('.stage-label').forEach((el) => {
        el.classList.toggle('is-focus', focus.length < 4 && focus.includes(Number(el.dataset.stage)));
      });
      if (reduceMotion) { focusAnim = [0, 1, 2, 3].map((s) => (focus.includes(s) ? 1 : 0)); render(0, 0); }
    },
  };
})();
