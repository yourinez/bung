(() => {
  const opening = document.querySelector('.story-opening');
  const closing = document.querySelector('.story-closing');
  const openingPanels = opening.querySelectorAll('.bookend-panel');
  const secondLine = opening.querySelector('.opening-copy p+p');
  const follow = document.querySelector('.sales-follow');
  const bridge = document.querySelector('.part-bridge');
  const bridgeLines = [...bridge.querySelectorAll('.bridge-copy p')];
  const partTwo = document.querySelector('.part-two-scene');
  const partTwoTitle = partTwo.querySelector('.part-two-title');
  const mixColor = (a,b,t) => `rgb(${a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join(' ')})`;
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
      [stage,...openingPanels,secondLine,...panels,...followPanels,...bridgeLines,partTwo,partTwoTitle].forEach(element=>element.removeAttribute('style'));
      return;
    }
    const start = travel(opening);
    openingPanels[0].style.opacity = 1-ramp(start,.62,.82);
    secondLine.style.opacity = ramp(start,.05,.30);
    openingPanels[1].style.opacity = ramp(start,.84,1.04)*(1-ramp(start,1.55,1.78));

    // Each line fully enters before the next; both leave before the 2부 title.
    const across = travel(bridge);
    const bridgeOut = 1-ramp(across,1.45,1.72);
    bridgeLines[0].style.opacity = ramp(across,-.25,-.02)*bridgeOut;
    bridgeLines[1].style.opacity = ramp(across,.30,.50)*bridgeOut;
    bridge.querySelector('.bookend-panel').style.opacity = 1;

    // Background turns from the dark first part to the white second part,
    // then the title fades in and stays until the scene scrolls away.
    const titleTravel = travel(partTwo);
    const daylight = ramp(titleTravel,-.15,.4);
    partTwo.style.backgroundColor = mixColor([27,28,26],[255,255,255],daylight);
    partTwo.style.color = mixColor([246,244,237],[36,35,31],daylight);
    partTwoTitle.style.opacity = ramp(titleTravel,.35,.7);
    partTwoTitle.style.transform = `translateY(${(1-ramp(titleTravel,.35,.75))*18}px)`;

    const price = travel(follow);
    const priceBeats = [
      [-.40,-.12,.40,.62],
      [.62,.84,1.55,1.77],
      [1.77,1.99,2.75,2.98]
    ];
    followPanels.forEach((panel,index)=>{
      const [start,full,hold,end] = priceBeats[index];
      const opacity = ramp(price,start,full)*(1-ramp(price,hold,end));
      panel.style.opacity = opacity;
      panel.style.visibility = opacity===0?'hidden':'visible';
    });

    const end = travel(closing);
    panels[0].style.opacity = ramp(end,-.2,.08)*(1-ramp(end,.62,.84));
    panels[1].style.opacity = ramp(end,.86,1.08)*(1-ramp(end,1.95,2.25));
  }
  window.addEventListener('scroll',render,{passive:true});
  window.addEventListener('resize',render);
  reducedMotion.addEventListener('change',render);
  render();
})();
