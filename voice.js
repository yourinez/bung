// The words around '귀천', and the short quotes within the copy, stand in ink
// that never quite dries, and drifts (the large quotes hold still, and only
// come up out of a blur: the end of article-type.css):
// the letters rise and lean one after another, a slow swell running through the
// line, as if it lay on water. Over that goes a trace of the pastries' tremble,
// four drawings to the second. Each letter is inked once (the filters in
// index.html) and only its place moves, so the movement is never held up.
(()=>{
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const make=(name,text)=>{const i=document.createElement('i');i.className=name;if(text)i.textContent=text;return i;};
  const segment=window.Intl?.Segmenter?new Intl.Segmenter('ko',{granularity:'grapheme'}):null;
  const letters=word=>segment?[...segment.segment(word)].map(s=>s.segment):[...word];
  // The words are read out whole; what is seen is their letters.
  function split(line,byWord){
    const heard=document.createElement('span');
    heard.className='say-heard';heard.textContent=line.textContent.replace(/\s+/g,' ').trim();
    const walk=document.createTreeWalker(line,NodeFilter.SHOW_TEXT),texts=[];
    while(walk.nextNode())texts.push(walk.currentNode);
    let at=0;
    for(const text of texts){
      const out=document.createDocumentFragment();
      for(const bit of text.data.split(/(\s+)/)){
        if(!bit)continue;
        if(!bit.trim()){out.append(bit);at+=byWord?0:.6;continue;}
        const word=make('say-w');
        word.setAttribute('aria-hidden','true');
        for(const piece of byWord?[bit]:letters(bit)){
          const place=make('say-c');
          // The swell, and each a little out of step with it.
          place.style.setProperty('--at',(at+Math.random()*.9).toFixed(2));
          // Where its own hand-drawn tremble takes it.
          const way=Math.random()*Math.PI*2;
          place.style.setProperty('--jx',Math.cos(way).toFixed(2));place.style.setProperty('--jy',Math.sin(way).toFixed(2));
          place.append(make('say-i',piece));
          word.append(place);at+=byWord?1.6:1;
        }
        out.append(word);
      }
      text.replaceWith(out);
    }
    line.prepend(heard);
    line.classList.add('is-said');
    if(byWord)line.classList.add('is-small');
    eye.observe(line);
  }
  const eye=new IntersectionObserver(list=>{
    for(const e of list)e.target.classList.toggle('is-adrift',e.isIntersecting);
  },{rootMargin:'10% 0px'});
  document.querySelectorAll('.bias-lead,.bias-tail').forEach(line=>{
    if(!line.querySelector('.is-said')&&!line.closest('.is-said'))split(line,false);
  });
  document.querySelectorAll('.step-quote p').forEach(line=>split(line,true));

  // '귀천' and '선입견' are one pool of ink: there the ink itself flows, between
  // two fields of noise that turn slowly into one another.
  const NS='http://www.w3.org/2000/svg',LAP=9000,scene=document.querySelector('.chapter-transition');
  const a=document.querySelector('feTurbulence[data-boil]');
  if(!a||!scene)return;
  const add=(name,attrs,after)=>{
    const node=document.createElementNS(NS,name);
    for(const k in attrs)node.setAttribute(k,attrs[k]);
    after.after(node);return node;
  };
  const OPAQUE='1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1',name=a.getAttribute('result'),b=a.cloneNode();
  a.setAttribute('result',name+'-a');
  b.setAttribute('seed',+a.getAttribute('seed')+37);b.setAttribute('result',name+'-b');
  const a1=add('feColorMatrix',{in:name+'-a',type:'matrix',values:OPAQUE,result:name+'-a1'},a);
  a1.after(b);
  const b1=add('feColorMatrix',{in:name+'-b',type:'matrix',values:OPAQUE,result:name+'-b1'},b);
  const mix=add('feComposite',{in:name+'-a1',in2:name+'-b1',operator:'arithmetic',k1:0,k2:1,k3:0,k4:0,result:name},b1);
  const result=scene.querySelector('.bias-result'),morph=scene.querySelector('.rank-morph');
  let frame=0,last=0,at=0;
  function flow(now){
    frame=requestAnimationFrame(flow);
    at+=Math.min(now-last,50);last=now;
    if(scene.querySelector('.is-melting')||!/ink-head/.test(result.style.filter+morph.style.filter))return;
    const t=at/LAP*Math.PI*2,c=Math.cos(t),s=Math.sin(t);
    mix.setAttribute('k2',c.toFixed(4));mix.setAttribute('k3',s.toFixed(4));mix.setAttribute('k4',(.5*(1-c-s)).toFixed(4));
  }
  new IntersectionObserver(([e])=>{
    const on=e.isIntersecting&&!still.matches;
    if(on&&!frame){last=performance.now();frame=requestAnimationFrame(flow);}
    if(!on&&frame){cancelAnimationFrame(frame);frame=0;}
  }).observe(scene);
})();
