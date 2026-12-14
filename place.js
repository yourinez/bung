(()=>{
const scenes=[...document.querySelectorAll('.place-track')];
const clamp=v=>Math.max(0,Math.min(1,v));
function ramp(t,a,b){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const replies=['저희 가게 장사에 방해가 될 것 같아서요.','공간이 안 나와요.','앞이 너무 좁아요.','다른 곳 알아보세요.','손님들이 다니는 길이라서요.','아… 죄송합니다.','여기서는 어려울 것 같아요.','여기 앞은 허락해 드리기 힘들어요.'];
const refusals=document.querySelector('.refusals');
for(const line of replies){const p=document.createElement('p');p.textContent='‘'+line+'’';refusals.append(p)}
// Each new refusal arrives at the centre, clear and large; the earlier ones
// are pushed upward, smaller and dimmer, until they build into a wall.
function renderRefusals(pin,t){
 const transition=pin.querySelector('.refusal-transition');
 transition.style.opacity=ramp(t,0,.07)*(1-ramp(t,.17,.24));
 const rp=clamp((t-.24)/.70);
 refusals.parentElement.style.opacity=(rp>0?1:0)*(1-ramp(t,.95,1));
 const lines=[...refusals.children], gap=Math.min(innerHeight*.066,56), step=.115;
 // A refusal lands abruptly (short ramp, slight overshoot) in red, then
 // cools to white and is pushed up as the next one lands.
 const shown=lines.map((p,i)=>ramp(rp,i*step,i*step+.012));
 lines.forEach((p,i)=>{
   const age=shown.slice(i+1).reduce((a,b)=>a+b,0);
   const hit=shown[i]*(1-ramp(rp,i*step+.012,i*step+.05));
   const heat=1-ramp(rp,i*step+.03,i*step+.1);
   const rgb=[214,58,44].map((c,k)=>Math.round(c+([246,244,237][k]-c)*(1-heat)));
   p.style.setProperty('--rgb',rgb.join(' '));
   p.style.opacity=shown[i]*Math.max(.16,1-age*.2);
   p.style.setProperty('--y',(-age*gap)+'px');
   p.style.setProperty('--s',Math.max(.62,1-age*.07)*(1+.16*hit));
 });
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
 }
 for(const track of scenes){const r=track.getBoundingClientRect(),pin=track.firstElementChild;if(r.bottom<0||r.top>innerHeight)continue;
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
 const portrait=pin.querySelector('canvas'),expand=ramp(t,.17,.28);
 pin.style.backgroundColor=color([255,255,255],[27,28,26],expand);
 drawPortrait(ramp(t,.01,.11),portrait);
 portrait.style.transform='scale('+pastryZoom(portrait,ramp(t,.01,.27),pin.clientWidth,pin.clientHeight)+')';
 pin.querySelector('.c-id').style.opacity=ramp(t,.08,.12)*(1-ramp(t,.235,.27));
 const messages=[...chat.children];
 let height=0;
 const gap=parseFloat(getComputedStyle(chat).rowGap)||12;
 messages.forEach((p,i)=>{
   const start=.29+i*.035,shown=ramp(t,start,start+.03);
   p.style.opacity=shown;
   if(i>0)height+=(p.offsetHeight+gap+(parseFloat(getComputedStyle(p).marginTop)||0))*shown;
 });
 chat.style.transform='translateY('+(-Math.max(height*.48,height-pin.clientHeight*.22))+'px)';
 chat.parentElement.style.opacity=ramp(t,.277,.29)*(1-ramp(t,.79,.93));

 }
 else renderRefusals(pin,t);
}}
addEventListener('scroll',render,{passive:true});addEventListener('resize',render);document.fonts.ready.then(render);render();
})();
