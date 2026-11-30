/* Thamaraiselvan M — cinematic scroll-story
   GSAP + ScrollTrigger + Lenis (from CDN) drive the scroll story; particles,
   system stack and skill orbits are lightweight canvas systems. Everything degrades to a
   readable static page if the CDN is unavailable or motion is paused. */
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const isMobile = () => matchMedia('(max-width: 900px)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const motionOn = () => !root.classList.contains('motion-off');
  const hasGSAP = () => !!(window.gsap && window.ScrollTrigger);

  /* ---------------- shared pointer (for parallax) ---------------- */
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  if (fine) addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  /* progress of an element through the viewport: 0 when its top hits the bottom, 1 when its bottom leaves the top */
  const box = (el) => (el.parentElement && el.parentElement.classList.contains('pin-spacer') ? el.parentElement : el);
  const throughView = (el) => { const r = box(el).getBoundingClientRect(); return clamp((innerHeight - r.top) / (r.height + innerHeight)); };

  /* ---------------- canvas plumbing ---------------- */
  // canvases are soft and glowy, so they don't need full retina resolution — capping the pixel
  // ratio is the single biggest saving (a 1.5× screen otherwise redraws 2.25× the pixels every frame)
  let lowFx = false;
  const fit = (c, cap = 1.25) => {
    const dpr = Math.min(devicePixelRatio || 1, lowFx ? 1 : cap);
    const w = c.clientWidth; const h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  };
  const sprite = (rgb) => {
    const s = document.createElement('canvas'); s.width = s.height = 64;
    const g = s.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.18, `rgba(${rgb},0.85)`); gr.addColorStop(0.45, `rgba(${rgb},0.22)`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return s;
  };
  const RGB = { accent: '58,216,255', violet: '139,123,255', mint: '94,230,200', blue: '79,140,255', white: '230,240,255' };
  const SPR = Object.fromEntries(Object.entries(RGB).map(([k, v]) => [k, sprite(v)]));

  const scenes = [];
  const addScene = (canvas, draw, always = false) => {
    const s = { canvas, draw, visible: always };
    if (!always) new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; if (s.visible && !motionOn()) draw(0, true); }, { rootMargin: '150px' }).observe(canvas);
    scenes.push(s); return s;
  };
  let rafId = 0;
  // adaptive quality: if frames stay slow (under ~40 fps) for a couple of seconds, switch to
  // low-power mode — fewer particles, 1× canvases and no always-running CSS decorations
  let emaDt = 16; let lastFrame = 0; let slowSince = 0;
  const enableLowFx = () => {
    if (lowFx) return;
    lowFx = true; root.classList.add('low-fx');
    P = P.filter((_, i) => i % 2 === 0);
  };
  const frame = (t) => {
    if (lastFrame) { const dt = t - lastFrame; if (dt < 250) emaDt += (dt - emaDt) * 0.05; }
    lastFrame = t;
    if (!lowFx && emaDt > 25) { if (!slowSince) slowSince = t; else if (t - slowSince > 2000) enableLowFx(); } else slowSince = 0;
    mouse.sx += (mouse.x - mouse.sx) * 0.06; mouse.sy += (mouse.y - mouse.sy) * 0.06;
    scenes.forEach((s) => { if (s.visible) s.draw(t, false); });
    rafId = requestAnimationFrame(frame);
  };
  const startLoop = () => { if (!rafId && motionOn()) { lastFrame = 0; rafId = requestAnimationFrame(frame); } };
  const stopLoop = () => { cancelAnimationFrame(rafId); rafId = 0; scenes.forEach((s) => s.draw(0, true)); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(rafId); rafId = 0; } else startLoop(); });

  /* ---------------- 1 · particles & bokeh (every chapter) ---------------- */
  const pc = $('.particles');
  const contact = $('#contact');
  let P = [];
  const seed = () => {
    const n = isMobile() ? 40 : 95;
    const pick = () => { const r = Math.random(); return r < 0.28 ? 'accent' : r < 0.5 ? 'violet' : r < 0.8 ? 'mint' : 'white'; };
    P = Array.from({ length: n }, () => ({
      x: Math.random(), y: Math.random(), z: 0.15 + Math.random() * 0.85, r: Math.random(), c: pick(),
      vx: (Math.random() - 0.5) * 0.00010, vy: -(0.00004 + Math.random() * 0.00014), ph: Math.random() * 6.28,
      ang: Math.random() * 6.28, rad: Math.pow(Math.random(), 0.6),
    }));
  };
  seed();
  addScene(pc, (t, still) => {
    const { ctx, w, h } = fit(pc, 1);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    const r = contact.getBoundingClientRect();
    const cv = clamp((innerHeight - r.top) / (innerHeight * 0.95));
    const conv = cv * cv * (3 - 2 * cv);
    const sy = scrollY; const minS = Math.min(w, h);
    for (const p of P) {
      if (!still) { p.x += p.vx; p.y += p.vy; if (p.y < -0.05) p.y += 1.1; if (p.x < -0.05) p.x += 1.1; if (p.x > 1.05) p.x -= 1.1; }
      let x = p.x * w - mouse.sx * 60 * p.z;
      let y = (((p.y * h - sy * 0.18 * p.z) % h) + h) % h - mouse.sy * 40 * p.z;
      if (conv > 0) {
        const a = p.ang + (still ? 0 : t * 0.00025 * (1 - p.rad));
        const rad = p.rad * minS * (0.42 - 0.3 * conv);
        x += (w / 2 + Math.cos(a) * rad - x) * conv;
        y += (h * 0.5 + Math.sin(a) * rad * 0.8 - y) * conv;
      }
      const bokeh = p.z > 0.9;
      const size = bokeh ? 18 + p.r * 30 : (1.4 + p.r * 2.6) * (0.5 + p.z);
      const tw = still ? 0.8 : 0.6 + 0.4 * Math.sin(t * 0.0016 + p.ph);
      ctx.globalAlpha = bokeh ? 0.09 + conv * 0.08 : (0.25 + 0.65 * p.z) * tw;
      ctx.drawImage(SPR[p.c], x - size, y - size, size * 2, size * 2);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }, true);

  /* ---------------- 2 · 3D particle morph: brain → globe → chip → "AI" (about) ----------------
     Thousands of glowing particles hold a rotating 3D shape. Scrolling through the chapter swirls
     them from one shape to the next; moving the mouse tilts it and dragging spins it. */
  const morphC = $('.stack');
  const about = $('#about');
  const PN = isMobile() ? 750 : 1600;
  const rnd = (() => { let s = 11; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  const sphereDir = () => { const u = rnd() * 2 - 1; const a = rnd() * Math.PI * 2; const r = Math.sqrt(1 - u * u); return [r * Math.cos(a), u, r * Math.sin(a)]; };

  // 1 · brain: two folded hemispheres, a cerebellum and a short brainstem
  const makeBrain = () => Array.from({ length: PN }, (_, i) => {
    const f = i / PN;
    if (f < 0.1) { // cerebellum
      const [x, y, z] = sphereDir(); const r = 0.95 + 0.06 * Math.sin(y * 30);
      return [-0.62 + x * 0.34 * r, -0.5 + y * 0.2 * r, z * 0.5 * r];
    }
    if (f < 0.13) { const t = rnd(); return [-0.25 + gauss() * 0.05, -0.55 - t * 0.45, gauss() * 0.06]; } // brainstem
    const [x, y, z] = sphereDir();
    const th = Math.atan2(z, x); const ph = Math.acos(y);
    const fold = 1 + 0.07 * Math.sin(th * 9 + Math.sin(ph * 7) * 2) * Math.sin(ph * 6) + 0.03 * Math.sin(ph * 17 + th * 3);
    let X = x * 1.12 * fold; let Y = y * 0.78 * fold; let Z = z * 0.86 * fold;
    Z += Z >= 0 ? 0.07 : -0.07; // gap between the hemispheres
    if (Y < -0.32) Y = -0.32 + (Y + 0.32) * 0.45; // flatter underside
    return [X, Y + 0.12, Z];
  });
  // 2 · globe: latitude/longitude lines plus a scatter on the surface
  const makeGlobe = () => Array.from({ length: PN }, (_, i) => {
    const f = i / PN;
    if (f < 0.3) { const lat = (Math.floor(rnd() * 9) - 4) * (Math.PI / 10); const a = rnd() * Math.PI * 2; return [Math.cos(lat) * Math.cos(a), Math.sin(lat), Math.cos(lat) * Math.sin(a)]; }
    if (f < 0.55) { const lon = Math.floor(rnd() * 12) * (Math.PI / 12); const a = rnd() * Math.PI * 2; return [Math.cos(a) * Math.cos(lon), Math.sin(a), Math.cos(a) * Math.sin(lon)]; }
    const d = sphereDir(); const r = 1 + gauss() * 0.015; return [d[0] * r, d[1] * r, d[2] * r];
  });
  // 3 · chip: a body plate, a raised die with a grid, pins on all four sides, and traces
  const makeChip = () => Array.from({ length: PN }, (_, i) => {
    const f = i / PN; const e = () => (rnd() < 0.5 ? -1 : 1);
    if (f < 0.3) { const g = Math.floor(rnd() * 7) / 6 * 0.9 - 0.45; const t = rnd() * 0.9 - 0.45; return rnd() < 0.5 ? [g, 0.14, t] : [t, 0.14, g]; } // die grid
    if (f < 0.5) { const t = rnd() * 1.5 - 0.75; return rnd() < 0.5 ? [t, 0, 0.75 * e()] : [0.75 * e(), 0, t]; } // body outline
    if (f < 0.8) { // pins
      const k = Math.floor(rnd() * 10); const p = -0.63 + k * 0.14; const out = 0.78 + rnd() * 0.24; const s = e();
      return rnd() < 0.5 ? [p, 0, s * out] : [s * out, 0, p];
    }
    const t = rnd() * 0.3; const k = Math.floor(rnd() * 8); const ang = k * Math.PI / 4; return [Math.cos(ang) * (0.47 + t), 0.07, Math.sin(ang) * (0.47 + t)]; // traces from die to pins
  });
  // 4 · the letters "AI", sampled from text
  const makeText = () => {
    const c = document.createElement('canvas'); c.width = 420; c.height = 240;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 230px "Barlow Condensed", Impact, sans-serif'; g.fillText('AI', 210, 128);
    const d = g.getImageData(0, 0, 420, 240).data; const pts = [];
    for (let y = 0; y < 240; y += 2) for (let x = 0; x < 420; x += 2) if (d[(y * 420 + x) * 4 + 3] > 128) pts.push([x, y]);
    return Array.from({ length: PN }, () => {
      const [x, y] = pts[Math.floor(rnd() * pts.length)] || [210, 120];
      return [(x - 210) / 140, -(y - 120) / 140, gauss() * 0.08];
    });
  };
  let SHAPES = [makeBrain(), makeGlobe(), makeChip(), makeText()];
  if (document.fonts) document.fonts.ready.then(() => { SHAPES[3] = makeText(); });
  const CAPTIONS = ['01 · The brain — models that learn', '02 · The world — systems at scale', '03 · The chip — engineered to run', '04 · Artificial intelligence'];
  const COLS = Array.from({ length: PN }, () => { const r = rnd(); return r < 0.42 ? 'accent' : r < 0.7 ? 'violet' : r < 0.9 ? 'mint' : 'white'; });
  const SEED = Array.from({ length: PN }, () => [gauss(), gauss(), gauss()]);
  const DOT = Object.fromEntries(Object.entries(RGB).map(([k, v]) => [k, (() => {
    const s = document.createElement('canvas'); s.width = s.height = 16; const g = s.getContext('2d');
    const gr = g.createRadialGradient(8, 8, 0, 8, 8, 8); gr.addColorStop(0, `rgba(${v},1)`); gr.addColorStop(0.35, `rgba(${v},0.7)`); gr.addColorStop(1, `rgba(${v},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 16, 16); return s;
  })()]));

  // drag to spin
  let yaw = 0.6; let yawVel = 0; let dragX = null;
  morphC.style.pointerEvents = 'auto'; morphC.style.cursor = 'grab'; morphC.style.touchAction = 'pan-y';
  morphC.addEventListener('pointerdown', (e) => { dragX = e.clientX; morphC.style.cursor = 'grabbing'; morphC.setPointerCapture(e.pointerId); });
  morphC.addEventListener('pointermove', (e) => { if (dragX === null) return; yawVel = (e.clientX - dragX) * 0.004; yaw += yawVel; dragX = e.clientX; });
  const endDrag = () => { dragX = null; morphC.style.cursor = 'grab'; };
  morphC.addEventListener('pointerup', endDrag); morphC.addEventListener('pointercancel', endDrag);

  let lastT = 0;
  addScene(morphC, (t, still) => {
    const { ctx, w, h } = fit(morphC);
    ctx.clearRect(0, 0, w, h);
    const prog = throughView(about);
    const dt = lastT ? Math.min(50, t - lastT) : 16; lastT = t;
    if (!still) { yaw += (dragX === null ? 0.00022 * dt : 0) + yawVel; yawVel *= 0.94; }

    // which two shapes we are between, from the scroll position
    const stops = [0.36, 0.45, 0.54, 0.63];
    let si = 0; let mt = 0;
    if (!still) {
      if (prog >= stops[3]) { si = 3; mt = 0; }
      else for (let i = 0; i < 3; i++) {
        const a = stops[i]; const b = stops[i + 1];
        if (prog < a) { si = i; mt = 0; break; }
        if (prog < b) { const m = clamp((prog - a) / (b - a)); si = i; mt = clamp((m - 0.25) / 0.5); break; }
      }
    }
    const ease = mt * mt * (3 - 2 * mt);
    const A = SHAPES[si]; const B = SHAPES[Math.min(3, si + 1)];
    const swirl = Math.sin(Math.PI * ease) * 0.55;

    const R = Math.min(w, h) * (isMobile() ? 0.36 : 0.33);
    const cx = w / 2; const cy = h * 0.47;
    const chipW = si === 2 ? 1 - ease : si === 1 ? ease : 0;
    const pitch = 0.22 + 0.72 * chipW + mouse.sy * 0.5;
    const yy = yaw + mouse.sx * 0.9;
    // the "AI" letters face the viewer: ease the rotation out as they form
    const faceFront = si === 3 ? 1 : si === 2 ? ease : 0;
    const cyaw = Math.cos(yy * (1 - faceFront)); const syaw = Math.sin(yy * (1 - faceFront));
    const cp = Math.cos(pitch * (1 - faceFront)); const sp = Math.sin(pitch * (1 - faceFront));
    const F = 3.2;
    const fade = clamp(prog * 2.6);
    ctx.globalCompositeOperation = 'lighter';
    const stepN = lowFx ? 2 : 1;
    for (let i = 0; i < PN; i += stepN) {
      const a = A[i]; const b = B[i]; const sd = SEED[i];
      let x = a[0] + (b[0] - a[0]) * ease + sd[0] * swirl;
      let y = a[1] + (b[1] - a[1]) * ease + sd[1] * swirl;
      let z = a[2] + (b[2] - a[2]) * ease + sd[2] * swirl;
      if (!still) { x += Math.sin(t * 0.0011 + i) * 0.006; y += Math.cos(t * 0.0013 + i * 1.7) * 0.006; }
      const x1 = x * cyaw - z * syaw; const z1 = x * syaw + z * cyaw;
      const y2 = y * cp - z1 * sp; const z2 = y * sp + z1 * cp;
      const persp = F / (F + z2);
      const sx = cx + x1 * R * persp; const sy = cy - y2 * R * persp;
      const depth = clamp((1 - z2) / 2);
      const size = (1.6 + 2.2 * depth) * persp * (isMobile() ? 0.9 : 1);
      ctx.globalAlpha = fade * (0.25 + 0.75 * depth);
      ctx.drawImage(DOT[COLS[i]], sx - size, sy - size, size * 2, size * 2);
    }
    // neurons firing: a few bright sparks on random particles
    if (!still) {
      for (let k = 0; k < 6; k++) {
        const i = Math.floor(((t * 0.0007 + k * 0.37) % 1) * PN);
        const a = A[i]; const b = B[i];
        const x = a[0] + (b[0] - a[0]) * ease; const y = a[1] + (b[1] - a[1]) * ease; const z = a[2] + (b[2] - a[2]) * ease;
        const x1 = x * cyaw - z * syaw; const z1 = x * syaw + z * cyaw; const y2 = y * cp - z1 * sp; const z2 = y * sp + z1 * cp;
        const persp = F / (F + z2);
        const s = 14 + 10 * Math.sin(t * 0.01 + k);
        ctx.globalAlpha = fade * 0.9;
        ctx.drawImage(SPR.white, cx + x1 * R * persp - s, cy - y2 * R * persp - s, s * 2, s * 2);
      }
    }
    ctx.globalCompositeOperation = 'source-over';

    // caption for the current shape
    const cap = CAPTIONS[ease > 0.5 ? Math.min(3, si + 1) : si];
    ctx.globalAlpha = fade * (0.35 + 0.65 * Math.abs(ease - 0.5) * 2);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '3px';
    ctx.font = `600 ${isMobile() ? 9 : 11}px Manrope, sans-serif`; ctx.fillStyle = `rgba(${RGB.accent},0.9)`;
    ctx.fillText(cap.toUpperCase(), cx, h - (isMobile() ? 14 : 28));
    if (!isMobile() && !still) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = '600 9px Manrope, sans-serif';
      ctx.fillText('DRAG TO SPIN · SCROLL TO MORPH', cx, h - (isMobile() ? 2 : 10));
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'start';
  });

  /* ---------------- 3 · skills: four orbits, one group in focus at a time ---------------- */
  const netC = $('.network');
  const skills = $('#skills');
  const escH = (v) => v.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const GROUPS = [
    { name: 'Backend', full: 'Backend & APIs', c: 'violet', rgb: RGB.violet,
      skills: ['Python', 'JavaScript', 'Node.js', 'Express.js', 'FastAPI', 'Flask', 'Django', 'REST', 'Microservices'] },
    { name: 'Data & AI', full: 'Data & intelligence', c: 'mint', rgb: RGB.mint,
      skills: ['MySQL', 'PostgreSQL', 'SQLite', 'Pandas', 'NumPy', 'Scikit-learn', 'TensorFlow', 'Keras', 'OpenCV'] },
    { name: 'Production', full: 'Production & integration', c: 'accent', rgb: RGB.accent,
      skills: ['AWS', 'Docker', 'Nginx', 'Linux', 'Git', 'JWT', 'RBAC', 'OAuth 2.0', 'Socket.IO'],
      list: ['AWS EC2 / S3 / CloudWatch', 'Docker', 'Nginx', 'Linux', 'Git', 'JWT', 'RBAC', 'OAuth 2.0', 'Socket.IO'] },
    { name: 'Quality', full: 'Testing & quality', c: 'blue', rgb: RGB.blue,
      skills: ['PyTest', 'Postman', 'OpenAPI', 'API testing', 'Debugging', 'Prod support'],
      list: ['PyTest', 'Postman', 'Swagger / OpenAPI', 'API testing', 'Debugging', 'Production support'] },
  ];
  const HUBS = [[0.25, 0.22], [0.76, 0.33], [0.27, 0.72], [0.74, 0.82]]; // a loose diamond, as fractions of the canvas
  const LINKS = [[0, 1], [1, 3], [3, 2], [2, 0], [0, 3]];
  const focusAmt = GROUPS.map((_, i) => (i === 0 ? 1 : 0));
  let autoG = 0; let hoverG = null; let pinnedG = null; let lastSwitch = 0; let shownG = -1;
  const legendBtns = $$('.orbit-legend button');
  const orbitNow = $('.orbit-now');
  const activeGroup = () => (pinnedG ?? hoverG ?? autoG);
  const syncLegend = (g) => {
    if (g === shownG) return; shownG = g;
    legendBtns.forEach((b, i) => b.classList.toggle('is-active', i === g));
    const G = GROUPS[g];
    orbitNow.innerHTML = `<b>${escH(G.full)}</b> — ${(G.list || G.skills).map(escH).join(' · ')}`;
  };
  syncLegend(0);

  const netScene = addScene(netC, (t, still) => {
    const { ctx, w, h } = fit(netC);
    ctx.clearRect(0, 0, w, h);
    const prog = throughView(skills);
    const fade = clamp(prog * 2.4);
    // the focus moves on by itself every few seconds unless a group is hovered or pinned
    if (!still) {
      if (!lastSwitch) lastSwitch = t;
      if (hoverG === null && pinnedG === null && t - lastSwitch > 3600) { autoG = (autoG + 1) % GROUPS.length; lastSwitch = t; }
    }
    const g = activeGroup(); syncLegend(g);
    focusAmt.forEach((f, i) => { const target = i === g ? 1 : 0; focusAmt[i] = still ? target : f + (target - f) * 0.08; });
    const time = still ? 0 : t;
    const R = Math.max(30, Math.min(w * 0.125, h * 0.14, 112));
    const showLabels = w >= 440;
    const hubs = HUBS.map(([fx, fy], i) => ({
      x: fx * w - mouse.sx * 30 * (0.6 + i * 0.12) + Math.cos(time * 0.0005 + i) * 6,
      y: fy * h + (0.5 - prog) * h * 0.12 * (i % 2 ? 1 : -1) - mouse.sy * 24 + Math.sin(time * 0.0006 + i * 2) * 6,
    }));

    ctx.globalAlpha = fade;
    ctx.lineWidth = 1;
    // dotted links between the four hubs
    ctx.setLineDash([2, 7]); ctx.strokeStyle = 'rgba(94,230,200,0.22)';
    LINKS.forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(hubs[a].x, hubs[a].y); ctx.lineTo(hubs[b].x, hubs[b].y); ctx.stroke(); });
    ctx.setLineDash([]);
    // orbits, satellites and spokes
    GROUPS.forEach((G, gi) => {
      const hub = hubs[gi]; const f = focusAmt[gi]; const n = G.skills.length;
      const r = R * (1 + 0.12 * f);
      ctx.strokeStyle = `rgba(${G.rgb},${0.2 + 0.32 * f})`;
      ctx.setLineDash(f > 0.5 ? [] : [3, 6]);
      ctx.beginPath(); ctx.arc(hub.x, hub.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      const spin = time * 0.00012 * (gi % 2 ? -1 : 1);
      G.sat = G.skills.map((_, k) => { const a = spin + (k / n) * Math.PI * 2 - Math.PI / 2; return { a, x: hub.x + Math.cos(a) * r, y: hub.y + Math.sin(a) * r }; });
      if (f > 0.02) {
        ctx.strokeStyle = `rgba(${G.rgb},${0.2 * f})`;
        G.sat.forEach((p) => { ctx.beginPath(); ctx.moveTo(hub.x, hub.y); ctx.lineTo(p.x, p.y); ctx.stroke(); });
      }
    });
    // glow pass: signals between hubs, hub cores, satellites
    ctx.globalCompositeOperation = 'lighter';
    if (!still) LINKS.forEach(([a, b], k) => {
      const q = (time * 0.00028 + k * 0.23) % 1;
      const x = hubs[a].x + (hubs[b].x - hubs[a].x) * q; const y = hubs[a].y + (hubs[b].y - hubs[a].y) * q;
      ctx.globalAlpha = fade * 0.9; ctx.drawImage(SPR.violet, x - 5, y - 5, 10, 10);
    });
    GROUPS.forEach((G, gi) => {
      const hub = hubs[gi]; const f = focusAmt[gi];
      const hs = 24 + 26 * f + (still ? 0 : Math.sin(time * 0.003 + gi) * 2 * f);
      ctx.globalAlpha = fade * (0.5 + 0.5 * f); ctx.drawImage(SPR[G.c], hub.x - hs, hub.y - hs, hs * 2, hs * 2);
      G.sat.forEach((p) => { const ss = 5 + 8 * f; ctx.globalAlpha = fade * (0.45 + 0.55 * f); ctx.drawImage(SPR[G.c], p.x - ss, p.y - ss, ss * 2, ss * 2); });
    });
    ctx.globalCompositeOperation = 'source-over';
    // group names under each hub core
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
    GROUPS.forEach((G, gi) => {
      const hub = hubs[gi]; const f = focusAmt[gi];
      ctx.globalAlpha = fade * (0.45 + 0.55 * f);
      ctx.font = `700 ${Math.round(13 + 5 * f)}px "Barlow Condensed", sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(G.name.toUpperCase(), hub.x, hub.y + R * 0.42);
    });
    // skill names around the focused orbit only, so labels never pile up
    if (showLabels) {
      ctx.font = `600 ${w < 620 ? 9 : 10}px Manrope, sans-serif`;
      GROUPS.forEach((G, gi) => {
        // labels only appear once a group is mostly in focus, so the outgoing and incoming groups never overlap
        const la = clamp((focusAmt[gi] - 0.6) / 0.4);
        if (la <= 0) return;
        ctx.globalAlpha = fade * la; ctx.fillStyle = 'rgba(255,255,255,0.92)';
        G.sat.forEach((p, k) => {
          const c = Math.cos(p.a); const sn = Math.sin(p.a);
          const label = G.skills[k].toUpperCase(); const tw = ctx.measureText(label).width;
          let x = p.x + c * 15; let y = p.y + sn * 15;
          let align = c > 0.35 ? 'left' : c < -0.35 ? 'right' : 'center';
          if (align === 'center') y += sn > 0 ? 7 : -7;
          if (align === 'left' && x + tw > w - 4) { align = 'right'; x = p.x - 15; }
          if (align === 'right' && x - tw < 4) { align = 'left'; x = p.x + 15; }
          if (align === 'center') x = clamp(x, tw / 2 + 4, w - tw / 2 - 4);
          ctx.textAlign = align; ctx.fillText(label, x, y);
        });
      });
    }
    ctx.globalAlpha = 1; ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
  });

  // legend: hover or focus a group to bring it forward, click to keep it there
  const redrawNet = () => { if (!motionOn()) netScene.draw(0, true); syncLegend(activeGroup()); };
  legendBtns.forEach((b, i) => {
    b.setAttribute('aria-pressed', 'false');
    const on = () => { hoverG = i; redrawNet(); };
    const off = () => { hoverG = null; redrawNet(); };
    b.addEventListener('mouseenter', on); b.addEventListener('focus', on);
    b.addEventListener('mouseleave', off); b.addEventListener('blur', off);
    b.addEventListener('click', () => {
      pinnedG = pinnedG === i ? null : i;
      legendBtns.forEach((x, k) => x.setAttribute('aria-pressed', String(pinnedG === k)));
      redrawNet();
    });
  });

  addEventListener('resize', () => { seed(); if (!motionOn()) scenes.forEach((s) => s.draw(0, true)); });

  /* ---------------- hero headline: glitch, then resolve ---------------- */
  const GLYPHS = '!<>-_\\/[]{}=+*^?#01ABCDEFGHKMNRSTXZ';
  const resolve = (el, delay) => {
    const text = el.dataset.text;
    if (!motionOn()) { el.textContent = text; return; }
    el.classList.add('is-glitching');
    const start = performance.now() + delay; const dur = 1100;
    const step = (now) => {
      const p = clamp((now - start) / dur);
      el.textContent = [...text].map((ch, i) => (ch === ' ' || p * text.length > i + Math.random() * 2) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]).join('');
      if (p < 1) requestAnimationFrame(step); else { el.textContent = text; setTimeout(() => el.classList.remove('is-glitching'), 250); }
    };
    requestAnimationFrame(step);
  };
  $$('.glitch').forEach((el, i) => resolve(el, 250 + i * 350));

  /* keep the full name and title on screen: shrink the headline if a line is wider than the viewport */
  const heroTitle = $('.hero__title');
  const fitHero = () => {
    heroTitle.style.fontSize = '';
    const maxW = document.documentElement.clientWidth * 0.94;
    const widest = Math.max(...$$('.hero__line .glitch', heroTitle).map((g) => {
      const saved = g.textContent; g.textContent = g.dataset.text; const w = g.getBoundingClientRect().width / (gsapScale(g) || 1); g.textContent = saved; return w;
    }));
    if (widest > maxW) heroTitle.style.fontSize = `${parseFloat(getComputedStyle(heroTitle).fontSize) * (maxW / widest)}px`;
  };
  const gsapScale = (el) => { const m = getComputedStyle(el).transform; if (!m || m === 'none') return 1; const v = m.match(/matrix\(([^,]+)/); return v ? parseFloat(v[1]) : 1; };
  fitHero();
  if (document.fonts) document.fonts.ready.then(fitHero);
  addEventListener('resize', fitHero);

  /* ---------------- chapter nav: dots, label, progress ring, wipe ---------------- */
  const chapters = $$('main .ch');
  const dotList = $('.dots__list'); const dotsEl = $('.dots'); const dotLabel = $('.dots__label');
  chapters.forEach((sec) => {
    const li = document.createElement('li'); const a = document.createElement('a');
    a.href = `#${sec.id}`; a.setAttribute('aria-label', `Go to ${sec.dataset.label}`);
    li.appendChild(a); dotList.appendChild(li);
  });
  const dots = $$('a', dotList);
  let current = -1; let wiping = false;
  const wipe = () => {
    if (!hasGSAP() || !motionOn() || wiping) return;
    wiping = true;
    gsap.fromTo('.wipe span', { x: 0, xPercent: -100, skewX: -18 }, { x: 0, xPercent: 240, duration: 1.05, ease: 'power3.inOut', onComplete: () => { wiping = false; } });
  };
  const setChapter = (i) => {
    if (i === current) return;
    const first = current === -1; current = i;
    dots.forEach((d, k) => { d.classList.toggle('is-active', k === i); if (k === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
    dotLabel.textContent = chapters[i].dataset.label;
    // the wipe carries a title card for the chapter it reveals
    $('.wipe__num').textContent = String(i).padStart(2, '0');
    $('.wipe__title').textContent = chapters[i].dataset.label;
    if (!first && scrollY > 10) wipe();
  };
  const updateNav = () => {
    const mid = innerHeight * 0.5; let idx = 0;
    chapters.forEach((s, i) => { if (box(s).getBoundingClientRect().top <= mid) idx = i; });
    const r = box(chapters[idx]).getBoundingClientRect();
    dotsEl.style.setProperty('--p', clamp((mid - r.top) / r.height).toFixed(3));
    setChapter(idx);
  };
  addEventListener('scroll', updateNav, { passive: true });
  addEventListener('resize', updateNav);
  updateNav();

  /* ---------------- menu ---------------- */
  const burger = $('.burger'); const menu = $('#menu');
  let lenis = null;
  const setMenu = (open) => {
    burger.setAttribute('aria-expanded', String(open));
    $('.sr-only', burger).textContent = open ? 'Close menu' : 'Open menu';
    if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('is-open')); if (lenis) lenis.stop(); setTimeout(() => $('a', menu).focus(), 60); }
    else { menu.classList.remove('is-open'); if (lenis) lenis.start(); setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 800); }
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); } });

  /* ---------------- in-page links (smooth with Lenis) ---------------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    e.preventDefault();
    if (!menu.hidden) setMenu(false);
    if (lenis) lenis.scrollTo(target, { duration: 1.6 }); else target.scrollIntoView({ behavior: motionOn() ? 'smooth' : 'auto' });
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    history.replaceState(null, '', `#${target.id}`);
  });

  /* ---------------- overlays (skills + case study) ---------------- */
  const openDlg = (dlg, opener) => {
    dlg._opener = opener || null;
    if (lenis) lenis.stop();
    dlg.showModal();
    $('.overlay__close', dlg).focus();
  };
  $$('.overlay').forEach((dlg) => {
    $('.overlay__close', dlg).addEventListener('click', () => dlg.close());
    dlg.addEventListener('close', () => { if (lenis) lenis.start(); if (dlg._opener) dlg._opener.focus({ preventScroll: true }); });
  });
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => openDlg(document.getElementById(b.dataset.open), b)));
  const caseDlg = $('#case-dlg');
  $$('[data-case]').forEach((b) => b.addEventListener('click', () => {
    const holder = b.closest('[data-img]');
    const head = $('h2, h3', holder);
    const lines = $$('.ln', head);
    const title = lines.length ? lines.map((l) => l.textContent.trim()).join(' ') : head.textContent.trim();
    const img = $('.case__img img', caseDlg);
    img.src = holder.dataset.img; img.alt = `${title} — project image`;
    $('.case__meta', caseDlg).textContent = holder.dataset.meta;
    $('#case-title').textContent = title;
    $('.case__body', caseDlg).textContent = $('.body', holder).textContent;
    $('.case__stack', caseDlg).textContent = holder.dataset.stack;
    openDlg(caseDlg, b);
  }));

  /* ---------------- copy + toast + year ---------------- */
  const toast = $('.toast');
  const showToast = (m) => { toast.textContent = m; toast.classList.add('is-on'); clearTimeout(showToast.t); showToast.t = setTimeout(() => toast.classList.remove('is-on'), 2000); };
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copy); showToast('Email copied'); } catch (e) { showToast('Copy failed — select the address instead'); }
  }));
  $$('.year').forEach((y) => { y.textContent = new Date().getFullYear(); });

  /* ---------------- the scroll story (GSAP + ScrollTrigger + Lenis) ---------------- */
  let mm = null;
  const lenisRaf = (time) => { if (lenis) lenis.raf(time * 1000); };

  // pin a chapter only if all of its content fits in the window, so nothing is ever cut off
  const fits = (sec) => sec.scrollHeight <= innerHeight + 4;

  const buildSection = (sec, desktop) => {
    const lines = $$('.ln > span', sec); const fades = $$('.fade', sec); const kicker = $('.kicker', sec);
    const isHero = sec.classList.contains('ch--hero');
    const isWork = sec.classList.contains('ch--work');

    if (isHero) {
      gsap.from('.hero__object', { scale: 0.7, opacity: 0, duration: 2, ease: 'power3.out' });
      gsap.from('.hero__spot', { opacity: 0, duration: 2.4, ease: 'power2.out' });
      gsap.from($$('.fade', sec), { y: 20, opacity: 0, duration: 1.2, stagger: 0.12, delay: 1.1, ease: 'power3.out' });
      gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: desktop ? '+=75%' : 'bottom top', scrub: true, pin: desktop } })
        .to('.hero__object', { scale: 1.7, yPercent: -12, opacity: 0, ease: 'none' }, 0)
        .to('.hero__line:first-child .glitch', { xPercent: -14, scale: 1.15, opacity: 0, ease: 'none' }, 0)
        .to('.hero__line--accent .glitch', { xPercent: 14, scale: 1.15, opacity: 0, ease: 'none' }, 0)
        .to(['.hero__sub', '.hero__status', '.scroll-cue'], { y: -50, opacity: 0, ease: 'none' }, 0)
        .to('.hero__spot', { opacity: 0, scale: 1.3, ease: 'none' }, 0);
      return;
    }

    // headline: line by line, slide up + blur to sharp; then body fades in
    gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top 72%', toggleActions: 'play none none reverse' } })
      .from(kicker, { x: -24, opacity: 0, duration: 0.8, ease: 'power3.out' }, 0)
      .from(lines, { yPercent: 115, opacity: 0, filter: 'blur(6px)', duration: 1.15, ease: 'power4.out', stagger: 0.13 }, 0.05)
      .from(fades, { y: 26, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 0.45);

    if (isWork) {
      const main = $('.stage3d__main', sec); const back = $('.stage3d__back', sec); const bokeh = $$('.bokeh', sec);
      // fly in from depth (out of focus) …
      gsap.fromTo(main, { rotateY: -34, rotateX: 14, z: -320, opacity: 0.15 },
        { rotateY: -12, rotateX: 5, z: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: sec, start: 'top bottom', end: desktop ? 'top top' : 'center center', scrub: 0.8 } });
      gsap.fromTo(back, { xPercent: -30, yPercent: 20 }, { xPercent: 8, yPercent: -6, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo(bokeh, { y: 160 }, { y: -200, ease: 'none', stagger: 0.15, scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
      // the image is unveiled by a sliding mask while the picture inside settles from a zoom
      gsap.fromTo(main, { clipPath: 'inset(0% 100% 0% 0% round 14px)' }, { clipPath: 'inset(0% 0% 0% 0% round 14px)', ease: 'power2.inOut', scrollTrigger: { trigger: sec, start: 'top 85%', end: desktop ? 'top 20%' : 'top 30%', scrub: 0.8 } });
      gsap.fromTo($('.stage3d__img', sec), { scale: 1.4 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: desktop ? 'top top' : 'center center', scrub: true } });
      if (desktop && fits(sec)) {
        // … hold while pinned, then drift away and defocus as the next chapter arrives
        gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: '+=65%', scrub: 0.8, pin: true } })
          .to(main, { rotateY: 6, rotateX: -2, ease: 'none', duration: 0.6 })
          .to(main, { z: -260, rotateY: 22, opacity: 0.2, ease: 'power1.in', duration: 0.4 })
          .to($('.ch__text', sec), { y: -60, opacity: 0, ease: 'power1.in', duration: 0.4 }, '<');
      }
      return;
    }

    if (desktop && fits(sec) && (sec.id === 'about' || sec.id === 'skills')) {
      gsap.timeline({ scrollTrigger: { trigger: sec, start: 'top top', end: '+=60%', scrub: 0.8, pin: true } })
        .to({}, { duration: 0.65 })
        .to($('.ch__text', sec), { y: -60, opacity: 0, ease: 'power1.in', duration: 0.35 });
    }
    if (sec.id === 'more') {
      // "Also shipped": each image rises out of a mask, one after another
      gsap.fromTo($$('.more__media img', sec), { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.3 },
        { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1.3, ease: 'power3.out', stagger: 0.18, scrollTrigger: { trigger: $('.more', sec), start: 'top 82%', toggleActions: 'play none none reverse' } });
    }
    if (sec.id === 'contact') {
      gsap.fromTo('.contact__glow', { scale: 0.4, opacity: 0 }, { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'center center', scrub: true } });
    }
  };

  const buildStory = () => {
    if (!hasGSAP()) { root.classList.add('no-gsap'); return; }
    gsap.registerPlugin(ScrollTrigger);
    if (!motionOn()) { ScrollTrigger.refresh(); return; }
    if (window.Lenis) {
      lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true });
      root.classList.add('lenis');
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(lenisRaf); gsap.ticker.lagSmoothing(0);
    }
    mm = gsap.matchMedia();
    mm.add({ desktop: '(min-width: 901px)', mobile: '(max-width: 900px)' }, (c) => {
      chapters.forEach((sec) => buildSection(sec, c.conditions.desktop));
    });
    // refresh once images/fonts have settled
    addEventListener('load', () => ScrollTrigger.refresh());
    if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
  };

  const teardownStory = () => {
    if (mm) { mm.revert(); mm = null; }
    if (lenis) { gsap.ticker.remove(lenisRaf); lenis.destroy(); lenis = null; root.classList.remove('lenis'); }
    if (hasGSAP()) { gsap.set('.wipe span', { clearProps: 'all' }); ScrollTrigger.refresh(); }
  };

  /* ---------------- motion toggle (header menu + corner chip) ---------------- */
  const toggles = $$('.motion-toggle');
  const syncToggles = () => toggles.forEach((b) => { b.setAttribute('aria-pressed', String(motionOn())); $('b', b).textContent = motionOn() ? 'On' : 'Off'; });
  toggles.forEach((b) => b.addEventListener('click', () => {
    root.classList.toggle('motion-off');
    try { localStorage.setItem('motion', motionOn() ? 'on' : 'off'); } catch (e) { /* storage blocked */ }
    syncToggles();
    if (hasGSAP()) { teardownStory(); buildStory(); }
    if (motionOn()) startLoop(); else stopLoop();
    updateNav();
  }));
  syncToggles();

  /* ---------------- project images: tilt toward the mouse with a moving glare; click opens the case study ---------------- */
  $$('.ch--work .stage3d').forEach((st) => {
    st.addEventListener('click', () => { const b = $('[data-case]', st.closest('.ch')); if (b) b.click(); });
    if (!fine) return;
    st.addEventListener('pointermove', (e) => {
      if (!motionOn()) return;
      const r = st.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5; const py = (e.clientY - r.top) / r.height - 0.5;
      st.style.setProperty('--ty', `${(px * 12).toFixed(2)}deg`); st.style.setProperty('--tx', `${(-py * 9).toFixed(2)}deg`);
      st.style.setProperty('--gx', `${((px + 0.5) * 100).toFixed(1)}%`); st.style.setProperty('--gy', `${((py + 0.5) * 100).toFixed(1)}%`);
      st.classList.add('is-hover');
    });
    st.addEventListener('pointerleave', () => { st.style.setProperty('--tx', '0deg'); st.style.setProperty('--ty', '0deg'); st.classList.remove('is-hover'); });
  });

  /* ---------------- go ---------------- */
  const go = () => {
    buildStory();
    if (motionOn()) startLoop(); else stopLoop();
    updateNav();
  };
  // CDN scripts are deferred like this file, so they are ready unless they failed to load
  go();
})();
