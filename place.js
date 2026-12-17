(()=>{
const scenes=[...document.querySelectorAll('.place-track')];
const clamp=v=>Math.max(0,Math.min(1,v));
function ramp(t,a,b){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const replies=['저희 가게 장사에 방해가 될 것 같아서요.','공간이 안 나와요.','앞이 너무 좁아요.','다른 곳 알아보세요.','손님들이 다니는 길이라서요.','아… 죄송합니다.','여기서는 어려울 것 같아요.','여기 앞은 허락해 드리기 힘들어요.'];
const refusals=document.querySelector('.refusals');
// Two copies of each box, cut to a band, slide over it for the tearing of a bad
// signal, with static on top.
const pieces=replies.map((line,i)=>{
  const p=document.createElement('p');p.setAttribute('aria-label',line);
  p.innerHTML='<i class="say"></i><i class="say tear"></i><i class="say tear two"></i><i class="static"></i>';
  p.querySelectorAll('.say').forEach(e=>e.textContent=line);
  p.querySelectorAll('i').forEach(e=>e.setAttribute('aria-hidden','true'));
  const j=n=>{const v=Math.sin((i+1)*12.9898+n*78.233)*43758.5453;return v-Math.floor(v)};
  p.style.setProperty('--wait',(-j(21)*3.4).toFixed(2)+'s');p.style.setProperty('--pace',(2.3+j(22)*1.6).toFixed(2)+'s');
  refusals.append(p);
  return{p,age:9,open:false,drawn:null};
});
{ // The static itself: fine specks, one device pixel high, a little longer than tall.
  const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d'),im=x.createImageData(512,256);
  for(let y=0;y<256;y++)for(let a=0;a<512;){
    const w=1+Math.floor(Math.random()*3),v=Math.random(),on=v>.45,light=v>.74;
    for(let k=0;k<w&&a<512;k++,a++)if(on)im.data.set(light?[255,232,218,70+v*90]:[34,4,2,60+v*130],(y*512+a)*4);
  }
  x.putImageData(im,0,0);
  // As a short address: the picture written out in full, in a property, is copied
  // with every change of style and slows the scene to a crawl.
  c.toBlob(b=>refusals.closest('.search').style.setProperty('--static',`url(${URL.createObjectURL(b)})`));
}
const calm=matchMedia('(prefers-reduced-motion:reduce)');
// C rides from left to right looking for a spot. At every place the scooter
// slows, a refusal is slapped onto the screen there, and it has to move on.
const moto=document.querySelector('.moto');
// Where each refusal sticks: across, down (shares of the screen) and its tilt.
const SPOTS={
 wide:[[.2,.27,-3],[.27,.76,2],[.43,.14,1.5],[.45,.87,-2],[.615,.3,2.5],[.64,.75,-2],[.76,.13,-2.5],[.82,.88,2]],
 tall:[[.36,.18,-2.5],[.4,.72,2],[.62,.272,2],[.6,.8,-2.5],[.36,.35,-1.5],[.42,.885,2],[.63,.085,2],[.6,.65,-2]]
};
function renderRefusals(pin,s){
 // Counted in screens. The copy before is still on its way up when the scooter
 // rides in under it; the first refusal waits until that copy has gone.
 const W=pin.clientWidth,H=pin.clientHeight,tall=W<H*.9;
 const first=.66,step=.26,spots=SPOTS[tall?'tall':'wide'];
 // It goes by in eight short runs, coming nearly to rest at each refusal.
 const n=pieces.length,at=s<first?1-(1-clamp(s/.58))**2:1+(s-first)/step;
 const leg=Math.floor(at),part=at-leg,e=at<1?at:leg+part*.25+.75*part*part*(3-2*part);
 const w=moto.offsetWidth,from=(tall?.3:.16)*W,to=W-from,mix=(a,b,u)=>a+(b-a)*clamp(u);
 const x=(e<1?mix(-w*.6,from,e):e<n?mix(from,to,(e-1)/(n-1)):mix(to,W+w*.62,(e-n)/1.3))-w/2;
 // Where the scooter slows, a refusal is slapped on. What follows the blow runs
 // in its own time (below), however fast the page is scrolled.
 pieces.forEach((q,i)=>{
   const {p}=q,[sx,sy,tilt]=spots[i%spots.length],bw=p.offsetWidth/2+16;
   const open=s>=first+i*step;
   if(open!==q.open){q.open=open;q.drawn=null;q.age=open&&!calm.matches?0:9;if(q.age===0)blow=1}
   p.style.left=Math.max(bw,Math.min(W-bw,sx*W))+'px';p.style.top=sy*100+'%';
   p.style.setProperty('--tilt',tilt+'deg');
 });
 ride={x,at};
 impact();
}
let ride={x:0,at:0},last=0,ticking=0,blow=0;
function impact(){
 cancelAnimationFrame(ticking);ticking=0;
 const t0=performance.now(),dt=Math.min(.05,(t0-last)/1000);last=t0;
 let busy=false;
 for(const q of pieces){
   if(q.drawn===q.open&&q.age>=1.9)continue;
   q.drawn=q.open;
   if(q.age<1.9){q.age+=dt;busy=true}
   // Abruptly there, a little too large, in bright red; then it settles.
   const hit=1-ramp(q.age,.03,.2),cool=ramp(q.age,.4,1.7);
   q.p.style.visibility=q.open?'visible':'hidden';
   q.p.style.setProperty('--s',(1+.26*hit).toFixed(3));
   q.p.style.setProperty('--rgb',[222,40,26].map((c,k)=>Math.round(c+([150,36,28][k]-c)*cool)).join(' '));
   q.p.classList.toggle('is-torn',q.open);
   q.p.classList.toggle('is-raw',q.open&&q.age<1.1);
 }
 // The scooter takes every one of them: thrown back, and each time it comes
 // away a little greyer and a little less steady.
 if(blow>0){blow=Math.max(0,blow-dt/.8);busy=true}
 const {x,at}=ride,hurt=pieces.filter(q=>q.open).length/pieces.length;
 // The blow: shoved back and up off its wheels in one heavy jolt, down again,
 // and one smaller bounce before it stands.
 const e=1-blow,big=moto.offsetWidth/430;
 const leap=(a,b)=>e>a&&e<b?Math.sin((e-a)/(b-a)*Math.PI):0;
 const hop=-(44*leap(0,.46)+13*leap(.46,.8))*big,back=-58*Math.sin(Math.PI*Math.pow(e,.55))*big;
 const rock=-11*leap(0,.5)+4*leap(.42,.84),squash=1-.06*leap(.4,.58);
 moto.style.transform=`translate3d(${(x+back).toFixed(1)}px,${(-Math.abs(Math.sin(at*Math.PI*3))*3+7*hurt+hop).toFixed(1)}px,0) rotate(${(rock+Math.sin(at*Math.PI*3)*(.5+.6*hurt)+1.6*hurt).toFixed(2)}deg) scaleY(${squash.toFixed(3)})`;
 const tired=Math.round(hurt*8);
 if(moto._tired!==tired){moto._tired=tired;moto.firstElementChild.style.filter=tired?`saturate(${(1-.5*hurt).toFixed(2)}) brightness(${(1-.3*hurt).toFixed(2)})`:''}
 if(busy)ticking=requestAnimationFrame(impact);
}
// The screen is switched off. Its light fails, comes back, fails again and is
// gone; for a moment there is only a dead black screen, and then, at once, the
// light page. Nothing moves or bends. It is set off by the scroll but runs in
// its own time; scrolled back, it runs backwards.
const tv={t:0,on:false,last:0,frame:0,day:null};
const TV_AT=2.8,TV_END=4.04,TV_LONG=2.32;
// How much light the screen gives, moving from one mark to the next: it sinks,
// recovers, sinks further, and from OFF on it dies away. Then the dark is held.
const POWER=[[0,1],[.12,.6],[.24,.93],[.42,.28],[.52,.62]],OFF=.52,DARK=.84,LIT=1.56;
// And how the light page is switched on: faintly, a falter, then up to full.
const WAKE=[[0,0],[.07,.3],[.17,.17],[.72,1]];
const dead=document.createElement('div');dead.className='tv-off';
const snow=document.createElement('div');snow.className='tv-noise';
refusals.parentElement.after(dead,snow);
refusals.parentElement.style.transition='none';
const mixed=(a,b,k)=>a+(b-a)*k;
const level=(marks,t)=>{
 let v=marks[0][1];
 for(let i=1;i<marks.length;i++)if(t>=marks[i-1][0])v=mixed(marks[i-1][1],marks[i][1],ramp(t,marks[i-1][0],marks[i][0]));
 return v;
};
function television(pin,track,s){
 if(tv.t===(tv.on?TV_LONG:0))tv.last=performance.now()-16; // at rest until now
 Object.assign(tv,{pin,track,s,on:s>=TV_AT});
 // Come upon from far off, or already past: no show.
 if(calm.matches||s<TV_AT-.6)tv.t=tv.on?TV_LONG:0;
 if(s>=TV_END)tv.t=TV_LONG;
 tune();
}
function tune(){
 cancelAnimationFrame(tv.frame);
 const now=performance.now(),dt=(now-tv.last)/1000;tv.last=now;
 tv.t=Math.max(0,Math.min(TV_LONG,tv.t+(tv.on?dt:-dt*1.8)));
 const {pin,track,s,t}=tv;
 let power=level(POWER,t);
 const lit=level(WAKE,t-LIT);
 if(t>=OFF)power=.62*Math.pow(1-clamp((t-OFF)/(DARK-OFF)),2.2);
 const day=t>=TV_LONG,stage=refusals.parentElement;
 dead.style.opacity=t>0&&!day?(1-power).toFixed(3):0;
 stage.style.opacity=s>-.3&&t<DARK+.05?1:0;
 // Interference creeps in as the signal goes, thickest where the light dips.
 // It is redrawn some twenty times a second.
 const frame=Math.floor(t*22),waking=t>LIT&&lit<1,noisy=t>0&&t<DARK||waking;
 snow.style.display=noisy?'block':'none';
 if(noisy){
   snow.style.opacity=(waking?.3*(1-lit):t<OFF?.08+.12*ramp(t,0,OFF)+.14*(1-power):.4*power).toFixed(3);
   snow.style.backgroundPosition=`${frame*83%256}px ${frame*47%128}px`;
 }
 pin.style.setProperty('--lit',day?0:lit.toFixed(3));
 // Clear while the copy before is still passing; then dark, until it is day.
 // From then on the page's own still grain takes over from this one, speck for
 // speck, so the next screen joins without an edge.
 pin.style.backgroundColor=track.style.backgroundColor=s<1?'transparent':color(UMBER,PAGE,+day);
 track.classList.toggle('is-day',day);track.nextElementSibling.classList.toggle('is-day',day);
 if(tv.day!==null&&tv.day!==day)requestAnimationFrame(()=>dispatchEvent(new Event('scroll')));
 tv.day=day;
 if(t!==(tv.on?TV_LONG:0))tv.frame=requestAnimationFrame(tune);
}
setSurfacePhoto(document.querySelector('.witness .c-portrait'),['images/fishw-2.webp','images/fishw-3.webp?v=2']);
const grains=makeTraces(document.querySelector('.c-grain'));
// The picture goes to the graphics card in a quiet moment, well before its turn.
(function warm(tries){
 const portrait=document.querySelector('.witness .c-portrait'),photo=surfaces.get(portrait);
 if(!grains||!tries)return;
 if(!photo?.ready){setTimeout(warm,400,tries-1);return}
 (window.requestIdleCallback||setTimeout)(()=>grains.warm({el:portrait,atlas:photo.atlas,size:photo.size,end:UMBER,off:[photo.source.x,photo.source.y],prog:.1,laid:.5,boil:0,opacity:0}));
})(50);
const chat=document.querySelector('.messages');
for(const [speaker,text] of placeReport.chat){const p=document.createElement('p');p.className=speaker+(chat.lastElementChild?.classList.contains(speaker)?'':' first');p.textContent=text;chat.append(p)}
// A bubble whose words have wrapped is as wide as its longest line, no wider.
function fitBubbles(){
 for(const p of chat.children)p.style.width='';
 for(const p of chat.children){
   const range=document.createRange();range.selectNodeContents(p);
   const lines=[...range.getClientRects()],style=getComputedStyle(p);
   if(new Set(lines.map(l=>Math.round(l.top))).size<2)continue;
   const words=Math.max(...lines.map(l=>l.right))-Math.min(...lines.map(l=>l.left));
   p.style.width=Math.ceil(words+parseFloat(style.paddingLeft)+parseFloat(style.paddingRight)+1)+'px';
 }
}
fitBubbles();addEventListener('resize',fitBubbles);document.fonts.ready.then(fitBubbles);
for(const [name,url] of Object.entries(placeReport.photos)){if(url && document.querySelector('.workplaces')){const img=new Image();img.src=url;img.alt=name+'의 일터';document.querySelector('.workplaces').append(img)}}
document.getElementById('pastry')?.addEventListener('load',render);
// E's two lines are left standing for a while, then lose their shape like ink
// in water, as the quotes of the first part do (makeMelt in script.js): the
// first lets go, the second a little after it. Half dissolved they stay behind
// the copy that passes over them, and go out with it. Scrolling says how far; the ink follows in its own time, so a quick scroll does not snatch it.
const hours=[...document.querySelectorAll('.pair-story .labor-quote p')].map((line,i)=>{
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('aria-hidden','true');svg.setAttribute('width','0');svg.setAttribute('height','0');svg.style.position='absolute';
  svg.innerHTML=`<filter id="ink-hours-${i}" x="-15%" y="-90%" width="130%" height="280%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".011 .019" numOctaves="2" seed="${5+i*4}" result="water"/>
    <feDisplacementMap in="SourceGraphic" in2="water" scale="0" xChannelSelector="R" yChannelSelector="G" result="moved"/>
    <feGaussianBlur in="moved" stdDeviation="0"/>
  </filter>`;
  document.body.append(svg);
  return{line,id:`ink-hours-${i}`,water:svg.querySelector('feTurbulence'),move:svg.querySelector('feDisplacementMap'),blur:svg.querySelector('feGaussianBlur'),late:[0,.12][i],goal:0,at:0};
});
let hoursFrame=0,hoursLast=0;
function sayHours(t){
  for(const h of hours)h.goal=.55*ramp(t-h.late,.85,1.4)+.45*ramp(t-h.late,1.78,2.22);
  if(!hoursFrame&&hours.some(h=>h.goal!==h.at)){hoursLast=performance.now();hoursFrame=requestAnimationFrame(meltHours)}
}
function meltHours(now){
  const dt=Math.max(0,Math.min(60,now-hoursLast));hoursLast=now;hoursFrame=0;
  let going=false;
  for(const h of hours){
    h.at+=(h.goal-h.at)*(calm.matches?1:1-Math.exp(-dt/420));
    if(Math.abs(h.goal-h.at)<.002)h.at=h.goal;else going=true;
    // Safari draws each state slowly, so there it is given fewer of them.
    if(/Apple/.test(navigator.vendor)&&h.at!==h.goal&&now-(h.drawn||0)<90)continue;
    h.drawn=now;
    const melt=calm.matches?0:ramp(h.at,0,.9),size=parseFloat(getComputedStyle(h.line).fontSize)||40;
    h.move.setAttribute('scale',(size*1.05*melt).toFixed(1));
    h.blur.setAttribute('stdDeviation',(size*.085*melt).toFixed(2));
    // While it is in the water, the water moves.
    if(melt>0&&h.at<1&&/Apple/.test(navigator.vendor)&&h.at===h.goal){/* at rest the water is still there */}
    else if(melt>0&&h.at<1){h.water.setAttribute('baseFrequency',`${(.011+.0011*Math.sin(now/1300)).toFixed(5)} ${(.019+.0016*Math.sin(now/1700+1)).toFixed(5)}`);if(!calm.matches)going=true}
    h.line.style.willChange=melt>.002?'transform':'';
    h.line.style.filter=melt>.002?`url(#${h.id})`:'';
    h.line.style.setProperty('--left',(1-.8*ramp(h.at,0,.55)-.2*ramp(h.at,.55,1)).toFixed(3));
  }
  const seen=hours[0].line.getBoundingClientRect();
  if(going&&(seen.bottom>-innerHeight&&seen.top<innerHeight*2||hours.some(h=>h.goal!==h.at)))hoursFrame=requestAnimationFrame(meltHours);
}
const reveals=document.querySelectorAll('.place-reveal');
function render(){
 for(const scene of reveals){
   const distance=-scene.getBoundingClientRect().top;
   scene.style.setProperty('--reveal',ramp(distance,-innerHeight*.15,innerHeight*.2));
   scene.style.setProperty('--reveal2',ramp(distance,innerHeight*.42,innerHeight*.72));
   // E's working hours: the page goes dark for the words, then comes back.
   if(scene.classList.contains('labor-quote')){
     const end=scene.offsetHeight-innerHeight,out=ramp(distance,end-innerHeight*.34,end-innerHeight*.02);
     const night=ramp(distance,-innerHeight*.02,innerHeight*.28)*(1-out);
     // Within E's own story it is dark already (pair.js).
     if(!scene.closest('.pair-story'))scene.style.backgroundColor=color(PAGE,UMBER,night);
     if(scene.closest('.pair-story'))sayHours(distance/innerHeight);
     else scene.firstElementChild.style.opacity=1-ramp(distance,end-innerHeight*.4,end-innerHeight*.16);
     scene.style.setProperty('--reveal',scene.closest('.pair-story')?ramp(distance,-innerHeight*.2,innerHeight*.02):ramp(distance,innerHeight*.16,innerHeight*.4));
     scene.style.setProperty('--reveal2',scene.closest('.pair-story')?ramp(distance,innerHeight*.2,innerHeight*.4):ramp(distance,innerHeight*.62,innerHeight*.88));
   }
 }
 for(const track of scenes){const r=track.getBoundingClientRect(),pin=track.firstElementChild;if(r.bottom<0||r.top>innerHeight){if(track.classList.contains('witness')){grains?.set(null)}
  // A quick scroll can jump clean over the change to light; settle it anyway.
  if(!track.classList.contains('search')||track.classList.contains('is-day')===r.bottom<0)continue}
 const t=clamp(-r.top/(track.offsetHeight-pin.offsetHeight));
 if(track.classList.contains('ads')){
 const main=pin.querySelector('.ad-main');
 // The headline comes first; package items fill in below it one by one,
 // each line followed by its tick. Items leave first, the headline last.
 main.style.opacity=ramp(t,.02,.1)*(1-ramp(t,.88,.98));
 const strips=pin.querySelectorAll('.ad-strip:not(.ad-main)');
 strips.forEach((strip,i)=>{
   const start=.14+i*.11;
   const opacity=ramp(t,start,start+.06)*(1-ramp(t,.78,.88));
   strip.style.opacity=opacity;
   strip.style.transform='translateX('+((1-ramp(t,start,start+.06))*-14)+'px)';
   strip.querySelector('.ad-check')?.style.setProperty('--tick',ramp(t,start+.05,start+.08));
   strip.inert=opacity===0;
 });
 }else if(track.classList.contains('witness')){
 // As in part one: the pastry is painted onto the page, trembles there, then
 // comes apart into grains that fill the screen. Counted in screens.
 const portrait=pin.querySelector('.c-portrait'),s=-r.top/innerHeight;
 const laid=ramp(s,-.12,.5),melt=ramp(s,.7,1.62)*.82+ramp(s,1.62,2.05)*.18;
 const photo=surfaces.get(portrait),night=UMBER;
 // The article's own ground as it arrives, then the warm paper of part one.
 const paper=PAGE.map((v,i)=>v+(PAPER[i]-v)*ramp(s,0,.4));
 // The track behind has the same colour, or its dark shows as a hairline
 // along the top whenever the page rests between two pixels.
 pin.style.backgroundColor=track.style.backgroundColor=color(paper,night,ramp(s,1.7,2.1));
 // The heading stays where it is until the dark has covered it.
 pin.querySelector('.c-head').style.opacity=1-ramp(s,1.3,1.6);
 if(grains){
   drawPortrait(0,portrait);
   portrait.style.opacity=0;
   portrait.style.transform='scale('+pastryZoom(portrait,.26*ramp(s,.7,2.3),pin.clientWidth,pin.clientHeight)+')';
   const pan=ramp(ramp(s,.7,1.67),0,.7);
   grains.set(photo?.ready&&laid>0&&s<2.4?{
     el:portrait,atlas:photo.atlas,size:photo.size,end:night,
     off:[photo.source.x+photo.bodyShift.x*pan,photo.source.y+photo.bodyShift.y*pan],
     prog:melt,laid,boil:BOIL_AMP*.3*(1-ramp(s,.5,.7)),
     opacity:ramp(laid,0,.12)*(1-ramp(s,2.15,2.4))
   }:null);
 }else{
   portrait.style.opacity=laid;
   drawPortrait(ramp(s,.7,1.4),portrait,UMBER.join());
   portrait.style.transform='scale('+pastryZoom(portrait,ramp(s,.7,2.2),pin.clientWidth,pin.clientHeight)+')';
 }
 pin.querySelector('.c-id').style.opacity=ramp(s,1.55,1.78)*(1-ramp(s,2.05,2.32));
 // The last message stays a moment; then the page moves on and the chat goes up
 // with it, the article following straight below.
 const said=clamp(s/8.5);
 // The page's paper grain has no place on the dark, and would show a line
 // where the next scene, which has none, comes up over this one.
 // On its way up it has none either: the grain of the page stays still over
 // the join, and is handed to this ground once it has come to rest.
 pin.style.backgroundImage=s>2.1||s<0?'none':'';
 const messages=[...chat.children];
 let height=0;
 const gap=parseFloat(getComputedStyle(chat).rowGap)||12;
 messages.forEach((p,i)=>{
   const start=.29+i*.035,shown=ramp(said,start,start+.03);
   p.style.opacity=shown;
   // The pointed corner, and C's picture, belong to the latest of a run: they
   // pass down to the next message as it comes up.
   p.style.setProperty('--tail',1);
   if(i>0&&!p.classList.contains('first'))messages[i-1].style.setProperty('--tail',1-shown);
   if(i>0)height+=(p.offsetHeight+gap+(parseFloat(getComputedStyle(p).marginTop)||0))*shown;
 });
 chat.style.transform='translateY('+(-Math.max(height*.48,height-pin.clientHeight*.34))+'px)';
 chat.parentElement.style.opacity=ramp(said,.277,.29);

 }
 else{
 const s=-r.top/innerHeight;
 renderRefusals(pin,s);
 television(pin,track,s);
 }
}}
addEventListener('scroll',render,{passive:true});addEventListener('resize',render);document.fonts.ready.then(render);render();
})();
