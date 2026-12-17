(() => {
  const closing = document.querySelector('.story-closing');
  const follow = document.querySelector('.sales-follow');
  const bridge = document.querySelector('.part-bridge');
  const bridgeLines = [...bridge.querySelectorAll('.bridge-copy p')];
  const partTwo = document.querySelector('.part-two-scene');
  const partTwoTitle = partTwo.querySelector('.part-two-title');
  const followPanels = [...follow.querySelectorAll('.bookend-panel')];
  const money = makeMoney(follow.querySelector('.money'));
  const street = makeNight(follow.querySelector('.night'));
  const answer = [...follow.querySelectorAll('.price-answer p')].map(line=>[...line.children]);
  const stage = closing.firstElementChild;
  const panels = [...stage.children], closingLines = [...panels[0].children];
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
      money?.set(-9,false);
      street?.(0);
      [...answer.flat(),stage,...panels,...closingLines,...followPanels,...bridgeLines,bridge,partTwo,partTwoTitle].forEach(element=>element.removeAttribute('style'));
      return;
    }

    // Each line fully enters before the next; both leave before the 2부 title.
    const across = travel(bridge);
    const bridgeOut = 1-ramp(across,1.15,1.38);
    // The scene lies over the end of the one before, so it stays clear until
    // it is pinned and its first line follows straight on.
    bridge.style.backgroundColor = across < 0 ? 'transparent' : '';
    bridgeLines[0].style.opacity = ramp(across,-.03,.12)*bridgeOut;
    bridgeLines[1].style.opacity = ramp(across,.2,.36)*bridgeOut;
    bridge.querySelector('.bookend-panel').style.opacity = 1;

    // The map scene has already brought the page to white; the title comes
    // together out of grains (title-grain.js) once the phone has gone.
    partTwoTitle.style.opacity = 1;

    const price = travel(follow);
    const priceBeats = [
      [-.40,-.12,.42,.6],
      [.6,.62,3.9,4.12],
      [4.36,4.58,8,9]  // stays, and scrolls off ahead of the next heading
    ];
    // The vendor's answer, word by word as it is spoken.
    answer.forEach((line,row)=>line.forEach((word,i)=>{
      const start = (row ? 1.4 : .62)+i*.075, said = ramp(price,start,start+.14);
      word.style.opacity = said;
      word.style.filter = said<1 ? `blur(${((1-said)*9).toFixed(1)}px)` : '';
    }));
    followPanels.forEach((panel,index)=>{
      const [start,full,hold,end] = priceBeats[index];
      const opacity = ramp(price,start,full)*(1-ramp(price,hold,end));
      panel.style.opacity = opacity;
      panel.style.visibility = opacity===0?'hidden':'visible';
    });

    // It is dark for as long as the vendor's answer stands; the page is light
    // again by the time the next words come.
    const night = ramp(price,.4,.74)*(1-ramp(price,4,4.42));
    street?.(night);
    money?.set(price,price<6.6,night); // by then the last of the notes is off the top

    const end = travel(closing);
    // A paragraph, then the one that sums it up, and both stay to be read.
    panels[0].style.opacity = 1-ramp(end,2,2.3);
    closingLines[0].style.opacity = ramp(end,-.2,.08);
    closingLines[1].style.opacity = ramp(end,.75,1.02);
    panels[1].style.opacity = ramp(end,2.34,2.6)*(1-ramp(end,3.4,3.7));
  }
  window.addEventListener('scroll',render,{passive:true});
  window.addEventListener('resize',render);
  reducedMotion.addEventListener('change',render);
  render();
})();
