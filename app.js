{
/* ---------- helpers ---------- */
const $=s=>document.querySelector(s), view=$('#view'), dlg=$('#dlg');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>String(n).padStart(2,'0');
const key=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const dt=k=>{const[a,b,c]=k.split('-').map(Number);return new Date(a,b-1,c)};
const add=(k,n)=>{const d=dt(k);d.setDate(d.getDate()+n);return key(d)};
const today=()=>key(new Date());
const diff=(a,b)=>Math.round((dt(b)-dt(a))/864e5);
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const mins=t=>t?+t.slice(0,2)*60+ +t.slice(3,5):null;
const hm=m=>p2(Math.floor(m/60)%24)+':'+p2(m%60);
const MO=['janar','shkurt','mars','prill','maj','qershor','korrik','gusht','shtator','tetor','nëntor','dhjetor'];
const DW=['E diel','E hënë','E martë','E mërkurë','E enjte','E premte','E shtunë'];
const D2=['Di','Hë','Ma','Më','En','Pr','Sh'], ORD=[1,2,3,4,5,6,0];
const nice=k=>{const d=dt(k);return d.getDate()+' '+MO[d.getMonth()]};
const PARTS=[['m','Mëngjesi'],['d','Gjatë ditës'],['n','Mbrëmja']];
const MOODS=['Vështirë','Lodhje','Mirë','Shumë mirë'];
const ic={
check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
cal:'<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4"/>',
book:'<path d="M12 6.5C10 5 7 4.6 4 5v13.5c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.5V5c-3-.4-6 0-8 1.5zM12 6.5V20"/>',
chart:'<path d="M5 20v-7M12 20V5M19 20v-10"/>',plus:'<path d="M12 5v14M5 12h14"/>',
gear:'<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
l:'<path d="M14.5 6L8.5 12l6 6"/>',r:'<path d="M9.5 6l6 6-6 6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>'};
const I=(n,w=2)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic[n]}</svg>`;

/* ---------- data ---------- */
const COLS=['items','goals','tasks','days','settings','books'];
const S=Object.fromEntries(COLS.map(c=>[c,new Map()]));
const got=new Set(), queue=new Map(), busy=new Set();
let db=null, ready=false, tab='sot', day=today(), month=day.slice(0,7), last=today();
const LOCAL=['localhost','127.0.0.1'].includes(location.hostname);

const save=(c,id,val)=>{                       // optimistic; one write at a time per document
  if(!ready)return;
  val===null?S[c].delete(id):S[c].set(id,val);
  queue.set(c+'/'+id,val);pump(c+'/'+id);
};
const pump=async path=>{
  if(busy.has(path))return;busy.add(path);
  while(queue.has(path)){
    const v=queue.get(path);queue.delete(path);
    try{await(v===null?idb('docs','delete',path):idb('docs','put',v,path))}
    catch{if(!queue.has(path))toast('Nuk u ruajt. Ndoshta telefoni s’ka vend.','Provo prapë',()=>{const[c,id]=path.split('/');save(c,id,v);render()})}
  }
  busy.delete(path);
};
/* everything lives in this phone's own storage: docs by "collection/id", photos as bytes */
const idb=(store,op,...a)=>new Promise((ok,no)=>{const t=db.transaction(store,/^get/.test(op)?'readonly':'readwrite'),q=t.objectStore(store)[op](...a);t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error||q.error)});
const openDb=()=>new Promise((ok,no)=>{const q=indexedDB.open('ditari',1);q.onupgradeneeded=()=>{q.result.createObjectStore('docs');q.result.createObjectStore('photos')};q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const PH=new Map();
const addPhoto=async(b,id=nid())=>{const buf=await b.arrayBuffer();await idb('photos','put',buf,id);PH.set(id,URL.createObjectURL(new Blob([buf],{type:'image/jpeg'})));return id};
const load=async()=>{
  const k=await idb('docs','getAllKeys'),v=await idb('docs','getAll');COLS.forEach(c=>S[c]=new Map());
  k.forEach((p,i)=>{const n=p.indexOf('/');S[p.slice(0,n)]?.set(p.slice(n+1),v[i])});
  const pk=await idb('photos','getAllKeys'),pv=await idb('photos','getAll');pk.forEach((id,i)=>PH.set(id,URL.createObjectURL(new Blob([pv[i]],{type:'image/jpeg'}))))};
const note=t=>{let n=$('#note');if(!t){n?.remove();return}if(!n){n=document.createElement('div');n.id='note';n.setAttribute('role','alert');document.body.prepend(n)}n.textContent=t};
const start=()=>{ready=true;note('');navigator.storage?.persist?.().catch(()=>{});render();land(true)};
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent),HOMEAPP=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
const connect=async()=>{
  try{db=await openDb();await load()}catch{return note('Ditari nuk po ruan dot këtu. Mos e përdor në dritare private.')}
  if(S.items.size)return start();
  IOS&&!HOMEAPP?install():setup();
};

/* ---------- logic ---------- */
const D=k=>S.days.get(k)||{};
const doneOf=k=>D(k).done||{};
const edit=(k,fn)=>{const o=structuredClone(D(k));o.done??={};fn(o);save('days',k,o)};
/* rest days: prayers pause, Quran reading too unless chosen otherwise, and no streak breaks */
const rests=()=>S.settings.get('pushim')||{kuran:true,list:[]};
const restOf=k=>rests().list.find(x=>k>=x.from&&k<=(x.to||(add(x.from,9)>today()?add(x.from,9):today())));
const restNow=()=>rests().list.find(x=>!x.to);
const paused=h=>!!h.prayer||rests().kuran&&/kuran/i.test(h.title);
const isYoga=(id,h)=>id==='joga'||/jog/i.test(h.title);
const minOf=(id,h)=>isYoga(id,h)&&restOf(day)?JOGABUT.reduce((a,s)=>a+s.m,0):+h.min;
const planned=(h,k)=>usual(h,k)&&!(paused(h)&&restOf(k));
const usual=(h,k)=>h.days.includes(dt(k).getDay())&&k>=h.from&&(!h.until||k<h.until)&&!(h.off||[]).some(o=>k>=o.from&&k<=o.to);
const dates=k=>(S.settings.get('main')?.dates||[]).filter(e=>k>=e.from&&k<=(e.to||e.from));
const span=e=>nice(e.from)+(e.to&&e.to!==e.from?' – '+nice(e.to):'');
/* a prayer shows no hour; `place` only sets where it sits in the list */
const rank=h=>mins(h.time||h.place)??(h.prayer?-1:9999);
const habits=k=>[...S.items].filter(([i,h])=>planned(h,k)||usual(h,k)&&'h_'+i in doneOf(k)).sort(([,a],[,b])=>rank(a)-rank(b)||(a.order||0)-(b.order||0));
const part=h=>{const m=mins(h.time);return m===null?(h.part||'d'):m<720?'m':m<1080?'d':'n'};
const tasks=k=>[...S.tasks].filter(([,t])=>t.doneOn?t.doneOn===k:t.date===k||(k===today()&&t.date<k)).sort(([,a],[,b])=>(a.time||'99').localeCompare(b.time||'99'));
const progress=k=>{const h=habits(k),t=tasks(k),d=doneOf(k);const n=h.length+t.length,y=h.filter(([i])=>'h_'+i in d).length+t.filter(([,x])=>x.doneOn).length;return{n,y,p:n?Math.round(y/n*100):0}};
const dayXp=k=>Object.values(doneOf(k)).reduce((a,b)=>a+(+b||0),0);
const total=()=>[...S.days.keys()].reduce((a,k)=>a+dayXp(k),0);
const level=()=>{let x=total(),l=1;while(x>=l*150){x-=l*150;l++}return{l,x,need:l*150}};
const streak=(id,h)=>{let n=0,k=today();if(!('h_'+id in doneOf(k)))k=add(k,-1);for(;k>=h.from;k=add(k,-1)){if(!planned(h,k))continue;if('h_'+id in doneOf(k))n++;else if(!restOf(k))break}return n};
const award=(k,name,xp,quiet)=>{const before=level().l;edit(k,o=>{o.done[name]=xp});if(quiet)return;const a=level().l;
  if(a>before)toast(`Niveli ${a}! +${xp} XP`);else if(habits(k).length&&progress(k).p===100)toast(`E kreve krejt ditën. +${xp} XP`);else toast(`+${xp} XP`)};
const strip=(k,name)=>edit(k,o=>{delete o.done[name]});

const toggle={
  h(id){const h=S.items.get(id);'h_'+id in doneOf(day)?strip(day,'h_'+id):award(day,'h_'+id,h.xp)},
  t(id){const t=S.tasks.get(id);
    if(t.doneOn){const k=t.doneOn;save('tasks',id,{...t,doneOn:null});strip(k,'t_'+id)}
    else{save('tasks',id,{...t,doneOn:today()});award(today(),'t_'+id,t.xp||15)}},
  r(id){'r_'+id in doneOf(day)?strip(day,'r_'+id):award(day,'r_'+id,5)},
  g(id){const g=S.goals.get(id);
    if(g.doneOn){const k=g.doneOn;save('goals',id,{...g,doneOn:null});strip(k,'g_'+id)}
    else{save('goals',id,{...g,doneOn:today()});award(today(),'g_'+id,g.xp||100)}},
  s(id,i){const g=structuredClone(S.goals.get(id)),s=g.steps[i],n='s_'+id+'_'+s.id;
    if(s.doneOn){const k=s.doneOn;s.doneOn=null;save('goals',id,g);strip(k,n)}
    else{s.doneOn=today();save('goals',id,g);award(today(),n,20)}}
};

/* ---------- calendar files (iPhone alarms) ---------- */
const stamp=(k,t)=>k.replace(/-/g,'')+'T'+t.replace(':','')+'00';
const ie=s=>String(s).replace(/\\/g,'\\\\').replace(/([;,])/g,'\\$1').replace(/\r?\n/g,'\\n');
const fold=l=>{let o='',n=0;for(const c of l){const b=new TextEncoder().encode(c).length;if(n+b>73){o+='\r\n ';n=1}o+=c;n+=b}return o};
const ics=list=>['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Ditari im//SQ','CALSCALE:GREGORIAN',...list.flatMap(e=>['BEGIN:VEVENT','UID:'+e.id+'@ditari','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),'DTSTART:'+stamp(e.date,e.time),'DURATION:PT'+(e.min||10)+'M',...(e.days?['RRULE:FREQ=WEEKLY;BYDAY='+e.days.map(d=>['SU','MO','TU','WE','TH','FR','SA'][d]).join(',')+(e.until?';UNTIL='+stamp(e.until,'23:59'):'')]:[]),'SUMMARY:'+ie(e.title),...(e.open?['DESCRIPTION:'+ie('Hape Ditarin nga ikona në telefon.')]:[]),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+ie(e.title),'TRIGGER:PT0M','END:VALARM','END:VEVENT']),'END:VCALENDAR'].map(fold).join('\r\n')+'\r\n';
const routine=()=>[...S.items].filter(([,h])=>h.time&&!h.until&&h.days.length).flatMap(([id,h])=>{
  let k=today();for(let n=0;n<400&&!usual(h,k);n++)k=add(k,1);
  if(!usual(h,k))return[];
  const stop=(h.off||[]).map(o=>o.from).filter(f=>f>k).sort()[0];          // alarms end where the next break starts
  return[{id:'h-'+id,open:id,title:h.title,date:k,time:h.time,min:h.min,days:h.days,until:stop&&add(stop,-1)}]});
const upcoming=()=>[...S.tasks].filter(([,t])=>t.time&&!t.doneOn&&t.date>=today()).map(([id,t])=>({id:'t-'+id,title:t.title,date:t.date,time:t.time}));
const give=async(f,ok)=>{                       // share sheet on the phone, plain download on a computer
  try{if(IOS&&navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});if(ok)toast(ok);return true}}catch(e){if(e?.name==='AbortError')return false}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);if(ok)toast(ok);return true};
const toCalendar=async(list,name)=>{
  if(!list.length)return toast('Nuk ka asgjë me orë për ta shtuar.');
  const f=new File([ics(list)],name+'.ics',{type:'text/calendar'});
  if(IOS&&navigator.serviceWorker?.controller)try{       // served as a calendar file, so the iPhone offers "Add All" itself
    const u=name+'-'+Date.now()+'.ics';await(await caches.open('kalendari')).put(u,new Response(f,{headers:{'Content-Type':'text/calendar; charset=utf-8'}}));location.href=u;return}catch{}
  give(f,'Hape skedarin dhe zgjidh “Shto të gjitha”.');
};

let sheet=null,timer=null,lock=null;
/* ---------- pictures ---------- */
const HI={ // habit icons, by id, then by words in the title
joga:'<circle cx="12" cy="5" r="2"/><path d="M12 9v6M12 10l-4 4M12 10l4 4M12 15.5l-7 3.5h9M12 15.5l7 3.5h-9"/>',
kurani:ic.book,leximi:ic.book,
namaz:'<path d="M4 20v-7c0-4 5-5 8-9 3 4 8 5 8 9v7zM10 20v-4a2 2 0 0 1 4 0v4M12 4V2"/>',
uji:'<path d="M6 4h12l-1.5 16h-9zM7 11c2-1.5 3.5 1.5 5 .5s3-1.5 5-.5"/>',
shtrati:'<path d="M3 19v-6h18v6M3 17h18M5 13V7h14v6M8 13v-2.5h8V13"/>',
selfcare:'<circle cx="12" cy="12" r="2.5"/><path d="M12 9.5c-3-3-2-6 0-6.5 2 .5 3 3.5 0 6.5zM12 14.5c-3 3-2 6 0 6.5 2-.5 3-3.5 0-6.5zM9.5 12c-3-3-6-2-6.5 0 .5 2 3.5 3 6.5 0zM14.5 12c3-3 6-2 6.5 0-.5 2-3.5 3-6.5 0z"/>',
gati:'<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9 2.5h6"/>',
dalja:'<path d="M5 9h14l1 11H4zM9 9V6a3 3 0 0 1 6 0v3"/>',
fakulteti:'<path d="M2 9.5L12 5l10 4.5L12 14zM6 11.5V17c3 2.5 9 2.5 12 0v-5.5M22 9.5V15"/>',
mesimi:'<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5"/>',
ditari:'<path d="M6 3.5h12v17H6zM9 3.5v17M12 8.5h3.5M12 12h3.5"/>',
arabisht:'<path d="M16.500 5.500C13 2.500 7.500 4 8 8c.3 2.300 3.500 3 7.500 2C10 11 6 13.500 6.500 17c.5 3.500 6 5 11.500 2.500"/>',
yll:'<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
goal:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.5"/>'};
Object.assign(ic,{q:'<path d="M8.5 9a3.500 3.500 0 1 1 5 3.200c-1 .5-1.500 1.200-1.500 2.300M12 18v.2"/>',leaf:HI.yll,me:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1-4.5 4-6 7.5-6s6.5 1.5 7.5 6"/>',ar:HI.arabisht,
play:'<path d="M8 5l11 7-11 7z" fill="currentColor"/>',pause:'<path d="M8 5v14M16 5v14"/>',vol:'<path d="M4 9.5v5h4l5 4v-13l-5 4zM16.5 9c1.5 1.5 1.5 4.5 0 6"/>',
cam:'<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.5"/>'});
const hicon=(id,h)=>`<span class="tile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${h.prayer?HI.namaz:HI[id]||(/lib|lex/i.test(h.title)?HI.leximi:/ujë/i.test(h.title)?HI.uji:HI.yll)}</svg></span>`;
const fig=p=>{const L=(d,w,c)=>`<path d="${d}" stroke="${c}" stroke-width="${w}"/>`,one=(f,c)=>{const k=f.k||[0,-16];return`<g class="fig ${c}" fill="none" stroke-linecap="round" stroke-linejoin="round">${f.l.map(d=>L(d,15,'#c9b0fb')).join('')}${L(f.t,27,'#fff')}${f.r.map(d=>L(d,11,'#ffd3b0')).join('')}<circle cx="${f.h[0]+k[0]}" cy="${f.h[1]+k[1]}" r="7" fill="#2b1255"/><circle cx="${f.h[0]}" cy="${f.h[1]}" r="14" fill="#ffd3b0"/><path d="M${f.h[0]-14} ${f.h[1]}a14 14 0 0 1 28 0z" fill="#2b1255" transform="rotate(${Math.atan2(k[0],-k[1])*57.3} ${f.h[0]} ${f.h[1]})"/></g>`};
  return`<svg viewBox="0 0 240 176" aria-hidden="true"><path d="M22 171H218" stroke="#c9b0fb" stroke-width="5" stroke-linecap="round" opacity=".45"/>${one(p.a,'fa')}${p.b?one(p.b,'fb'):''}</svg>`};
const PIC={ // large art for the "now" card
book:'<svg viewBox="0 0 160 130"><path d="M80 34C60 18 34 18 12 24v82c24-6 48-4 68 10z" fill="#eadfff"/><path d="M80 34c20-16 46-16 68-10v82c-24-6-48-4-68 10z" fill="#c9b0fb"/><path d="M26 44c14-3 28-2 40 5M26 62c14-3 28-2 40 5M26 80c14-3 28-2 40 5" stroke="#7a45c2" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M118 20v38l9-8 9 8V20z" fill="#ffd3b0"/></svg>',
sun:'<svg viewBox="0 0 160 130"><circle cx="92" cy="66" r="46" fill="#7f4ddd"/><circle cx="92" cy="66" r="28" fill="#ffd3b0"/><path d="M0 112c40-34 74-6 100-18s40-14 60-6v42H0z" fill="#2b1255"/></svg>'};
const slot=()=>{const h=new Date().getHours();return h<4||h>=18?'n':h<12?'m':'d'};
const wing='<path d="M0 -4C8 -40 44 -46 50 -26 55 -8 28 4 0 6z" fill="#8a4fe6"/><path d="M0 4C22 4 40 14 34 32 28 46 6 34 0 12z" fill="#a86ff5"/><path d="M12 -12C18 -28 36 -34 41 -25 43 -15 28 -6 12 -8z" fill="#c9b0fb"/><circle cx="22" cy="23" r="6" fill="#ffd3b0"/><circle cx="43" cy="-22" r="3" fill="#ffd3b0"/>';
const bf=(w,c='')=>`<svg class="bf ${c}" width="${w}" viewBox="-58 -50 116 100" aria-hidden="true"><g transform="scale(-1 1)"><g class="wg">${wing}</g></g><g class="wg">${wing}</g><path d="M0 -13V24" stroke="#2b1255" stroke-width="7" stroke-linecap="round"/><path d="M-1 -15C-3 -26 -9 -31 -14 -31M1 -15C3 -26 9 -31 14 -31" stroke="#2b1255" stroke-width="2.5" stroke-linecap="round" fill="none"/></svg>`;
const cloud=(x,y,z)=>`<path class="cl" transform="translate(${x} ${y}) scale(${z})" d="M14 34a14 14 0 0 1 2-28 20 20 0 0 1 37-1 15 15 0 0 1 11 29z" fill="#fff" opacity=".5"/>`;
/* the butterfly grows with the level */
const STAGE=[[1,'Veza','<ellipse cx="0" cy="6" rx="17" ry="23" fill="#c9b0fb"/><path d="M-11 0C-4 6 4 -4 11 2M-13 11C-4 17 5 7 13 12" stroke="#8a4fe6" stroke-width="4" fill="none" stroke-linecap="round"/>'],[2,'Vemja','<g fill="#a97bf5"><circle cx="-30" cy="14" r="12"/><circle cx="-13" cy="7" r="13"/><circle cx="6" cy="10" r="13"/></g><circle cx="25" cy="1" r="16" fill="#ffd3b0"/><circle cx="30" cy="-2" r="2.8" fill="#2b1255"/><path d="M20 -13L15 -26M29 -14L33 -27M25 6q5 4 9 0" stroke="#2b1255" stroke-width="3" stroke-linecap="round" fill="none"/>'],[4,'Krizalida','<path d="M-34 -36H34" stroke="#c9b0fb" stroke-width="7" stroke-linecap="round"/><path d="M0 -34C22 -20 20 18 0 40 -20 18 -22 -20 0 -34z" fill="#8a4fe6"/><path d="M-15 -8C-4 0 6 -2 16 -8M-14 8C-4 16 6 14 14 8" stroke="#c9b0fb" stroke-width="4" fill="none" stroke-linecap="round"/>'],[7,'Flutura','']];
const scene=(p,anim='',tall=400)=>{const s=slot(),n=s==='n';return`<svg class="sc" viewBox="0 0 400 ${tall}" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g transform="translate(0 ${tall-400})">${n?'':(tall>400?cloud(14,-60,1.2)+cloud(306,-10,1):cloud(20,145,1)+cloud(300,168,.8))}${n?`<g fill="#fff" transform="translate(0 ${tall>400?-230:0})">`+[[40,150,2],[90,200,1.5],[150,120,2],[205,175,1.5],[340,120,2.5],[372,200,1.5],[250,90,1.5],[-60,140,2],[480,150,2],[560,100,1.5]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" ${r>1.9?'class="tw"':''}/>`).join('')+'</g>':''}<g class="orb ${anim}" style="transform:translateY(${-p*1.05}px)"><circle cx="292" cy="288" r="76" fill="var(--orb)" opacity=".28"/><circle cx="292" cy="288" r="47" fill="var(--orb)"/>${n?'<circle cx="280" cy="276" r="8" fill="#dcc8f5"/><circle cx="304" cy="296" r="12" fill="#dcc8f5"/><circle cx="302" cy="266" r="5" fill="#dcc8f5"/>':''}</g></g></svg><svg class="sc" viewBox="0 0 400 400" preserveAspectRatio="none" style="${tall>400?`top:auto;height:70%`:''}" aria-hidden="true">
<path d="M0 266C60 222 130 176 200 216s130 34 200-6v190H0z" fill="var(--h1)"/><path d="M0 298C50 268 110 250 180 282s140 20 220-18v136H0z" fill="var(--h2)"/><path d="M0 302C70 288 160 322 250 312s110-22 150-14v100H0z" fill="#2b1255"/></svg>`};
const src=id=>esc(PH.get(id)||'');
const me=()=>S.settings.get('me')||{};
const learn=()=>S.settings.get('arab')?.done||{};
const qday=(k=today())=>Math.floor(Date.UTC(...k.split('-').map((v,i)=>i===1?v-1:+v))/864e5);
const quotes=()=>{const n=qday()+({m:0,d:7,n:14})[slot()];return[QUOTES[n%QUOTES.length],QUOTES[(n+10)%QUOTES.length]]};
const word=()=>{const all=[...LETTERS.map(l=>l.slice(3)),...PHRASES];return all[qday()%all.length]};
const idea=k=>TRY[(qday(k)+(D(k).swap||0)*17)%TRY.length];
const curio=k=>CURIO[qday(k)%CURIO.length];
const reading=()=>[...S.books].filter(([,b])=>!b.doneOn).sort(([,a],[,b])=>(b.last||'').localeCompare(a.last||''))[0];

/* ---------- views ---------- */
const tick=(kind,id,on,label,dis,i='')=>`<button class="tick" role="checkbox" aria-checked="${!!on}" aria-label="${esc(label)}" data-act="tick" data-k="${kind}" data-id="${esc(id)}" data-i="${i}" ${dis?'disabled':''}><span>${I('check',3)}</span></button>`;
const taskRow=([id,t])=>`<li class="${t.doneOn?'done':''}"><span class="tile">${I('goal')}</span><button class="body" data-act="task" data-id="${esc(id)}"><b>${esc(t.title)}</b><span class="small soft">${t.time?esc(t.time)+' · ':''}${+t.xp||15} XP${!t.doneOn&&t.date<today()?` <span class="late">nga ${nice(t.date)}</span>`:''}</span></button>${tick('t',id,t.doneOn,t.title,day>today())}</li>`;
const habRow=([id,h],on)=>`<li class="${on?'done':''}">${hicon(id,h)}<button class="body" data-act="open" data-id="${esc(id)}"><b>${esc(h.title)}</b><span class="small soft">${[h.time&&esc(h.time),h.min&&!h.prayer&&minOf(id,h)+' min',+h.xp+' XP'].filter(Boolean).join(' · ')}</span></button>${tick('h',id,on,h.title,day>today())}</li>`;
const art=(id,h)=>id==='joga'||/jog/i.test(h.title)?fig(POSES['Pema, të dyja anët']):/kuran|lex|lib|mëso|ditar/i.test(h.title)?PIC.book:PIC.sun;
const hero=(k,pr)=>{const L=level(),d=dt(k),nm=me().name,hi={m:'Mirëmëngjes',d:'Mirëdita',n:'Mirëmbrëma'}[slot()];
return`<header class="hero ${slot()}">${scene(pr.p)}<span class="fly" style="left:${6+pr.p*.5}%;bottom:${128+pr.p*.7}px">${bf(62)}</span><div class="wrap"><div class="top"><div><p style="font-weight:600">${k===today()?hi+(nm?', '+esc(nm):''):'Dita që po shikon'}</p><h1>${DW[d.getDay()]}, ${nice(k)}</h1><p class="quote">${esc(quotes()[0])}</p></div><button class="icon" data-act="settings" aria-label="Orari dhe njoftimet">${I('gear')}</button></div>
<div class="ground"><div class="row"><span class="pct">${pr.p}%</span><div style="text-align:right"><b>Niveli ${L.l}</b><br><span class="small">${pr.y} nga ${pr.n} të kryera</span></div></div><div class="bar" role="progressbar" aria-label="XP drejt nivelit tjetër" aria-valuemin="0" aria-valuemax="${L.need}" aria-valuenow="${L.x}"><i style="width:${L.x/L.need*100}%"></i></div><p class="small" style="margin-top:6px">${L.x} / ${L.need} XP deri te niveli ${L.l+1}</p></div></div></header>`};
const MI=['<path d="M7 14a4 4 0 0 1 .5-8A5 5 0 0 1 17 7a3.5 3.5 0 0 1 0 7zM9 17l-1 3M13 17l-1 3M17 17l-1 3"/>','<path d="M7 17a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1 3.5 3.5 0 0 1 0 7z"/>','<circle cx="9" cy="8" r="3.5"/><path d="M9 2v1M3 8h1M4.7 3.7l.8.8M10 19a3 3 0 0 1 .3-6 4 4 0 0 1 7.7.8 2.7 2.7 0 0 1 0 5.2z"/>',ic.sun];
const restRow=([id,t,how],on,dis)=>`<li><button class="body" role="checkbox" aria-checked="${on}" data-act="tick" data-k="r" data-id="${id}" ${dis?'disabled':''}><span class="ck">${I('check',3)}</span><span><b>${t}</b><span class="small soft">${how}</span></span></button></li>`;
const restPick=k=>PUSHIM.map(([,l])=>l[qday(k)%l.length]);          // one for the body, one for the heart, one for calm
const MOON='<svg class="hena" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="58" fill="var(--hit)" opacity=".12"/><path d="M74 24a40 40 0 1 0 22 56A34 34 0 0 1 74 24z" fill="var(--hit)" opacity=".5"/></svg>';
const restCard=k=>{const x=restOf(k),n=diff(x.from,k)+1,d=doneOf(k),long=!x.to&&k===today()&&n>7;
return`<section class="rest">${MOON}<p style="font-weight:600">Ditët e pushimit, dita ${n}</p><h2>${long?'A kanë mbaruar?':'Sot ngadalë, me veten'}</h2><p class="soft">${rests().kuran?'Namazi dhe leximi i Kuranit pushojnë':'Namazi pushon'}. Radhët e tua nuk prishen.</p><ul class="list">${restPick(k).map(a=>restRow(a,'r_'+a[0] in d)).join('')}</ul><div class="acts"><button class="btn" data-act="rest">Gjëra tjera</button>${k===today()&&!x.to?'<button class="btn alt" data-act="restend">Kanë mbaruar</button>':''}</div></section>`};
const V={
sot(){
  const pr=progress(day),t0=today(),d=doneOf(day),hs=habits(day),ts=tasks(day),is=h=>'h_'+h in d;
  const mon=add(day,-((dt(day).getDay()+6)%7)),n=new Date(),m=n.getHours()*60+n.getMinutes();
  const nx=day===t0?hs.filter(([i,h])=>h.time&&!is(i)).find(([,h])=>mins(h.time)+(h.min||10)>m):null;
  const left=hs.filter(([i])=>!is(i)),dn=hs.filter(([i])=>is(i)),tl=ts.filter(([,t])=>!t.doneOn),td=ts.filter(([,t])=>t.doneOn);
  const pray=hs.filter(([,h])=>h.prayer).sort(([,a],[,b])=>(a.order||0)-(b.order||0)),pl=pray.filter(([i])=>!is(i)),T=idea(day),tried=D(day).tried,w=word(),bk=reading(),ph=D(day).photo;
  return hero(day,pr)+`<div class="wrap"><div class="week"><button class="icon" data-act="day" data-d="${add(day,-7)}" aria-label="Java e kaluar">${I('l')}</button>${[0,1,2,3,4,5,6].map(i=>{const k=add(mon,i);return`<button class="dd ${k===day?'on':''}" data-act="day" data-d="${k}" aria-label="${DW[dt(k).getDay()]}, ${nice(k)}" ${k===day?'aria-current="date"':''}>${D2[dt(k).getDay()]}<b>${dt(k).getDate()}</b><i><u style="width:${k<=t0?progress(k).p:0}%"></u></i></button>`}).join('')}<button class="icon" data-act="day" data-d="${add(day,7)}" aria-label="Java tjetër">${I('r')}</button></div>
${day!==t0?`<button class="link" data-act="day" data-d="${t0}">Kthehu te sot</button>`:''}
${nx?`<button class="now" data-act="open" data-id="${esc(nx[0])}"><span><span>${mins(nx[1].time)<=m?'Tash është koha':'E radhës në '+esc(nx[1].time)}</span><h2>${esc(nx[1].title)}</h2><span class="go">${nx[1].min>=5?'Fillo, '+minOf(...nx)+' min':'Hape'}</span></span><span class="art">${art(...nx)}</span></button>`:''}
${restOf(day)&&day<=t0?restCard(day):day===t0&&pray.length?`<div class="pray"><p><b>${pl.length?'Mos i harro namazet':'I fale të gjitha namazet e sotme'}</b></p><div class="five">${pray.map(([i,h])=>`<button role="checkbox" aria-checked="${is(i)}" aria-label="${esc(h.title)}" data-act="tick" data-k="h" data-id="${esc(i)}"><span>${is(i)?I('check',3):'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+HI.namaz+'</svg>'}</span>${esc({sabahu:'Sabahu',dreka:'Dreka',ikindia:'Ikindia',akshami:'Akshami',jacia:'Jacia'}[h.prayer]||h.title)}</button>`).join('')}</div></div>`:''}${day===t0&&!restOf(day)?`<button class="link" data-act="rest">Më kanë ardhur ditët e pushimit</button>`:''}
${dates(day).length?`<p style="margin-top:16px"><b>${dates(day).map(e=>esc(e.title)).join(', ')}</b></p>`:''}
${day<=t0?`<section class="try"><svg class="spark" viewBox="0 0 120 120" aria-hidden="true"><path d="M60 4c4 34 18 50 56 56-38 6-52 22-56 56-4-34-18-50-56-56 38-6 52-22 56-56z" fill="currentColor"/></svg><p style="font-weight:600">Provo diçka të re</p><h2>${esc(T[0])}</h2><p>${esc(T[1])}</p><div class="acts">${tried?`<button data-act="untry" class="b">E provova, +20 XP. Ktheje</button>`:`<button data-act="tried">E provova</button><button class="b" data-act="swap">Tjetër ide</button>`}</div></section>`:''}
${day<=t0?`<section><button class="curio" data-act="write" data-f="cur"><span class="qm" aria-hidden="true">?</span><span class="small" style="font-weight:600">Kurioziteti i ditës: ${esc(curio(day)[0])}</span><h2>${esc(curio(day)[1])}</h2>${D(day).cur?`<p>${esc(D(day).cur.slice(0,160))}</p>`:`<p>${esc(curio(day)[2])}</p><span class="go">Shkruaj çka mendon, +15 XP</span>`}</button></section>`:''}
<section><h2>Pak për ty</h2><div class="rail">
<button class="pic ${ph?'has':''}" data-act="photo">${ph?`<img src="${src(ph)}" alt="Fotoja e ditës">`:`<span>${I('cam',1.6).replace('<svg','<svg width="58"')}</span>`}<span style="margin-top:auto"><h3>${ph?esc(D(day).cap||'Fotoja e ditës'):'Fotoja e ditës'}</h3>${ph?'':'<span class="small">Një çast që do ta mbash mend</span>'}</span></button>
<button class="word" data-act="tab" data-t="meso"><span class="small">Fjala arabe e ditës</span><span class="ar" lang="ar" style="${w[0].length>9?'font-size:34px':''}">${w[0]}</span><span><b>${w[1]}</b><br>${w[2]}</span></button>
<button data-act="${bk?'book':'booknew'}" data-id="${bk?esc(bk[0]):''}"><span class="small soft">${bk?'Po lexon':'Libri yt'}</span><h3 style="font-size:23px">${bk?esc(bk[1].title):'Cilin libër po lexon?'}</h3>${bk?`<span><span class="small">faqja ${+bk[1].page||0} nga ${+bk[1].pages||'?'}</span><span class="track" style="display:block"><i style="width:${bk[1].pages?Math.min(100,bk[1].page/bk[1].pages*100):0}%"></i></span></span>`:'<span class="link" style="padding:0">Shtoje</span>'}</button></div></section>
<section><div class="sec"><h2>Qëllimet e ditës</h2><button class="link" data-act="add">Shto</button></div>${tl.length?`<ul class="list">${tl.map(taskRow).join('')}</ul>`:`<p class="soft">${td.length?'I kreve të gjitha.':`Çka do me arrit ${day===t0?'sot':'këtë ditë'}? Shkruaje, dhe ta kujtoj këtu.`}</p>`}</section>
<section><h2>${left.length?'Mbeten '+left.length:'S’mbeti asgjë. Pusho.'}</h2>${PARTS.map(([p,name])=>{const l=left.filter(([,h])=>part(h)===p);return l.length?`<h3 class="sub">${name}</h3><ul class="list">${l.map(x=>habRow(x,false)).join('')}</ul>`:''}).join('')}</section></div>
${dn.length+td.length?`<section class="kryer"><div class="wrap"><div class="sec"><h2>I ke kry ${dn.length+td.length}</h2><b style="color:var(--sun)">+${dayXp(day)} XP</b></div><ul class="list">${dn.map(x=>habRow(x,true)).join('')}${td.map(taskRow).join('')}</ul></div></section>`:''}<button class="fab" data-act="add" aria-label="Shto kujtesë ose detyrë">${I('plus',2.6)}</button>`},
plani(){
  const sem=S.settings.get('main')?.semester,left=sem?diff(today(),sem):null,[y,mo]=month.split('-').map(Number);
  const first=new Date(y,mo-1,1),pad=(first.getDay()+6)%7,len=new Date(y,mo,0).getDate();
  const gs=[...S.goals].sort(([,a],[,b])=>!!a.doneOn-!!b.doneOn||(a.due||'9').localeCompare(b.due||'9')||(a.order||0)-(b.order||0)),dn=gs.filter(([,g])=>g.doneOn).length;
  const mark=k=>[...S.tasks.values()].some(t=>t.date===k&&!t.doneOn)||[...S.goals.values()].some(g=>g.due===k&&!g.doneOn)||(S.settings.get('main')?.dates||[]).some(e=>e.from===k||e.to===k);
  const evs=(S.settings.get('main')?.dates||[]).filter(e=>(e.to||e.from)>=today()).sort((a,b)=>a.from.localeCompare(b.from));
  return`<header class="head"><div class="wrap"><h1>Para semestrit</h1>${left!==null&&left>=0?`<div class="row" style="margin-top:14px"><span class="count">${left}</span><span style="flex:1;padding-bottom:6px">ditë deri më ${nice(sem)}<br><b>${dn} nga ${gs.length} qëllime të kryera</b></span></div>`:`<p style="margin-top:8px"><b>${dn} nga ${gs.length} qëllime të kryera.</b> Shëno kur fillon semestri që t’i numëroj ditët.</p>`}<label for="sem" class="small">Semestri fillon më</label><input type="date" id="sem" value="${esc(sem||'')}"></div></header>
<div class="wrap"><section><div class="sec"><h2>Qëllimet e mëdha</h2><button class="link" data-act="goalnew">Shto</button></div>${gs.length?`<ul class="list">${gs.map(([id,g])=>{const s=g.steps||[],c=s.filter(x=>x.doneOn).length,late=g.due&&g.due<today()&&!g.doneOn;return`<li class="${g.doneOn?'done':''}">${tick('g',id,g.doneOn,g.title)}<button class="body" data-act="goal" data-id="${esc(id)}"><b>${esc(g.title)}</b><span class="small soft">${[s.length&&c+' nga '+s.length+' hapa',g.due?`<span class="${late?'late':''}">deri më ${nice(g.due)}</span>`:'Pa afat'].filter(Boolean).join(' · ')}</span>${s.length?`<div class="track"><i style="width:${c/s.length*100}%"></i></div>`:''}</button><span class="xp">${+g.xp||100} XP</span></li>`}).join('')}</ul>`:'<p class="soft">Shto gjënë e parë që do me e kry para semestrit.</p>'}</section>
${evs.length?`<section><h2>Datat e fakultetit</h2><ul class="list">${evs.map(e=>`<li><span class="body"><b>${esc(e.title)}</b><span class="small soft">${span(e)}</span></span><span class="xp">${e.from>today()?'pas '+diff(today(),e.from)+' ditësh':'tash'}</span></li>`).join('')}</ul></section>`:''}
<section><div class="sec" style="align-items:center"><button class="icon" data-act="month" data-n="-1" aria-label="Muaji i kaluar">${I('l')}</button><h2>${MO[mo-1][0].toUpperCase()+MO[mo-1].slice(1)} ${y}</h2><button class="icon" data-act="month" data-n="1" aria-label="Muaji tjetër">${I('r')}</button></div>
<div class="cal">${ORD.map(i=>`<span>${D2[i]}</span>`).join('')}${'<span></span>'.repeat(pad)}${Array.from({length:len},(_,i)=>{const k=month+'-'+p2(i+1),pr=k<=today()?progress(k).p:0,mk=mark(k),rs=k<=today()&&restOf(k);return`<button class="${k===today()?'today':''} ${rs?'rs':''}" data-act="goday" data-d="${k}" aria-label="${nice(k)}${mk?', ka plane':''}${rs?', ditë pushimi':''}">${i+1}<span class="mk">${mk?'<em></em>':''}${pr?`<i><u style="width:${pr}%"></u></i>`:''}</span></button>`}).join('')}</div><p class="small soft" style="margin-top:10px">Pika tregon plan ose afat. Vija tregon sa e ke kryer ditën.${rests().list.length?' Rrethi i vijëzuar tregon ditët e pushimit.':''} Prek një ditë për ta hapur.</p></section></div><button class="fab" data-act="add" aria-label="Shto kujtesë ose detyrë">${I('plus',2.6)}</button>`},
meso(){
  const dn=learn(),nx=LESSONS.findIndex((_,i)=>!dn['l'+i]),i=nx<0?0:nx,L=LESSONS[i],bs=[...S.books].sort(([,a],[,b])=>!!a.doneOn-!!b.doneOn||(b.last||'').localeCompare(a.last||''));
  const known=LESSONS.reduce((a,l,j)=>a+(dn['l'+j]?l.items.length:0),0),pg=Array.from({length:7},(_,j)=>D(add(today(),-j)).pages||0).reduce((a,b)=>a+b,0);
  return`<header class="arab"><span class="big ar" aria-hidden="true">${L.kind==='l'?L.items[0][0]:'ض'}</span><div class="wrap"><h1>Arabisht</h1><p style="margin-top:6px;max-width:13em">${known?`Di ${known} nga ${LETTERS.length+PHRASES.length} shkronja e fjalë.`:'Fillo me katër shkronjat e para.'}</p><button class="btn" data-act="lesson" data-i="${i}">${nx<0?'Përsërit nga fillimi':known?'Vazhdo: '+esc(L.t):'Nise mësimin e parë'}</button></div></header>
<div class="wrap"><section><div class="sec"><h2>Librat e mi</h2>${pg?`<span class="soft small">${pg} faqe këtë javë</span>`:''}</div><div class="shelf">${bs.map(([id,b],j)=>`<button class="cover c${(b.color??j)%4}" data-act="book" data-id="${esc(id)}"><b>${esc(b.title)}</b><span>${b.doneOn?'E lexova':(+b.page||0)+(b.pages?' / '+(+b.pages):'')+' faqe'}</span></button>`).join('')}<button class="cover add" data-act="booknew">${I('plus')}<span>Shto libër</span></button></div></section>
<section><h2>Rruga e arabishtes</h2><div class="path">${LESSONS.map((l,j)=>`<button class="${dn['l'+j]?'ok':''}" data-act="lesson" data-i="${j}"><span><b>${l.t}</b><br><span class="small soft">${dn['l'+j]?'E kreve':'4 '+(l.kind==='l'?'shkronja':'shprehje')+', 20 XP'}</span></span><span class="ar" lang="ar">${l.kind==='l'?l.items.map(x=>x[0]).join(' '):l.items[1][0]}</span></button>`).join('')}</div></section></div>`},
ditari(){
  const j=D(day),old=[...S.days].filter(([k,o])=>k!==day&&(o.photo||o.cur||PROMPTS.some(p=>o[p[0]])||o.mood!=null)).sort(([a],[b])=>b.localeCompare(a)).slice(0,60);
  const low=j.mood===0||j.mood===1,ps=low?[PROMPTS[0],PROMPTS[4],...PROMPTS.filter((_,i)=>i&&i!==4)]:PROMPTS;
  return`<header class="head"><div class="wrap"><div class="row" style="align-items:center"><button class="icon" data-act="jday" data-d="${add(day,-1)}" aria-label="Dita e kaluar">${I('l')}</button><h1 style="text-align:center;font-size:30px">${day===today()?'Sot':DW[dt(day).getDay()]}, ${nice(day)}</h1><button class="icon" data-act="jday" data-d="${add(day,1)}" aria-label="Dita tjetër" ${day>=today()?'disabled style="opacity:.3"':''}>${I('r')}</button></div>
<div class="moods" role="group" aria-label="Si ndihesh">${MOODS.map((m,i)=>`<button data-act="mood" data-i="${i}" aria-pressed="${j.mood===i}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MI[i]}</svg>${m}</button>`).join('')}</div></div></header>
<div class="wrap">${j.photo?`<button class="photo" data-act="photo"><img src="${src(j.photo)}" alt="${esc(j.cap||'Fotoja e ditës')}"><span class="cap">${esc(j.cap||'Shto dy fjalë për këtë foto')}</span></button>`:`<button class="photo no" data-act="photo"><svg viewBox="0 0 400 210" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g transform="rotate(8 300 90)"><rect x="236" y="14" width="126" height="146" rx="8" fill="#eadfff"/><rect x="246" y="24" width="106" height="100" rx="4" fill="#7a45c2"/><circle cx="318" cy="58" r="15" fill="#ffd3b0"/><path d="M246 110c26-30 44-8 60-18s28-12 46-4v36H246z" fill="#2b1255"/></g></svg><span><b>Fotoja e ditës</b>Zgjidhe një çast nga sot</span></button>`}
<div class="tiles">${ps.map(([f,t,h,c])=>`<button class="t-${c}" data-act="write" data-f="${f}"><h3>${t}</h3><p>${j[f]?esc(j[f]):h}</p></button>`).join('')}</div>
<section><h2>Ditët e mia</h2>${old.length?`<div class="mosaic">${old.map(([k,o])=>`<button class="${o.photo?'has':''}" data-act="jday" data-d="${esc(k)}" aria-label="${nice(k)}">${o.photo?`<img loading="lazy" src="${src(o.photo)}" alt="">`:`<span>${esc((PROMPTS.map(p=>o[p[0]]).find(Boolean)||o.cur||MOODS[o.mood]||'').slice(0,52))}</span>`}<b>${dt(k).getDate()} ${MO[dt(k).getMonth()].slice(0,3)}</b></button>`).join('')}</div>`:'<p class="soft">Fotot dhe shënimet e ditëve të tua mblidhen këtu.</p>'}</section></div>`},
une(){
  const t0=today(),L=level(),wk=Array.from({length:7},(_,i)=>add(t0,i-6)),act=wk.filter(k=>progress(k).n),avg=act.length?Math.round(act.reduce((a,k)=>a+progress(k).p,0)/act.length):0;
  const hs=[...S.items].filter(([,h])=>!h.until).map(([id,h])=>({id,h,s:streak(id,h)})).sort((a,b)=>b.s-a.s||rank(a.h)-rank(b.h)),M=me(),dv=[...S.days.values()];
  const P=[...S.items].filter(([,h])=>h.prayer).map(([i])=>'h_'+i),J=S.items.get('joga'),js=J?streak('joga',J):0;
  const medals=[['Dita e plotë',Math.max(0,...[...S.days.keys()].filter(k=>k<=t0).map(k=>progress(k).p)),100,'%'],['7 ditë jogë rresht',js,7],['5 namaze në një ditë',Math.max(0,...dv.map(o=>P.filter(p=>p in(o.done||{})).length)),5],['7 gjëra të reja',dv.filter(o=>o.tried).length,7],['Alfabeti arab',LESSONS.slice(0,7).filter((_,i)=>learn()['l'+i]).length*4,28],['Libri i parë',[...S.books.values()].filter(b=>b.doneOn).length,1],['10 foto të ditës',dv.filter(o=>o.photo).length,10],['10 kuriozitete',dv.filter(o=>o.cur).length,10],['Qëllimi i parë',[...S.goals.values()].filter(g=>g.doneOn).length,1]];
  const won=medals.filter(m=>m[1]>=m[2]).length;
  return`<header class="me"><div class="wrap"><div class="row" style="justify-content:flex-end"><button class="icon" data-act="settings" aria-label="Orari dhe njoftimet">${I('gear')}</button></div>
<button class="ava" data-act="avatar" aria-label="Ndrysho foton e profilit"><svg class="ring" viewBox="0 0 156 156" aria-hidden="true"><circle cx="78" cy="78" r="73" fill="none" stroke="#ffffff2b" stroke-width="7"/><circle cx="78" cy="78" r="73" fill="none" stroke="#ffd3b0" stroke-width="7" stroke-linecap="round" stroke-dasharray="${L.x/L.need*458.7} 460"/></svg><span class="in">${M.photo?`<img src="${src(M.photo)}" alt="">`:esc((M.name||'U')[0].toUpperCase())}</span><em>Niveli ${L.l}</em></button>
<button data-act="profile" style="display:block;margin:auto"><h1>${esc(M.name||'Shkruaj emrin')}</h1><p style="margin-top:8px;color:#dccbff;max-width:24em">${esc(M.motto||'Pse po e bën këtë? Shkruaje këtu, që ta lexosh në ditët e vështira.')}</p></button>
<div class="stats"><div><b>${total()}</b>XP</div><div><b>${avg}%</b>këtë javë</div><div><b>${js}</b>joga rresht</div><div><b>${dv.filter(o=>o.photo||PROMPTS.some(p=>o[p[0]])).length}</b>ditë të shkruara</div></div></div></header>
<div class="wrap">${(S.settings.get('kopja')?.d||'')<add(t0,-14)&&S.days.size>6?`<p style="margin-top:20px"><b>Ruaje një kopje të ditarit.</b> Ka kohë që s’e ke bërë. <button class="link" data-act="backup">Bëje tash</button></p>`:''}<section><h2>${L.l>=7?'Tash je flutur':'Po bëhesh flutur'}</h2><p class="soft">Çdo XP të çon një hap më afër fluturimit.</p><ol class="grow">${STAGE.map(([l,t,s])=>`<li class="${L.l>=l?'':'off'}">${s?`<svg viewBox="-58 -50 116 100" aria-hidden="true">${s}</svg>`:bf('100%')}<b>${t}</b><span class="small">niveli ${l}</span></li>`).join('')}</ol></section>
<section><div class="sec"><h2>Medaljet</h2><span class="soft">${won} nga ${medals.length}</span></div><div class="medals">${medals.map(([t,v,g,u],i)=>{const ok=v>=g,r=Math.min(1,v/g);return`<div class="${ok?'':'off'}"><svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="37" fill="${ok?'#5b27b8':'var(--field)'}" stroke="var(--empty)" stroke-width="5"/><circle cx="42" cy="42" r="37" fill="none" stroke="${ok?'#ffd3b0':'var(--hit)'}" stroke-width="5" stroke-linecap="round" ${r?"":"opacity='0'"} stroke-dasharray="${r*232.5} 233" transform="rotate(-90 42 42)"/><g transform="translate(22.5 22.5) scale(1.62)" fill="none" stroke="${ok?'#ffd3b0':'var(--soft)'}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${[ic.sun,HI.joga,HI.namaz,HI.yll,HI.arabisht,ic.book,ic.cam,ic.q,HI.goal][i]}</g></svg>${t}${ok?'':`<br><span class="small">${v}${u||''} / ${g}${u||''}</span>`}</div>`}).join('')}</div></section>
<section><h2>Sa e kreve ditën</h2><div class="bars">${wk.map(k=>{const p=progress(k);return`<div class="${k===t0?'t':''}"><span>${p.n?p.p+'%':'–'}</span><i style="height:${p.p*1.15}px"></i><span class="soft">${D2[dt(k).getDay()]}</span></div>`}).join('')}</div></section>
<section><h2>Zakonet, 14 ditët e fundit</h2>${hs.map(({id,h,s})=>{const c=Array.from({length:14},(_,i)=>add(t0,i-13)),pl=c.filter(k=>planned(h,k)),y=pl.filter(k=>'h_'+id in doneOf(k)).length;return`<div class="hab"><div class="row"><b>${esc(h.title)}</b><span class="small soft" style="white-space:nowrap">${s} rresht · ${y}/${pl.length}</span></div><div class="cells" role="img" aria-label="${y} nga ${pl.length} ditë">${c.map(k=>`<i class="${!planned(h,k)?'x':'h_'+id in doneOf(k)?'y':''}"></i>`).join('')}</div></div>`}).join('')}<p class="small soft" style="margin-top:12px">E mbushur: e kryer. Me vija: nuk ishte në plan atë ditë.</p></section></div>`}
};
const TABS=[['sot','Sot','sun'],['plani','Plani','cal'],['meso','Mëso','ar'],['ditari','Ditari','book'],['une','Unë','me']];
const render=()=>{
  $('#nav').innerHTML=TABS.map(t=>`<button data-act="tab" data-t="${t[0]}" ${tab===t[0]?'aria-current="page"':''}><span>${I(t[2])}</span>${t[1]}</button>`).join('');
  if(!ready)return;
  const a=document.activeElement;
  if(view.contains(a)&&a.matches('textarea,input'))return;          // never rebuild a field in use
  const sel=view.contains(a)&&a.dataset.act?Object.entries(a.dataset).map(([k,v])=>`[data-${k}="${CSS.escape(v)}"]`).join(''):null;
  const rail=view.querySelector('.rail')?.scrollLeft;
  view.innerHTML=(V[tab]||V.sot)();
  if(rail)view.querySelector('.rail')?.scrollTo(rail,0);
  if(sel)view.querySelector(sel)?.focus({preventScroll:true});
};
const go=t=>{flush();document.activeElement?.blur();tab=t;render();scrollTo(0,0);view.classList.remove('enter');void view.offsetWidth;view.classList.add('enter')};

/* ---------- full screens ---------- */
const full=$('#full');
let flow=null,les=null;
const showFull=(cls,html)=>{full.className=cls;full.innerHTML=html;if(dlg.open)dlg.close();if(!full.open)full.showModal();full.scrollTop=0;const h=$('#fullt');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}};
const closeFull=()=>{pauseFlow();clearInterval(timer);timer=null;if(full.open)full.close();if(location.hash)history.replaceState(null,'',location.pathname+location.search);render()};
full.addEventListener('close',()=>{if(full.open)return;pauseFlow();clearInterval(timer);timer=null;document.body.append($('#toast'));render()});
const X=`<button class="icon" data-act="closefull" aria-label="Mbyll">${I('x')}</button>`;

const welcome=()=>{const q=quotes(),pr=progress(today()),nm=me().name,hi={m:'Mirëmëngjes',d:'Mirëdita',n:'Mirëmbrëma'}[slot()],left=pr.n-pr.y;
  showFull('',`<div class="hero splash ${slot()}">${scene(190,'rise',800)}<span class="fly big">${bf(176)}</span><div class="wrap"><div><h1 id="fullt" class="in1">${hi}${nm?',<br>'+esc(nm):''}</h1><p class="q1 in2">${esc(q[0])}</p><p class="q2 in3">${esc(q[1])}</p></div><div class="ground"><p style="font-size:18px;margin-bottom:14px">${left?`Sot të presin <b>${left}</b> gjëra. Një nga një.`:'I ke kry të gjitha për sot.'}</p><button class="btn wide" data-act="closefull">Hape ditën</button></div></div></div>`)};

/* a guided session: yoga with poses and breathing, or a quiet countdown. Clock time, so a locked phone does not slow it down */
const total_=()=>flow.steps.reduce((a,s)=>a+s.m*6e4,0);
const spent=()=>flow.base+(flow.run?Date.now()-flow.run:0);
const where=()=>{let t=spent(),i=0;while(i<flow.steps.length-1&&t>=flow.steps[i].m*6e4){t-=flow.steps[i].m*6e4;i++}return{i,t}};
const pauseFlow=()=>{if(flow?.run){flow.base=spent();flow.run=0}lock?.release?.();lock=null};
let ac=null;const chime=()=>{try{const t=ac.currentTime;[528,792].forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16/(i+1),t+.03);g.gain.exponentialRampToValueAtTime(.0001,t+2.2);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+2.300)})}catch{}};
const openFlow=id=>{const h=S.items.get(id);if(!h)return;
  if(!flow||flow.id!==id||flow.day!==today())flow={id,day:today(),base:0,run:0,at:-1,yoga:isYoga(id,h),steps:isYoga(id,h)&&restOf(today())?JOGABUT:(h.steps||[]).filter(s=>s.m).length?h.steps.filter(s=>s.m):[{t:h.title,m:+h.min}]};
  const st=flow.steps,q=flow.yoga?YOGAQ[qday()%YOGAQ.length]:quotes()[1],mm=st.reduce((a,s)=>a+s.m,0);
  if(flow.base)return runFlow();
  showFull('dark',`<div class="scr"><div class="top"><button class="icon" data-act="habit" data-id="${esc(id)}" aria-label="Ndrysho orën ose hapat">${I('gear')}</button>${X}</div><div class="mid"><div class="stage inh" id="stage"><span class="c2"></span><span class="c1"></span>${flow.yoga?fig(POSES['Pema, të dyja anët']):art(id,h)}</div><p class="breath">${h.time&&Math.abs(mins(h.time)-new Date().getHours()*60-new Date().getMinutes())<=45?'Është koha':'Kur të jesh gati'}</p><h1 class="pose" id="fullt" style="font-size:44px">${esc(h.title)}</h1><p class="how" style="font-size:18px;min-height:0">${esc(q)}</p></div>
<button class="btn wide" style="min-height:58px;font-size:18px;border-radius:29px" data-act="run">Fillo, ${mm} min</button><button class="btn alt wide" data-act="finish" data-id="${esc(id)}">${'h_'+id in doneOf(today())?'Hiqe tikun':'E kam kry tashmë'}</button>${st.length>1?`<ol class="plan">${st.map(s=>`<li>${POSES[s.t]?fig({a:POSES[s.t].a}):''}<b>${esc(s.t)}</b><span>${+s.m} min</span></li>`).join('')}</ol>`:''}</div>`);
  clearInterval(timer);timer=setInterval(()=>$('#stage')?.classList.toggle('inh'),4000)};
const runFlow=()=>{const h=S.items.get(flow.id);flow.at=-1;
  showFull('dark',`<div class="scr"><div class="top"><b style="padding-top:10px" id="fullt">${esc(h.title)}</b>${X}</div>${flow.steps.length>1?`<div class="segs" style="margin-top:12px">${flow.steps.map(s=>`<i style="flex:${+s.m}"><u></u></i>`).join('')}</div>`:''}<div class="mid"><div class="stage" id="stage"></div><p class="breath" id="br"></p><h2 class="pose" id="pn"></h2><p class="how" id="ph"></p><div class="time" id="tm" role="timer"></div></div>
<div class="ctl"><button class="icon" data-act="step" data-n="-1" aria-label="Poza e kaluar" ${flow.steps.length<2?'style="visibility:hidden"':''}>${I('l')}</button><button class="btn" data-act="run" id="rb"></button><button class="icon" data-act="step" data-n="1" aria-label="Poza tjetër" ${flow.steps.length<2?'style="visibility:hidden"':''}>${I('r')}</button></div><button class="btn alt wide" data-act="endflow">E kreva</button></div>`);
  clearInterval(timer);timer=setInterval(drawFlow,250);drawFlow()};
const drawFlow=()=>{if(!flow||!$('#tm'))return;
  if(spent()>=total_())return endFlow();
  const{i,t}=where(),s=flow.steps[i],p=POSES[s.t],left=Math.ceil((s.m*6e4-t)/1000),inh=Math.floor(t/4000)%2===0,st=$('#stage'),h=S.items.get(flow.id);
  if(flow.at!==i){if(flow.at>=0&&flow.run)chime();flow.at=i;st.className='stage'+(p?.b?' duo':'');st.innerHTML='<span class="c2"></span><span class="c1"></span>'+(p?fig(p):flow.yoga?fig(POSES['Frymëmarrje e qetë']):art(flow.id,h));
    $('#pn').textContent=s.t;$('#ph').textContent=p?p.how:flow.yoga?'':quotes()[0]}
  st.classList.toggle('inh',!!flow.run&&inh);
  $('#br').textContent=!flow.run?'Në pauzë':flow.yoga?(inh?'Merr frymë':'Lëshoje frymën'):'Vetëm kjo, asgjë tjetër';
  $('#tm').textContent=p2(Math.floor(left/60))+':'+p2(left%60);$('#rb').textContent=flow.run?'Ndale pak':'Vazhdo';
  full.querySelectorAll('.segs u').forEach((u,j)=>u.style.width=(j<i?100:j>i?0:t/(s.m*6e4)*100)+'%')};
const endFlow=()=>{const{id,day:k}=flow;pauseFlow();clearInterval(timer);timer=null;flow=null;chime();const h=S.items.get(id);if(!('h_'+id in doneOf(k)))award(k,'h_'+id,h.xp,true);
  fest(h.title,h.xp,streak(id,h),id==='leximi'&&reading()?`<button class="btn wide" data-act="book" data-id="${esc(reading()[0])}">Shëno faqet</button>`:'')};
const fest=(t,xp,n,extra='')=>showFull('dark',`<div class="scr fest"><div class="mid"><div class="two-bf">${bf(66,'l')}${bf(50,'r')}</div><svg class="burst" viewBox="0 0 300 300" aria-hidden="true"><g class="rays" stroke="#ffd3b0" stroke-width="9" stroke-linecap="round">${Array.from({length:16},(_,i)=>`<path d="M150 ${i%2?38:18}V${i%2?58:52}" transform="rotate(${i*22.500} 150 150)" ${i%2?'stroke="#c9b0fb"':''}/>`).join('')}</g><g class="core"><circle cx="150" cy="150" r="74" fill="#ffd3b0"/><path d="M116 152l24 24 46-50" fill="none" stroke="#2b1255" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/></g></svg><p class="plus">+${+xp} XP</p><h1 id="fullt" style="margin-top:8px">${esc(t)}: e krye!</h1>${n>1?`<p style="font-size:18px;margin-top:8px">${n} herë rresht. Mos e ndal.</p>`:''}<p class="how" style="font-size:18px;margin-top:14px">${esc(QUOTES[(qday()+n+5)%QUOTES.length])}</p></div>${extra}<button class="btn ${extra?'alt ':''}wide" data-act="closefull">Vazhdo ditën</button></div>`);

/* Arabic lesson: four cards, then a quiz that repeats what was missed */
const T_='ـ',LONE='ادذرزو';
const arVoice=()=>window.speechSynthesis?.getVoices().find(v=>/^ar/i.test(v.lang));
const say=t=>{const v=arVoice();if(!v)return;const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;u.rate=.8;speechSynthesis.cancel();speechSynthesis.speak(u)};
const shuf=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const openLesson=i=>{les={n:i,c:0,q:null,miss:0};drawLesson()};
const drawLesson=()=>{const L=LESSONS[les.n],l=L.kind==='l',tot=L.items.length,bar=(d,n)=>`<div class="segs" style="margin-top:12px">${Array.from({length:n},(_,i)=>`<i style="flex:1"><u style="width:${i<d?100:0}%"></u></i>`).join('')}</div>`,head=`<div class="top"><b id="fullt" style="padding-top:10px">${esc(L.t)}</b>${X}</div>`;
  if(les.c<tot){const x=L.items[les.c],lone=LONE.includes(x[0]),v=arVoice()?`<button class="icon" style="margin:auto;background:#eadfff" data-act="say" data-t="${esc(l?x[3]:x[0])}" aria-label="Dëgjo shqiptimin">${I('vol')}</button>`:'';
    return showFull('dark',`<div class="scr">${head}${bar(les.c+1,tot)}<div class="mid" style="padding:18px 0"><div class="card">${l?`<div class="ar" lang="ar">${x[0]}</div><h2 style="font-size:30px">${x[1]}</h2><p style="margin-top:4px">Tingulli: <b>${x[2]}</b></p><div class="forms"><span><span class="ar" lang="ar">${lone?x[0]:x[0]+T_}</span>në fillim</span><span><span class="ar" lang="ar">${lone?T_+x[0]:T_+x[0]+T_}</span>në mes</span><span><span class="ar" lang="ar">${T_+x[0]}</span>në fund</span></div><div class="exw"><span class="ar" lang="ar">${x[3]}</span><p><b>${x[4]}</b>, ${x[5]}</p></div>`:`<div class="ar ph" lang="ar">${x[0]}</div><h2 style="font-size:28px">${x[1]}</h2><p style="font-size:19px;margin:8px 0 12px">${x[2]}</p>`}${v}</div></div><button class="btn wide" data-act="lnext">${les.c<tot-1?'E mësova, tjetra':'Provoje veten'}</button></div>`)}
  les.q??=shuf([...L.items.map(x=>[x,0]),...shuf(L.items).slice(0,2).map(x=>[x,1])]);les.len??=les.q.length;
  if(!les.q.length){const k='l'+les.n,first=!learn()[k],n=Object.keys(learn()).length+(first?1:0);
    if(first){save('settings','arab',{done:{...learn(),[k]:today()}});award(today(),'a_'+k,20,true)}
    const hb=S.items.get('arabisht');if(hb&&planned(hb,today())&&!('h_arabisht'in doneOf(today())))award(today(),'h_arabisht',hb.xp,true);
    return fest(L.t,(first?20:0)+(hb&&first?hb.xp:0),1,n<LESSONS.length?`<p style="text-align:center;margin-bottom:6px">${les.miss?`${les.miss} gabime, dhe i përmirësove të gjitha.`:'Pa asnjë gabim.'}</p>`:'')}
  const[x,rev]=les.q[0],pool=(l?LETTERS:PHRASES).filter(y=>y[1]!==x[1]),opts=shuf([x,...shuf([...L.items.filter(y=>y!==x),...shuf(pool)].filter((y,i,a)=>a.findIndex(z=>z[1]===y[1])===i).slice(0,3))]),lab=y=>l?y[1]:y[2];
  showFull('dark',`<div class="scr">${head}${bar(les.len-les.q.length,les.len)}<div class="mid"><p style="color:#dccbff">${rev?`Cila është “${lab(x)}”?`:l?'Cila shkronjë është kjo?':'Çka do të thotë?'}</p>${rev?'':`<div class="ar" lang="ar" style="font-size:${l?140:50}px;font-weight:700">${x[0]}</div>`}<div class="opts">${opts.map(y=>`<button data-act="ans" data-t="${esc(y[1])}" class="${rev?'ar'+(l?'':' ph'):''}">${rev?y[0]:lab(y)}</button>`).join('')}</div></div></div>`)};

/* ---------- toast ---------- */
let tt;
const toast=(msg,btn,fn)=>{const t=$('#toast');t.textContent=msg;if(btn){const b=document.createElement('button');b.textContent=btn;b.onclick=()=>{t.hidden=true;fn()};t.append(b)}
  t.hidden=false;(dlg.open?dlg:full.open?full:document.body).append(t);clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,btn?7000:2600)};

/* ---------- sheets ---------- */

const show=(kind,id,html)=>{if(full.open)closeFull();sheet={kind,id};const t=$('#toast');if(dlg.contains(t))document.body.append(t);
  dlg.innerHTML=`<div class="sheet">${html}</div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0};
const close=()=>{flush();if(dlg.open){dlg.close();render()}};
dlg.addEventListener('close',()=>{if(dlg.open)return;flush();sheet=null;document.body.append($('#toast'));render()});
dlg.addEventListener('click',e=>{if(e.target===dlg)close()});
const title=t=>`<div class="top"><h2 id="dlgt" style="padding-top:10px">${esc(t)}</h2><button class="icon" data-act="close" aria-label="Mbyll">${I('x')}</button></div>`;
const val=i=>$('#'+i).value.trim();
const dayChips=ds=>`<div class="chips days" id="f_days" role="group" aria-label="Ditët">${ORD.map(i=>`<button type="button" data-act="press" data-v="${i}" aria-pressed="${ds.includes(i)}">${D2[i]}</button>`).join('')}</div>`;
const Q={
task(id){const t=id?S.tasks.get(id):{date:day<today()?today():day,xp:15};if(!t)return;
  show('task',id,title(id?'Ndrysho':'Çka të kujtoj?')+`<form data-f="task"><label for="f_t">Detyra ose kujtesa</label><input id="f_t" required maxlength="140" value="${esc(t.title)}" placeholder="p.sh. kontrollo emailat" autocomplete="off"><div class="two"><div><label for="f_d">Dita</label><input id="f_d" type="date" required value="${esc(t.date)}"></div><div><label for="f_h">Ora (nëse ka)</label><input id="f_h" type="time" value="${esc(t.time||'')}"></div></div>
<label for="f_x">Sa e rëndë është?</label><select id="f_x">${[[15,'E lehtë, 15 XP'],[30,'Mesatare, 30 XP'],[50,'E rëndë, 50 XP']].map(([v,l])=>`<option value="${v}" ${v===+t.xp?'selected':''}>${l}</option>`).join('')}</select><button class="btn wide">Ruaje</button></form>${id?`${t.time?`<button class="btn alt wide" data-act="ics1" data-id="${esc(id)}">Njoftim në Kalendar</button>`:''}<button class="link" data-act="del" data-c="tasks" data-id="${esc(id)}">Fshije</button>`:''}`);
  if(!id)$('#f_t').focus()},
goal(id){const g=id?S.goals.get(id):{};if(!g)return;const st=g.steps||[];
  show('goal',id,title(id?g.title:'Qëllim i ri')+(st.length?`<ul class="list" style="margin-top:8px">${st.map((s,i)=>`<li class="${s.doneOn?'done':''}">${tick('s',id,s.doneOn,s.t,false,i)}<span class="body"><b>${esc(s.t)}</b></span><span class="xp">20 XP</span></li>`).join('')}</ul>`:'')+`<form data-f="goal"><label for="f_t">Qëllimi</label><input id="f_t" required maxlength="140" value="${esc(g.title)}" autocomplete="off"><label for="f_d">Afati</label><input id="f_d" type="date" value="${esc(g.due||'')}"><label for="f_s">Hapat, një për rresht</label><textarea id="f_s" placeholder="Ndaje në copa të vogla">${esc(st.map(s=>s.t).join('\n'))}</textarea><button class="btn wide">Ruaje</button></form>${id?`<button class="link" data-act="del" data-c="goals" data-id="${esc(id)}">Fshije</button>`:''}`)},
habit(id){const h=id?S.items.get(id):{days:[0,1,2,3,4,5,6],xp:15,min:10};if(!h)return;
  show('habit',id,title(id?'Ndrysho zakonin':'Zakon i ri')+`<form data-f="habit"><label for="f_t">Emri</label><input id="f_t" required maxlength="100" value="${esc(h.title)}" autocomplete="off"><div class="two"><div><label for="f_h">Ora</label><input id="f_h" type="time" value="${esc(h.time||'')}"></div><div><label for="f_m">Minuta</label><input id="f_m" type="number" inputmode="numeric" min="0" max="600" value="${esc(h.min??'')}"></div></div><div class="two"><div><label for="f_p">Pa orë, te</label><select id="f_p">${PARTS.map(([v,l])=>`<option value="${v}" ${v===(h.part||'d')?'selected':''}>${l}</option>`).join('')}</select></div><div><label for="f_x">XP</label><input id="f_x" type="number" inputmode="numeric" min="1" max="100" required value="${esc(h.xp)}"></div></div><label>Ditët</label>${dayChips(h.days)}<label for="f_s">Hapat, një për rresht</label><textarea id="f_s" placeholder="Për kohëmatësin shkruaj minutat në fund, p.sh. Frymëmarrje 3">${esc((h.steps||[]).map(s=>s.t+(s.m?' '+s.m:'')).join('\n'))}</textarea><button class="btn wide">Ruaje</button></form>${id?`<button class="link" data-act="del" data-c="items" data-id="${esc(id)}">Hiqe nga orari</button>`:''}`)},
open(id){const h=S.items.get(id);if(!h)return;const st=h.steps||[],on='h_'+id in doneOf(day),ck=D(day).steps?.[id]||[],fut=day>today();
  if(day===today()&&id==='arabisht'){const n=LESSONS.findIndex((_,i)=>!learn()['l'+i]);return openLesson(n<0?qday()%LESSONS.length:n)}
  if(day===today()&&id==='ditari')return go('ditari');
  if(day===today()&&h.min>=5&&!h.prayer)return openFlow(id);
  show('open',id,title(h.title)+`<p class="soft">${[h.time,h.xp+' XP',streak(id,h)+' rresht'].filter(Boolean).map(esc).join(' · ')}</p>`
  +(st.length?`<ul class="list" style="margin-top:12px">${st.map((s,i)=>`<li class="${ck.includes(i)?'done':''}"><span class="body"><b>${esc(s.t)}</b></span>${tick('c',id,ck.includes(i),s.t,fut,i)}</li>`).join('')}</ul>`:'')
  +(fut?'':`<button class="btn wide" data-act="finish" data-id="${esc(id)}">${on?'Hiqe tikun':h.prayer?'E fala':'E kreva'}</button>`)+`<button class="link" data-act="habit" data-id="${esc(id)}">Ndrysho</button>`)},
write(f){const p=f==='cur'?['cur',curio(day)[1],curio(day)[2]]:PROMPTS.find(p=>p[0]===f);if(!p)return;
  show('write',f,`<div class="top"><h2 id="dlgt" style="font-size:28px;padding-top:6px">${esc(p[1])}</h2><button class="icon" data-act="close" aria-label="Mbyll">${I('x')}</button></div><p class="soft" style="margin-top:6px">${esc(p[2])}</p><textarea id="j_x" data-j="${f}" aria-labelledby="dlgt" style="min-height:min(42vh,320px);font-size:18px;margin-top:14px" placeholder="Shkruaj lirshëm. Ruhet vetë.">${esc(D(day)[f])}</textarea><button class="btn wide" data-act="wrote" data-f="${f}">U krye</button>`);$('#j_x').focus()},
photo(){const o=D(day);if(!o.photo)return pickPhoto('day');
  show('photo','',title('Fotoja e ditës')+`<img src="${src(o.photo)}" alt="${esc(o.cap||'Fotoja e ditës')}" style="border-radius:24px;margin-top:12px;width:100%;max-height:52vh;object-fit:cover"><label for="j_cap">Çka po ndodhte këtu?</label><textarea id="j_cap" data-j="cap" style="min-height:80px">${esc(o.cap)}</textarea><button class="btn wide" data-act="close">U krye</button><button class="btn alt wide" data-act="repick">Ndërroje foton</button><button class="link" data-act="delphoto">Fshije foton</button>`)},
rest(){const now=restNow(),R=rests(),d=doneOf(day),old=R.list.filter(x=>x.to).sort((a,b)=>b.from.localeCompare(a.from)).slice(0,6),on=restOf(day);
  const form=`<form data-f="rest"><label for="f_d">${now?'Kanë filluar më':'Kur filluan?'}</label><input id="f_d" type="date" required max="${today()}" min="${add(today(),-14)}" value="${now?now.from:today()}"><label>Edhe leximi i Kuranit pushon</label><div class="chips" role="group" aria-label="Leximi i Kuranit"><button type="button" data-act="kur" data-v="1" aria-pressed="${!!R.kuran}">Po</button><button type="button" data-act="kur" data-v="" aria-pressed="${!R.kuran}">Jo, e vazhdoj</button></div><p class="small soft" style="margin-top:8px">Për këtë ka mendime të ndryshme, prandaj vendose vetë.</p><button class="btn wide">${now?'Ruaje':'Filloji ditët e pushimit'}</button></form>`;
  show('rest','',title('Ditët e pushimit')+(on?'':`<p class="soft" style="margin-top:8px">Namazi pushon, joga bëhet e butë dhe radhët nuk prishen. Çdo ditë të dalin tri gjëra të lehta. Kur të mbarojnë, e prek një buton dhe gjithçka kthehet.</p>${now?'':form}`)
  +(on?PUSHIM.map(([t,l])=>`<section style="margin-top:22px"><h3>${t}</h3><ul class="list rl">${l.map(a=>restRow(a,'r_'+a[0] in d)).join('')}</ul></section>`).join(''):'')
  +(on?`<p class="small soft" style="margin-top:20px">Secila të jep 5 XP. Nëse dhimbja të ndalon nga puna e ditës ose gjakderdhja është shumë e madhe, fol me mjekun.</p>`:'')
  +(now&&on?`<section><h3>Ndryshoji</h3>${form}<button class="btn alt wide" data-act="restend">Kanë mbaruar</button></section>`:'')
  +(old.length?`<section><h3>Herët e kaluara</h3><ul class="list">${old.map(x=>`<li><span class="body"><b>${span(x)}</b><span class="small soft">${diff(x.from,x.to)+1} ditë</span></span><button class="link" data-act="restdel" data-d="${esc(x.from)}">Hiqe</button></li>`).join('')}</ul></section>`:''))},
profile(){const m=me();show('profile','',title('Profili yt')+`<form data-f="profile"><label for="f_t">Emri</label><input id="f_t" maxlength="40" value="${esc(m.name)}" autocomplete="off"><label for="f_s">Pse po e bën këtë?</label><textarea id="f_s" maxlength="200" placeholder="Një fjali për ditët e vështira">${esc(m.motto)}</textarea><button class="btn wide">Ruaje</button></form><button class="btn alt wide" data-act="avatar">${m.photo?'Ndërroje foton':'Shto foton tënde'}</button>`)},
booknew(id){const b=id?S.books.get(id):{};if(!b)return;show('booknew',id,title(id?'Ndrysho librin':'Libër i ri')+`<form data-f="book"><label for="f_t">Titulli</label><input id="f_t" required maxlength="120" value="${esc(b.title)}" autocomplete="off"><label for="f_a">Autori</label><input id="f_a" maxlength="80" value="${esc(b.author)}" autocomplete="off"><label for="f_n">Sa faqe ka?</label><input id="f_n" type="number" inputmode="numeric" min="1" max="9999" value="${esc(b.pages||'')}"><button class="btn wide">Ruaje</button></form>${id?`<button class="link" data-act="del" data-c="books" data-id="${esc(id)}">Fshije librin</button>`:''}`)},
book(id){const b=S.books.get(id);if(!b)return;const p=+b.page||0,n=+b.pages||0;
  show('book',id,title(b.title)+`${b.author?`<p class="soft">${esc(b.author)}</p>`:''}<div class="row" style="margin-top:16px"><span class="count">${p}</span><span style="flex:1;padding-bottom:8px">${n?`nga ${n} faqe<br><b>${Math.min(100,Math.round(p/n*100))}% e lexuar</b>`:'faqe të lexuara'}</span></div><div class="track"><i style="width:${n?Math.min(100,p/n*100):0}%"></i></div>
<p style="font-weight:600;margin-top:20px">Sa faqe lexove tash?</p><div class="chips">${[1,5,10,20].map(x=>`<button data-act="pages" data-id="${esc(id)}" data-n="${x}">+${x}</button>`).join('')}${p?`<button data-act="pages" data-id="${esc(id)}" data-n="-1">−1</button>`:''}</div>
<form data-f="note"><label for="f_s">Një fjali që të mbeti</label><textarea id="f_s" style="min-height:80px"></textarea><button class="btn alt wide">Ruaje fjalinë</button></form>${(b.notes||[]).length?`<ul class="list" style="margin-top:12px">${b.notes.map(x=>`<li><span class="body"><b>${esc(x.t)}</b><span class="small soft">${nice(x.d)}, faqja ${+x.p}</span></span></li>`).reverse().join('')}</ul>`:''}
<button class="btn wide" data-act="bookdone" data-id="${esc(id)}">${b.doneOn?'Po e lexoj prapë':'E mbarova, +50 XP'}</button><button class="link" data-act="booknew" data-id="${esc(id)}">Ndrysho librin</button>`)},
settings(){const l=[...S.items].filter(([,h])=>!h.until).sort(([,a],[,b])=>(mins(a.time)??9999)-(mins(b.time)??9999));
  show('settings','',title('Orari dhe njoftimet')+`<section style="margin-top:14px"><h3>Njoftime edhe kur është mbyllur</h3><p class="soft" style="margin-top:6px">Orari shkon në Kalendarin e iPhone-it, dhe telefoni të lajmëron vetë në orën e caktuar. Kur të lajmëron, hape Ditarin nga ikona: në orën e jogës hapet drejt joga. Preke butonin, pastaj Lejo (Allow) dhe Shto të gjitha (Add All), vetëm një herë. Nëse e ndryshon orarin, fshiji të vjetrat në Kalendar para se ta shtosh prapë.</p><button class="btn wide" data-act="icsall">Shto orarin e përditshëm</button><button class="btn alt wide" data-act="icstasks">Shto kujtesat që vijnë</button></section>
<section><h3>Kopja e ditarit</h3><p class="soft" style="margin-top:6px">Ditari është vetëm në këtë telefon. Ruaje një kopje te Skedarët (Files) çdo javë, që të mos humbë nëse ndërron ose prishet telefoni. ${S.settings.get('kopja')?'E fundit: '+nice(S.settings.get('kopja').d)+'.':'Ende s’ke ruajtur asnjë.'}</p><button class="btn alt wide" data-act="backup">Bëj një kopje</button><button class="link" data-act="restore">Ktheje nga një kopje</button></section>
<section><div class="sec"><h3>Zakonet e tua</h3><button class="link" data-act="habit" data-id="">Shto</button></div><ul class="list">${l.map(([id,h])=>`<li><button class="body" data-act="habit" data-id="${esc(id)}"><b>${esc(h.title)}</b><span class="small soft">${esc(h.time||'Pa orë')} · ${h.days.length===7?'çdo ditë':ORD.filter(i=>h.days.includes(i)).map(i=>D2[i]).join(', ')}</span></button><span class="xp">${+h.xp} XP</span></li>`).join('')}</ul></section>`)}
};
const parse=(txt,old=[])=>{const pool=[...old];return txt.split('\n').map(s=>s.trim()).filter(Boolean).map(t=>{const i=pool.findIndex(s=>s.t===t);return i<0?{id:nid(),t,doneOn:null}:pool.splice(i,1)[0]})};
const restKeep=()=>{const y=dlg.scrollTop;Q.rest();dlg.scrollTop=y};
const F={
rest(){const from=val('f_d'),R=rests(),now=restNow(),k=dlg.querySelector('[data-act=kur][aria-pressed=true]').dataset.v==='1';if(!from||from>today())return toast('Zgjidh një ditë deri sot.');
  if(R.list.some(x=>x.to&&x.to>=from))return toast('Kjo ditë është brenda një here të kaluar.');
  flow=null;save('settings','pushim',{kuran:k,list:now?R.list.map(x=>x===now?{...x,from}:x):[...R.list,{from,to:null}]});day=today();close();toast(now?'U ruajt.':'Namazi pushon. Kujdesu për veten.')},
task(id){const old=id?S.tasks.get(id):{},nidv=id||nid(),t={...old,title:val('f_t'),date:val('f_d'),time:val('f_h')||null,xp:+val('f_x'),doneOn:old.doneOn||null};if(!t.title)return;
  save('tasks',nidv,t);close();const changed=t.time&&(t.time!==old.time||t.date!==old.date);
  changed?toast(`U ruajt për ${nice(t.date)}, ${t.time}.`,'Njoftim',()=>toCalendar([{id:'t-'+nidv,title:t.title,date:t.date,time:t.time}],'kujtese')):toast('U ruajt.')},
goal(id){const old=id?S.goals.get(id):{},n=val('f_t');if(!n)return;const steps=parse(val('f_s'),old.steps);
  (old.steps||[]).filter(s=>s.doneOn&&!steps.includes(s)).forEach(s=>strip(s.doneOn,'s_'+id+'_'+s.id));
  save('goals',id||nid(),{xp:100,doneOn:null,...old,title:n,due:val('f_d')||null,steps});close();toast('U ruajt.')},
profile(){save('settings','me',{...me(),name:val('f_t'),motto:val('f_s')});close();toast('U ruajt.')},
book(id){const o=id?S.books.get(id):{page:0,notes:[],doneOn:null,color:S.books.size%4},t=val('f_t');if(!t)return;save('books',id||nid(),{...o,title:t,author:val('f_a'),pages:+val('f_n')||null,last:o.last||today()});close();toast('U ruajt.')},
note(id){const b=S.books.get(id),t=val('f_s');if(!t)return;save('books',id,{...b,notes:[...(b.notes||[]),{t,d:today(),p:+b.page||0}]});Q.book(id);toast('U ruajt.')},
habit(id){const old=id?S.items.get(id):{from:today()},n=val('f_t'),days=[...dlg.querySelectorAll('#f_days [aria-pressed=true]')].map(b=>+b.dataset.v);if(!n)return;if(!days.length)return toast('Zgjidh së paku një ditë.');
  const steps=val('f_s').split('\n').map(s=>s.trim()).filter(Boolean).map(s=>{const m=s.match(/^(.*\S)\s+(\d{1,3})$/);return m?{t:m[1],m:+m[2]}:{t:s}});
  save('items',id||nid(),{...old,title:n,time:val('f_h')||null,min:+val('f_m')||null,part:val('f_p'),xp:Math.max(1,Math.min(100,+val('f_x')||10)),days,steps});close();toast('U ruajt.')}
};
/* ---------- photos ---------- */
const pick=$('#pick');let want=null;
const pickPhoto=k=>{want={k,day};pick.value='';pick.click()};
const shrink=async(f,sq)=>{const u=URL.createObjectURL(f),im=new Image();try{im.src=u;await im.decode();
  const w=im.naturalWidth,h=im.naturalHeight,c=document.createElement('canvas'),m=sq?Math.min(w,h):0,z=sq?Math.min(1,480/m):Math.min(1,1400/Math.max(w,h));
  c.width=Math.round((sq?m:w)*z);c.height=Math.round((sq?m:h)*z);const g=c.getContext('2d');sq?g.drawImage(im,(w-m)/2,(h-m)/2,m,m,0,0,c.width,c.height):g.drawImage(im,0,0,c.width,c.height);
  return await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(),'image/jpeg',.84))}finally{URL.revokeObjectURL(u)}};
const drop=id=>{if(!id)return;idb('photos','delete',id).catch(()=>{});PH.delete(id)};
pick.addEventListener('change',async()=>{const f=pick.files[0],w=want;if(!f||!w)return;toast('Po e ruaj foton…');
  let b;try{b=await shrink(f,w.k==='me')}catch{return toast('Kjo foto nuk u hap. Provo një tjetër.')}
  let id;try{id=await addPhoto(b)}catch{return toast('Fotoja nuk u ruajt. Ndoshta telefoni s’ka vend.')}
  if(w.k==='me'){const o=me().photo;save('settings','me',{...me(),photo:id});drop(o);close();render();return toast('Fotoja e profilit u ruajt.')}
  const o=D(w.day).photo,first=!('p_foto'in doneOf(w.day));edit(w.day,x=>{x.photo=id;if(first)x.done.p_foto=10});drop(o);
  if(day===w.day){Q.photo()}render();toast(first?'Fotoja u ruajt. +10 XP':'Fotoja u ruajt.')});

/* ---------- journal autosave ---------- */
let jt=null,draft=null;
const flush=()=>{clearTimeout(jt);if(!draft||!ready)return;const{k,v}=draft;draft=null;edit(k,o=>Object.assign(o,v))};
for(const box of[view,dlg])box.addEventListener('input',e=>{const f=e.target.dataset.j;if(!f)return;if(draft&&draft.k!==day)flush();draft??={k:day,v:{}};draft.v[f]=e.target.value;clearTimeout(jt);jt=setTimeout(flush,900)});
view.addEventListener('focusout',e=>{if(e.target.dataset.j)flush()});
view.addEventListener('change',e=>{if(e.target.id==='sem'){save('settings','main',{...S.settings.get('main'),semester:e.target.value||null});e.target.blur();render()}});
addEventListener('pagehide',flush);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();else{roll();drawFlow()}});
const roll=()=>{const t=today();if(t!==last){if(day===last)day=t;last=t}if(ready&&tab==='sot'&&!dlg.open&&!full.open)render()};
setInterval(roll,60000);

/* ---------- actions ---------- */
const A={
rest:()=>Q.rest(),kur:(d,b)=>b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b)),
restend:()=>{const R=rests(),now=restNow();if(!now)return;const to=add(today(),-1);flow=null;
  save('settings','pushim',{...R,list:now.from>to?R.list.filter(x=>x!==now):R.list.map(x=>x===now?{...x,to}:x)});if(dlg.open)close();render();scrollTo(0,0);toast('Namazet u kthyen te dita jote.','Ktheje',()=>{save('settings','pushim',R);render()})},
restdel:d=>{const R=rests();save('settings','pushim',{...R,list:R.list.filter(x=>x.from!==d.d)});Q.rest();toast('U hoq.','Ktheje',()=>{save('settings','pushim',R);if(sheet?.kind==='rest')Q.rest();else render()})},
closefull:closeFull,nosetup:()=>setup(),backup:()=>backup(),restore:(d,b)=>{if(ready&&!b.dataset.sure){b.dataset.sure=1;b.textContent='Kjo e zëvendëson krejt ditarin. Prek prapë';return}pickCopy.click()},tried:()=>{edit(day,o=>{o.tried=idea(day)[0]});award(day,'p_provo',20);render()},untry:()=>{edit(day,o=>{delete o.tried;delete o.done.p_provo});render()},swap:()=>{edit(day,o=>{o.swap=(o.swap||0)+1});render()},
write:d=>Q.write(d.f),wrote:d=>{flush();const f=d.f;close();
  if(!D(day)[f]?.trim())return;const n=f==='cur'?'p_kurio':'h_ditari';if(n in doneOf(day))return toast('U ruajt.');
  if(f==='cur')award(day,n,15);else if(S.items.has('ditari')&&planned(S.items.get('ditari'),day))award(day,n,S.items.get('ditari').xp);render()},
photo:()=>Q.photo(),repick:()=>pickPhoto('day'),avatar:()=>pickPhoto('me'),profile:()=>Q.profile(),
delphoto:(d,b)=>{if(b.dataset.sure){const o=D(day).photo;flush();edit(day,x=>{delete x.photo;delete x.cap});drop(o);close();return toast('Fotoja u fshi.')}b.dataset.sure=1;b.textContent='Prek prapë për ta fshirë përgjithmonë'},
book:d=>Q.book(d.id),booknew:d=>Q.booknew(d.id||''),
pages:d=>{const b=S.books.get(d.id),n=+d.n,p=Math.max(0,Math.min(b.pages||99999,(+b.page||0)+n)),k=today();const real=p-(+b.page||0);if(!real)return;save('books',d.id,{...b,page:p,last:k});edit(k,o=>{o.pages=Math.max(0,(o.pages||0)+real)});
  const h=S.items.get('leximi');if(real>0&&h&&planned(h,k)&&!('h_leximi'in doneOf(k)))award(k,'h_leximi',h.xp);Q.book(d.id)},
bookdone:d=>{const b=S.books.get(d.id),n='b_'+d.id;if(b.doneOn){strip(b.doneOn,n);save('books',d.id,{...b,doneOn:null});return Q.book(d.id)}
  save('books',d.id,{...b,doneOn:today(),page:b.pages||b.page});award(today(),n,50,true);fest(b.title,50,1)},
lesson:d=>openLesson(+d.i),lnext:()=>{les.c++;drawLesson()},say:d=>say(d.t),
ans:(d,b)=>{if(les.lock)return;const ok=d.t===les.q[0][0][1];les.lock=true;full.querySelectorAll('.opts button').forEach(o=>o.classList.add(o.dataset.t===les.q[0][0][1]?'good':'bad'));
  const x=les.q.shift();if(!ok){les.miss++;les.q.push(x);b.textContent='Jo kjo'}const L=les;setTimeout(()=>{L.lock=false;if(les===L&&full.open)drawLesson()},ok?650:1700)},
step:d=>{const{i}=where(),n=Math.max(0,i+ +d.n);if(n>=flow.steps.length)return endFlow();flow.base=flow.steps.slice(0,n).reduce((a,s)=>a+s.m*6e4,0);if(flow.run)flow.run=Date.now();drawFlow()},
endflow:()=>endFlow(),
tab:d=>{if(d.t==='ditari'&&day>today())day=today();go(d.t)},
day:d=>{day=d.d;render()},goday:d=>{day=d.d;go('sot')},
jday:d=>{flush();document.activeElement?.blur();day=d.d;render();scrollTo(0,0)},
month:d=>{const[y,m]=month.split('-').map(Number);month=key(new Date(y,m-1+ +d.n,1)).slice(0,7);render()},
mood:d=>{flush();const i=+d.i;edit(day,o=>{o.mood=o.mood===i?null:i});render()},
tick:d=>{if(d.k==='c'){edit(day,o=>{o.steps??={};const a=o.steps[d.id]||[];o.steps[d.id]=a.includes(+d.i)?a.filter(x=>x!==+d.i):[...a,+d.i]});return Q.open(d.id)}
  toggle[d.k](d.id,+d.i);d.k==='s'?Q.goal(d.id):sheet?.kind==='rest'?restKeep():render()},
add:()=>Q.task(''),task:d=>Q.task(d.id),goal:d=>Q.goal(d.id),goalnew:()=>Q.goal(''),habit:d=>Q.habit(d.id),open:d=>Q.open(d.id),settings:()=>Q.settings(),close,
press:(d,b)=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true'),
finish:d=>{const big=full.open,h=S.items.get(d.id),on='h_'+d.id in doneOf(day);if(big&&!on){flow=null;clearInterval(timer);award(day,'h_'+d.id,h.xp,true);return fest(h.title,h.xp,streak(d.id,h))}if(big)closeFull();else close();toggle.h(d.id);render()},
run:async()=>{if(!flow)return;if(!$('#tm'))runFlow();if(flow.run){pauseFlow();return drawFlow()}
  flow.run=Date.now();try{ac??=new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}drawFlow();try{const l=await navigator.wakeLock?.request('screen');flow?.run?lock=l:l?.release()}catch{}},
del:d=>{const o=S[d.c].get(d.id);if(!o)return;
  d.c==='items'?save('items',d.id,{...o,until:today()}):save(d.c,d.id,null);close();toast('U hoq.','Ktheje',()=>{save(d.c,d.id,o);render()})},
ics1:d=>{const t=S.tasks.get(d.id);toCalendar([{id:'t-'+d.id,title:t.title,date:t.date,time:t.time}],'kujtese')},
icsall:()=>toCalendar(routine(),'orari-im'),icstasks:()=>toCalendar(upcoming(),'kujtesat')
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||(!ready&&!['nosetup','restore'].includes(b.dataset.act)))return;A[b.dataset.act](b.dataset,b)});
dlg.addEventListener('submit',e=>{e.preventDefault();F[e.target.dataset.f](sheet.id)});

/* ---------- backup ---------- */
const b64=async b=>{const u=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(new Blob([b]))});return u.slice(u.indexOf(',')+1)};
const backup=async()=>{flush();toast('Po e përgatis kopjen…');const photos={},k=await idb('photos','getAllKeys'),v=await idb('photos','getAll');for(let i=0;i<k.length;i++)photos[k[i]]=await b64(v[i]);
  saved=new File([JSON.stringify({app:'ditari',v:1,data:Object.fromEntries(COLS.map(c=>[c,Object.fromEntries(S[c])])),photos})],'ditari-kopja-'+today()+'.json',{type:'application/json'});
  toast('Kopja është gati.','Ruaje',async()=>{if(await give(saved,'Kopja u ruajt.')){save('settings','kopja',{d:today()});if(sheet?.kind==='settings')Q.settings()}})};
let saved=null;const pickCopy=$("#copy");
pickCopy.addEventListener('change',async()=>{const f=pickCopy.files[0];pickCopy.value='';if(!f)return;let o;
  try{o=JSON.parse(await f.text());if(o.app!=='ditari'||!o.data?.items)throw 0}catch{return ready?toast('Ky nuk është skedar i Ditarit.'):setup('Ky nuk është skedar i Ditarit. Provo tjetrin.')}
  try{
    const bin=Object.entries(o.photos||{}).map(([id,b])=>[id,Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer]);
    await new Promise((ok,no)=>{const t=db.transaction(['docs','photos'],'readwrite'),d=t.objectStore('docs'),p=t.objectStore('photos');d.clear();p.clear();
      for(const c of COLS)for(const[id,v]of Object.entries(o.data[c]||{}))if(v&&typeof v==='object')d.put(v,c+'/'+id);
      for(const[id,b]of bin)p.put(b,id);t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)});
    PH.clear();await load()}catch{return ready?toast('Kopja nuk u hap. Asgjë nuk ndryshoi.'):setup('Kopja nuk u hap. Provo prapë.')}
  if(dlg.open)close();if(full.open)full.close();if(ready){render();toast('Ditari u kthye nga kopja.')}else start()});

/* ---------- first run ---------- */
full.addEventListener('cancel',e=>{if(!ready)e.preventDefault()});
const SH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
const install=()=>showFull('dark',`<div class="scr"><div class="mid">${bf(150)}<h1 id="fullt" style="margin-top:18px">Vendose në ekran</h1><p class="how" style="min-height:0;font-size:18px">Kështu ditari hapet si aplikacion dhe të dhënat ruhen mirë në telefonin tënd.</p>
<ol class="steps3"><li><span>${SH}<path d="M12 15V3M8 7l4-4 4 4M6 11H4.500v10h15V11H18"/></svg></span><p>Preke <b>Ndaj</b> (Share) në Safari. Është te menyja në fund, majtas adresës.</p></li><li><span>${SH}<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/></svg></span><p>Preke <b>Shiko më shumë</b> (View More), pastaj <b>Shto në ekranin bazë</b> (Add to Home Screen) dhe <b>Shto</b>.</p></li><li><span>${SH}<circle cx="12" cy="12" r="8.500"/><path d="M8.500 12.500l2.500 2.500 4.500-5.500"/></svg></span><p>Mbylle Safarin dhe hape <b>Ditarin</b> nga ikona me vajzën.</p></li></ol></div><button class="btn alt wide" data-act="nosetup">Vazhdo pa ikonë</button></div>`.replace(/4\.500/g,'4.5').replace(/8\.500/g,'8.5').replace(/5\.500/g,'5.5').replace(/2\.500/g,'2.5'));
const setup=(err='')=>showFull('dark',`<div class="scr"><div class="mid">${bf(150)}<h1 id="fullt" style="margin-top:18px">Ditari im</h1><p class="how" style="min-height:0;font-size:18px">Gjithçka që shkruan ruhet vetëm në këtë telefon. Askush tjetër nuk e sheh.</p>${err?`<p style="color:var(--sun);font-weight:600;margin-top:12px" role="alert">${err}</p>`:''}
<button class="btn wide" style="margin-top:26px" data-act="restore">Hape kopjen time</button><p class="small" style="color:#dccbff;margin-top:8px">Skedari ditari-kopja.json me orarin dhe qëllimet e tua</p>
<form id="first" style="width:100%;margin-top:28px;text-align:left"><label for="f_n0" style="text-align:center">Ose fillo nga e para</label><input id="f_n0" maxlength="40" placeholder="Si të quajnë?" autocomplete="given-name" style="color:#2b1255;background:#fff"><button class="btn alt wide">Fillo</button></form></div></div>`);
full.addEventListener('submit',e=>{e.preventDefault();const n=$('#f_n0').value.trim();ready=true;for(const[id,h]of Object.entries(START))save('items',id,{...h,from:today()});save('settings','me',{name:n});start()});

/* at yoga time the icon opens yoga itself: once per habit and day */
const due=()=>{const n=new Date(),m=n.getHours()*60+n.getMinutes();return habits(today()).filter(([i,h])=>h.time&&h.min>=5&&!h.prayer&&!('h_'+i in doneOf(today()))&&m>=mins(h.time)-10&&m<=mins(h.time)+40).sort(([,a],[,b])=>mins(b.time)-mins(a.time)).find(([i])=>{try{const k='hap-'+i;if(localStorage.getItem(k)===today())return false;localStorage.setItem(k,today())}catch{}return true})};
const land=first=>{const h=location.hash.slice(1);if(S.items.has(h)){day=today();render();return Q.open(h)}
  if(sheet||dlg.open)return;const u=due();if(u){day=today();render();return Q.open(u[0])}
  if(!first)return;const k=today()+slot();try{if(localStorage.getItem('hyrja')===k)return;localStorage.setItem('hyrja',k)}catch{}welcome()};
addEventListener('hashchange',()=>{if(ready)land()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ready&&!full.open&&!dlg.open)land()});
{const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&family=Gabarito:wght@600;700;800&family=Noto+Naskh+Arabic:wght@500;700&display=swap';document.head.append(l)} // fonts never hold up the first screen
render();connect();
if('serviceWorker'in navigator&&location.protocol==='https:'||LOCAL)navigator.serviceWorker?.register('sw.js').catch(()=>{});
if(LOCAL)window.__t={streak,progress,habits,routine,save,edit,total,render,closeFull,A,fig,fest,ics:()=>ics(routine()),flow:()=>flow,install,setup,due,S,PH};
}
