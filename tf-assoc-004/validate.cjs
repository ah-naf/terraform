// usage: node validate.cjs  (needs jsdom; set JSDOM_PATH to its node_modules)
const {JSDOM,VirtualConsole}=require((process.env.JSDOM_PATH||'')+'/jsdom');
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/terraform-associate-004-notes.html','utf8');
const errs=[];const vc=new VirtualConsole();
vc.on('jsdomError',e=>errs.push('jsdomError: '+(e.detail||e.message)));vc.on('error',e=>errs.push('console.error: '+e));
const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,url:'http://localhost/',beforeParse(w){w.confirm=()=>true;w.HTMLElement.prototype.scrollIntoView=()=>{};w.scrollTo=()=>{};w.matchMedia=()=>({matches:false});}});
const w=dom.window,d=w.document;let fail=0;
const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
const expect='1a 1b 1c 2a 2b 2c 2d 3a 3b 3c 3d 3e 3f 3g 4a 4b 4c 4d 4e 4f 4g 4h 5a 5b 5c 5d 6a 6b 6c 6d 7a 7b 7c 8a 8b 8c 8d'.split(' ');
const missing=expect.filter(i=>!d.getElementById('s-'+i));ok(!missing.length,'all 37 sub-objectives present '+missing);
const ids=new Set([...d.querySelectorAll('[id]')].map(e=>e.id));
const bad=[...d.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href').slice(1)).filter(h=>h&&!ids.has(h)&&!['quiz','cards'].includes(h));
ok(!bad.length,'no broken anchors '+[...new Set(bad)].slice(0,10));
const dup=[...d.querySelectorAll('[id]')].map(e=>e.id).filter((x,i,a)=>a.indexOf(x)!==i);ok(!dup.length,'no duplicate ids '+dup.slice(0,5));
ok(!/https?:\/\/[^"']*\.(js|css)["']/.test(html.replace(/<a [^>]*>/g,'')),'no external script/style');
ok(!d.querySelector('script[src],link[rel=stylesheet]'),'no src/link tags');
ok(['4f','4g','4h','8c'].every(i=>d.querySelector('#s-'+i+' .subhead .new')),'NEW badges on 4f 4g 4h 8c');
ok(d.querySelectorAll('.codewrap .copy').length>50,'copy buttons: '+d.querySelectorAll('.codewrap .copy').length);
ok(d.querySelectorAll('pre code span[class^="tk-"]').length>100,'syntax tokens rendered');
// progress
const cb=d.querySelector('#s-3b .studied');cb.checked=true;cb.dispatchEvent(new w.Event('change'));
const r=d.querySelector('#s-3b input[value="r"]');r.checked=true;r.dispatchEvent(new w.Event('change'));
ok(d.getElementById('pl-studied').textContent==='1','progress studied=1');
ok(d.getElementById('pl-r').textContent==='1','confidence red=1');
ok(d.querySelector('#all-bar i').style.width.startsWith('2.7'),'overall bar updates');
ok(JSON.parse(w.localStorage.getItem('tf004.v1')).studied['3b'],'persisted to localStorage');
// search
const q=d.getElementById('q');q.value='backend';q.dispatchEvent(new w.Event('input'));
setTimeout(()=>{
 ok(d.querySelectorAll('mark.hit').length>0,'search marks matches: '+d.querySelectorAll('mark.hit').length);
 ok([...d.querySelectorAll('.sub')].some(s=>s.hidden),'search filters sections');
 q.value='';q.dispatchEvent(new w.Event('input'));
 setTimeout(()=>{
  ok(!d.querySelector('mark.hit')&&![...d.querySelectorAll('.sub')].some(s=>s.hidden),'search clears');
  // quiz
  d.getElementById('qz-mock').click();
  ok(!d.getElementById('qz-run').hidden,'mock exam starts');
  const n=d.querySelector('.qhead span').textContent;
  d.querySelector('.opt input').click();d.querySelector('.opt input').dispatchEvent(new w.Event('change'));
  for(let i=0;i<5;i++){const nb=d.getElementById('qn');if(nb&&!nb.disabled)nb.click()}
  d.getElementById('qe').click();
  ok(!d.getElementById('qz-result').hidden&&/%/.test(d.getElementById('qz-result').textContent),'quiz finishes with score ('+n+')');
  // weak filter
  d.getElementById('qr-again').click();d.getElementById('qz-scope').value='weak';d.getElementById('qz-scope').dispatchEvent(new w.Event('change'));
  d.getElementById('qz-mode').value='practice';d.getElementById('qz-n').value=5;d.getElementById('qz-start').click();
  ok(!d.getElementById('qz-run').hidden,'weak-area quiz starts');
  // sub quiz practice check
  d.getElementById('qz-run').hidden=true;d.getElementById('qz-setup').hidden=false;
  d.getElementById('qz-scope').value='sub';d.getElementById('qz-scope').dispatchEvent(new w.Event('change'));d.getElementById('qz-sub').value='4g';d.getElementById('qz-start').click();
  d.querySelector('.opt input').dispatchEvent(new w.Event('change'));d.querySelector('.opt input').checked=true;
  // flashcards
  d.getElementById('fc-start').click();
  ok(!d.getElementById('fc-run').hidden&&d.querySelector('#fc-card'),'flashcards start');
  d.getElementById('fc-card').click();ok(d.querySelector('.face.back'),'card flips');
  d.getElementById('fc-yes').click();ok(Object.keys(JSON.parse(w.localStorage.getItem('tf004.v1')).known).length===1,'known persisted');

  // ---- v2 UI ----
  d.getElementById('qz-run').hidden=true;
  ok(d.querySelectorAll('.tile').length===37,'map has 37 tiles');
  ok(d.body.classList.contains('mode-focus'),'focus mode default');
  w.location.hash='#s-4g';
  setTimeout(()=>{
   const cur=d.querySelector('.sub.cur');ok(cur&&cur.id==='s-4g'&&d.body.classList.contains('view-sub'),'tile route opens single sub (focus)');
   const tabs=[...cur.querySelectorAll('[role=tab]')];ok(tabs.length>=5,'tabs rendered: '+tabs.map(t=>t.dataset.tab).join(','));
   tabs.find(t=>t.dataset.tab==='traps').click();ok(cur.querySelector('[data-pane=traps]').classList.contains('on')&&!cur.querySelector('[data-pane=learn]').classList.contains('on'),'tab switch');
   // every sub: play quiz answering correctly via DATA mapping (checks shuffle mapping)
   const DATA=JSON.parse(d.getElementById('data').textContent);let bad=0,total=0;
   d.querySelectorAll('.sub:not(.ref)').forEach(art=>{
     const t=art.querySelector('[data-tab=quiz]');if(!t)return;t.click();
     const sid=art.id.slice(2),qs=DATA.questions.filter(q=>q.sub===sid);
     for(let k=0;k<qs.length;k++){
       const q=qs.find(x=>art.querySelector('.qtext')&&art.querySelector('.qtext').innerHTML===x.q)||qs[k];
       art.querySelectorAll('.opt input').forEach(inp=>{if(q.answer.includes(+inp.value)){inp.checked=true;inp.dispatchEvent(new w.Event('change'))}});
       art.querySelector('[data-a=check]').click();total++;
       if(!art.querySelector('.fb.ok'))bad++;
       art.querySelector('[data-a=next]').click();
     }
     if(!art.querySelector('.qsum'))bad++;
   });
   ok(bad===0,'all '+total+' inline questions: correct picks score correct after shuffle (bad='+bad+')');
   const qres=JSON.parse(w.localStorage.getItem('tf004.v1')).qres;ok(Object.keys(qres).length===total,'quiz results persisted');
   // wrong pick + retry wrong
   const a2=d.getElementById('s-1a');a2.querySelector('[data-tab=quiz]').click();
   ok(!!a2.querySelector('.qsum'),'quiz summary after completion');
   a2.querySelector('[data-a=ra]').click();
   const q1=DATA.questions.find(x=>x.sub==='1a');
   const wrongInp=[...a2.querySelectorAll('.opt input')].find(i=>!q1.answer.includes(+i.value)&&true);
   wrongInp.checked=true;wrongInp.dispatchEvent(new w.Event('change'));a2.querySelector('[data-a=check]').click();
   ok(!!a2.querySelector('.fb.no')&&a2.querySelector('.opt.right'),'wrong answer shows red feedback + reveals correct');
   // inline cards
   d.getElementById('s-3b').querySelector('[data-tab=cards]').click();
   ok(d.querySelector('#s-3b .cp .card'),'inline cards render');
   // all mode
   d.getElementById('m-all').click();ok(d.body.classList.contains('mode-all'),'all-notes mode');
   d.getElementById('collapse').click();ok(d.querySelector('.sub.closed'),'collapse all');
   d.getElementById('expand').click();ok(!d.querySelector('.sub.closed'),'expand all');
   console.log(errs.length?'JS ERRORS:\n'+errs.join('\n'):'PASS no JS errors');
   process.exit(fail||errs.length?1:0);
  },100);
  return;
  // legacy tail below unreachable
    console.log(errs.length?'JS ERRORS:\n'+errs.join('\n'):'PASS no JS errors');
  process.exit(fail||errs.length?1:0);
 },200);
},200);
