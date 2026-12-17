// Part three behind the stall (laid out by bench-art.js). Four things can be
// chosen. Each does what it does, and the vendor's words come with it, written on
// a paper bag that is set down in front, and stays with the others.
(()=>{
  const scene=document.querySelector('.bench-scene');
  if(!scene)return;
  const pin=scene.firstElementChild,table=scene.querySelector('.bench-table');
  const items=[...scene.querySelectorAll('.bench-item')],notes=items.map(b=>document.getElementById(b.getAttribute('aria-controls')));
  const names=items.map(b=>b.dataset.name),still=matchMedia('(prefers-reduced-motion:reduce)');
  const hint=scene.querySelector('.bench-hint'),next=scene.querySelector('.bench-next');
  const layer=document.createElement('div');
  layer.className='bench-art beat-0';layer.setAttribute('aria-hidden','true');table.prepend(layer);
  // The kettle stands nearest of all: the bags are set down behind it.
  const front=layer.cloneNode();front.classList.add('bench-front');scene.querySelector('.bench-notes').after(front);
  // The line of a thing drawn again by hand: three of them, shown in turn.
  pin.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[3,11,27].map((s,i)=>`<filter id="bench-w${i}" x="-2%" y="-2%" width="104%" height="104%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="1" seed="${s}"/><feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>`).join('')}</svg>`);
  let open=-1,laid=false,touched=-1e9,over=false,W=0,H=0,A=null,timer=0,hop=-1,pour=0,ticks=0;
  // Where each bag is put: side by side, under the things; on an upright page
  // two in front, in the order they are chosen, and two behind those.
  const ROW=['bag','mould','kettle','clock'],turns=[];
  const LEAN={bag:-.7,mould:.5,kettle:-.4,clock:.8};
  notes.forEach(n=>n.insertAdjacentHTML('afterbegin','<svg class="bag" aria-hidden="true"></svg>'));
  // A white paper bag at the size it is needed, soft as everything else in the
  // stall: no straight edge and no sharp corner, thin washes for its folds, and a
  // pale brown line that breaks off here and there. It stays behind the words.
  pin.insertAdjacentHTML('beforeend',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <filter id="bag-pen" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".014" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="bag-wash" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceGraphic" stdDeviation="8" result="b"/><feTurbulence type="fractalNoise" baseFrequency=".013 .016" numOctaves="3" seed="8" result="n"/><feDisplacementMap in="b" in2="n" scale="34" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="bag-soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.1"/></filter></defs></svg>`);
  function bagArt(w,h,head,k){
    const f=x=>x.toFixed(1),H=h+head,y=v=>f(head+v),x=v=>f(w*v),low=v=>f(H-w*v),s=[.02,-.025,.01,-.015][k%4],t=[0,.012,-.01,.006][k%4],id=`bag-${k}`;
    const rim=`M${x(.012)} ${y(-head*.1)}C${x(.16)} ${y(head*.42)} ${x(.34+s)} ${y(head*.5)} ${x(.52+s)} ${y(head*.46)}C${x(.72)} ${y(head*.44)} ${x(.88)} ${y(head*.3)} ${x(.988)} ${y(-head*.2)}`;
    const right=`C${x(.998)} ${y(h*.2)} ${x(.968+t)} ${y(h*.42)} ${x(.978)} ${y(h*.62)}C${x(.984)} ${y(h*.78)} ${x(.996)} ${low(.12)} ${x(.984)} ${low(.05)}C${x(.978)} ${low(.018)} ${x(.955)} ${low(.012)} ${x(.92)} ${low(.014)}`;
    const base=`C${x(.74)} ${low(.004)} ${x(.6+s)} ${low(.022)} ${x(.44)} ${low(.012)}C${x(.3)} ${low(.003)} ${x(.2)} ${low(.018)} ${x(.08)} ${low(.012)}C${x(.04)} ${low(.012)} ${x(.02)} ${low(.025)} ${x(.016)} ${low(.06)}`;
    const left=`C${x(.004)} ${low(.16)} ${x(.03+t)} ${y(h*.7)} ${x(.026)} ${y(h*.5)}C${x(.022)} ${y(h*.3)} ${x(.002)} ${y(h*.16)} ${x(.012)} ${y(-head*.1)}`;
    const far=`M${x(.012)} ${y(-head*.1)}C${x(.14)} ${y(-head*.72)} ${x(.34)} ${y(-head*.8)} ${x(.52+s)} ${y(-head*.82)}C${x(.74)} ${y(-head*.84)} ${x(.9)} ${y(-head*.7)} ${x(.988)} ${y(-head*.2)}`;
    const body=rim+right+base+left+'Z',blot=(d,c,o)=>`<path d="${d}" fill="${c}" fill-opacity="${o}"/>`,pen=(d,b,o,dash='')=>`<path d="${d}" fill="none" stroke="#9a7a5b" stroke-width="${b}" stroke-opacity="${o}" stroke-linecap="round" stroke-linejoin="round"${dash?` stroke-dasharray="${dash}"`:''}/>`;
    // A fold is one stroke of a loaded brush: thick in the middle, gone at the ends.
    const fold=(a,b,c,d,e,g,thick,o)=>`<path d="M${a} ${b}Q${c} ${d} ${e} ${g}Q${f(+c+thick)} ${f(+d+thick)} ${a} ${b}Z" fill="#c3a684" fill-opacity="${o}"/>`;
    return [`0 0 ${f(w)} ${f(H)}`,`<defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>
    <g filter="url(#bag-pen)"><path d="${far}L${x(.9)} ${y(head*.5)}L${x(.1)} ${y(head*.5)}Z" fill="#e9dcc6"/>
      <path d="${body}" fill="#fffaee"/>
      <g clip-path="url(#${id})"><g filter="url(#bag-wash)">
        ${blot(`M${x(.95)} ${y(0)}Q${x(.9)} ${y(h*.5)} ${x(.95)} ${f(H)}L${x(1.1)} ${f(H+20)}L${x(1.1)} ${y(-20)}Z`,'#d9c09c',.62)}
        ${blot(`M${x(-.1)} ${low(-.1)}L${x(-.1)} ${low(.13)}Q${x(.06)} ${low(.07)} ${x(.2)} ${low(.015)}T${x(.5)} ${low(.03)}T${x(.86)} ${low(.05)}L${x(1.1)} ${low(.16)}L${x(1.1)} ${low(-.1)}Z`,'#d9c09c',.6)}
        ${blot(`M${x(-.1)} ${y(h*.3)}Q${x(.06)} ${y(h*.55)} ${x(-.02)} ${y(h*.85)}L${x(-.1)} ${y(h*.85)}Z`,'#dfc9a8',.6)}</g>
        <g filter="url(#bag-soft)">${fold(x(.045),y(h*.8),x(.075),y(h*.88),x(.15),y(h*.93),w*.012,.5)}${fold(x(.955),y(h*.2),x(.925),y(h*.3),x(.945),y(h*.42),w*.01,.45)}${fold(x(.8+s),y(h*.955),x(.89),y(h*.93),x(.955),y(h*.84),w*.011,.45)}${fold(x(.04),y(h*.12),x(.055),y(h*.2),x(.045),y(h*.3),w*.008,.35)}</g></g>
      ${pen(far,1.2,.38)}${pen(rim,1.5,.5)}${pen(`M${x(.988)} ${y(-head*.2)}${right}${base}${left}`,1.5,.55,`${f(w*.5)} ${f(w*.03)} ${f(w*.28)} ${f(w*.05)}`)}</g>`];
  }
  // The thing under the cursor, or the one whose turn it is, stirs a little.
  function stir(i){names.forEach((n,k)=>scene.classList.toggle(`at-${n}`,k===i));}
  function plan(){
    const a=pin.clientWidth,b=pin.clientHeight;
    if(!a||A&&a===W&&b===H)return;
    W=a;H=b;A=layBench(W,H);layer.innerHTML=A.html;front.replaceChildren(...layer.querySelectorAll('.b-pour,.b-kettle'));
    scene.classList.toggle('is-tall',A.tall);
    items.forEach((el,i)=>['left','top','width','height'].forEach((p,k)=>{el.style[p]=`${A.items[names[i]][k].toFixed(1)}px`;}));
    stick();dial();redraw();
  }
  // Each thing drawn three times over, its lines a little off each time, once and
  // in spare moments. Until that is done a filter does it, which is slow going
  // for some browsers, over and over.
  let hand=0;
  async function redraw(){
    if(still.matches)return;
    const mine=++hand,idle=()=>new Promise(go=>window.requestIdleCallback?requestIdleCallback(go,{timeout:900}):setTimeout(go,80));
    for(const img of [...layer.querySelectorAll('.bench-prop > img'),...front.querySelectorAll('.bench-prop > img')]){
      try{await img.decode();}catch(e){continue;}
      const box=img.parentNode,D=Math.min(2,devicePixelRatio||1),w=Math.min(img.naturalWidth,Math.round(box.offsetWidth*D)),h=Math.round(w*box.offsetHeight/box.offsetWidth),u=w/box.offsetWidth,set=[];
      if(!w||!h)continue;
      for(let n=0;n<3;n++){
        await idle();if(mine!==hand)return;
        const sheet=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;},a=sheet(),b=sheet(),pa=a.getContext('2d'),pb=b.getContext('2d'),s=n*2.4+1;
        const off=(v,e)=>(Math.sin(v/(u*5.3)+s*1.7+e)*.5+Math.sin(v/(u*8.9)+s*2.9+e*2)*.7)*u*.75;
        const src=sheet(),ps=src.getContext('2d');ps.imageSmoothingQuality='high';ps.drawImage(img,0,0,w,h);
        const step=Math.max(2,Math.round(u*1.5));
        for(let y=0;y<h;y+=step)pa.drawImage(src,0,y,w,step,off(y,0),y,w,step);
        for(let x=0;x<w;x+=step)pb.drawImage(a,x,0,step,h,x,off(x,4),step,h);
        b.className=`take w${n}`;set.push(b);
      }
      if(mine!==hand)return;
      img.after(...set);box.classList.add('is-drawn');
    }
  }
  // As large as lets every bag stand in the case, all on the same ledge.
  function stick(){
    const [x,y,w,h]=A.board,of=n=>notes[names.indexOf(n)],gap=A.tall?W*.02:W*.011,cols=A.tall?2:4,cw=(w-gap*(cols-1))/cols;
    const queue=[...turns,...ROW.filter(n=>!turns.includes(n))],rows=A.tall?[queue.slice(2),queue.slice(0,2)]:[ROW],head=cw*.085,floor=y+h+(A.tall?H*.012:H*.026),over=A.tall?head*.6:0;
    notes.forEach((n,i)=>{n.style.width=`${cw.toFixed(1)}px`;n.style.height='';n.style.setProperty('--lean',`${LEAN[names[i]]}deg`);});
    let size=A.tall?Math.min(25,W*.044):Math.min(29,W*.0165),tall=[];
    for(;size>11.5;size-=.5){
      notes.forEach(n=>n.style.setProperty('--size',`${size}px`));
      const high=Math.max(...notes.map(n=>n.offsetHeight));tall=rows.map(()=>high);
      if((high+head)*rows.length-over<=floor-y)break;
    }
    // What room is left is shared out, so that the bags are not squat.
    const spare=Math.max(0,floor-y+over-(tall[0]+head)*rows.length);
    tall=tall.map(v=>v+Math.min(spare/rows.length*(A.tall?.4:.7),cw*.16));
    let stand=floor;
    [...rows].reverse().forEach((r,k)=>{
      const high=tall[rows.length-1-k];
      r.forEach((n,c)=>{
        const el=of(n),bag=el.querySelector('.bag'),[box,art]=bagArt(cw,high,head,names.indexOf(n));
        el.style.left=`${(x+c*(cw+gap)).toFixed(1)}px`;el.style.top=`${(stand-high).toFixed(1)}px`;el.style.height=`${high.toFixed(1)}px`;el.style.zIndex=A.tall&&!k?2:1;
        bag.setAttribute('viewBox',box);bag.style.top=`${(-head).toFixed(1)}px`;bag.style.height=`${(high+head).toFixed(1)}px`;bag.innerHTML=art;
      });
      stand-=high+head-over;
    });
    // Just under them.
    next.style.top=`${Math.min(H*.86,Math.max(H*.5,floor+H*.03)).toFixed(0)}px`;
  }
  function choose(i){
    open=i;touched=performance.now();hop=-1;stir(-1);clearTimeout(pour);
    names.forEach((n,k)=>scene.classList.toggle(`on-${n}`,k===i));
    scene.classList.remove('is-pouring');
    if(i<0)return;
    const n=names[i];
    if(!turns.includes(n)){turns.push(n);if(A.tall)stick();}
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
  // Seventeen past three in the afternoon, whenever the page is read.
  const now=()=>15*60+17;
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
    if(!still.matches&&!shut){layer.className=`bench-art beat-${ticks%3}`;front.className=`${layer.className} bench-front`;}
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
    front.style.filter=layer.style.filter;front.style.transform=layer.style.transform;
    const was=laid;laid=eye>1.92;if(was!==laid){scene.classList.toggle('is-laid',laid);touched=Math.max(touched,now-3500);}
    if(eye!==goal){eyeAt=now;eyeRaf=requestAnimationFrame(look);}else eyeAt=0;
  }
  let shut=false,ride=0;
  const END=[[1.75,2.2],[2.45,2.9]],last=[...scene.querySelectorAll('.bench-end p')];
  // The light follows the scroll with a little give, on two layers of its own:
  // nothing else in the stall has to be worked out again while it goes.
  const night=scene.querySelector('.bench-dusk'),bags=scene.querySelector('.bench-notes');
  let low=null,lowAt=0,lowRaf=0;
  function dim(now){
    lowRaf=0;
    const goal=Math.max(0,Math.min(3.2,-scene.getBoundingClientRect().top/H-BLINK)),dt=lowAt?Math.min(50,now-lowAt):16;lowAt=now;
    if(low===null||still.matches||Math.abs(goal-low)>1.2)low=goal;
    low+=(goal-low)*(1-Math.exp(-dt/100));
    if(Math.abs(goal-low)<.0008)low=goal;
    const d=soft(low,1.05,1.75);
    night.style.opacity=(d*.93).toFixed(4);bags.style.opacity=laid?(1-soft(low,1.12,1.62)).toFixed(4):'';
    last.forEach((p,i)=>{const v=soft(low,...END[i]);p.style.opacity=v.toFixed(3);p.style.transform=`translateY(${((1-v)*14).toFixed(2)}px)`;});
    if(low!==goal)lowRaf=requestAnimationFrame(dim);else lowAt=0;
  }
  function close(r){
    const t=-r.top/H-BLINK,d=ramp(t,1.05,1.75);
    if(!lowRaf)lowRaf=requestAnimationFrame(dim);
    if(shut!==d>.25){shut=d>.25;scene.classList.toggle('is-shut',shut);items.concat(next).forEach(b=>{b.inert=shut;});if(shut)stir(-1);}
  }
  // The slip that says so can be pressed as well: the page then goes by itself,
  // until the reader takes it back.
  function go(){
    // Nothing is seen to change until the light starts to go, so it starts there.
    const top=scrollY+scene.getBoundingClientRect().top,from=Math.max(scrollY,top+(BLINK+1.05)*H),dark=top+(BLINK+1.75)*H,to=top+(BLINK+3.1)*H,start=performance.now();
    const down=still.matches?1:Math.max(1,1900*(dark-from)/(.7*H)),rest=still.matches?1:3600;
    const step=t=>{
      const s=Math.max(0,t-start),k=Math.min(1,Math.max(0,s-down)/rest);
      scrollTo({top:s<down?from+(dark-from)*s/down:dark+(to-dark)*(1-Math.pow(1-k,1.4)),behavior:'instant'});
      ride=k<1?requestAnimationFrame(step):0;
    };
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
