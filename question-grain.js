// 1부 title. '붕어빵 사장' is there first, alone; as it settles, crumbs come off
// it, the colour of the pastry, and drift out to gather into the rest of the
// question, darkening to ink as they lie down. The 2부 title comes together the
// same way (title-grain.js). The scroll leads; the crumbs sway on their own.
// Given another title, its word, and what is to gather, it does the same there
// (freedom.js); plain, nothing comes off the word, and they are ink throughout.
function makeQuestionGrain(stage, question, word = question.querySelector('.question-word'),
  rest = [...question.querySelectorAll('.part,.question-prefix,.question-suffix,.question-tail')], plain = false) {
  const canvas = document.createElement('canvas');
  canvas.className = 'question-grain';
  canvas.setAttribute('aria-hidden','true');
  question.after(canvas);
  const clamp = v => Math.max(0,Math.min(1,v));
  const ramp = (v,a,b) => {const t = clamp((v-a)/(b-a));return t*t*(3-2*t);};
  const STEPS = 8, OCHRE = plain ? [128,123,115] : [176,138,66], INK = [40,38,33];
  const TONES = Array.from({length:STEPS},(_,i)=>`rgb(${OCHRE.map((v,c)=>Math.round(v+(INK[c]-v)*i/(STEPS-1))).join()})`);
  let grains = null, W = 0, H = 0, D = 1, k = 0, frame = 0, sowing = false;

  function gather() {
    W = stage.clientWidth;H = stage.clientHeight;D = Math.min(1.5,devicePixelRatio||1);
    canvas.width = W*D;canvas.height = H*D;
    // Where the question will stand once it is whole.
    const rests = {'--question-scale':1,'--question-y':'0px','--suffix-offset':'0px','--assembled':1};
    const was = Object.keys(rests).map(name=>[name,question.style.getPropertyValue(name)]);
    for (const name in rests) question.style.setProperty(name,rests[name]);
    const base = stage.getBoundingClientRect(), range = document.createRange();
    const sheet = document.createElement('canvas');
    sheet.width = W;sheet.height = H;
    const ctx = sheet.getContext('2d',{willReadFrequently:true});
    const letters = node => {
      const walk = document.createTreeWalker(node,NodeFilter.SHOW_TEXT), out = [];
      for (let text;(text = walk.nextNode());) {
        const style = getComputedStyle(text.parentElement);
        for (let i = 0; i < text.length; i++) {
          if (!text.data[i].trim()) continue;
          range.setStart(text,i);range.setEnd(text,i+1);
          const r = range.getBoundingClientRect();
          if (r.width > 1) out.push({ch:text.data[i],x:r.left-base.left,y:r.top-base.top,h:r.height,font:`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`});
        }
      }
      return out;
    };
    const set = list => {
      ctx.clearRect(0,0,W,H);
      for (const l of list) {
        ctx.font = l.font;
        ctx.fillText(l.ch,l.x,l.y+ctx.measureText(l.ch).fontBoundingBoxAscent);
      }
      return ctx.getImageData(0,0,W,H).data;
    };
    const size = parseFloat(getComputedStyle(word).fontSize), source = letters(word);
    const box = word.getBoundingClientRect(), mx = box.left-base.left+box.width/2, my = box.top-base.top+box.height/2;
    grains = [];
    const sow = (data,step,own) => {
      for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
        const px = x+Math.random()*step, py = y+Math.random()*step;
        if (px >= W || py >= H || data[(Math.floor(py)*W+Math.floor(px))*4+3] < 110) continue;
        // Off the big word, or out of the air round it.
        const a = Math.random()*Math.PI*2, far = .25+Math.pow(Math.random(),1.6)*1.1;
        const near = own || !plain && Math.random() < .55;
        const fx = near ? mx+(Math.random()-.5)*box.width*1.5 : (plain ? px*.55+W*.225 : mx)+Math.cos(a)*far*W*.42;
        const fy = near ? my+(Math.random()-.5)*box.height*1.3 : my+Math.sin(a)*far*H*.42;
        const patch = .5+.25*Math.sin(px/size*1.9+1)+.25*Math.sin(py/size*2.6+px/size*.8);
        grains.push({x:px,y:py,dx:fx-px,dy:fy-py,own,wait:.6*patch+.4*Math.random(),
          turn:(Math.random()-.5)*size*2,r:step*(.75+Math.random()*.6),big:1+Math.random()*.8,sway:Math.random()*6.28});
      }
    };
    const fine = Math.max(.85,size/110);
    sow(set(rest.flatMap(letters)),fine,false);
    if (!plain) sow(set(source),fine*2.1,true);
    load();
    for (const [name,value] of was) value ? question.style.setProperty(name,value) : question.style.removeProperty(name);
  }

  // The graphics card moves them, every grain a point; where it cannot, the
  // canvas is drawn on as before.
  const gl = canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true});
  const pen = gl ? null : canvas.getContext('2d');
  let kit = null, count = 0;
  function setup() {
    const made = gl.createProgram();
    for (const [type,text] of [[gl.VERTEX_SHADER,`#version 300 es
in vec4 spot;in vec4 way;in vec2 grow;
uniform vec2 view;uniform float k,now,dots;uniform vec3 ochre,ink;out vec4 c;
void main(){
  float q=clamp((k*1.06-way.x*.45)/.55,0.,1.),e=q*q*(3.-2.*q),loose=1.-e,bend=sin(3.14159*e)*way.y;
  float size=way.z*(1.+(grow.x-1.)*loose)*min(1.,q*5.)*dots,len=max(length(spot.zw),1e-3);
  vec2 p=spot.xy+spot.zw*loose+vec2(-spot.w,spot.z)/len*bend+vec2(sin(now/900.+grow.y),cos(now/1100.+grow.y))*7.*loose;
  gl_Position=vec4(p/view*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  gl_PointSize=max(1.,ceil(size));
  float a=min(1.,size*size/(gl_PointSize*gl_PointSize));
  c=vec4(mix(ochre,ink,way.w>.5?0.:e*e)/255.*a,a);
}`],[gl.FRAGMENT_SHADER,`#version 300 es
precision mediump float;in vec4 c;out vec4 o;void main(){o=c;}`]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s,text);gl.compileShader(s);gl.attachShader(made,s);
    }
    ['spot','way','grow'].forEach((name,i)=>gl.bindAttribLocation(made,i,name));
    gl.linkProgram(made);gl.useProgram(made);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    [[4,0],[4,16],[2,32]].forEach(([n,at],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,at);});
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    const at = name => gl.getUniformLocation(made,name);
    kit = {view:at('view'),k:at('k'),now:at('now'),dots:at('dots')};
    gl.uniform3f(at('ochre'),...OCHRE);gl.uniform3f(at('ink'),...INK);
    load();
  }
  function load() {
    if (!kit || !grains) return;
    const all = new Float32Array(grains.length*10);
    grains.forEach((g,i)=>all.set([g.x,g.y,g.dx,g.dy,g.wait,g.turn,g.r,g.own?1:0,g.big,g.sway],i*10));
    gl.bufferData(gl.ARRAY_BUFFER,all,gl.STATIC_DRAW);
    count = grains.length;
    // Once unseen, so that the first real picture does not have to wait.
    if (k <= 0) {draw(0,.5);gl.clear(gl.COLOR_BUFFER_BIT);}
  }
  function draw(now,k) {
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(kit.view,W,H);gl.uniform1f(kit.k,k);gl.uniform1f(kit.now,now);gl.uniform1f(kit.dots,D);
    gl.drawArrays(gl.POINTS,0,count);
  }
  if (gl) {
    setup();
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();kit = null;});
    canvas.addEventListener('webglcontextrestored',setup);
  }

  function paint(now) {
    frame = 0;
    if (gl) {
      if (k <= 0 || k >= 1 || !kit) return;
      draw(now,k);
      frame = requestAnimationFrame(paint);
      return;
    }
    pen.setTransform(D,0,0,D,0,0);pen.clearRect(0,0,W,H);
    if (k <= 0 || k >= 1) return;
    const trays = TONES.map(()=>[]);
    for (const g of grains) {
      const q = clamp((k*1.06-g.wait*.45)/.55);
      if (!q) continue;
      const e = q*q*(3-2*q), loose = 1-e, bend = Math.sin(Math.PI*e)*g.turn;
      const size = g.r*(1+(g.big-1)*loose)*Math.min(1,q*5), len = Math.hypot(g.dx,g.dy)||1;
      const x = g.x+g.dx*loose-g.dy/len*bend+Math.sin(now/900+g.sway)*7*loose;
      const y = g.y+g.dy*loose+g.dx/len*bend+Math.cos(now/1100+g.sway)*7*loose;
      trays[g.own ? 0 : Math.min(STEPS-1,Math.floor(e*e*STEPS))].push(x-size/2,y-size/2,size);
    }
    trays.forEach((tray,i)=>{
      pen.fillStyle = TONES[i];
      for (let n = 0; n < tray.length; n += 3) pen.fillRect(tray[n],tray[n+1],tray[n+2],tray[n+2]);
    });
    frame = requestAnimationFrame(paint);
  }
  const reset = () => {grains = null;if (k > 0 && k < 1) gather();};
  addEventListener('resize',reset);
  document.fonts.ready.then(reset);
  // Returns how much of the printed question, and of its label, is there.
  return (at,near) => {
    k = clamp(at);
    // Sown ahead of time, in a quiet moment, as the scene draws near.
    if (near && !grains && !sowing) {
      sowing = true;
      (window.requestIdleCallback||setTimeout)(()=>{sowing = false;if (!grains) gather();});
    }
    const on = k > 0 && k < 1;
    if (on && (!grains || W !== stage.clientWidth || H !== stage.clientHeight)) gather();
    canvas.style.visibility = on ? 'visible' : 'hidden';
    canvas.style.opacity = 1-ramp(k,.95,1);
    if (on && !frame) frame = requestAnimationFrame(paint);
    return ramp(k,.9,1);
  };
}
