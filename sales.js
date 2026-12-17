(() => {
  const d=salesInterview, units=Math.round(d.hours*d.hourlyUnits), n=Math.ceil(units/d.bundle);
  const per=d.price/d.bundle;
  const fmt=x=>Math.round(x).toLocaleString('ko-KR'), money=x=>fmt(x)+'원';
  const [low,high]=d.reportedRevenue, man=x=>fmt(x/10000);
  const root=document.querySelector('.sales-story'), screen=root.firstElementChild;
  const plot=root.querySelector('.sales-plot'), stats=root.querySelector('.sales-stats');
  const header=root.querySelector('.sales-header'), bar=root.querySelector('.day-bar');
  const figures=[...stats.querySelectorAll('b')];

  // Article notes. Each one is pinned in the sticky screen and holds still
  // for a stretch of scroll before the next one replaces it.
  const notes=[
    ['취재를 통해 파악한 붕어빵 가게의 하루 매출은 '+man(low)+'만~'+man(high)+'만 원 수준이다.'],
    ['붕어빵 3개 가격은 2,000원, 한\u00a0마리 가격은 약 667원이다.',
     '여기서 재료비와 가스비, 자릿세 등을 빼면 얼마가 남을까.'],
    ['매출의 40%가 순이익으로 남는다고 가정하면 붕어빵 한\u00a0개를 팔아 약 267원이 남는다. 하루 매출 15만~20만 원을 기준으로 하면 순이익은 약 6만~8만 원이다.'],
    ['8시간을 일하는 사장님은 시간당 약 7,500~10,000원을 남긴다.',
     '이는 2026년 최저임금 10,320원과 비슷하거나 그보다 낮다.',
     '최저임금 8시간분인 82,560원을 남기려면 약 310개를 팔아야 한다.']
  ].map((paras,index)=>{
    const box=document.createElement('article');
    box.className='sales-step';
    paras.forEach(text=>{const p=document.createElement('p');p.textContent=text.replace(/~/g,'\u2060~\u2060').replace(/약 /g,'약\u00a0');box.append(p)});
    if(index===3){
      const source=document.createElement('a');
      source.className='wage-source';
      source.href='https://www.moel.go.kr/info/lawinfo/instruction/view.do?bbs_seq=20250800121';
      source.textContent='고용노동부 2026년 적용 최저임금 고시';
      box.append(source);
    }
    screen.append(box);return box;
  });

  // Cost items are labels pinned to their own share of the pastry. They come
  // one at a time and stay. Side (-1 above, 1 below) and which way the label
  // hangs from its line (0 centred). The first is moved out from the middle of
  // its slice, to sit as far left as the last one sits right.
  const HANG=[[-1,0,-9],[1,-1],[-1,0],[1,1],[-1,0]];
  const tags=d.costs.map(([label,percent],i)=>{
    const box=document.createElement('p');
    box.className='cost-tag'+(i===d.costs.length-1?' is-net':'')+(HANG[i][0]>0?' is-below':'');
    const line=document.createElement('i'), text=document.createElement('span'), share=document.createElement('b');
    share.textContent=percent+'%';
    text.append(label+' ',share);box.append(line,text);
    screen.append(box);
    return box;
  });

  // Timeline, in screen heights of scroll. fade = in/out length; the rest holds.
  const fade=.28;
  // Notes: rise from below for `rise`, hold at the centre, then leave over `leave`.
  const rise=.95, leave=.45;
  // The bar, the figures and the pastries all read the same progress.
  const progressAt=t=>Math.max(0,Math.min(1,(t-.1)/2.5));
  const N=2.75;
  const T={notes:[[N,N+2.1]],shape:[N+2.1,N+2.6]};
  T.notes.push([N+2.5,N+5]);
  const costStart=N+5, costStep=.85;
  T.costs=d.costs.map((_,i)=>{
    const a=costStart+i*costStep;
    return [a,a+costStep+(i===d.costs.length-1?.5:0)];
  });
  const afterCosts=T.costs.at(-1)[1];
  T.notes.push([afterCosts,afterCosts+2.3]);
  T.notes.push([afterCosts+2.3,afterCosts+5.0]);
  const finish=afterCosts+5.0;

  // One watercolour pastry from part one, trimmed to its own outline so it
  // reaches the edges it is lined up on.
  const BOX=[240,148], RATIO=BOX[1]/BOX[0];
  const picture=document.createElement('canvas');
  const photo=new Image();
  photo.onload=()=>{
    const probe=document.createElement('canvas'), pw=probe.width=270, ph=probe.height=Math.round(270*photo.naturalHeight/photo.naturalWidth);
    const look=probe.getContext('2d',{willReadFrequently:true});look.drawImage(photo,0,0,pw,ph);
    const data=look.getImageData(0,0,pw,ph).data;
    let l=pw,r=0,t=ph,b=0;
    for(let y=0;y<ph;y++)for(let x=0;x<pw;x++)if(data[(y*pw+x)*4+3]>60){l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1)}
    const k=photo.naturalWidth/pw, sw=(r-l)*k, sh=(b-t)*k;
    const fit=Math.min(BOX[0]/sw,BOX[1]/sh), w=sw*fit, h=sh*fit;
    picture.width=BOX[0];picture.height=BOX[1];
    const ctx=picture.getContext('2d');ctx.imageSmoothingQuality='high';
    ctx.drawImage(photo,l*k,t*k,sw,sh,(BOX[0]-w)/2,(BOX[1]-h)/2,w,h);
    picture.ready=true;redraw(ctx);render();
  };
  // The same pastry redrawn by hand a few times: its lines shift a little from
  // one drawing to the next, and it jumps between them.
  const takes=[], FRAMES=5, GAP=333, calm=matchMedia('(prefers-reduced-motion: reduce)');
  function redraw(ctx){
    const [w,h]=BOX, from=ctx.getImageData(0,0,w,h).data;
    for(let k=0;k<FRAMES;k++){
      const take=document.createElement('canvas');take.width=w;take.height=h;
      const pen=take.getContext('2d'), out=pen.createImageData(w,h), s=k*2.4;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        // Held at the very edge, so the pastry never outgrows its box.
        const hold=Math.min(1,Math.min(x,y,w-1-x,h-1-y)/16)*1.8;
        const u=x+hold*(Math.sin(y/17+s*1.7)+.6*Math.sin(x/23+y/31+s*2.9));
        const v=y+hold*(Math.sin(x/21+s*2.3)+.6*Math.sin(y/19-x/37+s*1.3));
        const x0=Math.max(0,Math.min(w-2,Math.floor(u))), y0=Math.max(0,Math.min(h-2,Math.floor(v)));
        const fx=Math.max(0,Math.min(1,u-x0)), fy=Math.max(0,Math.min(1,v-y0)), at=(y0*w+x0)*4, to=(y*w+x)*4;
        const near=[[at,(1-fx)*(1-fy)],[at+4,fx*(1-fy)],[at+w*4,(1-fx)*fy],[at+w*4+4,fx*fy]];
        let a=0,r=0,g=0,b=0;
        for(const [i,share] of near){const m=share*from[i+3];a+=m;r+=m*from[i];g+=m*from[i+1];b+=m*from[i+2]}
        if(a){out.data[to]=r/a;out.data[to+1]=g/a;out.data[to+2]=b/a;out.data[to+3]=a}
      }
      pen.putImageData(out,0,0);takes.push(take);
    }
  }
  photo.src='images/fishw-1.webp';
  const fish=Array.from({length:n},(_,i)=>{
    const img=document.createElement('canvas');img.width=BOX[0];img.height=BOX[1];img.id='sale-fish-'+i;plot.append(img);return img;
  });
  // Select a staggered lattice inside the photographed alpha mask. Both axes
  // use the same source coordinate system, preserving the head/tail proportions.
  const alpha=atob(salesOutline);
  function occupied(x,y){
    if(x<0||y<0||x>=120||y>=60)return false;
    const bit=Math.floor(y)*120+Math.floor(x);
    return Boolean(alpha.charCodeAt(bit>>3)&(128>>(bit%8)));
  }
  function makeOutline(){
    for(let step=120/Math.sqrt(n);step>0;step*=.995){
      const points=[],dy=step*.60;
      for(let row=0,y=dy/2;y<60;y+=dy,row++){
        for(let x=step*(row%2?.75:.25);x<120;x+=step){
          if(occupied(x,y))points.push({x:x-60,y:y-30,
            edge:[[-1,0],[1,0],[0,-1],[0,1]].filter(([dx,dy])=>occupied(x+dx*step*.35,y+dy*step*.35)).length});
        }
      }
      if(points.length>=n){
        points.sort((a,b)=>b.edge-a.edge);
        points.length=n;
        points.sort((a,b)=>a.x-b.x||a.y-b.y);
        return {points,step};
      }
    }
  }
  const outline=makeOutline();
  let cols=8,rows=Math.ceil(n/cols),grid={};
  const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
  const easing=x=>{const t=clamp(x);return t*t*(3-2*t)};
  // 0 before, rising over `fade`, 1 while held, falling over `fade` at the end.
  const window_=([a,b],t,f=fade)=>easing((t-a)/f)*(1-easing((t-b+f)/f));
  let scale=1,pending=false,ready=false;
  function layout(){
    const h=screen.offsetHeight;
    root.style.height=(finish+1)*h+'px';
    // Regular rows from the header's left edge to its right edge.
    const W=plot.clientWidth,P=plot.clientHeight;
    const tall=dy=>((rows-1)*dy+7.8)*grid.unit;
    for(cols of [8,12,16,24]){
      rows=Math.ceil(n/cols);
      grid.unit=W/((cols-1)*14.8+12.6);
      if(tall(9.4)<=P*.86)break;
    }
    grid.unit=Math.min(grid.unit,P*.86/((rows-1)*9.4+7.8));
    grid.size=12.6*grid.unit;
    grid.dx=(W-grid.size)/(cols-1);
    // Rows open up a little when there is height to spare; the block then
    // sits a little above the middle of the space under the figures.
    const dy=Math.max(9.4,Math.min(12,(P*.78/grid.unit-7.8)/(rows-1)));
    grid.dy=dy*grid.unit;
    grid.top=(P-tall(dy))*.3;
    // The large pastry sits about the middle of the screen, whatever the header's height.
    scale=Math.min(screen.clientWidth*.94/122,(h*.95-52)/98.8,9);
    grid.cy=h*.515-plot.offsetTop;
    hang(h);
    ready=true;
    render();
  }
  function hang(h){
    const W=screen.clientWidth, ox=plot.offsetLeft+plot.clientWidth/2, oy=plot.offsetTop+grid.cy;
    const half=outline.step*.86*scale*RATIO/2, ys=outline.points.map(p=>p.y);
    // Clear of the pastry, and of the tallest note that comes up over it.
    const reach=Math.max(...notes.map(box=>box.offsetHeight))/2+14;
    const top=Math.min(oy+Math.min(...ys)*scale-half-26,h/2-reach);
    const foot=Math.max(oy+Math.max(...ys)*scale+half+26,h/2+reach);
    const laid=[];
    let from=0;
    const groups=d.costs.map(([, ,count])=>outline.points.slice(from,from+=count));
    [0,4,2,1,3].forEach(i=>{
      const [side,lean,shift=0]=HANG[i], box=tags[i], own=groups[i];
      const mid=own.reduce((sum,p)=>sum+p.x,0)/own.length+shift;
      // The line ends on the outermost pastry about the middle of the slice.
      const near=own.filter(p=>Math.abs(p.x-mid)<=outline.step*(shift?.5:.8));
      const tip=(near.length?near:own).reduce((m,p)=>side*p.y>side*m.y?p:m);
      const x=ox+tip.x*scale, end=oy+tip.y*scale+side*half*.8;
      const w=box.offsetWidth, tall=box.offsetHeight;
      const left=Math.max(12,Math.min(W-12-w,x-w*(lean<0?1:lean>0?0:.5)));
      let y=side<0?top-tall:foot;
      while(laid.some(o=>o.side===side&&left<o.left+o.w+8&&o.left<left+w+8&&Math.abs(o.y-y)<tall))y+=side*(tall+8);
      laid.push({side,left,w,y});
      box.style.left=left+'px';box.style.top=y+'px';
      box.style.setProperty('--at',Math.max(1,Math.min(w-1,x-left))+'px');
      box.style.setProperty('--line',Math.abs(end-(side<0?y+tall:y))+'px');
    });
  }
  // The spent shares, each a slightly different shade so the slices read apart.
  const FADED=[[196,186,170],[176,140,112],[142,146,138],[112,98,86]];
  const cache=new Map();
  function paint(canvas,rgb,opacity,glow,take){
    if(!picture.ready)return;
    const fill='rgba('+rgb.map(Math.round).join(',')+','+Math.round(opacity*100)/100+')';
    const filter=!glow?'none':'brightness('+(1+.14*glow).toFixed(2)+') saturate('+(1+.35*glow).toFixed(2)+')';
    const id=fill+filter+take;
    if(cache.get(canvas)===id)return;
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,BOX[0],BOX[1]);
    ctx.filter=filter;ctx.drawImage(takes[take],0,0,BOX[0],BOX[1]);ctx.filter='none';
    ctx.globalCompositeOperation='source-atop';ctx.fillStyle=fill;ctx.fillRect(0,0,BOX[0],BOX[1]);
    ctx.globalCompositeOperation='source-over';cache.set(canvas,id);
  }
  // The notes follow the scroll with a little give, so that a turn of the wheel
  // carries them up in one movement and not in steps.
  let tall=[], eased=null, easedAt=0, easing_=0;
  function lift(now){
    easing_=0;
    const rect=root.getBoundingClientRect(), H=screen.clientHeight, goal=-rect.top/H;
    const dt=easedAt?Math.min(50,now-easedAt):16;easedAt=now;
    if(eased===null||calm.matches||Math.abs(goal-eased)>1.5)eased=goal;
    eased+=(goal-eased)*(1-Math.exp(-dt/110));
    if(Math.abs(goal-eased)<.0006)eased=goal;
    notes.forEach((box,i)=>{
      const [a,b]=T.notes[i];
      // Comes up out of the foot of the screen, slows, and stops in the middle;
      // then carries on upward and fades.
      const inP=clamp((eased-a)/rise), outP=clamp((eased-(b-leave))/leave);
      const on=inP>0&&outP<1;
      if(!on&&box.away)return;
      box.away=!on;
      const y=Math.pow(1-inP,2)*(H*.5+tall[i]*.5+12)-outP*outP*(3-2*outP)*H*.2;
      box.style.transform='translate3d(-50%,calc(-50% + '+y.toFixed(1)+'px),0)';
      box.style.opacity=on?(1-easing(outP)).toFixed(3):0;
      box.style.visibility=on?'visible':'hidden';
    });
    if(eased!==goal)easing_=requestAnimationFrame(lift);else easedAt=0;
  }
  const lifted=()=>{if(!easing_)easing_=requestAnimationFrame(lift);};
  function render(){
    if(!ready)return;
    const rect=root.getBoundingClientRect();
    if(rect.top>innerHeight||rect.bottom<0)return;
    const distance=-rect.top;
    const t=distance/screen.clientHeight;
    const progress=progressAt(t);
    const shape=easing((t-T.shape[0])/(T.shape[1]-T.shape[0]));
    const H=screen.clientHeight;
    lifted();
    plot.style.opacity=1-easing((t-finish+.1)/.5);
    // Each label arrives with its slice of the pastry, and both stay.
    const leaving=1-easing((t-finish+.1)/.5);
    const costs=tags.map((box,i)=>{
      const enter=easing((t-T.costs[i][0])/.4);
      box.style.setProperty('--in',enter);
      box.style.opacity=Math.min(1,enter*2)*leaving;
      box.style.visibility=enter*leaving>0?'visible':'hidden';
      return enter;
    });
    header.style.opacity=1-easing(shape*3);
    header.style.visibility=shape>.34?'hidden':'visible';
    bar.style.setProperty('--now',progress);
    const sold=Math.floor(progress*units+1e-6);
    figures[0].textContent=fmt(sold)+'개';figures[1].textContent=money(sold*per);
    const cx=plot.clientWidth/2, now=calm.matches?0:performance.now();
    fish.forEach((canvas,i)=>{
      canvas.hidden=i>=Math.floor(sold/d.bundle);
      const col=i%cols,row=Math.floor(i/cols);
      // Match columns from left to right to keep the paths within the silhouette.
      const rank=col*Math.floor(n/cols)+Math.min(col,n%cols)+row;
      const target=outline.points[rank];
      const big=outline.step*.86*scale, size=mix(grid.size,big,shape);
      const x=mix(col*grid.dx,cx+target.x*scale-big/2,shape);
      const y=mix(grid.top+row*grid.dy,grid.cy+target.y*scale-big*RATIO/2,shape);
      canvas.style.width=size+'px';
      // Each one changes on its own count, three times a second, as in part one.
      const turn=now?Math.floor((now+i*61)/GAP)+i*3:i;
      const lean=now?[0,.45,-.35,.2,-.5][(turn*2+i)%5]:0;
      canvas.style.transform='translate('+x+'px,'+y+'px) rotate('+lean+'deg)';
      let boundary=0;
      const group=d.costs.findIndex(([, ,count])=>rank<(boundary+=count));
      const costGroup=group>=0&&group<d.costs.length-1;
      // Costs fade back; the remaining share glows a brighter gold.
      const faded=costGroup?costs[group]:0;
      const gold=group===d.costs.length-1 ? costs[group] : 0;
      canvas.style.opacity=1-.62*faded;
      const tone=[255,204,82].map((channel,i)=>
        mix(mix(channel,[255,212,48][i],gold),(FADED[group]||FADED[0])[i],faded)
      );
      const strength=mix(.16*gold,.62,faded);
      paint(canvas,tone,strength,gold,turn%FRAMES);
    });
  }
  layout();
  const heights=()=>{tall=notes.map(box=>box.offsetHeight);lifted();};
  heights();
  new ResizeObserver(()=>{layout();heights();}).observe(plot);
  document.fonts.ready.then(()=>{layout();heights();});
  let beat=0;
  new IntersectionObserver(([entry])=>{
    clearInterval(beat);
    if(entry.isIntersecting&&!calm.matches)beat=setInterval(()=>{if(!document.hidden)render()},111);
  }).observe(root);
  addEventListener('scroll',()=>{
    if(pending)return;
    pending=true;requestAnimationFrame(()=>{pending=false;render()});
  },{passive:true});
})();
