// The stall on the light page: three painted layers (ground and far posts, the
// tent, the near post) so that the tent alone can come down. Everything
// follows the scroll, and goes back up with it.
(()=>{
  const art=document.querySelector('.stall-art');
  if(!art)return;
  const scene=art.closest('.stall-day'), copy=scene.querySelector('.stall-copy p'), last=scene.querySelector('.stall-last');
  const clamp=v=>Math.max(0,Math.min(1,v)), ramp=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
  const still=matchMedia('(prefers-reduced-motion:reduce)');
  const photo=new Image();
  let gl=null, flat=null, U={}, ready=false, beat=0, timer=0, seen='';
  const FRAG=`precision highp float;
varying vec2 v;uniform sampler2D t;uniform float k,soak,dim,beat;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec4 layer(vec2 p,float i){
  if(p.x<.002||p.x>.998||p.y<.003||p.y>.997)return vec4(0.);
  return texture2D(t,vec2(p.x,(p.y+i)/3.));
}
vec4 over(vec4 a,vec4 b){return a+b*(1.-a.a);}
void main(){
  vec2 p=v;
  // redrawn by hand, a few times a second
  vec2 w=vec2(n(p*vec2(46.,26.)+beat*17.3),n(p*vec2(46.,26.)+31.+beat*11.7))-.5;
  p+=w*vec2(.0026,.0046);
  float grain=n(v*vec2(420.,233.)), cloud=n(v*vec2(13.,7.))*.65+n(v*vec2(41.,23.))*.35;

  // the tent: its poles give way one after another, the cloth folds up
  const float base=.755, top=.095;
  float hh=(base-p.y)/(base-top), out_=max(hh,0.);
  float side=clamp((p.x-.27)/.47,0.,1.);
  float give=smoothstep(0.,1.,clamp(k*1.75-.75*side-.12*n(vec2(p.x*9.,3.)),0.,1.));
  float tall=mix(1.,.15+.11*n(vec2(p.x*14.,7.))+.05*n(vec2(p.x*40.,2.)),give);
  float s=out_/tall;
  float fold=sin(s*21.+n(vec2(p.x*8.,1.))*5.);
  vec2 q;
  q.x=.5+(p.x-.5+(.085*give*(1.-give)*4.*.5+.03*give)*s)/(1.+.2*give*(1.-.45*s));
  q.x+=fold*.012*give*min(s*3.,1.);
  q.y=hh>0.?base-(s+sin(p.x*70.+s*6.)*.035*give*min(s*4.,1.))*(base-top):p.y;
  vec4 tent=layer(q,1.);
  vec3 c=tent.rgb/max(tent.a,.001);
  float lum=dot(c,vec3(.3,.59,.11));
  // the lamp goes out first
  float off=smoothstep(.0,.22,k);
  float lit=smoothstep(.42,.7,lum)*smoothstep(.05,.2,c.r-c.b);
  c=mix(c,vec3(lum)*vec3(.93,.89,.83),lit*off*.78);
  c*=1.-.10*off;
  c*=1.+give*(.17*fold-.06);
  tent.rgb=clamp(c,0.,1.)*tent.a;
  // then what is left soaks away into the paper
  float go=smoothstep(.62,1.,k);
  float keep=1.-smoothstep(go*1.5-.5,go*1.5,cloud*.75+grain*.25);
  tent*=go>0.?1.-keep:1.;

  vec4 ground=layer(p,0.), near=layer(p,2.);
  float gray=dot(ground.rgb,vec3(.3,.59,.11));
  float post=smoothstep(.55,.42,gray/max(ground.a,.01));
  ground.rgb=mix(ground.rgb,vec3(gray)*vec3(1.,.985,.965),off*.7*(1.-post));
  ground*=1.-.35*off*(1.-post);
  // the near post loses the tent's red and the lamp's glow with them
  float ng=dot(near.rgb,vec3(.3,.59,.11));
  near.rgb=mix(near.rgb,min(vec3(ng)*vec3(1.03,1.,.95),near.a),off*.9);
  vec4 o=over(near,over(tent,ground));
  // soaks in all over at once, never from an edge
  float a=smoothstep(0.,1.,clamp(soak*1.6-.6*(cloud*.7+grain*.3),0.,1.));
  gl_FragColor=o*a*dim;
}`;
  function setup(){
    gl=art.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
    if(!gl){flat=art.getContext('2d');return;}
    const make=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));return s;};
    const prog=gl.createProgram();
    gl.attachShader(prog,make(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}'));
    gl.attachShader(prog,make(gl.FRAGMENT_SHADER,FRAG));
    gl.linkProgram(prog);gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo);
    for(const [n,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,n,v);
    for(const n of ['k','soak','dim','beat'])U[n]=gl.getUniformLocation(prog,n);
  }
  function draw(){
    if(!ready)return;
    const vh=innerHeight, r=scene.getBoundingClientRect();
    const near=r.top<vh*1.1&&r.bottom>-vh*.1;
    if(near&&!timer&&!still.matches)timer=setInterval(()=>{beat=(beat+1)%3;draw();},330);
    if(!near){clearInterval(timer);timer=0;return;}
    const dpr=Math.min(devicePixelRatio||1,2), w=Math.round(Math.min(art.clientWidth*dpr,1500)), h=Math.round(w*833/1500);
    if(art.width!==w||art.height!==h){art.width=w;art.height=h;seen='';}
    const on=-r.top/vh, body=copy.getBoundingClientRect(), end=last.getBoundingClientRect();
    const soak=still.matches?1:clamp((on+.72)/.6);
    // paler while the copy crosses it, back to itself for the last sentence
    const cross=ramp(body.top,vh*.86,vh*.6)*(1-ramp(body.bottom,vh*.42,vh*.2));
    const dim=1-.5*cross;
    // from the moment the last sentence has come to rest
    const t=on-LAND(), k=ramp(t,0,.95)*.35+clamp(t/.95)*.65;
    const key=[soak.toFixed(3),dim.toFixed(3),k.toFixed(4),beat,w].join();
    if(key===seen)return;
    seen=key;
    if(gl){
      gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(U.k,k);gl.uniform1f(U.soak,soak);gl.uniform1f(U.dim,dim);gl.uniform1f(U.beat,beat);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }else{
      flat.clearRect(0,0,w,h);
      for(let i=0;i<3;i++){flat.globalAlpha=soak*dim*(i===1?1-k:1);flat.drawImage(photo,0,i*833,1500,833,0,0,w,h);}
    }
  }
  // Where the last sentence stops rising: its place in the scene less the
  // height on screen at which it rests.
  function LAND(){return (copy.parentElement.offsetTop+copy.parentElement.offsetHeight-parseFloat(getComputedStyle(last).top))/innerHeight;}
  photo.onload=()=>{setup();ready=true;draw();};
  photo.src='images/stall-layers.webp';
  addEventListener('scroll',draw,{passive:true});
  addEventListener('resize',draw);
})();
