// '귀천' melting into '선입견', drawn on the graphics card. The same ink as the
// SVG filters either side of it (#ink-head in script.js), which are far too
// slow to recompute while a headline boils. The canvas fades in over the old
// word at rest, plays the change, and fades out over the new one at rest.
function makeTurnMelt(stage, drops) {
  const canvas = document.createElement('canvas');
  canvas.className = 'ink-melt';
  canvas.setAttribute('aria-hidden','true');
  const gl = canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});
  if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  stage.querySelector('.bias-result').after(canvas);
  const COUNT = drops.length;
  const HEAD = `#version 300 es
precision highp float;
uniform sampler2D words,noise;
uniform vec2 view,box;uniform float scale,size,swell,sigma,run,flow,sheet;uniform vec2 show;
out vec4 o;
// One value of the paper's noise, turning slowly into another.
vec2 grain(vec2 p,float per,float lod){
  vec2 u=p*per/8.;
  vec4 a=textureLod(noise,u+vec2(.13,.61),lod);vec4 b=textureLod(noise,u+vec2(.57,.29),lod);
  return (a.xy-.5)*cos(flow)+(b.zw-.5)*sin(flow);
}
float word(vec2 p,float lod){
  vec2 t=textureLod(words,p/box+.5,lod).xy*show;
  return 1.-(1.-t.x)*(1.-t.y);
}
`;
  // The pool, blurred: small, since nothing in it is sharp.
  const POOL = HEAD+`
uniform vec4 drop[${COUNT}];
void main(){
  vec2 p=(gl_FragCoord.xy*scale-view*.5)/swell;
  float wide=sqrt(sigma*sigma+size*size*.0036),sum=0.,halo=0.,all=0.;
  float l1=log2(max(1.,sigma*sheet*.7)),l2=log2(max(1.,wide*sheet*.8));
  for(int i=0;i<16;i++){
    float k=(float(i)+.5)/16.,r=sqrt(-2.*log(1.-k*.93)),a=float(i)*2.39996;
    vec2 d=vec2(cos(a),sin(a))*r;
    vec2 q=p+d*sigma*.85;
    sum+=word(q+grain(q,.0145,4.)*run,l1);
    vec2 z=p+d*wide*.85;
    halo+=word(z+grain(z,.0145,4.)*run,l2);
  }
  sum/=16.;halo/=16.;
  vec2 m=p+grain(p,.0145,4.4)*run*.8;
  float soft=max(sigma,1.),rest=1.;
  for(int i=0;i<${COUNT};i++){
    vec4 b=drop[i];
    if(b.z<.5)continue;
    float g=smoothstep(b.z+soft*1.4,b.z-soft*1.4,length(m-b.xy))*min(1.,b.z*b.z/(soft*soft)*1.3);
    rest*=1.-g;
  }
  o=vec4(1.-(1.-sum)*rest,1.-(1.-halo)*rest,0.,1.);
}`;
  const INK = HEAD+`
uniform sampler2D pool;uniform vec3 tone;uniform float slope,cut;
void main(){
  vec2 at=gl_FragCoord.xy*scale-view*.5,p=at/swell;
  vec2 u=gl_FragCoord.xy*scale/view;
  vec2 fray=(textureLod(noise,at*.11/8.,1.5).xy-.5)*size*.05*(1.-.65*smoothstep(2.,9.,sigma))+grain(at+400.,.012,2.)*size*.09;
  vec2 f=texture(pool,u+fray*swell/view).xy;
  // Where it is hardly melting the letters are read directly, still sharp.
  float near=smoothstep(2.,7.,sigma),a=f.x;
  if(near<1.){
    vec2 q=p+fray;q+=grain(q,.0145,4.)*run;
    float s=max(1.4,sigma*.9),l=log2(max(1.,s*sheet*.7));
    float c=word(q,l)*.28+.18*(word(q+vec2(s,0.),l)+word(q-vec2(s,0.),l)+word(q+vec2(0.,s),l)+word(q-vec2(0.,s),l));
    a=mix(c,max(c,a),near);
    if(near>0.)a=mix(c,f.x,near);
  }
  float edge=clamp(a*slope+cut,0.,1.);
  // Pooled darker here and there, and seeping a little.
  float damp=textureLod(noise,at*.027/8.+vec2(.31,.77),0.).z;
  float dark=clamp(2.*damp-.88,0.,1.)*edge;
  float halo=clamp(f.y,0.,1.)*.34*(1.-edge);
  vec3 c=mix(tone,vec3(.16,.02,.01),dark);
  o=vec4(c*edge+tone*halo,edge+halo);
}`;
  function program(source) {
    const made = gl.createProgram();
    for (const [type,text] of [[gl.VERTEX_SHADER,'#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],[gl.FRAGMENT_SHADER,source]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s,text);gl.compileShader(s);
      if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
      gl.attachShader(made,s);
    }
    gl.bindAttribLocation(made,0,'p');gl.linkProgram(made);
    const at = {};
    for (let i = 0, n = gl.getProgramParameter(made,gl.ACTIVE_UNIFORMS) || 0; i < n; i++) {
      const name = gl.getActiveUniform(made,i).name.replace('[0]','');
      at[name] = gl.getUniformLocation(made,name);
    }
    return gl.getProgramParameter(made,gl.LINK_STATUS) ? {made,at} : null;
  }
  const texture = (wrap,min) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,t);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,min);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    return t;
  };
  // Tiling gradient noise, as feTurbulence makes it: eight cells across.
  function paper() {
    const N = 256, out = new Float32Array(N*N*4);
    let seed = 7;
    const rnd = () => (seed = seed*16807%2147483647)/2147483647;
    for (let c = 0; c < 4; c++) for (let o = 0; o < 3; o++) {
      const cells = 8<<o, grads = Array.from({length:cells*cells},()=>{const a = rnd()*Math.PI*2;return [Math.cos(a),Math.sin(a)];});
      const dot = (ix,iy,x,y) => {const g = grads[(iy%cells)*cells+ix%cells];return g[0]*x+g[1]*y;};
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = x/N*cells, v = y/N*cells, i = Math.floor(u), j = Math.floor(v), fx = u-i, fy = v-j;
        const sx = fx*fx*(3-2*fx), sy = fy*fy*(3-2*fy);
        const top = dot(i,j,fx,fy)*(1-sx)+dot(i+1,j,fx-1,fy)*sx, low = dot(i,j+1,fx,fy-1)*(1-sx)+dot(i+1,j+1,fx-1,fy-1)*sx;
        out[(y*N+x)*4+c] += (top*(1-sy)+low*sy)*.5/(1<<o);
      }
    }
    for (let i = 0; i < out.length; i++) out[i] += .5;
    return out;
  }
  let kit = null;
  function setup() {
    const pool = program(POOL), ink = program(INK);
    if (!pool || !ink) {kit = null;return;}
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    const noise = texture(gl.REPEAT,gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,256,256,0,gl.RGBA,gl.FLOAT,paper());gl.generateMipmap(gl.TEXTURE_2D);
    const words = texture(gl.CLAMP_TO_EDGE,gl.LINEAR_MIPMAP_LINEAR);
    const field = texture(gl.CLAMP_TO_EDGE,gl.LINEAR), frame = gl.createFramebuffer();
    kit = {pool,ink,noise,words,field,frame};
    cut = null;
  }
  // Both words exactly where the page sets them, one per colour channel.
  let cut = null;
  function setType(size) {
    const W = stage.clientWidth, H = stage.clientHeight, sheet = Math.min(2,devicePixelRatio||1);
    const old = document.createElement('div'), next = document.createElement('p');
    old.className = 'rank-morph';old.innerHTML = '<span>귀천</span>';
    next.className = 'bias-result';next.textContent = '선입견';
    old.style.setProperty('--rank-size',`${size}px`);old.style.setProperty('--rank-weight',850);
    next.style.fontSize = `${size}px`;
    for (const node of [old,next]) {node.style.visibility = 'hidden';node.style.filter = 'none';stage.append(node);}
    const base = stage.getBoundingClientRect(), range = document.createRange();
    const bw = Math.ceil(size*4.4), bh = Math.ceil(size*2.6);
    const page = document.createElement('canvas'), pen = page.getContext('2d');
    page.width = Math.ceil(bw*sheet);page.height = Math.ceil(bh*sheet);
    pen.fillRect(0,0,page.width,page.height);
    pen.scale(sheet,sheet);pen.globalCompositeOperation = 'lighter';
    [old.firstChild.firstChild,next.firstChild].forEach((text,c) => {
      const style = getComputedStyle(text.parentElement);
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      pen.fillStyle = c ? '#0f0' : '#f00';
      for (let i = 0; i < text.length; i++) {
        range.setStart(text,i);range.setEnd(text,i+1);
        const r = range.getBoundingClientRect();
        pen.fillText(text.data[i],r.left-base.left-W/2+bw/2,r.top-base.top-H/2+bh/2+pen.measureText(text.data[i]).fontBoundingBoxAscent);
      }
    });
    old.remove();next.remove();
    gl.bindTexture(gl.TEXTURE_2D,kit.words);
    // Upside down, as the card counts from the bottom.
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,page);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    gl.generateMipmap(gl.TEXTURE_2D);
    const dpr = Math.min(1.5,devicePixelRatio||1);
    canvas.width = Math.round(W*dpr);canvas.height = Math.round(H*dpr);
    const fw = Math.ceil(W/2), fh = Math.ceil(H/2);
    gl.bindTexture(gl.TEXTURE_2D,kit.field);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,fw,fh,0,gl.RGBA,gl.HALF_FLOAT,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,kit.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,kit.field,0);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    cut = {W,H,size,dpr,sheet,box:[bw,bh],fw,fh};
  }
  const clamp = v => Math.max(0,Math.min(1,v));
  const ramp = (v,a,b) => {const t = clamp((v-a)/(b-a));return t*t*(3-2*t);};
  const mix = (a,b,k) => a+(b-a)*k;
  const GOLD = [232,188,85], RED = [222,52,36];
  const shift = new Float32Array(COUNT*4);
  function draw(x, flow) {
    const {W,H,size,dpr,sheet,box,fw,fh} = cut, small = W < 650;
    const energy = Math.sin(clamp(x)*Math.PI), pool = Math.pow(Math.max(0,energy),.8);
    const burst = ramp(x,.22,.6), fall = 1-ramp(x,.62,.94);
    drops.forEach(([deg,out,wide],i) => {
      const a = deg*Math.PI/180, far = out*(.25+.75*burst)*(small ? .8 : 1)*size;
      shift.set([Math.cos(a)*far,-Math.sin(a)*far*.8,wide*size*.8*burst*fall,0],i*4);
    });
    const red = ramp(x,.04,.42), edge = Math.min(1,energy*3);
    gl.disable(gl.BLEND);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,kit.words);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,kit.noise);
    for (const [{made,at},target,w,h,scale] of [[kit.pool,kit.frame,fw,fh,W/fw],[kit.ink,null,canvas.width,canvas.height,1/dpr]]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.viewport(0,0,w,h);gl.useProgram(made);
      gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,target ? null : kit.field);
      gl.uniform1i(at.words,0);gl.uniform1i(at.noise,1);if (at.pool) gl.uniform1i(at.pool,2);
      gl.uniform2f(at.view,W,H);gl.uniform2f(at.box,...box);gl.uniform1f(at.scale,scale);gl.uniform1f(at.sheet,sheet);
      gl.uniform1f(at.size,size);gl.uniform1f(at.swell,1+(small ? .12 : .4)*energy);
      gl.uniform1f(at.sigma,size*.1*pool);gl.uniform1f(at.run,size*.86*pool);gl.uniform1f(at.flow,flow);
      gl.uniform2f(at.show,1-ramp(x,.5,.74),ramp(x,.26,.5));
      if (at.drop) gl.uniform4fv(at.drop,shift);
      if (at.tone) {
        gl.uniform3f(at.tone,...GOLD.map((v,i)=>mix(v,RED[i],red)/255));
        gl.uniform1f(at.slope,mix(7,11,edge));gl.uniform1f(at.cut,mix(-2.7,-3.5,edge));
      }
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
  }
  setup();
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();kit = null;hide();});
  canvas.addEventListener('webglcontextrestored',setup);
  document.fonts.ready.then(()=>{cut = null;});
  // x runs from -.09 (the old word at rest) to 1.1 (the new one).
  const FROM = -.09, TO = 1.1;
  let goal = FROM, x = FROM, frame = 0, last = 0, flow = 0, type = 0;
  function hide() {
    cancelAnimationFrame(frame);frame = 0;
    canvas.style.visibility = 'hidden';stage.classList.remove('is-melting');
  }
  function tick(now) {
    const dt = Math.min(60,now-last);
    last = now;
    // The wheel moves in steps; the ink catches up with it evenly.
    x += (goal-x)*(1-Math.exp(-dt/130));
    if (Math.abs(goal-x) < .0005) x = goal;
    flow += dt/1000*(.55+.75*Math.sin(clamp(x)*Math.PI));
    if (x <= FROM || x >= TO) {hide();return;}
    // The type is thrown away when the fonts arrive or the card comes back,
    // which can be in the middle of this.
    if (!kit) {hide();return;}
    if (!cut) setType(type);
    const seen = Math.min(ramp(x,FROM,0),1-ramp(x,1,TO));
    draw(x,flow);
    canvas.style.visibility = 'visible';canvas.style.opacity = seen;
    stage.classList.toggle('is-melting',seen >= 1);
    frame = requestAnimationFrame(tick);
  }
  // Returns false when the card cannot do it and the filters have to.
  return (at, size, near) => {
    if (!kit) return false;
    type = size;
    // Everything is made ready a little ahead, so nothing stalls on the way in.
    if (near && (!cut || cut.size !== size || cut.W !== stage.clientWidth || cut.H !== stage.clientHeight)) {setType(size);draw(.5,flow);}
    goal = Math.max(FROM,Math.min(TO,at));
    // Far past either end the rest of the scene has moved on.
    if (!near || at < -.25 || at > 1.2) {x = goal;hide();return true;}
    if (!frame && goal !== x) {last = performance.now();frame = requestAnimationFrame(tick);}
    return true;
  };
}
