// Where everything stands behind the stall. The stall is one painting: the
// street, the shelf, and the display case, empty, where the notes will be stuck.
// The four things that can be chosen are paintings of their own, laid over it,
// so that they can move; the mould and the kettle are larger than the page and
// run off it. It is laid out for whatever shape the page has.
window.layBench=(W,H)=>{
  const tall=W/H<1.15,w=tall?1095:1447,u=W/w,h=H/u,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const B=tall?{src:'tall',h:1806,shelf:560,board:64,lip:72}:{src:'wide',h:880,shelf:470,board:46,lip:42};
  const my=tall?h*.69:h-Math.max(h*.43,330),mh=tall?clamp(h*.37,560,880):(h-my)*1.2,mw=tall?mh*2:Math.max(mh*2200/750,1580),mx=tall?-mw*.055:-95;
  // The painting gives a little in height; its foot is the front of the tray.
  const lip=my+(tall?66:72),k=clamp((lip-(tall?clamp(h*.165,250,390):168))/(B.h-B.shelf),.55,1.12),top=lip-B.h*k,shelf=top+B.shelf*k;
  const kw=tall?clamp(h*.29,470,690):clamp(h*.66,440,640),kh=kw*1120/1300,kx=w-kw*(tall?.83:.915),ky=h-kh*(tall?.86:.8);
  const cw=tall?clamp((shelf-110)*1.5,200,390):clamp((shelf-20)*1.5,180,250),ch=cw*2/3,cx=tall?1000-cw:1110,cy=shelf-ch*.91;
  const bw=tall?Math.min(400,(shelf-60)*2.2):clamp((shelf-24)*2.1,240,330),bh=bw*357/892,bx=tall?80:120,by=shelf-bh*.95;
  const fish=tall?[[0.1611,0.4678],[0.39,0.4678],[0.6044,0.4711],[0.8344,0.47]]:[[0.1573,0.4827],[0.3886,0.484],[0.6059,0.4853],[0.8386,0.4853]],[fx,fy]=tall?[23.00,67.67]:[23.09,70.40];
  const hole=fish[tall?0:1],hx=mx+hole[0]*mw,hy=my+hole[1]*mh,lift=tall?250:190;
  const px=v=>`${(v*u).toFixed(1)}px`,at=(x,y,a,b)=>`left:${px(x)};top:${px(y)};width:${px(a)};height:${px(b)}`,t=tall?'-tall':'';
  const html=`
    <img class="bench-back" src="images/bench-${B.src}.webp?v=9" alt="" style="${at(0,top,w,B.h*k)}">
    <div class="bench-sky" style="${at(0,top,w,B.h*k)};-webkit-mask-image:url(images/bench-${B.src}-sky.webp?v=9);mask-image:url(images/bench-${B.src}-sky.webp?v=9)"><i class="b-day"></i><i class="b-night"></i></div>
    <div class="bench-counter" style="${at(0,lip-2,w,h-lip+4)}"></div>
    <div class="bench-prop b-bag" style="${at(bx,by,bw,bh)}"><span class="b-glow"></span><img src="images/bench-bag.webp?v=12" alt=""></div>
    <div class="bench-prop b-clock" style="${at(cx,cy,cw,ch)}"><img src="images/bench-clock.webp?v=9" alt=""><svg class="bench-digits" viewBox="0 0 924 320"></svg></div>
    <div class="bench-prop b-mould" style="${at(mx,my,mw,mh)}"><img src="images/bench-mould${t}.webp?v=9" alt="">${['batter','baked'].map(n=>fish.map(([x,y],i)=>`<span class="b-${n}${i===(tall?0:1)?' is-poured':''}" style="--f:${i};left:${(x*100).toFixed(2)}%;top:${(y*100).toFixed(2)}%;width:${fx}%;height:${fy}%;background-image:url(images/bench-${n}${t}.webp?v=9)"></span>`).join('')).join('')}</div>
    <span class="b-pour" style="${at(hx-9,hy-lift,20,lift+10)}"></span>
    <div class="bench-prop b-kettle" style="${at(kx,ky,kw,kh)};--dx:${px(hx-kx-kw*.105)};--dy:${px(hy-lift-ky-kh*.36)}"><img src="images/bench-kettle.webp?v=9" alt=""></div>`;
  const box=(x,y,a,b)=>[x*u,y*u,a*u,b*u];
  const items={
    clock:box(cx,cy,cw,ch),bag:box(bx,by-14,bw,bh+28),
    mould:box(0,my,w,h-my),kettle:box(kx+kw*.04,ky,Math.min(kw,w-kx)-kw*.04,h-ky),
  };
  // The case, where the notes go: clear of the shelf, the uprights and the mould.
  const edge=tall?34:58,caseTop=shelf+B.board*k+(tall?22:16),caseEnd=tall?my+10:Math.max(my-8,ky+kh*.03);
  return {html,items,tall,unit:u,board:box(edge,caseTop,w-edge*2,caseEnd-caseTop)};
};
