const intro = document.querySelector('.intro');
const hasOpeningCopy = Boolean(document.querySelector('.story-opening'));
const stage = document.querySelector('.stage');
// Each quote is let out word by word, as it was said: a short beat before the
// phrase that carries the weight, and the sentence left hanging afterwards.
function spokenUnits(node) {
  const units = [];
  for (const part of node.children) {
    if (part.classList.contains('emphasis')) {
      units.push({el:part, pause:1, key:true});
      continue;
    }
    const tokens = part.textContent.split(/(\s+)/);
    part.textContent = '';
    for (const token of tokens) {
      if (!token) continue;
      if (/^\s+$/.test(token)) {part.append(token);continue;}
      const w = document.createElement('span');
      w.className = 'spoken';
      w.textContent = token;
      part.append(w);
      units.push({el:w, pause:/[…?,.]/.test(units.at(-1)?.el.textContent.slice(-1) || '') ? .8 : 0});
    }
  }
  let at = 0;
  for (const u of units) {at += u.pause + 1;u.at = at;}
  units.forEach(u => {u.at /= at;});
  return units;
}
const quotes = [...document.querySelectorAll('.quote')].map(node => ({
  node,
  context: [...node.querySelectorAll('.context, .attribution')],
  units: spokenUnits(node),
}));
const lead = quotes[0].node;
const leadWord = lead.querySelector('.emphasis');
const question = document.querySelector('.question');
const prefix = question.querySelector('.question-prefix');
const word = question.querySelector('.question-word');
const suffix = question.querySelector('.question-suffix');
const tail = question.querySelector('.question-tail');
const profile = document.querySelector('.profile');
const jobs = [...document.querySelectorAll('.job-card')];
const crisisGlow = document.querySelector('.crisis-glow');
const traceField = document.querySelector('.trace-field');
// Each label is built as two pieces cut along a ragged line down the
// middle, so it can tear. One random corner has come a little unstuck.
const cuts = [];
jobs.forEach((job, index) => {
  const face = job.querySelector('.card-face');
  let seed = index*97 + 29;
  const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  const base = 47 + rnd()*6, slant = (rnd()-.5)*12;
  const line = [];
  for (let y = 0; y <= 100; y += 3 + rnd()*4) {
    const jag = (rnd()-.5)*4 + (rnd() < .22 ? (rnd()-.5)*8 : 0);
    line.push([base + slant*(y/100-.5) + jag, y]);
  }
  line.push([base + slant*.5 + (rnd()-.5)*3, 100]);
  // The right piece reaches a hair past the cut, so the join never shows
  // as a seam while the label is whole.
  const ptsA = line.map(([x,y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`);
  const ptsB = line.map(([x,y]) => `${(x-.7).toFixed(2)}% ${y.toFixed(2)}%`);
  const a = document.createElement('div'), b = document.createElement('div');
  a.className = 'piece a'; b.className = 'piece b';
  const faceB = face.cloneNode(true);
  faceB.setAttribute('aria-hidden', 'true');
  a.append(face); b.append(faceB);
  face.style.clipPath = `polygon(-3% -3%, ${ptsA.join(', ')}, -3% 103%)`;
  faceB.style.clipPath = `polygon(${ptsB.join(', ')}, 103% 103%, 103% -3%)`;
  job.append(a, b);
  // A lifted corner: the face is cut away there and the paper's back shows,
  // turned up partway.
  const corner = ['br','tl','tr','bl'][index % 4];
  const flap = document.createElement('span');
  flap.className = `flap ${corner}`;
  flap.setAttribute('aria-hidden', 'true');
  (corner[1] === 'l' ? a : b).append(flap);
  const k = .62 + rnd()*.2;
  job.style.setProperty('--peel', (.32 + rnd()*.12).toFixed(3));
  job.style.setProperty('--cut', {tl:'135deg', tr:'225deg', bl:'45deg', br:'315deg'}[corner]);
  flap.style.clipPath = `polygon(0 0, ${(50-50*k).toFixed(1)}% ${(50+50*k).toFixed(1)}%, 100% 100%)`;
  // Where the two pieces end up once the label is torn: thrown apart
  // across the screen, each its own way, and left there.
  // Both pieces are thrown away from the middle of the screen, the outer
  // one far, the inner one a little, and they open up and down, so IMF
  // and the text that follows have the centre to themselves.
  const style = getComputedStyle(job);
  const x = parseFloat(style.getPropertyValue('--x')) || 50;
  const y = parseFloat(style.getPropertyValue('--y')) || 55;
  const out = x < 50 ? -1 : 1;
  const up = rnd() < .5 ? -1 : 1;
  for (const [piece, side] of [[a,-1],[b,1]]) {
    const outer = side === out;
    const dx = outer ? out*(13 + rnd()*8) : out*(4 + rnd()*6);
    const dy = (side === -1 ? up : -up)*(5 + rnd()*10) - (y-55)*.3;
    piece.style.setProperty('--tx', `${dx.toFixed(1)}vw`);
    piece.style.setProperty('--ty', `${dy.toFixed(1)}svh`);
    piece.style.setProperty('--tr', `${(side*(6 + rnd()*14) * (rnd() < .25 ? -1 : 1)).toFixed(1)}deg`);
  }
  cuts[index] = {a, b, line, corner, fold:k, peel:parseFloat(job.style.getPropertyValue('--peel'))};
});
window.bakeLabels?.(jobs, cuts);
// The profile and interview take 2.4 screens after the intro (was 3.5),
// so '67세 A씨' does not hold the reader for long.
const CONTINUATION = 2.4;
const careerStart = 14 + CONTINUATION;
const careerLength = 6.5;
const firstJobEntry = .17;
const jobStagger = .108;
const jobEntryLength = .084;
const collapseStart = careerStart + careerLength * (
  firstJobEntry + (jobs.length - 1) * jobStagger + jobEntryLength
);
const collapseLength = 3.2;
const crisisFadeStart = collapseLength + .42;
const crisisFadeEnd = crisisFadeStart + 1.25;
const crisis = document.querySelector('.crisis');
const screenCrack = document.querySelector('.screen-crack');
// Shattered glass: radial cracks from one impact point, joined near the
// centre by rings of short cross cracks, each line lit on one edge and
// shadowed on the other. The pattern is generated once per screen size from
// a fixed seed, then revealed outward from the impact as the scroll moves.
let glass = null;
function layoutCrack() {
  glass = null;
  const width = stage.clientWidth, height = stage.clientHeight;
  if (!screenCrack || !width || !height) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  screenCrack.width = Math.round(width*ratio);
  screenCrack.height = Math.round(height*ratio);
  let seed = 20251997;
  const random = () => (seed = (seed*16807) % 2147483647) / 2147483647;
  const cx = width*.57, cy = height*.6;
  const reach = Math.hypot(Math.max(cx,width-cx), Math.max(cy,height-cy));
  const unit = Math.min(width,height);
  const segments = [];
  const add = (x1,y1,x2,y2,weight) => segments.push({x1,y1,x2,y2,weight,d:Math.hypot(x2-cx,y2-cy)});
  // Radial cracks, each a slightly wandering path that may branch.
  const rays = [];
  const count = 15;
  for (let i = 0; i < count; i++) {
    let angle = (i/count)*Math.PI*2 + (random()-.5)*.35;
    const length = reach*(.45 + random()*.75);
    let x = cx, y = cy, travelled = 0;
    const ray = [];
    while (travelled < length) {
      const step = unit*(.018 + random()*.045);
      angle += (random()-.5)*.28;
      const nx = x + Math.cos(angle)*step, ny = y + Math.sin(angle)*step;
      add(x,y,nx,ny,Math.max(.35,1.6 - travelled/reach*1.5));
      ray.push({x:nx,y:ny,d:travelled+step});
      if (random() < .12 && travelled > unit*.06) {
        let ba = angle + (random() < .5 ? -1 : 1)*(.4 + random()*.6);
        let bx = nx, by = ny;
        const branch = unit*(.04 + random()*.14);
        for (let t = 0; t < branch;) {
          const s2 = unit*(.015 + random()*.03);
          ba += (random()-.5)*.4;
          const ex = bx + Math.cos(ba)*s2, ey = by + Math.sin(ba)*s2;
          add(bx,by,ex,ey,.45);
          bx = ex; by = ey; t += s2;
        }
      }
      x = nx; y = ny; travelled += step;
    }
    rays.push(ray);
  }
  // Concentric cross cracks between neighbouring rays, dense near the impact.
  for (const radius of [.035,.075,.125,.19,.28,.4]) {
    for (let i = 0; i < rays.length; i++) {
      if (random() > 1.05 - radius*1.6) continue;
      const pick = (ray) => ray.reduce((best,p) => Math.abs(p.d - radius*unit*1.6) < Math.abs(best.d - radius*unit*1.6) ? p : best, ray[0]);
      const a = pick(rays[i]), b = pick(rays[(i+1)%rays.length]);
      if (!a || !b) continue;
      const mx = (a.x+b.x)/2 + (random()-.5)*unit*.02, my = (a.y+b.y)/2 + (random()-.5)*unit*.02;
      add(a.x,a.y,mx,my,.7); add(mx,my,b.x,b.y,.7);
    }
  }
  // A crushed spot of tiny fractures right at the impact.
  for (let i = 0; i < 40; i++) {
    const angle = random()*Math.PI*2, r1 = random()*unit*.02, r2 = r1 + unit*(.005 + random()*.02);
    add(cx+Math.cos(angle)*r1, cy+Math.sin(angle)*r1, cx+Math.cos(angle+.3*(random()-.5))*r2, cy+Math.sin(angle+.3*(random()-.5))*r2, .5);
  }
  segments.sort((a,b) => a.d - b.d);
  glass = {ratio, cx, cy, reach, unit, segments, context:screenCrack.getContext('2d'), drawn:-1};
}
function drawGlass(progress) {
  if (!glass) layoutCrack();
  if (!glass?.context) return;
  const {ratio, cx, cy, reach, unit, segments, context} = glass;
  const key = Math.round(progress*400);
  if (key === glass.drawn) return;
  glass.drawn = key;
  context.setTransform(ratio,0,0,ratio,0,0);
  context.clearRect(0,0,screenCrack.width,screenCrack.height);
  if (progress <= 0) return;
  const front = reach*(1 - Math.pow(1 - progress, 3))*1.05;
  // A pale bruise where the glass was struck.
  const bruise = context.createRadialGradient(cx,cy,0,cx,cy,unit*.07);
  bruise.addColorStop(0,`rgba(235,235,228,${.28*Math.min(1,progress*4)})`);
  bruise.addColorStop(1,'rgba(235,235,228,0)');
  context.fillStyle = bruise;
  context.fillRect(cx-unit*.08,cy-unit*.08,unit*.16,unit*.16);
  context.lineCap = 'round';
  for (const pass of [0,1]) {
    for (const seg of segments) {
      if (seg.d > front) break;
      const fade = .55 + .45*(1 - seg.d/reach);
      context.beginPath();
      if (pass === 0) {
        context.strokeStyle = `rgba(0,0,0,${.55*fade})`;
        context.lineWidth = seg.weight + 1.2;
        context.moveTo(seg.x1+.8,seg.y1+.9); context.lineTo(seg.x2+.8,seg.y2+.9);
      } else {
        context.strokeStyle = `rgba(250,250,246,${.78*fade})`;
        context.lineWidth = seg.weight*.75;
        context.moveTo(seg.x1,seg.y1); context.lineTo(seg.x2,seg.y2);
      }
      context.stroke();
    }
  }
}
const interviewQuote = document.querySelector('.interview blockquote');
const interviewCopy = document.querySelector('.interview-copy');
const familyQuotes = document.querySelector('.family-quotes');
const familyScene = familyQuotes?.closest('.family-scene');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// The sticky stage releases when the IMF fade ends, as the article takes over.
// It stays pinned this much longer (in screens) while the account, risen over
// it at the page's own pace, stands still to be read (.account-hold).
const STORY_HOLD = .9;
const accountRise = document.querySelector('.account-rise');
accountRise.parentElement.style.setProperty('--story-hold', `${STORY_HOLD * 100}svh`);
intro.style.setProperty('--intro-height', `${(collapseStart + crisisFadeEnd + 1 + STORY_HOLD) * 100}svh`);
document.documentElement.classList.add('is-interactive');

const fish = [...document.querySelectorAll('.fish')].map(node => {
  const style = getComputedStyle(node);
  return {
    node,
    x: parseFloat(style.getPropertyValue('--x')),
    y: parseFloat(style.getPropertyValue('--y')),
    tilt: parseFloat(style.getPropertyValue('--tilt')) || 0,
    selected: node.classList.contains('fish-e'),
    pickable: node.tagName === 'IMG' || node.classList.contains('fish-e'),
  };
});

const clamp = value => Math.min(1, Math.max(0, value));
const mix = (start, end, amount) => start + (end - start) * amount;
function ramp(progress, start, end) {
  const t = clamp((progress - start) / (end - start));
  return t * t * (3 - 2 * t);
}

function color(from, to, amount) {
  return `rgb(${from.map((channel, i) => Math.round(mix(channel, to[i], amount))).join(' ')})`;
}

function reveal(el, opacity) {
  el.style.opacity = opacity;
  el.style.visibility = opacity > 0 ? 'visible' : 'hidden';
}

// ===== '붕어빵 사장' as pigment soaked into paper =====
// The word's own glyphs are the mask. Inside it: a muddy brown, red-bean
// and ink-dark ochre laid with a dry brush that skipped in places, worn by
// the paper's fibres, pooled a little darker at the edges, and seeped a
// short way into the sheet around them. Four such states are made once;
// the word passes slowly from one to the next, so the pigment seems to keep
// soaking in. A single still state under reduced motion.
const pencil = (() => {
  const FRAMES = 4, HOLD = 3200;
  const host = word;
  const cv = document.createElement('canvas');
  cv.className = 'pencil-word';
  cv.setAttribute('aria-hidden','true');
  host.append(cv);
  const ctx = cv.getContext('2d');
  let soon = 0, frames = null, geo = null, building = false, stale = false, on = false, raf = 0, last = 0, started = 0, shownAt = 0, made_ = '';

  const hash = (x, y, s=0) => {const v = Math.sin(x*127.1 + y*311.7 + s*74.7)*43758.5453; return v - Math.floor(v);};
  const vnoise = (x, y, s=0) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x-xi, yf = y-yi;
    const u = xf*xf*(3-2*xf), v = yf*yf*(3-2*yf);
    const a = hash(xi,yi,s), b = hash(xi+1,yi,s), c = hash(xi,yi+1,s), d = hash(xi+1,yi+1,s);
    return a + (b-a)*u + (c-a)*v + (a-b-c+d)*u*v;
  };
  const sstep = (a, b, x) => {const t = Math.min(1, Math.max(0, (x-a)/(b-a))); return t*t*(3-2*t);};

  function measure() {
    const cs = getComputedStyle(host);
    const size = parseFloat(cs.fontSize);
    const pad = Math.round(size*.3);
    const w = host.offsetWidth, h = host.offsetHeight;
    const scale = Math.min(3, (devicePixelRatio || 1)*1.5);
    return {cs, size, pad, w, h, scale, W:Math.ceil((w+pad*2)*scale), H:Math.ceil((h+pad*2)*scale)};
  }

  const sizeOf = g => [g.size, g.w, g.h, g.scale, g.cs.fontFamily, g.cs.fontWeight].join();

  function glyphAlpha(g) {
    const m = document.createElement('canvas');
    m.width = g.W; m.height = g.H;
    const c = m.getContext('2d');
    c.filter = `blur(${(g.size*.022*g.scale).toFixed(1)}px)`;
    c.scale(g.scale, g.scale);
    c.font = `${g.cs.fontStyle} ${g.cs.fontWeight} ${g.size}px ${g.cs.fontFamily}`;
    if ('letterSpacing' in c) c.letterSpacing = g.cs.letterSpacing;
    const text = host.firstChild.textContent;
    const mt = c.measureText(text);
    const lh = parseFloat(g.cs.lineHeight) || g.size*1.26;
    const asc = mt.fontBoundingBoxAscent ?? g.size*.88, desc = mt.fontBoundingBoxDescent ?? g.size*.12;
    const baseline = (g.h - lh)/2 + (lh - (asc + desc))/2 + asc;
    c.fillStyle = '#000';
    c.fillText(text, g.pad, g.pad + baseline);
    // Heavier than the type itself: the brush carries more pigment.
    c.lineJoin = 'round';
    c.lineWidth = g.size*.022;
    c.strokeStyle = '#000';
    c.strokeText(text, g.pad, g.pad + baseline);
    const d = c.getImageData(0, 0, g.W, g.H).data;
    const a = new Float32Array(g.W*g.H);
    for (let i = 0; i < a.length; i++) a[i] = d[i*4+3]/255;
    return a;
  }

  const MUD = [146,78,14], BEAN = [122,56,14], OCHRE = [188,112,16], INK = [84,44,12];
  // Worked out a few milliseconds at a time, and long before it is wanted, in
  // the moments the page has nothing else to do.
  const spare = () => new Promise(go => on ? requestAnimationFrame(() => go(4))
    : window.requestIdleCallback ? requestIdleCallback(d => go(Math.max(2, Math.min(9, d.timeRemaining()))), {timeout:400}) : setTimeout(() => go(4), 30));
  async function makeFrame(g, A, k) {
    const f = document.createElement('canvas');
    f.width = g.W; f.height = g.H;
    const c = f.getContext('2d');
    const img = c.createImageData(g.W, g.H), d = img.data;
    const u = g.size*g.scale;
    const es = u*.045, ang = -.07, ca = Math.cos(ang), sa = Math.sin(ang);
    let until = performance.now() + await spare();
    for (let y = 0; y < g.H; y++) {
      if (performance.now() > until) {const ms = await spare(); until = performance.now() + ms;}
      for (let x = 0; x < g.W; x++) {
      const i = y*g.W + x, a = A[i];
      if (a < .03) continue;
      // A tidy edge, only a little uneven; it shifts very slightly between states.
      const e = (vnoise(x/es, y/es, 3)-.5)*.12 + (vnoise(x/es, y/es, 40+k)-.5)*.05;
      const inside = sstep(.47+e, .55+e, a);
      // Pigment that has crept a short way into the paper, different each time.
      const halo = (1-inside)*sstep(.1, .5, a)*(.16 + .22*vnoise(x/(es*2.5), y/(es*2.5), 60+k*7));
      if (inside < .01 && halo < .01) continue;
      // Dry brush: nearly level strokes where the bristles skipped the paper.
      const xr = x*ca + y*sa, yr = -x*sa + y*ca;
      const patch = sstep(.5, .78, vnoise(x/(u*.32), y/(u*.32), 13));
      const streak = Math.max(vnoise(xr/(u*.9), yr/(u*.045) + vnoise(x/(u*.2), 0, 5)*3, 7), vnoise(xr/(u*.5), yr/(u*.02), 8)*.92);
      const dry = sstep(.72, .9, streak)*patch*(.8 + .2*vnoise(x/(es*3), y/(es*3), 12+k));
      const worn = hash(x>>1, y>>1, 21)*.55 + vnoise(x/3, y/3, 22)*.45 < .2 ? .5 : 1;
      const dens = .7 + .3*vnoise(x/(es*6), y/(es*6), 50+k*3);
      // Pigment pools a little darker where it dried at the edge.
      const pool = inside*sstep(.92, .58, a);
      const m1 = vnoise(x/(es*5), y/(es*5), 77), m2 = vnoise(x/(es*7), y/(es*7), 88 + k*.5);
      const bean = sstep(.55, .8, m2)*.75;
      const ink = Math.min(1, pool*.55 + sstep(.6, .85, vnoise(x/(es*4), y/(es*4), 99))*.3);
      const alpha = Math.min(1, inside*(.82 + .18*dens)*(1 - .16*dry)*(worn < 1 ? .93 : 1) + halo*.6);
      const o = i*4;
      for (let ch = 0; ch < 3; ch++) {
        let v = OCHRE[ch] + (MUD[ch]-OCHRE[ch])*m1;
        v += (BEAN[ch]-v)*bean;
        v += (INK[ch]-v)*ink;
        d[o+ch] = v;
      }
      d[o+3] = alpha*255;
      }
    }
    c.putImageData(img, 0, 0);
    return f;
  }

  function paint(now) {
    if (!frames) return;
    ctx.clearRect(0, 0, geo.W, geo.H);
    if (building || reducedMotion.matches) {ctx.drawImage(frames[0], 0, 0); return;}
    // An even, slow passage between states; 'lighter' on an empty canvas
    // gives the exact mix of the two, with no dip in between.
    const t = Math.max(0, now - started)/HOLD;
    const k = Math.floor(t), m = t - k, mix = m*m*(3-2*m);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 - mix;
    ctx.drawImage(frames[k % FRAMES], 0, 0);
    ctx.globalAlpha = mix;
    ctx.drawImage(frames[(k+1) % FRAMES], 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  async function build() {
    if (building) return;
    building = true;
    try {await document.fonts.ready;} catch {}
    const g = measure();
    if (!g.w || !g.h) {building = false; return;}
    made_ = sizeOf(g);
    cv.width = g.W; cv.height = g.H;
    cv.style.left = `${-g.pad}px`; cv.style.top = `${-g.pad}px`;
    cv.style.width = `${g.w + g.pad*2}px`; cv.style.height = `${g.h + g.pad*2}px`;
    const A = glyphAlpha(g);
    geo = g;
    stale = false;
    const made = [];
    for (let k = 0; k < (reducedMotion.matches ? 1 : FRAMES); k++) {
      made.push(await makeFrame(g, A, k));
      // The page was resized meanwhile: once more, at the new size.
      if (stale) {frames = null; building = false; build(); return;}
      // The first state stands still until the others are there.
      if (!k) {frames = made; shownAt = performance.now(); paint(shownAt); requestRender();}
    }
    started = performance.now();
    building = false;
    paint(performance.now());
  }

  function loop(now) {
    if (!on) return;
    if (now - last > 50) {last = now; paint(now);}
    raf = requestAnimationFrame(loop);
  }

  return {
    // How far the drawing may stand in for the live word: not at all until it
    // is there, so the word itself is never missing.
    ready() {
      if (!frames) return 0;
      const t = reducedMotion.matches ? 1 : Math.min(1, (performance.now() - shownAt)/320);
      if (t < 1) requestRender();
      return t;
    },
    prepare() {if (!frames && !building) build();},
    show(visible) {
      if (visible && !frames && !building) build();
      if (visible === on) return;
      on = visible;
      cancelAnimationFrame(raf);
      if (on && !reducedMotion.matches) raf = requestAnimationFrame(loop);
      else if (on) paint(performance.now());
    },
    invalidate() {
      // A phone's address bar coming and going changes nothing about the word.
      if ((frames || building) && sizeOf(measure()) === made_) return;
      frames = null;
      stale = true;
      if (on) build();
      else {clearTimeout(soon); soon = setTimeout(() => {if (!frames && !building) build();}, 900);}
    }
  };
})();

// ===== 1부 profile: the pastry itself dries into a field of pigment =====
// The chosen pastry's own photograph is redrawn here, in exactly the place
// and size its canvas has on screen. Its own red-bean and scorched areas
// (found from the photo's darkness, at a blur that widens as the scroll
// goes on) grow over the batter and the scales: with a dry, cracked edge,
// the paper showing through where the pigment skipped, fine scratches, and
// the pastry's own light and dark left inside the colour. Everything only
// darkens as it goes, and scrolling back returns the pastry as it was.
// Without WebGL the pastry canvas is used as before.
// C's pastry in part two comes apart in a field of its own (place.js).
function makeTraces(cv) {
  const g = cv?.getContext('webgl2', {premultipliedAlpha:true, antialias:false});
  if (!g) return null;
  const vs = `#version 300 es
    in vec2 p; void main(){gl_Position=vec4(p,0.,1.);}`;
  const fs = `#version 300 es
    precision highp float;
    uniform sampler2D uPhoto;
    uniform vec2 uRes, uOff, uAtlas, uO, uT, uSize;
    uniform mat2 uInv;
    uniform vec4 uRect;
    uniform vec3 uEnd;
    uniform float uLaid, uBoil;
    uniform float uDpr, uProg, uTick, uFar;
    out vec4 o;
    float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){return .5*noise(p)+.28*noise(p*2.03+7.1)+.14*noise(p*4.1+3.7)+.08*noise(p*8.3+1.3);}
    float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
    vec4 photo(vec2 uv, float l){
      if (uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) return vec4(0.);
      return textureLod(uPhoto, uv, l);
    }
    vec3 unmul(vec4 c){return c.a>.002 ? c.rgb/c.a : vec3(0.);}
    void main(){
      vec2 q = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y)/uDpr;
      float P = uProg;
      float T = uTick;
      vec2 ctr = uRect.xy + uRect.zw*.5;
      // While it sits on the title page its outline is redrawn a few times a
      // second, just like the other pastries.
      float TB = floor(T*.375);
      vec2 qb = q + (vec2(noise(q/45. + TB*13.1), noise(q/45. + 7. + TB*9.7)) - .5)*2.*uBoil;
      // The picture itself comes apart: every grain of it is carried outward
      // by its own amount, with a slow drag through the paper, so the pastry
      // swells into fragments of its own colour before it goes dark.
      // How far the change has got hold: nothing at the handoff, so the
      // picture there is exactly the photograph the canvas showed.
      float on = smoothstep(.0, .35, P);
      float gsel = noise(q/5.5)*.5 + noise(q/13. + 3.)*.32 + noise(q/32. + 9.)*.18;
      float carry = fbm((q-ctr)/max(1., length(q-ctr))*1.8 + 6.);
      float scatter = P*1.9*pow(gsel, 1.6)*(.5 + carry);
      vec2 qs = ctr + (qb - ctr)/(1. + scatter);
      qs += (vec2(noise(q/16.), noise(q/16. + 5.3)) - .5)*P*34.;
      qs += (vec2(noise(q/6. + T*3.1), noise(q/6. + 2. + T*2.7)) - .5)*P*6.*on;
      // Screen -> the pastry canvas element, undoing its CSS transform
      // (tilt, hover, flip, zoom) -> its 800 x 640 drawing -> the photograph.
      vec2 loc = uInv*(qs - uO - uT) + uSize*.5;
      vec2 apx = loc/uSize*vec2(800.,640.) - uOff;
      vec2 uv = apx/uAtlas;
      // Going black: the browns of the pastry give way to ink.
      float blackT = smoothstep(.12, .8, P);
      // A soft, dark umber rather than black, easier on the eye.
      vec3 INK = mix(vec3(.175,.13,.102), uEnd, smoothstep(.5, 1., P));

      // --- The pastry itself: its own red bean and scorch take it over. ---
      vec4 o0 = photo(uv, 0.);
      vec3 oc = unmul(o0);
      // The same saturate(.62) contrast(.95) the pastries have on the page.
      oc = mix(vec3(lum(oc)), oc, .62);
      oc = (oc - .5)*.95 + .5;
      vec4 b1 = photo(uv, 1.2);
      // The cut-out edge of the photograph is pale; pull it in and darken
      // it so the pastry never shows a light rim.
      vec4 bE = photo(uv, 2.6);
      float rim = 1. - smoothstep(.55, .95, bE.a);
      oc *= 1. - .6*rim*on;
      float aP = mix(o0.a, smoothstep(.45, .9, o0.a)*smoothstep(.25, .6, bE.a), on);
      float dk1 = b1.a*(1.-lum(unmul(b1)));
      vec4 bL = photo(uv, 1.2 + P*5.2);
      vec3 bLc = unmul(bL);
      float dkL = bL.a*(1.-lum(bLc));
      float pace = .75 + .5*noise(apx/55.);
      float crack = fbm(apx/9.) - .5;
      float fibre = (noise(q/1.6 + T*13.7)*.6 + noise(vec2(q.x/7., q.y/1.3) + T*5.3)*.4 - .5)*on;
      float field = max(dk1, dkL*pace) + crack*.26 + fibre*mix(.1,.04,P) + rim*.5*P;
      float thr = mix(.78, .02, pow(P, 1.4));
      float stain = smoothstep(thr, thr+.02, field)*smoothstep(0., .05, P);
      float tooth = noise(q/1.3)*.55 + noise(apx/2.6)*.45;
      float skip = smoothstep(.31, .19, tooth)*(.85 - .5*P)*on;
      float red = clamp((bLc.r - bLc.b)*1.8 - .15, 0., 1.);
      vec3 pig = mix(vec3(.2,.13,.08), vec3(.29,.11,.08), red*.8);
      pig = mix(pig, vec3(.09,.075,.065), smoothstep(.72,.95,dkL)*.75);
      pig *= .5 + 1.05*lum(oc)*(1. - .6*P) + .25*P;
      pig = mix(pig, INK*(.8 + .9*lum(oc)), blackT);
      // Fragments that have travelled further have dried darker.
      float travelled = clamp(scatter*.9, 0., 1.);
      vec3 base = mix(oc*(1. - .45*P), INK, max(smoothstep(.55, 1., P)*.85, travelled*.7));
      float sA = stain*(1. - skip*.65);
      vec3 pc = mix(base, pig, sA);
      // Painted in: pigment appears in patches and thickens into the shape.
      float laidM = clamp(2.2*fbm(apx/95. + 3.) - 2. + 3.1*uLaid, 0., 1.);
      aP *= uLaid >= 1. ? 1. : laidM;
      // The same slight wear along the outline as the other pastries.
      float band = (1. - smoothstep(.55, .98, bE.a))*step(.01, o0.a);
      aP *= mix(1., clamp(1.6 - 1.4*noise(q/11. + TB*5.3), 0., 1.), band*step(.5, uBoil*10.));
      o0.a = aP;

      // --- Grains thrown off the pastry, spreading unevenly to fill the screen. ---
      vec2 dv = (q - ctr)/(uRect.z*.5);
      float r = length(dv);
      vec2 dir = dv/max(r, 1e-3);
      // Some directions run far ahead, others lag: tongues, not a ring.
      float reachN = fbm(dir*1.6 + 4.2)*.7 + fbm(dir*4.3 + 9.1)*.3;
      float S = smoothstep(.1, 1., P);
      float reach = mix(.42, uFar*2.3, pow(S, 1.6))*(.55 + .9*reachN);
      // Density falls off towards the front, broken into clumps.
      float clump = fbm(q/70. + 3.3) - .5;
      float dens = (reach - r)/(.3 + reach*.55) + clump*.55;
      // At the very end nothing is left uncovered.
      dens += smoothstep(.8, .97, S)*1.4;
      dens = clamp(dens, 0., 1.)*smoothstep(.02, .1, P);
      // Grains of every size, fixed to the paper; the ones at the front
      // flicker in and out between redrawn states.
      float gn = .4*noise(q/4.6) + .35*noise(q/11. + 11.) + .25*noise(q/28. + 5.);
      float jit = (noise(q/4. + T*7.31) - .5)*1.6*.16*(1. - .7*S)*on;
      float grain = smoothstep(.0, .05, dens*1.12 - gn + jit - .06);
      // Scattered specks well ahead of the front.
      float sp = noise(q/3.6 + 40.)*.65 + noise(q/1.6 + 12.)*.35;
      float speck = smoothstep(.85 - .05*S, .875 - .05*S, sp*(.75 + .5*noise(q/40. + 2.)))*smoothstep(.0, .3, (reach*1.5 - r))*smoothstep(.05,.2,P);
      float pA = max(grain, speck*.9);
      // Over the pastry, grains only settle once its own stain has spread.
      pA *= mix(1., smoothstep(.45, .75, P), smoothstep(.0, .5, o0.a));
      vec3 gc = mix(vec3(.2,.12,.07), INK, max(blackT, smoothstep(.0, 1.2, r/reach)));
      gc *= .9 + .2*noise(q/34. + 2.) + .08*(noise(q/3.) - .5);

      // Late on, the pastry sinks into the same ink as the grains.
      pc = mix(pc, gc, smoothstep(.6, .8, P));
      // Pastry under, grains over.
      vec3 col = mix(pc, gc, pA);
      // Once the dark has taken the screen it settles into one even colour,
      // with only a fine paper tooth and a few fibres in it.
      float tooth2 = (hash(floor(q*1.5) + 17.) - .5)*.09 + (noise(q/2.2 + 9.) - .5)*.08;
      vec2 fr = mat2(.94,-.34,.34,.94)*q;
      float fib = smoothstep(.93, .99, noise(vec2(fr.x/26., fr.y/.9) + 5.))*.05;
      vec3 sheetInk = INK*(1. + tooth2 + fib);
      float settle = smoothstep(.5, .8, P);
      col = mix(col, sheetInk, settle);
      float alpha = max(o0.a, pA);
      if (o0.a < .01) col = gc;
      o = vec4(col*alpha, alpha);
    }`;
  const sh = (type, src) => {const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) console.warn(g.getShaderInfoLog(s)); return s;};
  const pr = g.createProgram();
  g.attachShader(pr, sh(g.VERTEX_SHADER, vs));
  g.attachShader(pr, sh(g.FRAGMENT_SHADER, fs));
  g.linkProgram(pr);
  if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null;
  g.useProgram(pr);
  const buf = g.createBuffer();
  g.bindBuffer(g.ARRAY_BUFFER, buf);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), g.STATIC_DRAW);
  const loc = g.getAttribLocation(pr, 'p');
  g.enableVertexAttribArray(loc);
  g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
  const at = {}, u = n => at[n] ??= g.getUniformLocation(pr, n);
  const tex = g.createTexture();
  let uploaded = null, state = null, raf = 0, on = false, lastTick = -1;
  function upload(atlas) {
    if (uploaded === atlas) return;
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, tex);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, atlas);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.uniform1i(u('uPhoto'), 0);
    uploaded = atlas;
  }
  function draw(now) {
    if (!state) return;
    const dpr = Math.min(1.5, devicePixelRatio || 1, Math.sqrt(3.2e6/Math.max(1, cv.clientWidth*cv.clientHeight)));
    const w = Math.round(cv.clientWidth*dpr), h = Math.round(cv.clientHeight*dpr);
    if (cv.width !== w || cv.height !== h) {cv.width = w; cv.height = h;}
    const box = cv.getBoundingClientRect();
    const el = state.el;
    const r = el.getBoundingClientRect();
    // The element's own box and transform, so the picture lands exactly
    // where the canvas would have drawn it.
    const parent = el.offsetParent.getBoundingClientRect();
    const ew = el.offsetWidth, eh = el.offsetHeight;
    const m = new DOMMatrix(getComputedStyle(el).transform);
    const det = m.a*m.d - m.b*m.c || 1;
    g.uniformMatrix2fv(u('uInv'), false, [m.d/det, -m.b/det, -m.c/det, m.a/det]);
    g.uniform2f(u('uO'), parent.left + el.offsetLeft + ew/2 - box.left, parent.top + el.offsetTop + eh/2 - box.top);
    g.uniform2f(u('uT'), m.e, m.f);
    g.uniform2f(u('uSize'), ew, eh);
    g.uniform1f(u('uLaid'), state.laid);
    g.uniform1f(u('uBoil'), reducedMotion.matches ? 0 : state.boil);
    g.viewport(0, 0, w, h);
    g.uniform2f(u('uRes'), w, h);
    g.uniform1f(u('uDpr'), dpr);
    g.uniform4f(u('uRect'), r.left - box.left, r.top - box.top, r.width, r.height);
    g.uniform2f(u('uOff'), state.off[0], state.off[1]);
    g.uniform2f(u('uAtlas'), ...(state.size || [state.atlas.width, state.atlas.height]));
    g.uniform1f(u('uProg'), state.prog);
    // The dark it ends in: that of the scene behind it.
    g.uniform3fv(u('uEnd'), (state.end || UMBER).map(v => v/255));
    // How far, in half pastry widths, the farthest screen corner is.
    const cx = r.left - box.left + r.width/2, cy = r.top - box.top + r.height/2;
    const far = Math.max(Math.hypot(cx, cy), Math.hypot(box.width-cx, cy), Math.hypot(cx, box.height-cy), Math.hypot(box.width-cx, box.height-cy));
    g.uniform1f(u('uFar'), far/(r.width/2));
    // Seven redrawn states a second; the last state stays almost still.
    g.uniform1f(u('uTick'), reducedMotion.matches ? 0 : Math.floor(now/1000*8) % 24);
    g.clearColor(0,0,0,0);
    g.clear(g.COLOR_BUFFER_BIT);
    // Nothing is worked out beyond the farthest grain there can be.
    const P = state.prog, S = ramp(P,.1,1), reach = 1.45*(.42 + (far/(r.width/2)*2.3 - .42)*Math.pow(S,1.6));
    const R = P <= 0 ? 0 : Math.max(Math.hypot(r.width,r.height)/2*(1 + 2.9*P) + 42*P, r.width/2*Math.max(reach*1.5, reach*1.25 + .2));
    const rx = Math.max(R, r.width/2) + 8, ry = Math.max(R, r.height/2) + 8;
    const x0 = Math.max(0, Math.floor((cx-rx)*dpr)), x1 = Math.min(w, Math.ceil((cx+rx)*dpr));
    const y0 = Math.max(0, Math.floor(h-(cy+ry)*dpr)), y1 = Math.min(h, Math.ceil(h-(cy-ry)*dpr));
    if (x1 <= x0 || y1 <= y0) return;
    g.enable(g.SCISSOR_TEST);
    g.scissor(x0, y0, x1-x0, y1-y0);
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.disable(g.SCISSOR_TEST);
  }
  function loop(now) {
    if (!on) return;
    const tick = Math.floor(now/1000*8);
    if (tick !== lastTick) {lastTick = tick; draw(now);}
    raf = requestAnimationFrame(loop);
  }
  return {
    // Sent to the card and drawn once unseen, so nothing stalls on the way in.
    warm(s) {
      if (state) return;
      upload(s.atlas);
      state = s; draw(0); state = null;
    },
    // Returns whether the field has taken over from the pastry canvas.
    set(s) {
      if (!s) {
        cv.style.visibility = 'hidden';
        if (on) {on = false; cancelAnimationFrame(raf);}
        state = null;
        return false;
      }
      upload(s.atlas);
      state = s;
      cv.style.visibility = 'visible';
      cv.style.opacity = s.opacity;
      draw(performance.now());
      const moving = (s.prog > 0 || s.boil > 0) && !reducedMotion.matches;
      if (moving && !on) {on = true; raf = requestAnimationFrame(loop);}
      else if (!moving && on) {on = false; cancelAnimationFrame(raf);}
      return true;
    }
  };
}
const traces = makeTraces(document.querySelector('.trace-field'));

// Watercolour paint-in for the title pastries. One filter does both jobs, so
// nothing changes character when a pastry is finished: a threshold on its
// own noise lets pigment appear in patches and spread until the shape is
// whole, while the same small edge drift and wear run the whole time.
// The dark of the first part: the umber the chosen pastry dissolves into.
const UMBER = [25,18,15];
// The sheet the pastries are painted on, wherever one is (also in place.js).
const PAPER = [244,241,235];
const PAGE = [248,245,239]; // --page: the light ground of the article
const paintFilters = [];
// Shared by the SVG pastries and the one drawn with WebGL.
const BOIL_AMP = 2, BOIL_GAP = 333;
function paintIn(i, laid, calm = 1) {
  let f = paintFilters[i];
  if (!f) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns,'svg');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('width','0'); svg.setAttribute('height','0');
    svg.style.position = 'absolute';
    svg.innerHTML = `<filter id="paint-${i}" x="-4%" y="-4%" width="108%" height="108%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".011" numOctaves="4" seed="${i*7+3}" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.83 0 0 0 -1.67" result="m"/>
      <feComponentTransfer in="m" result="mask"><feFuncA type="linear" slope="1.2" intercept="0"/></feComponentTransfer>
      <feComposite in="SourceGraphic" in2="mask" operator="in" result="laid"/>
      <feTurbulence type="fractalNoise" baseFrequency=".02 .026" numOctaves="2" seed="1" result="b"/>
      <feDisplacementMap in="laid" in2="b" scale="2" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="1" result="e"/>
      <feColorMatrix in="e" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.4 1.6" result="em"/>
      <feComposite in="d" in2="em" operator="in" result="worn"/>
      <feMorphology in="d" operator="erode" radius=".8" result="core"/>
      <feMerge><feMergeNode in="worn"/><feMergeNode in="core"/></feMerge>
    </filter>`;
    document.body.append(svg);
    f = paintFilters[i] = {
      matrix:svg.querySelector('feColorMatrix'),
      boil:svg.querySelectorAll('feTurbulence')[1],
      wear:svg.querySelectorAll('feTurbulence')[2],
      move:svg.querySelector('feDisplacementMap'),
      last:-1, seed:0, at:-i*61
    };
  }
  // Every pastry trembles by the same amount at the same pace (three
  // redraws a second, slightly out of step with each other), so none of
  // them moves more than another.
  const now = performance.now();
  if (!reducedMotion.matches && now - f.at > BOIL_GAP) {
    f.at = now;
    f.seed = f.seed % 11 + 1;
    f.boil.setAttribute('seed', f.seed);
    f.wear.setAttribute('seed', f.seed*3 + i);
  }
  // The drift settles before the camera takes the pastry.
  const amp = (BOIL_AMP*calm).toFixed(2);
  if (f.move.getAttribute('scale') !== amp) f.move.setAttribute('scale', amp);
  const key = laid >= 1 ? 999 : Math.round(laid*400);
  if (key !== f.last) {
    f.last = key;
    const cut = laid >= 1 ? 5 : -1.67 + laid*2.58;
    f.matrix.setAttribute('values', `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.83 0 0 0 ${cut.toFixed(3)}`);
  }
  return `paint-${i}`;
}
let boilTimer = 0, tracesWarm = false;
const questionGrain = window.makeQuestionGrain?.(stage, question);

// Ink bleed filter for the growing word. Fine noise pushes the outline about
// a little, a blur lets it seep, and a steep alpha curve gathers the seep back
// into a soft-edged stain; a faint wider seep sits underneath. The lead word
// and the title word each get their own copy, since they differ in size.
function makeInkFilter(id) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('width','0');
  svg.setAttribute('height','0');
  svg.style.position = 'absolute';
  svg.innerHTML = `<filter id="${id}" x="-15%" y="-35%" width="130%" height="170%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="11" result="paper"/>
    <feDisplacementMap in="SourceGraphic" in2="paper" scale="0" xChannelSelector="R" yChannelSelector="G" result="moved"/>
    <feGaussianBlur in="moved" stdDeviation="0" result="seep"/>
    <feComponentTransfer in="seep" result="stain"><feFuncA type="linear" slope="1" intercept="0"/></feComponentTransfer>
    <feGaussianBlur in="moved" stdDeviation="0" result="wide"/>
    <feComponentTransfer in="wide" result="halo"><feFuncA type="linear" slope="0" intercept="0"/></feComponentTransfer>
    <feMerge><feMergeNode in="halo"/><feMergeNode in="stain"/></feMerge>
  </filter>`;
  document.body.append(svg);
  return {
    id,
    moved:svg.querySelector('feDisplacementMap'),
    seep:svg.querySelectorAll('feGaussianBlur')[0],
    stain:svg.querySelectorAll('feFuncA')[0],
    wide:svg.querySelectorAll('feGaussianBlur')[1],
    halo:svg.querySelectorAll('feFuncA')[1],
    turbulence:svg.querySelector('feTurbulence'),
    last:-1
  };
}
const leadInk = makeInkFilter('ink-bleed-lead');
const wordInk = makeInkFilter('ink-bleed-word');
// Returns whether the filter is in use; size is the word's font size in its
// own (untransformed) coordinates.
function setInk(f, amount, size) {
  const key = Math.round(amount*500) + Math.round(size)*1000;
  if (key === f.last) return amount >= .002;
  f.last = key;
  if (amount < .002) return false;
  f.turbulence.setAttribute('baseFrequency', (1.8/size).toFixed(4));
  f.moved.setAttribute('scale', (size*.12*amount).toFixed(2));
  f.seep.setAttribute('stdDeviation', (size*.06*amount).toFixed(2));
  f.stain.setAttribute('slope', (1+2.2*amount).toFixed(3));
  f.stain.setAttribute('intercept', (-.42*amount).toFixed(3));
  f.wide.setAttribute('stdDeviation', (size*.16*amount).toFixed(2));
  f.halo.setAttribute('slope', (.45*amount).toFixed(3));
  return true;
}
// The phrases that stay behind in the opening quotes: once the rest of the
// sentence lets go, their strokes swell into soft, rounded ink with a faint
// bloom around them. At amount 0 the letters are untouched.
const voiceInks = quotes.map(({node}, i) => {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('width','0');
  svg.setAttribute('height','0');
  svg.style.position = 'absolute';
  svg.innerHTML = `<filter id="ink-voice-${i}" x="-15%" y="-40%" width="130%" height="180%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="${7 + i*4}" result="wander"/>
    <feDisplacementMap in="SourceGraphic" in2="wander" scale="0" xChannelSelector="R" yChannelSelector="G" result="moved"/>
    <feGaussianBlur in="moved" stdDeviation="0" result="soft"/>
    <feComponentTransfer in="soft" result="blob"><feFuncA type="linear" slope="1" intercept="0"/></feComponentTransfer>
    <feGaussianBlur in="blob" stdDeviation="0" result="wide"/>
    <feComponentTransfer in="wide" result="bloom"><feFuncA type="linear" slope="0"/></feComponentTransfer>
    <feMerge><feMergeNode in="bloom"/><feMergeNode in="blob"/></feMerge>
  </filter>`;
  document.body.append(svg);
  const blurs = svg.querySelectorAll('feGaussianBlur'), alphas = svg.querySelectorAll('feFuncA');
  return {
    inner:node.querySelector('.emphasis > span'),
    wander:svg.querySelector('feTurbulence'),
    moved:svg.querySelector('feDisplacementMap'),
    soft:blurs[0], blob:alphas[0], wide:blurs[1], bloom:alphas[1],
    last:''
  };
});
function voiceInk(i, amount, given) {
  if (amount < .004) return '';
  const f = voiceInks[i];
  // Only the lead phrase changes its size, so the others are measured once.
  const size = given || f.size || (f.size = parseFloat(getComputedStyle(f.inner).fontSize) || 40);
  const key = `${Math.round(amount*200)}/${Math.round(size)}`;
  if (key !== f.last) {
    f.last = key;
    f.wander.setAttribute('baseFrequency', (2.3/size).toFixed(4));
    f.moved.setAttribute('scale', (size*.09*amount).toFixed(2));
    f.soft.setAttribute('stdDeviation', (size*.042*amount).toFixed(2));
    f.blob.setAttribute('slope', (1 + 3.4*amount).toFixed(2));
    f.blob.setAttribute('intercept', (-1.02*amount).toFixed(3));
    f.wide.setAttribute('stdDeviation', (size*.17*amount).toFixed(2));
    f.bloom.setAttribute('slope', (.55*amount).toFixed(3));
  }
  return `url(#ink-voice-${i})`;
}
// Safari works ink filters out without the graphics card, the whole word again
// for every step of its growing. There the seep is a soft shadow of its colour.
const plainInk = /Apple/.test(navigator.vendor);
const seepShadow = (amount, size, tone) => amount < .002 ? '' : `0 0 ${(size*.05*amount).toFixed(1)}px ${tone}, 0 0 ${(size*.2*amount).toFixed(1)}px ${tone}`;
function inkBleed(leadAmount, wordAmount, glitching, leadVoice, leadSize, wordSize) {
  const inner = leadWord.firstElementChild;
  // The lead word hands over from the voices' rounded ink to its own seep.
  const inks = [];
  if (leadVoice) inks.push(leadVoice);
  if (plainInk) {
    const seeping = leadAmount >= .002;
    inner.style.filter = seeping && !leadVoice ? 'none' : '';
    inner.style.textShadow = seepShadow(leadAmount, leadSize, 'var(--ink-color)');
    if (leadVoice) inner.style.setProperty('--ink', leadVoice); else inner.style.removeProperty('--ink');
    leadWord.style.filter = word.style.filter = 'none';
    leadWord.style.clipPath = !glitching && seeping ? 'none' : '';
    word.style.clipPath = !glitching && wordAmount >= .002 ? 'none' : '';
    return;
  }
  if (setInk(leadInk, leadAmount, leadSize)) inks.push('url(#ink-bleed-lead)');
  if (inks.length) inner.style.setProperty('--ink', inks.join(' '));
  else inner.style.removeProperty('--ink');
  const on = setInk(wordInk, wordAmount, wordSize);
  word.style.filter = on ? 'url(#ink-bleed-word) contrast(calc(1 + var(--noise) * .24))' : '';
  // The slice glitch clips each word to its box, which would cut the seep
  // off at the edges; it is lifted whenever the glitch is not running.
  const lift = !glitching;
  leadWord.style.clipPath = lift && leadAmount >= .002 ? 'none' : '';
  word.style.clipPath = lift && on ? 'none' : '';
}

function texture(progress, strength) {
  if (reducedMotion.matches) return 0;
  return strength * Math.sin(progress * 390);
}

const canvas = document.querySelector('.fish-e');
const secondIntro = document.querySelector('.second-intro');
const secondStage = document.querySelector('.second-stage');
const profileB = document.querySelector('.profile-b');
const portraitB = document.querySelector('.fish-b-portrait');
const chapterTransition = document.querySelector('.chapter-transition');
const chapterStage = chapterTransition?.querySelector('.chapter-stage');
const bOpening = document.querySelector('.b-opening');
const bObservationQuote = document.querySelector('.b-observation-quote');
const bObservationFigure = document.querySelector('.b-observation-figure');

// Each pastry canvas draws one photograph. Geometry is worked out per photo,
// so any of the pastries can become the one the camera moves into.
const PASTRY_PHOTOS = ['images/fishw-1.webp','images/fishw-2.webp','images/fishw-3.webp?v=2','images/fishw-4.webp'];
// Edge softness (canvas px) once fully dark, so the outline doesn't cut text.
const softEdge = 18;
const photos = new Map();
const surfaces = new WeakMap();
const lastDraw = new WeakMap();

function loadPhoto(src) {
  if (photos.has(src)) return photos.get(src);
  const entry = {src, ready:false};
  const img = new Image();
  img.onload = () => {
    // The pastry fills 640px of the 800px canvas, as wide as the <img> pastries.
    const width = 640;
    const height = Math.round(width * img.naturalHeight / img.naturalWidth);
    const atlas = document.createElement('canvas');
    atlas.width = width;
    atlas.height = height;
    atlas.getContext('2d').drawImage(img,0,0,width,height);
    const source = {x:80, y:320-height/2};
    // Solid body area near the pastry's visual centre, in canvas pixels.
    const box = {x:source.x+width*.14, y:source.y+height*.24, width:width*.46, height:height*.52};
    // Moving the body centre onto the canvas centre lets CSS scaling zoom into it.
    // Keep 40px of canvas around the pastry so the softened edge is never cut.
    const room = 40;
    const bodyShift = {
      x:Math.max(-room,Math.min(room,400-(box.x+box.width/2))),
      y:Math.max(room-source.y,Math.min(640-room-(source.y+height),320-(box.y+box.height/2)))
    };
    const bodyOffset = Math.abs(400-(box.x+box.width/2)-bodyShift.x);
    Object.assign(entry, {ready:true, atlas, source, box, bodyShift, bodyOffset});
    requestRender();
  };
  img.src = src;
  photos.set(src, entry);
  return entry;
}
PASTRY_PHOTOS.forEach(loadPhoto);

// Bring one pastry to the colouring of another: the same average lightness
// and hue, spread as widely around it. Returns a canvas.
function tonedLike(img, model) {
  const read = picture => {
    const cv = document.createElement('canvas');
    cv.width = picture.naturalWidth;
    cv.height = picture.naturalHeight;
    const ctx = cv.getContext('2d', {willReadFrequently:true});
    ctx.drawImage(picture, 0, 0);
    const data = ctx.getImageData(0, 0, cv.width, cv.height), d = data.data;
    const sum = [0,0,0], square = [0,0,0];
    let n = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i+3] < 200) continue;
      const y = .299*d[i] + .587*d[i+1] + .114*d[i+2];
      [y, d[i]-y, d[i+2]-y].forEach((v, k) => {sum[k] += v; square[k] += v*v;});
      n++;
    }
    const mean = sum.map(v => v/n);
    return {cv, ctx, data, mean, spread:square.map((v, k) => Math.sqrt(v/n - mean[k]*mean[k]) || 1)};
  };
  const own = read(img), aim = read(model), d = own.data.data;
  const gain = aim.spread.map((v, k) => Math.min(1.15, v/own.spread[k]));
  // The bean paste keeps most of its own depth.
  gain[0] = (gain[0] + 2)/3;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i+3]) continue;
    const y = .299*d[i] + .587*d[i+1] + .114*d[i+2];
    const [l, r, b] = [y, d[i]-y, d[i+2]-y].map((v, k) => aim.mean[k] + (v - own.mean[k])*gain[k]);
    d[i] = l + r;
    d[i+1] = l - (.299*r + .114*b)/.587;
    d[i+2] = l + b;
  }
  own.ctx.putImageData(own.data, 0, 0);
  return own.cv;
}

// Two pastries opened like a fan, tails crossed below and heads apart, made into one picture so that they
// are painted in, tremble and come apart together. Places are in the pixels
// of the 800 x 640 surface; the picture itself is kept at twice that.
function loadPair(back, front) {
  const src = `${back}+${front}`;
  if (photos.has(src)) return photos.get(src);
  const entry = {src, ready:false};
  photos.set(src, entry);
  const pastry = url => new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = fail;
    img.src = url;
  });
  Promise.all([pastry(back), pastry(front)]).then(([under, over]) => {
    const size = [780, 720], atlas = document.createElement('canvas');
    atlas.width = size[0]*2;
    atlas.height = size[1]*2;
    const ctx = atlas.getContext('2d');
    // Hung from the tail (its share of the picture's height) at x, y; at a
    // turn of 90 the head points straight up.
    const lay = (img, x, y, w, turn, tail) => {
      const h = w*(img.naturalHeight || img.height)/(img.naturalWidth || img.width);
      ctx.save();
      ctx.translate(x*2, y*2);
      ctx.rotate(turn*Math.PI/180);
      ctx.drawImage(img, -w*.86, -h*tail, w, h);
      ctx.restore();
    };
    lay(under, 398, 450, 900, 106, .5);
    // Opened straight from disk, the browser will not let pixels be read.
    let matched = over;
    try {matched = tonedLike(over, under);} catch {}
    // The upper one throws its shadow on the lower, not on the page.
    ctx.globalCompositeOperation = 'source-atop';
    ctx.shadowColor = 'rgba(46,24,8,.62)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetX = 8;
    ctx.shadowOffsetY = -10;
    lay(matched, 332, 614, 1050, 58, .66);
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowColor = 'transparent';
    lay(matched, 332, 614, 1050, 58, .66);
    Object.assign(entry, {
      ready:true, atlas, size,
      source:{x:10, y:-40},
      box:{x:240, y:220, width:320, height:230},
      bodyShift:{x:0, y:0},
      bodyOffset:0
    });
    requestRender();
    dispatchEvent(new Event('resize'));
  }).catch(() => {});
  return entry;
}
setSurfacePhoto(canvas, 'images/fishw-1.webp');
if (portraitB) setSurfacePhoto(portraitB, 'images/fishw-4.webp');

// On the 1부 title the reader may pick any pastry; the camera then moves
// into that one. Picking swaps it with A's pastry canvas (photo and place),
// so the scroll-driven scene that follows is unchanged.
const pastryA = fish.find(item => item.selected);
const fishHint = document.querySelector('.fish-hint');
let pickOpen = false, picked = 0, pickedAt = 0, lastSpread = 0;
fish.forEach((item, i) => {
  item.kx = 0; item.ky = 0; item.grain = i;
  // Which picture it is showing, once that can be drawn.
  item.photoKey = () => item.node.tagName === 'IMG' ? item.node.complete && item.node.naturalWidth ? item.node.currentSrc.slice(-90) : '' : surfaces.get(item.node)?.ready && lastDraw.get(item.node) ? `own ${lastDraw.get(item.node)}` : '';
});
const progressBar = document.querySelector('.reading-progress');
const titleFish = window.makeTitleFish?.(document.querySelector('.fish-field'), reducedMotion);
// The pastries start together at the centre of the screen and spread out
// to every side into the composition set in CSS for this screen shape.
const outward = item => ({x:(50-item.x)*(1-lastSpread), y:(50-item.y)*(1-lastSpread)});
function readSlot(item) {
  const style = getComputedStyle(item.node);
  item.x = parseFloat(style.getPropertyValue('--x'));
  item.y = parseFloat(style.getPropertyValue('--y'));
  item.tilt = parseFloat(style.getPropertyValue('--tilt')) || 0;
  item.k = parseFloat(style.getPropertyValue('--k')) || 1;
}
function choosePastry(item) {
  if (!pickOpen || !item.pickable) return;
  if (item !== pastryA) {
    const shownA = {x:pastryA.x+pastryA.kx+outward(pastryA).x, y:pastryA.y+pastryA.ky+outward(pastryA).y};
    const shownB = {x:item.x+item.kx+outward(item).x, y:item.y+item.ky+outward(item).y};
    // Trade places in the composition, then ease from where each was.
    const slot = pastryA.node.dataset.slot;
    pastryA.node.dataset.slot = item.node.dataset.slot;
    item.node.dataset.slot = slot;
    readSlot(pastryA);
    readSlot(item);
    pastryA.kx = shownB.x-pastryA.x-outward(pastryA).x; pastryA.ky = shownB.y-pastryA.y-outward(pastryA).y;
    item.kx = shownA.x-item.x-outward(item).x; item.ky = shownA.y-item.y-outward(item).y;
    const photo = item.node.getAttribute('src');
    item.node.src = canvas.dataset.photo;
    setSurfacePhoto(canvas, photo);
  }
  picked = 1;
  pickedAt = performance.now();
  requestRender();
  glideIntoPastry();
}
// After a pick, play the same scroll the reader would make: the pastry
// darkens and grows until it fills the screen and A's caption appears.
let glide = 0;
const glideIntoPastry = () => glideTo(intro.getBoundingClientRect().top + scrollY + 14.4 * stage.offsetHeight);
let glideStop = null;
function glideTo(to, least = 2900) {
  glideStop?.();
  const from = scrollY;
  const duration = Math.min(5400, Math.max(least, Math.abs(to - from) * .72));
  const start = performance.now();
  const ease = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;
  const stop = glideStop = () => {cancelAnimationFrame(glide); glide = 0; glideStop = null; removeEventListener('wheel', stop); removeEventListener('touchstart', stop); removeEventListener('keydown', stop);};
  addEventListener('wheel', stop, {passive:true});
  addEventListener('touchstart', stop, {passive:true});
  addEventListener('keydown', stop);
  const step = now => {
    const t = reducedMotion.matches ? 1 : Math.max(0, Math.min(1, (now - start) / duration));
    scrollTo({top:from + (to - from) * ease(t), behavior:'instant'});
    if (t < 1) glide = requestAnimationFrame(step); else stop();
  };
  glide = requestAnimationFrame(step);
}
// The pastry that stands alone before B's story, and before C's, can be pressed
// as well: it then comes apart into the dark without the reader scrolling.
// open(): can it be now; to(): where on the page the dark is, with the name in it.
function pressPastry(stage, pastry, open, to) {
  const on = event => {
    if (!open()) return false;
    const r = pastry.getBoundingClientRect();
    return Math.hypot((event.clientX-r.left-r.width/2)/(r.width*.5), (event.clientY-r.top-r.height/2)/(r.height*.46)) < 1;
  };
  stage.addEventListener('click', event => {if (on(event)) {stage.style.cursor = ''; glideTo(to(), 2400);}});
  stage.addEventListener('pointermove', event => {stage.style.cursor = !glide && on(event) ? 'pointer' : '';}, {passive:true});
  addEventListener('scroll', () => {if (stage.style.cursor && !open()) stage.style.cursor = '';}, {passive:true});
}
if (portraitB && secondStage) {
  const along = () => -secondIntro.getBoundingClientRect().top/secondStage.offsetHeight;
  pressPastry(secondStage, portraitB, () => along() > 1.85 && along() < 3.2, () => secondIntro.getBoundingClientRect().top + scrollY + 3.95*secondStage.offsetHeight);
}
{
  const track = document.querySelector('.witness'), along = () => -track.getBoundingClientRect().top/innerHeight;
  if (track) pressPastry(track.firstElementChild, track.querySelector('.c-portrait'), () => along() > -.12 && along() < 1.35, () => track.getBoundingClientRect().top + scrollY + 2.03*innerHeight);
}
fish.forEach(item => {
  item.node.addEventListener('click', () => choosePastry(item));
  item.node.addEventListener('pointerdown', () => item.node.classList.add('is-pressed'));
  for (const type of ['pointerup','pointerleave','pointercancel']) {
    item.node.addEventListener(type, () => item.node.classList.remove('is-pressed'));
  }
  // On touch screens a small mark under each pastry says it can be chosen.
  if (item.pickable) {
    item.mark = document.createElement('span');
    item.mark.className = 'pick-mark';
    item.node.parentElement.append(item.mark);
  }
});

function setSurfacePhoto(surface, src) {
  surfaces.set(surface, Array.isArray(src) ? loadPair(...src) : loadPhoto(src));
  surface.dataset.photo = src;
  lastDraw.delete(surface);
}

function drawPortrait(t, surface=canvas, tone=UMBER) {
  const photo = surfaces.get(surface);
  if(!photo?.ready || lastDraw.get(surface)===`${photo.src}:${t}`) return;
  lastDraw.set(surface,`${photo.src}:${t}`);
  const {atlas, source, bodyShift, size=[atlas.width, atlas.height]} = photo;
  const ctx=surface.getContext('2d');
  ctx.clearRect(0,0,surface.width,surface.height);
  const pan=ramp(t,0,.7);
  ctx.globalCompositeOperation='source-over';
  const blur=ramp(t,.55,1)*softEdge;
  ctx.filter=blur>.3?`blur(${blur.toFixed(1)}px)`:'none';
  ctx.drawImage(atlas,source.x+bodyShift.x*pan,source.y+bodyShift.y*pan,...size);
  ctx.filter='none';
  // Darken only the pastry's own pixels, so its outline stays intact.
  ctx.globalCompositeOperation='source-atop';
  ctx.fillStyle=`rgba(${tone},${ramp(t,.18,1)})`;
  ctx.fillRect(0,0,surface.width,surface.height);
  ctx.globalCompositeOperation='source-over';
}

// Zoom `k` (0–1) of the way from the pastry's own size to covering the
// viewport. Scale grows geometrically, so the approach reads as one steady
// push-in with no pause partway.
function pastryZoom(surface, k, width, height) {
  const photo = surfaces.get(surface);
  if (!photo?.ready) return 1;
  const {box, bodyOffset} = photo;
  const cover = Math.max(
    width/(surface.offsetWidth*(box.width-2*bodyOffset-2*softEdge)/surface.width),
    height/(surface.offsetHeight*(box.height-2*softEdge)/surface.height)
  )*1.04;
  return Math.pow(cover,clamp(k));
}

let scheduled = false;
let suffixWidth = 0;
let soloScale = 1.6, quotePx = 40, headlinePx = 76;
const TITLE_WEIGHT = 800;
let previousViewHeight = 0;
let previousTravel = 0;
let smoothP = null, smoothAt = 0, nightWas = null, warmed = false;

function render() {
  scheduled = false;
  // Keep the original fourteen viewport-lengths of intro scroll intact.
  const viewHeight = stage.offsetHeight;
  let travelled = -intro.getBoundingClientRect().top / Math.max(1, viewHeight);
  // A resize changes the height of the scroll track before the browser can
  // preserve the reader's position. Restore the last rendered story position.
  if (previousViewHeight && viewHeight && viewHeight !== previousViewHeight) {
    const offset = (previousTravel - travelled) * viewHeight;
    if (Math.abs(offset) >= 1) {
      window.scrollBy({top: offset, behavior: 'instant'});
      travelled = -intro.getBoundingClientRect().top / viewHeight;
    }
  }
  previousViewHeight = viewHeight;
  previousTravel = travelled;
  if (familyScene) renderFamilyQuotes();
  if (bOpening && bObservationQuote) renderBQuotes();
  // Hide the opening's painted night as soon as the intro is well past it,
  // even when the render returns early below.
  if (travelled / 14 > .785) {window.nightOut = 1; if (document.documentElement.style.getPropertyValue('--night-out') !== '1') document.documentElement.style.setProperty('--night-out', 1);}
  if (secondIntro && renderSecondIntro()) return;

  // Wheel scrolling arrives in coarse steps. Ease the intro's progress toward
  // the scroll position so the morphs glide between steps instead of jumping.
  const rawP = clamp(travelled / 14);
  // However fast the page is thrown it only falls a little behind; it never
  // gives up and leaps to catch up, which looked like a stutter.
  const clock = performance.now(), passed = Math.min(50, clock - smoothAt);
  smoothAt = clock;
  if (smoothP === null || reducedMotion.matches || glide || Math.abs(rawP - smoothP) > .3) smoothP = rawP;
  else {
    smoothP += (rawP - smoothP) * (1 - Math.exp(-passed/110));
    smoothP = Math.max(rawP - .06, Math.min(rawP + .06, smoothP));
  }
  if (Math.abs(rawP - smoothP) > .00015) requestRender();
  else smoothP = rawP;
  const p = smoothP;
  const continuation = clamp((travelled - 14) / CONTINUATION);
  const grow = ramp(p, .548, .601);
  // The room stays dark through the swap and lights up only as the word
  // settles back into the full question.
  const light = ramp(p, .695, .77);
  const ink = ramp(p, .705, .76);
  const SOLO = soloScale;
  const swap = ramp(p, .644, .671);
  const assemble = ramp(p, .672, .772);
  // The word shrinks first; the rest of the question eases in around it.
  const shrink = ramp(assemble, 0, .72);
  const surround = ramp(assemble, .38, 1);
  // The title screen holds still while the reader looks and picks.
  const chapter = ramp(p, .872, .93);
  // The pastries stay in their places at the edges; each is laid on.
  const spread = 1;
  const focus = ramp(p, .878, .938);

  // The opening's painted night shows through until the quotes have gone.
  // The painting sinks into the dark first (its paper grain stays), and the
  // backdrop itself only goes once the page starts turning light.
  // With the painted backdrop, light fibrous paper seeps over the dark and
  // the plain page takes over only once the sheet is whole.
  const paperGL = document.querySelector('.night-backdrop.has-gl');
  const nightOut = !hasOpeningCopy || reducedMotion.matches ? 1 : paperGL ? (p >= .772 ? 1 : 0) : ramp(p, .66, .695);
  window.nightOut = nightOut;
  window.nightPaint = ramp(p, .5, .6);
  window.nightPaper = ramp(p, .69, .77);
  if (nightWas !== nightOut || document.documentElement.style.getPropertyValue('--night-out') !== String(nightOut)) document.documentElement.style.setProperty('--night-out', nightWas = nightOut);
  stage.style.backgroundColor = color([25, 26, 24], PAPER, light).replace(')', ` / ${nightOut})`);
  stage.style.color = color([246, 244, 237], [36, 35, 31], ink);
  stage.style.setProperty('--ink-color', stage.style.color);
  progressBar?.style.setProperty('--progress', p);

  quotes.forEach(({node, context, units}, i) => {
    const start = i * .122;
    const exit = i === 0 ? 1 : 1 - ramp(p, .491, .537);
    // Gone and put away: nothing about it changes any more.
    const away = i > 0 && p > .62;
    if (away && node.away) return;
    node.away = away;
    // The whole sentence is said first; then everything but the phrase that
    // stayed with the speaker drifts out of focus and is gone.
    const recede = ramp(p, start + .05, start + .105);
    reveal(node, exit * (i === 0 ? 1 - swap : 1));
    units.forEach(({el, at, key}) => {
      const said = i === 0 && !hasOpeningCopy ? 1 : ramp(p, start + at * .04 - .01, start + at * .04);
      const gone = key ? 0 : recede;
      el.style.opacity = said * (1 - gone);
      const blur = reducedMotion.matches ? 0 : (1 - said) * 5 + gone * 6;
      el.style.filter = blur > .05 ? `blur(${blur}px)` : 'none';
    });
    node.style.setProperty('--underline', 0);
    // The lead phrase's ink is set further down, with its own seep.
    if (i > 0) {
      const ink = voiceInk(i, ramp(p, start + .03, start + .1));
      if (ink) voiceInks[i].inner.style.setProperty('--ink', ink);
      else voiceInks[i].inner.style.removeProperty('--ink');
    }
    context.forEach(el => reveal(el, 1 - recede));
  });

  // The replacement word meets the old one at the same center and weight.
  lead.style.setProperty('--lead-top', `${mix(36, 50, ramp(p, .491, .545))}%`);
  lead.style.fontSize = `calc(${1 - grow} * var(--quote-size) + ${grow * SOLO} * var(--headline-size))`;
  lead.style.fontWeight = mix(600, TITLE_WEIGHT, grow);
  lead.style.setProperty('--lead-underline', 1 - ramp(p, .548, .604));
  // As the word grows its edges bleed, like ink touching wet paper, and
  // draw back to a clean line once it has reached its size.

  const burst = ramp(p, .635, .651) * (1 - ramp(p, .66, .678));
  const edge = ramp(p, .586, .593) * (1 - ramp(p, .598, .608));
  const jitter = texture(p, burst);
  // The ink starts to seep as '이런 일' grows, keeps seeping through the swap
  // to '붕어빵 사장', and only dries to a clean line as that word settles
  // into the sentence.
  // It dries only as the pigment soaks in, so there is no clean printed
  // stage in between.
  const seep = reducedMotion.matches ? 0 : ramp(p, .548, .585) * (1 - .58*ramp(p, .585, .62)) * (1 - ramp(p, .738, .772));
  // Its size is known from how far it has grown; asking the page for it each
  // time made the whole page be worked out twice a frame.
  const leadPx = (1-grow)*quotePx + grow*SOLO*headlinePx;
  inkBleed(seep, swap > 0 ? seep : 0, burst > .01, voiceInk(0, ramp(p, .03, .1) * (1 - ramp(p, .548, plainInk ? .558 : .59)), leadPx), leadPx, headlinePx);
  [leadWord, word].forEach(node => {
    if (!node.hasAttribute('data-glitch')) node.setAttribute('data-glitch',node.firstChild.textContent);
    node.style.setProperty('--slice-shift', `${Math.sin(Math.floor(p*1100)*3.7)*burst*(reducedMotion.matches?0:34)}px`);
    const split = reducedMotion.matches ? 0 : burst * 5;
    const soft = plainInk && node === word && swap > 0 ? seepShadow(seep, headlinePx, 'currentColor') : '';
    node.style.textShadow = [split > .05 ? `${split}px 0 rgba(255,70,60,.75), ${-split}px 0 rgba(70,215,255,.65)` : '', soft].filter(Boolean).join(', ');
    node.style.setProperty('--ink-edge', edge * .62);
    node.style.setProperty('--noise', reducedMotion.matches ? 0 : burst);
    node.style.setProperty('--jitter', `${jitter * 12}px`);
  });

  // Replace alternating strips of the old glyphs with strips of the new glyphs.
  const fragment = swap > 0 && swap < 1 && !reducedMotion.matches;
  const boundary = Math.round(swap * 11);
  leadWord.style.maskImage = fragment ? `repeating-linear-gradient(0deg, transparent 0 ${boundary}px, black ${boundary}px 11px)` : 'none';
  word.style.maskImage = fragment ? `repeating-linear-gradient(0deg, black 0 ${boundary}px, transparent ${boundary}px 11px)` : 'none';
  // Once the screen has gone black the heading above it goes too.
  reveal(question, swap * (1 - ramp(p, .95, .978)));
  // The rest of the question gathers out of crumbs of the word (question-grain.js).
  const asked = questionGrain && !reducedMotion.matches ? questionGrain((p-.7)/.095, p > .45) : surround;
  reveal(document.querySelector(".part"), asked * (1-ramp(p,.872,.9)));
  reveal(prefix, asked);
  reveal(suffix, asked);
  reveal(tail, asked);
  question.style.setProperty('--suffix-offset', `${suffixWidth * (1 - shrink) / 2}px`);
  question.style.setProperty('--assembled', shrink);
  // Once the word is in the sentence and the page has turned to paper, it
  // becomes a coloured-pencil drawing that keeps being redrawn by hand.
  const pencilIn = ramp(p, .722, .764) * (1 - ramp(continuation, .03, .2));
  question.style.setProperty('--pencil', pencilIn > 0 ? pencilIn * pencil.ready() : 0);
  if (p > .6 && p < .9) pencil.prepare();
  pencil.show(pencilIn > 0);
  // The marks around the word reach past its box, so it is not clipped.
  if (pencilIn > 0) word.style.clipPath = 'none';
  stage.style.setProperty('--paper-tex', (window.nightPaper || 0) * (1 - ramp(continuation, 0, .3)));
  const chapterScale = mix(.55, .31, ramp(stage.clientWidth, 440, 1100));
  question.style.setProperty('--question-scale', mix(SOLO, 1, shrink) * mix(1, chapterScale, chapter));
  question.style.setProperty('--question-y', `${chapter * (Math.max(40, stage.clientHeight * .083) - stage.clientHeight / 2)}px`);

  const field = document.querySelector('.fish-field');
  const target = fish.find(item => item.selected);
  // Expand into the nearest outer margin first. Once expansion is finished,
  // the only positional change is one translation of the entire scene.
  field.style.transform = `translate(${(50-target.x)*focus}%, ${(52-target.y)*focus}%)`;
  lastSpread = spread;
  pickOpen = p > .80 && p < .878 && continuation === 0;
  field.classList.toggle('is-pickable', pickOpen);
  if (fishHint) reveal(fishHint, ramp(p,.81,.835) * (1-ramp(p,.866,.884)) * (1-picked));
  let chosenLaid = 1, chosenOpacity = 0;
  const others = fish.filter(item => !item.selected);
  if (titleFish && !warmed && p > .4) {
    warmed = others.every(item => item.photoKey());
    if (warmed) titleFish.warm(others);
  }
  const inTitle = continuation === 0 && p < .93;
  const carded = titleFish && inTitle && p > .75 && titleFish.ready(others);
  const laidNow = [];
  // Kept as a picture of its own while it shrinks and goes up.
  question.style.willChange = p > .8 && p < .96 ? 'transform' : '';
  fish.forEach((item, i) => {
    const {node,selected,x,y} = item;
    const shift = outward(item);
    item.kx *= .88; item.ky *= .88;
    if (Math.abs(item.kx) + Math.abs(item.ky) > .02) requestRender();
    else {item.kx = 0; item.ky = 0;}
    node.style.left = `${x+shift.x+item.kx}%`;
    node.style.top = `${y+shift.y+item.ky}%`;
    // The chosen pastry straightens as the camera reaches it.
    node.style.setProperty('--tilt-now', `${item.tilt * (selected ? 1-focus : 1)}deg`);
    if (item.mark) {
      item.mark.style.left = node.style.left;
      item.mark.style.top = node.style.top;
      item.mark.style.transform = `translate(-50%, ${node.offsetHeight * (node.tagName === 'IMG' ? .5 : .36) + 10}px)`;
    }
    // The others leave completely before the chosen pastry darkens and fills the screen.
    // Each pastry is painted onto the sheet: pigment marks appear here and
    // there over its shape and thicken until the whole pastry is there.
    // Once complete its edges keep shifting very slightly, as if redrawn.
    // All of them at once.
    const laid = ramp(p, .766, .796);
    node.style.opacity = ramp(laid,0,.12) * (selected ? 1 : 1-ramp(focus,0,.6));
    node.style.clipPath = '';
    node.style.translate = '';
    node.style.rotate = '';
    node.style.scale = '';
    if (selected) {chosenLaid = laid; chosenOpacity = parseFloat(node.style.opacity) || 0;}
    if (carded && !selected) {
      laidNow.push({item, laid, alpha:parseFloat(node.style.opacity) || 0});
      node.style.opacity = 0;
    }
    node.style.filter = selected && traces || carded ? 'none' : !inTitle || reducedMotion.matches ? '' : `url(#${paintIn(i, laid, 1-ramp(p,.855,.895))}) saturate(.62) contrast(.95)`;
  });
  titleFish?.set(carded ? laidNow : null, BOIL_AMP*.3*(1-ramp(p,.855,.895)));
  // Keep the painted pastries' edges alive while the title is simply looked at.
  clearTimeout(boilTimer);
  if (!carded && p > .77 && p < .9 && continuation === 0 && !reducedMotion.matches) boilTimer = setTimeout(requestRender, 120);
  const morph = ramp(p,.915,.978);
  canvas.style.setProperty('--shake','0px');
  drawPortrait(morph);
  if (portraitB) drawPortrait(0,portraitB);
  const expand = ramp(continuation,.05,.4);
  const leave = 1 - clamp((intro.getBoundingClientRect().bottom - viewHeight)/(viewHeight*1.6));
  const exit = 1-ramp(continuation,.055,.30);
  // The caption stays on the dark pastry well after it fills the screen.
  reveal(profile,ramp(p,.968,.996)*(1-ramp(continuation,.3,.42)));
  if (continuation > 0) {
    reveal(question,0);
    // Umber while the profile and interview are on screen, easing back to
    // the page's own dark as the section scrolls away, so there is no seam.
    stage.style.backgroundColor = color(PAPER, UMBER, expand);
  }
  // The pastry only moves a little closer; the grains do the filling.
  canvas.style.setProperty('--box-zoom', pastryZoom(canvas,.26*ramp(travelled,12.81,15.7),stage.clientWidth,1.05*viewHeight));
  // The chosen pastry is drawn by the trace field the whole way, from being
  // painted onto the title page to dissolving into the dark: one picture,
  // never swapped for another. The canvas only keeps its place and size.
  const photo = surfaces.get(canvas);
  if (traces && !tracesWarm && photo?.ready && p > .45 && p < .7) {
    tracesWarm = true;
    (window.requestIdleCallback||setTimeout)(() => traces.warm({el:canvas,atlas:photo.atlas,off:[photo.source.x,photo.source.y],prog:.1,laid:.5,boil:0,opacity:0}));
  }
  if (traces && photo?.ready && chosenOpacity > 0) {
    const pan = ramp(morph,0,.7);
    traces.set({
      el:canvas,
      atlas:photo.atlas,
      off:[photo.source.x + photo.bodyShift.x*pan, photo.source.y + photo.bodyShift.y*pan],
      prog:Math.min(1, ramp(p,.912,.995)*.82 + ramp(continuation,0,.45)*.18),
      laid:chosenLaid,
      boil:continuation === 0 ? BOIL_AMP*.3*(1-ramp(p,.855,.895)) : 0,
      opacity:chosenOpacity*(1 - leave)
    });
    canvas.style.opacity = 0;
  } else traces?.set(null);
  const quoteEntry = ramp(continuation,.39,.58);
  const copyEntry = ramp(continuation,.62,.8);
  const career = clamp((travelled - careerStart) / careerLength);
  const lift = ramp(career,0,.19);
  const bridgeExit = ramp(career,.53,.68);
  const earlierExit = ramp(career,.03,.18);
  reveal(interviewQuote,quoteEntry*(1-earlierExit));
  interviewQuote.style.setProperty('--clear',quoteEntry);
  reveal(interviewCopy,copyEntry*(1-bridgeExit));
  interviewCopy.style.setProperty('--first-paragraph',1-earlierExit);
  interviewQuote.style.transform = `translateY(${((1-quoteEntry)*.18-lift*.44)*viewHeight}px)`;
  interviewCopy.style.transform = `translateY(${((1-copyEntry)*.13-lift*.48-bridgeExit*.06)*viewHeight}px)`;

  // Start on the exact scroll frame at which the final label is stuck on.
  const collapse = clamp((travelled-collapseStart)/collapseLength);
  const shock=ramp(collapse,.54,.94);
  // Distances below are in viewport heights measured from the first broken stroke.
  const storyAt=travelled-collapseStart;
  const recedeLabels=ramp(storyAt,crisisFadeStart-.35,crisisFadeEnd-1);
  // Each job is stuck on as a paper label. As IMF arrives the labels rip in
  // two, one after another, and the torn pieces stay where they were; they
  // dim under IMF and further as the account rises over them.
  jobs.forEach((job,index) => {
    const start = firstJobEntry + index*jobStagger;
    const entry = ramp(career,start,start+jobEntryLength);
    const t = ramp(collapse,.5+index*.04,.66+index*.04);
    // A sharp rip, then the pieces drift out to where they come to rest.
    const tear = 1-Math.pow(1-t,3);
    // Dimmed by darkening, not fading, so overlapping pieces never show
    // through one another; IMF stains them red.
    reveal(job,ramp(entry,0,.5) > .999 ? 1 : ramp(entry,0,.5));
    job.style.setProperty('--dim', ((1-.3*shock)*(1-.68*recedeLabels)).toFixed(3));
    job.style.setProperty('--red', (shock*(1-.4*recedeLabels)).toFixed(3));
    // It arrives from right in front of the screen: large and out of
    // focus, shrinking onto the glass where it sticks.
    const arrive = Math.pow(1-entry,1.5);
    job.style.setProperty('--arrive', arrive.toFixed(4));
    job.style.setProperty('--tear', tear);
    // The same for the pictures (job-labels.js): sharp under soft, red, dark.
    job.style.setProperty('--soft', ramp(arrive,.03,.3).toFixed(3));
    job.style.setProperty('--sharp', (1-ramp(arrive,.28,.6)).toFixed(3));
    job.style.setProperty('--soaked', shock.toFixed(3));
    job.style.setProperty('--late', recedeLabels.toFixed(3));
  });
  reveal(screenCrack,0);
  // As IMF arrives the screen closes in: dark at the centre, red at the edges.
  reveal(crisisGlow, shock*(1-.55*recedeLabels));
  // One short jolt as the labels give way.
  const jolt = reducedMotion.matches ? 0 : Math.sin(clamp((collapse-.5)/.07)*Math.PI);
  document.querySelector('.jobs').style.transform = `translate(${jolt*-6}px, ${jolt*4}px)`;
  // Distances below are in viewport heights measured from the first broken stroke.
  const story=travelled-collapseStart;
  // The account text rises over the stage about one viewport before it
  // releases, so IMF must be gone by then rather than fading under the text.
  const recession=ramp(story,crisisFadeStart-.35,crisisFadeEnd-1);
  // IMF comes in like a failing signal: torn slices, a split colour edge
  // and flicker, settling to a clean mark once it has fully arrived.
  const static_ = shock > 0 && shock < 1 && !reducedMotion.matches ? Math.max(.3, Math.pow(1-shock,.45)) : 0;
  const noise = () => Math.random()*2-1;
  const flicker = static_ && Math.random() < .35*static_ ? .2 : 1;
  reveal(crisis,shock*(1-recession)*flicker);
  crisis.style.setProperty('--crisis-scale', .84+.16*shock);
  const mark = crisis.querySelector('h2');
  mark.style.setProperty('--glitch-on', static_ ? 1 : 0);
  mark.style.transform = static_ ? `translateX(${noise()*18*static_}px) skewX(${noise()*8*static_}deg)` : '';
  mark.style.textShadow = static_ ? `${16*static_}px 0 rgba(80,210,230,.7), ${-16*static_}px 0 rgba(255,40,70,.65)` : '';
  if (static_) for (const n of [1,2]) {
    const top = Math.random()*85;
    mark.style.setProperty(`--g${n}-top`, `${top}%`);
    mark.style.setProperty(`--g${n}-bottom`, `${Math.max(0,100-top-6-Math.random()*22)}%`);
    mark.style.setProperty(`--g${n}-x`, `${noise()*70*static_}px`);
  }
  if (static_) requestRender();

}

// Transfer the existing scene between sticky stages, so the pattern uses the
// same objects, coordinates and image dimensions when it returns.
function quoteTravel(track) {
  const hold = track.nextElementSibling.getBoundingClientRect().top - track.getBoundingClientRect().top - track.firstElementChild.clientHeight;
  return -track.getBoundingClientRect().top / Math.max(1, hold);
}

// `floor` is how much of the quote is left once the text has come over it.
function dimQuote(track, figure, floor=0) {
  const viewport = track.firstElementChild.clientHeight;
  const cover = 1-track.nextElementSibling.getBoundingClientRect().top / viewport;
  const progress = quoteTravel(track);
  // A quote that stays behind the text fades as the text arrives over it.
  const fade = floor > 0 ? ramp(cover,.22,.62) : .75*ramp(progress,.70,1) + .25*ramp(cover,.08,.53);
  figure.style.setProperty('--quote-dim',1-(1-floor)*fade);
  return progress;
}

// The words stay faintly behind the reporting that rises over them. The
// quote is pinned until that text has gone off the top, fading out as it
// leaves, and the next scene comes up behind it.
function lingerQuote(track, figure) {
  const progress = dimQuote(track,figure,.16);
  const follow = track.nextElementSibling;
  const height = `calc(var(--hold) + 172svh + ${follow.offsetHeight}px)`;
  if (track.style.height !== height) track.style.height = height;
  const view = track.firstElementChild.clientHeight;
  const box = follow.getBoundingClientRect();
  meltQuote(figure === familyQuotes ? familyMelt : observationMelt, Math.round(ramp(1 - box.top/view, .08, .75)*60)/60);
  const gone = ramp(1 - box.bottom/view, .45, .92);
  const dim = parseFloat(figure.style.getPropertyValue('--quote-dim')) || 0;
  figure.style.setProperty('--quote-dim', dim*(1-gone));
  return progress;
}

function renderFamilyQuotes() {
  const progress = lingerQuote(familyScene,familyQuotes);
  // Kept well clear of the red IMF screen above: the quote only shows once
  // that screen's lower edge is a good way above it, and leaves first when
  // the reader scrolls back up.
  const clearance = familyQuotes.getBoundingClientRect().top - stage.getBoundingClientRect().bottom;
  const clear = ramp(clearance, 60, 260);
  familyQuotes.style.setProperty('--first-quote-opacity',ramp(progress,0,.23)*clear);
  familyQuotes.style.setProperty('--reply-opacity',ramp(progress,.29,.50)*clear);
}

// The photograph of the shop arrives sharp, then falls out of focus and
// darkens while B's story passes over it.
const bStoryPhoto = document.querySelector('.b-story-backdrop');
const bStoryText = document.querySelectorAll('.b-story-copy p');
function renderBStory() {
  const view = bStoryPhoto.clientHeight;
  const top = bStoryText[0].getBoundingClientRect().top / view;
  const bottom = bStoryText[bStoryText.length-1].getBoundingClientRect().bottom / view;
  bStoryPhoto.style.setProperty('--read', (ramp(1-top,.1,.55)*ramp(bottom,0,.3)).toFixed(3));
}

// As the text comes over a quote it loses its shape, like ink in water.
function makeMelt(id, figure) {
  if (!figure) return null;
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('width','0');
  svg.setAttribute('height','0');
  svg.style.position = 'absolute';
  svg.innerHTML = `<filter id="${id}" x="-15%" y="-40%" width="130%" height="180%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".011 .019" numOctaves="2" seed="5" result="water"/>
    <feDisplacementMap in="SourceGraphic" in2="water" scale="0" xChannelSelector="R" yChannelSelector="G" result="moved"/>
    <feGaussianBlur in="moved" stdDeviation="0"/>
  </filter>`;
  document.body.append(svg);
  return {id,figure,move:svg.querySelector('feDisplacementMap'),blur:svg.querySelector('feGaussianBlur'),last:0};
}
const familyMelt = makeMelt('ink-melt-a', familyQuotes);
const observationMelt = makeMelt('ink-melt-b', bObservationFigure);
function meltQuote(m, amount) {
  const melt = reducedMotion.matches ? 0 : amount;
  if (melt === m.last) return;
  m.last = melt;
  const size = parseFloat(getComputedStyle(m.figure.querySelector('blockquote')).fontSize) || 40;
  m.move.setAttribute('scale', (size*.62*melt).toFixed(1));
  m.blur.setAttribute('stdDeviation', (size*.045*melt).toFixed(2));
  m.figure.style.filter = melt > .002 ? `url(#${m.id})` : '';
}

function renderBQuotes() {
  renderBStory();
  const opening = dimQuote(bOpening.closest('.b-quote-scene'),bOpening);
  // The introducing line has the screen to itself, leaves, and only then do
  // the words appear in its place.
  bOpening.style.setProperty('--b-lead-opacity',ramp(opening,-.16,0)*(1-ramp(opening,.2,.31)));
  bOpening.style.setProperty('--b-quote-opacity',ramp(opening,.39,.51));
  const observation = lingerQuote(bObservationQuote,bObservationFigure);
  // It waits until the photograph above has scrolled away.
  bObservationFigure.style.setProperty('--b-closing-opacity',ramp(observation,.31,.48));
}

// B's is the pastry above A's: the camera goes up to it. On the title it lies
// below the page; while A's still fills the screen, with all others out of
// sight, the two trade places and pictures, and trade back on the way up.
const B_PHOTO = 'images/fishw-4.webp';
let aboveA = null;
function placeB(slotA) {
  if (!aboveA) {
    const higher = fish.filter(item => item !== slotA && item.node !== portraitB && item.y < slotA.y-30)
      .sort((a,b) => Math.abs(a.x-slotA.x)-Math.abs(b.x-slotA.x))[0];
    const own = canvas.dataset.photo, theirs = higher?.node.getAttribute('src');
    aboveA = {higher, src:theirs};
    if (higher && theirs !== own) {
      setSurfacePhoto(portraitB, theirs);
      higher.node.src = B_PHOTO === own ? PASTRY_PHOTOS.find(src => src !== own && src !== theirs) : B_PHOTO;
    } else if (B_PHOTO === own) setSurfacePhoto(portraitB, PASTRY_PHOTOS[0]);
  }
  const {higher} = aboveA;
  // Nothing lies higher than the one that was picked: then just above it.
  return higher ? {x:higher.x,y:higher.y} : {x:slotA.x + (slotA.x > 50 ? -8 : 8),y:slotA.y-85};
}
function unplaceB() {
  if (!aboveA) return;
  if (aboveA.higher) aboveA.higher.node.src = aboveA.src;
  setSurfacePhoto(portraitB, B_PHOTO);
  aboveA = null;
}

function renderSecondIntro() {
  const field = document.querySelector('.fish-field');
  const height = secondStage.offsetHeight;
  const top = secondIntro.getBoundingClientRect().top;
  if (top > 0 || !height) {
    if (field.parentElement === secondStage) {
      question.after(field, traceField, profile);
      portraitB.style.setProperty('--box-zoom',1);
      unplaceB();
    }
    return false;
  }

  // The pastries, the grain field and the caption move to this stage
  // together, in the same order, so they layer as they did above.
  if (field.parentElement !== secondStage) secondStage.prepend(field, traceField, profile);
  const travel = -top/height;
  // The page is light again behind the grains before the first of them let go.
  const pullback = ramp(travel,0,.25);
  const pan = ramp(travel,1.36,2.45);
  const morph = ramp(travel,2.48,3.45);
  const fill = ramp(travel,4.10,5.15);
  const slotA = fish.find(item => item.selected);
  const homeB = fish.find(item => item.node === portraitB), slotB = placeB(slotA);

  field.style.transform = `translate(${50-mix(slotA.x,slotB.x,pan)}%, ${52-mix(slotA.y,slotB.y,pan)}%)`;
  for (const item of fish) {
    const {node} = item, {x,y} = node === portraitB ? slotB : item === aboveA.higher ? homeB : item;
    node.style.left = `${x}%`;
    node.style.top = `${y}%`;
    // The title's spread-from-centre scale may still be on a pastry (after
    // scrolling back, or a jump past the title), which shifts B off centre.
    node.style.scale = '1';
    // Every other pastry leaves once B starts to darken, so nothing shows
    // in front of or beside B's growing silhouette.
    // While A's dark pastry still fills the screen every other pastry,
    // B's included, stays hidden; they return only as its crust comes back.
    const back = ramp(travel,1,1.55);
    node.style.opacity = node === portraitB ? back : node === canvas ? (1-.62*pan)*(1-ramp(travel,2.48,3.0)) : back*(1-.62*pan)*(1-ramp(travel,2.48,3.0));
    node.style.zIndex = node === portraitB ? 3 : node === canvas ? 2 : '';
    node.style.setProperty('--shake','0px');
  }

  // Once A's caption is gone the grains gather back into A's pastry, the
  // reverse of how it came apart. Then B comes apart the same way A did:
  // it moves only a little closer while its grains fill the screen.
  // It takes as long over it as it did to come apart.
  const gathered = clamp((travel-.08)/1.45);
  const restoreA = 1-.5*gathered-.5*ramp(gathered,0,1);
  const scatterB = Math.min(1, ramp(travel,2.48,3.4)*.82 + ramp(travel,3.4,3.9)*.18);
  canvas.style.setProperty('--box-zoom',pastryZoom(canvas,.26*restoreA,secondStage.clientWidth,1.05*height));
  portraitB.style.setProperty('--box-zoom',pastryZoom(portraitB,.26*ramp(travel,2.48,4.2),secondStage.clientWidth,1.05*height));
  drawPortrait(0);
  drawPortrait(0,portraitB);
  // One picture at a time is drawn by the grain field; the other stays a
  // plain canvas. Each hands over while it is still a whole pastry.
  const glSurface = restoreA > 0 ? canvas : scatterB > 0 ? portraitB : null;
  const glPhoto = glSurface && surfaces.get(glSurface);
  if (traces && glPhoto?.ready) {
    const t = glSurface === canvas ? restoreA : scatterB;
    const pan = ramp(glSurface === canvas ? restoreA : morph,0,.7);
    const shown = parseFloat(glSurface.style.opacity);
    traces.set({
      el:glSurface,
      atlas:glPhoto.atlas,
      off:[glPhoto.source.x + glPhoto.bodyShift.x*pan, glPhoto.source.y + glPhoto.bodyShift.y*pan],
      prog:t,
      laid:1,
      boil:0,
      opacity:glSurface === canvas ? 1 : (isNaN(shown) ? 1 : shown)
    });
    glSurface.style.opacity = 0;
  } else traces?.set(null);
  // A's caption is not shown again here; A's story has already ended.
  reveal(profile,0);
  reveal(profileB,ramp(travel,3.4,3.68)*(1-ramp(travel,4.75,5.05)));
  const daylight = pullback*(1-fill);
  secondStage.style.backgroundColor = color(UMBER,PAPER,daylight);
  if (chapterStage) renderChapterTransition();
  return true;
}

// '귀천' comes last: it wells up out of the gap like ink through paper. It
// runs on its own clock, and is finished at once if the reader scrolls on.
const rankType = document.createElement('span');
rankType.className = 'rank-type';
rankType.setAttribute('aria-hidden','true');
rankType.textContent = '귀천';
document.querySelector('.rank-origin')?.append(rankType);
// The rest of the sentence is written in ink, stroke by stroke from the left,
// while the line crackles like a bad signal; it settles once it is written.
const rankInk = (() => {
  const block = document.querySelector('.rank-quote blockquote');
  if (!block) return null;
  const chars = [];
  let at = 0;
  block.querySelectorAll('.rank-context').forEach(part => {
    const breaks = [...part.childNodes];
    part.textContent = '';
    for (const node of breaks) {
     if (node.nodeType !== 3) {part.append(node);continue;}
     for (const ch of node.textContent) {
      if (/\s/.test(ch)) {part.append(ch);at += 45;continue;}
      const span = document.createElement('span');
      span.className = 'ink-ch';
      span.textContent = ch;
      part.append(span);
      chars.push({span,at,last:-1});
      at += /[,.]/.test(ch) ? 260 : 88;
     }
    }
  });
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('width','0');
  svg.setAttribute('height','0');
  svg.style.position = 'absolute';
  // Noise stretched into thin horizontal bands, pushing sideways only.
  // Below it, an ink edge with no wander: rounded but easy to read, and the
  // same wherever the letters stand.
  svg.innerHTML = `<filter id="ink-clean" x="-6%" y="-25%" width="112%" height="150%" color-interpolation-filters="sRGB">
    <feGaussianBlur in="SourceGraphic" stdDeviation=".7" result="soft"/>
    <feComponentTransfer in="soft" result="edge"><feFuncA type="linear" slope="4" intercept="-1.4"/></feComponentTransfer>
    <feGaussianBlur in="edge" stdDeviation="4" result="wide"/>
    <feComponentTransfer in="wide" result="halo"><feFuncA type="linear" slope=".16"/></feComponentTransfer>
    <feMerge><feMergeNode in="halo"/><feMergeNode in="edge"/></feMerge>
  </filter><filter id="ink-crackle" x="-8%" y="-20%" width="116%" height="140%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".006 .21" numOctaves="2" seed="1" result="bands"/>
    <feColorMatrix in="bands" type="matrix" values="1 0 0 0 0  0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 1" result="push"/>
    <feDisplacementMap in="SourceGraphic" in2="push" scale="0" xChannelSelector="R" yChannelSelector="G"/>
  </filter>`;
  document.body.append(svg);
  return {block,chars,length:at+160,start:null,jolt:0,
    bands:svg.querySelector('feTurbulence'),push:svg.querySelector('feDisplacementMap')};
})();
// Returns how long ago the writing finished, in ms (negative while writing).
function writeRank(on, finish, calm) {
  const ink = rankInk, now = performance.now();
  if (!on) ink.start = null;
  else if (ink.start === null) ink.start = now;
  const since = !on ? -1 : finish || reducedMotion.matches ? Infinity : now - ink.start;
  for (const c of ink.chars) {
    const p = clamp((since - c.at)/170);
    if (p === c.last) continue;
    c.last = p;
    c.span.style.setProperty('--w', p.toFixed(3));
    c.span.classList.toggle('is-dry', p === 1);
  }
  const rest = since - ink.length;
  // It has died away by the time the last word comes up.
  const crackle = !on || reducedMotion.matches ? 0 : (1 - ramp(rest, -200, 420))*(1 - calm);
  if (crackle > 0) {
    if (now - ink.jolt > 65) {
      ink.jolt = now;
      const size = parseFloat(getComputedStyle(ink.block).fontSize) || 40;
      // Mostly a fine buzz, now and then a harder tear.
      const hit = Math.random() < .2 ? .72 : .18 + Math.random()*.34;
      ink.bands.setAttribute('seed', 1 + Math.floor(Math.random()*90));
      ink.push.setAttribute('scale', (size*.28*hit*crackle).toFixed(1));
    }
    requestRender();
  }
  ink.block.classList.toggle('is-crackling', crackle > 0);
  // Keep the clock running until the typing that follows can begin, even if
  // the reader has stopped scrolling.
  if (on && rest < 900) requestRender();
  return on ? rest : -Infinity;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
function inkFilter(markup) {
  const svg = document.createElementNS(SVG_NS,'svg');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('width','0');
  svg.setAttribute('height','0');
  svg.style.position = 'absolute';
  svg.innerHTML = markup;
  document.body.append(svg);
  return name => svg.querySelector(`[data-ink="${name}"]`);
}

// The word arrives as wet patches that spread, run together and draw in to
// the letters. It ends on exactly the edge that #ink-clean gives.
const wellInk = inkFilter(`<filter id="ink-well" x="-70%" y="-90%" width="240%" height="280%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".022 .028" numOctaves="3" seed="8" result="paper"/>
  <feDisplacementMap data-ink="run" in="SourceGraphic" in2="paper" scale="0" xChannelSelector="R" yChannelSelector="G" result="run"/>
  <feGaussianBlur data-ink="wet" in="run" stdDeviation=".7" result="wet"/>
  <feComponentTransfer in="wet" result="pool"><feFuncA data-ink="pool" type="linear" slope="4" intercept="-1.4"/></feComponentTransfer>
  <feColorMatrix data-ink="reach" in="paper" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 7 1" result="reach"/>
  <feComposite in="pool" in2="reach" operator="in" result="edge"/>
  <feGaussianBlur data-ink="seep" in="edge" stdDeviation="4" result="wide"/>
  <feComponentTransfer in="wide" result="halo"><feFuncA data-ink="halo" type="linear" slope=".16"/></feComponentTransfer>
  <feMerge><feMergeNode in="halo"/><feMergeNode in="edge"/></feMerge>
</filter>`);
let rankStart = null, rankSoak = -1;
function soakRank(on, finish) {
  if (!on) rankStart = null;
  else if (rankStart === null) rankStart = performance.now();
  const since = !on ? 0 : finish || reducedMotion.matches ? Infinity : performance.now() - rankStart;
  const soak = clamp(since/2600);
  if (soak !== rankSoak) {
    rankSoak = soak;
    const size = parseFloat(getComputedStyle(rankType).fontSize) || 40;
    const spread = ramp(soak,0,.72), dry = ramp(soak,.25,1);
    wellInk('run').setAttribute('scale', (size*.62*(1-dry)).toFixed(1));
    wellInk('wet').setAttribute('stdDeviation', mix(size*.085,.7,dry).toFixed(2));
    wellInk('pool').setAttribute('slope', mix(7,4,dry).toFixed(2));
    wellInk('pool').setAttribute('intercept', mix(-1.7,-1.4,dry).toFixed(2));
    wellInk('reach').setAttribute('values', `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 7 ${mix(-5.6,1,spread).toFixed(2)}`);
    wellInk('seep').setAttribute('stdDeviation', mix(size*.22,4,dry).toFixed(2));
    wellInk('halo').setAttribute('slope', mix(.7,.16,dry).toFixed(2));
    rankType.style.opacity = soak > 0 ? 1 : 0;
  }
  if (on && soak < 1) requestRender();
  return soak === 1;
}

// '귀천' gives way to '선입견': the word reddens, melts into one boiling
// pool that throws off drops, and the pool sets as the new word. Where the
// reader stops, the ink keeps moving.
const turnInk = inkFilter(`<filter id="ink-turn" x="-40%" y="-75%" width="180%" height="250%" color-interpolation-filters="sRGB">
  <feTurbulence data-ink="boil" type="fractalNoise" baseFrequency=".012 .017" numOctaves="3" seed="3" result="noise"/>
  <feDisplacementMap data-ink="run" in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G" result="run"/>
  <feGaussianBlur data-ink="melt" in="run" stdDeviation="0" result="melt"/>
  <feComponentTransfer in="melt"><feFuncA data-ink="edge" type="linear" slope="1" intercept="0"/></feComponentTransfer>
</filter>`);
const RED = [222,52,36], GOLD = [232,188,85];
// Once it stands alone the word is wet, heavy ink: frayed along the fibres,
// pooled darker in places, seeping a little. At k = 0 it is #ink-clean again,
// so it leaves the sentence without a jump.
const headInk = inkFilter(`<filter id="ink-head" x="-40%" y="-75%" width="180%" height="250%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="2" seed="6" data-boil result="wander"/>
  <feDisplacementMap data-ink="run" in="SourceGraphic" in2="wander" scale="0" xChannelSelector="R" yChannelSelector="G" result="run"/>
  <feTurbulence type="fractalNoise" baseFrequency=".11" numOctaves="2" seed="3" result="fibre"/>
  <feDisplacementMap data-ink="fray" in="run" in2="fibre" scale="0" xChannelSelector="R" yChannelSelector="G" result="fray"/>
  <feGaussianBlur data-ink="wet" in="fray" stdDeviation=".7" result="wet"/>
  <feComponentTransfer in="wet" result="edge"><feFuncA data-ink="edge" type="linear" slope="4" intercept="-1.4"/></feComponentTransfer>
  <feTurbulence type="fractalNoise" baseFrequency=".024 .03" numOctaves="3" seed="21" result="damp"/>
  <feColorMatrix data-ink="pool" in="damp" type="matrix" values="0 0 0 0 .16  0 0 0 0 .02  0 0 0 0 .01  0 0 0 0 0" result="dark"/>
  <feComposite in="dark" in2="edge" operator="in" result="pool"/>
  <feGaussianBlur data-ink="seep" in="edge" stdDeviation="4" result="wide"/>
  <feComponentTransfer in="wide" result="halo"><feFuncA data-ink="halo" type="linear" slope=".16"/></feComponentTransfer>
  <feMerge><feMergeNode in="halo"/><feMergeNode in="edge"/><feMergeNode in="pool"/></feMerge>
</filter>`);
let headSet = '';
function wetHead(k, size) {
  if (reducedMotion.matches) k = 0;
  const key = `${k.toFixed(2)} ${size.toFixed(0)}`;
  if (key !== headSet) {
    headSet = key;
    headInk('run').setAttribute('scale', (size*.12*k).toFixed(1));
    headInk('fray').setAttribute('scale', (size*.05*k).toFixed(1));
    headInk('wet').setAttribute('stdDeviation', mix(.7,Math.max(.8,size*.011),k).toFixed(2));
    headInk('edge').setAttribute('slope', mix(4,7,k).toFixed(2));
    headInk('edge').setAttribute('intercept', mix(-1.4,-2.7,k).toFixed(2));
    headInk('pool').setAttribute('values', `0 0 0 0 .16  0 0 0 0 .02  0 0 0 0 .01  0 0 0 ${(2*k).toFixed(2)} ${(-.88*k).toFixed(2)}`);
    headInk('seep').setAttribute('stdDeviation', mix(4,Math.max(3,size*.06),k).toFixed(2));
    headInk('halo').setAttribute('slope', mix(.16,.34,k).toFixed(2));
  }
  return 'url(#ink-head)';
}
const stain = chapterStage && makeStain(chapterStage);
// Angle, distance and size of each drop, in ems of the word.
const INK_DROPS = [[8,1.9,.13],[33,1.55,.07],[58,1.0,.1],[84,.85,.05],[112,.95,.09],[141,1.5,.06],[168,1.95,.1],[197,1.75,.06],[222,1.3,.12],[251,.9,.06],[283,.95,.11],[310,1.25,.05],[338,1.8,.09],
  [20,2.35,.05],[46,1.3,.04],[71,1.25,.06],[98,1.35,.08],[126,1.2,.04],[154,2.3,.07],[182,2.5,.05],[210,1.45,.08],[236,1.5,.05],[267,1.3,.07],[296,1.65,.06],[324,1.4,.1],[351,2.6,.06]];
const melt = chapterStage && window.makeTurnMelt?.(chapterStage, INK_DROPS);
let turnAt = 0;
function turnRank(morph, exchange, size, targetSize, width, ink) {
  if (exchange === 1) {
    if (morph.childElementCount) morph.replaceChildren();
    morph.style.filter = '';
    return;
  }
  if (!morph.children.length) {
    for (const text of ['귀천','선입견']) {
      const span = document.createElement('span');
      span.textContent = text;
      morph.append(span);
    }
    for (const [,,d] of INK_DROPS) {
      const drop = document.createElement('i');
      drop.style.width = drop.style.height = `${d}em`;
      morph.append(drop);
    }
  }
  const [from,to,...drops] = morph.children;
  const still = reducedMotion.matches;
  const energy = still ? 0 : Math.sin(clamp(exchange)*Math.PI);
  const pool = Math.pow(energy,.8);
  from.style.opacity = 1-ramp(exchange,.5,.74);
  to.style.opacity = ramp(exchange,.26,.5);
  to.style.visibility = exchange > .26 ? 'visible' : 'hidden';
  morph.style.color = exchange > 0 ? color(GOLD,RED,ramp(exchange,.04,.42)) : '';
  // It swells as it boils over, then draws in to its final size.
  const swell = width < 650 ? .12 : .4;
  morph.style.transform = exchange > 0 ? `translate(-50%,-50%) scale(${(1+swell*energy).toFixed(3)})` : '';
  const burst = ramp(exchange,.22,.6), fall = 1-ramp(exchange,.62,.94);
  drops.forEach((drop,i)=>{
    const angle = INK_DROPS[i][0]*Math.PI/180, far = INK_DROPS[i][1]*(.25+.75*burst)*(width < 650 ? .8 : 1);
    drop.style.transform = `translate(-50%,-50%) translate(${(Math.cos(angle)*far).toFixed(3)}em,${(Math.sin(angle)*far*.8).toFixed(3)}em) scale(${still ? 0 : (burst*fall*1.6).toFixed(3)})`;
  });
  if (energy <= .001) {
    morph.style.filter = ink;
    return;
  }
  const now = performance.now();
  if (now - turnAt > 30) {
    turnAt = now;
    // Easing the grain of the noise in and out makes the pool flow.
    turnInk('boil').setAttribute('baseFrequency', `${(.012+.0026*Math.sin(now/620)).toFixed(5)} ${(.017+.0034*Math.sin(now/790+1)).toFixed(5)}`);
  }
  turnInk('run').setAttribute('scale', (targetSize*.86*pool).toFixed(1));
  turnInk('melt').setAttribute('stdDeviation', (targetSize*.1*pool).toFixed(2));
  const edge = Math.min(1,energy*3);
  turnInk('edge').setAttribute('slope', mix(1,11,edge).toFixed(2));
  turnInk('edge').setAttribute('intercept', mix(0,-4,edge).toFixed(2));
  morph.style.filter = `url(#ink-turn) ${ink}`;
  requestRender();
}

function renderChapterTransition() {
  const height = chapterStage.offsetHeight;
  let travel = -chapterTransition.getBoundingClientRect().top/Math.max(1,height);
  if (travel < -1) return;
  // The sentence is there first, with a gap; the word wells up in it later.
  const written = writeRank(travel > .03, travel > 1.56, ramp(travel,1.61,1.95));
  const soaked = soakRank(travel > .3 && written > 500, travel > 1.56);
  const nightfall = ramp(travel,0,.3);
  // Hold the full quote, then the finished sentence, for a stretch of scroll.
  if (travel > .31) travel -= Math.min(1.15,travel-.31);
  // The change of word takes its time: half a screen's progress over 1.2.
  if (travel > 1.25) travel = travel < 2.45 ? 1.25+(travel-1.25)*.5/1.2 : travel-.7;
  for (const [at,length] of [[1.8,.35],[2.6,.5]]) {
    if (travel > at) travel -= Math.min(length,travel-at);
  }

  const quote = chapterStage.querySelector('.rank-quote');
  const origin = quote.querySelector('.rank-origin');
  const morph = chapterStage.querySelector('.rank-morph');
  const result = chapterStage.querySelector('.bias-result');
  const sentence = chapterStage.querySelector('.bias-sentence');
  const slot = sentence.querySelector('.bias-slot');
  const target = slot.getBoundingClientRect();
  const sentenceSize = parseFloat(getComputedStyle(slot).fontSize);
  const bounds = chapterStage.getBoundingClientRect();
  const word = origin.getBoundingClientRect();
  const enter = written > -Infinity ? 1 : 0;
  const isolate = ramp(travel,.46,.82);
  const centre = ramp(travel,.84,1.21);
  const exchange = clamp((travel-1.25)/.5);
  const fit = ramp(travel,1.86,2.52);
  const size = parseFloat(getComputedStyle(origin).fontSize);
  const targetSize = Math.min(190,Math.max(98,bounds.width*.13),(bounds.width-48)/3.1);

  reveal(quote,enter*(1-ramp(travel,.82,.86)));
  // The rest of the sentence dissolves and leaves the word where it stands.
  quote.querySelectorAll('.rank-context').forEach(node=>{
    reveal(node,1-isolate);
    node.style.filter = isolate > 0 && isolate < 1 && !reducedMotion.matches ? `url(#ink-clean) blur(${(isolate*.16).toFixed(3)}em)` : '';
  });
  morph.style.left = `${mix(word.left+word.width/2-bounds.left,bounds.width/2,centre)}px`;
  morph.style.top = `${mix(word.top+word.height/2-bounds.top,height/2,centre)}px`;
  morph.style.setProperty('--rank-size',`${mix(size,targetSize,centre)}px`);
  morph.style.setProperty('--rank-weight',mix(700,850,centre));
  // The same ink as the sentence, until it grows into a headline.
  morph.classList.toggle('is-inked', centre < .5);
  morph.classList.toggle('is-crackling', rankInk.block.classList.contains('is-crackling'));
  morph.style.letterSpacing = `${mix(-.03,-.065,centre)}em`;
  // The word that later changes shape takes over, identical and in place.
  rankType.style.visibility = soaked ? 'hidden' : '';
  reveal(morph,soaked && exchange < 1 ? enter : 0);
  reveal(result,exchange===1 ? 1 : 0);
  const transitionOut = ramp(travel,2.66,2.92);
  // This exchange plays in a darker room than the scenes before it, and the
  // dark holds until daylight comes up on the second part.
  chapterStage.style.backgroundColor = color(UMBER,[9,7,6],nightfall);
  // The same red that closed in at the IMF crisis comes back, flares as the
  // new word sets, and all but leaves under the sentence.
  const flare = ramp(exchange,.1,.6)*(1-.82*fit)*(1-transitionOut);
  chapterStage.style.setProperty('--red',flare.toFixed(3));
  reveal(sentence,fit>0 ? 1-transitionOut : 0);
  if (exchange===1) reveal(result,1-transitionOut);

  sentence.style.setProperty('--bias-lead-opacity',ramp(fit,.60,.96));
  sentence.style.setProperty('--bias-tail-opacity',ramp(fit,.83,1));
  result.style.left = `${mix(bounds.width/2,target.left+target.width/2-bounds.left,fit)}px`;
  result.style.top = `${mix(height/2,target.top+target.height/2-bounds.top,fit)}px`;
  result.style.fontSize = `${mix(targetSize,sentenceSize,fit)}px`;
  result.style.fontWeight = mix(850,800,fit);
  result.style.lineHeight = mix(1.16,1.35,fit);
  result.style.letterSpacing = `${mix(-.065,-.05,fit)}em`;
  // Wet from the moment it is left alone, and as the new word till the end.
  const crackling = morph.classList.contains('is-crackling') ? ' url(#ink-crackle)' : '';
  const ink = isolate > 0 ? wetHead(exchange === 1 ? 1-.25*fit : isolate, exchange === 1 ? mix(targetSize,sentenceSize,fit) : mix(size,targetSize,centre)) : '';
  result.style.filter = exchange === 1 ? ink : '';
  // melt.js plays the change itself; the page's own words wait at rest under it.
  const melting = !reducedMotion.matches && melt?.((travel-1.25)/.5, targetSize, travel > -1 && travel < 2.2);
  turnRank(morph, melting && exchange < 1 ? 0 : exchange, size, targetSize, bounds.width, ink && ink+crackling);
  // Paste or blood: a little under the word as it sets, then all round them.
  const half = sentence.getBoundingClientRect();
  stain?.(.34*ramp(exchange,.45,1)+.66*ramp(travel,1.8,2.5),1-transitionOut,[Math.max(half.width*.5,1),Math.max(half.height*.9,1)]);
}

function requestRender() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(render);
}

function measure() {
  layoutCrack();
  document.documentElement.style.setProperty('--page-w', `${document.documentElement.clientWidth}px`);
  suffixWidth = suffix.getBoundingClientRect().width / (Number(question.style.getPropertyValue('--question-scale')) || 1);
  fish.forEach(readSlot);
  // The lone word is enlarged as far as the screen comfortably allows.
  pencil.invalidate();
  quotePx = parseFloat(getComputedStyle(document.querySelector('.quotes')).fontSize) || 40;
  headlinePx = parseFloat(getComputedStyle(word).fontSize) || 76;
  voiceInks.forEach(f => {f.size = 0;});
  quotes.forEach(({node}) => {node.away = false;});
  soloScale = Math.max(1, Math.min(2.1, stage.clientWidth * .9 / Math.max(1, word.offsetWidth), stage.clientHeight * .3 / Math.max(1, word.offsetHeight)));
  requestRender();
}

addEventListener('scroll', requestRender, {passive: true});
addEventListener('resize', measure);
reducedMotion.addEventListener('change', requestRender);
new ResizeObserver(measure).observe(suffix);
document.fonts.ready.then(measure);
suffixWidth = suffix.offsetWidth;
render();

// Documentary film grain over the whole article. The specks are only ever
// lighter than what is under them, so they show on the dark scenes and vanish
// on the white pages without any scene having to switch them.
(function filmGrain() {
  const size = 320;
  const tile = document.createElement('canvas');
  tile.width = tile.height = size;
  const pen = tile.getContext('2d');
  const fine = new Float32Array(size*size);
  for (let i = 0; i < fine.length; i++) fine[i] = (Math.random()+Math.random()+Math.random())/3;
  const at = (x, y) => fine[((y+size)%size)*size + (x+size)%size];
  const image = pen.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    // Neighbouring specks clump a little, as silver grain does.
    const clump = (at(x-1,y)+at(x+1,y)+at(x,y-1)+at(x,y+1))/4;
    const v = clamp((.62*at(x,y) + .38*clump - .51) * 4.6);
    const i = (y*size + x)*4;
    image.data[i] = 255; image.data[i+1] = 246; image.data[i+2] = 232;
    image.data[i+3] = Math.round(v*255);
  }
  pen.putImageData(image, 0, 0);
  const layer = document.createElement('div');
  layer.className = 'doc-grain';
  layer.setAttribute('aria-hidden', 'true');
  const grainTile = `url(${tile.toDataURL()})`;
  layer.style.backgroundImage = grainTile;
  document.querySelector('.part-two-scene')?.style.setProperty('--grain-tile', grainTile);
  document.body.append(layer);

  // The white pages have a tooth of their own: dark specks that hold still.
  // One speck to a screen pixel, each on its own, so it reads as surface.
  for (let i = 0; i < fine.length; i++) {
    image.data[i*4] = 74; image.data[i*4+1] = 62; image.data[i*4+2] = 46;
    image.data[i*4+3] = Math.round(Math.pow(Math.random(),5)*255);
  }
  pen.putImageData(image, 0, 0);
  const paper = document.createElement('div');
  paper.className = 'page-grain';
  paper.setAttribute('aria-hidden', 'true');
  paper.style.backgroundImage = `url(${tile.toDataURL()})`;
  document.body.append(paper);
  // Scenes with cards or pictures on the page carry the same grain on their
  // own ground, under those things; the layer above leaves them alone.
  const ground = document.createElement('canvas');
  ground.width = ground.height = size;
  window.pageGrain = ground;
  let strength = 0;
  const fit = () => {
    const root = document.documentElement.style, speck = `${size/Math.max(1, devicePixelRatio || 1)}px`;
    paper.style.backgroundSize = speck;
    root.setProperty('--page-grain-size', speck);
    const now = +getComputedStyle(paper).opacity;
    if (now === strength) return;
    strength = now;
    const g = ground.getContext('2d');
    g.clearRect(0, 0, size, size); g.globalAlpha = strength; g.drawImage(tile, 0, 0);
    root.setProperty('--page-grain', `url(${ground.toDataURL()})`);
  };
  fit(); addEventListener('resize', fit);
  const mapScene = document.querySelector('.map-scene');
  const priceScene = document.querySelector('.price-lead');
  const grounded = [mapScene, priceScene, document.querySelector('.sales-story'),
    // The dark scenes go without it altogether: over them its specks are a shade
    // lighter than the ground, and its edge showed as a sheet sliding up.
    ...document.querySelectorAll('.c-story > :not(.is-light),.place > .place-dark:not(.is-light),.story-closing,.freedom-transition,.bench-scene')].filter(Boolean);

  // The grain steps back while there is text to read, and over the
  // photograph it is fainter still and turns over slowly.
  const texts = document.querySelectorAll('.account-hold,.family-follow,.b-story-copy,.b-observation-notes,.place-copy');
  const photo = document.querySelector('.b-story');
  const shown = (node, view) => {
    const box = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    return Math.max(0, Math.min(box.bottom - parseFloat(style.paddingBottom), view) - Math.max(box.top + parseFloat(style.paddingTop), 0)) / view;
  };
  let queued = false;
  const settle = () => {
    queued = false;
    const view = innerHeight;
    let text = 0;
    for (const node of texts) text = Math.max(text, shown(node, view));
    const picture = photo ? ramp(shown(photo, view), .05, .4) : 0;
    const dark = chapterTransition ? ramp(shown(chapterTransition, view), .6, 1) : 0;
    let above = 0, below = 0;
    const dots = devicePixelRatio || 1, snap = v => Math.round(v*dots)/dots;
    for (const scene of grounded) {
      let box = scene.getBoundingClientRect();
      // Below the map the dark runs out in grain; the page's own begins within it.
      if (scene === mapScene && box.height) {
        const gap = scene.nextElementSibling.getBoundingClientRect();
        box = {top:box.top, height:box.height, bottom:gap.top + gap.height*(gap.height > view ? .62 : 0)};
      }
      if (!box.height || box.bottom <= 0 || box.top >= view || scene.classList.contains('is-day')
        || box.top > 0 && scene.classList.contains('witness')
        || box.bottom <= view*1.04 && scene.classList.contains('pair-group')
        || box.top <= 0 && scene.classList.contains('freedom-transition')
        // Over the title before it, unseen, until the eyes are shut.
        || scene.classList.contains('bench-scene') && box.top > -view*.68) continue;
      if (box.top > 0) below = Math.max(below, view - box.top);
      else above = Math.max(above, Math.min(view, box.bottom - (scene === mapScene ? 0 : 2)));
    }
    paper.style.clipPath = above + below >= view - 3 ? 'inset(100% 0 0 0)' : above || below ? `inset(${snap(above)}px 0 ${snap(below)}px 0)` : '';
    // Into the price signs there is no edge at all: the layer thins out over the
    // end of the text as that text's own grain comes in (.day-reading::after).
    // Cut off there, it left a hairline whenever the page stood between two pixels.
    const join = priceScene ? priceScene.getBoundingClientRect().top + 2 : -1;
    const thin = join > 0 && join < view + 160 ? `linear-gradient(#000 ${(join - 160).toFixed(1)}px,transparent ${join.toFixed(1)}px)` : '';
    if (paper.style.maskImage !== thin) paper.style.maskImage = thin;
    // Nothing flickers over the phone and what people say around it.
    const map = mapScene && mapScene.getBoundingClientRect();
    const phone = map && map.bottom > 0 ? ramp(-map.top/view, 3.3, 4) : 0;
    // Nor over the price signs.
    const price = priceScene ? -priceScene.getBoundingClientRect().top/view : -1;
    const signs = ramp(price, 0, .3)*(1 - ramp(price, 2.9, 3.2));
    const stall = document.querySelector('.bench-scene');
    const bare = stall ? ramp(-stall.getBoundingClientRect().top/view, .25, .6) : 0;
    const level = Math.min(1 - bare, 1 - signs, 1 - .5*dark, 1 - .6*ramp(text, 0, .22), 1 - .68*picture, 1 - phone);
    layer.style.setProperty('--grain-level', level.toFixed(3));
    layer.classList.toggle('is-slow', picture > .3);
  };
  addEventListener('scroll', () => {
    if (!queued) {queued = true; requestAnimationFrame(settle);}
  }, {passive:true});
  addEventListener('resize', settle);
  settle();
})();
