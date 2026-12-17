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
      // What comes before the copy: its later lines wait this much longer.
      const shift=+scene.dataset.shift||0;
      let last=null,held=0;
      scene.querySelectorAll('.step').forEach((el,i)=>{
        // A line may wait for something in the picture; those after it wait too.
        held+=+el.dataset.wait||0;
        const on=travel>=(i===0&&scene.dataset.first?+scene.dataset.first:i*STEP-LEAD-(i===0?.25:0)+(i?shift:0)+held);
        el.classList.toggle('is-on',on);
        if(on)last=el;
      });
      // Natural position is centred; lift only as much as needed.
      const H=copy.offsetHeight;
      const natural=scene.dataset.top?vh*scene.dataset.top:H<vh*.76?(vh-H)/2:vh*.12;
      if(scene.classList.contains('sub-flow')){
        // A heading, then its copy all at once. Copy taller than the screen
        // moves up with the scroll, so its first line is never skipped.
        const over=Math.max(0,natural+H-vh*.92), end=scene.offsetHeight/vh-1;
        const along=Math.max(0,Math.min(1,(travel-shift-.7)/(end-shift-.85)));
        // Until then the heading waits near the top, clear of the pictures.
        const early=shift&&!scene.dataset.top&&travel<shift+.12;
        copy.style.setProperty('--lift',(early?Math.min(natural,vh*.1):natural-over*along)+'px');
        continue;
      }
      const bottom=last?natural+last.offsetTop+last.offsetHeight:0;
      const limit=vh*.86;
      copy.style.setProperty('--lift',(natural+Math.min(0,limit-bottom))+'px');
    }
    if(closing){
      const r=closing.getBoundingClientRect(), t=-r.top/vh;
      closing.querySelectorAll('.cl').forEach((el,i)=>el.classList.toggle('is-on',t>=-.2+i*.45));
      closing.classList.toggle('is-dim',t>=-.2);
    }
  }
  addEventListener('scroll',render,{passive:true});
  addEventListener('resize',render);
  render();
})();
