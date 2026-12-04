(() => {
  const opening = document.querySelector('.story-opening');
  const closing = document.querySelector('.story-closing');
  const openingPanels = opening.querySelectorAll('.bookend-panel');
  const secondLine = opening.querySelector('.opening-copy p+p');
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
      [stage,...openingPanels,secondLine,...panels].forEach(element=>element.removeAttribute('style'));
      return;
    }
    const start = travel(opening);
    openingPanels[0].style.opacity = 1-ramp(start,.52,.64);
    secondLine.style.opacity = ramp(start,.15,.28);
    openingPanels[1].style.opacity = ramp(start,.64,.76)*(1-ramp(start,.97,1.10));

    const end = travel(closing);
    const darkness = ramp(end,.32,.55);
    stage.style.backgroundColor = 'rgb('+[25,26,24].map(channel=>Math.round(255+(channel-255)*darkness)).join(',')+')';
    panels[0].style.opacity = ramp(end,0,.12)*(1-ramp(end,.23,.38));
    panels.slice(1).forEach((panel,index)=>{
      const start = .50+index*.51;
      const fadeOut = index===3 ? 1 : 1-ramp(end,start+.39,start+.51);
      panel.style.opacity = ramp(end,start,start+.12)*fadeOut;
    });
  }
  window.addEventListener('scroll',render,{passive:true});
  window.addEventListener('resize',render);
  reducedMotion.addEventListener('change',render);
  render();
})();
