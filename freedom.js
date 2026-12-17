// Into part three. A question in a speech bubble, and under it the answer, still
// being written: three dots that go on beating. The bubbles go and the dots are
// left; they come to the middle and there each turns into one letter of the
// title's first word. It takes its place, and grains gather out of the air into
// the rest, as in the titles of parts one and two (question-grain.js). The
// scroll leads, and all of it follows with a little give, so that a turn of the
// wheel never shows as a step.
(()=>{
  const scene=document.querySelector('.freedom-transition');
  if(!scene)return;
  const stage=scene.firstElementChild,$=q=>stage.querySelector(q);
  const question=$('.dialogue-question'),answer=$('.dialogue-answer'),surface=$('.answer-surface'),anchor=$('.answer-anchor');
  const holes=[...anchor.children],dots=[...stage.querySelectorAll('.freedom-dots b')];
  const live=$('.freedom-live'),title=$('.chapter-two'),part=title.querySelector('.part'),slot=title.querySelector('.title-anchor'),rest=title.querySelector('.title-completion');
  const letters=[...live.children];
  const still=matchMedia('(prefers-reduced-motion:reduce)');
  const clamp=v=>Math.max(0,Math.min(1,v)),mix=(a,b,t)=>a+(b-a)*t,ramp=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
  const grain=window.makeQuestionGrain?.(stage,title,slot,[part,rest],true);
  const DARK=[25,18,15],LAMP=[226,184,88],PAGE=[248,245,239];
  const tint=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  const show=(el,o)=>{el.style.opacity=o.toFixed(3);el.style.visibility=o>0?'visible':'hidden';};

  // Where the word is in its bubble, and where it belongs in the title.
  let P=null;
  function plan(){
    const base=stage.getBoundingClientRect(),size=el=>parseFloat(getComputedStyle(el).fontSize);
    const at=el=>{const r=el.getBoundingClientRect();return [r.left+r.width/2-base.left,r.top+r.height/2-base.top,r.width];};
    const full=size(slot),b=at(slot);
    live.style.fontSize=full+'px';
    const W=stage.clientWidth,H=stage.clientHeight,half=live.offsetWidth/2;
    // Each dot in the bubble, and how far its letter is from the middle of the word.
    P={W,H,b,from:holes.map(at),off:letters.map(l=>l.offsetLeft+l.offsetWidth/2-half),large:Math.max(1.06,Math.min(1.4,W*.5/b[2])),full};
  }

  // A bubble opens from the corner it is spoken from.
  function open(el,t){el.style.transform=t<1?`translateY(${((1-t)*14).toFixed(2)}px) scale(${mix(.84,1,t).toFixed(4)})`:'none';}
  function paint(t){
    const warm=ramp(t,0,.5),pale=ramp(t,2.1,2.85);
    const ground=tint(tint(DARK,LAMP,warm),PAGE,pale);
    stage.style.backgroundColor=`rgb(${ground.map(v=>v.toFixed(1)).join(' ')})`;
    stage.style.setProperty('--glow',(warm*(1-pale)).toFixed(3));
    const asks=ramp(t,.42,.72);
    open(question,asks);show(question,asks*(1-ramp(t,1.95,2.3)));
    const says=ramp(t,1.02,1.34),bubble=1-ramp(t,2.05,2.45);
    open(surface,says);
    show(answer,says*bubble>0?1:0);show(surface,says*bubble);
    // The dots come to the middle, and one after another turn into letters.
    const said=ramp(t,1.14,1.36),alone=ramp(t,2.3,2.95),home=ramp(t,3.6,4.15);
    const x=mix(P.W/2,P.b[0],home),y=mix(P.H*.49,P.b[1],home),s=mix(P.large,1,home);
    live.style.transform=`translate(-50%,-50%) translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${s.toFixed(4)})`;
    show(live,t>2.8?1:0);
    letters.forEach((l,i)=>{const at=2.84+i*.13,o=ramp(t,at,at+.24);l.style.opacity=o.toFixed(3);l.style.transform=o<1?`scale(${mix(.55,1,o).toFixed(4)})`:'none';});
    dots.forEach((d,i)=>{
      const [ax,ay,size]=P.from[i],at=2.84+i*.13,gone=ramp(t,at,at+.2);
      const big=mix(size,Math.max(size*1.5,P.full*.15),alone);
      d.style.transform=`translate(${mix(ax,P.W/2+P.off[i]*P.large,alone).toFixed(2)}px,${mix(ay,P.H*.49,alone).toFixed(2)}px) scale(${(big/20).toFixed(4)})`;
      d.style.setProperty('--beat',(1-ramp(t,2.6,2.9)).toFixed(3));
      show(d,said*(1-gone));
    });
    const k=clamp((t-3.75)/1.1),whole=still.matches||!grain?ramp(k,.4,1):grain(k);
    show(title,k>0?1:0);
    rest.style.opacity=part.style.opacity=whole.toFixed(3);
  }

  let shown=null,last=0,frame=0;
  function step(now){
    frame=0;
    const r=scene.getBoundingClientRect(),vh=stage.clientHeight||1,goal=Math.max(-1,Math.min(7,-r.top/vh));
    if(r.top>vh*1.3||r.bottom<-vh*.3){shown=null;last=0;if(!P)return;paint(goal);return;}
    if(!P)plan();
    const dt=last?Math.min(50,now-last):16;last=now;
    if(shown===null||still.matches||Math.abs(goal-shown)>1.2)shown=goal;
    shown+=(goal-shown)*(1-Math.exp(-dt/120));
    if(Math.abs(goal-shown)<.0012)shown=goal;
    paint(shown);
    if(shown!==goal)ask();else last=0;
  }
  function ask(){if(!frame)frame=requestAnimationFrame(step);}
  const fit=()=>{plan();ask();};
  addEventListener('scroll',ask,{passive:true});
  addEventListener('resize',fit);
  still.addEventListener('change',fit);
  document.fonts.ready.then(fit);
  fit();
})();
