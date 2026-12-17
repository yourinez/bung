// Where they can go: a shop comes up out of the ground with the first line, and
// a stall is put up beside it with the second. Same paint as the stall before
// (stall.js), whose tent came down; here it goes up. Four layers in one picture:
// the shop's ground, the shop, the stall's ground, the tent.
// Then the page holds, and a dark disc goes with the pointer: where it lies the
// paintings turn white, and who works there, and for what rent, can be read on
// them. Until a pointer moves (and on a touch screen) the scroll carries it from
// the one to the other.
// Choose one, or simply scroll on, and the disc opens until it is the page: the
// white painting moves over to the right and that person's story is told beside
// it, then the other's. At the end the dark draws in again, to nothing.
// While the shop's rent is reckoned, the shop turns into the pastries it takes to
// pay it: 1,500,000 won at three for 2,000 is 2,250, ten to each one drawn.
(()=>{
  const art=document.querySelector('.pair-art');
  if(!art)return;
  const scene=document.querySelector('.pair-scene'), lines=[...scene.querySelectorAll('.place-copy > p')];
  const still=matchMedia('(prefers-reduced-motion:reduce)'), clamp=v=>Math.max(0,Math.min(1,v));
  const photo=new Image(), up=[0,0], LONG=[1900,2100];
  let gl=null, flat=null, U={}, ready=false, beat=0, timer=0, frame=0, last=0;
  const FRAG=`precision highp float;
varying vec2 v;uniform sampler2D t;uniform float r,beat,kind,moving;uniform vec4 disc;uniform float size,fade,pastry,only,gild,ebb;uniform vec4 pool;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.52+n(p*2.03+7.1)*.27+n(p*4.1+3.7)*.14+n(p*8.3+1.9)*.07;}
vec4 layer(vec2 p,float i){
  if(p.x<.002||p.x>.998||p.y<.003||p.y>.997)return vec4(0.);
  return texture2D(t,vec2(p.x,(p.y+i)/4.));
}
vec4 over(vec4 a,vec4 b){return a+b*(1.-a.a);}
void main(){
  // How far inside the disc, whose rim is drawn by hand like the rest.
  vec2 to=gl_FragCoord.xy-disc.xy;
  float turn=atan(to.y,to.x),rim=disc.z*(1.+.012*(n(vec2(turn*2.6+9.,beat*7.))-.5)+.006*(n(vec2(turn*9.+30.,beat*5.))-.5));
  float in_=disc.z<1.?0.:1.-smoothstep(rim-1.2*size,rim+.8*size,length(to));
  if(kind>1.5){
    float g=n(gl_FragCoord.xy/size/1.4)*.6+n(gl_FragCoord.xy/size/46.)*.8;
    vec3 dark=vec3(.105,.078,.066)+(g-.7)*.03;
    if(ebb<=0.){gl_FragColor=vec4(dark,1.)*in_;return;}
    // The end of it: the dark goes as the pastry of the first part came
    // (script.js), backwards. It draws in by tongues, breaks up into grains of
    // every size, and leaves specks and a thin brown wash that dries last.
    float P=1.-ebb;
    vec2 q=gl_FragCoord.xy/size,d=(q-pool.xy)/pool.z;
    float far=length(d);vec2 way=d/max(far,1e-3);
    float tongue=fbm(way*1.6+4.2)*.7+fbm(way*4.3+9.1)*.3;
    float reach=mix(-.12,2.1,pow(P,1.35))*(.5+tongue);
    float clump=fbm(q/70.+3.3)-.5;
    float dens=(reach-far)/(.22+max(reach,0.)*.5)+clump*.6+smoothstep(.8,.98,P)*1.5;
    dens=clamp(dens,0.,1.)*smoothstep(0.,.1,P);
    float gn=.4*n(q/4.6)+.35*n(q/11.+11.)+.25*n(q/28.+5.);
    float jit=(n(q/4.+beat*7.31)-.5)*.2;
    float grains=smoothstep(0.,.06,dens*1.12-gn+jit-.06);
    float sp=n(q/3.6+40.)*.65+n(q/1.6+12.)*.35;
    float specks=smoothstep(.79,.82,sp*(.75+.5*n(q/40.+2.)))*smoothstep(0.,.3,reach*1.5+.16-far)*smoothstep(0.,.22,P);
    float wet=reach*1.2+.1-far+clump*.5+(n(q/9.)-.5)*.05;
    float wash=smoothstep(0.,.05,wet)*(.13+.12*smoothstep(.12,0.,wet)+.1*(fbm(q/26.)-.5))*smoothstep(0.,.4,P);
    float a=max(grains,specks*.85);
    vec3 c=mix(vec3(.235,.145,.085),dark,smoothstep(.05,.6,dens));
    c*=.94+.12*n(q/34.+2.);
    float all=a+wash*(1.-a);
    gl_FragColor=vec4(c*a+vec3(.36,.23,.13)*wash*(1.-a),all);
    return;
  }
  vec2 p=v;
  vec2 w=vec2(n(p*vec2(34.,25.)+beat*17.3),n(p*vec2(34.,25.)+31.+beat*11.7))-.5;
  p+=w*vec2(.0034,.0046);
  float grain=n(v*vec2(310.,225.)), cloud=n(v*vec2(10.,7.))*.65+n(v*vec2(30.,22.))*.35;
  vec4 ground=layer(p,kind*2.),thing;
  float off;
  if(kind<.5){
    // The shop, whole, pushed up through the line it stands on.
    float foot=p.x<.593?mix(.738,.768,clamp((p.x-.31)/.283,0.,1.)):mix(.768,.738,clamp((p.x-.593)/.125,0.,1.));
    foot+=(n(vec2(p.x*38.,3.+beat))-.5)*.012*(1.-smoothstep(.9,1.,r))+.2*smoothstep(.86,1.,r);
    vec2 q=p-vec2(sin(r*95.)*.0016*moving,(1.-r)*.70);
    thing=layer(q,1.)*(1.-smoothstep(foot-.004,foot+.004,p.y));
    off=1.-smoothstep(.84,1.,r);
    // It wears away between the pastries that are coming out of it.
    float due=.1+.56*clamp((.775-p.y)/.5,0.,1.)+.07*sin(p.x*11.+1.)+.05*sin(p.x*23.+p.y*9.);
    thing*=1.-smoothstep(due+.09+.05*grain,due+.25+.05*grain,pastry*1.2);
  }else{
    // The tent, from a heap: its poles are set one after another.
    float k=1.-r;
    const float base=.775,top=.09;
    float hh=(base-p.y)/(base-top),out_=max(hh,0.);
    float side=clamp((p.x-.18)/.64,0.,1.);
    float give=smoothstep(0.,1.,clamp(k*1.75-.75*side-.12*n(vec2(p.x*7.,3.)),0.,1.));
    float tall=mix(1.,.15+.11*n(vec2(p.x*10.,7.))+.05*n(vec2(p.x*29.,2.)),give);
    float s=out_/tall,fold=sin(s*21.+n(vec2(p.x*6.,1.))*5.);
    vec2 q;
    q.x=.5+(p.x-.5+(.17*give*(1.-give)+.03*give)*s)/(1.+.2*give*(1.-.45*s));
    q.x+=fold*.015*give*min(s*3.,1.);
    q.y=hh>0.?base-(s+sin(p.x*52.+s*6.)*.035*give*min(s*4.,1.))*(base-top):p.y;
    thing=layer(q,3.);
    vec3 c=thing.rgb/max(thing.a,.001);
    c*=1.+give*(.17*fold-.06);
    thing.rgb=clamp(c,0.,1.)*thing.a;
    float go=smoothstep(.62,1.,k);
    thing*=go>0.?smoothstep(go*1.5-.5,go*1.5,cloud*.75+grain*.25):1.;
    off=smoothstep(.0,.2,k);
  }
  // The lamp is lit once it stands.
  vec3 c=thing.rgb/max(thing.a,.001);
  float lum=dot(c,vec3(.3,.59,.11)),lit=smoothstep(.42,.7,lum)*smoothstep(.05,.2,c.r-c.b);
  c=mix(c,vec3(lum)*vec3(.93,.89,.83),lit*off*.78)*(1.-.1*off);
  thing.rgb=clamp(c,0.,1.)*thing.a;
  float gray=dot(ground.rgb,vec3(.3,.59,.11));
  ground.rgb=mix(ground.rgb,vec3(gray)*vec3(1.,.985,.965),off*.7);
  ground*=smoothstep(0.,1.,clamp(min(r*4.,1.)*1.6-.6*(cloud*.7+grain*.3),0.,1.))*(1.-.3*off);
  vec4 plain=over(thing,ground);
  // Under the disc: white paint, with only a trace of the drawing left in it.
  float ink=dot(thing.rgb/max(thing.a,.001),vec3(.3,.59,.11));
  vec3 white=mix(vec3(.975,.96,.93),vec3(GOLD),gild)*mix(.80,1.,smoothstep(.08,.5,ink));
  vec4 turned=over(vec4(white*thing.a,thing.a),vec4(mix(vec3(.80,.77,.73),vec3(.80,.64,.38),gild),1.)*ground.a*.2);
  gl_FragColor=mix(plain*(1.-only),turned,in_)*fade;
}`;
  // The pastries. Each has its place in the shop's outline and takes on the light
  // or shade painted there, so that awning and windows can still be made out.
  // The yellow everything takes on once the dark is the page.
  const GOLD='.93,.82,.58';
  // When each part of the shop gives way: from the ground up, in uneven waves.
  // The same sum is done in the shader for the wall behind.
  const start=(x,y)=>.1+.56*clamp((.775-y)/.5)+.07*Math.sin(x*11+1)+.05*Math.sin(x*23+y*9);
  const COUNT=225, TEN=10, fish=new Image();
  let shoal=null, dues=[];
  const SWIM=`attribute vec2 a,c;attribute float q;varying vec2 u,own;varying float g;uniform vec4 box;uniform vec2 page;uniform float pastry,len,beat;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  g=clamp((pastry*1.2-q)/.34,0.,1.);
  // At first a little too large, each covering its piece of wall without a gap.
  float s=1.+.5*(1.-smoothstep(.25,.95,g));
  // Drawn again by hand with every beat, each in its own way: a little to one
  // side, a little turned, a little pulled out of shape.
  vec3 j=vec3(h(a*7.1+beat*1.37),h(a*9.7+beat*2.11+3.),h(a*5.3+beat*1.73+7.))-.5;
  float loose=smoothstep(.35,1.,g),t=j.z*.2*loose;
  vec2 d=c*vec2(len,len*.5)*s*(1.+vec2(j.y,j.x)*.09*loose);
  d=vec2(d.x*cos(t)-d.y*sin(t),d.x*sin(t)+d.y*cos(t));
  vec2 at=box.xy+vec2(a.x,1.-a.y)*box.zw+d+j.xy*len*.07*loose;
  own=a*31.;
  u=vec2(c.x+.5,.5-c.y);
  gl_Position=vec4(at/page*2.-1.,0.,1.);
}`,SKIN=`precision highp float;varying vec2 u,own;varying float g;uniform sampler2D t;uniform highp vec4 disc;uniform float fade,beat;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 q=u*vec2(6.,3.)+own+beat*vec2(17.3,11.7),w=vec2(n(q),n(q+31.))-.5;
  vec4 c=texture2D(t,clamp(u+w*vec2(.05,.09)*smoothstep(.35,1.,g),0.,1.));
  // Still the wall's own paint as it comes loose; then it browns.
  vec3 wall=vec3(WALL)*c.a*.97;
  gl_FragColor=vec4(mix(wall,c.rgb,smoothstep(.3,1.,g)),c.a)*smoothstep(0.,.3,g)*fade*(1.-smoothstep(disc.z-1.5,disc.z+1.,distance(gl_FragCoord.xy,disc.xy)));
}`.replace('WALL',GOLD);
  function gather(){
    const w=440,h=320,c=document.createElement('canvas');c.width=w;c.height=h;
    const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(photo,0,800,1100,800,0,0,w,h);
    const px=x.getImageData(0,0,w,h).data;
    // Laid in rows, all alike, each row filled from one edge of the shop to the
    // other so that walls, eaves and gable keep their line. The spacing that comes
    // nearest to COUNT is taken; the widest rows then take or give up the odd few.
    const solid=(X,y)=>px[(Math.floor(y)*w+Math.floor(X))*4+3]>190;
    const lay=(d,oy)=>{const rows=[];for(let y=h*.27+oy*d;y<h;y+=d*.54){
      let l=0,r=w-1;while(l<w&&!solid(l,y))l++;while(r>l&&!solid(r,y))r--;
      const n=Math.round((r-l)/d);if(n>0)rows.push({l,r,y,n});}
      const most=Math.max(0,...rows.map(o=>o.n));return rows.filter(o=>o.n>most*.5);};
    const total=rows=>rows.reduce((t,o)=>t+o.n,0);
    let rows=[],lo=0,miss=1e9;
    for(let d=9;d<40&&miss;d+=.05)for(let k=0;k<12&&miss;k++){const got=lay(d,k/22),m=Math.abs(total(got)-COUNT);if(got.length&&m<miss){rows=got;lo=d;miss=m;}}
    for(let left=COUNT-total(rows);rows.length&&left;){
      const step=Math.sign(left),pick=rows.reduce((p,o)=>step*((o.r-o.l)/o.n-(p.r-p.l)/p.n)>0?o:p);
      pick.n+=step;left-=step;
    }
    const spots=rows.flatMap(({l,r,y,n})=>Array.from({length:n},(_,i)=>[l+(r-l)*(i+.5)/n,y]));
    const data=[];dues=[];
    for(const [X,Y] of spots){
      const ax=X/w,ay=Y/h,due=start(ax,ay);
      dues.push(due);
      for(const [cx,cy] of [[-.5,-.5],[.5,-.5],[-.5,.5],[-.5,.5],[.5,-.5],[.5,.5]])data.push(ax,ay,cx,cy,due);
    }
    dues.sort((a,b)=>a-b);
    return{data:new Float32Array(data),n:spots.length*6,len:lo/w*1.3};
  }
  function setShoal(){
    if(!gl||!fish.naturalWidth)return;
    const s=gather(),p=build(SWIM,SKIN);
    s.prog=p;s.U={};for(const n of ['box','page','pastry','len','disc','fade','t','beat'])s.U[n]=gl.getUniformLocation(p,n);
    s.A=['a','c','q'].map(n=>gl.getAttribLocation(p,n));
    s.buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,s.buf);gl.bufferData(gl.ARRAY_BUFFER,s.data,gl.STATIC_DRAW);s.data=null;
    s.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,s.tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,fish);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    shoal=s;painting();
  }
  function swim(w,h,box,show,dpr){
    const s=shoal;if(!s||soft.m<=0)return;
    gl.viewport(0,0,w,h);gl.useProgram(s.prog);gl.bindTexture(gl.TEXTURE_2D,s.tex);gl.bindBuffer(gl.ARRAY_BUFFER,s.buf);
    s.A.forEach((l,i)=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,i<2?2:1,gl.FLOAT,false,20,i*8);});
    gl.uniform4f(s.U.box,...box);gl.uniform2f(s.U.page,w,h);gl.uniform1f(s.U.pastry,soft.m);gl.uniform1f(s.U.len,s.len*box[2]);gl.uniform1f(s.U.fade,show);gl.uniform1f(s.U.beat,beat);
    gl.uniform4f(s.U.disc,lens.x*dpr,h-lens.y*dpr,lens.r*dpr,0);
    gl.drawArrays(gl.TRIANGLES,0,s.n);
    painting();
  }
  // Back to the program and the square the paintings are drawn with.
  let prog=null,quad=null,paint=null;
  function painting(){
    gl.useProgram(prog);gl.bindTexture(gl.TEXTURE_2D,paint);gl.bindBuffer(gl.ARRAY_BUFFER,quad);
    for(let i=0;i<3;i++)gl.disableVertexAttribArray(i);
    const a=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  }
  function build(vert,frag){
    const make=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));return s;};
    const p=gl.createProgram();gl.attachShader(p,make(gl.VERTEX_SHADER,vert));gl.attachShader(p,make(gl.FRAGMENT_SHADER,frag));gl.linkProgram(p);return p;
  }
  function setup(){
    gl=art.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
    if(!gl){flat=art.getContext('2d');return;}
    prog=build('attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0,1);}',FRAG.replace('GOLD',GOLD));gl.useProgram(prog);
    quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    paint=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,paint);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo);
    for(const [n,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,n,v);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    for(const n of ['r','beat','kind','moving','disc','size','fade','pastry','only','gild','ebb','pool'])U[n]=gl.getUniformLocation(prog,n);
  }
  // Past the choice both stand, whichever way the reader came: a page opened or
  // jumped to further down has never shown the lines that put them up.
  const past=()=>at()>=OPEN-.4;
  const wants=i=>still.matches||past()||lines[i].classList.contains('is-on')?1:0;
  // Slow to start, and it settles; the heap of cloth lies a moment first.
  const ease=t=>t<.5?4*t*t*t*.9+t*t*.2:1-Math.pow(2-2*t,3)/2;
  const group=art.closest('.pair-group'),copy=scene.querySelector('.place-copy'),notes=group.querySelector('.pair-notes'),cards=[...notes.querySelectorAll('.pair-note')],sum=notes.querySelector('.pair-sum');
  const stories=[...group.querySelectorAll('.pair-story')]; // the shop's, the stall's
  const disc={x:0,y:0,r:0}; // in the stage's own pixels, y down
  // In screens from the top of the group: the disc may be played with until it
  // opens, and by the second mark it has filled the page.
  const OPEN=2.75,FULL=3.4;
  const soft={e:0,w:0,c:0,m:0};
  let mouse=null,kept=-1,keptAt=0,back=null,first=0,was=0,ride=0;
  const at=()=>-group.getBoundingClientRect().top/innerHeight;
  const mix=(a,b,t)=>a+(b-a)*t,ramp=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
  // Whose story comes first. Both lie below the screen when this is decided.
  const lead=i=>{if(i===first)return;first=i;group.insertBefore(stories[i],stories[1-i]);};
  // Where everything stands. At home the two are side by side (on a narrow page
  // the stall a little in front). The one whose story is told stands on the
  // right; the other is off beyond the edge on its own side.
  function plan(){
    const W=art.clientWidth,H=art.clientHeight,narrow=W/innerHeight<.8;
    const wide=narrow?W*.76:Math.min(W*.44,innerHeight*.5*1.375),tall=wide/1.375;
    const apart=narrow?W*.17:Math.min(W*.2,wide*.62),back=narrow?tall*.42:0;
    const e=soft.e,w=soft.w;
    const spots=[[W/2-apart,back],[W/2+apart,0]].map(([x,y],i)=>{
      const ox=i?narrow?.01:0:.012,oy=i?.555:.475;
      // Drawn to one scale: the tent is about as big as the little shop.
      const z=i?.76:1.08,home={cx:x+ox*wide*z,cy:H-y-tall*(.23+(oy-.23)*z),k:z},big=(narrow?1.12:Math.min(1.14,W*.37/(wide*.74)))*(i?.84:1.06);
      const tell={cx:narrow?W*.62:W*.775,cy:narrow?H*.79:H*.52,k:big*(i?1:1+(narrow?.14:.28)*ramp(soft.m,.05,.9))},off={cx:tell.cx+(i?1:-1)*W*(narrow?.7:.5),cy:tell.cy,k:big};
      const go=(a,b,t)=>({cx:mix(a.cx,b.cx,t),cy:mix(a.cy,b.cy,t),k:mix(a.k,b.k,t)});
      const c=i===first?go(go(home,tell,e),off,w):go(go(home,off,e),tell,w);
      let show=i===first?1-ramp(w,0,.7):Math.max(1-ramp(e,0,.55),ramp(w,.3,1));
      // Behind the words on a narrow page only a trace.
      const t=-stories[i].getBoundingClientRect().top/innerHeight;
      if(narrow)show*=1-.88*(i?ramp(t,.1,.42):ramp(t,2.3,2.6));
      const hours=stories[i].querySelector('.labor-quote')?.getBoundingClientRect();
      // Where the hours are told the words take the middle of the page alone.
      if(hours)show*=1-ramp(hours.top/innerHeight,.62,.2);
      // Before the dark breaks up the painting goes out in it.
      show*=1-ramp(soft.c,0,.2);
      return{...c,show,x:c.cx-ox*wide*c.k,y:H-c.cy-tall*oy*c.k,hx:wide*(i?.31:.22)*c.k,hy:tall*(i?.33:.27)*c.k};
    });
    return{W,H,narrow,wide,tall,spots};
  }
  // Where the disc wants to be while it is the reader's, and how big.
  function aim(p,s){
    if(up[0]<.97||up[1]<.97||s<0)return{x:disc.x,y:disc.y,r:0};
    const big=p.wide*(p.narrow?.40:.35),on=c=>({x:c.cx,y:c.cy,r:big*1.22});
    if(s>=OPEN)return on(p.spots[soft.w>.5?1-first:first]);
    if(kept>=0)return on(p.spots[kept]);
    if(mouse){
      const b=art.getBoundingClientRect(),x=mouse.x-b.left,y=mouse.y-b.top;
      if(mouse.out)return{x,y,r:0};
      const off=Math.min(...p.spots.map(c=>Math.hypot(Math.max(0,Math.abs(x-c.cx)-c.hx),Math.max(0,Math.abs(y-c.cy)-c.hy))));
      // Small over the words, so that it never lies on them.
      const words=copy.getBoundingClientRect().bottom-b.top+24;
      return{x,y,r:y<words?9:big+(46-big)*clamp(off/(p.wide*.16))};
    }
    // By itself: on the stall, just put up, then over to the shop.
    const e=ramp(s,OPEN-.75,OPEN-.35),[b,a]=p.spots;
    return{x:mix(a.cx,b.cx,e),y:mix(a.cy,b.cy,e)-Math.sin(Math.PI*e)*p.tall*.06,r:big};
  }
  let lens={x:0,y:0,r:0}; // the disc as it is drawn, opened or closing
  function follow(dt){
    const s=at(),vh=innerHeight;
    if(was<OPEN&&s>=OPEN&&s<FULL+.6){
      // Scrolled on without a choice: whichever the pointer is on, or the shop.
      const i=kept>=0?kept:mouse&&!mouse.out?under(mouse.x,mouse.y):0;
      lead(i<0?0:i);
    }
    // Scrolled back up, the disc closes on the one whose story it was, with the
    // name in it again, and rests there until the pointer really moves.
    if(s<OPEN&&was>=OPEN){kept=first;keptAt=s;back=mouse&&!mouse.out?{x:mouse.x,y:mouse.y}:{};}
    if(s>=OPEN||kept<0)back=null;
    if(kept>=0&&s<OPEN&&Math.abs(s-keptAt)>.9)kept=-1;
    was=s;
    const second=stories[1-first].getBoundingClientRect().top/vh,left=group.getBoundingClientRect().bottom/vh-1;
    const to={m:clamp((-stories[0].getBoundingClientRect().top/vh-.8)/1.15),e:ramp(s,OPEN,FULL),w:ramp(second,1,.15),c:clamp((1.6-left)/1.35)};
    let rest=true;
    for(const k in to){
      soft[k]+=(to[k]-soft[k])*(still.matches?1:1-Math.exp(-dt/(k==='c'?240:110)));
      if(Math.abs(to[k]-soft[k])<.0008)soft[k]=to[k];else rest=false;
    }
    // However fast the reader goes, the dark is gone before the stage lets go,
    // and the last of the copy with it.
    soft.c=Math.max(soft.c,clamp((.35-left)/.3));
    stories[first].style.opacity='';stories[1-first].style.opacity=soft.c>0?1-ramp(soft.c,0,.16):'';
    const p=plan(),goal=aim(p,s);
    if(!disc.r&&goal.r){disc.x=goal.x;disc.y=goal.y;}
    const quick=still.matches?1:1-Math.exp(-dt/(mouse&&kept<0&&s<OPEN?55:170)),grow=still.matches?1:1-Math.exp(-dt/150);
    disc.x+=(goal.x-disc.x)*quick;disc.y+=(goal.y-disc.y)*quick;disc.r+=(goal.r-disc.r)*grow;
    if(disc.r<.5&&!goal.r)disc.r=0;
    if(Math.abs(goal.x-disc.x)+Math.abs(goal.y-disc.y)+Math.abs(goal.r-disc.r)>=.6)rest=false;
    // Opening, it starts slowly and runs out past the corners of the page. How it
    // goes again at the end is in the shader (ebb).
    const all=Math.hypot(p.W,p.H)*1.04,told=p.spots[soft.w>.5?1-first:first];
    lens={x:mix(disc.x,told.cx,soft.e),y:mix(disc.y,told.cy,soft.e),r:mix(disc.r,all,Math.pow(soft.e,2.2))*(gl?soft.c<1?1:0:Math.pow(1-soft.c,1.5))};
    if(lens.r<.5)lens.r=0;
    notes.style.clipPath=`circle(${Math.max(0,lens.r-3).toFixed(1)}px at ${lens.x.toFixed(1)}px ${lens.y.toFixed(1)}px)`;
    // With the name gone, what is left of the words moves to the middle.
    const who=1-ramp(soft.e,.5,1);
    notes.style.setProperty('--who',who.toFixed(3));
    p.spots.forEach((c,i)=>{cards[i].style.transform=`translate(${c.cx.toFixed(1)}px,${(c.cy+p.tall*c.k*(i?.02:.025)-(1-who)*cards[i].lastElementChild.previousElementSibling.offsetTop/2*c.k*(i?1.16:.86)).toFixed(1)}px) translate(-50%,-50%) scale(${(c.k*(i?1.16:.86)).toFixed(3)})`;
      // Held on one, or barely touching it, a corner of the words must not show.
      const near=lens.r>0?1-ramp(Math.hypot(lens.x-c.cx,lens.y-c.cy)/lens.r,.6,.95):0;
      cards[i].style.opacity=(c.show<.5?c.show*c.show:c.show)*(kept<0||kept===i||s>OPEN?1:0)*near*(i||!shoal?1:1-ramp(soft.m,0,.2));});
    {const c=p.spots[0];let n=0;while(n<dues.length&&dues[n]<soft.m*1.2-.17)n++;
      sum.querySelector('strong').textContent=(n*TEN).toLocaleString('ko-KR')+'마리';
      sum.style.transform=`translate(${c.cx.toFixed(1)}px,${(c.cy-p.tall*c.k*(.295+.05*(1-ramp(soft.m,.5,1)))-(p.narrow?8:16)).toFixed(1)}px) translate(-50%,-100%)`;
      sum.style.opacity=shoal?ramp(soft.m,.04,.2)*(c.show<.5?c.show*c.show:c.show):0;}
    copy.style.opacity=1-ramp(soft.e,.3,.75);
    group.classList.toggle('has-disc',!!mouse&&goal.r>0&&s<OPEN);
    return!rest;
  }
  function draw(){
    const W=art.clientWidth,H=art.clientHeight;
    if(!W||!H)return;
    const dpr=Math.min(devicePixelRatio||1,2),w=Math.round(W*dpr),h=Math.round(H*dpr);
    if(art.width!==w||art.height!==h){art.width=w;art.height=h;}
    const {wide,tall,spots}=plan();
    if(gl){gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(U.disc,lens.x*dpr,(H-lens.y)*dpr,lens.r*dpr,0);gl.uniform1f(U.size,dpr);gl.uniform1f(U.beat,beat);gl.uniform1f(U.fade,1);gl.uniform1f(U.pastry,shoal?soft.m:0);gl.uniform1f(U.gild,ramp(soft.e,.3,1));
      // Once the disc has been the whole page there is nothing left outside it.
      gl.uniform1f(U.only,soft.e>.999?1:0);
      // It ends where the last words stood, or on the shop.
      const px=first?spots[0].cx:W/2,py=first?H-spots[0].cy:H/2;
      gl.uniform1f(U.ebb,soft.c);gl.uniform4f(U.pool,px,py,Math.hypot(Math.max(px,W-px),Math.max(py,H-py)),0);
      if(lens.r>0){gl.uniform1f(U.kind,2);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
    }else{
      flat.clearRect(0,0,w,h);flat.globalAlpha=1;flat.fillStyle='#1b1411';flat.beginPath();flat.arc(lens.x*dpr,lens.y*dpr,lens.r*dpr,0,7);flat.fill();
    }
    spots.forEach(({x,y,k,show},i)=>{
      if(up[i]<=0||show<.004)return;
      const r=clamp(ease(up[i])),a=wide*k,b=tall*k;
      if(gl){
        gl.viewport(Math.round((x-a/2)*dpr),Math.round(y*dpr),Math.round(a*dpr),Math.round(b*dpr));
        gl.uniform1f(U.r,r);gl.uniform1f(U.fade,show);gl.uniform1f(U.kind,i);gl.uniform1f(U.moving,up[i]<1?Math.sin(Math.PI*up[i]):0);
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
        if(!i)swim(w,h,[(x-a/2)*dpr,y*dpr,a*dpr,b*dpr],show,dpr);
      }else{
        flat.globalAlpha=r*show*(1-soft.c);
        for(const l of [0,1])flat.drawImage(photo,0,(i*2+l)*800,1100,800,(x-a/2)*dpr,h-(y+b)*dpr,a*dpr,b*dpr);
      }
    });
  }
  function move(now){
    frame=0;
    const dt=last?Math.min(now-last,120):16;last=now;
    let busy=false;
    up.forEach((v,i)=>{
      const to=wants(i);
      // It goes back down quicker than it came up.
      up[i]=still.matches||past()?to:to>v?Math.min(1,v+dt/LONG[i]):Math.max(0,v-dt/LONG[i]*1.7);
      if(up[i]!==to)busy=true;
    });
    if(follow(dt))busy=true;
    draw();
    if(busy)frame=requestAnimationFrame(move);else last=0;
  }
  function check(){
    if(!ready)return;
    const r=group.getBoundingClientRect(),near=r.top<innerHeight*1.1&&r.bottom>-innerHeight*.1;
    if(near&&!timer)timer=setInterval(()=>{if(still.matches)return;beat=(beat+1)%3;if(!frame)draw();},330);
    if(!near){clearInterval(timer);timer=0;}
    if(near&&!frame)frame=requestAnimationFrame(move);
  }
  // Which of the two lies under a point, if either.
  function under(x,y){const b=art.getBoundingClientRect();return plan().spots.map((c,i)=>[Math.max(Math.abs(x-b.left-c.cx)/c.hx,Math.abs(y-b.top-c.cy)/c.hy),i]).filter(([d])=>d<1.15).sort((a,b)=>a[0]-b[0])[0]?.[1]??-1;}
  const open=()=>up[0]>=.97&&up[1]>=.97&&at()>=0&&at()<OPEN;
  // Chosen: the page is taken on to where that story begins. A wheel or a
  // finger takes it back at once.
  const halt=()=>{cancelAnimationFrame(ride);ride=0;};
  function enter(i){
    lead(i);kept=i;keptAt=OPEN;back=null;halt();
    const top=scrollY+group.getBoundingClientRect().top,from=top+(OPEN-.01)*innerHeight,to=scrollY+stories[i].getBoundingClientRect().top+2;
    const put=y=>scrollTo({top:y,behavior:'instant'});
    if(still.matches){put(to);return;}
    const start=performance.now();put(from);
    const step=now=>{
      const t=clamp((now-start)/2100),e=t<.5?2*t*t:1-Math.pow(2-2*t,2)/2;
      put(from+(to-from)*e);
      ride=t<1?requestAnimationFrame(step):0;
    };
    ride=requestAnimationFrame(step);
  }
  for(const k of ['wheel','touchstart','keydown'])addEventListener(k,e=>{if(ride&&!(k==='keydown'&&(e.key==='Enter'||e.key===' ')))halt();},{passive:true});
  addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;mouse={x:e.clientX,y:e.clientY};if(back){if(back.x===undefined)back={x:e.clientX,y:e.clientY};else if(Math.hypot(e.clientX-back.x,e.clientY-back.y)>14){kept=-1;back=null;}}if(timer)check();},{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>{if(mouse){mouse.out=true;if(timer)check();}});
  group.addEventListener('click',e=>{
    if(!open())return;
    // From the keyboard a click has no place; it belongs to its button.
    const i=e.detail?under(e.clientX,e.clientY):cards.indexOf(e.target.closest('.pair-note'));
    if(i>=0)enter(i);
  });
  cards.forEach((c,i)=>c.addEventListener('focus',()=>{if(c.matches(':focus-visible')&&open()){kept=i;keptAt=at();check();}}));
  photo.onload=()=>{setup();ready=true;setShoal();was=at();check();draw();};
  fish.onload=()=>{if(ready){setShoal();check();draw();}};
  photo.src='images/pair-layers.webp?v=3';fish.src='images/fish-one.webp';
  // A browser short of memory may drop the drawing; it is then set up anew.
  art.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;shoal=null;});
  art.addEventListener('webglcontextrestored',()=>{setup();ready=true;setShoal();check();draw();});
  // The scene after this one lays its own paper over the stage (also in script.js).
  const after=document.querySelector('.after-pair');
  const cover=()=>after?.classList.toggle('is-covering',group.getBoundingClientRect().bottom<=innerHeight*1.04);
  addEventListener('scroll',cover,{passive:true});addEventListener('resize',cover);cover();
  addEventListener('scroll',check,{passive:true});
  addEventListener('resize',()=>{if(ready)draw();check();});
})();
