/**
 * Illustrative preview for FinGuard (simulated data, labelled as such in the UI):
 * a scored-transaction stream with APPROVE / VERIFY / BLOCK decisions and a running tally.
 * Only animates while on screen; static under prefers-reduced-motion.
 */
(function () {
  'use strict';

  const stream = document.getElementById('vizStream');
  const tally = document.getElementById('vizTally');
  if (!stream || !tally) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reasons = ['velocity spike', 'new device', 'impossible travel', 'amount ≫ usual', 'night-time burst'];
  const decisions = [
    { key: 'APPROVE', label: 'Approved', color: 'rgb(var(--accent-rgb))' },
    { key: 'VERIFY', label: 'Sent to verify', color: 'rgb(var(--c3-rgb))' },
    { key: 'BLOCK', label: 'Blocked', color: 'var(--danger)' },
  ];
  const counts = [0, 0, 0];

  tally.innerHTML = decisions.map((d, i) => `
    <div class="tally-row"><div><span>${d.label}</span><b data-c="${i}">0</b></div>
    <div class="tally-bar"><i data-b="${i}" style="width:0;background:${d.color}"></i></div></div>`).join('') +
    '<div class="tally-row"><div><span>Model</span><b>XGBoost + SHAP</b></div></div>';
  const countEls = [...tally.querySelectorAll('[data-c]')];
  const barEls = [...tally.querySelectorAll('[data-b]')];

  let txn = 48210;
  const pad = (n) => String(n).padStart(2, '0');

  function add(forced) {
    // mostly legitimate traffic, a few suspicious, rare blocks
    const r = forced === undefined ? Math.random() : forced;
    const score = r < 0.86 ? Math.random() * 0.3 : r < 0.96 ? 0.55 + Math.random() * 0.25 : 0.85 + Math.random() * 0.14;
    const d = score >= 0.85 ? 2 : score >= 0.55 ? 1 : 0;
    counts[d]++;
    const amount = Math.round((d ? 8000 + Math.random() * 60000 : 150 + Math.random() * 6000));
    const now = new Date();
    const line = document.createElement('div');
    line.className = 'log-line';
    const why = d ? ` <span class="t">${reasons[(Math.random() * reasons.length) | 0]}</span>` : '';
    line.innerHTML = `<span class="t">${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}</span> ` +
      `TXN-${txn++} ₹${amount.toLocaleString('en-IN')} ` +
      `<span class="k" style="color:${decisions[d].color}">${score.toFixed(2)} ${decisions[d].key}</span>${why}`;
    stream.appendChild(line);
    while (stream.children.length > 16) stream.removeChild(stream.firstChild);
    const total = counts[0] + counts[1] + counts[2];
    counts.forEach((c, k) => {
      countEls[k].textContent = c;
      barEls[k].style.width = ((c / total) * 100).toFixed(1) + '%';
    });
  }

  // seed: guarantee the first screen shows every decision type
  for (let k = 0; k < 14; k++) add(k === 5 ? 0.9 : k === 10 ? 0.99 : k === 12 ? 0.9 : undefined);
  let timer = null;
  new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      if (!reduceMotion && !timer) timer = setInterval(add, 850);
    } else {
      clearInterval(timer); timer = null;
    }
  }, { threshold: 0.15 }).observe(stream);
})();
