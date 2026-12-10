// Step scenes: one block per person. It pins to the centre, its lines
// appear one after another beneath each other; if the block gets taller
// than the screen, it slides up so the newest line stays in view. When the
// person changes, the block scrolls away and a new screen begins.
(()=>{
  const scenes=[...document.querySelectorAll('.step-scene')];
  const STEP=.55, LEAD=.12;
  scenes.forEach(scene=>{
    [...scene.querySelector('.place-copy').children].forEach(el=>el.classList.add('step'));
  });
  const closing=document.querySelector('.place-conclusion');
  function render(){
    const vh=innerHeight;
    for(const scene of scenes){
      const r=scene.getBoundingClientRect();
      if(r.bottom<-vh||r.top>vh*2)continue;
      const travel=-r.top/vh, copy=scene.querySelector('.place-copy');
      let last=null;
      scene.querySelectorAll('.step').forEach((el,i)=>{
        const on=travel>=i*STEP-LEAD-(i===0?.25:0);
        el.classList.toggle('is-on',on);
        if(on)last=el;
      });
      // Natural position is centred; lift only as much as needed.
      const H=copy.offsetHeight;
      const natural=H<vh*.76?(vh-H)/2:vh*.12;
      const bottom=last?natural+last.offsetTop+last.offsetHeight:0;
      const limit=vh*.86;
      copy.style.setProperty('--lift',(natural+Math.min(0,limit-bottom))+'px');
    }
    if(closing){
      const r=closing.getBoundingClientRect(), t=-r.top/vh;
      closing.querySelectorAll('.cl').forEach((el,i)=>el.classList.toggle('is-on',t>=-.2+i*.32));
      closing.classList.toggle('is-dim',t>=-.2);
    }
  }
  addEventListener('scroll',render,{passive:true});
  addEventListener('resize',render);
  render();
})();
