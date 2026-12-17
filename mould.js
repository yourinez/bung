// Four stories, one to each pastry in the mould. A pastry that is chosen comes
// up out of its hollow, turns on its side where there is room, and is pulled in two, and its story stands
// between the halves while the mould soaks away; only the head comes back to its
// hollow, a little darker, torn side down, with a tear under its eye. Before that each says a
// few words. Painted, and redrawn by hand a few times a second like the stall
// and the shop.
(()=>{
  const scene=document.querySelector('.mould-scene');
  if(!scene)return;
  const art=scene.querySelector('.mould-art'),intro=scene.querySelector('.place-copy');
  const picks=[...scene.querySelectorAll('.mould-pick')],stories=[...scene.querySelectorAll('.mould-story')],says=[...scene.querySelectorAll('.mould-say')];
  const hint=scene.querySelector('.mould-hint'),body=scene.querySelector('.mould-says'),plate=scene.querySelector('.mould-picks');
  const backs=scene.querySelectorAll('.mould-back'),held=scene.querySelector('.mould-held');
  const still=matchMedia('(prefers-reduced-motion:reduce)');
  const clamp=v=>Math.max(0,Math.min(1,v)),ramp=(v,a,b)=>clamp((v-a)/(b-a)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
  // The paintings: a row of four, and two by two for an upright screen. Their
  // size, where the pastries lie in them, and where the plate begins.
  const WIDE={src:'images/mould.webp',W:1980,H:1180,at:[[341.25,590],[773.75,590],[1206.25,590],[1638.75,590]]};
  const TALL={src:'images/mould-tall.webp',W:1080,H:2290,at:[[301.5,690.5],[778.5,690.5],[301.5,1701.5],[778.5,1701.5]]};
  const FW=411,FH=777,CELL=507.5/960;
  // The halves and their torn faces: which part of the pastry each shows, and
  // where it is in the sheet.
  const TORN=[[0,.6204,0,.40168],[.3796,1,.40168,.80336],[.5019,.6537,.80336,.90168],[.4056,.5574,.90168,1]],MID=[.27,.77];
  const fish=new Image(),torn=new Image(),drop=new Image();
  let gl=null,flat=null,U={},tex=new Map(),two=null,ready=false,beat=0,timer=0,frame=0,last=0;
  let open=-1,over=-1,hop=-1,hopAt=0,seen=0,soak=0,laid=false,below=0;
  const out=[0,0,0,0],lift=[0,0,0,0],crack=[0,0,0,0],tear=[0,0,0,0],tail=[1,1,1,1];
  const FRAG=`precision highp float;
varying vec2 v;uniform sampler2D t;uniform vec2 box;uniform vec4 part;uniform float beat,a,dark,seed,wear;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 px=v*box;
  // redrawn by hand: the same small drift whatever the size
  vec2 w=vec2(n(px/19.+seed*5.+beat*17.3),n(px/19.+31.+seed*5.+beat*11.7))-.5;
  vec2 p=v+w*2.7/box;
  if(p.x<.003||p.x>.997||p.y<.003||p.y>.997)discard;
  vec4 c=texture2D(t,part.xy+p*part.zw);
  c.rgb*=mix(vec3(1.),vec3(.76,.71,.69),wear);
  // soaks in and away in patches, never from an edge
  float s=a>=1.?1.:smoothstep(0.,1.,clamp(a*1.6-.6*((n(px/58.)*.65+n(px/19.)*.35)*.7+n(px/2.2)*.3),0.,1.));
  gl_FragColor=dark>0.?vec4(vec3(.13,.09,.07)*c.a,c.a)*s*dark:c*s;
}`;
  const VERT=`attribute vec2 q;varying vec2 v;uniform vec2 view,at,box;uniform float turn;
void main(){v=q*.5+.5;vec2 d=q*box*.5;float s=sin(turn),c=cos(turn);vec2 p=at+vec2(d.x*c-d.y*s,d.x*s+d.y*c);gl_Position=vec4(p.x/view.x*2.-1.,1.-p.y/view.y*2.,0,1);}`;
  function setup(){
    const opt={alpha:true,premultipliedAlpha:true,antialias:false};
    two=art.getContext('webgl2',opt);gl=two||art.getContext('webgl',opt);
    if(!gl){flat=art.getContext('2d');return;}
    const make=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));return s;};
    const prog=gl.createProgram();
    gl.attachShader(prog,make(gl.VERTEX_SHADER,VERT));gl.attachShader(prog,make(gl.FRAGMENT_SHADER,FRAG));
    gl.linkProgram(prog);gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const q=gl.getAttribLocation(prog,'q');gl.enableVertexAttribArray(q);gl.vertexAttribPointer(q,2,gl.FLOAT,false,0,0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    tex=new Map();
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    for(const k of ['view','at','box','turn','beat','part','a','dark','seed','wear'])U[k]=gl.getUniformLocation(prog,k);
  }
  function bind(img){
    if(tex.has(img)){gl.bindTexture(gl.TEXTURE_2D,tex.get(img));return;}
    const x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);tex.set(img,x);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    if(two)gl.generateMipmap(gl.TEXTURE_2D);
    for(const [k,v] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,two?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  }
  // Where everything stands: the mould in the middle of the page, as large as it
  // goes; the halves on either side of the story, or over it on an upright screen.
  let P=null;
  function plan(){
    const w=art.clientWidth,h=art.clientHeight,tall=w/h<.8,M=tall?TALL:WIDE;
    if(!M.img){M.img=new Image();M.img.onload=()=>{draw();warm();};M.img.src=M.src;}
    const k=tall?Math.min(w*.94/M.W,h*.8/M.H):Math.min(w*.84/M.W,h*.64/M.H),x=w/2,y=h*(tall?.465:.515);
    const col=stories[0].clientWidth;
    let big;
    // Upright, it is not turned: the head goes up and the tail down, large, and
    // mostly off the page, so that it is the torn faces that show, with the
    // story between them. They are to lie this far down and up the page.
    const A=h*.215,B=h*.865;
    if(tall){const l=Math.min(w*1.5,h*.72);big={x:w/2,y:(A+B-l*.06)/2,l,gap:(B-A+l*.24)/2,sway:0,turn:0};}
    // On its side it is the same: nose and tail go off either edge.
    else{const l=Math.min(w*.72,h*1.15);big={x:w/2-l*.03,y:h*.48,l,gap:col/2+26+l*.12,sway:h*.03,turn:-Math.PI/2};}
    P={w,h,tall,M,k,x,y,big,fh:FH*k,cell:FH*k*1.04,at:M.at.map(([a,b])=>({x:x+(a-M.W/2)*k,y:y+(b-M.H/2)*k}))};
    picks.forEach((b,i)=>{
      const a=P.at[i],top=a.y-P.fh/2-8,foot=a.y+P.fh/2+8;
      b.style.cssText=`left:${a.x.toFixed(1)}px;top:${top.toFixed(1)}px;width:${((tall?470:432)*k).toFixed(1)}px;height:${(foot-top).toFixed(1)}px`;
      // The bubbles stand clear above the mould, each in line with its mouth; with
      // two rows of pastries they stay over the mouths.
      const lip=tall?a.y-P.fh/2-3:y-M.H/2*k+3;
      says[i].style.cssText=`left:${a.x.toFixed(1)}px;bottom:${(h-lip).toFixed(1)}px;max-width:${((tall?462:620)*k).toFixed(1)}px`;
      bubble(i);
    });
    hint.style.top=`${(y+M.H/2*k+(tall?h*.018:h*.022)).toFixed(1)}px`;
    scene.classList.toggle('is-tall',tall);
    scene.style.setProperty('--under',`${A.toFixed(1)}px`);scene.style.setProperty('--over',`${(h-B).toFixed(1)}px`);
  }
  // A speech bubble drawn round the words by hand, three times over, so that its
  // line stirs as the pastries do.
  const NS='http://www.w3.org/2000/svg',lines=says.map(p=>{
    const s=document.createElementNS(NS,'svg'),d=document.createElementNS(NS,'path');
    s.setAttribute('aria-hidden','true');s.append(d);p.prepend(s);return {s,d,set:[]};
  });
  function bubble(i){
    const p=says[i],W=p.offsetWidth,H=p.offsetHeight,T=parseFloat(getComputedStyle(p).marginBottom)||9,o=lines[i];
    if(!W)return;
    const r=Math.min(H/2,17),c=Math.max(r+8,W/2-P.cell*.05),pts=[];
    // Down the left of the tail, round the bubble, and back to its right.
    const arc=(x,y,a)=>{for(let k=0;k<=3;k++){const t=a+k*Math.PI/6;pts.push([x+r*Math.cos(t),y+r*Math.sin(t)]);}};
    const side=(x0,y0,x1,y1)=>{const n=Math.floor(Math.hypot(x1-x0,y1-y0)/26);for(let k=1;k<=n;k++)pts.push([mix(x0,x1,k/(n+1)),mix(y0,y1,k/(n+1))]);};
    pts.push([c-5,H]);side(c-5,H,r,H);arc(r,H-r,Math.PI/2);arc(r,r,Math.PI);side(r,0,W-r,0);arc(W-r,r,-Math.PI/2);arc(W-r,H-r,0);side(W-r,H,c+7,H);pts.push([c+7,H]);
    o.set=[0,1,2].map(b=>{
      const q=pts.map(([x,y],k)=>[x+Math.sin(k*12.9+b*7.3+i*3.1)*.75,y+Math.sin(k*78.2+b*4.1+i*5.7)*.75]),f=v=>v.toFixed(1);
      let d=`M${f(q[0][0])} ${f(q[0][1])}`;
      for(let k=1;k<q.length-1;k++)d+=`Q${f(q[k][0])} ${f(q[k][1])} ${f((q[k][0]+q[k+1][0])/2)} ${f((q[k][1]+q[k+1][1])/2)}`;
      return d+`L${f(q.at(-1)[0])} ${f(q.at(-1)[1])}L${f(c+1+Math.sin(b*2.4+i)*.6)} ${f(H+T)}Z`;
    });
    o.s.setAttribute('viewBox',`-4 -4 ${W+8} ${H+T+8}`);o.s.setAttribute('width',W+8);o.s.setAttribute('height',H+T+8);
    o.d.setAttribute('d',o.set[beat]);
  }
  // A picture, or part of one, about its own middle.
  function quad(img,part,x,y,w,h,turn,a,dark,seed,dpr,wear=0){
    if(a<=.004||!img?.naturalWidth)return;
    if(gl){
      bind(img);
      gl.uniform4f(U.part,part[0],part[1],part[2],part[3]);gl.uniform2f(U.at,x,y);gl.uniform2f(U.box,w,h);gl.uniform1f(U.turn,turn);gl.uniform1f(U.a,a);gl.uniform1f(U.dark,dark);gl.uniform1f(U.seed,seed);gl.uniform1f(U.wear,wear);gl.uniform1f(U.beat,beat);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }else if(!dark){
      const W=img.naturalWidth,H=img.naturalHeight;
      flat.setTransform(dpr,0,0,dpr,x*dpr,y*dpr);flat.rotate(turn);flat.globalAlpha=a;
      flat.drawImage(img,part[0]*W,part[1]*H,part[2]*W,part[3]*H,-w/2,-h/2,w,h);
      flat.setTransform(1,0,0,1,0,0);
    }
  }
  // First it comes up and turns on its side; then it holds a moment, and gives.
  const up_=t=>ease(clamp(t/.52)),pull=t=>{const v=clamp((t-.5)/.5);return v<.3?.045*ease(v/.3):.045+.955*(1-Math.pow(1-(v-.3)/.7,3));};
  function draw(){
    if(!ready||!P||!P.w)return;
    const dpr=Math.min(devicePixelRatio||1,2),w=Math.round(P.w*dpr),h=Math.round(P.h*dpr);
    if(art.width!==w||art.height!==h){art.width=w;art.height=h;}
    if(gl){gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(U.view,P.w,P.h);}
    else flat.clearRect(0,0,w,h);
    if(soak<=0)return;
    const gone=up_(Math.max(...out)),M=P.M;
    quad(M.img,[0,0,1,1],P.x,P.y,M.W*P.k,M.H*P.k,0,soak*(1-gone),0,0,dpr);
    if(!M.img.naturalWidth)return;
    // The one on its way goes over the others.
    [0,1,2,3].sort((a,b)=>out[a]-out[b]).forEach(i=>{
      const t=up_(out[i]),g=pull(out[i]),up=lift[i]*(1-t),a=P.at[i],b=P.big;
      const l=mix(P.cell,b.l,t)*(1+.05*up),x=mix(a.x,b.x,t),y=mix(a.y,b.y,t)-Math.sin(Math.PI*t)*P.h*.03-up*P.fh*.045,turn=b.turn*t-.035*up;
      const seen=soak*Math.max(t>0?Math.min(1,t*3+1-gone):0,1-gone),whole=[i/4,0,.25,1];
      if(up>.01){
        // Its shadow in the hollow: all of it, or what is left.
        const [p0,p1,s0,s1]=tail[i]<1?TORN[0]:[0,1,0,1];
        quad(tail[i]<1?torn:fish,[i/4,s0,.25,s1-s0],a.x+up*P.fh*.02,a.y+up*P.fh*.03+((p0+p1)/2-.5)*l,l*CELL,(p1-p0)*l,turn,soak*(1-gone),.42*up,i+1,dpr);
      }
      if((out[i]<=.5&&!crack[i])||!torn.naturalWidth){quad(fish,whole,x,y,l*CELL,l,turn,seen,0,i+1,dpr);return;}
      // Torn faces under, the halves over them: the faces show as the gap opens.
      for(const j of [2,3,0,1]){
        const n=j%2,sign=n?1:-1,[p0,p1,s0,s1]=TORN[j],lean=turn+sign*(.035*clamp(g/.045)+.06*g);
        if(n&&tail[i]<=0)continue;
        const along=(MID[n]-.5)*l+sign*b.gap*g,cx=x-Math.sin(turn)*along,cy=y+Math.cos(turn)*along+sign*b.sway*g;
        const off=((p0+p1)/2-MID[n])*l;
        quad(torn,[i/4,s0,.25,s1-s0],cx-Math.sin(lean)*off,cy+Math.cos(lean)*off,l*CELL,(p1-p0)*l,lean,seen*(n?tail[i]:1),0,i+1+j*7,dpr,n?0:1-tail[i]);
      }
      // One tear: it wells up at the eye and runs a little way down.
      const c=tear[i],s=l/960;
      if(c>0)quad(drop,[0,0,1,1],x+62*s,y+mix(-262,-212,ease(c))*s,mix(44,78,c)*s,mix(58,110,c)*s,-.05,seen*clamp(c*3)*(1-t),0,i+11,dpr);
    });
  }
  function near(){const r=scene.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0;}
  function step(now){
    frame=0;
    const dt=Math.min(50,now-last||16);last=now;
    let rest=true;
    const q=ms=>still.matches?1:1-Math.exp(-dt/ms);
    for(let i=0;i<4;i++){
      const to=open===i&&!out.some((o,k)=>k!==i&&o>.45)?1:0,by=dt/(to?1750:1100);
      out[i]=still.matches?to:to>out[i]?Math.min(1,out[i]+by):Math.max(0,out[i]-by);
      if(out[i]!==(open===i?1:0))rest=false;
      // Once torn it stays torn; the tear comes when it is back in its hollow.
      if(out[i]>.6)crack[i]=1;
      // Only the head goes back.
      if(crack[i]&&open!==i&&tail[i]>0){tail[i]=still.matches?0:Math.max(0,tail[i]-dt/650);rest=false;}
      // Taken out again, it is shown whole, with the story between the halves.
      if(open===i&&tail[i]<1&&out[i]>.2){tail[i]=still.matches?1:Math.min(1,tail[i]+dt/600);rest=false;}
      const cry=crack[i]&&out[i]<.04?1:0;
      if(tear[i]!==cry){tear[i]=still.matches?cry:cry?Math.min(1,tear[i]+dt/1100):Math.max(0,tear[i]-dt/250);rest=false;}
      const up=open<0&&(over===i||hop===i)?1:0;
      lift[i]+=(up-lift[i])*q(130);
      if(Math.abs(up-lift[i])<.004)lift[i]=up;else rest=false;
    }
    // The story comes once the halves have really parted.
    scene.classList.toggle('is-split',open>=0&&out[open]>.72);
    draw();
    if(!rest&&near())run();
  }
  function run(){if(!frame){if(!timer)last=0;frame=requestAnimationFrame(step);}}
  // Each says its few words as the cursor passes over it. Where there is no
  // cursor they speak in turn. Until one has been chosen they go on stirring,
  // so it shows that they can be taken out.
  const cursor=matchMedia('(hover:hover)');
  let began=0;
  function speak(now){
    if(!laid){if(began){began=0;says.forEach(p=>p.classList.remove('is-on'));}return;}
    if(!began)began=now;
    if(cursor.matches){says.forEach((p,i)=>p.classList.toggle('is-on',open<0&&over===i));return;}
    const said=still.matches?4:Math.floor((now-began)/750);
    says.forEach((p,i)=>{if(i<said&&!p.classList.contains('is-on')){p.classList.add('is-on');if(open<0){hop=i;hopAt=now;}}});
  }
  function tick(){
    beat=(beat+1)%3;
    lines.forEach((o,i)=>{if(o.set.length&&says[i].classList.contains('is-on'))o.d.setAttribute('d',o.set[beat]);});
    const now=performance.now();
    speak(now);
    if(hop>=0&&now-hopAt>480)hop=-1;
    else if(!seen&&open<0&&over<0&&laid&&now-hopAt>2600){hop=tick.n=((tick.n??-1)+1)%4;hopAt=now;}
    run();
  }
  function choose(i,focus){
    if(i===open)return;
    const was=open;open=i;hop=-1;over=-1;
    if(i>=0){seen=1;stories[i].querySelector('.mould-text').scrollTop=0;}
    scene.classList.toggle('is-open',i>=0);
    stories.forEach((s,k)=>{s.classList.toggle('is-on',k===i);s.inert=k!==i;});
    picks.forEach((b,k)=>{b.setAttribute('aria-expanded',k===i);b.inert=i>=0;});
    held.inert=i<0;
    if(focus){if(i>=0)stories[i].focus({preventScroll:true});else if(was>=0)picks[was].focus({preventScroll:true});}
    last=performance.now();run();
  }
  function check(){
    const r=scene.getBoundingClientRect(),vh=innerHeight,on=near();
    if(on&&!timer&&!still.matches)timer=setInterval(tick,330);
    if(!on){clearInterval(timer);timer=0;if(open>=0){choose(-1);out.fill(0);}if(scene.getBoundingClientRect().top>0){soak=0;laid=false;speak(0);}return;}
    // The copy first; then the mould comes up the page under it as one scrolls,
    // moves it up and out, and stops where it stays.
    const on_=-r.top/vh,top=P?P.y-P.M.H/2*P.k:0,from=vh*1.03-top;
    below=Math.max(0,from-Math.max(0,on_-1.05)*vh);
    const natural=parseFloat(getComputedStyle(intro).getPropertyValue('--lift'))||vh*.12;
    // It is clear of the page by the time the mould has come to rest.
    const foot=natural+intro.offsetHeight,push=Math.min(0,top+below-vh*(P?.tall?.07:.1)-foot,-(foot+vh*.05)*ramp(1-below/from,.35,.97));
    intro.style.opacity='';intro.style.translate=`0 ${push.toFixed(1)}px`;
    for(const part of [art,body,plate,hint])part.style.translate=below?`0 ${below.toFixed(1)}px`:'';
    const s=on_>.6?1:0,was=laid;
    laid=s===1&&below<vh*.04;
    scene.classList.toggle('is-laid',laid);
    if(s!==soak||was!==laid){soak=s;speak(performance.now());run();}
    // Scrolled back above the mould, the pastry goes back in.
    if(below>vh*.12&&open>=0)choose(-1);
  }
  picks.forEach((b,i)=>{
    b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){over=i;speak(performance.now());run();}});
    b.addEventListener('pointerleave',()=>{if(over===i)over=-1;speak(performance.now());run();});
    b.addEventListener('focus',()=>{if(b.matches(':focus-visible')){over=i;speak(performance.now());run();}});
    b.addEventListener('blur',()=>{if(over===i)over=-1;speak(performance.now());run();});
    b.addEventListener('click',e=>choose(i,e.detail===0));
  });
  backs.forEach(b=>b.addEventListener('click',e=>choose(-1,e.detail===0)));
  scene.addEventListener('keydown',e=>{if(e.key==='Escape'&&open>=0)choose(-1,true);});
  addEventListener('keydown',e=>{if(e.key==='Escape'&&open>=0&&!scene.contains(document.activeElement))choose(-1);});
  // The sheets go to the graphics card while nothing is happening, so that the
  // first pastry to be chosen does not stall.
  const idle=window.requestIdleCallback||(f=>setTimeout(f,300));
  function warm(){
    idle(async()=>{
      for(const img of [fish,torn,drop,P?.M.img])if(img?.naturalWidth){
        await img.decode?.().catch(()=>{});
        if(ready&&gl&&!tex.has(img))bind(img);
      }
    });
  }
  const loaded=()=>{setup();ready=true;plan();check();draw();warm();};
  fish.onload=loaded;torn.onload=drop.onload=()=>{draw();warm();};
  fish.src='images/mould-fish.webp';torn.src='images/mould-torn.webp';drop.src='images/mould-tear.webp?v=2';
  art.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;});
  art.addEventListener('webglcontextrestored',loaded);
  stories.forEach(s=>{s.inert=true;});held.inert=true;
  const refit=()=>{plan();check();draw();};
  addEventListener('resize',refit);new ResizeObserver(refit).observe(intro);
  document.fonts?.ready.then(refit);
  addEventListener('scroll',check,{passive:true});
  refit();
})();
