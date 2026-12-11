/**
 * Hero 3D "data universe" (Three.js, loaded on demand so it never blocks the page).
 * ~5k glowing particles morph between formations that tell the data story:
 *   raw cloud → clean 3D table → model clusters → 3D bar chart (auto-cycles),
 * plus role formations: neural network (ML) and code helix (software).
 * Mouse = parallax rotation, click = burst, role lens = morph to that role's formation.
 * Exposes window.Hero3D.setRole(roleKey).
 */
(function () {
  'use strict';

  const host = document.getElementById('hero3d');
  if (!host) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hud = document.getElementById('hero3dHud');
  let pendingRole = null;
  let api = null;

  window.Hero3D = {
    setRole(role) { api ? api.setRole(role) : (pendingRole = role); },
  };

  function load(cb) {
    if (window.THREE) return cb();
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js';
    s.async = true;
    s.onload = cb;
    s.onerror = () => host.classList.add('is-fallback');
    document.head.appendChild(s);
  }

  load(() => {
    try { api = init(window.THREE); } catch (e) { host.classList.add('is-fallback'); return; }
    if (pendingRole !== null) api.setRole(pendingRole);
  });

  function init(THREE) {
    const mobile = window.innerWidth < 860;
    const N = mobile ? 2600 : 5200;

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, mobile ? 11 : 9.5);
    const group = new THREE.Group();
    group.scale.setScalar(mobile ? 0.8 : 0.86);
    group.position.x = mobile ? 0 : 1.05;
    scene.add(group);

    /* ------------------------------------------------------------ palette */
    function palette() {
      const cs = getComputedStyle(document.documentElement);
      const rgb = (v) => cs.getPropertyValue(v).trim().split(',').map((n) => Number(n) / 255);
      const light = document.documentElement.getAttribute('data-theme') === 'light';
      return { a: rgb('--accent-rgb'), b: rgb('--c2-rgb'), c: rgb('--c3-rgb'), m: light ? [0.55, 0.58, 0.66] : [0.45, 0.5, 0.62], light };
    }
    let P = palette();

    /* ------------------------------------------------------------ formations */
    const rnd = (a, b) => a + Math.random() * (b - a);
    const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
    const mix = (x, y, t) => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t];

    // each generator fills pos/col for index i
    const FORMS = {
      raw: {
        label: ['01', 'Ingest', 'raw, noisy records'],
        make(i, pos, col) {
          const r = 3.3 * Math.cbrt(Math.random());
          const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
          pos.push(r * Math.sin(ph) * Math.cos(th) * 1.25, r * Math.sin(ph) * Math.sin(th) * 0.8, r * Math.cos(ph) * 0.9);
          col.push(...mix(P.m, P.a, Math.random() * 0.45));
        },
      },
      grid: {
        label: ['02', 'Clean & transform', 'validated rows × columns'],
        make(i, pos, col) {
          const cols = 44, rows = 20, per = cols * rows, layers = Math.ceil(N / per);
          const l = Math.floor(i / per), k = i % per, r = Math.floor(k / cols), c = k % cols;
          pos.push((c / (cols - 1) - 0.5) * 6.6, (0.5 - r / (rows - 1)) * 3.0, (layers > 1 ? l / (layers - 1) - 0.5 : 0) * 1.4);
          col.push(...(r === 0 ? P.b : c === 0 ? P.c : mix(P.a, P.m, (l / layers) * 0.6)));
        },
      },
      clusters: {
        label: ['03', 'Model', 'patterns & clusters'],
        make(i, pos, col) {
          const C = [[-2.1, 0.7, 0], [1.7, 1.1, -0.6], [0.3, -1.35, 0.8]];
          if (Math.random() < 0.06) { pos.push(rnd(-3.2, 3.2), rnd(-2, 2), rnd(-1.5, 1.5)); col.push(...P.m); return; }
          const k = i % 3, s = 0.55;
          pos.push(C[k][0] + gauss() * s, C[k][1] + gauss() * s * 0.85, C[k][2] + gauss() * s);
          col.push(...[P.a, P.b, P.c][k]);
        },
      },
      bars: {
        label: ['04', 'Insight', 'decision-ready'],
        make(i, pos, col) {
          const X = 7, Z = 3, base = -1.9;
          if (Math.random() < 0.08) { // floor grid
            pos.push(rnd(-3.4, 3.4), base, rnd(-1.6, 1.6)); col.push(...mix(P.m, P.a, 0.2)); return;
          }
          const bx = i % X, bz = Math.floor(i / X) % Z;
          const h = 0.7 + bx * 0.48 + Math.sin(bx * 1.7 + bz) * 0.35 + bz * 0.2;
          const w = 0.5, x0 = (bx / (X - 1) - 0.5) * 6.2, z0 = (bz / (Z - 1) - 0.5) * 2.6;
          const face = Math.random();
          let x = x0 + rnd(-w, w) / 2, y = base + Math.random() * h, z = z0 + rnd(-w, w) / 2;
          if (face < 0.18) y = base + h; else if (face < 0.59) x = x0 + (Math.random() < 0.5 ? -w : w) / 2; else z = z0 + (Math.random() < 0.5 ? -w : w) / 2;
          pos.push(x, y, z);
          col.push(...mix([P.a, P.b, P.c][bz], [1, 1, 1], face < 0.18 ? 0.35 : 0));
        },
      },
      network: {
        label: ['ML', 'Neural network', 'layers & weights'],
        make(i, pos, col) {
          const L = [[-3, 5], [-1, 8], [1, 8], [3, 3]];
          const node = (li, ni) => [L[li][0], ((ni + 0.5) / L[li][1] - 0.5) * 4.2, 0];
          if (Math.random() < 0.55) {
            const li = i % 4, ni = Math.floor(Math.random() * L[li][1]), p = node(li, ni);
            pos.push(p[0] + gauss() * 0.09, p[1] + gauss() * 0.09, p[2] + gauss() * 0.09);
            col.push(...(li === 3 ? P.c : P.a));
          } else {
            const li = Math.floor(Math.random() * 3);
            const a = node(li, Math.floor(Math.random() * L[li][1])), b = node(li + 1, Math.floor(Math.random() * L[li + 1][1]));
            const t = Math.random();
            pos.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.sin(t * Math.PI) * 0.25);
            col.push(...mix(P.b, P.m, 0.35));
          }
        },
      },
      helix: {
        label: ['SW', 'Software', 'built, tested, shipped'],
        make(i, pos, col) {
          const t = Math.random(), x = (t - 0.5) * 7.2, ang = t * Math.PI * 5;
          if (Math.random() < 0.16) { // rungs
            const u = Math.random() * 2 - 1;
            pos.push(x, Math.cos(ang) * 1.15 * u, Math.sin(ang) * 1.15 * u); col.push(...mix(P.m, P.b, 0.5)); return;
          }
          const s = i % 2 ? Math.PI : 0;
          pos.push(x + gauss() * 0.03, Math.cos(ang + s) * 1.15 + gauss() * 0.05, Math.sin(ang + s) * 1.15 + gauss() * 0.05);
          col.push(...(s ? P.b : P.a));
        },
      },
    };

    function build(name) {
      const pos = [], col = [];
      for (let i = 0; i < N; i++) FORMS[name].make(i, pos, col);
      return { pos: new Float32Array(pos), col: new Float32Array(col) };
    }

    /* ------------------------------------------------------------ geometry + shader */
    const geo = new THREE.BufferGeometry();
    const start = build('raw');
    const rand = new Float32Array(N).map(() => Math.random());
    geo.setAttribute('position', new THREE.BufferAttribute(start.pos.slice(), 3)); // required by three; unused in shader
    geo.setAttribute('aFrom', new THREE.BufferAttribute(start.pos.slice(), 3));
    geo.setAttribute('aTo', new THREE.BufferAttribute(start.pos.slice(), 3));
    geo.setAttribute('cFrom', new THREE.BufferAttribute(start.col.slice(), 3));
    geo.setAttribute('cTo', new THREE.BufferAttribute(start.col.slice(), 3));
    geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));

    const uniforms = {
      uProgress: { value: 1 }, uTime: { value: 0 }, uBurst: { value: 0 },
      uSize: { value: mobile ? 6.5 : 7.5 }, uPR: { value: renderer.getPixelRatio() }, uAlpha: { value: 1 },
    };
    const material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: P.light ? THREE.NormalBlending : THREE.AdditiveBlending,
      vertexShader: `
        attribute vec3 aFrom; attribute vec3 aTo; attribute vec3 cFrom; attribute vec3 cTo; attribute float aRand;
        uniform float uProgress, uTime, uSize, uPR, uBurst;
        varying vec3 vColor; varying float vAlpha;
        float ease(float t) { return t < .5 ? 4. * t * t * t : 1. - pow(-2. * t + 2., 3.) / 2.; }
        void main() {
          float t = ease(clamp(uProgress * 1.6 - aRand * .6, 0., 1.));
          vec3 p = mix(aFrom, aTo, t);
          vec3 dir = normalize(p + vec3(.0001));
          p += dir * sin(t * 3.14159) * (.35 + aRand * .9);
          p += vec3(sin(uTime * .9 + aRand * 40.), cos(uTime * .8 + aRand * 31.), sin(uTime * .7 + aRand * 23.)) * .035;
          p += dir * uBurst * (.6 + aRand * 1.8);
          vColor = mix(cFrom, cTo, t);
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_PointSize = uSize * uPR * (.55 + aRand * .9) * (8. / -mv.z);
          gl_Position = projectionMatrix * mv;
          vAlpha = .55 + .45 * aRand;
        }`,
      fragmentShader: `
        uniform float uAlpha;
        varying vec3 vColor; varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - .5);
          if (d > .5) discard;
          float a = pow(smoothstep(.5, 0., d), 1.5);
          gl_FragColor = vec4(vColor, a * vAlpha * uAlpha);
        }`,
    });
    const points = new THREE.Points(geo, material);
    points.frustumCulled = false;
    group.add(points);

    /* ------------------------------------------------------------ morph control */
    let current = 'raw';
    let morphStart = 0;
    const MORPH = 2.2; // seconds
    const cycle = ['raw', 'grid', 'clusters', 'bars'];
    let cycleIdx = 0, holdUntil = 0, role = null;
    const ROLE_FORM = { analyst: 'bars', scientist: 'clusters', engineer: 'grid', ml: 'network', software: 'helix' };
    const clock = new THREE.Clock();

    function setHud(name) {
      if (!hud) return;
      const [n, t, s] = FORMS[name].label;
      hud.innerHTML = `<b>${n}</b><span>${t}</span><small>${s}</small>`;
    }

    function morphTo(name) {
      if (name === current && uniforms.uProgress.value >= 1) return;
      // freeze the current on-screen state as the new "from" (handles interrupted morphs)
      const f = geo.attributes.aFrom.array, to = geo.attributes.aTo.array;
      const cf = geo.attributes.cFrom.array, ct = geo.attributes.cTo.array;
      const prog = uniforms.uProgress.value;
      for (let i = 0; i < N; i++) {
        let t = Math.min(1, Math.max(0, prog * 1.6 - rand[i] * 0.6));
        t = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        for (let k = 0; k < 3; k++) {
          const j = i * 3 + k;
          f[j] = f[j] + (to[j] - f[j]) * t;
          cf[j] = cf[j] + (ct[j] - cf[j]) * t;
        }
      }
      const next = build(name);
      to.set(next.pos); ct.set(next.col);
      ['aFrom', 'aTo', 'cFrom', 'cTo'].forEach((a) => (geo.attributes[a].needsUpdate = true));
      uniforms.uProgress.value = 0;
      morphStart = clock.getElapsedTime();
      holdUntil = 0;
      current = name;
      setHud(name);
    }

    function recolor() {
      P = palette();
      material.blending = P.light ? THREE.NormalBlending : THREE.AdditiveBlending;
      material.needsUpdate = true;
      const fresh = build(current);
      geo.attributes.cFrom.array.set(fresh.col);
      geo.attributes.cTo.array.set(fresh.col);
      geo.attributes.cFrom.needsUpdate = geo.attributes.cTo.needsUpdate = true;
      if (!running) renderer.render(scene, camera);
    }

    /* ------------------------------------------------------------ interaction */
    const target = { x: 0, y: 0 };
    window.addEventListener('pointermove', (e) => {
      target.y = (e.clientX / window.innerWidth - 0.5) * 0.9;
      target.x = (e.clientY / window.innerHeight - 0.5) * 0.45;
    }, { passive: true });
    const heroEl = host.closest('.hero') || host;
    heroEl.addEventListener('click', (e) => {
      if (e.target.closest('a, button, input')) return;
      uniforms.uBurst.value = 1;
    });

    function resize() {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (!running) renderer.render(scene, camera);
    }
    window.addEventListener('resize', resize);
    window.addEventListener('themechange', recolor);

    /* ------------------------------------------------------------ loop */
    let running = false, visible = true;
    function frame() {
      if (!running) return;
      const t = clock.getElapsedTime();
      uniforms.uTime.value = t;
      uniforms.uProgress.value = Math.min(1, (t - morphStart) / MORPH);
      uniforms.uBurst.value *= 0.93;

      // auto-cycle the pipeline story when no role is selected
      if (!role && uniforms.uProgress.value >= 1) {
        if (!holdUntil) holdUntil = t + 2.6;
        if (t > holdUntil) { holdUntil = 0; cycleIdx = (cycleIdx + 1) % cycle.length; morphTo(cycle[cycleIdx]); }
      }

      group.rotation.y += ((target.y + Math.sin(t * 0.15) * 0.35) - group.rotation.y) * 0.04;
      group.rotation.x += ((target.x - 0.12) - group.rotation.x) * 0.04;

      // fade + sink as the hero scrolls away
      const sc = Math.min(1, window.scrollY / (window.innerHeight * 0.9));
      uniforms.uAlpha.value = 1 - sc * 0.85;
      group.position.y = sc * 1.2;

      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }
    function play() { if (!running && visible && !document.hidden && !reduceMotion) { running = true; requestAnimationFrame(frame); } }
    function pause() { running = false; }

    new IntersectionObserver((en) => { visible = en[0].isIntersecting; visible ? play() : pause(); }).observe(host);
    document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));

    resize();
    setHud('raw');
    host.classList.add('is-ready');
    if (reduceMotion) {
      // static, still informative: show the bar-chart formation
      const f = build('bars');
      ['aFrom', 'aTo'].forEach((a) => { geo.attributes[a].array.set(f.pos); geo.attributes[a].needsUpdate = true; });
      ['cFrom', 'cTo'].forEach((a) => { geo.attributes[a].array.set(f.col); geo.attributes[a].needsUpdate = true; });
      current = 'bars'; setHud('bars');
      renderer.render(scene, camera);
    } else {
      morphStart = clock.getElapsedTime();
      uniforms.uProgress.value = 1;
      setTimeout(() => { if (!role) morphTo('grid'); }, 900);
      cycleIdx = 1;
      play();
    }

    return {
      setRole(r) {
        role = ROLE_FORM[r] ? r : null;
        if (role) morphTo(ROLE_FORM[role]);
        else { cycleIdx = 0; holdUntil = 0; morphTo('raw'); }
        if (reduceMotion) { uniforms.uProgress.value = 1; renderer.render(scene, camera); }
      },
    };
  }
})();
