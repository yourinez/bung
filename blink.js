// The reader's own eyelids: the title of part three is shut out by them, and
// when they open again one stands behind the stall (bench.js leads them).
// makeLids(canvas) gives back draw(open, plain): 0 shut, 1 clear of the page;
// plain is a mere fade, for whoever wants less motion.
window.makeLids=canvas=>{
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false}),flat=gl?null:canvas.getContext('2d');
  const FRAG=`precision highp float;uniform vec2 size;uniform float o,plain,dot_;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=gl_FragCoord.xy/size*2.-1.,q=gl_FragCoord.xy/dot_;
  // On an upright page only the middle of the eye is seen, so it bows less.
  p.x*=mix(.5,1.,smoothstep(.4,1.4,size.x/size.y));
  float g=n(q/1.3)*.6+n(q/3.1+9.)*.4-.5;
  // Where they meet: low, and bowed, as the upper one does most of the way.
  float bow=1.-p.x*p.x,seam=-.2-.13*bow;
  // Barely open it is a slit that closes at the corners.
  float part=mix(1.-.96*p.x*p.x,1.-.27*p.x*p.x,smoothstep(0.,.8,o));
  float w=.05+.15*o,wave=(n(vec2(p.x*3.+4.,1.))-.5)*.05*(1.-o);
  float up=seam+wave+o*2.1*part,low=seam+wave-o*1.42*part;
  float y=p.y+g*w*.85;
  float a=max(smoothstep(up-w,up+w*.25,y),smoothstep(low+w,low-w*.25,y));
  a=max(a,1.-smoothstep(0.,.05,o));
  a=mix(a,1.-o,plain);
  // A little of the light outside comes red through the skin.
  float near=exp(-pow(abs(p.y-seam)/(.5+o),2.)*2.2)*(1.-.5*p.x*p.x);
  float cloud=n(p*vec2(2.4,1.6)+3.)*.6+n(p*vec2(6.,4.))*.4;
  vec3 c=vec3(.062,.038,.030)+vec3(.20,.068,.034)*near*(.35+.65*cloud)*.8+g*.035;
  gl_FragColor=vec4(c*a,a);
}`;
  let U=null;
  function setup(){
    const p=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],[gl.FRAGMENT_SHADER,FRAG]]){
      const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);
    }
    gl.linkProgram(p);gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    U=Object.fromEntries(['size','o','plain','dot_'].map(k=>[k,gl.getUniformLocation(p,k)]));
  }
  let last=[0,false];
  if(gl){setup();
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();U=null;});
    canvas.addEventListener('webglcontextrestored',()=>{setup();draw(...last);});}
  function draw(o,plain){
    last=[o,plain];
    canvas.style.visibility=o>=1?'hidden':'visible';
    if(o>=1)return;
    const dpr=Math.min(devicePixelRatio||1,1.5),w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr);
    if(!w||!h)return;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    if(gl){
      if(!U)return;
      gl.viewport(0,0,w,h);gl.uniform2f(U.size,w,h);gl.uniform1f(U.o,o);gl.uniform1f(U.plain,plain?1:0);gl.uniform1f(U.dot_,dpr);gl.drawArrays(gl.TRIANGLES,0,3);
    }else{flat.clearRect(0,0,w,h);flat.globalAlpha=1-o;flat.fillStyle='#1c100c';flat.fillRect(0,0,w,h);}
  }
  return draw;
};
