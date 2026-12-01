/* All visual state is a pure function of scroll position. Text nodes are never
   removed, reparented or reflowed during the sequence. */
const intro = document.querySelector('.intro');
const stage = document.querySelector('.stage');
const title = document.querySelector('.title-screen');
const quotes = [...document.querySelectorAll('.quote')];
const question = document.querySelector('.question');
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
    // Appearance, a full-sentence reading pause, underline, then context fade.
    const appear = ramp(p,start,start+.025);
    const underline = ramp(p,start+.055,start+.105);
    const context = 1-ramp(p,start+.125,start+.16);
    const exit = i === 0 ? 1 : 1-ramp(p,.84,.90);
    quote.style.opacity = appear*exit;
    quote.style.setProperty('--underline',underline);
    quote.style.setProperty('--underline-reduced',underline > .5 ? 1 : 0);
    quote.querySelectorAll('.context').forEach(el => el.style.opacity = context);
  });
  question.style.opacity = ramp(p,.915,.96);
  endnote.style.opacity = ramp(p,.95,.99);
  progress.style.transform = `scaleX(${p})`;
}
function requestRender(){if(!scheduled){scheduled=true;requestAnimationFrame(render)}}
addEventListener('scroll',requestRender,{passive:true});
addEventListener('resize',requestRender);
new ResizeObserver(requestRender).observe(stage);
document.fonts.ready.then(requestRender);
render();
