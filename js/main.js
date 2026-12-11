/**
 * Portfolio v2 — interaction layer.
 *  - Role lens (analyst / scientist / engineer / ml / software) with ?role= deep links
 *  - Skill groups highlight per role
 *  - ⌘K command menu, theme toggle, mobile menu, scroll-spy, reveal-on-scroll
 *  - Clipboard helpers, toast, Netlify Forms contact form
 * Contact details are read from the HTML (single source of truth).
 */
(function () {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mailLink = $('#contact a[href^="mailto:"]');
  const EMAIL = mailLink ? mailLink.getAttribute('href').slice(7) : '';
  const LINKEDIN = $('#contact a[href*="linkedin.com"]')?.href || '';
  const GITHUB = $('#contact a[href*="github.com"]')?.href || '';

  /* ================================================================ DATA */
  const ROLES = {
    analyst: {
      label: 'Data Analyst', short: 'Analyst',
      pitch: '<b>As a Data Analyst</b>, I turn questions into SQL and answers into decisions. See <b>ForecastIQ</b>\'s BI dashboard, and <b>InsightAgent</b>, an AI analyst whose every number links back to its query.',
      stages: [1, 3],
    },
    scientist: {
      label: 'Data Scientist', short: 'Scientist',
      pitch: '<b>As a Data Scientist</b>, I build models I can defend with time-based validation, conformal intervals, SHAP and significance tests, from <b>ClaimSense</b> (0.891 ROC-AUC) to an <b>IEEE paper</b>.',
      stages: [1, 2],
    },
    engineer: {
      label: 'Data Engineer', short: 'Engineer',
      pitch: '<b>As a Data Engineer</b>, I build pipelines you can trust: <b>Kafka</b> streams into a Redis feature store in FinGuard, plus leakage-safe SQL features, <b>DVC</b>-versioned data and nightly automated jobs.',
      stages: [0, 1],
    },
    ml: {
      label: 'ML Engineer', short: 'ML',
      pitch: '<b>As an ML Engineer</b>, I ship models with the operations done properly: <b>MLflow</b> registries, Docker, Prometheus, drift detection and CI/CD, plus grounded <b>RAG and LLM agents</b>.',
      stages: [2, 3],
    },
    software: {
      label: 'Software Engineer', short: 'Software',
      pitch: '<b>As a Software Engineer</b>, I build tested, deployed systems: <b>FastAPI</b> and Django backends, Next.js and React front ends, WebSockets, CI/CD and one-command Docker setups.',
      stages: [0, 1, 2, 3],
    },
  };
  const ROLE_KEYS = Object.keys(ROLES);
  const DEFAULT_PITCH = $('#lensPitch') ? $('#lensPitch').innerHTML : '';

  /* ================================================================ TOAST & CLIPBOARD */
  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
  }

  async function copy(text, okMsg) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (_) {}
      ta.remove();
    }
    toast(okMsg || 'Copied to clipboard');
  }

  /* ================================================================ THEME */
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('kr-theme', t); } catch (e) {}
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = t === 'light' ? '#f6f5f1' : '#07080a';
    window.dispatchEvent(new Event('themechange'));
  }
  function toggleTheme() {
    setTheme(document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light');
  }
  $('#themeBtn')?.addEventListener('click', toggleTheme);

  /* ================================================================ NAV, PROGRESS, SPY */
  const nav = $('#nav');
  const progress = $('#scrollProgress');
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY;
      nav?.classList.toggle('scrolled', y > 10);
      const max = document.documentElement.scrollHeight - innerHeight;
      if (progress) progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const navLinks = $$('.nav-link');
  const spyTargets = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  spyTargets.forEach((s) => spy.observe(s));

  // mobile menu
  const menuBtn = $('#menuBtn');
  const mobileMenu = $('#mobileMenu');
  function setMenu(open) {
    if (!menuBtn || !mobileMenu) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    mobileMenu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
  }
  menuBtn?.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  mobileMenu?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  window.addEventListener('resize', () => { if (innerWidth > 1080) setMenu(false); });

  /* ================================================================ REVEAL + COUNTERS */
  const revealEls = $$('[data-reveal]');
  revealEls.forEach((el) => {
    const sibs = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal'));
    const i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--d', Math.min(i * 0.07, 0.35) + 's');
  });
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      const el = e.target;
      const end = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.decimals || '0', 10);
      if (reduceMotion) { el.textContent = end.toFixed(dec); return; }
      const t0 = performance.now(), dur = 1400;
      (function step(now) {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = (end * (1 - Math.pow(1 - p, 4))).toFixed(dec);
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((c) => countIO.observe(c));

  /* ================================================================ SPOTLIGHT */
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest?.('.spotlight');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', e.clientX - r.left + 'px');
    el.style.setProperty('--my', e.clientY - r.top + 'px');
  }, { passive: true });

  /* ================================================================ SKILL GROUPS */
  function updateStacks(roleKey) {
    const wrap = $('.stacks');
    if (!wrap) return;
    wrap.classList.toggle('lens-on', !!roleKey);
    $$('.stack', wrap).forEach((card) => {
      const roles = (card.dataset.roles || '').split(' ');
      card.classList.toggle('is-match', !!roleKey && roles.includes(roleKey));
    });
  }

  /* ================================================================ ROLE LENS */
  let currentRole = null;
  const lensTabs = $$('.lens-tab');
  const indicator = $('.lens-indicator');
  const pitchEl = $('#lensPitch');

  function moveIndicator() {
    if (!indicator) return;
    const active = lensTabs.find((t) => t.getAttribute('aria-selected') === 'true');
    if (!active) { indicator.style.opacity = '0'; return; }
    indicator.style.opacity = '1';
    indicator.style.width = active.offsetWidth + 'px';
    indicator.style.height = active.offsetHeight + 'px';
    indicator.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`;
  }

  function updateProjects(roleKey) {
    // A project is a "top match" when the role is first or second in its data-roles list.
    const rankOf = (el) => (roleKey ? (el.dataset.roles || '').split(' ').indexOf(roleKey) : -1);
    const list = $('#projects');
    if (list) {
      const items = $$('.project', list);
      items.forEach((p, i) => { if (!p.dataset.home) p.dataset.home = i; });
      const score = (p) => { const r = rankOf(p); return r === -1 ? 10 : r; };
      items
        .sort((a, b) => (roleKey ? score(a) - score(b) : 0) || a.dataset.home - b.dataset.home)
        .forEach((p, i) => {
          const rank = rankOf(p);
          p.classList.toggle('is-match', rank === 0 || rank === 1);
          list.appendChild(p);
          const idx = $('.project-index', p);
          if (idx) idx.textContent = String(i + 1).padStart(2, '0');
        });
    }
    const more = $('#moreProjects');
    more?.classList.toggle('lens-on', !!roleKey);
    $$('.more-card', more || document).forEach((c) => {
      const rank = rankOf(c);
      c.classList.toggle('is-match', rank === 0 || rank === 1);
    });
  }


  function setRole(roleKey, opts = {}) {
    if (roleKey && !ROLES[roleKey]) roleKey = null;
    currentRole = roleKey;

    lensTabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.role === roleKey)));
    moveIndicator();

    if (pitchEl) {
      const html = roleKey ? ROLES[roleKey].pitch : DEFAULT_PITCH;
      if (opts.instant || reduceMotion) pitchEl.innerHTML = html;
      else {
        pitchEl.classList.add('swap');
        setTimeout(() => { pitchEl.innerHTML = html; pitchEl.classList.remove('swap'); }, 200);
      }
    }

    $$('[data-role-card]').forEach((c) => c.classList.toggle('is-active', c.dataset.roleCard === roleKey));
    window.Pipeline?.setFocus(roleKey ? ROLES[roleKey].stages : null);
    if (!opts.instant || roleKey) window.Hero3D?.setRole(roleKey);
    updateProjects(roleKey);
    updateStacks(roleKey);

    const url = new URL(location.href);
    roleKey ? url.searchParams.set('role', roleKey) : url.searchParams.delete('role');
    try { history.replaceState(null, '', url); } catch (e) { /* file:// in some browsers */ }

    if (opts.scroll) $('#top')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  lensTabs.forEach((t) => {
    t.addEventListener('click', () => setRole(t.dataset.role === currentRole ? null : t.dataset.role));
  });
  $('#lensTabs')?.addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
    const i = lensTabs.indexOf(document.activeElement);
    if (i < 0) return;
    const n = lensTabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + lensTabs.length) % lensTabs.length];
    n.focus(); setRole(n.dataset.role);
  });

  $$('[data-role-card]').forEach((card) => {
    const act = () => {
      const k = card.dataset.roleCard;
      setRole(k === currentRole ? null : k);
      if (currentRole) toast(`Site tuned for ${ROLES[currentRole].label}`);
    };
    card.addEventListener('click', act);
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
  });

  $('#lensShare')?.addEventListener('click', () => {
    const url = new URL(location.href);
    url.hash = '';
    copy(url.toString(), currentRole ? `Link copied — opens as ${ROLES[currentRole].label}` : 'Link copied — pick a role first to tailor it');
  });

  window.addEventListener('resize', moveIndicator);
  document.fonts?.ready.then(moveIndicator);

  /* ================================================================ COPY BUTTONS */
  $$('[data-copy]').forEach((b) => b.addEventListener('click', () => copy(b.dataset.copy)));

  /* ================================================================ CONTACT FORM (Netlify Forms, mailto fallback) */
  const form = $('#contactForm');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    let ok = true;
    ['name', 'email', 'message'].forEach((n) => {
      const input = form.elements[n];
      const v = input.value.trim();
      const valid = v && (n !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
      input.closest('.field').classList.toggle('invalid', !valid);
      if (!valid) ok = false;
    });
    if (!ok) { toast('Please add your name, a valid email and a message'); return; }
    const btn = form.querySelector('button[type="submit"]');
    const note = $('#formNote');
    const mailtoFallback = () => {
      const name = form.elements.name.value.trim();
      const org = form.elements.subject.value.trim();
      const subject = `Portfolio enquiry from ${name}${org ? ' — ' + org : ''}`;
      const body = `${form.elements.message.value.trim()}\n\n— ${name}\n${form.elements.email.value.trim()}`;
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      toast('Opening your email app…');
    };
    // Netlify Forms only exist on the deployed site; locally, fall back to mailto
    if (location.protocol === 'file:') { mailtoFallback(); return; }
    btn.disabled = true;
    fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(form)).toString(),
    })
      .then((r) => {
        if (!r.ok) throw new Error(r.status);
        form.reset();
        if (note) note.textContent = 'Thanks! Your message was sent. I’ll get back to you soon.';
        toast('Message sent, thank you!');
      })
      .catch(() => {
        toast('Couldn’t send. Opening your email app instead');
        mailtoFallback();
      })
      .finally(() => { btn.disabled = false; });
  });
  form?.addEventListener('input', (e) => e.target.closest('.field')?.classList.remove('invalid'));

  /* ================================================================ COMMAND MENU */
  const cmdk = $('#cmdk');
  const cmdInput = $('#cmdkInput');
  const cmdList = $('#cmdkList');
  let cmdItems = [];
  let cmdIndex = 0;
  let lastFocus = null;

  const goto = (id) => () => $(id)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  const COMMANDS = [
    { group: 'Navigate', icon: '↗', label: 'Capabilities', run: goto('#capabilities') },
    { group: 'Navigate', icon: '↗', label: 'Selected work', hint: 'case studies', run: goto('#work') },
    { group: 'Navigate', icon: '↗', label: 'Skills', run: goto('#skills') },
    { group: 'Navigate', icon: '↗', label: 'Education & experience', run: goto('#journey') },
    { group: 'Navigate', icon: '↗', label: 'Research & certifications', run: goto('#research') },
    { group: 'Navigate', icon: '↗', label: 'Contact', run: goto('#contact') },
    ...ROLE_KEYS.map((k) => ({ group: 'View as', icon: '◎', label: ROLES[k].label, hint: 'role lens', run: () => setRole(k, { scroll: true }) })),
    { group: 'View as', icon: '○', label: 'Reset role lens', run: () => setRole(null) },
    { group: 'Actions', icon: '↓', label: 'Download résumé (PDF)', run: () => { const a = document.createElement('a'); a.href = 'assets/Krishna_Reddy_Resume.pdf'; a.download = 'Krishna_Reddy_Resume.pdf'; a.click(); } },
    { group: 'Actions', icon: '@', label: 'Copy email address', hint: EMAIL, run: () => copy(EMAIL, 'Email copied') },
    { group: 'Actions', icon: '◐', label: 'Toggle light / dark theme', run: toggleTheme },
    { group: 'Actions', icon: 'in', label: 'Open LinkedIn', run: () => window.open(LINKEDIN, '_blank', 'noopener') },
    { group: 'Actions', icon: 'gh', label: 'Open GitHub', run: () => window.open(GITHUB, '_blank', 'noopener') },
  ];

  function renderCmd(q = '') {
    const query = q.trim().toLowerCase();
    cmdItems = COMMANDS.filter((c) => !query || (c.label + ' ' + c.group + ' ' + (c.hint || '')).toLowerCase().includes(query));
    cmdIndex = 0;
    if (!cmdItems.length) { cmdList.innerHTML = `<li class="cmdk-empty">No results for “${q.replace(/</g, '&lt;')}”</li>`; return; }
    let html = '', group = '';
    cmdItems.forEach((c, i) => {
      if (c.group !== group) { group = c.group; html += `<li class="cmdk-group" role="presentation">${group}</li>`; }
      html += `<li class="cmdk-item${i === 0 ? ' is-active' : ''}" role="option" data-i="${i}" aria-selected="${i === 0}">
        <span class="ci-icon">${c.icon}</span><span>${c.label}</span>${c.hint ? `<span class="ci-hint">${c.hint}</span>` : ''}</li>`;
    });
    cmdList.innerHTML = html;
  }
  function highlight(i) {
    if (!cmdItems.length) return;
    cmdIndex = (i + cmdItems.length) % cmdItems.length;
    $$('.cmdk-item', cmdList).forEach((el) => {
      const on = Number(el.dataset.i) === cmdIndex;
      el.classList.toggle('is-active', on);
      el.setAttribute('aria-selected', String(on));
      if (on) el.scrollIntoView({ block: 'nearest' });
    });
  }
  function openCmd() {
    if (!cmdk) return;
    lastFocus = document.activeElement;
    cmdk.hidden = false;
    cmdInput.value = '';
    renderCmd();
    requestAnimationFrame(() => cmdInput.focus());
  }
  function closeCmd() {
    if (!cmdk || cmdk.hidden) return;
    cmdk.hidden = true;
    lastFocus?.focus?.();
  }
  function runCmd(i) {
    const c = cmdItems[i];
    if (!c) return;
    closeCmd();
    c.run();
  }

  $('#cmdkBtn')?.addEventListener('click', openCmd);
  cmdInput?.addEventListener('input', () => renderCmd(cmdInput.value));
  cmdList?.addEventListener('click', (e) => { const it = e.target.closest('.cmdk-item'); if (it) runCmd(Number(it.dataset.i)); });
  cmdList?.addEventListener('pointermove', (e) => { const it = e.target.closest('.cmdk-item'); if (it && Number(it.dataset.i) !== cmdIndex) highlight(Number(it.dataset.i)); });
  cmdk?.addEventListener('click', (e) => { if (e.target.hasAttribute('data-close')) closeCmd(); });
  cmdk?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); highlight(cmdIndex + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(cmdIndex - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); runCmd(cmdIndex); }
    else if (e.key === 'Tab') { e.preventDefault(); cmdInput.focus(); }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      cmdk.hidden ? openCmd() : closeCmd();
    } else if (e.key === 'Escape') {
      closeCmd();
      setMenu(false);
    } else if (e.key === '/' && !/input|textarea/i.test(document.activeElement.tagName) && cmdk.hidden) {
      e.preventDefault(); openCmd();
    }
  });

  if (!/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) {
    $$('.mod-key').forEach((el) => (el.textContent = 'Ctrl '));
  }

  /* ================================================================ MOTION LAYER */
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Kinetic headings: split titles into words that slide up when revealed.
  // Element children (e.g. the gradient <em>) move as one unit so their styling stays intact.
  function splitWords(el) {
    const frag = document.createDocumentFragment();
    const wrap = (node) => {
      const w = document.createElement('span'); w.className = 'w';
      const i = document.createElement('span'); i.className = 'wi';
      i.appendChild(node); w.appendChild(i); return w;
    };
    [...el.childNodes].forEach((node) => {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          frag.appendChild(/^\s+$/.test(part) ? document.createTextNode(part) : wrap(document.createTextNode(part)));
        });
      } else if (node.nodeName === 'BR') {
        frag.appendChild(node);
      } else {
        frag.appendChild(wrap(node));
      }
    });
    el.textContent = '';
    el.appendChild(frag);
    $$('.wi', el).forEach((w, k) => w.style.setProperty('--wd', (k * 0.06).toFixed(2) + 's'));
    el.classList.add('split');
  }
  if (!reduceMotion) $$('.hero-title, .section-title, .contact-title').forEach(splitWords);

  // 3D tilt with depth for cards and screenshots
  if (finePointer && !reduceMotion) {
    const TILT = '.shot, .stack, .cap, .more-card, .stat, .paper, .viz-frame';
    let tiltEl = null;
    document.addEventListener('pointermove', (e) => {
      const el = e.target.closest?.(TILT);
      if (tiltEl && tiltEl !== el) { tiltEl.style.transform = ''; tiltEl.classList.remove('tilting'); }
      tiltEl = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      const max = el.matches('.shot, .viz-frame') ? 7 : 5;
      el.classList.add('tilting');
      el.style.transform = `perspective(1000px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg) translateY(-4px) scale(1.01)`;
    }, { passive: true });
    document.addEventListener('pointerleave', () => { if (tiltEl) tiltEl.style.transform = ''; });

    // magnetic buttons
    $$('.btn, .lens-share, .icon-btn').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${((e.clientX - r.left) / r.width - 0.5) * 8}px, ${((e.clientY - r.top) / r.height - 0.5) * 8}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });

    // soft cursor glow that trails the pointer
    const glow = document.createElement('div');
    glow.className = 'cursor-glow';
    glow.setAttribute('aria-hidden', 'true');
    document.body.appendChild(glow);
    let gx = innerWidth / 2, gy = innerHeight / 3, tx = gx, ty = gy;
    window.addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; glow.classList.add('on'); }, { passive: true });
    (function follow() {
      gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12;
      glow.style.transform = `translate(${gx}px, ${gy}px)`;
      requestAnimationFrame(follow);
    })();
  }

  /* ================================================================ INIT */
  const y = $('#year');
  if (y) y.textContent = new Date().getFullYear();

  const initial = new URLSearchParams(location.search).get('role');
  setRole(ROLES[initial] ? initial : null, { instant: true });
})();
