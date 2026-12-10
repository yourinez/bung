(() => {
  const opening = document.querySelector('.story-opening');
  const closing = document.querySelector('.story-closing');
  const openingPanels = opening.querySelectorAll('.bookend-panel');
  const secondLine = opening.querySelector('.opening-copy p+p');
  const follow = document.querySelector('.sales-follow');
  const followPanels = [...follow.querySelectorAll('.bookend-panel')];
  const stage = closing.firstElementChild;
  const panels = [...stage.children];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = value => Math.max(0,Math.min(1,value));
  function ramp(value,start,end) {
    const t = clamp((value-start)/(end-start));
    return t*t*(3-2*t);
  }
  function travel(scene) {
    return -scene.getBoundingClientRect().top / Math.max(1,scene.firstElementChild.clientHeight);
  }
  function render() {
    document.documentElement.classList.toggle('has-bookends',!reducedMotion.matches);
    if (reducedMotion.matches) {
      [stage,...openingPanels,secondLine,...panels,...followPanels].forEach(element=>element.removeAttribute('style'));
      return;
    }
    const start = travel(opening);
    openingPanels[0].style.opacity = 1-ramp(start,.52,.64);
    secondLine.style.opacity = ramp(start,.15,.28);
    openingPanels[1].style.opacity = ramp(start,.64,.76)*(1-ramp(start,.97,1.10));

    const price = travel(follow);
    const priceBeats = [
      [-.34,-.19,.26,.39],
      [.39,.51,1.02,1.15],
      [1.15,1.28,1.78,1.90]
    ];
    followPanels.forEach((panel,index)=>{
      const [start,full,hold,end] = priceBeats[index];
      const opacity = ramp(price,start,full)*(1-ramp(price,hold,end));
      panel.style.opacity = opacity;
      panel.style.visibility = opacity===0?'hidden':'visible';
    });

    const end = travel(closing);
    panels[0].style.opacity = ramp(end,0,.12)*(1-ramp(end,.45,.59));
    panels[1].style.opacity = ramp(end,.59,.72)*(1-ramp(end,.95,1.08));
  }
  window.addEventListener('scroll',render,{passive:true});
  window.addEventListener('resize',render);
  reducedMotion.addEventListener('change',render);
  render();
})();
