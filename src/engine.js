/* Pure fretboard and scheduling logic. Standard tuning, high string first. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FretEngine=factory()})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const NOTES=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const FLATS=['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
const TUNING=[64,59,55,50,45,40], STRINGS=['1 · high E','2 · B','3 · G','4 · D','5 · A','6 · low E'];
const NATURAL=[0,2,4,5,7,9,11], ALL=NOTES.map((_,i)=>i);
const MODES={identify:'Identify note',locate:'Locate note',all:'Find every occurrence',octave:'Find an octave',mental:'Mental fretboard',play:'Play on guitar'};
const STAGES=[
 {name:'Open strings',desc:'Name the six open strings.',strings:[0,1,2,3,4,5],min:0,max:0,notes:'natural',modes:['identify','mental']},
 {name:'The E strings',desc:'Learn the natural notes on both E strings.',strings:[0,5],min:0,max:12,notes:'natural',modes:['identify','locate','mental']},
 {name:'Add the A string',desc:'Expand to the A string and keep reviewing E.',strings:[0,4,5],min:0,max:12,notes:'natural',modes:['identify','locate','mental']},
 {name:'All six strings',desc:'Add D, G and B; learn natural notes across the neck.',strings:[0,1,2,3,4,5],min:0,max:12,notes:'natural',modes:['identify','locate','all','mental']},
 {name:'Sharps and flats',desc:'Fill every chromatic position through fret 12.',strings:[0,1,2,3,4,5],min:0,max:12,notes:'all',modes:['identify','locate','all','mental']},
 {name:'Octave connections',desc:'Connect positions an octave apart.',strings:[0,1,2,3,4,5],min:0,max:12,notes:'all',modes:['identify','locate','octave','mental']},
 {name:'Beyond fret 12',desc:'Extend recall to the upper neck.',strings:[0,1,2,3,4,5],min:0,max:24,notes:'all',modes:['identify','locate','octave','all','mental']}
];
const defaultSettings=()=>({strings:[0,1,2,3,4,5],min:0,max:12,notes:'natural',modes:['identify','locate','mental'],limit:20,spelling:'sharp',target:2.5,adaptive:true,showFretNumbers:true});
const pitch=(s,f)=>(TUNING[s]+f)%12, midi=(s,f)=>TUNING[s]+f, key=(s,f)=>`${s}:${f}`;
const label=(n,spelling='sharp')=>(spelling==='flat'?FLATS:NOTES)[n];
const position=(s,f)=>({s,f,n:pitch(s,f),m:midi(s,f),key:key(s,f)});
const positions=c=>c.strings.flatMap(s=>Array.from({length:c.max-c.min+1},(_,i)=>position(s,c.min+i))).filter(p=>c.notes==='natural'?NATURAL.includes(p.n):c.notes==='accidental'?!NATURAL.includes(p.n):true);
const fresh=()=>({attempts:0,hits:0,streak:0,fast:0,last:0,due:0,mean:0,lastCorrect:false});
const record=(stats,mode,p,correct,seconds,now=Date.now(),target=2.5)=>{
 const k=`${mode}/${p.key}`, old=stats[k]||fresh(), fast=correct&&seconds<=target;
 const streak=correct?old.streak+1:0, fastStreak=fast?old.fast+1:0;
 const delays=[0,60000,600000,86400000,259200000,604800000,1209600000,2592000000];
 const delay=!correct?0:fast?delays[Math.min(fastStreak,delays.length-1)]:30000;
 stats[k]={attempts:old.attempts+1,hits:old.hits+Number(correct),streak,fast:fastStreak,last:now,due:now+delay,mean:correct?(old.hits?(old.mean*old.hits+seconds)/(old.hits+1):seconds):old.mean,lastCorrect:correct};
 return stats[k];
};
const mastery=r=>!r?0:!r.lastCorrect?1:r.fast>=3?4:r.fast>=1?3:2;
const cellLevel=(stats,p,mode='combined')=>mode==='combined'?Math.min(mastery(stats[`identify/${p.key}`]),mastery(stats[`locate/${p.key}`])):mastery(stats[`${mode}/${p.key}`]);
const stageProgress=(stats,stage)=>{const ps=positions(stage),required=stage.max===0?['identify']:['identify','locate'];let total=0,done=0;for(const p of ps){const ms=stage.name==='Octave connections'&&ps.some(q=>Math.abs(q.m-p.m)===12)?[...required,'octave']:required;for(const m of ms){total++;done+=Number(mastery(stats[`${m}/${p.key}`])>=4)}}return total?done/total:0};
const recommendedStage=stats=>{const i=STAGES.findIndex(s=>stageProgress(stats,s)<0.85);return i===-1?STAGES.length-1:i};
function weight(stats,mode,p,now,adaptive=true){if(!adaptive)return 1;const r=stats[`${mode}/${p.key}`];if(!r)return 5;const due=r.due<=now;return !r.lastCorrect?10:due?5:mastery(r)<4?1.5:0.12}
function pickWeighted(items,weights,rng){let v=rng()*weights.reduce((a,b)=>a+b,0);for(let i=0;i<items.length;i++){v-=weights[i];if(v<0)return items[i]}return items[items.length-1]}
function candidates(config){const ps=positions(config), qs=[];for(const mode of config.modes){for(const p of ps){let answers=[p];if(mode==='locate')answers=ps.filter(q=>q.s===p.s&&q.n===p.n);if(mode==='all')answers=ps.filter(q=>q.n===p.n);if(mode==='octave')answers=ps.filter(q=>Math.abs(q.m-p.m)===12);if(!answers.length)continue;qs.push({mode,p,answers})}}return qs}
function question(config,stats,previous=null,rng=Math.random,now=Date.now()){
 let qs=candidates(config);if(!qs.length)return null;
 const modes=[...new Set(qs.map(q=>q.mode))];const mode=modes[Math.floor(rng()*modes.length)];qs=qs.filter(q=>q.mode===mode);
 if(previous&&qs.length>1)qs=qs.filter(q=>q.p.key!==previous.p.key||q.mode!==previous.mode);
 // A note-wide question is weighted by the weakest position in the group, not by its count.
 if(mode==='all'){const unique=new Map();for(const q of qs)if(!unique.has(q.p.n))unique.set(q.p.n,q);qs=[...unique.values()]}
 const q=pickWeighted(qs,qs.map(q=>{const w=mode==='all'?Math.max(...q.answers.map(p=>weight(stats,mode,p,now,config.adaptive))):weight(stats,mode,q.p,now,config.adaptive);return w*(config.focus&&(q.p.key===config.focus||q.answers.some(p=>p.key===config.focus))?8:1)}),rng);
 return {...q,id:`${q.mode}/${q.p.key}`};
}
function assess(q,value){if(q.mode==='identify'||q.mode==='mental'||q.mode==='play')return value!==null&&value!==undefined&&Number(value)===q.p.n;if(q.mode==='all'){const v=new Set(value||[]);return v.size===q.answers.length&&q.answers.every(p=>v.has(p.key))}return q.answers.some(p=>p.key===value)}
function apply(stats,q,value,seconds,now=Date.now(),target=2.5){const ok=assess(q,value);if(q.mode==='all'){const selected=new Set(value||[]);for(const p of q.answers)record(stats,q.mode,p,selected.has(p.key),seconds/q.answers.length,now,target)}else record(stats,q.mode,q.mode==='locate'&&ok?(q.answers.find(p=>p.key===value)||q.p):q.p,ok,seconds,now,target);return ok}
function detectPitch(samples,sampleRate){
 const size=samples.length;let mean=0;for(const x of samples)mean+=x;mean/=size;let power=0;for(const x of samples)power+=(x-mean)**2;if(Math.sqrt(power/size)<0.008)return null;
 const minLag=Math.floor(sampleRate/1350),maxLag=Math.min(Math.ceil(sampleRate/65),Math.floor(size/2));const corr=[];
 for(let lag=minLag;lag<=maxLag;lag++){let dot=0,a=0,b=0;for(let i=0;i<size-lag;i++){const x=samples[i]-mean,y=samples[i+lag]-mean;dot+=x*y;a+=x*x;b+=y*y}corr[lag]=dot/Math.sqrt(a*b||1)}
 let best=-1;for(let lag=minLag+1;lag<maxLag;lag++)if(corr[lag]>0.82&&corr[lag]>=corr[lag-1]&&corr[lag]>corr[lag+1]){best=lag;break}if(best<0)return null;
 const l=corr[best-1],c=corr[best],r=corr[best+1],d=l-2*c+r;const offset=d?0.5*(l-r)/d:0;const hz=sampleRate/(best+Math.max(-0.5,Math.min(0.5,offset)));const m=69+12*Math.log2(hz/440),rounded=Math.round(m);return {hz,midi:rounded,n:((rounded%12)+12)%12,cents:(m-rounded)*100};
}
return {NOTES,FLATS,TUNING,STRINGS,NATURAL,ALL,MODES,STAGES,defaultSettings,pitch,midi,key,label,position,positions,record,mastery,cellLevel,stageProgress,recommendedStage,weight,candidates,question,assess,apply,detectPitch};
});
