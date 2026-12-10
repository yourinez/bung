(() => {
  const d=salesInterview, units=Math.round(d.hours*d.hourlyUnits), n=Math.ceil(units/d.bundle);
  const per=d.price/d.bundle;
  const fmt=x=>Math.round(x).toLocaleString('ko-KR'), money=x=>fmt(x)+'원';
  const [low,high]=d.reportedRevenue, man=x=>fmt(x/10000);
  const root=document.querySelector('.sales-story'), screen=root.firstElementChild;
  const plot=root.querySelector('.sales-plot'), stats=root.querySelector('.sales-stats'), key=root.querySelector('.sales-key');
  stats.innerHTML=['경과 시간','누적 판매량 추정','누적 매출 추정'].map(s=>'<div><span>'+s+'</span><b></b></div>').join('');
  const figures=[...stats.querySelectorAll('b')];

  // Article notes. Each one is pinned in the sticky screen and holds still
  // for a stretch of scroll before the next one replaces it.
  const notes=[
    ['취재를 통해 파악한 붕어빵 가게의 하루 매출은 '+man(low)+'만~'+man(high)+'만 원 수준이다.'],
    ['붕어빵 3개 가격은 2,000원, 한 마리 가격은 약 667원이다.',
     '여기서 재료비와 가스비, 자릿세 등을 빼면 얼마가 남을까. 아래 비용 비율은 설명을 위해 가정한 값으로, 실제 사장님들의 평균 비용을 조사한 결과는 아니다.'],
    ['매출의 40%가 순이익으로 남는다고 가정하면 붕어빵 한 개를 팔아 약 267원이 남는다. 하루 매출 15만~20만 원을 기준으로 하면 순이익은 약 6만~8만 원이다.'],
    ['8시간을 일하는 사장님은 시간당 약 7,500~10,000원을 남긴다.',
     '이는 2026년 최저임금 10,320원과 비슷하거나 그보다 낮다.',
     '최저임금 8시간분인 82,560원을 남기려면 약 310개를 팔아야 한다.']
  ].map((paras,index)=>{
    const box=document.createElement('article');
    box.className='sales-step';
    paras.forEach(text=>{const p=document.createElement('p');p.textContent=text;box.append(p)});
    if(index===3){
      const source=document.createElement('a');
      source.className='wage-source';
      source.href='https://www.moel.go.kr/info/lawinfo/instruction/view.do?bbs_seq=20250800121';
      source.textContent='고용노동부 2026년 적용 최저임금 고시';
      box.append(source);
    }
    screen.append(box);return box;
  });

  // Cost items arrive one at a time as notification cards.
  const costNotes=d.costs.map(([label,percent],i)=>{
    const last=i===d.costs.length-1;
    const box=document.createElement('article');
    box.className='cost-note'+(last?' cost-net':'');
    box.textContent=label+' '+percent+'%';
    screen.append(box);
    return box;
  });

  // Timeline, in screen heights of scroll. fade = in/out length; the rest holds.
  const fade=.28;
  // Notes: rise from below for `rise`, hold at the centre, then leave over `leave`.
  const rise=.75, leave=.45;
  const T={count:[0,2]};
  T.notes=[[1.9,4.0]];
  T.shape=[4.0,4.5];
  T.notes.push([4.4,6.9]);
  const costStart=6.9, costStep=1.05;
  T.costs=d.costs.map((_,i)=>{
    const a=costStart+i*costStep;
    return [a,a+costStep+(i===d.costs.length-1?.5:0)];
  });
  const afterCosts=T.costs.at(-1)[1];
  T.notes.push([afterCosts,afterCosts+2.3]);
  T.notes.push([afterCosts+2.3,afterCosts+5.0]);
  const finish=afterCosts+5.0;

  const fish=Array.from({length:n},(_,i)=>{
    const img=document.createElement('canvas');img.width=180;img.height=92;img.id='sale-fish-'+i;plot.append(img);return img;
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
  const cols=8,rows=Math.ceil(n/cols);
  const clamp=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
  const easing=x=>{const t=clamp(x);return t*t*(3-2*t)};
  // 0 before, rising over `fade`, 1 while held, falling over `fade` at the end.
  const window_=([a,b],t,f=fade)=>easing((t-a)/f)*(1-easing((t-b+f)/f));
  const source=new Image();source.onload=render;source.src='images/bungeoppang-sales.png';
  let scale=1,pending=false,ready=false;
  function layout(){
    const h=screen.offsetHeight;
    root.style.height=(finish+1)*h+'px';
    scale=Math.min(plot.clientWidth/128,(plot.clientHeight-52)/Math.max(66,rows*7.9+4),7.5);
    ready=true;
    render();
  }
  const cache=new Map();
  function paint(canvas,rgb,opacity,glow){
    if(!source.complete||!source.naturalWidth)return;
    const fill='rgba('+rgb.map(Math.round).join(',')+','+Math.round(opacity*100)/100+')';
    const filter='brightness('+(1+.14*glow).toFixed(2)+') saturate('+(1+.35*glow).toFixed(2)+')';
    const id=fill+filter;
    if(cache.get(canvas)===id)return;
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,180,92);
    ctx.filter=filter;ctx.drawImage(source,0,0,180,92);ctx.filter='none';
    ctx.globalCompositeOperation='source-atop';ctx.fillStyle=fill;ctx.fillRect(0,0,180,92);
    ctx.globalCompositeOperation='source-over';cache.set(canvas,id);
  }
  function render(){
    if(!ready)return;
    const rect=root.getBoundingClientRect();
    if(rect.top>innerHeight||rect.bottom<0)return;
    const distance=-rect.top;
    const t=distance/screen.clientHeight;
    const progress=clamp(t/T.count[1]);
    const shape=easing((t-T.shape[0])/(T.shape[1]-T.shape[0]));
    const H=screen.clientHeight;
    notes.forEach((box,i)=>{
      const [a,b]=T.notes[i];
      // Moves 1:1-ish with the scroll on the way in, settles at the centre,
      // then carries on upward and fades.
      const inP=clamp((t-a)/rise), outP=clamp((t-(b-leave))/leave);
      const settle=1-Math.pow(1-inP,2.2);
      const y=(1-settle)*(H*.5+box.offsetHeight)-outP*H*.3;
      box.style.setProperty('--rise',y+'px');
      const o=(inP>0?1:0)*(1-easing(outP));
      box.style.opacity=o;
      box.style.visibility=o>0?'visible':'hidden';
    });
    plot.style.opacity=1-easing((t-finish+.1)/.5);
    // Card progress drives the matching slice of the pastry; it stays applied.
    const costs=costNotes.map((box,i)=>{
      const [a,b]=T.costs[i];
      const enter=easing((t-a)/fade);
      const exit=easing((t-b+fade)/fade);
      box.style.setProperty('--drop',((1-enter)*-130+exit*-130)+'%');
      box.style.opacity=enter*(1-exit);
      box.style.visibility=enter*(1-exit)>0?'visible':'hidden';
      return enter;
    });
    stats.hidden=shape>.01;
    const mins=Math.round(progress*d.hours*60),sold=Math.floor(progress*units);
    figures[0].textContent=String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');
    figures[1].textContent=fmt(sold)+'개';figures[2].textContent=money(sold*per);
    const cx=plot.clientWidth/2,cy=(plot.clientHeight-42)/2-shape*plot.clientHeight*.09;
    fish.forEach((canvas,i)=>{
      canvas.hidden=i>=Math.floor(sold/d.bundle)&&progress<1;
      const col=i%cols,row=Math.floor(i/cols);
      const x=(col-(cols-1)/2)*14.8,y=(row-(rows-1)/2)*7.9;
      // Match columns from left to right to keep the paths within the silhouette.
      const rank=col*Math.floor(n/cols)+Math.min(col,n%cols)+row;
      const target=outline.points[rank]||{x,y};
      const px=mix(x,target.x,shape), py=mix(y,target.y,shape);
      const size=mix(12.6,outline.step*.86,shape)*scale;
      canvas.style.width=size+'px';
      canvas.style.transform='translate('+(cx+px*scale-size/2)+'px,'+(cy+py*scale-size*356/697/2)+'px)';
      let boundary=0;
      const group=d.costs.findIndex(([, ,count])=>rank<(boundary+=count));
      const costGroup=group>=0&&group<d.costs.length-1;
      // Costs fade back; the remaining share glows a brighter gold.
      const faded=costGroup?costs[group]:0;
      const gold=group===d.costs.length-1 ? costs[group] : 0;
      canvas.style.opacity=1-.62*faded;
      const tone=[255,204,82].map((channel,i)=>
        mix(mix(channel,[255,212,48][i],gold),[196,186,170][i],faded)
      );
      const strength=mix(mix(.14,.34,gold),.62,faded);
      paint(canvas,tone,strength,gold);
    });
    key.textContent=shape>.01?'':'붕어빵 이미지 1개 = 판매량 '+d.bundle+'개';
  }
  layout();
  new ResizeObserver(layout).observe(plot);
  document.fonts.ready.then(layout);
  addEventListener('scroll',()=>{
    if(pending)return;
    pending=true;requestAnimationFrame(()=>{pending=false;render()});
  },{passive:true});
})();
