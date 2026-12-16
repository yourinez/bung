// "2천 원에 세 마리": price signs are slapped up one after another under the
// heading, then come unstuck and drop, and the article takes their place.
(()=>{
  const scene=document.querySelector('.price-lead'), pin=scene&&scene.querySelector('.step-pin');
  if(!pin)return;
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  // file, its own edges in the picture, then where it goes: middle x, middle y
  // (% of the screen), width, tilt. Wide screens count width in a unit of the
  // smaller side; narrow ones in % of the width.
  const SIGNS=[
    [1,[30,278,1224,996],  [27,46,40,-4],    [37,27,60,-2]],
    [2,[138,28,1118,1162], [62,28.5,25,3.5], [76,47,40,2]],
    [3,[107,42,1143,1219], [10,83,15,7], [24,48,40,-2.4]],
    [4,[44,110,1397,971],  [34,84,26,2.2],[66,67.5,57,1.4]],
    [5,[86,50,1164,1211],  [87.5,19,17,-7],[20.5,70.5,35,2.2]],
    [6,[44,64,1403,1021],  [66,77.5,33,-2.6],   [62,87,62,-1.6]],
    [7,[218,5,791,1526],   [91.5,67,13,5],   [87,22.5,16,3]]
  ];
  const START=.32, STEP=.26, DROP=2.4, FALL=.62;
  const board=document.createElement('div');
  board.className='price-signs';
  board.setAttribute('role','img');
  board.setAttribute('aria-label','여러 노점의 가격표 사진 일곱 장. 모두 세 마리에 2,000원이라고 적혀 있다.');
  pin.append(board);
  const signs=SIGNS.map(([n,crop,wide,narrow],i)=>{
    const hold=document.createElement('div'), face=document.createElement('canvas');
    hold.className='price-sign';hold.append(face);board.append(hold);
    return {src:`images/price-${n}.webp`,crop,wide,narrow,i,hold,face,on:false,drawn:0};
  });
  // Photographs taken down a notch, towards print: less colour, no pure black
  // or white, a warm cast, and a trace of grain.
  function print(sign){
    const {photo,crop:[l,t,r,b],face}=sign, D=Math.min(2,devicePixelRatio||1);
    const w=Math.round(sign.w*D), h=Math.round(w*(b-t)/(r-l));
    if(!photo||!w||sign.drawn===w)return;
    sign.drawn=w;face.width=w;face.height=h;
    const pen=face.getContext('2d',{willReadFrequently:true});
    pen.imageSmoothingQuality='high';
    pen.drawImage(photo,l,t,r-l,b-t,0,0,w,h);
    const image=pen.getImageData(0,0,w,h), d=image.data;
    const noise=new Float32Array(w*h);
    for(let i=0;i<noise.length;i++)noise[i]=Math.random()+Math.random()-1;
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
      const a=d[i+3];
      if(a<90){d[i+3]=0;continue}
      const at=y*w+x, L=.3*d[i]+.59*d[i+1]+.11*d[i+2];
      const speck=noise[at]*.7+(noise[at-1]||0)*.3;
      const grain=speck*(7+5*(1-L/255));
      for(let k=0;k<3;k++){
        const v=L+(d[i+k]-L)*.66;
        d[i+k]=(40+v*(228-40)/255+grain)*[1.015,.99,.945][k];
      }
      d[i+3]=Math.min(255,(a-90)*1.7);
    }
    pen.putImageData(image,0,0);
  }
  let asked=false;
  function load(){
    if(asked)return;asked=true;
    signs.forEach(sign=>{
      const photo=new Image();
      photo.onload=()=>{sign.photo=photo;print(sign)};
      photo.src=sign.src;
    });
  }
  let H=0;
  function lay(){
    // The scene's own size, not the window's: that one jumps about while a
    // phone's address bar slides or the window is being resized.
    const w=pin.clientWidth, narrow=w<=650;
    H=pin.clientHeight;
    if(!w||!H)return;
    const unit=narrow?Math.min(w/100,H*.0047):Math.min(w/100,H*.016);
    signs.forEach(sign=>{
      const [x,y,size,tilt]=narrow?sign.narrow:sign.wide, [l,t,r,b]=sign.crop;
      // On a wide, low screen the signs shrink and draw in round the middle.
      const spread=narrow?1:Math.min(1,unit*100/w*1.12);
      sign.w=size*unit;sign.h=sign.w*(b-t)/(r-l);
      Object.assign(sign.hold.style,{width:sign.w+'px',height:sign.h+'px',left:w/2+(x/100-.5)*w*spread-sign.w/2+'px',top:H*y/100-sign.h/2+'px'});
      sign.hold.style.setProperty('--tilt',tilt+'deg');
      sign.y=H*y/100;
      print(sign);
    });
    render();
  }
  function render(){
    const r=scene.getBoundingClientRect(), vh=innerHeight, t=-r.top/vh;
    if(r.top<vh*4&&r.bottom>-vh*2)load();
    if(t<-1.2||r.bottom<-vh*.5)return;
    let fresh=0;
    signs.forEach(sign=>{
      // With motion turned down they simply appear, and are gone before the copy.
      const on=t>=START+sign.i*STEP&&!(still.matches&&t>=DROP);
      if(on!==sign.on){
        sign.on=on;
        // Several at once, after a fast flick, still land one by one.
        sign.hold.style.setProperty('--wait',(on?fresh++*80:0)+'ms');
        sign.hold.classList.toggle('is-up',on);
      }
      // They let go in their own order, slowly and then all the way down.
      const go=still.matches?0:Math.max(0,Math.min(1,(t-DROP-[.02,.14,.05,.2,.1,.24,.17][sign.i])/FALL));
      const fall=go*go*(vh-sign.y+sign.h*.75);
      sign.hold.style.transform=go?`translateY(${fall.toFixed(1)}px) rotate(${(go*go*(sign.i%2?11:-13)).toFixed(2)}deg)`:'';
      sign.hold.style.visibility=go>=1?'hidden':'';
    });
  }
  let queued=false;
  addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;render()})}},{passive:true});
  new ResizeObserver(lay).observe(pin);
  still.addEventListener('change',render);
  lay();
})();
