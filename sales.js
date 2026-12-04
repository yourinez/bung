(() => {
  const d=salesInterview, units=Math.round(d.hours*d.hourlyUnits), n=Math.ceil(units/d.bundle);
  const per=d.price/d.bundle, share=d.retainedShare;
  const fmt=x=>Math.round(x).toLocaleString('ko-KR'), money=x=>fmt(x)+'원';
  const [low,high]=d.reportedRevenue, man=x=>fmt(x/10000);
  const root=document.querySelector('.sales-story'), screen=root.firstElementChild;
  const plot=root.querySelector('.sales-plot'), stats=root.querySelector('.sales-stats'), key=root.querySelector('.sales-key');
  stats.innerHTML=[d.seller+' · 경과 시간','누적 판매량 추정','누적 매출 추정'].map(s=>'<div><span>'+s+'</span><b></b></div>').join('');
  const figures=[...stats.querySelectorAll('b')];
  const notes=[
    [d.seller+'가 전한 하루 매출은 '+man(low)+'만~'+man(high)+'만 원. 붕어빵으로 환산하면 약 '+fmt(low/per)+'~'+fmt(high/per)+'개에 달한다.'],
    ['그러나 매출이 모두 사장님의 몫이 되는 것은 아니다. '+d.seller+'는 장사를 하며 느끼는 어려움 중 하나로 재료비 상승을 꼽았다.'],
    [d.bundle+'개에 '+money(d.price)+'인 붕어빵. 한 마리의 가격은 약 '+money(per)+'이다.',
      d.seller+'는 매출의 '+(share===.5?'절반 정도':fmt(100*share)+'% 정도')+'가 남는다고 말했다. 붕어빵 한 마리를 팔아 남는 돈은 약 '+money(per*share)+'인 셈이다.'],
    ['재료비가 오르면서 붕어빵의 판매 가격도 올랐다. 그러나 가격을 올린다고 해서 사장님의 수입이 그만큼 늘어나는 것은 아니다.'],
    ['가격을 확인하고 그대로 발길을 돌리는 손님들.',
      d.seller+'는 가격이 오른 뒤 붕어빵을 사지 않고 떠나는 손님이 많다고 말했다.'],
    ['원하는 시간에 장사를 마치고 집에 돌아갈 수 있다는 것.',
      '그러나 일한 시간만큼의 수입이 보장되는 것은 아니다.'],
    ['2026년 최저시급은 10,320원. 하루 8시간을 일하면 82,560원이다.',
      '붕어빵 한 마리를 팔아 약 333원이 남는다면, 이 금액을 얻기 위해 하루 약 248마리를 팔아야 한다.',
      '취재에서 확인한 판매가격과 매출에서 남는 몫을 기준으로 한 추산이다.'],
    ['손님이 적은 날에는 8시간을 일하고도 최저임금에 해당하는 금액조차 남기지 못할 수 있다.',
      '일찍 장사를 마칠 수는 있지만, 그만큼 수입을 포기해야 할 수도 있다.']
  ].map((paras,index)=>{
    const box=document.createElement('article');
    paras.forEach(text=>{const p=document.createElement('p');p.textContent=text;box.append(p)});
    if(index===6){
      const source=document.createElement('a');
      source.className='wage-source';
      source.href='https://www.moel.go.kr/info/lawinfo/instruction/view.do?bbs_seq=20250800121';
      source.textContent='고용노동부 2026년 적용 최저임금 고시';
      box.append(source);
    }
    root.lastElementChild.append(box);return box;
  });
  const fish=Array.from({length:n},(_,i)=>{
    const img=document.createElement('canvas');img.width=180;img.height=90;img.id='sale-fish-'+i;plot.append(img);return img;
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
  const cut=Math.round(n*(1-share)),cols=8,rows=Math.ceil(n/cols);
  const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
  const easing=x=>{const t=clamp(x);return t*t*(3-2*t)};
  const cost=[133,119,103], gold=[233,182,71];
  const phase=root.querySelector('.sales-phase');
  const ending=document.querySelector('.sales-end');
  const closingPanels=ending.firstElementChild.children;
  // These paths illustrate missed opportunities, without assigning a sales value to them.
  const departures=new Map();
  const order=fish.map((_,i)=>({i,seed:Math.sin((i+1)*78.233)*43758.5453}))
    .sort((a,b)=>(a.seed-Math.floor(a.seed))-(b.seed-Math.floor(b.seed)))
    .slice(0,Math.ceil(n*.26));
  order.forEach(({i},k)=>departures.set(i,k/order.length));
  const source=new Image();source.onload=render;source.src='images/bungeoppang.webp';
  let ends=[],scale=1,pending=false;
  function layout(){
    const h=screen.offsetHeight;
    let enter=2;
    ends=notes.map((box,i)=>{
      box.style.top=(enter+1)*h+'px';
      const exit=enter+1+box.offsetHeight/h;
      enter=exit+[.08,.91,.12,1.38,1.2,.28,.18,.18][i];
      return exit;
    });
    root.style.height=(enter+1.15)*h+'px';
    scale=Math.min(plot.clientWidth/128,(plot.clientHeight-52)/Math.max(66,rows*7.9+4),7.5);
    render();
  }
  const cache=new Map();
  function paint(canvas,rgb,opacity){
    if(!source.complete||!source.naturalWidth)return;
    const fill='rgba('+rgb.map(Math.round).join(',')+','+Math.round(opacity*100)/100+')';
    if(cache.get(canvas)===fill)return;
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,180,90);ctx.drawImage(source,0,0,180,90);
    ctx.globalCompositeOperation='source-atop';ctx.fillStyle=fill;ctx.fillRect(0,0,180,90);
    ctx.globalCompositeOperation='source-over';cache.set(canvas,fill);
  }
  function render(){
    if(!ends.length)return;
    const rect=root.getBoundingClientRect();
    const endingTop=ending.getBoundingClientRect().top;
    const closing= -endingTop / screen.offsetHeight;
    closingPanels[0].style.opacity=easing(closing/.13)*(1-easing((closing-.27)/.11));
    closingPanels[1].style.opacity=easing((closing-.38)/.11)*(1-easing((closing-.64)/.11));
    closingPanels[2].style.opacity=easing((closing-.75)/.13)*(1-easing((closing-1.08)/.11));
    if(rect.top>innerHeight||rect.bottom<0)return;
    const distance=Math.round(-rect.top);
    const t=distance/screen.offsetHeight;
    const progress=clamp((distance+1)/(2*screen.offsetHeight));
    const shape=easing((t-ends[1])/.52),price=easing((t-ends[1]-.52)/.35);
    const daily=easing((t-ends[3])/.58),scenario=easing((t-ends[3]-.59)/.66);
    const concept=t>=ends[3], leaving=t>=ends[4], overtime=t>=ends[5];
    stats.hidden=concept||shape>.01;
    phase.hidden=!stats.hidden;
    phase.firstElementChild.textContent=overtime?'노동시간':leaving?'가격 인상과 구매 포기':
      concept?'재료비 상승과 판매 가격':('한 마리의 판매 가격 · 약 '+money(per));
    phase.classList.toggle('labor',overtime);
    phase.style.setProperty('--time',easing((t-ends[5])/.8));
    const mins=Math.round(progress*d.hours*60),sold=Math.floor(progress*units);
    figures[0].textContent=String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');
    figures[1].textContent=fmt(sold)+'개';figures[2].textContent=money(sold*per);
    const cx=plot.clientWidth/2,cy=(plot.clientHeight-42)/2;
    fish.forEach((canvas,i)=>{
      canvas.hidden=i>=Math.floor(sold/d.bundle)&&progress<1;
      const col=i%cols,row=Math.floor(i/cols);
      const x=(col-(cols-1)/2)*14.8,y=(row-(rows-1)/2)*7.9;
      // Move opposite corners across the field while keeping each half contiguous.
      const index=col*Math.floor(n/cols)+Math.min(col,n%cols)+row;
      const rank=n-1-index;
      const target=outline.points[rank];
      const right=index>=cut;
      const parted=x+(right?1:-1)*1.5;
      const px=mix(mix(x,target.x,shape),parted,daily);
      const py=mix(mix(y,target.y,shape),y,daily);
      const size=mix(mix(12.6,outline.step*.86,shape),12.6,daily)*scale;
      canvas.style.width=size+'px';
      const delay=departures.get(i);
      const exit=delay===undefined?0:easing((t-ends[4]-delay*.68)/.45);
      const dx=(col<cols/2?-1:1)*exit*(screen.clientWidth*.68+size);
      const dy=(row/(rows-1)-.5)*exit*screen.offsetHeight*.46;
      canvas.style.transform='translate('+(cx+px*scale-size/2+dx)+'px,'+(cy+py*scale-size/4+dy)+'px)';
      const baseline=right?gold:cost;
      const sweep=clamp(cut+scenario*(n-cut)*.46-index);
      const tint=baseline.map((v,k)=>mix(v,cost[k],scenario>0?sweep:0));
      paint(canvas,tint,.73*price);
    });
    key.textContent=leaving?'':concept?'회갈색 · 비용　 황금색 · 남는 몫':
      price>.01?'비용 약 '+fmt(100*(1-share))+'%　 남는 몫 약 '+fmt(100*share)+'%':
      shape>.01?'':'붕어빵 이미지 1개 = 판매량 '+d.bundle+'개';
  }
  layout();
  new ResizeObserver(layout).observe(plot);
  document.fonts.ready.then(layout);
  addEventListener('scroll',()=>{
    if(pending)return;
    pending=true;requestAnimationFrame(()=>{pending=false;render()});
  },{passive:true});
})();
