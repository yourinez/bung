// Part three behind the stall (laid out by bench-art.js). Four things can be
// chosen. Each does what it does, and the vendor's words come with it on a note
// that is stuck in the empty display case, and stays there with the others.
(()=>{
  const scene=document.querySelector('.bench-scene');
  if(!scene)return;
  const pin=scene.firstElementChild,table=scene.querySelector('.bench-table');
  const items=[...scene.querySelectorAll('.bench-item')],notes=items.map(b=>document.getElementById(b.getAttribute('aria-controls')));
  const names=items.map(b=>b.dataset.name),still=matchMedia('(prefers-reduced-motion:reduce)');
  const hint=scene.querySelector('.bench-hint'),next=scene.querySelector('.bench-next');
  const layer=document.createElement('div');
  layer.className='bench-art beat-0';layer.setAttribute('aria-hidden','true');table.prepend(layer);
  // The line of a thing drawn again by hand: three of them, shown in turn.
  pin.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[3,11,27].map((s,i)=>`<filter id="bench-w${i}" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="1" seed="${s}"/><feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>`).join('')}</svg>`);
  let open=-1,laid=false,touched=-1e9,over=false,W=0,H=0,A=null,timer=0,hop=-1,pour=0,ticks=0;
  // Where each note is stuck: side by side, or two by two on an upright page.
  const ROW=['bag','mould','kettle','clock'],PAIRS=[['bag','mould'],['clock','kettle']];
  const LEAN={bag:-1.6,mould:1.1,kettle:-.8,clock:1.5},DROP={bag:.1,mould:.8,kettle:.15,clock:.6};
  // The thing under the cursor, or the one whose turn it is, stirs a little.
  function stir(i){names.forEach((n,k)=>scene.classList.toggle(`at-${n}`,k===i));}
  function plan(){
    const a=pin.clientWidth,b=pin.clientHeight;
    if(!a||A&&a===W&&b===H)return;
    W=a;H=b;A=layBench(W,H);layer.innerHTML=A.html;
    scene.classList.toggle('is-tall',A.tall);
    items.forEach((el,i)=>['left','top','width','height'].forEach((p,k)=>{el.style[p]=`${A.items[names[i]][k].toFixed(1)}px`;}));
    stick();dial();
  }
  // As large as lets every note into the case.
  function stick(){
    const [x,y,w,h]=A.board,of=n=>notes[names.indexOf(n)],gap=A.tall?W*.024:W*.013,cols=A.tall?2:4,cw=(w-gap*(cols-1))/cols;
    notes.forEach((n,i)=>{n.style.width=`${cw.toFixed(1)}px`;n.style.setProperty('--lean',`${LEAN[names[i]]}deg`);});
    const rows=A.tall?PAIRS:ROW.map(n=>[n]),pad=A.tall?22:14;
    let size=A.tall?Math.min(25,W*.044):Math.min(29,W*.0165);
    const tallest=()=>Math.max(...rows.map(c=>c.reduce((s,n)=>s+of(n).offsetHeight,0)+pad*(c.length-1)));
    for(;size>11.5;size-=.5){notes.forEach(n=>n.style.setProperty('--size',`${size}px`));if(tallest()<=h-8+(A.tall?0:H*.04))break;}
    let foot=0;
    rows.forEach((c,k)=>{
      const free=Math.max(0,h-c.reduce((s,n)=>s+of(n).offsetHeight,0)-pad*(c.length-1));
      let top=y+(A.tall?Math.min(free*(k?.6:.25),40):free*DROP[c[0]]);
      c.forEach(n=>{
        const el=of(n),[bx,by,bw,bh]=A.items[n],left=x+k*(cw+gap);
        el.style.left=`${left.toFixed(1)}px`;el.style.top=`${top.toFixed(1)}px`;
        // It comes from the thing it belongs to.
        el.style.setProperty('--fx',`${(bx+bw/2-left-cw/2).toFixed(0)}px`);el.style.setProperty('--fy',`${(by+Math.min(bh/2,H*.12)-top).toFixed(0)}px`);
        top+=el.offsetHeight+pad;foot=Math.max(foot,top-pad);
      });
    });
    // As near the middle as it can be without lying on a note.
    next.style.top=`${Math.min(H*.86,Math.max(H*.5,foot+H*.03)).toFixed(0)}px`;
  }
  function choose(i){
    open=i;touched=performance.now();hop=-1;stir(-1);clearTimeout(pour);
    names.forEach((n,k)=>scene.classList.toggle(`on-${n}`,k===i));
    scene.classList.remove('is-pouring');
    if(i<0)return;
    const n=names[i];
    notes[i].style.setProperty('--wait',n==='kettle'?'1.5s':n==='mould'?'.9s':'.45s');
    notes[i].classList.add('is-on');notes[i].inert=false;scene.classList.add(`done-${n}`);
    const left=notes.filter(x=>!x.classList.contains('is-on')).length;
    if(left)hint.textContent=`아직 ${['','한','두','세'][left]} 가지 이야기가 더 있어요.`;
    scene.classList.toggle('is-full',!left);
    if(n==='kettle'&&!still.matches){void pin.offsetWidth;scene.classList.add('is-pouring');pour=setTimeout(()=>scene.classList.remove('is-pouring'),2900);}
    run();
  }

  // ---- the clock ----
  let face=null,digits=[],dots=[],half=[];
  const NS='http://www.w3.org/2000/svg';
  const SEG=['1110111','0010010','1011101','1011011','0111010','1101011','1101111','1010010','1111111','1111011'];
  const add=(d,x=0)=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',d);p.setAttribute('transform',`translate(${x} 34) skewX(-5)`);face.append(p);return p;};
  // Seven strokes to a figure, each cut off square by hand.
  const bar=(x,y)=>`M${x+13} ${y}L${x+24} ${y-12.5}L${x+107} ${y-12}L${x+118} ${y}L${x+107} ${y+12.5}L${x+25} ${y+12}Z`,post=(x,y)=>`M${x} ${y+8}L${x+12.5} ${y+19}L${x+12} ${y+103}L${x} ${y+114}L${x-12.5} ${y+103}L${x-12} ${y+18}Z`;
  const figure=x=>[bar(0,12),post(8,10),post(123,10),bar(0,131),post(8,130),post(123,130),bar(0,250)].map(d=>add(d,x));
  function dial(){
    face=layer.querySelector('.bench-digits');
    digits=[168,332,550,714].map(figure);dots=[add('M0 66h24v25H0Z',508),add('M0 170h24v25H0Z',508)];
    half=['오전','오후'].map((t,i)=>{const e=document.createElementNS(NS,'text');e.textContent=t;e.setAttribute('x',44);e.setAttribute('y',i?268:88);face.append(e);return e;});
    show(open===clock?minute:now());
  }
  const ramp=(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a)));
  let minute=0,from=0,to=0,ran=0,raf=0;
  function show(m,colon=true){
    m=((Math.round(m)%1440)+1440)%1440;minute=m;
    const h=Math.floor(m/60),v=[(h%12||12)/10|0,(h%12||12)%10,(m%60)/10|0,m%60%10];
    digits.forEach((d,i)=>d.forEach((p,k)=>p.classList.toggle('on',!(i===0&&!v[0])&&SEG[v[i]][k]==='1')));
    half.forEach((e,i)=>e.classList.toggle('on',i===(h>=12?1:0)));
    dots.forEach(p=>p.classList.toggle('on',colon));
    // It is dusk in the stall, until the hours are let go.
    const t=m/60,free=open===clock,day=ramp(t,6.5,9)*(1-ramp(t,15.5,18)),night=1-ramp(t,5,7)*(1-ramp(t,18,20.5));
    layer.querySelector('.b-day').style.opacity=free?(day*.6).toFixed(2):0;layer.querySelector('.b-night').style.opacity=free?(night*.66).toFixed(2):0;
  }
  const clock=names.indexOf('clock');
  const now=()=>{const d=new Date();return d.getHours()*60+d.getMinutes();};
  // It runs on, half a day or more, slows down, and stops at that hour.
  const TURN=2600;
  function spin(t){
    raf=0;
    if(open!==clock||still.matches)return;
    if(!ran){ran=t+450;from=minute;to=Math.ceil((from+640+Math.random()*460)/10)*10;}
    const k=Math.max(0,Math.min(1,(t-ran)/TURN));show(from+(to-from)*(1-Math.pow(1-k,3)));
    if(k<1)raf=requestAnimationFrame(spin);
  }
  function run(){ran=0;if(open!==clock)show(now());else if(!raf)raf=requestAnimationFrame(spin);}

  function tick(){
    ticks++;
    if(!still.matches)layer.className=`bench-art beat-${ticks%3}`;
    if(ticks%3===0&&open!==clock)show(now(),ticks%6===0);
    // Left alone, the ones not yet chosen stir in turn, to show that they can be.
    if(laid&&!shut&&!over&&!still.matches&&performance.now()-touched>5000){
      const c=ticks%6;
      if(c===0){for(let k=0;k<4;k++){hop=(hop+1)%4;if(!notes[hop].classList.contains('is-on')){stir(hop);break;}}}
      if(c===3&&hop>=0)stir(-1);
    }
  }
  // Scrolled on, the working day ends: the light goes, the notes with it, and
  // the last words come up in the dark, one sentence after the other.
  // Before any of it the reader blinks. The title is still on the page when the
  // lids come down; they part a little on something bright and out of focus,
  // fall shut again, and open on the stall. The scroll leads, but however fast it
  // goes the lids take the time that lids take. BLINK is how many screens it is.
  const BLINK=2.1,lids=document.createElement('canvas');
  lids.className='bench-lids';lids.setAttribute('aria-hidden','true');pin.append(lids);
  const shutter=window.makeLids(lids),soft=(v,a,b)=>{const t=ramp(v,a,b);return t*t*(3-2*t);};
  let eye=null,eyeAt=0,eyeRaf=0,drawn='';
  function look(now=performance.now()){
    eyeRaf=0;
    const top=scene.getBoundingClientRect().top,goal=Math.max(0,Math.min(BLINK,-top/H)),dt=eyeAt?Math.min(50,now-eyeAt):16;
    if(eye===null||still.matches||top>H*.6||-top>H*(BLINK+1))eye=goal;
    const gap=goal-eye,most=dt*(gap>0?.0017:.0034);
    eye+=Math.max(-most,Math.min(most,gap*(1-Math.exp(-dt/110))));
    if(Math.abs(goal-eye)<.002)eye=goal;
    const calm=still.matches,open=eye<.72?1-soft(eye,.2,.64):eye<1.38&&!calm?.3*soft(eye,.8,1.06)*(1-soft(eye,1.14,1.34)):soft(eye,1.44,2.02);
    const key=`${open.toFixed(4)} ${eye>.7} ${W} ${H}`;
    if(key!==drawn){drawn=key;shutter(open,calm);}
    scene.classList.toggle('is-awake',eye>.7);
    // It takes a moment to see sharply, and to get used to the light.
    const dim=calm?0:1-soft(eye,1.6,BLINK);
    layer.style.filter=dim>0&&eye>.7?`blur(${(Math.round(dim*22)/2).toFixed(1)}px) brightness(${(1+dim*.16).toFixed(3)})`:'';
    layer.style.transform=dim>0?`scale(${(1+dim*.05).toFixed(4)})`:'';
    const was=laid;laid=eye>1.92;if(was!==laid){scene.classList.toggle('is-laid',laid);touched=Math.max(touched,now-3500);}
    if(eye!==goal){eyeAt=now;eyeRaf=requestAnimationFrame(look);}else eyeAt=0;
  }
  let shut=false,ride=0;
  const END=[[1.75,2.2],[2.45,2.9]],last=[...scene.querySelectorAll('.bench-end p')];
  function close(r){
    const t=-r.top/H-BLINK,d=ramp(t,1.05,1.75);
    scene.style.setProperty('--dusk',d.toFixed(3));
    last.forEach((p,i)=>p.style.setProperty('--come',ramp(t,...END[i]).toFixed(3)));
    if(shut!==d>.25){shut=d>.25;scene.classList.toggle('is-shut',shut);items.concat(next).forEach(b=>{b.inert=shut;});if(shut)stir(-1);}
  }
  // The slip that says so can be pressed as well: the page then goes by itself,
  // until the reader takes it back.
  function go(){
    const from=scrollY,to=from+scene.getBoundingClientRect().top+(BLINK+3.1)*H,start=performance.now(),span=still.matches?1:5200;
    const step=t=>{const k=Math.max(0,Math.min(1,(t-start)/span));scrollTo({top:from+(to-from)*k*(2-k)*(.5+.5*k),behavior:'instant'});ride=k<1?requestAnimationFrame(step):0;};
    cancelAnimationFrame(ride);ride=requestAnimationFrame(step);
  }
  ['wheel','touchstart','keydown','pointerdown'].forEach(e=>addEventListener(e,()=>{cancelAnimationFrame(ride);ride=0;},{passive:true}));
  next.addEventListener('click',go);
  function check(){
    const r=scene.getBoundingClientRect(),on=r.top<innerHeight&&r.bottom>0;
    if(on&&!timer)timer=setInterval(tick,330);
    if(!on){clearInterval(timer);timer=0;if(open>=0)choose(-1);}
    if(!eyeRaf)look();
    close(r);
  }
  items.forEach((b,i)=>{
    b.addEventListener('click',()=>choose(i));
    b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){over=true;stir(i);}});b.addEventListener('pointerleave',()=>{over=false;touched=Math.max(touched,performance.now()-3000);stir(-1);});
    b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))stir(i);});b.addEventListener('blur',()=>stir(-1));
  });
  addEventListener('scroll',check,{passive:true});addEventListener('resize',()=>{plan();check();});
  document.fonts?.ready.then(()=>{if(A)stick();});
  plan();check();
})();
