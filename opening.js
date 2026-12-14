(() => {
  const scene = document.querySelector('.story-opening');
  if (!scene) return;
  const stage = scene.querySelector('.bookend-stage');
  const canvas = scene.querySelector('.winter-night');
  const grain = scene.querySelector('.winter-grain');
  const hero = scene.querySelector('.opening-hero');
  const copy = scene.querySelector('.opening-copy');
  const lines = [...copy.querySelectorAll('p')];
  const turn = scene.querySelector('.opening-turn');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = v => Math.max(0,Math.min(1,v));
  const ramp = (v,a,b) => {const t = clamp((v-a)/(b-a));return t*t*(3-2*t);};
  const mix = (a,b,t) => a.map((v,i)=>Math.round(v+(b[i]-v)*t));

  // Split the turn into syllables so the line keeps its final layout while typing.
  const text = turn.textContent;
  turn.setAttribute('aria-label',text);
  turn.textContent = '';
  const chars = [...text].map(ch => {
    const span = document.createElement('span');
    span.className = 'ch';
    span.setAttribute('aria-hidden','true');
    span.textContent = ch;
    turn.append(span);
    return span;
  });

  // Grain: one fixed noise tile, nudged a few times a second like film.
  const tile = document.createElement('canvas');
  tile.width = tile.height = 180;
  const tctx = tile.getContext('2d');
  const noise = tctx.createImageData(180,180);
  for (let i = 0;i < noise.data.length;i += 4) {
    const v = Math.random()*255;
    noise.data[i] = noise.data[i+1] = noise.data[i+2] = v;
    noise.data[i+3] = 255;
  }
  tctx.putImageData(noise,0,0);
  grain.style.backgroundImage = `url(${tile.toDataURL()})`;

  // Soft sprites stand in for flakes at different focus distances.
  function sprite(core) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(32,32,0,32,32,32);
    r.addColorStop(0,'rgba(255,255,255,1)');
    r.addColorStop(core,'rgba(255,255,255,.85)');
    r.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0,0,64,64);
    return c;
  }
  const sharp = sprite(.45);
  const soft = sprite(.05);

  let w = 0,h = 0,dpr = 1,flakes = [];
  const rand = (a,b) => a+Math.random()*(b-a);

  function layout() {
    dpr = Math.min(2,devicePixelRatio || 1);
    w = stage.clientWidth;
    h = stage.clientHeight;
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
    const area = w*h;
    const layers = [
      // far: small, slow, crisp, faint
      {n:area/7000,r:[.7,1.5],v:[12,26],a:[.22,.5],img:sharp,sway:6},
      // middle distance
      {n:area/26000,r:[1.8,3.4],v:[30,58],a:[.4,.75],img:sharp,sway:14},
      // close to the lens: large, quick, out of focus
      {n:Math.max(5,area/140000),r:[9,24],v:[75,130],a:[.08,.2],img:soft,sway:26}
    ];
    flakes = layers.flatMap(L => Array.from({length:Math.round(L.n)},() => ({
      x:Math.random()*w,
      y:Math.random()*h,
      r:rand(...L.r),
      v:rand(...L.v),
      a:rand(...L.a),
      img:L.img,
      sway:L.sway*rand(.5,1),
      phase:Math.random()*Math.PI*2,
      rate:rand(.2,.5)
    })));
  }

  function travel() {
    return -scene.getBoundingClientRect().top/Math.max(1,stage.clientHeight);
  }

  let typed = -1,timer = 0,rushing = false;
  const TYPE_AT = 2.2;
  // The line types itself on arrival. Scrolling on before it is finished
  // doesn't skip it: the rest is written out quickly, then the page moves on.
  function typeOn(delay) {
    clearTimeout(timer);
    const next = () => {
      setTyped(typed+1);
      timer = typed < chars.length ? setTimeout(next,rushing ? 55 : 140+Math.random()*55) : 0;
    };
    timer = setTimeout(next,delay);
  }
  function rush() {
    if (rushing) return;
    rushing = true;
    typeOn(0);
  }
  const holdTop = () => scene.offsetTop+TYPE_AT*stage.clientHeight;
  function holding() {
    const t = travel();
    // Only while the line itself is on screen (not after a reload further down).
    return !reduced.matches && t >= TYPE_AT-.005 && t < TYPE_AT+.6 && typed < chars.length;
  }
  addEventListener('wheel',e => {if (e.deltaY > 0 && holding()) {e.preventDefault();rush();}},{passive:false});
  let touchY = 0;
  addEventListener('touchstart',e => {touchY = e.touches[0].clientY;},{passive:true});
  addEventListener('touchmove',e => {
    if (holding() && e.touches[0].clientY < touchY) {e.preventDefault();rush();}
  },{passive:false});
  addEventListener('keydown',e => {
    if (holding() && ['ArrowDown','PageDown',' ','End'].includes(e.key)) {e.preventDefault();rush();}
  });
  addEventListener('scroll',() => {
    if (holding() && scrollY > holdTop()+2) {scrollTo({top:holdTop(),behavior:'instant'});rush();}
  },{passive:true});
  function setTyped(n) {
    if (n === typed) return;
    typed = n;
    chars.forEach((c,i) => {
      c.classList.toggle('is-in',i < n);
      c.classList.toggle('is-caret',i === n-1 && n < chars.length);
    });
  }

  let last = 0,grainAt = 0;
  function frame(now) {
    const dt = Math.min(.05,(now-last)/1000 || 0);
    last = now;
    const t = travel();
    const animate = !reduced.matches;

    if (animate) {
      hero.style.opacity = 1-ramp(t,.55,.8);
      copy.style.opacity = 1-ramp(t,1.95,2.15);
      lines.forEach((p,i) => {
        const o = ramp(t,.8+i*.45,1.02+i*.45);
        p.style.opacity = o;
      });
      // Typed by scroll: the whole line is written while the frame is pinned,
      // holds, and then leaves with the page instead of fading out.
      turn.style.opacity = t < 2.1 ? 0 : 1;
      if (t >= TYPE_AT-.005 && typed < chars.length && !timer) typeOn(200);
      if (t < TYPE_AT-.1 && typed > 0) {clearTimeout(timer);timer = 0;rushing = false;setTyped(0);}
    }

    // The warm street glow fades as the sentence about the vendors arrives.
    const warm = animate ? 1-ramp(t,1.55,2.5) : 1;
    const base = mix([15,18,26],[25,26,24],1-warm);
    // Snow and lens edges ease off so the frame hands over cleanly to 1부.
    const fade = animate ? ramp(t,2.95,3.3) : 0;
    stage.style.setProperty('--vig',1-fade);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle = `rgb(${base})`;
    ctx.fillRect(0,0,w,h);

    ctx.globalCompositeOperation = 'lighter';
    // A low wash of street glow near the bottom of the frame.
    const wash = ctx.createLinearGradient(0,h,0,h*.45);
    wash.addColorStop(0,`rgba(255,150,70,${.10*warm})`);
    wash.addColorStop(1,'rgba(255,150,70,0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation = 'source-over';

    for (const f of flakes) {
      if (animate) {
        f.y += f.v*dt;
        f.x += Math.sin(now/1000*f.rate+f.phase)*f.sway*dt;
        if (f.y-f.r*3 > h) {f.y = -f.r*3;f.x = Math.random()*w;}
        if (f.x < -40) f.x += w+80;
        if (f.x > w+40) f.x -= w+80;
      }
      const d = f.r*(f.img === soft ? 3.2 : 2.6);
      ctx.globalAlpha = f.a*(.78+.22*warm)*(1-fade);
      ctx.drawImage(f.img,f.x-d/2,f.y-d/2,d,d);
    }
    ctx.globalAlpha = 1;

    if (animate && now-grainAt > 90) {
      grainAt = now;
      grain.style.backgroundPosition = `${Math.random()*180|0}px ${Math.random()*180|0}px`;
    }
    if (running && animate) requestAnimationFrame(frame);
  }

  let running = false;
  function start() {
    if (running) return;
    running = true;
    requestAnimationFrame(t => {last = t;frame(t);});
  }
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) start();
    else running = false;
  }).observe(scene);

  function begin() {
    layout();
    if (reduced.matches) {
      setTyped(chars.length);
      frame(performance.now());
      return;
    }
    start();
  }
  window.addEventListener('resize',() => {layout();if (reduced.matches) frame(performance.now());});
  window.addEventListener('scroll',() => {if (reduced.matches) return;if (!running && scene.getBoundingClientRect().bottom > 0) start();},{passive:true});
  begin();
})();
