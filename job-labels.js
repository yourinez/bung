// A's four job labels, made once as pictures.
// As live elements each label is paper grain, a mask, blending, blur and two
// wide shadows, all worked out again for every frame it moves. Here it is drawn
// once, while the page has nothing else to do, and after that only moved and
// faded. Until the pictures are there the elements themselves are shown.
window.bakeLabels=(jobs,cuts)=>{
  const svg=(w,h,body)=>'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><filter id="n">${body}</filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`);
  const GRAIN=svg(220,220,'<feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .55 0 0 0 0 .52 0 0 0 0 .47 0 0 0 -.5 .42"/>');
  const MOTTLE=svg(400,140,'<feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .8 0 0 0 0 .77 0 0 0 0 .72 0 0 0 .9 -.3"/>');
  const load=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src;});
  const idle=()=>new Promise(go=>window.requestIdleCallback?requestIdleCallback(go,{timeout:700}):setTimeout(go,60));
  const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
  const parts=jobs.map(()=>null);
  let art=null,made=0,running=false;

  // One label's paper, lettering and turned-up corner, for one side of the tear.
  function face(job,cut,side,W,H,pad,k){
    const c=sheet((W+2*pad)*k,(H+2*pad)*k),x=c.getContext('2d'),[paper,grain,mottle]=art;
    x.scale(k,k);x.translate(pad,pad);
    x.drawImage(paper,0,0,W,H);
    const light=x.createLinearGradient(W/2-.46*W,H/2-.4*H,W/2+.46*W,H/2+.4*H);
    light.addColorStop(0,'rgba(255,255,255,.16)');light.addColorStop(.42,'rgba(255,255,255,0)');light.addColorStop(1,'rgba(60,45,30,.1)');
    x.globalCompositeOperation='soft-light';x.fillStyle=light;x.fillRect(0,0,W,H);
    x.globalCompositeOperation='multiply';x.drawImage(mottle,0,0,W,H);
    for(let u=0;u<W;u+=220)for(let v=0;v<H;v+=220)x.drawImage(grain,u,v,220,220);
    // The lettering, set a letter at a time so the spacing is the same anywhere.
    const size=W*.158,text=[...job.querySelector('.card-title').textContent],gap=size*.06;
    x.font=`400 ${size}px "Kyobo Handwriting 2025 lyb",sans-serif`;x.fillStyle='#161513';x.globalAlpha=.93;
    const m=x.measureText(text.join('')),asc=m.fontBoundingBoxAscent??size*.88,desc=m.fontBoundingBoxDescent??size*.12;
    const wide=text.map(t=>x.measureText(t).width+gap);let at=(W-wide.reduce((a,b)=>a+b,0))/2;
    const base=H/2-.52*size+(size-asc-desc)/2+asc;
    text.forEach((t,i)=>{x.fillText(t,at,base);at+=wide[i];});
    x.globalAlpha=1;x.globalCompositeOperation='destination-in';x.drawImage(paper,0,0,W,H);
    // Less the lifted corner, and less the other side of the tear.
    const L=H*cut.peel,[v,h]=cut.corner,cx=h==='l'?0:W,cy=v==='t'?0:H,sx=h==='l'?1:-1,sy=v==='t'?1:-1;
    x.globalCompositeOperation='destination-out';x.beginPath();x.moveTo(cx-sx*2,cy-sy*2);x.lineTo(cx+sx*L,cy-sy*2);x.lineTo(cx+sx*L,cy);x.lineTo(cx,cy+sy*L);x.lineTo(cx-sx*2,cy+sy*L);x.fill();
    x.globalCompositeOperation='destination-in';x.beginPath();
    const far=side==='a'?-.2:1.2,shift=side==='a'?0:-.7;
    x.moveTo(far*W,-.2*H);cut.line.forEach(([px,py],i)=>x.lineTo((px+shift)/100*W,(i?i===cut.line.length-1?103:py:-3)/100*H));x.lineTo(far*W,1.2*H);x.fill();
    if((h==='l'?'a':'b')===side){
      x.globalCompositeOperation='source-over';x.save();x.translate(cx,cy);x.scale(-sx,sy);x.translate(-L,0);
      const back=x.createLinearGradient(L,0,0,L);[[.5,'#f3f0e8'],[.72,'#e2ddd1'],[1,'#cfc8ba']].forEach(s=>back.addColorStop(...s));
      x.fillStyle=back;x.beginPath();x.moveTo(0,0);x.lineTo(L*(.5-.5*cut.fold),L*(.5+.5*cut.fold));x.lineTo(L,L);x.fill();x.restore();
    }
    return c;
  }
  // The same piece in IMF's red, and in the dark.
  function stained(from,red,dark,scale=1){
    const c=sheet(from.width*scale,from.height*scale),x=c.getContext('2d');
    x.drawImage(from,0,0,c.width,c.height);
    x.globalCompositeOperation='multiply';x.globalAlpha=red;x.fillStyle='rgb(196,28,22)';x.fillRect(0,0,c.width,c.height);
    x.globalCompositeOperation='source-over';x.globalAlpha=dark;x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);
    x.globalAlpha=1;x.globalCompositeOperation='destination-in';x.drawImage(from,0,0,c.width,c.height);
    return c;
  }
  function shade(from,k){
    const c=sheet(from.width/2,from.height/2),x=c.getContext('2d'),far=c.width*3,s=k/2;
    for(const [y,blur,a] of [[1,1,.32],[7,12,.24]]){
      x.shadowColor=`rgba(0,0,0,${a})`;x.shadowBlur=blur*s;x.shadowOffsetX=far;x.shadowOffsetY=y*s;
      x.drawImage(from,-far,0,c.width,c.height);
    }
    return c;
  }
  function assemble(job,cut,W,H){
    const k=Math.min(2,devicePixelRatio||1),pad=44;
    const lay=document.createDocumentFragment(),faces={},piece={};
    const hold=(side,name)=>{const d=document.createElement('div');d.className=`piece baked ${name}`;for(const p of ['--tx','--ty','--tr'])d.style.setProperty(p,cut[side].style.getPropertyValue(p));return d;};
    for(const side of ['a','b']){faces[side]=face(job,cut,side,W,H,pad,k);const s=hold(side,'is-shade');s.append(shade(faces[side],k));lay.append(s);}
    for(const side of ['a','b']){
      const red=stained(faces[side],.6,.3),dark=stained(faces[side],.36,.776,.5);red.className='is-red';dark.className='is-dark';
      const p=hold(side,'is-paper');p.append(faces[side],red,dark);lay.append(p);piece[side]=p;
    }
    // Still in front of the screen, out of focus: blurred across and then down,
    // at a quarter of the size, by laying it over itself a step apart.
    const w=faces.a.width/k/4,h=faces.a.height/k/4,tap=[-5,-4,-3,-2,-1,0,1,2,3,4,5].map(d=>[d,Math.exp(-d*d/10)]),all=tap.reduce((n,t)=>n+t[1],0);
    const half=sheet(w*2,h*2),hx=half.getContext('2d');hx.imageSmoothingQuality='high';
    for(const side of ['a','b'])hx.drawImage(faces[side],0,0,half.width,half.height);
    let soft=half;
    for(const down of [0,1]){
      const c=sheet(w,h),x=c.getContext('2d');x.globalCompositeOperation='lighter';x.imageSmoothingQuality='high';
      for(const [d,share] of tap){x.globalAlpha=share/all;x.drawImage(soft,down?0:d,down?d:0,c.width,c.height);}
      soft=c;
    }
    const front=document.createElement('div');front.className='piece baked is-soft';front.append(soft);lay.append(front);
    job.style.setProperty('--bake-pad',pad/W);
    job.querySelectorAll('.baked').forEach(n=>n.remove());
    if(!job.querySelector('.job-name')){const n=document.createElement('span');n.className='job-name';n.textContent=job.querySelector('.card-title').textContent;job.append(n);}
    job.append(lay);job.classList.add('is-baked');
  }
  async function bake(){
    const W=jobs[0].offsetWidth,H=jobs[0].offsetHeight;
    if(running||!W||W===made)return;
    running=true;
    try{
      art??=await Promise.all(['images/label-red.webp',GRAIN,MOTTLE].map(load));
      await document.fonts.load('400 60px "Kyobo Handwriting 2025 lyb"',jobs.map(j=>j.querySelector('.card-title').textContent).join(''));
      for(let i=0;i<jobs.length;i++){await idle();assemble(jobs[i],cuts[i],W,H);}
      made=W;
    }catch(e){console.warn('labels stay live',e);}
    running=false;
  }
  let t=0;
  const soon=ms=>{clearTimeout(t);t=setTimeout(bake,ms);};
  if(document.readyState==='complete')soon(600);else addEventListener('load',()=>soon(600));
  addEventListener('resize',()=>soon(500));
};
