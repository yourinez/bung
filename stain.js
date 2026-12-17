// What spreads round '선입견' and the sentence it ends up in: bean paste, or
// blood. It starts under the word as that sets, breaks out around the words in
// patches that run together, and goes on creeping while the reader stays.
function makeStain(stage) {
  const canvas = document.createElement('canvas');
  canvas.className = 'bias-stain';
  canvas.setAttribute('aria-hidden','true');
  const gl = canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});
  if (!gl) return null;
  stage.prepend(canvas);
  // Where each patch lies (from the middle, in half screens), how big it gets,
  // when it breaks out, and how far it runs down.
  const PATCHES = [[0,0,1.15,0,.1],[-.5,-.3,.95,.16,.2],[.47,-.36,.8,.24,.1],[-.3,.4,.85,.3,1.5],[.62,.27,1.05,.2,.9],[-.84,.1,.75,.42,.7],
    [.16,.5,.7,.36,2.1],[.9,-.14,.6,.5,.4],[-.14,-.55,.62,.46,.1],[-.72,-.62,.42,.6,.3],[.3,-.72,.36,.66,.2],[.86,.66,.4,.58,1.2]];
  const FRAG = `#version 300 es
precision highp float;
uniform vec2 view;uniform float dpr,grow,time,unit;uniform vec4 patch_[12];uniform float run[12];uniform vec2 words;
out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+17.1;a*=.5;}return s;}
void main(){
  vec2 q=vec2(gl_FragCoord.x,view.y*dpr-gl_FragCoord.y)/dpr-view*.5;
  // The paper leads it here and there.
  vec2 w=vec2(fbm(q/unit*1.5+time*.013),fbm(q/unit*1.5+40.-time*.011))-.47;
  vec2 r=q+w*unit*1.05+(vec2(n(q/unit*9.),n(q/unit*9.+70.))-.5)*unit*.09;
  float f=0.;
  for(int i=0;i<12;i++){
    vec4 b=patch_[i];
    float g=smoothstep(b.w,b.w+.62,grow);
    if(g<=0.)continue;
    vec2 d=r-b.xy;
    // It runs: below the patch the same distance reaches further, in streaks.
    if(d.y>0.)d.y/=1.+run[i]*.65*g*smoothstep(.38,.75,n(vec2(q.x/unit*3.4,float(i)*7.)));
    float R=b.z*g;
    f+=R*R/(dot(d,d)+R*R*.04);
  }
  float e=f-1.,wide=max(fwidth(f),.02);
  float body=smoothstep(-wide,wide,e);
  float seep=smoothstep(-.62,.1,e)*(.55+.45*n(q/unit*5.));
  float lumps=fbm(q/unit*7.+3.),grain=n(q/2.1);
  // Thick in the middle, drawn up at the rim where it dries first.
  float thick=smoothstep(0.,1.4,e),rim=body*(1.-smoothstep(.03,.34,e));
  vec3 c=mix(vec3(.25,.04,.05),vec3(.15,.036,.052),smoothstep(.25,.7,lumps));
  c=mix(c,vec3(.34,.05,.05),smoothstep(.56,.72,n(q/unit*3.+9.))*.5);
  c*=.8+.36*grain*(.4+.6*thick);
  c=mix(c,vec3(.085,.012,.014),rim*.75);
  // A little wet light on the lumps.
  float hgt=thick*.9+lumps*.75;
  float lit=clamp(-dFdx(hgt)*.7+dFdy(hgt),-1.,1.)*unit/14.;
  c+=vec3(.5,.2,.17)*pow(clamp(lit,0.,1.),1.6)*.22*body;
  // It stays low under the words.
  float under=1.-smoothstep(.75,1.5,length(q/words));
  c*=1.-.5*under;
  float a=body*.94;
  vec3 halo=vec3(.2,.02,.018);
  float s=seep*(1.-body)*.5;
  o=vec4(c*a+halo*s,a+s*.8);
}`;
  const shader = (type,source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s,source);gl.compileShader(s);
    if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
    return s;
  };
  let at = null;
  function setup() {
    const program = gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,'#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(program,shader(gl.FRAGMENT_SHADER,FRAG));
    gl.bindAttribLocation(program,0,'p');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {at = null;return;}
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    at = {};
    for (const name of ['view','dpr','grow','time','unit','patch_','run','words']) at[name] = gl.getUniformLocation(program,name);
  }
  setup();
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();at = null;});
  canvas.addEventListener('webglcontextrestored',setup);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let goal = 0, shown = 0, creep = 0, fade = 0, words = [1,1], timer = 0, last = 0;
  function draw() {
    const now = performance.now(), dt = Math.min(200,now-last);
    last = now;
    shown += (goal-shown)*(still.matches ? 1 : 1-Math.exp(-dt/260));
    // Left alone, it keeps on spreading, slower and slower.
    if (goal > .9) creep += (.5-creep)*(1-Math.exp(-dt/9000));
    else creep *= Math.exp(-dt/700);
    const W = canvas.clientWidth, H = canvas.clientHeight, dpr = Math.min(1,devicePixelRatio||1);
    if (!at || !W) return;
    const w = Math.round(W*dpr), h = Math.round(H*dpr);
    if (canvas.width !== w || canvas.height !== h) {canvas.width = w;canvas.height = h;}
    const unit = Math.sqrt(W*H)*.14, tall = W < H*.8;
    gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(at.view,W,H);gl.uniform1f(at.dpr,dpr);gl.uniform1f(at.unit,unit);
    gl.uniform1f(at.grow,shown+creep);gl.uniform1f(at.time,still.matches ? 0 : now/1000);
    gl.uniform2f(at.words,...words);
    gl.uniform4fv(at.patch_,PATCHES.flatMap(([x,y,r,wait])=>[x*W*.5*(tall ? .9 : .86),y*H*.5*(tall ? .62 : .9),r*unit*(tall ? .62 : .66),wait]));
    gl.uniform1fv(at.run,PATCHES.map(p=>p[4]));
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  return (grow,opacity,box) => {
    goal = grow;fade = opacity;words = box;
    const on = grow > 0 && opacity > 0;
    canvas.style.visibility = on ? 'visible' : 'hidden';
    canvas.style.opacity = opacity;
    if (on && !timer) {last = performance.now();draw();timer = setInterval(draw,33);}
    if (!on && timer) {clearInterval(timer);timer = 0;shown = creep = 0;}
  };
}
