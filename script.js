/* All visual state is a pure function of scroll position. Text nodes are never
   removed or reparented. Only the surviving first phrase grows at the end. */
const intro = document.querySelector('.intro');
const stage = document.querySelector('.stage');
const title = document.querySelector('.title-screen');
const quotes = [...document.querySelectorAll('.quote')];
const lead = quotes[0];
let quoteSize = 30, finalSize = 60;
function measure(){
  // Resolve responsive CSS sizes without reading layout on every scroll frame.
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;font-size:var(--quote-size)';
  stage.append(probe);
  quoteSize = parseFloat(getComputedStyle(probe).fontSize);
  probe.style.fontSize = 'var(--final-size)';
  finalSize = parseFloat(getComputedStyle(probe).fontSize);
  probe.remove();
}
const endnote = document.querySelector('.endnote');
const progress = document.querySelector('.reading-progress span');
const clamp = n => Math.min(1, Math.max(0, n));
const ramp = (p, start, end) => {const t = clamp((p-start)/(end-start));return t*t*(3-2*t)};
let scheduled = false;
function render() {
  scheduled = false;
  const distance = intro.offsetHeight - stage.offsetHeight;
  const p = clamp(-intro.getBoundingClientRect().top / Math.max(1, distance));
  title.style.opacity = 1-ramp(p,.035,.085);
  quotes.forEach((quote, i) => {
    const start = .09 + i*.175;
    // After a reading pause, paint and context fade share the same progress.
    const appear = ramp(p,start,start+.025);
    const fill = ramp(p,start+.065,start+.15);
    const context = 1-fill;
    const exit = i === 0 ? 1 : 1-ramp(p,.84,.90);
    quote.style.opacity = appear*exit;
    quote.style.setProperty('--fill', `${fill*100}%`);
    quote.querySelectorAll('.context').forEach(el => el.style.opacity = context);
  });
  const grow = ramp(p,.90,.975);
  lead.style.setProperty('--lead-size', `${quoteSize+(finalSize-quoteSize)*grow}px`);
  lead.style.setProperty('--lead-weight', 600+300*grow);
  lead.style.top = `${36+14*grow}%`;
  lead.style.setProperty('--question-opacity', ramp(p,.92,.98));
  endnote.style.opacity = ramp(p,.95,.99);
  progress.style.transform = `scaleX(${p})`;
}
function requestRender(){if(!scheduled){scheduled=true;requestAnimationFrame(render)}}
addEventListener('scroll',requestRender,{passive:true});
function resize(){measure();requestRender()}
addEventListener('resize',resize);
new ResizeObserver(resize).observe(stage);
document.fonts.ready.then(resize);
measure();
render();
