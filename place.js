(()=>{
const scenes=[...document.querySelectorAll('.place-track')];
const clamp=v=>Math.max(0,Math.min(1,v));
function ramp(t,a,b){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const replies=['저희 가게 장사에 방해가 될 것 같아서요.','공간이 안 나와요.','앞이 너무 좁아요.','다른 곳 알아보세요.','손님들이 다니는 길이라서요.','아… 죄송합니다.','여기서는 어려울 것 같아요.','여기 앞은 허락해 드리기 힘들어요.'];
const refusals=document.querySelector('.refusals');
for(const line of replies){const p=document.createElement('p');p.textContent='‘'+line+'’';refusals.append(p)}
function renderRefusals(pin,t){
 const transition=pin.querySelector('.refusal-transition');
 transition.style.opacity=ramp(t,0,.045)*(1-ramp(t,.24,.31));
 const repliesProgress=clamp((t-.31)/.69);
 const fade=ramp(repliesProgress,.91,1);
 refusals.parentElement.style.opacity=ramp(repliesProgress,0,.035)*(1-fade);
 [...refusals.children].forEach((p,i)=>p.style.opacity=ramp(repliesProgress,i*.107,i*.107+.085));

}
const chat=document.querySelector('.messages');
for(const [speaker,text] of placeReport.chat){const p=document.createElement('p');p.className=speaker;p.textContent=text;chat.append(p)}
for(const [name,url] of Object.entries(placeReport.photos)){if(url && document.querySelector('.workplaces')){const img=new Image();img.src=url;img.alt=name+'의 일터';document.querySelector('.workplaces').append(img)}}
pastry.addEventListener('load',render);
const reveals=document.querySelectorAll('.place-reveal');
function render(){
 for(const scene of reveals){
   const distance=-scene.getBoundingClientRect().top;
   scene.style.setProperty('--reveal',ramp(distance,0,innerHeight*.12));
 }
 for(const track of scenes){const r=track.getBoundingClientRect(),pin=track.firstElementChild;if(r.bottom<0||r.top>innerHeight)continue;
 const t=clamp(-r.top/(track.offsetHeight-pin.offsetHeight));
 if(track.classList.contains('ads')){
 const main=pin.querySelector('.ad-main');
 main.style.opacity=ramp(t,.57,.66)*(1-ramp(t,.87,.98));
 const strips=pin.querySelectorAll('.ad-strip:not(.ad-main)');
 strips.forEach((strip,i)=>{
   const start=.02+i*.105;
   const opacity=ramp(t,start,start+.09)*(1-ramp(t,.73,.85));
   strip.style.opacity=opacity;
   strip.inert=opacity===0;
 });
 }else if(track.classList.contains('witness')){
 const portrait=pin.querySelector('canvas'),expand=ramp(t,.17,.28);
 pin.style.backgroundColor=color([255,255,255],[27,28,26],expand);
 drawPortrait(ramp(t,.01,.11),portrait);
 const factor=Math.max(pin.clientWidth/(portrait.clientWidth*.94),pin.clientHeight/(portrait.clientHeight*.72));
 portrait.style.transform='scale('+(1+expand*(factor*1.04-1))+')';
 pin.querySelector('.c-id').style.opacity=ramp(t,.11,.14)*(1-ramp(t,.18,.22));
 const messages=[...chat.children];
 let height=0;
 messages.forEach((p,i)=>{
   const start=.29+i*.035,shown=ramp(t,start,start+.019);
   p.style.opacity=shown;
   if(i>0)height+=(p.offsetHeight+12)*shown;
 });
 chat.style.transform='translateY('+(-Math.max(height*.48,height-pin.clientHeight*.22))+'px)';
 chat.parentElement.style.opacity=ramp(t,.277,.29)*(1-ramp(t,.79,.93));

 }
 else renderRefusals(pin,t);
}}
addEventListener('scroll',render,{passive:true});addEventListener('resize',render);document.fonts.ready.then(render);render();
})();
