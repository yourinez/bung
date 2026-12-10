const intro = document.querySelector('.intro');
const hasOpeningCopy = Boolean(document.querySelector('.story-opening'));
const stage = document.querySelector('.stage');
const quotes = [...document.querySelectorAll('.quote')].map(node => ({
  node,
  context: [...node.querySelectorAll('.context, .attribution')],
}));
const lead = quotes[0].node;
const leadWord = lead.querySelector('.emphasis');
const question = document.querySelector('.question');
const prefix = question.querySelector('.question-prefix');
const word = question.querySelector('.question-word');
const suffix = question.querySelector('.question-suffix');
const profile = document.querySelector('.profile');
const jobs = [...document.querySelectorAll('.jobs span')];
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
const jobCanvas = document.querySelector('.job-pixels');
const crisis = document.querySelector('.crisis');
let jobScene = null;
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
    selected: node.classList.contains('fish-e'),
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

const pastry = new Image();
// The padded canvas leaves room for fragments to separate and for the taller box.
const source = {x:80, y:160, width:640, height:320};
const box = {x:20, y:85, width:760, height:470};
// Each occupied source tile owns exactly one destination cell.
const tile = 12;
const fragments = [];
let atlas;
const lastDraw = new WeakMap();

pastry.onload = () => {
  atlas = document.createElement('canvas');
  atlas.width = source.width;
  atlas.height = source.height;
  const brush = atlas.getContext('2d');
  brush.drawImage(pastry,0,0,atlas.width,atlas.height);
  // Precomputed from this image so file:// previews never need canvas readback.
  const bytes=atob(pastryTiles);
  for(let i=0;i<bytes.length;i+=5) {
    const x=bytes.charCodeAt(i)*tile, y=bytes.charCodeAt(i+1)*tile;
    const w=Math.min(tile,source.width-x), h=Math.min(tile,source.height-y);
    const rgb=[bytes.charCodeAt(i+2),bytes.charCodeAt(i+3),bytes.charCodeAt(i+4)];
    const hash=Math.sin(x*19.33+y*51.91)*43758.54;
    fragments.push({x,y,w,h,seed:hash-Math.floor(hash),rgb});
  }
  // Assign contiguous integer cells, including the last row and column.
  fragments.sort((a,b)=>(a.y+a.seed*48)-(b.y+b.seed*48));
  const rows=Math.round(Math.sqrt(fragments.length*box.height/box.width));
  for(let row=0;row<rows;row++) {
    const band=fragments.slice(Math.round(row*fragments.length/rows),Math.round((row+1)*fragments.length/rows));
    band.sort((a,b)=>a.x-b.x);
    band.forEach((f,col)=>{
      f.tx=box.x+Math.round(col*box.width/band.length);
      f.ty=box.y+Math.round(row*box.height/rows);
      f.tw=box.x+Math.round((col+1)*box.width/band.length)-f.tx;
      f.th=box.y+Math.round((row+1)*box.height/rows)-f.ty;
    });
  }
  requestRender();
};
pastry.src='images/bungeoppang-sales.png';

function drawPortrait(t, surface=canvas) {
  if(!fragments.length || lastDraw.get(surface)===t) return;
  lastDraw.set(surface,t);
  const ctx=surface.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  for(const f of fragments) {
    const u=clamp((t-f.seed*.09)/.91);
    const tear=ramp(u,0,.29)*(1-ramp(u,.33,.72));
    const pack=ramp(u,.32,.90);
    const close=ramp(u,.72,1);
    const lane=Math.floor(f.y/(tile*2));
    const slip=reducedMotion.matches ? 0 : tear*Math.sin(lane*1.7+Math.floor(u*17))*9;
    // Shear short bands, then compact the broken silhouette before reassembly.
    const looseX=source.x+f.x+tear*((lane%3-1)*24+(f.seed-.5)*30)+slip;
    const looseY=source.y+f.y+tear*((160-f.y)*.34+f.seed*42);
    const width=mix(f.w,f.tw,pack)*(1-.32*tear);
    const height=mix(f.h,f.th,pack)*(1-.32*tear);
    const gap=2.4*pack*(1-close);
    const x=mix(looseX,f.tx,pack)+gap/2, y=mix(looseY,f.ty,pack)+gap/2;
    if(u<.21) {
      ctx.drawImage(atlas,f.x,f.y,f.w,f.h,x,y,width,height);
    } else {
      ctx.fillStyle=color(f.rgb,[27,28,26],ramp(u,.21,.86));
      ctx.fillRect(x,y,width-gap,height-gap);
    }
  }
}

let scheduled = false;
let suffixWidth = 0;
let previousViewHeight = 0;
let previousTravel = 0;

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

  const p = clamp(travelled / 14);
  const continuation = clamp((travelled - 14) / 3.5);
  const grow = ramp(p, .548, .601);
  const light = ramp(p, .548, .633);
  const ink = ramp(p, .588, .603);
  const swap = ramp(p, .644, .671);
  const assemble = ramp(p, .68, .737);
  const chapter = ramp(p, .806, .899);
  const spread = ramp(p, .805, .881);
  const focus = ramp(p, .884, .925);

  stage.style.backgroundColor = color([25, 26, 24], [249, 247, 240], light);
  stage.style.color = color([246, 244, 237], [36, 35, 31], ink);
  stage.style.setProperty('--ink-color', stage.style.color);
  stage.style.setProperty('--progress', p);

  quotes.forEach(({node, context}, i) => {
    const start = i * .122;
    const appear = i === 0 && !hasOpeningCopy ? 1 : ramp(p, start, start + .022);
    const underline = ramp(p, start + .043, start + .105);
    const exit = i === 0 ? 1 : 1 - ramp(p, .491, .537);
    reveal(node, appear * exit * (i === 0 ? 1 - swap : 1));
    node.style.setProperty('--underline', underline);
    context.forEach(el => reveal(el, 1 - underline));
  });

  // The replacement word meets the old one at the same center and weight.
  lead.style.setProperty('--lead-top', `${mix(36, 50, ramp(p, .491, .545))}%`);
  lead.style.fontSize = `calc(${1 - grow} * var(--quote-size) + ${grow} * var(--headline-size))`;
  lead.style.fontWeight = mix(600, 850, grow);
  lead.style.setProperty('--lead-underline', 1 - ramp(p, .548, .604));

  const burst = ramp(p, .635, .651) * (1 - ramp(p, .66, .678));
  const edge = ramp(p, .586, .593) * (1 - ramp(p, .598, .608));
  const jitter = texture(p, burst);
  [leadWord, word].forEach(node => {
    node.setAttribute('data-glitch',node.textContent);
    node.style.setProperty('--slice-shift', `${Math.sin(Math.floor(p*1100)*3.7)*burst*(reducedMotion.matches?0:16)}px`);
    node.style.setProperty('--ink-edge', edge * .62);
    node.style.setProperty('--noise', reducedMotion.matches ? 0 : burst);
    node.style.setProperty('--jitter', `${jitter * 6}px`);
  });

  // Replace alternating strips of the old glyphs with strips of the new glyphs.
  const fragment = swap > 0 && swap < 1 && !reducedMotion.matches;
  const boundary = Math.round(swap * 11);
  leadWord.style.maskImage = fragment ? `repeating-linear-gradient(0deg, transparent 0 ${boundary}px, black ${boundary}px 11px)` : 'none';
  word.style.maskImage = fragment ? `repeating-linear-gradient(0deg, black 0 ${boundary}px, transparent ${boundary}px 11px)` : 'none';
  reveal(question, swap);
  reveal(document.querySelector(".part"), assemble * (1-ramp(p,.806,.85)));
  reveal(prefix, assemble);
  reveal(suffix, assemble);
  question.style.setProperty('--suffix-offset', `${suffixWidth * (1 - assemble) / 2}px`);
  question.style.setProperty('--question-line-y', `${.565 * assemble}em`);
  const chapterScale = mix(.55, .31, ramp(stage.clientWidth, 440, 1100));
  question.style.setProperty('--question-scale', mix(1, chapterScale, chapter));
  question.style.setProperty('--question-y', `${chapter * (Math.max(40, stage.clientHeight * .083) - stage.clientHeight / 2)}px`);

  const field = document.querySelector('.fish-field');
  const target = fish.find(item => item.selected);
  // Expand into the nearest outer margin first. Once expansion is finished,
  // the only positional change is one translation of the entire scene.
  field.style.transform = `translate(${(50-target.x)*focus}%, ${(52-target.y)*focus}%)`;
  fish.forEach(({node,selected,x,y}, i) => {
    const outward = selected ? 0 : Math.sign(x-50)*33*spread;
    node.style.left = `${x+outward}%`;
    node.style.top = `${y+(selected ? 0 : Math.sign(y-50)*8*spread)}%`;
    node.style.opacity = ramp(p,.74+(i%3)*.003,.805+(i%3)*.003) * (selected ? 1 : 1-.78*focus);
  });
  const morph = ramp(p,.925,.978);
  const tremor = reducedMotion.matches ? 0 : Math.sin(Math.PI*morph)*Math.max(0,1-morph*1.7);
  canvas.style.setProperty('--shake', `${tremor*(Math.sin(morph*72)+Math.sin(morph*109))*1.2}px`);
  drawPortrait(morph);
  if (portraitB) drawPortrait(0,portraitB);
  const expand = ramp(continuation,.05,.51);
  const exit = 1-ramp(continuation,.055,.30);
  reveal(profile,ramp(p,.978,.996)*exit);
  if (continuation > 0) {
    reveal(question,exit);
    stage.style.backgroundColor = color([249,247,240],[27,28,26],expand);
  }
  const boxWidth = canvas.offsetWidth * box.width / canvas.width;
  const boxHeight = canvas.offsetHeight * box.height / canvas.height;
  const cover = Math.max(1,stage.clientWidth / boxWidth,1.05*viewHeight / boxHeight);
  canvas.style.setProperty('--box-zoom', expand ? mix(1,cover*1.02,expand) : 1);
  const quoteEntry = ramp(continuation,.52,.73);
  const copyEntry = ramp(continuation,.74,.95);
  const career = clamp((travelled - careerStart) / careerLength);
  const lift = ramp(career,0,.19);
  const bridgeExit = ramp(career,.53,.68);
  const earlierExit = ramp(career,.03,.18);
  reveal(interviewQuote,quoteEntry*(1-earlierExit));
  reveal(interviewCopy,copyEntry*(1-bridgeExit));
  interviewCopy.style.setProperty('--first-paragraph',1-earlierExit);
  interviewQuote.style.transform = `translateY(${((1-quoteEntry)*.18-lift*.44)*viewHeight}px)`;
  interviewCopy.style.transform = `translateY(${((1-copyEntry)*.13-lift*.43-bridgeExit*.06)*viewHeight}px)`;

  // Start on the exact scroll frame at which the final label finishes entering.
  const collapse = clamp((travelled-collapseStart)/collapseLength);
  // Prepare the small glyph canvases before the handoff, while labels are visible.
  if (!jobScene && travelled >= collapseStart - .55 && collapse < 1) {
    jobScene = prepareJobTiles();
  }
  const particlesVisible = collapse > 0 && collapse < 1 && Boolean(jobScene?.output);
  jobs.forEach((job,index) => {
    const start = firstJobEntry + index*jobStagger;
    const entry = ramp(career,start,start+jobEntryLength);
    const remaining = particlesVisible ? 0 : 1-ramp(collapse,.06,.93);
    const fallbackDrop = particlesVisible ? 0 : ramp(collapse,.04,1)*viewHeight*.4;
    reveal(job,entry*remaining);
    job.style.transform = `translateY(${(1-entry)*16+fallbackDrop}px)`;
  });
  reveal(jobCanvas, particlesVisible ? 1 : 0);
  if (particlesVisible) drawJobCollapse(jobScene, collapse);
  const shock=ramp(collapse,.54,.94);
  // Distances below are in viewport heights measured from the first broken stroke.
  const story=travelled-collapseStart;
  const recession=ramp(story,crisisFadeStart,crisisFadeEnd);
  reveal(crisis,shock*(1-recession));
  crisis.style.setProperty('--crisis-scale', .84+.16*shock);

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
  familyQuotes.style.setProperty('--credit-opacity',ramp(progress,.54,.65));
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
    node.style.opacity = node === portraitB ? 1 : node === canvas ? (1-fill) : 1-.62*pan;
    node.style.setProperty('--shake','0px');
  }

  const cover = surface => Math.max(
    secondStage.clientWidth/(surface.offsetWidth*box.width/surface.width),
    1.05*height/(surface.offsetHeight*box.height/surface.height)
  )*1.02;
  canvas.style.setProperty('--box-zoom',mix(cover(canvas),1,pullback));
  portraitB.style.setProperty('--box-zoom',mix(1,cover(portraitB),fill));
  // Once A's caption is gone, return its box to the pastry as the camera pans.
  drawPortrait(1-ramp(travel,1.24,1.95));
  drawPortrait(morph,portraitB);
  reveal(profile,ramp(travel,.42,1.02)*(1-ramp(travel,1.08,1.26)));
  reveal(profileB,ramp(travel,3.45,3.68)*(1-ramp(travel,4.10,4.56)));
  const daylight = pullback*(1-fill);
  secondStage.style.backgroundColor = color([27,28,26],[249,247,240],daylight);
  if (chapterStage) renderChapterTransition();
  return true;
}

function renderChapterTransition() {
  const height = chapterStage.offsetHeight;
  const travel = -chapterTransition.getBoundingClientRect().top/Math.max(1,height);
  if (travel < -1) return;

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
  chapterStage.style.backgroundColor = color([27,28,26],[232,188,85],warm);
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
  surface.style.left = `${mix(0,-x-1,cover)}px`;
  surface.style.top = `${mix(0,-y-1,cover)}px`;
  surface.style.width = `${mix(rect.width,bounds.width+2,cover)}px`;
  surface.style.height = `${mix(rect.height,bounds.height+2,cover)}px`;
  surface.style.borderRadius = `${.8*(1-cover)}em`;
  surface.style.setProperty('--answer-tail',1-ramp(cover,0,.67));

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

// Keep only small, independently rasterized glyph surfaces. drawImage preserves
// their transparent pixels without the expensive synchronous getImageData call.
function prepareJobTiles() {
  const width = stage.clientWidth, height = stage.clientHeight;
  if (!width || !height || !jobs.length) return {};
  const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2_500_000/(width*height)));
  jobCanvas.width = Math.max(1, Math.floor(width*ratio));
  jobCanvas.height = Math.max(1, Math.floor(height*ratio));
  const output = jobCanvas.getContext('2d');
  if (!output) return {};

  const bounds = stage.getBoundingClientRect();
  const size = Math.max(2, Math.round(4*ratio));
  const tiles = [];
  for (const job of jobs) {
    const style = getComputedStyle(job);
    const rect = job.getBoundingClientRect();
    const marker = document.createElement('i');
    marker.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
    job.append(marker);
    const baseline = marker.getBoundingClientRect().bottom - rect.top;
    marker.remove();

    const glyph = document.createElement('canvas');
    const padding = 4;
    glyph.width = Math.ceil((rect.width+2*padding)*ratio);
    glyph.height = Math.ceil((rect.height+2*padding)*ratio);
    const ink = glyph.getContext('2d');
    if (!ink) return {};
    ink.scale(ratio,ratio);
    ink.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ink.letterSpacing = style.letterSpacing;
    ink.fillStyle = style.color;
    ink.fillText(job.textContent,padding,baseline+padding);

    const xOrigin = (rect.left-bounds.left-padding)*ratio;
    // offsetTop excludes the label's temporary entrance/fallback translation.
    const yOrigin = (job.offsetTop-padding)*ratio;
    for (let sy=0; sy<glyph.height; sy+=size) {
      for (let sx=0; sx<glyph.width; sx+=size) {
        const x = xOrigin+sx, y = yOrigin+sy;
        const hash = Math.sin(x*17.3+y*51.7)*43758.54;
        const seed = hash-Math.floor(hash);
        const seam = Math.sin(Math.floor(y/(size*2))*4.73+Math.floor(x/(size*4))*2.19);
        tiles.push({
          glyph,sx,sy,x,y,seed,seam,
          w:Math.min(size,glyph.width-sx), h:Math.min(size,glyph.height-sy),
          delay:.14*(seam+1)+.055*seed,
          drift:(x/jobCanvas.width-.46)*.58+(seed-.5)*.42
        });
      }
    }
  }
  return {output, tiles, size};
}

function drawJobCollapse({output, tiles, size}, t) {
  output.clearRect(0,0,jobCanvas.width,jobCanvas.height);
  const split = ramp(t,0,.24)*(1-ramp(t,.48,.87));
  const motion = !reducedMotion.matches;
  for (const tile of tiles) {
    const {glyph,sx,sy,x,y,w,h,seed,seam,delay,drift} = tile;
    const life = clamp((t-delay)/(1-delay));
    const fall = life*(.42+.58*life);
    const slip = motion ? seam*size*3.4*split : 0;
    const drop = (seam+1)*size*3.8*split;
    const left = x+slip+fall*jobCanvas.width*drift;
    const top = y+drop+fall*(jobCanvas.height-y+size*3)*(1+seed*.55);
    if (top >= jobCanvas.height || left >= jobCanvas.width || left+w <= 0) continue;
    output.drawImage(glyph,sx,sy,w,h,left,top,w,h);
  }
}

function requestRender() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(render);
}

function measure() {
  jobScene = null;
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
  fish.forEach(item => {
    const style = getComputedStyle(item.node);
    item.x = parseFloat(style.getPropertyValue('--x'));
    item.y = parseFloat(style.getPropertyValue('--y'));
  });
  requestRender();
}

addEventListener('scroll', requestRender, {passive: true});
addEventListener('resize', measure);
reducedMotion.addEventListener('change', requestRender);
new ResizeObserver(measure).observe(suffix);
document.fonts.ready.then(measure);
suffixWidth = suffix.offsetWidth;
render();
