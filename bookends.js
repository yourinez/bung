(() => {
  const closing = document.querySelector('.story-closing');
  const follow = document.querySelector('.sales-follow');
  const bridge = document.querySelector('.part-bridge');
  const bridgeLines = [...bridge.querySelectorAll('.bridge-copy p')];
  const partTwo = document.querySelector('.part-two-scene');
  const partTwoTitle = partTwo.querySelector('.part-two-title');
  const followPanels = [...follow.querySelectorAll('.bookend-panel')];
  const money = makeMoney(follow.querySelector('.money'));
  const answer = [...follow.querySelectorAll('.price-answer p')].map(line=>[...line.children]);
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
      money?.set(-9,false);
      [...answer.flat(),stage,...panels,...followPanels,...bridgeLines,bridge,partTwo,partTwoTitle].forEach(element=>element.removeAttribute('style'));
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
      [.6,.62,4.1,4.32],
      [4.36,4.58,8,9]  // stays, and scrolls off ahead of the next heading
    ];
    // The vendor's answer, word by word as it is spoken. The price that will
    // no longer do pales when the new one is named.
    const named = ramp(price,1.4,1.62);
    answer.forEach((line,row)=>line.forEach((word,i)=>{
      const start = (row ? 1.4 : .62)+i*.075, said = ramp(price,start,start+.14);
      word.style.opacity = said*(row ? 1 : 1-.74*named);
      word.style.filter = said<1 ? `blur(${((1-said)*9).toFixed(1)}px)` : '';
    }));
    followPanels.forEach((panel,index)=>{
      const [start,full,hold,end] = priceBeats[index];
      const opacity = ramp(price,start,full)*(1-ramp(price,hold,end));
      panel.style.opacity = opacity;
      panel.style.visibility = opacity===0?'hidden':'visible';
    });

    money?.set(price,price<6.6); // by then the last of the notes is off the top

    const end = travel(closing);
    panels[0].style.opacity = ramp(end,-.2,.08)*(1-ramp(end,.62,.84));
    panels[1].style.opacity = ramp(end,.86,1.08)*(1-ramp(end,1.95,2.25));
  }
  window.addEventListener('scroll',render,{passive:true});
  window.addEventListener('resize',render);
  reducedMotion.addEventListener('change',render);
  render();
})();
