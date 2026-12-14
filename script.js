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
const careerStart = 17.5;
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
const PASTRY_PHOTOS = ['images/pastry-1.png','images/pastry-2.png','images/pastry-3.png'];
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
setSurfacePhoto(canvas, 'images/pastry-1.png');
if (portraitB) setSurfacePhoto(portraitB, 'images/pastry-2.png');

// On the 1부 title the reader may pick any pastry; the camera then moves
// into that one. Picking swaps it with A's pastry canvas (photo and place),
// so the scroll-driven scene that follows is unchanged.
const pastryA = fish.find(item => item.selected);
const fishHint = document.querySelector('.fish-hint');
let flips = 0;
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
  // The chosen pastry turns over once, top to bottom, like on the griddle,
  // and lands the right way up.
  flips += 360;
  canvas.style.setProperty('--flip', `${flips}deg`);
  requestRender();
  glideIntoPastry();
}
// After a pick, play the same scroll the reader would make: the pastry
// darkens and grows until it fills the screen and A's caption appears.
let glide = 0;
function glideIntoPastry() {
  cancelAnimationFrame(glide);
  const from = scrollY;
  const to = intro.getBoundingClientRect().top + scrollY + 15.35 * stage.offsetHeight;
  const duration = Math.min(4200, Math.max(2200, Math.abs(to - from) * .55));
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
  ctx.fillStyle=`rgba(27,28,26,${ramp(t,.18,1)})`;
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
  if (secondIntro && renderSecondIntro()) return;

  // Wheel scrolling arrives in coarse steps. Ease the intro's progress toward
  // the scroll position so the morphs glide between steps instead of jumping.
  const rawP = clamp(travelled / 14);
  if (smoothP === null || reducedMotion.matches || glide || Math.abs(rawP - smoothP) > .06) smoothP = rawP;
  else smoothP += (rawP - smoothP) * .14;
  if (Math.abs(rawP - smoothP) > .00015) requestRender();
  else smoothP = rawP;
  const p = smoothP;
  const continuation = clamp((travelled - 14) / 3.5);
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
  const spread = 1 - Math.pow(1 - clamp((p - .772) / .07), 3);
  const focus = ramp(p, .884, .925);

  stage.style.backgroundColor = color([25, 26, 24], [249, 247, 240], light);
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

  const burst = ramp(p, .635, .651) * (1 - ramp(p, .66, .678));
  const edge = ramp(p, .586, .593) * (1 - ramp(p, .598, .608));
  const jitter = texture(p, burst);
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
  reveal(question, swap);
  reveal(document.querySelector(".part"), surround * (1-ramp(p,.872,.9)));
  reveal(prefix, surround);
  reveal(suffix, surround);
  reveal(tail, surround);
  question.style.setProperty('--suffix-offset', `${suffixWidth * (1 - shrink) / 2}px`);
  question.style.setProperty('--assembled', shrink);
  const chapterScale = mix(.55, .31, ramp(stage.clientWidth, 440, 1100));
  question.style.setProperty('--question-scale', mix(SOLO, 1, shrink) * mix(1, chapterScale, chapter));
  question.style.setProperty('--question-y', `${chapter * (Math.max(40, stage.clientHeight * .083) - stage.clientHeight / 2)}px`);

  const field = document.querySelector('.fish-field');
  const target = fish.find(item => item.selected);
  // Expand into the nearest outer margin first. Once expansion is finished,
  // the only positional change is one translation of the entire scene.
  field.style.transform = `translate(${(50-target.x)*focus}%, ${(52-target.y)*focus}%)`;
  lastSpread = spread;
  pickOpen = p > .80 && p < .884 && continuation === 0;
  field.classList.toggle('is-pickable', pickOpen);
  if (fishHint) reveal(fishHint, ramp(p,.81,.835) * (1-ramp(p,.866,.884)) * (1-picked));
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
    node.style.opacity = ramp(p,.772,.79) * (selected ? 1 : 1-ramp(focus,0,.6));
    // Small at the centre, full size once they reach their places.
    node.style.scale = String(mix(.3, 1, lastSpread));
  });
  const morph = ramp(p,.915,.978);
  canvas.style.setProperty('--shake','0px');
  drawPortrait(morph);
  if (portraitB) drawPortrait(0,portraitB);
  const expand = ramp(continuation,.05,.51);
  const exit = 1-ramp(continuation,.055,.30);
  // The caption stays on the dark pastry well after it fills the screen.
  reveal(profile,ramp(p,.968,.996)*(1-ramp(continuation,.50,.62)));
  if (continuation > 0) {
    reveal(question,exit);
    stage.style.backgroundColor = color([249,247,240],[27,28,26],expand);
  }
  canvas.style.setProperty('--box-zoom', pastryZoom(canvas,ramp(travelled,12.81,15.7),stage.clientWidth,1.05*viewHeight));
  const quoteEntry = ramp(continuation,.66,.82);
  const copyEntry = ramp(continuation,.82,.97);
  const career = clamp((travelled - careerStart) / careerLength);
  const lift = ramp(career,0,.19);
  const bridgeExit = ramp(career,.53,.68);
  const earlierExit = ramp(career,.03,.18);
  reveal(interviewQuote,quoteEntry*(1-earlierExit));
  reveal(interviewCopy,copyEntry*(1-bridgeExit));
  interviewCopy.style.setProperty('--first-paragraph',1-earlierExit);
  interviewQuote.style.transform = `translateY(${((1-quoteEntry)*.18-lift*.44)*viewHeight}px)`;
  interviewCopy.style.transform = `translateY(${((1-copyEntry)*.13-lift*.43-bridgeExit*.06)*viewHeight}px)`;

  // Start on the exact scroll frame at which the final tag is pinned on.
  const collapse = clamp((travelled-collapseStart)/collapseLength);
  // Each job is pinned on as a name tag. At the crisis the screen shatters
  // and the tags fall, one after another, out of the frame.
  const crack = ramp(collapse,.03,.16);
  jobs.forEach((job,index) => {
    const start = firstJobEntry + index*jobStagger;
    const entry = ramp(career,start,start+jobEntryLength);
    const side = index % 2 ? 1 : -1;
    const fall = ramp(collapse,.18+index*.05,.6+index*.05);
    reveal(job,ramp(entry,0,.35));
    job.style.setProperty('--arrive', 1-entry);
    job.style.setProperty('--fall-x', `${fall*side*(8+index*4)}vw`);
    job.style.setProperty('--fall-y', `${fall*fall*120}svh`);
    job.style.setProperty('--fall-r', `${fall*side*(22+index*8)}deg`);
  });

  reveal(screenCrack,crack > 0 ? 1-ramp(collapse,.6,.85) : 0);
  if (crack > 0) drawGlass(crack);
  // One short jolt as the glass gives way.
  const jolt = reducedMotion.matches ? 0 : Math.sin(clamp((collapse-.03)/.06)*Math.PI);
  document.querySelector('.jobs').style.transform = `translate(${jolt*-6}px, ${jolt*4}px)`;
  const shock=ramp(collapse,.54,.94);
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

function dimQuote(track, figure) {
  const viewport = track.firstElementChild.clientHeight;
  const cover = 1-track.nextElementSibling.getBoundingClientRect().top / viewport;
  const progress = quoteTravel(track);
  const fade = .75*ramp(progress,.70,1) + .25*ramp(cover,.08,.53);
  figure.style.setProperty('--quote-dim',1-fade);
  return progress;
}

function renderFamilyQuotes() {
  const progress = dimQuote(familyScene,familyQuotes);
  familyQuotes.style.setProperty('--first-quote-opacity',ramp(progress,0,.23));
  familyQuotes.style.setProperty('--reply-opacity',ramp(progress,.29,.50));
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
      stage.prepend(profile,field);
      portraitB.style.setProperty('--box-zoom',1);
    }
    return false;
  }

  if (field.parentElement !== secondStage) secondStage.prepend(profile,field);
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

  // Once A's caption is gone, the camera backs away and the crust returns.
  const restoreA = 1-ramp(travel,1.30,1.95);
  canvas.style.setProperty('--box-zoom',pastryZoom(canvas,1-ramp(travel,0,1.95),secondStage.clientWidth,1.05*height));
  portraitB.style.setProperty('--box-zoom',pastryZoom(portraitB,ramp(travel,2.48,5.15),secondStage.clientWidth,1.05*height));
  drawPortrait(restoreA);
  drawPortrait(morph,portraitB);
  reveal(profile,ramp(travel,.42,1.02)*(1-ramp(travel,1.02,1.30)));
  reveal(profileB,ramp(travel,3.4,3.68)*(1-ramp(travel,4.75,5.05)));
  const daylight = pullback*(1-fill);
  secondStage.style.backgroundColor = color([27,28,26],[249,247,240],daylight);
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
  chapterStage.style.backgroundColor = color([27,28,26],[226,184,88],warm);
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
  soloScale = Math.max(1, Math.min(1.6, stage.clientWidth * .84 / Math.max(1, word.offsetWidth)));
  requestRender();
}

addEventListener('scroll', requestRender, {passive: true});
addEventListener('resize', measure);
reducedMotion.addEventListener('change', requestRender);
new ResizeObserver(measure).observe(suffix);
document.fonts.ready.then(measure);
suffixWidth = suffix.offsetWidth;
render();
