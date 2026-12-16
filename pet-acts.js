/* Pet interactions: one script per row of the Figma spec (PET_SPEC, board 200:5450),
   gesture routing into those scripts, and the review panel that can fire each one. */

const STOP = Symbol('stop');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const isNight = () => document.body.classList.contains('dark');
const inkCol = () => isNight() ? '#e4e4e7' : INK;
const SVGNS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const fadeOut = (el, ms = 400) => { if (!el.isConnected) return; el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: ms, fill: 'forwards' }).onfinish = () => el.remove(); };
const inkLayer = document.getElementById('inklayer'), inkTop = document.getElementById('inktop');
const AUTO = { on: true };

/* ---------- props: small stickers that live on the paper, sized in pet units ---------- */
const PROPS = {
  seed:   () => [twice('M4 1C6.2 3.2 6.6 5.8 4 8.4 1.4 5.8 1.8 3.2 4 1Z', '#8a5a3b', 1.2), 8, 9.4],
  pearl:  () => [twice('M5 1A4 4 0 1 1 4.99 1Z', '#fffdf5', 1.2) + '<path d="M3.2 3.6Q4 2.6 5.2 2.6" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round"/>', 10, 10],
  crumb:  () => [twice('M2 4 6 1.5 9.5 4.5 6.5 8.5 2.5 7.5Z', '#f2c27b', 1.1), 11, 10],
  bone:   () => [twice(BONE_D, '#fff7e6', 1.3), 20, 10],
  twig:   () => [twice('M1.5 9 19 3.5', 'none', 2.4).replace(/stroke="#27272a"/g, 'stroke="#8a5a3b"') + twice('M11 6.2 13.5 1.5', 'none', 1.6).replace(/stroke="#27272a"/g, 'stroke="#8a5a3b"') + twice('M14 1.5C15.5 .2 17.6.6 18 2 16.6 3 15 3 14 1.5Z', '#9ccc4f', 1), 20, 11],
  bug:    () => [`<path d="M2.5 4.5 1 3M2.5 6.5 1 7.5M5 4 4.4 2.4M5 7 4.4 8.6M7.4 4.4 8.6 3M7.4 6.6 8.6 7.8" stroke="${INK}" stroke-width=".9" stroke-linecap="round"/>` + twice('M2.5 5.5A3 2.6 0 1 1 8.5 5.5 3 2.6 0 1 1 2.5 5.5Z', '#4a3b33', 1) + `<circle cx="8.8" cy="5.5" r="1.4" fill="${INK}"/>`, 11, 11],
  pebble: () => [twice('M2 6C1.6 3 4 1.4 6.4 1.8 8.8 2.2 9.8 4.4 9 6.4 8.2 8.4 3 8.8 2 6Z', '#c4c4c8', 1.2), 11, 10],
  dirt:   () => [twice('M1.5 4.5 4.5 1.5 7.5 3.5 6 7Z', '#b08661', 1), 9, 8.5],
  peel:   () => [twice('M2 2.5C7 1 11 3 8 6S2 9.5 6.5 11.5 13 13 9 16.5', 'none', 2.6).replace(/stroke="#27272a" stroke-width="2.6"/, 'stroke="#ef5350" stroke-width="2.6"'), 14, 18],
  leafy:  () => [twice('M1 8C3 3 8 1 13 2 11 7 6 10 1 8Z', '#9ccc4f', 1.3) + `<path d="M2.5 7.5 9 4" stroke="${INK}" stroke-width="1" stroke-linecap="round"/>`, 14, 11],
  ball:   () => [twice('M8 1.5A6.5 6.5 0 1 1 7.99 1.5Z', '#e0f2fe', 1.4) + '<path d="M4.4 5.4Q5.4 3.8 7.2 3.4" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/>', 16, 16],
};
// a prop's center sits at page x/y; go() tweens any of x, y, r, s, o, with an optional arc
function makeProp(kind, x, y) {
  const [inner, w, h] = PROPS[kind]();
  const el = document.createElement('div');
  el.className = 'fx prop';
  el.innerHTML = sticker(inner, w, h);
  paper.appendChild(el);
  const st = { x, y, r: 0, s: 1, o: 1 }, Z = ZOOM;
  const draw = (ay = 0) => { el.style.transform = `translate(${st.x - w * Z / 2}px, ${st.y - ay - h * Z / 2}px) rotate(${st.r}deg) scale(${st.s})`; el.style.opacity = st.o; };
  draw();
  return {
    el, st,
    set(o) { Object.assign(st, o); draw(); },
    go(o, dur, fn = inOut, arc = 0) {
      return new Promise(res => {
        const a = { ...st }, t0 = performance.now();
        const f = now => {
          if (!el.isConnected) return res();
          const t = Math.min(1, (now - t0) / dur), e = fn(t);
          for (const k in o) st[k] = a[k] + (o[k] - a[k]) * e;
          draw(arc * Math.sin(Math.PI * t));
          t < 1 ? requestAnimationFrame(f) : res();
        };
        requestAnimationFrame(f);
      });
    },
    gone(ms = 300) { fadeOut(el, ms); },
  };
}

/* ---------- simulated Apple Pencil for the review panel ---------- */
const PEN_SVG = s => `<svg width="${100 * s}" height="${100 * s}" viewBox="0 0 100 100" style="overflow:visible"><g filter="url(#stickerShadow)">` +
  `<path d="M11 79 74 16Q80 10 86 16 92 22 84 26L21 89Z" fill="#fff" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>` +
  `<path d="M11 79 6 94 21 89Z" fill="#e4e4e7" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M8.6 86.4 6 94 13.6 91.4Z" fill="${INK}"/></g></svg>`;
function makePen() {
  const s = ZOOM * .5, el = document.createElement('div');
  el.className = 'pen';
  el.innerHTML = PEN_SVG(s);
  paper.appendChild(el);
  const pos = { x: 0, y: 0, lift: 1 };
  const draw = () => { const l = pos.lift * 5 * ZOOM; el.style.transform = `translate(${pos.x - 6 * s + l}px, ${pos.y - 94 * s - l}px)`; };
  const tweenTo = (x, y, lift, dur, tick) => new Promise(res => {
    const a = { ...pos }, t0 = performance.now();
    const f = now => {
      if (!el.isConnected) return res();
      const t = Math.min(1, (now - t0) / dur), e = inOut(t);
      pos.x = a.x + (x - a.x) * e; pos.y = a.y + (y - a.y) * e; pos.lift = a.lift + (lift - a.lift) * e;
      draw(); tick && tick(pos);
      t < 1 ? requestAnimationFrame(f) : res();
    };
    requestAnimationFrame(f);
  });
  return {
    pos, el,
    show(x, y) { pos.x = x; pos.y = y; pos.lift = 1; draw(); el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); },
    place(x, y) { pos.x = x; pos.y = y; draw(); },
    to(x, y, dur = 500, tick) { return tweenTo(x, y, 1, dur, tick); },
    down(dur = 120) { return tweenTo(pos.x, pos.y, 0, dur); },
    up(dur = 160) { return tweenTo(pos.x, pos.y, 1, dur); },
    // draws d (pet units, origin `at` page px) while the tip follows the stroke
    trace(d, at, dur, { w = 2, col = inkCol(), life = 3500, tick, under } = {}) {
      const g = svgEl('g', { transform: `translate(${at.x} ${at.y}) scale(${ZOOM})` });
      const p = svgEl('path', { d, fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      g.appendChild(p); (under ? inkLayer : inkTop).appendChild(g);
      const L = p.getTotalLength();
      p.style.strokeDasharray = L; p.style.strokeDashoffset = L;
      const p0 = p.getPointAtLength(0);
      return tweenTo(at.x + p0.x * ZOOM, at.y + p0.y * ZOOM, 0, 220).then(() => new Promise(res => {
        const t0 = performance.now();
        const f = now => {
          if (!el.isConnected) { p.style.strokeDashoffset = 0; return res(g); }
          const t = Math.min(1, (now - t0) / dur), q = p.getPointAtLength(L * t);
          p.style.strokeDashoffset = L * (1 - t);
          pos.x = at.x + q.x * ZOOM; pos.y = at.y + q.y * ZOOM; draw(); tick && tick(pos, t);
          t < 1 ? requestAnimationFrame(f) : res(g);
        };
        requestAnimationFrame(f);
      })).then(g => { if (life) setTimeout(() => fadeOut(g, 600), life); return g; });
    },
    hide() { fadeOut(el, 200); },
  };
}

// loopy handwriting from x0 along +x, in pet units
function cursive(x0, y0, len, h = 3.2) {
  let d = '';
  const a = 1.25, n = Math.ceil(len / a / .3);
  for (let i = 0; i <= n; i++) {
    const t = i * .3, b = h * (.75 + .35 * Math.sin(t * .37 + 1));
    d += (i ? 'L' : 'M') + (x0 + a * t - b * .8 * Math.sin(t)).toFixed(2) + ' ' + (y0 - b * (1 - Math.cos(t)) * .7).toFixed(2);
  }
  return d;
}
const circleD = (cx, cy, rx, ry = rx, a0 = -1.9) => {
  let d = '';
  for (let i = 0; i <= 40; i++) { const a = a0 + i / 40 * Math.PI * 2.08, w = 1 + .04 * Math.sin(i * 1.7); d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rx * w).toFixed(2) + ' ' + (cy + Math.sin(a) * ry * w).toFixed(2); }
  return d;
};
const waveD = (x0, y0, len, amp = 4, k = 3) => {
  let d = '';
  for (let i = 0; i <= 40; i++) { const t = i / 40; d += (i ? 'L' : 'M') + (x0 + len * t).toFixed(2) + ' ' + (y0 + Math.sin(t * Math.PI * 2 * k) * amp).toFixed(2); }
  return d;
};

/* ---------- the toolkit every action script gets ---------- */
function makeCtx(p, ok, opts) {
  const S = p.S;
  const chk = () => { if (!ok()) throw STOP; };
  const keep = f => p.cleanups.push(f);
  let pen = null;
  const c = {
    p, S, opts, v: opts.v || { x: 1.3, y: -.35 }, sim: !!opts.sim,
    get Z() { return ZOOM; },
    get base() { return p.A.at.base; },
    P: (x, y) => ({ x: S.x + x * ZOOM, y: S.y + y * ZOOM }),
    W: async ms => { await sleep(ms); chk(); },
    T: async o => {
      const x = o.x ?? (o.dx != null ? S.x + o.dx * ZOOM : undefined), y = o.y ?? (o.dy != null ? S.y + o.dy * ZOOM : undefined);
      await p.tween({ mode: 'move', ...o, x, y }); chk(); S.mode = opts.mode || 'busy';
    },
    A: async (frames, dur, easing = 'ease-out', el = p.animEl, extra = {}) => {
      const a = el.animate(frames, { duration: reduced ? 1 : dur, easing, ...extra });
      await a.finished.catch(() => {}); chk(); return a;
    },
    Af: (frames, dur, easing = 'ease-out', el = p.animEl, extra = {}) => el.animate(frames, { duration: reduced ? 1 : dur, easing, ...extra }),
    pose: async (tf, dur = 420, easing = 'cubic-bezier(.3,1.2,.5,1)', extra = {}) => {
      Object.assign(p.poseEl.style, { transition: `transform ${dur}ms ${easing}, opacity ${dur}ms, clip-path ${dur}ms`, transform: tf, ...extra });
      await c.W(dur);
    },
    poseNow: (tf, extra = {}) => { Object.assign(p.poseEl.style, { transition: 'none', transform: tf, ...extra }); void p.poseEl.offsetWidth; },
    face: (k, ms) => p.face(k, ms),
    mouth: on => p.mouthO(on),
    sym: (k, o) => p.sym(k, o),
    kick: (v = .5) => p.kick(v, -v),
    leaf: v => p.leafKick(v),
    loop: f => { S.loop = f; },
    every: (ms, f) => { const id = setInterval(f, ms); keep(() => clearInterval(id)); return id; },
    later: (ms, f) => { const id = setTimeout(() => ok() && f(), ms); keep(() => clearTimeout(id)); },
    parts: n => p.F.parts(n),
    part: (n, frames, dur, easing = 'ease-in-out', extra = {}) => p.F.parts(n).forEach((el, i) => el.animate(typeof frames === 'function' ? frames(i) : frames, { duration: dur, easing, ...extra })),
    hide: names => names.forEach(n => p.F.parts(n).forEach(e => { e.setAttribute('data-hide', ''); e.style.transition = 'opacity .25s'; e.style.opacity = 0; })),
    show: () => p.F.svg.querySelectorAll('[data-hide]').forEach(e => { e.style.opacity = ''; e.removeAttribute('data-hide'); }),
    // eyes glance towards a page point, staying inside the eye socket
    look: (px, py, m = 1.7) => {
      if (p.A.googly) {
        // googly pupils roll towards the point instead of the whole eye shifting
        p.gaze = p.F.eyes.map(e => {
          const b = p.F.box(e), q = p.pt(b.x, b.y), dx = px - q.x, dy = py - q.y, d = Math.hypot(dx, dy) || 1;
          return [dx / d * S.dir, dy / d];
        });
        return;
      }
      p.F.eyes.forEach((e, i) => {
        const ec = p.F.eyeC[i] || p.F.eyeC[0], q = p.pt(ec.x, ec.y);
        const dx = px - q.x, dy = py - q.y, d = Math.hypot(dx, dy) || 1;
        e.style.translate = `${(dx / d * m * S.dir).toFixed(2)}px ${(dy / d * m).toFixed(2)}px`;
      });
    },
    lookOff: () => { p.gaze = null; p.F.eyes.forEach(e => e.style.translate = ''); },
    // googly helpers: set both pupils to a direction (unit circle), or spin them for ms
    gaze: (x, y) => { p.gaze = x == null ? null : [[x, y], [x, y]]; },
    spin: ms => { p.eyeSpin = performance.now() + ms; },
    get pen() {
      if (!pen) { pen = makePen(); keep(() => pen && pen.hide()); }
      return pen;
    },
    penShow: (x, y) => { const q = c.P(x, y); c.pen.show(q.x, q.y); },
    penTo: async (x, y, dur = 500, tick) => { const q = c.P(x, y); await c.pen.to(q.x, q.y, dur, tick); chk(); },
    penTap: async (x, y) => { await c.penTo(x, y, 420); await c.pen.down(110); chk(); await c.pen.up(150); chk(); },
    trace: async (d, dur, o = {}) => { const g = await c.pen.trace(d, c.P(0, 0), dur, o); chk(); await c.pen.up(120); return g; },
    penOff: () => { if (pen) { pen.hide(); pen = null; } },
    lookPen: () => c.loop(() => pen && c.look(pen.pos.x, pen.pos.y)),
    // ink straight onto the paper (pet units, anchored where the pet is now)
    ink: (d, { w = 2, col = inkCol(), dur = 0, life = 2500, at = c.P(0, 0), top } = {}) => {
      const g = svgEl('g', { transform: `translate(${at.x} ${at.y}) scale(${ZOOM})` });
      const path = svgEl('path', { d, fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      g.appendChild(path); (top ? inkTop : inkLayer).appendChild(g);
      if (dur) { const L = path.getTotalLength(); path.style.strokeDasharray = L; path.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: dur, fill: 'forwards' }); }
      if (life) setTimeout(() => fadeOut(g, 500), life + dur);
      return g;
    },
    ring: (x, y, r = 30, { col = inkCol(), dur = 900, flat = .34, w = 1.6 } = {}) => {
      const q = c.P(x, y), g = svgEl('g', { transform: `translate(${q.x} ${q.y})` });
      const e = svgEl('ellipse', { rx: r * ZOOM, ry: r * ZOOM * flat, fill: 'none', stroke: col, 'stroke-width': w * ZOOM, 'vector-effect': 'non-scaling-stroke' });
      g.appendChild(e); inkLayer.appendChild(g);
      e.animate([{ transform: 'scale(.35)', opacity: .9 }, { transform: 'scale(1)', opacity: 0 }], { duration: dur, easing: 'ease-out' }).onfinish = () => g.remove();
    },
    crack: () => {
      const [bx, by, bw] = c.base, h = bw / 2;
      const d = `M${bx - h + 6} ${by + 1}l-5 2.4 2.6 2.2-6 2.6M${bx - h + 14} ${by + 2}l-3 4.2 2.4 1.2-1.6 3.6M${bx + h - 6} ${by + 1}l5 2.2-2.4 2.6 6.4 2M${bx + h - 15} ${by + 2}l2.6 4 -2.2 1.6 2.4 3.4M${bx - 2} ${by + 2.5}l1.4 4.4-2 2.6`;
      c.ink(d, { w: 1.5, dur: 140, life: 900 });
    },
    dust: (n = 2) => {
      const [bx, by, bw] = c.base, g = c.P(bx, by);
      [-1, 1].forEach(s => { for (let j = 0; j < n; j++) fx(FX.dust, g.x - 8 * ZOOM + s * (bw / 2 - 4 + j * 8) * ZOOM, g.y - 10 * ZOOM, { dur: 700, fn: t => ({ x: s * (10 + j * 8) * ZOOM * ease(t), y: -6 * ZOOM * ease(t), s: .6 + t * .6, o: 1 - t }) }); });
    },
    leafFall: (x, y, toY, delay = 0) => setTimeout(() => {
      const q = c.P(x, y), d = (toY - y) * ZOOM;
      fx(FX.leaf, q.x - 7 * ZOOM, q.y, { dur: 1600, fn: t => ({ x: Math.sin(t * 7) * 7 * ZOOM + 6 * ZOOM * t, y: d * t, r: Math.sin(t * 7) * 40 + 20, o: fade(t, .7) }) });
    }, delay),
    prop: (kind, x, y) => {
      const q = c.P(x, y), pr = makeProp(kind, q.x, q.y);
      keep(() => pr.el.isConnected && pr.gone(250));
      return pr;
    },
    over: (inner, life = 0) => {
      const o = svgEl('svg', { class: 'ovl', viewBox: '0 0 80 80' });
      o.innerHTML = inner; p.animEl.appendChild(o);
      if (life) setTimeout(() => fadeOut(o, 400), life);
      return o;
    },
    // two halves of the art move apart and back (cut in half)
    split: async (gap = 7, hold = 600) => {
      const a = p.artEl, L = a.cloneNode(true), R = a.cloneNode(true);
      L.style.clipPath = 'inset(-20% 50% -20% -20%)'; R.style.clipPath = 'inset(-20% -20% -20% 50%)';
      // clip rather than hide: the copies still reference masks inside the original
      [L, R].forEach(x => p.animEl.appendChild(x));
      a.style.clipPath = 'inset(0 0 100% 0)';
      keep(() => { L.remove(); R.remove(); a.style.clipPath = ''; });
      const o = { duration: 380, easing: 'cubic-bezier(.3,1.3,.5,1)', fill: 'forwards' };
      L.animate([{ transform: 'none' }, { transform: `translateX(${-gap}%) rotate(-6deg)` }], o);
      R.animate([{ transform: 'none' }, { transform: `translateX(${gap}%) rotate(6deg)` }], o);
      await c.W(380 + hold);
      const back = { duration: 700, easing: 'ease-in-out', fill: 'forwards' };
      L.animate([{ transform: `translateX(${-gap}%) rotate(-6deg)` }, { transform: 'none' }], back);
      R.animate([{ transform: `translateX(${gap}%) rotate(6deg)` }, { transform: 'none' }], back);
      await c.W(720);
      L.remove(); R.remove(); a.style.clipPath = '';
    },
    // a detached copy of the pet on the paper (afterimages, split selves)
    clone: (o = .5) => {
      const d = document.createElement('div');
      d.className = 'fx';
      Object.assign(d.style, { width: 80 * ZOOM + 'px', height: 80 * ZOOM + 'px', transform: `translate(${S.x}px, ${S.y}px)`, opacity: o, zIndex: 4 });
      const a = p.artEl.cloneNode(true);
      a.style.opacity = 1; a.style.transform = S.dir < 0 ? 'scaleX(-1)' : '';
      d.appendChild(a); paper.appendChild(d);
      return d;
    },
    flipPage: async () => {
      const d = document.createElement('div');
      d.className = 'flipsweep'; document.body.appendChild(d);
      d.animate([{ transform: `translateX(${stageW()}px)` }, { transform: `translateX(-${stageW() * .7}px)` }], { duration: 650, easing: 'ease-in-out' }).onfinish = () => d.remove();
      paper.animate([{ backgroundPosition: '0 0' }, { backgroundPosition: '-40px 0' }, { backgroundPosition: '0 0' }], { duration: 650, easing: 'ease-in-out' });
      await c.W(380);
    },
    night: on => { if (isNight() !== on) document.getElementById('theme').click(); },
    // you writing a line of text somewhere near the pet
    write: async (x, y, len, dur = 1300, o = {}) => {
      if (!pen) c.penShow(x + 4, y - 10);
      return c.trace(cursive(x, y, len), dur, { w: 1.4, life: 4200, ...o });
    },
    toward: (q, stop = 0) => {
      const c0 = p.center(), dx = q.x - c0.x, dy = q.y - c0.y, d = Math.hypot(dx, dy) || 1, k = Math.max(0, d - stop * ZOOM) / d;
      return { x: S.x + dx * k, y: S.y + dy * k };
    },
    // stand-in for a finger holding the pet: wobble it around, then let go
    holdDemo: async (ms = 1700) => {
      S.mode = 'drag'; S.liftT = 1; p.el.classList.add('dragging');
      const x0 = S.x, y0 = S.y, t0 = performance.now();
      let lx = S.x, ly = S.y;
      while (performance.now() - t0 < ms) {
        const t = (performance.now() - t0) / 1000;
        const tx = x0 + Math.sin(t * 3.4) * 34 * ZOOM, ty = y0 - 12 * ZOOM + Math.sin(t * 6.8) * 8 * ZOOM;
        if (S.heavy) { S.tx = tx; S.ty = ty; } else { S.x = tx; S.y = ty; }
        const v = { x: (S.x - lx) / 16, y: (S.y - ly) / 16 };
        lx = S.x; ly = S.y;
        S.tilt = Math.max(-14, Math.min(14, v.x * 9));
        p.dragMove(v);
        await c.W(16);
      }
      await c.T({ x: x0, y: y0, dur: 260, mode: 'drag' });
      S.liftT = 0; S.tilt = 0; S.heavy = 0; p.dragHook = null; p.el.classList.remove('dragging');
      S.mode = 'busy'; c.kick(.6);
    },
  };
  return c;
}

/* ---------- shared pieces several pets use ---------- */
const G = {
  async walkIn(c, { from = -1, dur = 1500, hop = 1.4, steps = 8 } = {}) {
    const S = c.S, home = { x: S.x, y: S.y };
    S.x = from < 0 ? -90 * c.Z : stageW() + 10 * c.Z;
    if (c.p.A.facing) S.dir = -from;
    await c.T({ ...home, dur, ease: t => 1 - Math.pow(1 - t, 1.6), free: 1, hop: t => -hop * Math.abs(Math.sin(t * Math.PI * steps)), rot: t => Math.sin(t * Math.PI * steps) * 3 });
  },
  async walkOut(c, dir = 1, { dur = 1400, hop = 1.4, steps = 8 } = {}) {
    const S = c.S;
    if (c.p.A.facing) S.dir = dir;
    await c.T({ x: dir > 0 ? stageW() + 20 * c.Z : -100 * c.Z, dur, ease: t => t * t * .4 + t * .6, free: 1, hop: t => -hop * Math.abs(Math.sin(t * Math.PI * steps)), rot: t => Math.sin(t * Math.PI * steps) * 3 });
  },
  async riseFrom(c, dur = 900, steps = [[1, 0], [.45, .45], [0, 1]]) {
    // comes up out of the paper: the bottom edge stays on the ground line
    const f = steps.map(([k], i) => ({ transform: `translateY(${k * 100}%)`, clipPath: `inset(0 0 ${k * 100}% 0)`, offset: steps[i][1] }));
    await c.A(f, dur, 'ease-out');
  },
  async sinkInto(c, dur = 1400, easing = 'ease-in') {
    await c.A([{ transform: 'none', clipPath: 'inset(-30% -30% 0 -30%)' }, { transform: 'translateY(100%)', clipPath: 'inset(-30% -30% 100% -30%)' }], dur, easing, c.p.animEl, { fill: 'forwards' });
  },
  async fadeAway(c, dur = 900, tf = 'scale(1.15) translateY(-12%)') {
    await c.A([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: tf }], dur, 'ease-in', c.p.animEl, { fill: 'forwards' });
  },
  sleepy(c, face = 'line') { c.S.sleep = 1; c.face(face); },
  sleep(c, { zzzEvery = 2600, face = 'closed', extra } = {}) {
    c.S.sleep = 2; c.face(face); c.p.zzz();
    c.every(zzzEvery, () => c.p.zzz());
    extra && extra();
  },
  nod(c, amp = 5, ms = 900) { c.loop(now => { c.S.tilt = Math.sin(now / ms * Math.PI * 2) * amp * (Math.sin(now / ms) > .3 ? 1 : .3); }); },
  breathe(c, amp = .04, ms = 1800) { c.loop(now => { const k = Math.sin(now / ms * Math.PI * 2); c.S.sx = 1 + amp * k; c.S.sy = 1 - amp * k * .6; }); },
  async throwTo(c, k = 260, dur = 520, o = {}) {
    const S = c.S, { W, H } = c.p.bounds(), v = c.v;
    const x = Math.max(0, Math.min(W, S.x + v.x * k)), y = Math.max(0, Math.min(H, S.y + v.y * k));
    c.p.face2(x);
    await c.T({ x, y, dur, ease: ease, mode: 'throw', ...o });
    return { x, y };
  },
  async wall(c, dur = 380) {
    // flung hard enough to reach the side wall
    const S = c.S, { W } = c.p.bounds(), right = c.v.x >= 0;
    c.p.face2(right ? W : 0);
    await c.T({ x: right ? W : 0, y: S.y + c.v.y * 80, dur, ease: t => t * t, mode: 'throw' });
    return right ? 1 : -1;
  },
  async penAround(c, dur = 2200) {
    c.penShow(96, 4); c.lookPen();
    await c.penTo(70, -6, 500);
    await c.penTo(10, -4, dur * .4);
    await c.penTo(-14, 30, dur * .3);
    await c.penTo(60, 18, dur * .3);
  },
  async swimTo(c, q, speed = .09) {
    const S = c.S;
    c.p.face2(q.x);
    let lastR = 0;
    await c.T({ ...q, dur: Math.hypot(q.x - S.x, q.y - S.y) / speed + 300, rot: t => Math.sin(t * Math.PI * 4) * 3,
      tick: () => { const now = performance.now(); if (now - lastR > 240) { lastR = now; c.p.ripple(); } } });
  },
  async followPath(c, d, at, dur, o = {}) {
    // moves the pet's ground point along a drawn path (pet units relative to `at`)
    const path = svgEl('path', { d }); inkLayer.appendChild(path);
    const L = path.getTotalLength(), [bx, by] = c.base, S = c.S;
    let prev = path.getPointAtLength(0);
    await c.T({ dur, ease: t => t, ...o, tick: t => {
      const q = path.getPointAtLength(L * t);
      S.x = at.x + (q.x - bx) * c.Z; S.y = at.y + (q.y - by) * c.Z;
      if (c.p.A.facing && Math.abs(q.x - prev.x) > .05) S.dir = q.x < prev.x ? -1 : 1;
      if (o.tilt) S.tilt = Math.atan2(q.y - prev.y, Math.abs(q.x - prev.x) + .001) * 57 * o.tilt;
      prev = q; o.tick2 && o.tick2(t);
    } });
    path.remove(); S.tilt = 0;
  },
  async spinInPlace(c, turns = 1, dur = 900) {
    const r0 = c.S.rot;
    await c.T({ dur, rot: t => r0 + 360 * turns * inOut(t) });
    c.S.rot = r0;
  },
  pawAt(c, x, y, r = 0) {
    const q = c.P(x, y);
    fx(FX.paw, q.x - 8 * c.Z, q.y - 8 * c.Z, { dur: 700, fn: t => ({ x: 0, y: 0, r, s: pop(t), o: fade(t, .55) }) });
  },
  seedOut(c, kind, from, to) {
    const pr = c.prop(kind, from[0], from[1]);
    pr.go({ x: c.P(to[0], to[1]).x, y: c.P(to[0], to[1]).y, r: 200 }, 520, t => t, 14 * c.Z).then(() => setTimeout(() => pr.gone(400), 1400));
    return pr;
  },
};

/* ---------- the scripts, one per spec row ---------- */
const ACT = {};

ACT.apple = {
  '出场': {
    '掉落': async c => {
      await c.A([{ transform: 'translateY(-170%) rotate(-24deg)', opacity: 0 }, { opacity: 1, offset: .12 }, { transform: 'none' }], 480, 'cubic-bezier(.55,0,1,.6)');
      c.kick(.16); c.leaf(28); c.leafFall(46, -30, 64, 220);
      const r0 = c.S.rot;
      await c.T({ dx: 16, dur: 700, ease: ease, rot: t => r0 + 16 / 28 * 57.3 * ease(t) });
      c.face('happy', 600);
    },
    '夜里': async c => {
      c.night(true);
      const S = c.S, home = S.x;
      S.x = home - 110 * c.Z;
      await c.T({ x: home, dur: 1800, ease: t => 1 - Math.pow(1 - t, 2.2), free: 1, rot: t => -110 / 28 * 57.3 * (1 - (1 - Math.pow(1 - t, 2.2))) });
      c.face('closed'); c.mouth(true); c.kick(-.2);
      await c.W(800); c.mouth(false); c.face('rest');
    },
  },
  '轻点': {
    '咬一口': async c => { c.p.bite(); await c.W(1000); },
    '拨叶子': async c => { c.leaf(70); await c.W(260); c.leaf(-50); await c.W(500); },
    '打嗝': async c => {
      c.kick(.5); c.mouth(true); await c.W(140); c.mouth(false);
      G.seedOut(c, 'seed', [44, 52], [66, 70]);
      c.face('squeeze', 400); await c.W(900);
    },
    '晕了': async c => {
      for (let i = c.S.bites; i < 3; i++) { c.p.bite(); await c.W(420); }
      await c.W(600);
    },
    '小虫': async c => {
      if (!c.S.bites) { c.p.bite(); await c.W(800); }
      const b = BITES[0], bug = c.prop('bug', b.x, b.y);
      bug.set({ s: 0, r: -20 });
      await bug.go({ s: 1, x: c.P(b.x + 3, 0).x }, 300, ease);
      c.face('squeeze');
      await c.W(700);
      await bug.go({ s: 0, x: c.P(b.x, 0).x }, 260);
      bug.el.remove(); c.face('rest');
    },
  },
  '抚摸': {
    '眯眼': async c => { c.face('happy'); c.every(700, () => c.p.hearts()); c.p.hearts(); },
    '擦亮': async c => {
      c.face('happy');
      c.every(900, () => { const q = c.P(rand(24, 48), rand(28, 44)); fx(FX.glint, q.x, q.y, { dur: 600, fn: t => ({ x: 0, y: 0, s: pop(t), r: 90 * t, o: fade(t, .5) }) }); });
      c.Af([{ filter: 'none' }, { filter: 'brightness(1.12) saturate(1.15)' }, { filter: 'none' }], 1200, 'ease-in-out', c.p.artEl, { iterations: Infinity });
    },
    '新叶': async c => {
      c.face('happy');
      if (!c.p.animEl.querySelector('.leaf2')) {
        const o = c.over(`<g class="leaf2"><path d="M37 18C32 16.5 27.5 12.8 27 8 32 8.2 36.2 12 37 18Z" fill="#b5d96a" stroke="#fff" stroke-width="4.4" stroke-linejoin="round"/><path d="M37 18C32 16.5 27.5 12.8 27 8 32 8.2 36.2 12 37 18Z" fill="#b5d96a" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M36 16.5 30 10.6" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/></g>`);
        const g = o.firstChild; g.style.transformBox = 'fill-box'; g.style.transformOrigin = '100% 100%';
        g.animate([{ transform: 'scale(0) rotate(30deg)' }, { transform: 'scale(1.15)', offset: .7 }, { transform: 'none' }], { duration: 700, easing: 'ease-out' });
      }
      c.p.sparkles(3);
    },
  },
  '拖动 · 甩出': {
    '叶柄乱晃': async c => {
      c.p.dragHook = v => c.leaf(-v.x * 22 + rand(-6, 6));
      c.face('squeeze');
      if (c.sim) await c.holdDemo();
    },
    '滚球': async c => {
      const S = c.S;
      S.vx = c.v.x * 14; S.vy = c.v.y * 6; S.phys = { roll: 1, e: .25, f: .962 }; S.mode = 'throw';
      c.face('squeeze', 600);
    },
    '撞边': async c => {
      const r0 = c.S.rot, s = await G.wall(c, 360);
      c.S.rot = r0; c.kick(-.6); c.leaf(40); c.face('squeeze');
      const dent = c.over(`<path d="M${s > 0 ? '70 36Q66 40 70 44' : '10 36Q14 40 10 44'}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`);
      await c.T({ dx: -s * 10, dur: 380, ease: ease });
      for (let i = 0; i < 4; i++) { c.S.tilt = (i % 2 ? -6 : 6); await c.W(160); }
      c.S.tilt = 0; c.face('rest'); fadeOut(dent, 1200);
    },
  },
  '悬停': {
    '盯着笔': async c => { await G.penAround(c); },
    '被风吹': async c => {
      c.penShow(80, -4); await c.penTo(52, 4, 600);
      c.S.leafT = 45; await c.penTo(56, 0, 900); await c.penTo(50, 6, 700);
      c.S.leafT = 0; await c.penTo(92, -12, 500);
    },
    '停太久': async c => {
      c.penShow(80, -8); await c.penTo(56, 2, 600); c.lookPen();
      await c.W(1100);
      c.S.leafT = -38; c.part('Leaf', [{ scale: '1' }, { scale: '1.25' }], 600, 'ease-out', { fill: 'forwards' });
      await c.W(1100);
      c.S.leafT = 0; c.part('Leaf', [{ scale: '1.25' }, { scale: '1' }], 300, 'ease-out');
      await c.penTo(96, -10, 400);
    },
  },
  '画 · 戳': {
    '削皮': async c => {
      c.penShow(70, 10);
      await c.trace(circleD(40, 42, 34, 30), 1100, { life: 400 });
      c.penOff();
      for (let i = 0; i < 2; i++) {
        const pr = c.prop('peel', 58 - i * 30, 64);
        pr.set({ s: 0 }); pr.go({ s: 1, y: c.P(0, 74).y, r: rand(-30, 30) }, 500, ease).then(() => setTimeout(() => pr.gone(500), 1600));
      }
      c.Af([{ filter: 'none' }, { filter: 'brightness(1.1) saturate(.75)' }, { filter: 'none' }], 1600);
      c.face('happy', 900); await c.W(1200);
    },
    '牙签': async c => {
      await c.penTap(56, 14); c.penOff();
      const o = c.over(`<g class="pick"><path d="M50 22 60 2" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M50 22 60 2" stroke="#d6a76a" stroke-width="2.4" stroke-linecap="round"/><path d="M50 22 60 2" stroke="${INK}" stroke-width=".8" stroke-linecap="round" opacity=".5"/><path d="M58 6.5C55.5 5 56 2 58.2 2.4 59 0 62 .6 61.8 3 64 4 62.6 7 60.4 6Z" fill="#fda4af" stroke="${INK}" stroke-width="1.1"/></g>`, 4200);
      o.firstChild.animate([{ transform: 'translate(4px,-8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-in' });
      c.kick(-.4); c.face('squeeze', 500); await c.W(900);
    },
    '切开': async c => {
      c.penShow(40, -14);
      await c.trace('M41 6Q39 40 41 76', 600, { life: 300 });
      c.penOff(); c.face('squeeze');
      await c.split(8, 700);
      c.face('happy', 700);
    },
  },
  '离场': {
    '啃成果核': async c => {
      for (let i = c.S.bites; i < 3; i++) { c.p.bite(); await c.W(520); }
      await c.W(400);
      await c.A([{ transform: 'none', opacity: 1 }, { transform: 'scale(.55, .85)', opacity: 1, offset: .5 }, { transform: 'scale(.5, .8)', opacity: 0 }], 900, 'ease-in', c.p.animEl, { fill: 'forwards' });
    },
    '滚走': async c => {
      const r0 = c.S.rot, dist = stageW() + 100 * c.Z - c.S.x;
      await c.T({ x: stageW() + 100 * c.Z, dur: 1400, ease: t => t * t, free: 1, rot: t => r0 + dist / (28 * c.Z) * 57.3 * t * t });
    },
  },
  '走动': {
    '骨碌碌': async c => {
      const R = 28, dir = Math.random() < .5 ? -1 : 1, dist = rand(30, 50), r0 = c.S.rot;
      await c.T({ dx: dir * dist, dur: 1100, rot: t => r0 + dir * dist / R * 57.3 * inOut(t) });
      c.S.rot = ((c.S.rot % 360) + 540) % 360 - 180;
      for (let i = 0; i < 2; i++) { c.S.tilt = i % 2 ? -5 : 5; await c.W(180); }
      c.S.tilt = 0;
    },
    '蹦一下': async c => { const q = c.p.randomSpot(50); await c.T({ ...q, dur: 520, hop: t => -16 * Math.sin(Math.PI * t) }); c.kick(.5); c.leaf(20); },
  },
  '姿态': {
    '侧躺': async c => { c.p.poseEl.style.transformOrigin = '50% 55%'; await c.pose('rotate(-82deg) translateY(-6%)', 700, 'ease-in-out'); c.S.leafT = 40; c.face('closed', 1600); },
    '立正': async c => {
      c.poseNow('rotate(-82deg) translateY(-6%)', { transformOrigin: '50% 55%' });
      await c.pose('rotate(8deg)', 500, 'ease-out'); await c.pose('rotate(-4deg)', 220); await c.pose('none', 260);
      c.leaf(30);
    },
  },
  '小动作': {
    '叶子摆': async c => { c.loop(now => { c.S.leaf = Math.sin(now / 260) * 22; }); await c.W(2400); c.loop(null); },
    '照镜子': async c => {
      const o = c.over(`<defs><linearGradient id="shine${++uid}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect x="-20" y="10" width="14" height="70" fill="url(#shine${uid})" transform="skewX(-18)"/>`);
      o.style.clipPath = 'circle(36% at 50% 56%)';
      o.firstElementChild.nextElementSibling.animate([{ transform: 'skewX(-18deg) translateX(0)' }, { transform: 'skewX(-18deg) translateX(110px)' }], { duration: 900, easing: 'ease-in-out' });
      setTimeout(() => o.remove(), 950);
      await c.W(600); c.face('happy', 900); c.S.tilt = 6; await c.W(600); c.S.tilt = 0;
    },
    '喷嚏': async c => {
      c.face('squeeze'); c.S.tilt = -5; await c.W(380);
      c.S.tilt = 4; c.kick(.8); c.leaf(80);
      const q = c.P(48, 50); fx(FX.dust, q.x, q.y, { dur: 600, fn: t => ({ x: 14 * c.Z * t, y: -4 * c.Z * t, s: .5 + t * .5, o: 1 - t }) });
      await c.W(400); c.S.tilt = 0; c.face('rest');
    },
  },
  '犯困 · 睡觉': {
    '犯困': async c => { G.sleepy(c); c.S.leafT = 35; G.nod(c, 3, 1600); },
    '睡觉': async c => {
      c.p.poseEl.style.transformOrigin = '50% 55%';
      await c.pose('rotate(-82deg) translateY(-6%)', 900, 'ease-in-out');
      G.sleep(c); c.loop(now => { c.S.leaf = 20 + Math.sin(now / 900) * 10; });
    },
    '惊醒': async c => {
      c.poseNow('rotate(-82deg) translateY(-6%)', { transformOrigin: '50% 55%' });
      c.face('squeeze');
      await c.pose('none', 260, 'cubic-bezier(.3,1.5,.5,1)');
      c.leaf(-80); c.kick(.6); c.sym('ex'); await c.W(500); c.face('rest');
    },
  },
  '对周围': {
    '偷看': async c => {
      c.penShow(-70, 50);
      await c.write(-110, 60, 46, 1300);
      c.penOff();
      const home = c.S.x, r0 = c.S.rot;
      await c.T({ dx: -34, dur: 900, rot: t => r0 - 34 / 28 * 57.3 * inOut(t) });
      c.look(c.P(-80, 60).x, c.P(0, 60).y); await c.W(900); c.lookOff();
      await c.T({ x: home, dur: 900, rot: t => r0 - 34 / 28 * 57.3 * (1 - inOut(t)) });
    },
    '被风吹': async c => {
      await c.flipPage(); const r0 = c.S.rot;
      c.leaf(-60); await c.T({ dx: -22, dur: 700, ease: ease, rot: t => r0 - 180 * ease(t) });
      c.S.rot = r0 - 180; c.face('squeeze', 600); await c.W(500);
    },
    '卷叶子': async c => {
      c.night(true); await c.W(300);
      c.part('Leaf', [{ scale: '1 1' }, { scale: '.45 .8' }], 700, 'ease-in-out', { fill: 'forwards' });
      c.S.leafT = -20; c.face('line', 2000); await c.W(2200);
      c.part('Leaf', [{ scale: '.45 .8' }, { scale: '1 1' }], 500);
    },
  },
};

ACT.duck = {
  '出场': {
    '游过来': async c => {
      const S = c.S, home = { x: S.x, y: S.y };
      S.x -= 150 * c.Z; S.y -= 70 * c.Z; S.dir = 1;
      c.poseNow('scale(.28)', { opacity: 0 });
      c.pose('none', 1800, 'ease-out', { opacity: 1 });
      await G.swimTo(c, home, .1);
      c.S.tilt = 6; await c.W(120); c.S.tilt = -6; await c.W(120); c.S.tilt = 0;
      c.p.splash(6);
    },
    '冒出来': async c => {
      await G.riseFrom(c, 1300, [[1, 0], [.62, .35], [.62, .6], [0, 1]]);
      c.p.ripple(); c.p.splash(4); c.kick(.6);
    },
  },
  '轻点': {
    '捏一下': async c => {
      c.S.puffT = 1.1; c.p.kick(.3, .1);
      [0, 1].forEach(i => { const q = c.P(30 + i * 22, 30); fx(FX.duckFeather, q.x, q.y, { dur: 900, fn: t => ({ x: (i ? 1 : -1) * 10 * c.Z * t, y: -8 * c.Z * t + 20 * c.Z * t * t, r: 120 * t, o: fade(t, .5) }) }); });
      await c.W(260); c.S.puffT = 1;
      for (let i = 0; i < 4; i++) { c.S.tilt = i % 2 ? -4 : 4; await c.W(70); }
      c.S.tilt = 0;
    },
    '回头': async c => { c.S.dir = -c.S.dir; c.kick(.3); await c.W(250); c.sym('q'); await c.W(1000); c.S.dir = -c.S.dir; },
    '扑腾': async c => { c.S.drive = 'flap'; c.p.splash(6); c.p.jump(8, 400); await c.W(700); c.S.drive = null; c.p.ripple(); },
    '连环叫': async c => {
      for (let i = 0; i < 6; i++) { c.p.notes(); c.kick(.15); c.mouth(i % 2 === 0); await c.W(Math.max(90, 380 - i * 60)); }
      c.mouth(false); c.sym(['note', 'note', 'note']);
    },
    '泡泡': async c => {
      c.mouth(true); await c.W(160); c.mouth(false);
      const pr = c.prop('ball', c.S.dir > 0 ? 70 : 10, 26);
      pr.set({ s: .3 }); await pr.go({ s: 1, y: pr.st.y - 30 * c.Z }, 1200, ease);
      pr.set({ s: 1.4 }); pr.gone(120); c.face('happy', 600);
    },
  },
  '抚摸': {
    '摇尾巴': async c => { c.face('happy'); c.loop(now => { c.S.tilt = Math.sin(now / 110) * 5; }); c.every(800, () => c.p.hearts()); },
    '蹭蹭': async c => { c.face('closed'); c.S.tilt = -10; await c.T({ dx: -6, dur: 400 }); c.every(700, () => { c.S.tilt = c.S.tilt < -8 ? -4 : -10; c.p.hearts(); }); },
    '晒肚皮': async c => {
      c.p.poseEl.style.transformOrigin = '50% 55%';
      await c.pose('rotate(180deg)', 700, 'ease-in-out'); c.face('happy');
      c.loop(now => { c.S.leaf = Math.sin(now / 300) * 20; });
      c.every(1100, () => c.p.ripple());
    },
  },
  '拖动 · 甩出': {
    '乱划': async c => { c.S.drive = 'flap'; c.face('squeeze'); c.p.dragHook = () => Math.random() < .05 && c.p.splash(2); if (c.sim) await c.holdDemo(); },
    '打水漂': async c => {
      const S = c.S, { W, H } = c.p.bounds(), v = c.v;
      const x = Math.max(0, Math.min(W, S.x + v.x * 420)), y = Math.max(0, Math.min(H, S.y + v.y * 420));
      c.p.face2(x); c.face('happy');
      let last = -1;
      await c.T({ x, y, dur: 1300, ease: t => 1 - Math.pow(1 - t, 2), mode: 'throw',
        hop: t => -16 * Math.abs(Math.sin(3 * Math.PI * t)) * (1 - t * .7),
        tick: t => { const k = Math.floor(t * 3); if (k !== last && t > .02) { last = k; if (k > 0) { c.p.splash(); c.kick(.8); } } } });
      c.p.splash(); c.p.ripple(); c.face('rest');
    },
    '撞岸': async c => {
      const s = await G.wall(c, 420);
      c.kick(-.8); c.face('dizzy'); c.p.ripple();
      await c.T({ dx: -s * 16, dur: 500, ease: ease });
      await c.W(700); c.face('rest');
    },
  },
  '悬停': {
    '跟着看': async c => {
      c.penShow(100, 0);
      c.loop(() => { const q = c.pen.pos, cx = c.p.center().x; c.S.dir = q.x < cx ? -1 : 1; c.S.tilt = Math.max(-10, Math.min(10, (q.y - c.p.center().y) / c.Z * .2)); });
      await c.penTo(-20, 0, 1200); await c.penTo(100, 20, 1200);
    },
    '啄一下': async c => {
      c.S.dir = 1; c.penShow(110, 10); await c.penTo(84, 20, 600);
      await c.A([{ transform: 'none' }, { transform: 'translateX(12%) rotate(14deg)', offset: .4 }, { transform: 'none' }], 420, 'ease-out');
      c.pen.el.animate([{ transform: c.pen.el.style.transform }, { transform: c.pen.el.style.transform + ' translate(8px,-6px)' }, { transform: c.pen.el.style.transform }], { duration: 300 });
      await c.W(300); await c.penTo(110, -10, 400);
    },
    '以为是虫': async c => {
      c.S.dir = 1; c.penShow(150, 30); await c.penTo(140, 36, 400); await c.W(500);
      const q = c.pen.pos;
      await G.swimTo(c, c.toward(q, 46), .035);
      c.face('happy', 500); await c.W(500);
    },
  },
  '画 · 戳': {
    '面包屑': async c => {
      c.S.dir = 1;
      const pts = [[120, 60], [128, 56], [124, 66]];
      const crumbs = [];
      for (const [x, y] of pts) { await c.penTap(x, y); crumbs.push(c.prop('crumb', x, y)); }
      c.penOff();
      const at = crumbs[0].st;
      await G.swimTo(c, c.toward(at, 40), .08);
      for (const cr of crumbs) {
        await c.A([{ transform: 'none' }, { transform: 'translate(10%, 8%) rotate(18deg)', offset: .5 }, { transform: 'none' }], 300);
        cr.gone(100);
      }
      c.face('happy', 700); c.sym('heart');
    },
    '冲浪': async c => {
      c.S.dir = 1;
      const at = c.P(0, 0), d = waveD(60, 70, 140, 7, 2);
      c.penShow(60, 60);
      await c.trace(d, 1000, { life: 2600 });
      c.penOff();
      await G.followPath(c, d, at, 1500, { tilt: .6, tick2: t => Math.random() < .15 && c.p.splash(1) });
      c.face('happy', 800);
    },
    '涂鸦鸭': async c => {
      c.penShow(30, 30);
      const g = await c.trace('M26 46C30 40 34 52 38 44S46 50 50 42M32 56Q40 60 48 55', 900, { life: 0 });
      c.penOff(); g.remove();
      const o = c.over(`<path d="M26 46C30 40 34 52 38 44S46 50 50 42M32 56Q40 60 48 55" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round"/>`);
      o.querySelector('path').setAttribute('stroke', inkCol());
      await c.W(600);
      for (let i = 0; i < 8; i++) { c.S.tilt = i % 2 ? -8 : 8; if (i % 3 === 0) c.p.splash(2); await c.W(80); }
      c.S.tilt = 0; fadeOut(o, 300); c.face('happy', 600);
    },
  },
  '离场': {
    '潜下去': async c => {
      c.p.poseEl.style.transformOrigin = '50% 70%';
      await c.pose(`rotate(${c.S.dir * 110}deg)`, 450, 'ease-in');
      c.p.ripple(); c.p.splash(3);
      await G.sinkInto(c, 700);
      c.ring(40, 70, 26, { dur: 1200 });
      await c.W(500);
    },
    '游远': async c => {
      const S = c.S; S.dir = 1;
      c.pose('scale(.2)', 2200, 'ease-in', { opacity: 0 });
      await G.swimTo(c, { x: S.x + 140 * c.Z, y: S.y - 90 * c.Z }, .07);
    },
  },
  '走动': {
    '游几圈': async c => { await G.swimTo(c, c.p.randomSpot(150)); },
    '掉头': async c => {
      await c.A([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], 200, 'ease-in');
      c.S.dir = -c.S.dir;
      await c.A([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 200, 'ease-out');
      await G.swimTo(c, { x: c.S.x + c.S.dir * 60 * c.Z, y: c.S.y });
    },
  },
  '姿态': {
    '趴着漂': async c => { c.S.flatT = .22; c.face('closed', 1800); c.every(1200, () => c.p.ripple()); G.breathe(c, .02, 2400); },
    '站起来': async c => {
      c.S.stT = .5; await c.W(400);
      for (let i = 0; i < 6; i++) { c.S.tilt = i % 2 ? -6 : 6; await c.W(70); }
      c.S.tilt = 0; c.p.splash(3); await c.W(400); c.S.stT = 0;
    },
  },
  '小动作': {
    '梳羽毛': async c => {
      await c.pose(`rotate(${c.S.dir * 18}deg)`, 300);
      c.face('closed');
      for (let i = 0; i < 5; i++) { c.leaf(i % 2 ? 30 : -30); await c.W(160); }
      const q = c.P(40, 40); fx(FX.duckFeather, q.x, q.y, { dur: 1400, fn: t => ({ x: 10 * c.Z * Math.sin(t * 5), y: 30 * c.Z * t, r: 60 * Math.sin(t * 4), o: fade(t, .6) }) });
      await c.pose('none', 300); c.face('rest');
    },
    '扎猛子': async c => {
      const S = c.S;
      await c.T({ dur: 420, rot: t => S.dir * 120 * ease(t), hop: t => 10 * t });
      c.p.ripple();
      const wig = c.every(420, () => { c.leaf(30); c.p.ripple(); });
      await c.W(1500); clearInterval(wig);
      await c.T({ dur: 420, rot: t => S.dir * 120 * (1 - ease(t)), hop: t => 10 * (1 - t) });
      c.p.splash(4); c.kick(.6);
    },
    '甩水': async c => {
      c.face('closed');
      for (let i = 0; i < 8; i++) { c.S.tilt = i % 2 ? -10 : 10; await c.W(65); }
      c.S.tilt = 0; c.p.splash(7); c.face('rest');
    },
  },
  '犯困 · 睡觉': {
    '犯困': async c => { G.sleepy(c); G.nod(c, 7, 1300); },
    '睡觉': async c => { await c.pose(`rotate(${-c.S.dir * 10}deg)`, 700, 'ease-in-out'); G.sleep(c); c.every(1800, () => c.p.ripple()); G.breathe(c, .02, 2000); },
    '惊醒': async c => {
      c.poseNow(`rotate(${-c.S.dir * 10}deg)`);
      await c.pose('none', 200); c.kick(.6);
      for (let i = 0; i < 3; i++) { c.S.dir = -c.S.dir; await c.W(260); }
      c.sym('q'); await c.W(400);
    },
  },
  '对周围': {
    '跟着写': async c => {
      c.penShow(-90, 96);
      const at = c.P(0, 0), d = cursive(-90, 96, 120);
      const follow = (async () => { await c.W(500); c.S.dir = 1; await G.followPath(c, `M-60 96L${-90 + 120 - 30} 96`, at, 1700); })();
      await c.trace(d, 2000, { w: 1.4, life: 3800 });
      c.penOff(); await follow;
    },
    '起浪': async c => {
      await c.flipPage();
      c.S.tilt = -14; c.p.splash(3);
      await c.T({ dx: -30, dur: 600, ease: ease, hop: t => -10 * Math.sin(Math.PI * t) });
      c.S.tilt = 0; c.p.ripple(); c.face('squeeze', 500);
    },
    '下雨': async c => {
      if (c.p.acc !== '小乌云') { c.p.setAcc('小乌云'); await c.W(900); }
      c.p.drizzle(16); c.face('happy');
      c.S.drive = 'flap'; c.p.splash(5); c.p.jump(8, 360); await c.W(500);
      c.p.splash(5); await c.W(600); c.S.drive = null; c.face('rest');
    },
  },
};

ACT.rock = {
  '出场': {
    '砸下来': async c => {
      await c.A([{ transform: 'translateY(-170%)' }, { transform: 'none' }], 380, 'cubic-bezier(.6,0,1,.5)');
      c.crack(); c.dust(2); c.p.impact();
      paper.animate([{ transform: 'none' }, { transform: 'translateY(2px)' }, { transform: 'none' }], { duration: 160 });
      c.p.kick(.12, -.06); await c.W(600);
    },
    '顶出来': async c => {
      const [bx, by] = c.base;
      c.Af([{ transform: 'translateX(0)' }, { transform: 'translateX(1.5%)' }, { transform: 'translateX(-1.5%)' }], 90, 'linear', c.p.poseEl, { iterations: 10 });
      await G.riseFrom(c, 1000, [[1, 0], [.5, .6], [0, 1]]);
      for (let i = 0; i < 6; i++) { const q = c.P(bx + rand(-24, 24), by - 4), a = -Math.PI / 2 + rand(-1, 1), v = rand(14, 26) * c.Z; fx(sticker(PROPS[i % 2 ? 'dirt' : 'pebble']()[0], 9, 9), q.x, q.y, { dur: 700, fn: t => ({ x: Math.cos(a) * v * t, y: Math.sin(a) * v * t + 50 * c.Z * t * t, r: 300 * t, o: 1 - t * t }) }); }
      c.leaf(30);
    },
  },
  '轻点': {
    '慢半拍': async c => { await c.W(800); c.p.blink(true); await c.W(500); c.sym('q', { hold: 1600 }); },
    '没反应': async c => { c.leaf(26); await c.W(600); },
    '回声': async c => { c.ring(40, 64, 40, { dur: 1100 }); await c.W(380); c.ring(40, 64, 52, { dur: 1300 }); await c.W(900); },
    '睡着': async c => { c.face('line'); await c.W(500); c.face('closed'); c.p.zzz(); await c.W(1400); c.p.zzz(); await c.W(1200); c.face('rest'); },
    '金光': async c => {
      const o = c.over(`<path d="M38 30 41 37 37 42 41 49" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`);
      await c.W(300);
      const glow = c.over(`<g stroke="#fbbf24" stroke-width="2" stroke-linecap="round">${[0, 1, 2, 3, 4, 5].map(i => { const a = -Math.PI / 2 + (i - 2.5) * .5; return `<path d="M${40 + Math.cos(a) * 6} ${40 + Math.sin(a) * 6}L${40 + Math.cos(a) * 16} ${40 + Math.sin(a) * 16}"/>`; }).join('')}</g><path d="M38 30 41 37 37 42 41 49" fill="none" stroke="#fde047" stroke-width="2.4" stroke-linecap="round"/>`);
      glow.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 700 });
      c.face('happy');
      await c.W(700); glow.remove(); fadeOut(o, 400); c.face('rest');
    },
  },
  '抚摸': {
    '开花': async c => { if (!c.p.flower) c.p.bloom(); else c.p.sparkles(3); c.face('happy', 1200); },
    '更绿': async c => {
      c.loop(() => { c.S.moss = Math.min(1, c.S.moss + .006); });
      c.parts('Moss').forEach(m => m.animate([{ filter: 'none' }, { filter: 'saturate(1.6) brightness(1.05)' }], { duration: 1500, fill: 'forwards' }));
    },
    '暖了': async c => {
      c.Af([{ filter: 'none' }, { filter: 'sepia(.25) saturate(1.3) hue-rotate(-10deg)' }], 1500, 'ease-out', c.p.artEl, { fill: 'forwards' });
      c.every(500, () => { const q = c.P(rand(26, 52), 14); fx(FX.wisp, q.x, q.y, { dur: 1300, fn: t => ({ x: Math.sin(t * 6) * 4 * c.Z, y: -24 * c.Z * t, s: .6 + t * .5, o: fade(t, .4) * .8 }) }); });
      c.face('closed');
    },
  },
  '拖动 · 甩出': {
    '好重': async c => { c.S.heavy = .07; c.S.liftT = .4; c.face('line'); if (c.sim) await c.holdDemo(); },
    '挪一点': async c => {
      const d = Math.hypot(c.v.x, c.v.y) || 1;
      c.kick(-.2);
      await c.T({ dx: c.v.x / d * 10, dy: c.v.y / d * 10, dur: 300, ease: ease, mode: 'throw' });
      c.p.kick(.12, -.06); c.p.impact(); c.dust(1);
      paper.animate([{ transform: 'none' }, { transform: 'translateY(2px)' }, { transform: 'none' }], { duration: 140 });
    },
    '磨圆': async c => {
      await ACT.rock['拖动 · 甩出']['挪一点'](c);
      c.Af([{ filter: 'none' }, { filter: 'brightness(1.12)' }, { filter: 'none' }], 900);
      c.p.sparkles(4); c.face('happy', 1400); c.S.tilt = 5; await c.W(800); c.S.tilt = 0;
    },
  },
  '悬停': {
    '向光性': async c => {
      c.penShow(90, -10);
      c.loop(() => { const q = c.pen.pos, cx = c.p.center().x; c.S.leafT = Math.max(-40, Math.min(40, (q.x - cx) / c.Z * .6)); });
      await c.penTo(70, -6, 900); await c.penTo(10, -6, 1600); await c.penTo(50, -12, 900);
    },
    '斜眼': async c => {
      c.penShow(100, 30); await c.penTo(84, 34, 600);
      c.look(c.pen.pos.x, c.pen.pos.y, 2.2); c.face('rest');
      await c.W(1300); c.lookOff(); await c.penTo(110, 20, 400);
    },
    '花苞': async c => {
      c.penShow(80, -12); await c.penTo(48, 0, 700); await c.W(1000);
      const o = c.over(`<g class="bud"><path d="M47.6 12Q47 8 48 5.5" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/><path d="M48 6.5C45.5 5 45.8 1.4 48 0 50.2 1.4 50.5 5 48 6.5Z" fill="#fda4af" stroke="${INK}" stroke-width="1.3"/></g>`, 3200);
      const g = o.firstChild; g.style.transformBox = 'fill-box'; g.style.transformOrigin = '50% 100%';
      g.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.2)', offset: .7 }, { transform: 'none' }], { duration: 600, easing: 'ease-out' });
      await c.W(1200); await c.penTo(90, -16, 400);
    },
  },
  '画 · 戳': {
    '刻痕': async c => {
      c.penShow(30, 40);
      const d = 'M24 44Q34 40 42 46T58 44';
      const g = await c.trace(d, 700, { life: 0, col: '#52525c', w: 1.8 });
      c.penOff(); g.remove();
      const o = c.over(`<path d="${d}" fill="none" stroke="#52525c" stroke-width="1.8" stroke-linecap="round"/>`);
      const pth = o.querySelector('path');
      await c.W(600);
      pth.animate([{ stroke: '#52525c' }, { stroke: '#8cbf4a', strokeWidth: 3.2 }], { duration: 1600, fill: 'forwards' });
      await c.W(1600); fadeOut(o, 800);
    },
    '敲下碎石': async c => {
      await c.penTap(64, 48); c.penOff();
      const pr = c.prop('pebble', 66, 50);
      await pr.go({ y: c.P(0, 72).y, x: c.P(74, 0).x, r: 180 }, 360, t => t * t);
      c.face('squeeze'); await c.W(500);
      await pr.go({ x: c.P(66, 0).x, y: c.P(0, 50).y, r: 0 }, 700, inOut, 6 * c.Z);
      pr.el.remove(); c.kick(.2); c.face('rest');
    },
    '跟着笑': async c => {
      c.penShow(100, 30);
      await c.trace(circleD(104, 40, 10), 700, { life: 3200, w: 1.4 });
      await c.trace('M100 37.5V38.5M108 37.5V38.5', 200, { life: 3000, w: 1.6 });
      await c.trace('M99 43Q104 48 109 43', 300, { life: 2800, w: 1.4 });
      c.penOff(); c.face('happy');
      const o = c.over(`<path d="M40.5 57.4 43.7 56.8 42.4 59.9Z" fill="#F1EFEA" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/><path d="M36 55Q41 60 46 55" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`, 2200);
      c.p.F.mouths.forEach(m => m.style.opacity = 0);
      await c.W(2300); c.p.F.mouths.forEach(m => m.style.opacity = ''); c.face('rest');
    },
    '顺线滚': async c => {
      const at = c.P(0, 0), [bx, by] = c.base;
      const d = `M${bx} ${by}C${bx + 50} ${by - 4} ${bx + 80} ${by + 10} ${bx + 120} ${by + 8}S${bx + 170} ${by + 2} ${bx + 190} ${by + 6}`;
      c.penShow(bx + 4, by - 4);
      await c.trace(d, 1100, { life: 3600, w: 1.8 });
      c.penOff(); c.lookOff();
      await c.W(250);
      c.p.kick(-.15, .15); await c.W(200);
      // heavy: slow to get going; whole turns so it ends upright (close to rolling without slip)
      const path = svgEl('path', { d }); inkLayer.appendChild(path);
      const L = path.getTotalLength(), S = c.S, R = by - 40, turn = 360 * Math.max(1, Math.round(L / (2 * Math.PI * R)));
      const k = t => (t < .3 ? t * t / .6 : t - .15) / .85;
      await c.T({ dur: 2400, ease: t => t, rot: t => turn * k(t), tick: t => {
        const q = path.getPointAtLength(L * k(t));
        S.x = at.x + (q.x - bx) * c.Z; S.y = at.y + (q.y - by) * c.Z;
        if (Math.random() < .05) c.dust(1);
      } });
      path.remove();
      S.rot = 0; c.kick(.25);
      for (const r of [5, -3, 1.5, 0]) { c.S.tilt = r; await c.W(130); }
      c.face('happy', 900);
    },
  },
  '离场': {
    '沉下去': async c => { c.S.leafT = 20; await G.sinkInto(c, 2000, 'ease-in-out'); c.dust(1); },
    '滚下去': async c => { const r0 = c.S.rot; await c.T({ y: innerHeight + 20 * c.Z, dur: 1200, ease: t => t * t, free: 1, rot: t => r0 + 240 * t * t }); },
  },
  '走动': {
    '不动': async c => { await c.W(3000); c.p.blink(true); },
    '偷挪': async c => { await c.T({ dx: 3, dur: 900, ease: t => t }); c.face('line', 1200); c.S.tilt = 0; },
  },
  '姿态': {
    '小芽伸懒腰': async c => { c.S.leafT = -24; c.part('Leaf', [{ scale: '1' }, { scale: '1.15' }, { scale: '1' }], 1800); await c.W(1000); c.S.leafT = 30; await c.W(1000); c.S.leafT = 0; },
    '歪一下': async c => { await c.pose('rotate(9deg)', 500, 'ease-in'); await c.pose('rotate(-3deg)', 300, 'ease-out'); await c.pose('none', 400); },
  },
  '小动作': {
    '小虫路过': async c => {
      const bug = c.prop('bug', -6, 24);
      bug.set({ s: .8 });
      const path = svgEl('path', { d: 'M8 40Q20 18 40 16T72 40' });
      inkLayer.appendChild(path);
      const L = path.getTotalLength(), at = c.P(0, 0);
      await bug.go({ x: at.x + 8 * c.Z, y: at.y + 40 * c.Z }, 400);
      const t0 = performance.now();
      while (performance.now() - t0 < 2600) {
        const t = (performance.now() - t0) / 2600, q = path.getPointAtLength(L * t), q2 = path.getPointAtLength(Math.min(L, L * t + 1));
        bug.set({ x: at.x + q.x * c.Z, y: at.y + q.y * c.Z - 2 * c.Z, r: Math.atan2(q2.y - q.y, q2.x - q.x) * 57.3 });
        c.look(bug.st.x, bug.st.y);
        await c.W(16);
      }
      path.remove(); await bug.go({ x: at.x + 90 * c.Z, y: at.y + 60 * c.Z }, 500); bug.el.remove(); c.lookOff();
    },
    '落叶': async c => {
      const lf = c.prop('leafy', 50, -40);
      await lf.go({ y: c.P(0, 20).y, x: c.P(34, 0).x, r: 30 }, 1600, t => t, 0);
      c.face('line'); await c.W(2000);
      await lf.go({ x: c.P(6, 0).x, y: c.P(0, 68).y, r: -40 }, 800, t => t * t);
      lf.gone(400); c.face('rest');
    },
    '长青苔': async c => { const m0 = c.S.moss; c.loop(() => { c.S.moss = Math.min(1, c.S.moss + .004); }); await c.W(2400); c.loop(null); if (m0 >= 1) c.p.sparkles(2); },
  },
  '犯困 · 睡觉': {
    '一直很困': async c => { G.sleepy(c); c.S.leafT = 18; },
    '睡觉': async c => { G.sleep(c, { zzzEvery: 3200 }); c.S.leafT = 30; c.part('Leaf', [{ scale: '1' }, { scale: '.6 .8' }], 900, 'ease-in-out', { fill: 'forwards' }); },
    '叫不醒': async c => {
      c.face('closed');
      for (let i = 0; i < 3; i++) { c.p.kick(.08, -.04); c.p.zzz(); await c.W(700); }
      c.face('line'); await c.W(500); c.face('rest'); c.p.blink(true); c.sym('dots', { hold: 1600 });
    },
  },
  '对周围': {
    '向光': async c => {
      c.penShow(-60, 40);
      c.loop(() => { const q = c.pen.pos, cx = c.p.center().x; c.S.leafT = Math.max(-45, Math.min(45, (q.x - cx) / c.Z * .5)); });
      await c.write(-100, 50, 60, 1800); c.penOff(); await c.W(800);
    },
    '纹丝不动': async c => {
      const fl = c.flipPage();
      c.leaf(18);
      for (let i = 0; i < 3; i++) { const q = c.P(rand(-40, 120), rand(0, 70)); fx(FX.leaf, q.x, q.y, { dur: 900, fn: t => ({ x: -60 * c.Z * t, y: 10 * c.Z * Math.sin(t * 6), r: 200 * t, o: 1 - t }) }); }
      await fl; c.face('line', 1200); await c.W(1000);
    },
    '闭合': async c => {
      c.night(true); await c.W(300);
      c.part('Leaf', [{ scale: '1' }, { scale: '.5 .7' }], 900, 'ease-in-out', { fill: 'forwards' }); c.S.leafT = 10;
      await c.W(2600); c.part('Leaf', [{ scale: '.5 .7' }, { scale: '1' }], 500);
    },
  },
};

ACT.cat = {
  '出场': {
    '踱进来': async c => {
      await G.walkIn(c, { dur: 1700, steps: 10, hop: 1.2 });
      c.face('closed');
      await c.pose('translateY(5%) scale(1.06, .94)', 420, 'ease-in-out');
      c.S.stT = .25; await c.pose('none', 500, 'ease-out');
      await c.W(300); c.S.stT = 0; c.face('rest');
    },
    '探头': async c => {
      const S = c.S, home = { x: S.x, y: S.y };
      S.x = -46 * c.Z;
      await c.T({ x: -34 * c.Z, dur: 500, free: 1 });
      c.S.tilt = 10; c.look(stageW(), S.y + 40 * c.Z); await c.W(700);
      c.look(0, S.y + 40 * c.Z); await c.W(500); c.lookOff(); c.S.tilt = 0;
      await c.T({ ...home, dur: 1300, free: 1, ease: t => t, hop: t => -1.2 * Math.abs(Math.sin(t * Math.PI * 8)), rot: t => Math.sin(t * Math.PI * 8) * 3 });
    },
  },
  '轻点': {
    '抖耳朵': async c => { c.part('Ear point', i => [{ rotate: '0deg' }, { rotate: (i ? '' : '-') + '14deg' }, { rotate: '0deg' }, { rotate: (i ? '' : '-') + '8deg' }, { rotate: '0deg' }], 420); c.leaf(20); await c.W(300); c.sym('fish'); await c.W(800); },
    '装没听见': async c => { c.face('line', 1200); await c.W(500); c.leaf(10); await c.W(800); },
    '回拍': async c => {
      c.face('squeeze');
      G.pawAt(c, 66, 46, -30);
      await c.A([{ transform: 'none' }, { transform: 'rotate(8deg) translateX(4%)', offset: .4 }, { transform: 'none' }], 320);
      await c.W(400); c.face('rest');
    },
    '背过身': async c => {
      for (let i = 0; i < 4; i++) { c.S.tilt = i % 2 ? -8 : 8; await c.W(90); }
      c.S.tilt = 0;
      await c.A([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.1)' }], 180, 'ease-in');
      c.hide(['Eye', 'Nose', 'Mouth', 'Whisker', 'Mask']); c.p.F.ov.style.opacity = 0;
      await c.A([{ transform: 'scaleX(.1)' }, { transform: 'scaleX(1)' }], 180, 'ease-out');
      await c.W(2200);
      await c.A([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.1)' }], 180, 'ease-in');
      c.show(); c.p.F.ov.style.opacity = '';
      c.face('line', 1000);
      await c.A([{ transform: 'scaleX(.1)' }, { transform: 'scaleX(1)' }], 180, 'ease-out');
    },
    '露肚皮': async c => {
      c.p.poseEl.style.transformOrigin = '50% 50%';
      await c.pose('rotate(180deg)', 600, 'ease-in-out'); c.face('happy');
      await c.W(1100);
      c.face('squeeze'); c.sym('anger');
      for (let i = 0; i < 6; i++) { c.S.tilt = i % 2 ? -10 : 10; G.pawAt(c, i % 2 ? 22 : 58, 30, i * 40); await c.W(90); }
      c.S.tilt = 0; await c.pose('none', 500); c.face('rest');
    },
  },
  '抚摸': {
    '顺毛': async c => { c.face('closed'); c.p.purr(); c.every(600, () => c.p.purr()); c.loop(now => { c.S.sx = 1 + Math.sin(now / 28) * .006; }); },
    '逆毛': async c => {
      c.face('squeeze'); c.S.puffT = 1.12;
      const o = c.over(`<g fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round">${[[14, 30, -1], [12, 44, -1], [66, 30, 1], [68, 44, 1], [32, 12, 0], [48, 12, 0]].map(([x, y, s]) => `<path d="M${x} ${y}l${s * 4} ${s ? -2 : -4}"/>`).join('')}</g>`);
      c.S.tilt = -12; await c.W(900); fadeOut(o, 200); c.S.puffT = 1; c.S.tilt = 0; c.face('line', 800);
    },
    '踩奶': async c => {
      c.face('closed');
      let k = 0;
      c.every(380, () => { G.pawAt(c, k % 2 ? 30 : 50, 70); c.p.kick(.06, -.06); k++; });
      c.p.purr();
    },
  },
  '拖动 · 甩出': {
    '拉长': async c => { c.S.stT = 1; c.face('rest'); c.p.dragHook = v => { c.S.stT = 1 + Math.min(.4, Math.abs(v.y) * .3); }; if (c.sim) await c.holdDemo(); },
    '猫饼': async c => {
      await G.throwTo(c, 140, 380);
      c.S.flatT = .55; c.face('line'); await c.W(1400); c.S.flatT = 0; c.face('rest');
    },
    '若无其事': async c => {
      await G.throwTo(c, 300, 520);
      c.kick(.5); await c.W(300);
      c.face('closed');
      for (let i = 0; i < 4; i++) { G.pawAt(c, 30, 48, -20); await c.W(380); }
      c.face('rest'); c.S.tilt = -6; await c.W(500); c.S.tilt = 0;
    },
  },
  '悬停': {
    '追笔尖': async c => { await G.penAround(c, 2600); },
    '扑': async c => {
      c.penShow(150, 20); c.lookPen();
      await c.penTo(130, 40, 700); await c.penTo(150, 30, 500); await c.penTo(128, 50, 500);
      await c.pose('translateY(8%) scale(1.04, .9)', 300);
      c.loop(now => { c.S.tilt = Math.sin(now / 50) * 2; });
      await c.W(700); c.loop(null); c.S.tilt = 0;
      c.pose('none', 200);
      const q = c.pen.pos;
      await c.T({ ...c.toward(q, 36), dur: 360, ease: ease, hop: t => -20 * Math.sin(Math.PI * t) });
      G.pawAt(c, 72, 52); c.kick(.6);
      await c.penTo(170, 0, 400);
    },
    '转圈': async c => {
      c.penShow(40, -10);
      const r0 = c.S.rot;
      const circle = t => ({ x: 40 + Math.cos(t * Math.PI * 4 - 1.57) * 30, y: 34 + Math.sin(t * Math.PI * 4 - 1.57) * 26 });
      const t0 = performance.now();
      while (performance.now() - t0 < 2400) {
        const t = (performance.now() - t0) / 2400, q = circle(t), P = c.P(q.x, q.y);
        c.pen.place(P.x, P.y);
        c.S.rot = r0 + 720 * t; c.look(P.x, P.y);
        await c.W(16);
      }
      c.S.rot = r0; c.face('dizzy', 900); await c.W(300);
    },
  },
  '画 · 戳': {
    '画个圈': async c => {
      const at = c.P(0, 0);
      c.penShow(130, 40);
      await c.trace(circleD(140, 60, 30, 12), 900, { life: 4200, w: 1.6 });
      c.penOff();
      await c.T({ x: at.x + 100 * c.Z, y: at.y - 6 * c.Z, dur: 1200, ease: t => t, hop: t => -1.2 * Math.abs(Math.sin(t * Math.PI * 8)) });
      c.S.flatT = .3; c.face('closed');
      await c.W(400); G.sleep(c, { zzzEvery: 2000 }); c.S.sleep = 0;
      await c.W(2400);
    },
    '画个盒子': async c => {
      const at = c.P(0, 0);
      c.penShow(100, 50);
      const box = 'M104 48L104 82 176 82 176 48Z';
      const boxG = await c.trace(box, 1100, { life: 0, w: 1.6, under: 1 });
      c.penOff();
      await c.T({ x: at.x + 100 * c.Z, y: at.y + 8 * c.Z, dur: 1000, ease: t => t, hop: t => -6 * Math.sin(Math.PI * t) });
      c.p.poseEl.style.clipPath = 'inset(-20% -20% 50% -20%)';
      const front = c.ink('M104 48L176 48', { w: 1.6, at, life: 0, top: 1 });
      c.look(c.P(-200, 0).x, c.S.y); await c.W(900); c.look(c.P(200, 0).x, c.S.y); await c.W(900); c.lookOff();
      await c.W(1000);
      c.p.poseEl.style.clipPath = '';
      fadeOut(boxG, 500); fadeOut(front, 500);
    },
    '在身上画': async c => {
      c.penShow(30, 40);
      const d = 'M28 44C32 38 36 50 40 42S48 48 52 40';
      const g = await c.trace(d, 700, { life: 0 }); c.penOff(); g.remove();
      const o = c.over(`<path d="${d}" fill="none" stroke="${inkCol()}" stroke-width="2" stroke-linecap="round"/>`);
      c.face('squeeze'); c.sym('anger'); await c.W(500);
      c.face('closed');
      const pth = o.querySelector('path'), L = pth.getTotalLength(); pth.style.strokeDasharray = L;
      for (let i = 1; i <= 4; i++) { G.pawAt(c, 30 + i * 5, 46, -20); pth.style.strokeDashoffset = -L * i / 4; c.S.tilt = i % 2 ? -5 : 5; await c.W(380); }
      o.remove(); c.S.tilt = 0; c.face('line', 800);
    },
  },
  '离场': {
    '钻回去': async c => {
      c.face('closed'); c.mouth(true); await c.W(700); c.mouth(false);
      await c.pose('translateY(5%) scale(1.06, .94)', 400); await c.pose('none', 400);
      c.face('rest'); await G.walkOut(c, -1, { dur: 1600, steps: 10 });
    },
    '走掉': async c => { c.face('line'); c.S.stT = .15; await G.walkOut(c, 1, { dur: 1500, steps: 10 }); },
  },
  '走动': {
    '踱步': async c => {
      const q = c.p.randomSpot(90);
      await c.T({ ...q, dur: Math.hypot(q.x - c.S.x, q.y - c.S.y) / .05 + 500, ease: t => t, rot: t => Math.sin(t * Math.PI * 8) * 3, hop: t => -1.2 * Math.abs(Math.sin(t * Math.PI * 8)) });
      c.S.tilt = 8; c.look(c.S.x - 200, c.S.y); await c.W(800); c.lookOff(); c.S.tilt = 0;
    },
    '跑酷': async c => {
      c.night(true);
      const q = c.p.randomSpot(200);
      c.face('squeeze');
      await c.T({ ...q, dur: 420, ease: ease, hop: t => -6 * Math.abs(Math.sin(t * Math.PI * 4)) });
      c.S.tilt = (q.x > c.S.x ? -12 : 12); c.kick(.8); c.dust(1); await c.W(300); c.S.tilt = 0; c.face('rest');
    },
  },
  '姿态': {
    '卧倒': async c => { c.S.flatT = .32; c.face('line'); G.breathe(c, .015, 2600); },
    '侧躺': async c => { c.p.poseEl.style.transformOrigin = '50% 70%'; await c.pose('rotate(-72deg) translate(-4%, 6%)', 800, 'ease-in-out'); c.face('closed'); },
    '坐下': async c => { c.S.stT = .18; c.face('rest'); await c.W(1200); },
    '伸懒腰': async c => {
      c.face('closed');
      await c.pose('translateY(6%) scale(1.08, .9) rotate(-4deg)', 700, 'ease-in-out');
      await c.W(400); c.S.stT = .35; await c.pose('none', 500, 'ease-out'); await c.W(400); c.S.stT = 0; c.face('rest');
    },
  },
  '小动作': {
    '洗脸': async c => {
      c.face('closed');
      for (let i = 0; i < 4; i++) { G.pawAt(c, 28 + (i % 2) * 6, 46 - (i % 2) * 6, -20); c.S.tilt = i % 2 ? 4 : -2; await c.W(360); }
      c.S.tilt = 0; c.face('rest');
    },
    '发呆': async c => { const q = c.P(rand(-40, 120), rand(-40, 10)); c.look(q.x, q.y, 1.9); await c.W(2400); c.lookOff(); c.p.blink(true); },
    '甩尾巴': async c => { for (let i = 0; i < 6; i++) { c.S.tilt = i % 2 ? 2 : -2; c.leaf(i % 2 ? 12 : -12); await c.W(420); } c.S.tilt = 0; },
  },
  '犯困 · 睡觉': {
    '犯困': async c => { G.sleepy(c); G.nod(c, 3, 1700); },
    '睡觉': async c => { c.S.flatT = .32; G.sleep(c); G.breathe(c, .02, 2200); c.every(2900, () => c.part('Ear point', [{ rotate: '0deg' }, { rotate: '10deg' }, { rotate: '0deg' }], 260)); },
    '不情愿': async c => {
      c.S.flatT = .32; c.face('closed'); await c.W(400);
      c.S.flatT = 0; await c.pose('translateY(5%) scale(1.06, .94)', 500); await c.pose('none', 400);
      c.face('line'); c.look(c.P(120, 30).x, c.P(0, 30).y, 2); await c.W(1200); c.lookOff(); c.face('rest');
    },
  },
  '对周围': {
    '盯着笔': async c => {
      c.penShow(-80, 70); c.lookPen();
      c.loop(() => { c.pen && c.look(c.pen.pos.x, c.pen.pos.y); c.S.leaf = Math.sin(performance.now() / 200) * 8; });
      await c.write(-120, 80, 70, 2200); c.penOff(); await c.W(400);
    },
    '扑纸': async c => {
      const fl = c.flipPage();
      await c.W(150);
      c.face('squeeze');
      await c.T({ dx: 40, dur: 360, ease: ease, hop: t => -22 * Math.sin(Math.PI * t) });
      G.pawAt(c, 72, 60); await fl; c.face('rest');
    },
    '精神': async c => {
      c.night(true); await c.W(300);
      c.S.stT = .2; c.p.F.eyes.forEach(e => e.animate([{ scale: '1' }, { scale: '1.3' }], { duration: 300, fill: 'forwards' }));
      await c.W(700);
      for (let i = 0; i < 2; i++) { const q = c.p.randomSpot(160); await c.T({ ...q, dur: 380, ease: ease, hop: t => -6 * Math.abs(Math.sin(t * Math.PI * 3)) }); c.kick(.6); await c.W(250); }
      c.p.F.eyes.forEach(e => e.getAnimations().forEach(a => a.cancel()));
    },
  },
};

ACT.dog = {
  '出场': {
    '蹦进来': async c => {
      const [bx, by] = c.base, g = c.P(bx, by);
      await c.A([{ transform: 'translateY(0) scale(.3)', opacity: 0 }, { transform: 'translateY(-28%) scale(1)', opacity: 1, offset: .25 }, { transform: 'translateY(0)', offset: .45 },
        { transform: 'translateY(-16%)', offset: .65 }, { transform: 'translateY(0)', offset: .82 }, { transform: 'none' }], 720, 'ease-in-out');
      [[-26, 4], [24, -2], [-14, 12], [32, 10]].forEach(([dx, dy], i) => setTimeout(() => fx(FX.paw, g.x + dx * c.Z - 8 * c.Z, g.y + dy * c.Z - 8 * c.Z, { dur: 900, fn: t => ({ x: 0, y: 0, r: dx > 0 ? 18 : -18, s: pop(t), o: fade(t, .55) }) }), i * 90));
      c.leaf(50); c.sym('bone');
    },
    '叼骨头': async c => {
      const bone = c.prop('bone', 40, 58);
      const sync = () => bone.set({ x: c.p.center().x, y: c.S.y + 58 * c.Z + c.S.hop * c.Z });
      c.loop(sync);
      await G.walkIn(c, { dur: 1300, steps: 8, hop: 4 });
      c.loop(null);
      await bone.go({ x: c.P(62, 0).x, y: c.P(0, 66).y, r: 10 }, 300, t => t * t);
      c.leaf(40); c.face('happy', 800); await c.W(1200); bone.gone(400);
    },
  },
  '轻点': {
    '歪头': async c => { c.S.tilt = 14; c.leaf(30); await c.W(300); c.sym('q'); await c.W(900); c.S.tilt = 0; },
    '摇尾巴': async c => { c.face('happy'); c.loop(now => { c.S.tilt = Math.sin(now / 70) * 6; }); await c.W(1300); c.loop(null); c.S.tilt = 0; },
    '喷嚏': async c => {
      c.face('squeeze'); await c.pose('rotate(-8deg) translateY(-3%)', 350, 'ease-in');
      await c.pose('rotate(6deg) translateY(2%)', 100, 'ease-out'); c.kick(.8); c.leaf(60);
      const q = c.P(40, 50); for (let i = 0; i < 4; i++) { const a = rand(-.6, .6) + Math.PI / 2; fx(FX.drop, q.x, q.y, { dur: 500, fn: t => ({ x: Math.cos(a) * 20 * c.Z * t * (i % 2 ? 1 : -1), y: 14 * c.Z * t, s: .5, o: 1 - t }) }); }
      await c.pose('none', 300); c.face('rest');
    },
    '长嚎': async c => {
      c.S.tilt = -10; c.S.stT = .7; c.face('closed'); c.mouth(true);
      c.sym(['note', 'wave'], { hold: 1400 });
      await c.W(1300); c.mouth(false); c.S.tilt = 0; c.S.stT = 0; c.face('rest');
    },
    '送礼物': async c => {
      c.face('happy');
      const bone = c.prop('bone', 40, 58); bone.set({ s: 0 }); await bone.go({ s: 1 }, 200);
      await c.T({ dy: 10, dur: 400 });
      await bone.go({ y: bone.st.y + 14 * c.Z, r: -12 }, 260, t => t * t);
      await c.T({ dy: -10, dur: 400 });
      c.leaf(40); c.sym('heart'); await c.W(1400); bone.gone(400);
    },
  },
  '抚摸': {
    '转圈': async c => { c.face('happy'); c.S.drive = 'spin'; await G.spinInPlace(c, 1, 900); c.p.hearts(2); c.every(900, () => c.p.hearts()); },
    '翻肚皮': async c => {
      await G.spinInPlace(c, .5, 500); c.S.rot = 180; c.face('happy');
      c.loop(now => { c.S.rot = 180 + Math.sin(now / 200) * 6; });
      c.every(800, () => c.p.hearts());
    },
    '蹬腿': async c => {
      c.face('closed');
      c.every(160, () => { c.p.kick(.12, -.08); c.leaf(rand(-30, 30)); });
      c.S.tilt = 6;
    },
  },
  '拖动 · 甩出': {
    '乱蹬': async c => { c.S.drive = 'spin'; c.face('squeeze'); c.p.dragHook = () => c.p.kick(.05, -.05); if (c.sim) await c.holdDemo(); },
    '捡回来': async c => {
      const S = c.S, home = { x: S.x, y: S.y };
      c.face('happy');
      await G.throwTo(c, 360, 520, { hop: t => -4 * Math.abs(Math.sin(t * Math.PI * 4)) });
      c.leaf(40); await c.W(260);
      await c.T({ ...home, dur: 900, mode: 'throw', hop: t => -5 * Math.abs(Math.sin(t * Math.PI * 6)) });
      c.kick(-.6); c.p.hearts(2); c.face('happy', 700);
    },
    '叼树枝': async c => {
      const S = c.S, home = { x: S.x, y: S.y };
      c.face('happy');
      await G.throwTo(c, 460, 600, { hop: t => -4 * Math.abs(Math.sin(t * Math.PI * 4)) });
      c.leaf(40); await c.W(300);
      const twig = c.prop('twig', 40, 58);
      c.loop(() => twig.set({ x: c.p.center().x, y: S.y + 58 * c.Z + S.hop * c.Z }));
      await c.T({ ...home, dur: 1100, mode: 'throw', hop: t => -5 * Math.abs(Math.sin(t * Math.PI * 6)) });
      c.loop(null); c.kick(-.6); c.sym('heart');
      await twig.go({ y: twig.st.y + 10 * c.Z, x: twig.st.x + 16 * c.Z, r: 20 }, 300, t => t * t);
      await c.W(1400); twig.gone(400);
    },
  },
  '悬停': {
    '闻笔尖': async c => {
      c.penShow(80, 30); await c.penTo(56, 44, 600);
      for (let i = 0; i < 6; i++) { c.part('Nose', [{ scale: '1' }, { scale: '1.15 .9' }, { scale: '1' }], 140); c.p.kick(.04, -.04); await c.W(200); }
      c.leaf(30); await c.penTo(90, 20, 400);
    },
    '转头': async c => {
      c.penShow(100, 10);
      c.loop(() => { const q = c.pen.pos, cx = c.p.center().x; c.S.tilt = Math.max(-14, Math.min(14, (q.x - cx) / c.Z * .2)); c.look(q.x, q.y); });
      await c.penTo(-20, 10, 1300); await c.penTo(100, 0, 1300);
    },
    '等指令': async c => {
      c.penShow(90, 0); await c.penTo(56, -10, 600);
      c.S.stT = .2; c.look(c.pen.pos.x, c.pen.pos.y);
      c.loop(now => { c.S.leaf = Math.sin(now / 90) * 10; });
      await c.W(2000);
    },
  },
  '画 · 戳': {
    '追踪气味': async c => {
      const at = c.P(0, 0), d = 'M60 70C90 60 110 90 140 76S180 50 200 70';
      c.penShow(60, 60);
      await c.trace(d, 1200, { life: 4000 });
      c.penOff();
      await G.followPath(c, d, at, 2200, { hop: t => -2.4 * Math.abs(Math.sin(t * Math.PI * 14)), rot: t => 6 + Math.sin(t * Math.PI * 14) * 2 });
      c.loop(now => { c.S.tilt = Math.sin(now / 70) * 6; }); c.sym('bone'); await c.W(1000);
    },
    '坐下': async c => { await c.penTap(40, 20); c.penOff(); c.S.stT = .22; await c.W(200); c.loop(now => { c.S.leaf = Math.sin(now / 90) * 10; }); c.face('happy', 1400); await c.W(1600); },
    '扑球': async c => {
      c.penShow(130, 50);
      const at = c.P(0, 0);
      const ball = await c.trace(circleD(140, 56, 12), 600, { life: 0 });
      c.penOff();
      await c.T({ x: at.x + 100 * c.Z, y: at.y - 4 * c.Z, dur: 420, ease: ease, hop: t => -20 * Math.sin(Math.PI * t) });
      G.pawAt(c, 40, 66); c.kick(.6);
      fadeOut(ball, 500);
      c.face('happy', 900); await c.W(900);
    },
  },
  '离场': {
    '跑走了': async c => { c.S.leafT = -40; c.sym('ex'); await c.W(500); c.S.leafT = 0; await G.walkOut(c, 1, { dur: 800, steps: 8, hop: 5 }); },
    '刨坑': async c => {
      const [bx, by] = c.base;
      c.ink(`M${bx - 20} ${by + 2}Q${bx} ${by + 8} ${bx + 20} ${by + 2}`, { w: 1.6, dur: 300, life: 2600 });
      c.every(90, () => { const q = c.P(bx + rand(-10, 10), by - 2), a = -Math.PI / 2 + rand(-1.2, 1.2), v = rand(16, 30) * c.Z; fx(sticker(PROPS.dirt()[0], 9, 9), q.x, q.y, { dur: 600, fn: t => ({ x: Math.cos(a) * v * t, y: Math.sin(a) * v * t + 50 * c.Z * t * t, r: 300 * t, o: 1 - t * t }) }); });
      c.loop(now => { c.S.tilt = Math.sin(now / 60) * 4; });
      await G.sinkInto(c, 1600, 'ease-in');
    },
  },
  '走动': {
    '闻着走': async c => { await c.p.wander(); },
    '转圈': async c => { c.S.drive = 'spin'; await G.spinInPlace(c, 2, 1400); c.S.drive = null; c.kick(.5); },
  },
  '姿态': {
    '趴下': async c => { c.S.flatT = .3; c.S.leafT = 20; await c.W(1600); },
    '坐好': async c => { c.S.stT = .2; await c.W(1600); },
    '翻身': async c => { await G.spinInPlace(c, 1, 900); c.kick(.6); c.leaf(40); },
  },
  '小动作': {
    '挠耳朵': async c => { c.face('closed'); c.S.tilt = 10; for (let i = 0; i < 10; i++) { c.leaf(i % 2 ? 30 : -10); c.p.kick(.06, -.04); await c.W(110); } c.S.tilt = 0; c.face('rest'); },
    '追尾巴': async c => { c.face('squeeze'); c.S.drive = 'spin'; await G.spinInPlace(c, 3, 1500); c.S.drive = null; c.face('dizzy', 900); await c.W(900); },
    '叹气': async c => {
      c.face('closed'); c.S.flatT = .1; await c.W(400);
      const q = c.P(40, 54); fx(FX.wisp, q.x, q.y, { dur: 1100, fn: t => ({ x: -10 * c.Z * t, y: 6 * c.Z * t, s: .7 + t * .4, o: 1 - t }) });
      c.S.flatT = .25; await c.W(1200); c.S.flatT = 0; c.face('rest');
    },
  },
  '犯困 · 睡觉': {
    '犯困': async c => { c.S.flatT = .28; G.sleepy(c); c.S.leafT = 20; },
    '睡觉': async c => {
      c.p.poseEl.style.transformOrigin = '50% 70%';
      await c.pose('rotate(-70deg) translate(-4%, 6%)', 800, 'ease-in-out');
      G.sleep(c); c.every(1700, () => { for (let i = 0; i < 3; i++) setTimeout(() => c.p.kick(.08, -.05), i * 110); });
    },
    '摇尾巴': async c => {
      c.poseNow('rotate(-70deg) translate(-4%, 6%)', { transformOrigin: '50% 70%' });
      await c.pose('none', 300, 'cubic-bezier(.3,1.5,.5,1)');
      c.face('happy'); c.leaf(50); c.loop(now => { c.S.tilt = Math.sin(now / 60) * 7; });
      await c.W(1200); c.loop(null); c.S.tilt = 0;
    },
  },
  '对周围': {
    '陪你写': async c => {
      const write = c.write(-120, 70, 70, 2400);
      await c.W(400);
      await c.T({ dx: -14, dur: 600 }); c.S.flatT = .3; c.lookPen();
      await write; c.penOff(); await c.W(1200);
    },
    '竖耳朵': async c => { await c.flipPage(); c.S.leafT = -45; c.face('rest'); c.sym('ex'); await c.W(1600); c.S.leafT = 0; },
  },
};
ACT.dog['对周围']['没人理'] = async c => {
  const S = c.S, home = { x: S.x, y: S.y };
  c.face('line'); await c.W(700);
  await G.walkOut(c, 1, { dur: 900, steps: 8, hop: 3 });
  await c.W(500);
  const bone = c.prop('bone', 40, 58);
  c.loop(() => bone.set({ x: c.p.center().x, y: S.y + 58 * c.Z + S.hop * c.Z }));
  await c.T({ ...home, dur: 1000, free: 1, ease: t => 1 - Math.pow(1 - t, 2), hop: t => -3 * Math.abs(Math.sin(t * Math.PI * 8)) });
  c.loop(null);
  await bone.go({ x: c.P(70, 0).x, y: c.P(0, 66).y, r: 14 }, 300, t => t * t);
  c.S.tilt = 10; c.face('happy'); await c.W(1800); c.S.tilt = 0; bone.gone(400);
};

ACT.bird = {
  '出场': {
    '飞下来': async c => {
      const S = c.S, c0 = c.p.center();
      S.drive = 'flap';
      await c.A([{ transform: 'translateY(-160%) rotate(-12deg)', opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'translateY(-40%) rotate(10deg)', offset: .5 },
        { transform: 'translateY(-8%) rotate(-6deg)', offset: .78 }, { transform: 'none' }], 1000, 'ease-out');
      S.drive = null; c.kick(.7);
      for (let i = 0; i < 4; i++) { c.S.tilt = i % 2 ? -6 : 6; await c.W(70); }
      c.S.tilt = 0;
      fx(FX.feather, c0.x + 6 * c.Z, S.y + 30 * c.Z, { dur: 1600, fn: t => ({ x: Math.sin(t * 6) * 10 * c.Z, y: 36 * c.Z * t, r: Math.sin(t * 6) * 35, o: fade(t, .65) }) });
    },
    '跟着落叶': async c => {
      const S = c.S, home = { x: S.x, y: S.y };
      S.y -= 200 * c.Z;
      const lf = c.prop('leafy', 70, 10);
      let k = 0;
      c.loop(() => { lf.set({ x: c.p.center().x + 34 * c.Z + Math.sin(k / 9) * 8 * c.Z, y: S.y + 30 * c.Z, r: Math.sin(k / 9) * 40 }); k++; });
      await c.T({ ...home, dur: 2200, ease: t => t, free: 1, rot: t => Math.sin(t * Math.PI * 4) * 14, tick: t => { S.x = home.x + Math.sin(t * Math.PI * 4) * 14 * c.Z; } });
      c.loop(null); c.kick(.6);
      await lf.go({ y: c.P(0, 70).y, r: 80 }, 700); lf.gone(600);
    },
  },
  '轻点': {
    '炸毛': async c => { c.S.puffT = 1.2; c.face('squeeze', 400); c.leaf(-36); await c.W(300); c.sym('heart'); await c.W(500); c.S.puffT = 1; },
    '歪头': async c => { c.S.tilt = c.S.dir * 14; await c.W(700); c.S.tilt = -c.S.dir * 6; await c.W(300); c.S.tilt = 0; },
    '扑翅': async c => { c.S.drive = 'flap'; c.p.jump(14, 420); await c.W(500); c.S.drive = null; },
    '绕一圈': async c => {
      const S = c.S, x0 = S.x, y0 = S.y, R = 50 * c.Z;
      S.drive = 'flap';
      await c.T({ dur: 1600, ease: t => t, tick: t => { const a = t * Math.PI * 2; S.x = x0 + Math.sin(a) * R; S.y = y0 - (1 - Math.cos(a)) * R * .7; S.dir = Math.cos(a) > 0 ? 1 : -1; } });
      S.drive = null; S.x = x0; S.y = y0; S.dir = 1; c.kick(.7);
    },
    '种子': async c => { c.p.kick(.4, -.2); await c.W(120); G.seedOut(c, 'seed', [c.S.dir > 0 ? 72 : 8, 40], [c.S.dir > 0 ? 92 : -12, 72]); c.face('happy', 600); await c.W(800); },
  },
  '抚摸': {
    '哼歌': async c => { c.face('happy'); c.p.notes(); c.every(600, () => c.p.notes()); c.S.drive = 'crest'; },
    '毛球': async c => { c.S.puffT = 1.22; c.face('closed'); c.S.flatT = .1; },
    '睡着': async c => { c.S.puffT = 1.12; c.face('closed'); c.p.zzz(); c.every(2400, () => c.p.zzz()); },
  },
  '拖动 · 甩出': {
    '乱扑': async c => { c.S.drive = 'flap'; c.face('squeeze'); c.p.dragHook = () => Math.random() < .04 && c.p.sparkles(1); if (c.sim) await c.holdDemo(); },
    '滑翔': async c => {
      const S = c.S, { W, H } = c.p.bounds();
      c.p.face2(S.x + c.v.x); S.leafT = -40;
      await c.T({ x: Math.max(0, Math.min(W, S.x + c.v.x * 260)), y: Math.min(H, S.y + 40 * c.Z), dur: 1700, ease: t => t, mode: 'throw', rot: t => S.dir * (8 - 12 * t) });
      S.leafT = 0; c.kick(.8);
    },
    '往上甩': async c => {
      const S = c.S, x0 = S.x, y0 = S.y, R = 60 * c.Z;
      S.drive = 'flap';
      await c.T({ y: y0 - 80 * c.Z, dur: 400, ease: ease, mode: 'throw' });
      await c.T({ dur: 1500, ease: t => t, mode: 'throw', tick: t => { const a = t * Math.PI * 2; S.x = x0 + Math.sin(a) * R; S.y = y0 - 80 * c.Z + (1 - Math.cos(a)) * R * .3; S.dir = Math.cos(a) > 0 ? 1 : -1; } });
      await c.T({ x: x0, y: y0, dur: 500, mode: 'throw' });
      S.drive = null; c.kick(.7);
    },
  },
  '悬停': {
    '歪头看': async c => {
      c.penShow(100, 0);
      c.loop(() => { const q = c.pen.pos, cx = c.p.center().x; c.S.tilt = q.x > cx ? 12 : -12; c.S.dir = q.x > cx ? 1 : -1; });
      await c.penTo(-20, 10, 900); await c.penTo(100, 0, 900); await c.penTo(-10, -10, 700);
    },
    '想站上去': async c => {
      c.penShow(130, -10); await c.penTo(110, -20, 500);
      const q = c.pen.pos, home = { x: c.S.x, y: c.S.y };
      c.S.drive = 'flap';
      await c.T({ x: q.x - 40 * c.Z, y: q.y - 66 * c.Z, dur: 500, hop: t => -10 * Math.sin(Math.PI * t) });
      c.S.drive = null;
      await c.penTo(140, 20, 300);
      c.face('squeeze', 400); c.S.drive = 'flap';
      await c.T({ ...home, dur: 600 }); c.S.drive = null;
    },
    '吓一跳': async c => {
      c.penShow(140, 20); await c.penTo(70, 20, 220);
      c.S.puffT = .82; c.face('squeeze'); c.kick(-.8);
      await c.penTo(150, -10, 260); await c.W(900); c.S.puffT = 1; c.face('rest');
    },
  },
  '画 · 戳': {
    '停在线上': async c => {
      const at = c.P(0, 0);
      c.penShow(90, -40);
      await c.trace('M84 -30Q120 -34 160 -29', 700, { life: 4200, w: 1.8 });
      c.penOff();
      c.S.drive = 'flap';
      const [bx, by] = c.base;
      await c.T({ x: at.x + (122 - bx) * c.Z, y: at.y + (-31 - by) * c.Z, dur: 900, hop: t => -16 * Math.sin(Math.PI * t) });
      c.S.drive = null; c.kick(.6); c.face('happy', 700);
      c.loop(now => { c.S.tilt = Math.sin(now / 400) * 3; });
      await c.W(2200);
    },
    '啄点点': async c => {
      const at = c.P(0, 0), pts = [[110, 70], [134, 66], [156, 72]];
      const dots = [];
      for (const [x, y] of pts) dots.push(await c.trace(`M${x} ${y}l.4 .4`, 100, { life: 6000, w: 2.6 }));
      c.penOff();
      const [bx, by] = c.base;
      for (let i = 0; i < 3; i++) {
        const [x, y] = pts[i];
        c.S.dir = 1;
        await c.T({ x: at.x + (x - 22 - bx + 40) * c.Z - 40 * c.Z, y: at.y + (y - by) * c.Z, dur: 420, hop: t => -10 * Math.sin(Math.PI * t) });
        await c.A([{ transform: 'none' }, { transform: 'rotate(22deg) translate(6%, 4%)', offset: .5 }, { transform: 'none' }], 260);
        dots[i] && dots[i].remove();
      }
      c.face('happy', 600); c.p.notes();
    },
    '鸟巢': async c => {
      const at = c.P(0, 0);
      c.penShow(0, 70);
      const nest = await c.trace(circleD(41, 70, 26, 8, 0), 800, { life: 0, w: 1.8, under: 1 });
      c.penOff();
      c.S.drive = 'flap';
      await c.T({ dy: -20, dur: 300 }); await c.T({ dy: 26, dur: 400 });
      c.S.drive = null;
      c.p.poseEl.style.clipPath = 'inset(-30% -30% 18% -30%)';
      const front = c.ink(`M15 72Q41 82 67 72`, { w: 1.8, at: c.P(0, 0), life: 0, top: 1 });
      c.S.puffT = 1.12; c.face('happy'); await c.W(2400);
      fadeOut(front, 400); fadeOut(nest, 400); c.p.poseEl.style.clipPath = ''; c.S.puffT = 1;
      await c.T({ dy: -6, dur: 300 });
    },
  },
  '离场': {
    '飞走': async c => {
      const c0 = c.p.center(), S = c.S;
      S.drive = 'flap';
      fx(FX.feather, c0.x, S.y + 30 * c.Z, { dur: 2200, fn: t => ({ x: Math.sin(t * 6) * 12 * c.Z, y: 60 * c.Z * t, r: Math.sin(t * 6) * 35, o: fade(t, .7) }) });
      await c.T({ x: S.x + 60 * c.Z, y: -120 * c.Z, dur: 1200, ease: t => t * t, free: 1, rot: t => Math.sin(t * Math.PI * 6) * 10 });
    },
    '一跳不见': async c => {
      for (let i = 0; i < 2; i++) { c.p.jump(10, 300); await c.W(360); }
      c.S.drive = 'flap';
      for (let i = 0; i < 3; i++) { const q = c.P(40 + rand(-20, 20), 40); fx(FX.feather, q.x, q.y, { dur: 1400, fn: t => ({ x: Math.sin(t * 6 + i) * 10 * c.Z, y: 40 * c.Z * t, r: 60 * t, o: fade(t, .6) }) }); }
      await c.A([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-30%) scale(0)', opacity: 0 }], 260, 'ease-in', c.p.animEl, { fill: 'forwards' });
    },
  },
  '走动': {
    '蹦蹦跳': async c => {
      const q = c.p.randomSpot(150), n = Math.max(2, Math.round(Math.hypot(q.x - c.S.x, q.y - c.S.y) / (34 * c.Z)));
      c.p.face2(q.x);
      await c.T({ ...q, dur: n * 280, ease: t => t, hop: t => -10 * Math.abs(Math.sin(n * Math.PI * t)) });
      c.kick(.6);
    },
    '短飞': async c => { const q = c.p.randomSpot(170); c.p.face2(q.x); c.S.drive = 'flap'; await c.T({ ...q, dur: 900, hop: t => -26 * Math.sin(Math.PI * t) }); c.S.drive = null; c.kick(.6); },
  },
  '姿态': {
    '蹲成球': async c => { c.S.puffT = 1.15; c.S.flatT = .12; await c.W(2000); },
    '伸脖子': async c => { c.S.stT = .45; for (const s of [1, -1, 1]) { c.S.dir = s; c.S.tilt = s * 6; await c.W(500); } c.S.tilt = 0; c.S.stT = 0; },
  },
  '小动作': {
    '理羽毛': async c => {
      await c.pose(`rotate(${-c.S.dir * 22}deg)`, 300);
      for (let i = 0; i < 5; i++) { c.leaf(i % 2 ? 26 : -26); await c.W(150); }
      const q = c.P(36, 44); fx(FX.feather, q.x, q.y, { dur: 1400, fn: t => ({ x: 10 * c.Z * Math.sin(t * 5), y: 26 * c.Z * t, r: 60 * Math.sin(t * 4), o: fade(t, .6) }) });
      await c.pose('none', 300);
    },
    '啄纸面': async c => { for (let i = 0; i < 2; i++) { await c.A([{ transform: 'none' }, { transform: `rotate(${c.S.dir * 26}deg) translate(${c.S.dir * 4}%, 6%)`, offset: .5 }, { transform: 'none' }], 300); } },
    '哼一段': async c => { c.face('happy'); for (let i = 0; i < 3; i++) { c.p.notes(); c.S.tilt = i % 2 ? -5 : 5; await c.W(400); } c.S.tilt = 0; c.sym(['note', 'note']); },
  },
  '犯困 · 睡觉': {
    '犯困': async c => { G.sleepy(c); c.S.puffT = 1.08; G.nod(c, 4, 1500); },
    '睡觉': async c => { c.S.puffT = 1.14; c.S.flatT = .08; G.sleep(c); G.breathe(c, .025, 2000); },
    '惊醒': async c => {
      c.S.puffT = 1.3; c.kick(.8); c.face('squeeze', 300);
      for (let i = 0; i < 3; i++) { const q = c.P(40 + rand(-20, 20), 40); fx(FX.feather, q.x, q.y, { dur: 1200, fn: t => ({ x: (i - 1) * 12 * c.Z * t, y: -10 * c.Z * t + 30 * c.Z * t * t, r: 80 * t, o: fade(t, .6) }) }); }
      await c.W(300); c.S.puffT = 1; c.sym('q'); await c.W(600);
    },
  },
  '对周围': {
    '站上笔迹': async c => {
      const at = c.P(0, 0);
      await c.write(-130, -20, 80, 1800); c.penOff();
      const [bx, by] = c.base;
      c.S.drive = 'flap'; c.S.dir = -1;
      await c.T({ x: at.x + (-90 - bx) * c.Z, y: at.y + (-24 - by) * c.Z, dur: 1000, hop: t => -18 * Math.sin(Math.PI * t) });
      c.S.drive = null; c.kick(.6); c.face('happy', 800); await c.W(1600);
    },
    '惊飞': async c => {
      const fl = c.flipPage();
      c.S.drive = 'flap'; c.face('squeeze');
      const y0 = c.S.y;
      await c.T({ dy: -50, dur: 400, ease: ease }); await fl;
      await c.T({ y: y0, dur: 700 }); c.S.drive = null; c.kick(.6); c.face('rest');
    },
    '早上': async c => {
      c.night(false); await c.W(300);
      c.face('happy');
      for (let i = 0; i < 6; i++) { c.p.notes(); c.S.tilt = i % 2 ? -6 : 6; c.S.stT = .2; await c.W(300); }
      c.S.tilt = 0; c.S.stT = 0; c.sym(['note', 'note', 'note']);
    },
  },
};

/* 冰块: a jelly ice bar. Everything is squash and wobble; the googly pupils do the acting. */
const ICE = {
  body: '#9AD8F5', water: '#c9ecfc',
  // a white frost skin over the body, kept until the returned remover runs
  frost(c) {
    const o = c.over('');
    const b = c.parts('Body')[0];
    if (b) { const f = b.cloneNode(); Object.assign(f.style, { opacity: '' }); f.removeAttribute('data-part'); f.setAttribute('fill', '#fff'); f.setAttribute('stroke', 'none'); f.setAttribute('opacity', '.55'); o.appendChild(f); }
    o.insertAdjacentHTML('beforeend', [[30, 20, 2.6], [50, 52, 2.2], [28, 58, 1.8], [52, 18, 1.6]].map(([x, y, r]) =>
      `<path d="M${x} ${y - r}V${y + r}M${x - r * .87} ${y - r / 2}L${x + r * .87} ${y + r / 2}M${x - r * .87} ${y + r / 2}L${x + r * .87} ${y - r / 2}" stroke="#7dd3fc" stroke-width=".9" stroke-linecap="round"/>`).join(''));
    o.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, fill: 'forwards' });
    c.p.cleanups.push(() => o.remove());
    return () => fadeOut(o, 500);
  },
  // morph named parts towards target paths (Figma states); set(k), k may overshoot past 0..1
  morph(c, map) {
    const N = 140, host = ICE.host || (ICE.host = document.body.appendChild(svgEl('svg', { width: 0, height: 0, style: 'position:absolute;left:-9px' })));
    const probe = svgEl('path'); host.appendChild(probe);
    const sample = d => {
      probe.setAttribute('d', d);
      const L = probe.getTotalLength(), closed = /z\s*$/i.test(d), pts = [];
      for (let i = 0; i < N; i++) { const q = probe.getPointAtLength(L * i / (closed ? N : N - 1)); pts.push([q.x, q.y]); }
      return { pts, closed };
    };
    const items = Object.entries(map).flatMap(([name, d]) => c.parts(name).filter(el => el.getAttribute('d')).map(el => ({ el, d0: el.getAttribute('d'), A: sample(el.getAttribute('d')), B: sample(d) })));
    probe.remove();
    const set = k => items.forEach(({ el, A, B }) => el.setAttribute('d', 'M' + A.pts.map(([x, y], i) => `${(x + (B.pts[i][0] - x) * k).toFixed(2)} ${(y + (B.pts[i][1] - y) * k).toFixed(2)}`).join('L') + (A.closed ? 'Z' : '')));
    const reset = () => items.forEach(({ el, d0 }) => el.setAttribute('d', d0));
    c.p.cleanups.push(reset);
    return { set, reset };
  },
  // shift both eyes (svg units) with the morph
  eyesBy(c, dy) {
    const eyes = c.parts('Eye');
    c.p.cleanups.push(() => eyes.forEach(e => { e.style.translate = ''; }));
    return k => eyes.forEach(e => { e.style.translate = `0px ${(dy * k).toFixed(2)}px`; });
  },
  // Figma states, fitted to the current body (x 23–57, y 10–70)
  PINCH: {
    Body: 'M34 10H46C53 10 57 14 57 21C57 30 52.5 35 52.5 40C52.5 45 57 50 57 59C57 66 53 70 46 70H34C27 70 23 66 23 59C23 50 27.5 45 27.5 40C27.5 35 23 30 23 21C23 14 27 10 34 10Z',
    Glow: 'M30 50C31.5 47.5 48.5 47.5 50 50C52 54 52 60 50 63C45 65 35 65 30 63C28 60 28 54 30 50Z',
    'Top face': 'M28.5 16C31.5 13.5 48.5 13.5 51.5 16C52.5 19 50.5 20.8 47 21.2H33C29.5 20.8 27.5 19 28.5 16Z',
    Shade: 'M29 65.6C36 67 44 67 51 65.6',
    Shine: 'M27.4 23C27.2 26.5 27.9 29.5 28.9 31.5',
    'Shine dot': 'M28.6 58.3C29.3 58.3 29.9 57.7 29.9 57C29.9 56.3 29.3 55.7 28.6 55.7C27.9 55.7 27.3 56.3 27.3 57C27.3 57.7 27.9 58.3 28.6 58.3Z',
    Mouth: 'M40 36.3C41 36.3 41.9 37.3 41.9 38.5C41.9 39.7 41 40.7 40 40.7C39 40.7 38.1 39.7 38.1 38.5C38.1 37.3 39 36.3 40 36.3',
  },
  MELT: {
    Body: 'M35 14H45C52 14 56 17.5 56.5 24C57 32 57 40 56.5 48C56.4 51 57.5 54 59.5 57C61.5 60.5 64 62.5 64 65.5C64 68.5 60 70 54 70H26C20 70 16 68.5 16 65.5C16 62.5 18.5 60.5 20.5 57C22.5 54 23.6 51 23.5 48C23 40 23 32 23.5 24C24 17.5 28 14 35 14Z',
    Glow: 'M28 33C28 30 30 28 34 28H46C50 28 52 30 52 33V51C52 54 50 56 46 56H34C30 56 28 54 28 51V33Z',
    'Top face': 'M30 20C33 17.5 47 17.5 50 20C51 23 49 25 46 25.5H34C31 25 29 23 30 20Z',
    Shade: 'M20 66.6C32 68.2 48 68.2 60 66.6',
    Shine: 'M27.6 31C27.1 37 27.1 43 27.6 49',
    'Shine dot': 'M51.5 32.3C52.2 32.3 52.8 31.7 52.8 31C52.8 30.3 52.2 29.7 51.5 29.7C50.8 29.7 50.2 30.3 50.2 31C50.2 31.7 50.8 32.3 51.5 32.3Z',
    Mouth: 'M37.5 49.6C39 48.2 41 48.2 42.5 49.6',
  },
  // a puddle on the paper under the pet; grow → fn(t) in 0..1
  puddle(c) {
    const [bx, by] = c.base, q = c.P(bx, by);
    const g = svgEl('g', { transform: `translate(${q.x} ${q.y + 1.5 * c.Z}) scale(${c.Z})` });
    const e = svgEl('path', { d: 'M-26 0C-26-4 -13-5 0-5S26-4 26 0 13 5 0 5-26 4-26 0Z', fill: ICE.water, stroke: INK, 'stroke-width': 1.6 });
    g.appendChild(e); inkLayer.appendChild(g);
    c.p.cleanups.push(() => g.isConnected && fadeOut(g, 300));
    const set = k => e.setAttribute('transform', `scale(${Math.max(.01, k)}, ${Math.max(.01, .5 + k * .5)})`);
    set(0);
    return { g, set };
  },
  // a short wobble of the page position, so the pupils rattle from real inertia
  async rattle(c, ms = 900, amp = 3, hz = 22) {
    const S = c.S, x0 = S.x, t0 = performance.now();
    c.loop(now => { const t = (now - t0) / ms; S.x = x0 + (t < 1 ? Math.sin(t * hz) * amp * c.Z * (1 - t) : 0); });
    await c.W(ms); c.loop(null); S.x = x0;
  },
  async squirmTo(c, q, n = 3, ms = 560) {
    const S = c.S;
    await c.T({ ...q, dur: n * ms, ease: t => { const k = t * n, i = Math.min(n - 1, Math.floor(k)); return (i + inOut(Math.min(1, (k - i) * 1.5))) / n; },
      tick: t => { const f = (t * n) % 1; S.stT = f < .55 ? Math.sin(f / .55 * Math.PI) * .45 : 0; S.flatT = f >= .55 ? Math.sin((f - .55) / .45 * Math.PI) * .3 : 0; } });
    S.stT = 0; S.flatT = 0; c.kick(.3);
  },
  // flat impact on landing: squash hard, spring back with a little jiggle
  splat(c, k = 1) {
    c.S.flat = .9 * k; c.S.flatT = 0; c.kick(.5 * k); c.dust(1); c.spin(700 * k);
  },
  bubbles(c, n = 6) {
    const o = c.over('');
    for (let i = 0; i < n; i++) {
      const x = rand(29, 51), r = rand(1.2, 2.4), b = svgEl('circle', { cx: x, cy: 64, r, fill: '#e8f7fe', stroke: '#62B5DD', 'stroke-width': 1 });
      o.appendChild(b);
      b.animate([{ transform: 'translate(0, 0)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: `translate(${rand(-3, 3)}px, -46px)`, opacity: 1, offset: .9 }, { transform: `translate(${rand(-3, 3)}px, -50px)`, opacity: 0 }],
        { duration: rand(1200, 1700), delay: i * 220, easing: 'ease-in', fill: 'both' });
    }
    c.p.cleanups.push(() => o.remove());
    setTimeout(() => o.remove(), n * 220 + 1800);
  },
  chill(c, n = 3) {
    const h = c.p.head();
    const wisp = FX.wisp.replace(/#a5b4fc/g, '#7dd3fc');
    for (let i = 0; i < n; i++) setTimeout(() => fx(wisp, h.x - 6 * c.Z + rand(-6, 6) * c.Z, h.y - 6 * c.Z, { dur: 1500, fn: t => ({ x: Math.sin(t * 6 + i) * 4 * c.Z, y: -26 * c.Z * t, s: .6 + t * .5, r: -90 + Math.sin(t * 5) * 20, o: fade(t, .5) }) }), i * 260);
  },
  snowfall(c, n = 6) {
    const q = c.P(40, 30);
    for (let i = 0; i < n; i++) fx(FX.snow, q.x + rand(-18, 14) * c.Z, q.y + rand(-8, 20) * c.Z, { dur: 900, fn: t => ({ x: rand(-1, 1) * c.Z, y: 30 * c.Z * t * t, r: 120 * t, s: .7, o: 1 - t }) });
  },
};

ACT.ice = {
  '出场': {
    '掉下来': async c => {
      const S = c.S, home = { x: S.x, y: S.y };
      S.y = home.y - 260 * c.Z; S.stT = .35;
      await c.T({ ...home, dur: 520, ease: t => t * t, free: 1 });
      S.stT = 0; ICE.splat(c, 1.1);
      await c.W(1300);
    },
    '滑进来': async c => {
      const S = c.S, home = { x: S.x, y: S.y };
      S.x = -90 * c.Z;
      await ICE.squirmTo(c, home, 4, 480);
      for (let i = 0; i < 3; i++) { S.sx = 1.08; S.sy = .93; await c.W(160); }
      c.spin(600); await c.W(700);
    },
  },
  '轻点': {
    '捏一下': async c => {
      const m = ICE.morph(c, ICE.PINCH), eyes = ICE.eyesBy(c, -4.5), mouth = c.parts('Mouth')[0];
      const sq = c.over(`<path d="M18.5 37L22.5 38.8M18.5 43L22.5 41.2M61.5 37L57.5 38.8M61.5 43L57.5 41.2" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>`);
      sq.style.opacity = 0;
      const t0 = performance.now(), hold = 900, back = 650;
      c.loop(now => {
        const t = now - t0;
        const k = t < 140 ? ease(t / 140) : t < hold ? 1 + Math.sin((t - 140) / 60) * .04 * (1 - (t - 140) / (hold - 140)) : t < hold + back ? (u => Math.cos(u * Math.PI * 1.5) * (1 - u))((t - hold) / back) : 0;
        m.set(k); eyes(Math.max(0, k)); sq.style.opacity = Math.max(0, Math.min(1, k * 1.4));
        if (mouth) mouth.setAttribute('fill', k > .5 ? INK : 'none');
      });
      await c.W(hold + back + 50);
      c.loop(null); m.reset(); eyes(0); sq.remove(); mouth && mouth.removeAttribute('fill');
    },
    '眼珠乱转': async c => { c.kick(.5); c.spin(1500); await c.W(1500); c.face('dizzy', 800); await c.W(900); },
    '弹一弹': async c => {
      for (const h of [16, 8]) {
        c.S.stT = .3;
        await c.T({ dur: 200 + h * 14, hop: t => -h * Math.sin(Math.PI * t) });
        c.S.stT = 0; ICE.splat(c, h / 18);
        await c.W(140);
      }
    },
    '变冷饮': async c => {
      const parts = n => c.parts(n), tint = [];
      const paint = (n, prop, v) => parts(n).forEach(e => { e.style.transition = 'fill .5s, stroke .5s, opacity .4s'; e.style[prop] = v; tint.push(e); });
      const m = ICE.morph(c, { Mouth: 'M35.6 45.4L37.8 44L40 45.4L42.2 44L44.4 45.4' });
      c.p.cleanups.push(() => tint.forEach(e => { e.style.fill = e.style.stroke = e.style.opacity = ''; }));
      c.kick(.6); c.spin(900);
      paint('Body', 'fill', '#E2F3FB'); paint('Glow', 'fill', '#E2F3FB'); paint('Top face', 'fill', '#F6FCFF');
      paint('Shade', 'stroke', '#9ED2EA'); paint('Shine', 'opacity', 0); paint('Shine dot', 'opacity', 0);
      m.set(1);
      const ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#8CCBE6" stroke-width="1.2"/>`;
      const glass = c.over(`<path d="M53 28C53.5 36 53.5 44 53 52" stroke="#9ED2EA" stroke-width="2.2" stroke-linecap="round"/>` +
        ring(29.2, 57.4, 2.3) + ring(33.9, 61.3, 1.4) + ring(49.2, 53.9, 1.8) + ring(46.7, 60.6, 2.6));
      const straw = c.over(`<g class="straw"><path d="M45 19 51 5 58 2" stroke="${INK}" stroke-width="6.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` +
        `<path d="M45 19 51 5 58 2" stroke="#fff" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>` +
        `<path d="M45 19 51 5 58 2" stroke="#FF8FA3" stroke-width="3.8" stroke-dasharray="2.6 2.6" stroke-linejoin="round" fill="none"/></g>`);
      const lemon = c.over(`<g class="lemon" style="transform-origin:25px 13px">` +
        `<circle cx="25" cy="13" r="8.6" fill="#FFE066" stroke="${INK}" stroke-width="1.6"/><circle cx="25" cy="13" r="6.6" fill="#FFF6C2"/>` +
        [0, 60, 120, 180, 240, 300].map(a => `<path d="M25 13 ${(25 + 6.2 * Math.cos(a * Math.PI / 180)).toFixed(2)} ${(13 + 6.2 * Math.sin(a * Math.PI / 180)).toFixed(2)}" stroke="#F4C430" stroke-width="1" stroke-linecap="round"/>`).join('') +
        `<circle cx="25" cy="13" r="1" fill="#F4C430"/></g>`);
      straw.animate([{ transform: 'translate(-3px, -14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.3,1.3,.5,1)' });
      lemon.querySelector('.lemon').animate([{ transform: 'scale(0) rotate(-90deg)' }, { transform: 'none' }], { duration: 480, delay: 160, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' });
      // fizz: bubbles rise through the glass and pop under the top face
      c.every(260, () => {
        const x = 28 + Math.random() * 24, r = .8 + Math.random() * 1.2;
        const b = svgEl('circle', { cx: x, cy: 63, r, fill: '#fff', stroke: '#8CCBE6', 'stroke-width': 1 });
        glass.appendChild(b);
        b.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: `translate(${(Math.random() - .5) * 4}px, -${38 + Math.random() * 6}px)`, opacity: 1, offset: .9 }, { transform: `translateY(-44px) scale(1.4)`, opacity: 0 }], { duration: 1600 + Math.random() * 700, easing: 'ease-in' }).onfinish = () => b.remove();
      });
      await c.W(5200);
      [straw, lemon].forEach(o => fadeOut(o, 300)); fadeOut(glass, 400);
      tint.forEach(e => { e.style.fill = e.style.stroke = e.style.opacity = ''; });
      m.reset(); c.kick(.4); await c.W(500);
    },
    '冒气泡': async c => { ICE.bubbles(c, 7); c.face('happy', 1800); await c.W(2200); },
  },
  '抚摸': {
    '软塌塌': async c => { c.face('closed'); c.S.flatT = .45; c.loop(now => { c.S.flatT = .42 + Math.sin(now / 500) * .05; }); },
    '揉面团': async c => {
      c.face('happy');
      c.Af([{ transform: 'none' }, { transform: 'skewX(9deg) scale(1.08, .94)' }, { transform: 'none' }, { transform: 'skewX(-9deg) scale(1.08, .94)' }, { transform: 'none' }], 1100, 'ease-in-out', c.p.animEl, { iterations: Infinity });
    },
    '快化了': async c => {
      const m = ICE.morph(c, ICE.MELT), eyes = ICE.eyesBy(c, 4);
      const sweat = c.over(`<path d="M61.6 14C60 17 59.3 18.6 59.3 20C59.3 21.7 60.4 22.8 61.8 22.8C63.2 22.8 64.3 21.7 64.3 20C64.3 18.6 63.4 17 61.6 14Z" fill="#BDE8FB" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`);
      sweat.style.opacity = 0;
      c.gaze(0, 1);
      const t0 = performance.now(), sag = 1300, hold = 2400, back = 900;
      c.loop(now => {
        const t = now - t0;
        const k = t < sag ? inOut(t / sag) : t < sag + hold ? 1 + Math.sin((t - sag) / 170) * .035 : t < sag + hold + back ? 1 - ease((t - sag - hold) / back) : 0;
        m.set(k); eyes(k);
        sweat.style.opacity = Math.max(0, Math.min(1, (k - .5) * 2));
        sweat.style.transform = `translateY(${(Math.max(0, t - sag) / 400 % 1 * 1.5).toFixed(2)}px)`;
      });
      await c.W(sag + hold + back + 50);
      c.loop(null); m.reset(); eyes(0); sweat.remove(); c.gaze(); c.kick(.4); c.face('happy', 900);
    },
  },
  '拖动 · 甩出': {
    '拉长条': async c => {
      c.S.stT = .9; c.gaze(0, 1); c.mouth(true);
      c.p.dragHook = v => { c.S.stT = .9 + Math.min(.2, Math.abs(v.y) * .15); };
      if (c.sim) { await c.holdDemo(); c.S.stT = 0; c.gaze(); c.mouth(false); }
    },
    '啪叽': async c => {
      c.S.stT = .3;
      await G.throwTo(c, 240, 480);
      c.S.stT = 0; ICE.splat(c, 1.2); c.face('squeeze', 600);
      await c.W(500);
      for (const h of [8, 4]) { await c.T({ dur: 300, hop: t => -h * Math.sin(Math.PI * t) }); ICE.splat(c, h / 12); }
      await c.W(500);
    },
    '滑出去': async c => {
      const S = c.S, { W, H } = c.p.bounds();
      const p0 = await G.throwTo(c, 140, 320);
      ICE.splat(c, .6);
      const k = 200 / (Math.hypot(c.v.x, c.v.y) || 1), x = Math.max(0, Math.min(W, p0.x + c.v.x * k)), y = Math.max(0, Math.min(H, p0.y + c.v.y * k * .4));
      const [bx, by] = c.base, a = c.P(bx, by);
      c.ink(`M0 0L${(x - p0.x) / c.Z} ${(y - p0.y) / c.Z}`, { w: 1.2, col: '#bae6fd', dur: 1300, life: 1200, at: { x: a.x, y: a.y + 2 * c.Z } });
      S.flatT = .15;
      await c.T({ x, y, dur: 1400, ease: t => 1 - Math.pow(1 - t, 3), rot: t => -Math.sign(c.v.x || 1) * 7 * Math.sin(Math.PI * Math.min(1, t * 1.3)) });
      S.flatT = 0; c.kick(.5);
      await c.W(900);
    },
  },
  '悬停': {
    '斗鸡眼': async c => {
      c.penShow(110, 6); c.lookPen();
      await c.penTo(72, 22, 500);
      await c.penTo(41, 22, 900);
      await c.W(1400);
      await c.penTo(120, 0, 500);
      c.loop(null); c.lookOff(); c.kick(.3);
    },
    '躲笔': async c => {
      c.penShow(120, 30); c.lookPen();
      await c.penTo(66, 32, 700);
      c.p.poseEl.style.transformOrigin = '50% 88%';
      await c.pose('rotate(-16deg) skewX(8deg)', 380);
      await c.penTo(58, 28, 500); await c.W(700);
      await c.penTo(120, 10, 500);
      await c.pose('none', 500);
      c.loop(null); c.lookOff();
    },
    '冻住': async c => {
      c.penShow(90, -20); c.lookPen();
      await c.penTo(42, -2, 700); await c.W(500);
      c.loop(null); c.gaze(0, -.85);
      const off = ICE.frost(c);
      c.Af([{ filter: 'none' }, { filter: 'saturate(.5) brightness(1.12)' }], 700, 'ease-out', c.p.artEl, { fill: 'forwards' });
      await c.W(1600);
      await c.penTo(120, -10, 400);
      await ICE.rattle(c, 700, 2.5, 40);
      off(); c.p.artEl.getAnimations().forEach(a => a.cancel());
      ICE.snowfall(c); c.gaze(); c.kick(.5);
      await c.W(700);
    },
  },
  '画 · 戳': {
    '戳个坑': async c => {
      await c.penTap(46, 48); c.penOff();
      const o = c.over(`<path d="M42.5 47.5Q46 51.5 49.5 47.5" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round" opacity=".55"/><ellipse cx="46" cy="48.4" rx="3" ry="1.6" fill="#62B5DD" opacity=".5"/>`);
      c.Af([{ transform: 'none' }, { transform: 'scale(1.04, .97)' }, { transform: 'none' }], 500);
      await c.W(900);
      await c.A([{ opacity: 1 }, { opacity: 0 }], 1100, 'ease-in', o, { fill: 'forwards' });
      o.remove(); c.kick(.2);
    },
    '困住墨水': async c => {
      const d = 'M29 59C32 55 35 63 39 59S46 55 50 61';
      c.penShow(29, 59);
      const g = await c.trace(d, 900, { life: 0 });
      c.penOff(); g.remove();
      const o = c.over(`<path d="${d}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`), l = o.firstChild;
      l.style.transformBox = 'fill-box'; l.style.transformOrigin = '50% 50%';
      l.animate([{ transform: 'none' }, { transform: 'translate(2px, -3px) rotate(8deg)' }, { transform: 'translate(-2px, -6px) rotate(-6deg)' }, { transform: 'translate(1px, -9px) rotate(4deg)' }],
        { duration: 2600, easing: 'ease-in-out', fill: 'forwards' });
      c.Af([{ transform: 'none' }, { transform: 'scale(1.05, .96)' }, { transform: 'scale(.97, 1.03)' }, { transform: 'none' }], 900, 'ease-in-out', c.p.animEl, { iterations: 3 });
      c.gaze(0, .7);
      await c.W(1600);
      await c.A([{ opacity: 1 }, { opacity: 0 }], 1100, 'ease-in', o, { fill: 'forwards' });
      o.remove(); c.gaze();
    },
    '切两块': async c => {
      c.penShow(12, 46);
      await c.trace('M14 46L66 46', 450, { life: 300 });
      c.penOff();
      const a = c.p.artEl, T = a.cloneNode(true), B = a.cloneNode(true), cut = 46 / 80 * 100;
      T.style.clipPath = `inset(-20% -20% ${100 - cut}% -20%)`; B.style.clipPath = `inset(${cut}% -20% -20% -20%)`;
      [T, B].forEach(x => c.p.animEl.appendChild(x));
      a.style.clipPath = 'inset(0 0 100% 0)';
      c.p.cleanups.push(() => { T.remove(); B.remove(); a.style.clipPath = ''; });
      const o = { duration: 420, easing: 'cubic-bezier(.3,1.3,.5,1)', fill: 'forwards' };
      T.animate([{ transform: 'none' }, { transform: 'translate(7%, -9%) rotate(9deg)' }], o);
      B.animate([{ transform: 'none' }, { transform: 'scale(1.06, .9)', transformOrigin: '50% 82%' }], o);
      await c.W(1100);
      T.animate([{ transform: 'translate(7%, -9%) rotate(9deg)' }, { transform: 'none' }], { duration: 520, easing: 'ease-in', fill: 'forwards' });
      B.animate([{ transform: 'scale(1.06, .9)', transformOrigin: '50% 82%' }, { transform: 'none', transformOrigin: '50% 82%' }], { duration: 520, easing: 'ease-in', fill: 'forwards' });
      await c.W(540);
      T.remove(); B.remove(); a.style.clipPath = '';
      ICE.splat(c, .6); c.face('happy', 900); await c.W(800);
    },
  },
  '离场': {
    '化掉': async c => {
      c.face('closed');
      const pd = ICE.puddle(c), t0 = performance.now();
      c.loop(now => pd.set(Math.min(1.2, (now - t0) / 1400 * 1.2)));
      await c.A([{ transform: 'none' }, { transform: 'scale(1.2, .5)', offset: .5 }, { transform: 'scale(1.3, .02)' }], 1600, 'ease-in', c.p.animEl, { fill: 'forwards' });
      c.loop(null);
      for (let i = 0; i < 4; i++) setTimeout(() => { const q = c.P(rand(26, 54), 68); fx(FX.wisp.replace(/#a5b4fc/g, '#bae6fd'), q.x, q.y, { dur: 1100, fn: t => ({ x: rand(-4, 4) * c.Z * t, y: -24 * c.Z * t, s: .5 + t * .5, r: -90, o: 1 - t }) }); }, i * 160);
      await c.A([{ opacity: 1 }, { opacity: 0 }], 900, 'ease-in', pd.g, { fill: 'forwards' });
    },
    '弹走': async c => {
      const S = c.S;
      S.flatT = .8; c.face('squeeze'); await c.W(550);
      S.flatT = 0; S.flat = -.2; S.stT = .7; c.face('rest'); c.dust(2);
      await c.T({ x: S.x + rand(-60, 60) * c.Z, y: -140 * c.Z, dur: 520, ease: t => t * t, free: 1, rot: t => 200 * t });
    },
  },
  '走动': {
    '蠕动': async c => ICE.squirmTo(c, c.p.randomSpot(150), 4),
    '滑行': async c => {
      const S = c.S, q = c.p.randomSpot(220), dx = q.x - S.x;
      S.flatT = .12;
      await c.T({ ...q, dur: 1500, ease: t => 1 - Math.pow(1 - t, 2.4), rot: t => -Math.sign(dx || 1) * 6 * Math.sin(Math.PI * t) });
      S.flatT = 0; c.kick(.4); await c.W(600);
    },
  },
  '姿态': {
    '摊平': async c => { c.S.flatT = .75; c.face('line'); await c.W(2400); c.S.flatT = 0; c.face('rest'); c.kick(.3); },
    '站直': async c => { c.S.stT = .85; c.gaze(0, -1); await c.W(1900); c.S.stT = 0; c.gaze(); c.kick(.3); },
    '倒立': async c => {
      const p = c.p;
      p.poseEl.style.transformOrigin = '50% 50%';
      const flip = async (a, b) => { const t0 = performance.now(); c.loop(now => { p.gRot = a + (b - a) * inOut(Math.min(1, (now - t0) / 800)); }); await c.pose(b ? 'rotate(180deg)' : 'none', 800, 'ease-in-out'); c.loop(null); p.gRot = b; };
      await flip(0, 180);
      c.face('happy', 1200); await c.W(2000);
      await flip(180, 0); c.kick(.5);
    },
  },
  '小动作': {
    '晃眼珠': async c => { await ICE.rattle(c, 1000, 3.5, 24); await c.W(900); },
    '打冷战': async c => {
      c.face('squeeze');
      for (let i = 0; i < 3; i++) { await ICE.rattle(c, 260, 1.6, 60); await c.W(220); }
      c.face('rest'); ICE.snowfall(c, 3); await c.W(400);
    },
    '冒冷气': async c => { ICE.chill(c, 3); c.gaze(0, -.9); await c.W(1800); c.gaze(); },
  },
  '犯困 · 睡觉': {
    '犯困': async c => { c.S.sleep = 1; c.S.flatT = .25; c.loop(now => { c.S.flatT = .22 + Math.sin(now / 1400) * .06; }); },
    '睡觉': async c => { c.S.flatT = .55; G.sleep(c, { face: 'rest' }); },
    '弹回来': async c => {
      const S = c.S;
      S.flat = .5; S.flatT = 0; S.stT = .5; c.kick(.9); c.spin(1400); c.sym('ex');
      await c.W(300); S.stT = 0;
      await c.W(1300);
    },
  },
  '对周围': {
    '偷看': async c => {
      const at = c.P(0, 0);
      await c.write(-140, 50, 70, 2000); c.penOff();
      await ICE.squirmTo(c, { x: at.x - 50 * c.Z, y: at.y - 10 * c.Z }, 2, 520);
      c.look(at.x - 100 * c.Z, at.y + 50 * c.Z); c.S.tilt = -8; await c.W(1600);
      c.S.tilt = 0; c.lookOff();
      await ICE.squirmTo(c, at, 2, 520);
    },
    '被吹动': async c => {
      const fl = c.flipPage();
      c.S.flatT = .12;
      await c.T({ dx: -60, dy: -6, dur: 1100, ease: t => 1 - Math.pow(1 - t, 3), rot: t => 8 * Math.sin(Math.PI * t) });
      c.S.flatT = 0; c.kick(.4); await fl;
    },
    '结霜': async c => {
      c.night(true); await c.W(300);
      const off = ICE.frost(c); c.face('squeeze', 600);
      for (let i = 0; i < 2; i++) {
        const q = c.p.randomSpot(120);
        await c.T({ ...q, dur: 900, ease: t => t, hop: t => -6 * Math.abs(Math.sin(t * Math.PI * 3)) });
        c.kick(.3);
      }
      await c.W(400); off();
    },
  },
};

ACT.puffer = {
  '出场': {
    '鼓起来': async c => {
      await c.A([{ transform: 'scale(.12)', opacity: 0 }, { transform: 'scale(1.4)', opacity: 1, offset: .45 }, { transform: 'scale(.92)', offset: .75 }, { transform: 'none' }], 800);
      c.p.bubbles(5);
    },
    '浮上来': async c => {
      const S = c.S, home = S.y;
      S.y += 120 * c.Z; c.S.opT = 1;
      c.every(160, () => { const q = c.P(rand(20, 60), 70); fx(FX.bubble, q.x, q.y, { dur: 900, fn: t => ({ x: Math.sin(t * 8) * 3 * c.Z, y: -50 * c.Z * t, s: .5 + t * .6, o: fade(t, .7) }) }); });
      await c.T({ y: home, dur: 1500, ease: ease, free: 1, rot: t => Math.sin(t * Math.PI * 3) * 6 });
    },
  },
  '轻点': {
    '受惊': async c => { c.S.puffT = 1.42; c.face('squeeze'); await c.W(1100); c.S.puffK = .05; c.S.puffT = 1; await c.W(900); c.face('rest'); },
    '吐泡泡': async c => {
      c.mouth(true); await c.W(160); c.mouth(false);
      const pr = c.prop('ball', c.S.dir > 0 ? 74 : 6, 40);
      pr.set({ s: .3 }); await pr.go({ s: 1.3, y: pr.st.y - 40 * c.Z, x: pr.st.x + c.S.dir * 8 * c.Z }, 1400, ease);
      fx(FX.sparkC('#e0f2fe'), pr.st.x - 8 * c.Z, pr.st.y - 8 * c.Z, { dur: 300, fn: t => ({ x: 0, y: 0, s: 1 + t, o: 1 - t }) });
      pr.el.remove();
    },
    '转身': async c => {
      await c.A([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], 180, 'ease-in');
      c.S.dir = -c.S.dir;
      await c.A([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 180, 'ease-out');
      c.loop(now => { c.S.leaf = Math.sin(now / 120) * 24; });
      await c.W(1800); c.loop(null);
      c.S.dir = -c.S.dir;
    },
    '越鼓越大': async c => {
      for (const k of [1.2, 1.4, 1.6, 1.8]) { c.S.puffT = k; c.face('squeeze'); await c.W(380); }
      c.S.puffK = .03; c.S.puffT = .9;
      const S = c.S, { W, H } = c.p.bounds();
      for (let i = 0; i < 6; i++) {
        const x = Math.max(0, Math.min(W, S.x + rand(-60, 60) * c.Z)), y = Math.max(0, Math.min(H, S.y + rand(-40, 40) * c.Z));
        c.p.face2(x); await c.T({ x, y, dur: 220, rot: t => rand(-1, 1) * 30 * Math.sin(Math.PI * t) });
      }
      c.S.puffK = .2; c.S.puffT = 1; c.face('dizzy', 900);
    },
    '珍珠': async c => { c.mouth(true); await c.W(160); c.mouth(false); G.seedOut(c, 'pearl', [c.S.dir > 0 ? 72 : 8, 44], [c.S.dir > 0 ? 92 : -12, 74]); c.face('happy', 800); await c.W(900); },
  },
  '抚摸': {
    '放松': async c => { c.S.puffT = .92; c.face('happy'); c.loop(now => { c.S.leaf = Math.sin(now / 400) * 12; }); },
    '扎手': async c => { c.S.puffT = 1.3; c.face('squeeze'); await c.W(500); c.S.puffT = 1.05; c.face('line'); },
    '变扁': async c => { c.S.flatT = .55; c.face('happy'); c.loop(now => { c.S.tilt = Math.sin(now / 600) * 6; }); },
  },
  '拖动 · 甩出': {
    '鼓成球': async c => { c.S.puffT = 1.32; c.face('squeeze'); if (c.sim) await c.holdDemo(); },
    '弹弹球': async c => { const S = c.S; S.puffT = 1.32; S.vx = c.v.x * 18; S.vy = c.v.y * 18; S.phys = { e: .92, f: .985 }; S.mode = 'throw'; c.face('squeeze'); },
    '卡住': async c => {
      const s = await G.wall(c, 360);
      c.S.puffT = 1.3; c.face('squeeze');
      c.loop(now => { c.S.rot = Math.sin(now / 60) * 8; });
      await c.W(1100); c.loop(null);
      await c.T({ dx: -s * 14, dy: 30, dur: 500, ease: t => t * t });
      c.S.puffT = 1; c.kick(.6); c.face('rest');
    },
  },
  '悬停': {
    '嘬嘬嘴': async c => {
      c.S.dir = 1; c.penShow(110, 40); await c.penTo(86, 44, 600);
      for (let i = 0; i < 6; i++) { c.mouth(i % 2 === 0); await c.W(160); }
      c.mouth(false); c.p.bubbles(3); await c.penTo(120, 20, 400);
    },
    '警惕': async c => {
      c.penShow(60, -30); await c.penTo(44, -6, 600);
      c.S.puffT = 1.35; c.face('squeeze'); await c.W(900);
      await c.penTo(70, -40, 400); c.S.puffT = 1; c.face('rest');
    },
    '啃笔尖': async c => {
      c.S.dir = 1; c.penShow(150, 40); await c.penTo(140, 44, 500); await c.W(500);
      await c.T({ ...c.toward(c.pen.pos, 44), dur: 900 });
      for (let i = 0; i < 6; i++) { c.mouth(i % 2 === 0); c.p.kick(.06, -.04); await c.W(140); }
      c.mouth(false); await c.penTo(170, 20, 400);
    },
  },
  '画 · 戳': {
    '戳漏气': async c => {
      await c.penTap(40, 30); c.penOff();
      c.S.puffT = 1.4; await c.W(300);
      c.S.puffK = .03; c.S.puffT = .85;
      const S = c.S, { W, H } = c.p.bounds();
      for (let i = 0; i < 7; i++) {
        const x = Math.max(0, Math.min(W, S.x + rand(-70, 70) * c.Z)), y = Math.max(0, Math.min(H, S.y + rand(-50, 50) * c.Z));
        c.p.face2(x); const q = c.P(S.dir > 0 ? 0 : 80, 40); fx(FX.wisp, q.x, q.y, { dur: 400, fn: t => ({ x: 0, y: 0, s: .5 + t, o: 1 - t }) });
        await c.T({ x, y, dur: 200 });
      }
      c.S.puffK = .2; c.face('dizzy', 700); await c.W(800); c.S.puffT = 1.1; await c.W(400); c.S.puffT = 1;
    },
    '吃泡泡': async c => {
      c.S.dir = 1;
      const at = c.P(0, 0);
      c.penShow(130, 40);
      const g = await c.trace(circleD(130, 44, 6), 400, { life: 0 });
      c.penOff();
      await c.T({ x: at.x + 70 * c.Z, y: at.y, dur: 900 });
      c.mouth(true); g && g.remove(); await c.W(120); c.mouth(false);
      c.S.puffT = 1.2; await c.W(400); c.S.puffT = 1; c.face('happy', 600);
    },
    '顺着游': async c => {
      c.S.dir = 1;
      const at = c.P(0, 0), d = waveD(60, 50, 150, 10, 1.5);
      c.penShow(60, 40);
      await c.trace(d, 1000, { life: 2800 });
      c.penOff();
      await G.followPath(c, d, at, 1800, { tilt: .4 });
    },
  },
  '离场': {
    '放气飞走': async c => {
      c.S.puffT = 1.45; await c.W(500);
      c.S.puffK = .03; c.S.puffT = .8;
      const S = c.S;
      for (let i = 0; i < 4; i++) { const x = S.x + rand(-80, 80) * c.Z, y = S.y - rand(20, 60) * c.Z; c.p.face2(x); await c.T({ x, y, dur: 200, free: 1 }); }
      await c.T({ x: stageW() + 60 * c.Z, y: -100 * c.Z, dur: 500, ease: t => t * t, free: 1 });
    },
    '泡泡飘走': async c => {
      c.mouth(true); await c.W(200); c.mouth(false);
      const o = c.over(`<circle cx="40" cy="42" r="44" fill="#e0f2fe" fill-opacity=".35" stroke="${INK}" stroke-width="1.6"/><path d="M14 30Q18 18 30 12" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
      o.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'ease-out' });
      await c.W(600);
      await c.T({ y: -160 * c.Z, dur: 2400, ease: t => t * t, free: 1, rot: t => Math.sin(t * Math.PI * 3) * 6, tick: t => { c.S.x += Math.sin(t * 20) * .6; } });
    },
  },
  '走动': {
    '漂游': async c => { const q = c.p.randomSpot(130); c.p.face2(q.x); await c.T({ ...q, dur: 2400, rot: t => Math.sin(t * Math.PI * 2) * 3 }); },
    '冲刺': async c => { const q = c.p.randomSpot(110); c.p.face2(q.x); c.leaf(50); await c.T({ ...q, dur: 400, ease: ease }); c.kick(.4); },
  },
  '姿态': {
    '鼓 / 放': async c => { c.S.puffT = 1.3; await c.W(900); c.S.puffK = .05; c.S.puffT = 1; await c.W(1200); },
    '侧身漂': async c => { await c.pose(`rotate(${c.S.dir * 28}deg)`, 900, 'ease-in-out'); await c.W(1800); await c.pose('none', 900, 'ease-in-out'); },
    '装死': async c => {
      c.p.poseEl.style.transformOrigin = '50% 50%';
      await c.pose('rotate(180deg)', 800, 'ease-in-out'); c.face('dizzy');
      await c.W(2200); c.face('rest'); c.p.blink();
      await c.pose('none', 500, 'cubic-bezier(.3,1.4,.5,1)'); c.kick(.5);
    },
  },
  '小动作': {
    '吐泡泡': async c => { c.p.bubbles(5); await c.W(1400); },
    '追泡泡': async c => {
      const pr = c.prop('ball', c.S.dir > 0 ? 76 : 4, 40); pr.set({ s: .5 });
      const tgt = c.P(c.S.dir > 0 ? 150 : -70, -10);
      pr.go({ x: tgt.x, y: tgt.y, s: 1 }, 2400, t => t);
      await c.W(300);
      await c.T({ ...c.toward(tgt, 40), dur: 2000 });
      pr.set({ s: 1.4 }); pr.gone(120); c.face('happy', 600);
    },
    '嘬嘴': async c => { for (let i = 0; i < 6; i++) { c.mouth(i % 2 === 0); await c.W(170); } c.mouth(false); },
  },
  '犯困 · 睡觉': {
    '犯困': async c => { G.sleepy(c); c.loop(now => { c.S.leaf = Math.sin(now / 900) * 8; }); },
    '睡觉': async c => { await c.T({ dy: 18, dur: 1600 }); G.sleep(c, { zzzEvery: 3000 }); c.every(4200, () => c.p.bubbles(1)); },
    '惊醒': async c => { c.S.puffT = 1.42; c.kick(.6); c.sym('ex'); c.face('squeeze', 600); await c.W(900); c.S.puffK = .05; c.S.puffT = 1; },
  },
  '对周围': {
    '跟着吐泡泡': async c => {
      c.S.dir = -1;
      const w = c.write(-120, 60, 70, 2200);
      c.every(320, () => { const q = c.P(4, 40), pq = c.pen.pos; const dx = pq.x - q.x, dy = pq.y - q.y; fx(FX.bubble, q.x, q.y, { dur: 900, fn: t => ({ x: dx * .4 * t, y: dy * .4 * t - 10 * c.Z * t, s: .5 + t * .5, o: fade(t, .6) }) }); });
      await w; c.penOff(); await c.W(300);
    },
    '被冲': async c => { const fl = c.flipPage(); c.leaf(40); await c.T({ dx: -40, dur: 700, ease: ease, rot: t => -30 * Math.sin(Math.PI * t) }); await fl; c.face('squeeze', 500); },
    '生闷气': async c => {
      c.S.puffT = 1.25; c.face('line');
      await c.A([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], 180, 'ease-in'); c.S.dir = -c.S.dir;
      await c.A([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], 180, 'ease-out');
      c.sym('anger'); await c.W(2400); c.S.dir = -c.S.dir; c.S.puffT = 1;
    },
  },
};

/* ---------- routing: gestures and timers pick a script from the spec ---------- */
const specOf = kind => PET_SPEC[PET[kind].svg];
function pickTitle(p, col, cond = '') {
  const items = specOf(p.kind).cols[col] || [];
  let pool = items.filter(v => v.cond === cond);
  if (!pool.length) pool = items.filter(v => !v.cond);
  const last = (p.lastPick ||= {})[col];
  const fresh = pool.length > 1 ? pool.filter(v => v.title !== last) : pool;
  const v = fresh[Math.floor(Math.random() * fresh.length)];
  if (v) p.lastPick[col] = v.title;
  return v?.title;
}
const hasCond = (p, col, cond) => (specOf(p.kind).cols[col] || []).find(v => v.cond === cond);

Object.assign(Pet.prototype, {
  act(col, title, opts = {}) {
    const fn = ACT[this.kind]?.[col]?.[title];
    Panel.playing(this.kind, col, title);
    if (!fn) { console.warn('missing', this.kind, col, title); return Promise.resolve(); }
    if (col !== '犯困 · 睡觉') this.S.sleep = 0;
    return runAct(this, fn, opts);
  },
  enter(title) { return this.act('出场', title || (isNight() && hasCond(this, '出场', '情境') ? hasCond(this, '出场', '情境').title : pickTitle(this, '出场'))); },
  async leave(title, { respawn = false } = {}) {
    select(null);
    const kind = this.kind, acc = this.acc;
    this.leaving = true;
    await this.act('离场', title || pickTitle(this, '离场'));
    await sleep(250);
    if (this.dead) return;
    this.removeNow();
    if (respawn) {
      await sleep(400);
      if (pet) return;
      pet = new Pet(kind, acc);
      pet.poseEl.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 300 });
    }
    syncHud(); Panel.sync();
  },
  removeNow() {
    this.interrupt();
    clearTimeout(this.blinkT); clearInterval(this.petLoop); clearTimeout(this.petLong);
    this.dead = true;
    this.el.remove(); this.menu.remove();
    if (pet === this) pet = null;
    if (selected === this) selected = null;
  },
  destroy() { if (!this.leaving) this.leave(); },
  tap(at) {
    const n = this.combo(), need = { rock: 10, dog: 4 }[this.kind] || 3;
    if (n >= need && hasCond(this, '轻点', '连点')) { this.S.taps = []; return this.act('轻点', hasCond(this, '轻点', '连点').title); }
    if (Math.random() < .06 && hasCond(this, '轻点', '彩蛋')) return this.act('轻点', hasCond(this, '轻点', '彩蛋').title);
    if (this.kind === 'ice' && at) {
      const lx = (at.x - this.S.x) / ZOOM, ly = (at.y - this.S.y) / ZOOM, mid = lx > 25 && lx < 55 && ly > 30 && ly < 56;
      if (mid) return this.act('轻点', '捏一下');
      let t = pickTitle(this, '轻点');
      for (let i = 0; i < 8 && t === '捏一下'; i++) t = pickTitle(this, '轻点');
      return this.act('轻点', t);
    }
    this.act('轻点', pickTitle(this, '轻点'));
  },
  petStart() {
    this.S.mode = 'pet';
    this.act('抚摸', pickTitle(this, '抚摸'), { mode: 'pet' });
    clearTimeout(this.petLong);
    const long = hasCond(this, '抚摸', '摸久了');
    if (long) this.petLong = setTimeout(() => this.S.mode === 'pet' && this.act('抚摸', long.title, { mode: 'pet' }), 3000);
  },
  petTick(stroke) {
    this.kick(.12, -.12);
    this.leafKick(Math.sign(stroke) * 14);
    this.S.tilt = Math.sign(stroke) * 4;
  },
  petEnd() {
    clearTimeout(this.petLong);
    this.interrupt();
    this.S.mode = 'idle';
    setTimeout(() => this.restFace(), 300);
    this.S.lastActive = performance.now();
  },
  startDrag() {
    Pop.close();
    this.interrupt();
    this.S.mode = 'drag'; this.el.classList.add('dragging');
    this.S.liftT = 1; this.kick(.25, .25);
    const hold = (specOf(this.kind).cols['拖动 · 甩出'] || []).filter(v => !v.cond)[0];
    if (hold) this.act('拖动 · 甩出', hold.title, { mode: 'drag' });
  },
  dragMove(v) { this.dragHook && this.dragHook(v); },
  endDrag(v) {
    const S = this.S;
    this.el.classList.remove('dragging');
    S.tilt = 0; S.liftT = 0; S.heavy = 0; S.tx = null;
    this.dragHook = null;
    const speed = Math.hypot(v.x, v.y);
    if (speed > .55) {
      const items = (specOf(this.kind).cols['拖动 · 甩出'] || []), base = items.filter(x => !x.cond), ctxv = items.find(x => x.cond);
      const t = ctxv && (speed > 1.8 || Math.random() < .25) ? ctxv.title : (base[1] || base[0]).title;
      return this.act('拖动 · 甩出', t, { v });
    }
    this.interrupt();
    S.mode = 'idle';
    this.kick(.7, -.7); this.leafKick(-12);
    this.face('rest');
    if (this.kind === 'rock') { this.impact(); }
  },
  wake() {
    const S = this.S;
    if (this.kind === 'rock' && S.sleep === 2 && (S.wakeTaps = (S.wakeTaps || 0) + 1) < 3) { this.kick(.08, -.04); this.zzz(); return; }
    S.wakeTaps = 0;
    const t = hasCond(this, '犯困 · 睡觉', '叫醒');
    S.sleep = 0;
    if (t) this.act('犯困 · 睡觉', t.title); else this.interrupt();
  },
  autoTick(now) {
    const S = this.S;
    if (!AUTO.on || this.dead || this.leaving || S.mode !== 'idle') return;
    const idle = now - S.lastTouch;
    if (S.sleep < 2 && idle > 180000) return this.act('犯困 · 睡觉', specOf(this.kind).cols['犯困 · 睡觉'][1].title);
    if (S.sleep < 1 && idle > 60000) return this.act('犯困 · 睡觉', specOf(this.kind).cols['犯困 · 睡觉'][0].title);
    if (S.sleep || now - S.lastActive < S.nextIdle) return;
    S.nextIdle = rand(6000, 15000);
    const r = Math.random(), col = r < .4 ? '走动' : r < .65 ? '姿态' : '小动作';
    const items = specOf(this.kind).cols[col];
    const special = items.find(v => (v.cond === '夜里' && isNight()) || (v.cond === '彩蛋' && Math.random() < .05));
    this.act(col, special ? special.title : pickTitle(this, col));
  },
});
const _interrupt = Pet.prototype.interrupt;
Pet.prototype.interrupt = function () {
  (this.cleanups ||= []).splice(0).forEach(f => { try { f(); } catch (_) {} });
  this.dragHook = null;
  _interrupt.call(this);
};

// side animations started without await are cancelled by interrupt too
addEventListener('unhandledrejection', e => { if (e.reason === STOP) e.preventDefault(); });

async function runAct(p, fn, opts) {
  p.interrupt();
  const ok = p.seq(), S = p.S;
  S.mode = opts.mode || 'busy';
  const c = makeCtx(p, ok, opts);
  try { await fn(c); }
  catch (e) { if (e !== STOP) console.error(e); return; }
  if (!ok()) return;
  c.penOff();
  if (!S.phys && S.mode !== 'pet' && S.mode !== 'drag') S.mode = 'idle';
  S.lastActive = performance.now();
}

/* ---------- follow the pen: your writing on the paper, the pet tagging along, shaking it off ---------- */
const FOLLOW = '跟随笔尖';
// the pen tip in page px, plus the last 0.7s of samples for shake detection
const PEN = { x: -1e4, y: -1e4, t: -1e9, down: false, hist: [] };
// written points (page px) the follower keeps clear of
const INKED = [];
function penSample(x, y, down) {
  const now = performance.now();
  Object.assign(PEN, { x, y, t: now, down });
  PEN.hist.push({ x, y, t: now });
  while (PEN.hist.length && now - PEN.hist[0].t > 700) PEN.hist.shift();
  if (down) { INKED.push({ x, y, t: now }); if (INKED.length > 4000) INKED.splice(0, 1000); }
  if (pet && pet.following && isShake()) { const v = shakeDir(); PEN.hist.length = 0; pet.shakeOff(v); }
}
// straight runs of fast motion; three or more joined by sharp reversals = a shake in the air or a scribble on paper
function penRuns() {
  const h = PEN.hist, runs = [];
  let cur = null;
  for (let i = 1; i < h.length; i++) {
    const dx = h[i].x - h[i - 1].x, dy = h[i].y - h[i - 1].y, d = Math.hypot(dx, dy);
    if (d < .5) continue;
    if (cur && (dx * cur.dx + dy * cur.dy) / (d * (Math.hypot(cur.dx, cur.dy) || 1)) > -.25) { cur.dx += dx; cur.dy += dy; cur.len += d; cur.t1 = h[i].t; }
    else runs.push(cur = { dx, dy, len: d, t0: h[i - 1].t, t1: h[i].t });
  }
  return runs;
}
function isShake() {
  const runs = penRuns().filter(r => r.len > 60 && r.len / Math.max(16, r.t1 - r.t0) > .7);
  for (let i = 0, n = 0; i < runs.length; i++) {
    n = i && runs[i].t0 - runs[i - 1].t1 < 140 ? n + 1 : 1;
    if (n >= 3) return true;
  }
  return false;
}
function shakeDir() { const r = penRuns().pop(); const d = r ? Math.hypot(r.dx, r.dy) || 1 : 1; return r ? { x: r.dx / d * 2, y: r.dy / d * 2 } : { x: 2, y: -.5 }; }

// your strokes on the paper (mouse or Pencil; a finger on the paper does nothing)
let stroke = null;
paper.addEventListener('pointerdown', e => {
  if (e.pointerType === 'touch' || e.button > 0) return;
  try { paper.setPointerCapture(e.pointerId); } catch (_) {}
  const g = svgEl('path', { d: `M${e.clientX} ${e.clientY}`, fill: 'none', stroke: inkCol(), 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'writing' });
  inkLayer.appendChild(g);
  stroke = { g, d: g.getAttribute('d') };
  penSample(e.clientX, e.clientY, true);
  maybeFollow();
});
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  if (stroke) { stroke.d += `L${e.clientX} ${e.clientY}`; stroke.g.setAttribute('d', stroke.d); return penSample(e.clientX, e.clientY, true); }
  if (e.target.closest && e.target.closest('#paper')) penSample(e.clientX, e.clientY, false);
});
const endStroke = () => { stroke = null; PEN.down = false; };
addEventListener('pointerup', endStroke);
addEventListener('pointercancel', endStroke);

// starting to write sometimes catches the pet's attention
function maybeFollow() {
  const p = pet, now = performance.now();
  if (!p || p.dead || p.leaving || p.following || p.S.sleep || p.S.mode !== 'idle') return;
  if (now < (p.followCool || 0) || Math.random() > .5) return;
  const t = specOf(p.kind).cols[FOLLOW]?.[0];
  if (t) p.act(FOLLOW, t.title);
}
Object.assign(Pet.prototype, {
  shakeOff(v) {
    const t = specOf(this.kind).cols[FOLLOW]?.[1];
    this.following = false;
    if (t) this.act(FOLLOW, t.title, { v, shaken: 1 });
  },
});

// where to wait: about a body-length behind / below the tip, wherever no ink has been written
function followSpot(p, tip, prev) {
  const Z = ZOOM, B = 80 * Z, r = .4 * B, { W, H } = p.bounds(), now = performance.now();
  const spots = [[-.8, 1], [-.15, 1.15], [-1.35, .1], [-.85, -1], [.25, -1.1]];
  const recent = INKED.filter(q => now - q.t < 90000);
  const score = ([ox, oy], i) => {
    const cx = tip.x + ox * B, cy = tip.y + oy * B;
    let n = recent.reduce((s, q) => s + (Math.abs(q.x - cx) < r && Math.abs(q.y - cy) < r ? 1 : 0), 0);
    if (cx - 40 * Z < 0 || cx - 40 * Z > W || cy - 40 * Z < 0 || cy - 40 * Z > H) n += 500;
    return n * 10 + i + (i === prev ? -3 : 0);
  };
  let best = 0, bs = Infinity;
  spots.forEach((s, i) => { const v = score(s, i); if (v < bs) { bs = v; best = i; } });
  const [ox, oy] = spots[best];
  return { i: best, x: tip.x + ox * B - 40 * Z, y: tip.y + oy * B - 40 * Z };
}

// following is plain: glide behind the pen; only a rolling body turns as it goes
const FOLLOW_SPEED = { roll: 2.4, still: 1.2, squirm: 1.8, drift: 1.8 };
G.follow = async (c, gait = c.p.A.move) => {
  const p = c.p, S = c.S, speed = FOLLOW_SPEED[gait] || 2.2;
  p.following = true;
  c.p.cleanups.push(() => { p.following = false; S.rotFree = 0; });
  const m = { vx: 0, vy: 0, spot: -1, last: performance.now(), pick: 0 };
  let goal = null;
  c.loop(now => {
    const Z = c.Z;
    m.dt = Math.min(2, (now - m.last) / 16.67); m.last = now; m.now = now;
    if (!goal || now - m.pick > 220) { m.pick = now; goal = followSpot(p, PEN, m.spot); m.spot = goal.i; }
    const dx = goal.x - S.x, dy = goal.y - S.y, d = Math.hypot(dx, dy) || 1;
    const top = speed * Z * Math.min(1, d / (60 * Z)), k = 1 - Math.pow(.86, m.dt);
    m.vx += (dx / d * top - m.vx) * k; m.vy += (dy / d * top - m.vy) * k;
    if (d < 3 * Z) { m.vx *= .7; m.vy *= .7; }
    S.x += m.vx * m.dt; S.y += m.vy * m.dt;
    const sp = Math.hypot(m.vx, m.vy);
    if (p.A.facing && Math.abs(m.vx) > .4 * Z) S.dir = m.vx < 0 ? -1 : 1;
    if (gait === 'roll') { S.rotFree = 1; S.rot += m.vx * m.dt / (28 * Z) * 57.3; }
    c.look(PEN.x, PEN.y);
  });
  while (p.following && performance.now() - PEN.t < 6000) await c.W(200);
  c.loop(null); c.lookOff(); p.following = false; S.rotFree = 0;
  S.rot = ((S.rot % 360) + 540) % 360 - 180;
};
// flung off: out to the corner farthest from the pen, then the pet's own landing
G.flung = async (c, land) => {
  const p = c.p, S = c.S, { W, H } = p.bounds(), Z = c.Z, pad = 10 * Z;
  p.following = false; p.followCool = performance.now() + 30000;
  const corners = [[pad, pad + 40 * Z], [W - pad, pad], [pad, H - pad], [W - pad, H - pad]].map(([x, y]) => ({ x, y }));
  const far = corners.sort((a, b) => Math.hypot(b.x + 40 * Z - PEN.x, b.y + 40 * Z - PEN.y) - Math.hypot(a.x + 40 * Z - PEN.x, a.y + 40 * Z - PEN.y))[0];
  c.face('dizzy'); c.mouth(true); c.kick(.8);
  const r0 = S.rot, turns = Math.sign((far.x - S.x) || 1);
  await c.T({ ...far, dur: 700, ease: t => 1 - Math.pow(1 - t, 2.6), mode: 'throw', hop: t => -40 * Math.sin(Math.PI * t), rot: t => r0 + 360 * turns * t });
  S.rot = 0; c.mouth(false); c.face('rest');
  await land(c);
};

// the review panel can't hold a real pen: write a line with the simulated one and let the pet tag along
async function followDemo(c, shake) {
  const S = c.S, at = c.P(-150, -30), feed = q => penSample(q.x, q.y, true);
  c.pen.show(at.x, at.y); penSample(at.x, at.y, false);
  G.follow(c).catch(() => {});
  const line = async (x, y, len, dur) => { const g = await c.pen.trace(cursive(0, 0, len), { x, y }, dur, { w: 1.4, life: 6000, tick: feed }); await c.W(0); return g; };
  await line(at.x, at.y, 70, 2300);
  if (!shake) { await c.pen.to(at.x, at.y + 26 * c.Z, 400, q => penSample(q.x, q.y, false)); await line(at.x, at.y + 26 * c.Z, 60, 2000); await c.W(1200); c.p.following = false; await c.W(300); return; }
  await c.W(400);
  const q0 = { ...c.pen.pos };
  for (let i = 0; i < 6 && c.p.following; i++) await c.pen.to(q0.x + (i % 2 ? -60 : 60) * c.Z, q0.y + (i % 2 ? 8 : -8) * c.Z, 90, q => penSample(q.x, q.y, false));
  await c.W(2600);
}
const followActs = (land) => {
  return async (c) => {
    if (c.opts.shaken) return G.flung(c, land);
    return followDemo(c, true);
  };
};
const followMode = async c => (c.sim ? followDemo(c, false) : G.follow(c));
const LANDINGS = {
  apple:  async c => { await c.T({ dx: c.S.x < c.p.bounds().W / 2 ? 16 : -16, dur: 900, rot: t => 720 * (1 - Math.pow(1 - t, 3)) }); c.S.rot = 0; c.face('dizzy', 900); await c.W(900); },
  duck:   async c => { c.S.drive = 'flap'; await c.W(700); c.S.drive = null; await c.A([{ transform: 'none' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'none' }], 500); },
  rock:   async c => { c.crack(); c.dust(2); c.kick(1); await c.W(700); c.look(c.S.x + 300 * c.S.dir, c.S.y); c.sym('dots'); await c.W(1200); c.lookOff(); },
  cat:    async c => { c.face('closed'); c.S.tilt = -8; c.loop(now => { c.S.tilt = -8 + Math.sin(now / 120) * 3; }); await c.W(1500); c.loop(null); c.S.tilt = 0; c.face('rest'); },
  dog:    async c => { await G.spinInPlace(c, 1, 600); c.face('happy'); c.loop(now => { c.S.leaf = Math.sin(now / 70) * 30; }); await c.W(1400); c.loop(null); c.face('rest'); },
  bird:   async c => { c.S.drive = 'flap'; const q = c.P(40, 20); fx(FX.feather, q.x, q.y, { dur: 1600, fn: t => ({ x: Math.sin(t * 6) * 10 * c.Z, y: 50 * c.Z * t, r: Math.sin(t * 6) * 40, o: fade(t, .7) }) }); await c.W(700); c.S.drive = null; await c.W(700); },
  ice:    async c => { ICE.splat(c, 1.2); c.spin(1500); await c.W(1600); },
  puffer: async c => { c.S.puffT = 1.3; c.sym('anger'); await c.W(1500); c.S.puffT = 1; await c.W(400); },
};
for (const k of KINDS) {
  const sp = specOf(k).cols[FOLLOW];
  if (!sp || !ACT[k]) continue;
  ACT[k][FOLLOW] = { [sp[0].title]: followMode, [sp[1].title]: followActs(LANDINGS[k] || LANDINGS.ice) };
}

/* ---------- review panel ---------- */
const GESTURE_COLS = [['出场', 'auto', '自动'], ['轻点', 'finger', '手指'], ['抚摸', 'finger', '手指'], ['拖动 · 甩出', 'finger', '手指'], ['悬停', 'pencil', 'Pencil'], ['画 · 戳', 'pencil', 'Pencil'], [FOLLOW, 'pencil', 'Pencil'], ['离场', 'auto', '自动']];
const SELF_COLS = [['走动'], ['姿态'], ['小动作'], ['犯困 · 睡觉'], ['对周围']];
const Panel = (() => {
  const el = document.getElementById('panel');
  let kind = 'apple', userNight = isNight();
  const curKind = () => kind;
  function render() {
    const k = curKind(), sp = specOf(k);
    const btn = (col, v) => `<button class="act" data-col="${col}" data-t="${v.title}" title="${v.desc}">${v.cond ? `<i class="c-${v.cond}">${v.cond}</i>` : ''}${v.title}</button>`;
    const sec = (col, cls, tag) => `<h3>${col}${tag ? ` <span class="k ${cls}">${tag}</span>` : ''}</h3><div class="acts">${sp.cols[col].map(v => btn(col, v)).join('')}</div>`;
    el.innerHTML =
      `<div class="ph"><div class="pets">${KINDS.map(x => `<button data-kind="${x}" class="${x === k ? 'on' : ''}" title="${PET[x].svg}">${thumb(PET_SVG[PET[x].svg])}</button>`).join('')}</div>` +
      `<div class="row"><button class="tog ${AUTO.on ? 'on' : ''}" data-tog="auto">自主行为 ${AUTO.on ? '开' : '关'}</button><button class="tog ${isNight() ? 'on' : ''}" data-tog="night">夜里</button><button class="tog" data-tog="reset">重置</button></div>` +
      `<div class="now">${PET[k].svg} · <span>${sp.trait}</span><br><span>点按钮播放；手势触发的动作也会显示在这里</span></div></div>` +
      `<div class="list"><h2>手势交互</h2><p>Pencil 那几列用模拟笔演示；拖动的第一项是拿在手里的样子。</p>` +
      GESTURE_COLS.map(([c, cls, tag]) => sec(c, cls, tag)).join('') +
      `<h2>自主行为 · 不依赖交互</h2><p>每 6–15 秒挑一件；约 1 分钟犯困，3 分钟睡着，任何交互都会叫醒。</p>` +
      SELF_COLS.map(([c]) => sec(c, 'self', '自主')).join('') + '</div>';
    fitThumbs(el);
  }
  el.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.kind) {
      if (pet) pet.setKind(b.dataset.kind); else { kind = b.dataset.kind; spawn(kind); render(); }
      return;
    }
    if (b.dataset.tog === 'auto') { AUTO.on = !AUTO.on; return render(); }
    if (b.dataset.tog === 'night') { document.getElementById('theme').click(); userNight = isNight(); return; }
    if (b.dataset.tog === 'reset') { spawn(curKind(), true); return; }
    if (b.dataset.col) play(b.dataset.col, b.dataset.t);
  });
  function spawn(k, quiet) {
    if (pet) pet.removeNow();
    inkLayer.innerHTML = ''; inkTop.innerHTML = '';
    pet = new Pet(k, lastAcc);
    if (quiet) pet.poseEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
    syncHud();
    return pet;
  }
  // every review starts from the middle of the stage so actions are comparable
  function home(p) {
    p.interrupt();
    inkLayer.innerHTML = ''; inkTop.innerHTML = '';
    paper.querySelectorAll('.prop').forEach(e => e.remove());
    const S = p.S, x = stageW() / 2 - 40 * ZOOM, y = innerHeight / 2 - 40 * ZOOM;
    if (Math.hypot(S.x - x, S.y - y) > 4) { S.x = x; S.y = y; S.rot = 0; S.dir = 1; }
    S.sleep = 0;
  }
  function play(col, title) {
    // night-only actions switch the theme themselves; everything else plays in the theme the reviewer picked
    if (isNight() !== userNight) document.getElementById('theme').click();
    if (col === '出场') { const p = spawn(curKind()); p.act('出场', title); return; }
    if (!pet || pet.leaving) spawn(curKind(), true);
    else home(pet);
    if (col === '离场') { pet.leave(title, { respawn: true }); return; }
    const sim = ['拖动 · 甩出', '悬停', '画 · 戳', FOLLOW].includes(col);
    if (col === '犯困 · 睡觉' && pet.S.sleep === 0 && /叫醒/.test(specOf(pet.kind).cols[col].find(v => v.title === title)?.cond || '')) {
      // wake-up needs something to wake from
      pet.act(col, specOf(pet.kind).cols[col][1].title).then(() => setTimeout(() => pet && pet.act(col, title, { sim }), 1600));
      return;
    }
    pet.act(col, title, { sim });
  }
  document.getElementById('theme').addEventListener('click', e => {
    if (e.isTrusted) userNight = isNight();
    el.querySelector('[data-tog="night"]')?.classList.toggle('on', isNight());
  });
  return {
    render, sync: render,
    // the pet swaps kind after a morph, so the panel tracks the choice itself
    pick(k) { kind = k; lastKind = k; render(); },
    playing(k, col, title) {
      const v = specOf(k).cols[col]?.find(x => x.title === title);
      el.querySelectorAll('.act.playing').forEach(x => x.classList.remove('playing'));
      el.querySelector(`.act[data-col="${col}"][data-t="${CSS.escape(title || '')}"]`)?.classList.add('playing');
      const now = el.querySelector('.now');
      if (now && v) now.innerHTML = `<b>${col} · ${v.cond ? v.cond + ' · ' : ''}${title}</b><br><span>${v.desc}</span>`;
    },
  };
})();

const _setKind = Pet.prototype.setKind;
Pet.prototype.setKind = function (k, animate) { _setKind.call(this, k, animate); if (Panel && PET[k]) Panel.pick(k); };

if (new URLSearchParams(location.search).has('matrix')) document.getElementById('panel').remove();
else addEventListener('DOMContentLoaded', () => Panel.render());
