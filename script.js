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
});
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
intro.style.setProperty('--intro-height', `${(collapseStart + crisisFadeEnd + 1) * 100}svh`);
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
  let frames = null, geo = null, building = false, on = false, raf = 0, last = 0, started = 0;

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
    c.lineWidth = g.size*.05;
    c.strokeStyle = '#000';
    c.strokeText(text, g.pad, g.pad + baseline);
    const d = c.getImageData(0, 0, g.W, g.H).data;
    const a = new Float32Array(g.W*g.H);
    for (let i = 0; i < a.length; i++) a[i] = d[i*4+3]/255;
    return a;
  }

  const MUD = [92,46,10], BEAN = [110,26,14], OCHRE = [140,82,12], INK = [44,22,8];
  function makeFrame(g, A, k) {
    const f = document.createElement('canvas');
    f.width = g.W; f.height = g.H;
    const c = f.getContext('2d');
    const img = c.createImageData(g.W, g.H), d = img.data;
    const u = g.size*g.scale;
    const es = u*.045, ang = -.07, ca = Math.cos(ang), sa = Math.sin(ang);
    for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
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
      const alpha = Math.min(1, inside*(.45 + .55*dens)*(1 - .32*dry)*(worn < 1 ? .82 : 1) + halo);
      const o = i*4;
      for (let ch = 0; ch < 3; ch++) {
        let v = OCHRE[ch] + (MUD[ch]-OCHRE[ch])*m1;
        v += (BEAN[ch]-v)*bean;
        v += (INK[ch]-v)*ink;
        d[o+ch] = v;
      }
      d[o+3] = alpha*255;
    }
    c.putImageData(img, 0, 0);
    return f;
  }

  function paint(now) {
    if (!frames) return;
    ctx.clearRect(0, 0, geo.W, geo.H);
    if (reducedMotion.matches) {ctx.drawImage(frames[0], 0, 0); return;}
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
    cv.width = g.W; cv.height = g.H;
    cv.style.left = `${-g.pad}px`; cv.style.top = `${-g.pad}px`;
    cv.style.width = `${g.w + g.pad*2}px`; cv.style.height = `${g.h + g.pad*2}px`;
    const A = glyphAlpha(g);
    geo = g;
    const made = [];
    for (let k = 0; k < (reducedMotion.matches ? 1 : FRAMES); k++) {
      made.push(makeFrame(g, A, k));
      await new Promise(r => setTimeout(r, 0));
    }
    frames = made;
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
    show(visible) {
      if (visible && !frames && !building) build();
      if (visible === on) return;
      on = visible;
      cancelAnimationFrame(raf);
      if (on && !reducedMotion.matches) raf = requestAnimationFrame(loop);
      else if (on) paint(performance.now());
    },
    invalidate() {
      frames = null;
      if (on) build();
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
const traces = (() => {
  const cv = document.querySelector('.trace-field');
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
      vec3 INK = mix(vec3(.175,.13,.102), vec3(.098,.072,.058), smoothstep(.5, 1., P));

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
      float laidM = clamp((4.*fbm(apx/95. + 3.) - 3.3 + 3.6*uLaid)*3., 0., 1.);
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
  const u = n => g.getUniformLocation(pr, n);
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
    const dpr = Math.min(1.5, devicePixelRatio || 1);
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
    g.uniform2f(u('uAtlas'), state.atlas.width, state.atlas.height);
    g.uniform1f(u('uProg'), state.prog);
    // How far, in half pastry widths, the farthest screen corner is.
    const cx = r.left - box.left + r.width/2, cy = r.top - box.top + r.height/2;
    const far = Math.max(Math.hypot(cx, cy), Math.hypot(box.width-cx, cy), Math.hypot(cx, box.height-cy), Math.hypot(box.width-cx, box.height-cy));
    g.uniform1f(u('uFar'), far/(r.width/2));
    // Seven redrawn states a second; the last state stays almost still.
    g.uniform1f(u('uTick'), reducedMotion.matches ? 0 : Math.floor(now/1000*8) % 24);
    g.clearColor(0,0,0,0);
    g.clear(g.COLOR_BUFFER_BIT);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  function loop(now) {
    if (!on) return;
    const tick = Math.floor(now/1000*8);
    if (tick !== lastTick) {lastTick = tick; draw(now);}
    raf = requestAnimationFrame(loop);
  }
  return {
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
})();

// Watercolour paint-in for the title pastries. One filter does both jobs, so
// nothing changes character when a pastry is finished: a threshold on its
// own noise lets pigment appear in patches and spread until the shape is
// whole, while the same small edge drift and wear run the whole time.
// The dark of the first part: the umber the chosen pastry dissolves into.
const UMBER = [25,18,15];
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
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4 0 0 0 -3" result="m"/>
      <feComponentTransfer in="m" result="mask"><feFuncA type="linear" slope="3" intercept="0"/></feComponentTransfer>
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
    const cut = laid >= 1 ? 5 : -3.3 + laid*3.6;
    f.matrix.setAttribute('values', `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4 0 0 0 ${cut.toFixed(3)}`);
  }
  return `paint-${i}`;
}
let boilTimer = 0;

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
const leadInk = makeInkFilter('ink-bleed');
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
function inkBleed(leadAmount, wordAmount, glitching) {
  const inner = leadWord.firstElementChild;
  if (setInk(leadInk, leadAmount, parseFloat(getComputedStyle(leadWord).fontSize) || 40)) inner.style.setProperty('--ink', 'url(#ink-bleed)');
  else inner.style.removeProperty('--ink');
  const on = setInk(wordInk, wordAmount, parseFloat(getComputedStyle(word).fontSize) || 40);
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
const bClosing = document.querySelector('.b-closing');

// Each pastry canvas draws one photograph. Geometry is worked out per photo,
// so any of the pastries can become the one the camera moves into.
const PASTRY_PHOTOS = ['images/fishw-1.png','images/fishw-2.png','images/fishw-3.png','images/fishw-4.png'];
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
setSurfacePhoto(canvas, 'images/fishw-1.png');
if (portraitB) setSurfacePhoto(portraitB, 'images/fishw-4.png');

// On the 1부 title the reader may pick any pastry; the camera then moves
// into that one. Picking swaps it with A's pastry canvas (photo and place),
// so the scroll-driven scene that follows is unchanged.
const pastryA = fish.find(item => item.selected);
const fishHint = document.querySelector('.fish-hint');
let pickOpen = false, picked = 0, pickedAt = 0, lastSpread = 0;
fish.forEach(item => {item.kx = 0; item.ky = 0;});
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
function glideIntoPastry() {
  cancelAnimationFrame(glide);
  const from = scrollY;
  const to = intro.getBoundingClientRect().top + scrollY + 14.4 * stage.offsetHeight;
  const duration = Math.min(5400, Math.max(2900, Math.abs(to - from) * .72));
  const start = performance.now();
  const ease = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;
  const stop = () => {cancelAnimationFrame(glide); glide = 0; removeEventListener('wheel', stop); removeEventListener('touchstart', stop); removeEventListener('keydown', stop);};
  addEventListener('wheel', stop, {passive:true});
  addEventListener('touchstart', stop, {passive:true});
  addEventListener('keydown', stop);
  const step = now => {
    const t = Math.min(1, (now - start) / duration);
    scrollTo({top:from + (to - from) * ease(t), behavior:'instant'});
    if (t < 1) glide = requestAnimationFrame(step); else stop();
  };
  glide = requestAnimationFrame(step);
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
  surfaces.set(surface, loadPhoto(src));
  surface.dataset.photo = src;
  lastDraw.delete(surface);
}

function drawPortrait(t, surface=canvas) {
  const photo = surfaces.get(surface);
  if(!photo?.ready || lastDraw.get(surface)===`${photo.src}:${t}`) return;
  lastDraw.set(surface,`${photo.src}:${t}`);
  const {atlas, source, bodyShift} = photo;
  const ctx=surface.getContext('2d');
  ctx.clearRect(0,0,surface.width,surface.height);
  const pan=ramp(t,0,.7);
  ctx.globalCompositeOperation='source-over';
  const blur=ramp(t,.55,1)*softEdge;
  ctx.filter=blur>.3?`blur(${blur.toFixed(1)}px)`:'none';
  ctx.drawImage(atlas,source.x+bodyShift.x*pan,source.y+bodyShift.y*pan);
  ctx.filter='none';
  // Darken only the pastry's own pixels, so its outline stays intact.
  ctx.globalCompositeOperation='source-atop';
  ctx.fillStyle=`rgba(${UMBER},${ramp(t,.18,1)})`;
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
let soloScale = 1.6;
const TITLE_WEIGHT = 560;
let previousViewHeight = 0;
let previousTravel = 0;
let smoothP = null;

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
  const freedom = document.querySelector('.freedom-transition');
  if (freedom) {
    const bounds = freedom.firstElementChild.getBoundingClientRect();
    if (bounds.height) renderDialogue(3.72-freedom.getBoundingClientRect().top/bounds.height,bounds,freedom.firstElementChild);
  }
  if (familyScene) renderFamilyQuotes();
  if (bOpening && bObservationQuote) renderBQuotes();
  // Hide the opening's painted night as soon as the intro is well past it,
  // even when the render returns early below.
  if (travelled / 14 > .785) {window.nightOut = 1; document.documentElement.style.setProperty('--night-out', 1);}
  if (secondIntro && renderSecondIntro()) return;

  // Wheel scrolling arrives in coarse steps. Ease the intro's progress toward
  // the scroll position so the morphs glide between steps instead of jumping.
  const rawP = clamp(travelled / 14);
  if (smoothP === null || reducedMotion.matches || glide || Math.abs(rawP - smoothP) > .06) smoothP = rawP;
  else smoothP += (rawP - smoothP) * .14;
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
  document.documentElement.style.setProperty('--night-out', nightOut);
  stage.style.backgroundColor = color([25, 26, 24], [229, 225, 216], light).replace(')', ` / ${nightOut})`);
  stage.style.color = color([246, 244, 237], [36, 35, 31], ink);
  stage.style.setProperty('--ink-color', stage.style.color);
  stage.style.setProperty('--progress', p);

  quotes.forEach(({node, context, units}, i) => {
    const start = i * .122;
    const exit = i === 0 ? 1 : 1 - ramp(p, .491, .537);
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
  const seep = reducedMotion.matches ? 0 : ramp(p, .548, .585) * (1 - .25*ramp(p, .585, .62)) * (1 - ramp(p, .738, .772));
  inkBleed(seep, swap > 0 ? seep : 0, burst > .01);
  [leadWord, word].forEach(node => {
    node.setAttribute('data-glitch',node.textContent);
    node.style.setProperty('--slice-shift', `${Math.sin(Math.floor(p*1100)*3.7)*burst*(reducedMotion.matches?0:34)}px`);
    const split = reducedMotion.matches ? 0 : burst * 5;
    node.style.textShadow = split > .05 ? `${split}px 0 rgba(255,70,60,.75), ${-split}px 0 rgba(70,215,255,.65)` : '';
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
  reveal(document.querySelector(".part"), surround * (1-ramp(p,.872,.9)));
  reveal(prefix, surround);
  reveal(suffix, surround);
  reveal(tail, surround);
  question.style.setProperty('--suffix-offset', `${suffixWidth * (1 - shrink) / 2}px`);
  question.style.setProperty('--assembled', shrink);
  // Once the word is in the sentence and the page has turned to paper, it
  // becomes a coloured-pencil drawing that keeps being redrawn by hand.
  const pencilIn = ramp(p, .722, .764) * (1 - ramp(continuation, .03, .2));
  question.style.setProperty('--pencil', pencilIn);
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
    const laid = ramp(p, .772 + i*.008, .81 + i*.008);
    node.style.opacity = ramp(laid,0,.12) * (selected ? 1 : 1-ramp(focus,0,.6));
    node.style.clipPath = '';
    node.style.translate = '';
    node.style.rotate = '';
    node.style.scale = '';
    const inTitle = continuation === 0 && p < .9;
    if (selected) {chosenLaid = laid; chosenOpacity = parseFloat(node.style.opacity) || 0;}
    node.style.filter = !inTitle || reducedMotion.matches ? '' : `url(#${paintIn(i, laid, 1-ramp(p,.855,.895))}) saturate(.62) contrast(.95)`;
  });
  // Keep the painted pastries' edges alive while the title is simply looked at.
  clearTimeout(boilTimer);
  if (p > .77 && p < .9 && continuation === 0 && !reducedMotion.matches) boilTimer = setTimeout(requestRender, 120);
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
    stage.style.backgroundColor = color([229,225,216], UMBER, expand);
  }
  // The pastry only moves a little closer; the grains do the filling.
  canvas.style.setProperty('--box-zoom', pastryZoom(canvas,.26*ramp(travelled,12.81,15.7),stage.clientWidth,1.05*viewHeight));
  // The chosen pastry is drawn by the trace field the whole way, from being
  // painted onto the title page to dissolving into the dark: one picture,
  // never swapped for another. The canvas only keeps its place and size.
  const photo = surfaces.get(canvas);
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
  reveal(interviewCopy,copyEntry*(1-bridgeExit));
  interviewCopy.style.setProperty('--first-paragraph',1-earlierExit);
  interviewQuote.style.transform = `translateY(${((1-quoteEntry)*.18-lift*.44)*viewHeight}px)`;
  interviewCopy.style.transform = `translateY(${((1-copyEntry)*.13-lift*.43-bridgeExit*.06)*viewHeight}px)`;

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
    job.style.setProperty('--arrive', Math.pow(1-entry,1.5).toFixed(4));
    job.style.setProperty('--tear', tear);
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
  for (const n of [1,2]) {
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

function renderFamilyQuotes() {
  // The family's words stay faintly behind the reporting that rises over them.
  const progress = dimQuote(familyScene,familyQuotes,.16);
  // The quote stays pinned until the text has gone off the top, fading
  // out as it leaves, and the next scene comes up behind it.
  const follow = familyScene.nextElementSibling;
  const height = `calc(var(--hold) + 172svh + ${follow.offsetHeight}px)`;
  if (familyScene.style.height !== height) familyScene.style.height = height;
  const view = familyScene.firstElementChild.clientHeight;
  const gone = ramp(1 - follow.getBoundingClientRect().bottom/view, .45, .92);
  const dim = parseFloat(familyQuotes.style.getPropertyValue('--quote-dim')) || 0;
  familyQuotes.style.setProperty('--quote-dim', dim*(1-gone));
  // Kept well clear of the red IMF screen above: the quote only shows once
  // that screen's lower edge is a good way above it, and leaves first when
  // the reader scrolls back up.
  const clearance = familyQuotes.getBoundingClientRect().top - stage.getBoundingClientRect().bottom;
  const clear = ramp(clearance, 60, 260);
  familyQuotes.style.setProperty('--first-quote-opacity',ramp(progress,0,.23)*clear);
  familyQuotes.style.setProperty('--reply-opacity',ramp(progress,.29,.50)*clear);
}

function renderBQuotes() {
  const opening = dimQuote(bOpening.closest('.b-quote-scene'),bOpening);
  bOpening.style.setProperty('--b-quote-opacity',ramp(opening,0,.23));
  const observation = dimQuote(bObservationQuote,bObservationFigure);
  bObservationFigure.style.setProperty('--b-closing-opacity',ramp(observation,-.25,.30));
}

function renderSecondIntro() {
  const field = document.querySelector('.fish-field');
  const height = secondStage.offsetHeight;
  const top = secondIntro.getBoundingClientRect().top;
  if (top > 0 || !height) {
    if (field.parentElement === secondStage) {
      question.after(field, traceField, profile);
      portraitB.style.setProperty('--box-zoom',1);
    }
    return false;
  }

  // The pastries, the grain field and the caption move to this stage
  // together, in the same order, so they layer as they did above.
  if (field.parentElement !== secondStage) secondStage.prepend(field, traceField, profile);
  const travel = -top/height;
  const pullback = ramp(travel,0,1.05);
  const pan = ramp(travel,1.16,2.42);
  const morph = ramp(travel,2.48,3.45);
  const fill = ramp(travel,4.10,5.15);
  const slotA = fish.find(item => item.selected);
  const slotB = fish.find(item => item.node === portraitB);

  field.style.transform = `translate(${50-mix(slotA.x,slotB.x,pan)}%, ${52-mix(slotA.y,slotB.y,pan)}%)`;
  for (const {node,x,y} of fish) {
    node.style.left = `${x}%`;
    node.style.top = `${y}%`;
    // The title's spread-from-centre scale may still be on a pastry (after
    // scrolling back, or a jump past the title), which shifts B off centre.
    node.style.scale = '1';
    // Every other pastry leaves once B starts to darken, so nothing shows
    // in front of or beside B's growing silhouette.
    // While A's dark pastry still fills the screen every other pastry,
    // B's included, stays hidden; they return only as its crust comes back.
    const back = ramp(travel,1.30,1.95);
    node.style.opacity = node === portraitB ? back : node === canvas ? (1-.62*pan)*(1-ramp(travel,2.48,3.0)) : back*(1-.62*pan)*(1-ramp(travel,2.48,3.0));
    node.style.zIndex = node === portraitB ? 3 : node === canvas ? 2 : '';
    node.style.setProperty('--shake','0px');
  }

  // Once A's caption is gone the grains gather back into A's pastry, the
  // reverse of how it came apart. Then B comes apart the same way A did:
  // it moves only a little closer while its grains fill the screen.
  const restoreA = 1-ramp(travel,1.30,1.95);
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
  secondStage.style.backgroundColor = color(UMBER,[249,247,240],daylight);
  if (chapterStage) renderChapterTransition();
  return true;
}

function renderChapterTransition() {
  const height = chapterStage.offsetHeight;
  let travel = -chapterTransition.getBoundingClientRect().top/Math.max(1,height);
  if (travel < -1) return;
  // Hold the full quote, then the finished sentence, for a stretch of scroll.
  for (const [at,length] of [[.31,.7],[2.52+.7,.9]]) {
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
  const enter = ramp(travel,.025,.31);
  const isolate = ramp(travel,.46,.82);
  const centre = ramp(travel,.84,1.21);
  const exchange = ramp(travel,1.25,1.75);
  const fit = ramp(travel,1.86,2.52);
  const size = parseFloat(getComputedStyle(origin).fontSize);
  const targetSize = Math.min(144,Math.max(64,bounds.width*.11),(bounds.width-48)/3.1);

  reveal(quote,enter*(1-ramp(travel,.82,.86)));
  quote.querySelectorAll('.rank-context,figcaption').forEach(node=>reveal(node,1-isolate));
  morph.style.left = `${mix(word.left+word.width/2-bounds.left,bounds.width/2,centre)}px`;
  morph.style.top = `${mix(word.top+word.height/2-bounds.top,height/2,centre)}px`;
  morph.style.setProperty('--rank-size',`${mix(size,targetSize,centre)}px`);
  morph.style.setProperty('--rank-weight',mix(700,850,centre));
  morph.style.letterSpacing = `${mix(-.045,-.065,centre)}em`;
  reveal(morph,enter*(1-ramp(exchange,.985,1)));
  reveal(result,exchange===1 ? 1 : 0);
  const transitionOut = ramp(travel,2.72,3.10);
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
  if (exchange === 1) {
    if (morph.childElementCount) morph.replaceChildren();
    return;
  }

  // Complementary slices replace parts of the whole word along a moving seam.
  // The two source letters remain on the same baseline and move as one word.
  const bands = 7;
  if (!morph.children.length) {
    for (let i=0;i<bands;i++) {
      for (const text of ['귀천','선입견']) {
        const span = document.createElement('span');
        span.textContent = text;
        morph.append(span);
      }
    }
  }
  for (let i=0;i<bands;i++) {
    const lead = i/bands;
    const seam = ramp(exchange,lead*.30, .70+lead*.30);
    const energy = reducedMotion.matches ? 0 : Math.sin(seam*Math.PI);
    const twist = Math.sin((i+1)*2.1)*energy;
    const top = lead*100, bottom = (1-(i+1)/bands)*100;
    const oldShape = morph.children[i*2], newShape = morph.children[i*2+1];
    oldShape.style.clipPath = `inset(${top}% 0 ${bottom}% ${seam*100}%)`;
    newShape.style.clipPath = `inset(${top}% ${(1-seam)*100}% ${bottom}% 0)`;
    if (exchange === 0) {
      oldShape.style.clipPath = 'none';
      oldShape.style.visibility = i===0 ? 'visible' : 'hidden';
    } else {
      oldShape.style.visibility = seam===1 ? 'hidden' : 'visible';
    }
    newShape.style.visibility = seam===0 ? 'hidden' : 'visible';
    const transform = `translateX(${twist*7}px) skewX(${twist*7}deg) scaleX(${1-.1*energy})`;
    oldShape.style.transform = transform;
    newShape.style.transform = transform;
  }
}

function renderDialogue(travel,bounds,chapterStage) {
  const question = chapterStage.querySelector('.dialogue-question');
  const answer = chapterStage.querySelector('.dialogue-answer');
  const surface = answer.querySelector('.answer-surface');
  const anchor = answer.querySelector('.answer-anchor');
  const freedom = chapterStage.querySelector('.freedom-live');
  const title = chapterStage.querySelector('.chapter-two');
  const titleAnchor = title.querySelector('.title-anchor');
  const warm = ramp(travel,3.72,4.15);
  const cover = ramp(travel,5.80,6.52);
  const release = ramp(travel,6.53,7.12);
  const assemble = ramp(travel,7.23,7.95);
  chapterStage.style.backgroundColor = color(UMBER,[226,184,88],warm);
  chapterStage.style.setProperty('--glow',warm);
  reveal(question,ramp(travel,4.16,4.52)*(1-ramp(travel,5.06,5.38)));
  const response = ramp(travel,4.55,4.95);
  reveal(answer,response);
  reveal(answer.querySelector('.answer-context'),1-ramp(travel,5.42,5.72));
  reveal(answer.querySelector('.answer-bang'),1-release);
  reveal(title,assemble);
  const lift = 0;
  const titleScale = mix(1,.48,lift);
  title.style.top = `${mix(50,14,lift)}%`;
  title.style.transform = `translate(-50%,-50%) scale(${titleScale})`;

  if (!response) {
    reveal(freedom,0);
    return;
  }
  // Expand the actual white surface of the reply from its initial rectangle.
  // The layout box stays put so its opening word keeps its original baseline.
  const rect = answer.getBoundingClientRect();
  const x = rect.left-bounds.left;
  const y = rect.top-bounds.top;
  surface.style.inset = 'auto';
  // No speech bubble: the page itself fades from warm yellow to white.
  surface.style.left = `${-x-1}px`;
  surface.style.top = `${-y-1}px`;
  surface.style.width = `${bounds.width+2}px`;
  surface.style.height = `${bounds.height+2}px`;
  surface.style.borderRadius = '0';
  surface.style.setProperty('--answer-tail',0);
  surface.style.opacity = cover;

  const from = anchor.getBoundingClientRect();
  const destination = titleAnchor.getBoundingClientRect();
  const fromStyle = getComputedStyle(anchor);
  const targetStyle = getComputedStyle(titleAnchor);
  const large = Math.min(132,Math.max(62,bounds.width*.1),(bounds.width-48)/2.05);
  const startSize = parseFloat(fromStyle.fontSize);
  const endSize = parseFloat(targetStyle.fontSize);
  const size = mix(mix(startSize,large,release),endSize,assemble);
  const startSpacing = parseFloat(fromStyle.letterSpacing)/startSize;
  const finishSpacing = parseFloat(targetStyle.letterSpacing)/endSize;
  const centreX = mix(from.left+from.width/2-bounds.left,bounds.width/2,release);
  const centreY = mix(from.top+from.height/2-bounds.top,bounds.height/2,release);
  freedom.style.left = `${mix(centreX,destination.left+destination.width/2-bounds.left,assemble)}px`;
  freedom.style.top = `${mix(centreY,destination.top+destination.height/2-bounds.top,assemble)}px`;
  freedom.style.fontSize = `${size*titleScale}px`;
  freedom.style.fontWeight = mix(mix(700,850,release),850,assemble);
  freedom.style.lineHeight = mix(mix(1.5,1.15,release),1.13,assemble);
  freedom.style.letterSpacing = `${mix(mix(startSpacing,-.06,release),finishSpacing,assemble)}em`;
  reveal(freedom,response);
}

function requestRender() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(render);
}

function measure() {
  layoutCrack();
  document.documentElement.style.setProperty('--page-w', `${document.documentElement.clientWidth}px`);
  const rankQuote = chapterStage?.querySelector('.rank-quote');
  for (const [blockquote,figure] of [
    [bClosing,bObservationFigure],
    [rankQuote?.querySelector('blockquote'),rankQuote],
  ]) {
    if (!blockquote) continue;
    const lines = document.createRange();
    lines.selectNodeContents(blockquote);
    const right = Math.max(...Array.from(lines.getClientRects(),rect=>rect.right));
    if (Number.isFinite(right)) {
      const inset = Math.max(0,blockquote.getBoundingClientRect().right-right);
      figure.style.setProperty('--credit-inset',`${inset}px`);
    }
  }
  suffixWidth = suffix.getBoundingClientRect().width / (Number(question.style.getPropertyValue('--question-scale')) || 1);
  fish.forEach(readSlot);
  // The lone word is enlarged as far as the screen comfortably allows.
  pencil.invalidate();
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
