// "2천 원에 세 마리예요." Seen from behind the counter: the customers stand in
// line facing us, the first close by, the rest smaller and fainter behind, all
// out of focus. Two thousand-won notes come down in front of them and settle; from
// the head of the line back they turn and go, and the notes are left there.
// Then, as the page is scrolled on, the notes themselves give way: they split into
// slivers that run down the page, longer the further it goes.
// Counted in screens scrolled, like the rest of the scene; but once the first
// note is in the air they fall by themselves, and scrolling only adds to it.
function makeMoney(cv){
  const g=cv&&cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true});
  if(!g)return null;
  const clamp=v=>Math.max(0,Math.min(1,v)),ramp=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
  const TAKE=330,BUZZ=85;
  // The middle of each face (people.js): from the front, then walking.
  const FACES=[[0,.074,.006,.068],[.003,.094,.016,.094],[-.002,.076,.008,.062],[-.004,.108,.044,.12],[.002,.08,.002,.05],[0,.086,.008,.088]];

  // Who (people.js), how far off they stand (the first at 1), a step out of
  // line, which way they go, and when they give up. Furthest first.
  const PEOPLE=[
    {who:4,z:4.7,x:.03,h:1.04,go:-1,at:3.6},
    {who:5,z:3.7,x:-.05,h:.95,go:1,at:3.54},
    {who:2,z:2.85,x:.05,h:1.02,go:-1,at:3.49},
    {who:3,z:2.15,x:-.03,h:.93,go:1,at:3.4},
    {who:0,z:1.52,x:.02,h:1.03,go:-1,at:3.3},
    {who:1,z:1,x:0,h:.97,go:1,at:3.2}
  ];
  // Where each note lies in the end, how it is turned, and when it falls.
  const NOTES=[
    {x:.43,n:.36,y:.80,yaw:-.2,side:0,from:2.05,to:3.00,sway:1,seed:0},
    {x:.585,n:.64,y:.865,yaw:.32,side:1,from:2.30,to:3.27,sway:-1,seed:2.1}
  ];

  const floorFs=`#version 300 es
    precision highp float;
    uniform vec2 uRes;uniform float uDpr,uTake,uDown,uBuzz,uNight;uniform vec4 uFaces[6];
    uniform vec4 uWho[6];uniform vec4 uHow[6];uniform vec4 uGo[6];uniform sampler2D uLine;
    uniform vec4 uNote[2];uniform vec4 uAxes[2];
    out vec4 o;
    float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    // One person, through a lens focused nearer: how dark, and how solid.
    vec2 person(vec2 p,float cell,float row,float soft,float lod){
      vec2 t=vec2(p.x/.53+.5,(p.y+.04)/1.06),sum=vec2(0.);
      if(t.x<-.02||t.x>1.02||t.y<-.03||t.y>1.03)return sum;
      float turn=hash(gl_FragCoord.xy)*6.28;
      for(int i=0;i<16;i++){
        float r=sqrt((float(i)+.5)/16.)*soft,a=float(i)*2.4+turn;
        vec2 k=t+vec2(cos(a)/.53,sin(a)/1.06)*r;
        if(k.x<0.||k.x>1.||k.y<0.||k.y>1.)continue;
        sum+=textureLod(uLine,vec2((cell+clamp(k.x,.02,.98))/6.,(row+clamp(k.y,.005,.995))/5.),lod).ra;
      }
      return sum/16.;
    }
    void main(){
      vec2 q=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uDpr+vec2(0.,uDown);
      vec2 w=vec2(noise(q/38.+uTake*13.1),noise(q/38.+7.+uTake*9.7))-.5;
      vec2 r=q+w*2.6;
      float a=0.;
      vec4 dark=vec4(0.); // the same people after dark
      for(int i=0;i<6;i++){
        // x, size, crown, lean / here, whom, blur, haze / side on, way, stride
        vec4 who=uWho[i],how=uHow[i],go=uGo[i];
        if(how.x<=0.)continue;
        vec2 p=vec2(r.x-who.x,r.y-who.z)/who.y;
        // Their feet rest on something.
        float under=length((p-vec2(.02,.985))/vec2(.17,.018));
        float foot=how.x*(1.-smoothstep(.2,1.3,under));
        a=max(a,.5*how.w*foot);
        dark=mix(dark,vec4(.02,.016,.015,1.),.6*foot);
        if(abs(p.x)>.36||p.y<-.1||p.y>1.1)continue;
        p.x-=who.w*(1.-p.y);
        // The face is a bad signal: its lines slip sideways, and static
        // stands where the features would be.
        vec4 fc=uFaces[i];
        vec2 at=mix(fc.xy,vec2(fc.z*go.y,fc.w),go.x);
        float line=floor((p.y-at.y)/.0115),beat=hash(vec2(float(i)*3.1+1.,floor(uBuzz/4.)));
        float burst=.45+.55*step(.42,beat);
        float rows=1.-smoothstep(.06,.095,abs(p.y-at.y));
        float slip=hash(vec2(line+float(i)*17.,uBuzz));
        p.x+=(slip-.5)*step(.45,hash(vec2(line,uBuzz+9.+float(i))))*.05*burst*rows;
        float face=1.-smoothstep(.5,1.25,length((p-at)/vec2(.062,.084))+.22*(slip-.5));
        vec2 b=vec2(0.);
        if(go.x<1.)b+=person(p,how.y,0.,how.z,1.5)*(1.-go.x);
        if(go.x>0.){
          vec2 q=vec2(p.x*go.y,p.y);
          float f=fract(go.z)*4.,n=floor(f);
          b+=mix(person(q,how.y,1.+n,how.z,1.5),person(q,how.y,1.+mod(n+1.,4.),how.z,1.5),f-n)*go.x;
        }
        if(b.y<=0.)continue;
        // The light comes from the left.
        float tone=b.x/b.y;
        // Hair, face and coat stay close together: a figure, not a portrait.
        tone=mix(.68,tone,.42)*(1.+.34*p.x+.12*(noise(p*vec2(5.,3.)+how.y*7.)-.5));
        tone=clamp(tone,0.,1.)*how.w;
        if(face>0.){
          float unit=max(1.6,who.y*.0046);
          vec2 cell=floor(r/vec2(unit*(1.3+2.4*slip),unit));
          float n=hash(cell+vec2(uBuzz*7.3,float(i)*31.));
          float bar=.75+.5*hash(vec2(line*2.3,uBuzz+float(i)));
          // It stays within the greys of the figure: a little lighter here, a
          // little darker there, never paper white or black.
          float soft=noise(r/vec2(unit*3.2,unit*1.5)+vec2(uBuzz*3.1,float(i)*13.));
          float flick=(n*.62+soft*.38-.47)*bar;
          tone=max(tone*(1.+flick*(.95+.45*burst)*face),.2*how.w);
        }
        a=mix(a,tone,b.y*how.x);
        if(uNight>0.){
          // A little light on the first of them, and it gives out quickly down
          // the line; those far back are only shapes against the haze.
          float near=clamp((how.w-.4)/.64,0.,1.),lit=clamp(1.22-tone/how.w,0.,1.);
          float low=smoothstep(.72,.08,abs(p.y-.3));
          vec3 coat=mix(vec3(.046,.046,.049),vec3(.47,.43,.39),pow(lit,1.7)*(.1+.9*near)*(.22+.78*low)*(1.-1.5*p.x));
          coat=mix(coat,vec3(.15,.15,.152),.42*(1.-near));
          dark=mix(dark,vec4(coat,1.),b.y*how.x*.97);
        }
      }
      a*=.46;
      for(int i=0;i<2;i++){
        vec4 n=uNote[i],m=uAxes[i];
        if(n.w<=0.)continue;
        vec2 p=r-n.xy;
        float det=m.x*m.w-m.y*m.z;
        vec2 u=vec2(p.x*m.w-p.y*m.z,p.y*m.x-p.x*m.y)/det;
        vec2 e=(abs(u)-.5)*vec2(length(m.xy),length(m.zw));
        float d=length(max(e,0.))+min(max(e.x,e.y),0.);
        float s=(1.-smoothstep(-n.z,n.z,d))*n.w;
        a=max(a,s);dark=mix(dark,vec4(0.,0.,0.,1.),s*1.5);
      }
      float speck=hash(floor(q*1.25)+uTake*17.);
      a*=.8+.4*speck;
      vec3 ink=vec3(.15,.135,.12);
      dark.rgb=clamp(dark.rgb+(speck-.5)*.035*dark.a,0.,1.);
      o=mix(vec4(ink*a,a),dark,uNight);
    }`;
  const flatVs=`#version 300 es
    in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
  const noteVs=`#version 300 es
    in vec2 p;
    uniform vec2 uView,uAt,uSize;uniform mat3 uTurn;uniform vec4 uBend;
    out vec2 vUv;out vec3 vN;
    // The sheet bows along its length and ripples as the air goes round it.
    float lift(vec2 q){return uBend.x*(q.x*q.x*4.-.4)+uBend.y*sin(q.x*5.2+q.y*1.6+uBend.z)+uBend.w*q.x*q.y*2.;}
    void main(){
      vec2 e=vec2(.01,0.);
      float w=uSize.x,k=uSize.y/uSize.x;
      vec3 a=vec3(p.x*w,p.y*uSize.y,lift(p)*w);
      vec3 n=normalize(vec3(-(lift(p+e)-lift(p-e))/.02,-(lift(p+e.yx)-lift(p-e.yx))/(.02*k),1.));
      vec3 b=uTurn*a;vN=uTurn*n;
      float f=1500./(1500.-b.z);
      vec2 s=(uAt+b.xy*f)/uView;
      gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,-b.z/4000.,1.);
      vUv=p+.5;
    }`;
  const noteFs=`#version 300 es
    precision highp float;
    in vec2 vUv;in vec3 vN;
    uniform sampler2D uFace,uBack;uniform float uSide,uTake,uDpr,uNight;
    out vec4 o;
    float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    void main(){
      bool front=(vN.z>0.)==(uSide<.5);
      vec2 uv=vec2(vN.z>0.?vUv.x:1.-vUv.x,vUv.y);
      uv=uv*.975+.0125;
      vec3 c=front?texture(uFace,uv).rgb:texture(uBack,uv).rgb;
      float l=dot(c,vec3(.299,.587,.114));
      // Handled and drained, to sit with the photographs of the piece.
      c=mix(vec3(l),c,.62)*vec3(1.,.985,.95);
      c=mix(c,vec3(.8),.06);
      vec3 n=normalize(vN)*(vN.z>0.?1.:-1.);
      float light=dot(n,normalize(vec3(-.45,-.6,.75)));
      c*=.5+.56*clamp(light,0.,1.);
      c*=mix(vec3(1.),vec3(.7,.665,.61),uNight);
      c+=(hash(floor(gl_FragCoord.xy/uDpr*1.25)+uTake*11.)-.5)*.13;
      o=vec4(clamp(c,0.,1.),1.);
    }`;
  // A note that has lain down, taken from a picture of itself and pulled: above
  // a ragged line it stays whole, below it every sliver is drawn out on its own.
  const runVs=`#version 300 es
    in vec2 p;uniform vec2 uView;uniform vec4 uBox;out vec2 vP;
    void main(){vP=mix(uBox.xy,uBox.zw,p+.5);vec2 s=vP/uView;gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0.,1.);}`;
  const runFs=`#version 300 es
    precision highp float;
    in vec2 vP;
    uniform sampler2D uPic;uniform vec4 uPart;uniform vec2 uAt;
    uniform float uWide,uSlope,uMelt,uLong,uSeed,uTake;
    out vec4 o;
    float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float h1(float a,float b){return hash(vec2(a*.731+uSeed*3.7+1.3,b*1.17+uSeed));}
    void main(){
      vec2 q=vP-uAt;
      // Slivers of uneven width: a run of three, two, or one.
      float w=uWide*.066,c=floor(q.x/w),f=q.x/w-c,k=h1(c,1.),cut=.3+.35*h1(c,2.),id=c*3.,a=0.,b=1.;
      if(k>.22){if(f<cut)b=cut;else{a=cut;id+=1.;
        if(k>.6){float d=cut+(1.-cut)*.55;if(f<d)b=d;else{a=d;id+=2.;}}}}
      float across=(f-a)/(b-a),r=h1(id,3.),late=h1(id,4.)*.3;
      float crowd=.5+.5*sin(q.x/uWide*9.+uSeed*2.3);
      float m=clamp((uMelt-late)/(1.-late),0.,1.);
      float run=uLong*m*(.07+.93*pow(r,1.15)*mix(.4,1.,crowd));
      float half_=uWide*.17,line=uSlope*q.x;
      float hold=line+half_*(.45-1.25*h1(id,5.)*uMelt),span=line+half_*1.5-hold;
      float y=q.y,u=0.;
      if(y>hold){
        u=(y-hold)/(span+run);
        if(u>1.)discard;
        float still=run/(span+run);
        y=hold+span*mix(u,1.-pow(1.-u,1.+2.2*still),.6*still);
      }
      vec2 t=(uAt+vec2(q.x,y)-uPart.xy)/uPart.zw;t.y=1.-t.y;
      vec4 s=texture(uPic,t);
      if(s.a<.004)discard;
      vec3 col=s.rgb/s.a;
      // Pulled thin, it loses its colour and goes to ink.
      float pull=smoothstep(0.,.9,u)*smoothstep(0.,uWide*.5,run);
      float l=dot(col,vec3(.299,.587,.114));
      col=mix(col,vec3(l),.55*pull);
      col*=1.-pull*(.25+.6*h1(id,6.));
      col*=1.-.34*smoothstep(0.,uWide*.22,run)*smoothstep(0.,.3,u)*pow(across,1.6);
      col+=(hash(floor(vP*1.25)+uTake*7.)-.5)*.1*pull;
      o=vec4(clamp(col,0.,1.)*s.a,s.a);
    }`;
  const program=(v,f)=>{
    const p=g.createProgram();
    for(const [t,s] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){
      const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);
      if(!g.getShaderParameter(h,g.COMPILE_STATUS))console.warn(g.getShaderInfoLog(h));
      g.attachShader(p,h);
    }
    g.bindAttribLocation(p,0,'p');g.linkProgram(p);
    const at={};
    return{p,u:n=>n in at?at[n]:(at[n]=g.getUniformLocation(p,n))};
  };
  const floor=program(flatVs,floorFs),note=program(noteVs,noteFs),runs=program(runVs,runFs);
  if(!g.getProgramParameter(floor.p,g.LINK_STATUS)||!g.getProgramParameter(note.p,g.LINK_STATUS)||!g.getProgramParameter(runs.p,g.LINK_STATUS))return null;
  const buffer=data=>{const b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.STATIC_DRAW);return b};
  const screen=buffer([-1,-1,3,-1,-1,3]),cells=[],NX=28,NY=8;
  for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){
    const a=x/NX-.5,b=(x+1)/NX-.5,c=y/NY-.5,d=(y+1)/NY-.5;
    cells.push(a,c,b,c,a,d,b,c,b,d,a,d);
  }
  const sheet=buffer(cells);
  g.enableVertexAttribArray(0);
  g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
  g.depthFunc(g.LEQUAL);

  let loaded=0,asked=false,want=0,now=null,shown=false,timer=0,frame=0,night=0,extra=0,last=0;
  // When the first lets go and the last lies still, and how far a second takes it.
  const DROP=Math.min(...NOTES.map(m=>m.from)),DOWN=Math.max(...NOTES.map(m=>m.to)),PACE=.36;
  const falling=()=>Math.max(now,Math.min(DOWN,now+extra));
  const load=()=>{
    if(asked)return;asked=true;
    ['front','back'].forEach((name,i)=>{
      const im=new Image();
      im.onload=()=>{
        g.activeTexture(g.TEXTURE0+i);g.bindTexture(g.TEXTURE_2D,g.createTexture());
        g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
        loaded++;if(shown)draw();
      };
      im.src=`images/won-${name}.jpg`;
    });
  };
  let line=null;
  const cast=()=>{
    line=g.createTexture();
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,line);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,drawQueue(cv.clientWidth<700?260:360));g.generateMipmap(g.TEXTURE_2D);
    g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  };
  // Where a note has its picture taken before it is pulled.
  const PIC=[1536,1050];let pic=null;
  const camera=()=>{
    const t=g.createTexture(),b=g.createFramebuffer();
    g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,t);
    g.texStorage2D(g.TEXTURE_2D,4,g.RGBA8,PIC[0],PIC[1]);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
    g.bindFramebuffer(g.FRAMEBUFFER,b);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);
    g.bindFramebuffer(g.FRAMEBUFFER,null);
    pic=b;
  };
  // Column-major rotation: turned on the ground, then tipped, then rolled.
  const turn=(yaw,pitch,roll)=>{
    const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch),e=Math.cos(roll),f=Math.sin(roll);
    const mul=(m,n)=>{const r=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)r.push(m[j]*n[i*3]+m[3+j]*n[i*3+1]+m[6+j]*n[i*3+2]);return r};
    const Z=[a,b,0,-b,a,0,0,0,1],X=[1,0,0,0,c,d,0,-d,c],Y=[e,0,-f,0,1,0,f,0,e];
    return mul(X,mul(Z,Y));
  };
  const LIE=.82; // how far the ground is tipped away from the reader

  function draw(){
    const dpr=Math.min(2,devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight;
    if(!W||!H||now===null)return;
    const w=Math.round(W*dpr),h=Math.round(H*dpr);
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    const narrow=W/H<.8,take=Math.floor(performance.now()/TAKE)%5;
    // Once the line has gone the canvas moves down the page, so that the notes
    // can run on below the screen they lie in.
    const down=now>4.56?Math.round(H*.62):0,melt=Math.pow(clamp((now-3.3)/2.5),1.15);
    cv.style.transform=down?`translateY(${down}px)`:'';
    g.viewport(0,0,w,h);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);

    const who=[],how=[],go=[],here=ramp(now,.75,1.3);
    // The line runs back from the near right to a point on the left.
    const far=narrow?{x:.06,x1:.8,y:.665,y1:.105,tall:.74}:{x:.1,x1:.83,y:.4,y1:.2,tall:1.24};
    for(const [i,p] of PEOPLE.entries()){
      const size=H*far.tall/p.z*p.h,home=W*(far.x+(far.x1-far.x)/p.z)+p.x*size;
      const crown=H*(far.y-far.y1/p.z)+size*(1/p.h-1);
      // They turn where they stand, then walk off across the page.
      const t=clamp((now-p.at)/.95),turned=ramp(t,.02,.2),went=t<.12?0:Math.pow((t-.12)/.88,1.3);
      const edge=(p.go<0?home:W-home)+size*.3,path=Math.min(edge,size*2.6)*went;
      const step=path/size/.46,idle=Math.sin(now*3.1+i*1.9)*(1-turned);
      who.push(home+p.go*path+idle*size*.005,size,crown-size*.012*Math.abs(Math.sin(step*Math.PI))*turned,idle*.006+.02*turned*p.go);
      how.push(t>=1?0:here*(1-ramp(t,.6,1)),p.who,(p.z<1.2?13:p.z<1.8?10:7)/size*(narrow?.6:Math.max(.7,H/900)),1.04/Math.pow(p.z,.58));
      go.push(turned,p.go,step,0);
    }
    const falls=NOTES.map(m=>{
      const t=clamp((falling()-m.from)/(m.to-m.from)),wide=Math.min(W*(narrow?.36:.19),H*.36);
      const y0=-wide*.6,y1=H*m.y,air=1-ramp(t,.72,1);
      // It slides from side to side, dropping fastest between the turns.
      const beat=t*Math.PI*4.2,swing=Math.sin(beat+m.seed*.4)*m.sway;
      const y=y0+(y1-y0)*(t+.035*Math.sin(beat*2)*air);
      const x=(narrow?m.n:m.x)*W+swing*air*wide*(narrow?.55:.95);
      return{
        m,t,air,wide,x,y,y1,
        turn:turn(m.yaw+swing*.35*air,LIE*(1-air)+air*(.75+.5*Math.sin(beat*1.1+m.seed)),
          air*(Math.cos(beat+m.seed*.4)*m.sway*1.0)),
        bend:[.035+.075*air,.012+.028*air,beat*1.6+m.seed,.03+.05*air]
      };
    });

    g.disable(g.DEPTH_TEST);
    g.useProgram(floor.p);g.bindBuffer(g.ARRAY_BUFFER,screen);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
    g.uniform2f(floor.u('uRes'),w,h);g.uniform1f(floor.u('uDpr'),dpr);g.uniform1f(floor.u('uTake'),take);g.uniform1f(floor.u('uDown'),down);g.uniform1f(floor.u('uNight'),night);
    g.uniform1f(floor.u('uBuzz'),Math.floor(performance.now()/BUZZ)%997);g.uniform4fv(floor.u('uFaces'),PEOPLE.flatMap(p=>FACES[p.who]));
    if(!line)cast();
    g.uniform1i(floor.u('uLine'),2);g.uniform4fv(floor.u('uWho'),who);g.uniform4fv(floor.u('uHow'),how);g.uniform4fv(floor.u('uGo'),go);
    const spots=[],axes=[];
    for(const f of falls){
      const up=clamp((f.y1-f.y)/H),size=f.wide*(1+up*.2),M=turn(f.m.yaw,LIE,0),k=.493;
      spots.push(f.x+f.wide*.02+up*H*.16,f.y1+f.wide*.02,3+up*70,loaded>1&&f.t>0?.36*Math.pow(1-up,2.2):0);
      axes.push(M[0]*size,M[1]*size,M[3]*size*k,M[4]*size*k);
    }
    g.uniform4fv(floor.u('uNote'),spots);g.uniform4fv(floor.u('uAxes'),axes);
    g.drawArrays(g.TRIANGLES,0,3);

    if(loaded>1){
      const lay=(f,view,x,y,scale)=>{
        g.useProgram(note.p);
        g.uniform1i(note.u('uFace'),0);g.uniform1i(note.u('uBack'),1);
        g.uniform2f(note.u('uView'),view[0],view[1]);g.uniform1f(note.u('uTake'),take);g.uniform1f(note.u('uDpr'),scale);g.uniform1f(note.u('uNight'),night);
        g.uniform2f(note.u('uAt'),x,y);g.uniform2f(note.u('uSize'),f.wide,f.wide*.493);
        g.uniformMatrix3fv(note.u('uTurn'),false,f.turn);g.uniform4fv(note.u('uBend'),f.bend);
        g.uniform1f(note.u('uSide'),f.m.side);
        g.drawArrays(g.TRIANGLES,0,NX*NY*6);
      };
      g.bindBuffer(g.ARRAY_BUFFER,sheet);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
      for(const f of falls){
        if(f.t<=0)continue;
        if(melt<=0||f.t<1){
          g.enable(g.DEPTH_TEST);g.clear(g.DEPTH_BUFFER_BIT);
          lay(f,[W,H],f.x,f.y-down,dpr);
          g.disable(g.DEPTH_TEST);
          continue;
        }
        if(!pic)camera();
        const bw=f.wide*1.4,bh=bw*PIC[1]/PIC[0],x0=f.x-bw/2,y0=f.y-down-bh/2;
        g.activeTexture(g.TEXTURE3);
        g.bindFramebuffer(g.FRAMEBUFFER,pic);g.viewport(0,0,PIC[0],PIC[1]);g.clear(g.COLOR_BUFFER_BIT);
        lay(f,[bw,bh],bw/2,bh/2,PIC[0]/bw);
        g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,w,h);g.generateMipmap(g.TEXTURE_2D);
        const long=Math.min(H*.72,f.wide*3.4);
        g.useProgram(runs.p);g.uniform1i(runs.u('uPic'),3);
        g.uniform2f(runs.u('uView'),W,H);g.uniform4f(runs.u('uBox'),x0,y0,x0+bw,y0+bh+long);
        g.uniform4f(runs.u('uPart'),x0,y0,bw,bh);g.uniform2f(runs.u('uAt'),f.x,f.y-down);
        g.uniform1f(runs.u('uWide'),f.wide);g.uniform1f(runs.u('uSlope'),f.turn[1]/f.turn[0]);
        g.uniform1f(runs.u('uMelt'),melt);g.uniform1f(runs.u('uLong'),long);
        g.uniform1f(runs.u('uSeed'),f.m.seed+.7);g.uniform1f(runs.u('uTake'),take);
        g.drawArrays(g.TRIANGLES,0,NX*NY*6);
      }
    }
  }
  // A wheel moves the page in jumps; the notes come after it smoothly.
  function follow(){
    frame=0;
    const gap=want-now,time=performance.now(),dt=last?Math.min(60,time-last):16;last=time;
    now=Math.abs(gap)<.002||Math.abs(gap)>1.5?want:now+gap*.16;
    // Scrolled back to before it all, they go up again the way they came.
    if(want>=DROP)extra=Math.max(0,Math.min(DOWN-now,extra+dt/1000*PACE));
    else extra=extra<.004?0:extra*Math.exp(-dt/260);
    draw();
    const moving=now!==want||(want>=DROP?falling()<DOWN:extra>0);
    if(moving&&shown)frame=requestAnimationFrame(follow);else last=0;
  }
  return{
    set(at,visible,dusk=0){
      night=dusk;
      if(at>-4&&at<9)load();
      want=at;shown=visible&&at>.7;
      cv.style.visibility=shown?'visible':'hidden';
      if(shown){
        if(now===null)now=at;
        if(!frame)frame=requestAnimationFrame(follow);
        if(!timer){
          // As fast as the static while there are faces, then only the grain.
          let last=0;
          timer=setInterval(()=>{const t=performance.now();if(now<4.6||t-last>=TAKE){last=t;draw()}},BUZZ);
        }
      }else{
        now=at;extra=0;last=0;
        if(timer){clearInterval(timer);timer=0}
        if(frame){cancelAnimationFrame(frame);frame=0}
      }
    }
  };
}
