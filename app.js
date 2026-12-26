/* Black Vault app. Local-first, read-only. See SECURITY.md. */
function LOC(){try{return document.documentElement.lang==='el'?'el-GR':'en-US'}catch(e){return'en-US'}}

{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const t=k=>S.lang==='el'?k:(EN[k]||k);
const LS='vault.v1',LP='vault.prices.v1',LE='vault.enc.v1';
const SEC={salt:null,key:null,locked:false,blob:null,it:0};
const b64=u=>{const a=new Uint8Array(u);let x='';for(let i=0;i<a.length;i+=8192)x+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(x)};
const ub=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const KDF_IT=600000;
async function derive(pass,salt,it){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:it||310000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function encO(key,obj){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(obj)));return{iv:b64(iv),ct:b64(ct)}}
async function decO(key,o){const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:ub(o.iv)},key,ub(o.ct));return JSON.parse(new TextDecoder().decode(pt))}
const REF=['bitcoin','monero','euro-coin','pax-gold','kinesis-silver'];
const STABLE=['usdt','usdc','dai','fdusd','usde','pyusd','tusd','usds','eurc'];
const COLS=['#ff6a13','#34d58f','#5aa9ff','#ff7a59','#b48cff','#ff5fa2','#3cc8c8','#9aa5a0'];
let S={portfolios:[],active:null,privacy:false,lang:'en'},P={},snaps={},stamp=0,live='load';
let mcp=null,watchKey='',unw=[],sim={coin:null,price:''},M={};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const uid=()=>Math.random().toString(36).slice(2,10);
const usd=(n,raw)=>{if(S.privacy&&!raw)return csym()+'••••';return money(n)};
const sgn=(n)=>S.privacy?csym()+'••••':(n>=0?'+':'')+usd(n);
const pct=n=>(isFinite(n)?(n>=0?'▲ ':'▼ ')+Math.abs(n).toFixed(1)+'%':'–');
const qf=n=>S.privacy?'•••':(+n).toLocaleString(LOC(),{maximumFractionDigits:8});
const cl=n=>n>=0?'up':'dn';
const avc=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return`hsl(${h%360} 45% 42%)`};
try{const j=JSON.parse(localStorage.getItem(LS));if(j&&j.portfolios)S=j;const pp=JSON.parse(localStorage.getItem(LP));if(pp){P=pp.P||{};stamp=pp.t||0}const sn=JSON.parse(localStorage.getItem(LS+'.snaps'));if(sn)snaps=sn;
  const eb=JSON.parse(localStorage.getItem(LE));if(eb&&eb.ct){SEC.blob=eb;SEC.salt=eb.salt;SEC.locked=true;S.portfolios=[];snaps={};P={}}}catch(e){}
const act=()=>S.portfolios.find(p=>p.id===S.active)||S.portfolios[0];

function eur(){const e=P['euro-coin'];return e&&e.price?e.price:null}
function cashUsd(c){return BVCore.cashUsd(c,eur()||1.08)}
const yrs=s=>BVCore.yearsSince(s,Date.now());
function aVal(a){if(!AK[a.kind])a.kind='other';return BVCore.assetValue(a,{P,eurRate:eur()||1.08,now:Date.now()})}
const eurf=v=>S.privacy?'€••••':fmtCur(v,'eur',{dec:0});
function hold(p){(p.assets||[]).forEach(a=>{if(!AK[a.kind])a.kind='other'});return BVCore.holdings(p,{P,eurRate:eur()||1.08,now:Date.now(),stable:STABLE})}

function spark(sp,up){if(!sp||sp.length<2)return'<span class="mu">–</span>';const w=120,h=36,mn=Math.min(...sp),mx=Math.max(...sp),r=mx-mn||1;
  const pts=sp.map((v,i)=>(i/(sp.length-1)*w).toFixed(1)+','+(h-2-(v-mn)/r*(h-4)).toFixed(1)).join(' ');
  return`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="vertical-align:middle"><polyline points="${pts}" fill="none" stroke="var(--${up?'up':'dn'})" stroke-width="1.6"/></svg>`}

function i18n(){document.documentElement.lang=S.lang==='el'?'el':'en';$('#langBtn').textContent=S.lang==='el'?'EN':'ΕΛ';
  document.querySelectorAll('[data-t]').forEach(e=>{if(!e.dataset.t)e.dataset.t=e.textContent;e.textContent=t(e.dataset.t)});
  document.querySelectorAll('[data-tp]').forEach(e=>e.placeholder=t(e.dataset.tp))}
/* ---------- Freedom clock ---------- */
Object.assign(EN,{"Αρχική":"Home","Περιουσία":"Wealth","Ελευθερία":"Freedom","Ρυθμίσεις":"Settings","Προσθήκη":"Add","Γενικά":"General","Γλώσσα":"Language","Ελληνικά ή English":"Greek or English","Κρύβει όλα τα ποσά από την οθόνη. Συντόμευση: H":"Hides every amount on screen. Shortcut: H","Εναλλαγή":"Toggle","Σενάριο τιμής":"Price scenario","Τιμές από το CoinGecko. Τα δεδομένα σου μένουν μόνο σε αυτή τη συσκευή. Δεν αποτελεί επενδυτική συμβουλή.":"Prices from CoinGecko. Your data stays on this device only. Not investment advice.","Crypto, μετρητά, χρυσός, μετοχές, ακίνητα. Όλα σε ένα νούμερο.":"Crypto, cash, gold, stocks, property. All in one number.","Ο πλούτος μετριέται σε χρόνο, όχι σε fiat.":"Wealth is measured in time, not in fiat.","Τα δεδομένα σου, όχι δικά μας.":"Your data, not ours.",
"FREEDOM CLOCK":"FREEDOM CLOCK","χρ.":"yrs","μήν.":"mo","Πόσο καιρό θα ζούσες από όσα έχεις, χωρίς να δουλέψεις ούτε μία μέρα.":"How long you could live on what you own, without working another day.","ημέρες ελευθερίας":"days of freedom","Για πάντα ελεύθερος στα":"Free forever at","κανόνας 4%":"4% rule","Μηνιαία έξοδα (€)":"Monthly expenses (€)","Σε 1 χρόνο":"In 1 year","Σε 2 χρόνια":"In 2 years","Σε 5 χρόνια":"In 5 years","Πρόσθεσε εισοδήματα για την πρόβλεψη.":"Add income to see the projection.","Πόσο κοστίζει σε ελευθερία;":"What does it cost in freedom?","Ποσό σε $":"Amount in $","ημέρες":"days","Ξεκίνα το Freedom clock":"Start your Freedom clock","Πες μας πόσα ξοδεύεις τον μήνα και θα σου πούμε πόσα χρόνια ελευθερίας έχεις ήδη.":"Tell it what you spend each month, and it tells you how many years of freedom you already own.","Δείτε το":"Open","χρόνια ελευθερίας":"years of freedom","Για πάντα ελεύθερος":"Free forever","Υπολόγισε":"Calculate","Μένει μόνο σε αυτή τη συσκευή.":"Stays on this device only."});
function fyrs(x){return BVCore.splitYears(x)}
function fclock(x,cls){if(S.privacy)return`<span class="${cls}">•• <small>${t('χρ.')}</small></span>`;if(!isFinite(x))return`<span class="${cls}">∞</span>`;const{y,m}=fyrs(x);return`<span class="${cls}">${y}<small>${t('χρ.')}</small> ${m}<small>${t('μήν.')}</small></span>`}
function renderFreedom(p,H){
  const box=$('#freedom'),mini=$('#fmini');renderNudge(p);renderProj(p,H);if(!box)return;
  const e=eur()||1.08,mexp=(+p.exp||0)*e,ann=mexp*12;
  if(!ann){
    mini.innerHTML=`<button class="card fmini" data-go="freedom"><span class="fk">${t('FREEDOM CLOCK')}</span><b>${t('Ξεκίνα το Freedom clock')}</b><span class="mu">${t('Πες μας πόσα ξοδεύεις τον μήνα και θα σου πούμε πόσα χρόνια ελευθερίας έχεις ήδη.')}</span><span class="fgo" aria-hidden="true">→</span></button>`;
    if(box.contains(document.activeElement))return;
    box.innerHTML=`<section class="card fz"><span class="fk">${t('FREEDOM CLOCK')}</span><h3 class="serif fzt">${t('Ξεκίνα το Freedom clock')}</h3><p class="mu">${t('Πες μας πόσα ξοδεύεις τον μήνα και θα σου πούμε πόσα χρόνια ελευθερίας έχεις ήδη.')}</p>
      <div class="f" style="max-width:340px"><label for="fexp">${t('Μηνιαία έξοδα (€)')}</label><input id="fexp" class="in" type="number" inputmode="decimal" min="0" step="any" placeholder="1500"></div><p class="mu" style="font-size:12px;margin:0">${t('Μένει μόνο σε αυτή τη συσκευή.')}</p></section>`;return}
  const yrsNow=H.tot>0?H.tot/ann:0,fi=ann*25,fip=Math.min(100,H.tot/fi*100),days=Math.floor(H.tot/(ann/365));
  mini.innerHTML=`<button class="card fmini" data-go="freedom"><span class="fk">${t('FREEDOM CLOCK')}</span>${fclock(yrsNow,'fbig')}<span class="mu">${t('Πόσο καιρό θα ζούσες από όσα έχεις, χωρίς να δουλέψεις ούτε μία μέρα.')}</span><span class="gbar"><i style="width:${fip.toFixed(1)}%"></i></span><span class="fgo" aria-hidden="true">→</span></button>`;
  if(box.contains(document.activeElement))return;
  const inc=incMonthly(p),pj=p.pj||{save:30,ret:7,cret:25},sv=inc*pj.save/100;
  const fut=n=>(H.tot+fvm(sv,+pj.ret,n*12))/ann;
  box.innerHTML=`<section class="card fz">
    <div class="fzh"><span class="fk">${t('FREEDOM CLOCK')}</span><span class="mu" style="font-size:13px">${S.privacy?'••••':days.toLocaleString(LOC())} ${t('ημέρες ελευθερίας')}</span></div>
    ${fclock(yrsNow,'fhuge')}
    <p class="fsub">${t('Πόσο καιρό θα ζούσες από όσα έχεις, χωρίς να δουλέψεις ούτε μία μέρα.')}</p>
    <div class="gbar" style="margin-top:18px"><i style="width:${fip.toFixed(1)}%"></i></div>
    <div class="grow"><span><b>${fip.toFixed(1)}%</b> · ${t('Για πάντα ελεύθερος στα')} ${usd(fi)}</span><span class="mu">${t('κανόνας 4%')}</span></div>
    <div class="fproj">${[[1,'Σε 1 χρόνο'],[2,'Σε 2 χρόνια'],[5,'Σε 5 χρόνια']].map(([n,l])=>`<div><small>${t(l)}</small>${inc?fclock(fut(n),'fmid'):'<span class="fmid mu">–</span>'}</div>`).join('')}</div>
    ${inc?'':`<p class="mu" style="font-size:13px;margin:10px 0 0">${t('Πρόσθεσε εισοδήματα για την πρόβλεψη.')}</p>`}
    <div class="fcost"><label for="fspend">${t('Πόσο κοστίζει σε ελευθερία;')}</label><div class="fcr"><input id="fspend" class="in" type="number" inputmode="decimal" min="0" step="any" placeholder="${t('Ποσό σε $')}"><b id="fdays">–</b></div></div>
    <div class="f" style="max-width:260px;margin:16px 0 0"><label for="fexp">${t('Μηνιαία έξοδα (€)')}</label><input id="fexp" class="in" type="number" inputmode="decimal" min="0" step="any" value="${esc(p.exp??'')}"></div>
  </section>`;
}
document.addEventListener('input',e=>{if(e.target.id!=='fspend')return;const p=act();if(!p)return;const ann=(+p.exp||0)*(eur()||1.08)*12,v=+e.target.value||0;$('#fdays').textContent=ann&&v?'= '+Math.round(v/(ann/365)).toLocaleString(LOC())+' '+t('ημέρες'):'–'});
window.__bvRender=()=>{try{render()}catch(e){}};

/* ---------- Monero-native + onboarding + nudges ---------- */
const XMRSVG='<svg class="xmr" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#F60"/><path fill="#FFF" d="M15.97 5.235c5.985 0 10.825 4.84 10.825 10.824a11.07 11.07 0 01-.558 3.432h-3.226v-9.094l-7.04 7.04-7.04-7.04v9.094H5.704a11.07 11.07 0 01-.557-3.432c0-5.984 4.84-10.824 10.824-10.824zM14.358 19.02L16 20.635l1.613-1.614 3.051-3.08v5.72h4.547a10.806 10.806 0 01-9.24 5.192c-3.902 0-7.334-2.082-9.24-5.192h4.546v-5.72l3.08 3.08z"/></svg>';
Object.assign(EN,{"Φτιαγμένο για το Monero community":"Built for the Monero community","Καλώς ήρθες στο vault σου.":"Welcome to your vault.","Κατέγραψε ό,τι έχεις, crypto, μετρητά, χρυσό, ακίνητα, και δες το σε χρόνια ελευθερίας.":"Track everything you own, crypto, cash, gold, property, and see it in years of freedom.","Read-only.":"Read-only.","Εσύ γράφεις τα νούμερα. Χωρίς wallet, χωρίς κλειδιά, χωρίς seeds.":"You type the numbers. No wallet, no keys, no seeds.","Χωρίς λογαριασμό. Χωρίς KYC. Χωρίς servers.":"No account. No KYC. No servers.","Δεν υπάρχει τίποτα για εγγραφή.":"There is nothing to sign up for.","Κρυπτογραφημένο σε αυτή τη συσκευή.":"Encrypted on this device.","Μόνο εσύ έχεις τη φράση πρόσβασης.":"Only you hold the passphrase.","Φτιάξε το vault μου":"Create my vault",
"Προστάτεψε το vault με φράση πρόσβασης.":"Protect your vault with a passphrase.","Τώρα όποιος πιάσει αυτή τη συσκευή μπορεί να το ανοίξει.":"Right now anyone holding this device can open it.","Κράτα ένα backup.":"Keep a backup.","Αν χαθεί η συσκευή, χάνεται και το vault. Κανείς δεν μπορεί να το ανακτήσει, ούτε εμείς.":"If you lose this device, your vault is gone. Nobody can recover it, not even us.","Ρύθμιση":"Set up","Αργότερα":"Later",
"Το vault σε XMR":"Show vault in XMR","Όλη η περιουσία σου μετρημένη σε Monero.":"Your whole net worth, counted in Monero.","Ναι":"On","Όχι":"Off","Σχετικά":"About","Ανοιχτός κώδικας · AGPL-3.0":"Open source · AGPL-3.0","Δεν μπορεί να στείλει, να λάβει ή να μετακινήσει χρήματα. Δεν υπάρχει κώδικας γι' αυτό.":"It cannot send, receive or move funds. There is no code for it.",
"Μέταλλα":"Metals","Μετοχές & ETF":"Stocks & ETFs","Ομόλογα":"Bonds","Ρολόγια":"Watches","Μέταλλο":"Metal","Χρυσός":"Gold","Ασήμι":"Silver","Μονάδα":"Unit","Γραμμάρια":"Grams","Ουγγιές (troy)":"Troy ounces","Ποσότητα":"Quantity","Premium πάνω από spot %":"Premium over spot %","Κόστος αγοράς συνολικά (€)":"Total purchase cost (€)","Τεμάχια":"Shares / units","Τιμή ανά τεμάχιο σήμερα (€)":"Price per unit today (€)","Μέση τιμή αγοράς (€)":"Average buy price (€)","Ονομαστική αξία (€)":"Face value (€)","Κουπόνι % τον χρόνο":"Coupon % per year","Ημερομηνία λήξης":"Maturity date","ασήμι":"silver","χρυσός":"gold","τεμ.":"units","λήξη":"matures","Μετοχές & ομόλογα":"Stocks & bonds",
"Live τιμή από tokenized χρυσό/ασήμι (PAXG/KAG). Ακολουθεί πολύ κοντά το spot, δεν είναι ακριβής τιμή διαπραγμάτευσης. Το premium είναι η διαφορά λίρας/ράβδου από το spot.":"Live price from tokenized gold/silver (PAXG/KAG). It tracks spot very closely but is not an exact trading price. Premium is how much your coins or bars sell above spot.","Βάλε την τιμή με το χέρι. Χωρίς λογαριασμό σε broker και χωρίς σύνδεση με τρίτους.":"Enter the price yourself. No broker account and no third-party connection.","Βάλε την αξία σήμερα και πόσο ανεβαίνει ή πέφτει τον χρόνο το μοντέλο. Είναι εκτίμηση.":"Enter today's value and how much the model gains or loses per year. It is an estimate.","Πρόσθεσε σπίτια, οικόπεδα, αυτοκίνητα, μηχανές ή άλλα assets. Μετράνε στη συνολική περιουσία και στους στόχους.":"Add homes, land, vehicles, gold, stocks, bonds, watches or anything else. They count toward your net worth and goals."});
function bigBal(v){const xp=P.monero&&P.monero.price;if(!(S.xmr&&xp))return usd(v);
  const x=v/xp,s=S.privacy?'••••':x.toLocaleString(LOC(),{maximumFractionDigits:x<1000?4:2});return`${s}<small> XMR</small><span class="balsub">≈ ${usd(v)}</span>`}
function xchip(){const c=$('#xchip');if(c){const m=P.monero;c.innerHTML=m&&m.price?`${XMRSVG}<b>$${(+m.price).toFixed(2)}</b><span class="${cl(m.ch)}">${pct(m.ch)}</span>`:'';c.hidden=!(m&&m.price)}
  document.querySelectorAll('[data-xb]').forEach(e=>e.innerHTML=(S.mode==='btc'?BTCSVG:XMRSVG)+t(S.mode==='btc'?'Φτιαγμένο για Bitcoiners':S.mode==='xmr'?'Φτιαγμένο για το Monero community':'Φτιαγμένο για Bitcoiners & Moneroans'));const xb=$('#xmrBtn');if(xb){xb.textContent=S.xmr?t('Ναι'):t('Όχι');xb.classList.toggle('au',!!S.xmr)}}
function welcome(){return`<div class="card hb wel" style="grid-column:1/-1"><span class="xbadge">${XMRSVG}${t('Φτιαγμένο για το Monero community')}</span>
  <h1 class="serif">${t('Καλώς ήρθες στο vault σου.')}</h1><p class="mu">${t('Κατέγραψε ό,τι έχεις, crypto, μετρητά, χρυσό, ακίνητα, και δες το σε χρόνια ελευθερίας.')}</p>
  <ul class="prom"><li><b>${t('Μόνο tracker.')}</b> ${t('Εσύ γράφεις τα νούμερα. Χωρίς wallet, χωρίς κλειδιά, χωρίς seeds.')}</li><li><b>${t('Χωρίς λογαριασμό. Χωρίς KYC. Χωρίς servers.')}</b> ${t('Δεν υπάρχει τίποτα για εγγραφή.')}</li><li><b>${t('Κρυπτογραφημένο σε αυτή τη συσκευή.')}</b> ${t('Μόνο εσύ έχεις τη φράση πρόσβασης.')}</li></ul>
  <div class="chips"><button class="btn au" data-a="newp">${t('Φτιάξε το vault μου')}</button><button class="btn" data-a="demo">${t('Δοκίμασε με παράδειγμα')}</button></div></div>`}
const LSG=(k)=>{try{return +localStorage.getItem(k)||0}catch(e){return 0}},LSS=(k,v)=>{try{localStorage.setItem(k,String(v))}catch(e){}};
function renderNudge(p){const n=$('#nudge');if(!n)return;if(!p){n.innerHTML='';return}
  const now=Date.now(),off=k=>now-LSG('vault.nudge.'+k)<14*864e5;let h='';
  if(!SEC.salt&&!off('enc'))h=`<div class="nudge"><span class="ni">🔒</span><div><b>${t('Προστάτεψε το vault με φράση πρόσβασης.')}</b><span>${t('Τώρα όποιος πιάσει αυτή τη συσκευή μπορεί να το ανοίξει.')}</span></div><div class="nb"><button class="btn au" data-go="settings">${t('Ρύθμιση')}</button><button class="lnk" data-nudge-x="enc">${t('Αργότερα')}</button></div></div>`;
  else if(hasData(act())&&now-LSG('vault.lastBackup')>30*864e5&&!off('bk'))h=`<div class="nudge"><span class="ni">💾</span><div><b>${t('Κράτα ένα backup.')}</b><span>${t('Αν χαθεί η συσκευή, χάνεται και το vault. Κανείς δεν μπορεί να το ανακτήσει, ούτε εμείς.')}</span></div><div class="nb"><button class="btn au" data-go="settings">${t('Ρύθμιση')}</button><button class="lnk" data-nudge-x="bk">${t('Αργότερα')}</button></div></div>`;
  n.innerHTML=h}
document.addEventListener('click',e=>{
  const x=e.target.closest('[data-nudge-x]');if(x){LSS('vault.nudge.'+x.dataset.nudgeX,Date.now());render();return}
  if(e.target.closest('[data-a=exp]'))LSS('vault.lastBackup',Date.now());
  if(e.target.closest('[data-xmrt]')){S.xmr=!S.xmr;persist();render()}
});

/* ---------- goal in $ / € / BTC / XMR ---------- */
const UL={usd:'$ USD',eur:'€ EUR',btc:'₿ BTC',xmr:'ɱ XMR'};
Object.assign(EN,{"Στόχος (προαιρετικό)":"Goal (optional)","Αναμονή τιμής…":"Waiting for price…","Ο στόχος μετράει πόσα XMR αξίζει όλη η περιουσία σου, όχι δολάρια.":"Your goal counts how much XMR your whole net worth is worth, not dollars.","Ο στόχος μετράει πόσα BTC αξίζει όλη η περιουσία σου, όχι δολάρια.":"Your goal counts how much BTC your whole net worth is worth, not dollars."});
function gFu(u){return u==='eur'?(eur()||1.08):u==='btc'?(P.bitcoin&&P.bitcoin.price):u==='xmr'?(P.monero&&P.monero.price):1}
function gF(p){return gFu((p&&p.gcur)||'usd')}
function kfu(v,u,exact){if(S.privacy)return(u==='eur'?'€':u==='usd'?'$':'')+'•••'+(u==='btc'?' BTC':u==='xmr'?' XMR':'');
  if(u==='btc'||u==='xmr'){const d=exact?(v<1?4:v<100?3:2):(v<1?3:v<10?2:v<1000?1:0);return(+v).toLocaleString(LOC(),{maximumFractionDigits:d})+(u==='btc'?' BTC':' XMR')}
  const c=u==='eur'?'€':'$';if(exact)return c+(+v).toLocaleString(LOC(),{maximumFractionDigits:2});
  return c+(v>=1e6?(v/1e6).toLocaleString(LOC(),{maximumFractionDigits:2})+'M':v>=1e3?(v/1e3).toLocaleString(LOC(),{maximumFractionDigits:1})+'k':v)}
function goalHtml(p,H){
  const g=+p.goal||0;if(!g)return`<div class="goal"><button class="lnk" data-a="editp">${t('+ Βάλε στόχο (π.χ. $1.000.000)')}</button></div>`;
  const u=p.gcur||'usd',f=gF(p);if(!f)return`<div class="goal mu">${t('Αναμονή τιμής…')}</div>`;
  const K=v=>kfu(v,u);
  if(!p.ms&&H.tot>0&&!SEC.locked){p.ms=autoMs(H.tot/f,g);persist(p)}
  const L=msOf(p),tot=H.tot/f;p.reached=p.reached||{};
  if(live==='on')for(const m of L)if(tot>=m&&!p.reached[m]){p.reached[m]=today();persist(p);toast(t('Milestone πιάστηκε')+': '+K(m))}
  const nx=L.find(m=>m>tot),pv=[0,...L].filter(m=>m<=tot).pop()||0,svm=savings(p),mo=svm>0?svm:(p.dca||[]).reduce((s,x)=>s+perMonth(x),0);
  const note=u==='xmr'?`<p class="mu gnote">${t('Ο στόχος μετράει πόσα XMR αξίζει όλη η περιουσία σου, όχι δολάρια.')}</p>`:u==='btc'?`<p class="mu gnote">${t('Ο στόχος μετράει πόσα BTC αξίζει όλη η περιουσία σου, όχι δολάρια.')}</p>`:'';
  const lad=`<div class="lad">${L.map(m=>`<span class="${m<=tot?'done':m===nx?'nx':''}" title="${esc(p.reached[m]||'')}">${m<=tot?'✓ ':''}${K(m)}</span>`).join('')}</div>`;
  if(!nx)return`<div class="goal"><div class="gbar"><i style="width:100%"></i></div><div class="grow"><b style="color:var(--au)">${t('Όλα τα milestones πιάστηκαν')}</b></div>${lad}${note}</div>`;
  const pr=Math.max(0,Math.min(100,(tot-pv)/(nx-pv)*100));
  return`<div class="goal"><div class="grow" style="margin:0 0 8px"><span>${t('Επόμενο milestone')} <b style="color:var(--au)">${K(nx)}</b></span><span class="mu">${t('Τελικός στόχος')} ${K(g)} · ${(Math.min(100,tot/g*100)).toFixed(1)}% ${t('εκεί')}</span></div>
    <div class="gbar"><i style="width:${pr.toFixed(2)}%"></i></div>
    <div class="grow"><span><b style="color:var(--au)">${pr.toFixed(1)}%</b> <span class="mu">${t('του επόμενου milestone')}</span></span><span class="mu">${t('λείπουν')} ${kfu(nx-tot,u,1)} ${tot?` · ${t('χρειάζεται')} ×${(nx/tot).toFixed(2)}`:''}${mo>0?` · ~${Math.ceil((nx-tot)*f/mo)} ${svm>0?t('μήνες με τις αποταμιεύσεις σου'):t('μήνες με το DCA σου')}`:''}</span></div>${lad}${note}</div>`;
}
document.addEventListener('change',e=>{if(e.target.id!=='pgu')return;const i=$('#pg'),D={usd:1000000,eur:1000000,btc:10,xmr:1000};if(!i.value||Object.values(D).includes(+i.value))i.value=D[e.target.value];const m=$('#pm');if(m)m.value=''});

/* ---------- Wealth projection engine (runs on this device, no AI) ---------- */
Object.assign(EN,{"ΠΡΟΒΛΕΨΗ ΠΕΡΙΟΥΣΙΑΣ":"WEALTH PROJECTION","Πού θα είσαι σε 1, 2, 5 και 10 χρόνια":"Where you will be in 1, 2, 5 and 10 years","Σε σημερινά χρήματα, μετά τον πληθωρισμό.":"In today's money, after inflation.","Απαισιόδοξο":"Bear","Βασικό":"Base","Αισιόδοξο":"Bull","χρόνια ελευθερίας σε 10 χρόνια":"years of freedom in 10 years","Ο πληθωρισμός τρώει":"Inflation eats","από την αξία σε 10 χρόνια.":"of the value over 10 years.","Υποθέσεις":"Assumptions","Πληθωρισμός %":"Inflation %","Crypto %/χρόνο":"Crypto %/year","Μετοχές %/χρόνο":"Stocks %/year","Χρυσός & ασήμι %/χρόνο":"Gold & silver %/year","Υπολογίζεται σε αυτή τη συσκευή, χωρίς AI και χωρίς να στέλνεται τίποτα. Υποθέσεις, όχι προβλέψεις. Δεν αποτελεί επενδυτική συμβουλή.":"Calculated on this device, with no AI and nothing sent anywhere. Assumptions, not predictions. Not investment advice.","Θερμόμετρο αγοράς":"Market thermometer","πάνω από τον μέσο όρο 200 ημερών":"above its 200-day average","κάτω από τον μέσο όρο 200 ημερών":"below its 200-day average","Ζεστό":"Hot","Ουδέτερο":"Neutral","Κρύο":"Cold","Πρόσθεσε έξοδα στο Freedom clock για να δεις και τα χρόνια ελευθερίας.":"Add your monthly expenses to the Freedom clock to see years of freedom too.","Οι αποταμιεύσεις σου":"Your savings","τον μήνα επενδύονται με":"per month, invested at"});
const PJD={inf:3,cr:12,st:7,gd:4};
function projClasses(p,H){const pa={...PJD,...(p.pa||{})},C=[];
  const cry=H.bal-H.stab;if(cry>0)C.push({v:cry,r:[pa.cr-25,pa.cr,pa.cr+25]});
  if(H.stab+H.cash>0)C.push({v:H.stab+H.cash,r:[0,0,0]});
  for(const a of H.al){const v=Math.max(0,a.usd);if(!v)continue;let r;
    if(a.kind==='stock')r=[pa.st-5,pa.st,pa.st+4];else if(a.kind==='metal')r=[pa.gd-4,pa.gd,pa.gd+4];else if(a.kind==='bond'){const c=+a.bc||3;r=[c,c,c]}
    else if(a.kind==='vehicle'){const d=-(+a.dep||0);r=[d,d,d]}else{const g=+a.gr||0;r=[g-3,g,g+3]}
    C.push({v,r})}
  return{C,pa}}
function projValue(C,sv,ret,s,n,inf){let tot=0;for(const c of C)tot+=c.v*(1+c.r[s]/100)**n;tot+=fvm(sv,ret,n*12);return tot/(1+inf/100)**n}
let SMA={};async function loadSMA(){if(!mcp||SMA._busy||SMA._done)return;SMA._busy=true;const day=new Date().toISOString().slice(0,10);
  for(const id of ['bitcoin','monero','pax-gold']){try{let c=null;try{c=JSON.parse(sessionStorage.getItem('vault.sma.'+id))}catch(e){}
    if(!c||c.day!==day){const res=await mcp.callTool('CoinGecko','get-coin-market-chart',{id,days:200});let pl=res&&res.payload!==undefined?res.payload:res;if(typeof pl==='string')pl=JSON.parse(pl);
      const pr=(pl.prices||[]).map(Number).filter(x=>x>0);if(pr.length<150)continue;c={day,sma:pr.reduce((a,b)=>a+b,0)/pr.length};try{sessionStorage.setItem('vault.sma.'+id,JSON.stringify(c))}catch(e){}}
    SMA[id]=c.sma}catch(e){}}
  SMA._busy=false;SMA._done=true;if(Object.keys(SMA).some(k=>!k.startsWith('_')))render()}
function thermo(){const R=[['bitcoin','BTC'],['monero','XMR'],['pax-gold','Gold']].map(([id,n])=>{const s=SMA[id],px=P[id]&&P[id].price;if(!s||!px)return'';const d=(px/s-1)*100;
    const st=d>25?['hot',t('Ζεστό')]:d<-10?['cold',t('Κρύο')]:['neu',t('Ουδέτερο')];return`<div class="th ${st[0]}"><b>${n}</b><span>${d>=0?'+':''}${d.toFixed(0)}% ${t(d>=0?'πάνω από τον μέσο όρο 200 ημερών':'κάτω από τον μέσο όρο 200 ημερών')}</span><i>${st[1]}</i></div>`}).join('');
  return R?`<div class="thermo"><h4>${t('Θερμόμετρο αγοράς')} <small class="mu">SMA200</small></h4>${R}</div>`:''}
function renderProj(p,H){const box=$('#wproj');if(!box)return;if(!p||H.tot<=0){box.innerHTML='';return}if(box.contains(document.activeElement))return;
  loadSMA();
  const{C,pa}=projClasses(p,H),inc=incMonthly(p),pj=p.pj||{save:30,ret:7,cret:25},sv=inc*pj.save/100,ann=(+p.exp||0)*(eur()||1.08)*12,Y=[1,2,5,10],ret=[+pj.ret-4,+pj.ret,+pj.ret+3];
  const val=(s,n)=>projValue(C,sv,ret[s],s,n,pa.inf),cols=[['Απαισιόδοξο','bear'],['Βασικό','base'],['Αισιόδοξο','bull']];
  const eat=(1-1/(1+pa.inf/100)**10)*100;
  box.innerHTML=`<section class="card sec wp"><span class="fk">${t('ΠΡΟΒΛΕΨΗ ΠΕΡΙΟΥΣΙΑΣ')}</span><h3 class="serif wpt">${t('Πού θα είσαι σε 1, 2, 5 και 10 χρόνια')}</h3><p class="mu" style="margin:0 0 14px;font-size:14px">${t('Σε σημερινά χρήματα, μετά τον πληθωρισμό.')}${sv>0?` ${t('Οι αποταμιεύσεις σου')} (${usd(sv)}) ${t('τον μήνα επενδύονται με')} ${esc(pj.ret)}%.`:''}</p>
    <div class="scroll"><table class="wpt2"><thead><tr><th></th>${cols.map(([l,c])=>`<th class="${c}">${t(l)}</th>`).join('')}</tr></thead><tbody>
    ${Y.map(n=>`<tr><td>${n} ${t(n===1?'χρόνος':'χρόνια')}</td>${cols.map((_,s)=>`<td class="${cols[s][1]}"><b>${kfu(val(s,n),'usd')}</b>${ann?`<small>${fclock(val(s,n)/ann,'fsm')}</small>`:''}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>
    ${ann?'':`<p class="mu" style="font-size:13px;margin:8px 0 0">${t('Πρόσθεσε έξοδα στο Freedom clock για να δεις και τα χρόνια ελευθερίας.')}</p>`}
    <p class="weat">🔥 ${t('Ο πληθωρισμός τρώει')} <b>${eat.toFixed(0)}%</b> ${t('από την αξία σε 10 χρόνια.')}</p>
    ${thermo()}
    <details class="wpa"><summary>${t('Υποθέσεις')}</summary><div class="wpag">
      ${[['xinf','Πληθωρισμός %',pa.inf],['xcr','Crypto %/χρόνο',pa.cr],['xst','Μετοχές %/χρόνο',pa.st],['xgd','Χρυσός & ασήμι %/χρόνο',pa.gd]].map(([id,l,v])=>`<div class="f"><label for="${id}">${t(l)}</label><input id="${id}" class="in" type="number" inputmode="decimal" step="0.5" value="${esc(v)}"></div>`).join('')}
    </div></details>
    <p class="mu" style="font-size:12px;margin:12px 0 0">${t('Υπολογίζεται σε αυτή τη συσκευή, χωρίς AI και χωρίς να στέλνεται τίποτα. Υποθέσεις, όχι προβλέψεις. Δεν αποτελεί επενδυτική συμβουλή.')}</p></section>`}
Object.assign(EN,{"χρόνος":"year","χρόνια":"years"});
document.addEventListener('change',e=>{const m={xinf:'inf',xcr:'cr',xst:'st',xgd:'gd'}[e.target.id];if(!m)return;const p=act();if(!p)return;p.pa={...PJD,...(p.pa||{}),[m]:+e.target.value||0};persist(p);e.target.blur();render()});

/* ---------- Bitcoin mode / Monero mode ---------- */
const BTCSVG='<svg class="xmr" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="#F7931A"/><path fill="#FFF" d="M23.189 14.02c.314-2.096-1.283-3.223-3.465-3.975l.708-2.84-1.728-.43-.69 2.765c-.454-.114-.92-.22-1.385-.326l.695-2.783L15.596 6l-.708 2.839c-.376-.086-.746-.17-1.104-.26l.002-.009-2.384-.595-.46 1.846s1.283.294 1.256.312c.7.175.826.638.805 1.006l-.806 3.235c.048.012.11.03.18.057l-.183-.045-1.13 4.532c-.086.212-.303.531-.793.41.018.025-1.256-.313-1.256-.313l-.858 1.978 2.25.561c.418.105.828.215 1.231.318l-.715 2.872 1.727.43.708-2.84c.472.127.93.245 1.378.357l-.706 2.828 1.728.43.715-2.866c2.948.558 5.164.333 6.097-2.333.752-2.146-.037-3.385-1.588-4.192 1.13-.26 1.98-1.003 2.207-2.538zm-3.95 5.538c-.533 2.147-4.148.986-5.32.695l.95-3.805c1.172.293 4.929.872 4.37 3.11zm.535-5.569c-.487 1.953-3.495.96-4.47.717l.86-3.45c.975.243 4.118.696 3.61 2.733z"/></svg>';
Object.assign(EN,{"Κώδικας στο GitHub":"Source on GitHub","Αναφορά bug":"Report a bug","Είμαι":"I am","Η εφαρμογή προσαρμόζεται σε σένα.":"The app adapts to you.","Όλα τα assets":"All assets","Δείξε την περιουσία σε":"Show my wealth in","Το μεγάλο νούμερο στην αρχική.":"The big number on Home.","Φτιαγμένο για Bitcoiners & Moneroans":"Built for Bitcoiners & Monerians","Φτιαγμένο για Bitcoiners":"Built for Bitcoiners","Τι είσαι;":"What are you?","Moscow time":"Moscow time","sats ανά $1":"sats per $1","Halving":"Halving","~ημέρες, εκτίμηση":"~days, estimate"});
const DEN=()=>S.denom||(S.xmr?'xmr':S.mode==='btc'?'sats':S.mode==='xmr'?'xmr':'fiat');
function defGU(){return S.mode==='btc'?'btc':S.mode==='xmr'?'xmr':'usd'}
function defGoal(){return S.mode==='btc'?'1':S.mode==='xmr'?'1000':'1000000'}
const HALVING=Date.UTC(2028,3,17);
bigBal=function(v){const d=DEN();
  if(d==='xmr'&&P.monero&&P.monero.price){const x=v/P.monero.price,s=S.privacy?'••••':x.toLocaleString(LOC(),{maximumFractionDigits:x<1000?4:2});return`${s}<small> XMR</small><span class="balsub">≈ ${usd(v)}</span>`}
  if(d==='sats'&&P.bitcoin&&P.bitcoin.price){const b=v/P.bitcoin.price;if(S.privacy)return`••••<small> sats</small>`;
    return b<1?`${Math.round(b*1e8).toLocaleString(LOC())}<small> sats</small><span class="balsub">≈ ${usd(v)}</span>`:`<small class="bsym">₿</small>${b.toLocaleString(LOC(),{maximumFractionDigits:4})}<span class="balsub">≈ ${usd(v)} · ${Math.round(b*1e8).toLocaleString(LOC())} sats</span>`}
  return usd(v)};
xchip=(function(orig){return function(){S.mode='xmr';orig();
  document.documentElement.dataset.mode=S.mode||'';
  const c=$('#xchip'),btc=P.bitcoin;
  if(c&&S.mode==='btc'&&btc&&btc.price){const mt=Math.round(1e8/btc.price),hd=Math.max(0,Math.ceil((HALVING-Date.now())/864e5));
    c.innerHTML=`${BTCSVG}<b>$${Math.round(btc.price).toLocaleString(LOC())}</b><span title="${t('Moscow time')}: ${t('sats ανά $1')}">🕰 ${mt.toLocaleString(LOC())}</span><span title="${t('Halving')} · ${t('~ημέρες, εκτίμηση')}">⛏ ${hd}d</span>`;c.hidden=false}
  const lbl=S.mode==='btc'?t('Φτιαγμένο για Bitcoiners'):S.mode==='xmr'?t('Φτιαγμένο για το Monero community'):t('Φτιαγμένο για Bitcoiners & Moneroans'),ic=S.mode==='btc'?BTCSVG:S.mode==='xmr'?XMRSVG:BTCSVG+XMRSVG;
  document.querySelectorAll('[data-xb]').forEach(e=>e.innerHTML=ic+lbl);
  document.querySelectorAll('button[data-mode]').forEach(b=>b.classList.toggle('on',b.dataset.mode===(S.mode||'')));
  document.querySelectorAll('[data-denom]').forEach(b=>b.classList.toggle('on',b.dataset.denom===DEN()));}})(xchip);
welcome=function(){const lbl=S.mode==='btc'?t('Φτιαγμένο για Bitcoiners'):S.mode==='xmr'?t('Φτιαγμένο για το Monero community'):t('Φτιαγμένο για Bitcoiners & Moneroans');
  return`<div class="card hb wel" style="grid-column:1/-1"><span class="xbadge" data-xb>${S.mode==='xmr'?XMRSVG:BTCSVG+(S.mode==='btc'?'':XMRSVG)}${lbl}</span>
  <h1 class="serif">${t('Καλώς ήρθες στο vault σου.')}</h1><p class="mu">${t('Κατέγραψε ό,τι έχεις, crypto, μετρητά, χρυσό, ακίνητα, και δες το σε χρόνια ελευθερίας.')}</p>
  <div class="wmode"><b>${t('Τι είσαι;')}</b><div class="segm"><button data-mode="btc" class="${S.mode==='btc'?'on':''}">${BTCSVG}Bitcoiner</button><button data-mode="xmr" class="${S.mode==='xmr'?'on':''}">${XMRSVG}Monerian</button><button data-mode="all" class="${S.mode==='all'?'on':''}">${t('Όλα τα assets')}</button></div></div>
  <ul class="prom"><li><b>${t('Μόνο tracker.')}</b> ${t('Εσύ γράφεις τα νούμερα. Χωρίς wallet, χωρίς κλειδιά, χωρίς seeds.')}</li><li><b>${t('Χωρίς λογαριασμό. Χωρίς KYC. Χωρίς servers.')}</b> ${t('Δεν υπάρχει τίποτα για εγγραφή.')}</li><li><b>${t('Κρυπτογραφημένο σε αυτή τη συσκευή.')}</b> ${t('Μόνο εσύ έχεις τη φράση πρόσβασης.')}</li></ul>
  <div class="chips"><button class="btn au" data-a="newp">${t('Φτιάξε το vault μου')}</button><button class="btn" data-a="demo">${t('Δοκίμασε με παράδειγμα')}</button></div></div>`};
document.addEventListener('click',e=>{const m=e.target.closest('button[data-mode]');if(m){S.mode=m.dataset.mode;S.denom='';S.xmr=false;persist();render();return}
  const d=e.target.closest('[data-denom]');if(d){S.denom=d.dataset.denom;S.xmr=false;persist();render()}});

/* ---------- Strictly built for Monero ---------- */
S.mode='xmr';
welcome=function(){return`<div class="card hb wel" style="grid-column:1/-1"><span class="xbadge" data-xb>${XMRSVG}${t('Φτιαγμένο για το Monero community')}</span>
  <h1 class="serif">${t('Καλώς ήρθες στο vault σου.')}</h1><p class="mu">${t('Κατέγραψε ό,τι έχεις, crypto, μετρητά, χρυσό, ακίνητα, και δες το σε χρόνια ελευθερίας.')}</p>
  <ul class="prom"><li><b>${t('Μόνο tracker.')}</b> ${t('Εσύ γράφεις τα νούμερα. Χωρίς wallet, χωρίς κλειδιά, χωρίς seeds.')}</li><li><b>${t('Χωρίς λογαριασμό. Χωρίς KYC. Χωρίς servers.')}</b> ${t('Δεν υπάρχει τίποτα για εγγραφή.')}</li><li><b>${t('Κρυπτογραφημένο σε αυτή τη συσκευή.')}</b> ${t('Μόνο εσύ έχεις τη φράση πρόσβασης.')}</li></ul>
  <div class="chips"><button class="btn au" data-a="newp">${t('Φτιάξε το vault μου')}</button><button class="btn" data-a="demo">${t('Δοκίμασε με παράδειγμα')}</button></div></div>`};

/* ---------- Dec 15: one clean layout for everyone ($ first, then €, ₿, XMR) ---------- */
Object.assign(EN,{"Σύνολο σε USD":"Total in USD","Σύνολο σε EUR":"Total in EUR","Σύνολο σε BTC":"Total in BTC","Σύνολο σε XMR":"Total in XMR","του επόμενου milestone":"of next milestone","εκεί":"there",
"Bitcoiner και υποστηρικτής του Monero. Δύο κοινότητες, ένας αγώνας: οικονομική ιδιωτικότητα.":"Bitcoiner and Monero supporter. Two communities, one fight: financial privacy.",
"Τρέχουσα αξία σήμερα (€)":"Current value today (€)","Προαιρετικό. Αν την ξέρεις, π.χ. από αγγελία για κάτι ίδιο, γράψ' την και ο υπολογισμός συνεχίζει από εκεί.":"Optional. If you know it, for example from a listing for something similar, enter it and the estimate continues from there.",
"Ενδεικτικά, όχι εκτίμηση αγοράς:":"Rough guide, not a market valuation:","Σπίτια +2 έως +4% τον χρόνο · Αυτοκίνητα −10 έως −15% · Μηχανές −8 έως −12% · Ρολόγια 0 έως +5%":"Homes +2 to +4% a year · Cars −10 to −15% · Motorbikes −8 to −12% · Watches 0 to +5%","Μισθός":"Salary"});
document.documentElement.dataset.theme='dark';
bigBal=function(v){return usd(v)};
defGU=function(){return'usd'};defGoal=function(){return'1000000'};
xchip=(function(orig){return function(){orig();const c=$('#xchip');if(c){c.hidden=true;c.innerHTML=''}}})(xchip);
assetModal=(function(orig){return function(id){orig(id);const kf=$('#kf');if(!kf||$('#acur'))return;
  kf.insertAdjacentHTML('beforeend',`<div class="f" data-k="home land vehicle other watch"><label for="acur">${t('Τρέχουσα αξία σήμερα (€)')}</label><input id="acur" class="in" type="number" inputmode="decimal" step="any" min="0"><small class="mu" style="font-size:12px">${t('Προαιρετικό. Αν την ξέρεις, π.χ. από αγγελία για κάτι ίδιο, γράψ\' την και ο υπολογισμός συνεχίζει από εκεί.')}</small></div>
  <p class="mu" data-k="home land vehicle other watch" style="font-size:12px;margin:4px 0 0">${t('Ενδεικτικά, όχι εκτίμηση αγοράς:')} ${t('Σπίτια +2 έως +4% τον χρόνο · Αυτοκίνητα −10 έως −15% · Μηχανές −8 έως −12% · Ρολόγια 0 έως +5%')}</p>`)}})(assetModal);
document.addEventListener('click',e=>{const b=e.target.closest('[data-a=saveasset]');if(!b)return;const c=+(($('#acur')||{}).value)||0;if(!(c>0))return;const kf=$('#kf');if(!kf)return;const k=kf.dataset.kind;
  if(k==='home'||k==='land'){const m2=+$('#am').value||0;if(m2>0)$('#ap').value=+(c/m2).toFixed(2)}
  else if(k==='vehicle'){$('#vp').value=c;$('#vd').value=today()}
  else if(k==='other'||k==='watch'){$('#oval').value=c}},true);
document.addEventListener('click',e=>{const b=e.target.closest('[data-a=demo]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();
  const ago=d=>{const x=new Date(Date.now()-d*864e5);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')},ex=t('παράδειγμα');
  const np={id:uid(),name:'My vault',goal:1000000,gcur:'usd',manual:{},created:Date.now(),exp:1500,
    tx:[{id:uid(),coin:'bitcoin',sym:'btc',name:'Bitcoin',type:'buy',qty:1.2,price:38000,ts:Date.now(),note:ex},{id:uid(),coin:'monero',sym:'xmr',name:'Monero',type:'buy',qty:100,price:180,ts:Date.now(),note:ex}],
    cash:[{id:uid(),label:'Bank',amt:1000,cur:'USD'}],inc:[{id:uid(),name:t('Μισθός'),amt:3000,cur:'EUR'}],
    assets:[{id:uid(),kind:'home',name:'Apartment',area:'City centre',m2:95,ppm:2791.42,gr:3,since:today(),debt:0},
      {id:uid(),kind:'metal',name:'Gold',mt:'gold',mu:'g',mw:250,mp:0,mb:22000,since:today(),debt:0}
      ]};
  S.portfolios.push(np);S.active=np.id;persist(np);render();watchPrices()},true);
function coinAv(sym,sz){const s=String(sym||'').toLowerCase(),w=sz||32;const svg=s==='btc'?BTCSVG:s==='xmr'?XMRSVG:'';return svg?`<i class="av avl" style="width:${w}px;height:${w}px;background:none">${svg}</i>`:''}

/* compact cash card: the add form opens on demand once there is cash */
Object.assign(EN,{"Πρόσθεσε μετρητά":"Add cash"});
new MutationObserver(()=>{const c=$('#cash');if(!c)return;const box=c.parentElement,fm=box&&box.querySelector('.cf');if(!fm)return;const has=!!c.querySelector('.cr'),open=fm.dataset.open==='1';
  const want=has&&!open?'none':'';if(fm.style.display!==want)fm.style.display=want;
  let bt=box.querySelector('.addcash');if(has&&!open&&!bt)c.insertAdjacentHTML('afterend',`<button class="lnk addcash" data-a="opencash" style="margin-top:10px">+ ${t('Πρόσθεσε μετρητά')}</button>`);else if((!has||open)&&bt)bt.remove()}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',e=>{const b=e.target.closest('[data-a=opencash]');if(!b)return;e.stopImmediatePropagation();const fm=b.parentElement.querySelector('.cf');if(fm){fm.dataset.open='1';fm.style.display=''}b.remove()},true);


/* ===================== Phase 1: data integrity ===================== */
Object.assign(EN,{"Απόρριψη αλλαγών;":"Discard changes?","Αναίρεση":"Undo","Αναιρέθηκε":"Undone",
"Η συναλλαγή διαγράφηκε":"Transaction deleted","Τα μετρητά διαγράφηκαν":"Cash deleted","Το εισόδημα διαγράφηκε":"Income deleted","Το πλάνο DCA διαγράφηκε":"DCA plan deleted","Το asset διαγράφηκε":"Asset deleted","Το portfolio διαγράφηκε":"Portfolio deleted",
"Επεξεργασία συναλλαγής":"Edit transaction","Επεξεργασία":"Edit","Επεξεργασία μετρητών":"Edit cash","Αποθήκευση":"Save","Όνομα":"Name","Ποσό":"Amount","Νόμισμα":"Currency",
"Στις {d} είχες μόνο {q} {s}.":"On {d} you only had {q} {s}.","Αυτή η αλλαγή θα έκανε το υπόλοιπο σε {n} αρνητικό στις {d}.":"This change would make your {n} balance negative on {d}.",
"Δεν διαγράφεται: θα έκανε το υπόλοιπο σε {n} αρνητικό στις {d}.":"Can't delete: it would make your {n} balance negative on {d}.",
"Λήψη αρχείου":"Download file","Από αρχείο":"From file","Το αρχείο δεν διαβάζεται.":"The file can't be read.","Το backup έχει προβλήματα:":"The backup has problems:",
"Προεπισκόπηση εισαγωγής":"Import preview","Δημιουργήθηκε":"Created","συναλλαγές":"transactions","assets":"assets","μετρητά":"cash","υπάρχει ήδη":"already exists",
"Τι να γίνει με τα portfolios που υπάρχουν ήδη;":"What should happen to portfolios that already exist?","Αντικατάσταση":"Replace","Κράτα και τα δύο":"Keep both",
"Επαναφορά και των ρυθμίσεων":"Restore settings too","Εισαγωγή":"Import","Άκυρο":"Cancel","Έγινε εισαγωγή":"Imported","Το backup κατέβηκε":"Backup downloaded",
"Κρυπτογραφημένο backup κατέβηκε":"Encrypted backup downloaded","Το backup είναι κρυπτογραφημένο: βάλε τον κωδικό του.":"This backup is encrypted: enter its password.","Λάθος κωδικός backup.":"Wrong backup password.",
"Μη έγκυρο JSON":"Invalid JSON","Το υπόλοιπο σε {n} γίνεται αρνητικό στις {d}.":"{n} balance goes negative on {d}.","αντίγραφο":"copy"});
const BVI={dirty:false};
const fmtD=ts=>new Date(ts).toLocaleDateString(S.lang==='el'?'el-GR':'en-GB');
const tpl=(s,o)=>s.replace(/\{(\w+)\}/g,(_,k)=>o[k]??'');

/* ---- 1. modals: never lose typed data by accident ---- */
(function(){const mdEl=document.getElementById('md'),ovEl=document.getElementById('ov');if(!mdEl||!ovEl)return;
  new MutationObserver(()=>{BVI.dirty=false}).observe(mdEl,{childList:true});
  const mark=e=>{if(e.isTrusted&&e.target.matches&&e.target.matches('input,select,textarea'))BVI.dirty=true};
  mdEl.addEventListener('input',mark,true);mdEl.addEventListener('change',mark,true);
  const ok=()=>!BVI.dirty||confirm(t('Απόρριψη αλλαγών;'));
  ovEl.addEventListener('click',e=>{if(e.target===ovEl&&BVI.dirty)e.stopImmediatePropagation()},true);
  document.addEventListener('keydown',e=>{if(e.key!=='Escape'||!ovEl.classList.contains('on')||!BVI.dirty)return;e.stopImmediatePropagation();if(ok()){BVI.dirty=false;close()}},true);
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a=x]');if(!b||!mdEl.contains(b))return;if(!ok()){e.stopImmediatePropagation();e.preventDefault()}else BVI.dirty=false},true);
})();

/* ---- 2. one undo for every delete ---- */
function bvSaveSnaps(){if(SEC.salt){encSave();return}try{localStorage.setItem(LS+'.snaps',JSON.stringify(snaps))}catch(e){}}
function bvSnap(){return{p:JSON.stringify(S.portfolios),a:S.active,s:JSON.stringify(snaps)}}
function bvRestore(x){S.portfolios=JSON.parse(x.p);S.active=x.a;snaps=JSON.parse(x.s);S.portfolios.forEach(p=>persist(p));persist();bvSaveSnaps();render();watchPrices()}
let undoT;
function undoToast(msg,snap){const e=document.getElementById('toast');if(!e)return;
  e.innerHTML=`<span>${esc(msg)}</span><button class="lnk" type="button" id="undoBtn" style="font-weight:800;color:var(--au)">${esc(t('Αναίρεση'))}</button>`;
  e.style.pointerEvents='auto';e.classList.add('on');clearTimeout(undoT);clearTimeout(toastT);
  e.querySelector('#undoBtn').addEventListener('click',()=>{clearTimeout(undoT);bvRestore(snap);toast(t('Αναιρέθηκε'))});
  undoT=setTimeout(()=>e.classList.remove('on'),6000)}
const DELS={deltx:'Η συναλλαγή διαγράφηκε',delcash:'Τα μετρητά διαγράφηκαν',delinc:'Το εισόδημα διαγράφηκε',deldca:'Το πλάνο DCA διαγράφηκε',delasset:'Το asset διαγράφηκε',delp:'Το portfolio διαγράφηκε'};

/* ---- 3. holdings can never go negative, at any point in history ---- */
const dayK=BVCore.dayK;
/* order by calendar day; within a day buys come before sells, so a buy and a sell on the same date always pass */
const txCheck=BVCore.txCheck;
const availAt=BVCore.availAt;
function badMsg(next,bad,ownId){if(bad.id===ownId)return tpl(t('Στις {d} είχες μόνο {q} {s}.'),{d:fmtD(bad.ts),q:qf(Math.max(0,availAt(next,bad.coin,bad.ts,bad.id))),s:String(bad.sym||'').toUpperCase()});
  return tpl(t('Αυτή η αλλαγή θα έκανε το υπόλοιπο σε {n} αρνητικό στις {d}.'),{n:bad.name||bad.sym||bad.coin,d:fmtD(bad.ts)})}

document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,p=act();
  /* deletes: validate, then snapshot for undo (no more "press again") */
  if(DELS[a]){
    if(a==='deltx'&&p){const rest=p.tx.filter(x=>x.id!==b.dataset.id),bad=txCheck(rest);if(bad){e.stopImmediatePropagation();toast(tpl(t('Δεν διαγράφεται: θα έκανε το υπόλοιπο σε {n} αρνητικό στις {d}.'),{n:bad.name||bad.sym||bad.coin,d:fmtD(bad.ts)}));return}}
    if(a==='delasset')b.dataset.ok=1;if(a==='delp')M.del=true;
    const snap=bvSnap();setTimeout(()=>{if(JSON.stringify(S.portfolios)!==snap.p)undoToast(t(DELS[a]),snap)},0);return}
  /* save transaction: new or edited, checked against the whole history */
  if(a==='savetx'){e.stopImmediatePropagation();if(!p)return;const qty=+$('#qty').value,pr=+$('#pr').value,err=$('#err');
    if(!M.coin)return err.textContent=t('Διάλεξε coin από τη λίστα.');if(!(qty>0))return err.textContent=t('Βάλε ποσότητα μεγαλύτερη από 0.');if(!(pr>=0)||$('#pr').value==='')return err.textContent=t('Βάλε τιμή ανά coin.');
    const dv=$('#dt').value,old=M.edit&&p.tx.find(x=>x.id===M.edit);
    const o={id:old?old.id:uid(),coin:M.coin.id,sym:M.coin.sym,name:M.coin.name,type:M.type,qty,price:pr,ts:dv?new Date(dv+'T12:00').getTime():(old?old.ts:Date.now()),note:$('#nt').value.trim()};
    if(old&&old.plan)o.plan=old.plan;
    const next=old?p.tx.map(x=>x.id===old.id?o:x):[...p.tx,o],bad=txCheck(next);if(bad)return err.textContent=badMsg(next,bad,o.id);
    p.tx=next;if(M.coin.id.startsWith('custom:')){p.manual=p.manual||{};if(p.manual[M.coin.id]==null)p.manual[M.coin.id]=pr}
    BVI.dirty=false;persist(p);close();render();watchPrices();return}
  if(a==='edittx'){e.stopImmediatePropagation();const x=p&&p.tx.find(y=>y.id===b.dataset.id);if(!x)return;
    addModal({coin:x.coin,sym:x.sym,name:x.name});M.edit=x.id;M.type=x.type;
    const h2=document.querySelector('#md h2');if(h2)h2.textContent=t('Επεξεργασία συναλλαγής');
    document.querySelectorAll('#md [data-a=ty]').forEach(y=>y.classList.toggle('on',y.dataset.t===x.type));
    const d=new Date(x.ts);$('#qty').value=x.qty;$('#pr').value=x.price;$('#dt').value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');$('#nt').value=x.note||'';BVI.dirty=false;return}
  if(a==='editcash'){e.stopImmediatePropagation();const c=p&&(p.cash||[]).find(y=>y.id===b.dataset.id);if(!c)return;M={cash:c.id};
    open(`<h2 class="serif">${t('Επεξεργασία μετρητών')}</h2>
      <div class="f"><label for="ecl">${t('Όνομα')}</label><input id="ecl" class="in" value="${esc(c.label||'')}"></div>
      <div class="row2"><div class="f"><label for="eca">${t('Ποσό')}</label><input id="eca" class="in" type="number" inputmode="decimal" step="any" min="0" value="${esc(String(c.amt))}"></div>
      <div class="f"><label for="ecc">${t('Νόμισμα')}</label><select id="ecc" class="in"><option${c.cur==='EUR'?' selected':''}>EUR</option><option${c.cur==='USD'?' selected':''}>USD</option></select></div></div>
      <p class="mu" id="err" style="font-size:14px;min-height:20px;margin:0 0 8px"></p>
      <div class="chips" style="justify-content:flex-end"><button class="btn" data-a="x">${t('Άκυρο')}</button><button class="btn au" data-a="savecash">${t('Αποθήκευση')}</button></div>`);return}
  if(a==='savecash'){e.stopImmediatePropagation();const c=p&&(p.cash||[]).find(y=>y.id===M.cash);if(!c)return close();const amt=+$('#eca').value;if(!(amt>0))return $('#err').textContent=t('Βάλε ποσό μεγαλύτερο από 0.');
    c.label=$('#ecl').value.trim()||'Cash';c.amt=amt;c.cur=$('#ecc').value;BVI.dirty=false;persist(p);snapshot();close();render();return}
},true);

/* edit buttons: transactions (coin view) and cash rows */
coinModal=(function(orig){return function(id){orig(id);document.querySelectorAll('#md [data-a=deltx]').forEach(b=>{if(b.previousElementSibling&&b.previousElementSibling.dataset.a==='edittx')return;
  b.insertAdjacentHTML('beforebegin',`<button class="ib" data-a="edittx" data-id="${esc(b.dataset.id)}" title="${esc(t('Επεξεργασία'))}" aria-label="${esc(t('Επεξεργασία'))}">✎</button>`)})}})(coinModal);
new MutationObserver(()=>{const c=document.getElementById('cash');if(!c)return;c.querySelectorAll('[data-a=delcash]').forEach(b=>{if(b.previousElementSibling&&b.previousElementSibling.dataset.a==='editcash')return;
  b.insertAdjacentHTML('beforebegin',`<button class="ib" data-a="editcash" data-id="${esc(b.dataset.id)}" title="${esc(t('Επεξεργασία'))}" aria-label="${esc(t('Επεξεργασία'))}">✎</button>`)})}).observe(document.body,{childList:true,subtree:true});

/* ---- 4. backups: a real file, everything included, checked before import ---- */
function bvBackupData(){return{app:'black-vault',v:2,created:Date.now(),portfolios:S.portfolios,snaps,prefs:prefs()}}
async function bvBackupText(pw){const data=bvBackupData();if(!pw)return JSON.stringify(data,null,1);const salt=crypto.getRandomValues(new Uint8Array(16)),key=await derive(pw,salt,KDF_IT);return JSON.stringify({v:'vault-backup-enc',it:KDF_IT,salt:b64(salt),...await encO(key,data)})}
function bvDate(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function bvValidate(j){const errs=[],ps=[];if(!j||typeof j!=='object'||!Array.isArray(j.portfolios))return{errs:[t('Μη έγκυρο JSON')],ps};
  const num=v=>typeof v==='number'&&isFinite(v);
  j.portfolios.forEach((p,pi)=>{const nm=(p&&p.name)||('#'+(pi+1));if(!p||typeof p!=='object'){errs.push(nm+': ?');return}
    if(!Array.isArray(p.tx))p.tx=[];
    p.tx.forEach((x,i)=>{if(!x||typeof x.coin!=='string'||!(num(+x.qty)&&+x.qty>0)||!(num(+x.price)&&+x.price>=0)||!num(+x.ts)||!['buy','sell'].includes(x.type))errs.push(`${nm}: tx ${i+1}`);else{x.qty=+x.qty;x.price=+x.price;x.ts=+x.ts;x.id=x.id||uid()}});
    (p.cash||[]).forEach((c,i)=>{if(!c||!(num(+c.amt)&&+c.amt>=0)||!['USD','EUR'].includes(c.cur))errs.push(`${nm}: cash ${i+1}`);else{c.amt=+c.amt;c.id=c.id||uid()}});
    (p.assets||[]).forEach(a=>{if(a&&!AK[a.kind])a.kind='other';if(a)a.id=a.id||uid()});
    if(!errs.length){const bad=txCheck(p.tx);if(bad)errs.push(nm+': '+tpl(t('Το υπόλοιπο σε {n} γίνεται αρνητικό στις {d}.'),{n:bad.name||bad.sym||bad.coin,d:fmtD(bad.ts)}))}
    p.id=p.id||uid();p.name=typeof p.name==='string'&&p.name.trim()?p.name:'Portfolio';ps.push(p)});
  return{errs,ps}}
async function bvParse(txt,msgEl){let j;try{j=JSON.parse(txt)}catch(e){msgEl.textContent=t('Μη έγκυρο JSON');return null}
  if(j&&j.v==='vault-backup-enc'){const pw=$('#bp').value;if(!pw){msgEl.textContent=t('Το backup είναι κρυπτογραφημένο: βάλε τον κωδικό του.');return null}
    try{j=await decO(await derive(pw,ub(j.salt),j.it),j)}catch(e){msgEl.textContent=t('Λάθος κωδικός backup.');return null}}
  const r=bvValidate(j);if(r.errs.length){msgEl.textContent=t('Το backup έχει προβλήματα:')+' '+r.errs.slice(0,5).join(' · ')+(r.errs.length>5?' …':'');return null}
  return{j,ps:r.ps}}
function bvPreview(res){const ex=new Set(S.portfolios.map(x=>x.id)),clash=res.ps.some(p=>ex.has(p.id));M={imp:res};
  open(`<h2 class="serif">${t('Προεπισκόπηση εισαγωγής')}</h2>
    ${res.j.created?`<p class="mu" style="margin:0 0 10px;font-size:14px">${t('Δημιουργήθηκε')} ${esc(fmtD(res.j.created))}</p>`:''}
    <div class="list" style="display:grid;gap:8px;margin-bottom:12px">${res.ps.map(p=>`<div class="cr" style="grid-template-columns:minmax(0,1fr) auto"><span><b>${esc(p.name)}</b>${ex.has(p.id)?` <span class="mu" style="font-size:12px">· ${t('υπάρχει ήδη')}</span>`:''}</span><span class="mu" style="font-size:13px">${p.tx.length} ${t('συναλλαγές')} · ${(p.assets||[]).length} ${t('assets')} · ${(p.cash||[]).length} ${t('μετρητά')}</span></div>`).join('')}</div>
    ${clash?`<p style="margin:0 0 6px;font-weight:600">${t('Τι να γίνει με τα portfolios που υπάρχουν ήδη;')}</p><div class="seg" style="margin-bottom:12px"><button class="on" data-a="impmode" data-m="replace">${t('Αντικατάσταση')}</button><button data-a="impmode" data-m="both">${t('Κράτα και τα δύο')}</button></div>`:''}
    ${res.j.prefs?`<label style="display:flex;gap:8px;align-items:center;margin-bottom:12px;font-size:14px"><input type="checkbox" id="impprefs"> ${t('Επαναφορά και των ρυθμίσεων')}</label>`:''}
    <div class="chips" style="justify-content:flex-end"><button class="btn" data-a="x">${t('Άκυρο')}</button><button class="btn au" data-a="doimp">${t('Εισαγωγή')}</button></div>`);M.mode='replace'}
function bvApply(res,mode,withPrefs){const sn=res.j.snaps||{};
  for(const np of res.ps){const i=S.portfolios.findIndex(x=>x.id===np.id);
    if(i>=0&&mode==='both'){const old=np.id;np.id=uid();np.name=np.name+' ('+t('αντίγραφο')+')';if(sn[old])snaps[np.id]=sn[old];S.portfolios.push(np)}
    else{if(i>=0)S.portfolios[i]=np;else S.portfolios.push(np);if(sn[np.id])snaps[np.id]=sn[np.id]}}
  if(withPrefs&&res.j.prefs){const pf=res.j.prefs;['privacy','lang','lockMin','xmr','mode','denom','base','offline'].forEach(k=>{if(pf[k]!==undefined)S[k]=pf[k]})}
  S.active=S.active&&S.portfolios.some(x=>x.id===S.active)?S.active:S.portfolios[0]?.id;
  S.portfolios.forEach(p=>persist(p));persist();bvSaveSnaps();render();watchPrices()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='exp'||a==='expfile'){e.stopImmediatePropagation();(async()=>{const pw=$('#bp').value,txt=await bvBackupText(pw),msg=$('#iomsg');
    try{localStorage.setItem('vault.lastBackup',String(Date.now()))}catch(_){}
    if(a==='expfile'){const url=URL.createObjectURL(new Blob([txt],{type:'application/json'})),l=document.createElement('a');l.href=url;l.download='black-vault-backup-'+bvDate()+(pw?'-encrypted':'')+'.json';document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);msg.textContent=pw?t('Κρυπτογραφημένο backup κατέβηκε'):t('Το backup κατέβηκε');return}
    $('#io').value=txt;try{await navigator.clipboard.writeText(txt);msg.textContent=pw?t('Κρυπτογραφημένο backup αντιγράφηκε'):t('Αντιγράφηκε')}catch(_){msg.textContent=t('Επίλεξε το κείμενο και αντέγραψέ το')}})();return}
  if(a==='imp'){e.stopImmediatePropagation();(async()=>{const r=await bvParse($('#io').value,$('#iomsg'));if(r)bvPreview(r)})();return}
  if(a==='impmode'){e.stopImmediatePropagation();M.mode=b.dataset.m;document.querySelectorAll('#md [data-a=impmode]').forEach(x=>x.classList.toggle('on',x===b));return}
  if(a==='doimp'){e.stopImmediatePropagation();if(!M.imp)return close();const r=M.imp,mode=M.mode||'replace',wp=!!($('#impprefs')&&$('#impprefs').checked);BVI.dirty=false;close();bvApply(r,mode,wp);toast(t('Έγινε εισαγωγή'));return}
},true);
document.addEventListener('change',e=>{if(e.target.id!=='impfile')return;const f=e.target.files&&e.target.files[0];if(!f)return;const msg=$('#iomsg');
  const rd=new FileReader();rd.onload=async()=>{e.target.value='';const r=await bvParse(String(rd.result||''),msg);if(r)bvPreview(r)};rd.onerror=()=>{msg.textContent=t('Το αρχείο δεν διαβάζεται.')};rd.readAsText(f)});
new MutationObserver(()=>{const io=document.getElementById('io');if(!io||document.getElementById('expfile'))return;const row=io.nextElementSibling;if(!row)return;
  row.insertAdjacentHTML('afterbegin',`<button class="btn au" id="expfile" data-a="expfile">⬇ ${esc(t('Λήψη αρχείου'))}</button><label class="btn" for="impfile" style="cursor:pointer">⬆ ${esc(t('Από αρχείο'))}<input type="file" id="impfile" accept="application/json,.json" hidden></label>`)}).observe(document.body,{childList:true,subtree:true});

/* ===================== Phase 2: passphrase strength ===================== */
Object.assign(EN,{"Πολύ αδύναμη":"Very weak","Αδύναμη":"Weak","Μέτρια":"Fair","Καλή":"Good","Δυνατή":"Strong",
"Πρόσθεσε λέξεις ή χαρακτήρες.":"Add more words or characters.",
"Πολύ συνηθισμένη φράση.":"This is a very common passphrase.",
"Καλύτερα 4+ τυχαίες λέξεις, π.χ. «ελιά φεγγάρι ποδήλατο 27».":"Best: 4+ random words, e.g. \"olive moon bicycle 27\".",
"Η φράση είναι πολύ αδύναμη. Διάλεξε πιο δυνατή.":"This passphrase is too weak. Pick a stronger one.",
"Στο local-only τίποτα δεν φεύγει από αυτόν τον browser. Αν σβήσεις τα δεδομένα του browser, χάνονται: κράτα backup.":"Nothing leaves this browser. Clearing browser data erases it, so keep a backup."});
const pwStrength=BVCore.pwStrength;
{
  const LBL=['Πολύ αδύναμη','Αδύναμη','Μέτρια','Καλή','Δυνατή'],COL=['#e5484d','#e5484d','#f5a524','#7cc26b','#2fbf71'];
  const meter=()=>{const i=$('#np1');if(!i||$('#pwm'))return;
    i.insertAdjacentHTML('afterend',`<div id="pwm" aria-live="polite" style="margin:-2px 0 8px"><div style="height:5px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden"><i id="pwmb" style="display:block;height:100%;width:0;transition:width .2s"></i></div><p id="pwmt" class="mu" style="font-size:12px;margin:4px 0 0">${t('Καλύτερα 4+ τυχαίες λέξεις, π.χ. «ελιά φεγγάρι ποδήλατο 27».')}</p></div>`)};
  const upd=()=>{const i=$('#np1'),b=$('#pwmb'),tx=$('#pwmt');if(!i||!b)return;const v=i.value;
    if(!v){b.style.width='0';tx.textContent=t('Καλύτερα 4+ τυχαίες λέξεις, π.χ. «ελιά φεγγάρι ποδήλατο 27».');return}
    const r=pwStrength(v);b.style.width=((r.score+1)*20)+'%';b.style.background=COL[r.score];
    tx.textContent=t(LBL[r.score])+(r.common?' · '+t('Πολύ συνηθισμένη φράση.'):r.score<3?' · '+t('Πρόσθεσε λέξεις ή χαρακτήρες.'):'')};
  new MutationObserver(()=>{if($('#np1')&&!$('#pwm')){meter();upd()}}).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('input',e=>{if(e.target&&e.target.id==='np1'){upd();const er=$('#ence');if(er&&er.className==='dn')er.textContent=''}});
  // refuse very weak/common passphrases before the original handler runs
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a=doenc]');if(!b)return;
    const i=$('#np1');if(!i||i.value.length<8)return;const r=pwStrength(i.value);
    if(r.score<1||r.common){e.stopImmediatePropagation();const er=$('#ence');if(er){er.className='dn';er.textContent=t('Η φράση είναι πολύ αδύναμη. Διάλεξε πιο δυνατή.')}}},true);
}

/* ===================== Phase 3: UX ===================== */
Object.assign(EN,{
"Κύριο νόμισμα":"Main currency","Σε ποιο νόμισμα δείχνονται τα σύνολα.":"The currency your totals are shown in.",
"Λείπει η ισοτιμία €":"€ rate missing","Δεν φορτώθηκε η ισοτιμία EUR/USD. Χρησιμοποιείται εκτίμηση 1,08 μέχρι να έρθουν τιμές.":"The EUR/USD rate has not loaded. An estimate of 1.08 is used until prices arrive.",
"τελευταίες τιμές":"last prices","Όριο CoinGecko, ξαναδοκιμάζει σε":"CoinGecko limit reached, retrying in","λεπτά":"min",
"Μετράει στο Freedom clock":"Counts toward the Freedom clock","Μπορείς να το πουλήσεις για να ζήσεις; Το σπίτι και το αυτοκίνητο συνήθως δεν μετράνε.":"Could you sell it to live on? Your home and car usually don't count.",
"Μετράνε για ελευθερία":"Counts toward freedom","από":"of","εκτός":"excluded",
"ΣΕΝΑΡΙΑ":"SCENARIOS","Πού θα είσαι σε 1, 5 και 10 χρόνια":"Where you'll be in 1, 5 and 10 years",
"Κακό":"Bad","Βασικό":"Base","Καλό":"Good","Απόδοση %/χρόνο":"Return %/year","Πληθωρισμός %":"Inflation %",
"Αφαίρεσε τον πληθωρισμό (σε σημερινά χρήματα)":"Subtract inflation (in today's money)",
"Όλη η περιουσία με μία απόδοση ανά σενάριο.":"Your whole portfolio at one yearly return per scenario.",
"Αποταμίευση (εισόδημα − έξοδα)":"Savings (income − expenses)","τον μήνα":"per month",
"Πρόσθεσε μηνιαία έξοδα στο Freedom clock για να δεις τα χρόνια ελευθερίας.":"Add monthly expenses to the Freedom clock to see years of freedom.",
"Πρόσθεσε εισοδήματα για να μπουν και οι αποταμιεύσεις.":"Add income to include your savings.",
"Τα έξοδα είναι μεγαλύτερα από το εισόδημα, οπότε η περιουσία τρώγεται κάθε μήνα.":"Expenses are higher than income, so your wealth is drawn down every month.",
"Υποθέσεις, όχι προβλέψεις. Υπολογίζεται σε αυτή τη συσκευή. Δεν αποτελεί επενδυτική συμβουλή.":"Assumptions, not predictions. Calculated on this device. Not investment advice.",
"Ποσό":"Amount","Μηνιαία έξοδα":"Monthly expenses","Ρυθμίζονται στο Freedom clock.":"Set in the Freedom clock above.",
"Συμπλήρωσε":"Fill in","Πρώτο σημείο σήμερα":"First point today","η καμπύλη μεγαλώνει κάθε μέρα.":"the line grows every day.",
"Κλείσιμο":"Close","Διαγραφή":"Delete","Επεξεργασία":"Edit"});

var OV=document.getElementById('ov'),MD=document.getElementById('md');
/* ---------- one formatter for every amount ---------- */
var BVNF={};
function nfmt(o){const k=LOC()+JSON.stringify(o);return BVNF[k]||(BVNF[k]=new Intl.NumberFormat(LOC(),o))}
function baseCur(){return S.base==='eur'?'eur':'usd'}
function fxRate(){return eur()||1.08}               // USD per 1 EUR
function csym(cur){return(cur||baseCur())==='eur'?'€':'$'}
/* v is already in `cur`. compact: 1.2M style. dec: fixed decimals. */
function fmtCur(v,cur,o){o=o||{};cur=cur||baseCur();v=+v||0;const a=Math.abs(v),c=cur.toUpperCase();
  if(o.compact&&a>=1000)return nfmt({style:'currency',currency:c,notation:'compact',maximumFractionDigits:a>=1e6?2:1}).format(v);
  if(o.dec!=null)return nfmt({style:'currency',currency:c,minimumFractionDigits:o.dec,maximumFractionDigits:o.dec}).format(v);
  if(o.compact)return nfmt({style:'currency',currency:c,maximumFractionDigits:0}).format(v);
  return a&&a<1?nfmt({style:'currency',currency:c,minimumFractionDigits:4,maximumFractionDigits:6}).format(v)
               :nfmt({style:'currency',currency:c,minimumFractionDigits:2,maximumFractionDigits:2}).format(v)}
/* vUsd in USD, shown in the main currency */
function money(vUsd,o){const cur=baseCur();return fmtCur(cur==='eur'?vUsd/fxRate():vUsd,cur,o)}
kfu=function(v,u,exact){if(S.privacy)return(u==='eur'?'€':u==='usd'?'$':'')+'•••'+(u==='btc'?' BTC':u==='xmr'?' XMR':'');
  if(u==='btc'||u==='xmr'){const d=exact?(v<1?4:v<100?3:2):(v<1?3:v<10?2:v<1000?1:0);return nfmt({maximumFractionDigits:d}).format(+v||0)+(u==='btc'?' BTC':' XMR')}
  return exact?fmtCur(v,u):fmtCur(v,u,{compact:true})};

/* ---------- CoinGecko back-off ---------- */
var BVB={d:0,rl:false,at:0,
  fail(e){this.rl=/429/.test(e&&e.message||'');this.d=this.rl?Math.min(600000,Math.max(120000,this.d*2||120000)):Math.min(300000,Math.max(60000,(this.d||40000)*1.5))},
  ok(){this.d=0;this.rl=false},
  next(base){const n=Math.max(base,this.d||0);this.at=Date.now()+n;return n}};

/* ---------- pure calculations ---------- */
const{countsFree,freeWealth,realRate,scenarioAt}=BVCore;
const SCD={bad:-2,base:3,good:10,inf:3,real:true};

/* ---------- Freedom page ---------- */
renderProj=function(p,H){const box=$('#wproj');if(!box)return;if(!p||H.tot<=0){box.innerHTML='';return}if(box.contains(document.activeElement))return;
  const sc={...SCD,...(p.sc||{})},F=freeWealth(H),ann=(+p.exp||0)*fxRate()*12,inc=incMonthly(p),mon=inc-ann/12,net=BVCore.netAnnual(ann,BVCore.passiveMonthly(p.inc,fxRate())),Y=[1,5,10],cols=[['bad','Κακό'],['base','Βασικό'],['good','Καλό']];
  const cell=(k,n)=>{const r=scenarioAt(H.tot,F,inc?mon:0,+sc[k],+sc.inf,!!sc.real,n);return`<b>${S.privacy?csym()+'••••':money(r.wealth,{compact:true})}</b>${ann?`<small>${fclock(net?r.free/net:Infinity,'fsm')}</small>`:''}`};
  box.innerHTML=`<section class="card sec wp"><span class="fk">${t('ΣΕΝΑΡΙΑ')}</span><h3 class="serif wpt">${t('Πού θα είσαι σε 1, 5 και 10 χρόνια')}</h3>
    <p class="mu" style="margin:0 0 14px;font-size:14px">${t('Όλη η περιουσία με μία απόδοση ανά σενάριο.')} ${inc?`${t('Αποταμίευση (εισόδημα − έξοδα)')}: <b>${S.privacy?'••••':money(mon)}</b> ${t('τον μήνα')}.`:''}</p>
    <div class="scin">${cols.map(([k,l])=>`<div class="f"><label for="sc_${k}">${t(l)} · ${t('Απόδοση %/χρόνο')}</label><input id="sc_${k}" class="in" type="number" inputmode="decimal" step="0.5" value="${esc(sc[k])}"></div>`).join('')}
      <div class="f"><label for="sc_inf">${t('Πληθωρισμός %')}</label><input id="sc_inf" class="in" type="number" inputmode="decimal" step="0.5" value="${esc(sc.inf)}" ${sc.real?'':'disabled'}></div></div>
    <label class="chk"><input type="checkbox" id="sc_real" ${sc.real?'checked':''}> ${t('Αφαίρεσε τον πληθωρισμό (σε σημερινά χρήματα)')}</label>
    <div class="scroll"><table class="wpt2"><thead><tr><th></th>${cols.map(([k,l])=>`<th class="${k==='bad'?'bear':k==='good'?'bull':'base'}">${t(l)}<small>${esc(sc[k])}%</small></th>`).join('')}</tr></thead><tbody>
    ${Y.map(n=>`<tr><td>${n} ${t(n===1?'χρόνος':'χρόνια')}</td>${cols.map(([k])=>`<td class="${k==='bad'?'bear':k==='good'?'bull':'base'}">${cell(k,n)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${ann?'':`<p class="mu" style="font-size:13px;margin:8px 0 0">${t('Πρόσθεσε μηνιαία έξοδα στο Freedom clock για να δεις τα χρόνια ελευθερίας.')}</p>`}
    ${inc?'':`<p class="mu" style="font-size:13px;margin:6px 0 0">${t('Πρόσθεσε εισοδήματα για να μπουν και οι αποταμιεύσεις.')}</p>`}
    ${inc&&mon<0?`<p class="warn">${t('Τα έξοδα είναι μεγαλύτερα από το εισόδημα, οπότε η περιουσία τρώγεται κάθε μήνα.')}</p>`:''}
    <p class="mu" style="font-size:12px;margin:12px 0 0">${t('Υποθέσεις, όχι προβλέψεις. Υπολογίζεται σε αυτή τη συσκευή. Δεν αποτελεί επενδυτική συμβουλή.')}</p></section>`};
document.addEventListener('change',e=>{const id=e.target.id;if(!/^sc_(bad|base|good|inf|real)$/.test(id))return;const p=act();if(!p)return;const k=id.slice(3);
  p.sc={...SCD,...(p.sc||{}),[k]:k==='real'?e.target.checked:(+e.target.value||0)};persist(p);e.target.blur();render()});

renderFreedom=function(p,H){
  const box=$('#freedom'),mini=$('#fmini');renderNudge(p);renderProj(p,H);if(!box)return;
  const ann=(+p.exp||0)*fxRate()*12,F=freeWealth(H);
  if(!ann){
    mini.innerHTML=`<button class="card fmini" data-go="freedom"><span class="fk">${t('FREEDOM CLOCK')}</span><b>${t('Ξεκίνα το Freedom clock')}</b><span class="mu">${t('Πες μας πόσα ξοδεύεις τον μήνα και θα σου πούμε πόσα χρόνια ελευθερίας έχεις ήδη.')}</span><span class="fgo" aria-hidden="true">→</span></button>`;
    if(box.contains(document.activeElement))return;
    box.innerHTML=`<section class="card fz"><span class="fk">${t('FREEDOM CLOCK')}</span><h3 class="serif fzt">${t('Ξεκίνα το Freedom clock')}</h3><p class="mu">${t('Πες μας πόσα ξοδεύεις τον μήνα και θα σου πούμε πόσα χρόνια ελευθερίας έχεις ήδη.')}</p>
      <div class="f" style="max-width:340px"><label for="fexp">${t('Μηνιαία έξοδα (€)')}</label><input id="fexp" class="in" type="number" inputmode="decimal" min="0" step="any" placeholder="1500"></div><p class="mu" style="font-size:12px;margin:0">${t('Μένει μόνο σε αυτή τη συσκευή.')}</p></section>`;return}
  const pas=BVCore.passiveMonthly(p.inc,fxRate()),net=BVCore.netAnnual(ann,pas),forever=net===0,yrsNow=BVCore.freedomNet(F,ann,pas),fi=net*25,fip=forever?100:Math.max(0,Math.min(100,F/fi*100)),days=forever?Infinity:Math.max(0,Math.floor(F/(net/365)));
  const sc={...SCD,...(p.sc||{})},incT=incMonthly(p),mon=incT-ann/12,fut=n=>forever?Infinity:(BVCore.scenarioAt(H.tot,F,incT?mon:0,+sc.base,+sc.inf,!!sc.real,n).free/net);
  const ex=(H.al||[]).filter(a=>!countsFree(a));
  mini.innerHTML=`<button class="card fmini" data-go="freedom"><span class="fk">${t('FREEDOM CLOCK')}</span>${fclock(yrsNow,'fbig')}<span class="mu">${t('Πόσο καιρό θα ζούσες από όσα έχεις, χωρίς να δουλέψεις ούτε μία μέρα.')}</span><span class="gbar"><i style="width:${fip.toFixed(1)}%"></i></span><span class="fgo" aria-hidden="true">→</span></button>`;
  if(box.contains(document.activeElement))return;
  box.innerHTML=`<section class="card fz">
    <div class="fzh"><span class="fk">${t('FREEDOM CLOCK')}</span><span class="mu" style="font-size:13px">${S.privacy?'••••':(isFinite(days)?nfmt({}).format(days):'∞')} ${t('ημέρες ελευθερίας')}</span></div>
    ${fclock(yrsNow,'fhuge')}
    <p class="fsub">${t('Πόσο καιρό θα ζούσες από όσα έχεις, χωρίς να δουλέψεις ούτε μία μέρα.')}</p>
    <div class="gbar" style="margin-top:18px"><i style="width:${fip.toFixed(1)}%"></i></div>
    ${forever?`<div class="grow"><span><b>${t('Για πάντα ελεύθερος')}</b> · ${t('Το παθητικό εισόδημα καλύπτει όλα τα έξοδά σου.')}</span></div>`:`<div class="grow"><span><b>${fip.toFixed(1)}%</b> · ${t('Για πάντα ελεύθερος στα')} ${usd(fi)}</span><span class="mu">${t('κανόνας 4%')}</span></div>`}
    ${pas>0?`<p class="mu ffree">${t('Παθητικό εισόδημα')}: <b>${S.privacy?'••••':usd(pas)}</b> ${t('τον μήνα')} · ${t('η περιουσία σου πρέπει να καλύψει')} <b>${S.privacy?'••••':usd(net/12)}</b> ${t('τον μήνα')}</p>`:''}
    <div class="fproj">${[[1,'Σε 1 χρόνο'],[2,'Σε 2 χρόνια'],[5,'Σε 5 χρόνια']].map(([n,l])=>`<div><small>${t(l)}</small>${fclock(fut(n),'fmid')}</div>`).join('')}</div>
    <p class="mu" style="font-size:12px;margin:6px 0 0">${t('Με το βασικό σενάριο')} (${esc(sc.base)}%${sc.real?', '+t('σε σημερινά χρήματα'):''})${incT?'':' · '+t('χωρίς αποταμιεύσεις: πρόσθεσε εισοδήματα')}.</p>
    <p class="mu ffree">${t('Μετράνε για ελευθερία')}: <b>${usd(F)}</b> ${t('από')} ${usd(H.tot)}${ex.length?` · ${t('εκτός')}: ${ex.map(a=>esc(a.name)).join(', ')}`:''}</p>
    <div class="fcost"><label for="fspend">${t('Πόσο κοστίζει σε ελευθερία;')}</label><div class="fcr"><input id="fspend" class="in" type="number" inputmode="decimal" min="0" step="any" placeholder="${t('Ποσό')} (${csym()})"><b id="fdays">–</b></div></div>
    <div class="f" style="max-width:260px;margin:16px 0 0"><label for="fexp">${t('Μηνιαία έξοδα (€)')}</label><input id="fexp" class="in" type="number" inputmode="decimal" min="0" step="any" value="${esc(p.exp??'')}"></div>
  </section>`};
document.addEventListener('input',e=>{if(e.target.id!=='fspend')return;e.stopImmediatePropagation();const p=act();if(!p)return;
  const ann=(+p.exp||0)*fxRate()*12,net=BVCore.netAnnual(ann,BVCore.passiveMonthly(p.inc,fxRate())),v=(+e.target.value||0)*(baseCur()==='eur'?fxRate():1);
  $('#fdays').textContent=ann&&!net?t('Καλύπτεται: το παθητικό εισόδημα πληρώνει τα έξοδά σου'):net&&v?'= '+nfmt({maximumFractionDigits:0}).format(v/(net/365))+' '+t('ημέρες'):'–'},true);

/* one expenses field: the income card only shows it */
{const _ri=renderInc;renderInc=function(p,H){_ri(p,H);const f=$('#iexp');
  if(f){const box=f.closest('.f');box.innerHTML=`<label>${t('Μηνιαία έξοδα')}</label><div class="in ro" title="${t('Ρυθμίζονται στο Freedom clock.')}">${S.privacy?'€••••':fmtCur(+p.exp||0,'eur',{dec:0})}</div>`}
  const pj=$('#proj'),sec=pj&&pj.closest('section');if(sec&&!sec.hidden){sec.hidden=true;const c=sec.parentElement;if(c)c.classList.add('one')}}}

/* ---------- asset: counts toward freedom ---------- */
{const _am=assetModal;assetModal=function(id){_am(id);const p=act();if(!p||!$('#kf'))return;const a=(p.assets||[]).find(x=>x.id===id),k=$('#kf').dataset.kind;
  const on=a?countsFree(a):countsFree({kind:k}),rows=MD.querySelectorAll('.chips'),last=rows[rows.length-1];
  const h=`<label class="chk frc"><input type="checkbox" id="afr" ${on?'checked':''}><span><b>${t('Μετράει στο Freedom clock')}</b><small>${t('Μπορείς να το πουλήσεις για να ζήσεις; Το σπίτι και το αυτοκίνητο συνήθως δεν μετράνε.')}</small></span></label>`;
  if(last)last.insertAdjacentHTML('beforebegin',h);else MD.insertAdjacentHTML('beforeend',h)}}
document.addEventListener('change',e=>{if(e.target.id==='afr')e.target.dataset.touched=1});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='akind'){const c=$('#afr');if(c&&!c.dataset.touched)c.checked=countsFree({kind:b.dataset.k})}
  if(a==='saveasset'){const c=$('#afr'),p=act();if(!c||!p)return;const want=c.checked,id=M.asset,before=new Set((p.assets||[]).map(x=>x.id));
    setTimeout(()=>{if(OV.classList.contains('on'))return;const x=(p.assets||[]).find(z=>id?z.id===id:!before.has(z.id));if(!x)return;x.fr=want;persist(p);render()},0)}
  if(a==='basecur'){e.stopImmediatePropagation();S.base=baseCur()==='eur'?'usd':'eur';persist();render()}},true);

/* ---------- clear, specific form errors ---------- */
const REQ={home:['am','ap'],land:['am','ap'],vehicle:['vp'],metal:['mw'],stock:['kq','kp'],bond:['yf'],watch:['oval'],other:['oval']};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a=saveasset]');if(!b)return;
  setTimeout(()=>{const er=$('#md #err');if(!er||!OV.classList.contains('on')||!er.textContent)return;const k=$('#kf')&&$('#kf').dataset.kind;
    const bad=(REQ[k]||[]).map(i=>$('#'+i)).filter(i=>i&&!(+i.value>0));if(!bad.length)return;
    bad.forEach(i=>i.setAttribute('aria-invalid','true'));er.setAttribute('role','alert');
    er.textContent=t('Συμπλήρωσε')+': '+bad.map(i=>{const l=MD.querySelector(`label[for="${i.id}"]`);return l?l.textContent.trim():i.id}).join(', ');bad[0].focus()},0)},true);
document.addEventListener('input',e=>{const md0=$('#md');if(!md0||!md0.contains(e.target))return;e.target.removeAttribute('aria-invalid');
  const er=md0.querySelector('#err');if(er&&er.textContent)er.textContent=''});

/* ---------- accessibility: dialog, focus trap, labels ---------- */
{let back=null;const FOC='a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  new MutationObserver(()=>{const on=OV.classList.contains('on');
    if(on&&!back){back=document.activeElement;const h=MD.querySelector('h2,h3');if(h){h.id=h.id||'mdt';MD.setAttribute('aria-labelledby',h.id)}document.querySelector('.main')?.setAttribute('aria-hidden','true')}
    if(!on&&back){document.querySelector('.main')?.removeAttribute('aria-hidden');try{back.focus&&document.contains(back)&&back.focus()}catch(e){}back=null}}).observe(OV,{attributes:true,attributeFilter:['class']});
  document.addEventListener('keydown',e=>{if(e.key!=='Tab'||!OV.classList.contains('on'))return;const f=[...MD.querySelectorAll(FOC)].filter(x=>x.offsetParent!==null);if(!f.length)return;
    const a=f[0],z=f[f.length-1];if(!MD.contains(document.activeElement)){e.preventDefault();a.focus()}else if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}});
  let q=0;const lab=()=>{q=0;document.querySelectorAll('button:not([aria-label])').forEach(b=>{const tx=b.textContent.trim();if(b.title&&(!tx||tx.length<=2))b.setAttribute('aria-label',b.title);else if(!tx){const k={deltx:'Διαγραφή',delcash:'Διαγραφή',delinc:'Διαγραφή',edittx:'Επεξεργασία',editcash:'Επεξεργασία',x:'Κλείσιμο'}[b.dataset.a];if(k)b.setAttribute('aria-label',t(k))}})};
  new MutationObserver(()=>{if(!q)q=requestAnimationFrame(lab)}).observe(document.body,{childList:true,subtree:true})}

/* ---------- after every render: currency row, FX warning, price time, history ---------- */
{const _r=render;render=function(){
  try{if(!SEC.locked&&act())snapshot()}catch(e){}
  _r.apply(this,arguments);
  try{const lr=$('#langBtn')&&$('#langBtn').closest('.setrow');
    if(lr&&!$('#baseBtn'))lr.insertAdjacentHTML('afterend',`<div class="setrow"><div><b id="baseT"></b><small id="baseS"></small></div><button class="btn" data-a="basecur" id="baseBtn"></button></div>`);
    if($('#baseBtn')){$('#baseT').textContent=t('Κύριο νόμισμα');$('#baseS').textContent=t('Σε ποιο νόμισμα δείχνονται τα σύνολα.');$('#baseBtn').textContent=baseCur()==='eur'?'EUR €':'USD $'}
    const lv=$('#live');let w=$('#fxw');if(lv&&!w){lv.insertAdjacentHTML('afterend','<span class="fxw" id="fxw" hidden></span>');w=$('#fxw')}
    if(w){const miss=!eur()&&S.portfolios.length>0;w.hidden=!miss;w.textContent=miss?'⚠ '+t('Λείπει η ισοτιμία €'):'';w.title=t('Δεν φορτώθηκε η ισοτιμία EUR/USD. Χρησιμοποιείται εκτίμηση 1,08 μέχρι να έρθουν τιμές.')}
    if(lv){lv.hidden=live==='on'||live==='load';const d0=lv.querySelector('.dot');if(d0)d0.remove();lv.classList.toggle('warnl',live==='err'||live==='off')}
    if(lv&&live!=='on'&&stamp){const d=new Date(stamp),sameDay=d.toDateString()===new Date().toDateString();
      const tm=d.toLocaleString(LOC(),sameDay?{hour:'2-digit',minute:'2-digit'}:{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
      const msg=BVB.rl?`${t('Όριο CoinGecko, ξαναδοκιμάζει σε')} ${Math.max(1,Math.ceil((BVB.at-Date.now())/60000))} ${t('λεπτά')}`:lv.textContent.trim();
      lv.innerHTML=`${esc(msg)} · ${t('τελευταίες τιμές')} ${esc(tm)}`}
  }catch(e){console.warn(e)}}}

/* ---------- Phase 5: privacy hardening ----------
   1. passphrase offered at first open (skip = clearly unencrypted)
   2. price requests hide your coins among a fixed public list
   3. "Live prices: off" = no request to anyone
   (KDF 600k + versioned blobs are text patches in split.py) */
const COVER=['bitcoin','ethereum','tether','ripple','binancecoin','solana','usd-coin','dogecoin','tron','cardano',
'staked-ether','wrapped-bitcoin','chainlink','avalanche-2','stellar','sui','bitcoin-cash','hedera-hashgraph','the-open-network','litecoin',
'shiba-inu','polkadot','monero','dai','uniswap','pepe','aave','near','internet-computer','ethereum-classic',
'aptos','mantle','cronos','vechain','render-token','algorand','cosmos','arbitrum','filecoin','optimism',
'okb','kaspa','fetch-ai','injective-protocol','stacks','the-graph','immutable-x','theta-token','bittensor','maker',
'lido-dao','quant-network','fantom','sei-network','gala','flow','the-sandbox','decentraland','axie-infinity','tezos',
'eos','iota','neo','kucoin-shares','zcash','dash','decred','pax-gold','tether-gold','kinesis-silver',
'curve-dao-token','compound-governance-token','pancakeswap-token','thorchain','jupiter-exchange-solana','bonk','floki','dogwifcoin','ondo-finance','ethena',
'worldcoin-wld','pyth-network','celestia','starknet','blockstack','helium','arweave','chiliz','basic-attention-token','zilliqa',
'qtum','ravencoin','iotex','kava','mina-protocol','conflux-token','first-digital-usd','true-usd','frax','ecash'];
const isOff=()=>!!S.offline;
Object.assign(EN,{"Κλείδωσε το vault σου":"Lock your vault","Διάλεξε μια φράση πρόσβασης. Κρυπτογραφεί τα δεδομένα σου σε αυτή τη συσκευή (AES-256). Δεν στέλνεται πουθενά και κανείς δεν μπορεί να την επαναφέρει, ούτε εμείς.":"Choose a passphrase. It encrypts your data on this device (AES-256). It is never sent anywhere and nobody can reset it, not even us.","Κρυπτογράφησε και συνέχισε":"Encrypt and continue","Παράλειψη: κράτα τα δεδομένα μου χωρίς κρυπτογράφηση σε αυτή τη συσκευή":"Skip: keep my data unencrypted on this device","Χωρίς κρυπτογράφηση, όποιος ανοίξει αυτόν τον browser μπορεί να δει τα δεδομένα σου. Μπορείς να το ενεργοποιήσεις αργότερα στις Ρυθμίσεις.":"Without encryption, anyone who opens this browser can see your data. You can turn it on later in Settings.",
"Live τιμές":"Live prices","Ανοιχτές":"On","Κλειστές":"Off","Ανοιχτές: το app ζητά δημόσιες τιμές από το CoinGecko, μαζί με μια σταθερή λίστα 100 δημοφιλών coins, ώστε να μη φαίνεται τι κατέχεις. Το CoinGecko βλέπει την IP σου.":"On: the app asks CoinGecko for public prices, together with a fixed list of 100 popular coins, so your request doesn't show what you hold. CoinGecko sees your IP.","Κλειστές: το app δεν συνδέεται πουθενά. Βάζεις τις τιμές με το χέρι.":"Off: the app connects to nothing. You enter prices yourself.","Live τιμές κλειστές":"Live prices off","Οι live τιμές είναι κλειστές. Βάλε την τιμή με το χέρι.":"Live prices are off. Enter the price yourself.","Οι live τιμές είναι κλειστές (Ρυθμίσεις).":"Live prices are off (Settings).","Τρέχουσα τιμή (με το χέρι)":"Current price (manual)","Αν ξεχάσεις τη φράση, τα δεδομένα δεν ανακτώνται.":"If you forget the passphrase, your data cannot be recovered.","Κάτι πήγε στραβά. Δοκίμασε ξανά.":"Something went wrong. Try again.","Αποθήκευση τιμής":"Save price"});

/* --- 1. passphrase at first open --- */
(function(){
  function passModal(){
    open(`<h2 class="serif" id="mdt">${t('Κλείδωσε το vault σου')}</h2>
      <p class="mu">${t('Διάλεξε μια φράση πρόσβασης. Κρυπτογραφεί τα δεδομένα σου σε αυτή τη συσκευή (AES-256). Δεν στέλνεται πουθενά και κανείς δεν μπορεί να την επαναφέρει, ούτε εμείς.')}</p>
      <div class="f"><input id="op1" class="in" type="password" autocomplete="new-password" placeholder="${t('Νέα φράση (τουλάχιστον 8 χαρακτήρες)')}"></div>
      <div id="opm" aria-live="polite" style="margin:-6px 0 12px"><div style="height:5px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden"><i id="opmb" style="display:block;height:100%;width:0;transition:width .2s"></i></div><p id="opmt" class="mu" style="font-size:12px;margin:4px 0 0">${t('Καλύτερα 4+ τυχαίες λέξεις, π.χ. «ελιά φεγγάρι ποδήλατο 27».')}</p></div>
      <div class="f"><input id="op2" class="in" type="password" autocomplete="new-password" placeholder="${t('Επανάληψη φράσης')}"></div>
      <p class="warn">${t('Αν ξεχάσεις τη φράση, τα δεδομένα δεν ανακτώνται.')}</p>
      <p class="dn" id="ope" role="alert"></p>
      <div class="chips" style="justify-content:flex-end"><button class="btn au" data-a="onbenc">${t('Κρυπτογράφησε και συνέχισε')}</button></div>
      <p style="margin:14px 0 0"><button class="lnk" data-a="onbskip">${t('Παράλειψη: κράτα τα δεδομένα μου χωρίς κρυπτογράφηση σε αυτή τη συσκευή')}</button></p>
      <p class="mu" style="font-size:12px;margin:4px 0 0">${t('Χωρίς κρυπτογράφηση, όποιος ανοίξει αυτόν τον browser μπορεί να δει τα δεδομένα σου. Μπορείς να το ενεργοποιήσεις αργότερα στις Ρυθμίσεις.')}</p>`);
  }
  const need=()=>!SEC.salt&&!SEC.locked&&!S.portfolios.length&&!localStorage.getItem('vault.onbskip');
  document.addEventListener('click',e=>{
    const b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='newp'&&need()){e.stopImmediatePropagation();e.preventDefault();passModal();return}
    if(a==='onbskip'){e.stopImmediatePropagation();try{localStorage.setItem('vault.onbskip','1')}catch(_){}close();pModal(false);return}
    if(a==='onbenc'){e.stopImmediatePropagation();const p1=$('#op1').value,p2=$('#op2').value,er=$('#ope');er.className='dn';
      if(p1.length<8)return er.textContent=t('Η φράση θέλει τουλάχιστον 8 χαρακτήρες.');
      const r=pwStrength(p1);if(r.score<1||r.common)return er.textContent=t('Η φράση είναι πολύ αδύναμη. Διάλεξε πιο δυνατή.');
      if(p1!==p2)return er.textContent=t('Οι φράσεις δεν ταιριάζουν.');
      er.className='mu';er.textContent=t('Κρυπτογράφηση…');b.disabled=true;
      const salt=crypto.getRandomValues(new Uint8Array(16));
      derive(p1,salt,KDF_IT).then(async key=>{SEC.salt=b64(salt);SEC.key=key;SEC.it=KDF_IT;SEC.locked=false;await encSaveNow();
        try{localStorage.removeItem(LS+'.snaps');localStorage.removeItem(LP)}catch(_){}persist();try{renderSec()}catch(_){}close();pModal(false);try{idle()}catch(_){}})
        .catch(()=>{b.disabled=false;er.className='dn';er.textContent=t('Κάτι πήγε στραβά. Δοκίμασε ξανά.')});return}
  },true);
  document.addEventListener('input',e=>{if(e.target.id!=='op1')return;const v=e.target.value,bar=$('#opmb'),tx=$('#opmt');if(!bar)return;const er=$('#ope');if(er)er.textContent='';
    if(!v){bar.style.width='0';tx.textContent=t('Καλύτερα 4+ τυχαίες λέξεις, π.χ. «ελιά φεγγάρι ποδήλατο 27».');return}
    const r=pwStrength(v),LBL=['Πολύ αδύναμη','Αδύναμη','Μέτρια','Καλή','Δυνατή'],COL=['#e5484d','#e5484d','#f5a524','#7cc26b','#2fbf71'];
    bar.style.width=((r.score+1)*20)+'%';bar.style.background=COL[r.score];tx.textContent=t(LBL[r.score])+(r.common?' · '+t('Πολύ συνηθισμένη φράση.'):r.score<3?' · '+t('Πρόσθεσε λέξεις ή χαρακτήρες.'):'')});
})();

/* --- 2+3. cover list and live-prices switch --- */
function bvPatchShim(){
  const _w=SHIM.watchTool;
  SHIM.watchTool=function(s,tool,a,cb,o){
    if(tool==='get-coin-markets'){
      if(isOff())return()=>{};
      a={...a,ids:[...new Set(COVER.concat(a.ids||[]))].sort()};
      let stop=false,tm=null;
      const run=async()=>{if(stop)return;
        if(document.hidden||isOff()){tm=setTimeout(run,15000);return}
        try{const j=await gj('/coins/markets?vs_currency=usd&sparkline=true&price_change_percentage=24h&per_page=250&page=1&ids='+encodeURIComponent(a.ids.join(',')));
          BVB.ok();BVB.ok();cb({type:'data',result:{payload:{coins:j.map(c=>({id:c.id,currentPrice:c.current_price,priceChangePercentage24h:c.price_change_percentage_24h,sparkline7d:(c.sparkline_in_7d&&c.sparkline_in_7d.price)||[],marketCapRank:c.market_cap_rank,name:c.name,symbol:c.symbol}))},cache:{storedAt:Date.now()}}})}
        catch(e){BVB.fail&&BVB.fail(e);cb({type:'error',error:e})}
        if(!stop)tm=setTimeout(run,BVB.next(120000))};
      run();return()=>{stop=true;clearTimeout(tm)}}
    return _w.call(this,s,tool,a,cb,o)};
  const _c=SHIM.callTool;
  SHIM.callTool=async function(s,tool,a){if(isOff())throw new Error('offline');return _c.call(this,s,tool,a)};
}
/* one request for all ids (the cover list makes chunks of 20 pointless and rate-limited) */
const _wp=watchPrices;
watchPrices=function(){if(isOff()){live='offm';watchKey='';try{unw.forEach(u=>{try{u&&u()}catch(e){}})}catch(e){}unw=[];render();return}return _wp()};
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a=livep]');if(!b)return;e.stopImmediatePropagation();
  S.offline=!S.offline;persist();watchKey='';if(S.offline)watchPrices();else{live='load';watchPrices()}render();renderSec&&renderSec()},true);
/* off: no stale prices pretend to be live; manual price per coin */
{const _r=render;render=function(){
  if(isOff()&&Object.keys(P).length){P={}}
  _r.apply(this,arguments);
  try{const lv=$('#live');if(lv&&isOff()){lv.hidden=false;lv.classList.remove('warnl');lv.textContent=t('Live τιμές κλειστές');const w=$('#fxw');if(w)w.hidden=true}
    const br=$('#baseBtn')&&$('#baseBtn').closest('.setrow');
    if(br&&!$('#liveBtn'))br.insertAdjacentHTML('afterend',`<div class="setrow"><div><b id="liveT"></b><small id="liveS"></small></div><button class="btn" data-a="livep" id="liveBtn" aria-pressed="false"></button></div>`);
    if($('#liveBtn')){const off=isOff();$('#liveT').textContent=t('Live τιμές');$('#liveS').textContent=off?t('Κλειστές: το app δεν συνδέεται πουθενά. Βάζεις τις τιμές με το χέρι.'):t('Ανοιχτές: το app ζητά δημόσιες τιμές από το CoinGecko, μαζί με μια σταθερή λίστα 100 δημοφιλών coins, ώστε να μη φαίνεται τι κατέχεις. Το CoinGecko βλέπει την IP σου.');
      $('#liveBtn').textContent=off?t('Κλειστές'):t('Ανοιχτές');$('#liveBtn').setAttribute('aria-pressed',String(!off))}
  }catch(e){console.warn(e)}}}
{const _cm=coinModal;coinModal=function(id){_cm.apply(this,arguments);if(!isOff())return;const p=act();if(!p)return;const cur=(p.manual||{})[id];
  const h=md.querySelector('h2');const box=document.createElement('div');box.className='f';box.style.margin='10px 0 14px';
  box.innerHTML=`<label for="mpx">${t('Τρέχουσα τιμή (με το χέρι)')} ($)</label><div class="chips"><input id="mpx" class="in" style="flex:1" type="number" inputmode="decimal" min="0" step="any" value="${cur!=null?esc(cur):''}"><button class="btn au" data-a="savempx" data-id="${esc(id)}">${t('Αποθήκευση τιμής')}</button></div>`;
  (h&&h.parentNode===md?h.closest('div')||h:h)?.insertAdjacentElement('afterend',box)}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a=savempx]');if(!b)return;e.stopImmediatePropagation();const p=act(),v=+$('#mpx').value;if(!p||!(v>0))return;
  p.manual=p.manual||{};p.manual[b.dataset.id]=v;persist(p);render();coinModal(b.dataset.id)},true);
/* off: search a built-in list instead of asking CoinGecko */
{const SYM={bitcoin:'btc',monero:'xmr',ethereum:'eth',tether:'usdt',ripple:'xrp',binancecoin:'bnb',solana:'sol','usd-coin':'usdc',dogecoin:'doge',tron:'trx',cardano:'ada',litecoin:'ltc','bitcoin-cash':'bch',zcash:'zec',dash:'dash',decred:'dcr','pax-gold':'paxg','tether-gold':'xaut','kinesis-silver':'kag',chainlink:'link',polkadot:'dot',stellar:'xlm',dai:'dai','avalanche-2':'avax','wrapped-bitcoin':'wbtc',ecash:'xec'};
const _s=search;search=async function(v){if(!isOff())return _s.apply(this,arguments);const r=$('#res');if(!r)return;if(!v){r.innerHTML='';return}
  const q=v.toLowerCase(),L=COVER.filter(id=>id.includes(q)||(SYM[id]||'')===q).slice(0,8).map(id=>({id,name:id.replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase()),symbol:SYM[id]||id.slice(0,4)}));M.found=L;M.coin=L.length?null:{id:'custom:'+q,sym:q,name:v.toUpperCase()};
  r.innerHTML=(L.length?L.map((c,i)=>`<button data-a="pick" data-i="${i}">${coinAv(c.symbol)||`<i class="av" style="background:${avc(c.symbol)}">${esc(String(c.symbol).slice(0,3).toUpperCase())}</i>`}${esc(c.name)} <span class="mu">${esc(c.symbol)}</span></button>`).join(''):'')+'<p class="mu" style="font-size:13px;margin:4px 0">'+t('Οι live τιμές είναι κλειστές (Ρυθμίσεις).')+'</p>'}}

/* ---------- Phase 6: beta UX ----------
   one "+" for everything, a clear first step, plain words,
   honest encryption status, iPhone storage warning */
Object.assign(EN,{"Μόνο tracker.":"Just a tracker.","Εσύ γράφεις τα νούμερα. Χωρίς wallet, χωρίς κλειδιά, χωρίς seeds.":"You type the numbers. No wallet, no keys, no seeds.",
"Κέρδος / ζημιά":"Profit / loss","Ποσό που έβαλες":"Money put in","Κέρδος":"Profit","Καλύτερο 24ω":"Best 24h","σε stablecoins":"in stablecoins",
"Το vault ΔΕΝ είναι κρυπτογραφημένο. Βάλε φράση και όλα θα κρυπτογραφούνται στη συσκευή σου (AES-256) πριν αποθηκευτούν. Κανείς δεν θα μπορεί να τα διαβάσει χωρίς τη φράση σου, ούτε εμείς.":"Your vault is NOT encrypted. Set a passphrase and everything is encrypted on your device (AES-256) before it is saved. Nobody can read it without your passphrase, not even us.",
"Τι θέλεις να προσθέσεις;":"What do you want to add?","Crypto":"Crypto","Μετρητά":"Cash","Ξεκίνα: πρόσθεσε ό,τι έχεις":"Start: add what you own","Ένα-ένα, με όποια σειρά θέλεις. Όλα μένουν σε αυτή τη συσκευή.":"One at a time, in any order. Everything stays on this device.",
"Στο iPhone, πρόσθεσε το Black Vault στην αρχική οθόνη.":"On iPhone, add Black Vault to your Home Screen.","Το Safari μπορεί να σβήσει τα δεδομένα ιστοσελίδων που δεν έχεις ανοίξει για 7 μέρες. Πάτα Κοινοποίηση → «Προσθήκη στην οθόνη Αφετηρίας» και κράτα backup.":"Safari can delete the data of websites you haven't opened for 7 days. Tap Share → \"Add to Home Screen\", and keep a backup.","Εντάξει":"Got it","Monerian":"Monerian","Παθητικό εισόδημα":"Passive income","η περιουσία σου πρέπει να καλύψει":"your wealth has to cover","Το παθητικό εισόδημα καλύπτει όλα τα έξοδά σου.":"Your passive income covers all your expenses.","Με το βασικό σενάριο":"Base scenario","σε σημερινά χρήματα":"in today's money","χωρίς αποταμιεύσεις: πρόσθεσε εισοδήματα":"no savings yet: add income","Καλύπτεται: το παθητικό εισόδημα πληρώνει τα έξοδά σου":"Covered: your passive income pays your expenses","Συνεχίζει αν σταματήσω να δουλεύω":"Keeps coming if I stop working","παθητικό":"passive","π.χ. ενοίκιο, μερίσματα, τόκοι, staking":"e.g. rent, dividends, interest, staking"});
const hasData=p=>!!(p&&((p.tx||[]).length||(p.cash||[]).length||(p.assets||[]).length));
const ADDOPTS=[['crypto','Crypto','M12 3v18M8 7h6a3 3 0 0 1 0 6H8h7a3 3 0 0 1 0 6H8'],['cash','Μετρητά','M3 7h18v10H3zM12 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0'],
  ['home'],['land'],['vehicle'],['metal'],['stock'],['bond'],['watch'],['other']];
function addGrid(){return `<div class="addgrid">${ADDOPTS.map(([k,l,ic])=>{const a=AK[k];return `<button class="btn" data-a="addpick" data-k="${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${a?a[1]:ic}"/></svg><span>${t(a?a[0]:l)}</span></button>`}).join('')}</div>`}
function addChooser(){open(`<h2 class="serif" id="mdt">${t('Τι θέλεις να προσθέσεις;')}</h2>${addGrid()}<div class="chips" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-a="x">${t('Άκυρο')}</button></div>`)}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='add'&&!b.closest('#md')&&!SEC.locked&&act()){e.stopImmediatePropagation();e.preventDefault();addChooser();return}
  if(a==='addpick'){e.stopImmediatePropagation();const k=b.dataset.k;
    if(k==='crypto'){close();addModal();return}
    if(k==='cash'){close();const g=document.querySelector('[data-go=assets]');g&&g.click();setTimeout(()=>{const c=$('#cl');if(c){c.scrollIntoView({block:'center'});c.focus()}},120);return}
    close();assetModal();const kb=md.querySelector(`[data-a=akind][data-k="${k}"]`);kb&&kb.click();setTimeout(()=>{const n=$('#an');n&&n.focus()},60);return}
  if(a==='iosx'){e.stopImmediatePropagation();try{localStorage.setItem('vault.iosx','1')}catch(_){}render();return}
},true);
const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isStandalone=()=>!!(navigator.standalone||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches));
let persistAsked=false;
{const _r6=render;render=function(){
  _r6.apply(this,arguments);
  try{const p=act(),home=document.querySelector('[data-view=home]');if(!home||SEC.locked)return;
    let st=$('#start1');
    if(p&&!hasData(p)){if(!st){$('#hero').insertAdjacentHTML('beforebegin',`<section class="card sec start1" id="start1"></section>`);st=$('#start1')}
      st.innerHTML=`<h3 class="serif" style="font-size:22px;margin:0 0 4px">${t('Ξεκίνα: πρόσθεσε ό,τι έχεις')}</h3><p class="mu" style="margin:0 0 14px">${t('Ένα-ένα, με όποια σειρά θέλεις. Όλα μένουν σε αυτή τη συσκευή.')}</p>${addGrid()}`}
    else if(st)st.remove();
    let ib=$('#iosb');
    if(isIOS&&!isStandalone()&&p&&!localStorage.getItem('vault.iosx')){if(!ib){$('#nudge').insertAdjacentHTML('beforebegin','<div id="iosb"></div>');ib=$('#iosb')}
      ib.innerHTML=`<div class="nudge"><span class="ni" aria-hidden="true">📱</span><div><b>${t('Στο iPhone, πρόσθεσε το Black Vault στην αρχική οθόνη.')}</b><span>${t('Το Safari μπορεί να σβήσει τα δεδομένα ιστοσελίδων που δεν έχεις ανοίξει για 7 μέρες. Πάτα Κοινοποίηση → «Προσθήκη στην οθόνη Αφετηρίας» και κράτα backup.')}</span></div><div class="nb"><button class="btn au" data-a="iosx">${t('Εντάξει')}</button></div></div>`}
    else if(ib)ib.remove();
    if(!persistAsked&&hasData(p)&&navigator.storage&&navigator.storage.persist){persistAsked=true;navigator.storage.persisted().then(x=>{if(!x)navigator.storage.persist().catch(()=>{})}).catch(()=>{})}
  }catch(e){console.warn(e)}}}

function render(){i18n();
  $('#lk').classList.toggle('on',!!SEC.locked);$('#lockBtn').hidden=!(SEC.salt&&!SEC.locked);
  document.documentElement.classList.toggle('priv',S.privacy);
  {const pb=$('#privBtn');pb.innerHTML=S.privacy?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a9.7 9.7 0 0 0 4.2-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';pb.setAttribute('aria-label',S.privacy?t('Εμφάνιση ποσών'):t('Απόκρυψη ποσών'));pb.classList.toggle('on',!!S.privacy)}
  const lv=$('#live');lv.innerHTML=live==='on'?`<i class="dot on"></i>Live · ${esc(new Date(stamp).toLocaleTimeString(LOC(),{hour:'2-digit',minute:'2-digit'}))}`:live==='off'?'<i class="dot"></i>'+t('Χωρίς live τιμές (σύνδεσε CoinGecko)'):live==='err'?'<i class="dot"></i>'+t('Σφάλμα τιμών, ξαναδοκιμάζει'):'<i class="dot"></i>'+t('Φόρτωση…');
  xchip();$('#tabs').innerHTML=S.portfolios.map(p=>`<button class="tab ${p.id===act()?.id?'on':''}" data-a="tab" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join('')+`<button class="tab" data-a="newp">${t('+ Νέο portfolio')}</button>`;
  const p=act();
  if(!p){$('#hero').innerHTML=`${welcome()}`;
    $('#stats').innerHTML='';$('#tbl').innerHTML='';$('#cash').innerHTML='';$('#ctot').textContent='';$('#cnt').textContent='';$('#sim').innerHTML='';$('#dca').innerHTML='';$('#bt').innerHTML='';$('#assets').innerHTML='';$('#atot').textContent='';$('#inc').innerHTML='';$('#proj').innerHTML='';$('#itot').textContent='';$('#freedom').innerHTML='';$('#fmini').innerHTML='';$('#wproj').innerHTML='';$('#nudge').innerHTML='';drawHist();return}
  const H=hold(p),g=+p.goal||0,gp=g?Math.min(100,H.tot/g*100):0;
  const segs=H.L.filter(h=>h.val>0).slice(0,7);const rest=H.L.slice(7).reduce((s,h)=>s+h.val,0);
  const parts=segs.map((h,i)=>({n:String(h.sym).toUpperCase(),v:h.val,c:COLS[i]}));if(rest>0)parts.push({n:t('Λοιπά'),v:rest,c:COLS[7]});if(H.cash>0)parts.push({n:'Cash',v:H.cash,c:'light-dark(#9a9a9a,#e8e8e8)'});
  [['home land','Ακίνητα','#c9b7a3'],['vehicle','Οχήματα','#7d8590'],['metal','Μέταλλα','#d4af37'],['stock bond','Μετοχές & ομόλογα','#5aa9ff'],['other watch','Assets','#a37fd1']].forEach(([k,n,c])=>{const v=H.al.filter(a=>k.split(' ').includes(a.kind)).reduce((s,a)=>s+Math.max(0,a.usd),0);if(v>0)parts.push({n:t(n),v,c})});
  let off=0;const C=2*Math.PI*52;
  const donut=`<svg viewBox="0 0 140 140" width="150" height="150"><circle cx="70" cy="70" r="52" fill="none" stroke="var(--pn2)" stroke-width="18"/>${H.tot>0?parts.map(s=>{const l=s.v/H.tot*C,o=`<circle cx="70" cy="70" r="52" fill="none" stroke="${s.c}" stroke-width="18" stroke-dasharray="${l} ${C-l}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`;off+=l;return o}).join(''):''}<text x="70" y="66" text-anchor="middle" font-size="11" fill="var(--mu)">assets</text><text x="70" y="86" text-anchor="middle" font-size="22" font-weight="600" fill="var(--ink)">${H.L.length}</text></svg>`;
  $('#hero').innerHTML=`<div class="card hb">
    <div class="pname"><h1 class="serif">${esc(p.name)}</h1><button class="lnk" data-a="editp">${t('Επεξεργασία')}</button></div>
    <div class="bal">${bigBal(H.tot)}</div>
    <div style="font-size:17px"><span class="${cl(H.d24)}">${sgn(H.d24)} · ${pct(H.bal-H.d24?H.d24/(H.bal-H.d24)*100:0)}</span> <span class="mu">${t('τελευταίες 24ω')}</span></div>
    ${H.cash>0||H.al.length?`<div class="mu" style="font-size:14px;margin-top:6px">Crypto ${usd(H.bal)} · Cash ${usd(H.cash)}${H.al.length?` · ${t('Assets')} ${usd(H.real)}`:''}</div>`:''}
    <div class="cv">${conv(H.tot)}</div>
    ${goalHtml(p,H)}
  </div>
  <div class="card alloc"><div>${donut}</div><div><h3>${t('Κατανομή')}</h3><ul class="leg">${parts.map(s=>`<li><i class="sw" style="background:${s.c}"></i>${esc(s.n)}<b>${H.tot?(s.v/H.tot*100).toFixed(1):0}%</b></li>`).join('')||'<li class="mu">'+t('Δεν υπάρχουν θέσεις ακόμα')+'</li>'}</ul></div></div>`;
  $('#stats').innerHTML=[
    [t('Κέρδος / ζημιά'),`<span class="${cl(H.pnl)}">${sgn(H.pnl)}</span>`,`<span class="${cl(H.pnl)}">${pct(H.inv?H.pnl/H.inv*100:0)}</span>`],
    [t('Ποσό που έβαλες'),usd(H.inv),'<span class="mu">'+t('σύνολο αγορών')+'</span>'],
    [t('Καλύτερο 24ω'),H.top?esc(String(H.top.sym).toUpperCase()):'–',H.top?`<span class="${cl(H.top.d24)}">${sgn(H.top.d24)}</span>`:''],
    ['Stablecoins',H.bal?(H.stab/H.bal*100).toFixed(1)+'%':'–','<span class="mu">'+usd(H.stab)+' '+t('σε stablecoins')+'</span>']
  ].map(([a,b,c])=>`<div class="card st"><small>${a}</small><b>${b}</b><div style="font-size:13px">${c}</div></div>`).join('');
  $('#cnt').textContent=H.L.length+' assets';
  $('#ctot').textContent=H.cl.length?t('Σύνολο')+' '+usd(H.cash)+(H.tot?' · '+(H.cash/H.tot*100).toFixed(1)+'% '+t('της αξίας'):''):'';
  $('#cash').innerHTML=H.cl.map(c=>`<div class="cr"><span style="overflow:hidden;text-overflow:ellipsis">${esc(c.label||'Cash')}</span><b>${S.privacy?'••••':(c.cur==='EUR'?'€':'$')+(+c.amt).toLocaleString(LOC(),{minimumFractionDigits:2,maximumFractionDigits:2})}</b><span class="mu">${c.cur==='EUR'?'≈ '+usd(c.usd):''}</span><button class="ib" data-a="delcash" data-id="${esc(c.id)}" title="${t('Διαγραφή')}">×</button></div>`).join('')||'<p class="mu" style="margin:0;font-size:14px">'+t('Πρόσθεσε μετρητά ή χρήματα στην τράπεζα. Μετράνε στη συνολική αξία και στον στόχο.')+'</p>';
  $('#tbl').innerHTML=H.L.length?`<table><thead><tr><th>#</th><th>${t('Όνομα')}</th><th>${t('Τιμή')}</th><th>${t('24ω')}</th><th>${t('7η')}</th><th>${t('7 ημέρες')}</th><th>${t('Θέση')}</th><th>${t('Μ.Τ. αγοράς')}</th><th>${t('Κέρδος')}</th><th></th></tr></thead><tbody>${H.L.map(h=>`<tr data-a="coin" data-id="${esc(h.coin)}">
    <td class="mu">${h.rank??'–'}</td>
    <td><div class="coin">${coinAv(h.sym)||`<i class="av" style="background:${avc(h.sym)}">${esc(String(h.sym).slice(0,3).toUpperCase())}</i>`}<span>${esc(h.name)}<small>${esc(h.sym)}</small></span></div></td>
    <td>${usd(h.px,1)}${h.live?'':'<div class="mu" style="font-size:11px">'+t('χειροκίνητη')+'</div>'}</td>
    <td class="${cl(h.ch)}">${h.live?pct(h.ch):'–'}</td><td class="${cl(h.d7)}">${pct(h.d7)}</td>
    <td>${spark(h.sp,h.d7>=0)}</td>
    <td><b style="font-weight:600">${usd(h.val)}</b><div class="mu" style="font-size:13px">${qf(h.q)} ${esc(String(h.sym).toUpperCase())}</div></td>
    <td>${usd(h.avg,1)}<div class="mu" style="font-size:12px">${h.q>0&&h.avg>h.px?'+'+((h.avg/h.px-1)*100).toFixed(1)+'% '+t('για break-even'):''}</div></td>
    <td class="${cl(h.pnl)}">${sgn(h.pnl)}<div style="font-size:13px">${pct(h.pp)}</div></td>
    <td><button class="ib" data-a="addc" data-id="${esc(h.coin)}" title="${t('Νέα συναλλαγή')}">+</button></td></tr>`).join('')}</tbody></table>`
    :`<div class="empty"><p class="mu">${t('Δεν έχεις θέσεις σε αυτό το portfolio.')}</p><button class="btn au" data-a="add">${t('+ Πρόσθεσε το πρώτο coin')}</button></div>`;
  renderSim(p,H);renderDca(p,H);renderAssets(p,H);renderInc(p,H);renderFreedom(p,H);drawHist();
}

function conv(b){
  const m=(x,d)=>S.privacy?'••••':x.toLocaleString(LOC(),{minimumFractionDigits:d,maximumFractionDigits:d});
  const e=P['euro-coin'],bt=P.bitcoin,xm=P.monero;
  return[[t('Σύνολο σε USD'),'$'+m(b,2)],[t('Σύνολο σε EUR'),e&&e.price?'€'+m(b/e.price,2):'–'],[t('Σύνολο σε BTC'),bt&&bt.price?'₿ '+m(b/bt.price,b/bt.price<1?6:4):'–'],[t('Σύνολο σε XMR'),xm&&xm.price?m(b/xm.price,2)+' XMR':'–']]
    .map(([l,v])=>`<div><small>${l}</small><b title="${esc(v)}">${esc(v)}</b></div>`).join('');
}
const FR={weekly:'Κάθε εβδομάδα',biweekly:'Κάθε 2 εβδομάδες',monthly:'Κάθε μήνα'};
const pd=s=>new Date(s+'T12:00');const ds=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const stp=(d,f)=>f==='monthly'?new Date(d.getFullYear(),d.getMonth()+1,d.getDate(),12):new Date(d.getTime()+(f==='biweekly'?14:7)*864e5);
function sched(pl){const td=pd(today());let d=pd(pl.start),n=0;while(d<=td&&n<2000){n++;d=stp(d,pl.freq)}return{due:n,next:d}}
const perMonth=pl=>pl.amt*(pl.freq==='weekly'?52/12:pl.freq==='biweekly'?26/12:1);
let B={coin:'bitcoin',amt:100,freq:'weekly',days:'365',res:null,busy:false};
function renderDca(p,H){
  const L=p.dca||[];const loc=S.lang==='el'?'el-GR':'en-GB';
  const mo=L.reduce((s,x)=>s+perMonth(x),0),done=p.tx.filter(x=>x.plan).reduce((s,x)=>s+x.qty*x.price,0),g=+p.goal||0;
  $('#dca').innerHTML=L.length?L.map(pl=>{const sc=sched(pl),ex=p.tx.filter(x=>x.plan===pl.id).length,pend=Math.max(0,sc.due-ex);
    return`<div class="pl"><div><b>${usd(pl.amt,1)} → ${esc(String(pl.sym).toUpperCase())}</b> <span class="mu">· ${t(FR[pl.freq])}</span>${pend?`<span class="tag">${pend} ${t('σε εκκρεμότητα')}</span>`:''}
      <div class="mu" style="font-size:13px">${t('Επόμενη αγορά')}: ${esc(sc.next.toLocaleDateString(loc))} · ${ex} ${t('ολοκληρωμένες')}</div></div>
      <div class="chips"><button class="btn" data-a="logdca" data-id="${esc(pl.id)}">${t('Καταχώρηση αγοράς')}</button><button class="ib" data-a="deldca" data-id="${esc(pl.id)}" title="${t('Σταμάτησε το πλάνο')}">×</button></div></div>`}).join('')+
    `<div class="kv"><div><small>${t('Μηνιαία δέσμευση')}</small><b>${usd(mo)}</b></div><div><small>${t('Επενδύθηκαν μέσω DCA')}</small><b>${usd(done)}</b></div></div>`+
    (g&&H.tot<g&&mo>0?`<p style="margin:12px 0 0;font-size:15px"><b style="color:var(--au)">~${Math.ceil((g-H.tot)/mo)}</b> ${t('μήνες ως τον στόχο με σταθερές τιμές')}</p>`:'')
    :`<p class="mu" style="margin:0;font-size:14px">${t('Δεν έχεις πλάνο DCA. Φτιάξε ένα για να επενδύεις σταθερά, π.χ. $100 σε XMR κάθε εβδομάδα.')}</p>`;
  const opts=new Map([['bitcoin','BTC'],['monero','XMR'],['ethereum','ETH']]);H.L.concat(L.map(x=>({coin:x.coin,sym:x.sym}))).forEach(h=>{if(!String(h.coin).startsWith('custom:'))opts.set(h.coin,String(h.sym).toUpperCase())});
  const R=B.res;
  $('#bt').innerHTML=`<div class="row2"><div class="f"><label for="bc">Coin</label><select id="bc" class="in">${[...opts].map(([id,sy])=>`<option value="${esc(id)}" ${id===B.coin?'selected':''}>${esc(sy)}</option>`).join('')}</select></div>
    <div class="f"><label for="ba">${t('Ποσό ανά αγορά ($)')}</label><input id="ba" class="in" type="number" inputmode="decimal" min="1" step="any" value="${esc(B.amt)}"></div></div>
    <div class="row2"><div class="f"><label for="bf">${t('Συχνότητα')}</label><select id="bf" class="in">${Object.keys(FR).map(k=>`<option value="${k}" ${k===B.freq?'selected':''}>${t(FR[k])}</option>`).join('')}</select></div>
    <div class="f"><label for="bd">${t('Περίοδος')}</label><select id="bd" class="in">${[['90','90 ημέρες'],['365','1 χρόνος'],['max','Όλο το ιστορικό']].map(([v,l])=>`<option value="${v}" ${v===B.days?'selected':''}>${t(l)}</option>`).join('')}</select></div></div>
    <button class="btn au" data-a="runbt" ${B.busy?'disabled':''}>${B.busy?t('Υπολογισμός…'):t('Τρέξε backtest')}</button>
    ${R&&R.err?`<p class="dn" style="font-size:14px">${t(R.err)}</p>`:''}
    ${R&&!R.err?`<div class="kv"><div><small>${t('Επένδυσες')}</small><b>${usd(R.inv,1)}</b></div><div><small>${t('Αξία σήμερα')}</small><b class="${cl(R.val-R.inv)}">${usd(R.val,1)}</b></div>
      <div><small>ROI</small><b class="${cl(R.val-R.inv)}">${pct((R.val/R.inv-1)*100)}</b></div><div><small>${t('Μέση τιμή')} · ${R.n} ${t('Αγορές')}</small><b>${usd(R.avg,1)}</b></div></div>
      <p class="mu" style="font-size:14px;margin:10px 0 0">${t('Αντί για όλα μαζί στην αρχή')}: ${usd(R.lump,1)} (${pct((R.lump/R.inv-1)*100)})</p>`:''}`;
}
async function runBt(){
  if(!mcp){B.res={err:'Το backtest χρειάζεται τον CoinGecko connector.'};render();return}
  B.busy=true;B.res=null;render();
  try{const res=await mcp.callTool('CoinGecko','get-coin-market-chart',{id:B.coin,days:B.days});let pl=res&&res.payload!==undefined?res.payload:res;if(typeof pl==='string')pl=JSON.parse(pl);
    const pr=(pl.prices||[]).map(Number),s0=+pl.startTs,e0=+pl.endTs,n=pr.length;if(n<2)throw 0;
    const at=ts=>pr[Math.max(0,Math.min(n-1,Math.round((ts-s0)/(e0-s0)*(n-1))))];
    let d=new Date(s0),inv=0,q=0,k=0;while(d.getTime()<=e0&&k<5000){const px=at(d.getTime());if(px>0){inv+=+B.amt;q+=B.amt/px;k++}d=stp(d,B.freq)}
    const now=P[B.coin]?P[B.coin].price:pr[n-1];B.res={inv,val:q*now,avg:inv/q,n:k,lump:inv/pr[0]*now}}
  catch(e){B.res={err:'Το backtest απέτυχε, δοκίμασε ξανά'}}
  B.busy=false;render();
}
function dcaModal(){
  if(!act()){pModal();return}M={coin:null};
  open(`<h2 class="serif">${t('Νέο πλάνο DCA')}</h2>
    <div class="f"><label for="q">Coin</label><input id="q" class="in" placeholder="${mcp?t('Αναζήτηση, π.χ. monero, btc'):t('Σύμβολο, π.χ. XMR')}" autocomplete="off"><div class="res" id="res"></div></div>
    <div class="row2"><div class="f"><label for="pa">${t('Ποσό ανά αγορά ($)')}</label><input id="pa" class="in" type="number" inputmode="decimal" min="0" step="any" value="100"></div>
    <div class="f"><label for="pf">${t('Συχνότητα')}</label><select id="pf" class="in">${Object.keys(FR).map(k=>`<option value="${k}">${t(FR[k])}</option>`).join('')}</select></div></div>
    <div class="f"><label for="ps">${t('Έναρξη')}</label><input id="ps" class="in" type="date" value="${today()}"></div>
    <p class="mu" id="err" style="font-size:14px;min-height:20px;margin:0 0 8px"></p>
    <div class="chips" style="justify-content:flex-end"><button class="btn" data-a="x">${t('Άκυρο')}</button><button class="btn au" data-a="savedca">${t('Αποθήκευση')}</button></div>`);
  const q=$('#q');let tm;q.addEventListener('input',()=>{clearTimeout(tm);M.coin=null;tm=setTimeout(()=>search(q.value.trim()),350)});
}
let secMsg='';
function renderSec(){
    $('#secp').innerHTML=`<div><h4>${t('Πού μένουν τα δεδομένα')}</h4><p class="ok" style="margin:0 0 6px">${t('Μόνο σε αυτή τη συσκευή')}</p><p>${t('Στο local-only τίποτα δεν φεύγει από αυτόν τον browser. Αν σβήσεις τα δεδομένα του browser, χάνονται: κράτα backup.')}</p><p class="ok" style="margin-top:8px">${esc(secMsg)}</p></div>
  <div><h4>${t('Κρυπτογράφηση vault')} ${SEC.salt?`<span class="ok">· ${t('Ενεργή')}</span>`:''}</h4><p class="${SEC.salt?'':'warn'}">${SEC.salt?t('Όλα κρυπτογραφούνται στη συσκευή σου (AES-256) πριν αποθηκευτούν. Κανείς δεν μπορεί να τα διαβάσει χωρίς τη φράση σου, ούτε εμείς.'):t('Το vault ΔΕΝ είναι κρυπτογραφημένο. Βάλε φράση και όλα θα κρυπτογραφούνται στη συσκευή σου (AES-256) πριν αποθηκευτούν. Κανείς δεν θα μπορεί να τα διαβάσει χωρίς τη φράση σου, ούτε εμείς.')}</p>
    ${SEC.salt?`<div class="f"><label for="lm">${t('Κλείδωμα μετά από αδράνεια')}</label><select id="lm" class="in">${[0,5,15,60].map(v=>`<option value="${v}" ${+(S.lockMin??10)===v||(v===15&&S.lockMin==null)?'selected':''}>${v?v+' '+t('λεπτά'):t('Ποτέ')}</option>`).join('')}</select></div>
      <div class="chips"><button class="btn au" data-a="lock">${t('Κλείδωσε τώρα')}</button><button class="btn" data-a="unenc">${t('Αφαίρεση κρυπτογράφησης')}</button></div>`
    :`<input id="np1" class="in" type="password" autocomplete="new-password" placeholder="${t('Νέα φράση (τουλάχιστον 8 χαρακτήρες)')}" style="margin-bottom:6px"><input id="np2" class="in" type="password" autocomplete="new-password" placeholder="${t('Επανάληψη φράσης')}" style="margin-bottom:8px">
      <p class="warn">${t('Αν ξεχάσεις τη φράση, τα δεδομένα δεν ανακτώνται με κανέναν τρόπο.')}</p><button class="btn au" data-a="doenc">${t('Κρυπτογράφησε το vault')}</button><p class="dn" id="ence" style="font-size:13px;margin-top:6px"></p>`}</div>
  <div><h4>${t('Αντίγραφο ασφαλείας')}</h4><p>${t('Με κωδικό, το backup κρυπτογραφείται και είναι άχρηστο σε όποιον δεν τον ξέρει.')}</p>
    <input id="bp" class="in" type="password" autocomplete="off" placeholder="${t('Κωδικός backup (προαιρετικό)')}" style="margin-bottom:6px">
    <textarea id="io" class="in" style="min-height:90px;padding:10px;font-size:12px"></textarea>
    <div class="chips" style="margin-top:8px"><button class="btn" data-a="exp">${t('Αντιγραφή')}</button><button class="btn" data-a="imp">${t('Εισαγωγή')}</button></div><p class="mu" id="iomsg" style="font-size:13px;margin-top:6px"></p>
    <p style="margin-top:8px">${t('Πλήκτρα: H απόκρυψη ποσών · L κλείδωμα')}</p></div>`;
}
function lock(){if(!SEC.salt||SEC.locked)return;encSaveNow();SEC.key=null;SEC.locked=true;S.portfolios=[];snaps={};P={};watchKey='';close();render();renderSec();setTimeout(()=>$('#lkp').focus(),50)}
async function unlock(pass){
  const b=SEC.blob;if(!b)return;$('#lke').textContent=t('Άνοιγμα…');
  try{const key=await derive(pass,ub(b.salt),b.it);const d=await decO(key,b);
    SEC.key=key;SEC.salt=b.salt;SEC.it=b.it||310000;SEC.locked=false;S.portfolios=d.portfolios||[];S.active=d.active||S.portfolios[0]?.id||null;snaps=d.snaps||{};
    $('#lkp').value='';$('#lke').textContent='';watchKey='';render();renderSec();watchPrices();idle();
    if(SEC.it<KDF_IT){const ns=crypto.getRandomValues(new Uint8Array(16));derive(pass,ns,KDF_IT).then(k2=>{SEC.key=k2;SEC.salt=b64(ns);SEC.it=KDF_IT;encSaveNow()}).catch(()=>{})}}
  catch(e){$('#lke').textContent=t('Λάθος φράση.')}
}
let idleT;function idle(){clearTimeout(idleT);const m=+(S.lockMin??10);if(SEC.salt&&SEC.key&&m>0)idleT=setTimeout(lock,m*60000)}
['pointerdown','keydown','scroll'].forEach(ev=>addEventListener(ev,()=>{if(SEC.key)idle()},{passive:true}));
$('#lkf').addEventListener('submit',e=>{e.preventDefault();unlock($('#lkp').value)});
const NICE=[1,1.5,2,2.5,3,4,5,6,7.5];
function autoMs(from,g){const c=[];for(let k=-3;k<9;k++)for(const m of NICE){const v=m*10**k;if(v>from*1.05&&v<g*.97)c.push(v)}
  let L=c;if(c.length>6){L=[];for(let i=1;i<=6;i++){const tg=from*(g/from)**(i/7);const v=c.reduce((a,b)=>Math.abs(Math.log(b/tg))<Math.abs(Math.log(a/tg))?b:a);if(!L.includes(v))L.push(v)}}
  return[...new Set(L.concat(g))].sort((a,b)=>a-b)}
const msOf=p=>(p.ms&&p.ms.length?p.ms:[]).concat(+p.goal&&!(p.ms||[]).includes(+p.goal)?[+p.goal]:[]).filter(x=>x>0).sort((a,b)=>a-b);
const kfmt=v=>S.privacy?'$•••':'$'+(v>=1e6?(v/1e6).toLocaleString(LOC(),{maximumFractionDigits:2})+'M':v>=1e3?(v/1e3).toLocaleString(LOC(),{maximumFractionDigits:1})+'k':v);
let toastT;function toast(m){const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),6000)}
function goalHtmlOld(p,H){
  const g=+p.goal||0;if(!g)return`<div class="goal"><button class="lnk" data-a="editp">${t('+ Βάλε στόχο (π.χ. $1.000.000)')}</button></div>`;
  if(!p.ms&&H.tot>0&&!SEC.locked){p.ms=autoMs(H.tot,g);persist(p)}
  const L=msOf(p),tot=H.tot;p.reached=p.reached||{};
  if(live==='on')for(const m of L)if(tot>=m&&!p.reached[m]){p.reached[m]=today();persist(p);toast(t('Milestone πιάστηκε')+': '+kfmt(m))}
  const nx=L.find(m=>m>tot),pv=[0,...L].filter(m=>m<=tot).pop()||0,svm=savings(p),mo=svm>0?svm:(p.dca||[]).reduce((s,x)=>s+perMonth(x),0);
  const lad=`<div class="lad">${L.map(m=>`<span class="${m<=tot?'done':m===nx?'nx':''}" title="${esc(p.reached[m]||'')}">${m<=tot?'✓ ':''}${kfmt(m)}</span>`).join('')}</div>`;
  if(!nx)return`<div class="goal"><div class="gbar"><i style="width:100%"></i></div><div class="grow"><b style="color:var(--au)">${t('Όλα τα milestones πιάστηκαν')}</b></div>${lad}</div>`;
  const pr=Math.max(0,Math.min(100,(tot-pv)/(nx-pv)*100));
  return`<div class="goal"><div class="grow" style="margin:0 0 8px"><span>${t('Επόμενο milestone')} <b style="color:var(--au)">${kfmt(nx)}</b></span><span class="mu">${t('Τελικός στόχος')} ${kfmt(g)} · ${(Math.min(100,tot/g*100)).toFixed(1)}%</span></div>
    <div class="gbar"><i style="width:${pr.toFixed(2)}%"></i></div>
    <div class="grow"><span><b style="color:var(--au)">${pr.toFixed(1)}%</b></span><span class="mu">${t('λείπουν')} ${usd(nx-tot)} ${tot?` · ${t('χρειάζεται')} ×${(nx/tot).toFixed(2)}`:''}${mo>0?` · ~${Math.ceil((nx-tot)/mo)} ${svm>0?t('μήνες με τις αποταμιεύσεις σου'):t('μήνες με το DCA σου')}`:''}</span></div>${lad}</div>`;
}
const AK={home:['Σπίτι','M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z'],land:['Οικόπεδο','M3 20h18M5 20l4-9 4 5 3-4 3 8'],vehicle:['Όχημα','M5 16l2-6h10l2 6M4 16h16v3H4zM7 19v1M17 19v1'],metal:['Μέταλλα','M3 19h8l-1.5-5h-5zM13 19h8l-1.5-5h-5zM8 13h8l-1.5-5h-5z'],stock:['Μετοχές & ETF','M3 20h18M5 16l4-5 4 3 6-8M15 6h4v4'],bond:['Ομόλογα','M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5'],watch:['Ρολόγια','M9 3h6l1 4H8zM9 21h6l1-4H8zM12 9v3l2 1M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0z'],other:['Άλλο','M12 3l3 6 6 .8-4.5 4.2 1.1 6L12 17l-5.6 3 1.1-6L3 9.8 9 9z']};
const ico=k=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${AK[k][1]}"/></svg>`;
function renderAssets(p,H){
  $('#atot').textContent=H.al.length?t('Σύνολο')+' '+eurf(H.al.reduce((s,a)=>s+a.eq,0))+(baseCur()==='eur'?'':' · '+usd(H.real)):'';
  $('#assets').innerHTML=H.al.length?H.al.map(a=>`<div class="ar" data-a="asset" data-id="${esc(a.id)}"><span class="ai">${ico(a.kind)}</span>
    <span><span style="font-weight:600">${esc(a.name)}</span><small>${t(AK[a.kind][0])}${a.area?' · '+esc(a.area):''}${a.m2?' · '+esc(a.m2)+' m²':''}${a.kind==='metal'?' · '+esc(a.mw)+' '+esc(a.mu==='oz'?'oz':'g')+' '+t(a.mt==='silver'?'ασήμι':'χρυσός'):''}${a.kind==='stock'?' · '+esc(a.sq)+' '+t('τεμ.'):''}${a.kind==='bond'?' · '+esc(a.bc||0)+'% · '+t('λήξη')+' '+esc(a.bm||'–'):''}${+a.debt?' · '+t('χρέος')+' '+eurf(+a.debt):''}</small></span>
    <span class="mu2" style="text-align:right"><span class="${cl(a.ch)}">${pct(a.ch)}</span><small>${a.kind==='vehicle'?t('από την αγορά'):t('από την καταχώρηση')}</small></span>
    <span style="text-align:right"><b>${eurf(a.eq)}</b><small>${baseCur()==='eur'?'':'≈ '+usd(a.usd)}${(S.denom==='sats')&&P.bitcoin&&P.bitcoin.price&&!S.privacy?' = ₿'+(a.usd/P.bitcoin.price).toLocaleString(LOC(),{maximumFractionDigits:a.usd/P.bitcoin.price<1?4:2}):''} · ${t('εκτίμηση')}</small></span></div>`).join('')
    :`<p class="mu" style="margin:0;font-size:14px">${t('Πρόσθεσε σπίτια, οικόπεδα, αυτοκίνητα, μηχανές ή άλλα assets. Μετράνε στη συνολική περιουσία και στους στόχους.')}</p>`;
}
function assetModal(id){
  const p=act();if(!p){pModal();return}const a=(p.assets||[]).find(x=>x.id===id)||{kind:'home',gr:3,dep:12,since:today(),mt:'gold',mu:'g',mp:3};M={asset:id||null};const sel=(k,idn,lab,val,opts)=>`<div class="f" data-k="${k}"><label for="${idn}">${t(lab)}</label><select id="${idn}" class="in">${opts.map(([v,l])=>`<option value="${v}" ${val===v?'selected':''}>${t(l)}</option>`).join('')}</select></div>`;
  const fld=(k,idn,lab,val,typ='number',ph='')=>`<div class="f" data-k="${k}"><label for="${idn}">${t(lab)}</label><input id="${idn}" class="in" type="${typ}" ${typ==='number'?'inputmode="decimal" step="any"':''} value="${esc(val??'')}" placeholder="${esc(ph)}"></div>`;
  open(`<h2 class="serif">${id?t('Επεξεργασία asset'):t('Νέο asset')}</h2>
    <div class="seg seg4">${Object.keys(AK).map(k=>`<button class="${a.kind===k?'on':''}" data-a="akind" data-k="${k}">${t(AK[k][0])}</button>`).join('')}</div>
    <div class="kf" id="kf" data-kind="${esc(a.kind)}">
      <div class="f" style="display:grid"><label for="an">${t('Όνομα')}</label><input id="an" class="in" value="${esc(a.name||'')}" placeholder="${t('π.χ. Διαμέρισμα στο κέντρο')}"></div>
      <div class="row2">${fld('home land','aa','Περιοχή',a.area,'text',t('π.χ. Κέντρο πόλης'))}${fld('home land','am','m²',a.m2)}</div>
      <div class="row2">${fld('home land','ap','Τιμή €/m² περιοχής',a.ppm)}${fld('home land other watch','ag','Ετήσια μεταβολή τιμής %',a.gr)}</div>
      <div class="row2">${fld('vehicle','vp','Τιμή αγοράς (€)',a.price)}${fld('vehicle','vd','Ημερομηνία αγοράς',a.kind==='vehicle'?a.since:today(),'date')}</div>
      <div class="row2">${fld('vehicle','vr','Απαξίωση % τον χρόνο',a.dep)}${fld('other watch','oval','Αξία (€)',a.val)}</div><div class="row2">${sel('metal','mt','Μέταλλο',a.mt||'gold',[['gold','Χρυσός'],['silver','Ασήμι']])}${sel('metal','mu','Μονάδα',a.mu||'g',[['g','Γραμμάρια'],['oz','Ουγγιές (troy)']])}</div><div class="row2">${fld('metal','mw','Ποσότητα',a.mw)}${fld('metal','mq','Premium πάνω από spot %',a.mp)}</div>${fld('metal','mb','Κόστος αγοράς συνολικά (€)',a.mb)}<div class="row2">${fld('stock','kq','Τεμάχια',a.sq)}${fld('stock','kp','Τιμή ανά τεμάχιο σήμερα (€)',a.sp)}</div>${fld('stock','kb','Μέση τιμή αγοράς (€)',a.sb)}<div class="row2">${fld('bond','yf','Ονομαστική αξία (€)',a.bf)}${fld('bond','yc','Κουπόνι % τον χρόνο',a.bc)}</div>${fld('bond','ym','Ημερομηνία λήξης',a.bm,'date')}
      ${fld('home land vehicle other','ad','Χρέος / δάνειο (€)',a.debt)}<p class="mu" data-k="metal" style="font-size:13px;margin:0 0 10px">${t('Live τιμή από tokenized χρυσό/ασήμι (PAXG/KAG). Ακολουθεί πολύ κοντά το spot, δεν είναι ακριβής τιμή διαπραγμάτευσης. Το premium είναι η διαφορά λίρας/ράβδου από το spot.')}</p><p class="mu" data-k="stock" style="font-size:13px;margin:0 0 10px">${t('Βάλε την τιμή με το χέρι. Χωρίς λογαριασμό σε broker και χωρίς σύνδεση με τρίτους.')}</p><p class="mu" data-k="watch" style="font-size:13px;margin:0 0 10px">${t('Βάλε την αξία σήμερα και πόσο ανεβαίνει ή πέφτει τον χρόνο το μοντέλο. Είναι εκτίμηση.')}</p>
      <p class="mu" data-k="home land" style="font-size:13px;margin:0 0 10px">${t('Βάλε το €/m² από δείκτη τιμών της περιοχής (π.χ. Spitogatos). Η αξία κινείται καθημερινά με βάση την ετήσια μεταβολή: είναι εκτίμηση, όχι τιμή πώλησης.')}</p>
    </div>
    <p class="dn" id="err" style="font-size:14px;min-height:20px;margin:0 0 8px"></p>
    <div class="chips" style="justify-content:flex-end">${id?`<button class="btn dn" data-a="delasset" style="margin-right:auto">${t('Διαγραφή')}</button>`:''}<button class="btn" data-a="x">${t('Άκυρο')}</button><button class="btn au" data-a="saveasset">${t('Αποθήκευση')}</button></div>`);
}
function fvm(m,r,n){return BVCore.fvm(m,r,n)}
function incMonthly(p){return BVCore.incMonthly(p.inc,eur()||1.08)}
function savings(p){return incMonthly(p)*((p.pj?.save??30)/100)}
function renderInc(p,H){
  const box=$('#inc');if(box.contains(document.activeElement)||$('#proj').contains(document.activeElement))return;
  const e=eur()||1.08,inc=incMonthly(p),ex=(+p.exp||0)*e,pj=p.pj||{save:30,ret:7,cret:25},sv=inc*pj.save/100;
  $('#itot').textContent=inc?usd(inc)+' '+t('το μήνα'):'';
  box.innerHTML=((p.inc||[]).map(x=>`<div class="cr"><span style="overflow:hidden;text-overflow:ellipsis">${esc(x.name)}${x.pas?` <small class="pasb">${t('παθητικό')}</small>`:''}</span><b>${S.privacy?'••••':(x.cur==='EUR'?'€':'$')+(+x.amt).toLocaleString(LOC())}</b><span class="mu">${t('το μήνα')}</span><button class="ib" data-a="delinc" data-id="${esc(x.id)}" title="${t('Διαγραφή')}">×</button></div>`).join('')||`<p class="mu" style="margin:0;font-size:14px">${t('Πρόσθεσε τις πηγές εισοδήματός σου με μέσο όρο ανά μήνα.')}</p>`)+
    `<form class="cf" id="iform"><input id="iname" class="in" placeholder="${t('π.χ. Μισθός, freelance, ενοίκιο')}"><input id="iamt" class="in" type="number" inputmode="decimal" min="0" step="any" placeholder="${t('Μηνιαίο ποσό')}"><select id="icur" class="in"><option>EUR</option><option>USD</option></select><button class="btn au" type="submit">${t('+ Εισόδημα')}</button></form><label class="chk" style="margin:8px 0 0"><input type="checkbox" id="ipas"> ${t('Συνεχίζει αν σταματήσω να δουλεύω')} <span class="mu">(${t('π.χ. ενοίκιο, μερίσματα, τόκοι, staking')})</span></label>
    <div class="row2" style="margin-top:12px"><div class="f"><label for="iexp">${t('Μηνιαία έξοδα (€)')}</label><input id="iexp" class="in" type="number" inputmode="decimal" min="0" step="any" value="${esc(p.exp??'')}"></div>
    <div class="f"><label>${t('Ελεύθερα κάθε μήνα')}</label><div class="in" style="display:flex;align-items:center;font-weight:600">${usd(inc-ex)}</div></div></div>`;
  $('#iform').addEventListener('submit',ev=>{ev.preventDefault();const amt=+$('#iamt').value;if(!(amt>0))return $('#iamt').focus();p.inc=p.inc||[];p.inc.push({id:uid(),name:$('#iname').value.trim()||t('Εισοδήματα'),amt,cur:$('#icur').value,pas:!!($('#ipas')&&$('#ipas').checked)});try{document.activeElement.blur()}catch(_){}persist(p);render()});
  if(!inc){$('#proj').innerHTML=`<p class="mu" style="margin:0;font-size:14px">${t('Πρόσθεσε εισοδήματα για να δεις την πρόβλεψη.')}</p>`;return}
  const Y=[1,2,5,10],row=(lab,f)=>`<tr><td style="text-align:left">${lab}</td>${Y.map(y=>`<td>${usd(H.tot+f(y*12))}</td>`).join('')}</tr>`;
  $('#proj').innerHTML=`<div class="row2"><div class="f"><label for="js">${t('Αποταμίευση % εισοδήματος')}</label><input id="js" class="in" type="number" min="0" max="100" step="1" value="${esc(pj.save)}"></div>
    <div class="f"><label for="jr">${t('Απόδοση επένδυσης %/χρόνο')}</label><input id="jr" class="in" type="number" step="0.5" value="${esc(pj.ret)}"></div></div>
    <div class="row2"><div class="f"><label for="jc">${t('Απόδοση crypto %/χρόνο (υπόθεση)')}</label><input id="jc" class="in" type="number" step="1" value="${esc(pj.cret)}"></div>
    <div class="f"><label>${t('Αποταμιεύεις')}</label><div class="in" style="display:flex;align-items:center;font-weight:600">${usd(sv)} ${t('το μήνα')}</div></div></div>
    ${ex&&sv>inc-ex?`<p class="warn">${t('Η αποταμίευση ξεπερνά τα ελεύθερα χρήματα μετά τα έξοδα.')}</p>`:''}
    <div class="scroll"><table class="pj"><thead><tr><th style="text-align:left">${t('Χρόνια')}</th>${Y.map(y=>`<th>${y}</th>`).join('')}</tr></thead><tbody>
    ${row(t('Μόνο αποταμίευση'),n=>sv*n)}${row(t('Επένδυση')+' '+esc(pj.ret)+'%',n=>fvm(sv,+pj.ret,n))}${row(t('Crypto DCA')+' '+esc(pj.cret)+'%',n=>fvm(sv,+pj.cret,n))}</tbody></table></div>
    <div class="fig" style="min-height:200px;margin-top:10px"><svg id="pjc"></svg></div>
    <p class="mu" style="font-size:12px;margin:8px 0 0">${t('Η σημερινή περιουσία μένει σταθερή· προστίθενται μόνο οι νέες αποταμιεύσεις. Οι αποδόσεις είναι υποθέσεις, όχι πρόβλεψη.')}</p>`;
  const sg=$('#pjc'),W=sg.clientWidth||500,Hh=sg.clientHeight||200,N=120,S3=[[n=>sv*n,'var(--mu)'],[n=>fvm(sv,+pj.ret,n),'light-dark(#0a9b5a,#2ee88e)'],[n=>fvm(sv,+pj.cret,n),'var(--au)']];
  const mx=Math.max(...S3.map(([f])=>H.tot+f(N)))||1,X=i=>8+i/N*(W-16),Yp=v=>Hh-20-(v/mx)*(Hh-34);
  sg.innerHTML=S3.map(([f,c])=>`<path d="${Array.from({length:N+1},(_,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Yp(H.tot+f(i)).toFixed(1)).join(' ')}" fill="none" stroke="${c}" stroke-width="2"/>`).join('')+
    `<text x="8" y="${Hh-4}" font-size="11" fill="var(--mu)">0</text><text x="${W-8}" y="${Hh-4}" font-size="11" fill="var(--mu)" text-anchor="end">10 ${t('χρόνια')}</text><text x="${W-8}" y="12" font-size="11" fill="var(--mu)" text-anchor="end">${S.privacy?'':esc(usd(mx))}</text>`;
}
function renderSim(p,H){
  if(!H.L.length){$('#sim').innerHTML='<p class="mu">'+t('Πρόσθεσε θέσεις για να τρέξεις σενάρια.')+'</p>';return}
  if(!sim.coin||!H.L.find(h=>h.coin===sim.coin))sim.coin=H.L[0].coin;
  const h=H.L.find(x=>x.coin===sim.coin),tp=+sim.price||h.px*2,nb=H.tot-h.val+h.q*tp,g=+p.goal||0;
  $('#sim').innerHTML=`<div class="row2"><div class="f"><label for="sc">Coin</label><select id="sc" class="in">${H.L.map(x=>`<option value="${esc(x.coin)}" ${x.coin===sim.coin?'selected':''}>${esc(String(x.sym).toUpperCase())}</option>`).join('')}</select></div>
    <div class="f"><label for="sp">${t('Τιμή-στόχος ($)')}</label><input id="sp" class="in" type="number" inputmode="decimal" min="0" step="any" value="${tp.toFixed(tp<1?6:2)}"></div></div>
    <div class="chips" style="margin-bottom:14px">${[1.5,2,3,5,10].map(m=>`<button class="btn" data-a="mult" data-m="${m}">×${m}</button>`).join('')}</div>
    <div class="mu" style="font-size:13px">${t('Νέα αξία portfolio')}</div><div class="big">${usd(nb)}</div>
    <div style="font-size:15px;margin-top:4px"><span class="${cl(nb-H.tot)}">${sgn(nb-H.tot)}</span>${g?` · <b style="color:var(--au)">${Math.min(999,nb/g*100).toFixed(1)}%</b> ${t('του στόχου')}`:''}</div>
    ${g&&h.q>0?`<div class="mu" style="font-size:14px;margin-top:8px">${t('Για να πιάσεις τον στόχο μόνο με')} ${esc(String(h.sym).toUpperCase())}: ${usd(Math.max(0,(g-(H.tot-h.val))/h.q),1)} ${t('ανά coin')}</div>`:''}`;
}

function drawHist(){
  const s=$('#hist'),W=s.clientWidth,Hh=s.clientHeight,p=act(),pts=(p&&snaps[p.id])||[];
  if(pts.length<2){s.innerHTML=pts.length?`<line x1="16" x2="${W-16}" y1="${Hh/2}" y2="${Hh/2}" stroke="var(--au)" stroke-opacity=".35" stroke-dasharray="4 6"/><circle cx="${W/2}" cy="${Hh/2}" r="6" fill="var(--au)"/><text x="${W/2}" y="${Hh/2-18}" text-anchor="middle" fill="var(--tx)" font-size="15" font-weight="700">${usd(pts[0].v)}</text><text x="${W/2}" y="${Hh/2+30}" text-anchor="middle" fill="var(--mu)" font-size="13">${t('Πρώτο σημείο σήμερα')}, ${t('η καμπύλη μεγαλώνει κάθε μέρα.')}</text>`:`<text x="${W/2}" y="${Hh/2}" text-anchor="middle" fill="var(--mu)" font-size="14">${t('Δεν υπάρχουν σημεία ακόμα')}</text>`;return}
  const v=pts.map(x=>x.v),mn=Math.min(...v),mx=Math.max(...v),r=mx-mn||1,pl=8,pr=8,pt=16,pb=26;
  const X=i=>pl+i/(pts.length-1)*(W-pl-pr),Y=y=>pt+(1-(y-mn)/r)*(Hh-pt-pb);
  const d=pts.map((x,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(x.v).toFixed(1)).join(' ');
  const g=+p.goal,gy=g&&g>=mn&&g<=mx?Y(g):null;
  s.innerHTML=`<defs><linearGradient id="hg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--au)" stop-opacity=".28"/><stop offset="1" stop-color="var(--au)" stop-opacity="0"/></linearGradient></defs>
    <path d="${d} L${X(pts.length-1)} ${Hh-pb} L${pl} ${Hh-pb}Z" fill="url(#hg)"/><path d="${d}" fill="none" stroke="var(--au)" stroke-width="2"/>
    ${gy!=null?`<line x1="${pl}" x2="${W-pr}" y1="${gy}" y2="${gy}" stroke="var(--mu)" stroke-dasharray="4 4"/>`:''}
    <text x="${pl}" y="${Hh-6}" font-size="12" fill="var(--mu)">${esc(pts[0].d)}</text><text x="${W-pr}" y="${Hh-6}" font-size="12" fill="var(--mu)" text-anchor="end">${esc(pts[pts.length-1].d)}</text>
    <text x="${W-pr}" y="12" font-size="12" fill="var(--mu)" text-anchor="end">${S.privacy?'':esc(usd(mx))}</text>`;
}
const ro=new ResizeObserver(drawHist);ro.observe($('#hist'));

/* ---------- αποθήκευση ---------- */
function prefs(){return{active:S.active,privacy:S.privacy,lang:S.lang,lockMin:S.lockMin??10,base:S.base||'usd',offline:!!S.offline,xmr:!!S.xmr,mode:S.mode||'',denom:S.denom||'',enc:!!SEC.salt,order:SEC.salt?[]:S.portfolios.map(x=>x.id)}}
function persist(p){
  if(SEC.salt){if(SEC.locked||!SEC.key)return;encSave();try{localStorage.setItem(LS,JSON.stringify({...prefs(),portfolios:[]}))}catch(e){}return}
  try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}}
let est;function encSave(){clearTimeout(est);est=setTimeout(encSaveNow,400)}
async function encSaveNow(){if(!SEC.key)return;const o=await encO(SEC.key,{portfolios:S.portfolios,active:S.active,snaps});
  const blob={v:2,it:SEC.it||310000,salt:SEC.salt,...o,ts:Date.now()};SEC.blob=blob;try{localStorage.setItem(LE,JSON.stringify(blob))}catch(e){}}
let lastSnap=0;
function snapshot(){const t=Date.now();for(const p of S.portfolios){if((!p.tx.length&&!(p.cash||[]).length&&!(p.assets||[]).length)||!p.tx.every(x=>P[x.coin]||(p.manual||{})[x.coin]!=null))continue;const b=hold(p).tot,a=snaps[p.id]||(snaps[p.id]=[]),d=today(),last=a[a.length-1];
  if(last&&last.d===d)last.v=b;else a.push({d,v:b});if(a.length>400)a.splice(0,a.length-400);}if(SEC.salt&&t-lastSnap>300000)encSave();
  if(t-lastSnap>300000)lastSnap=t;if(!SEC.salt)try{localStorage.setItem(LS+'.snaps',JSON.stringify(snaps))}catch(e){}}

/* ---------- live τιμές ---------- */
function watchPrices(){if(SEC.locked)return;
  const ids=[...new Set(REF.concat(S.portfolios.flatMap(p=>p.tx.map(x=>x.coin).concat((p.dca||[]).map(x=>x.coin))).filter(i=>!i.startsWith('custom:'))))].sort();
  if(!mcp){live=ids.length?'off':live==='load'?'off':live;render();return}
  const key=ids.join(',');if(key===watchKey)return;watchKey=key;
  unw.forEach(u=>{try{typeof u==='function'?u():u&&u.unsubscribe&&u.unsubscribe()}catch(e){}});unw=[];
  if(!ids.length){live='on';stamp=Date.now();render();return}
  for(let i=0;i<ids.length;i+=200){const chunk=ids.slice(i,i+200);
    try{unw.push(mcp.watchTool('CoinGecko','get-coin-markets',{ids:chunk},ev=>{
      if(ev.type==='data'){let pl=ev.result&&ev.result.payload;if(typeof pl==='string')try{pl=JSON.parse(pl)}catch(e){}
        for(const c of (pl&&pl.coins)||[])P[c.id]={price:+c.currentPrice,ch:+c.priceChangePercentage24h||0,spark:(c.sparkline7d||[]).map(Number),rank:c.marketCapRank,name:c.name,sym:c.symbol};
        stamp=(ev.result.cache&&ev.result.cache.storedAt)||Date.now();live='on';if(!SEC.salt)try{localStorage.setItem(LP,JSON.stringify({P,t:stamp}))}catch(e){}
        snapshot();render()}
      else if(ev.type==='error'){live='err';render()}},{refetchInterval:60000}))}catch(e){live='err';render()}}
}

/* ---------- modals ---------- */
const ov=$('#ov'),md=$('#md');
const open=h=>{md.innerHTML=h;ov.classList.add('on');setTimeout(()=>{const f=md.querySelector('input,select');f&&f.focus()},30)};
const close=()=>{ov.classList.remove('on');M={}};
ov.addEventListener('click',e=>{if(e.target===ov)close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close();if((e.key==='l'||e.key==='L')&&SEC.key&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){lock();return}if((e.key==='h'||e.key==='H')&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&!ov.classList.contains('on')){S.privacy=!S.privacy;persist();render()}});

function addModal(coin){
  const p=act();if(!p){pModal();return}
  M={type:'buy',coin:coin?{id:coin.coin,sym:coin.sym,name:coin.name}:null};
  const cp=coin&&P[coin.coin]?P[coin.coin].price:'';
  open(`<h2 class="serif">${t('Νέα συναλλαγή')}</h2>
    <div class="seg"><button class="on" data-a="ty" data-t="buy">${t('Αγορά')}</button><button data-a="ty" data-t="sell">${t('Πώληση')}</button></div>
    <div class="f"><label for="q">Coin</label>${coin?`<div class="coin">${coinAv(coin.sym)||`<i class="av" style="background:${avc(coin.sym)}">${esc(String(coin.sym).slice(0,3).toUpperCase())}</i>`}${esc(coin.name)}</div>`:`<input id="q" class="in" placeholder="${mcp?t('Αναζήτηση, π.χ. monero, btc'):t('Σύμβολο, π.χ. XMR')}" autocomplete="off"><div class="res" id="res"></div>`}</div>
    <div class="row2"><div class="f"><label for="qty">${t('Ποσότητα')}</label><input id="qty" class="in" type="number" inputmode="decimal" step="any" min="0"></div>
    <div class="f"><label for="pr">${t('Τιμή ανά coin ($)')}</label><input id="pr" class="in" type="number" inputmode="decimal" step="any" min="0" value="${cp}"></div></div>
    <div class="row2"><div class="f"><label for="dt">${t('Ημερομηνία')}</label><input id="dt" class="in" type="date" value="${today()}"></div>
    <div class="f"><label for="nt">${t('Σημείωση')}</label><input id="nt" class="in" placeholder="${t('π.χ. Kraken')}"></div></div>
    <p class="mu" id="err" style="font-size:14px;min-height:20px;margin:0 0 8px"></p>
    <div class="chips" style="justify-content:flex-end"><button class="btn" data-a="x">${t('Άκυρο')}</button><button class="btn au" data-a="savetx">${t('Αποθήκευση')}</button></div>`);
  const q=$('#q');if(q){let tm;q.addEventListener('input',()=>{clearTimeout(tm);M.coin=null;tm=setTimeout(()=>search(q.value.trim()),350)})}
}
async function search(v){
  const r=$('#res');if(!r)return;if(!v){r.innerHTML='';return}
  if(!mcp){M.coin={id:'custom:'+v.toLowerCase(),sym:v.toLowerCase(),name:v.toUpperCase()};r.innerHTML='<p class="mu" style="font-size:13px;margin:4px 0">'+t('Χωρίς CoinGecko: η τιμή που θα βάλεις μένει ως τρέχουσα τιμή.')+'</p>';return}
  r.innerHTML='<span class="mu" style="font-size:14px">'+t('Αναζήτηση…')+'</span>';
  try{const res=await mcp.callTool('CoinGecko','search-coins',{query:v});let pl=res&&res.payload!==undefined?res.payload:res;if(typeof pl==='string')pl=JSON.parse(pl);
    const L=((pl&&pl.coins)||[]).slice(0,8);M.found=L;
    r.innerHTML=L.length?L.map((c,i)=>`<button data-a="pick" data-i="${i}">${coinAv(c.symbol)||`<i class="av" style="background:${avc(c.symbol)}">${esc(String(c.symbol).slice(0,3).toUpperCase())}</i>`}${esc(c.name)} <span class="mu">${esc(c.symbol)}${c.marketCapRank?' · #'+esc(c.marketCapRank):''}</span></button>`).join(''):'<span class="mu" style="font-size:14px">'+t('Δεν βρέθηκε')+'</span>'}
  catch(e){r.innerHTML='<span class="dn" style="font-size:14px">'+t('Η αναζήτηση απέτυχε, δοκίμασε ξανά')+'</span>'}
}
function pModal(edit){
  const p=edit?act():null;M={edit:!!p,del:false};
  open(`<h2 class="serif">${p?t('Επεξεργασία portfolio'):t('Νέο portfolio')}</h2>
    <div class="f"><label for="pn">${t('Όνομα')}</label><input id="pn" class="in" value="${esc(p?p.name:'')}" placeholder="${t('π.χ. Κύριο vault, Μακροπρόθεσμα, Freedom fund')}"></div>
    <div class="f"><label for="pg">${t('Στόχος (προαιρετικό)')}</label><div class="chips" style="flex-wrap:nowrap"><input id="pg" style="flex:1" class="in" type="number" inputmode="decimal" min="0" step="any" value="${p&&p.goal?esc(p.goal):''}" placeholder="${t('π.χ.')} ${defGoal()}"><select id="pgu" class="in" style="max-width:96px" aria-label="Goal unit">${['usd','eur','btc','xmr'].map(u=>`<option value="${u}" ${((p&&p.gcur)||defGU())===u?'selected':''}>${UL[u]}</option>`).join('')}</select></div></div>
    <div class="f"><label for="pm">${t('Milestones ($, χωρισμένα με κόμμα)')}</label><div class="chips"><input id="pm" class="in" style="flex:1" value="${esc(p&&p.ms?p.ms.filter(x=>x!==+p.goal).join(', '):'')}" placeholder="100000, 250000, 500000"><button class="btn" type="button" data-a="automs">${t('Αυτόματα')}</button></div></div>
    <div class="chips" style="justify-content:flex-end">${p?'<button class="btn dn" data-a="delp" style="margin-right:auto">'+t('Διαγραφή')+'</button>':''}<button class="btn" data-a="x">${t('Άκυρο')}</button><button class="btn au" data-a="savep">${t('Αποθήκευση')}</button></div>`);
}
function coinModal(id){
  const p=act(),h=hold(p).L.find(x=>x.coin===id);if(!h)return;
  const tx=p.tx.filter(t=>t.coin===id).sort((a,b)=>b.ts-a.ts);
  open(`<div class="coin" style="margin-bottom:8px">${coinAv(h.sym,40)||`<i class="av" style="background:${avc(h.sym)};width:40px;height:40px">${esc(String(h.sym).slice(0,3).toUpperCase())}</i>`}<h2 class="serif" style="margin:0">${esc(h.name)}</h2></div>
    <div class="row2" style="margin:10px 0 14px"><div><div class="mu" style="font-size:13px">${t('Θέση')}</div><b style="font-size:22px">${usd(h.val)}</b><div class="mu" style="font-size:13px">${qf(h.q)} ${esc(String(h.sym).toUpperCase())}</div></div>
    <div><div class="mu" style="font-size:13px">${t('Κέρδος / ζημιά')}</div><b style="font-size:22px" class="${cl(h.pnl)}">${sgn(h.pnl)}</b><div class="mu" style="font-size:13px">Break-even ${usd(h.avg,1)}</div></div></div>
    ${id.startsWith('custom:')?`<div class="f"><label for="mp">${t('Τρέχουσα τιμή (χειροκίνητα)')}</label><div class="chips"><input id="mp" class="in" style="flex:1" type="number" step="any" value="${esc((p.manual||{})[id]??h.px)}"><button class="btn" data-a="setmp" data-id="${esc(id)}">${t('Ορισμός')}</button></div></div>`:''}
    <div class="scroll"><table class="tx"><thead><tr><th style="text-align:left">${t('Ημ/νία')}</th><th>${t('Τύπος')}</th><th>${t('Ποσ.')}</th><th>${t('Τιμή')}</th><th></th></tr></thead><tbody>${tx.map(x=>`<tr style="cursor:default"><td style="text-align:left">${esc(new Date(x.ts).toLocaleDateString(S.lang==='el'?'el-GR':'en-GB'))}${x.note?`<div class="mu" style="font-size:12px">${esc(x.note)}</div>`:''}</td><td class="${x.type==='sell'?'dn':'up'}">${x.type==='sell'?t('Πώληση'):t('Αγορά')}</td><td>${qf(x.qty)}</td><td>${usd(+x.price,1)}</td><td><button class="ib" data-a="deltx" data-id="${esc(x.id)}" title="${t('Διαγραφή')}">×</button></td></tr>`).join('')}</tbody></table></div>
    <div class="chips" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-a="x">${t('Κλείσιμο')}</button><button class="btn au" data-a="addc" data-id="${esc(id)}">${t('+ Συναλλαγή')}</button></div>`);
}

/* ---------- ενέργειες ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,p=act();
  if(a==='lang'){S.lang=S.lang==='el'?'en':'el';persist();render();renderSec()}
  else if(a==='priv'){S.privacy=!S.privacy;persist();render()}
  else if(a==='tab'){S.active=b.dataset.id;persist();render()}
  else if(a==='newp')pModal(false);
  else if(a==='editp')pModal(true);
  else if(a==='add'){e.stopPropagation();addModal()}
  else if(a==='addc'){e.stopPropagation();const h=hold(p).L.find(x=>x.coin===b.dataset.id);close();addModal(h)}
  else if(a==='coin')coinModal(b.dataset.id);
  else if(a==='x')close();
  else if(a==='delcash'){p.cash=(p.cash||[]).filter(c=>c.id!==b.dataset.id);persist(p);render()}
  else if(a==='ty'){M.type=b.dataset.t;md.querySelectorAll('[data-a=ty]').forEach(x=>x.classList.toggle('on',x===b))}
  else if(a==='pick'){const c=M.found[+b.dataset.i];M.coin={id:c.id,sym:c.symbol,name:c.name};$('#q').value=c.name+' ('+String(c.symbol).toUpperCase()+')';$('#res').innerHTML='';if(P[c.id]&&$('#pr'))$('#pr').value=P[c.id].price;const nf=$('#qty')||$('#pa');nf&&nf.focus()}
  else if(a==='savetx'){
    const qty=+$('#qty').value,pr=+$('#pr').value,err=$('#err');
    if(!M.coin)return err.textContent=t('Διάλεξε coin από τη λίστα.');if(!(qty>0))return err.textContent=t('Βάλε ποσότητα μεγαλύτερη από 0.');if(!(pr>=0)||$('#pr').value==='')return err.textContent=t('Βάλε τιμή ανά coin.');
    if(M.type==='sell'){const h=hold(p).L.find(x=>x.coin===M.coin.id);if(!h||qty>h.q+1e-9)return err.textContent=t('Δεν έχεις τόση ποσότητα για πώληση.')}
    const dv=$('#dt').value;p.tx.push({id:uid(),coin:M.coin.id,sym:M.coin.sym,name:M.coin.name,type:M.type,qty,price:pr,ts:dv?new Date(dv+'T12:00').getTime():Date.now(),note:$('#nt').value.trim()});
    if(M.coin.id.startsWith('custom:')){p.manual=p.manual||{};if(p.manual[M.coin.id]==null)p.manual[M.coin.id]=pr}
    persist(p);close();render();watchPrices()}
  else if(a==='deltx'){p.tx=p.tx.filter(t=>t.id!==b.dataset.id);persist(p);const id=[...md.querySelectorAll('[data-a=addc]')].pop()?.dataset.id;render();watchPrices();if(id&&p.tx.some(t=>t.coin===id))coinModal(id);else close()}
  else if(a==='setmp'){p.manual=p.manual||{};p.manual[b.dataset.id]=+$('#mp').value;persist(p);render();coinModal(b.dataset.id)}
  else if(a==='automs'){const g=+$('#pg').value||0;if(!g)return $('#pg').focus();const tot=p?hold(p).tot/(gFu($('#pgu').value)||1):0;$('#pm').value=autoMs(tot||g/10,g).filter(x=>x!==g).join(', ')}
  else if(a==='savep'){const n=$('#pn').value.trim()||'Portfolio',g=+$('#pg').value||0;const msv=[...new Set($('#pm').value.split(/[,;\s]+/).map(x=>+x.replace(/[^0-9.]/g,'')).filter(x=>x>0))].sort((a,b)=>a-b);
    const gu=$('#pgu').value,uchg=M.edit&&(p.gcur||'usd')!==gu;if(M.edit){p.name=n;p.goal=g;p.gcur=gu;if(uchg)p.reached={};p.ms=(msv.length&&!uchg)?msv:(g?autoMs(hold(p).tot/(gFu(gu)||1)||g/10,g):[]);persist(p)}else{const np={id:uid(),name:n,goal:g,gcur:gu,tx:[],manual:{},ms:msv.length?msv:null,created:Date.now()};S.portfolios.push(np);S.active=np.id;persist(np)}close();render()}
  else if(a==='delp'){if(!M.del){M.del=true;b.textContent=t('Σίγουρα; Πάτα ξανά');return}
    S.portfolios=S.portfolios.filter(x=>x.id!==p.id);delete snaps[p.id];S.active=S.portfolios[0]?.id||null;persist();close();render();watchPrices()}
  else if(a==='demo'){const np={id:uid(),name:'My vault',goal:+defGoal(),gcur:defGU(),manual:{},created:Date.now(),tx:[
      {id:uid(),coin:'monero',sym:'xmr',name:'Monero',type:'buy',qty:10,price:350,ts:Date.now(),note:t('παράδειγμα')},
      {id:uid(),coin:'tether',sym:'usdt',name:'Tether',type:'buy',qty:1000,price:1,ts:Date.now(),note:t('παράδειγμα')}]};
    S.portfolios.push(np);S.active=np.id;persist(np);render();watchPrices()}
  else if(a==='lock')lock();
  else if(a==='newasset')assetModal();
  else if(a==='asset')assetModal(b.dataset.id);
  else if(a==='akind'){$('#kf').dataset.kind=b.dataset.k;md.querySelectorAll('[data-a=akind]').forEach(x=>x.classList.toggle('on',x===b))}
  else if(a==='delasset'){if(!b.dataset.ok){b.dataset.ok=1;b.textContent=t('Σίγουρα; Πάτα ξανά');return}p.assets=(p.assets||[]).filter(x=>x.id!==M.asset);persist(p);close();render()}
  else if(a==='saveasset'){const k=$('#kf').dataset.kind,v=id=>$('#'+id).value,n=id=>+$('#'+id).value||0,o={id:M.asset||uid(),kind:k,name:v('an').trim()||t(AK[k][0]),debt:n('ad')};
    if(k==='home'||k==='land'){Object.assign(o,{area:v('aa').trim(),m2:n('am'),ppm:n('ap'),gr:n('ag')});if(!(o.m2>0&&o.ppm>0))return $('#err').textContent=t('Συμπλήρωσε τα βασικά πεδία.')}
    else if(k==='vehicle'){Object.assign(o,{price:n('vp'),dep:n('vr')});o.since=v('vd')||today();if(!(o.price>0))return $('#err').textContent=t('Συμπλήρωσε τα βασικά πεδία.')}else if(k==='metal'){Object.assign(o,{mt:v('mt'),mu:v('mu'),mw:n('mw'),mp:n('mq'),mb:n('mb')});if(!(o.mw>0))return $('#err').textContent=t('Συμπλήρωσε τα βασικά πεδία.')}else if(k==='stock'){Object.assign(o,{sq:n('kq'),sp:n('kp'),sb:n('kb')});if(!(o.sq>0&&o.sp>0))return $('#err').textContent=t('Συμπλήρωσε τα βασικά πεδία.')}else if(k==='bond'){Object.assign(o,{bf:n('yf'),bc:n('yc'),bm:v('ym')});if(!(o.bf>0))return $('#err').textContent=t('Συμπλήρωσε τα βασικά πεδία.')}
    else{Object.assign(o,{val:n('oval'),gr:n('ag')});if(!(o.val>0))return $('#err').textContent=t('Συμπλήρωσε τα βασικά πεδία.')}
    p.assets=p.assets||[];const old=p.assets.find(x=>x.id===o.id);if(!o.since)o.since=old&&old.kind===k&&k!=='vehicle'&&old.m2===o.m2&&old.ppm===o.ppm&&old.val===o.val?old.since:today();
    if(old)Object.assign(old,o);else p.assets.push(o);persist(p);close();render()}
  else if(a==='delinc'){p.inc=(p.inc||[]).filter(x=>x.id!==b.dataset.id);persist(p);render()}
  else if(a==='doenc'){const p1=$('#np1').value,p2=$('#np2').value,er=$('#ence');if(p1.length<8)return er.textContent=t('Η φράση θέλει τουλάχιστον 8 χαρακτήρες.');if(p1!==p2)return er.textContent=t('Οι φράσεις δεν ταιριάζουν.');
    er.className='mu';er.textContent=t('Κρυπτογράφηση…');const salt=crypto.getRandomValues(new Uint8Array(16));
    derive(p1,salt,KDF_IT).then(async key=>{SEC.salt=b64(salt);SEC.key=key;SEC.it=KDF_IT;SEC.locked=false;await encSaveNow();
      try{localStorage.removeItem(LS+'.snaps');localStorage.removeItem(LP)}catch(e){}persist();render();renderSec();idle()})}
  else if(a==='unenc'){if(!b.dataset.ok){b.dataset.ok=1;b.textContent=t('Σίγουρα; Τα δεδομένα θα αποθηκεύονται χωρίς κρυπτογράφηση. Πάτα ξανά.');return}
    SEC.salt=null;SEC.key=null;SEC.blob=null;clearTimeout(idleT);try{localStorage.removeItem(LE)}catch(e){}S.portfolios.forEach(x=>persist(x));persist();render();renderSec()}
  else if(a==='wipe'){if(!b.dataset.ok){b.dataset.ok=1;b.textContent=t('Σίγουρα; Όλα τα δεδομένα θα σβηστούν οριστικά. Πάτα ξανά.');return}
    try{[LS,LE,LP,LS+'.snaps'].forEach(k=>localStorage.removeItem(k))}catch(e){}Object.assign(SEC,{salt:null,key:null,locked:false,blob:null});S.portfolios=[];S.active=null;snaps={};b.removeAttribute('data-ok');render();renderSec()}
  else if(a==='newdca')dcaModal();
  else if(a==='runbt')runBt();
  else if(a==='deldca'){p.dca=(p.dca||[]).filter(x=>x.id!==b.dataset.id);persist(p);render()}
  else if(a==='logdca'){const pl=(p.dca||[]).find(x=>x.id===b.dataset.id);if(!pl)return;const px=P[pl.coin]?P[pl.coin].price:(p.manual||{})[pl.coin];if(!(px>0))return;
    p.tx.push({id:uid(),coin:pl.coin,sym:pl.sym,name:pl.name,type:'buy',qty:pl.amt/px,price:px,ts:Date.now(),note:'DCA',plan:pl.id});persist(p);render();watchPrices()}
  else if(a==='savedca'){const amt=+$('#pa').value,err=$('#err');if(!M.coin)return err.textContent=t('Διάλεξε coin από τη λίστα.');if(!(amt>0))return err.textContent=t('Βάλε ποσό μεγαλύτερο από 0.');
    p.dca=p.dca||[];p.dca.push({id:uid(),coin:M.coin.id,sym:M.coin.sym,name:M.coin.name,amt,freq:$('#pf').value,start:$('#ps').value||today()});
    if(M.coin.id.startsWith('custom:')){p.manual=p.manual||{}}persist(p);close();render();watchPrices()}
  else if(a==='mult'){const h=hold(p).L.find(x=>x.coin===sim.coin);sim.price=h?h.px*+b.dataset.m:'';render()}
  else if(a==='exp'){(async()=>{const pw=$('#bp').value,data={portfolios:S.portfolios};let txt;
    if(pw){const salt=crypto.getRandomValues(new Uint8Array(16)),key=await derive(pw,salt,KDF_IT);txt=JSON.stringify({v:'vault-backup-enc',it:KDF_IT,salt:b64(salt),...await encO(key,data)})}else txt=JSON.stringify(data,null,1);
    $('#io').value=txt;const ok=pw?t('Κρυπτογραφημένο backup αντιγράφηκε'):t('Αντιγράφηκε');
    try{await navigator.clipboard.writeText(txt);$('#iomsg').textContent=ok}catch(e){$('#iomsg').textContent=t('Επίλεξε το κείμενο και αντέγραψέ το')}})()}
  else if(a==='imp'){(async()=>{let j;try{j=JSON.parse($('#io').value)}catch(e){return $('#iomsg').textContent=t('Μη έγκυρο JSON')}
    if(j&&j.v==='vault-backup-enc'){const pw=$('#bp').value;if(!pw)return $('#iomsg').textContent=t('Το backup είναι κρυπτογραφημένο: βάλε τον κωδικό του.');
      try{j=await decO(await derive(pw,ub(j.salt),j.it),j)}catch(e){return $('#iomsg').textContent=t('Λάθος κωδικός backup.')}}
    if(!j||!Array.isArray(j.portfolios))return $('#iomsg').textContent=t('Μη έγκυρο JSON');
    for(const np of j.portfolios){if(!np||!Array.isArray(np.tx))continue;(np.assets||[]).forEach(a=>{if(!a||!AK[a.kind])a.kind='other'});np.id=np.id||uid();const i=S.portfolios.findIndex(x=>x.id===np.id);if(i>=0)S.portfolios[i]=np;else S.portfolios.push(np);persist(np)}
    S.active=S.active||S.portfolios[0]?.id;persist();render();watchPrices();$('#iomsg').textContent=t('Έγινε εισαγωγή')})()}
});
$('#cform').addEventListener('submit',e=>{e.preventDefault();const p=act();if(!p){pModal();return}const amt=+$('#ca').value;if(!(amt>0)){$('#ca').focus();return}
  p.cash=p.cash||[];p.cash.push({id:uid(),label:$('#cl').value.trim()||'Cash',amt,cur:$('#cc').value});$('#cl').value='';$('#ca').value='';persist(p);snapshot();render()});
document.addEventListener('change',e=>{const id=e.target.id;
  if(['iexp','fexp','js','jr','jc'].includes(id)){const p=act();if(!p)return;const v=+e.target.value||0;if(id==='iexp'||id==='fexp')p.exp=v;else{p.pj=p.pj||{save:30,ret:7,cret:25};p.pj[{js:'save',jr:'ret',jc:'cret'}[id]]=v}persist(p);e.target.blur();render();return}if(id==='lm'){S.lockMin=+e.target.value;persist();idle();return}if(id==='bc'||id==='ba'||id==='bf'||id==='bd'){B[{bc:'coin',ba:'amt',bf:'freq',bd:'days'}[id]]=e.target.value;B.res=null;return}if(e.target.id==='sc'){sim.coin=e.target.value;sim.price='';render()}else if(e.target.id==='sp'){sim.price=e.target.value;render()}});

render();renderSec();

/* ---------- animated logo ---------- */
(function(){
  const O='#ff6a13',ROT=-22,A=96,Bb=30,cp=Math.cos(ROT*Math.PI/180),sp=Math.sin(ROT*Math.PI/180);
  const D=[[20,9,'#f5f5f5'],[150,6.5,'#ffb27a'],[250,5.5,'#ff8c4a']];
  const els=[...document.querySelectorAll('.bvlogo')];
  els.forEach((el,n)=>{const id='bvl'+n;
    const dots=g=>D.map((d,i)=>`<circle data-g="${g}" data-i="${i}" r="0" fill="${d[2]}" stroke="#070707" stroke-width="3"/>`).join('');
    el.innerHTML=`<svg viewBox="0 0 200 200" width="100%" height="100%"><defs><radialGradient id="${id}h" cx="50%" cy="50%" r="50%"><stop offset=".5" stop-color="${O}" stop-opacity=".3"/><stop offset="1" stop-color="${O}" stop-opacity="0"/></radialGradient><clipPath id="${id}c"><rect x="0" y="100" width="200" height="100"/></clipPath></defs>
      <circle cx="100" cy="100" r="98" fill="url(#${id}h)"/><g transform="rotate(${ROT} 100 100)"><ellipse cx="100" cy="100" rx="${A}" ry="${Bb}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2"/></g>
      <g>${dots('b')}</g>
      <circle cx="100" cy="100" r="66" fill="none" stroke="${O}" stroke-width="13"/><circle cx="100" cy="100" r="52" fill="#000"/><circle cx="100" cy="100" r="53" fill="none" stroke="#ffb27a" stroke-width="2.5"/>
      <g transform="rotate(${ROT} 100 100)"><g clip-path="url(#${id}c)"><ellipse cx="100" cy="100" rx="${A}" ry="${Bb}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.5"/></g></g>
      <g>${dots('f')}</g></svg>`;});
  const circles=els.map(el=>[...el.querySelectorAll('circle[data-g]')]);
  function frame(t){
    const s=t/1000;
    circles.forEach(cs=>cs.forEach(c=>{const d=D[+c.dataset.i],th=(d[0]+s*40)*Math.PI/180,ex=A*Math.cos(th),ey=Bb*Math.sin(th),
      x=100+ex*cp-ey*sp,y=100+ex*sp+ey*cp,dep=Math.sin(th),front=dep>0,mine=(c.dataset.g==='f')===front;
      c.setAttribute('cx',x.toFixed(1));c.setAttribute('cy',y.toFixed(1));c.setAttribute('r',mine?(d[1]*(0.85+0.15*dep)).toFixed(2):0)}));
  }
  let reduce=false;try{reduce=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  frame(0);if(reduce)return;
  const loop=t=>{if(!document.hidden)frame(t);requestAnimationFrame(loop)};requestAnimationFrame(loop);
})();


/* ---------- prices: public CoinGecko API (or your own proxy) ---------- */
const API=(()=>{try{return localStorage.getItem('vault.api')||'https://api.coingecko.com/api/v3'}catch(e){return 'https://api.coingecko.com/api/v3'}})();
const gj=async u=>{const r=await fetch(API+u,{headers:{accept:'application/json'},referrerPolicy:'no-referrer',credentials:'omit'});if(!r.ok)throw new Error('http '+r.status);return r.json()};
const SHIM={
  async callTool(_s,tool,a){
    if(tool==='search-coins'){const j=await gj('/search?query='+encodeURIComponent(a.query));return{payload:{coins:(j.coins||[]).map(c=>({id:c.id,name:c.name,symbol:c.symbol,marketCapRank:c.market_cap_rank}))}}}
    if(tool==='get-coin-market-chart'){const j=await gj('/coins/'+encodeURIComponent(a.id)+'/market_chart?vs_currency=usd&days='+encodeURIComponent(a.days));const p=j.prices||[];return{payload:{prices:p.map(x=>x[1]),startTs:p.length?p[0][0]:0,endTs:p.length?p[p.length-1][0]:0}}}
    throw new Error('unknown tool')},
  watchTool(_s,tool,a,cb,o){let stop=false,tm=null;
    const run=async()=>{if(stop)return;try{const j=await gj('/coins/markets?vs_currency=usd&sparkline=true&price_change_percentage=24h&ids='+encodeURIComponent(a.ids.join(',')));
      BVB.ok();cb({type:'data',result:{payload:{coins:j.map(c=>({id:c.id,currentPrice:c.current_price,priceChangePercentage24h:c.price_change_percentage_24h,sparkline7d:(c.sparkline_in_7d&&c.sparkline_in_7d.price)||[],marketCapRank:c.market_cap_rank,name:c.name,symbol:c.symbol}))},cache:{storedAt:Date.now()}}})}
      catch(e){BVB.fail(e);cb({type:'error',error:e})}
      if(!stop)tm=setTimeout(run,BVB.next((o&&o.refetchInterval)||60000))};
    run();return()=>{stop=true;clearTimeout(tm)}}
};
/* ---------- prices: public CoinGecko API only ---------- */
bvPatchShim();mcp=SHIM;watchPrices();render();
}


{
// Donation addresses: put the real ones here.
const DONATE={xmr:"8AvKHCtzgaS9Nz1m44hFQ3Jnz8EDaji36GjqdytrAPf36HQiaTLaKSSU91atiKRTCi3NLxAUrjFjyTtt8muu8QxSRp6t2PW",btc:"bc1qzzdg0ly2qrvet5k08lf8eauzn3lyx9s7p0e40l"};
const el=document.documentElement;
const L=()=>el.lang==='el';
const msg=(gr,en)=>L()?gr:en;
function qrSvg(text){const q=qrcode(0,'M');q.addData(text);q.make();return q.createSvgTag({cellSize:4,margin:0,scalable:true})}
function fill(k,uri){const a=DONATE[k],q=document.getElementById('dq'+k[0]),p=document.getElementById('da'+k[0]),b=document.getElementById('dc'+k[0]);
  if(!a){q.className='dq em';q.textContent=msg('Η διεύθυνση έρχεται σύντομα','Address coming soon');p.textContent='—';b.disabled=true;return}
  q.className='dq';q.innerHTML=qrSvg(uri+':'+a);p.textContent=a;b.disabled=false;
  b.onclick=()=>{const done=()=>{const t=document.getElementById('toast');t.textContent=msg('Αντιγράφηκε','Copied');t.classList.add('on');setTimeout(()=>t.classList.remove('on'),2500)};
    (navigator.clipboard?navigator.clipboard.writeText(a):Promise.reject()).then(done,()=>{const r=document.createRange();r.selectNodeContents(p);const s=getSelection();s.removeAllRanges();s.addRange(r)})}}
function go(){const sec=document.getElementById('donate');if(!DONATE.xmr&&!DONATE.btc){if(sec)sec.hidden=true;return}if(sec)sec.hidden=false;try{fill('xmr','monero');fill('btc','bitcoin')}catch(e){}}
go();new MutationObserver(go).observe(el,{attributes:true,attributeFilter:['lang']});
}

if('serviceWorker' in navigator&&location.protocol==='https:'){addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))}

(function(){
  const views=[...document.querySelectorAll('.view')],btns=[...document.querySelectorAll('.tbb')];
  function go(v,save){
    if(!views.some(x=>x.dataset.view===v))v='home';
    views.forEach(x=>x.classList.toggle('on',x.dataset.view===v));
    btns.forEach(b=>{const on=b.dataset.go===v;b.classList.toggle('on',on);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')});
    if(save){try{sessionStorage.setItem('vault.view',v)}catch(e){}window.scrollTo({top:0,behavior:'instant'})}
    if(window.__bvRender)window.__bvRender();
  }
  document.addEventListener('click',e=>{
    const g=e.target.closest('[data-go]');if(g){e.preventDefault();go(g.dataset.go,true);return}
    if(e.target.closest('[data-go-priv]')){const p=document.getElementById('privBtn');p&&p.click()}
  });
  let v='home';try{v=sessionStorage.getItem('vault.view')||'home'}catch(e){}
  go(v,false);
})();


