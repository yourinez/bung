(() => {
  const scene = document.querySelector('.story-opening');
  if (!scene) return;
  const stage = scene.querySelector('.bookend-stage');
  const backdrop = document.querySelector('.night-backdrop');
  const canvas = backdrop.querySelector('.winter-night');
  const grain = backdrop.querySelector('.winter-grain');
  const intro = document.querySelector('.intro');
  // The tall painting (sky of picture 1 over picture 2): its size, the band
  // of sky whose painted flakes fall, and where the stall stands in it.
  const PAINT_W = 1086, PAINT_H = 1859, SKY_H = 1185;
  const STALL = {x:535, y:1152, w:140};
  const gl = paintingRenderer(backdrop.querySelector('.nb-gl'));
  if (gl) backdrop.classList.add('has-gl');
  // Snow drifts down and to the left, along the diagonal of the clouds.
  const WIND = -.42;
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
    dpr = Math.min(1.5,devicePixelRatio || 1);
    w = innerWidth;
    h = innerHeight;
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
    const area = w*h;
    const layers = [
      // far: small, slow, crisp, faint
      {n:area/11000,r:[.7,1.5],v:[12,26],a:[.18,.42],img:sharp,sway:6},
      // middle distance
      {n:area/34000,r:[1.8,3.4],v:[30,58],a:[.35,.65],img:sharp,sway:14},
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
  const wheeled = e => {if (e.deltaY > 0 && holding()) {e.preventDefault();rush();}};
  let touchY = 0;
  addEventListener('touchstart',e => {touchY = e.touches[0].clientY;},{passive:true});
  const dragged = e => {
    if (holding() && e.touches[0].clientY < touchY) {e.preventDefault();rush();}
  };
  // A listener that may hold the page makes every scroll of it wait for the
  // script, so these are there only around the line itself.
  let guarded = false;
  function guard() {
    const t = travel(), on = !reduced.matches && typed < chars.length && t > TYPE_AT-1.5 && t < TYPE_AT+1.5;
    if (on === guarded) return;
    guarded = on;
    const set = on ? addEventListener : removeEventListener;
    set('wheel',wheeled,{passive:false});
    set('touchmove',dragged,{passive:false});
  }
  addEventListener('scroll',guard,{passive:true});guard();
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
    guard();
  }

  let snowed = true,last = 0,grainAt = 0,panAt = 0,flakeX = 0,flakeY = 0;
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
      turn.style.opacity = t < 2.1 ? 0 : 1-ramp(t,3.05,3.45);
      if (t >= TYPE_AT-.005 && typed < chars.length && !timer) typeOn(200);
      if (t < TYPE_AT-.1 && typed > 0) {clearTimeout(timer);timer = 0;rushing = false;setTyped(0);}
    }

    // The camera moves down the painting from the sky to the stall and
    // slowly closes in on it, centred, while the turn line leaves; it holds
    // there, then the picture smears as the first quotes come up from below.
    const vw = innerWidth, vh = stage.clientHeight || innerHeight;
    const target = animate ? clamp((t-2.7)/1.9) : 0;
    panAt += (target-panAt)*(Math.abs(target-panAt) > .25 ? 1 : Math.min(1,dt*6));
    const entering = intro ? 1-intro.getBoundingClientRect().top/vh : 0;
    const smear = animate ? ramp(entering,.1,.72) : 0;
    const out = window.nightOut || 0;
    backdrop.style.setProperty('--smear',smear);
    backdrop.style.setProperty('--paper',(window.nightPaper || 0).toFixed(3));
    backdrop.style.setProperty('--text-dim',(.42*(1-ramp(t,3.2,3.7))).toFixed(3));
    backdrop.style.visibility = out >= 1 ? 'hidden' : '';
    if (gl && out < 1) {
      // Start close enough that only sky is in frame, even on a tall phone.
      const cover = Math.max(vw/PAINT_W, vh/PAINT_H, vh/1000);
      // First the camera comes down until the stall appears, small, as in
      // the picture; only then does it close in, to a modest size.
      const close = Math.max(cover, Math.min(vw*.42, vh*.36)/STALL.w);
      const move = ramp(panAt,0,.55);
      const zoom = cover*Math.pow(close/cover, ramp(panAt,.5,1));
      const halfW = vw/2/zoom, halfH = vh/2/zoom;
      const cx = Math.min(PAINT_W-halfW, Math.max(halfW, PAINT_W/2+(STALL.x-PAINT_W/2)*move));
      const cy = Math.min(PAINT_H-halfH, Math.max(halfH, halfH+(STALL.y-halfH)*move));
      if (animate) {
        // Painted flakes fall at a steady on-screen pace, down and to the left.
        flakeY += 20*dt/zoom;
        flakeX += WIND*20*dt/zoom;
      }
      gl.draw({
        view:[cx-halfW, cy-halfH, 1/zoom], width:vw, height:vh,
        time:animate ? now/1000 : 0, scroll:animate ? scrollY/vh : 0,
        drift:[flakeX % PAINT_W, flakeY % SKY_H], smear, zoom, fade:window.nightPaint || 0, paper:window.nightPaper || 0
      });
    }
    if (animate) {
      const lift = ramp(t,2.75,3.45);
      turn.style.transform = `translateY(${-lift*38}vh)`;
    }
    const fade = Math.max(smear*.65, window.nightPaint || 0), snowing = fade < .99;
    if (snowing || snowed) {
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.clearRect(0,0,w,h);
    }
    snowed = snowing;

    if (snowing) for (const f of flakes) {
      if (animate) {
        f.y += f.v*dt;
        f.x += (WIND*f.v + Math.sin(now/1000*f.rate+f.phase)*f.sway)*dt;
        if (f.y-f.r*3 > h) {f.y = -f.r*3;f.x = Math.random()*(w+h*.45);}
        if (f.x < -40) f.x += w+80;
        if (f.x > w+40) f.x -= w+80;
      }
      const d = f.r*(f.img === soft ? 3.2 : 2.6);
      ctx.globalAlpha = f.a*(1-fade);
      ctx.drawImage(f.img,f.x-d/2,f.y-d/2,d,d);
    }
    ctx.globalAlpha = 1;

    if (animate && now-grainAt > 90) {
      grainAt = now;
      grain.style.backgroundPosition = `${Math.random()*180|0}px ${Math.random()*180|0}px`;
    }
    if (!visible()) running = false;
    if (running && animate) requestAnimationFrame(frame);
  }

  let running = false;
  function start() {
    if (running) return;
    running = true;
    requestAnimationFrame(t => {last = t;frame(t);});
  }
  const visible = () => (window.nightOut || 0) < 1;
  addEventListener('scroll',() => {if (visible()) start();},{passive:true});

  function paintingRenderer(canvas) {
    const g = canvas.getContext('webgl2',{alpha:false,antialias:false,premultipliedAlpha:false});
    if (!g) return null;
    const vs = `#version 300 es
      in vec2 a; void main(){gl_Position=vec4(a,0.,1.);}`;
    const fs = `#version 300 es
      precision highp float;
      uniform sampler2D uPaint, uFlakes, uSheet;
      uniform vec2 uSize, uRes, uDrift, uStall;
      uniform vec3 uView;
      uniform float uSky, uTime, uScroll, uSmear, uPx, uFade, uPaper, uFine;
      out vec4 outColor;
      float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){return .55*noise(p)+.3*noise(p*2.03+7.1)+.15*noise(p*4.1+3.7);}
      void main(){
        vec2 s = vec2(gl_FragCoord.x, uRes.y-gl_FragCoord.y);
        vec2 p = uView.xy + s*uView.z;
        // The sheet itself bends: a slow field of folds pushes the painting's
        // pixels around, and scrolling works the folds like paper in the hand.
        vec2 fold = vec2(fbm(p/230.+vec2(uScroll*.55,uTime*.015)), fbm(p/230.+vec2(4.3,9.1-uScroll*.5+uTime*.012)))-.5;
        p += fold*uPx*9.;
        // A faint heat shimmer right around the lit stall.
        vec2 d = (p-uStall)/vec2(170.,230.);
        float near = exp(-dot(d,d));
        p += near*(vec2(noise(p/14.+vec2(0.,uTime*.7)),noise(p/17.-vec2(uTime*.55,0.)))-.5)*1.6;
        vec2 uv = p/uSize;
        vec3 col = texture(uPaint, uv).rgb;
        // Behind the quotes the figures dissolve into watercolour: the colour
        // fields and the paper grain are taken apart. Only the colour is
        // spread and reshaped; the grain is laid back on top, still sharp.
        if (uSmear > 0.) {
          // Repainted a few times a second, each time slightly differently.
          float tick = floor(uTime*7.);
          vec2 b = vec2(hash(vec2(tick,1.7)),hash(vec2(tick,8.3)))*.09;
          vec3 c0 = textureLod(uPaint, uv, 5.5).rgb;
          float l0 = dot(c0, vec3(.299,.587,.114));
          float red = smoothstep(.04,.16,c0.r-max(c0.g,c0.b)*1.05);
          float gold = smoothstep(.03,.12,c0.g-c0.b)*smoothstep(.2,.42,l0);
          float dark = 1.-smoothstep(.08,.22,l0);
          // Each kind of paint bleeds by a different amount.
          float amp = mix(mix(58.,82.,dark),38.,gold)+red*16.;
          vec2 w1 = vec2(fbm(p/130.+b),fbm(p/130.+vec2(5.2,1.3)+b))-.5;
          vec2 w2 = vec2(fbm(p/38.+b*2.),fbm(p/38.+vec2(9.1,4.7)+b*2.))-.5;
          vec2 pw = p + (w1*amp + w2*amp*.45)*uSmear;
          float lod = mix(mix(5.,5.8,dark),4.1,gold)+red*.3;
          vec3 field = textureLod(uPaint, pw/uSize, lod*uSmear).rgb;
          // Pigment pools at the drying edge of each blot.
          vec3 wide = textureLod(uPaint, pw/uSize, (lod+1.6)*uSmear).rgb;
          float edge = smoothstep(.015,.09,length(field-wide));
          field *= 1.-.32*edge*mix(1.,.5,gold);
          // Uneven pigment density inside each blot.
          field *= .88+.24*fbm(p/26.+b*3.);
          // Paper grain: the fine detail of the original, kept sharp.
          // Only the finest, faint detail counts as grain, so the outlines of
          // the tent and posts do not come back with it.
          float hp = dot(col - textureLod(uPaint, uv, 1.).rgb, vec3(.299,.587,.114));
          vec3 painted = field + vec3(clamp(hp,-.04,.04))*1.4;
          col = mix(col, painted, uSmear)*(1.-.22*uSmear);
        }
        // The stall's own warm colours breathe: inside the tent and in the
        // gold it throws on the snow and road. Each spot drifts on its own,
        // slowly and unevenly; reflections follow the light above them.
        float lum = dot(col, vec3(.299,.587,.114));
        float warm = smoothstep(.04,.2,col.r-col.b)*smoothstep(.12,.45,lum);
        float gy = uStall.y+52.;
        float rx = exp(-pow((p.x-uStall.x)/150.,2.));
        float ry = smoothstep(uStall.y-130.,uStall.y-70.,p.y)*(1.-smoothstep(uStall.y+160.,uStall.y+560.,p.y));
        float m = warm*rx*ry;
        vec2 q = p.y > gy ? vec2(p.x, gy-6.-(p.y-gy)*.1) : p;
        float n = (noise(q/16.+vec2(uTime*.21,-uTime*.16))-.5)*1.3
                + (noise(q/42.+vec2(-uTime*.09,uTime*.12))-.5)*1.
                + (sin(uTime*.63)+sin(uTime*1.07+1.3)+sin(uTime*.29+2.1))*.07;
        float reflect = p.y > gy ? 1.25 : 1.;
        col *= 1.+.26*m*n*reflect;
        float g = dot(col, vec3(.299,.587,.114));
        col = mix(vec3(g), col, 1.+.2*m*n);
        // The flakes painted into the sky, lifted off and falling.
        vec2 fp = mod(p - uDrift, vec2(uSize.x, uSky));
        vec4 f = texture(uFlakes, fp/vec2(uSize.x, uSky));
        col = col*(1.-f.a) + f.rgb*(1.-uSmear*.8) + col*f.a*uSmear*.8;
        // As the quotes leave, the picture sinks into the page's dark tone;
        // the paper's own grain is kept so the surface stays the same.
        if (uFade > 0.) {
          // Grain is borrowed from the empty sky at the top of the sheet, so no
          // outline of the stall is carried into the dark.
          vec2 gp = vec2(mod(p.x, uSize.x), mod(p.y, 820.))/uSize;
          float hp2 = dot(texture(uPaint, gp).rgb - textureLod(uPaint, gp, 1.2).rgb, vec3(.299,.587,.114));
          vec3 ground = vec3(.148,.153,.142) + vec3(clamp(hp2,-.05,.05))*1.5;
          col = mix(col, ground, uFade);
        }
        col *= .8;
        // Into 1부: a light, fibrous paper seeps over the dark from many
        // points at once. Long fibres reach out ahead of the damp front, the
        // front itself is a little darker, and the sheet settles to the
        // page's own colour.
        if (uPaper > 0.) {
          vec2 q = s*(900./uRes.y);
          float big = fbm(q/240.);
          // Fibres: short, thin, curving strands at many angles, sparse.
          vec2 wq = q + 38.*vec2(fbm(q/110.), fbm(q/110.+5.3));
          float fib = 0.;
          for (int k = 0; k < 5; k++) {
            float a = float(k)*1.257+.3;
            vec2 r = mat2(cos(a),-sin(a),sin(a),cos(a))*wq;
            float n = noise(vec2(r.x/30., r.y/1.2)+float(k)*17.);
            fib = max(fib, smoothstep(.86,.985,n)*smoothstep(.45,.75,noise(r/60.+float(k)*3.1)));
          }
          float field = big*.88 + fib*.12 + fbm(q/9.)*.04;
          // Film grain, re-exposed about twelve times a second.
          float tick = floor(uTime*12.);
          float g = hash(floor(s/uFine) + vec2(tick*17.3, tick*5.1)) - .5;
          float thr = mix(1.25, -.45, uPaper);
          // A long, soft front, dithered by the grain like light on film,
          // rather than a clean line between dark and white.
          float cover = smoothstep(thr-.04, thr+.26, field + g*.16);
          float rim = smoothstep(thr-.12, thr+.02, field)*(1.-smoothstep(thr+.02, thr+.2, field));
          float settle = 1.-smoothstep(.82,1.,uPaper);
          // The sheet is the same tinted paper the page shows next, laid
          // out exactly as the page's own background (cover, centred).
          vec2 sz = uRes;
          float k = max(sz.x/1800., sz.y/1125.);
          vec2 suv = (s - (sz - vec2(1800.,1125.)*k)*.5)/(vec2(1800.,1125.)*k);
          // Lifted and less yellow, as style.css does to the same picture.
          vec3 sheet = min(texture(uSheet, suv).rgb*1.07, 1.);
          sheet = mix(vec3(dot(sheet, vec3(.213,.715,.072))), sheet, .6);
          sheet *= 1. - settle*.08*rim;
          // The night does not simply go: it drains to a blue-grey and ink
          // wash first, and what is left of it stays as dry marks of that
          // wash on the new paper, fading last.
          float washT = smoothstep(.0, .45, uPaper);
          vec3 wash = mix(vec3(.29,.33,.39), vec3(.11,.12,.15), fbm(q/80.+2.));
          wash *= .75 + .55*dot(col, vec3(.299,.587,.114));
          col = mix(col, wash, washT*.85);
          float dryEdge = smoothstep(.35,.65, noise(q/2.2 + tick*.37));
          col = mix(col, sheet, smoothstep(.7, 1., uPaper)*(.6 + .4*dryEdge));
          col = mix(col, sheet, cover);
          col = mix(col, sheet, smoothstep(.93, 1., uPaper));
          col += g*.1*settle*(1.-.6*cover);
        }
        outColor = vec4(col, 1.);
      }`;
    const compile = (type,src) => {const sh = g.createShader(type);g.shaderSource(sh,src);g.compileShader(sh);
      if (!g.getShaderParameter(sh,g.COMPILE_STATUS)) {console.warn(g.getShaderInfoLog(sh));return null;}return sh;};
    const v = compile(g.VERTEX_SHADER,vs), f = compile(g.FRAGMENT_SHADER,fs);
    if (!v || !f) return null;
    const prog = g.createProgram();
    g.attachShader(prog,v);g.attachShader(prog,f);g.linkProgram(prog);
    if (!g.getProgramParameter(prog,g.LINK_STATUS)) return null;
    g.useProgram(prog);
    const buf = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER,buf);
    g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
    const loc = g.getAttribLocation(prog,'a');
    g.enableVertexAttribArray(loc);
    g.vertexAttribPointer(loc,2,g.FLOAT,false,0,0);
    const at = {}, u = name => at[name] ??= g.getUniformLocation(prog,name);
    let ready = 0;
    function texture(unit,src,mips) {
      const tex = g.createTexture();
      const img = new Image();
      img.onload = () => {
        g.activeTexture(g.TEXTURE0+unit);
        g.bindTexture(g.TEXTURE_2D,tex);
        g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
        g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);
        if (mips) g.generateMipmap(g.TEXTURE_2D);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mips ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
        ready++;
      };
      img.src = src;
    }
    texture(0,'images/night-tall.jpg',true);
    texture(1,'images/night-flakes.png',false);
    texture(2,'images/paper-sheet.jpg',false);
    g.uniform1i(u('uPaint'),0);
    g.uniform1i(u('uFlakes'),1);
    g.uniform1i(u('uSheet'),2);
    g.uniform2f(u('uSize'),PAINT_W,PAINT_H);
    g.uniform1f(u('uSky'),SKY_H);
    g.uniform2f(u('uStall'),STALL.x,STALL.y);
    return {draw(o) {
      if (ready < 3) return;
      // The sheet that comes over the night is all soft shapes, and the dearest
      // part to draw: it is drawn a little coarser.
      const ratio = Math.min(o.paper > 0 || o.fade > .5 ? 1 : 1.5,devicePixelRatio || 1);
      const cw = Math.round(o.width*ratio), ch = Math.round(o.height*ratio);
      if (canvas.width !== cw || canvas.height !== ch) {canvas.width = cw;canvas.height = ch;}
      g.viewport(0,0,cw,ch);
      g.uniform2f(u('uRes'),cw,ch);
      g.uniform3f(u('uView'),o.view[0],o.view[1],o.view[2]/ratio);
      g.uniform1f(u('uPx'),o.view[2]);
      g.uniform1f(u('uFine'),1.6*ratio/1.5);
      g.uniform1f(u('uTime'),o.time);
      g.uniform1f(u('uScroll'),o.scroll);
      g.uniform2f(u('uDrift'),o.drift[0],o.drift[1]);
      g.uniform1f(u('uSmear'),o.smear);
      g.uniform1f(u('uFade'),o.fade || 0);
      g.uniform1f(u('uPaper'),o.paper || 0);
      g.drawArrays(g.TRIANGLES,0,3);
    }};
  }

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
  begin();
})();
