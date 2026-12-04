const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');

const el = () => ({setAttribute() {},
  style: {setProperty(key, value) { this[key] = value; }},
});
let position = 0;
const intro = {...el(), offsetHeight: 15000, getBoundingClientRect: () => ({top: -position * 14000})};
const stage = {...el(), offsetHeight: 1000, clientHeight: 1000, clientWidth: 1440};
const leadWord = el();
const quotes = Array.from({length: 4}, () => ({
  ...el(),
  context: [el(), el()],
  querySelector: () => leadWord,
  querySelectorAll() { return this.context; },
}));
const suffix = {...el(), offsetWidth: 200};
const prefix = el();
const word = el();
const question = {...el(), querySelector: selector => ({
  '.question-suffix': suffix, '.question-prefix': prefix, '.question-word': word,
})[selector]};
const profile = el();
const canvas = {...el(),getContext: () => ({})};
const field = el();
const part = el();
const fish = Array.from({length: 7}, (_, i) => ({
  ...el(), classList: {contains: () => i === 4},
}));
const reading = () => ({...el(),children:[el(),el(),el()]});
const elements = {'.after-crisis':el(),'.age':el(),'.tenure':reading(),'.bridge':reading(),'.story-curtain':el(),'.profile-b':el(),'.fish-b-portrait':canvas,'.job-pixels':el(),'.crisis':el(),'.career-start':el(),'.interview blockquote':el(),'.interview-copy':el(),'.intro': intro, '.stage': stage, '.question': question, '.profile': profile, '.fish-e': canvas, '.fish-field': field, '.part': part};
const context = vm.createContext({
  Image: class {naturalWidth = 0;},
  document: {
    documentElement: {classList: {add() {}}},
    querySelector: selector => elements[selector],
    querySelectorAll: selector => selector === '.quote' ? quotes : selector === '.jobs span' ? [] : fish,
    fonts: {ready: {then() {}}},
  },
  getComputedStyle: () => ({getPropertyValue: key => key === '--x' ? '38%' : '78%'}),
  addEventListener() {},
  matchMedia: () => ({matches: false, addEventListener() {}}),
  ResizeObserver: class {observe() {}},
});
vm.runInContext(fs.readFileSync('script.js', 'utf8'), context);

function at(progress) {
  position = progress;
  vm.runInContext('render()', context);
}

at(0);
assert.equal(quotes[0].style.opacity, 1);
assert.equal(stage.style.backgroundColor, 'rgb(25 26 24)');
assert.equal(question.style.visibility, 'hidden');
at(.074);
assert.ok(Math.abs(quotes[0].style['--underline'] - .5) < 1e-8);
assert.ok(Math.abs(quotes[0].context[0].style.opacity - .5) < 1e-8);
const underlineFrame = JSON.stringify([stage.style, quotes[0].style, leadWord.style]);
at(.483);
quotes.forEach(quote => assert.equal(quote.style.opacity, 1));
at(.545);
assert.equal(quotes[0].style.opacity, 1);
quotes.slice(1).forEach(quote => assert.equal(quote.style.opacity, 0));
at(.74);
assert.equal(stage.style.backgroundColor, 'rgb(249 247 240)');
assert.equal(quotes[0].style.opacity, 0);
assert.equal(question.style.opacity, 1);
assert.equal(suffix.style.opacity, 1);
assert.equal(fish[4].style.opacity, 0);
at(.83);
assert.ok(fish.every(item => item.style.opacity > 0));
at(1);
assert.match(field.style.transform, /translate\(12%, -26%\)/);
assert.equal(profile.style.opacity, 1);
at(.074);
assert.equal(JSON.stringify([stage.style, quotes[0].style, leadWord.style]), underlineFrame);
console.log('PASS: dark opening, underline and fade, phrase exchange, question, pattern, profile, reverse');
