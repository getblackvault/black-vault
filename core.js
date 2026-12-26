/* Black Vault core: every calculation as a pure function.
   No DOM, no storage, no network, no clock: time and prices are passed in.
   Loaded by the app as a plain script (window.BVCore) and by `node --test` (module.exports). */
(function(root){
'use strict';
const DAY=864e5,YEAR=365.25*DAY,OZ=31.1035;
const KINDS=['home','land','vehicle','metal','stock','bond','watch','other'];
const STABLE=['usdt','usdc','dai','fdusd','usde','pyusd','tusd','usds','eurc'];

/* future value of a monthly payment m for n months at r %/year (monthly compounding) */
function fvm(m,r,n){const i=(1+r/100)**(1/12)-1;return i?m*((1+i)**n-1)/i:m*n}

/* years between a YYYY-MM-DD date (noon local) and now; never negative */
function yearsSince(since,now){const v=(now-new Date(since+'T12:00').getTime())/YEAR;return v>0?v:0}

/* local calendar day as a sortable number, e.g. 20261224 */
function dayK(ts){const d=new Date(ts);return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()}

function cashUsd(c,eurRate){return c.cur==='EUR'?c.amt*eurRate:+c.amt||0}
function incMonthly(inc,eurRate){return(inc||[]).reduce((s,x)=>s+(x.cur==='EUR'?x.amt*eurRate:+x.amt),0)}

/* value of one non-crypto asset. Amounts are entered in EUR. ctx={P,eurRate,now} */
function assetValue(a,ctx){const kind=KINDS.includes(a.kind)?a.kind:'other',y=yearsSince(a.since,ctx.now),P=ctx.P||{},er=ctx.eurRate;let base,v;
  if(kind==='vehicle'){base=+a.price;v=base*(1-(+a.dep||0)/100)**y}
  else if(kind==='metal'){const oz=a.mu==='oz'?+a.mw:(+a.mw||0)/OZ,pr=P[a.mt==='silver'?'kinesis-silver':'pax-gold'],sp=pr&&pr.price?pr.price:0;base=+a.mb||0;v=sp?oz*sp*(1+(+a.mp||0)/100)/er:base;if(!base)base=v}
  else if(kind==='stock'){v=(+a.sq||0)*(+a.sp||0);base=(+a.sq||0)*(+a.sb||0)||v}
  else if(kind==='bond'){v=+a.bf||0;base=v}
  else if(kind==='other'||kind==='watch'){base=+a.val;v=base*(1+(+a.gr||0)/100)**y}
  else{base=a.m2*a.ppm;v=base*(1+(+a.gr||0)/100)**y}
  const eq=v-(+a.debt||0);return{gross:v,eq,base,ch:base?(v/base-1)*100:0,usd:eq*er}}

/* everything a portfolio holds, valued in USD. ctx={P,eurRate,now,stable?} */
function holdings(p,ctx){const P=ctx.P||{},stable=ctx.stable||STABLE,m={};
  for(const t of p.tx||[]){const h=m[t.coin]||(m[t.coin]={coin:t.coin,sym:t.sym,name:t.name,bq:0,bc:0,sq:0,sv:0});
    if(t.type==='sell'){h.sq+=+t.qty;h.sv+=t.qty*t.price}else{h.bq+=+t.qty;h.bc+=t.qty*t.price}}
  const L=Object.values(m).map(h=>{
    const q=h.bq-h.sq,avg=h.bq?h.bc/h.bq:0,pr=P[h.coin],px=pr?pr.price:((p.manual||{})[h.coin]??avg);
    const val=q*px,ch=pr?pr.ch:0,sp=pr?pr.spark:[],d7=sp&&sp.length>1?(sp[sp.length-1]/sp[0]-1)*100:NaN;
    const pnl=(h.sv-h.sq*avg)+(px-avg)*q;
    return{...h,q,avg,px,val,ch,d7,sp,pnl,pp:h.bc?pnl/h.bc*100:0,d24:val*(ch/100)/(1+ch/100),rank:pr?pr.rank:null,live:!!pr};
  }).filter(h=>h.q>1e-12||h.sq>0).sort((a,b)=>b.val-a.val);
  const bal=L.reduce((s,h)=>s+h.val,0),d24=L.reduce((s,h)=>s+h.d24,0),pnl=L.reduce((s,h)=>s+h.pnl,0),inv=L.reduce((s,h)=>s+h.bc,0);
  const stab=L.filter(h=>stable.includes(String(h.sym).toLowerCase())).reduce((s,h)=>s+h.val,0);
  const top=[...L].sort((a,b)=>b.d24-a.d24)[0];
  const cl=(p.cash||[]).map(c=>({...c,usd:cashUsd(c,ctx.eurRate)})),cash=cl.reduce((s,c)=>s+c.usd,0);
  const al=(p.assets||[]).map(a=>({...a,...assetValue(a,ctx)})),real=al.reduce((s,a)=>s+a.usd,0);
  return{L,bal,d24,pnl,inv,stab,top,cash,cl,al,real,tot:bal+cash+real}}

/* chronological check: days in order, buys before sells on the same day.
   Returns the first transaction that drives a balance below zero, or null. */
function txCheck(tx){const L=tx.map((x,i)=>({x,i,d:dayK(x.ts)})).sort((a,b)=>(a.d-b.d)||((a.x.type==='sell')-(b.x.type==='sell'))||(a.i-b.i)),q={};
  for(const {x} of L){q[x.coin]=(q[x.coin]||0)+(x.type==='sell'?-x.qty:+x.qty);if(q[x.coin]<-1e-9)return x}return null}
/* how much of `coin` was held when a sale on day `ts` happens (that day's buys count) */
function availAt(tx,coin,ts,except){const d=dayK(ts);return tx.filter(x=>x.coin===coin&&x.id!==except&&(dayK(x.ts)<d||(dayK(x.ts)===d&&x.type!=='sell'))).reduce((s,x)=>s+(x.type==='sell'?-x.qty:+x.qty),0)}

/* ---------- Freedom ---------- */
function countsFree(a){return a.fr!=null?!!a.fr:!(a.kind==='home'||a.kind==='vehicle')}
function freeWealth(H){return H.tot-(H.al||[]).filter(a=>!countsFree(a)).reduce((s,a)=>s+a.usd,0)}
/* years you could live on `wealth` spending `annual` a year */
function freedomYears(wealth,annual){return annual>0&&wealth>0?wealth/annual:0}
/* passive income: income that keeps coming if you stop working (rent, dividends, interest, staking) */
function passiveMonthly(inc,eurRate){return incMonthly((inc||[]).filter(x=>x&&x.pas),eurRate)}
/* yearly amount your wealth has to cover: expenses minus passive income, never below 0 */
function netAnnual(expAnnual,passiveMo){return Math.max(0,(+expAnnual||0)-12*(+passiveMo||0))}
/* years of freedom; Infinity when passive income covers all expenses */
function freedomNet(wealth,expAnnual,passiveMo){if(!(expAnnual>0))return 0;const n=netAnnual(expAnnual,passiveMo);return n===0?Infinity:(wealth>0?wealth/n:0)}
function splitYears(x){if(!isFinite(x)||x<=0)return{y:0,m:0};const y=Math.floor(x),m=Math.min(11,Math.floor((x-y)*12));return{y,m}}
function realRate(rate,inf,real){return real?((1+rate/100)/(1+inf/100)-1)*100:+rate}
/* wealth & free wealth after `years` at `rate`%/yr plus monthly savings (may be negative); never below 0 */
function scenarioAt(wealth,free,monthly,rate,inf,real,years){const r=realRate(rate,inf,real),g=(1+r/100)**years,sv=fvm(monthly,r,years*12);
  return{wealth:Math.max(0,wealth*g+sv),free:Math.max(0,free*g+sv),r}}

/* ---------- passphrase strength (rough guessing entropy) ---------- */
const PW_COMMON=['password','passw0rd','123456','12345678','123456789','qwerty','abc123','111111','iloveyou','letmein','monkey','dragon','bitcoin','monero','satoshi','blackvault','admin','welcome','football','princess','sunshine','00000000','qwertyuiop','asdfghjkl'];
function pwStrength(pw){pw=String(pw||'');if(!pw)return{bits:0,score:0};
  const low=pw.toLowerCase().replace(/[\s_\-.]/g,'');
  if(PW_COMMON.some(w=>low===w||(low.length<=w.length+3&&low.includes(w))))return{bits:10,score:0,common:true};
  let pool=0;if(/[a-z]/.test(pw))pool+=26;if(/[A-Z]/.test(pw))pool+=26;if(/[0-9]/.test(pw))pool+=10;
  if(/[^\x00-\x7f]/.test(pw))pool+=48;if(/[ -\/:-@\[-`{-~]/.test(pw))pool+=33;
  let eff=0,prev='';for(const ch of pw){const d=prev?ch.charCodeAt(0)-prev.charCodeAt(0):9;eff+=(ch===prev||Math.abs(d)===1)?0.25:1;prev=ch}
  let bits=eff*Math.log2(Math.max(pool,10));
  const words=pw.trim().split(/\s+/).filter(w=>w.length>=3).length;if(words>=4)bits=Math.max(bits,words*11+8);
  return{bits:Math.round(bits),score:bits<28?0:bits<40?1:bits<55?2:bits<70?3:4}}

const BVCore={DAY,YEAR,KINDS,STABLE,fvm,yearsSince,dayK,cashUsd,incMonthly,assetValue,holdings,txCheck,availAt,
  countsFree,freeWealth,freedomYears,passiveMonthly,netAnnual,freedomNet,splitYears,realRate,scenarioAt,pwStrength};
if(typeof module!=='undefined'&&module.exports)module.exports=BVCore;else root.BVCore=BVCore;
})(typeof globalThis!=='undefined'?globalThis:this);
