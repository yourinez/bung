const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const element = () => ({style:{setProperty(k,v){this[k]=v}}});
let position = 0;
const quotes = Array.from({length:4},()=>({...element(),contexts:[element(),element()],querySelectorAll(){return this.contexts}}));
const elements = {'.intro':{offsetHeight:15000,getBoundingClientRect:()=>({top:-position*14000})},'.stage':{offsetHeight:1000,append(){}},'.title-screen':element(),'.endnote':element(),'.reading-progress span':element()};
const context = vm.createContext({document:{querySelector:s=>elements[s],querySelectorAll:()=>quotes,createElement:()=>({...element(),remove(){}}),fonts:{ready:Promise.resolve()}},getComputedStyle:el=>({fontSize:el.style.fontSize==='var(--final-size)'?'76px':'42px'}),addEventListener(){},requestAnimationFrame:fn=>fn(),ResizeObserver:class{observe(){}}});
vm.runInContext(fs.readFileSync('script.js','utf8'),context);
function at(p){position=p;vm.runInContext('render()',context)}
function snapshot(){return JSON.stringify(quotes.map(q=>({style:q.style,contexts:q.contexts})))}
for(let i=0;i<4;i++){
 const start=.09+i*.175;
 at(start+.04);assert.equal(quotes[i].style.opacity,1);assert.equal(quotes[i].contexts[0].style.opacity,1);
 at(start+.1075);assert.ok(Math.abs(parseFloat(quotes[i].style['--fill'])-50)<1e-8);assert.ok(Math.abs(quotes[i].contexts[0].style.opacity-.5)<1e-8);
 at(start+.16);assert.equal(quotes[i].style['--fill'],'100%');assert.equal(quotes[i].contexts[0].style.opacity,0);
}
at(.82);quotes.forEach(q=>assert.equal(q.style.opacity,1));
const accumulated = snapshot();
for(const p of [.90,.925,.95,.975,1]){at(p);assert.equal(quotes[0].style.opacity,1);assert.equal(quotes[0].style['--fill'],'100%')}
assert.equal(quotes[0].style['--lead-size'],'76px');assert.equal(quotes[0].style['--lead-weight'],900);assert.equal(quotes[0].style['--question-opacity'],1);assert.equal(quotes[0].style.top,'50%');quotes.slice(1).forEach(q=>assert.equal(q.style.opacity,0));
at(.82);assert.equal(snapshot(),accumulated);at(0);assert.equal(elements['.title-screen'].style.opacity,1);
const html=fs.readFileSync('index.html','utf8');assert.equal((html.match(/이런 일/g)||[]).length,1);
console.log('PASS: simultaneous paint/fade, reading pauses, persistent single phrase, accumulation, growth, ending, reverse restoration');
