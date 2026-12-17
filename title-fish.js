// The pastries round the 1부 title, all drawn by the graphics card in one go.
// Each used to be a picture under a paint filter of its own, worked out again
// for every frame it appeared or moved in. The pictures are still on the page,
// unseen, and say where each pastry is and whether the mouse is on it.
// The look is that of the chosen pastry's own field (makeTraces in script.js).
window.makeTitleFish=(field,still)=>{
  const cv=document.createElement('canvas');cv.className='title-fish';cv.setAttribute('aria-hidden','true');
  const g=cv.getContext('webgl2',{premultipliedAlpha:true,antialias:false});
  if(!g)return null;
  const VS=`#version 300 es
in vec2 p;uniform vec2 uView,uAt,uSize;uniform mat2 uM;out vec2 loc,q;
void main(){vec2 s=uSize*.5+4.;loc=p*s+uSize*.5;q=uAt+uM*(p*s);gl_Position=vec4(q/uView*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`;
  const FS=`#version 300 es
precision highp float;in vec2 loc,q;out vec4 o;
uniform sampler2D uPhoto;uniform vec2 uSize,uSeed;uniform float uLaid,uBoil,uTick,uLod,uAlpha;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*noise(p)+.28*noise(p*2.03+7.1)+.14*noise(p*4.1+3.7)+.08*noise(p*8.3+1.3);}
void main(){
  vec2 l=loc+(vec2(noise(loc/45.+uTick*13.1),noise(loc/45.+7.+uTick*9.7))-.5)*2.*uBoil,uv=l/uSize;
  vec2 in_=step(vec2(0),uv)*step(uv,vec2(1));
  vec4 c=texture(uPhoto,uv,-.4)*in_.x*in_.y;
  if(c.a<.004)discard;
  vec3 t=c.rgb/c.a;
  t=mix(vec3(dot(t,vec3(.2126,.7152,.0722))),t,.62);t=(t-.5)*.95+.5;
  float a=c.a;
  // Painted in: pigment appears in patches and thickens into the shape.
  if(uLaid<1.)a*=clamp(2.2*fbm(loc/75.+uSeed)-2.+3.1*uLaid,0.,1.);
  // A slight wear along the outline.
  float band=1.-smoothstep(.55,.98,textureLod(uPhoto,uv,uLod).a);
  a*=mix(1.,clamp(1.6-1.4*noise(loc/11.+uTick*5.3),0.,1.),band*step(.05,uBoil));
  a*=uAlpha;o=vec4(t*a,a);
}`;
  let U=null,dead=false;
  function setup(){
    const p=g.createProgram();
    for(const [type,src] of [[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,FS]]){const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);g.attachShader(p,s);}
    g.linkProgram(p);
    if(!g.getProgramParameter(p,g.LINK_STATUS)){dead=true;console.warn(g.getProgramInfoLog(p));return;}
    g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);
    const a=g.getAttribLocation(p,'p');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
    g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
    U=n=>U[n]??=g.getUniformLocation(p,n);
  }
  setup();if(dead)return null;
  field.after(cv);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();U=null;sheets.clear();});
  cv.addEventListener('webglcontextrestored',setup);
  // One texture for each picture, sent over before the title is reached.
  const sheets=new Map(),copies=new Map(),aniso=g.getExtension('EXT_texture_filter_anisotropic');
  function sheet(item){
    const key=item.photoKey();
    if(!key)return null;
    if(sheets.has(key))return sheets.get(key);
    let el=item.node;
    if(el.tagName==='IMG'){
      // A copy of its own: opened from disk, the one on the page cannot be read.
      let c=copies.get(key);
      if(!c){c=new Image();copies.set(key,c);c.src=el.getAttribute('src');c.onload=()=>sheet(item);}
      if(!c.complete||!c.naturalWidth)return null;
      el=c;
    }
    const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    try{g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,el);}catch(e){dead=true;hide();return null;}
    g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
    if(aniso)g.texParameterf(g.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);
    const s={t,w:el.naturalWidth||el.width};sheets.set(key,s);return s;
  }
  let list=null,boil=0,raf=0,last='';
  function draw(now,force){
    if(!U||!list)return;
    const W=cv.clientWidth,H=cv.clientHeight;if(!W||!H)return;
    const D=Math.min(2,devicePixelRatio||1,Math.sqrt(5.2e6/(W*H))),w=Math.round(W*D),h=Math.round(H*D);
    const box=cv.getBoundingClientRect(),f=field.getBoundingClientRect();
    const set=list.map(({item,laid,alpha},i)=>{
      const m=new DOMMatrix(getComputedStyle(item.node).transform),sw=item.node.offsetWidth,sh=item.node.offsetHeight;
      return {item,laid,alpha,m,sw,sh,x:f.left-box.left+item.node.offsetLeft+sw/2+m.e,y:f.top-box.top+item.node.offsetTop+sh/2+m.f,
        // Redrawn three times a second, a little out of step with each other.
        tick:still.matches?0:Math.floor((now+i*61)/333)%24};
    }).filter(s=>s.alpha>0&&s.laid>0&&s.x+s.sw>0&&s.x-s.sw<W&&s.y+s.sh>0&&s.y-s.sh<H);
    const key=w+','+h+','+boil.toFixed(2)+set.map(s=>[s.x.toFixed(1),s.y.toFixed(1),s.sw,s.m.a.toFixed(4),s.m.b.toFixed(4),s.laid.toFixed(3),s.alpha.toFixed(3),s.tick,s.item.photoKey()]).join();
    if(!force&&key===last)return;last=key;
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
    g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.uniform2f(U('uView'),W,H);
    for(const s of set){
      const pic=sheet(s.item);if(!pic)continue;
      g.bindTexture(g.TEXTURE_2D,pic.t);
      g.uniform2f(U('uAt'),s.x,s.y);g.uniform2f(U('uSize'),s.sw,s.sh);g.uniformMatrix2fv(U('uM'),false,[s.m.a,s.m.b,s.m.c,s.m.d]);
      g.uniform2f(U('uSeed'),s.item.grain*3.7+3,s.item.grain*1.9);g.uniform1f(U('uLaid'),s.laid);g.uniform1f(U('uAlpha'),s.alpha);
      g.uniform1f(U('uBoil'),still.matches?0:boil);g.uniform1f(U('uTick'),s.tick);g.uniform1f(U('uLod'),Math.max(0,Math.log2(pic.w/s.sw*5)));
      g.drawArrays(g.TRIANGLE_STRIP,0,4);
    }
  }
  function loop(now){raf=0;if(!list)return;draw(now);raf=requestAnimationFrame(loop);}
  function hide(){if(!list&&cv.style.visibility==='hidden')return;list=null;last='';cv.style.visibility='hidden';cancelAnimationFrame(raf);raf=0;}
  hide();cv.style.visibility='hidden';
  return {
    // Whether the pastries are in hand; if not, the pictures show themselves.
    ready:items=>!dead&&!!U&&items.every(i=>sheet(i)),
    warm(items){
      const todo=items.filter(i=>i.photoKey()&&!sheets.has(i.photoKey()));
      const next=()=>{const i=todo.shift();if(!i||dead||!U)return;sheet(i);(window.requestIdleCallback||setTimeout)(next);};next();
    },
    set(shown,amount){if(!shown)return hide();list=shown;boil=amount;cv.style.visibility='visible';draw(performance.now());if(!raf)raf=requestAnimationFrame(loop);}
  };
};
