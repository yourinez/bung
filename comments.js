// The readers' board at the foot of the page. Anyone can stick up a note, with no
// account; the empty one at the head of the wall is written on where it hangs, and
// signed with whatever name one likes, or none. The notes are kept in Firestore (comments-config.js says
// which project, firestore.rules what is allowed) and reached over plain HTTP.
// Until a project is named, the board only tries itself out on the maker's own
// computer, and keeps the notes in that browser.
(()=>{
  const board=document.querySelector('.reader-board');
  if(!board)return;
  const $=q=>board.querySelector(q),form=$('.note-form'),field=$('textarea'),sign=$('.note-form input'),send=$('.note-send'),word=$('.note-status'),wall=$('.note-list'),more=$('.note-more');
  const PAGE=30,{projectId:id='',apiKey:key=''}=window.COMMENTS||{};
  const home=location.protocol==='file:'||/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const say=text=>{word.textContent=text;};

  // Both stores read a page of notes, newest first, and add one.
  const path=`projects/${id}/databases/(default)/documents`;
  async function call(what,body){
    const r=await fetch(`https://firestore.googleapis.com/v1/${path}:${what}?key=${encodeURIComponent(key)}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    if(!r.ok)throw new Error(`${what} ${r.status}`);
    return r.json();
  }
  const parted=all=>{const m=/^([^]+)\n\n— ([^\n]{1,12})$/.exec(all);return m?{text:m[1],name:m[2]}:{text:all,name:''};};
  const cloud={
    // The name is kept as the last line of the note.
    async read(after){
      const q={from:[{collectionId:'comments'}],orderBy:[{field:{fieldPath:'at'},direction:'DESCENDING'}],limit:PAGE};
      if(after)q.startAt={values:[{timestampValue:after}],before:false};
      return (await call('runQuery',{structuredQuery:q})).filter(x=>x.document).map(({document:{fields:f}})=>({...parted(f.text.stringValue),at:f.at.timestampValue}));
    },
    async add(text,name){
      const id=[...crypto.getRandomValues(new Uint8Array(15))].map(v=>v.toString(16).padStart(2,'0')).join('');
      const r=await call('commit',{writes:[{update:{name:`${path}/comments/${id}`,fields:{text:{stringValue:name?`${text}\n\n— ${name}`:text}}},currentDocument:{exists:false},updateTransforms:[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}]}]});
      return {text,name,at:r.writeResults?.[0]?.transformResults?.[0]?.timestampValue||r.commitTime||new Date().toISOString()};
    },
  };
  const KEEP='bung-notes-preview';
  const kept=()=>{try{return JSON.parse(localStorage.getItem(KEEP))||[];}catch{return [];}};
  const local={
    async read(after){const all=kept(),i=after?all.findIndex(n=>n.at<after):0;return i<0?[]:all.slice(i,i+PAGE);},
    async add(text,name){const n={text,name,at:new Date().toISOString()};localStorage.setItem(KEEP,JSON.stringify([n,...kept()]));return n;},
  };
  const store=id&&key?cloud:home?local:null;

  const day=at=>{const d=new Date(at),p=v=>String(v).padStart(2,'0');return `${d.getFullYear()}.${p(d.getMonth()+1)}.${p(d.getDate())}`;};
  function card({text,name,at},fresh){
    const li=document.createElement('li'),p=document.createElement('p'),foot=document.createElement('div'),b=document.createElement('span'),t=document.createElement('time');
    li.className=fresh?'note is-fresh':'note';foot.className='note-foot';
    p.textContent=text;b.textContent=name||'';t.textContent=day(at);t.dateTime=at;foot.append(b,t);li.append(p,foot);
    return li;
  }
  let last='',busy=false;
  async function load(){
    more.disabled=true;
    try{
      const notes=await store.read(last);
      wall.append(...notes.map(n=>card(n)));
      if(notes.length)last=notes[notes.length-1].at;
      more.hidden=notes.length<PAGE;more.textContent='더 보기';
    }catch(e){console.warn(e);more.hidden=false;more.textContent='메모를 불러오지 못했어요. 다시 불러오기';}
    more.disabled=false;
  }
  const tally=()=>{send.disabled=busy||!field.value.trim();};
  async function stick(e){
    e.preventDefault();
    const text=field.value.trim();
    if(!text||busy)return;
    busy=true;tally();say('');
    try{
      wall.prepend(card(await store.add(text,sign.value.trim()),true));
      field.value='';say('');
    }catch(err){console.warn(err);say('붙이지 못했어요. 잠시 뒤에 다시 눌러주세요.');}
    // A breath between two notes from the same hand.
    setTimeout(()=>{busy=false;tally();},3000);
  }

  if(!store){field.disabled=sign.disabled=send.disabled=true;say('게시판을 준비하고 있어요.');return;}
  if(store===local)say('미리보기: 이 브라우저에만 저장됩니다.');
  form.addEventListener('submit',stick);field.addEventListener('input',tally);more.addEventListener('click',load);tally();
  // Nothing is asked for until the reader is nearly here.
  new IntersectionObserver((seen,eye)=>{
    if(!seen.some(s=>s.isIntersecting))return;
    eye.disconnect();
    const hand=document.createElement('link');hand.rel='stylesheet';hand.href='https://fonts.googleapis.com/css2?family=Gaegu:wght@700&display=swap';document.head.append(hand);
    load();
  },{rootMargin:'150% 0px'}).observe(board);
})();
