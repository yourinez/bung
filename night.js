// The night behind the queue: nothing in it but the dark, and a little cold
// haze low down where the line runs off. Painted once for each size.
function makeNight(cv){
  if(!cv)return null;
  let seen='';
  const paint=()=>{
    const W=cv.clientWidth,H=cv.clientHeight;
    if(!W||!H||seen===W+'x'+H)return;
    seen=W+'x'+H;cv.width=W;cv.height=H;
    const narrow=W/H<.8,g=cv.getContext('2d'),far=narrow?.7:.47;
    const air=g.createLinearGradient(0,0,0,H);
    for(const [at,c] of [[0,'#101114'],[far*.5,'#191a1d'],[far,'#2d2d2f'],[far+.16,'#232324'],[1,'#121213']])air.addColorStop(at,c);
    g.fillStyle=air;g.fillRect(0,0,W,H);
    // Paler where the line disappears, darker towards the corners.
    const pool=(x,y,rx,ry,c,a)=>{
      g.save();g.translate(x,y);g.scale(rx,ry);
      const f=g.createRadialGradient(0,0,0,0,0,1);
      for(let i=0;i<=8;i++){const t=i/8;f.addColorStop(t,`rgba(${c},${a*Math.pow(Math.cos(t*Math.PI/2),2)})`)}
      g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore();
    };
    pool(W*(narrow?.3:.36),H*far,W*(narrow?.9:.72),H*.5,'122,120,118',.36);
    pool(W,0,W*.6,H*.6,'8,8,10',.45);
    const im=g.getImageData(0,0,W,H),d=im.data;
    for(let i=0;i<d.length;i+=4){const n=(Math.random()-.5)*11;d[i]+=n;d[i+1]+=n;d[i+2]+=n}
    g.putImageData(im,0,0);
  };
  return v=>{
    cv.style.opacity=v.toFixed(3);cv.style.visibility=v>0?'visible':'hidden';
    if(v>0)paint();
  };
}
