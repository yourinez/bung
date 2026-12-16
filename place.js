(()=>{
const scenes=[...document.querySelectorAll('.place-track')];
const clamp=v=>Math.max(0,Math.min(1,v));
function ramp(t,a,b){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const replies=['저희 가게 장사에 방해가 될 것 같아서요.','공간이 안 나와요.','앞이 너무 좁아요.','다른 곳 알아보세요.','손님들이 다니는 길이라서요.','아… 죄송합니다.','여기서는 어려울 것 같아요.','여기 앞은 허락해 드리기 힘들어요.'];
const refusals=document.querySelector('.refusals');
for(const line of replies){const p=document.createElement('p');p.textContent=line;refusals.append(p)}
// C rides from left to right looking for a spot. At every place the scooter
// slows, a refusal is slapped onto the screen there, and it has to move on.
const moto=document.querySelector('.moto');
// Where each refusal sticks: across, down (shares of the screen) and its tilt.
const SPOTS={
 wide:[[.2,.27,-3],[.27,.76,2],[.43,.14,1.5],[.45,.87,-2],[.58,.26,2.5],[.64,.75,-2],[.76,.13,-2.5],[.82,.88,2]],
 tall:[[.36,.17,-3],[.4,.72,2],[.62,.25,2],[.6,.8,-2.5],[.36,.33,-1.5],[.42,.885,2],[.63,.1,2.5],[.6,.65,-2]]
};
function renderRefusals(pin,s){
 // Counted in screens. The copy before is still on its way up when the scooter
 // rides in under it; the first refusal waits until that copy has gone.
 refusals.parentElement.style.opacity=(s>-.3?1:0)*(1-ramp(s,2.76,2.96));
 const lines=[...refusals.children],W=pin.clientWidth,H=pin.clientHeight,tall=W<H*.9;
 const first=.66,step=.26,spots=SPOTS[tall?'tall':'wide'];
 // It goes by in eight short runs, coming nearly to rest at each refusal.
 const n=lines.length,at=s<first?1-(1-clamp(s/.58))**2:1+(s-first)/step;
 const leg=Math.floor(at),part=at-leg,e=at<1?at:leg+part*.25+.75*part*part*(3-2*part);
 const w=moto.offsetWidth,from=(tall?.3:.16)*W,to=W-from,mix=(a,b,u)=>a+(b-a)*clamp(u);
 const x=(e<1?mix(-w*.6,from,e):e<n?mix(from,to,(e-1)/(n-1)):mix(to,W+w*.62,(e-n)/1.3))-w/2;
 // A refusal lands abruptly (short ramp, slight overshoot) in bright red,
 // then settles to a deeper one and stays where it was stuck.
 const shown=lines.map((p,i)=>ramp(s,first+i*step,first+i*step+.03));
 let jolt=0;
 lines.forEach((p,i)=>{
   const on=first+i*step,hit=shown[i]*(1-ramp(s,on+.03,on+.13)),cool=ramp(s,on+.08,on+.26);
   jolt=Math.max(jolt,hit);
   const [sx,sy,tilt]=spots[i%spots.length],bw=p.offsetWidth/2+14;
   p.style.setProperty('--rgb',[206,44,32].map((c,k)=>Math.round(c+([150,36,28][k]-c)*cool)).join(' '));
   p.style.opacity=shown[i];
   p.style.left=Math.max(bw,Math.min(W-bw,sx*W))+'px';p.style.top=sy*100+'%';
   p.style.setProperty('--tilt',tilt+'deg');
   p.style.setProperty('--s',1+.22*hit);
 });
 moto.style.transform=`translate3d(${x.toFixed(1)}px,${(-Math.abs(Math.sin(at*Math.PI*3))*3).toFixed(1)}px,0) rotate(${(-2.6*jolt+Math.sin(at*Math.PI*3)*.5).toFixed(2)}deg)`;
 // When a new refusal lands (scrolling forward), give it a short thud and a
 // brief signal glitch. Time-based, so it plays once rather than with scroll.
 const landed=shown.filter(v=>v>=1).length;
 if(landed>(refusals._landed||0)&&landed>0){
   const line=lines[landed-1];
   for(const [el,cls] of [[refusals,'is-thud'],[line,'is-glitch']]){
     el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
   }
 }
 refusals._landed=landed;
}
setSurfacePhoto(document.querySelector('.witness .c-portrait'),['images/fishw-2.png','images/fishw-3.png']);
const grains=makeTraces(document.querySelector('.c-grain'));
const chat=document.querySelector('.messages');
for(const [speaker,text] of placeReport.chat){const p=document.createElement('p');p.className=speaker;p.textContent=text;chat.append(p)}
for(const [name,url] of Object.entries(placeReport.photos)){if(url && document.querySelector('.workplaces')){const img=new Image();img.src=url;img.alt=name+'의 일터';document.querySelector('.workplaces').append(img)}}
document.getElementById('pastry')?.addEventListener('load',render);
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
     scene.style.backgroundColor=color(PAGE,UMBER,night);
     scene.firstElementChild.style.opacity=1-ramp(distance,end-innerHeight*.4,end-innerHeight*.16);
     scene.style.setProperty('--reveal',ramp(distance,innerHeight*.16,innerHeight*.4));
     scene.style.setProperty('--reveal2',ramp(distance,innerHeight*.62,innerHeight*.88));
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
 const laid=ramp(s,0,.42),melt=ramp(s,.7,1.62)*.82+ramp(s,1.62,2.05)*.18;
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
 // The last message stays a while; all are gone before the next lines rise.
 const gone=ramp(s,6.85,7.15),said=clamp(s/8.5);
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
   if(i>0)height+=(p.offsetHeight+gap+(parseFloat(getComputedStyle(p).marginTop)||0))*shown;
 });
 chat.style.transform='translateY('+(-Math.max(height*.48,height-pin.clientHeight*.22))+'px)';
 chat.parentElement.style.opacity=ramp(said,.277,.29)*(1-gone);

 }
 else{
 const s=-r.top/innerHeight,dawn=ramp(s,2.86,3.4);
 renderRefusals(pin,s);
 // Clear while the copy before it is still passing; then dark; then it lifts
 // to the light page.
 pin.style.backgroundColor=track.style.backgroundColor=s<1?'transparent':color(UMBER,PAGE,dawn);
 // Once it is light, the page's own still grain takes over from this one,
 // speck for speck, so the next screen joins without an edge.
 const day=dawn===1;
 pin.style.setProperty('--dawn',day?0:dawn);
 track.classList.toggle('is-day',day);track.nextElementSibling.classList.toggle('is-day',day);
 }
}}
addEventListener('scroll',render,{passive:true});addEventListener('resize',render);document.fonts.ready.then(render);render();
})();
