// 2부 title: grains the colour of the pastries drift in, settle and darken
// into the words. The scroll leads; the grains follow it with a little give.
(()=>{
  const scene=document.querySelector('.part-two-scene'), stage=scene.firstElementChild;
  const header=scene.querySelector('.part-two-title'), title=header.querySelector('h2'), label=header.querySelector('p');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=document.createElement('canvas');
  canvas.className='title-grain';canvas.setAttribute('aria-hidden','true');
  stage.append(canvas);
  const pen=canvas.getContext('2d');
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ramp=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  // From ochre to ink, in a few steps so grains can be drawn colour by colour.
  const TONES=Array.from({length:8},(_,i)=>{
    const k=i/7;return 'rgb('+[[186,36],[126,35],[44,31]].map(([a,b])=>Math.round(a+(b-a)*k))+')';
  });
  let grains=[], W=0, H=0, above=0, D=1;

  function gather(){
    const base=stage.getBoundingClientRect();
    W=stage.clientWidth;above=Math.round(innerHeight*.4);H=stage.clientHeight+above;
    D=Math.min(2,devicePixelRatio||1);
    canvas.width=W*D;canvas.height=H*D;
    canvas.style.height=H+'px';canvas.style.top=-above+'px';
    // The words, set letter by letter exactly where the page sets them.
    const sheet=document.createElement('canvas');sheet.width=W;sheet.height=H;
    const ctx=sheet.getContext('2d',{willReadFrequently:true}), style=getComputedStyle(title);
    ctx.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const rise=ctx.measureText('붕').fontBoundingBoxAscent;
    const range=document.createRange(), walk=document.createTreeWalker(title,NodeFilter.SHOW_TEXT);
    for(let node;(node=walk.nextNode());)for(let i=0;i<node.length;i++){
      if(!node.data[i].trim())continue;
      range.setStart(node,i);range.setEnd(node,i+1);
      const r=range.getBoundingClientRect();
      ctx.fillText(node.data[i],r.left-base.left,r.top-base.top+above+rise);
    }
    const data=ctx.getImageData(0,0,W,H).data, size=parseFloat(style.fontSize);
    const step=Math.max(.8,size/120);
    grains=[];
    for(let y=0;y<H;y+=step)for(let x=0;x<W;x+=step){
      const px=x+Math.random()*step, py=y+Math.random()*step;
      if(px>=W||py>=H||data[(Math.floor(py)*W+Math.floor(px))*4+3]<110)continue;
      // Scattered widely, thickest near the words; whole patches arrive
      // together rather than every grain on its own clock.
      const a=Math.random()*Math.PI*2, far=(.12+Math.pow(Math.random(),1.7)*.95);
      const patch=.5+.25*Math.sin(px/size*1.9+1)+.25*Math.sin(py/size*2.6+px/size*.8);
      grains.push({x:px,y:py,dx:Math.cos(a)*far*W*.42,dy:Math.sin(a)*far*H*.4-H*.06,
        wait:.62*patch+.38*Math.random(),turn:(Math.random()-.5)*size*1.3,
        r:step*(.75+Math.random()*.6),big:1+Math.random()*.5,sway:Math.random()*6.28});
    }
  }

  function paint(p,now){
    pen.setTransform(D,0,0,D,0,0);pen.clearRect(0,0,W,H);
    const inked=ramp(p,.9,1);
    canvas.style.opacity=1-ramp(p,.95,1);
    title.style.opacity=inked;
    label.style.opacity=ramp(p,.72,.95);
    if(p<=0||p>=1)return;
    const trays=TONES.map(()=>[]);
    for(const g of grains){
      const q=clamp((p*1.06-g.wait*.45)/.55);
      if(!q)continue;
      const e=q*q*(3-2*q), loose=1-e, bend=Math.sin(Math.PI*e)*g.turn;
      const size=g.r*(1+(g.big-1)*loose)*Math.min(1,q*5);
      const len=Math.hypot(g.dx,g.dy)||1;
      const x=g.x+g.dx*loose-g.dy/len*bend+Math.sin(now/900+g.sway)*7*loose;
      const y=g.y+g.dy*loose+g.dx/len*bend+Math.cos(now/1100+g.sway)*7*loose;
      trays[Math.min(7,Math.floor(e*e*8))].push(x-size/2,y-size/2,size);
    }
    trays.forEach((tray,i)=>{
      pen.fillStyle=TONES[i];
      for(let k=0;k<tray.length;k+=3)pen.fillRect(tray[k],tray[k+1],tray[k+2],tray[k+2]);
    });
  }

  let shown=-1, last=0, queued=false;
  function frame(now){
    queued=false;
    if(still.matches){canvas.hidden=true;title.style.opacity=label.style.opacity='';return}
    canvas.hidden=false;
    const at=-scene.getBoundingClientRect().top/innerHeight, goal=clamp((at+.45)/2.2);
    if(shown<0||Math.abs(goal-shown)>.75)shown=goal;
    const dt=last?Math.min(50,now-last):16;last=now;
    shown+=(goal-shown)*(1-Math.exp(-dt/110));
    if(Math.abs(goal-shown)<.0015)shown=goal;
    paint(shown,now);
    const inView=at>-1.4&&at<2;
    if(inView&&(shown!==goal||(shown>0&&shown<1)))ask();else last=0;
  }
  function ask(){if(!queued){queued=true;requestAnimationFrame(frame)}}
  function reset(){gather();ask()}
  document.fonts.load(`700 80px ${getComputedStyle(title).fontFamily}`,title.textContent).catch(()=>{}).then(()=>document.fonts.ready).then(reset);
  addEventListener('scroll',ask,{passive:true});
  addEventListener('resize',reset);
  still.addEventListener('change',reset);
})();
