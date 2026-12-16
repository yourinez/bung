// Body copy: a paragraph never ends on a line holding only a word or so.
// The last word is taken up into the line above by letting the paragraph run
// slightly wider (and a hair tighter). Where there is no room for that, the
// lines are evened out instead, so the last one carries a proper share.
(()=>{
  const SHORT=.34, WIDER=1.14;
  const copy=[...document.querySelectorAll('.account p,.place-copy p,.sales-step p')]
    .filter(p=>!p.closest('blockquote,.sub-head,.person-tag,.place-reveal'));
  const notes=[...document.querySelectorAll('.sales-step')];
  const range=document.createRange();
  function lines(p){
    range.selectNodeContents(p);
    const rows=[];
    for(const r of range.getClientRects()){
      if(r.width<1)continue;
      const row=rows.find(q=>Math.abs(q.y-(r.top+r.height/2))<r.height*.5);
      if(row){row.l=Math.min(row.l,r.left);row.r=Math.max(row.r,r.right)}
      else rows.push({y:r.top+r.height/2,l:r.left,r:r.right});
    }
    rows.sort((a,b)=>a.y-b.y);
    return {n:rows.length,last:rows.length?rows.at(-1).r-rows.at(-1).l:0,wide:Math.max(0,...rows.map(q=>q.r-q.l))};
  }
  function set(p,width,tight){
    p.style.width=p.style.maxWidth=width+'px';
    p.style.letterSpacing=tight?`calc(${p.dataset.track} - ${tight}em)`:'';
  }
  function tidy(p,box,W){
    if(!W)return;
    const was=lines(p);
    if(was.n<2||was.last>=W*SHORT)return;
    const track=getComputedStyle(p).letterSpacing;
    p.dataset.track=track==='normal'?'0px':track;
    const room=p.closest('.sales-step,.is-airy')?W:Math.max(W,Math.min(W*WIDER,document.documentElement.clientWidth-box.left-Math.min(box.left,64)));
    for(const tight of [0,.01,.02]){
      for(let w=W;w<=room+.5;w+=6){
        set(p,w,tight);
        if(lines(p).n<was.n)return;
      }
    }
    // No room: the widest measure that still gives the last line its share.
    for(let w=W;w>W*.7;w-=4){
      set(p,w,0);
      const now=lines(p);
      if(now.n>was.n)break;
      if(now.last>=w*SHORT)return;
    }
    set(p,W,0);
  }
  let at=0, timer=0;
  function run(){at=document.documentElement.clientWidth;
    // Every paragraph goes back to its natural measure before any is read:
    // one left wide would stretch the block its neighbours sit in.
    for(const box of notes)box.style.removeProperty('width');
    for(const p of copy){
      for(const k of ['width','max-width','letter-spacing'])p.style.removeProperty(k);
      p.style.textWrap='wrap';
    }
    const measures=copy.map(p=>[p.getBoundingClientRect(),p.clientWidth]);
    copy.forEach((p,i)=>tidy(p,...measures[i]));
    // A note is as wide as its longest line, with the same margin all round.
    for(const box of notes){
      const css=getComputedStyle(box), edge=box.offsetWidth-box.clientWidth+parseFloat(css.paddingLeft)+parseFloat(css.paddingRight);
      const wide=Math.max(...[...box.children].map(el=>lines(el).wide));
      if(wide)box.style.width=Math.min(box.offsetWidth,Math.ceil(wide+edge)+1)+'px';
    }
    dispatchEvent(new Event('scroll'))}
  document.fonts.ready.then(run);
  addEventListener('resize',()=>{
    clearTimeout(timer);
    timer=setTimeout(()=>{if(document.documentElement.clientWidth!==at)run()},120);
  });
})();
