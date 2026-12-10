(() => {
  const d=salesInterview, units=Math.round(d.hours*d.hourlyUnits), n=Math.ceil(units/d.bundle);
  const per=d.price/d.bundle, share=d.costs.at(-1)[1]/100;
  const fmt=x=>Math.round(x).toLocaleString('ko-KR'), money=x=>fmt(x)+'원';
  const [low,high]=d.reportedRevenue, man=x=>fmt(x/10000);
  const root=document.querySelector('.sales-story'), screen=root.firstElementChild;
  const plot=root.querySelector('.sales-plot'), stats=root.querySelector('.sales-stats'), key=root.querySelector('.sales-key');
  stats.innerHTML=['경과 시간','누적 판매량 추정','누적 매출 추정'].map(s=>'<div><span>'+s+'</span><b></b></div>').join('');
  const figures=[...stats.querySelectorAll('b')];
  const notes=[
    ['취재를 통해 파악한 붕어빵 가게의 하루 매출은 '+man(low)+'만~'+man(high)+'만 원 수준이다.'],
    ['붕어빵 3개 가격은 2,000원, 한 마리 가격은 약 667원이다.'],
    ['붕어빵 한 개를 팔아 약 267원이 남는다. 하루 매출 15만~20만 원을 기준으로 하면 순수익은 약 6만~8만 원이다.'],
    ['8시간 일한다고 가정하면 시간당 약 7,500~10,000원을 남긴다.',
     '이는 2026년 최저임금 10,320원과 비슷하거나 그보다 낮다.',
     '최저임금 8시간분인 82,560원을 남기려면 약 310개를 팔아야 한다.']
  ].map((paras,index)=>{
    const box=document.createElement('article');
    paras.forEach(text=>{const p=document.createElement('p');p.textContent=text;box.append(p)});
    if(index===3){
      const source=document.createElement('a');
      source.className='wage-source';
      source.href='https://www.moel.go.kr/info/lawinfo/instruction/view.do?bbs_seq=20250800121';
      source.textContent='고용노동부 2026년 적용 최저임금 고시';
      box.append(source);
    }
    root.lastElementChild.append(box);return box;
  });
  const costNotes=d.costs.map(([label,percent])=>{
    const box=document.createElement('article');
    box.className='cost-note';
    box.textContent=label+' '+percent+'%';
    screen.append(box);
    return box;
  });
  const costStep=.46;
  const finalHold=.26;
  const comparisonCount=Math.ceil(Math.ceil(82560/(per*share))/d.bundle);
  const fish=Array.from({length:Math.max(n,comparisonCount)},(_,i)=>{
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
  const source=new Image();source.onload=render;source.src='images/bungeoppang-sales.png';
  let ends=[],scale=1,pending=false;
  function layout(){
    const h=screen.offsetHeight;
    let enter=2;
    ends=notes.map((box,i)=>{
      box.style.top=(enter+1)*h+'px';
      const exit=enter+1+box.offsetHeight/h;
      enter=exit+[.58,costNotes.length*costStep+finalHold,.58,0][i];
      return exit;
    });
    root.style.height=(enter+.76)*h+'px';
    scale=Math.min(plot.clientWidth/128,(plot.clientHeight-52)/Math.max(66,Math.ceil(comparisonCount/cols)*7.9+4),7.5);
    render();
  }
  const cache=new Map();
  function paint(canvas,rgb,opacity){
    if(!source.complete||!source.naturalWidth)return;
    const fill='rgba('+rgb.map(Math.round).join(',')+','+Math.round(opacity*100)/100+')';
    if(cache.get(canvas)===fill)return;
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,180,92);ctx.drawImage(source,0,0,180,92);
    ctx.globalCompositeOperation='source-atop';ctx.fillStyle=fill;ctx.fillRect(0,0,180,92);
    ctx.globalCompositeOperation='source-over';cache.set(canvas,fill);
  }
  function render(){
    if(!ends.length)return;
    const rect=root.getBoundingClientRect();
    if(rect.top>innerHeight||rect.bottom<0)return;
    const distance=-rect.top;
    const t=distance/screen.clientHeight;
    const progress=clamp((distance+1)/(2*screen.clientHeight));
    const shape=easing((t-ends[0])/.48);
    const comparison=easing((t-ends[2])/.48);
    // The comparison-only row appears together after the grid has settled.
    const extraRow=easing((t-ends[2]-.48)/.08);
    const closing=ends.at(-1);
    notes.at(-1).style.opacity=1-easing((t-closing+.72)/.33);
    plot.style.opacity=1-easing((t-closing+.66)/.40);
    const costs=costNotes.map((box,i)=>{
      const elapsed=t-ends[1]-i*costStep;
      const enter=easing(elapsed/.15);
      const hold=i===costNotes.length-1 ? finalHold : 0;
      const exit=easing((elapsed-.31-hold)/.15);
      box.style.setProperty('--slide',((1-enter)*100-exit*78)+'%');
      box.style.opacity=enter*(1-exit);
      return enter;
    });
    stats.hidden=shape>.01;
    const mins=Math.round(progress*d.hours*60),sold=Math.floor(progress*units);
    figures[0].textContent=String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');
    figures[1].textContent=fmt(sold)+'개';figures[2].textContent=money(sold*per);
    const cx=plot.clientWidth/2,cy=(plot.clientHeight-42)/2-shape*(1-comparison)*plot.clientHeight*.09;
    fish.forEach((canvas,i)=>{
      canvas.hidden=i>=n ? extraRow===0 : i>=Math.floor(sold/d.bundle)&&progress<1;
      const col=i%cols,row=Math.floor(i/cols);
      const x=(col-(cols-1)/2)*14.8,y=(row-(rows-1)/2)*7.9;
      // Match columns from left to right to keep the paths within the silhouette.
      const index=col*Math.floor(n/cols)+Math.min(col,n%cols)+row;
      const rank=index;
      const target=outline.points[rank]||{x,y};
      const px=mix(mix(x,target.x,shape),x,comparison);
      const comparisonY=(row-(Math.ceil(comparisonCount/cols)-1)/2)*7.9;
      const py=mix(mix(y,target.y,shape),comparisonY,comparison);
      const size=mix(mix(12.6,outline.step*.86,shape),12.6,comparison)*scale;
      canvas.style.width=size+'px';
      canvas.style.transform='translate('+(cx+px*scale-size/2)+'px,'+(cy+py*scale-size*356/697/2)+'px)';
      canvas.style.opacity=i>=n ? extraRow*.78 : 1-comparison*.22;
      let boundary=0;
      const group=d.costs.findIndex(([, ,count])=>rank<(boundary+=count));
      const costGroup=group>=0&&group<d.costs.length-1;
      const dark=costGroup?costs[group]:0;
      const gold=group===d.costs.length-1 ? costs[group] : 0;
      const tone=[255,207,60].map((channel,i)=>
        mix(mix(channel,[255,220,55][i],gold),[94,88,79][i],dark)
      );
      const strength=mix(mix(.30,.46,gold),.60,dark);
      paint(canvas,tone,mix(strength,.16,comparison));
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
