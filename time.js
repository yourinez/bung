(() => {
  // A 24-hour dial: 00 at the top, clockwise. The gold arc runs from 09:00
  // (opening preparation) to 24:00 (home) as the reader scrolls.
  const scene = document.querySelector('.day-clock');
  const stage = scene.firstElementChild;
  const heading = scene.querySelector('.day-heading');
  const ring = scene.querySelector('.day-ring');
  const arc = ring.querySelector('.ring-arc');
  const head = ring.querySelector('.ring-head');
  const time = ring.querySelector('.ring-time');
  const task = ring.querySelector('.ring-task');
  const summary = scene.querySelector('.time-reading');
  const clamp = v => Math.max(0,Math.min(1,v));
  const ramp = (v,a,b) => {const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
  const C = 200, R = 150;
  const point = (hour,r=R) => {
    const a = hour/24*Math.PI*2 - Math.PI/2;
    return [C+Math.cos(a)*r, C+Math.sin(a)*r];
  };
  // Hour labels outside the ring; the schedule's hours are marked in gold.
  const ticks = ring.querySelector('.ring-ticks');
  const ns = 'http://www.w3.org/2000/svg';
  for (const hour of [0,3,6,9,12,15,18,21,23]) {
    const mark = hour===9||hour===23||hour===0;
    if (hour===23) continue;
    const [x1,y1] = point(hour,R+12), [x2,y2] = point(hour,R+18);
    const line = document.createElementNS(ns,'line');
    line.setAttribute('x1',x1);line.setAttribute('y1',y1);line.setAttribute('x2',x2);line.setAttribute('y2',y2);
    ticks.append(line);
    const [tx,ty] = point(hour,R+34);
    const text = document.createElementNS(ns,'text');
    text.setAttribute('x',tx);text.setAttribute('y',ty);
    text.textContent = String(hour).padStart(2,'0');
    if (mark) text.setAttribute('class','mark');
    ticks.append(text);
  }
  const steps = [
    [9,'09:00','영업 준비 및 청소'],
    [12,'오후','붕어빵 판매'],
    [23,'23:00','판매 종료 및 정리'],
    [24,'24:00','귀가']
  ];
  // Scroll position → hour, holding at each step so its label can be read.
  const keys = [[0,9],[.12,9],[.32,12],[.44,12],[.78,23],[.88,23],[1,24]];
  function hourAt(u) {
    for (let i=1;i<keys.length;i++) {
      const [u0,h0]=keys[i-1],[u1,h1]=keys[i];
      if (u<=u1) return h0+(h1-h0)*(u1===u0?1:(u-u0)/(u1-u0));
    }
    return 24;
  }
  function arcPath(to) {
    const [x0,y0] = point(9), [x1,y1] = point(to);
    const large = (to-9)/24 > .5 ? 1 : 0;
    return `M${x0} ${y0} A${R} ${R} 0 ${large} 1 ${x1} ${y1}`;
  }
  function render() {
    const viewport = stage.clientHeight;
    const elapsed = -scene.getBoundingClientRect().top / viewport;
    heading.style.opacity = ramp(elapsed,-.45,-.1)*(1-ramp(elapsed,2.0,2.2));
    heading.style.transform = `translateY(${(1-ramp(elapsed,-.45,-.05))*16}px)`;
    const ringIn = ramp(elapsed,.05,.3), ringOut = ramp(elapsed,1.95,2.2);
    ring.style.opacity = ringIn*(1-ringOut);
    // Sweep from 09:00 to 24:00, pausing briefly as each step arrives.
    const u = clamp((elapsed-.3)/1.6);
    const hour = hourAt(u);
    const sweep = (hour-9)/15;
    arc.setAttribute('d', sweep>0.001 ? arcPath(hour) : '');
    const [hx,hy] = point(hour);
    head.setAttribute('cx',hx);head.setAttribute('cy',hy);
    let step = steps[0];
    for (const s of steps) if (hour >= s[0]-.01) step = s;
    if (time.textContent !== step[1]) {time.textContent = step[1];task.textContent = step[2];}
    summary.style.opacity = ramp(elapsed,2.2,2.45);
  }
  window.addEventListener('scroll',render,{passive:true});
  window.addEventListener('resize',render);
  document.fonts.ready.then(render);
  render();
})();
