// Between the two parts: the dark lifts into one flat yellow, the view draws
// back and the yellow turns out to be the South. Printed pastries appear on
// it, the land goes, and they settle on the map in a phone, where they drop
// away until one is left. It is all seen by poor light: worn ink, a greasy stain
// in the paper, the dark close round it, and closer as they go. Nothing here is a real count or place of stalls.
(() => {
  const scene = document.querySelector('.map-scene');
  if (!scene) return;
  const stage = scene.firstElementChild;
  const canvas = scene.querySelector('canvas');
  const pen = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = v => Math.max(0,Math.min(1,v));
  const mix = (a,b,t) => a+(b-a)*t;
  const ramp = (v,a,b) => {const t = clamp((v-a)/(b-a));return t*t*(3-2*t);};
  const seeded = seed => () => (seed = seed*16807%2147483647)/2147483647;
  const sheet = (w,h) => {const c = document.createElement('canvas');c.width = Math.ceil(w);c.height = Math.ceil(h);return c;};
  const picture = src => {const i = new Image();i.onload = () => {phone = null;queue();};i.src = src;return i;};
  let phone = null;
  const INK = [[0,[9,7,6]],[.22,[30,20,12]],[.5,[98,62,24]],[.76,[176,118,40]],[1,[226,157,56]]];
  const YELLOW = 'rgb(222 158 72)';

  // Traced by eye from the reference painting, in its own units.
  const COAST = [[566,12],[588,-12],[612,-14],[624,4],[642,24],[658,46],[662,68],[677,87],[692,106],[713,126],[729,152],[743,181],[763,209],[783,239],[797,273],[801,311],[826,337],[806,368],[806,411],[800,456],[793,496],[799,516],[812,512],[822,498],[838,503],[838,525],[824,559],[814,599],[806,637],[792,669],[772,707],[748,742],[722,755],[700,763],[684,788],[651,806],[626,800],[608,788],[586,793],[562,808],[531,806],[511,813],[497,838],[486,861],[470,866],[450,853],[430,858],[408,862],[380,872],[345,882],[315,892],[296,884],[290,863],[272,862],[262,880],[240,900],[220,906],[208,888],[206,866],[186,864],[168,880],[140,900],[118,898],[96,880],[112,870],[130,861],[136,842],[150,824],[164,806],[152,790],[130,776],[128,756],[146,742],[166,736],[170,720],[196,709],[212,700],[200,690],[178,678],[176,660],[196,648],[212,628],[230,600],[218,580],[222,550],[210,520],[200,490],[192,464],[178,468],[160,456],[168,440],[150,428],[130,416],[134,388],[158,368],[186,361],[196,338],[214,326],[238,336],[256,340],[284,326],[272,310],[262,296],[258,276],[236,268],[224,244],[214,224],[188,222],[166,212],[164,188],[186,176],[206,162],[224,172],[246,182],[264,174],[282,150],[286,120],[300,98],[322,80],[336,66],[370,62],[388,48],[408,42],[430,54],[470,54],[515,48],[545,30]];
  const JEJU = [[150,992],[168,966],[205,952],[245,952],[268,968],[262,992],[235,1012],[190,1018],[160,1008]];
  const LAND = {x:96,y:-14,w:742,h:1032};

  // A cut edge rather than a drawn one. Four cuttings of the same shape,
  // changed a few times a second, make the land tremble like a print.
  function cut(points, rough, shake) {
    const n = points.length, at = i => points[(i+n)%n], out = [], r = seeded(rough), q = seeded(shake);
    for (let i = 0; i < n; i++) {
      const [a,b,c,d] = [at(i-1),at(i),at(i+1),at(i+2)];
      const steps = Math.max(2,Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])/5));
      for (let k = 0; k < steps; k++) {
        const t = k/steps, t2 = t*t, t3 = t2*t;
        out.push([0,1].map(z => .5*(2*b[z]+(c[z]-a[z])*t+(2*a[z]-5*b[z]+4*c[z]-d[z])*t2+(3*b[z]-a[z]-3*c[z]+d[z])*t3)+(r()-.5)*4.4+(q()-.5)*1.7));
      }
    }
    return out;
  }
  const lands = [11,29,47,83].map(shake => {
    const path = new Path2D();
    for (const shape of [COAST,JEJU]) {
      cut(shape,907,shake).forEach((p,i) => i ? path.lineTo(...p) : path.moveTo(...p));
      path.closePath();
    }
    return path;
  });

  // One pastry, one spacing, one angle: an even half-drop pattern that the
  // coast cuts through, as if the land were cut from printed paper.
  const FISH_W = 204, SHAPE = 564/960, PITCH = [232,142], MID = [505,482];
  const fish = [];
  for (let row = -4; row <= 4; row++) for (let col = -4; col <= 4; col++) {
    const x = MID[0]+(col+(row%2 ? .5 : 0))*PITCH[0], y = MID[1]+row*PITCH[1];
    let seen = false;
    for (let a = -.44; a <= .45; a += .08) for (let b = -.45; b <= .46; b += .1) {
      seen = seen || pen.isPointInPath(lands[0],x+a*FISH_W,y+b*FISH_W*SHAPE);
    }
    if (seen) fish.push({x,y});
  }

  // Places on the phone, one for each pastry on the land, so the number never
  // changes. They bunch up and stand apart much as in the reader's own map
  // app; measured in that picture's pixels.
  const random = seeded(4177);
  const spots = [
    [246,668],[334,648],[342,684],[308,724],[388,758],[424,622],[434,662],[408,912],[446,924],[492,950],
    [776,424],[828,476],[810,506],[768,742],[812,764],[716,850],[654,874],[786,1078],
    [196,246],[566,600],[117,1046],[262,1216],[640,1350],[392,1490],[600,330],[700,1230],[90,420]
  ].map(([x,y]) => [(x-26)*1.406/1206,(330+y*1.406)/2622]);
  fish.length = Math.min(fish.length,spots.length);
  spots.length = fish.length;
  // Trade places until no two would do better the other way round.
  const trip = (f,p) => ((f.x-LAND.x)/LAND.w-p[0])**2+((f.y-LAND.y)/LAND.h-p[1])**2;
  fish.forEach((f,i) => {f.spot = spots[i];});
  for (let swapped = true; swapped;) {
    swapped = false;
    for (const a of fish) for (const b of fish) {
      if (trip(a,b.spot)+trip(b,a.spot) < trip(a,a.spot)+trip(b,b.spot)-1e-9) {[a.spot,b.spot] = [b.spot,a.spot];swapped = true;}
    }
  }
  fish.forEach(f => {f.lean = random()*2-1;f.luck = random();});
  const off = f => Math.hypot(f.spot[0]-.5,f.spot[1]-.5);
  const keeper = fish.reduce((a,b) => off(b) < off(a) ? b : a);
  const falling = fish.filter(f => f !== keeper).map(f => [random(),f]).sort((a,b) => a[0]-b[0]).map(x => x[1]);
  falling.forEach((f,i) => {f.out = 5.5+3.05*i/(falling.length-1);f.spin = random()*2-1;});
  // The last one goes by itself.
  keeper.out = 8.75;keeper.spin = random()*2-1;
  fish.forEach(f => {f.shown = 0;f.fallen = 0;});
  // It is dark by the time the scene starts to leave, at LEAVE, with some still
  // to fall; those fall on past it as one scrolls, and fade before the title.
  const LEAVE = 7.8, TITLE = LEAVE+2.3;
  const air = scene.querySelector('.map-air'), sky = air.getContext('2d');

  const print = picture('images/pastry-print.webp?v=4');
  const chart = picture('images/phone-map.jpg?v=3');
  const ready = image => image.complete && image.naturalWidth;

  // Uneven ink: pale flecks where it missed the paper, dark where it pooled.
  function flecks(amount, seed) {
    const size = 320, c = sheet(size,size), g = c.getContext('2d'), d = g.createImageData(size,size), r = seeded(seed);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = r(), light = r() < .5;
      d.data[i] = light ? 255 : 70;d.data[i+1] = light ? 248 : 45;d.data[i+2] = light ? 230 : 20;
      d.data[i+3] = v < .012 ? 120*amount : r()*r()*46*amount;
    }
    g.putImageData(d,0,0);
    return c;
  }
  const inkTile = flecks(.72,91), paperTile = flecks(.55,17);
  // Where the ink has sooted and where it has worn thin, fixed to the land.
  const grease = (() => {
    const c = sheet(LAND.w+140,LAND.h+140), g = c.getContext('2d');
    // Only the shadow falls on the sheet; the land itself stays off it.
    const far = c.width*2;
    for (const [blur,a] of [[58,.5],[26,.34],[8,.3]]) {
      g.shadowColor = `rgba(94,56,26,${a})`;g.shadowBlur = blur;g.shadowOffsetX = far;
      g.setTransform(1,0,0,1,70-LAND.x-far,70-LAND.y);g.fill(lands[0]);
    }
    return c;
  })();
  const wornInk = (() => {
    const r = seeded(613), c = sheet(180,250), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    for (const [w,h,rgb,a] of [[6,9,'122,58,18',.2],[9,13,'250,222,160',.2],[30,42,'96,48,20',.12]]) {
      const s = sheet(w,h), q = s.getContext('2d');
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {q.fillStyle = `rgba(${rgb},${(a*r()**1.7).toFixed(3)})`;q.fillRect(x,y,1,1);}
      g.drawImage(s,-12,-12,204,274);
    }
    return c;
  })();

  // The pastry print, taken down in halves so its dots stay clean.
  function press(width) {
    let from = print, w = print.naturalWidth, h = print.naturalHeight;
    while (w > width*2) {
      const c = sheet(w/2,h/2);c.getContext('2d').drawImage(from,0,0,c.width,c.height);
      from = c;w = c.width;h = c.height;
    }
    // Taken down a little, as a print is that has lain about.
    const c = sheet(w,h), g = c.getContext('2d');
    g.drawImage(from,0,0,c.width,c.height);
    g.globalCompositeOperation = 'source-atop';g.fillStyle = 'rgba(92,50,26,.1)';g.fillRect(0,0,c.width,c.height);
    return {art:c,width:w};
  }
  // The marker on the phone, after the one in the reader's own map app.
  const ICON = new Path2D('M60 375C65 262 120 196 205 166C235 96 300 60 390 60C480 60 545 105 570 170C600 140 640 125 690 125C765 125 822 182 822 255C822 303 806 340 780 363C806 390 822 425 822 465C822 545 765 606 690 606C640 606 595 586 563 550C510 602 435 632 350 632C190 632 55 520 60 375Z');
  const MARKS = new Path2D('M280 308C318 345 318 425 268 452M424 272C486 288 486 366 424 380C486 396 486 478 424 496M362 124L342 174M450 124L432 178M650 298L722 286M652 420L722 446');
  const ICON_SHAPE = 600/790;
  function drawIcon(width) {
    const S = width*D/790, c = sheet(790*S,600*S), g = c.getContext('2d');
    g.setTransform(S,0,0,S,-46*S,-46*S);
    const fill = g.createLinearGradient(0,60,0,632);
    [[0,'#ffd766'],[.45,'#ffc141'],[.8,'#fdb32f'],[1,'#f29a17']].forEach(s => fill.addColorStop(...s));
    g.fillStyle = fill;g.fill(ICON);
    g.save();g.clip(ICON);
    for (const [x,y,r,a] of [[600,360,170,.32],[560,180,90,.22]]) {
      const s = g.createRadialGradient(x,y,0,x,y,r);
      s.addColorStop(0,`rgba(244,150,24,${a})`);s.addColorStop(1,'rgba(244,150,24,0)');
      g.fillStyle = s;g.fillRect(x-r,y-r,2*r,2*r);
    }
    g.restore();
    g.strokeStyle = g.fillStyle = '#fb981f';g.lineCap = g.lineJoin = 'round';g.lineWidth = 36;g.stroke(MARKS);
    g.beginPath();g.arc(172,370,42,0,7);g.fill();
    return c;
  }

  let W = 0, H = 0, D = 1, inkFill, paperFill, stamp, icon, shade;
  const ICON_W = .104;
  // The close view keeps to the middle of the country, so the only edges in
  // it are the coasts to the left and right, never the top. A tall screen
  // cannot hold both coasts that way and keeps the eastern one.
  function closeView() {
    const zoom = W*.78/640;
    if (zoom >= H/545) return {zoom,x:505,y:490};
    const tall = H/660;
    return {zoom:tall,x:Math.max(467,850-W/tall/2),y:440};
  }
  // One pastry on yellow, before there is any map to see.
  const openZoom = () => Math.max(Math.min(W*.5,H*.95),W*.5 > 350 ? 0 : W*.9)/FISH_W;
  const farZoom = () => Math.min(H*.84/LAND.h,W*.82/LAND.w);
  const SANS = '-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif';
  function drawScreen(g, sw, sh) {
    // Laid out in the pixels of a 1206 x 2622 screen.
    const k = sw/1206;
    g.save();g.scale(k,k);
    const deep = sh/k;
    g.fillStyle = '#15191c';g.fillRect(0,0,1206,deep);
    if (ready(chart)) {
      const z = (deep-330)/chart.naturalHeight;
      g.drawImage(chart,0,330,chart.naturalWidth*z,chart.naturalHeight*z);
    }
    const fade = g.createLinearGradient(0,0,0,470);
    fade.addColorStop(0,'#15191c');fade.addColorStop(.72,'#15191c');fade.addColorStop(1,'rgba(21,25,28,0)');
    g.fillStyle = fade;g.fillRect(0,0,1206,470);
    g.fillStyle = '#f2f3f3';g.textBaseline = 'middle';
    g.font = `600 50px ${SANS}`;g.textAlign = 'center';g.fillText('9:41',206,100);g.textAlign = 'left';
    [18,26,34,42].forEach((h,i) => {g.beginPath();g.roundRect(890+i*17,119-h,11,h,3);g.fill();});
    g.lineCap = 'round';g.strokeStyle = '#f2f3f3';g.lineWidth = 8;
    [[33],[20]].forEach(([r]) => {g.beginPath();g.arc(1001,117,r,-Math.PI*.76,-Math.PI*.24);g.stroke();});
    g.beginPath();g.arc(1001,114,6,0,7);g.fill();
    g.lineWidth = 3;g.globalAlpha = .5;g.beginPath();g.roundRect(1046,82,70,36,11);g.stroke();g.globalAlpha = 1;
    g.beginPath();g.roundRect(1051,87,50,26,7);g.fill();
    g.fillStyle = '#2b3136';g.beginPath();g.roundRect(48,206,1110,136,36);g.fill();
    g.strokeStyle = '#aab0b4';g.lineWidth = 8;g.beginPath();g.arc(118,268,21,0,7);g.moveTo(134,284);g.lineTo(150,300);g.stroke();
    g.fillStyle = '#f2f3f3';g.font = `500 54px ${SANS}`;g.fillText('붕어빵',186,276);
    g.fillStyle = '#e9ebec';g.beginPath();g.roundRect(400,deep-26,406,13,7);g.fill();
    g.restore();
  }
  function drawPhone() {
    const h = Math.min(H*.86,W*.8/.478), w = h*.478, S = 130;
    const c = sheet((w+2*S)*D,(h+2*S)*D), g = c.getContext('2d');
    g.setTransform(D,0,0,D,S*D,S*D);
    const box = (inset,r) => {g.beginPath();g.roundRect(inset,inset,w-2*inset,h-2*inset,r);};
    const R = w*.165, rim = w*.011, bezel = w*.036;
    // Standing on the paper: one wide shadow, one tight. Both die out inside
    // the space below the phone, so the foot of the scene never cuts them.
    const foot = (H-h)/2;
    for (const [blur,y,a] of [[Math.min(60,foot*.54),Math.min(34,foot*.24),.3],[Math.min(14,foot*.3),Math.min(6,foot*.1),.32]]) {
      g.save();g.shadowColor = `rgba(24,16,10,${a})`;g.shadowBlur = blur*D;g.shadowOffsetY = y*D;
      g.fillStyle = '#1a1a1b';box(0,R);g.fill();g.restore();
    }
    const metal = g.createLinearGradient(0,0,w,0);
    [[0,'#4a4744'],[.012,'#b6b0a8'],[.03,'#6c6863'],[.5,'#8b867f'],[.97,'#6c6863'],[.988,'#b6b0a8'],[1,'#4a4744']].forEach(s => metal.addColorStop(...s));
    for (const [x,y,l] of [[-1,.17,.035],[-1,.245,.065],[-1,.325,.065],[1,.27,.105]]) {
      g.fillStyle = '#5d5955';g.beginPath();g.roundRect(x < 0 ? -w*.008 : w-w*.004,h*y,w*.012,h*l,2);g.fill();
    }
    g.fillStyle = metal;box(0,R);g.fill();
    g.strokeStyle = 'rgba(255,255,255,.28)';g.lineWidth = .7;box(.6,R);g.stroke();
    g.fillStyle = '#050505';box(rim,R-rim);g.fill();
    g.strokeStyle = 'rgba(255,255,255,.12)';g.lineWidth = .8;box(rim+.8,R-rim);g.stroke();
    const sw = w-2*bezel, sh = h-2*bezel;
    g.save();box(bezel,R-bezel);g.clip();g.translate(bezel,bezel);
    drawScreen(g,sw,sh);
    g.fillStyle = '#000';g.beginPath();g.roundRect(sw*.345,sh*.0135,sw*.31,sw*.092,sw*.046);g.fill();
    const lens = g.createRadialGradient(sw*.607,sh*.0135+sw*.046,0,sw*.607,sh*.0135+sw*.046,sw*.018);
    lens.addColorStop(0,'#23304a');lens.addColorStop(.6,'#0c1119');lens.addColorStop(1,'#000');
    g.fillStyle = lens;g.beginPath();g.arc(sw*.607,sh*.0135+sw*.046,sw*.018,0,7);g.fill();
    g.restore();
    phone = {art:c,w,h,S,bezel,sw,sh,R};
    // Light on the glass goes over the pastries as well.
    const gl = phone.glass = sheet(w*D,h*D), l = gl.getContext('2d');
    l.setTransform(D,0,0,D,0,0);
    l.beginPath();l.roundRect(rim,rim,w-2*rim,h-2*rim,R-rim);l.clip();
    const sheen = l.createLinearGradient(w*.1,0,w*.95,h*.62);
    [[0,.09],[.3,.035],[.42,.02],[.425,0],[1,0]].forEach(([s,a]) => sheen.addColorStop(s,`rgba(255,255,255,${a})`));
    l.fillStyle = sheen;l.fillRect(0,0,w,h);
  }
  function measure() {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(devicePixelRatio || 1,2);
    if (!w || !h || (w === W && h === H && d === D && phone)) return;
    if (w !== W || h !== H || d !== D) {
      W = w;H = h;D = d;
      canvas.width = Math.round(W*D);canvas.height = Math.round(H*D);
    }
    inkFill = pen.createPattern(inkTile,'repeat');
    paperFill = pen.createPattern(paperTile,'repeat');
    pale = specks('236,180,58',501);dusk = specks('14,9,6',733);
    drawPhone();
    plan();
    seat();
    const view = closeView();
    if (ready(print)) stamp = {open:press(FISH_W*openZoom()*D),big:press(FISH_W*view.zoom*D),small:press(FISH_W*farZoom()*D)};
    // They come from the middle of the close view outwards.
    const away = f => f.x === MID[0] && f.y === MID[1] ? -1 : Math.max(Math.abs(f.x-view.x)*view.zoom/W,Math.abs(f.y-view.y)*view.zoom/H)+Math.hypot(f.x-view.x,f.y-view.y)/5000;
    fish.sort((a,b) => away(a)-away(b));
    fish.forEach((f,i) => {f.in = i ? 1.95+1.6*Math.pow((i-1)/(fish.length-2),.85) : 1.06;});
    icon = drawIcon(phone.sw*ICON_W);
    shade = sheet(icon.width,icon.height);
    const g = shade.getContext('2d');
    g.drawImage(icon,0,0);g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#d8d4cc';g.fillRect(0,0,shade.width,shade.height);
  }
  // The phone comes up as the pastries come down. Each falls under its own
  // weight and lands where its place on the phone meets it, then rides along.
  const RISE = [3.98,4.86], PULL = 3.1;
  const phoneTop = t => mix(H+phone.S*.4,(H-phone.h)/2,ramp(t,...RISE));
  function plan() {
    const zoom = farZoom();
    for (const f of fish) {
      const from = H/2+(f.y-LAND.y-LAND.h/2)*zoom;
      const spot = t => phoneTop(t)+phone.bezel+f.spot[1]*phone.sh;
      const drop = (.13+.09*f.luck)*H;
      f.land = 4.72+.24*f.luck;
      for (let t = RISE[0]; t < f.land; t += .005) if (spot(t) <= from+drop) {f.land = t;break;}
      const fall = Math.max(H*.02,spot(f.land)-from);
      f.go = f.land-Math.sqrt(fall/H/PULL);
      // None waits on the land once the phone has come up to it.
      const half = FISH_W*zoom/2, x = W/2+(f.x-LAND.x-LAND.w/2)*zoom;
      if (Math.abs(x-W/2) < phone.w/2+half) {
        let t = RISE[0];
        while (t < RISE[1] && phoneTop(t) > from+half*SHAPE+6) t += .005;
        f.go = Math.min(f.go,t-.03);
      }
    }
  }
  function lamp(how, rgb, a) {
    if (a <= 0) return;
    const R = Math.max(W*.46,H*.62), g = pen.createRadialGradient(0,0,0,0,0,R);
    for (const [at,k] of [[0,1],[.3,.86],[.55,.5],[.8,.14],[1,0]]) g.addColorStop(at,`rgba(${rgb},${(a*k).toFixed(3)})`);
    pen.save();
    pen.globalAlpha = 1;pen.globalCompositeOperation = how;
    pen.translate(W*.49,H*.43);pen.fillStyle = g;pen.fillRect(-W,-H,2*W,2*H);
    pen.restore();
  }
  const tone = v => {
    let i = 1;
    while (i < INK.length-1 && v > INK[i][0]) i++;
    const [a,p] = INK[i-1], [b,q] = INK[i], t = clamp((v-a)/(b-a));
    return `rgb(${p.map((c,z) => Math.round(mix(c,q[z],t))).join(' ')})`;
  };
  // Yellow comes up from the foot of the screen as a drift of grain: light
  // specks thicken in the dark, dark ones thin out in the light.
  let pale, dusk, veil;
  function specks(rgb, seed) {
    const cell = Math.max(1,Math.round(D*.8)), n = 360, c = sheet(n*cell,n*cell), g = c.getContext('2d'), r = seeded(seed);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = r();
      if (v < .5) continue;
      g.fillStyle = `rgba(${rgb},${((v-.5)*2)**1.6})`;g.fillRect(x*cell,y*cell,cell,cell);
    }
    return pen.createPattern(c,'repeat');
  }
  function dawn(d) {
    const at = y => clamp((y/H-1+d*2.3)/1.3);
    const g = pen.createLinearGradient(0,0,0,H);
    for (let i = 0; i <= 32; i++) g.addColorStop(i/32,tone(at(i/32*H)));
    pen.fillStyle = g;pen.fillRect(0,0,W,H);
    if (!veil || veil.width !== canvas.width || veil.height !== canvas.height) veil = sheet(canvas.width,canvas.height);
    const v = veil.getContext('2d'), r = seeded(beat*97+13);r();
    for (const [fill,weight] of [[pale,z => .8*ramp(z,0,.34)*(1-ramp(z,.5,.95))],[dusk,z => .62*ramp(z,.03,.42)*(1-ramp(z,.6,1))]]) {
      const dx = Math.floor(r()*300), dy = Math.floor(r()*300);
      v.setTransform(1,0,0,1,-dx,-dy);
      v.globalCompositeOperation = 'copy';v.fillStyle = fill;v.fillRect(dx,dy,veil.width,veil.height);
      v.setTransform(1,0,0,1,0,0);
      const m = v.createLinearGradient(0,0,0,veil.height);
      for (let i = 0; i <= 32; i++) m.addColorStop(i/32,`rgba(0,0,0,${weight(at(i/32*H)).toFixed(3)})`);
      v.globalCompositeOperation = 'destination-in';v.fillStyle = m;v.fillRect(0,0,veil.width,veil.height);
      pen.drawImage(veil,0,0,W,H);
    }
  }

  // What people say, as the pastries go. With room they gather either side
  // of the phone and stay; on a narrow screen they pass up over it.
  const says = [...scene.querySelectorAll('.map-says li')];
  // Down the left and down the right: which one, and its place across the
  // margin (0 by the phone, 1 far out). A few touch the phone: some lie over
  // its edge, some slip behind it.
  const SIDES = [
    [-1,[[3,.8],[13,.12],[9,'under'],[2,.9],[0,'over'],[12,.95],[5,.3],[6,.75]]],
    [1,[[1,.62],[8,.1],[15,'over'],[11,.95],[7,'under'],[10,.8],[14,'over'],[4,.5]]]
  ];
  const SEATS = [];
  for (const [side,list] of SIDES) for (const [i,place] of list) SEATS[i] = [side,place];
  // The turn in which each one turns up, so that they come from all over.
  const TURN = [0,2,5,3,1,7,9,4,12,8,6,11,13,10,15,14];
  const OVER = 30, UNDER = 46;
  let aside = false;
  function seat() {
    const room = (W-phone.w)/2, range = document.createRange();
    aside = room >= 240;
    says.forEach((li,i) => {
      const [side,place] = SEATS[i], near = side < 0 ? 'Right' : 'Left';
      const lap = place === 'over' ? OVER : place === 'under' ? UNDER : 0;
      li.removeAttribute('style');
      li.style.maxWidth = aside ? `${Math.round(Math.min(430,room-44)+lap)}px` : '84%';
      // What slips behind is blank card, never words.
      let pad = getComputedStyle(li);
      if (aside && place === 'under') li.style[`padding${near}`] = `${parseFloat(pad[`padding${near}`])+UNDER}px`;
      if (aside && place === 'under' && side > 0) li.style.setProperty('--tuck',`${UNDER}px`);
      pad = getComputedStyle(li);
      // A wrapped card closes up to its longest line.
      range.selectNodeContents(li);
      const text = Math.max(...[...range.getClientRects()].map(r => r.width));
      const wide = Math.ceil(text+parseFloat(pad.paddingLeft)+parseFloat(pad.paddingRight))+1;
      li.style.width = `${wide}px`;
      if (!aside) {li.style.top = '0';li.style[i%2 ? 'right' : 'left'] = '16px';return;}
      const gap = lap ? -lap : 32+place*Math.max(0,room-wide-60);
      li.style[side < 0 ? 'right' : 'left'] = `${Math.round(W/2+phone.w/2+gap)}px`;
      if (place === 'under') {
        const cut = UNDER+2;
        li.style.clipPath = side < 0 ? `inset(-50px ${cut}px -50px -50px)` : `inset(-50px -50px -50px ${cut}px)`;
        li.style.setProperty('--shade',`linear-gradient(to ${side < 0 ? 'left' : 'right'},transparent ${cut}px,rgba(40,30,20,calc(.26 - .26*var(--out,0))) ${cut}px,transparent ${cut+26}px)`);
      }
    });
    // From the top of the screen to the foot, with even room between them.
    if (aside) for (const [side,list] of SIDES) {
      const cards = list.map(([i]) => says[i]), high = cards.map(li => li.offsetHeight);
      const edge = H*(side < 0 ? .045 : .065), gap = (H-edge*2-high.reduce((a,b) => a+b,0))/(cards.length-1);
      let top = edge;
      cards.forEach((li,k) => {li.style.top = `${Math.round(top)}px`;top += high[k]+gap;});
    }
  }
  function talk(t) {
    if (still.matches) {says.forEach(li => li.removeAttribute('style'));return;}
    says.forEach((li,i) => {
      const start = 5.5+(aside ? TURN[i]*.098 : i*.165);
      let seen, y;
      if (aside) {seen = ramp(t,start,start+.16);y = (1-seen)*10;}
      else {
        // One after another up the phone, counted in screens of scrolling.
        const run = ((t < 7.05 ? 5.5+(t-5.5)*2.55/1.55 : t+1)-start)/1.05;
        seen = ramp(run,0,.14)*(1-ramp(run,.84,1));
        y = H*mix(.84,.16,clamp(run));
      }
      li.style.opacity = seen;
      li.style.visibility = seen ? 'visible' : 'hidden';
      li.style.transform = `translateY(${y.toFixed(1)}px)`;
    });
  }

  // The whole country is held a while, and the change from land to phone takes
  // twice the scroll of everything else. While people talk it goes slower too.
  const pace = s => s < 3.75 ? s : s < 4.2 ? 3.75+(s-3.75)/3 : s < 6.3 ? 3.9+(s-4.2)/2 : s < 6.85 ? s-1.35 : s < 9.4 ? 5.5+(s-6.85)*1.55/2.55 : s-2.35;
  // How dark it is round the edges. The light is poor from the first sight of
  // the land; as the pastries drop away it closes in and cannot keep steady,
  // and with the last of them it goes out altogether.
  const dusk_ = document.createElement('div');
  dusk_.className = 'map-dusk';dusk_.setAttribute('aria-hidden','true');
  dusk_.append(...[0,1,2].map(() => document.createElement('i')));
  canvas.after(dusk_);
  const out_ = document.createElement('div');
  out_.className = 'map-out';out_.setAttribute('aria-hidden','true');
  dusk_.after(out_);
  // A cold evening over the country: mist lying in from the coasts, so that the
  // far ends of the land are half lost in it, and a thin snow. It is seen only
  // as long as the land is; the phone comes up into clear air.
  const mist = document.createElement('div');
  mist.className = 'map-mist';mist.setAttribute('aria-hidden','true');
  mist.append(...[0,1,2].map(() => document.createElement('i')));
  canvas.after(mist);
  const snow = document.createElement('canvas'), flake = snow.getContext('2d');
  mist.append(snow);
  const puff = (() => {
    const c = sheet(48,48), g = c.getContext('2d'), m = g.createRadialGradient(24,24,0,24,24,24);
    m.addColorStop(0,'rgba(255,252,244,1)');m.addColorStop(.35,'rgba(255,252,244,.72)');m.addColorStop(1,'rgba(255,252,244,0)');
    g.fillStyle = m;g.fillRect(0,0,48,48);return c;
  })();
  const fl = seeded(2207), flakes = Array.from({length:84},() => {const d = fl();return {x:fl(),y:fl(),r:2.1+d*d*7.5,v:.018+.03*d+.012*fl(),s:fl()*6.28,a:.42+.5*fl()};});
  let snowing = false, snowRaf = 0;
  function flurry(now) {
    snowRaf = 0;
    if (!snowing || document.hidden) return;
    const k = Math.min(1.5,devicePixelRatio || 1), w = Math.round(W*k), h = Math.round(H*k);
    if (snow.width !== w || snow.height !== h) {snow.width = w;snow.height = h;}
    flake.clearRect(0,0,w,h);
    const s = now/1000, many = Math.round(flakes.length*Math.min(1,.45+W/2400));
    for (let i = 0; i < many; i++) {
      const f = flakes[i], y = (f.y+s*f.v)%1.1-.05, x = (f.x+s*f.v*.22+.012*Math.sin(s*.5+f.s)+1)%1.06-.03, r = f.r*k;
      flake.globalAlpha = f.a;
      flake.drawImage(puff,x*w-r,y*h-r,2*r,2*r);
    }
    if (!still.matches) snowRaf = requestAnimationFrame(flurry);
  }
  function weather(t) {
    const there = ramp(t,1.25,2.5)*(1-ramp(t,3.95,4.45));
    mist.style.opacity = there.toFixed(3);
    mist.classList.toggle('is-on',there > 0);
    snowing = there > 0;
    if (snowing && !snowRaf) snowRaf = requestAnimationFrame(flurry);
  }
  const uneasy = t => ramp(t,5.2,6.6), black = t => ramp(t,7.05,7.65);
  let last = 0, seenAt = -9, queued = false, beat = 0, timer = 0;
  function draw(now) {
    queued = false;
    measure();
    if (!W) return;
    const frozen = still.matches;
    const t = frozen ? 3.8 : pace(-scene.getBoundingClientRect().top/H);
    const shaky = frozen ? 0 : uneasy(t);
    weather(t);
    out_.style.opacity = frozen ? 0 : black(t).toFixed(3);
    scene.style.setProperty('--out',frozen ? 0 : black(t).toFixed(3));
    dusk_.style.opacity = (frozen ? .6 : mix(.66,1,uneasy(t))*ramp(t,.75,1.9)).toFixed(3);
    dusk_.style.setProperty('--uneasy',shaky.toFixed(3));
    dusk_.classList.toggle('is-on',frozen || t > .7 && t < 7.8);
    if (!frozen && (t < -1.1 || t > 10)) {last = 0;seenAt = t;air.style.visibility = 'hidden';return;}
    const leap = Math.abs(t-seenAt) > 1.6;
    seenAt = t;
    const dt = last ? Math.min(60,now-last) : 16;
    last = now;
    beat = frozen ? 0 : Math.floor(now/210);

    pen.setTransform(D,0,0,D,0,0);
    pen.globalAlpha = 1;
    const light = frozen ? 1 : ramp(t,-.45,1.02);
    const soil = 1-ramp(t,4.26,4.74);
    const jolt = seeded(beat*131+7);jolt();
    const shake = [jolt()-.5,jolt()-.5,jolt()-.5];

    // Camera: inside the yellow, then land between two white margins, then
    // the whole country.
    const view = closeView();
    const deepZoom = openZoom();
    const near = view.zoom;
    const far = farZoom();
    const first = ramp(t,1.5,2.25), second = ramp(t,2.55,3.7);
    let zoom = deepZoom*Math.pow(near/deepZoom,first);
    const slide = (1/zoom-1/deepZoom)/(1/near-1/deepZoom);
    const centre = LAND.x+LAND.w/2;
    let cx = mix(MID[0],view.x,slide), cy = mix(MID[1],view.y,slide);
    zoom *= Math.pow(far/near,second);
    const pull = near === far ? second : (1/zoom-1/near)/(1/far-1/near);
    if (second > 0) {cx = mix(cx,centre,pull);cy = mix(cy,LAND.y+LAND.h/2,pull);}
    const place = (x,y) => [W/2+(x-cx)*zoom,H/2+(y-cy)*zoom];

    if (light < 1) dawn(light);
    else {
      // Old paper, and less and less light on it as they go.
      const wan = uneasy(t), late = frozen ? 0 : ramp(t,6.1,7.4);
      const sheetTone = [[232,211,186],[168,154,136],[58,46,38]];
      pen.fillStyle = `rgb(${sheetTone[0].map((v,i) => Math.round(mix(mix(v,sheetTone[1][i],wan),sheetTone[2][i],late))).join(' ')})`;
      pen.fillRect(0,0,W,H);
      // One warm lamp over the middle; it fails as the pastries go.
      lamp('source-over','255,243,224',(1-.8*wan)*(1-late));
      if (soil > 0) {pen.globalAlpha = soil*.6;pen.fillStyle = paperFill;pen.fillRect(0,0,W,H);}
      // The page's own fine grain, one speck to a pixel, behind the phone.
      if (window.pageGrain) {
        pen.globalAlpha = 1;pen.setTransform(1,0,0,1,0,0);
        pen.fillStyle = pen.createPattern(window.pageGrain,'repeat');pen.fillRect(0,0,canvas.width,canvas.height);
        pen.setTransform(D,0,0,D,0,0);
      }
      if (soil > 0) {
        pen.save();
        pen.globalAlpha = soil;
        pen.translate(W/2+shake[0]*3.2,H/2+shake[1]*3.2);pen.rotate(shake[2]*.005);
        pen.scale(zoom,zoom);pen.translate(-cx,-cy);
        // Grease soaked out of it into the paper, as from a bag of pastries.
        pen.drawImage(grease,LAND.x-70,LAND.y-70,LAND.w+140,LAND.h+140);
        pen.fillStyle = YELLOW;pen.fill(lands[beat%4]);
        pen.restore();
      }
    }
    // Flecks over everything that is yellow.
    if (light > .4 && soil > 0) {
      pen.save();
      pen.globalAlpha = soil*ramp(light,.4,1);
      if (light === 1) {
        pen.translate(W/2+shake[0]*3.2,H/2+shake[1]*3.2);pen.rotate(shake[2]*.005);
        pen.scale(zoom,zoom);pen.translate(-cx,-cy);pen.clip(lands[beat%4]);
        const was = pen.globalAlpha;
        pen.globalAlpha = was*(frozen ? 1 : ramp(t,1.02,1.7));
        pen.drawImage(wornInk,LAND.x,LAND.y,LAND.w,LAND.h);
        pen.globalAlpha = was;
        pen.setTransform(D,0,0,D,0,0);
      }
      const dx = Math.floor(jolt()*300), dy = Math.floor(jolt()*300);
      pen.translate(-dx,-dy);pen.fillStyle = inkFill;pen.fillRect(dx,dy,W,H);
      pen.restore();
    }

    const rise = t > RISE[0] && !frozen ? 1 : 0;
    const px = (W-phone.w)/2, py = phoneTop(t);
    if (rise > 0) {
      pen.globalAlpha = 1;
      pen.drawImage(phone.art,px-phone.S,py-phone.S,phone.w+2*phone.S,phone.h+2*phone.S);
    }


    let busy = false;
    const step = (v,on,ms) => {
      const next = clamp(v+(on ? dt : -dt)/ms);
      if (next !== (on ? 1 : 0)) busy = true;
      return next;
    };
    const at = f => [px+phone.bezel+f.spot[0]*phone.sw,py+phone.bezel+f.spot[1]*phone.sh];
    const size1 = phone.sw*ICON_W;
    for (const f of fish) {
      f.shown = frozen ? 1 : step(f.shown,t > f.in,330);
      f.fallen = frozen ? 0 : leap ? +(t > f.out) : step(f.fallen,t > f.out,t > LEAVE ? 1500 : 1150);
    }
    // Printed in two passes, pale and then full; no bounce.
    const inked = f => f.shown <= 0 ? 0 : f.shown < .34 ? .32 : f.shown < .7 ? .68 : 1;
    const paste = (x,y,size,alpha) => {
      if (!stamp || alpha <= 0 || x < -size || x > W+size || y < -size || y > H+size) return;
      const art = (size*D > stamp.big.width*1.15 ? stamp.open : size*D > stamp.small.width*1.15 ? stamp.big : stamp.small).art;
      pen.globalAlpha = alpha;
      pen.drawImage(art,x-size/2,y-size*SHAPE/2,size,size*SHAPE);
    };
    // On the land: the whole pattern, cut off at the coast.
    if (light === 1 && soil > 0) {
      pen.save();
      pen.translate(W/2+shake[0]*3.2,H/2+shake[1]*3.2);pen.rotate(shake[2]*.005);
      pen.scale(zoom,zoom);pen.translate(-cx,-cy);pen.clip(lands[beat%4]);
      pen.setTransform(D,0,0,D,0,0);
      for (const f of fish) if (frozen || t < f.go+.02) paste(...place(f.x,f.y),FISH_W*zoom,inked(f)*Math.min(1,soil*2.5));
      pen.restore();
    }
    if (light === 1 && soil > 0) lamp('soft-light','255,206,128',.8*soil*(frozen ? 1 : ramp(t,1.02,1.7)));
    // Off it: a cut one becomes whole as it comes away, and lands as the
    // map's own marker.
    for (const f of fish) if (f.fallen > 0) {
      const [x,y] = at(f);
      pen.globalAlpha = .1*clamp(f.fallen*4);
      pen.drawImage(shade,x-size1/2,y-size1*ICON_SHAPE/2,size1,size1*ICON_SHAPE);
    }
    const order = [...fish].sort((a,b) => (a.fallen > 0)-(b.fallen > 0) || (t < a.land)-(t < b.land) || a.spot[1]-b.spot[1]);
    for (const f of order) {
      if (f.shown <= 0 || f.fallen > 0 || frozen || t < f.go-.02) continue;
      const go = clamp((t-f.go)/(f.land-f.go)), free = ramp(t,f.go-.02,f.go+.02);
      const [a,b] = at(f), [x0,y0] = place(f.x,f.y);
      let x = mix(x0,a,ramp(go,0,1)), y = go < 1 ? mix(y0,b,go*go) : b;
      let size = mix(FISH_W*zoom,size1,ramp(go,.1,1)), turn = go < 1 ? f.lean*.5*Math.sin(go*Math.PI) : 0;
      const swap = ramp(go,.55,1);
      if (swap < 1) {
        pen.save();pen.translate(x,y);pen.rotate(turn);pen.translate(-x,-y);
        paste(x,y,size,inked(f)*free*(1-swap*swap));
        pen.restore();
      }
      if (swap > 0) {
        pen.save();
        pen.translate(x,y);pen.rotate(turn);
        pen.globalAlpha = inked(f)*swap;
        pen.drawImage(icon,-size/2,-size*ICON_SHAPE/2,size,size*ICON_SHAPE);
        pen.restore();
      }
    }
    if (rise > 0) {pen.globalAlpha = 1;pen.drawImage(phone.glass,px,py,phone.w,phone.h);}
    pen.globalAlpha = 1;
    talk(t);
    fall(t,at,size1,frozen);
    if (busy) queue();
    else {
      last = 0;
      // Between scrolls the land keeps trembling, a few frames a second.
      clearTimeout(timer);
      if (!frozen && t > -.4 && t < 4.8 && !document.hidden) timer = setTimeout(queue,210-now%210+4);
    }
  }
  // In the window's own space: the phone, going up, leaves them behind.
  function fall(t,at,size,frozen) {
    const loose = frozen ? [] : fish.filter(f => f.fallen > 0 && f.fallen < 1);
    // In the dark the ones still on the phone are all that shows of it.
    const dark = frozen ? 0 : black(t), lit = dark > 0 ? fish.filter(f => f.shown > 0 && f.fallen <= 0) : [];
    air.style.visibility = loose.length || lit.length ? 'visible' : 'hidden';
    if (!loose.length && !lit.length) return;
    if (air.width !== canvas.width || air.height !== canvas.height) {air.width = canvas.width;air.height = canvas.height;}
    sky.setTransform(D,0,0,D,0,0);sky.clearRect(0,0,W,H);
    const lift = Math.max(0,t-LEAVE)*H, gone = ramp(t,LEAVE-.1,LEAVE+.35);
    // Clear of the title, wherever it has got to.
    const end = Math.min(H*.96,(TITLE-t+.33)*H-size);
    for (const f of lit) {
      const [x,y] = at(f);
      sky.globalAlpha = dark;
      sky.drawImage(icon,x-size/2,y-lift-size*ICON_SHAPE/2,size,size*ICON_SHAPE);
    }
    for (const f of loose) {
      const [x,y0] = at(f), v = f.fallen, go = clamp((v-.2)/.8), from = y0-lift;
      const y = from+phone.h*.004*ramp(v,0,.2)+(H-from+size)*Math.pow(go,2.4);
      sky.save();
      sky.globalAlpha = (1-gone*ramp(y,end-H*.42,end));
      sky.translate(x,y);sky.rotate(f.spin*(.16*ramp(v,0,.24)+go*go*.9));
      sky.drawImage(icon,-size/2,-size*ICON_SHAPE/2,size,size*ICON_SHAPE);
      sky.restore();
    }
  }
  function queue() {if (!queued) {queued = true;requestAnimationFrame(draw);}}
  scene.classList.add('is-ready');

  // Out of the dark into the white page: one long gradient of grain, every
  // speck its own step between the two, so that no edge is seen anywhere.
  const gap = scene.nextElementSibling, drift = document.createElement('canvas');
  gap.append(drift);
  let laidW = 0, laidH = 0;
  function scatter() {
    const w = gap.clientWidth, h = gap.clientHeight;
    if (still.matches || !w || w === laidW && Math.abs(h-laidH) < 160) return;
    laidW = w;laidH = h;
    const k = Math.min(devicePixelRatio || 1,Math.sqrt(2.6e6/(w*h))), cw = Math.round(w*k), ch = Math.round(h*k);
    drift.width = cw;drift.height = ch;
    const g = drift.getContext('2d'), image = g.createImageData(cw,ch), px = image.data, r = seeded(4099);
    const steps = [[0,[9,7,6]],[.16,[34,24,18]],[.38,[96,71,52]],[.64,[172,146,118]],[.84,[230,218,200]],[1,[248,245,239]]];
    const shades = Array.from({length:257},(_,n) => {
      const v = n/256;let i = 1;
      while (i < steps.length-1 && v > steps[i][0]) i++;
      const [a,p] = steps[i-1], [b,q] = steps[i];
      return p.map((c,z) => mix(c,q[z],(v-a)/(b-a)));
    });
    // The line of it wanders a little from side to side, like drifted dust.
    const sway = x => .035*Math.sin(x*5.1+.6)+.022*Math.sin(x*11.7+2.1)+.012*Math.sin(x*23+4);
    const span = Math.min(1,w/1300), lie = Array.from({length:cw},(_,x) => sway(x/cw*span));
    for (let y = 0, n = 0; y < ch; y++) {
      const v = y/ch, open = Math.min(1,4*Math.min(v,1-v)), loose = open*open*(3-2*open);
      for (let x = 0; x < cw; x++, n += 4) {
        const at = ramp(v+lie[x]*loose,-.06,.94), speck = r()+r()-1;
        const c = shades[Math.round(256*clamp(at+speck*.62*Math.sqrt(at*(1-at))))];
        px[n] = c[0];px[n+1] = c[1];px[n+2] = c[2];px[n+3] = 255;
      }
    }
    g.putImageData(image,0,0);
  }
  scatter();
  addEventListener('resize',scatter);still.addEventListener('change',scatter);
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue);
  document.addEventListener('visibilitychange',queue);
  still.addEventListener('change',queue);
  queue();
})();
