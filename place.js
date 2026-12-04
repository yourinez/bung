(()=>{
const scenes=[...document.querySelectorAll('.place-track')];
const clamp=v=>Math.max(0,Math.min(1,v));
function ramp(t,a,b){const u=clamp((t-a)/(b-a));return u*u*(3-2*u)}
const replies=['저희 가게 장사에 방해가 될 것 같아서요.','공간이 안 나와요.','앞이 너무 좁아요.','다른 곳 알아보세요.','손님들이 다니는 길이라서요.','아… 죄송합니다.','여기서는 어려울 것 같아요.','여기 앞은 허락해 드리기 힘들어요.'];
const refusals=document.querySelector('.refusals');
for(const line of replies){const p=document.createElement('p');p.textContent=line;refusals.append(p)}
function renderRefusals(pin,t){
 const fade=ramp(t,.91,1);
 const gray=Math.round(27+228*fade);
 pin.style.backgroundColor='rgb('+[gray,gray,gray].join(',')+')';
 refusals.style.opacity=1-fade;
 [...refusals.children].forEach((p,i)=>p.style.opacity=ramp(t,i*.107,i*.107+.085));

}
const chat=document.querySelector('.messages');
for(const [speaker,text] of placeReport.chat){const p=document.createElement('p');p.className=speaker;p.textContent=text;chat.append(p)}
if(placeReport.source){const a=document.createElement('a');a.href=placeReport.source;a.textContent='기사 출처';document.querySelector('#supplier-report').append(a)}
for(const [name,url] of Object.entries(placeReport.photos)){if(url){const img=new Image();img.src=url;img.alt=name+'의 일터';document.querySelector('.workplaces').append(img)}}
pastry.addEventListener('load',render);
const refusalIntro=document.querySelector('.refusal-intro');
const reveals=document.querySelectorAll('.place-reveal');
function render(){
 const introY=refusalIntro.getBoundingClientRect().top/innerHeight;
 refusalIntro.style.opacity=ramp(introY,.05,.28);
 for(const scene of reveals){
   const distance=-scene.getBoundingClientRect().top;
   scene.style.setProperty('--reveal',ramp(distance,0,innerHeight*.12));
 }
 for(const track of scenes){const r=track.getBoundingClientRect(),pin=track.firstElementChild;if(r.bottom<0||r.top>innerHeight)continue;
 const t=clamp(-r.top/(track.offsetHeight-pin.offsetHeight));
 if(track.classList.contains('ads')){
 const travel=-r.top/pin.clientHeight;
 const fade=ramp(travel,1.52,1.9);
 const intro=pin.querySelector('.ads-intro');
 intro.style.opacity=1-fade;
 pin.style.setProperty('--ads-top',intro.offsetTop+intro.offsetHeight+pin.querySelector('small').offsetHeight+18+'px');
 const last=track.querySelector('.supplier-notes article:last-child').getBoundingClientRect();
 pin.querySelectorAll('.ad-strip').forEach((el,i)=>{
   const central=i===6;
   el.style.opacity=ramp(travel,.12+i*.19,.30+i*.19)*(central?(1-.78*fade)*(1-ramp(-last.bottom/pin.clientHeight,0,.22)):1-fade);
   if(central)el.style.filter='saturate('+(1-fade)+')';
 });
 pin.querySelector('small').style.opacity=ramp(travel,.12,.30)*(1-fade);
 }else if(track.classList.contains('witness')){
 const portrait=pin.querySelector('canvas'),expand=ramp(t,.17,.28);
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
 chat.parentElement.style.opacity=ramp(t,.277,.29)*(1-ramp(t,.756,.783));
 pin.querySelectorAll('.discovery').forEach((el,i)=>{
   const start=.784+i*.056;el.style.opacity=ramp(t,start,start+.018)*(1-ramp(t,.893,.918));
 });
 pin.querySelector('h4').style.opacity=ramp(t,.913,.97);
 }
 else if(track.classList.contains('place-profile')){
   drawPortrait(ramp(t,.05,.63),pin.querySelector('canvas'));
   pin.querySelector('.c-id').style.opacity=ramp(t,.63,.81);
 }else renderRefusals(pin,t);
}}
addEventListener('scroll',render,{passive:true});addEventListener('resize',render);document.fonts.ready.then(render);render();
})();
