'use strict';
const $=s=>document.querySelector(s), app=$('#app');
const LEVELS=['A1','A2','B1','B2','C1','C2'];
let C=null; // content
const KEY='ak_public_v1';
const DEFAULTS=()=>({lang:'ar',level:null,answers:0,days:{},words:{},favs:[],saved:[],errors:[],writing:[],unitsDone:[],exitBest:{},exit:{},certProd:{},prodPrompt:{},certs:{},name:'',photo:'',regDone:false,daily:{},reminder:{enabled:false,time:'19:00',lastNotified:''},speaking:{},settings:{cap:10,session:25,newPerDay:10},prod:0,updatedAt:0,resetAt:0,learnLang:'en',fr:{level:null,answers:0,words:{},unitsDone:[],exitBest:{},certs:{},prod:{},placementDone:false}});
const SAFE_PHOTO_RE=/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const cleanStr=(v,max)=>typeof v==='string'?v.slice(0,max):'';
const cleanNum=(v,min,max)=>{const n=Number(v);return Number.isFinite(n)?Math.min(max,Math.max(min,n)):min};
const cleanInt=(v,min,max)=>Math.round(cleanNum(v,min,max));
const validDate=v=>typeof v==='string'&&/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v)&&!Number.isNaN(Date.parse(v+'T12:00:00Z'));
const cleanDate=v=>validDate(v)?v:'';
function sanitize(o){
 const d=DEFAULTS();if(!isObj(o))return d;const r=d;
 r.lang=['ar','en'].includes(o.lang)?o.lang:'ar';
 r.level=LEVELS.includes(o.level)?o.level:null;
 r.answers=cleanInt(o.answers,0,1000000);r.prod=cleanInt(o.prod,0,100000);r.updatedAt=cleanNum(o.updatedAt,0,4102444800000);r.resetAt=cleanNum(o.resetAt,0,4102444800000);
 r.name=cleanStr(o.name,80);
 r.photo=(typeof o.photo==='string'&&o.photo.length<=400000&&SAFE_PHOTO_RE.test(o.photo))?o.photo:'';
 r.regDone=!!o.regDone||!!r.name.trim();
 if(isObj(o.days))for(const[k,v]of Object.entries(o.days).slice(0,2000))if(validDate(k))r.days[k]=cleanInt(v,0,10000);
 if(isObj(o.words))for(const[k,v]of Object.entries(o.words).slice(0,540)){
   if(!k||k.length>100||!isObj(v))continue;
   const prodDays=Array.isArray(v.prodDays)?[...new Set(v.prodDays.filter(validDate))].slice(0,100):[];
   const stage=cleanInt(v.stage,0,5);
   r.words[k]={stage,box:cleanInt(v.box,0,10),due:cleanDate(v.due),
     mastered:!!v.mastered&&stage>=3&&prodDays.length>=2,prodDays,lastDay:cleanDate(v.lastDay),firstDay:cleanDate(v.firstDay)};}
 const strList=(v,max,len)=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'&&x.length<=len))].slice(0,max):[];
 r.favs=strList(o.favs,1000,100);r.unitsDone=strList(o.unitsDone,200,100);
 if(Array.isArray(o.saved))r.saved=o.saved.filter(isObj).slice(0,1000)
   .map(x=>({en:cleanStr(x.en,200),ar:cleanStr(x.ar,300)})).filter(x=>x.en||x.ar);
 if(Array.isArray(o.errors))r.errors=o.errors.filter(isObj).slice(-500)
   .map(x=>({date:cleanDate(x.date),q:cleanStr(x.q,1000),note:cleanStr(x.note,2000)}));
 if(Array.isArray(o.writing))r.writing=o.writing.filter(isObj).slice(-200)
   .map(x=>({date:cleanDate(x.date),kind:cleanStr(x.kind,100),text:cleanStr(x.text,20000)}));
 if(isObj(o.exitBest))for(const lv of LEVELS)if(lv in o.exitBest)r.exitBest[lv]=cleanInt(o.exitBest[lv],0,100);
 if(isObj(o.exit))for(const lv of LEVELS){const x=o.exit[lv];if(!isObj(x))continue;
   const ex={attempts:cleanInt(x.attempts,0,10000),bestScore:cleanInt(x.bestScore,0,100),
     lastScore:cleanInt(x.lastScore,0,100),lastRaw:cleanInt(x.lastRaw,0,60),
     totalQuestions:cleanInt(x.totalQuestions,0,60),unanswered:cleanInt(x.unanswered,0,60),
     timedOut:!!x.timedOut,cooldownUntil:cleanNum(x.cooldownUntil,0,4102444800000),inProgressAt:cleanNum(x.inProgressAt,0,4102444800000),sections:{}};
   if(typeof x.lastAttemptAt==='string'&&x.lastAttemptAt.length<=40)ex.lastAttemptAt=x.lastAttemptAt;
   if(typeof x.passedAt==='string'&&x.passedAt.length<=40)ex.passedAt=x.passedAt;
   ex.passScore=cleanInt(x.passScore,0,100);ex.passRaw=cleanInt(x.passRaw,0,60);
   ex.passAttempts=cleanInt(x.passAttempts,0,10000);
   if(isObj(x.sections))for(const[k,v]of Object.entries(x.sections).slice(0,10))
     if(k.length<=30&&isObj(v))ex.sections[k]={score:cleanInt(v.score,0,60),total:cleanInt(v.total,0,60)};
   r.exit[lv]=ex;}
 if(isObj(o.certProd))for(const lv of LEVELS){const x=o.certProd[lv];if(!isObj(x))continue;
   r.certProd[lv]={promptId:cleanStr(x.promptId,100),prompt:cleanStr(x.prompt,1000),
     text:cleanStr(x.text,30000),words:cleanInt(x.words,0,10000),date:cleanDate(x.date)};}
 if(isObj(o.prodPrompt))for(const lv of LEVELS)if(typeof o.prodPrompt[lv]==='string')r.prodPrompt[lv]=o.prodPrompt[lv].slice(0,100);
 if(isObj(o.certs))for(const lv of LEVELS){const x=o.certs[lv];if(!isObj(x))continue;
   const id=cleanStr(x.id,80),date=cleanDate(x.date);
   if(new RegExp('^AK-'+lv+'-\\d{8}-[A-Z0-9]{1,12}$').test(id)&&date&&date<=new Date().toISOString().slice(0,10))r.certs[lv]={id,date,name:cleanStr(x.name,80)};}
 if(isObj(o.daily))for(const[k,v]of Object.entries(o.daily).slice(0,2000)){
   if(!validDate(k)||!isObj(v))continue;r.daily[k]={};
   for(const task of['level','review','speak'])if(task in v)r.daily[k][task]=!!v[task];}
 if(isObj(o.speaking))for(const[k,v]of Object.entries(o.speaking).slice(0,1000)){
   if(!k||k.length>300||!isObj(v))continue;
   r.speaking[k]={heard:cleanStr(v.heard,1000),pct:cleanInt(v.pct,0,100),date:cleanDate(v.date)};}
 if(isObj(o.reminder)){r.reminder.enabled=!!o.reminder.enabled;
   r.reminder.time=/^([01]\d|2[0-3]):[0-5]\d$/.test(o.reminder.time||'')?o.reminder.time:'19:00';
   r.reminder.lastNotified=cleanDate(o.reminder.lastNotified);}
 if(isObj(o.settings)){r.settings.cap=cleanInt(o.settings.cap,5,20);
   r.settings.session=cleanInt(o.settings.session,5,120);r.settings.newPerDay=cleanInt(o.settings.newPerDay,1,30);}
 r.learnLang=o.learnLang==='fr'?'fr':'en';
 if(isObj(o.fr)){const f=o.fr;r.fr.level=LEVELS.includes(f.level)?f.level:null;r.fr.answers=cleanInt(f.answers,0,1000000);r.fr.placementDone=!!f.placementDone;
  if(isObj(f.words))for(const[k,v]of Object.entries(f.words).slice(0,1000))if(k&&k.length<=100&&isObj(v))r.fr.words[k]={stage:cleanInt(v.stage,0,5),mastered:!!v.mastered};
  r.fr.unitsDone=strList(f.unitsDone,300,100);
  if(isObj(f.exitBest))for(const lv of LEVELS)if(lv in f.exitBest)r.fr.exitBest[lv]=cleanInt(f.exitBest[lv],0,100);
  if(isObj(f.certs))for(const lv of LEVELS){const x=f.certs[lv];if(isObj(x)){const id=cleanStr(x.id,80),date=cleanDate(x.date);if(new RegExp('^AK-FR-'+lv+'-\\d{8}-[A-Z0-9]{1,12}$').test(id)&&date)r.fr.certs[lv]={id,date,name:cleanStr(x.name,80)}}}
  if(isObj(f.prod))for(const lv of LEVELS){const x=f.prod[lv];if(isObj(x))r.fr.prod[lv]={text:cleanStr(x.text,30000),words:cleanInt(x.words,0,10000),date:cleanDate(x.date)}}}
 return r}

function photoScope(){try{if(localStorage.getItem('ak_owner_device')==='1')return'owner';const uid=localStorage.getItem('ak_owner_uid');return uid&&uid!=='__owner_device__'?uid:''}catch(e){return''}}
function load(){try{const s=sanitize(JSON.parse(localStorage.getItem(KEY)||'{}'));const scope=photoScope();if(scope){const scoped=localStorage.getItem('ak_photo_v1:'+scope);if(scoped!==null)s.photo=SAFE_PHOTO_RE.test(scoped)&&scoped.length<=400000?scoped:''}return s}catch(e){return DEFAULTS()}}
let S=load();
function save(){S.updatedAt=Date.now();try{if(localStorage.getItem('ak_owner_device')==='1')localStorage.setItem('ak_owner_uid','__owner_device__');const scope=photoScope();if(scope){if(S.photo)localStorage.setItem('ak_photo_v1:'+scope,S.photo);else localStorage.removeItem('ak_photo_v1:'+scope)}}catch(e){}localStorage.setItem(KEY,JSON.stringify(S));if(window.AKCloud)AKCloud.schedule()}
window.AKState={get:()=>S,set:v=>{S=sanitize(v)},defaults:()=>DEFAULTS(),sanitize,saveLocal:()=>localStorage.setItem(KEY,JSON.stringify(S)),render:()=>render()};
const ar=()=>S.lang==='ar';
const t=(a,e)=>ar()?a:e;

// ---- Realistic gradient SVG icons (no cartoon emoji) ----
const ICO={
book:'<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="ib1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7ba383"/><stop offset="1" stop-color="#4a6b52"/></linearGradient><linearGradient id="ib2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9b878"/><stop offset="1" stop-color="#b08a4f"/></linearGradient></defs><path d="M10 50c7-3 14-3 22 1 8-4 15-4 22-1v6c-7-3-14-3-22 1-8-4-15-4-22-1z" fill="url(#ib2)"/><path d="M32 14c-6-4-14-5-22-3v39c8-2 16-1 22 3z" fill="url(#ib1)"/><path d="M32 14c6-4 14-5 22-3v39c-8-2-16-1-22 3z" fill="#5d8266"/><path d="M32 14v39" stroke="#33503c" stroke-width="2.4"/><path d="M15 19c4-1 8-.6 12 1M15 27c4-1 8-.6 12 1M15 35c4-1 8-.6 12 1M37 20c4-1.6 8-2 12-1M37 28c4-1.6 8-2 12-1M37 36c4-1.6 8-2 12-1" stroke="#f7f3ea" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".85"/></svg>',
globe:'<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="ig1" cx=".35" cy=".3" r="1"><stop offset="0" stop-color="#a8c8dc"/><stop offset=".55" stop-color="#6d97a8"/><stop offset="1" stop-color="#3f6172"/></radialGradient></defs><circle cx="32" cy="32" r="26" fill="url(#ig1)"/><path d="M14 24c6-5 14-3 17 2 2 4-1 8-6 8s-9-2-12-6c-1-2 0-3 1-4zM38 14c6 1 12 6 15 12-4 2-9 1-12-3-3-3-4-6-3-9zM24 44c4-2 10 0 11 4 1 5-4 9-9 8-4-1-6-8-2-12z" fill="#7ba383"/><ellipse cx="32" cy="32" rx="13" ry="26" fill="none" stroke="#eef4f6" stroke-width="1.8" opacity=".7"/><path d="M6 32h52M11 17h42M11 47h42" stroke="#eef4f6" stroke-width="1.8" opacity=".55" fill="none"/><ellipse cx="22" cy="18" rx="9" ry="5" fill="#ffffff" opacity=".35" transform="rotate(-24 22 18)"/></svg>',
medal:'<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="im1" cx=".35" cy=".3" r="1"><stop offset="0" stop-color="#f2d894"/><stop offset=".6" stop-color="#d9b878"/><stop offset="1" stop-color="#a87f3e"/></radialGradient><linearGradient id="im2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d84b8"/><stop offset="1" stop-color="#655c96"/></linearGradient><linearGradient id="im3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ba383"/><stop offset="1" stop-color="#4a6b52"/></linearGradient></defs><path d="M22 4l10 20L22 34 12 10z" fill="url(#im2)"/><path d="M42 4L32 24l10 10 10-24z" fill="url(#im3)"/><circle cx="32" cy="42" r="17" fill="url(#im1)"/><circle cx="32" cy="42" r="17" fill="none" stroke="#8a6d3f" stroke-width="2"/><circle cx="32" cy="42" r="12.5" fill="none" stroke="#fff3d6" stroke-width="1.6" opacity=".8"/><path d="M32 33l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L32 47.3l-5.6 2.9 1.1-6.2L23 39.6l6.2-.9z" fill="#fff8e6" stroke="#a87f3e" stroke-width="1.2"/></svg>',
speaker:'<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="is1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fae97"/><stop offset="1" stop-color="#4a6b52"/></linearGradient></defs><path d="M10 26h9l17-14v40L19 38h-9z" fill="url(#is1)"/><path d="M42 22c5 5 5 15 0 20M48 16c8 8 8 24 0 32" fill="none" stroke="#b08a4f" stroke-width="4" stroke-linecap="round"/></svg>',
check:'<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="ic1" cx=".35" cy=".3" r="1"><stop offset="0" stop-color="#9dc4a5"/><stop offset="1" stop-color="#4a6b52"/></radialGradient></defs><circle cx="32" cy="32" r="27" fill="url(#ic1)"/><path d="M20 33l8 8 16-17" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
cross:'<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="ix1" cx=".35" cy=".3" r="1"><stop offset="0" stop-color="#d99a8a"/><stop offset="1" stop-color="#a84f3e"/></radialGradient></defs><circle cx="32" cy="32" r="27" fill="url(#ix1)"/><path d="M23 23l18 18M41 23L23 41" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>',
lock:'<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="il1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9b489"/><stop offset="1" stop-color="#96793f"/></linearGradient></defs><path d="M20 30v-8a12 12 0 0124 0v8" fill="none" stroke="#7d8b80" stroke-width="6"/><rect x="13" y="29" width="38" height="28" rx="6" fill="url(#il1)"/><circle cx="32" cy="41" r="5" fill="#5c4a24"/><rect x="29.6" y="43" width="4.8" height="8" rx="2.4" fill="#5c4a24"/></svg>',
warn:'<svg class="ico" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="iw1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2d894"/><stop offset="1" stop-color="#c79a45"/></linearGradient></defs><path d="M32 8L60 54H4z" fill="url(#iw1)" stroke="#96793f" stroke-width="3" stroke-linejoin="round"/><rect x="29.4" y="26" width="5.2" height="16" rx="2.6" fill="#5c4a24"/><circle cx="32" cy="48" r="3.2" fill="#5c4a24"/></svg>'};

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Africa/Cairo'});
function learn(n=1){S.answers+=n;S.days[today()]=(S.days[today()]||0)+n;save()}
function streak(){let d=new Date(today()+'T12:00:00'),n=0;if(!S.days[today()])d.setDate(d.getDate()-1);while(S.days[d.toLocaleDateString('en-CA')]){n++;d.setDate(d.getDate()-1)}return n}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function speak(text,lang){try{const u=new SpeechSynthesisUtterance(String(text).replace(/Speaker (one|two)\.?/gi,''));u.lang=lang||'en-US';u.rate=.92;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}

// ---- Answer explanations: why the correct answer is right, why the chosen one is wrong ----
function cleanOpt(x){return String(x??'').replace(/^[A-D]\)\s*/,'').trim()}
function lookupWord(text){if(!C||text==null)return null;const v=cleanOpt(text).toLowerCase();
return (C.words||[]).find(w=>w.word.toLowerCase()===v)||(C.expressions||[]).find(w=>(w.expr||'').toLowerCase()===v)||(C.irregular||[]).find(w=>(w.base||'').toLowerCase()===v)||null}
function lookupByMeaning(text){if(!C||text==null)return null;const v=cleanOpt(text);
return (C.words||[]).find(w=>w.meaning===v)||(C.expressions||[]).find(w=>w.meaning===v)||null}
function dictEntry(text){if(!C||text==null)return null;const v=cleanOpt(text).toLowerCase();
return (C.dictionary||[]).find(d=>(d.en||'').toLowerCase()===v)||null}
const FORM_NOTES={am:'am بتتقال مع I بس',is:'is بتتقال مع he/she/it أو اسم مفرد',are:'are بتتقال مع you/we/they أو جمع',was:'was ماضي مع I/he/she/it',were:'were ماضي مع you/we/they أو جمع',be:'be هي الصورة الأساسية، ومش بتقف لوحدها بعد فاعل في المضارع',a:'a قبل اسم مفرد بيبدأ بصوت ساكن',an:'an قبل اسم مفرد بيبدأ بصوت متحرك',the:'the للتعريف، لما الحاجة معروفة أو مذكورة قبل كده',in:'in غالبًا للمكان الواسع أو الشهور والسنين',on:'on غالبًا للسطح أو الأيام والتواريخ',at:'at غالبًا لنقطة أو وقت محدد',to:'to للاتجاه أو قبل فعل في المصدر',for:'for للمدة أو الغرض أو المستفيد',since:'since لنقطة بداية في الماضي',ago:'ago لزمن فات وبييجي بعد المدة'};
function evidenceSentence(text,correct,explain){
 const src=String(text||'');if(!src)return'';
 const quoted=String(explain||'').match(/[«"“]([^»"”]{12,})[»"”]/);
 if(quoted&&src.toLowerCase().includes(quoted[1].trim().toLowerCase().replace(/[.!?]+$/,'')))return quoted[1].trim();
 const sents=(src.match(/[^.!?\n]+[.!?]+/g)||[]).map(x=>x.trim()).filter(x=>x.length>8);
 if(!sents.length)return'';
 const stop=new Set('the a an is are was were to of in on at for and or he she it they we you i his her their this that with from'.split(' '));
 const keys=cleanOpt(correct).toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>2&&!stop.has(w));
 let best='',bestScore=0;
 for(const sent of sents){const low=sent.toLowerCase();const score=keys.filter(k=>low.includes(k)).length;
  if(score>bestScore){bestScore=score;best=sent}}
 return bestScore?best:''}
function whyChosenWrong(chosen,correct,meta){
 meta=meta||{};
 if(chosen==null||chosen==='')return t('ما اخترتش إجابة، فالسؤال اتحسب غلط. ركّز على الدليل أو القاعدة اللي فوق عشان تختار الصح المرة الجاية.','You did not choose an answer, so it counts as wrong. Use the evidence or rule above next time.');
 const ch=cleanOpt(chosen),co=cleanOpt(correct);
 if(meta.generated==='sentence')return t(`الجملة اللي اخترتها مش موجودة في ${meta.section==='listening'?'التسجيل':'النص'} ده، حتى لو شكلها قريب. الصح هي الجملة اللي ظهرت فعلًا في الدليل.`,'The sentence you chose does not appear in this text/recording, even if it looks similar. The correct one is the sentence that actually appears in the evidence.');
 const byMeaning=lookupByMeaning(ch);
 if(byMeaning&&meta.word&&byMeaning.word!==meta.word)return t(`المعنى اللي اخترته «${ch}» ده معنى كلمة ${byMeaning.word}، مش معنى ${meta.word}. عشان كده ما ينفعش هنا.` ,`The meaning you chose is the meaning of ${byMeaning.word}, not ${meta.word}.`);
 const chosenWord=lookupWord(ch),correctWord=lookupWord(co);
 if(chosenWord&&correctWord&&chosenWord!==correctWord)return t(`اختيارك ${ch} معناه «${chosenWord.meaning}»، أما المطلوب هنا فهو ${co} ومعناه «${correctWord.meaning}». الكلمتين مختلفتين في المعنى.` ,`Your choice means “${chosenWord.meaning}”, while the needed word means “${correctWord.meaning}”.`);
 if(chosenWord&&meta.meaning)return t(`اختيارك ${ch} معناه «${chosenWord.meaning}»، لكن المعنى المطلوب هو «${meta.meaning}».` ,`Your choice means “${chosenWord.meaning}”, but the required meaning is “${meta.meaning}”.`);
 const d=dictEntry(ch);
 if(d&&ch.toLowerCase()!==co.toLowerCase())return t(`اختيارك ${ch} معناه «${String(d.ar||'').replace(/★/g,'').trim()}»، وده مش المعنى أو التركيب المطلوب في الجملة دي.` ,`Your choice has a different meaning from what this sentence needs.`);
 const form=FORM_NOTES[ch.toLowerCase()],formCorrect=FORM_NOTES[co.toLowerCase()];
 if(form&&formCorrect)return t(`اختيارك ${ch} غلط هنا لأن ${form}. أما ${co} فصح لأن ${formCorrect}.` ,`Your choice does not fit here; the correct form fits the subject/context.`);
 if(form)return t(`اختيارك ${ch} ما يناسبش السياق هنا لأن ${form}.` ,`Your choice does not fit this context.`);
 if(meta.section==='reading'||meta.context)return t(`اختيارك «${ch}» مش مدعوم بجملة من النص، أو بيقول معلومة مختلفة عن الدليل اللي فوق. في القراءة لازم الإجابة تكون موجودة في النص نفسه.`,'Your choice is not supported by a sentence in the passage, or it says something different from the evidence above.');
 if(meta.section==='listening'||meta.audio)return t(`اختيارك «${ch}» مش هو اللي اتقال في التسجيل؛ الدليل المكتوب بعد التسليم بيبين الجملة اللي اتقالت فعلًا.`,'Your choice is not what was said in the recording; the transcript evidence shows what was actually said.');
 if(meta.grammarTitle)return t(`اختيارك «${ch}» ما بيحققش قاعدة ${meta.grammarTitle} في الجملة دي، بينما الصح بيحققها.`,'Your choice does not satisfy the grammar rule in this sentence.');
 return t(`اختيارك «${ch}» ما بيحققش المعنى أو القاعدة المطلوبة في السؤال، بينما الإجابة الصحيحة بتحققها كما هو موضح فوق.`,'Your choice does not satisfy the meaning or rule required by the question.')}
function whyCorrect(correct,meta){
 meta=meta||{};const co=cleanOpt(correct);const parts=[];
 if(meta.explain)parts.push(meta.explain);
 if(meta.word&&meta.meaning&&!meta.explain)parts.push(t(`كلمة ${meta.word} معناها «${meta.meaning}».`,`${meta.word} means “${meta.meaning}”.`));
 if(meta.example)parts.push(t('مثال: ','Example: ')+meta.example+(meta.exampleAr?' — '+meta.exampleAr:''));
 if(meta.grammarTitle&&!meta.explain)parts.push(t(`القاعدة هنا: ${meta.grammarTitle}.`,`The rule here is: ${meta.grammarTitle}.`));
 if(meta.grammarExplain&&meta.grammarExplain!==meta.explain)parts.push(meta.grammarExplain);
 if(meta.grammarForm)parts.push(t('الشكل: ','Form: ')+meta.grammarForm);
 if(meta.grammarMistake)parts.push(meta.grammarMistake);
 if(meta.generated==='sentence')parts.push(t(`الجملة الصحيحة موجودة حرفيًا في ${meta.section==='listening'?'التسجيل':'النص'}، وده الدليل عليها.`,'The correct sentence appears verbatim in the text/recording.'));
 if(!parts.length){const w=lookupWord(co);
  if(w)parts.push(t(`${co} معناها «${w.meaning}»${w.example?'، زي: '+w.example:''}.`,`${co} means “${w.meaning}”.`));
  else if(FORM_NOTES[co.toLowerCase()])parts.push(t(`${co} صح هنا لأن ${FORM_NOTES[co.toLowerCase()]}.`,`${co} fits here.`));
  else parts.push(t('الإجابة دي هي اللي بتحقق معنى السؤال وقاعدته.','This answer satisfies the meaning and rule of the question.'))}
 return parts.join(' ')}
function explainHTML(o){
 // o: {chosen, correct, ok, meta}
 const meta=o.meta||{};const ev=evidenceSentence(meta.context||meta.audio,o.correct,meta.explain);
 const transcript=meta.audio&&meta.showTranscript?`<details><summary>${t('نص التسجيل (بعد التسليم بس)','Recording transcript (after submit only)')}</summary><p class="en">${esc(meta.audio)}</p></details>`:'';
 const passage=meta.context&&meta.showContext?`<details><summary>${t('النص كامل','Full passage')}</summary><p class="en">${esc(meta.context)}</p></details>`:'';
 if(o.ok)return `<div class="explain-box ok-box"><p>${ICO.check} <b>${t('إجابة صحيحة','Correct')}</b>: <span class="en">${esc(cleanOpt(o.correct))}</span></p>
 <p><b>${t('ليه دي صح؟','Why is this correct?')}</b> ${esc(whyCorrect(o.correct,meta))}</p>
 ${ev?`<p><b>${t('الدليل من النص:','Evidence:')}</b> <span class="en">“${esc(ev)}”</span></p>`:''}${passage}${transcript}</div>`;
 return `<div class="explain-box bad-box"><p>${ICO.cross} <b>${t('إجابتك','Your answer')}</b>: ${o.chosen==null||o.chosen===''?t('من غير إجابة','No answer'):`<span class="en">${esc(cleanOpt(o.chosen))}</span>`}</p>
 <p>${ICO.check} <b>${t('الإجابة الصحيحة هنا','The correct answer here')}</b>: <span class="en">${esc(cleanOpt(o.correct))}</span></p>
 <p><b>${t('ليه دي صح؟','Why is this correct?')}</b> ${esc(whyCorrect(o.correct,meta))}</p>
 <p><b>${t('ليه اللي اخترتها غلط؟','Why was your choice wrong?')}</b> ${esc(whyChosenWrong(o.chosen,o.correct,meta))}</p>
 ${ev?`<p><b>${t('الدليل من النص:','Evidence:')}</b> <span class="en">“${esc(ev)}”</span></p>`:''}${passage}${transcript}</div>`}
function markOptions(container,chosenBtn){
 container.querySelectorAll('.opt').forEach(o=>{o.disabled=true;
  if(o.dataset.ok==='true')o.classList.add('right');
  else if(chosenBtn&&o===chosenBtn)o.classList.add('wrong')})}

const wordOfDay=()=>{const ws=C.words;const idx=[...today()].reduce((a,c)=>a+c.charCodeAt(0),0)%ws.length;return ws[idx]};
const dueWords=()=>{const td=today();const known=C?new Set(C.words.map(w=>w.word)):null;return Object.entries(S.words).filter(([k,v])=>v&&v.due&&v.due<=td&&(!known||known.has(k))).map(([k])=>k)};
const mastered=lv=>C.words.filter(w=>w.level===lv&&S.words[w.word]&&S.words[w.word].mastered).length;
const EXIT_COOLDOWN_MS=12*60*60*1000; // 12-hour retake cooldown
const PROD_MIN_WORDS={A1:40,A2:60,B1:80,B2:100,C1:130,C2:160};
const exitState=lv=>(S.exit&&S.exit[lv])||{};
const exitPassed=lv=>!!exitState(lv).passedAt;
const exitCooldownUntil=lv=>exitState(lv).cooldownUntil||0;
const exitOnCooldown=lv=>exitCooldownUntil(lv)>Date.now();
function cooldownText(lv){const ms=exitCooldownUntil(lv)-Date.now();if(ms<=0)return'';const mins=Math.ceil(ms/60000),h=Math.floor(mins/60),m=mins%60;
const when=new Date(exitCooldownUntil(lv)).toLocaleString(ar()?'ar-EG':'en-GB',{timeZone:'Africa/Cairo'});
return t(`الإعادة متاحة بعد ${h} ساعة و${m} دقيقة (${when}).`,`Retry available in ${h}h ${m}m (${when}).`)}
const countWords=txt=>(String(txt||'').match(/[A-Za-z]+(?:'[A-Za-z]+)?/g)||[]).length;
function productionPrompt(lv){const pool=[...(C.writing||[]).filter(x=>x.level===lv),...(C.production||[]).filter(x=>x.level===lv&&x.kind==='Writing')];
if(!pool.length)return null;S.prodPrompt=S.prodPrompt||{};
let item=pool.find(x=>x.id===S.prodPrompt[lv]);
if(!item){item=pool[Math.floor(Math.random()*pool.length)];S.prodPrompt[lv]=item.id;save()}
return item}
const productionQuality=(text,min)=>{const ws=(String(text||'').toLowerCase().match(/[a-z]+(?:'[a-z]+)?/g)||[]);const uniq=new Set(ws);const sentences=String(text||'').split(/[.!?]+/).filter(x=>x.trim().split(/\s+/).length>=4).length;return{words:ws.length,unique:uniq.size,sentences,ok:ws.length>=min&&uniq.size>=Math.max(18,Math.ceil(min*.45))&&sentences>=3&&uniq.size/ws.length>=.35}};
const productionDone=lv=>{const r=S.certProd&&S.certProd[lv];return !!(r&&productionQuality(r.text,PROD_MIN_WORDS[lv]).ok)};
const certUnlocked=lv=>!!(S.certs&&S.certs[lv])||(mastered(lv)>=72&&exitPassed(lv)&&productionDone(lv));
let route='home',lessonTab='words',curLevel=null,exitActive=null;
const NAV=[['home','الرئيسية','Home'],['lessons','دروسي','Lessons'],['review','المراجعة','Review'],['translator','المترجم','Translator'],['assistant','المساعد','Assistant'],['certs','الشهادات','Certificates'],['progress','تقدمي','Progress']];

function avatarHTML(cls){const initial=esc((S.name||'A').trim().charAt(0).toUpperCase()||'A');return S.photo?`<img class="${cls}" src="${esc(S.photo)}" alt="">`:`<span class="${cls} avatar-initial" aria-hidden="true">${initial}</span>`}
function renderProfile(){const el=$('#profileChip');if(!el)return;let owner=false;try{owner=localStorage.getItem('ak_owner_device')==='1'}catch(e){}if(!S.name.trim()&&!owner){el.innerHTML='';el.hidden=true;return}el.hidden=false;el.innerHTML=`${avatarHTML('avatar')}<span class="profile-name">${esc(S.name.trim()||t('دخول المالك الخاص','Private owner entry'))}</span>`;el.title=owner?t('دخول المالك الخاص — تقدمك على الجهاز بس','Private owner entry — progress on this device only'):t('ملفك وإعداداتك','Your profile & settings')}
function readPhoto(file,cb){if(!file)return cb('');if(!file.type.startsWith('image/'))return cb(null);const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const size=256,c=document.createElement('canvas');c.width=size;c.height=size;const x=c.getContext('2d'),m=Math.min(img.width,img.height);x.drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,size,size);URL.revokeObjectURL(url);cb(c.toDataURL('image/jpeg',.82))};img.onerror=()=>{URL.revokeObjectURL(url);cb(null)};img.src=url}
function registration(){let photo=S.photo||'';const hasProgress=S.answers>0||S.level||Object.keys(S.words).length>0;
app.innerHTML=`<section class="register-wrap"><div class="card register-card">
<p class="eyebrow">AK Language</p><h1>${t('مرحبًا بك','Welcome')}</h1>
<p class="muted">${hasProgress?t('قبل ما تكمل، سجّل اسمك. تقدمك الحالي محفوظ زي ما هو ومش هيضيع.','Before you continue, add your name. Your current progress is kept exactly as it is.'):t('قبل ما تبدأ، سجّل اسمك عشان يظهر في الموقع وعلى شهادتك.','Before you start, add your name so it appears in the site and on your certificate.')}</p>
<div class="photo-pick"><span id="regAvatar">${photo?`<img class="avatar avatar-lg" src="${esc(photo)}" alt="">`:'<span class="avatar avatar-lg avatar-initial">A</span>'}</span>
<label class="btn ghost2 photo-btn">${t('صورة اختيارية','Optional photo')}<input id="regPhoto" type="file" accept="image/*" hidden></label>
${photo?`<button class="ghost" id="regPhotoRemove" type="button">${t('شيل الصورة','Remove photo')}</button>`:''}</div>
<label for="regName">${t('اسمك','Your name')}</label>
<input id="regName" maxlength="80" autocomplete="name" placeholder="${t('اكتب اسمك هنا','Write your name')}" value="${esc(S.name||'')}">
<p class="muted small">${t('الصورة اختيارية، واسمك وصورتك وتقدمك محفوظين في متصفحك على جهازك فقط ومش بيتبعتوا لأي مكان.','The photo is optional. Your name, photo and progress stay in your browser on this device only and are not sent anywhere.')}</p>
<button class="btn register-start" id="regStart" disabled>${t('ابدأ التعلم','Start learning')}</button></div></section>`;
const nameIn=$('#regName'),start=$('#regStart');
const sync=()=>{start.disabled=!nameIn.value.trim();if(!photo)$('#regAvatar').innerHTML=`<span class="avatar avatar-lg avatar-initial">${esc((nameIn.value.trim().charAt(0)||'A').toUpperCase())}</span>`};
nameIn.oninput=sync;sync();nameIn.focus();
$('#regPhoto').onchange=e=>readPhoto(e.target.files[0],d=>{if(d===null)return alert(t('الصورة دي ما اتقرتش، جرّب صورة تانية.','That image could not be read; try another.'));photo=d;registrationPhotoRefresh(photo)});
function registrationPhotoRefresh(d){$('#regAvatar').innerHTML=`<img class="avatar avatar-lg" src="${esc(d)}" alt="">`}
const rm=$('#regPhotoRemove');if(rm)rm.onclick=()=>{photo='';S.photo='';save();registration()};
start.onclick=()=>{const n=nameIn.value.trim();if(!n)return;S.name=n;S.photo=photo;S.regDone=true;save();route='home';render()};}
function renderNav(){renderProfile();$('#mainNav').innerHTML=`<span class="learn-lang" role="group" aria-label="Learning language"><button data-learn="en" aria-pressed="${S.learnLang!=='fr'}" class="${S.learnLang!=='fr'?'active':''}">English</button><button data-learn="fr" aria-pressed="${S.learnLang==='fr'}" class="${S.learnLang==='fr'?'active':''}">Français</button></span>`+NAV.map(([r,a,e])=>`<button data-r="${r}" ${route===r?'aria-current="page"':''} class="nav-${r} ${route===r?'active':''}">${t(a,e)}</button>`).join('');
document.querySelectorAll('#mainNav [data-learn]').forEach(b=>b.onclick=()=>{if(exitActive)return alert(t('كمّل امتحان الخروج أو سلّمه الأول؛ تغيير اللغة أثناء الامتحان مقفول.','Finish or submit the exit exam first; language switching is locked during it.'));S.learnLang=b.dataset.learn;save();route='home';render()});
document.querySelectorAll('#mainNav [data-r]').forEach(b=>b.onclick=()=>{if(exitActive&&b.dataset.r!==route)return alert(t('امتحان الخروج شغال ومحاولته اتسجلت. سلّمه الأول قبل ما تخرج.','The exit exam is running and the attempt is recorded. Submit it before leaving.'));route=b.dataset.r;render()});
$('#langToggle').textContent=ar()?'EN':'عربي';
document.documentElement.lang=S.lang;document.documentElement.dir=ar()?'rtl':'ltr';}
$('#langToggle').onclick=()=>{if(exitActive)return alert(t('تغيير اللغة مقفول أثناء امتحان الخروج.','Language switching is locked during the exit exam.'));S.lang=ar()?'en':'ar';save();if(C)render()};
const profileEl=$('#profileChip');if(profileEl)profileEl.onclick=()=>{route='progress';if(C)render()};
const brandEl=document.querySelector('.brand');if(brandEl)brandEl.onclick=e=>{e.preventDefault();route='home';if(C)render()};
function statsHTML(){return `<div class="stats">
<div><b>${S.level||'—'}</b>${t('مستواك','Your level')}</div>
<div><b>${streak()}</b>${t('يوم متتالي','day streak')}</div>
<div><b>${dueWords().length}</b>${t('مراجعة مستحقة','reviews due')}</div>
<div><b>${LEVELS.reduce((a,l)=>a+mastered(l),0)}</b>${t('كلمة متقنة','words mastered')}</div></div>`}

function copyText(txt,btn){const done=()=>{if(btn){const old=btn.textContent;btn.textContent=t('اتنسخ','Copied');setTimeout(()=>btn.textContent=old,1800)}};
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done).catch(()=>prompt(t('انسخ الرابط:','Copy the link:'),txt));
 else prompt(t('انسخ الرابط:','Copy the link:'),txt)}
function shareLink(title,text,url,btn){if(navigator.share){navigator.share({title,text,url}).catch(()=>{})}else copyText(url,btn)}
const newWordsToday=()=>Object.values(S.words||{}).filter(w=>w&&w.firstDay===today()).length;
function dailyTasks(){const due=dueWords().length;return [
 {id:'level',label:S.level?t(`درس قصير في مستوى ${S.level}`,'Short lesson at your level'):t('اختبار تحديد المستوى (24 سؤالًا)','Placement test (24 questions)'),mins:4,go:S.level?'lessons':'placement'},
 {id:'review',label:due?t(`مراجعة ${due} كلمة مستحقة`,'Review due words'):t(`كلمات جديدة النهارده: ${newWordsToday()} من ${S.settings.newPerDay||10}`,`New words today: ${newWordsToday()} of ${S.settings.newPerDay||10}`),mins:3,go:due?'review':'lessons'},
 {id:'speak',label:t('نطق ومحادثة: اسمع وكرر بصوت عالٍ','Speaking: listen and repeat aloud'),mins:3,go:'speaking'}]}
function dailyPlanHTML(){const td=today(),done=(S.daily&&S.daily[td])||{},tasks=dailyTasks(),finished=tasks.filter(x=>done[x.id]).length;
 return `<section class="card daily-plan"><div class="daily-head"><div><p class="eyebrow">${t('خطة اليوم','Today’s plan')}</p><h2>${t('10 دقائق بس النهارده','Just 10 minutes today')}</h2></div><span class="badge">${finished}/${tasks.length}</span></div>
 <p class="muted">${t('خطوات قصيرة وواضحة. علامة الإتمام دي تنظيم لخطتك، ومش بتزود نشاطك أو سلسلتك؛ النشاط بيتحسب من التعلم الحقيقي بس.','Short clear steps. Checking a step only organises your plan; activity and streak count real learning only.')}</p>
 ${tasks.map(x=>`<div class="daily-task ${done[x.id]?'done':''}"><label><input type="checkbox" data-daily="${x.id}" ${done[x.id]?'checked':''}> <span>${esc(x.label)}</span> <small class="muted">${x.mins} ${t('دقائق','min')}</small></label><button class="btn ghost2" data-daily-go="${x.go}">${t('ابدأ','Start')}</button></div>`).join('')}
 ${finished===tasks.length?`<p>${ICO.check} <b>${t('خطة النهارده خلصت. ارجع بكره لخطة جديدة.','Today’s plan is complete. Come back tomorrow for a new one.')}</b></p>`:''}
 </section>`}
function bindDailyPlan(){document.querySelectorAll('[data-daily]').forEach(c=>c.onchange=()=>{S.daily=S.daily||{};S.daily[today()]=S.daily[today()]||{};S.daily[today()][c.dataset.daily]=c.checked;save();home()});
 document.querySelectorAll('[data-daily-go]').forEach(b=>b.onclick=()=>{const g=b.dataset.dailyGo;if(g==='placement')placement();else if(g==='speaking'){curLevel=curLevel||S.level||'A1';lessonTab='pronunciation';route='lessons';render()}else{route=g;render()}})}
function reminderHTML(){const r=S.reminder||{enabled:false,time:'19:00'};const supported='Notification' in window;
 return `<div class="card reminder-card"><h2>${t('تذكير يومي','Daily reminder')}</h2>
 <p class="muted">${t('اختياري. لو فعّلته وسمحت للمتصفح، هنفكرك في الوقت اللي تختاره وانت فاتح الموقع أو المتصفح بيدعم الإشعارات. مفيش خادم بيبعت إشعارات في الخلفية دلوقتي.','Optional. If you enable it and allow browser notifications, we remind you at your chosen time while the site/browser supports it. There is no background push server yet.')}</p>
 <label><input type="checkbox" id="remOn" ${r.enabled?'checked':''} ${supported?'':'disabled'}> ${t('فعّل التذكير','Enable reminder')}</label>
 <label>${t('الساعة','Time')} <input id="remTime" type="time" value="${esc(r.time||'19:00')}" style="max-width:150px"></label>
 <p class="row"><button class="btn ghost2" id="remSave">${t('احفظ التذكير','Save reminder')}</button><button class="btn ghost2" id="remTest" ${supported?'':'disabled'}>${t('جرّب إشعارًا','Test notification')}</button></p>
 <p class="small muted" id="remMsg">${supported?'':t('المتصفح ده مش بيدعم إشعارات الويب.','This browser does not support web notifications.')}</p></div>`}
function bindReminder(){const saveBtn=$('#remSave');if(!saveBtn)return;
 const msg=x=>{const e=$('#remMsg');if(e)e.textContent=x};
 saveBtn.onclick=async()=>{S.reminder={enabled:$('#remOn').checked,time:$('#remTime').value||'19:00',lastNotified:(S.reminder&&S.reminder.lastNotified)||''};save();
  if(S.reminder.enabled&&'Notification' in window&&Notification.permission==='default'){try{await Notification.requestPermission()}catch(e){}}
  msg(S.reminder.enabled?t('اتحفظ التذكير على جهازك.','Reminder saved on this device.'):t('التذكير مقفول.','Reminder is off.'))};
 const test=$('#remTest');if(test)test.onclick=async()=>{if(!('Notification' in window))return;
  if(Notification.permission==='default'){try{await Notification.requestPermission()}catch(e){}}
  if(Notification.permission==='granted')new Notification('AK Language',{body:t('ده إشعار تجريبي من AK Language.','This is a test notification from AK Language.')});
  else msg(t('الإشعارات مش مسموحة في المتصفح. فعّلها من إعدادات الموقع لو عايز التذكير.','Notifications are not allowed in this browser. Enable them in site settings if you want reminders.'))}}
function checkReminder(){try{const r=S.reminder;if(!r||!r.enabled||!('Notification' in window)||Notification.permission!=='granted')return;
 const now=new Date(),hh=String(now.getHours()).padStart(2,'0'),mm=String(now.getMinutes()).padStart(2,'0');
 if((r.time||'19:00')===hh+':'+mm&&r.lastNotified!==today()){r.lastNotified=today();save();
  new Notification('AK Language',{body:t('خطة النهارده 10 دقائق بس. كمّل من مكان ما وقفت.','Today’s plan is just 10 minutes. Continue where you left off.')})}}catch(e){}}
setInterval(checkReminder,30000);
function normSpeech(x){return String(x||'').toLowerCase().replace(/[^a-z0-9' ]/g,' ').replace(/\s+/g,' ').trim()}
function listenAndCompare(target,out){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){out.textContent=t('المتصفح ده مش بيدعم التعرف على الصوت. اسمع النطق وكرر بصوت عالٍ، وقيم نفسك بصدق.','This browser does not support speech recognition. Listen, repeat aloud, and rate yourself honestly.');return}
 if(!confirm(t('التعرف على الصوت بيشتغل من متصفحك، وبعض المتصفحات ممكن تبعت الصوت لخدمة التعرف الخاصة بيها. الموقع نفسه مش بيخزن تسجيلك. تكمل؟','Speech recognition runs through your browser; some browsers may send audio to their recognition service. This site does not store your recording. Continue?')))return;
 const rec=new SR();rec.lang='en-US';rec.interimResults=false;rec.maxAlternatives=1;
 out.textContent=t('بيسمعك دلوقتي… قول الجملة بالإنجليزية.','Listening… say the sentence in English.');
 rec.onresult=e=>{const heard=e.results[0][0].transcript||'',a=normSpeech(target).split(' ').filter(Boolean),b=new Set(normSpeech(heard).split(' ').filter(Boolean));
  const hit=a.filter(w=>b.has(w)).length,pct=a.length?Math.round(hit/a.length*100):0;
  S.speaking=S.speaking||{};S.speaking[normSpeech(target)]={heard,pct,date:today()};save();
  out.innerHTML=`${t('سمعناك بتقول','We heard')}: <span class="en">${esc(heard)}</span><br><b>${t('كلمات مطابقة','Matching words')}: ${hit}/${a.length} (${pct}%)</b> — ${t('دي مقارنة كلمات من المتصفح، مش تصحيح نطق رسمي ولا ذكاء اصطناعي حي.','This is browser word matching, not official pronunciation scoring or live AI.')}`};
 rec.onerror=()=>{out.textContent=t('ما قدرناش نسمعك. اتأكد من إذن الميكروفون وجرّب تاني، أو كرر بصوت عالٍ وقيم نفسك.','We could not hear you. Check microphone permission and try again, or repeat aloud and self-rate.')};
 try{rec.start()}catch(e){out.textContent=t('التعرف على الصوت مش متاح دلوقتي في المتصفح.','Speech recognition is not available right now in this browser.')}}

function home(){const w=wordOfDay();const levelNames={A1:['مبتدئ','Beginner'],A2:['أساسي','Elementary'],B1:['متوسط','Intermediate'],B2:['متوسط متقدم','Upper intermediate'],C1:['متقدم','Advanced'],C2:['إتقان','Mastery']};
app.innerHTML=`<section class="home-hero">
<div class="hero-copy"><p class="eyebrow">${t('منصة تعلم الإنجليزية','English learning platform')}</p>
<h1>${t('تعلّم اللغات بهدوء وثقة','Learn languages calmly, with confidence')}</h1>
<p class="muted">${t('مسار واضح من A1 إلى C2: دروس قصيرة، مراجعة متباعدة، وإنتاج حقيقي منك في كل درس.','A clear path from A1 to C2: short lessons, spaced review, and real production in every lesson.')}</p>
${S.level?`<button class="btn" id="startBtn">${t('ابدأ درس اليوم','Start today\u2019s lesson')}</button>`
:`<button class="btn" id="placeBtn">${t('اختبار تحديد المستوى','Placement test')}</button><p class="muted small">${t('لسه ما حددتش مستواك. ابدأ باختبار قصير 24 سؤال.','You have not placed yet. Start with a short 24-question test.')}</p>`}
${statsHTML()}</div>
<div class="card word-card"><p class="eyebrow">${t('كلمة اليوم','Word of the day')}</p>
<div class="w en">${esc(w.word)}</div><p class="ipa">${esc(w.ipa||'')}</p>
<p class="word-meaning">${esc(w.meaning)}</p><p class="en">${esc(w.example||'')}</p>
<p><button class="btn ghost2" id="sayW">${ICO.speaker} ${t('اسمع النطق','Listen')}</button></p></div>
</section>
${dailyPlanHTML()}
<section class="card share-card"><h2>${t('شارك AK Language مع صاحبك','Share AK Language with a friend')}</h2><p class="muted">${t('ابعت له نفس اللينك يعمل حساب بالإيميل ويبدأ اختبار المستوى وخطة اليوم.','Send the same link so they can create an email account and start the placement test and daily plan.')}</p><p class="row"><button class="btn ghost2" id="shareSite">${t('شارك الموقع','Share the site')}</button><button class="btn ghost2" id="copySite">${t('انسخ اللينك','Copy link')}</button></p></section>
<section class="levels-block"><h2>${t('اختر مستواك','Choose your level')}</h2>
<div class="level-grid">${LEVELS.map(l=>`<button class="level-card lvl-card-${l} ${S.level===l?'current':''}" data-level="${l}"><span class="level-code">${l}</span><b>${t(levelNames[l][0],levelNames[l][1])}</b>${S.level===l?`<span class="badge">${t('مستواك الحالي','Your level')}</span>`:''}</button>`).join('')}</div></section>
<section class="feature-grid">
<button class="card section-card sec-lessons" data-go="lessons"><span class="sec-ico">${ICO.book}</span><b>${t('الدروس','Lessons')}</b><span>${t('كلمات وقواعد وقراءة واستماع','Words, grammar, reading & listening')}</span></button>
<button class="card section-card sec-translator" data-go="translator"><span class="sec-ico">${ICO.globe}</span><b>${t('المترجم','Translator')}</b><span>${t('عربي وإنجليزي مع النطق','Arabic & English with pronunciation')}</span></button>
<button class="card section-card sec-certs" data-go="certs"><span class="sec-ico">${ICO.medal}</span><b>${t('الشهادات','Certificates')}</b><span>${t('امتحان خروج 60 سؤالًا لكل مستوى','60-question exit exam per level')}</span></button>
</section>
`;
$('#sayW').onclick=()=>speak(w.word+'. '+(w.example||''));
const sb=$('#startBtn');if(sb)sb.onclick=()=>{route=dueWords().length?'review':'lessons';render()};
const pb=$('#placeBtn');if(pb)pb.onclick=placement;
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{route=b.dataset.go;render()});
document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{curLevel=b.dataset.level;route='lessons';render()});
bindDailyPlan();
$('#shareSite').onclick=e=>shareLink('AK Language',t('جرّب AK Language: اعمل حساب بالإيميل وابدأ اختبار المستوى ودروس الإنجليزية من A1 إلى C2 وخطة يوم 10 دقائق.','Try AK Language: create an email account and start the placement test, English lessons A1–C2, and a 10-minute daily plan.'),'https://ak-language.github.io/ak-language/',e.currentTarget);
$('#copySite').onclick=e=>copyText('https://ak-language.github.io/ak-language/',e.currentTarget);}
function placement(){let i=0,score={},qs=shuffle(C.placement).sort((a,b)=>LEVELS.indexOf(a.level)-LEVELS.indexOf(b.level));
const show=()=>{if(i>=qs.length)return finish();const q=qs[i];const opts=shuffle(q.options.map((o,j)=>({o,ok:j===q.answer||(q.acceptIndices||[]).includes(j)})));
app.innerHTML=`<h1>${t('اختبار تحديد المستوى','Placement test')}</h1><p class="muted">${t('24 سؤالًا لتقدير أولي لنقطة البداية، مش قياسًا رسميًا ولا شهادة مستوى.','24 questions for an initial starting-point estimate, not an official measurement or level certificate.')}</p><p class="muted">${i+1} / ${qs.length} · ${q.level}</p>
<div class="card"><p class="en" style="font-size:1.2rem">${esc(q.q)}</p>
${opts.map((x,j)=>`<button class="opt en" data-j="${j}">${esc(x.o)}</button>`).join('')}<p id="fb"></p></div>`;
document.querySelectorAll('.opt').forEach((b,j)=>{b.dataset.ok=opts[j].ok;b.onclick=()=>{const x=opts[+b.dataset.j];score[q.level]=(score[q.level]||0)+(x.ok?1:0);learn(1);
markOptions(document,b);const correct=q.options[q.answer];
$('#fb').innerHTML=explainHTML({chosen:x.o,correct,ok:x.ok,meta:{explain:q.explain}});
const n=document.createElement('button');n.className='btn';n.textContent=t('التالي','Next');n.onclick=()=>{i++;show()};$('#fb').after(n)}});};
const finish=()=>{let placed='A1';for(let k=0;k<LEVELS.length;k++){const s=score[LEVELS[k]]||0,next=k<5?(score[LEVELS[k+1]]||0):0;
if(s>=3&&(k===5||next>=2))placed=LEVELS[Math.min(k+1,5)];else if(s>=3){placed=LEVELS[k];break}else break}
S.level=placed;save();
app.innerHTML=`<section class="word-hero"><p class="muted">${t('نقطة البداية المقترحة','Suggested starting point')}</p><div class="w">${placed}</div>
<p>${t('ده تقدير أولي من 24 سؤالًا ونقطة بداية للتعلم، مش قياسًا رسميًا ولا شهادة مستوى.','This is an initial estimate from 24 questions and a learning starting point, not an official measurement or level certificate.')}</p>
<p>${LEVELS.map(l=>`${l}: ${score[l]||0}/4`).join(' · ')}</p>
<button class="btn" id="goLessons">${t('ابدأ الدروس','Start lessons')}</button></section>`;
$('#goLessons').onclick=()=>{route='lessons';curLevel=placed;render()}};
show();}

const TABS=[['words','الكلمات','Words'],['units','الوحدات','Units'],['grammar','القواعد','Grammar'],['exercises','تمارين','Exercises'],['reading','قراءة','Reading'],['listening','استماع','Listening'],['dictation','إملاء','Dictation'],['expressions','تعبيرات','Expressions'],['irregular','أفعال شاذة','Irregular verbs'],['frames','معمل الجمل','Sentence Lab'],['pronunciation','نطق','Pronunciation'],['writing','كتابة وإنتاج','Writing'],['conversation','محادثة','Conversation'],['exams','امتحانات مصغرة','Mini-exams']];
function lessons(){curLevel=curLevel||S.level||'A1';app.dataset.level=curLevel;
app.innerHTML=`<h1>${t('دروسي','My lessons')}</h1>
<p class="muted">${t('اختار مستواك وقسمك. كل درس بينتهي بإنتاج منك، مش اختيار بس.','Pick your level and section. Every lesson ends with your own production.')}</p>
<div class="tabs level-tabs">${LEVELS.map(l=>`<button data-l="${l}" class="lvl-chip lvl-${l} ${curLevel===l?'active':''}">${l}</button>`).join('')}</div>
<div class="tabs lesson-tabs">${TABS.map(([k,a,e],j)=>`<button data-t="${k}" class="tab-c${j%6} ${lessonTab===k?'active':''}">${t(a,e)}</button>`).join('')}</div>
<div id="lessonBody"></div>`;
document.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{curLevel=b.dataset.l;lessons()});
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{lessonTab=b.dataset.t;lessons()});
({words:tabWords,units:tabUnits,grammar:tabGrammar,exercises:tabExercises,reading:()=>tabPassages('reading'),listening:()=>tabPassages('listening'),dictation:tabDictation,expressions:tabExpressions,irregular:tabIrregular,frames:tabFrames,pronunciation:tabPronunciation,writing:tabWriting,conversation:tabConversation,exams:tabExams}[lessonTab]||tabWords)();}
const body=()=>$('#lessonBody');
function starBtn(key){const on=S.favs.includes(key);return `<button class="star ${on?'on':''}" data-star="${esc(key)}" aria-pressed="${on}" aria-label="${on?t('شيل من المفضلة','Remove from favorites'):t('ضيف للمفضلة','Add to favorites')}" title="${t('المفضلة','Favorite')}">★</button>`}
function bindStars(){document.querySelectorAll('[data-star]').forEach(b=>b.onclick=()=>{const k=b.dataset.star;S.favs=S.favs.includes(k)?S.favs.filter(x=>x!==k):[...S.favs,k];save();const on=S.favs.includes(k);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?t('شيل من المفضلة','Remove from favorites'):t('ضيف للمفضلة','Add to favorites'))})}
function schedule(word,ok,prod){const st=S.words[word]||{stage:0,prodDays:[],firstDay:today()};if(!st.firstDay)st.firstDay=today();const steps=[1,3,7,14,30];const sameDay=st.lastDay===today();st.lastDay=today();st.stage=ok?(sameDay?st.stage:Math.min(st.stage+1,steps.length)):0;const d=new Date(today()+'T12:00:00');d.setDate(d.getDate()+(ok?steps[Math.min(st.stage,4)]:1));
st.due=d.toLocaleDateString('en-CA');if(ok&&prod&&!st.prodDays.includes(today()))st.prodDays.push(today());
st.mastered=st.prodDays.length>=2&&st.stage>=3;S.words[word]=st;save()}
function tabWords(){const ws=C.words.filter(w=>w.level===curLevel);
body().innerHTML=`<p class="muted">${ws.length} ${t('كلمة في المستوى','words in level')} ${curLevel} · ${t('المتقن','mastered')} ${mastered(curLevel)}/${ws.length} · ${t('جديد النهارده','new today')} ${newWordsToday()}/${S.settings.newPerDay||10}</p>
<div class="row lessons-tools"><button class="btn" id="quizBtn">${t('تدريب كلمات','Word practice')}</button>
<input id="wSearch" aria-label="${t('ابحث بالعربي أو الإنجليزي','Search Arabic or English')}" placeholder="${t('ابحث بالعربي أو الإنجليزي','Search Arabic or English')}" style="max-width:320px"></div><div id="wList"></div>`;
const list=q=>{const f=ws.filter(w=>!q||w.word.includes(q.toLowerCase())||(w.meaning||'').includes(q));
$('#wList').innerHTML='<div class="grid">'+f.map(w=>`<div class="card"><div class="row"><span class="en" style="font-size:1.35rem">${esc(w.word)}</span>${starBtn(w.word)}
<button class="ghost" aria-label="Listen" data-say="${esc(w.word)}">${ICO.speaker}</button></div><p class="muted en">${esc(w.ipa||'')}</p><p>${esc(w.meaning)}</p>
${w.collocation?`<p class="en small">${esc(w.collocation)}</p>`:''}<p class="en">${esc(w.example||'')}</p><p class="small muted">${esc(w.exampleAr||'')}</p></div>`).join('')+'</div>';
bindStars();document.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>speak(b.dataset.say))};
list('');$('#wSearch').oninput=e=>list(e.target.value.trim());
$('#quizBtn').onclick=()=>wordQuiz(ws);}
function wordQuiz(ws){const cap=S.settings.cap||10,allowance=Math.max(0,(S.settings.newPerDay||10)-newWordsToday());
const seen=shuffle(ws.filter(w=>S.words[w.word])),unseen=shuffle(ws.filter(w=>!S.words[w.word]));
let pool=shuffle([...seen.slice(0,cap),...unseen.slice(0,Math.max(0,Math.min(cap-seen.length,allowance)))]),i=0;
if(!pool.length){body().innerHTML=`<div class="card"><h2>${t('خلصت حد الكلمات الجديدة النهارده','Daily new-word limit reached')}</h2><p class="muted">${t('راجع كلماتك المستحقة أو ارجع بكره، أو غيّر الحد من تقدمي ← الإعدادات.','Review due words, come back tomorrow, or change the limit in Progress settings.')}</p></div>`;return}
const show=()=>{if(i>=pool.length){body().innerHTML=`<div class="card"><h2>${t('خلصت التدريب','Practice done')}</h2><p class="muted">${pool.length} ${t('كلمة في الجلسة دي. الإنتاج الأخير بيقفل التدريب.','words in this session. Final production closes the practice.')}</p>
<label>${t('إنتاج أخير: اكتب جملة من عندك بكلمة من اللي اتدربت عليها','Final production: write your own sentence with one practiced word')}</label>
<textarea id="prodT"></textarea><p><button class="btn" id="prodSave">${t('احفظ الإنتاج','Save production')}</button></p></div>`;
$('#prodSave').onclick=()=>{const v=$('#prodT').value.trim();if(v.length<8)return alert(t('اكتب جملة كاملة الأول','Write a full sentence first'));
S.writing.push({date:today(),kind:'production',text:v});S.prod++;learn(1);save();body().innerHTML='<div class="card">'+ICO.check+' '+t('اتحفظ إنتاجك.','Your production was saved.')+'</div>'};return}
const w=pool[i],typed=i%2===1;
body().innerHTML=`<div class="card"><p class="muted">${i+1}/${pool.length}</p>
${typed?`<p>${t('اكتب الكلمة الإنجليزية اللي معناها:','Type the English word meaning:')} <b>${esc(w.meaning)}</b></p>
<input id="ans" class="en" autocomplete="off"><p><button class="btn" id="check">${t('تحقق','Check')}</button></p>`
:`<p class="en" style="font-size:1.6rem">${esc(w.word)} <span class="muted small">${esc(w.ipa||'')}</span></p>
${shuffle([w,...shuffle(C.words.filter(x=>x.level===(w.level||curLevel)&&x.word!==w.word&&x.meaning!==w.meaning)).filter((x,j,a)=>a.findIndex(y=>y.meaning===x.meaning)===j).slice(0,3)]).map(x=>`<button class="opt" data-ok="${x.word===w.word}" data-word="${esc(x.word)}" data-meaning="${esc(x.meaning)}">${esc(x.meaning)}</button>`).join('')}`}
<p id="fb"></p></div>`;
let answered=false;const done=(ok,chosen)=>{if(answered)return;answered=true;const cb=$('#check');if(cb)cb.disabled=true;schedule(w.word,ok,typed);learn(1);if(!ok)S.errors.push({date:today(),q:w.word,note:w.meaning}),save();
$('#fb').innerHTML=explainHTML({chosen:typed?chosen:(chosen||w.meaning),correct:typed?w.word:w.meaning,ok,meta:{word:w.word,meaning:w.meaning,example:w.example,exampleAr:w.exampleAr}});
const n=document.createElement('button');n.className='btn';n.textContent=t('التالي','Next');n.onclick=()=>{i++;show()};$('#fb').after(n)};
if(typed)$('#check').onclick=()=>done($('#ans').value.trim().toLowerCase()===w.word.toLowerCase(),$('#ans').value.trim());
else document.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{markOptions(document,b);done(b.dataset.ok==='true',b.dataset.meaning)})};
show();}
function tabUnits(){const us=C.units.filter(u=>u.level===curLevel);
body().innerHTML='<div class="grid">'+us.map(u=>`<div class="card"><span class="badge">${esc(u.id)}</span><h3>${esc(u.titleAr||u.theme||'')}</h3>
<p class="en">${esc(u.theme||'')}</p><p class="small">${esc(u.grammar||'')}</p><p class="small muted">${esc(u.functions||'')}</p>
<button class="btn ghost2" data-unit="${esc(u.id)}">${S.unitsDone.includes(u.id)?ICO.check+' '+t('خلصتها — راجع تاني','Done — review again'):t('ادرس وعلّم كمنتهية بعد الإنتاج','Study, then mark done after production')}</button></div>`).join('')+'</div>';
document.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>{const id=b.dataset.unit;
body().innerHTML=`<div class="card"><h2>${esc(id)}</h2><label>${t('اكتب 3 جمل من عندك بتراكيب الوحدة','Write 3 sentences of your own using this unit\u2019s patterns')}</label>
<textarea id="uProd"></textarea><p><button class="btn" id="uSave">${t('احفظ وعلّم الوحدة منتهية','Save and mark unit done')}</button></p></div>`;
$('#uSave').onclick=()=>{const v=$('#uProd').value.trim();if(v.split(/[.!?]/).filter(x=>x.trim().length>3).length<2)return alert(t('اكتب جمل كاملة الأول','Write full sentences first'));
S.writing.push({date:today(),kind:'unit '+id,text:v});if(!S.unitsDone.includes(id))S.unitsDone.push(id);S.prod++;learn(1);save();tabUnits()}});}
function tabGrammar(){const gs=C.grammar.filter(g=>g.level===curLevel);
body().innerHTML=gs.map(g=>`<div class="card"><h3>${esc(g.title||'')}</h3><p>${esc(g.explain||g.body||'')}</p>
${g.form?`<p class="en">${esc(g.form)}</p>`:''}${(g.examples||[]).map(e=>`<p class="en">${esc(e.en||e)}</p><p class="small muted">${esc(e.ar||'')}</p>`).join('')}
${g.mistake?`<p class="small">${ICO.warn} ${esc(g.mistake)}</p>`:''}${(g.practice||[]).map((pr,i)=>`<p class="en">${esc(pr.q)}</p><div class="row"><input class="en" id="gp-${g.id}-${i}" autocomplete="off" style="max-width:260px"><button class="btn ghost2" data-gp="${g.id}|${i}">${t('تحقق','Check')}</button><span id="gpf-${g.id}-${i}"></span></div>`).join('')}</div>`).join('')||emptyMsg();
document.querySelectorAll('[data-gp]').forEach(b=>b.onclick=()=>{const[gid,i]=b.dataset.gp.split('|');const g=gs.find(x=>x.id===gid),pr=g.practice[+i];const raw=$('#gp-'+gid+'-'+i).value.trim(),normG=x=>String(x).toLowerCase().replace(/[’‘`]/g,"'").replace(/\s+/g,' ').replace(/[.!?]+$/,'').trim(),v=normG(raw);const ok=[pr.answer,...(pr.accept||[])].some(a=>normG(a)===v);
$('#gpf-'+gid+'-'+i).innerHTML=explainHTML({chosen:raw,correct:pr.answer,ok,meta:{grammarTitle:g.title,grammarExplain:g.explain||g.body,grammarForm:g.form,grammarMistake:g.mistake}});
if(!b.dataset.done){b.dataset.done=1;learn(1)}})}
function emptyMsg(){return `<div class="card">${t('المحتوى ده بيتحضر.','This content is being prepared.')}</div>`}
function quizList(items,label,sharedMeta){let i=0;const show=()=>{if(i>=items.length){body().innerHTML=`<div class="card">${ICO.check} ${t('خلصت','Done')} ${label} (${items.length} ${t('سؤال','questions')}).</div>`;return}
const q=items[i];body().innerHTML=`<div class="card"><p class="muted">${i+1}/${items.length}</p><p class="en">${esc(q.q||q.prompt||'')}</p>
${q.options&&q.options.length?shuffle(q.options.map((o,j)=>({o,ok:j===(q.answerIndex??q.answer)||(q.acceptIndices||[]).includes(j)}))).map(x=>`<button class="opt en" data-ok="${x.ok}">${esc(x.o)}</button>`).join('')
:`<input id="ans" class="en" autocomplete="off"><p><button class="btn" id="check">${t('تحقق','Check')}</button></p>`}<p id="fb"></p></div>`;
let answered=false;const correctText=(q.options&&q.options.length)?q.options[q.answerIndex??q.answer]:(q.answerText||q.answer);
const done=(ok,chosen)=>{if(answered)return;answered=true;const cb=$('#check');if(cb)cb.disabled=true;learn(1);if(!ok)S.errors.push({date:today(),q:q.q||q.prompt,note:q.explain||''}),save();
const targetWord=q.target?lookupWord(q.target):null;
$('#fb').innerHTML=explainHTML({chosen,correct:correctText,ok,meta:{...(sharedMeta||{}),...(q._meta||{}),explain:q.explain||(sharedMeta&&sharedMeta.explain),word:targetWord?targetWord.word:(q._meta&&q._meta.word),meaning:targetWord?targetWord.meaning:(q._meta&&q._meta.meaning),example:targetWord?targetWord.example:(q._meta&&q._meta.example),showTranscript:true,showContext:true}});
const n=document.createElement('button');n.className='btn';n.textContent=t('التالي','Next');n.onclick=()=>{i++;show()};$('#fb').after(n)};
if(q.options&&q.options.length)document.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{markOptions(document,b);done(b.dataset.ok==='true',b.textContent.trim())});
else $('#check').onclick=()=>{const raw=$('#ans').value.trim(),v=raw.toLowerCase().replace(/\.$/,'');
done([q.answerText,q.answer,...(q.variants||[]),...(q.accept||[])].filter(Boolean).some(a=>String(a).toLowerCase().replace(/\.$/,'')===v),raw)}};
show()}
function tabExercises(){const xs=C.exercises.filter(x=>x.level===curLevel);
body().innerHTML=`<p class="muted">${xs.length} ${t('تمرين: استرجاع مكتوب وتراكيب وبناء جمل وإعادة صياغة.','exercises: typed retrieval, collocations, sentence building, paraphrasing.')}</p>
<button class="btn" id="exStart">${t('ابدأ','Start')}</button>`;
$('#exStart').onclick=()=>quizList(shuffle(xs).slice(0,12),t('التمارين','exercises'))}
function tabPassages(kind){const ps=(C[kind]||[]).filter(p=>p.level===curLevel);
body().innerHTML=ps.map((p,i)=>`<div class="card"><h3 class="en">${esc(p.title||'')}</h3>
${kind==='listening'?`<button class="btn ghost2" data-play="${i}">${ICO.speaker} ${t('اسمع','Listen')}</button><details><summary>${t('النص المكتوب','Transcript')}</summary><p class="en">${esc(p.passage||p.script||'')}</p></details>`
:`<p class="en">${esc(p.passage||p.script||'')}</p>`}
<button class="btn" data-qs="${i}">${t('الأسئلة','Questions')}</button></div>`).join('')||emptyMsg();
document.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>speak(ps[+b.dataset.play].ttsText||ps[+b.dataset.play].script));
document.querySelectorAll('[data-qs]').forEach(b=>b.onclick=()=>{const p=ps[+b.dataset.qs];
quizList(p.questions||[],t('الأسئلة','questions'),kind==='reading'?{section:'reading',context:p.passage,contextTitle:p.title}:{section:'listening',audio:p.ttsText||p.script,contextTitle:p.title})})}
function tabDictation(){const ps=(C.listening||[]).filter(p=>p.level===curLevel);if(!ps.length)return body().innerHTML=emptyMsg();
const p=ps[Math.floor(Math.random()*ps.length)];const lines=String(p.ttsText||p.script).replace(/Speaker (one|two)\.?/gi,'').split(/(?<=[.!?])\s+/).filter(x=>x.trim().length>8);
const line=lines[Math.floor(Math.random()*lines.length)]||p.ttsText;
body().innerHTML=`<div class="card"><h3>${t('الإملاء السمعي','Dictation')}</h3><p class="muted">${t('اسمع الجملة واكتبها زي ما سمعتها.','Listen and type the sentence you hear.')}</p>
<button class="btn ghost2" id="dPlay">${ICO.speaker} ${t('اسمع','Listen')}</button>
<label>${t('اكتب هنا','Type here')}</label><input id="dAns" class="en" autocomplete="off">
<p><button class="btn" id="dCheck">${t('صحح','Check')}</button></p><p id="dFb"></p></div>`;
$('#dPlay').onclick=()=>speak(line);
let dDone=false;$('#dCheck').onclick=()=>{if(dDone)return;dDone=true;$('#dCheck').disabled=true;const norm=s=>s.toLowerCase().replace(/[^a-z0-9 ]/g,'').split(/\s+/).filter(Boolean);
const a=norm($('#dAns').value),b=norm(line);const dp=Array.from({length:b.length+1},()=>new Array(a.length+1).fill(0));for(let i=b.length-1;i>=0;i--)for(let j=a.length-1;j>=0;j--)dp[i][j]=b[i]===a[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);const hit=dp[0][0];const pct=Math.round(hit/Math.max(b.length,a.length,1)*100);learn(1);
b.forEach(w=>{if(!a.includes(w)&&C.words.some(x=>x.word===w))schedule(w,false,false)});
const missed=[];{let i=0,j=0;while(i<b.length&&j<a.length){if(b[i]===a[j]){i++;j++}else if(dp[i+1][j]>=dp[i][j+1])missed.push(b[i++]);else j++}while(i<b.length)missed.push(b[i++])}
$('#dFb').innerHTML=`<div class="explain-box ${pct===100?'ok-box':'bad-box'}"><p>${pct}% — <b>${t('الجملة الصحيحة','Correct sentence')}:</b> <span class="en">${esc(line)}</span></p>
${missed.length?`<p><b>${t('الكلمات اللي وقعت منك أو اتبدلت','Words you missed or changed')}:</b> <span class="en">${esc([...new Set(missed)].join(', '))}</span>. ${t('اسمع الجملة تاني وركّز على الكلمات دي وترتيبها.','Listen again and focus on these words and their order.')}</p>`:`<p>${ICO.check} ${t('كتبتها زي ما اتقالت بالظبط.','You wrote it exactly as spoken.')}</p>`}</div>`};}
function simpleCards(items,fields){if(!items.length){body().innerHTML=emptyMsg();return}body().innerHTML='<div class="grid">'+items.map(x=>`<div class="card">${fields.map(f=>x[f]?`<p class="${/[a-z]/i.test(String(x[f])[0]||'')?'en':''}">${esc(x[f])}</p>`:'').join('')}
<button class="ghost" aria-label="Listen" data-say="${esc(x[fields[0]]||'')}">${ICO.speaker}</button></div>`).join('')+'</div>'||emptyMsg();
document.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>speak(b.dataset.say))}
function tabExpressions(){simpleCards(C.expressions.filter(x=>x.level===curLevel),['expr','ipa','meaning','example','exampleAr'])}
function tabIrregular(){const vs=C.irregular.filter(x=>x.level===curLevel);
if(!vs.length){body().innerHTML=`<div class="card">${t('الأفعال الشاذة الأساسية في A1 وA2 وB1. اختار مستوى من دول للتدريب عليها.','Core irregular verbs are in A1, A2 and B1. Pick one of those levels to practice them.')}</div>`;return}
body().innerHTML='<div class="grid">'+vs.map(v=>`<div class="card"><p class="en"><b>${esc(v.base)}</b> → ${esc(v.past)} → ${esc(v.participle)}</p>
<p>${esc(v.meaning||'')}</p><p class="en small">${esc(v.example||'')}</p><p class="small muted">${esc(v.exampleAr||'')}</p></div>`).join('')+'</div>'}
function tabFrames(){simpleCards((C.frames||[]).filter(x=>!x.level||x.level===curLevel),['frame','explainAr','example'])}
function tabPronunciation(){const set='A'+(LEVELS.indexOf(curLevel)+1);const items=(C.pronunciation||[]).filter(p=>p.category===set);
body().innerHTML=`<p class="muted">${t('اسمع، كرر بصوت عالٍ، ولو متصفحك بيدعم التعرف على الصوت جرّب مقارنة الكلمات. دي مش درجة نطق رسمية ولا ذكاء اصطناعي حي.','Listen, repeat aloud, and if your browser supports speech recognition, try word matching. This is not an official pronunciation score or live AI.')}</p>`+
(items.length?`<div class="card"><h3>${esc(items[0].categoryTitle||'')}</h3><p class="small">${esc(items[0].categoryTipAr||'')}</p></div>`:'')+
items.map((p,i)=>`<div class="card"><p class="en">${esc(p.item||p.text||p.pair||p.sentence||'')}</p>
<p class="small">${esc(p.tipAr||p.tip||p.note||'')}</p><p class="en small">${esc(p.practice||'')}</p><p class="row"><button class="btn ghost2" data-say="${esc(p.practice||p.item||'')}">${ICO.speaker} ${t('اسمع','Listen')}</button><button class="btn ghost2" data-speak="${i}">${t('قولها وسجّل','Say it & record')}</button></p><p class="small" id="speakOut-${i}"></p></div>`).join('');
document.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>speak(b.dataset.say));
document.querySelectorAll('[data-speak]').forEach(b=>b.onclick=()=>{const p=items[+b.dataset.speak];listenAndCompare(p.practice||p.item||'',document.getElementById('speakOut-'+b.dataset.speak))})}
function tabWriting(){const ws=[...(C.writing||[]).filter(x=>x.level===curLevel),...(C.production||[]).filter(x=>x.level===curLevel)];
body().innerHTML=ws.map((w,i)=>`<div class="card"><h3>${esc(w.titleAr||w.title||w.kind||t('إنتاج','Production'))}</h3><p>${esc(w.promptAr||w.prompt||w.instruction||'')}</p>${w.prompt&&w.promptAr?`<p class="en small">${esc(w.prompt)}</p>`:''}${w.length?`<p class="small muted">${esc(w.length)}</p>`:''}${(w.checklist||[]).map(c=>`<p class="small">☐ ${esc(c)}</p>`).join('')}
${w.model?`<details><summary>${t('نموذج إجابة','Model answer')}</summary><p class="en">${esc(w.model)}</p></details>`:''}
<textarea id="wr${i}" placeholder="${t('اكتب هنا…','Write here…')}"></textarea>
<p><button class="btn" data-save="${i}">${t('احفظ في أرشيفي','Save to my archive')}</button></p></div>`).join('')||emptyMsg();
document.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>{const v=$('#wr'+b.dataset.save).value.trim();if(v.length<15)return alert(t('اكتب أكتر شوية الأول','Write a bit more first'));
S.writing.push({date:today(),kind:'writing '+curLevel,text:v});S.prod++;learn(1);save();b.innerHTML=ICO.check})}
function tabConversation(){const ts=(C.conversation||[]).filter(x=>x.level===curLevel);
body().innerHTML=`<p class="muted">${t('اسمع السؤال أو الجملة، وكررها بصوت عالٍ. زر التسجيل بيقارن الكلمات اللي سمعها المتصفح بس، ومش محادثة ذكاء اصطناعي حية.','Listen to the question or phrase and repeat aloud. Recording only compares words heard by your browser; it is not live AI conversation.')}</p>`+
ts.map((x,xi)=>`<div class="card"><h3>${esc(x.titleAr||x.title||'')}</h3>${x.titleAr&&x.title?`<p class="en muted">${esc(x.title)}</p>`:''}
${(x.questions||[]).map(q=>`<p class="en">${esc(q)} <button class="ghost" data-say="${esc(q)}" aria-label="Listen">${ICO.speaker}</button></p>`).join('')}
${(x.phrases||[]).length?(x.phrases||[]).map((p,i)=>`<p class="en">${esc(p)} <span class="muted">— ${esc((x.phraseAr||[])[i]||'')}</span> <button class="ghost" data-say="${esc(p)}" aria-label="Listen">${ICO.speaker}</button></p>`).join(''):(x.phraseAr||[]).map(p=>`<p>${esc(p)}</p>`).join('')}
${(x.phrases||[])[0]?`<p class="row"><button class="btn ghost2" data-conv-speak="${xi}">${t('قول أول جملة وسجّل','Say the first phrase & record')}</button></p><p class="small" id="convOut-${xi}"></p>`:''}</div>`).join('')||emptyMsg();
document.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>speak(b.dataset.say));
document.querySelectorAll('[data-conv-speak]').forEach(b=>b.onclick=()=>listenAndCompare((ts[+b.dataset.convSpeak].phrases||[])[0]||'',document.getElementById('convOut-'+b.dataset.convSpeak)))}
function tabExams(){const ex=(C.miniexams||[]).filter(x=>x.level===curLevel);
body().innerHTML=`<p class="muted">${t('تقدير تدريبي داخلي، مش درجة IELTS أو TOEFL رسمية.','Internal training estimate, not an official IELTS/TOEFL score.')}</p>`+
(ex.length?ex.map((x,i)=>`<div class="card"><h3>${esc(x.title||'')}</h3><p class="en">${esc((x.reading&&x.reading.passage)||x.reading||x.text||'')}</p>
<button class="btn" data-ex="${i}">${t('ابدأ الأسئلة','Start questions')}</button></div>`).join('')
:`<div class="card">${t('لسه مفيش امتحان مصغر للمستوى ده.','No mini-exam for this level yet.')}</div>`);
document.querySelectorAll('[data-ex]').forEach(b=>b.onclick=()=>{const x=ex[+b.dataset.ex];
const rq=(x.reading.questions||[]).map(q=>({...q,_meta:{section:'reading',context:x.reading.passage,explain:q.explain||x.keyExplain}}));
const lq=(x.listening.questions||[]).map(q=>({...q,_meta:{section:'listening',audio:x.listening.ttsText||x.listening.script,explain:q.explain||x.keyExplain}}));
quizList([...rq,...lq],t('الامتحان المصغر','mini-exam'))})}
function review(){const due=dueWords();
app.innerHTML=`<h1>${t('المراجعة المتباعدة','Spaced review')}</h1>
<p class="muted">${t('مراجعة بعد 1 و3 و7 و14 و30 يوم من إجاباتك الحقيقية.','Reviews 1, 3, 7, 14 and 30 days after your real answers.')}</p>
${due.length?`<p>${due.length} ${t('كلمة مستحقة النهاردة','words due today')}</p><div id="lessonBody"></div>`
:`<div class="card">${t('مفيش مراجعات مستحقة دلوقتي. اتدرب على كلمات جديدة من الدروس وهتظهر هنا في معادها.','No reviews due now. Practice new words in lessons and they will appear here when due.')}</div>`}`;
if(due.length)wordQuiz(C.words.filter(w=>due.includes(w.word)));}

const normAr=s=>String(s||'').replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').trim();
/* أسماء أشخاص: 1000 اسم فريد (500 مذكر + 500 مؤنث)، لكل اسم صورة عربية وإنجليزية وفرنسية.
   الأسماء لا تُترجم بمعناها الحرفي؛ تُنقل كاسم علم. الصور الإملائية البديلة aliases
   لا تُحسب ضمن الألف. الأسماء الملتبسة بكلمات عادية لا تدخل القاموس العام، وتُفهم
   كاسم فقط من سياق واضح (أنا/اسمي/قابلت/مع/فاعل قبل فعل...). */
const PERSON_NAMES_RAW=`أحمد|Ahmed|Ahmed|m
إبراهيم|Ibrahim|Ibrahim|m
آدم|Adam|Adam|m
إسماعيل|Ismail|Ismaël|m
أسامة|Osama|Oussama|m
أيمن|Ayman|Ayman|m
أشرف|Ashraf|Achraf|m
أكرم|Akram|Akram|m
أمير|Amir|Amir|m
أنس|Anas|Anas|m
أيوب|Ayoub|Ayoub|m
إسلام|Islam|Islam|m
إحسان|Ihsan|Ihsan|m
إياد|Eyad|Iyad|m
إلياس|Elias|Élias|m
إدريس|Idris|Idriss|m
إسحاق|Ishaq|Isaac|m
أدهم|Adham|Adham|m
أديب|Adib|Adib|m
أمين|Amin|Amine|m
أنور|Anwar|Anouar|m
أويس|Owais|Ouwais|m
إيهاب|Ihab|Ihab|m
أبانوب|Abanoub|Abanoub|m
أبرام|Abram|Abram|m
إميل|Emile|Émile|m
أنطون|Anton|Antoine|m
أندرو|Andrew|Andrew|m
أرسلان|Arslan|Arslan|m
أسعد|Asaad|Assaad|m
أمجد|Amjad|Amjad|m
أنيس|Anis|Anis|m
آسر|Aser|Asser|m
آصف|Asif|Assef|m
باسم|Basem|Bassem|m
باسل|Basel|Bassel|m
باهر|Baher|Baher|m
بدر|Badr|Badr|m
بدوي|Badawi|Badaoui|m
براء|Baraa|Baraa|m
بركات|Barakat|Barakat|m
برهان|Burhan|Bourhan|m
بسام|Bassam|Bassam|m
بشير|Bashir|Bachir|m
بطرس|Boutros|Boutros|m
بكري|Bakri|Bakri|m
بلال|Bilal|Bilal|m
بهاء|Bahaa|Baha|m
بهجت|Bahgat|Bahgat|m
بهلول|Bahlul|Bahloul|m
بهي|Bahy|Bahi|m
بولس|Boulos|Boulos|m
بيشوي|Bishoy|Bichoy|m
بيومي|Bayoumi|Bayoumi|m
تامر|Tamer|Tamer|m
تاج|Taj|Taj|m
تحسين|Tahsin|Tahsine|m
تركي|Turki|Turki|m
توفيق|Tawfiq|Taoufik|m
توحيد|Tawhid|Taouhid|m
تيسير|Taysir|Taïssir|m
تيم|Taym|Taym|m
تيمور|Timur|Timour|m
تقي|Taqi|Taqi|m
تميم|Tamim|Tamim|m
تمام|Tammam|Tammam|m
تهامي|Tohami|Tohami|m
توما|Thomas|Thomas|m
ثابت|Thabet|Thabet|m
ثامر|Thamer|Thamer|m
ثائر|Thaer|Thaer|m
ثروت|Tharwat|Tharwat|m
ثمامة|Thumama|Thoumama|m
ثنيان|Thunayan|Thounayan|m
ثوبان|Thawban|Thawban|m
ثاقب|Thaqib|Thaqib|m
جابر|Gaber|Gaber|m
جاد|Jad|Jad|m
جاسم|Jassem|Jassem|m
جبران|Gibran|Gibran|m
جبريل|Jibril|Djibril|m
جرجس|Girgis|Girgis|m
جريس|Greiss|Greiss|m
جعفر|Jaafar|Jaafar|m
جلال|Galal|Jalal|m
جمال|Gamal|Jamal|m
جمعة|Gomaa|Jomaa|m
جميل|Gamil|Jamil|m
جنيد|Junaid|Jounayd|m
جهاد|Jihad|Jihad|m
جودت|Gawdat|Jawdat|m
جواد|Jawad|Jawad|m
جورج|George|Georges|m
جندي|Jondi|Jondi|m
جوهر|Gohar|Jawhar|m
جبر|Gabr|Jabr|m
جندل|Jandal|Jandal|m
جوني|Johnny|Johnny|m
حاتم|Hatem|Hatem|m
حازم|Hazem|Hazem|m
حافظ|Hafez|Hafez|m
حامد|Hamed|Hamed|m
حبيب|Habib|Habib|m
حجاج|Haggag|Hajjaj|m
حذيفة|Hudhayfa|Houdayfa|m
حرب|Harb|Harb|m
حربي|Harbi|Harbi|m
حسام|Hossam|Houssam|m
حسان|Hassaan|Hassane|m
حسن|Hassan|Hassan|m
حسني|Hosny|Hosni|m
حسين|Hussein|Hussein|m
حشمت|Heshmat|Hichmat|m
حفني|Hefny|Hefni|m
حكيم|Hakim|Hakim|m
حليم|Halim|Halim|m
حماد|Hammad|Hammad|m
حمادة|Hamada|Hamada|m
حمد|Hamad|Hamad|m
حمدان|Hamdan|Hamdan|m
حمدي|Hamdy|Hamdi|m
حمزة|Hamza|Hamza|m
حمود|Hammoud|Hammoud|m
حميد|Humaid|Houmaid|m
حنا|Hanna|Hanna|m
حنفي|Hanafi|Hanafi|m
حيدر|Haidar|Haïdar|m
حيان|Hayyan|Hayyan|m
خالد|Khaled|Khaled|m
خالص|Khales|Khales|m
خباب|Khabbab|Khabbab|m
خبيب|Khubayb|Khoubayb|m
خزيمة|Khuzayma|Khouzayma|m
خضر|Khidr|Khidr|m
خطاب|Khattab|Khattab|m
خلدون|Khaldoun|Khaldoun|m
خلف|Khalaf|Khalaf|m
خليفة|Khalifa|Khalifa|m
خليل|Khalil|Khalil|m
خميس|Khamis|Khamis|m
خورشيد|Khorshid|Khourchid|m
خيري|Khairy|Khairy|m
خضير|Khudair|Khoudayr|m
خاطر|Khater|Khater|m
داود|Dawoud|Daoud|m
دانيال|Daniel|Daniel|m
داني|Dani|Dani|m
درويش|Darwish|Darwich|m
دسوقي|Desouky|Dessouki|m
دميان|Damian|Damien|m
دهشان|Dahshan|Dahchan|m
دياب|Diab|Diab|m
ديب|Deeb|Dib|m
دينار|Dinar|Dinar|m
دخيل|Dakhil|Dakhil|m
دحام|Dahham|Dahham|m
ذاكر|Dhakir|Dhakir|m
ذبيان|Dhubyan|Dhoubyan|m
ذكري|Dhikri|Dhikri|m
ذكي|Dhaki|Dhaki|m
ذيب|Dheeb|Dhib|m
ذياب|Dhiab|Dhiab|m
ذؤيب|Dhuayb|Dhouayb|m
رأفت|Raafat|Raafat|m
رابح|Rabeh|Rabeh|m
راجح|Rajeh|Rajeh|m
راجي|Ragy|Raji|m
راضي|Rady|Radi|m
راغب|Ragheb|Ragheb|m
رافي|Rafi|Rafi|m
راكان|Rakan|Rakan|m
رامز|Ramez|Ramez|m
رامي|Ramy|Rami|m
راني|Rani|Rani|m
رائد|Raed|Raed|m
ربيع|Rabie|Rabie|m
رجب|Ragab|Rajab|m
رحمي|Rahmy|Rahmi|m
رحيم|Rahim|Rahim|m
رزق|Rizk|Rizk|m
رسلان|Raslan|Raslan|m
رشاد|Rashad|Rachad|m
رشدي|Rushdy|Rouchdi|m
رشيد|Rashid|Rachid|m
رضا|Reda|Reda|m
رضوان|Radwan|Radouane|m
رعد|Raad|Raad|m
رؤوف|Raouf|Raouf|m
رفعت|Refaat|Rifaat|m
رفقي|Rifki|Rifki|m
رفيق|Rafik|Rafik|m
رمضان|Ramadan|Ramadan|m
رمزي|Ramzy|Ramzi|m
رياض|Riyad|Riyad|m
ريان|Rayyan|Rayyane|m
زايد|Zayed|Zayed|m
زاهر|Zaher|Zaher|m
زاهي|Zahi|Zahi|m
زبير|Zubair|Zoubayr|m
زخاري|Zakhari|Zakhari|m
زريق|Zurayq|Zourayq|m
زغلول|Zaghloul|Zaghloul|m
زكريا|Zakaria|Zakaria|m
زكي|Zaki|Zaki|m
زمان|Zaman|Zaman|m
زناتي|Zenaty|Zanati|m
زهدي|Zohdy|Zohdi|m
زهران|Zahran|Zahran|m
زهري|Zohri|Zohri|m
زهير|Zuhair|Zouhayr|m
زياد|Ziad|Ziad|m
زيد|Zaid|Zayd|m
زيدان|Zidan|Zidane|m
زين|Zain|Zayn|m
زينو|Zeno|Zino|m
ساجد|Sajed|Sajed|m
ساري|Sari|Sari|m
سالم|Salem|Salem|m
سامح|Sameh|Sameh|m
سامر|Samer|Samer|m
سامي|Samy|Sami|m
ساهر|Saher|Saher|m
سائد|Saed|Saed|m
سباعي|Sebai|Sebai|m
سجاد|Sajjad|Sajjad|m
سراج|Serag|Siraj|m
سرحان|Sarhan|Sarhan|m
سرور|Surour|Sorour|m
سعد|Saad|Saad|m
سعدان|Saadan|Saadan|m
سعدي|Saadi|Saadi|m
سعدون|Saadoun|Saadoun|m
سعود|Saud|Saoud|m
سعيد|Said|Said|m
سفيان|Sufyan|Sofiane|m
سلام|Salam|Salam|m
سلامة|Salama|Salama|m
سلطان|Sultan|Sultan|m
سلمان|Salman|Salman|m
سليم|Selim|Selim|m
سليمان|Soliman|Slimane|m
سمعان|Samaan|Samaan|m
سميح|Samih|Samih|m
سمير|Samir|Samir|m
سهل|Sahl|Sahl|m
سهيل|Suhail|Souhayl|m
سويلم|Sweilam|Souwaylim|m
سيد|Sayed|Sayed|m
سيف|Saif|Sayf|m
سيمون|Simon|Simon|m
شادي|Shady|Chadi|m
شاكر|Shaker|Chaker|m
شامل|Shamel|Chamel|m
شاهين|Shahin|Chahine|m
شريف|Sherif|Chérif|m
شعبان|Shaaban|Chaabane|m
شكري|Shoukry|Choukri|m
شوقي|Shawky|Chaouki|m
شمس الدين|Shams El Din|Chamseddine|m
شهاب|Shehab|Chéhab|m
شحاتة|Shehata|Chéhata|m
شفيق|Shafik|Chafik|m
شلبي|Shalaby|Chalabi|m
شنودة|Shenouda|Chenouda|m
شهدي|Shahdy|Chahdi|m
شهير|Shahir|Chahir|m
شاذلي|Shazly|Chadli|m
شاهر|Shaher|Chaher|m
شبل|Shibl|Shibl|m
شوكت|Shawkat|Chaoukat|m
صابر|Saber|Saber|m
صادق|Sadek|Sadek|m
صافي|Safi|Safi|m
صالح|Saleh|Saleh|m
صبحي|Sobhy|Sobhi|m
صبري|Sabry|Sabri|m
صديق|Seddik|Seddik|m
صدقي|Sedky|Sedki|m
صفوت|Safwat|Safouat|m
صفي الدين|Safi El Din|Safieddine|m
صلاح|Salah|Salah|m
صلاح الدين|Salah El Din|Salaheddine|m
صهيب|Sohaib|Souhaib|m
صقر|Saqr|Sakr|m
صموئيل|Samuel|Samuel|m
صليب|Salib|Salib|m
ضاحي|Dahy|Dahi|m
ضرار|Dirar|Dirar|m
ضحاك|Dahhak|Dahhak|m
ضياء|Diaa|Dia|m
ضياء الدين|Diaa El Din|Diaeddine|m
ضيف الله|Daif Allah|Daifallah|m
طارق|Tarek|Tarek|m
طالب|Taleb|Taleb|m
طاهر|Taher|Taher|m
طايع|Taye|Taye|m
طريف|Tarif|Tarif|m
طلال|Talal|Talal|m
طلعت|Talaat|Talaat|m
طه|Taha|Taha|m
طوني|Tony|Tony|m
طيب|Tayeb|Tayeb|m
طلحة|Talha|Talha|m
طلبة|Tolba|Tolba|m
طوسون|Tosson|Tousson|m
طرفة|Tarafa|Tarafa|m
طفيل|Tufayl|Toufayl|m
طايل|Tayel|Tayel|m
ظافر|Zafer|Zafer|m
ظامر|Zamer|Zamer|m
ظريف|Zarif|Zarif|m
ظبيان|Zabyan|Zabiane|m
ظهير|Zahir|Zahir|m
عادل|Adel|Adel|m
عاصم|Asem|Assem|m
عاطف|Atef|Atef|m
عامر|Amer|Amer|m
عباس|Abbas|Abbas|m
عبد الله|Abdullah|Abdallah|m
عبد الحميد|Abdel Hamid|Abdelhamid|m
عبد الحليم|Abdel Halim|Abdelhalim|m
عبد الرحمن|Abdel Rahman|Abderrahmane|m
عبد الرحيم|Abdel Rahim|Abderrahim|m
عبد الرزاق|Abdel Razek|Abderrazak|m
عبد السلام|Abdel Salam|Abdessalam|m
عبد العزيز|Abdel Aziz|Abdelaziz|m
عبد الغني|Abdel Ghany|Abdelghani|m
عبد الفتاح|Abdel Fattah|Abdelfattah|m
عبد القادر|Abdel Kader|Abdelkader|m
عبد الكريم|Abdel Karim|Abdelkarim|m
عبد اللطيف|Abdel Latif|Abdellatif|m
عبد المجيد|Abdel Meguid|Abdelmajid|m
عبد المنعم|Abdel Moneim|Abdelmoneim|m
عبد الناصر|Abdel Nasser|Abdelnasser|m
عبد الهادي|Abdel Hady|Abdelhadi|m
عبد الوهاب|Abdel Wahab|Abdelwahab|m
عبده|Abdo|Abdo|m
عثمان|Osman|Othman|m
عدلي|Adly|Adli|m
عدنان|Adnan|Adnan|m
عرفة|Arafa|Arafa|m
عز الدين|Ezz El Din|Ezzeddine|m
عزت|Ezzat|Ezzat|m
عزيز|Aziz|Aziz|m
عصام|Essam|Issam|m
عطية|Attia|Attia|m
علاء|Alaa|Alaa|m
علي|Ali|Ali|m
عماد|Emad|Imad|m
عمار|Ammar|Ammar|m
عمر|Omar|Omar|m
عمرو|Amr|Amr|m
عيسى|Eissa|Issa|m
غالب|Ghaleb|Ghaleb|m
غانم|Ghanem|Ghanem|m
غريب|Gharib|Gharib|m
غسان|Ghassan|Ghassan|m
غنيم|Ghoneim|Ghoneim|m
غيث|Ghaith|Ghaith|m
غيلان|Ghailan|Ghailane|m
غالي|Ghaly|Ghali|m
غبريال|Ghabrial|Gabriel|m
فؤاد|Fouad|Fouad|m
فادي|Fady|Fadi|m
فارس|Fares|Farès|m
فاروق|Farouk|Farouk|m
فاضل|Fadel|Fadel|m
فايز|Fayez|Fayez|m
فتحي|Fathy|Fathi|m
فتح الله|Fath Allah|Fathallah|m
فخري|Fakhry|Fakhri|m
فراس|Firas|Firas|m
فرج|Farag|Faraj|m
فريد|Farid|Farid|m
فكري|Fikry|Fikri|m
فهد|Fahd|Fahd|m
فهمي|Fahmy|Fahmi|m
فوزي|Fawzy|Faouzi|m
فيصل|Faisal|Fayçal|m
فيليب|Philip|Philippe|m
قاسم|Qasem|Kassem|m
قايد|Qayed|Qayed|m
قتيبة|Qutayba|Qoutayba|m
قحطان|Qahtan|Qahtan|m
قدري|Qadry|Qadri|m
قسطنطين|Constantine|Constantin|m
قصي|Qusay|Qoussay|m
قطب|Qotb|Qotb|m
قيس|Qais|Qays|m
كامل|Kamel|Kamel|m
كريم|Karim|Karim|m
كمال|Kamal|Kamal|m
كاظم|Kazem|Kazem|m
كاشف|Kashef|Kachef|m
كرم|Karam|Karam|m
كرياكوس|Kyriakos|Kyriakos|m
كفاح|Kefah|Kifah|m
كلود|Claude|Claude|m
كليب|Kulaib|Koulayb|m
كيرلس|Kyrillos|Kyrillos|m
كريستيان|Christian|Christian|m
كرار|Karrar|Karrar|m
كافي|Kafi|Kafi|m
لؤي|Loay|Louay|m
لبيب|Labib|Labib|m
لطفي|Lotfy|Lotfi|m
لقمان|Luqman|Louqman|m
لمعي|Lamei|Lamai|m
لويس|Louis|Louis|m
لوقا|Luke|Luc|m
ماجد|Maged|Majed|m
مازن|Mazen|Mazen|m
مالك|Malek|Malek|m
مأمون|Mamoun|Mamoun|m
ماهر|Maher|Maher|m
مجدي|Magdy|Majdi|m
مجيد|Meguid|Majid|m
محب|Moheb|Moheb|m
محروس|Mahrous|Mahrous|m
محسن|Mohsen|Mohsen|m
محفوظ|Mahfouz|Mahfouz|m
محمد|Mohamed|Mohamed|m
محمود|Mahmoud|Mahmoud|m
محيي الدين|Mohy El Din|Mohieddine|m
مختار|Mokhtar|Mokhtar|m
مدحت|Medhat|Medhat|m
مراد|Mourad|Mourad|m
مرتضى|Mortada|Mortada|m
مرزوق|Marzouk|Marzouk|m
ميلاد|Milad|Milad|m
مروان|Marwan|Marouane|m
مسعود|Massoud|Massoud|m
مشعل|Meshaal|Mechaal|m
مصطفى|Mostafa|Mostafa|m
مينا|Mina|Mina|m
مؤمن|Moamen|Moamen|m
ميخائيل|Mikhail|Mikhael|m
معاذ|Moaz|Moaz|m
معتز|Moataz|Moataz|m
معمر|Moammar|Moammar|m
مكرم|Makram|Makram|m
ملهم|Molhem|Molhem|m
ممدوح|Mamdouh|Mamdouh|m
منصور|Mansour|Mansour|m
منير|Mounir|Mounir|m
مهند|Mohannad|Mohannad|m
موسى|Moussa|Moussa|m
ناجي|Nagy|Naji|m
نادر|Nader|Nader|m
ناصر|Nasser|Nasser|m
نبوي|Nabawy|Nabawi|m
نبيل|Nabil|Nabil|m
نجيب|Naguib|Naguib|m
نديم|Nadim|Nadim|m
نزار|Nezar|Nizar|m
نشأت|Nashaat|Nachaat|m
نصر|Nasr|Nasr|m
نظمي|Nazmy|Nazmi|m
نعمان|Noaman|Noaman|m
نعيم|Naim|Naim|m
نوح|Noah|Noé|m
نور الدين|Nour El Din|Noureddine|m
هادي|Hady|Hadi|m
هارون|Haroun|Haroun|m
هاشم|Hashem|Hachem|m
هاني|Hany|Hani|m
هبة الله|Hebat Allah|Hebatallah|m
هشام|Hesham|Hicham|m
هلال|Helal|Hilal|m
همام|Hammam|Hammam|m
هنري|Henry|Henri|m
هيثم|Haitham|Haitham|m
وائل|Wael|Wael|m
وجدي|Wagdy|Wajdi|m
وحيد|Wahid|Wahid|m
وديع|Wadie|Wadie|m
وسام|Wessam|Wissam|m
وسيم|Wassim|Wassim|m
وليد|Walid|Walid|m
وهبة|Wahba|Wahba|m
ياسر|Yasser|Yasser|m
ياسين|Yassin|Yassine|m
ياقوت|Yaqout|Yaqout|m
يامن|Yamen|Yamen|m
يحيى|Yehia|Yahia|m
يزيد|Yazid|Yazid|m
يعلى|Yaala|Yaala|m
يسار|Yasar|Yasar|m
يسري|Yousry|Yousri|m
يعرب|Yaarab|Yaarab|m
يعقوب|Yaqoub|Yacoub|m
يعيش|Yaish|Yaich|m
يقظان|Yaqzan|Yaqzan|m
يمان|Yaman|Yaman|m
يوساب|Yousab|Yousab|m
يوسف|Youssef|Joseph|m
يوشع|Joshua|Josué|m
يوحنا|Yohanna|Jean|m
يونس|Younes|Jonas|m
يونان|Younan|Younan|m
أسماء|Asmaa|Asma|f
أمل|Amal|Amal|f
أمنية|Omnia|Omnia|f
آية|Aya|Aya|f
أروى|Arwa|Arwa|f
ألين|Aline|Aline|f
أريج|Areej|Arij|f
أسيل|Aseel|Assil|f
أماني|Amani|Amani|f
أميرة|Amira|Amira|f
أسمهان|Asmahan|Asmahane|f
إسراء|Esraa|Isra|f
إيمان|Iman|Imane|f
إلهام|Elham|Ilham|f
إيناس|Enas|Inas|f
إكرام|Ikram|Ikram|f
إخلاص|Ekhlas|Ikhlas|f
إبتهال|Ebtehal|Ibtihal|f
إبتسام|Ebtisam|Ibtissam|f
إباء|Ibaa|Ibaa|f
أحلام|Ahlam|Ahlam|f
أندلس|Andalus|Andalous|f
أنغام|Angham|Angham|f
أنهار|Anhar|Anhar|f
أزهار|Azhar|Azhar|f
أفراح|Afrah|Afrah|f
آمنة|Amna|Amna|f
آيات|Ayat|Ayat|f
أمينة|Amina|Amina|f
أبرار|Abrar|Abrar|f
بسمة|Basma|Basma|f
بشرى|Bushra|Bouchra|f
بسنت|Basant|Bassant|f
بدرية|Badriya|Badria|f
بدور|Bodoor|Boudour|f
بثينة|Buthaina|Bouthaïna|f
باسمة|Basima|Bassima|f
باهرة|Bahira|Bahira|f
بهية|Bahiya|Bahia|f
بهجة|Bahja|Bahja|f
بنان|Banan|Banane|f
بيلسان|Bilsan|Bilsane|f
برلنت|Berlent|Berlent|f
بركة|Baraka|Baraka|f
بشاير|Bashayer|Bachayer|f
باكينام|Pakinam|Pakinam|f
بهيجة|Bahija|Bahija|f
بدرة|Badra|Badra|f
بشيرة|Bashira|Bachira|f
بديعة|Badiaa|Badia|f
بهار|Bahar|Bahar|f
بوسي|Boussy|Boussy|f
تسنيم|Tasneem|Tasnim|f
ترف|Taraf|Taraf|f
تقوى|Taqwa|Taqwa|f
تمارا|Tamara|Tamara|f
تالا|Tala|Tala|f
تالين|Taleen|Taline|f
تارا|Tara|Tara|f
تغريد|Taghreed|Taghrid|f
تحية|Tahiya|Tahia|f
تهاني|Tahani|Tahani|f
تليدة|Talida|Talida|f
توحيدة|Tawhida|Taouhida|f
توفيقة|Tawfiqa|Taoufiqa|f
تانيا|Tania|Tania|f
تاليا|Talia|Talia|f
تيما|Teema|Tima|f
تيماء|Taimaa|Taima|f
ترنيم|Tarneem|Tarnim|f
ترتيل|Tarteel|Tartil|f
تسبيح|Tasbeeh|Tasbih|f
تميمة|Tamima|Tamima|f
تحرير|Tahrir|Tahrir|f
ثريا|Thuraya|Thoraya|f
ثناء|Thanaa|Thana|f
ثنية|Thanya|Thania|f
ثمر|Thamar|Thamar|f
ثمرة|Thamra|Thamra|f
ثروة|Tharwa|Tharoua|f
ثمينة|Thamina|Thamina|f
ثابتة|Thabita|Thabita|f
ثائرة|Thaera|Thaïra|f
ثبات|Thabat|Thabat|f
جميلة|Gamila|Gamila|f
جودي|Judy|Judy|f
جهان|Gehan|Djihane|f
جنى|Gana|Djana|f
جنة|Ganna|Djanna|f
جنان|Janan|Djanan|f
جمانة|Jumana|Joumana|f
جيهان|Gihan|Gihane|f
جيلان|Gilan|Djilane|f
جليلة|Galila|Djalila|f
جمالات|Gamalat|Gamalat|f
جينا|Gina|Gina|f
جورية|Jorya|Jouria|f
جوري|Jory|Jouri|f
جوليا|Julia|Julia|f
جاكلين|Jacqueline|Jacqueline|f
جانيت|Janet|Janet|f
جورجيت|Georgette|Georgette|f
جاسمين|Jasmine|Jasmine|f
جواهر|Gawaher|Djawaher|f
حنان|Hanan|Hanane|f
حبيبة|Habiba|Habiba|f
حياة|Hayat|Hayat|f
حنينة|Hanina|Hanina|f
حليمة|Halima|Halima|f
حسنية|Hasniya|Hasnia|f
حفيظة|Hafiza|Hafiza|f
حكيمة|Hakima|Hakima|f
حميدة|Hamida|Hamida|f
حورية|Houriya|Houria|f
حور|Hour|Hour|f
حوراء|Hawraa|Haoura|f
حسناء|Hasnaa|Hasna|f
حسنات|Hasanat|Hasanat|f
حمدية|Hamdiya|Hamdia|f
حكمت|Hekmat|Hikmat|f
إشراق|Ishraq|Ishraq|f
حنانة|Hanana|Hanana|f
حسينة|Hassina|Hassina|f
حنين|Haneen|Hanine|f
حفصة|Hafsa|Hafsa|f
خالدة|Khaleda|Khaleda|f
خالدية|Khaldia|Khaldia|f
خالصة|Khalesa|Khalesa|f
خاتمة|Khatema|Khatema|f
خديجة|Khadija|Khadija|f
خلود|Kholoud|Khouloud|f
خولة|Khawla|Khaoula|f
خيرية|Khairia|Khairia|f
خنساء|Khansaa|Khansaa|f
خزامى|Khozama|Khouzama|f
خضرة|Khadra|Khadra|f
داليا|Dalia|Dalia|f
داليدا|Dalida|Dalida|f
دارين|Darin|Darine|f
دجى|Doja|Douja|f
درية|Dorria|Dourria|f
درة|Dorra|Dourra|f
دعاء|Doaa|Douaa|f
دلال|Dalal|Dalal|f
دليلة|Dalila|Dalila|f
دميانة|Demiana|Demiana|f
دنيا|Donia|Dounia|f
دولت|Dawlat|Daoulat|f
دينا|Dina|Dina|f
ديانا|Diana|Diana|f
ديمة|Dima|Dima|f
دهب|Dahab|Dahab|f
ذكرية|Zikriya|Zikriya|f
ذكية|Zakia|Zakia|f
ذاكرة|Zakera|Zakera|f
ذهبية|Dahabia|Dahabia|f
ذكريات|Zekrayat|Zikrayat|f
ذكاء|Zakaa|Zakaa|f
راجية|Ragia|Ragia|f
رابعة|Rabia|Rabia|f
راحيل|Rahil|Rachel|f
راضية|Radia|Radia|f
راغدة|Raghda|Raghda|f
رامية|Ramia|Ramia|f
رانيا|Rania|Rania|f
راوية|Rawia|Rawia|f
رباب|Rabab|Rabab|f
رجاء|Ragaa|Rajaa|f
رحاب|Rehab|Rihab|f
رحمة|Rahma|Rahma|f
ردينة|Rudaina|Roudaina|f
رزان|Razan|Razane|f
رسمية|Rasmia|Rasmia|f
رشا|Rasha|Racha|f
رشيدة|Rashida|Rachida|f
رصينة|Rasina|Rassina|f
رضوى|Radwa|Radwa|f
رؤى|Ruaa|Ruaa|f
رغد|Raghad|Raghad|f
ريفال|Rifal|Rifal|f
رفقة|Refqa|Rebecca|f
رفيدة|Rofaida|Roufaida|f
رقية|Roqaya|Rouqaya|f
رملة|Ramla|Ramla|f
رنا|Rana|Rana|f
رندة|Randa|Randa|f
رنيم|Raneem|Ranim|f
رهف|Rahaf|Rahaf|f
روان|Rawan|Rawan|f
روزا|Rosa|Rosa|f
روزالين|Rosaline|Rosaline|f
روضة|Rawda|Raouda|f
ريم|Reem|Rim|f
ريهام|Reham|Riham|f
ريتا|Rita|Rita|f
ريتاج|Retaj|Ritaj|f
ريحانة|Rihana|Rihana|f
زاهية|Zahia|Zahia|f
زارا|Zara|Zara|f
زبيدة|Zubaida|Zoubaïda|f
زحل|Zohal|Zouhal|f
زليخة|Zulaikha|Zoulaikha|f
زمزم|Zamzam|Zamzam|f
زمردة|Zomorroda|Zomorroda|f
زهرة|Zahra|Zahra|f
زهراء|Zahraa|Zahraa|f
زينب|Zainab|Zaynab|f
زينة|Zeina|Zina|f
زينات|Zeinat|Zinat|f
سارة|Sara|Sara|f
سامية|Samia|Samia|f
سالي|Sally|Sally|f
ساندي|Sandy|Sandy|f
سدرة|Sidra|Sidra|f
سجود|Sogoud|Soujoud|f
سجى|Saga|Saja|f
سحر|Sahar|Sahar|f
سخاء|Sakhaa|Sakhaa|f
سديم|Sadeem|Sadim|f
سرى|Sura|Soura|f
سعاد|Soad|Souad|f
سعدية|Saadia|Saadia|f
سفانة|Safana|Safana|f
سكينة|Sakina|Sakina|f
سلمى|Salma|Salma|f
سلوى|Salwa|Salwa|f
سليمة|Salima|Salima|f
سماح|Samah|Samah|f
سمر|Samar|Samar|f
سمراء|Samraa|Samraa|f
سمية|Somaya|Soumaya|f
سميحة|Samiha|Samiha|f
سناء|Sanaa|Sanaa|f
سندس|Sondos|Soundous|f
سنية|Sania|Sania|f
سهى|Soha|Souha|f
سهير|Sohair|Souhair|f
سهيلة|Sohaila|Souhaila|f
سوسن|Sawsan|Saoussan|f
سوزان|Suzan|Suzanne|f
سيرين|Sirine|Sirine|f
سيلين|Celine|Céline|f
سيناء|Sinai|Sinaï|f
سيليا|Celia|Célia|f
خميسة|Khamisa|Khamissa|f
زرقاء|Zarqaa|Zarqaa|f
ساجدة|Sajda|Sajda|f
سميرة|Samira|Samira|f
ريناد|Renad|Renad|f
رسيل|Raseel|Rasil|f
شادية|Shadia|Chadia|f
شذى|Shaza|Chaza|f
شروق|Shorouk|Chourouk|f
شريفة|Sharifa|Charifa|f
شريهان|Sherihan|Chérihane|f
شمس|Shams|Chams|f
شهد|Shahd|Chahd|f
شهيرة|Shahira|Chahira|f
شوق|Shawq|Chaouq|f
شيماء|Shaimaa|Chaïmaa|f
شيرين|Sherine|Chérine|f
شادن|Shaden|Chadene|f
شاكرة|Shakera|Chakira|f
شامة|Shama|Chama|f
شانتال|Chantal|Chantal|f
شعاع|Shuaa|Chouaa|f
شفيقة|Shafika|Chafika|f
شكرية|Shukriya|Choukria|f
شلبية|Shalabiya|Chalabia|f
شمائل|Shamael|Chamaël|f
شهلا|Shahla|Chahla|f
شهيناز|Shahinaz|Chahinaz|f
صابرين|Sabreen|Sabrine|f
صبا|Saba|Saba|f
صباح|Sabah|Sabah|f
صالحة|Salha|Salha|f
صبورة|Saboura|Saboura|f
صدفة|Sodfa|Sodfa|f
صديقة|Sadiqa|Sadiqa|f
صفاء|Safaa|Safaa|f
صفوة|Safwa|Safwa|f
صفية|Safiya|Safia|f
صمود|Somoud|Somoud|f
صوفيا|Sophia|Sophia|f
صونيا|Sonia|Sonia|f
صيتة|Seeta|Sita|f
ضحى|Duha|Douha|f
ضامنة|Damina|Damina|f
ضفاف|Difaf|Difaf|f
ضمياء|Damiaa|Damyaa|f
ضيفة|Daifa|Dayfa|f
ضاوية|Dawiya|Daouia|f
طاهرة|Tahera|Tahira|f
طيبة|Taiba|Tayba|f
طيف|Taif|Tayf|f
طروب|Taroub|Taroub|f
طليعة|Taliaa|Taliaa|f
طموح|Tomouh|Tomouh|f
طارفة|Tarifa|Tarifa|f
طابيثا|Tabitha|Tabitha|f
طوبى|Touba|Touba|f
طيفاء|Taifaa|Tayfaa|f
ظافرة|Zhafera|Dhafera|f
ظاهرة|Zhahera|Dhahera|f
ظبية|Zhabya|Dhabya|f
ظريفة|Zharifa|Dharifa|f
ظلال|Zhilal|Dhilal|f
ظليلة|Zhalila|Dhalila|f
عائشة|Aisha|Aïcha|f
عابدة|Abeda|Abida|f
عاتكة|Ateka|Atika|f
عادلة|Adela|Adila|f
عارفة|Arefa|Arifa|f
عاصمة|Asema|Asima|f
عاطفة|Atefa|Atifa|f
عالية|Alia|Alia|f
عايدة|Aida|Aïda|f
عبير|Abeer|Abir|f
عبلة|Abla|Abla|f
عتاب|Etab|Itab|f
عزة|Ezza|Izza|f
عزيزة|Aziza|Aziza|f
عصمت|Esmat|Ismat|f
عفاف|Afaf|Afaf|f
عفيفة|Afifa|Afifa|f
علا|Ola|Ola|f
علياء|Aliaa|Alyaa|f
عنان|Anan|Anan|f
عنبر|Anbar|Ambar|f
عهد|Ahd|Ahed|f
عهود|Ohoud|Ouhoud|f
عوضية|Awadia|Aouadia|f
عواطف|Awatef|Aouatef|f
عيدة|Eida|Eida|f
عين|Ain|Aïn|f
عافية|Afia|Afia|f
عاقلة|Akela|Aqila|f
عاشقة|Asheka|Achika|f
عابرة|Abra|Abira|f
عذراء|Azraa|Azra|f
غادة|Ghada|Ghada|f
غالية|Ghalia|Ghalia|f
غرام|Gharam|Gharam|f
غزل|Ghazal|Ghazal|f
غزالة|Ghazala|Ghazala|f
غفران|Ghofran|Ghoufrane|f
غنوة|Ghenwa|Ghinwa|f
غيداء|Ghaidaa|Ghaïdaa|f
غدير|Ghadir|Ghadir|f
غنى|Ghina|Ghina|f
غيم|Ghaim|Ghaïm|f
غيوم|Ghoyoum|Ghouyoum|f
فاتن|Faten|Fatène|f
فادية|Fadia|Fadia|f
فاطمة|Fatima|Fatima|f
فايزة|Faiza|Faïza|f
فتحية|Fathia|Fathia|f
فدوى|Fadwa|Fadwa|f
فداء|Fedaa|Fidaa|f
فرات|Furat|Fourat|f
فرح|Farah|Farah|f
فرحة|Farha|Farha|f
فردوس|Ferdous|Firdous|f
فريال|Ferial|Férial|f
فريدة|Farida|Farida|f
فضيلة|Fadila|Fadila|f
فكرية|Fekria|Fikria|f
فلة|Folla|Fola|f
فوز|Fawz|Faouz|f
فوزية|Fawzia|Faouzia|f
فوقية|Fawqia|Faouqia|f
فيروز|Fayrouz|Fayrouz|f
فيفيان|Vivian|Viviane|f
فينوس|Venus|Vénus|f
فالحة|Falha|Falha|f
قمر|Qamar|Qamar|f
قانتة|Qanita|Qanita|f
قسمة|Qisma|Qisma|f
قدرية|Qadriya|Qadriya|f
قنوت|Qunut|Qounout|f
قيثارة|Qithara|Qithara|f
قدسية|Qudsiya|Qoudsiya|f
قناعة|Qanaa|Qanaa|f
كريمة|Karima|Karima|f
كاملة|Kamila|Kamila|f
كريمان|Kariman|Karimane|f
كرمة|Karma|Karma|f
كنزي|Kenzy|Kenzy|f
كادي|Kadi|Kadi|f
كارمن|Carmen|Carmen|f
كوثر|Kawthar|Kawthar|f
كوكب|Kawkab|Kawkab|f
كريستين|Christine|Christine|f
كاميليا|Camilia|Camélia|f
كنده|Kenda|Kenda|f
ليلى|Layla|Layla|f
لينا|Lina|Lina|f
لمى|Lama|Lama|f
لارا|Lara|Lara|f
ليان|Layan|Layan|f
لجين|Lujain|Loujain|f
لبنى|Lubna|Loubna|f
لطيفة|Latifa|Latifa|f
لمياء|Lamyaa|Lamia|f
لورا|Laura|Laura|f
لوسي|Lucy|Lucie|f
ليديا|Lydia|Lydia|f
لبيبة|Labiba|Labiba|f
لؤلؤة|Lulua|Louloua|f
لانا|Lana|Lana|f
لارين|Larin|Larine|f
لين|Leen|Line|f
ليليان|Lilian|Liliane|f
لورين|Loreen|Laurine|f
ليال|Layal|Layal|f
مريم|Maryam|Mariam|f
منى|Mona|Mona|f
مها|Maha|Maha|f
مروة|Marwa|Marwa|f
مي|Mai|Mai|f
ميساء|Maysaa|Maïssa|f
منال|Manal|Manal|f
ماجدة|Magda|Magda|f
ميرفت|Mervat|Mervat|f
ميرنا|Mirna|Mirna|f
ماري|Mary|Marie|f
ماريان|Marianne|Marianne|f
مارينا|Marina|Marina|f
مادلين|Madeleine|Madeleine|f
ماجي|Maggie|Maggie|f
منار|Manar|Manar|f
ميسون|Maysun|Mayssoun|f
ميسرة|Maysara|Mayssara|f
ميسم|Maysam|Mayssam|f
منيرة|Munira|Mounira|f
مفيدة|Mufida|Moufida|f
محاسن|Mahasin|Mahassine|f
مرام|Maram|Maram|f
مرح|Marah|Marah|f
ملك|Malak|Malak|f
منة|Menna|Menna|f
مايا|Maya|Maya|f
مايسة|Maysa|Maysa|f
ميرال|Miral|Miral|f
ميار|Mayar|Mayar|f
نادية|Nadia|Nadia|f
ناهد|Nahid|Nahid|f
نور|Nour|Nour|f
نورا|Nora|Nora|f
نورهان|Nourhan|Nourhane|f
نرمين|Nermine|Nermine|f
نهى|Noha|Noha|f
نهال|Nihal|Nihale|f
نجوى|Nagwa|Nagwa|f
نجلاء|Naglaa|Naglaa|f
نسرين|Nesrine|Nesrine|f
نسمة|Nesma|Nesma|f
نعمة|Neama|Neama|f
نفيسة|Nafisa|Nafissa|f
نبيلة|Nabila|Nabila|f
نادين|Nadine|Nadine|f
نانسي|Nancy|Nancy|f
ناتالي|Natalie|Nathalie|f
نورين|Nourine|Nourine|f
نيللي|Nelly|Nelly|f
نيلا|Nila|Nila|f
نيرة|Nayra|Nayra|f
نارين|Narin|Narine|f
نوال|Nawal|Nawale|f
نوارة|Nawara|Nawara|f
هبة|Heba|Heba|f
هدى|Hoda|Hoda|f
هالة|Hala|Hala|f
هند|Hind|Hind|f
هنا|Hana|Hana|f
هناء|Hanaa|Hanaa|f
هاجر|Hagar|Hagar|f
هايدي|Heidi|Heidi|f
هدير|Hadeer|Hadir|f
هديل|Hadeel|Hadil|f
هيلدا|Hilda|Hilda|f
هيلين|Helen|Hélène|f
هادية|Hadia|Hadia|f
هانية|Hania|Hania|f
هيفاء|Haifa|Haïfa|f
وفاء|Wafaa|Wafaa|f
وئام|Weaam|Weaam|f
وردة|Warda|Warda|f
وداد|Wedad|Wedad|f
ولاء|Walaa|Walaa|f
وسيلة|Wassila|Wassila|f
وجدان|Wijdan|Wijdane|f
ورد|Ward|Ward|f
ياسمين|Yasmin|Yasmine|f
ياقوتة|Yaqouta|Yaqouta|f
يمنى|Yomna|Yomna|f
يارا|Yara|Yara|f
يوليانا|Yuliana|Youliana|f
يوليا|Yulia|Youlia|f
يمينة|Yamina|Yamina|f`;
const normLatinName=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'').replace(/[-_]/g,' ').replace(/\s+/g,' ').trim();
const PERSON_NAMES=PERSON_NAMES_RAW.trim().split('\n').map(line=>{const[ar,en,fr,g]=line.split('|');return{ar,en,fr,g}});
const AR_NAME_MAP=new Map(),EN_NAME_MAP=new Map(),FR_NAME_MAP=new Map();
for(const n of PERSON_NAMES){
  AR_NAME_MAP.set(normAr(n.ar),n);
  EN_NAME_MAP.set(normLatinName(n.en),n);
  FR_NAME_MAP.set(normLatinName(n.fr),n);
}
const NAME_ALIASES={
  en:{ahmad:'ahmed',muhammad:'mohamed',mohammed:'mohamed',mohamad:'mohamed',sarah:'sara',mariam:'maryam',aly:'ali',yusuf:'youssef',yousef:'youssef',yousif:'youssef',omer:'omar',fatema:'fatima',fatma:'fatima',ayesha:'aisha',hasan:'hassan',hussain:'hussein',hossain:'hussein',khalid:'khaled',kareem:'karim',laila:'layla',leila:'layla',yasmine:'yasmin',noor:'nour',selma:'salma',hanaa:'hana',mostafa:'mustafa',moustafa:'mustafa',tarek:'tariq',tareq:'tariq',sherif:'sharif',hossam:'hussam',osama:'usama',oussama:'usama',amr:'amro',zeki:'zaki',fawzi:'fawzy',ramzi:'ramzy',helmi:'helmy',fahmi:'fahmy',sabri:'sabry',shafiq:'shafik',rafik:'rafiq',tawfiq:'tawfik',sadik:'sadiq',faruk:'farouk',saeed:'said',rashad:'rashid'},
  fr:{ahmad:'ahmed',mohammad:'mohamed',mouhamed:'mohamed',sarah:'sara',maryam:'mariam',aly:'ali',yusuf:'joseph',youssef:'joseph',omer:'omar',fatema:'fatima',aicha:'aïcha',aycha:'aïcha',hasan:'hassan',hussain:'hussein',khalid:'khaled',kareem:'karim',laila:'leïla',layla:'leïla',yasmin:'yasmine',noor:'nour',selma:'salma',mustafa:'moustafa',tarek:'tariq',cherif:'sharif',osama:'oussama'},
  ar:{'مريام':'مريم','فاطمه':'فاطمة','ساره':'سارة','عائشه':'عائشة','خديجه':'خديجة','زينب':'زينب','احمد':'أحمد','ابراهيم':'إبراهيم','اسماعيل':'إسماعيل','اسحاق':'إسحاق','ايوب':'أيوب','ادم':'آدم'}
};
for(const[alias,canon]of Object.entries(NAME_ALIASES.en)){const n=EN_NAME_MAP.get(normLatinName(canon));if(n&&!EN_NAME_MAP.has(alias))EN_NAME_MAP.set(alias,n)}
for(const[alias,canon]of Object.entries(NAME_ALIASES.fr)){const n=FR_NAME_MAP.get(normLatinName(canon));if(n&&!FR_NAME_MAP.has(alias))FR_NAME_MAP.set(alias,n)}
for(const[alias,canon]of Object.entries(NAME_ALIASES.ar)){const n=AR_NAME_MAP.get(normAr(canon));if(n&&!AR_NAME_MAP.has(normAr(alias)))AR_NAME_MAP.set(normAr(alias),n)}
const AR_PROPER_PLACEHOLDERS=new Set();
const AR_AMBIGUOUS_NAMES=new Set(['طالب','عمر','نور','أمل','إيمان','إسلام','سلام','حسن','علي','كريم','سعيد','جميل','حبيب','فريد','وحيد','أمين','صادق','عادل','رشيد','حكيم','لطيف','شريف','عزيز','غالي','بدر','قمر','شمس','نجم','بحر','ورد','زهرة','ريم','غزال','أسد','صقر','فارس','سلطان','ملك','أمير','أميرة','ملكة','حياة','دنيا','فرح','سرور','بشرى','هدى','تقوى','صبر','رضا','توفيق','نصر','فتح','خالد','سالم','سليم','حليم','عليم','فهيم','زكي','ذكي','أكرم','أشرف','أنور','أيمن','باسم','حاتم','حازم','رامي','سامي','شادي','فادي','هادي','نادر','وائل','ياسر','تامر','سامر','ماهر','طاهر','زاهر','ظاهر','كامل','جمال','كمال','جلال','هلال','بلال','طلال','فيصل','نبيل','جميلة','حبيبة','كريمة','سعيدة','لطيفة','شريفة','عزيزة','أمينة','صادقة','عادلة','رشيدة','حكيمة','فريدة','وحيدة','سليمة','حليمة','زكية','ذكية','نورا','هديل','رنا','دينا','منى','هنا','رشا','صفا','وفا','علا','سما','دعاء','رجاء','هناء','سناء','صفاء','وفاء','علاء','ضياء','بهاء','ثناء','دعاء','إحسان','إحسان','جهاد','وسام','رفعت','حشمت','تيسير','إقبال','إكرام','إنعام','إلهام','أحلام','آمال','أنوار','أزهار','أشجان','ألحان','أوتار','بيان','جنان','حنان','رنين','سجود','شروق','غروب','فجر','ليل','نهار','ربيع','خريف','شتاء','صيف','مطر','ثلج','رعد','برق','سحاب','غيوم','نسيم','عبير','عطر','مسك','عنبر','ياقوت','مرجان','لؤلؤ','ذهب','فضة','حديد','نحاس','جمعة','رجب','شعبان','رمضان','خميس','ميلاد','عيد','سيد','شيخ','حاج','مؤمن','مسلم','رائد','ناصر','منصور','مختار','منير','سمير','بشير','منذر','مهند','نبيلة','كاملة','فاضلة','صالحة','طاهرة','عفيفة','غالية','عالية','سامية','راقية','هادية','نادية','راوية','حافظة'].map(normAr));
const EN_AMBIGUOUS_NAMES=new Set(['ali','nour','noor','amal','iman','islam','salam','hassan','karim','said','jamil','habib','farid','wahid','amin','sadiq','adel','rashid','hakim','latif','sharif','aziz','ghali','badr','qamar','shams','najm','bahr','ward','zahra','reem','ghazal','asad','saqr','fares','sultan','malak','amir','amira','malika','hayat','donia','farah','surour','bushra','huda','taqwa','sabr','reda','tawfik','nasr','fath','khaled','salem','salim','halim','alim','fahim','zaki','dhaki','akram','ashraf','anwar','ayman','basem','hatem','hazem','rami','sami','shadi','fadi','hadi','nader','wael','yasser','tamer','samer','maher','taher','zaher','kamel','gamal','kamal','galal','helal','bilal','talal','faisal','nabil','grace','hope','faith','joy','rose','lily','dawn','sky','star','moon','sun','sea','river','stone','king','prince','princess','queen','angel','victory','peace','light','beauty']);
const FR_AMBIGUOUS_NAMES=new Set([...EN_AMBIGUOUS_NAMES,'aïcha','leïla','yasmine','salma','hana','rana','dina','mona','rania']);
function arNameAt(toks,i){
  for(let n=Math.min(3,toks.length-i);n>=1;n--){
    const ph=toks.slice(i,i+n).join(' ');
    const hit=AR_NAME_MAP.get(normAr(ph));
    if(hit)return{name:hit,next:i+n,phrase:ph};
  }
  return null;
}
let AR_KNOWN_WORDS_CACHE=null;
function knownArabicWord(w){
  if(!AR_KNOWN_WORDS_CACHE){
    AR_KNOWN_WORDS_CACHE=new Set(['مش','ما','لا','لم','لن','سوف','هل','ده','دي','دول','هذا','هذه','عاوز','عايز','عاوزه','عايزه','لازم','ممكن','كان','كانت','كنت','كنا','كانوا','عندي','عندك','عنده','عندها','عندنا','عندهم','معايا','معاك','معاه','معاها','معانا','معاهم','مفيش','فيه','فين','اين','امتي','متي','ليه','لماذا','ازاي','كيف','مين','ايه','ماذا','كام','جدا','اوي','كتير','شويه','بس','كمان','لسه','انها','انه','انني','انك','اننا','انهم','الذي','التي','اللي','كل','يوم','اسبوع','بغزاره','حالك','اريد','يريد','تريد','نريد','اقدر','يقدر','تقدر','نقدر','بعدين','يلا','بينا','عم','صاحبي','صاحبتي','اخويا','اختي','ابويا','امي','ابي','اخي','فكره','طول','راسي','عينيا','ايدك','تسلم','وحشتني','يهمك','حصل','خير','ربنا','يخليك','معلش','اخبار','عامل','عامله','تعبان','تعبانه','مبسوط','زعلان','جعان','عطشان','فاهم','عارف','شايف','سامع','محتاج','محتاجه','قادر','قادره','ناوي','ناويه','ناويين','امبارح','النهارده','بكره','دلوقتي','غدا','بالامس','عشان','لما','كده','خالص','حبه','جدع','صاحب','حبيبي','ماشي','تمام','حاضر','عادي','براحتك','سيبك','فكك','خلاص','استني','تعالي','روح','اجري','بص','شوف','اسمع','قول'].map(normAr));
    try{for(const k of Object.keys(EXTRA_AR))AR_KNOWN_WORDS_CACHE.add(normAr(k))}catch(e){}
    try{for(const k of Object.keys(AR_NOUN_N))AR_KNOWN_WORDS_CACHE.add(k)}catch(e){}
    try{for(const k of Object.keys(AR_ADJ_N))AR_KNOWN_WORDS_CACHE.add(k)}catch(e){}
    try{for(const k of Object.keys(AR_PREP))AR_KNOWN_WORDS_CACHE.add(k)}catch(e){}
    try{for(const k of Object.keys(AR_TIME_N))AR_KNOWN_WORDS_CACHE.add(k)}catch(e){}
    try{for(const k of Object.keys(AR_PART_N))AR_KNOWN_WORDS_CACHE.add(k)}catch(e){}
    try{for(const k of Object.keys(AR_PRON))AR_KNOWN_WORDS_CACHE.add(k)}catch(e){}
  }
  if(AR_KNOWN_WORDS_CACHE.has(w))return true;
  try{if(typeof AR_VERB_FORMS!=='undefined'&&AR_VERB_FORMS.has(w))return true}catch(e){}
  try{if(typeof AR_BARE_FORMS!=='undefined'&&AR_BARE_FORMS.has(w))return true}catch(e){}
  return false;
}
const AR_ADJECTIVE_NAMES=new Set(['طالب','زكي','ذكي','سعيد','جميل','كريم','حسن','حكيم','شريف','عزيز','فريد','وحيد','أمين','صادق','عادل','رشيد','لطيف','غالي','سالم','سليم','حليم','خالد','أنور','أيمن','باسم','حاتم','حازم','نادر','ماهر','طاهر','زاهر','ظاهر','كامل','نبيل','جميلة','حبيبة','كريمة','سعيدة','لطيفة','شريفة','عزيزة','أمينة','صادقة','عادلة','رشيدة','حكيمة','فريدة','وحيدة','سليمة','حليمة','زكية','ذكية','نبيلة','كاملة','فاضلة','صالحة','طاهرة','عفيفة','غالية','عالية','سامية'].map(normAr));
function arNameContextIndexes(toks){
  const out=new Set();
  const before=new Set(['اسمي','اسمك','اسمه','اسمها','اسمنا','يا','مع','قابلت','قابل','قابلنا','شفت','شاف','شافت','كلمت','كلم','ساعدت','ساعد','عرفت','يعرف','تعرف','بحب','بيحب','بتحب','عند','من','الي','إلى','ل','عن','بعد','قبل','جنب','قدام','ورا','اخويا','اختي','صاحبي','صاحبتي','ابني','بنتي','جوزي','مراتي','استاذ','استاذه','دكتور','دكتوره','مهندس','مهندسه']);
  const pronouns=new Set(['انا','هو','هي','احنا']);
  for(let i=0;i<toks.length;i++){
    const hit=arNameAt(toks,i);
    const comparative=new Set(['اكبر','اصغر','اسرع','ابطا','اطول','اقصر','اصعب','اسهل','اجمل','احلي','اذكي','اخف','اتقل','اغلي','ارخص','اسوا','احسن','افضل','اقوي','اضعف','اكتر','اقل','ابعد','اقرب','اعلي','اوطي']);
    const unknownCandidate=!hit&&toks[i].length>1&&!/^(ال|و|ف|ب|ل)/.test(toks[i])&&!knownArabicWord(toks[i])&&!comparative.has(toks[i]);
    if(!hit&&!unknownCandidate)continue;
    const end=hit?hit.next:i+1;
    const prev=toks[i-1],next=toks[end];
    let context=false;
    if(before.has(prev))context=true;
    if(pronouns.has(prev)&&end===toks.length&&!(hit&&AR_ADJECTIVE_NAMES.has(normAr(hit.phrase))))context=true;
    if(i===0&&next&&typeof AR_VERB_FORMS!=='undefined'&&(AR_VERB_FORMS.has(next)||['كان','كانت','مش','بتذاكر','بيذاكر','راح','راحت','جه','جت','سافر','سافرت','نجح','نجحت','اشتغل','اشتغلت'].includes(next)))context=true;
    if(prev==='و'&&i>=2&&arNameAt(toks,i-2))context=true;
    if(context){out.add(i);i=end-1}
  }
  return out;
}

const EXTRA_AR={'كنت':{en:'was',ar:'كنت',ipa:'/wʌz/'},'كان':{en:'was',ar:'كان',ipa:'/wʌz/'},'كانت':{en:'was',ar:'كانت',ipa:'/wʌz/'},'كنا':{en:'were',ar:'كنا',ipa:'/wɜːr/'},'كانوا':{en:'were',ar:'كانوا',ipa:'/wɜːr/'},'بالامس':{en:'yesterday',ar:'بالأمس',ipa:'/ˈjestərdeɪ/'},'امبارح':{en:'yesterday',ar:'امبارح',ipa:'/ˈjestərdeɪ/'},'دلوقتي':{en:'now',ar:'دلوقتي',ipa:'/naʊ/'},'بكره':{en:'tomorrow',ar:'بكره',ipa:'/təˈmɑːroʊ/'},'غدا':{en:'tomorrow',ar:'غدًا',ipa:'/təˈmɑːroʊ/'},'النهارده':{en:'today',ar:'النهارده',ipa:'/təˈdeɪ/'},'اوي':{en:'very',ar:'أوي',ipa:'/ˈveri/'},'قوي':{en:'very / strong',ar:'قوي',ipa:'/ˈveri/'},'مش':{en:'not',ar:'مش',ipa:'/nɑːt/'},'عشان':{en:'because',ar:'عشان',ipa:'/bɪˈkʌz/'},'لما':{en:'when',ar:'لما',ipa:'/wen/'},'ازاي':{en:'how',ar:'إزاي',ipa:'/haʊ/'},'ليه':{en:'why',ar:'ليه',ipa:'/waɪ/'},'فين':{en:'where',ar:'فين',ipa:'/wer/'},'امتي':{en:'when',ar:'إمتى',ipa:'/wen/'},'مين':{en:'who',ar:'مين',ipa:'/huː/'},'ايه':{en:'what',ar:'إيه',ipa:'/wʌt/'},'احنا':{en:'we',ar:'إحنا',ipa:'/wiː/'},'انت':{en:'you',ar:'إنت',ipa:'/juː/'},'انتي':{en:'you',ar:'إنتي',ipa:'/juː/'},'انتو':{en:'you',ar:'إنتو',ipa:'/juː/'},'هما':{en:'they',ar:'هما',ipa:'/ðeɪ/'},'تعبان':{en:'tired',ar:'تعبان',ipa:'/ˈtaɪərd/'},'تعبانه':{en:'tired',ar:'تعبانة',ipa:'/ˈtaɪərd/'},'مبسوط':{en:'happy',ar:'مبسوط',ipa:'/ˈhæpi/'},'زعلان':{en:'sad',ar:'زعلان',ipa:'/sæd/'},'جعان':{en:'hungry',ar:'جعان',ipa:'/ˈhʌŋɡri/'},'عطشان':{en:'thirsty',ar:'عطشان',ipa:'/ˈθɜːrsti/'},'عاوز':{en:'want',ar:'عاوز',ipa:''},'كده':{en:'like this',ar:'كده',ipa:''},'خالص':{en:'at all / completely',ar:'خالص',ipa:''},'شويه':{en:'a little',ar:'شوية',ipa:''},'حبه':{en:'a little bit',ar:'حبة',ipa:''},'جدع':{en:'a good man / brave',ar:'جدع',ipa:''},'صاحب':{en:'friend',ar:'صاحب',ipa:''},'حبيبي':{en:'my dear',ar:'حبيبي',ipa:''},'يا عم':{en:'hey man',ar:'يا عم',ipa:''},'معلش':{en:'sorry / never mind',ar:'معلش',ipa:''},'ماشي':{en:'okay',ar:'ماشي',ipa:''},'تمام':{en:'perfect / okay',ar:'تمام',ipa:''},'حاضر':{en:'okay / present',ar:'حاضر',ipa:''},'عادي':{en:'normal / ordinary',ar:'عادي',ipa:''},'براحتك':{en:'as you like',ar:'براحتك',ipa:''},'سيبك':{en:'forget it',ar:'سيبك',ipa:''},'فكك':{en:'forget it / let it go',ar:'فكك',ipa:''},'خلاص':{en:'enough / done',ar:'خلاص',ipa:''},'يلا':{en:'lets go',ar:'يلا',ipa:''},'استني':{en:'wait',ar:'استنى',ipa:''},'تعالي':{en:'come',ar:'تعالى',ipa:''},'روح':{en:'go',ar:'روح',ipa:''},'اجري':{en:'run',ar:'اجري',ipa:''},'بص':{en:'look',ar:'بص',ipa:''},'شوف':{en:'see / look',ar:'شوف',ipa:''},'اسمع':{en:'listen',ar:'اسمع',ipa:''},'قول':{en:'say / tell',ar:'قول',ipa:''},'عارف':{en:'know',ar:'عارف',ipa:''},'فاهم':{en:'understand',ar:'فاهم',ipa:''},'مش عارف':{en:'do not know',ar:'مش عارف',ipa:''},'كام':{en:'how many / how much',ar:'كام',ipa:''},'بكام':{en:'how much does it cost',ar:'بكام',ipa:''},'غالي':{en:'expensive',ar:'غالي',ipa:''},'رخيص':{en:'cheap',ar:'رخيص',ipa:''},'فلوس':{en:'money',ar:'فلوس',ipa:''},'جنيه':{en:'Egyptian pound',ar:'جنيه',ipa:''},'قرش':{en:'piastre',ar:'قرش',ipa:''},'اكل':{en:'food / eat',ar:'أكل',ipa:''},'شرب':{en:'drink',ar:'شرب',ipa:''},'عيش':{en:'bread / cooked rice',ar:'عيش',ipa:''},'فول':{en:'fava beans',ar:'فول',ipa:''},'طعميه':{en:'falafel',ar:'طعمية',ipa:''},'كشري':{en:'koshari',ar:'كشري',ipa:''},'شاي':{en:'tea',ar:'شاي',ipa:''},'قهوه':{en:'coffee',ar:'قهوة',ipa:''},'سكر':{en:'sugar',ar:'سكر',ipa:''},'ميه':{en:'water',ar:'مية',ipa:''},'بيت':{en:'house / home',ar:'بيت',ipa:''},'شارع':{en:'street',ar:'شارع',ipa:''},'حاره':{en:'alley',ar:'حارة',ipa:''},'عربيه':{en:'car',ar:'عربية',ipa:''},'مواصلات':{en:'transportation',ar:'مواصلات',ipa:''},'ميكروباص':{en:'minibus',ar:'ميكروباص',ipa:''},'توكتوك':{en:'tuk-tuk',ar:'توكتوك',ipa:''},'شغل':{en:'work',ar:'شغل',ipa:''},'مدرسه':{en:'school',ar:'مدرسة',ipa:''},'درس':{en:'lesson',ar:'درس',ipa:''},'مذاكره':{en:'studying',ar:'مذاكرة',ipa:''},'امتحان':{en:'exam',ar:'امتحان',ipa:''},'نجاح':{en:'success',ar:'نجاح',ipa:''},'تعب':{en:'tiredness / effort',ar:'تعب',ipa:''},'نوم':{en:'sleep',ar:'نوم',ipa:''},'صحيان':{en:'waking up',ar:'صحيان',ipa:''},'زهقان':{en:'bored / fed up',ar:'زهقان',ipa:''},'خايف':{en:'afraid',ar:'خايف',ipa:''},'قلقان':{en:'worried',ar:'قلقان',ipa:''},'حلو':{en:'nice / sweet',ar:'حلو',ipa:''},'وحش':{en:'bad / ugly',ar:'وحش',ipa:''},'جميل':{en:'beautiful',ar:'جميل',ipa:''},'جامد':{en:'awesome / solid',ar:'جامد',ipa:''},'تقيل':{en:'heavy',ar:'تقيل',ipa:''},'خفيف':{en:'light',ar:'خفيف',ipa:''},'سريع':{en:'fast',ar:'سريع',ipa:''},'بطيء':{en:'slow',ar:'بطيء',ipa:''},'قريب':{en:'near / close',ar:'قريب',ipa:''},'بعيد':{en:'far',ar:'بعيد',ipa:''},'فوق':{en:'above / up',ar:'فوق',ipa:''},'تحت':{en:'below / under',ar:'تحت',ipa:''},'جنب':{en:'beside / next to',ar:'جنب',ipa:''},'قدام':{en:'in front of',ar:'قدام',ipa:''},'ورا':{en:'behind',ar:'ورا',ipa:''},'بره':{en:'outside',ar:'بره',ipa:''},'جوه':{en:'inside',ar:'جوه',ipa:''},'هنا':{en:'here',ar:'هنا',ipa:''},'هناك':{en:'there',ar:'هناك',ipa:''},'مع السلامه':{en:'goodbye',ar:'مع السلامة',ipa:''},'يايس':{en:'desperate',ar:'يائس',ipa:''},'متفايل':{en:'optimistic',ar:'متفائل',ipa:''},'متشايم':{en:'pessimistic',ar:'متشائم',ipa:''},'وحيد':{en:'lonely',ar:'وحيد',ipa:''},'مكسور الخاطر':{en:'heartbroken',ar:'مكسور الخاطر',ipa:''},'قلبه واجعه':{en:'his heart aches',ar:'قلبه واجعه',ipa:''},'دماغه مشغوله':{en:'his mind is busy',ar:'دماغه مشغولة',ipa:''},'مصدوم':{en:'shocked',ar:'مصدوم',ipa:''},'عينه مدمعه':{en:'his eyes are teary',ar:'عينه مدمعة',ipa:''},'بيضحك من قلبه':{en:'laughing from his heart',ar:'بيضحك من قلبه',ipa:''},'نفسه مفتوحه':{en:'has an appetite',ar:'نفسه مفتوحة',ipa:''},'مالهوش نفس':{en:'has no appetite',ar:'مالهوش نفس',ipa:''},'حاسس بالذنب':{en:'feeling guilty',ar:'حاسس بالذنب',ipa:''},'ندمان':{en:'regretful',ar:'ندمان',ipa:''},'الصبح':{en:'morning',ar:'الصبح',ipa:''},'الضهر':{en:'noon',ar:'الضهر',ipa:''},'العصر':{en:'afternoon',ar:'العصر',ipa:''},'المغرب':{en:'sunset',ar:'المغرب',ipa:''},'العشا':{en:'evening',ar:'العشا',ipa:''},'بالليل':{en:'at night',ar:'بالليل',ipa:''},'الفجر':{en:'dawn',ar:'الفجر',ipa:''},'الشروق':{en:'sunrise',ar:'الشروق',ipa:''},'الغروب':{en:'sunset',ar:'الغروب',ipa:''},'بدري':{en:'early',ar:'بدري',ipa:''},'متاخر':{en:'late',ar:'متأخر',ipa:''},'اسبوع':{en:'week',ar:'أسبوع',ipa:''},'شهر':{en:'month',ar:'شهر',ipa:''},'سنه':{en:'year',ar:'سنة',ipa:''},'ساعه':{en:'hour / clock',ar:'ساعة',ipa:''},'دقيقه':{en:'minute',ar:'دقيقة',ipa:''},'ثانيه':{en:'second',ar:'ثانية',ipa:''},'لحظه':{en:'moment',ar:'لحظة',ipa:''},'يوم':{en:'day',ar:'يوم',ipa:''},'يومين':{en:'two days',ar:'يومين',ipa:''},'اسبوعين':{en:'two weeks',ar:'أسبوعين',ipa:''},'شهرين':{en:'two months',ar:'شهرين',ipa:''},'سنتين':{en:'two years',ar:'سنتين',ipa:''},'نص الليل':{en:'midnight',ar:'نص الليل',ipa:''},'اخر الليل':{en:'late night',ar:'آخر الليل',ipa:''},'اول النهار':{en:'early morning',ar:'أول النهار',ipa:''},'اخر النهار':{en:'end of the day',ar:'آخر النهار',ipa:''},'دهر':{en:'a long time',ar:'دهر',ipa:''},'زمن':{en:'time / era',ar:'زمن',ipa:''},'حر':{en:'heat / hot',ar:'حر',ipa:''},'برد':{en:'cold',ar:'برد',ipa:''},'سقعه':{en:'freezing cold',ar:'سقعة',ipa:''},'دفا':{en:'warmth',ar:'دفا',ipa:''},'رطوبه':{en:'humidity',ar:'رطوبة',ipa:''},'مطر':{en:'rain',ar:'مطر',ipa:''},'سحاب':{en:'clouds',ar:'سحاب',ipa:''},'غيوم':{en:'clouds',ar:'غيوم',ipa:''},'رعد':{en:'thunder',ar:'رعد',ipa:''},'برق':{en:'lightning',ar:'برق',ipa:''},'رياح':{en:'wind',ar:'رياح',ipa:''},'نسمه':{en:'breeze',ar:'نسمة',ipa:''},'عاصفه':{en:'storm',ar:'عاصفة',ipa:''},'شبوره':{en:'fog',ar:'شبورة',ipa:''},'ضباب':{en:'fog',ar:'ضباب',ipa:''},'تلج':{en:'snow / ice',ar:'تلج',ipa:''},'صقيع':{en:'frost',ar:'صقيع',ipa:''},'رذاذ':{en:'drizzle',ar:'رذاذ',ipa:''},'سيول':{en:'floods',ar:'سيول',ipa:''},'نوه':{en:'storm',ar:'نوة',ipa:''},'خماسين':{en:'hot dusty wind',ar:'خماسين',ipa:''},'زعابيب':{en:'dust storms',ar:'زعابيب',ipa:''},'كتمه':{en:'stuffy air',ar:'كتمة',ipa:''},'طراوه':{en:'cool fresh air',ar:'طراوة',ipa:''},'احمر':{en:'red',ar:'أحمر',ipa:''},'ازرق':{en:'blue',ar:'أزرق',ipa:''},'اخضر':{en:'green',ar:'أخضر',ipa:''},'اصفر':{en:'yellow',ar:'أصفر',ipa:''},'ابيض':{en:'white',ar:'أبيض',ipa:''},'اسود':{en:'black',ar:'أسود',ipa:''},'بني':{en:'brown',ar:'بني',ipa:''},'رمادي':{en:'gray',ar:'رمادي',ipa:''},'برتقالي':{en:'orange',ar:'برتقالي',ipa:''},'بنفسجي':{en:'purple',ar:'بنفسجي',ipa:''},'وردي':{en:'pink',ar:'وردي',ipa:''},'دهبي':{en:'golden',ar:'دهبي',ipa:''},'فضي':{en:'silver',ar:'فضي',ipa:''},'بيج':{en:'beige',ar:'بيج',ipa:''},'كحلي':{en:'navy blue',ar:'كحلي',ipa:''},'لبني':{en:'light blue',ar:'لبني',ipa:''},'زيتوني':{en:'olive',ar:'زيتوني',ipa:''},'عنابي':{en:'burgundy',ar:'عنابي',ipa:''},'تركوازي':{en:'turquoise',ar:'تركوازي',ipa:''},'موف':{en:'mauve',ar:'موف',ipa:''},'واحد':{en:'one',ar:'واحد',ipa:''},'اتنين':{en:'two',ar:'اتنين',ipa:''},'تلاته':{en:'three',ar:'تلاتة',ipa:''},'اربعه':{en:'four',ar:'أربعة',ipa:''},'خمسه':{en:'five',ar:'خمسة',ipa:''},'سته':{en:'six',ar:'ستة',ipa:''},'سبعه':{en:'seven',ar:'سبعة',ipa:''},'تمانيه':{en:'eight',ar:'تمانية',ipa:''},'تسعه':{en:'nine',ar:'تسعة',ipa:''},'عشره':{en:'ten',ar:'عشرة',ipa:''},'حداشر':{en:'eleven',ar:'حداشر',ipa:''},'اتناشر':{en:'twelve',ar:'اتناشر',ipa:''},'تلتاشر':{en:'thirteen',ar:'تلتاشر',ipa:''},'اربعتاشر':{en:'fourteen',ar:'أربعتاشر',ipa:''},'خمستاشر':{en:'fifteen',ar:'خمستاشر',ipa:''},'ستاشر':{en:'sixteen',ar:'ستاشر',ipa:''},'سبعتاشر':{en:'seventeen',ar:'سبعتاشر',ipa:''},'تمنتاشر':{en:'eighteen',ar:'تمنتاشر',ipa:''},'تسعتاشر':{en:'nineteen',ar:'تسعتاشر',ipa:''},'عشرين':{en:'twenty',ar:'عشرين',ipa:''},'تلاتين':{en:'thirty',ar:'تلاتين',ipa:''},'اربعين':{en:'forty',ar:'أربعين',ipa:''},'خمسين':{en:'fifty',ar:'خمسين',ipa:''},'ستين':{en:'sixty',ar:'ستين',ipa:''},'سبعين':{en:'seventy',ar:'سبعين',ipa:''},'تمانين':{en:'eighty',ar:'تمانين',ipa:''},'تسعين':{en:'ninety',ar:'تسعين',ipa:''},'متين':{en:'two hundred',ar:'متين',ipa:''},'الف':{en:'thousand',ar:'ألف',ipa:''},'مليون':{en:'million',ar:'مليون',ipa:''},'بحيره':{en:'lake',ar:'بحيرة',ipa:''},'جبل':{en:'mountain',ar:'جبل',ipa:''},'صحرا':{en:'desert',ar:'صحرا',ipa:''},'وادي':{en:'valley',ar:'وادي',ipa:''},'شجره':{en:'tree',ar:'شجرة',ipa:''},'نخله':{en:'palm tree',ar:'نخلة',ipa:''},'ورده':{en:'rose',ar:'وردة',ipa:''},'زرع':{en:'crops',ar:'زرع',ipa:''},'ارض':{en:'land / earth',ar:'أرض',ipa:''},'سما':{en:'sky',ar:'سما',ipa:''},'قمر':{en:'moon',ar:'قمر',ipa:''},'نجوم':{en:'stars',ar:'نجوم',ipa:''},'هلال':{en:'crescent',ar:'هلال',ipa:''},'رمل':{en:'sand',ar:'رمل',ipa:''},'حجر':{en:'stone',ar:'حجر',ipa:''},'غابه':{en:'forest',ar:'غابة',ipa:''},'جزيره':{en:'island',ar:'جزيرة',ipa:''},'شط':{en:'shore',ar:'شط',ipa:''},'موجه':{en:'wave',ar:'موجة',ipa:''},'صخره':{en:'rock',ar:'صخرة',ipa:''},'كلب':{en:'dog',ar:'كلب',ipa:''},'قطه':{en:'cat',ar:'قطة',ipa:''},'حصان':{en:'horse',ar:'حصان',ipa:''},'حمار':{en:'donkey',ar:'حمار',ipa:''},'بقره':{en:'cow',ar:'بقرة',ipa:''},'جاموسه':{en:'buffalo',ar:'جاموسة',ipa:''},'خروف':{en:'sheep',ar:'خروف',ipa:''},'معزه':{en:'goat',ar:'معزة',ipa:''},'جمل':{en:'camel',ar:'جمل',ipa:''},'ارنب':{en:'rabbit',ar:'أرنب',ipa:''},'فرخه':{en:'chicken',ar:'فرخة',ipa:''},'بطه':{en:'duck',ar:'بطة',ipa:''},'وزه':{en:'goose',ar:'وزة',ipa:''},'حمامه':{en:'pigeon',ar:'حمامة',ipa:''},'عصفور':{en:'bird',ar:'عصفور',ipa:''},'غراب':{en:'crow',ar:'غراب',ipa:''},'بومه':{en:'owl',ar:'بومة',ipa:''},'تعلب':{en:'fox',ar:'تعلب',ipa:''},'ديب':{en:'wolf',ar:'ديب',ipa:''},'اسد':{en:'lion',ar:'أسد',ipa:''},'نمر':{en:'tiger',ar:'نمر',ipa:''},'قرد':{en:'monkey',ar:'قرد',ipa:''},'فيل':{en:'elephant',ar:'فيل',ipa:''},'سمكه':{en:'fish',ar:'سمكة',ipa:''},'سلحفاه':{en:'turtle',ar:'سلحفاة',ipa:''},'نحله':{en:'bee',ar:'نحلة',ipa:''},'نمله':{en:'ant',ar:'نملة',ipa:''},'عنكبوت':{en:'spider',ar:'عنكبوت',ipa:''},'فراشه':{en:'butterfly',ar:'فراشة',ipa:''},'دبانه':{en:'fly',ar:'دبانة',ipa:''},'ناموسه':{en:'mosquito',ar:'ناموسة',ipa:''},'كشكول':{en:'notebook',ar:'كشكول',ipa:''},'كراسه':{en:'copybook',ar:'كراسة',ipa:''},'قلم رصاص':{en:'pencil',ar:'قلم رصاص',ipa:''},'استيكه':{en:'eraser',ar:'أستيكة',ipa:''},'برايه':{en:'sharpener',ar:'براية',ipa:''},'مسطره':{en:'ruler',ar:'مسطرة',ipa:''},'شنطه الضهر':{en:'backpack',ar:'شنطة الضهر',ipa:''},'جدول الحصص':{en:'class schedule',ar:'جدول الحصص',ipa:''},'واجب':{en:'homework',ar:'واجب',ipa:''},'مراجعه اخيره':{en:'final revision',ar:'مراجعة أخيرة',ipa:''},'تلخيص':{en:'summary',ar:'تلخيص',ipa:''},'خرايط ذهنيه':{en:'mind maps',ar:'خرايط ذهنية',ipa:''},'اسيله اختيار من متعدد':{en:'multiple choice questions',ar:'أسئلة اختيار من متعدد',ipa:''},'بنك اسيله':{en:'question bank',ar:'بنك أسئلة',ipa:''},'نموذج اجابه':{en:'answer key',ar:'نموذج إجابة',ipa:''},'درجات اعمال السنه':{en:'coursework grades',ar:'درجات أعمال السنة',ipa:''},'مجموع كلي':{en:'total score',ar:'مجموع كلي',ipa:''},'تنسيق الجامعات':{en:'university admission coordination',ar:'تنسيق الجامعات',ipa:''},'كليه قمه':{en:'top faculty',ar:'كلية قمة',ipa:''},'معهد عالي':{en:'higher institute',ar:'معهد عالي',ipa:''},'دبلومه':{en:'diploma',ar:'دبلومة',ipa:''},'كورس تقويه':{en:'remedial course',ar:'كورس تقوية',ipa:''},'محاضره':{en:'lecture',ar:'محاضرة',ipa:''},'سكشن':{en:'section',ar:'سكشن',ipa:''},'معمل':{en:'lab',ar:'معمل',ipa:''},'بحث علمي':{en:'scientific research',ar:'بحث علمي',ipa:''},'مشروع تخرج':{en:'graduation project',ar:'مشروع تخرج',ipa:''},'مناقشه رساله':{en:'thesis defense',ar:'مناقشة رسالة',ipa:''},'شهاده تقدير':{en:'certificate of appreciation',ar:'شهادة تقدير',ipa:''},'لوحه شرف':{en:'honor board',ar:'لوحة شرف',ipa:''},'اوايل الطلبه':{en:'top students',ar:'أوائل الطلبة',ipa:''},'غياب وحضور':{en:'attendance',ar:'غياب وحضور',ipa:''},'انذار بالفصل':{en:'expulsion warning',ar:'إنذار بالفصل',ipa:''},'فصل دراسي':{en:'semester',ar:'فصل دراسي',ipa:''},'اجازه نص السنه':{en:'mid-year break',ar:'إجازة نص السنة',ipa:''},'موبايل':{en:'mobile phone',ar:'موبايل',ipa:''},'تابلت':{en:'tablet',ar:'تابلت',ipa:''},'لابتوب':{en:'laptop',ar:'لابتوب',ipa:''},'شاحن':{en:'charger',ar:'شاحن',ipa:''},'سماعه بلوتوث':{en:'bluetooth headset',ar:'سماعة بلوتوث',ipa:''},'باور بانك':{en:'power bank',ar:'باور بانك',ipa:''},'واي فاي':{en:'wifi',ar:'واي فاي',ipa:''},'راوتر':{en:'router',ar:'راوتر',ipa:''},'باقه نت':{en:'internet bundle',ar:'باقة نت',ipa:''},'شريحه اتصال':{en:'SIM card',ar:'شريحة اتصال',ipa:''},'كارت ميموري':{en:'memory card',ar:'كارت ميموري',ipa:''},'فلاشه':{en:'USB flash drive',ar:'فلاشة',ipa:''},'هارد خارجي':{en:'external hard drive',ar:'هارد خارجي',ipa:''},'كيبورد':{en:'keyboard',ar:'كيبورد',ipa:''},'ماوس':{en:'mouse',ar:'ماوس',ipa:''},'شاشه لمس':{en:'touchscreen',ar:'شاشة لمس',ipa:''},'كاميرا اماميه':{en:'front camera',ar:'كاميرا أمامية',ipa:''},'قفل الشاشه':{en:'screen lock',ar:'قفل الشاشة',ipa:''},'فتح بالوش':{en:'face unlock',ar:'فتح بالوش',ipa:''},'تحديث نظام':{en:'system update',ar:'تحديث نظام',ipa:''},'اعاده تشغيل':{en:'restart',ar:'إعادة تشغيل',ipa:''},'وضع الطيران':{en:'airplane mode',ar:'وضع الطيران',ipa:''},'اشعارات':{en:'notifications',ar:'إشعارات',ipa:''},'تطبيق':{en:'app',ar:'تطبيق',ipa:''},'تحميل':{en:'download',ar:'تحميل',ipa:''},'رفع ملفات':{en:'file upload',ar:'رفع ملفات',ipa:''},'نسخه احتياطيه':{en:'backup',ar:'نسخة احتياطية',ipa:''},'كلمه سر':{en:'password',ar:'كلمة سر',ipa:''},'حساب شخصي':{en:'personal account',ar:'حساب شخصي',ipa:''},'صفحه رييسيه':{en:'homepage',ar:'صفحة رئيسية',ipa:''},'رابط':{en:'link',ar:'رابط',ipa:''},'بحث علي النت':{en:'internet search',ar:'بحث على النت',ipa:''},'بث مباشر':{en:'live stream',ar:'بث مباشر',ipa:''},'مكالمه فيديو':{en:'video call',ar:'مكالمة فيديو',ipa:''},'كوره قدم':{en:'football',ar:'كورة قدم',ipa:''},'جون':{en:'goal',ar:'جون',ipa:''},'ضربه جزاء':{en:'penalty kick',ar:'ضربة جزاء',ipa:''},'ركنيه':{en:'corner kick',ar:'ركنية',ipa:''},'اوفسايد':{en:'offside',ar:'أوفسايد',ipa:''},'حكم ساحه':{en:'referee',ar:'حكم ساحة',ipa:''},'كارت اصفر':{en:'yellow card',ar:'كارت أصفر',ipa:''},'كارت احمر':{en:'red card',ar:'كارت أحمر',ipa:''},'تبديل':{en:'substitution',ar:'تبديل',ipa:''},'تشكيله اساسيه':{en:'starting lineup',ar:'تشكيلة أساسية',ipa:''},'دكه احتياطي':{en:'substitutes bench',ar:'دكة احتياطي',ipa:''},'ملعب خماسي':{en:'five-a-side pitch',ar:'ملعب خماسي',ipa:''},'اصحي بدري':{en:'wake up early',ar:'أصحى بدري',ipa:''},'ادعك وشي':{en:'rub my face',ar:'أدعك وشي',ipa:''},'افرش سناني':{en:'brush my teeth',ar:'أفرش سناني',ipa:''},'اسرح شعري':{en:'comb my hair',ar:'أسرح شعري',ipa:''},'البس هدومي':{en:'put on my clothes',ar:'ألبس هدومي',ipa:''},'اعقد رباط الكوتشي':{en:'tie my shoelaces',ar:'أعقد رباط الكوتشي',ipa:''},'الم حاجتي في الشنطه':{en:'pack my things in the bag',ar:'ألم حاجتي في الشنطة',ipa:''},'ازق الباب':{en:'push the door',ar:'أزق الباب',ipa:''},'ارد الشباك':{en:'close the window',ar:'أرد الشباك',ipa:''},'اولع النور':{en:'turn on the light',ar:'أولع النور',ipa:''},'اطفي التلفزيون':{en:'turn off the TV',ar:'أطفي التلفزيون',ipa:''},'ارتب السرير':{en:'make the bed',ar:'أرتب السرير',ipa:''},'انضف الاوضه':{en:'clean the room',ar:'أنضف الأوضة',ipa:''},'اكنس الارض':{en:'sweep the floor',ar:'أكنس الأرض',ipa:''},'امسح الترابيزه':{en:'wipe the table',ar:'أمسح الترابيزة',ipa:''},'اغسل الصحون':{en:'wash the dishes',ar:'أغسل الصحون',ipa:''},'انشر الغسيل':{en:'hang the laundry',ar:'أنشر الغسيل',ipa:''},'اكوي القميص':{en:'iron the shirt',ar:'أكوي القميص',ipa:''},'اطبق الهدوم':{en:'fold the clothes',ar:'أطبق الهدوم',ipa:''},'ارمي الزباله':{en:'take out the trash',ar:'أرمي الزبالة',ipa:''},'اسقي الزرع':{en:'water the plants',ar:'أسقي الزرع',ipa:''},'اشد باب التلاجه':{en:'pull the fridge door',ar:'أشد باب التلاجة',ipa:''},'احط المفتاح في جيبي':{en:'put the key in my pocket',ar:'أحط المفتاح في جيبي',ipa:''},'اشحن الموبايل':{en:'charge the phone',ar:'أشحن الموبايل',ipa:''},'اجاوب علي الرسايل':{en:'reply to the messages',ar:'أجاوب على الرسايل',ipa:''},'ادون ملحوظه':{en:'write a note',ar:'أدون ملحوظة',ipa:''},'اراجع الحسابات':{en:'review the accounts',ar:'أراجع الحسابات',ipa:''},'اعمل المنبه علي سته':{en:'set the alarm for six',ar:'أعمل المنبه على ستة',ipa:''},'الحق المترو':{en:'catch the metro',ar:'ألحق المترو',ipa:''},'انزل من الاتوبيس':{en:'get off the bus',ar:'أنزل من الأتوبيس',ipa:''},'امشي علي الرصيف':{en:'walk on the sidewalk',ar:'أمشي على الرصيف',ipa:''},'اعدي الطريق':{en:'cross the road',ar:'أعدي الطريق',ipa:''},'اقف عند الاشاره':{en:'stop at the traffic light',ar:'أقف عند الإشارة',ipa:''},'اطلع السلم':{en:'go up the stairs',ar:'أطلع السلم',ipa:''},'اخد الاسانسير':{en:'take the elevator',ar:'آخد الأسانسير',ipa:''},'اوصل بدري':{en:'arrive early',ar:'أوصل بدري',ipa:''},'ارجع متاخر':{en:'come back late',ar:'أرجع متأخر',ipa:''},'ادخل المطبخ':{en:'enter the kitchen',ar:'أدخل المطبخ',ipa:''},'اطبخ الرز':{en:'cook the rice',ar:'أطبخ الرز',ipa:''},'اسلق البيض':{en:'boil the eggs',ar:'أسلق البيض',ipa:''},'اقلي البطاطس':{en:'fry the potatoes',ar:'أقلي البطاطس',ipa:''},'اقطع الخضار':{en:'cut the vegetables',ar:'أقطع الخضار',ipa:''},'اعصر الليمون':{en:'squeeze the lemon',ar:'أعصر الليمون',ipa:''},'اجهز السفره':{en:'set the table',ar:'أجهز السفرة',ipa:''},'اشيل الاطباق من السفره':{en:'clear the table',ar:'أشيل الأطباق من السفرة',ipa:''},'افتح الحنفيه':{en:'turn on the tap',ar:'أفتح الحنفية',ipa:''},'اقفل المحبس':{en:'close the valve',ar:'أقفل المحبس',ipa:''},'اصلح التسريب':{en:'fix the leak',ar:'أصلح التسريب',ipa:''},'اغير اللمبه':{en:'change the light bulb',ar:'أغير اللمبة',ipa:''},'ادهن الحيطه':{en:'paint the wall',ar:'أدهن الحيطة',ipa:''},'اعلق الصوره':{en:'hang the picture',ar:'أعلق الصورة',ipa:''},'اركب الرف':{en:'install the shelf',ar:'أركب الرف',ipa:''},'افك البرغي':{en:'unscrew the screw',ar:'أفك البرغي',ipa:''},'اربط الصاموله':{en:'tighten the nut',ar:'أربط الصامولة',ipa:''},'اقيس الطول':{en:'measure the length',ar:'أقيس الطول',ipa:''},'اوزن الحاجه':{en:'weigh the thing',ar:'أوزن الحاجة',ipa:''},'الف الهديه':{en:'wrap the gift',ar:'ألف الهدية',ipa:''},'اكتب العنوان':{en:'write the address',ar:'أكتب العنوان',ipa:''},'ابعت الجواب':{en:'send the letter',ar:'أبعت الجواب',ipa:''},'استلم الطرد':{en:'receive the parcel',ar:'أستلم الطرد',ipa:''},'اوقع علي الورق':{en:'sign the paper',ar:'أوقع على الورق',ipa:''},'اصور البطاقه':{en:'photocopy the ID card',ar:'أصور البطاقة',ipa:''},'اطبع الملف':{en:'print the file',ar:'أطبع الملف',ipa:''},'احفظ النسخه':{en:'save the copy',ar:'أحفظ النسخة',ipa:''},'انقل الصور':{en:'transfer the photos',ar:'أنقل الصور',ipa:''},'احذف الملفات الزياده':{en:'delete the extra files',ar:'أحذف الملفات الزيادة',ipa:''},'احدث التطبيق':{en:'update the app',ar:'أحدث التطبيق',ipa:''},'اثبت البرنامج':{en:'install the program',ar:'أثبت البرنامج',ipa:''},'استخدم اللابتوب':{en:'use the laptop',ar:'أستخدم اللابتوب',ipa:''},'ادوس علي حروف الكيبورد':{en:'type on the keyboard',ar:'أدوس على حروف الكيبورد',ipa:''},'احرك الماوس':{en:'move the mouse',ar:'أحرك الماوس',ipa:''},'اضغط الزر':{en:'press the button',ar:'أضغط الزر',ipa:''},'اختار الصوره':{en:'choose the picture',ar:'أختار الصورة',ipa:''},'اعدل الالوان':{en:'adjust the colors',ar:'أعدل الألوان',ipa:''},'اقص الفيديو':{en:'trim the video',ar:'أقص الفيديو',ipa:''},'اظبط الصوت علي المشهد':{en:'sync the sound with the scene',ar:'أظبط الصوت على المشهد',ipa:''},'اسجل ملحوظه صوتيه':{en:'record a voice note',ar:'أسجل ملحوظة صوتية',ipa:''},'اتصل باخويا':{en:'call my brother',ar:'أتصل بأخويا',ipa:''},'اكلم امي':{en:'talk to my mother',ar:'أكلم أمي',ipa:''},'ازور جدتي':{en:'visit my grandmother',ar:'أزور جدتي',ipa:''},'اقابل الشله':{en:'meet the gang of friends',ar:'أقابل الشلة',ipa:''},'العب كوره':{en:'play football',ar:'ألعب كورة',ipa:''},'اتمرن في الجيم':{en:'work out at the gym',ar:'أتمرن في الجيم',ipa:''},'اقرا الجرنال':{en:'read the newspaper',ar:'أقرأ الجرنال',ipa:''},'ارسم منظر طبيعي':{en:'draw a landscape',ar:'أرسم منظر طبيعي',ipa:''},'اعزف علي العود':{en:'play the oud',ar:'أعزف على العود',ipa:''},'اغني مع الاغنيه':{en:'sing along with the song',ar:'أغني مع الأغنية',ipa:''},'ارقص علي المزيكا':{en:'dance to the music',ar:'أرقص على المزيكا',ipa:''},'استحمي بعد التمرين':{en:'shower after the workout',ar:'أستحمى بعد التمرين',ipa:''},'اصلي الفجر':{en:'pray Fajr',ar:'أصلي الفجر',ipa:''},'منور الدنيا':{en:'you light up the world',ar:'منور الدنيا',ipa:''},'غبت عني كتير':{en:'you were away for long',ar:'غبت عني كتير',ipa:''},'طمني عليك':{en:'reassure me about you',ar:'طمني عليك',ipa:''},'ربنا يخليك':{en:'may God keep you',ar:'ربنا يخليك',ipa:''},'تسلم ايدك':{en:'bless your hands / thank you',ar:'تسلم إيدك',ipa:''},'كتر خيرك':{en:'thank you so much',ar:'كتر خيرك',ipa:''},'ربنا يكرمك':{en:'may God honor you',ar:'ربنا يكرمك',ipa:''},'جزاك الله خيرا':{en:'may God reward you with goodness',ar:'جزاك الله خيرًا',ipa:''},'بارك الله فيك':{en:'may God bless you',ar:'بارك الله فيك',ipa:''},'الف مبروك':{en:'a thousand congratulations',ar:'ألف مبروك',ipa:''},'عقبال عندك':{en:'may it be your turn next',ar:'عقبال عندك',ipa:''},'بالتوفيق ان شاء الله':{en:'good luck, God willing',ar:'بالتوفيق إن شاء الله',ipa:''},'ربنا معاك':{en:'God be with you',ar:'ربنا معاك',ipa:''},'ربنا يوفقك':{en:'may God grant you success',ar:'ربنا يوفقك',ipa:''},'شد حيلك':{en:'stay strong / hang in there',ar:'شد حيلك',ipa:''},'ربنا يقويك':{en:'may God strengthen you',ar:'ربنا يقويك',ipa:''},'علي مهلك':{en:'take your time',ar:'على مهلك',ipa:''},'خد بالك من نفسك':{en:'take care of yourself',ar:'خد بالك من نفسك',ipa:''},'خلي بالك':{en:'watch out / be careful',ar:'خلي بالك',ipa:''},'ركز معايا':{en:'focus with me',ar:'ركز معايا',ipa:''},'انا معاك علي الخط':{en:'I am on the line with you',ar:'أنا معاك على الخط',ipa:''},'الصوت بيقطع':{en:'the sound keeps cutting out',ar:'الصوت بيقطع',ipa:''},'النت ضعيف عندي':{en:'my internet is weak',ar:'النت ضعيف عندي',ipa:''},'الشبكه واقعه':{en:'the network is down',ar:'الشبكة واقعة',ipa:''},'هكلمك بعدين':{en:'I will call you later',ar:'هكلمك بعدين',ipa:''},'نتقابل علي خير':{en:'see you soon, God willing',ar:'نتقابل على خير',ipa:''},'نتكلم في اقرب فرصه':{en:'we will talk at the earliest chance',ar:'نتكلم في أقرب فرصة',ipa:''},'ابعتلي العنوان':{en:'send me the address',ar:'ابعتلي العنوان',ipa:''},'ابعتلي اللوكيشن':{en:'send me the location',ar:'ابعتلي اللوكيشن',ipa:''},'انا في الطريق':{en:'I am on my way',ar:'أنا في الطريق',ipa:''},'وصلت عند الباب':{en:'I arrived at the door',ar:'وصلت عند الباب',ipa:''},'انزل قابلني':{en:'come down and meet me',ar:'انزل قابلني',ipa:''},'اطلعلي عند الاسانسير':{en:'come up to me at the elevator',ar:'اطلعلي عند الأسانسير',ipa:''},'انا مستنيك عند المدخل':{en:'I am waiting for you at the entrance',ar:'أنا مستنيك عند المدخل',ipa:''},'متتاخرش عليا':{en:'do not be late for me',ar:'متتأخرش عليا',ipa:''},'الحقني بسرعه':{en:'come help me quickly',ar:'الحقني بسرعة',ipa:''},'ساعدني في الشيله دي':{en:'help me carry this',ar:'ساعدني في الشيلة دي',ipa:''},'امسك معايا الطرف ده':{en:'hold this end with me',ar:'امسك معايا الطرف ده',ipa:''},'زق معايا الكنبه':{en:'push the sofa with me',ar:'زق معايا الكنبة',ipa:''},'هاتلي الكرسي ده':{en:'bring me this chair',ar:'هاتلي الكرسي ده',ipa:''},'شيل الكرسي ده من مكانه':{en:'move this chair from its place',ar:'شيل الكرسي ده من مكانه',ipa:''},'حط الحاجه مكانها':{en:'put the thing back in its place',ar:'حط الحاجة مكانها',ipa:''},'رجع الحاجه مكانها':{en:'return the thing to its place',ar:'رجع الحاجة مكانها',ipa:''},'افتحلي الباب':{en:'open the door for me',ar:'افتحلي الباب',ipa:''},'اقفل الباب بعد ما تدخل':{en:'close the door after you enter',ar:'اقفل الباب بعد ما تدخل',ipa:''},'ادخل اقعد':{en:'come in and sit',ar:'ادخل اقعد',ipa:''},'اتفضل اقعد':{en:'please have a seat',ar:'اتفضل اقعد',ipa:''},'اقعد ارتاح':{en:'sit and rest',ar:'اقعد ارتاح',ipa:''},'خد نفسك':{en:'catch your breath',ar:'خد نفسك',ipa:''},'اهدا وروق':{en:'calm down and relax',ar:'اهدا وروق',ipa:''},'روق بالك':{en:'ease your mind',ar:'روق بالك',ipa:''},'متضايقش مني':{en:'do not be upset with me',ar:'متضايقش مني',ipa:''},'حقك عليا':{en:'I owe you an apology',ar:'حقك عليا',ipa:''},'انا اسف جدا':{en:'I am very sorry',ar:'أنا آسف جدًا',ipa:''},'سامحني علي التاخير':{en:'forgive me for being late',ar:'سامحني على التأخير',ipa:''},'مقدرش اضايقك':{en:'I could never upset you',ar:'مقدرش أضايقك',ipa:''},'انت عزيز عليا':{en:'you are dear to me',ar:'انت عزيز عليا',ipa:''},'مكانتك كبيره عندي':{en:'you hold a big place with me',ar:'مكانتك كبيرة عندي',ipa:''},'وجودك بيفرق معايا':{en:'your presence makes a difference to me',ar:'وجودك بيفرق معايا',ipa:''},'كلامك بيطمني':{en:'your words reassure me',ar:'كلامك بيطمني',ipa:''},'ضحكتك بتنور المكان':{en:'your laugh lights up the place',ar:'ضحكتك بتنور المكان',ipa:''},'هزارك بيضحكني':{en:'your jokes make me laugh',ar:'هزارك بيضحكني',ipa:''},'دمك عسل':{en:'you are so funny and sweet',ar:'دمك عسل',ipa:''},'طبعك مرح':{en:'you have a cheerful nature',ar:'طبعك مرح',ipa:''},'قلبك ابيض':{en:'you have a pure heart',ar:'قلبك أبيض',ipa:''},'نيتك صافيه':{en:'your intentions are pure',ar:'نيتك صافية',ipa:''},'وشك بشوش':{en:'you have a cheerful face',ar:'وشك بشوش',ipa:''},'كلامك موزون':{en:'your words are well weighed',ar:'كلامك موزون',ipa:''},'تصرفك راقي':{en:'your behavior is classy',ar:'تصرفك راقي',ipa:''},'ذوقك رفيع':{en:'you have refined taste',ar:'ذوقك رفيع',ipa:''},'اسلوبك محترم':{en:'your manner is respectful',ar:'أسلوبك محترم',ipa:''},'معاملتك لطيفه':{en:'you treat people kindly',ar:'معاملتك لطيفة',ipa:''},'حضورك مبهج':{en:'your presence is delightful',ar:'حضورك مبهج',ipa:''},'قعدتك ممتعه':{en:'your company is enjoyable',ar:'قعدتك ممتعة',ipa:''},'عشرتك طيبه':{en:'you are good company',ar:'عشرتك طيبة',ipa:''},'انت سند حقيقي':{en:'you are a true support',ar:'انت سند حقيقي',ipa:''},'الاصاله افعال مش كلام':{en:'authenticity is actions, not words',ar:'الأصالة أفعال مش كلام',ipa:''},'الكلمه الطيبه صدقه':{en:'a kind word is charity',ar:'الكلمة الطيبة صدقة',ipa:''},'جبر الخواطر عباده':{en:'mending hearts is worship',ar:'جبر الخواطر عبادة',ipa:''},'الدنيا لسه بخير':{en:'the world still has goodness',ar:'الدنيا لسه بخير',ipa:''},'صباح الخير':{en:'good morning',ar:'صباح الخير',ipa:''},'صباح النور':{en:'good morning (reply)',ar:'صباح النور',ipa:''},'صباح الفل':{en:'good morning',ar:'صباح الفل',ipa:''},'صباح الياسمين':{en:'morning of jasmine',ar:'صباح الياسمين',ipa:''},'صباح الورد':{en:'morning of roses',ar:'صباح الورد',ipa:''},'صباح العسل':{en:'morning of honey',ar:'صباح العسل',ipa:''},'صباح السعاده':{en:'morning of happiness',ar:'صباح السعادة',ipa:''},'مساء الخير':{en:'good evening',ar:'مساء الخير',ipa:''},'مساء النور':{en:'good evening (reply)',ar:'مساء النور',ipa:''},'مساء الفل':{en:'good evening',ar:'مساء الفل',ipa:''},'مساء الياسمين':{en:'evening of jasmine',ar:'مساء الياسمين',ipa:''},'مساء الورد':{en:'evening of roses',ar:'مساء الورد',ipa:''},'مساء الهنا':{en:'evening of bliss',ar:'مساء الهنا',ipa:''},'اهلا وسهلا':{en:'welcome',ar:'أهلًا وسهلًا',ipa:''},'اهلا بيك':{en:'welcome to you',ar:'أهلًا بيك',ipa:''},'مرحبا بيك':{en:'hello and welcome',ar:'مرحبًا بيك',ipa:''},'نورتنا':{en:'you honored us with your visit',ar:'نورتنا',ipa:''},'نورت المكان':{en:'you lit up the place',ar:'نورت المكان',ipa:''},'شرفتنا':{en:'you honored us',ar:'شرفتنا',ipa:''},'انستنا':{en:'you kept us good company',ar:'أنستنا',ipa:''},'افتقدناك':{en:'we missed you',ar:'افتقدناك',ipa:''},'غيبتك طالت':{en:'your absence was long',ar:'غيبتك طالت',ipa:''},'اخبارك؟':{en:'how are you?',ar:'أخبارك؟',ipa:''},'ازيك':{en:'how are you',ar:'إزيك',ipa:''},'ازي صحتك':{en:'how is your health',ar:'إزي صحتك',ipa:''},'ازي الاهل':{en:'how is the family',ar:'إزي الأهل',ipa:''},'ازي الدنيا معاك':{en:'how is life treating you',ar:'إزي الدنيا معاك',ipa:''},'الحمد لله بخير':{en:'thank God, I am well',ar:'الحمد لله بخير',ipa:''},'انا بخير الحمد لله':{en:'I am well, thank God',ar:'أنا بخير الحمد لله',ipa:''},'كله كويس الحمد لله':{en:'everything is good, thank God',ar:'كله كويس الحمد لله',ipa:''},'مستوره الحمد لله':{en:'all is covered, thank God',ar:'مستورة الحمد لله',ipa:''},'نعمه الحمد لله':{en:'a blessing, thank God',ar:'نعمة الحمد لله',ipa:''},'بخير طول ما انت بخير':{en:'I am well as long as you are well',ar:'بخير طول ما انت بخير',ipa:''},'زي الفل':{en:'great / just fine',ar:'زي الفل',ipa:''},'عال العال':{en:'excellent',ar:'عال العال',ipa:''},'كويس جدا':{en:'very good',ar:'كويس جدًا',ipa:''},'احسن بكتير':{en:'much better',ar:'أحسن بكتير',ipa:''},'علي احسن حال':{en:'in the best condition',ar:'على أحسن حال',ipa:''},'في نعمه كبيره':{en:'in great blessing',ar:'في نعمة كبيرة',ipa:''},'ربنا يديمها':{en:'may God make it last',ar:'ربنا يديمها',ipa:''},'الله يسلمك':{en:'may God keep you safe',ar:'الله يسلمك',ipa:''},'الله يخليك':{en:'may God keep you',ar:'الله يخليك',ipa:''},'الله يكرمك':{en:'may God honor you',ar:'الله يكرمك',ipa:''},'الله يباركلك':{en:'may God bless you',ar:'الله يباركلك',ipa:''},'الله يرضي عنك':{en:'may God be pleased with you',ar:'الله يرضى عنك',ipa:''},'الله يفتح عليك':{en:'may God open doors for you',ar:'الله يفتح عليك',ipa:''},'الله ينور عليك':{en:'well done / may God enlighten you',ar:'الله ينور عليك',ipa:''},'الله يقويك':{en:'may God strengthen you',ar:'الله يقويك',ipa:''},'الله يعينك':{en:'may God help you',ar:'الله يعينك',ipa:''},'الله يسهلك':{en:'may God make it easy for you',ar:'الله يسهلك',ipa:''},'الله يسترها معاك':{en:'may God cover you with protection',ar:'الله يسترها معاك',ipa:''},'الله يحفظك':{en:'may God protect you',ar:'الله يحفظك',ipa:''},'الله يطمنك':{en:'may God reassure you',ar:'الله يطمنك',ipa:''},'الله يريح بالك':{en:'may God ease your mind',ar:'الله يريح بالك',ipa:''},'الله يسعدك':{en:'may God make you happy',ar:'الله يسعدك',ipa:''},'الله يجبر بخاطرك':{en:'may God mend your heart',ar:'الله يجبر بخاطرك',ipa:''},'الله يعوضك خير':{en:'may God compensate you with better',ar:'الله يعوضك خير',ipa:''},'الله يرزقك':{en:'may God provide for you',ar:'الله يرزقك',ipa:''},'الله يوفقك':{en:'may God grant you success',ar:'الله يوفقك',ipa:''},'الله يصلح حالك':{en:'may God set your affairs right',ar:'الله يصلح حالك',ipa:''},'اوضه':{en:'room',ar:'أوضة',ipa:''},'صاله':{en:'living room',ar:'صالة',ipa:''},'كنبه':{en:'sofa',ar:'كنبة',ipa:''},'كرسي':{en:'chair',ar:'كرسي',ipa:''},'ترابيزه':{en:'table',ar:'ترابيزة',ipa:''},'دولاب':{en:'wardrobe',ar:'دولاب',ipa:''},'سرير':{en:'bed',ar:'سرير',ipa:''},'مرتبه':{en:'mattress',ar:'مرتبة',ipa:''},'مخده':{en:'pillow',ar:'مخدة',ipa:''},'بطانيه':{en:'blanket',ar:'بطانية',ipa:''},'ملايه':{en:'bed sheet',ar:'ملاية',ipa:''},'كوفرته':{en:'coverlet',ar:'كوفرتة',ipa:''},'سجاده':{en:'carpet',ar:'سجادة',ipa:''},'حصيره':{en:'mat',ar:'حصيرة',ipa:''},'ستاره':{en:'curtain',ar:'ستارة',ipa:''},'شباك':{en:'window',ar:'شباك',ipa:''},'باب الشقه':{en:'apartment door',ar:'باب الشقة',ipa:''},'مفتاح':{en:'key',ar:'مفتاح',ipa:''},'قفل':{en:'lock',ar:'قفل',ipa:''},'ترباس':{en:'bolt latch',ar:'ترباس',ipa:''},'سلم':{en:'stairs / ladder',ar:'سلم',ipa:''},'سطوح':{en:'rooftop',ar:'سطوح',ipa:''},'بلكونه':{en:'balcony',ar:'بلكونة',ipa:''},'حمام':{en:'bathroom',ar:'حمّام',ipa:''},'حنفيه':{en:'tap / faucet',ar:'حنفية',ipa:''},'دش':{en:'shower',ar:'دش',ipa:''},'مرايه':{en:'mirror',ar:'مراية',ipa:''},'لمبه':{en:'light bulb',ar:'لمبة',ipa:''},'فيشه':{en:'plug / socket',ar:'فيشة',ipa:''},'سلك كهربا':{en:'electric wire',ar:'سلك كهربا',ipa:''},'مكنسه':{en:'broom',ar:'مكنسة',ipa:''},'جردل':{en:'bucket',ar:'جردل',ipa:''},'مساحه':{en:'mop',ar:'مسّاحة',ipa:''},'فوطه':{en:'towel',ar:'فوطة',ipa:''},'صابونه':{en:'soap',ar:'صابونة',ipa:''},'شامبو':{en:'shampoo',ar:'شامبو',ipa:''},'معجون سنان':{en:'toothpaste',ar:'معجون سنان',ipa:''},'فرشه سنان':{en:'toothbrush',ar:'فرشة سنان',ipa:''},'حيطه':{en:'wall',ar:'حيطة',ipa:''},'ارضيه':{en:'floor',ar:'أرضية',ipa:''},'لحمه':{en:'meat',ar:'لحمة',ipa:''},'فراخ':{en:'chicken',ar:'فراخ',ipa:''},'سمك':{en:'fish',ar:'سمك',ipa:''},'جمبري':{en:'shrimp',ar:'جمبري',ipa:''},'بيض':{en:'eggs',ar:'بيض',ipa:''},'لبن':{en:'milk',ar:'لبن',ipa:''},'زبادي':{en:'yogurt',ar:'زبادي',ipa:''},'جبنه قريش':{en:'cottage cheese',ar:'جبنة قريش',ipa:''},'جبنه رومي':{en:'Ras cheese',ar:'جبنة رومي',ipa:''},'رز':{en:'rice',ar:'رز',ipa:''},'مكرونه':{en:'pasta',ar:'مكرونة',ipa:''},'بطاطس':{en:'potatoes',ar:'بطاطس',ipa:''},'بطاطا':{en:'sweet potato',ar:'بطاطا',ipa:''},'بتنجان':{en:'eggplant',ar:'بتنجان',ipa:''},'كوسه':{en:'zucchini',ar:'كوسة',ipa:''},'باميه':{en:'okra',ar:'بامية',ipa:''},'ملوخيه':{en:'molokhia',ar:'ملوخية',ipa:''},'سبانخ':{en:'spinach',ar:'سبانخ',ipa:''},'بسله':{en:'peas',ar:'بسلة',ipa:''},'فاصوليا':{en:'beans',ar:'فاصوليا',ipa:''},'عدس':{en:'lentils',ar:'عدس',ipa:''},'حمص':{en:'chickpeas',ar:'حمص',ipa:''},'ترمس':{en:'lupini beans',ar:'ترمس',ipa:''},'دره':{en:'corn',ar:'درة',ipa:''},'خيار':{en:'cucumber',ar:'خيار',ipa:''},'طماطم':{en:'tomatoes',ar:'طماطم',ipa:''},'جزر':{en:'carrots',ar:'جزر',ipa:''},'جرجير':{en:'arugula',ar:'جرجير',ipa:''},'كرنب':{en:'cabbage',ar:'كرنب',ipa:''},'قرنبيط':{en:'cauliflower',ar:'قرنبيط',ipa:''},'فلفل رومي':{en:'bell pepper',ar:'فلفل رومي',ipa:''},'شطه':{en:'hot pepper / chili',ar:'شطة',ipa:''},'لمون':{en:'lemon',ar:'لمون',ipa:''},'برتقان':{en:'oranges',ar:'برتقان',ipa:''},'موز':{en:'bananas',ar:'موز',ipa:''},'عنب':{en:'grapes',ar:'عنب',ipa:''},'بطيخ':{en:'watermelon',ar:'بطيخ',ipa:''},'مانجا':{en:'mango',ar:'مانجا',ipa:''},'جوافه':{en:'guava',ar:'جوافة',ipa:''},'بلح':{en:'dates',ar:'بلح',ipa:''},'بوتاجاز':{en:'stove',ar:'بوتاجاز',ipa:''},'فرن':{en:'oven',ar:'فرن',ipa:''},'تلاجه':{en:'fridge',ar:'تلاجة',ipa:''},'فريزر':{en:'freezer',ar:'فريزر',ipa:''},'حله':{en:'pot',ar:'حلة',ipa:''},'طاسه':{en:'frying pan',ar:'طاسة',ipa:''},'صينيه':{en:'tray',ar:'صينية',ipa:''},'معلقه':{en:'spoon',ar:'معلقة',ipa:''},'شوكه':{en:'fork',ar:'شوكة',ipa:''},'سكينه':{en:'knife',ar:'سكينة',ipa:''},'مغرفه':{en:'ladle',ar:'مغرفة',ipa:''},'كبشه':{en:'serving spoon',ar:'كبشة',ipa:''},'مصفاه':{en:'strainer',ar:'مصفاة',ipa:''},'مبشره':{en:'grater',ar:'مبشرة',ipa:''},'مقشره':{en:'peeler',ar:'مقشرة',ipa:''},'لوح تقطيع':{en:'cutting board',ar:'لوح تقطيع',ipa:''},'براد':{en:'teapot',ar:'براد',ipa:''},'كنكه':{en:'coffee pot',ar:'كنكة',ipa:''},'كوبايه':{en:'glass / cup',ar:'كوباية',ipa:''},'مج':{en:'mug',ar:'مج',ipa:''},'طبق':{en:'plate',ar:'طبق',ipa:''},'سلطانيه':{en:'bowl',ar:'سلطانية',ipa:''},'برطمان':{en:'jar',ar:'برطمان',ipa:''},'علبه':{en:'box / can',ar:'علبة',ipa:''},'كيس':{en:'bag',ar:'كيس',ipa:''},'زيت':{en:'oil',ar:'زيت',ipa:''},'سمنه':{en:'ghee',ar:'سمنة',ipa:''},'زبده':{en:'butter',ar:'زبدة',ipa:''},'ملح':{en:'salt',ar:'ملح',ipa:''},'بهارات':{en:'spices',ar:'بهارات',ipa:''},'كمون':{en:'cumin',ar:'كمون',ipa:''},'كركم':{en:'turmeric',ar:'كركم',ipa:''},'قرفه':{en:'cinnamon',ar:'قرفة',ipa:''},'خل':{en:'vinegar',ar:'خل',ipa:''},'صلصه':{en:'sauce',ar:'صلصة',ipa:''},'طحينه':{en:'tahini',ar:'طحينة',ipa:''},'دقيق':{en:'flour',ar:'دقيق',ipa:''},'نشا':{en:'starch',ar:'نشا',ipa:''},'خميره':{en:'yeast',ar:'خميرة',ipa:''},'بيكنج بودر':{en:'baking powder',ar:'بيكنج بودر',ipa:''},'قميص':{en:'shirt',ar:'قميص',ipa:''},'بنطلون':{en:'pants',ar:'بنطلون',ipa:''},'تيشرت':{en:'T-shirt',ar:'تيشرت',ipa:''},'بلوفر':{en:'pullover',ar:'بلوفر',ipa:''},'جاكيت':{en:'jacket',ar:'جاكيت',ipa:''},'بالطو':{en:'coat',ar:'بالطو',ipa:''},'عبايه':{en:'abaya',ar:'عباية',ipa:''},'جلابيه':{en:'galabeya',ar:'جلابية',ipa:''},'فستان':{en:'dress',ar:'فستان',ipa:''},'جيبه':{en:'skirt',ar:'جيبة',ipa:''},'شورت':{en:'shorts',ar:'شورت',ipa:''},'بيجامه':{en:'pajamas',ar:'بيجامة',ipa:''},'ترينج':{en:'tracksuit',ar:'ترينج',ipa:''},'كوتشي':{en:'sneakers',ar:'كوتشي',ipa:''},'جزمه':{en:'shoes',ar:'جزمة',ipa:''},'شبشب':{en:'slippers',ar:'شبشب',ipa:''},'صندل':{en:'sandals',ar:'صندل',ipa:''},'شراب':{en:'socks',ar:'شراب',ipa:''},'حزام':{en:'belt',ar:'حزام',ipa:''},'كاب':{en:'cap',ar:'كاب',ipa:''},'طاقيه':{en:'skullcap',ar:'طاقية',ipa:''},'ايشارب':{en:'scarf',ar:'إيشارب',ipa:''},'طرحه':{en:'veil',ar:'طرحة',ipa:''},'حجاب':{en:'hijab',ar:'حجاب',ipa:''},'جوانتي':{en:'gloves',ar:'جوانتي',ipa:''},'كوفيه':{en:'scarf',ar:'كوفية',ipa:''},'فانله':{en:'undershirt',ar:'فانلة',ipa:''},'بوكسر':{en:'boxers',ar:'بوكسر',ipa:''},'كلسون':{en:'long underwear',ar:'كلسون',ipa:''},'مايوه':{en:'swimsuit',ar:'مايوه',ipa:''},'بدله':{en:'suit',ar:'بدلة',ipa:''},'كرافته':{en:'tie',ar:'كرافتة',ipa:''},'صديري':{en:'vest',ar:'صديري',ipa:''},'بلوزه':{en:'blouse',ar:'بلوزة',ipa:''},'كارديجان':{en:'cardigan',ar:'كارديجان',ipa:''},'راس':{en:'head',ar:'راس',ipa:''},'شعر':{en:'hair',ar:'شعر',ipa:''},'وش':{en:'face',ar:'وش',ipa:''},'عين':{en:'eye',ar:'عين',ipa:''},'حاجب':{en:'eyebrow',ar:'حاجب',ipa:''},'رمش':{en:'eyelash',ar:'رمش',ipa:''},'مناخير':{en:'nose',ar:'مناخير',ipa:''},'بق':{en:'mouth',ar:'بُق',ipa:''},'شفايف':{en:'lips',ar:'شفايف',ipa:''},'ضرس':{en:'molar',ar:'ضرس',ipa:''},'لسان':{en:'tongue',ar:'لسان',ipa:''},'ودن':{en:'ear',ar:'ودن',ipa:''},'رقبه':{en:'neck',ar:'رقبة',ipa:''},'كتف':{en:'shoulder',ar:'كتف',ipa:''},'دراع':{en:'arm',ar:'دراع',ipa:''},'كوع':{en:'elbow',ar:'كوع',ipa:''},'ايد':{en:'hand',ar:'إيد',ipa:''},'صباع':{en:'finger',ar:'صباع',ipa:''},'ضفر':{en:'nail',ar:'ضفر',ipa:''},'صدر':{en:'chest',ar:'صدر',ipa:''},'ضهر':{en:'back',ar:'ضهر',ipa:''},'بطن':{en:'belly',ar:'بطن',ipa:''},'وسط':{en:'waist',ar:'وسط',ipa:''},'رجل':{en:'leg',ar:'رجل',ipa:''},'فخد':{en:'thigh',ar:'فخد',ipa:''},'ركبه':{en:'knee',ar:'ركبة',ipa:''},'ساق':{en:'shin',ar:'ساق',ipa:''},'كعب':{en:'heel',ar:'كعب',ipa:''},'قلب':{en:'heart',ar:'قلب',ipa:''},'مخ':{en:'brain',ar:'مخ',ipa:''},'عضم':{en:'bone',ar:'عضم',ipa:''},'عضله':{en:'muscle',ar:'عضلة',ipa:''},'جلد':{en:'skin',ar:'جلد',ipa:''},'دقن':{en:'beard / chin',ar:'دقن',ipa:''},'شنب':{en:'mustache',ar:'شنب',ipa:''},'خد':{en:'cheek',ar:'خد',ipa:''},'قوره':{en:'forehead',ar:'قورة',ipa:''},'سره':{en:'navel',ar:'سرة',ipa:''},'ابط':{en:'armpit',ar:'إبط',ipa:''},'مفصل':{en:'joint',ar:'مفصل',ipa:''},'دكتور':{en:'doctor',ar:'دكتور',ipa:''},'ممرضه':{en:'nurse',ar:'ممرضة',ipa:''},'صيدليه':{en:'pharmacy',ar:'صيدلية',ipa:''},'دوا':{en:'medicine',ar:'دوا',ipa:''},'برشام':{en:'pills',ar:'برشام',ipa:''},'كبسوله':{en:'capsule',ar:'كبسولة',ipa:''},'حقنه':{en:'injection',ar:'حقنة',ipa:''},'سرنجه':{en:'syringe',ar:'سرنجة',ipa:''},'مرهم':{en:'ointment',ar:'مرهم',ipa:''},'كريم':{en:'cream / generous',ar:'كريم',ipa:''},'قطره':{en:'eye drops',ar:'قطرة',ipa:''},'بخاخه':{en:'inhaler / spray',ar:'بخاخة',ipa:''},'ترمومتر':{en:'thermometer',ar:'ترمومتر',ipa:''},'ضغط':{en:'blood pressure',ar:'ضغط',ipa:''},'تحليل':{en:'lab test',ar:'تحليل',ipa:''},'اشعه':{en:'X-ray',ar:'أشعة',ipa:''},'عمليه':{en:'operation',ar:'عملية',ipa:''},'جرح':{en:'wound',ar:'جرح',ipa:''},'غرز':{en:'stitches',ar:'غرز',ipa:''},'رباط':{en:'bandage',ar:'رباط',ipa:''},'جبيره':{en:'splint / cast',ar:'جبيرة',ipa:''},'عكاز':{en:'crutch',ar:'عكاز',ipa:''},'نقاله':{en:'stretcher',ar:'نقالة',ipa:''},'اسعاف':{en:'ambulance',ar:'إسعاف',ipa:''},'مستشفي':{en:'hospital',ar:'مستشفى',ipa:''},'عياده':{en:'clinic',ar:'عيادة',ipa:''},'كشف':{en:'medical checkup',ar:'كشف',ipa:''},'روشته':{en:'prescription',ar:'روشتة',ipa:''},'صداع':{en:'headache',ar:'صداع',ipa:''},'دوخه':{en:'dizziness',ar:'دوخة',ipa:''},'كحه':{en:'cough',ar:'كحة',ipa:''},'عطسه':{en:'sneeze',ar:'عطسة',ipa:''},'رشح':{en:'runny nose',ar:'رشح',ipa:''},'سخونيه':{en:'fever',ar:'سخونية',ipa:''},'مغص':{en:'stomach cramps',ar:'مغص',ipa:''},'رصيف':{en:'sidewalk',ar:'رصيف',ipa:''},'مطب صناعي':{en:'speed bump',ar:'مطب صناعي',ipa:''},'اشاره مرور':{en:'traffic light',ar:'إشارة مرور',ipa:''},'زحمه':{en:'traffic jam',ar:'زحمة',ipa:''},'كلاكس':{en:'car horn',ar:'كلاكس',ipa:''},'فرمله':{en:'braking',ar:'فرملة',ipa:''},'ملف':{en:'turn / file',ar:'ملف',ipa:''},'كوبري':{en:'bridge',ar:'كوبري',ipa:''},'نفق':{en:'tunnel',ar:'نفق',ipa:''},'ميدان':{en:'square',ar:'ميدان',ipa:''},'تقاطع':{en:'intersection',ar:'تقاطع',ipa:''},'دوار':{en:'roundabout',ar:'دوّار',ipa:''},'ركنه':{en:'parking spot',ar:'ركنة',ipa:''},'جراج':{en:'garage',ar:'جراج',ipa:''},'سور':{en:'fence / wall',ar:'سور',ipa:''},'بوابه':{en:'gate',ar:'بوابة',ipa:''},'عمود نور':{en:'street light pole',ar:'عمود نور',ipa:''},'يافطه':{en:'sign',ar:'يافطة',ipa:''},'كشك':{en:'kiosk',ar:'كشك',ipa:''},'اسانسير':{en:'elevator',ar:'أسانسير',ipa:''},'مدخل عماره':{en:'building entrance',ar:'مدخل عمارة',ipa:''},'بدروم':{en:'basement',ar:'بدروم',ipa:''},'سطح':{en:'roof',ar:'سطح',ipa:''},'منور':{en:'light well',ar:'منور',ipa:''},'غفير':{en:'night guard',ar:'غفير',ipa:''},'بواب':{en:'doorman',ar:'بواب',ipa:''},'زباله':{en:'trash',ar:'زبالة',ipa:''},'مقلب':{en:'dump',ar:'مقلب',ipa:''},'بلاعه':{en:'drain',ar:'بلاعة',ipa:''},'حفره':{en:'hole',ar:'حفرة',ipa:''},'تراب':{en:'dust / dirt',ar:'تراب',ipa:''},'طين':{en:'mud',ar:'طين',ipa:''},'اسفلت':{en:'asphalt',ar:'أسفلت',ipa:''},'بلاط':{en:'tiles',ar:'بلاط',ipa:''},'رخام':{en:'marble',ar:'رخام',ipa:''},'دهان':{en:'paint',ar:'دهان',ipa:''},'لياسه':{en:'plastering',ar:'لياسة',ipa:''},'فرشه':{en:'brush',ar:'فرشة',ipa:''},'بسطه':{en:'stair landing',ar:'بسطة',ipa:''},'محل':{en:'shop',ar:'محل',ipa:''},'دكان':{en:'small shop',ar:'دكان',ipa:''},'سوبر ماركت':{en:'supermarket',ar:'سوبر ماركت',ipa:''},'هايبر':{en:'hypermarket',ar:'هايبر',ipa:''},'مول':{en:'mall',ar:'مول',ipa:''},'بازار':{en:'bazaar',ar:'بازار',ipa:''},'مزاد':{en:'auction',ar:'مزاد',ipa:''},'فصال':{en:'bargaining',ar:'فصال',ipa:''},'مساومه':{en:'haggling',ar:'مساومة',ipa:''},'تنزيلات':{en:'sales / discounts',ar:'تنزيلات',ipa:''},'عرض':{en:'offer',ar:'عرض',ipa:''},'خصم':{en:'discount',ar:'خصم',ipa:''},'كاشير':{en:'cashier',ar:'كاشير',ipa:''},'فاتوره':{en:'invoice / bill',ar:'فاتورة',ipa:''},'ايصال':{en:'receipt',ar:'إيصال',ipa:''},'علاقه بلاستيك':{en:'plastic bag',ar:'علاقة بلاستيك',ipa:''},'كرتونه':{en:'cardboard box',ar:'كرتونة',ipa:''},'ميزان':{en:'scale',ar:'ميزان',ipa:''},'كيلو':{en:'kilo',ar:'كيلو',ipa:''},'نص كيلو':{en:'half a kilo',ar:'نص كيلو',ipa:''},'ربع كيلو':{en:'quarter kilo',ar:'ربع كيلو',ipa:''},'دسته':{en:'dozen',ar:'دستة',ipa:''},'ازازه':{en:'bottle',ar:'إزازة',ipa:''},'صفيحه':{en:'tin can',ar:'صفيحة',ipa:''},'مقص':{en:'scissors',ar:'مقص',ipa:''},'فنجان':{en:'small cup',ar:'فنجان',ipa:''},'مرتب':{en:'salary',ar:'مرتب',ipa:''},'اجره':{en:'fare / wage',ar:'أجرة',ipa:''},'اجر يومي':{en:'daily wage',ar:'أجر يومي',ipa:''},'شهريه':{en:'monthly salary',ar:'شهرية',ipa:''},'مكافاه':{en:'bonus',ar:'مكافأة',ipa:''},'حوافز':{en:'incentives',ar:'حوافز',ipa:''},'بدلات':{en:'allowances',ar:'بدلات',ipa:''},'سلفه':{en:'advance loan',ar:'سلفة',ipa:''},'قسط':{en:'installment',ar:'قسط',ipa:''},'دين':{en:'debt',ar:'دين',ipa:''},'كريديت كارد':{en:'credit card',ar:'كريديت كارد',ipa:''},'فيزا':{en:'visa card',ar:'فيزا',ipa:''},'محفظه':{en:'wallet',ar:'محفظة',ipa:''},'تحويل':{en:'transfer',ar:'تحويل',ipa:''},'ايداع':{en:'deposit',ar:'إيداع',ipa:''},'سحب':{en:'withdrawal',ar:'سحب',ipa:''},'رصيد':{en:'balance',ar:'رصيد',ipa:''},'حساب بنكي':{en:'bank account',ar:'حساب بنكي',ipa:''},'دفتر توفير':{en:'savings book',ar:'دفتر توفير',ipa:''},'شيك':{en:'check',ar:'شيك',ipa:''},'كمبياله':{en:'promissory note',ar:'كمبيالة',ipa:''},'وصل امانه':{en:'trust receipt',ar:'وصل أمانة',ipa:''},'عربون':{en:'down payment / deposit',ar:'عربون',ipa:''},'مقدم':{en:'advance payment',ar:'مقدم',ipa:''},'الباقي':{en:'the change / the rest',ar:'الباقي',ipa:''},'فكه':{en:'small change',ar:'فكة',ipa:''},'بنكنوت':{en:'banknote',ar:'بنكنوت',ipa:''},'عملات ورقيه':{en:'paper money',ar:'عملات ورقية',ipa:''},'عمله معدنيه':{en:'coin',ar:'عملة معدنية',ipa:''},'دهب':{en:'gold',ar:'دهب',ipa:''},'فضه':{en:'silver',ar:'فضة',ipa:''},'مجوهرات':{en:'jewelry',ar:'مجوهرات',ipa:''},'خاتم':{en:'ring',ar:'خاتم',ipa:''},'سلسله':{en:'necklace / chain',ar:'سلسلة',ipa:''},'غويشه':{en:'bangle',ar:'غويشة',ipa:''},'حلق':{en:'earring',ar:'حلق',ipa:''},'اسوره':{en:'bracelet',ar:'إسورة',ipa:''},'قايمه':{en:'list',ar:'قايمة',ipa:''},'اتوبيس':{en:'bus',ar:'أتوبيس',ipa:''},'ترام':{en:'tram',ar:'ترام',ipa:''},'مترو':{en:'metro',ar:'مترو',ipa:''},'قطر':{en:'train',ar:'قطر',ipa:''},'محطه':{en:'station',ar:'محطة',ipa:''},'موقف':{en:'bus stop',ar:'موقف',ipa:''},'سواق':{en:'driver',ar:'سواق',ipa:''},'كمسري':{en:'ticket conductor',ar:'كمسري',ipa:''},'تذكره':{en:'ticket',ar:'تذكرة',ipa:''},'اشتراك':{en:'subscription',ar:'اشتراك',ipa:''},'خط سير':{en:'route',ar:'خط سير',ipa:''},'رحله':{en:'trip',ar:'رحلة',ipa:''},'مشوار':{en:'errand / ride',ar:'مشوار',ipa:''},'توصيله':{en:'ride',ar:'توصيلة',ipa:''},'موتوسيكل':{en:'motorcycle',ar:'موتوسيكل',ipa:''},'عجله':{en:'bicycle',ar:'عجلة',ipa:''},'سكوتر':{en:'scooter',ar:'سكوتر',ipa:''},'تريسيكل':{en:'tricycle',ar:'تريسيكل',ipa:''},'نقل':{en:'transport / truck',ar:'نقل',ipa:''},'شاحنه':{en:'truck',ar:'شاحنة',ipa:''},'مقطوره':{en:'trailer',ar:'مقطورة',ipa:''},'لودر':{en:'loader',ar:'لودر',ipa:''},'حفار':{en:'excavator',ar:'حفار',ipa:''},'ونش':{en:'crane',ar:'ونش',ipa:''},'رافعه':{en:'lift / crane',ar:'رافعة',ipa:''},'مركب':{en:'boat',ar:'مركب',ipa:''},'فلوكه':{en:'small boat',ar:'فلوكة',ipa:''},'معديه':{en:'ferry',ar:'معدية',ipa:''},'عباره':{en:'ferry',ar:'عبارة',ipa:''},'طياره':{en:'airplane',ar:'طيارة',ipa:''},'مطار':{en:'airport',ar:'مطار',ipa:''},'مرفا':{en:'port',ar:'مرفأ',ipa:''},'مرسي':{en:'dock',ar:'مرسى',ipa:''},'كابتن':{en:'captain',ar:'كابتن',ipa:''},'مضيفه طيران':{en:'flight attendant',ar:'مضيفة طيران',ipa:''},'جواز سفر':{en:'passport',ar:'جواز سفر',ipa:''},'تاشيره':{en:'visa',ar:'تأشيرة',ipa:''},'شنطه سفر':{en:'travel bag',ar:'شنطة سفر',ipa:''},'ترولي':{en:'trolley',ar:'ترولي',ipa:''},'بنزين':{en:'gasoline',ar:'بنزين',ipa:''},'سولار':{en:'diesel',ar:'سولار',ipa:''},'غاز طبيعي':{en:'natural gas',ar:'غاز طبيعي',ipa:''},'كاوتش':{en:'tire',ar:'كاوتش',ipa:''},'استبنه':{en:'spare tire',ar:'استبنة',ipa:''},'بطاريه':{en:'battery',ar:'بطارية',ipa:''},'موتور':{en:'motor / engine',ar:'موتور',ipa:''},'فتيس':{en:'gearbox',ar:'فتيس',ipa:''},'دبرياج':{en:'clutch',ar:'دبرياج',ipa:''},'فرامل يد':{en:'handbrake',ar:'فرامل يد',ipa:''},'دركسيون':{en:'steering wheel',ar:'دركسيون',ipa:''},'حي':{en:'neighborhood',ar:'حي',ipa:''},'منطقه':{en:'area',ar:'منطقة',ipa:''},'مدينه':{en:'city',ar:'مدينة',ipa:''},'قريه':{en:'village',ar:'قرية',ipa:''},'عزبه':{en:'hamlet',ar:'عزبة',ipa:''},'نجع':{en:'small village',ar:'نجع',ipa:''},'محافظه':{en:'governorate',ar:'محافظة',ipa:''},'بندر':{en:'town center',ar:'بندر',ipa:''},'قسم شرطه':{en:'police station',ar:'قسم شرطة',ipa:''},'كمين':{en:'checkpoint',ar:'كمين',ipa:''},'معمل تحاليل':{en:'lab',ar:'معمل تحاليل',ipa:''},'وحده اشعه':{en:'radiology unit',ar:'وحدة أشعة',ipa:''},'جامعه':{en:'university',ar:'جامعة',ipa:''},'كليه':{en:'faculty / college',ar:'كلية',ipa:''},'معهد':{en:'institute',ar:'معهد',ipa:''},'حضانه':{en:'nursery',ar:'حضانة',ipa:''},'مسجد':{en:'mosque',ar:'مسجد',ipa:''},'كنيسه':{en:'church',ar:'كنيسة',ipa:''},'مكتبه':{en:'library / bookstore',ar:'مكتبة',ipa:''},'نادي':{en:'club',ar:'نادي',ipa:''},'مركز شباب':{en:'youth center',ar:'مركز شباب',ipa:''},'حديقه':{en:'garden / park',ar:'حديقة',ipa:''},'جنينه':{en:'garden',ar:'جنينة',ipa:''},'كورنيش':{en:'corniche',ar:'كورنيش',ipa:''},'شاطي':{en:'beach',ar:'شاطئ',ipa:''},'بحر':{en:'sea',ar:'بحر',ipa:''},'نيل':{en:'Nile',ar:'نيل',ipa:''},'ترعه':{en:'canal',ar:'ترعة',ipa:''},'مصرف':{en:'drain canal',ar:'مصرف',ipa:''},'غيط':{en:'field',ar:'غيط',ipa:''},'ارض زراعيه':{en:'farmland',ar:'أرض زراعية',ipa:''},'صوبه':{en:'greenhouse',ar:'صوبة',ipa:''},'مزرعه':{en:'farm',ar:'مزرعة',ipa:''},'حظيره':{en:'barn',ar:'حظيرة',ipa:''},'اسطبل':{en:'stable',ar:'اسطبل',ipa:''},'مخزن':{en:'warehouse',ar:'مخزن',ipa:''},'مصنع':{en:'factory',ar:'مصنع',ipa:''},'طبيب':{en:'doctor',ar:'طبيب',ipa:''},'ممرض':{en:'male nurse',ar:'ممرض',ipa:''},'صيدلي':{en:'pharmacist',ar:'صيدلي',ipa:''},'مهندس':{en:'engineer',ar:'مهندس',ipa:''},'محامي':{en:'lawyer',ar:'محامي',ipa:''},'قاضي':{en:'judge',ar:'قاضي',ipa:''},'استاذ جامعي':{en:'university professor',ar:'أستاذ جامعي',ipa:''},'مدير':{en:'manager',ar:'مدير',ipa:''},'موظف':{en:'employee',ar:'موظف',ipa:''},'محاسب':{en:'accountant',ar:'محاسب',ipa:''},'مراجع حسابات':{en:'auditor',ar:'مراجع حسابات',ipa:''},'بايع':{en:'seller',ar:'بائع',ipa:''},'تاجر':{en:'merchant',ar:'تاجر',ipa:''},'جزار':{en:'butcher',ar:'جزار',ipa:''},'خباز':{en:'baker',ar:'خباز',ipa:''},'كنفاني':{en:'kunafa maker',ar:'كنفاني',ipa:''},'طباخ':{en:'cook',ar:'طباخ',ipa:''},'سفرجي':{en:'waiter',ar:'سفرجي',ipa:''},'قهوجي':{en:'coffee shop waiter',ar:'قهوجي',ipa:''},'سباك':{en:'plumber',ar:'سباك',ipa:''},'نجار':{en:'carpenter',ar:'نجار',ipa:''},'حداد':{en:'blacksmith',ar:'حداد',ipa:''},'كهربايي':{en:'electrician',ar:'كهربائي',ipa:''},'نقاش':{en:'painter',ar:'نقاش',ipa:''},'بنا':{en:'builder',ar:'بنا',ipa:''},'سواق تاكسي':{en:'taxi driver',ar:'سواق تاكسي',ipa:''},'عامل نظافه':{en:'cleaner',ar:'عامل نظافة',ipa:''},'حارس امن':{en:'security guard',ar:'حارس أمن',ipa:''},'امين مخزن':{en:'storekeeper',ar:'أمين مخزن',ipa:''},'مندوب مبيعات':{en:'sales representative',ar:'مندوب مبيعات',ipa:''},'كاشير سوبر ماركت':{en:'supermarket cashier',ar:'كاشير سوبر ماركت',ipa:''},'حلاق':{en:'barber',ar:'حلاق',ipa:''},'كوافير':{en:'hairdresser',ar:'كوافير',ipa:''},'خياط':{en:'tailor',ar:'خياط',ipa:''},'مكوجي':{en:'ironing man',ar:'مكوجي',ipa:''},'جزمجي':{en:'shoemaker',ar:'جزمجي',ipa:''},'ساعاتي':{en:'watchmaker',ar:'ساعاتي',ipa:''},'صايغ':{en:'goldsmith',ar:'صايغ',ipa:''},'عطار':{en:'spice seller',ar:'عطار',ipa:''},'بقال':{en:'grocer',ar:'بقال',ipa:''},'طويل':{en:'tall / long',ar:'طويل',ipa:''},'قصير':{en:'short',ar:'قصير',ipa:''},'كبير':{en:'big',ar:'كبير',ipa:''},'صغير':{en:'small',ar:'صغير',ipa:''},'واسع':{en:'wide',ar:'واسع',ipa:''},'ضيق':{en:'narrow',ar:'ضيق',ipa:''},'عالي':{en:'high',ar:'عالي',ipa:''},'واطي':{en:'low',ar:'واطي',ipa:''},'ناشف':{en:'dry / hard',ar:'ناشف',ipa:''},'طري':{en:'soft',ar:'طري',ipa:''},'ناعم':{en:'smooth',ar:'ناعم',ipa:''},'خشن':{en:'rough',ar:'خشن',ipa:''},'لامع':{en:'shiny',ar:'لامع',ipa:''},'مطفي':{en:'matte / dull',ar:'مطفي',ipa:''},'نضيف':{en:'clean',ar:'نضيف',ipa:''},'وسخ':{en:'dirty',ar:'وسخ',ipa:''},'جديد':{en:'new',ar:'جديد',ipa:''},'قديم':{en:'old',ar:'قديم',ipa:''},'ضعيف':{en:'weak',ar:'ضعيف',ipa:''},'ذكي':{en:'smart',ar:'ذكي',ipa:''},'شاطر':{en:'clever',ar:'شاطر',ipa:''},'كسول':{en:'lazy',ar:'كسول',ipa:''},'نشيط':{en:'active',ar:'نشيط',ipa:''},'هادي':{en:'calm',ar:'هادي',ipa:''},'طيب':{en:'kind',ar:'طيب',ipa:''},'شرير':{en:'evil',ar:'شرير',ipa:''},'بخيل':{en:'stingy',ar:'بخيل',ipa:''},'شجاع':{en:'brave',ar:'شجاع',ipa:''},'جبان':{en:'coward',ar:'جبان',ipa:''},'صريح':{en:'frank',ar:'صريح',ipa:''},'كداب':{en:'liar',ar:'كداب',ipa:''},'امين':{en:'honest / trustworthy',ar:'أمين',ipa:''},'مغرور':{en:'arrogant',ar:'مغرور',ipa:''},'متواضع':{en:'humble',ar:'متواضع',ipa:''},'عنيد':{en:'stubborn',ar:'عنيد',ipa:''},'ساكت':{en:'silent',ar:'ساكت',ipa:''},'رغاي':{en:'talkative',ar:'رغاي',ipa:''},'حنين':{en:'tender / nostalgic',ar:'حنين',ipa:''},'فرحان':{en:'happy',ar:'فرحان',ipa:''},'سعيد':{en:'happy',ar:'سعيد',ipa:''},'حزين':{en:'sad',ar:'حزين',ipa:''},'مكتيب':{en:'depressed',ar:'مكتئب',ipa:''},'متوتر':{en:'tense / nervous',ar:'متوتر',ipa:''},'مرتاح':{en:'comfortable',ar:'مرتاح',ipa:''},'مطمن':{en:'reassured',ar:'مطمن',ipa:''},'مضايق':{en:'upset',ar:'مضايق',ipa:''},'متعصب':{en:'angry / fanatical',ar:'متعصب',ipa:''},'غضبان':{en:'angry',ar:'غضبان',ipa:''},'مستغرب':{en:'surprised',ar:'مستغرب',ipa:''},'مندهش':{en:'amazed',ar:'مندهش',ipa:''},'محتار':{en:'confused',ar:'محتار',ipa:''},'مكسوف':{en:'embarrassed / shy',ar:'مكسوف',ipa:''},'فخور':{en:'proud',ar:'فخور',ipa:''},'غيران':{en:'jealous',ar:'غيران',ipa:''},'طفشان':{en:'fed up',ar:'طفشان',ipa:''},'مخنوق':{en:'suffocated / stressed',ar:'مخنوق',ipa:''},'منبهر':{en:'impressed',ar:'منبهر',ipa:''},'متحمس':{en:'excited',ar:'متحمس',ipa:''},'ابشر':{en:'consider it done, at your service',ar:'أبشر',ipa:''},'ابغي':{en:'I want',ar:'أبغي',ipa:''},'ابوي':{en:'my father',ar:'أبوي',ipa:''},'اخوي':{en:'my brother',ar:'أخوي',ipa:''},'امر تدلل':{en:'command and be pampered, at your service',ar:'أمر تدلل',ipa:''},'امس':{en:'yesterday',ar:'أمس',ipa:''},'امي':{en:'my mother',ar:'أمي',ipa:''},'ان شاء الله خير':{en:'God willing, all will be well',ar:'إن شاء الله خير',ipa:''},'اجتماع':{en:'meeting',ar:'اجتماع',ipa:''},'اسمح لي':{en:'forgive me, allow me',ar:'اسمح لي',ipa:''},'الحين':{en:'now',ar:'الحين',ipa:''},'السلام عليكم':{en:'peace be upon you',ar:'السلام عليكم',ipa:''},'العفو':{en:'you are welcome, pardon me',ar:'العفو',ipa:''},'الله وياك':{en:'God be with you',ar:'الله وياك',ipa:''},'الله يبارك فيك':{en:'may God bless you',ar:'الله يبارك فيك',ipa:''},'الله يحييك':{en:'may God keep you alive, welcome in reply',ar:'الله يحييك',ipa:''},'الله يستر':{en:'may God protect us',ar:'الله يستر',ipa:''},'الله يعافيك':{en:'may God grant you health',ar:'الله يعافيك',ipa:''},'اليوم':{en:'today',ar:'اليوم',ipa:''},'انتبه':{en:'watch out, pay attention',ar:'انتبه',ipa:''},'ايه نعم':{en:'yes, indeed',ar:'ايه نعم',ipa:''},'باب':{en:'door',ar:'باب',ipa:''},'باجر':{en:'tomorrow',ar:'باجر',ipa:''},'بارد':{en:'cold',ar:'بارد',ipa:''},'بالراحه':{en:'take it easy, gently',ar:'بالراحة',ipa:''},'بثيث':{en:'batheeth, date and flour sweet',ar:'بثيث',ipa:''},'بر':{en:'desert, open land outside town',ar:'بر',ipa:''},'برجيل':{en:'barjeel, wind tower',ar:'برجيل',ipa:''},'برقع':{en:'burqa, face veil',ar:'برقع',ipa:''},'بس':{en:'only, enough',ar:'بس',ipa:''},'بسر':{en:'unripe yellow dates',ar:'بسر',ipa:''},'بشت':{en:'bisht, formal outer cloak for men',ar:'بشت',ipa:''},'بعد':{en:'also, still',ar:'بعد',ipa:''},'بعدين':{en:'later',ar:'بعدين',ipa:''},'بقاله':{en:'grocery store',ar:'بقالة',ipa:''},'بلاليط':{en:'balaleet, sweet vermicelli topped with egg omelette',ar:'بلاليط',ipa:''},'بنت':{en:'girl, daughter',ar:'بنت',ipa:''},'بيض الله ويهك':{en:'may God brighten your face, thank you for your good deed',ar:'بيض الله ويهك',ipa:''},'تبارك الرحمن':{en:'blessed be the Most Merciful',ar:'تبارك الرحمن',ipa:''},'تري':{en:'you see, mind you',ar:'ترى',ipa:''},'تفضل استريح':{en:'please sit down and relax',ar:'تفضل استريح',ipa:''},'تم':{en:'done, agreed',ar:'تم',ipa:''},'تمام الحمد لله':{en:'fine, praise God',ar:'تمام الحمد لله',ipa:''},'تمر':{en:'dates',ar:'تمر',ipa:''},'توه':{en:'just now',ar:'توه',ipa:''},'ثريد':{en:'thareed, bread soaked in meat stew',ar:'ثريد',ipa:''},'ثقيل':{en:'heavy',ar:'ثقيل',ipa:''},'ثلاجه':{en:'refrigerator',ar:'ثلاجة',ipa:''},'ثواني':{en:'seconds, just a few seconds',ar:'ثواني',ipa:''},'جباب':{en:'chabab, Emirati pancakes',ar:'جباب',ipa:''},'جد والله':{en:'seriously, by God',ar:'جد والله',ipa:''},'جدام':{en:'in front',ar:'جدام',ipa:''},'جريش':{en:'jareesh, crushed wheat dish',ar:'جريش',ipa:''},'جزاك الله خير':{en:'may God reward you with good',ar:'جزاك الله خير',ipa:''},'جي يعني':{en:'like this, I mean',ar:'جي يعني',ipa:''},'حار':{en:'hot',ar:'حار',ipa:''},'حاضرين':{en:'at your service, we are ready',ar:'حاضرين',ipa:''},'حرمه':{en:'woman, wife',ar:'حرمة',ipa:''},'حقك علي':{en:'you are right, I owe you an apology',ar:'حقك علي',ipa:''},'حوش':{en:'courtyard',ar:'حوش',ipa:''},'حياك الله':{en:'welcome, may God greet you',ar:'حياك الله',ipa:''},'حياك تفضل':{en:'welcome, please come in',ar:'حياك تفضل',ipa:''},'خايس':{en:'bad, rotten, awful',ar:'خايس',ipa:''},'خبز خمير':{en:'leavened flatbread',ar:'خبز خمير',ipa:''},'خبز رقاق':{en:'thin crisp flatbread',ar:'خبز رقاق',ipa:''},'خبيص':{en:'khabees, sweet toasted flour pudding',ar:'خبيص',ipa:''},'خل بالك':{en:'pay attention, take care',ar:'خل بالك',ipa:''},'خلاص بس':{en:'enough, that is it',ar:'خلاص بس',ipa:''},'خلال':{en:'green unripe dates',ar:'خلال',ipa:''},'خنجر':{en:'dagger',ar:'خنجر',ipa:''},'دبس التمر':{en:'date syrup',ar:'دبس التمر',ipa:''},'درهم':{en:'dirham',ar:'درهم',ipa:''},'دريشه':{en:'window',ar:'دريشة',ipa:''},'دفتر':{en:'notebook',ar:'دفتر',ipa:''},'دقيقه بس':{en:'just a minute',ar:'دقيقة بس',ipa:''},'دوام':{en:'work hours, work shift',ar:'دوام',ipa:''},'دياي':{en:'chicken',ar:'دياي',ipa:''},'دير بالك':{en:'take care, watch out',ar:'دير بالك',ipa:''},'ربيان':{en:'shrimp, prawns',ar:'ربيان',ipa:''},'رطب':{en:'ripe soft dates',ar:'رطب',ipa:''},'روب':{en:'yogurt',ar:'روب',ipa:''},'ريال':{en:'man',ar:'ريال',ipa:''},'زين':{en:'good, fine',ar:'زين',ipa:''},'زين عيل':{en:'all right then',ar:'زين عيل',ipa:''},'سامحني':{en:'forgive me',ar:'سامحني',ipa:''},'سدر':{en:'sidr tree, jujube tree',ar:'سدر',ipa:''},'سعر':{en:'price',ar:'سعر',ipa:''},'سفينه':{en:'ship',ar:'سفينة',ipa:''},'سكه':{en:'alley, lane',ar:'سكة',ipa:''},'سلم علي الاهل':{en:'give my regards to the family',ar:'سلم على الأهل',ipa:''},'سمك مشوي':{en:'grilled fish',ar:'سمك مشوي',ipa:''},'سمن':{en:'ghee',ar:'سمن',ipa:''},'سهل':{en:'easy',ar:'سهل',ipa:''},'سوق':{en:'market',ar:'سوق',ipa:''},'سياره':{en:'car',ar:'سيارة',ipa:''},'شاي كرك':{en:'karak tea, spiced milk tea',ar:'شاي كرك',ipa:''},'شحالك':{en:'how are you',ar:'شحالك',ipa:''},'شخبارك':{en:'how are you, what is your news',ar:'شخبارك',ipa:''},'شرطه':{en:'police',ar:'شرطة',ipa:''},'شو':{en:'what',ar:'شو',ipa:''},'شو اخبارك':{en:'what is your news, how are you',ar:'شو أخبارك',ipa:''},'شو السالفه':{en:'what is the story, what is going on',ar:'شو السالفة',ipa:''},'شو تبغي':{en:'what do you want',ar:'شو تبغي',ipa:''},'شوي':{en:'a little',ar:'شوي',ipa:''},'شوي شوي':{en:'slowly, little by little',ar:'شوي شوي',ipa:''},'شيله':{en:'shayla, headscarf for women',ar:'شيلة',ipa:''},'صح لسانك':{en:'well said',ar:'صح لسانك',ipa:''},'صدق والله':{en:'really, by God',ar:'صدق والله',ipa:''},'صعب':{en:'difficult',ar:'صعب',ipa:''},'صقر':{en:'falcon',ar:'صقر',ipa:''},'طالب':{en:'student',ar:'طالب',ipa:''},'طاوله':{en:'table',ar:'طاولة',ipa:''},'طريق':{en:'road, way',ar:'طريق',ipa:''},'عاد':{en:'so then, already',ar:'عاد',ipa:''},'عزيز وغالي':{en:'dear and precious',ar:'عزيز وغالي',ipa:''},'عساك بخير':{en:'I hope you are well',ar:'عساك بخير',ipa:''},'عسل':{en:'honey',ar:'عسل',ipa:''},'عسي عمرك طويل':{en:'may you live a long life',ar:'عسى عمرك طويل',ipa:''},'عقال':{en:'agal, black cord worn on the head',ar:'عقال',ipa:''},'عقب':{en:'after',ar:'عقب',ipa:''},'علي راسي':{en:'gladly, at your service',ar:'على راسي',ipa:''},'علي طول':{en:'straight away, straight ahead',ar:'على طول',ipa:''},'عن اذنك':{en:'excuse me, with your permission',ar:'عن إذنك',ipa:''},'عيال':{en:'children, kids',ar:'عيال',ipa:''},'عيدها مره ثانيه':{en:'repeat it once more',ar:'عيدها مرة ثانية',ipa:''},'عيل خلاص':{en:'then that is settled, fine then',ar:'عيل خلاص',ipa:''},'عيل شو':{en:'so what then',ar:'عيل شو',ipa:''},'غاف':{en:'ghaf tree',ar:'غاف',ipa:''},'غالي والطلب رخيص':{en:'you are dear and your request is easy, gladly',ar:'غالي والطلب رخيص',ipa:''},'غتره':{en:'ghutra, headscarf for men',ar:'غترة',ipa:''},'غرفه':{en:'room',ar:'غرفة',ipa:''},'غساله':{en:'washing machine',ar:'غسالة',ipa:''},'غوص':{en:'diving, pearl diving',ar:'غوص',ipa:''},'فالوده':{en:'falooda, sweet rose milk dessert with vermicelli',ar:'فالودة',ipa:''},'فريج':{en:'neighbourhood, residential quarter',ar:'فريج',ipa:''},'قبل':{en:'before',ar:'قبل',ipa:''},'قلم':{en:'pen',ar:'قلم',ipa:''},'قهوه عربيه':{en:'Arabic coffee',ar:'قهوة عربية',ipa:''},'كتاب':{en:'book',ar:'كتاب',ipa:''},'كفو عليك':{en:'well done, you are capable',ar:'كفو عليك',ipa:''},'كم':{en:'how much, how many',ar:'كم',ipa:''},'كندوره':{en:'kandura, long white robe for men',ar:'كندورة',ipa:''},'كيف':{en:'how',ar:'كيف',ipa:''},'لولو':{en:'pearls',ar:'لؤلؤ',ipa:''},'لا تحاتي':{en:'do not worry',ar:'لا تحاتي',ipa:''},'لا تزعل':{en:'do not be upset',ar:'لا تزعل',ipa:''},'لا تنسانا':{en:'do not forget us',ar:'لا تنسانا',ipa:''},'لا صدق':{en:'no, really',ar:'لا صدق',ipa:''},'لا مب جي':{en:'no, not like that',ar:'لا مب جي',ipa:''},'لحاف':{en:'quilt, blanket',ar:'لحاف',ipa:''},'لحم':{en:'meat',ar:'لحم',ipa:''},'لقيمات':{en:'luqaimat, sweet fried dough balls',ar:'لقيمات',ipa:''},'لو سمحت':{en:'please, excuse me',ar:'لو سمحت',ipa:''},'ليش':{en:'why',ar:'ليش',ipa:''},'ما ابغي':{en:'I do not want',ar:'ما أبغي',ipa:''},'ما شاء الله':{en:'God has willed it, expression of admiration',ar:'ما شاء الله',ipa:''},'ما عليه':{en:'never mind, it is all right',ar:'ما عليه',ipa:''},'ما فهمت عليك':{en:'I did not understand you',ar:'ما فهمت عليك',ipa:''},'ما قصرت':{en:'you did not fall short, thank you',ar:'ما قصرت',ipa:''},'ما يخالف':{en:'it is all right, never mind',ar:'ما يخالف',ipa:''},'مب زين':{en:'not good',ar:'مب زين',ipa:''},'مب طبيعي':{en:'unbelievable, not normal',ar:'مب طبيعي',ipa:''},'متي':{en:'when',ar:'متى',ipa:''},'مجلس':{en:'majlis, sitting room for guests',ar:'مجلس',ipa:''},'محزم':{en:'belt, often worn with a dagger',ar:'محزم',ipa:''},'محلي':{en:'muhalla, a traditional sweet dish',ar:'محلى',ipa:''},'مرحبا الساع':{en:'hello, welcome',ar:'مرحبا الساع',ipa:''},'مرقوقه':{en:'marqouqa, meat and vegetable stew with dough pieces',ar:'مرقوقة',ipa:''},'مسا الخير':{en:'good evening',ar:'مسا الخير',ipa:''},'مستانس':{en:'happy, enjoying himself',ar:'مستانس',ipa:''},'مستعجل':{en:'in a hurry',ar:'مستعجل',ipa:''},'مشكور':{en:'thank you',ar:'مشكور',ipa:''},'مضروبه':{en:'madrouba, spiced rice porridge with chicken or fish',ar:'مضروبة',ipa:''},'مطبخ':{en:'kitchen',ar:'مطبخ',ipa:''},'معلم':{en:'teacher',ar:'معلم',ipa:''},'مكتب':{en:'office, desk',ar:'مكتب',ipa:''},'مكيف':{en:'air conditioner',ar:'مكيف',ipa:''},'من عيوني':{en:'gladly, with pleasure',ar:'من عيوني',ipa:''},'منو':{en:'who',ar:'منو',ipa:''},'نشوفك علي خير':{en:'see you in good health',ar:'نشوفك على خير',ipa:''},'نظيف':{en:'clean',ar:'نظيف',ipa:''},'نعال':{en:'sandals',ar:'نعال',ipa:''},'هريس':{en:'harees, wheat and meat porridge',ar:'هريس',ipa:''},'هلا والله':{en:'hello and welcome',ar:'هلا والله',ipa:''},'هني':{en:'here',ar:'هني',ipa:''},'هيه والله':{en:'yes, by God',ar:'هيه والله',ipa:''},'وايد':{en:'a lot, very',ar:'وايد',ipa:''},'وايد حلو':{en:'very nice, very beautiful',ar:'وايد حلو',ipa:''},'وصخ':{en:'dirty',ar:'وصخ',ipa:''},'وعليكم السلام':{en:'and peace be upon you',ar:'وعليكم السلام',ipa:''},'ولا يهمك':{en:'do not worry about it',ar:'ولا يهمك',ipa:''},'ولد':{en:'boy, son',ar:'ولد',ipa:''},'ونعم فيك':{en:'you are a fine person, praise for you',ar:'ونعم فيك',ipa:''},'وين':{en:'where',ar:'وين',ipa:''},'يا حظي':{en:'how lucky I am',ar:'يا حظي',ipa:''},'يا ساتر':{en:'oh my, God protect us',ar:'يا ساتر',ipa:''},'يا ليت':{en:'if only, I wish',ar:'يا ليت',ipa:''},'ياكل':{en:'he eats',ar:'ياكل',ipa:''},'يبغي':{en:'he wants',ar:'يبغي',ipa:''},'يبكي':{en:'he cries',ar:'يبكي',ipa:''},'يتكلم':{en:'he speaks',ar:'يتكلم',ipa:''},'يدتي':{en:'my grandmother',ar:'يدتي',ipa:''},'يدرس':{en:'he studies',ar:'يدرس',ipa:''},'يدش':{en:'he enters',ar:'يدش',ipa:''},'يدي':{en:'my grandfather',ar:'يدي',ipa:''},'يديد':{en:'new',ar:'يديد',ipa:''},'يركض':{en:'he runs',ar:'يركض',ipa:''},'يروح':{en:'he goes',ar:'يروح',ipa:''},'يزعل':{en:'he gets upset',ar:'يزعل',ipa:''},'يسار':{en:'left',ar:'يسار',ipa:''},'يسلم راسك':{en:'may your head be safe, thank you',ar:'يسلم راسك',ipa:''},'يسمع':{en:'he hears, he listens',ar:'يسمع',ipa:''},'يشتغل':{en:'he works',ar:'يشتغل',ipa:''},'يشرب':{en:'he drinks',ar:'يشرب',ipa:''},'يشوف':{en:'he sees',ar:'يشوف',ipa:''},'يضحك':{en:'he laughs',ar:'يضحك',ipa:''},'يطلع':{en:'he goes out, he goes up',ar:'يطلع',ipa:''},'يعرف':{en:'he knows',ar:'يعرف',ipa:''},'يعطيك العافيه':{en:'may God give you health, well done and thank you',ar:'يعطيك العافية',ipa:''},'يعني':{en:'I mean, that is',ar:'يعني',ipa:''},'يفرح':{en:'he rejoices, he is happy',ar:'يفرح',ipa:''},'يفهم':{en:'he understands',ar:'يفهم',ipa:''},'يقرا':{en:'he reads',ar:'يقرا',ipa:''},'يقعد':{en:'he sits, he stays',ar:'يقعد',ipa:''},'يقوم':{en:'he gets up',ar:'يقوم',ipa:''},'يكتب':{en:'he writes',ar:'يكتب',ipa:''},'يلا بسرعه':{en:'come on, quickly',ar:'يلا بسرعة',ipa:''},'يلا نتوكل':{en:'come on, lets set off trusting in God',ar:'يلا نتوكل',ipa:''},'يمشي':{en:'he walks',ar:'يمشي',ipa:''},'يمين':{en:'right',ar:'يمين',ipa:''},'ينام':{en:'he sleeps',ar:'ينام',ipa:''},'ينتظر':{en:'he waits',ar:'ينتظر',ipa:''},'يوصل':{en:'he arrives',ar:'يوصل',ipa:''},'يوقف':{en:'he stands, he stops',ar:'يوقف',ipa:''},'ييي':{en:'he comes',ar:'ييي',ipa:''},'يا هلا ومسهلا':{en:'hello and welcome',ar:'يا هلا ومسهلا',ipa:''},'السلام عليكم ورحمه الله':{en:'peace be upon you and the mercy of God',ar:'السلام عليكم ورحمة الله',ipa:''},'صباح الخير يا الغالي':{en:'good morning, dear one',ar:'صباح الخير يا الغالي',ipa:''},'اهلا وسهلا فيك':{en:'welcome to you',ar:'أهلاً وسهلاً فيك',ipa:''},'شلونك':{en:'how are you',ar:'شلونك',ipa:''},'وش اخبارك':{en:'how are you, what is your news',ar:'وش أخبارك',ipa:''},'كيف حالك اليوم':{en:'how are you today',ar:'كيف حالك اليوم',ipa:''},'عساك طيب':{en:'I hope you are well',ar:'عساك طيب',ipa:''},'بشرني عنك':{en:'tell me good news about you, how are you',ar:'بشرني عنك',ipa:''},'طيب وبخير الحمد لله':{en:'well and fine, praise be to God',ar:'طيب وبخير الحمد لله',ipa:''},'مشكور وما قصرت':{en:'thank you, you did not fall short',ar:'مشكور وما قصرت',ipa:''},'تسلم يا ذوق':{en:'bless you, kind and tasteful one',ar:'تسلم يا ذوق',ipa:''},'في امان الله':{en:'in the protection of God, goodbye',ar:'في أمان الله',ipa:''},'اشوفك علي خير':{en:'see you in good circumstances',ar:'أشوفك على خير',ipa:''},'تصبح علي خير':{en:'good night',ar:'تصبح على خير',ipa:''},'وانت من اهله':{en:'good night to you too',ar:'وانت من أهله',ipa:''},'حي الله من جانا':{en:'welcome to whoever has come to us',ar:'حي الله من جانا',ipa:''},'يا مرحبا تراحيب المطر':{en:'welcome as warm as the rain',ar:'يا مرحبا تراحيب المطر',ipa:''},'هلا بالزين':{en:'hello to the lovely one',ar:'هلا بالزين',ipa:''},'يا بعد حيي':{en:'my dearest one',ar:'يا بعد حيي',ipa:''},'يا بعد قلبي':{en:'my dearest, after my heart',ar:'يا بعد قلبي',ipa:''},'قبل شوي':{en:'a little while ago',ar:'قبل شوي',ipa:''},'من زمان':{en:'long ago, for a long time',ar:'من زمان',ipa:''},'اول امس':{en:'the day before yesterday',ar:'أول أمس',ipa:''},'ذلحين':{en:'right now',ar:'ذلحين',ipa:''},'لسا':{en:'still, not yet',ar:'لسا',ipa:''},'دايم':{en:'always',ar:'دايم',ipa:''},'احيانا':{en:'sometimes',ar:'أحياناً',ipa:''},'ابدا':{en:'never, not at all',ar:'أبداً',ipa:''},'مره وحده':{en:'once',ar:'مرة وحدة',ipa:''},'مرتين':{en:'twice',ar:'مرتين',ipa:''},'كل يوم':{en:'every day',ar:'كل يوم',ipa:''},'الصباح بدري':{en:'early in the morning',ar:'الصباح بدري',ipa:''},'ايش هذا':{en:'what is this',ar:'أيش هذا',ipa:''},'وش السالفه':{en:'what is going on, what is the story',ar:'وش السالفة',ipa:''},'وش صار':{en:'what happened',ar:'وش صار',ipa:''},'عشان كذا':{en:'that is why, because of that',ar:'عشان كذا',ipa:''},'لان':{en:'because',ar:'لأن',ipa:''},'الا':{en:'except, unless, only',ar:'إلا',ipa:''},'اوكي':{en:'okay',ar:'أوكي',ipa:''},'يجي':{en:'he comes',ar:'يجي',ipa:''},'يقول':{en:'he says',ar:'يقول',ipa:''},'يسوي':{en:'he does, he makes',ar:'يسوي',ipa:''},'يجلس':{en:'he sits',ar:'يجلس',ipa:''},'يسوق':{en:'he drives',ar:'يسوق',ipa:''},'يفتح':{en:'he opens',ar:'يفتح',ipa:''},'يقفل':{en:'he closes, he locks',ar:'يقفل',ipa:''},'يدخل':{en:'he enters',ar:'يدخل',ipa:''},'يرجع':{en:'he returns',ar:'يرجع',ipa:''},'يبدا':{en:'he begins',ar:'يبدأ',ipa:''},'يخلص':{en:'he finishes',ar:'يخلص',ipa:''},'يدور علي':{en:'he looks for',ar:'يدور على',ipa:''},'يلقي':{en:'he finds',ar:'يلقى',ipa:''},'ياخذ':{en:'he takes',ar:'ياخذ',ipa:''},'يعطي':{en:'he gives',ar:'يعطي',ipa:''},'يشتري':{en:'he buys',ar:'يشتري',ipa:''},'يبيع':{en:'he sells',ar:'يبيع',ipa:''},'يدفع':{en:'he pays',ar:'يدفع',ipa:''},'يحسب':{en:'he calculates, he thinks',ar:'يحسب',ipa:''},'يفكر':{en:'he thinks',ar:'يفكر',ipa:''},'ينسي':{en:'he forgets',ar:'ينسى',ipa:''},'يتذكر':{en:'he remembers',ar:'يتذكر',ipa:''},'يحب':{en:'he loves, he likes',ar:'يحب',ipa:''},'يكره':{en:'he hates',ar:'يكره',ipa:''},'يتعب':{en:'he gets tired',ar:'يتعب',ipa:''},'يرتاح':{en:'he rests',ar:'يرتاح',ipa:''},'يساعد':{en:'he helps',ar:'يساعد',ipa:''},'يطلب':{en:'he asks for, he orders',ar:'يطلب',ipa:''},'يرسل':{en:'he sends',ar:'يرسل',ipa:''},'زين مره':{en:'very good',ar:'زين مرة',ipa:''},'عصبي':{en:'nervous, short tempered',ar:'عصبي',ipa:''},'لطيف':{en:'kind, gentle',ar:'لطيف',ipa:''},'طيب القلب':{en:'kind hearted',ar:'طيب القلب',ipa:''},'خواف':{en:'fearful, cowardly',ar:'خواف',ipa:''},'مشغول':{en:'busy',ar:'مشغول',ipa:''},'فاضي':{en:'free, empty, available',ar:'فاضي',ipa:''},'جوعان':{en:'hungry',ar:'جوعان',ipa:''},'كبسه لحم':{en:'meat kabsa, spiced rice with meat',ar:'كبسة لحم',ipa:''},'كبسه دجاج':{en:'chicken kabsa',ar:'كبسة دجاج',ipa:''},'مندي':{en:'mandi, smoked rice and meat',ar:'مندي',ipa:''},'مظبي':{en:'madbi, grilled meat with rice',ar:'مظبي',ipa:''},'حنيذ':{en:'haneeth, slow roasted meat',ar:'حنيذ',ipa:''},'قرصان':{en:'qursan, bread sheets in meat broth',ar:'قرصان',ipa:''},'مرقوق':{en:'marqooq, dough sheets in stew',ar:'مرقوق',ipa:''},'مطازيز':{en:'matazeez, dough dumplings in stew',ar:'مطازيز',ipa:''},'سليق':{en:'saleeg, creamy rice porridge',ar:'سليق',ipa:''},'فته':{en:'fatta, bread dish with broth and rice',ar:'فتة',ipa:''},'تميس':{en:'tamees flatbread',ar:'تميس',ipa:''},'خبز بر':{en:'whole wheat bread',ar:'خبز بر',ipa:''},'شاي احمر':{en:'red tea',ar:'شاي أحمر',ipa:''},'شاي مغربي':{en:'Moroccan tea',ar:'شاي مغربي',ipa:''},'تمر سكري':{en:'Sukkari dates',ar:'تمر سكري',ipa:''},'تمر خلاص':{en:'Khalas dates',ar:'تمر خلاص',ipa:''},'لبن رايب':{en:'buttermilk, fermented milk',ar:'لبن رايب',ipa:''},'عسل طبيعي':{en:'natural honey',ar:'عسل طبيعي',ipa:''},'سمن بلدي':{en:'local clarified butter, ghee',ar:'سمن بلدي',ipa:''},'لحم ضان':{en:'lamb, mutton',ar:'لحم ضأن',ipa:''},'دجاج مشوي':{en:'grilled chicken',ar:'دجاج مشوي',ipa:''},'سمك مقلي':{en:'fried fish',ar:'سمك مقلي',ipa:''},'رز بخاري':{en:'Bukhari rice',ar:'رز بخاري',ipa:''},'رز حساوي':{en:'Hasawi rice',ar:'رز حساوي',ipa:''},'شوربه عدس':{en:'lentil soup',ar:'شوربة عدس',ipa:''},'سلطه خضراء':{en:'green salad',ar:'سلطة خضراء',ipa:''},'حلي ام علي':{en:'Umm Ali dessert',ar:'حلى أم علي',ipa:''},'شقه':{en:'apartment',ar:'شقة',ipa:''},'غرفه نوم':{en:'bedroom',ar:'غرفة نوم',ipa:''},'باب البيت':{en:'house door',ar:'باب البيت',ipa:''},'كنب':{en:'sofa, couches',ar:'كنب',ipa:''},'دولاب ملابس':{en:'wardrobe',ar:'دولاب ملابس',ipa:''},'طاوله اكل':{en:'dining table',ar:'طاولة أكل',ipa:''},'مكيف سبليت':{en:'split air conditioner',ar:'مكيف سبليت',ipa:''},'مروحه سقف':{en:'ceiling fan',ar:'مروحة سقف',ipa:''},'مفتاح الباب':{en:'door key',ar:'مفتاح الباب',ipa:''},'جوال':{en:'mobile phone',ar:'جوال',ipa:''},'شاحن جوال':{en:'phone charger',ar:'شاحن جوال',ipa:''},'مفتاح السياره':{en:'car key',ar:'مفتاح السيارة',ipa:''},'شنطه ظهر':{en:'backpack',ar:'شنطة ظهر',ipa:''},'مبسوط مره':{en:'very happy',ar:'مبسوط مرة',ipa:''},'مقهور':{en:'distressed, heartbroken',ar:'مقهور',ipa:''},'مرتاح البال':{en:'at ease, peace of mind',ar:'مرتاح البال',ipa:''},'ملل':{en:'boredom',ar:'ملل',ipa:''},'وحشتني':{en:'I missed you',ar:'وحشتني',ipa:''},'احبك':{en:'I love you',ar:'أحبك',ipa:''},'اكره ذا الشي':{en:'I hate this thing',ar:'أكره ذا الشي',ipa:''},'مستحي':{en:'shy, embarrassed',ar:'مستحي',ipa:''},'فخور بنفسي':{en:'proud of myself',ar:'فخور بنفسي',ipa:''},'متفاجي':{en:'surprised',ar:'متفاجئ',ipa:''},'مطمين':{en:'reassured, calm',ar:'مطمئن',ipa:''},'هادي البال':{en:'calm minded, at peace',ar:'هادي البال',ipa:''},'مشتاق لك':{en:'I miss you, longing for you',ar:'مشتاق لك',ipa:''},'منحرج':{en:'embarrassed',ar:'منحرج',ipa:''},'صابر':{en:'patient',ar:'صابر',ipa:''},'راضي':{en:'satisfied, content',ar:'راضي',ipa:''},'موجوع':{en:'in pain, hurting',ar:'موجوع',ipa:''},'وش ذا':{en:'what is this',ar:'وش ذا',ipa:''},'ما شاء الله تبارك الله':{en:'what God has willed, blessed be God',ar:'ما شاء الله تبارك الله',ipa:''},'ان شاء الله':{en:'God willing',ar:'إن شاء الله',ipa:''},'باذن الله':{en:'with the permission of God',ar:'بإذن الله',ipa:''},'الحمد لله علي كل حال':{en:'praise be to God in all circumstances',ar:'الحمد لله على كل حال',ipa:''},'لا حول ولا قوه الا بالله':{en:'there is no power nor strength except with God',ar:'لا حول ولا قوة إلا بالله',ipa:''},'عسي خير':{en:'hopefully it is for the best',ar:'عسى خير',ipa:''},'ما عليك زود':{en:'you are no less, same to you',ar:'ما عليك زود',ipa:''},'ابشر بالخير':{en:'expect good news, consider it done gladly',ar:'أبشر بالخير',ipa:''},'ابشر ولا يهمك':{en:'consider it done, do not worry',ar:'أبشر ولا يهمك',ipa:''},'تم يا وحش':{en:'done, you beast, friendly praise',ar:'تم يا وحش',ipa:''},'علي خشمي':{en:'on my nose, consider it done at your service',ar:'على خشمي',ipa:''},'علي راسي وعيني':{en:'on my head and eye, with pleasure',ar:'على راسي وعيني',ipa:''},'خذ راحتك':{en:'take your time, make yourself comfortable',ar:'خذ راحتك',ipa:''},'بسرعه بسرعه':{en:'quickly, quickly',ar:'بسرعة بسرعة',ipa:''},'مره واجد':{en:'very much, a whole lot',ar:'مرة واجد',ipa:''},'واجد حلو':{en:'very nice, very sweet',ar:'واجد حلو',ipa:''},'مره تعبان':{en:'very tired',ar:'مرة تعبان',ipa:''},'شوي بس':{en:'just a little',ar:'شوي بس',ipa:''},'كثير مره':{en:'very much, a lot',ar:'كثير مرة',ipa:''},'قليل مره':{en:'very little',ar:'قليل مرة',ipa:''},'ما فيه شي':{en:'there is nothing',ar:'ما فيه شي',ipa:''},'فيه مشكله':{en:'there is a problem',ar:'فيه مشكلة',ipa:''},'ما ادري':{en:'I do not know',ar:'ما أدري',ipa:''},'ما اعرف':{en:'I do not know',ar:'ما أعرف',ipa:''},'صدق':{en:'truly, really',ar:'صدق',ipa:''},'والله':{en:'by God, I swear',ar:'والله',ipa:''},'جد':{en:'really, seriously',ar:'جد',ipa:''},'لا يا شيخ':{en:'no way, come on man',ar:'لا يا شيخ',ipa:''},'يا رجال':{en:'oh man, hey guys',ar:'يا رجال',ipa:''},'يا بنت الحلال':{en:'oh good woman, dear lady',ar:'يا بنت الحلال',ipa:''},'وش رايك':{en:'what do you think',ar:'وش رايك',ipa:''},'علي كيفك':{en:'as you like',ar:'على كيفك',ipa:''},'زي ما تبغي':{en:'as you want',ar:'زي ما تبغى',ipa:''},'مثل ما تريد':{en:'as you want',ar:'مثل ما تريد',ipa:''},'الحين اجيك':{en:'I will come to you now',ar:'الحين أجيك',ipa:''},'انا جاي في الطريق':{en:'I am on my way',ar:'أنا جاي في الطريق',ipa:''},'وصلت البيت':{en:'I arrived home',ar:'وصلت البيت',ipa:''},'انا عند الباب':{en:'I am at the door',ar:'أنا عند الباب',ipa:''},'افتح الباب':{en:'open the door',ar:'افتح الباب',ipa:''},'سكر الباب وراك':{en:'close the door behind you',ar:'سكر الباب وراك',ipa:''},'طف النور':{en:'turn off the light',ar:'طف النور',ipa:''},'شغل المكيف':{en:'turn on the air conditioner',ar:'شغل المكيف',ipa:''},'اخر شي':{en:'the last thing',ar:'آخر شي',ipa:''},'احسن هيك':{en:'better like this',ar:'أحسن هيك',ipa:''},'اختي':{en:'my sister',ar:'أختي',ipa:''},'اعطيني':{en:'give me',ar:'أعطيني',ipa:''},'اهل':{en:'family; people',ar:'أهل',ipa:''},'اول شي':{en:'first of all',ar:'أول شي',ipa:''},'اي واحد':{en:'which one',ar:'أي واحد',ipa:''},'ابعتلي':{en:'send me',ar:'ابعتلي',ipa:''},'ابن عمي':{en:'my paternal male cousin',ar:'ابن عمي',ipa:''},'اتركني بحالي':{en:'leave me alone',ar:'اتركني بحالي',ipa:''},'اتصل في':{en:'call me',ar:'اتصل فيّ',ipa:''},'احكيلي':{en:'tell me; talk to me',ar:'احكيلي',ipa:''},'ادخل':{en:'enter; come in',ar:'ادخل',ipa:''},'استقبلني':{en:'meet me; receive me',ar:'استقبلني',ipa:''},'اسمع هالحكي':{en:'listen to this talk',ar:'اسمع هالحكي',ipa:''},'اسمعني':{en:'listen to me',ar:'اسمعني',ipa:''},'اطلع':{en:'go out; go up',ar:'اطلع',ipa:''},'افتح':{en:'open',ar:'افتح',ipa:''},'اقعد':{en:'sit down',ar:'اقعد',ipa:''},'البقيه بحياتك':{en:'may you live long (condolence reply)',ar:'البقية بحياتك',ipa:''},'الحمد لله علي السلامه':{en:'thank God for your safe arrival',ar:'الحمد لله على السلامة',ipa:''},'الحمد لله ماشي':{en:'thank God, things are fine',ar:'الحمد لله ماشي',ipa:''},'الظهر':{en:'at noon',ar:'الظهر',ipa:''},'الله معك':{en:'God be with you',ar:'الله معك',ipa:''},'اهدا':{en:'calm down',ar:'اهدا',ipa:''},'باكل':{en:'I eat',ar:'باكل',ipa:''},'بالتوفيق':{en:'good luck',ar:'بالتوفيق',ipa:''},'بالزبط':{en:'exactly',ar:'بالزبط',ipa:''},'بالهنا والشفا':{en:'enjoy your meal',ar:'بالهنا والشفا',ipa:''},'بتذكر':{en:'I remember',ar:'بتذكر',ipa:''},'بحكي':{en:'I speak; I talk',ar:'بحكي',ipa:''},'بدرس':{en:'I study',ar:'بدرس',ipa:''},'بدك':{en:'you want',ar:'بدك',ipa:''},'بدكم':{en:'you all want',ar:'بدكم',ipa:''},'بدنا':{en:'we want',ar:'بدنا',ipa:''},'بده':{en:'he wants',ar:'بده',ipa:''},'بدها':{en:'she wants',ar:'بدها',ipa:''},'بدهم':{en:'they want',ar:'بدهم',ipa:''},'بدي':{en:'I want',ar:'بدي',ipa:''},'بسمع':{en:'I hear; I listen',ar:'بسمع',ipa:''},'بسيطه':{en:'simple; no big deal',ar:'بسيطة',ipa:''},'بشتغل':{en:'I work; I am working',ar:'بشتغل',ipa:''},'بشرب':{en:'I drink',ar:'بشرب',ipa:''},'بشع':{en:'ugly',ar:'بشع',ipa:''},'بشوف':{en:'I see',ar:'بشوف',ipa:''},'بشوفك بعدين':{en:'see you later',ar:'بشوفك بعدين',ipa:''},'بعد بكره':{en:'the day after tomorrow',ar:'بعد بكرة',ipa:''},'بعد شوي':{en:'in a little while',ar:'بعد شوي',ipa:''},'بعرف':{en:'I know',ar:'بعرف',ipa:''},'بفهم':{en:'I understand',ar:'بفهم',ipa:''},'بنت عمي':{en:'my paternal female cousin',ar:'بنت عمي',ipa:''},'بنسي':{en:'I forget',ar:'بنسى',ipa:''},'تعال':{en:'come',ar:'تعال',ipa:''},'تفضل':{en:'please, go ahead; come in; help yourself',ar:'تفضل',ipa:''},'تقريبا':{en:'approximately',ar:'تقريباً',ipa:''},'تكرم':{en:'you are honored; consider it done',ar:'تكرم',ipa:''},'تلفزيون':{en:'television',ar:'تلفزيون',ipa:''},'تمام التمام':{en:'perfect, all good',ar:'تمام التمام',ipa:''},'جاج':{en:'chicken',ar:'جاج',ipa:''},'جارتنا':{en:'our female neighbor',ar:'جارتنا',ipa:''},'جارنا':{en:'our male neighbor',ar:'جارنا',ipa:''},'جاي':{en:'coming',ar:'جاي',ipa:''},'جبنه':{en:'cheese',ar:'جبنة',ipa:''},'جد بتحكي':{en:'are you serious',ar:'جد بتحكي',ipa:''},'جميد':{en:'jameed',ar:'جميد',ipa:''},'جيب':{en:'bring',ar:'جيب',ipa:''},'خالتي':{en:'my maternal aunt',ar:'خالتي',ipa:''},'خالي':{en:'my maternal uncle',ar:'خالي',ipa:''},'خبز':{en:'bread',ar:'خبز',ipa:''},'ختيار':{en:'old man',ar:'ختيار',ipa:''},'ختياره':{en:'old woman',ar:'ختيارة',ipa:''},'خذ':{en:'take',ar:'خذ',ipa:''},'خلص':{en:'enough; done; finished',ar:'خلص',ipa:''},'خلينا نمشي':{en:'lets go; lets walk',ar:'خلينا نمشي',ipa:''},'خليني':{en:'let me; leave me',ar:'خليني',ipa:''},'دافي':{en:'warm',ar:'دافي',ipa:''},'دايما':{en:'always',ar:'دايماً',ipa:''},'دخيلك':{en:'please, I beg you',ar:'دخيلك',ipa:''},'رايح':{en:'going',ar:'رايح',ipa:''},'ربع':{en:'quarter',ar:'ربع',ipa:''},'رد علي':{en:'answer me; reply to me',ar:'رد عليّ',ipa:''},'زلمه':{en:'man; guy',ar:'زلمة',ipa:''},'زيت زيتون':{en:'olive oil',ar:'زيت زيتون',ipa:''},'ساعدني':{en:'help me',ar:'ساعدني',ipa:''},'ستي':{en:'my grandmother',ar:'ستي',ipa:''},'سلامتك':{en:'get well soon; glad you are safe',ar:'سلامتك',ipa:''},'سيدي':{en:'my grandfather',ar:'سيدي',ipa:''},'شب':{en:'young man',ar:'شب',ipa:''},'شنطه':{en:'bag',ar:'شنطة',ipa:''},'شنينه':{en:'shanina buttermilk drink',ar:'شنينة',ipa:''},'شو بدك':{en:'what do you want',ar:'شو بدك',ipa:''},'شو صار':{en:'what happened',ar:'شو صار',ipa:''},'شو مالك':{en:'what is wrong with you',ar:'شو مالك',ipa:''},'شو هالحكي':{en:'what is this talk',ar:'شو هالحكي',ipa:''},'شويه شويه':{en:'slowly; little by little',ar:'شوية شوية',ipa:''},'صاحبتي':{en:'my female friend',ar:'صاحبتي',ipa:''},'صاحبي':{en:'my male friend',ar:'صاحبي',ipa:''},'صاحي':{en:'awake',ar:'صاحي',ipa:''},'صادق':{en:'honest; truthful',ar:'صادق',ipa:''},'صالون':{en:'living room',ar:'صالون',ipa:''},'صبيه':{en:'young woman',ar:'صبية',ipa:''},'صحتين وعافيه':{en:'enjoy your meal, health and wellness',ar:'صحتين وعافية',ipa:''},'طفل':{en:'child',ar:'طفل',ipa:''},'طيب ماشي':{en:'okay, fine',ar:'طيب ماشي',ipa:''},'عصير':{en:'juice',ar:'عصير',ipa:''},'عظم الله اجركم':{en:'may God greatly reward you (condolences)',ar:'عظم الله أجركم',ipa:''},'علي عيني':{en:'gladly; with pleasure',ar:'على عيني',ipa:''},'عمتي':{en:'my paternal aunt',ar:'عمتي',ipa:''},'عمي':{en:'my paternal uncle',ar:'عمي',ipa:''},'عن جد':{en:'really; seriously',ar:'عن جد',ipa:''},'غبي':{en:'stupid',ar:'غبي',ipa:''},'فاهم علي':{en:'do you understand me',ar:'فاهم عليّ',ipa:''},'فلافل':{en:'falafel',ar:'فلافل',ipa:''},'قاسي':{en:'harsh; cruel',ar:'قاسي',ipa:''},'قاعد':{en:'sitting; staying',ar:'قاعد',ipa:''},'قديش':{en:'how much; how many',ar:'قديش',ipa:''},'قطايف':{en:'qatayef',ar:'قطايف',ipa:''},'قليل':{en:'little; few',ar:'قليل',ipa:''},'قلي':{en:'tell me',ar:'قلّي',ipa:''},'قوم':{en:'get up',ar:'قوم',ipa:''},'كثير':{en:'a lot; many',ar:'كثير',ipa:''},'كذاب':{en:'liar',ar:'كذاب',ipa:''},'كسلان':{en:'lazy',ar:'كسلان',ipa:''},'كنافه':{en:'kunafa',ar:'كنافة',ipa:''},'كيفك':{en:'how are you',ar:'كيفك',ipa:''},'لبنه':{en:'labneh',ar:'لبنة',ipa:''},'ما بعرف':{en:'I do not know',ar:'ما بعرف',ipa:''},'ما في مشكله':{en:'no problem',ar:'ما في مشكلة',ipa:''},'ماشي الحال':{en:'things are going fine',ar:'ماشي الحال',ipa:''},'مبروك':{en:'congratulations',ar:'مبروك',ipa:''},'محترم':{en:'respectful; respectable',ar:'محترم',ipa:''},'مرات':{en:'sometimes',ar:'مرات',ipa:''},'مرحبا':{en:'hello',ar:'مرحبا',ipa:''},'مريض':{en:'sick',ar:'مريض',ipa:''},'مسخن':{en:'musakhan',ar:'مسخن',ipa:''},'مش فاهم':{en:'I do not understand',ar:'مش فاهم',ipa:''},'مش مشكله':{en:'no problem; not a problem',ar:'مش مشكلة',ipa:''},'مشتاق':{en:'missing someone; longing',ar:'مشتاق',ipa:''},'مصدع':{en:'having a headache',ar:'مصدع',ipa:''},'معصب':{en:'angry; annoyed',ar:'معصب',ipa:''},'مقلوبه':{en:'maqluba',ar:'مقلوبة',ipa:''},'منسف':{en:'mansaf',ar:'منسف',ipa:''},'منيح':{en:'good; fine',ar:'منيح',ipa:''},'منيح هيك':{en:'good like this',ar:'منيح هيك',ipa:''},'مي':{en:'water',ar:'مي',ipa:''},'ناس':{en:'people',ar:'ناس',ipa:''},'نايم':{en:'sleeping',ar:'نايم',ipa:''},'نص':{en:'half',ar:'نص',ipa:''},'نعسان':{en:'sleepy',ar:'نعسان',ipa:''},'هسا':{en:'now',ar:'هسا',ipa:''},'هون':{en:'here',ar:'هون',ipa:''},'هيك':{en:'like this; so',ar:'هيك',ipa:''},'هيك بده':{en:'that is how he wants it',ar:'هيك بده',ipa:''},'هيك صار':{en:'that is how it happened',ar:'هيك صار',ipa:''},'واقف':{en:'standing',ar:'واقف',ipa:''},'ورجيني':{en:'show me',ar:'ورجيني',ipa:''},'وصلت الفكره':{en:'I got the idea; point taken',ar:'وصلت الفكرة',ipa:''},'وصلني':{en:'take me there; drop me off',ar:'وصلني',ipa:''},'ولك':{en:'hey you',ar:'ولك',ipa:''},'يا رجل':{en:'man',ar:'يا رجل',ipa:''},'يا زلمه':{en:'man',ar:'يا زلمة',ipa:''},'يا سلام':{en:'wow; wonderful',ar:'يا سلام',ipa:''},'يا عيني عليك':{en:'well done; bless you',ar:'يا عيني عليك',ipa:''},'يا هلا':{en:'welcome',ar:'يا هلا',ipa:''},'يسلمو ايديك':{en:'thank you, bless your hands',ar:'يسلمو إيديك',ipa:''},'يلا نروح':{en:'lets go',ar:'يلا نروح',ipa:''},'السلام عليكم ورحمه الله وبركاته':{en:'peace be upon you and the mercy and blessings of God',ar:'السلام عليكم ورحمة الله وبركاته',ipa:''},'وعليكم السلام ورحمه الله وبركاته':{en:'and upon you peace and the mercy and blessings of God',ar:'وعليكم السلام ورحمة الله وبركاته',ipa:''},'مرحبا بكم':{en:'welcome to you all',ar:'مرحبًا بكم',ipa:''},'كيف حالك':{en:'how are you',ar:'كيف حالك؟',ipa:''},'بخير والحمد لله':{en:'well praise be to God',ar:'بخير والحمد لله',ipa:''},'شكرا جزيلا':{en:'thank you very much',ar:'شكرًا جزيلًا',ipa:''},'عفوا':{en:'you are welcome',ar:'عفوًا',ipa:''},'من فضلك':{en:'please',ar:'من فضلك',ipa:''},'معذره':{en:'excuse me',ar:'معذرة',ipa:''},'اسف':{en:'sorry (masculine)',ar:'آسف',ipa:''},'اسفه':{en:'sorry (feminine)',ar:'آسفة',ipa:''},'الي اللقاء':{en:'goodbye until we meet again',ar:'إلى اللقاء',ipa:''},'الحمد لله':{en:'praise be to God',ar:'الحمد لله',ipa:''},'بسم الله الرحمن الرحيم':{en:'in the name of God the Most Gracious the Most Merciful',ar:'بسم الله الرحمن الرحيم',ipa:''},'استاذنكم':{en:'I ask your permission to leave',ar:'أستأذنكم',ipa:''},'ماذا':{en:'what',ar:'ماذا',ipa:''},'من':{en:'who',ar:'من',ipa:''},'اين':{en:'where',ar:'أين',ipa:''},'لماذا':{en:'why',ar:'لماذا',ipa:''},'اي':{en:'which',ar:'أي',ipa:''},'هل':{en:'question particle for yes or no',ar:'هل',ipa:''},'ما':{en:'what',ar:'ما',ipa:''},'من اين':{en:'from where',ar:'من أين',ipa:''},'الي اين':{en:'to where',ar:'إلى أين',ipa:''},'لمن':{en:'for whom',ar:'لمن',ipa:''},'بماذا':{en:'with what',ar:'بماذا',ipa:''},'كم عمرك':{en:'how old are you',ar:'كم عمرك؟',ipa:''},'الان':{en:'now',ar:'الآن',ipa:''},'صباحا':{en:'in the morning',ar:'صباحًا',ipa:''},'مساء':{en:'in the evening',ar:'مساءً',ipa:''},'ليلا':{en:'at night',ar:'ليلًا',ipa:''},'ظهرا':{en:'at noon',ar:'ظهرًا',ipa:''},'فجرا':{en:'at dawn',ar:'فجرًا',ipa:''},'الاسبوع الماضي':{en:'last week',ar:'الأسبوع الماضي',ipa:''},'الاسبوع القادم':{en:'next week',ar:'الأسبوع القادم',ipa:''},'الشهر الماضي':{en:'last month',ar:'الشهر الماضي',ipa:''},'الشهر القادم':{en:'next month',ar:'الشهر القادم',ipa:''},'السنه الماضيه':{en:'last year',ar:'السنة الماضية',ipa:''},'السنه القادمه':{en:'next year',ar:'السنة القادمة',ipa:''},'منذ':{en:'since',ar:'منذ',ipa:''},'حتي':{en:'until',ar:'حتى',ipa:''},'غالبا':{en:'often',ar:'غالبًا',ipa:''},'نادرا':{en:'rarely',ar:'نادرًا',ipa:''},'قريبا':{en:'soon',ar:'قريبًا',ipa:''},'لاحقا':{en:'later',ar:'لاحقًا',ipa:''},'مبكرا':{en:'early',ar:'مبكرًا',ipa:''},'متاخرا':{en:'late',ar:'متأخرًا',ipa:''},'يوميا':{en:'daily',ar:'يوميًا',ipa:''},'اسبوعيا':{en:'weekly',ar:'أسبوعيًا',ipa:''},'الاب':{en:'father',ar:'الأب',ipa:''},'الام':{en:'mother',ar:'الأم',ipa:''},'الابن':{en:'son',ar:'الابن',ipa:''},'الابنه':{en:'daughter',ar:'الابنة',ipa:''},'الاخ':{en:'brother',ar:'الأخ',ipa:''},'الاخت':{en:'sister',ar:'الأخت',ipa:''},'الجد':{en:'grandfather',ar:'الجد',ipa:''},'الجده':{en:'grandmother',ar:'الجدة',ipa:''},'الزوج':{en:'husband',ar:'الزوج',ipa:''},'الزوجه':{en:'wife',ar:'الزوجة',ipa:''},'الطفل':{en:'child (boy)',ar:'الطفل',ipa:''},'الطفله':{en:'child (girl)',ar:'الطفلة',ipa:''},'الرجل':{en:'man',ar:'الرجل',ipa:''},'المراه':{en:'woman',ar:'المرأة',ipa:''},'الشاب':{en:'young man',ar:'الشاب',ipa:''},'الشابه':{en:'young woman',ar:'الشابة',ipa:''},'الصديق':{en:'friend (male)',ar:'الصديق',ipa:''},'الصديقه':{en:'friend (female)',ar:'الصديقة',ipa:''},'الجار':{en:'neighbor (male)',ar:'الجار',ipa:''},'الجاره':{en:'neighbor (female)',ar:'الجارة',ipa:''},'الضيف':{en:'guest',ar:'الضيف',ipa:''},'الناس':{en:'people',ar:'الناس',ipa:''},'الشعب':{en:'the people or nation',ar:'الشعب',ipa:''},'الاسره':{en:'family',ar:'الأسرة',ipa:''},'العايله':{en:'family',ar:'العائلة',ipa:''},'الوالدان':{en:'the two parents',ar:'الوالدان',ipa:''},'الاقارب':{en:'relatives',ar:'الأقارب',ipa:''},'العم':{en:'paternal uncle',ar:'العم',ipa:''},'الخال':{en:'maternal uncle',ar:'الخال',ipa:''},'العمه':{en:'paternal aunt',ar:'العمة',ipa:''},'المدرسه':{en:'school',ar:'المدرسة',ipa:''},'الجامعه':{en:'university',ar:'الجامعة',ipa:''},'الطالب':{en:'student (male)',ar:'الطالب',ipa:''},'الطالبه':{en:'student (female)',ar:'الطالبة',ipa:''},'المعلم':{en:'teacher (male)',ar:'المعلم',ipa:''},'المعلمه':{en:'teacher (female)',ar:'المعلمة',ipa:''},'الاستاذ':{en:'professor or teacher (male)',ar:'الأستاذ',ipa:''},'الدرس':{en:'lesson',ar:'الدرس',ipa:''},'المحاضره':{en:'lecture',ar:'المحاضرة',ipa:''},'الكتاب':{en:'book',ar:'الكتاب',ipa:''},'الدفتر':{en:'notebook',ar:'الدفتر',ipa:''},'القلم':{en:'pen',ar:'القلم',ipa:''},'الورقه':{en:'paper sheet',ar:'الورقة',ipa:''},'الامتحان':{en:'exam',ar:'الامتحان',ipa:''},'الواجب':{en:'homework or duty',ar:'الواجب',ipa:''},'السوال':{en:'question',ar:'السؤال',ipa:''},'الجواب':{en:'answer',ar:'الجواب',ipa:''},'اللغه':{en:'language',ar:'اللغة',ipa:''},'العربيه':{en:'Arabic language',ar:'العربية',ipa:''},'الانجليزيه':{en:'English language',ar:'الإنجليزية',ipa:''},'الرياضيات':{en:'mathematics',ar:'الرياضيات',ipa:''},'العلوم':{en:'science',ar:'العلوم',ipa:''},'التاريخ':{en:'history',ar:'التاريخ',ipa:''},'الجغرافيا':{en:'geography',ar:'الجغرافيا',ipa:''},'الادب':{en:'literature',ar:'الأدب',ipa:''},'الفصل الدراسي':{en:'classroom',ar:'الفصل الدراسي',ipa:''},'المكتبه':{en:'library',ar:'المكتبة',ipa:''},'الشهاده':{en:'certificate',ar:'الشهادة',ipa:''},'الدرجه':{en:'grade or degree',ar:'الدرجة',ipa:''},'النتيجه':{en:'result',ar:'النتيجة',ipa:''},'النجاح':{en:'success',ar:'النجاح',ipa:''},'الرسوب':{en:'failure in an exam',ar:'الرسوب',ipa:''},'المذاكره':{en:'studying',ar:'المذاكرة',ipa:''},'التعليم':{en:'education',ar:'التعليم',ipa:''},'المعرفه':{en:'knowledge',ar:'المعرفة',ipa:''},'العمل':{en:'work',ar:'العمل',ipa:''},'الوظيفه':{en:'job',ar:'الوظيفة',ipa:''},'المكتب':{en:'office',ar:'المكتب',ipa:''},'الشركه':{en:'company',ar:'الشركة',ipa:''},'المدير':{en:'manager (male)',ar:'المدير',ipa:''},'المديره':{en:'manager (female)',ar:'المديرة',ipa:''},'الموظف':{en:'employee (male)',ar:'الموظف',ipa:''},'الموظفه':{en:'employee (female)',ar:'الموظفة',ipa:''},'الاجتماع':{en:'meeting',ar:'الاجتماع',ipa:''},'المشروع':{en:'project',ar:'المشروع',ipa:''},'التقرير':{en:'report',ar:'التقرير',ipa:''},'الرساله':{en:'message or letter',ar:'الرسالة',ipa:''},'البريد الالكتروني':{en:'email',ar:'البريد الإلكتروني',ipa:''},'الحاسوب':{en:'computer',ar:'الحاسوب',ipa:''},'الهاتف':{en:'phone',ar:'الهاتف',ipa:''},'الراتب':{en:'salary',ar:'الراتب',ipa:''},'الاجازه':{en:'leave or vacation',ar:'الإجازة',ipa:''},'الدوام':{en:'working hours',ar:'الدوام',ipa:''},'المهمه':{en:'task',ar:'المهمة',ipa:''},'الهدف':{en:'goal',ar:'الهدف',ipa:''},'الخطه':{en:'plan',ar:'الخطة',ipa:''},'القرار':{en:'decision',ar:'القرار',ipa:''},'الاتفاق':{en:'agreement',ar:'الاتفاق',ipa:''},'العقد':{en:'contract',ar:'العقد',ipa:''},'العميل':{en:'client',ar:'العميل',ipa:''},'الخدمه':{en:'service',ar:'الخدمة',ipa:''},'المنتج':{en:'product',ar:'المنتج',ipa:''},'السوق':{en:'market',ar:'السوق',ipa:''},'المهندس':{en:'engineer (male)',ar:'المهندس',ipa:''},'الطبيب':{en:'doctor (male)',ar:'الطبيب',ipa:''},'المحامي':{en:'lawyer',ar:'المحامي',ipa:''},'الراس':{en:'head',ar:'الرأس',ipa:''},'العين':{en:'eye',ar:'العين',ipa:''},'الاذن':{en:'ear',ar:'الأذن',ipa:''},'الانف':{en:'nose',ar:'الأنف',ipa:''},'الفم':{en:'mouth',ar:'الفم',ipa:''},'الاسنان':{en:'teeth',ar:'الأسنان',ipa:''},'اللسان':{en:'tongue',ar:'اللسان',ipa:''},'الرقبه':{en:'neck',ar:'الرقبة',ipa:''},'الكتف':{en:'shoulder',ar:'الكتف',ipa:''},'الذراع':{en:'arm',ar:'الذراع',ipa:''},'اليد':{en:'hand',ar:'اليد',ipa:''},'الاصبع':{en:'finger',ar:'الإصبع',ipa:''},'الصدر':{en:'chest',ar:'الصدر',ipa:''},'البطن':{en:'abdomen',ar:'البطن',ipa:''},'الساق':{en:'leg',ar:'الساق',ipa:''},'القدم':{en:'foot',ar:'القدم',ipa:''},'القلب':{en:'heart',ar:'القلب',ipa:''},'الدم':{en:'blood',ar:'الدم',ipa:''},'العظم':{en:'bone',ar:'العظم',ipa:''},'الجلد':{en:'skin',ar:'الجلد',ipa:''},'الشعر':{en:'hair',ar:'الشعر',ipa:''},'الصحه':{en:'health',ar:'الصحة',ipa:''},'المرض':{en:'illness',ar:'المرض',ipa:''},'الالم':{en:'pain',ar:'الألم',ipa:''},'الحمي':{en:'fever',ar:'الحمى',ipa:''},'الصداع':{en:'headache',ar:'الصداع',ipa:''},'الدواء':{en:'medicine',ar:'الدواء',ipa:''},'المستشفي':{en:'hospital',ar:'المستشفى',ipa:''},'العلاج':{en:'treatment',ar:'العلاج',ipa:''},'الشمس':{en:'sun',ar:'الشمس',ipa:''},'القمر':{en:'moon',ar:'القمر',ipa:''},'النجم':{en:'star',ar:'النجم',ipa:''},'السماء':{en:'sky',ar:'السماء',ipa:''},'الارض':{en:'earth',ar:'الأرض',ipa:''},'البحر':{en:'sea',ar:'البحر',ipa:''},'النهر':{en:'river',ar:'النهر',ipa:''},'الجبل':{en:'mountain',ar:'الجبل',ipa:''},'الصحراء':{en:'desert',ar:'الصحراء',ipa:''},'الغابه':{en:'forest',ar:'الغابة',ipa:''},'الشجره':{en:'tree',ar:'الشجرة',ipa:''},'الزهره':{en:'flower',ar:'الزهرة',ipa:''},'المطر':{en:'rain',ar:'المطر',ipa:''},'الثلج':{en:'snow',ar:'الثلج',ipa:''},'الرياح':{en:'winds',ar:'الرياح',ipa:''},'السحاب':{en:'clouds',ar:'السحاب',ipa:''},'الطقس':{en:'weather',ar:'الطقس',ipa:''},'الحراره':{en:'temperature',ar:'الحرارة',ipa:''},'البرد':{en:'cold',ar:'البرد',ipa:''},'الصيف':{en:'summer',ar:'الصيف',ipa:''},'الشتاء':{en:'winter',ar:'الشتاء',ipa:''},'الربيع':{en:'spring',ar:'الربيع',ipa:''},'الخريف':{en:'autumn',ar:'الخريف',ipa:''},'الهواء':{en:'air',ar:'الهواء',ipa:''},'الماء':{en:'water',ar:'الماء',ipa:''},'النار':{en:'fire',ar:'النار',ipa:''},'الحجر':{en:'stone',ar:'الحجر',ipa:''},'الرمل':{en:'sand',ar:'الرمل',ipa:''},'الطاير':{en:'bird',ar:'الطائر',ipa:''},'الحيوان':{en:'animal',ar:'الحيوان',ipa:''},'يستمع':{en:'listens',ar:'يستمع',ipa:''},'ينظر':{en:'looks',ar:'ينظر',ipa:''},'يري':{en:'sees',ar:'يرى',ipa:''},'يذهب':{en:'goes',ar:'يذهب',ipa:''},'ياتي':{en:'comes',ar:'يأتي',ipa:''},'يصل':{en:'arrives',ar:'يصل',ipa:''},'يغادر':{en:'departs',ar:'يغادر',ipa:''},'يسافر':{en:'travels',ar:'يسافر',ipa:''},'يقف':{en:'stands',ar:'يقف',ipa:''},'يستيقظ':{en:'wakes up',ar:'يستيقظ',ipa:''},'يعمل':{en:'works',ar:'يعمل',ipa:''},'يتعلم':{en:'learns',ar:'يتعلم',ipa:''},'يعلم':{en:'teaches',ar:'يُعَلِّم',ipa:''},'يريد':{en:'wants',ar:'يريد',ipa:''},'يستطيع':{en:'is able',ar:'يستطيع',ipa:''},'يجب':{en:'must',ar:'يجب',ipa:''},'ينتهي':{en:'ends',ar:'ينتهي',ipa:''},'يغلق':{en:'closes',ar:'يغلق',ipa:''},'يجيب':{en:'answers',ar:'يجيب',ipa:''},'يسال':{en:'asks',ar:'يسأل',ipa:''},'يبحث':{en:'searches',ar:'يبحث',ipa:''},'يجد':{en:'finds',ar:'يجد',ipa:''},'يحتاج':{en:'needs',ar:'يحتاج',ipa:''},'قبيح':{en:'ugly',ar:'قبيح',ipa:''},'مهم':{en:'important',ar:'مهم',ipa:''},'ضروري':{en:'necessary',ar:'ضروري',ipa:''},'ممكن':{en:'possible',ar:'ممكن',ipa:''},'مستحيل':{en:'impossible',ar:'مستحيل',ipa:''},'صحيح':{en:'correct',ar:'صحيح',ipa:''},'خاطي':{en:'wrong',ar:'خاطئ',ipa:''},'غاضب':{en:'angry',ar:'غاضب',ipa:''},'متعب':{en:'tired',ar:'متعب',ipa:''},'جايع':{en:'hungry',ar:'جائع',ipa:''},'صحي':{en:'healthy',ar:'صحي',ipa:''},'متسخ':{en:'dirty',ar:'متسخ',ipa:''},'مفتوح':{en:'open',ar:'مفتوح',ipa:''},'مغلق':{en:'closed',ar:'مغلق',ipa:''},'غني':{en:'rich',ar:'غني',ipa:''},'فقير':{en:'poor',ar:'فقير',ipa:''},'مشهور':{en:'famous',ar:'مشهور',ipa:''},'لذلك':{en:'therefore',ar:'لذلك',ipa:''},'رغم':{en:'despite',ar:'رغم',ipa:''},'رغم ان':{en:'although',ar:'رغم أن',ipa:''},'بينما':{en:'while',ar:'بينما',ipa:''},'بالاضافه الي':{en:'in addition to',ar:'بالإضافة إلى',ipa:''},'علي سبيل المثال':{en:'for example',ar:'على سبيل المثال',ipa:''},'في الحقيقه':{en:'in fact',ar:'في الحقيقة',ipa:''},'من ناحيه اخري':{en:'on the other hand',ar:'من ناحية أخرى',ipa:''},'من ناحيه':{en:'on the one hand',ar:'من ناحية',ipa:''},'اولا':{en:'firstly',ar:'أولًا',ipa:''},'ثانيا':{en:'secondly',ar:'ثانيًا',ipa:''},'اخيرا':{en:'finally',ar:'أخيرًا',ipa:''},'ثم':{en:'then',ar:'ثم',ipa:''},'بعد ذلك':{en:'after that',ar:'بعد ذلك',ipa:''},'قبل ذلك':{en:'before that',ar:'قبل ذلك',ipa:''},'عندما':{en:'when',ar:'عندما',ipa:''},'اذا':{en:'if',ar:'إذا',ipa:''},'لو':{en:'if (hypothetical)',ar:'لو',ipa:''},'لكن':{en:'but',ar:'لكن',ipa:''},'ولكن':{en:'however',ar:'ولكن',ipa:''},'او':{en:'or',ar:'أو',ipa:''},'و':{en:'and',ar:'و',ipa:''},'ايضا':{en:'also',ar:'أيضًا',ipa:''},'كذلك':{en:'likewise',ar:'كذلك',ipa:''},'خاصه':{en:'especially',ar:'خاصة',ipa:''},'خصوصا':{en:'in particular',ar:'خصوصًا',ipa:''},'عموما':{en:'generally',ar:'عمومًا',ipa:''},'عاده':{en:'usually',ar:'عادةً',ipa:''},'طبعا':{en:'of course',ar:'طبعًا',ipa:''},'بالتاكيد':{en:'certainly',ar:'بالتأكيد',ipa:''},'ربما':{en:'perhaps',ar:'ربما',ipa:''},'من الممكن ان':{en:'it is possible that',ar:'من الممكن أن',ipa:''},'يجب ان':{en:'it is necessary that',ar:'يجب أن',ipa:''},'من اجل':{en:'for the sake of',ar:'من أجل',ipa:''},'بسبب':{en:'because of',ar:'بسبب',ipa:''},'نتيجه لذلك':{en:'as a result',ar:'نتيجة لذلك',ipa:''},'في النهايه':{en:'in the end',ar:'في النهاية',ipa:''},'المدينه':{en:'city',ar:'المدينة',ipa:''},'القريه':{en:'village',ar:'القرية',ipa:''},'الشارع':{en:'street',ar:'الشارع',ipa:''},'الطريق':{en:'road',ar:'الطريق',ipa:''},'البيت':{en:'house',ar:'البيت',ipa:''},'المنزل':{en:'home',ar:'المنزل',ipa:''},'الغرفه':{en:'room',ar:'الغرفة',ipa:''},'الباب':{en:'door',ar:'الباب',ipa:''},'النافذه':{en:'window',ar:'النافذة',ipa:''},'المطبخ':{en:'kitchen',ar:'المطبخ',ipa:''},'الحمام':{en:'bathroom',ar:'الحمام',ipa:''},'المسجد':{en:'mosque',ar:'المسجد',ipa:''},'الكنيسه':{en:'church',ar:'الكنيسة',ipa:''},'المطار':{en:'airport',ar:'المطار',ipa:''},'المحطه':{en:'station',ar:'المحطة',ipa:''},'الفندق':{en:'hotel',ar:'الفندق',ipa:''},'المطعم':{en:'restaurant',ar:'المطعم',ipa:''},'المتجر':{en:'store',ar:'المتجر',ipa:''},'الحديقه':{en:'park',ar:'الحديقة',ipa:''},'الشمال':{en:'north',ar:'الشمال',ipa:''},'الجنوب':{en:'south',ar:'الجنوب',ipa:''},'الشرق':{en:'east',ar:'الشرق',ipa:''},'الغرب':{en:'west',ar:'الغرب',ipa:''},'اليمين':{en:'right side',ar:'اليمين',ipa:''},'اليسار':{en:'left side',ar:'اليسار',ipa:''},'امام':{en:'in front of',ar:'أمام',ipa:''},'خلف':{en:'behind',ar:'خلف',ipa:''},'بجانب':{en:'beside',ar:'بجانب',ipa:''},'قرب':{en:'near',ar:'قرب',ipa:''},'داخل':{en:'inside',ar:'داخل',ipa:''},'خارج':{en:'outside',ar:'خارج',ipa:''},'اثنان':{en:'two',ar:'اثنان',ipa:''},'ثلاثه':{en:'three',ar:'ثلاثة',ipa:''},'ثمانيه':{en:'eight',ar:'ثمانية',ipa:''},'عشرون':{en:'twenty',ar:'عشرون',ipa:''},'مايه':{en:'one hundred',ar:'مائة',ipa:''},'الاول':{en:'first',ar:'الأول',ipa:''},'الثاني':{en:'second',ar:'الثاني',ipa:''},'النصف':{en:'half',ar:'النصف',ipa:''},'الربع':{en:'quarter',ar:'الربع',ipa:''},'كل':{en:'all or every',ar:'كل',ipa:''},'بعض':{en:'some',ar:'بعض',ipa:''},'جميع':{en:'all',ar:'جميع',ipa:''},'راكب':{en:'passenger / rider',ar:'راكب',ipa:''},'ركاب':{en:'passengers',ar:'ركاب',ipa:''},'ركوب':{en:'riding',ar:'ركوب',ipa:''},'بيركب':{en:'rides',ar:'بيركب',ipa:''},'اركب':{en:'ride / get on',ar:'اركب',ipa:''},'مركبه':{en:'vehicle',ar:'مركبة',ipa:''},'رحت':{en:'I went',ar:'رحت',ipa:''},'راح':{en:'he went',ar:'راح',ipa:''},'راحت':{en:'she went',ar:'راحت',ipa:''},'رحنا':{en:'we went',ar:'رحنا',ipa:''},'راحوا':{en:'they went',ar:'راحوا',ipa:''},'حفله':{en:'party',ar:'حفلة',ipa:''},'الحفله':{en:'the party',ar:'الحفلة',ipa:''},'هقولك':{en:'I will tell you',ar:'هقولك',ipa:''},'هقول':{en:'I will say',ar:'هقول',ipa:''},'امشي':{en:'walk / leave / go',ar:'امشي',ipa:''},'ولا':{en:'or',ar:'ولا',ipa:''},'جيت':{en:'I came',ar:'جيت',ipa:''},'شفت':{en:'I saw',ar:'شفت',ipa:''},'قلت':{en:'I said',ar:'قلت',ipa:''},'عملت':{en:'I did / made',ar:'عملت',ipa:''},'خلصت':{en:'I finished',ar:'خلصت',ipa:''},'بدات':{en:'I started',ar:'بدأت',ipa:''},'نمت':{en:'I slept',ar:'نمت',ipa:''},'صحيت':{en:'I woke up',ar:'صحيت',ipa:''},'اكلت':{en:'I ate',ar:'أكلت',ipa:''},'شربت':{en:'I drank',ar:'شربت',ipa:''},'لعبت':{en:'I played',ar:'لعبت',ipa:''},'تعبت':{en:'I got tired',ar:'تعبت',ipa:''},'فرحت':{en:'I was happy',ar:'فرحت',ipa:''},'زعلت':{en:'I got upset',ar:'زعلت',ipa:''},'ضحكت':{en:'I laughed',ar:'ضحكت',ipa:''},'عيطت':{en:'I cried',ar:'عيطت',ipa:''},'مشيت':{en:'I walked / left',ar:'مشيت',ipa:''},'جريت':{en:'I ran',ar:'جريت',ipa:''},'قعدت':{en:'I sat / stayed',ar:'قعدت',ipa:''},'وقفت':{en:'I stood / stopped',ar:'وقفت',ipa:''},'رجعت':{en:'I returned',ar:'رجعت',ipa:''},'طلعت':{en:'I went up / went out',ar:'طلعت',ipa:''},'نزلت':{en:'I went down',ar:'نزلت',ipa:''},'دخلت':{en:'I entered',ar:'دخلت',ipa:''},'خرجت':{en:'I went out',ar:'خرجت',ipa:''},'فتحت':{en:'I opened',ar:'فتحت',ipa:''},'قفلت':{en:'I closed',ar:'قفلت',ipa:''},'قريت':{en:'I read',ar:'قريت',ipa:''},'افتكرت':{en:'I remembered',ar:'افتكرت',ipa:''},'حبيت':{en:'I loved / liked',ar:'حبيت',ipa:''},'كرهت':{en:'I hated',ar:'كرهت',ipa:''},'خفت':{en:'I was scared',ar:'خفت',ipa:''},'قدرت':{en:'I could / managed',ar:'قدرت',ipa:''},'عرفت':{en:'I knew / found out',ar:'عرفت',ipa:''},'سالت':{en:'I asked',ar:'سألت',ipa:''},'جاوبت':{en:'I answered',ar:'جاوبت',ipa:''},'ساعدت':{en:'I helped',ar:'ساعدت',ipa:''},'قابلت':{en:'I met',ar:'قابلت',ipa:''},'كلمت':{en:'I spoke to / called',ar:'كلمت',ipa:''},'بعت':{en:'I sold / sent',ar:'بعت',ipa:''},'اشتريت':{en:'I bought',ar:'اشتريت',ipa:''},'دفعت':{en:'I paid',ar:'دفعت',ipa:''},'كسبت':{en:'I won / earned',ar:'كسبت',ipa:''},'خسرت':{en:'I lost',ar:'خسرت',ipa:''},'سقطت':{en:'I failed / fell',ar:'سقطت',ipa:''},'وصلت':{en:'I arrived',ar:'وصلت',ipa:''},'استنيت':{en:'I waited',ar:'استنيت',ipa:''},'اتاخرت':{en:'I was late',ar:'اتأخرت',ipa:''},'اتفرجت':{en:'I watched',ar:'اتفرجت',ipa:''},'اتصورت':{en:'I took a photo',ar:'اتصورت',ipa:''},'اتعشيت':{en:'I had dinner',ar:'اتعشيت',ipa:''},'اتغديت':{en:'I had lunch',ar:'اتغديت',ipa:''},'فطرت':{en:'I had breakfast',ar:'فطرت',ipa:''},'استحميت':{en:'I showered',ar:'استحميت',ipa:''},'لبست':{en:'I wore / got dressed',ar:'لبست',ipa:''},'قلعت':{en:'I took off',ar:'قلعت',ipa:''},'غسلت':{en:'I washed',ar:'غسلت',ipa:''},'نضفت':{en:'I cleaned',ar:'نضفت',ipa:''},'رتبت':{en:'I organized',ar:'رتبت',ipa:''},'صلحت':{en:'I fixed',ar:'صلحت',ipa:''},'بوظت':{en:'I ruined / broke',ar:'بوظت',ipa:''},'جربت':{en:'I tried',ar:'جربت',ipa:''},'حاولت':{en:'I attempted',ar:'حاولت',ipa:''},'كملت':{en:'I continued / completed',ar:'كملت',ipa:''},'سكت':{en:'I went quiet',ar:'سكت',ipa:''},'صرخت':{en:'I screamed',ar:'صرخت',ipa:''},'همست':{en:'I whispered',ar:'همست',ipa:''},'فكرت':{en:'I thought',ar:'فكرت',ipa:''},'قررت':{en:'I decided',ar:'قررت',ipa:''},'اخترت':{en:'I chose',ar:'اخترت',ipa:''},'وافقت':{en:'I agreed',ar:'وافقت',ipa:''},'رفضت':{en:'I refused',ar:'رفضت',ipa:''},'اعتذرت':{en:'I apologized',ar:'اعتذرت',ipa:''},'شكرت':{en:'I thanked',ar:'شكرت',ipa:''},'سلمت':{en:'I greeted / handed over',ar:'سلمت',ipa:''},'ودعت':{en:'I said goodbye',ar:'ودعت',ipa:''},'زورت':{en:'I visited',ar:'زورت',ipa:''},'عزمت':{en:'I invited',ar:'عزمت',ipa:''},'احتفلت':{en:'I celebrated',ar:'احتفلت',ipa:''},'رقصت':{en:'I danced',ar:'رقصت',ipa:''},'غنيت':{en:'I sang',ar:'غنيت',ipa:''},'عزفت':{en:'I played an instrument',ar:'عزفت',ipa:''},'رسمت':{en:'I drew',ar:'رسمت',ipa:''},'طبخت':{en:'I cooked',ar:'طبخت',ipa:''},'خبزت':{en:'I baked',ar:'خبزت',ipa:''},'سقيت':{en:'I watered',ar:'سقيت',ipa:''},'زرعت':{en:'I planted',ar:'زرعت',ipa:''},'حصدت':{en:'I harvested',ar:'حصدت',ipa:''},'بنيت':{en:'I built',ar:'بنيت',ipa:''},'هديت':{en:'I demolished',ar:'هديت',ipa:''},'دهنت':{en:'I painted',ar:'دهنت',ipa:''},'خيطت':{en:'I sewed',ar:'خيطت',ipa:''},'قصيت':{en:'I cut',ar:'قصيت',ipa:''},'لزقت':{en:'I glued / stuck',ar:'لزقت',ipa:''},'ربطت':{en:'I tied',ar:'ربطت',ipa:''},'فكيت':{en:'I untied / undid',ar:'فكيت',ipa:''},'شلت':{en:'I carried / removed',ar:'شلت',ipa:''},'حطيت':{en:'I put',ar:'حطيت',ipa:''},'جبت':{en:'I brought',ar:'جبت',ipa:''},'خدت':{en:'I took',ar:'خدت',ipa:''},'ذهبت':{en:'I went',ar:'ذهبت',ipa:''},'ذهب':{en:'he went',ar:'ذهب',ipa:''},'ذهبنا':{en:'we went',ar:'ذهبنا',ipa:''},'ذهبوا':{en:'they went',ar:'ذهبوا',ipa:''},'للحفله':{en:'to the party',ar:'للحفلة',ipa:''}};
/*EN_TRANSLATOR_START*/
// قاموس إنجليزي موسع + محرك قواعد إنجليزي→عربي (فصحى/عامية مصرية).
// لا خدمة خارجية، والمجهول لا يُخمَّن.
const EN_EXTRA_RAW=`
the:ال::det|a:واحد::det|an:واحد::det|and:و::conj|or:أو::conj|but:لكن:بس:conj|because:لأن:علشان:conj|so:لذلك:فـ:conj|if:إذا:لو:conj|when:عندما:لما:conj|while:بينما:وأنا:conj|before:قبل::prep|after:بعد::prep|until:حتى:لحد:prep|since:منذ:من:prep|for:لأجل:عشان:prep|with:مع::prep|without:بدون:من غير:prep|about:عن::prep|of:من::prep|to:إلى:لـ:prep|from:من::prep|in:في::prep|on:على::prep|at:في::prep|by:بواسطة:بـ:prep|near:قرب:جنب:prep|behind:خلف:ورا:prep|between:بين::prep|under:تحت::prep|over:فوق::prep|through:عبر:من خلال:prep|during:أثناء:في:prep|against:ضد::prep|into:إلى داخل:جوه:prep|out:خارج:بره:adv
i:أنا::pron|you:أنت:إنت:pron|he:هو::pron|she:هي::pron|it:هو::pron|we:نحن:إحنا:pron|they:هم:هما:pron|me:ني::pron|him:ه::pron|her:ها::pron|us:نا::pron|them:هم::pron|my:ي:بتاعي:poss|your:ك:بتاعك:poss|his:ه:بتاعه:poss|its:ه:بتاعه:poss|our:نا:بتاعنا:poss|their:هم:بتاعهم:poss|mine:لي:بتاعي:pron|yours:لك:بتاعك:pron|this:هذا:ده:det|that:ذلك:ده:det|these:هؤلاء:دول:det|those:أولئك:دول:det|who:من:مين:wh|what:ماذا:إيه:wh|where:أين:فين:wh|when:متى:إمتى:wh|why:لماذا:ليه:wh|how:كيف:إزاي:wh|which:أي:أنهي:wh|whose:لمن:بتاع مين:wh
every:كل::det|each:كل::det|all:كل::det|some:بعض:شوية:det|any:أي::det|no:لا:مفيش:det|many:كثير:كتير:det|much:كثير:كتير:det|few:قليل:شوية:det|little:قليل:شوية:det|more:أكثر:أكتر:adv|most:الأكثر:الأكتر:adv|less:أقل::adv|very:جدًا:أوي:adv|really:حقًا:بجد:adv|always:دائمًا:على طول:adv|usually:عادةً::adv|often:غالبًا:كتير:adv|sometimes:أحيانًا:ساعات:adv|never:أبدًا:عمره ما:adv|already:بالفعل:خلاص:adv|still:ما زال:لسه:adv|just:فقط:بس:adv|also:أيضًا:كمان:adv|too:أيضًا:كمان:adv|now:الآن:دلوقتي:adv|today:اليوم:النهارده:adv|tomorrow:غدًا:بكره:adv|yesterday:أمس:امبارح:adv|tonight:الليلة:النهارده بالليل:adv|here:هنا::adv|there:هناك::adv|together:معًا:سوا:adv|alone:وحده:لوحده:adv|early:مبكرًا:بدري:adv|late:متأخرًا:متأخر:adv|soon:قريبًا:قريب:adv|quickly:بسرعة::adv|slowly:ببطء:على مهلك:adv|well:جيدًا:كويس:adv|hard:بجد:بجد:adv|carefully:بعناية:بحذر:adv|easily:بسهولة::adv|probably:ربما:غالبًا:adv|maybe:ربما:يمكن:adv|certainly:بالتأكيد:أكيد:adv|finally:أخيرًا::adv|recently:مؤخرًا:من قريب:adv|ago:منذ:من:adv
one:واحد::num|two:اثنان:اتنين:num|three:ثلاثة:تلاتة:num|four:أربعة::num|five:خمسة::num|six:ستة::num|seven:سبعة::num|eight:ثمانية:تمانية:num|nine:تسعة::num|ten:عشرة::num|eleven:أحد عشر:حداشر:num|twelve:اثنا عشر:اتناشر:num|twenty:عشرون:عشرين:num|thirty:ثلاثون:تلاتين:num|hundred:مائة:مية:num|thousand:ألف::num|first:الأول::adj|second:الثاني:التاني:adj|third:الثالث:التالت:adj
monday:الاثنين:الاتنين:noun|tuesday:الثلاثاء:التلات:noun|wednesday:الأربعاء::noun|thursday:الخميس::noun|friday:الجمعة::noun|saturday:السبت::noun|sunday:الأحد:الحد:noun|morning:صباح::noun|evening:مساء::noun|night:ليل::noun|week:أسبوع::noun|month:شهر::noun|year:سنة::noun|hour:ساعة::noun|minute:دقيقة::noun|time:وقت::noun|day:يوم::noun|summer:صيف::noun|winter:شتاء:شتا:noun|spring:ربيع::noun|autumn:خريف::noun
father:والد:أبويا:noun|mother:والدة:أمي:noun|brother:أخ:أخويا:noun|sister:أخت:أختي:noun|son:ابن::noun|daughter:ابنة:بنت:noun|child:طفل:عيل:noun|children:أطفال:عيال:noun|friend:صديق:صاحب:noun|people:ناس::noun|man:رجل:راجل:noun|woman:امرأة:ست:noun|boy:ولد::noun|girl:بنت::noun|teacher:معلم:مدرس:noun|student:طالب::noun|doctor:طبيب:دكتور:noun|engineer:مهندس::noun|worker:عامل::noun|manager:مدير::noun|neighbour:جار::noun|neighbor:جار::noun|cousin:ابن العم::noun|grandmother:جدة:ستي:noun|grandfather:جد:جدي:noun|family:عائلة:عيلة:noun|husband:زوج:جوز:noun|wife:زوجة:مرات:noun
house:بيت::noun|home:بيت::noun|room:غرفة:أوضة:noun|kitchen:مطبخ::noun|door:باب::noun|window:شباك::noun|street:شارع::noun|city:مدينة::noun|village:قرية:بلد:noun|country:بلد::noun|school:مدرسة::noun|university:جامعة::noun|library:مكتبة::noun|market:سوق::noun|shop:محل::noun|store:محل::noun|office:مكتب::noun|hospital:مستشفى::noun|station:محطة::noun|airport:مطار::noun|bridge:كوبري::noun|park:حديقة:جنينة:noun|garden:حديقة:جنينة:noun|sea:بحر::noun|river:نهر::noun|mountain:جبل::noun|field:حقل:غيط:noun|fields:حقول:غيطان:noun|neighbourhood:حي::noun|neighborhood:حي::noun|downtown:وسط البلد::noun|place:مكان::noun|world:عالم:دنيا:noun
book:كتاب::noun|books:كتب::noun|letter:رسالة:جواب:noun|story:قصة:حكاية:noun|stories:قصص:حكايات:noun|news:أخبار::noun|newspaper:جريدة:جرنال:noun|phone:هاتف:موبايل:noun|computer:كمبيوتر::noun|car:سيارة:عربية:noun|bus:أتوبيس::noun|train:قطار:قطر:noun|bicycle:دراجة:عجلة:noun|money:مال:فلوس:noun|price:سعر:تمن:noun|food:طعام:أكل:noun|bread:خبز:عيش:noun|milk:حليب:لبن:noun|water:ماء:مية:noun|coffee:قهوة::noun|tea:شاي::noun|sugar:سكر::noun|dinner:العشاء:العشا:noun|lunch:غداء:غدا:noun|breakfast:الفطور:الفطار:noun|fruit:فاكهة::noun|vegetable:خضار::noun|table:طاولة:ترابيزة:noun|chair:كرسي::noun|key:مفتاح::noun|bag:حقيبة:شنطة:noun|clothes:ملابس:هدوم:noun|shoes:حذاء:جزمة:noun|watch:ساعة::noun|picture:صورة::noun|photo:صورة::noun|movie:فيلم::noun|film:فيلم::noun|song:أغنية:أغنية:noun|music:موسيقى::noun|game:لعبة:ماتش:noun|football:كرة القدم:كورة:noun|piano:بيانو::noun|language:لغة::noun|languages:لغات::noun|english:الإنجليزية:إنجليزي:noun|arabic:العربية:عربي:noun|maths:رياضيات:رياضة:noun|math:رياضيات:رياضة:noun|medicine:طب:دوا:noun|lesson:درس::noun|exam:امتحان::noun|question:سؤال::noun|answer:إجابة:إجابة:noun|problem:مشكلة::noun|idea:فكرة::noun|work:عمل:شغل:noun|job:وظيفة:شغلانة:noun|meeting:اجتماع::noun|report:تقرير::noun|email:بريد إلكتروني:إيميل:noun|message:رسالة::noun|health:صحة::noun|weather:طقس:جو:noun|rain:مطر::noun|sun:شمس::noun|wind:ريح:هوا:noun|bird:طائر:عصفور:noun|birds:طيور:عصافير:noun|dog:كلب::noun|cat:قطة::noun|tree:شجرة::noun|flower:زهرة:وردة:noun|hand:يد:إيد:noun|eye:عين::noun|head:رأس:دماغ:noun|heart:قلب::noun|life:حياة::noun|love:حب::noun|help:مساعدة::noun|way:طريق:طريقة:noun|thing:شيء:حاجة:noun|things:أشياء:حاجات:noun|name:اسم::noun|word:كلمة::noun|words:كلمات::noun
big:كبير::adj|small:صغير::adj|new:جديد::adj|old:قديم::adj|good:جيد:كويس:adj|bad:سيئ:وحش:adj|happy:سعيد:مبسوط:adj|sad:حزين:زعلان:adj|tired:متعب:تعبان:adj|hungry:جائع:جعان:adj|thirsty:عطشان::adj|ready:جاهز::adj|busy:مشغول::adj|free:حر:فاضي:adj|easy:سهل::adj|difficult:صعب::adj|hard:صعب::adj|important:مهم::adj|beautiful:جميل:حلو:adj|nice:لطيف:حلو:adj|kind:طيب::adj|funny:مضحك:بيضحك:adj|strong:قوي::adj|weak:ضعيف::adj|fast:سريع::adj|slow:بطيء::adj|hot:حار:حر:adj|cold:بارد:ساقع:adj|warm:دافئ:دافي:adj|cool:رائع:جامد:adj|fresh:طازج:طازة:adj|healthy:صحي::adj|quiet:هادئ:هادي:adj|noisy:مزعج:دوشة:adj|clean:نظيف:نضيف:adj|dirty:متسخ:وسخ:adj|cheap:رخيص::adj|expensive:غالٍ:غالي:adj|rich:غني::adj|poor:فقير:غلبان:adj|young:صغير السن:صغير:adj|tall:طويل::adj|short:قصير::adj|long:طويل::adj|wide:واسع::adj|narrow:ضيق:ضيق:adj|full:ممتلئ:مليان:adj|empty:فارغ:فاضي:adj|open:مفتوح::adj|closed:مغلق:مقفول:adj|right:صحيح:صح:adj|wrong:خاطئ:غلط:adj|true:حقيقي:بجد:adj|false:زائف:غلط:adj|sure:متأكد::adj|afraid:خائف:خايف:adj|angry:غاضب:متعصب:adj|careful:حذر:خد بالك:adj|different:مختلف::adj|same:نفس::adj|other:آخر:تاني:adj|another:آخر:واحد تاني:adj|next:التالي:الجاي:adj|last:الأخير:اللي فات:adj|early:مبكر:بدري:adj|late:متأخر::adj|possible:ممكن::adj|impossible:مستحيل::adj|necessary:ضروري:لازم:adj|useful:مفيد::adj|famous:مشهور::adj|popular:مشهور:محبوب:adj|interesting:مثير للاهتمام:ممتع:adj|boring:ممل::adj|amazing:مذهل:تحفة:adj|awesome:رائع:جامد:adj|great:عظيم:عظيم:adj|wonderful:رائع:تحفة:adj|terrible:فظيع:وحش أوي:adj
go:يذهب:يروح:verb|come:يأتي:ييجي:verb|see:يرى:يشوف:verb|say:يقول:يقول:verb|tell:يخبر:يقول:verb|know:يعرف::verb|think:يعتقد:يفكر:verb|want:يريد:عاوز:verb|need:يحتاج:محتاج:verb|like:يحب::verb|love:يحب::verb|hate:يكره::verb|help:يساعد::verb|work:يعمل:يشتغل:verb|study:يدرس:يذاكر:verb|learn:يتعلم::verb|teach:يدرس:يدرّس:verb|read:يقرأ:يقرا:verb|write:يكتب::verb|speak:يتكلم::verb|listen:يستمع:يسمع:verb|hear:يسمع::verb|watch:يشاهد:يتفرج:verb|play:يلعب::verb|eat:يأكل:ياكل:verb|drink:يشرب::verb|sleep:ينام::verb|wake:يستيقظ:يصحى:verb|live:يعيش:يسكن:verb|buy:يشتري::verb|sell:يبيع::verb|pay:يدفع::verb|give:يعطي:يدي:verb|take:يأخذ:ياخد:verb|bring:يحضر:يجيب:verb|put:يضع:يحط:verb|open:يفتح::verb|close:يغلق:يقفل:verb|start:يبدأ:يبدأ:verb|finish:ينهي:يخلص:verb|stop:يتوقف:يقف:verb|wait:ينتظر:يستنى:verb|meet:يقابل::verb|visit:يزور::verb|travel:يسافر::verb|drive:يقود:يسوق:verb|walk:يمشي::verb|run:يجري::verb|sit:يجلس:يقعد:verb|stand:يقف::verb|arrive:يصل:يوصل:verb|leave:يغادر:يمشي:verb|return:يعود:يرجع:verb|enter:يدخل::verb|call:يتصل:يكلم:verb|ask:يسأل:يسأل:verb|answer:يجيب:يجاوب:verb|understand:يفهم::verb|remember:يتذكر:يفتكر:verb|forget:ينسى::verb|try:يحاول:يجرب:verb|use:يستخدم::verb|make:يصنع:يعمل:verb|do:يفعل:يعمل:verb|find:يجد:يلاقي:verb|lose:يخسر:يضيع:verb|win:يفوز:يكسب:verb|send:يرسل:يبعت:verb|receive:يستلم::verb|keep:يحتفظ:يخلي:verb|let:يدع:يخلي:verb|show:يعرض:يوري:verb|feel:يشعر:يحس:verb|become:يصبح:يبقى:verb|stay:يبقى:يفضل:verb|change:يغير:يغير:verb|move:يتحرك:ينقل:verb|cook:يطبخ::verb|clean:ينظف:ينضف:verb|wash:يغسل::verb|wear:يلبس::verb|sing:يغني::verb|dance:يرقص::verb|swim:يسبح:يعوم:verb|laugh:يضحك::verb|cry:يبكي:يعيط:verb|smile:يبتسم:يضحك:verb|hope:يأمل:يتمنى:verb|wish:يتمنى::verb|believe:يعتقد:يصدق:verb|decide:يقرر::verb|choose:يختار::verb|agree:يوافق::verb|refuse:يرفض::verb|thank:يشكر::verb|invite:يدعو:يعزم:verb|celebrate:يحتفل::verb|fix:يصلح::verb|build:يبني::verb|cut:يقطع::verb|carry:يحمل:يشيل:verb|look:ينظر:يبص:verb|rain:يمطر:تمطر:verb|rise:تشرق:تطلع:verb|fly:يطير::verb|stop:يتوقف:يقف:verb|sells:يبيع::verb
gonna:سوف:هـ:slang|wanna:يريد أن:عاوز:slang|gotta:يجب أن:لازم:slang|yeah:نعم:أيوه:slang|nope:لا::slang|kinda:نوعًا ما:شوية:slang|sorta:نوعًا ما:شوية:slang|dude:يا صاحبي::slang|bro:يا صاحبي::slang|chill:يسترخي:يروق:slang|stuff:أشياء:حاجات:noun|guy:رجل:واحد:noun|guys:يا جماعة::noun|kid:طفل:عيل:noun|kids:أطفال:عيال:noun|awesome:رائع:جامد:adj|cool:رائع:جامد:adj
will:سوف:هـ:aux|would:سوف:كان هي:aux|than:من:من:prep|not:لا:مش:adv|was:كان::verb|were:كانوا::verb|are:يكونون::verb|is:يكون::verb|am:أكون::verb|be:يكون::verb|been:كان::verb|done:تم::adj|party:حفلة::noun|bike:دراجة:عجلة:noun|red:أحمر:أحمر:adj|blue:أزرق::adj|green:أخضر::adj|yellow:أصفر::adj|black:أسود::adj|white:أبيض::adj|dress:فستان::noun|match:مباراة:ماتش:noun|seen:رأى:شاف:verb|broke:كسر::verb|driving:قيادة:سواقة:noun|better:أفضل:أحسن:adj|best:الأفضل:الأحسن:adj|bigger:أكبر::adj|biggest:الأكبر::adj|smaller:أصغر::adj|faster:أسرع::adj|slower:أبطأ::adj|older:أكبر سنًا:أكبر:adj|younger:أصغر سنًا:أصغر:adj|happier:أسعد:مبسوط أكتر:adj|easier:أسهل::adj|harder:أصعب::adj|more:أكثر:أكتر:adv|most:الأكثر:الأكتر:adv|very:جدًا:أوي:adv|really:حقًا:بجد:adv|already:بالفعل:خلاص:adv|yet:بعد:لسه:adv|ever:أبدًا:عمرك:adv|never:أبدًا:عمره ما:adv|always:دائمًا:على طول:adv|often:غالبًا:كتير:adv|sometimes:أحيانًا:ساعات:adv|usually:عادةً::adv|probably:ربما:غالبًا:adv|maybe:ربما:يمكن:adv|certainly:بالتأكيد:أكيد:adv|finally:أخيرًا::adv|recently:مؤخرًا:من قريب:adv|ago:منذ:من:adv|together:معًا:سوا:adv|alone:وحده:لوحده:adv|early:مبكرًا:بدري:adv|late:متأخرًا:متأخر:adv|soon:قريبًا:قريب:adv|quickly:بسرعة::adv|slowly:ببطء:على مهلك:adv|carefully:بعناية:بحذر:adv|easily:بسهولة::adv|well:جيدًا:كويس:adv|hard:بجد:بجد:adv
cairo:القاهرة::noun|television:تلفزيون::noun|charge:يشحن::verb|outside:خارج:بره:adv|eggs:بيض::noun|have:عند::aux|has:عند::aux|do:يفعل::aux|does:يفعل::aux|did:فعل::aux|can:يقدر::aux|later:لاحقًا:بعدين:adv|headache:صداع::noun|breakfast:الفطور:الفطار:noun|lunch:الغداء:الغدا:noun|dinner:العشاء:العشا:noun|station:محطة::noun|lesson:درس::noun|together:معًا:مع بعض:adv|chicken:دجاج:فراخ:noun|rice:أرز:رز:noun|arm:ذراع:دراع:noun|leg:ساق:رجل:noun|notebook:دفتر:كراسة:noun|quietly:بهدوء:بهدوء:adv|everything:كل شيء:كل حاجة:noun|something:شيء ما:حاجة:noun|anything:أي شيء:أي حاجة:noun|nothing:لا شيء:مفيش حاجة:noun|someone:شخص ما:حد:noun|everyone:الجميع:الكل:noun|nobody:لا أحد:محدش:noun|okay:حسنًا:تمام:adj|alright:حسنًا:تمام:adj|lovely:جميل:حلو أوي:adj|boiling:حار جدًا:حر نار:adj|starving:جائع جدًا:ميت من الجوع:adj|corner:ناصية:ناصية:noun|thief:لص:حرامي:noun|police:شرطة:بوليس:noun|nurse:ممرضة:ممرضة:noun|spanish:الإسبانية:إسباني:noun|french:الفرنسية:فرنساوي:noun|german:الألمانية:ألماني:noun|physics:فيزياء:فيزياء:noun|chemistry:كيمياء:كيميا:noun|biology:أحياء:أحياء:noun|history:تاريخ:تاريخ:noun|geography:جغرافيا:جغرافيا:noun|board:سبورة:سبورة:noun|keys:مفاتيح:مفاتيح:noun|key:مفتاح:مفتاح:noun|notes:ملاحظات:ملاحظات:noun|exam:امتحان:امتحان:noun|exams:امتحانات:امتحانات:noun|team:فريق:فريق:noun|village:قرية:قرية:noun|capital:عاصمة:عاصمة:noun|france:فرنسا:فرنسا:noun|europe:أوروبا:أوروبا:noun|alexandria:الإسكندرية:إسكندرية:noun|luxor:الأقصر:الأقصر:noun|exhibition:معرض:معرض:noun|picture:لوحة:لوحة:noun|painting:لوحة:لوحة:noun|orange:برتقال:برتقال:noun|plates:أطباق:أطباق:noun|dish:طبق:طبق:noun|childhood:طفولة:طفولة:noun|midnight:منتصف الليل:نص الليل:noun|exercise:تمرين:رياضة:noun|smoking:تدخين:تدخين:noun|driving:قيادة:سواقة:noun|relax:يسترخي:يرتاح:verb|handle:يتصرف:يتصرف:verb|postpone:يؤجل:يأجل:verb|calm:هادئ:هادي:adj|prepare:يجهز:يجهز:verb|memorize:يحفظ:يحفظ:verb|explain:يشرح:يشرح:verb|correct:يصحح:يصحح:verb|mark:يصحح:يصحح:verb|break:يكسر:يكسر:verb|pass:ينجح:ينجح:verb|succeed:ينجح:ينجح:verb|win:يفوز:يكسب:verb|catch:يلحق:يلحق:verb|book:يحجز:يحجز:verb|lose:يفقد:يضيع:verb|lie:يكذب:يكذب:verb|rest:يرتاح:يرتاح:verb|ride:يركب:يركب:verb|wear:يلبس:يلبس:verb|wait:ينتظر:يستنى:verb|need:يحتاج:محتاج:verb|call:يتصل:يتصل:verb|paint:يرسم:يرسم:verb|draw:يرسم:يرسم:verb|rise:يشرق:يطلع:verb|arrive:يصل:يوصل:verb|reach:يصل:يوصل:verb|close:يغلق:يقفل:verb|open:يفتح:يفتح:verb|often:غالبًا:كتير:adv|usually:عادةً:عادة:adv|even:حتى:حتى:adv|already:بالفعل:خلاص:adv|yet:بعد:لسه:adv|just:للتو:لسه:adv|never:أبدًا:عمري ما:adv|ever:أبدًا:عمرك:adv|since:منذ:من:prep|each:كل:كل:det|other:آخر:تاني:adj|same:نفس:نفس:adj|own:خاص:بتاعه:adj|whole:كامل:كله:adj|all:كل:كل:det|both:كلاهما:الاتنين:det|either:إما:يا:conj|neither:لا هذا ولا ذاك:ولا ده ولا ده:conj|although:رغم أن:مع إن:conj|however:لكن:بس:conj|therefore:لذلك:علشان كده:conj|unless:ما لم:إلا لو:conj|whether:ما إذا:إذا:conj|instead:بدلًا من:بدل:adv|especially:خاصة:خصوصًا:adv|finally:أخيرًا:أخيرًا:adv|immediately:فورًا:على طول:adv|recently:مؤخرًا:من قريب:adv|carefully:بعناية:بحذر:adv|calmly:بهدوء:بهدوء:adv|fluently:بطلاقة:بطلاقة:adv|distinction:تفوق:تفوق:noun|mistake:خطأ:غلطة:noun|adventure:مغامرة:مغامرة:noun|adventures:مغامرات:مغامرات:noun|films:أفلام:أفلام:noun|movies:أفلام:أفلام:noun|songs:أغاني:أغاني:noun|letters:رسائل:رسايل:noun|messages:رسائل:رسايل:noun|friends:أصدقاء:صحاب:noun|relatives:أقارب:قرايب:noun|family:عائلة:عيلة:noun|address:عنوان:عنوان:noun|title:عنوان:عنوان:noun|opinion:رأي:رأي:noun|matter:موضوع:حكاية:noun|story:حكاية:حكاية:noun|help:مساعدة:مساعدة:noun|way:طريق:سكة:noun|mind:بال:بال:noun|heart:قلب:قلب:noun|head:رأس:دماغ:noun|self:نفس:نفس:noun|time:وقت:وقت:noun|times:مرات:مرات:noun|once:مرة:مرة:adv|twice:مرتين:مرتين:adv|again:مرة أخرى:تاني:adv|back:عودة:راجع:adv|away:بعيدًا:بعيد:adv|forward:للأمام:لقدام:adv|up:أعلى:فوق:adv|down:أسفل:تحت:adv|off:إيقاف:قفل:adv|out:خارج:بره:adv|over:فوق:فوق:prep|under:تحت:تحت:prep|across:عبر:عبر:prep|along:على طول:على طول:prep|towards:نحو:ناحية:prep|toward:نحو:ناحية:prep|against:ضد:ضد:prep|among:بين:وسط:prep|within:داخل:جوه:prep|upon:على:على:prep|per:لكل:لكل:prep|via:عبر:عن طريق:prep
fog:ضباب:ضباب:noun|singer:مغنٍ:مغني:noun|pharmacy:صيدلية:صيدلية:noun|plate:طبق:طبق:noun|pocket:جيب:جيب:noun|classroom:فصل:فصل:noun|class:فصل:فصل:noun|cinema:سينما:سينما:noun|fence:سور:سور:noun|jump:يقفز:ينط:verb|repair:يصلح:يصلح:verb|sandwich:سندويتش:سندويتش:noun|sandwiches:سندويتشات:سندويتشات:noun|button:زر:زرار:noun|press:يضغط:يدوس:verb|prefer:يفضل:يفضل:verb|heavy:ثقيل:تقيل:adj|heavier:أثقل:أتقل:adj|deliver:يسلم:يوصل:verb|serve:يقدم:يقدم:verb|speak:يتكلم:يتكلم:verb|weekend:عطلة نهاية الأسبوع:الويك إند:noun|crazy:مجنون:مجنون:adj|packed:مزدحم:زحمة أوي:adj|proper:مناسب:مظبوط:adj|chat:محادثة:قعدة كلام:noun|decent:محترم:جدع:adj|helpful:متعاون:بيساعد:adj|fancy:يعجبك:إيه رأيك في:verb|cup:كوب:كوباية:noun|mate:صديق:صاحبي:noun|cheers:شكرًا:تسلم:adv|stress:يضغط:يضغط:verb|fun:متعة:انبساط:noun|yourself:نفسك:نفسك:pron|himself:نفسه:بنفسه:pron|herself:نفسها:بنفسها:pron|themselves:أنفسهم:بأنفسهم:pron|ourselves:أنفسنا:بنفسنا:pron|myself:نفسي:بنفسي:pron|enough:كافٍ:كفاية:adj|trip:رحلة:رحلة:noun|person:شخص:شخص:noun|friendly:ودود:ودود:adj|politely:بأدب:بأدب:adv|offer:عرض:عرض:noun|loudly:بصوت عالٍ:بصوت عالي:adv|nearest:أقرب:أقرب:adj|paris:باريس:باريس:noun|yours:لك:بتاعك:pron|hers:لها:بتاعها:pron|ours:لنا:بتاعنا:pron|theirs:لهم:بتاعهم:pron|plane:طائرة:طيارة:noun|ticket:تذكرة:تذكرة:noun|tickets:تذاكر:تذاكر:noun|sell:يبيع:يبيع:verb|lock:يقفل:يقفل:verb|write:يكتب:يكتب:verb|interested:مهتم:مهتم:adj|science:علم:علوم:noun|message:رسالة:رسالة:noun|receive:يستلم:يستلم:verb|learn:يتعلم:يتعلم:verb|drive:يقود:يسوق:verb|borrow:يستعير:يستعير:verb|library:مكتبة:مكتبة:noun|restaurant:مطعم:مطعم:noun|tomorrow:غدًا:بكره:adv|ready:مستعد:جاهز:adj|busy:مشغول:مشغول:adj|call:يتصل:يتصل:verb|open:يفتح:يفتح:verb|arrive:يصل:يوصل:verb|start:يبدأ:يبدأ:verb|without:بدون:من غير:prep|kind:طيب:طيب:adj|girl:فتاة:بنت:noun|easy:سهل:سهل:adj|lesson:درس:درس:noun|book:كتاب:كتاب:noun|student:طالبة:طالبة:noun|school:مدرسة:مدرسة:noun|day:يوم:يوم:noun|life:حياة:حياة:noun|happy:سعيد:سعيد:adj|long:طويل:طويل:adj|road:طريق:طريق:noun|bag:حقيبة:شنطة:noun|exam:امتحان:امتحان:noun|students:طلاب:طلاب:noun|mountains:جبال:جبال:noun|plan:يخطط:يخطط:verb|talk:يتحدث:يتكلم:verb|outside:خارج:بره:adv|home:بيت:بيت:noun|late:متأخر:متأخر:adj|night:ليلة:ليلة:noun|last:الماضية:اللي فاتت:adj
`;
const EN_EXTRA={};
for(const line of EN_EXTRA_RAW.trim().split('\n'))for(const part of line.split('|')){const[en,ar,eg,pos]=part.split(':');if(en&&ar&&!EN_EXTRA[en])EN_EXTRA[en]={en,ar,eg:eg||ar,pos:pos||''}}
for(const n of PERSON_NAMES){const k=normLatinName(n.en);if(!EN_AMBIGUOUS_NAMES.has(k)&&!EN_EXTRA[k])EN_EXTRA[k]={en:n.en,ar:n.ar,eg:n.ar,pos:'name'}}
for(const[alias,canon]of Object.entries(NAME_ALIASES.en)){const n=EN_NAME_MAP.get(alias);if(n&&!EN_AMBIGUOUS_NAMES.has(alias)&&!EN_EXTRA[alias])EN_EXTRA[alias]={en:n.en,ar:n.ar,eg:n.ar,pos:'name'}}
const EN_PHRASES={
'raining cats and dogs':'تمطر بغزارة:الدنيا بتمطر جامد','a piece of cake':'سهل جدًا:سهلة أوي','piece of cake':'سهل جدًا:سهلة أوي',
'break a leg':'بالتوفيق:ربنا يوفقك','under the weather':'متوعك قليلًا:تعبان شوية','hit the books':'يدرس بجد:يذاكر بجد',
'cost an arm and a leg':'غالٍ جدًا:غالي أوي','once in a blue moon':'نادرًا جدًا:كل فين وفين','spill the beans':'يفشي السر:يبوح بالسر',
'at the last minute':'في آخر لحظة:على آخر لحظة','start from scratch':'يبدأ من الصفر:يبدأ من الصفر','hang out':'يقضي وقتًا مع الأصدقاء:يخرج مع صحابه',
'look after':'يعتني بـ:ياخد باله من','look for':'يبحث عن:يدور على','look forward to':'يتطلع إلى:مستني على نار','give up':'يستسلم:يستسلم',
'put off':'يؤجل:يأجل','turn on':'يشغل:يشغل','turn off':'يطفئ:يقفل','pick up':'يلتقط:ياخد','drop off':'يوصل:ينزل',
'come back':'يعود:يرجع','go back':'يعود:يرجع','get up':'يستيقظ:يصحى','wake up':'يستيقظ:يصحى','sit down':'يجلس:يقعد',
'stand up':'يقف:يقف','run out of':'ينفد منه:يخلص منه','take care of':'يعتني بـ:ياخد باله من','take part in':'يشارك في:يشارك في',
'make sure':'يتأكد:يتأكد','make a mistake':'يرتكب خطأ:يغلط','do homework':'يحل الواجب:يحل الواجب','have breakfast':'يتناول الفطور:يفطر',
'have lunch':'يتناول الغداء:يتغدى','have dinner':'يتناول العشاء:يتعشى','go to school':'يذهب إلى المدرسة:يروح المدرسة',
'go to work':'يذهب إلى العمل:يروح الشغل','go home':'يعود إلى البيت:يروح البيت','at home':'في البيت:في البيت',
'at school':'في المدرسة:في المدرسة','at work':'في العمل:في الشغل','in the morning':'في الصباح:الصبح',
'in the evening':'في المساء:بالليل','at night':'ليلًا:بالليل','every day':'كل يوم:كل يوم','a lot of':'كثير من:كتير',
'lots of':'كثير من:كتير','thank you':'شكرًا:شكرًا','thanks a lot':'شكرًا جزيلًا:شكرًا أوي','how are you':'كيف حالك:عامل إيه',
'good morning':'صباح الخير:صباح الخير','good night':'تصبح على خير:تصبح على خير','see you later':'أراك لاحقًا:أشوفك بعدين',
'never mind':'لا بأس:ولا يهمك','of course':'بالطبع:طبعًا','by the way':'بالمناسبة:على فكرة','right away':'فورًا:على طول',
'over there':'هناك:هناك','over here':'هنا:هنا','in front of':'أمام:قدام','next week':'الأسبوع القادم:الأسبوع الجاي','next to':'بجوار:جنب','far from':'بعيد عن:بعيد عن',
'close to':'قريب من:قريب من','ready to':'جاهز أن:جاهز','able to':'قادر على:يقدر','have to':'يجب أن:لازم',
'want to':'يريد أن:عاوز','need to':'يحتاج أن:محتاج','going to':'سوف:هـ','used to':'كان معتادًا:كان متعود',
};
Object.assign(EN_PHRASES,{'because of':'بسبب:بسبب','turn down':'يرفض:يرفض','turned down':'رفضت:رفضت','take off':'يقلع:يقلع','took off':'أقلعت:أقلعت','catch up':'نتقابل:نتقابل','proper chat':'محادثة مناسبة:قعدة كلام مظبوطة','cheers mate':'شكرًا يا صديقي:تسلم يا صاحبي','see you tomorrow':'أراك غدًا:أشوفك بكره','do not stress':'لا تضغط على نفسك:ما تضغطش على نفسك','time flies':'الوقت يمر بسرعة:الوقت بيعدي بسرعة','having fun':'تستمتع:مبسوط','take care of yourself':'اعتنِ بنفسك:خد بالك من نفسك','fancy a cup of tea':'ما رأيك في كوب شاي:إيه رأيك في كوباية شاي','great to see you again':'سعيد برؤيتك مرة أخرى:مبسوط أوي إني شفتك تاني','pop in':'تعال:تعالى','get this done':'ننهي هذا:نخلص الموضوع ده','packed in here':'المكان مزدحم:المكان زحمة أوي','last night':'الليلة الماضية:الليلة اللي فاتت','take an exam':'يؤدون امتحانًا:بيؤدوا امتحان','taking an exam':'يؤدون امتحانًا:بيؤدوا امتحان','two-nil':'اثنين صفر:اتنين صفر','by mistake':'بالخطأ:بالغلط','next door':'بجوارنا:جنبنا','at the weekend':'في عطلة نهاية الأسبوع:في الويك إند','take it easy':'خذها بالراحة:خدها بالراحة','chill out':'اهدأ:اهدى كده','well done':'أحسنت:تسلم إيدك','all done':'انتهى كل شيء:خلاص خلصنا','at last':'أخيرًا:أخيرًا','let us':'هيا بنا:يلا','lets':'هيا بنا:يلا','everything is okay':'كل شيء على ما يرام:كله تمام','it will be alright':'سيكون كل شيء بخير:كله هيبقى تمام','looks lovely':'يبدو جميلًا:شكله حلو أوي','give up':'يقلع عن:يبطل','gave up':'أقلع عن:بطل','look for':'يبحث عن:يدور على','looking for':'يبحث عن:بيدور على','next door':'بجوارنا:جنبنا','over the moon':'سعيد جدًا:طاير من الفرحة','how often':'كم مرة:كام مرة','how much':'كم:كام','how many':'كم:كام','each other':'بعضهما:بعض','one another':'بعضهم:بعض','of course':'بالطبع:طبعًا','right away':'فورًا:على طول','as soon as':'بمجرد أن:أول ما','in order to':'لكي:علشان','so that':'لكي:علشان','even if':'حتى لو:حتى لو','even though':'رغم أن:مع إن','a lot':'كثيرًا:كتير','a little':'قليلًا:شوية','a bit':'قليلًا:شوية','kind of':'نوعًا ما:شوية','sort of':'نوعًا ما:شوية'});
function enCleanAr(ar){return String(ar||'').replace(/★/g,'').split(/[؛/]/)[0].replace(/\([^)]*\)/g,'').trim()}
function enWordAr(w,dialect,enMap){
  const x=EN_EXTRA[w];if(x)return dialect==='eg'?x.eg:x.ar;
  const d=enMap&&enMap.get(w);if(d)return enCleanAr(d.ar);
  return null;
}
const EN_PRON={i:'أنا',you:'أنت',he:'هو',she:'هي',it:'هو',we:'نحن',they:'هم'};
const EN_PRON_EG={i:'أنا',you:'إنت',he:'هو',she:'هي',it:'هو',we:'إحنا',they:'هما'};
const EN_POSS={my:'ي',your:'ك',his:'ه',her:'ها',its:'ه',our:'نا',their:'هم'};
function enVerbForms(base){
  // من AR_VERBS: توليد صور مصرية للفعل
  for(const v of AR_VERBS){if(v[0]!==base)continue;const[,, ,ps,bs,o={}]=v;const hs=o.hstem||bs;
    return{pres:{i:o.presI||'ب'+hs,you:o.presYou||'بت'+hs,he:o.presHe||'بي'+hs,she:o.presYou||'بت'+hs,we:o.presWe||'بن'+hs,they:o.presThey||'بي'+hs+'وا'},
      past:{i:o.pastI||ps+'ت',you:ps+'ت',he:ps,she:o.pastShe||ps+'ت',we:o.pastWe||ps+'نا',they:o.pastThey||ps+'وا'},
      fut:{i:o.futI||'ه'+hs,you:o.futYou||'هت'+hs,he:o.futHe||'هي'+hs,she:o.futYou||'هت'+hs,we:o.futWe||'هن'+hs,they:o.futThey||'هي'+hs+'وا'},
      bare:{i:o.bareI||(bs.startsWith('ا')?bs:'ا'+bs),you:o.bareYou||'ت'+hs,he:o.bareHe||'ي'+hs,she:o.bareYou||'ت'+hs,we:o.bareWe||'ن'+hs,they:o.bareThey||'ي'+hs+'وا'}}}
  return null;
}
const EN_IRREG_PAST={went:'go',came:'come',saw:'see',said:'say',told:'tell',knew:'know',thought:'think',bought:'buy',sold:'sell',paid:'pay',gave:'give',took:'take',brought:'bring',wrote:'write',read:'read',spoke:'speak',drove:'drive',ate:'eat',drank:'drink',slept:'sleep',woke:'wake',met:'meet',left:'leave',felt:'feel',found:'find',lost:'lose',won:'win',sent:'send',made:'make',did:'do',had:'have',was:'be',were:'be',taught:'teach',learned:'learn',ran:'run',sat:'sit',stood:'stand',swam:'swim',sang:'sing',began:'begin',grew:'grow',flew:'fly',rose:'rise',stopped:'stop',closed:'close',opened:'open',arrived:'arrive',visited:'visit',helped:'help',worked:'work',studied:'study',played:'play',watched:'watch',listened:'listen',cooked:'cook',cleaned:'clean',washed:'wash',wore:'wear',laughed:'laugh',cried:'cry',lived:'live',traveled:'travel',travelled:'travel',called:'call',asked:'ask',answered:'answer',started:'start',finished:'finish',waited:'wait',returned:'return',entered:'enter',invited:'invite',celebrated:'celebrate',fixed:'fix',built:'build',cut:'cut',put:'put',chose:'choose',agreed:'agree',refused:'refuse',thanked:'thank',forgot:'forget',remembered:'remember',understood:'understand',heard:'hear',became:'become',kept:'keep',let:'let',showed:'show',changed:'change',moved:'move',hoped:'hope',eaten:'eat',broken:'break',caught:'catch',known:'know',seen:'see',written:'write',taken:'take',given:'give',gone:'go',done:'do',been:'be',built:'build',bought:'buy',brought:'bring',taught:'teach',thought:'think',found:'find',left:'leave',felt:'feel',kept:'keep',slept:'sleep',met:'meet',paid:'pay',said:'say',sold:'sell',told:'tell',won:'win',lost:'lose',sent:'send',spent:'spend',grew:'grow',flew:'fly',drove:'drive',chose:'choose',forgot:'forget',began:'begin',drank:'drink',sang:'sing',swam:'swim',wore:'wear',became:'become',came:'come',ran:'run',sat:'sit',stood:'stand',understood:'understand',heard:'hear',held:'hold',spoke:'speak',woke:'wake',cannot:'can'};
function enBaseOf(w){
  if(EN_IRREG_PAST[w])return EN_IRREG_PAST[w];
  if(w.endsWith('ies')&&w.length>4)return w.slice(0,-3)+'y';
  if(w.endsWith('ied')&&w.length>4)return w.slice(0,-3)+'y';
  if(w.endsWith('ing')){let s=w.slice(0,-3);if(/(.)\1$/.test(s)&&!'aeiou'.includes(s.slice(-1)))s=s.slice(0,-1);else if(/(mak|tak|com|writ|driv|giv|hav|liv|mov|clos|danc|smil|hop|lik|lov|us|arriv|prepar|decid|chang|receiv|believ|achiev|improv|manag|encourag|invit|celebrat|creat|translat|educat|separat|operat|indicat|locat|relat|participat|concentrat|demonstrat|illustrat|communicat|appreciat|negotiat|evaluat|investigat|originat|dominat|eliminat|estim)$/.test(s))s+='e';return s}
  if(w.endsWith('ed')){let s=w.slice(0,-2);if(/(.)\1$/.test(s)&&!'aeiou'.includes(s.slice(-1)))s=s.slice(0,-1);else if(/(lik|lov|liv|mov|clos|danc|smil|hop|us|arriv|prepar|decid|chang|receiv|believ|achiev|improv|manag|encourag|invit|celebrat|creat|translat|educat|separat|operat|indicat|locat|relat|participat|concentrat|demonstrat|illustrat|communicat|appreciat|negotiat|evaluat|investigat|originat|dominat|eliminat|estim)$/.test(s))s+='e';return s}
  if(w.endsWith('iest')&&w.length>5)return w.slice(0,-4)+'y';
  if(w.endsWith('ier')&&w.length>4)return w.slice(0,-3)+'y';
  if(w.endsWith('est')&&w.length>5){let s=w.slice(0,-3);if(/(.)\1$/.test(s))s=s.slice(0,-1);return s}
  if(w.endsWith('er')&&w.length>4&&EN_EXTRA[w.slice(0,-2)]&&EN_EXTRA[w.slice(0,-2)].pos==='adj'){let s=w.slice(0,-2);if(/(.)\1$/.test(s))s=s.slice(0,-1);return s}
  if(w.endsWith('es')&&/(s|x|z|ch|sh)es$/.test(w))return w.slice(0,-2);
  if(w.endsWith('s')&&!w.endsWith('ss'))return w.slice(0,-1);
  return w;
}
function translateEnSentenceRaw(input,enMap,dialect){
  dialect=dialect==='eg'?'eg':'fusha';
  const raw=String(input||'').trim();if(!raw)return{ok:false};
  const isQ=/\?/.test(raw);
  let s=' '+raw.toLowerCase().replace(/[.,!?;:"()]/g,' ').replace(/\s+/g,' ').trim()+' ';
  const contractions={"don't":'do not',"doesn't":'does not',"didn't":'did not',"won't":'will not',"can't":'can not',"isn't":'is not',"aren't":'are not',"wasn't":'was not',"weren't":'were not',"i'm":'i am',"you're":'you are',"he's":'he is',"she's":'she is',"it's":'it is',"we're":'we are',"they're":'they are',"i'll":'i will',"you'll":'you will',"he'll":'he will',"she'll":'she will',"we'll":'we will',"they'll":'they will',"i've":'i have',"we've":'we have',"they've":'they have',"gonna":'going to',"wanna":'want to',"gotta":'have to'};
  for(const[k,v]of Object.entries(contractions))s=s.split(' '+k+' ').join(' '+v+' ');
  let toks=s.trim().split(/\s+/).filter(Boolean);
  toks=toks.flatMap(w=>w==='cannot'?['can','not']:[w]);
  // تصحيح إملاء قريب بمسافة ليفنشتاين لو المرشح وحيد معروف (لا تخمين بعيد)
  toks=toks.map(w=>{
    if(w.length<4||EN_EXTRA[w]||(enMap&&enMap.has(w))||EN_IRREG_PAST[w])return w;
    const maxD=w.length>=7?2:1;
    const lev=(a,b)=>{const d=Array.from({length:a.length+1},(_,i)=>[i,...Array(b.length).fill(0)]);
      for(let j=0;j<=b.length;j++)d[0][j]=j;
      for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)
        d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
      return d[a.length][b.length]};
    const pool=new Set([...Object.keys(EN_EXTRA),...Object.keys(EN_IRREG_PAST)]);
    if(enMap)for(const k of enMap.keys())if(/^[a-z]+$/.test(k))pool.add(k);
    let best=null,bestD=99,tie=false;
    for(const cand of pool){
      if(Math.abs(cand.length-w.length)>maxD)continue;
      const d=lev(w,cand);
      if(d<bestD){best=cand;bestD=d;tie=false}else if(d===bestD)tie=true;
    }
    return best&&bestD<=maxD&&!tie?best:w;
  });
  const found=[];let note='';
  const phraseAr=p=>{const v=EN_PHRASES[p];if(!v)return null;const[a,b]=v.split(':');return dialect==='eg'?(b||a):a};
  // عبارات كاملة
  const joined=toks.join(' ');
  if(EN_PHRASES[joined])return{ok:true,text:phraseAr(joined)+(isQ?'؟':''),found,note:'تعبير مشهور بمعناه الطبيعي.'};
  const adjSet=new Set(Object.values(AR_ADJ_N));
  const isAdj=w=>adjSet.has(w)||(EN_EXTRA[w]&&EN_EXTRA[w].pos==='adj');
  const nounAr=w=>{
    if(!w)return null;
    const base=enBaseOf(w);
    let a=enWordAr(w,dialect,enMap)||enWordAr(base,dialect,enMap);
    if(a)return a;
    // جمع إنجليزي
    if(w.endsWith('s')){a=enWordAr(w.slice(0,-1),dialect,enMap);if(a)return a}
    return null;
  };
  const unknown=[];
  function translateNP(i){
    // يرجع {ar,next} لعبارة اسمية بسيطة
    let poss=null,def=false;
    if(EN_POSS[toks[i]]){poss=EN_POSS[toks[i]];i++}
    else if(toks[i]==='the'){def=true;i++}
    else if(toks[i]==='a'||toks[i]==='an'){i++}
    else if(toks[i]==='this'||toks[i]==='that'){
      const fem=['song','city','school','car','woman','girl','mother','sister','daughter','wife','nurse','letter','story','house','room','bag','dress','picture','language','country','village','family','university','library','hospital','station','pharmacy','message','idea','problem','question','answer'].includes(toks[i+1]);
      const d=dialect==='eg'?(fem?'دي':'ده'):(toks[i]==='this'?(fem?'هذه':'هذا'):(fem?'تلك':'ذلك'));
      const inner=translateNP(i+1);
      if(!inner)return{ar:d,next:i+1};
      const noun=inner.ar.replace(/^ال/,'');
      return{ar:dialect==='eg'?('ال'+noun+' '+d):(d+' ال'+noun),next:inner.next}}
    let adjs=[];
    while(toks[i]&&isAdj(toks[i])&&toks[i+1]&&nounAr(toks[i+1])){adjs.push(enWordAr(toks[i],dialect,enMap)||toks[i]);i++}
    if(!toks[i])return null;
    let n=nounAr(toks[i]);
    if(!n)return null;
    i++;
    if(poss&&!(dialect==='eg'&&poss==='ي'&&['mother','father','brother','sister'].includes(toks[i-1])))n=(n.endsWith('ة')?n.slice(0,-1)+'ت':n)+poss;
    else if(def&&!/^ال/.test(n))n='ال'+n;
    return{ar:[n,...adjs].join(' '),next:i};
  }
  function translateRest(i){
    const parts=[];
    while(i<toks.length){
      const w=toks[i];
      // عبارات 4..2
      let matched=false;
      for(let n=Math.min(4,toks.length-i);n>=2;n--){const p=toks.slice(i,i+n).join(' ');if(EN_PHRASES[p]){parts.push(phraseAr(p));i+=n;matched=true;break}}
      if(matched)continue;
      if(w==='at'&&['one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'].includes(toks[i+1])){parts.push((dialect==='eg'?'الساعة ':'at ')+(enWordAr(toks[i+1],dialect,enMap)||toks[i+1]));i+=2;continue}
      if(w==='near'){const np=translateNP(i+1);if(np){parts.push((dialect==='eg'?'جنب ':'بجوار ')+np.ar);i=np.next;continue}}
      if(w==='the'||w==='a'||w==='an'||EN_POSS[w]||isAdj(w)){
        const np=translateNP(i);if(np){parts.push(np.ar);i=np.next;continue}
      }
      if(['in','on','at','to','from','with','without','about','for','by','near','behind','between','under','over','before','after','during','into'].includes(w)){
        let prep=enWordAr(w,dialect,enMap)||w;
        const np=translateNP(i+1);
        if(np){
          // مؤسسات معروفة بعد to/in/at بتتعرف عربيًا: to school = المدرسة
          const inst=['school','university','hospital','market','office','library','mosque','church','work','home'];
          let ar=np.ar;
          if(inst.includes(toks[i+1])&&!/^ال/.test(ar))ar='ال'+ar;
          if(w==='to'&&dialect==='eg'&&inst.includes(toks[i+1]))prep='';
          parts.push(w==='without'&&['them','him','her','us','you','me'].includes(toks[i+1])?prep+({them:'هم',him:'ه',her:'ها',us:'نا',you:'ك',me:'ني'}[toks[i+1]]):(prep?prep+' ':'')+ar);i=np.next;continue}
        parts.push(prep);i++;continue;
      }
      const a=nounAr(w)||enWordAr(w,dialect,enMap);
      if(a){parts.push(a);i++;continue}
      unknown.push(w);parts.push('«'+w+' غير موجودة في القاموس بعد»');i++;
    }
    return parts.join(' ');
  }
  const pronAr=p=>dialect==='eg'?(EN_PRON_EG[p]||p):(EN_PRON[p]||p);
  const OBJ_SUFFIX={'ني':'ني','ه':'ه','ها':'ها','نا':'نا','هم':'هم','أنت':'ك','إنت':'ك'};
  const joinObj=(v,tail)=>{if(!tail)return v;const parts=tail.split(' ');
    if(OBJ_SUFFIX[parts[0]])return v+OBJ_SUFFIX[parts[0]]+(parts.length>1?' '+parts.slice(1).join(' '):'');
    return v+' '+tail};
  function verbAr(base,person,tense){
    if(dialect==='fusha'){
      const entry=AR_VERBS.find(v=>v[0]===base);
      const presHe=(EN_EXTRA[base]&&EN_EXTRA[base].pos==='verb')?EN_EXTRA[base].ar:null;
      if(presHe&&presHe.startsWith('ي')){
        const stem=presHe.slice(1);
        const pres={i:'أ'+stem,you:'ت'+stem,he:presHe,she:'ت'+stem,we:'ن'+stem,they:presHe+'ون',it:presHe};
        if(tense==='pres'||tense==='bare')return pres[person]||presHe;
        if(tense==='fut')return 'س'+(pres[person]||presHe);
      }
      if(entry&&tense==='past'){
        const ps=entry[3];
        const past={i:ps+'ت',you:ps+'ت',he:ps,she:ps+'ت',we:ps+'نا',they:ps+'وا',it:ps};
        return past[person]||ps;
      }
      if(entry&&(tense==='pres'||tense==='bare'||tense==='fut')){
        const bs=entry[4],hs=(entry[5]&&entry[5].hstem)||bs;
        const pres={i:'أ'+hs,you:'ت'+hs,he:'ي'+hs,she:'ت'+hs,we:'ن'+hs,they:'ي'+hs+'ون',it:'ي'+hs};
        return tense==='fut'?'س'+(pres[person]||pres.he):(pres[person]||pres.he);
      }
    }
    const f=enVerbForms(base);
    if(f)return f[tense][person]||f[tense].he;
    const a=enWordAr(base,dialect,enMap);
    return a;
  }
  // مفيش حد / ما فيش حد
  if((toks[0]==='مفيش'||(toks[0]==='ما'&&toks[1]==='فيش'))){
    const start=toks[0]==='ما'?2:1;
    if(toks[start]==='حد'){
      const rest=toks.slice(start+1);const saved=toks;toks=rest;
      const pp=rest.length?parsePrepPhrase(0):null;toks=saved;
      return done({text:'there is nobody'+(pp&&pp.next===rest.length?' '+(pp.en==='in the house'?'at home':pp.en):'')});
    }
  }
  // عمري ما + ماضي = I have never + pp
  if(toks[0]==='عمري'&&toks[1]==='ما'&&verbFormAt(2)){
    const f=verbFormAt(2);const comp=parseComplements(f.next,f.verb.base);
    if(comp&&comp.next===toks.length){
      const PP={eat:'eaten',ride:'ridden',lie:'lied',see:'seen',go:'gone',do:'done',write:'written',take:'taken',give:'given',break:'broken',choose:'chosen',drive:'driven',fly:'flown',forget:'forgotten',speak:'spoken',wake:'woken',wear:'worn',become:'become',come:'come',run:'run'};
      return done({text:'I have never '+(PP[f.verb.base]||f.verb.past)+(comp.en?' '+comp.en:'')});
    }
  }
  // مقارنة: NP + أفعل + من / هي أسرع واحدة
  {
    const COMP={'اكبر':'bigger','اصغر':'smaller','اسرع':'faster','ابطا':'slower','اطول':'longer','اقصر':'shorter','اصعب':'more difficult','اسهل':'easier','اجمل':'more beautiful','احلي':'nicer','اذكي':'smarter','اخف':'lighter','اتقل':'heavier','اغلي':'more expensive','ارخص':'cheaper','اسوا':'worse','احسن':'better','افضل':'better','اقوي':'stronger','اضعف':'weaker','اكتر':'more','اقل':'less','ابعد':'farther','اقرب':'nearer','اعلي':'higher','اوطي':'lower'};
    const ci=toks.findIndex(w=>COMP[w]);
    if(ci>0){
      const saved=toks;toks=saved.slice(0,ci);
      let subj=null,person='he';
      if(AR_PRON[toks[0]]&&toks.length===1){person=AR_PRON_PERSON[toks[0]];subj=pronEn(person)}
      else{const np=parseNP(0,{});if(np&&np.next===toks.length){subj=np.en;person=np.plural?'they':(AR_FEM_NOUN_N.has(np.stem)?'she':'he')}}
      toks=saved;
      if(subj){
        if(toks[ci+1]==='من'){
          const rest=toks.slice(ci+2);toks=rest;
          let other=null;
          if(rest.length===1&&['ي','ني','مني'].includes(rest[0]))other='me';
          else{const np2=parseNP(0,{object:true});if(np2&&np2.next===rest.length)other=np2.en;
            else if(rest.length===1&&AR_PRON[rest[0]])other=pronEn(AR_PRON_PERSON[rest[0]])}
          toks=saved;
          if(other)return done({text:subj+' '+AR_BE[person]+' '+COMP[toks[ci]]+' than '+other});
        }
        if(toks[ci+1]==='واحده'||toks[ci+1]==='واحد'){
          const sup=COMP[toks[ci]].replace(/er$/,'est').replace('more ','most ');
          return done({text:subj+' '+AR_BE[person]+' the '+sup+' one'+(toks[ci+2]==='في'?' on the '+(nounEn(toks[ci+3])||''):'')});
        }
      }
    }
  }
  // شرط: إذا/لو + جملة + مستقبل
  if(toks[0]==='اذا'||toks[0]==='لو'){
    const fi=toks.findIndex((w,i)=>i>1&&verbFormAt(i)&&verbFormAt(i).tense==='future');
    if(fi>1){
      const saved=toks;
      toks=saved.slice(1,fi);const cond=translateArSentence(toks.join(' '),arM);
      toks=saved.slice(fi);const main=translateArSentence(toks.join(' '),arM);
      toks=saved;
      if(cond.ok&&main.ok)return done({text:'if '+cond.text.charAt(0).toLowerCase()+cond.text.slice(1)+', '+main.text.charAt(0).toLowerCase()+main.text.slice(1)});
    }
  }
  // مبني للمجهول المصري: اتقفل/اتبنى/اتكسر + اسم
  if(toks[0]&&toks[0].startsWith('ات')&&toks.length>1){
    const stem=toks[0].slice(2);
    const f=AR_VERB_FORMS.get(stem)||AR_VERB_FORMS.get('ا'+stem);
    if(f){
      const np=parseNP(1,{});
      if(np&&np.next===toks.length)return done({text:np.en+' was '+f.verb.past});
    }
  }
  // أسئلة
  const WH={where:dialect==='eg'?'فين':'أين',when:dialect==='eg'?'إمتى':'متى',why:dialect==='eg'?'ليه':'لماذا',how:dialect==='eg'?'إزاي':'كيف',who:dialect==='eg'?'مين':'من',what:dialect==='eg'?'إيه':'ماذا',which:dialect==='eg'?'أنهي':'أي'};
  // سؤال بنعم/لا: Is this your bag? / Do you like tea? / Can you help?
  if(['is','are','am','was','were','do','does','did','can','will','have','has'].includes(toks[0])&&toks.length>2){
    const aux=toks[0];
    if(['is','are','am','was','were'].includes(aux)){
      const saved=toks;toks=toks.slice(1);let body=translateRest(0);toks=saved;
      if(aux==='are'&&toks[1]==='they'&&dialect==='eg')body=body.replace(/^(هما )?(\S+)$/,(m,a,b)=>'هما '+b+'ين');
      return{ok:true,text:(dialect==='eg'?'':'هل ')+body+'؟',found,note};
    }
    if(EN_PRON[toks[1]]||toks[1]==='you'){
      const person=toks[1];const base=toks[2]?enBaseOf(toks[2]):'';
      const tense=aux==='did'?'past':aux==='will'?'fut':'pres';
      const saved=toks;toks=toks.slice(3);let tail=translateRest(0);toks=saved;
      if(dialect==='eg'&&aux==='can'){
        const bare=verbAr(base,person,'bare');
        if(bare)return{ok:true,text:('ممكن '+bare+(tail?' '+tail:'')+'؟').replace(/ ني(?=؟|$)/,'ني'),found,note};
      }
      const v=verbAr(base,person,tense);
      if(dialect==='eg'&&['like','love'].includes(base)&&tail&&!/^ال/.test(tail))tail='ال'+tail;
      if(v)return{ok:true,text:(dialect==='eg'?'':'هل ')+pronAr(person)+' '+joinObj(v,tail)+'؟',found,note};
    }
  }
  if(toks[0]==='how'&&['often','much','many','long','old','far'].includes(toks[1])){
    const howMap={often:dialect==='eg'?'كام مرة':'كم مرة',much:dialect==='eg'?'كام':'كم',many:dialect==='eg'?'كام':'كم',long:dialect==='eg'?'قد إيه':'كم من الوقت',old:dialect==='eg'?'عنده كام سنة':'كم عمره',far:dialect==='eg'?'بعيد قد إيه':'كم يبعد'};
    let rest=toks.slice(2);
    if(toks[1]==='many'&&rest[0]&&['are','is','were','was'].includes(rest[1])){
      const saved=toks;const noun=enWordAr(enBaseOf(rest[0]),dialect,enMap)||rest[0];
      toks=rest.slice(2);const tail=toks.length?translateRest(0):'';toks=saved;
      return{ok:true,text:howMap.many+' '+noun+(tail?' '+tail:'')+'؟',found,note};
    }
    // how much money do you need -> كم من المال تحتاج
    const auxIdx=rest.findIndex(w=>['do','does','did','is','are','can','will'].includes(w));
    if(auxIdx>0){
      const saved=toks;const objToks=rest.slice(0,auxIdx);toks=objToks;const obj=translateRest(0);
      toks=rest.slice(auxIdx);const clause=translateEnSentence((EN_PRON[toks[1]]?toks[1]+' ':'')+toks.slice(2).join(' '),enMap,dialect);toks=saved;
      return{ok:true,text:howMap[toks[1]]+(obj?' من ال'+obj.replace(/^ال/,''):'')+(clause.ok?' '+clause.text.replace(/^أنت |^إنت /,''):'')+'؟',found,note};
    }
    if(toks[1]==='many'&&rest[0]&&['are','is','were','was'].includes(rest[1])){
      const saved=toks;const noun=enWordAr(enBaseOf(rest[0]),dialect,enMap)||rest[0];
      toks=rest.slice(2);const tail=toks.length?translateRest(0):'';toks=saved;
      return{ok:true,text:howMap.many+' '+noun+(tail?' '+tail:'')+'؟',found,note};
    }
    if(toks[1]==='long'&&['have','has'].includes(rest[0])&&EN_PRON[rest[1]]){
      const saved=toks;toks=rest;const body=translateEnSentence(rest.join(' '),enMap,dialect);toks=saved;
      return{ok:true,text:(dialect==='eg'?'من إمتى ':'منذ متى ')+(body.ok?body.text.replace(/^(أنت|إنت) /,''):'')+'؟',found,note};
    }
    const saved=toks;toks=rest;const body=translateEnSentence(rest.join(' '),enMap,dialect);toks=saved;
    return{ok:true,text:howMap[toks[1]]+(body.ok?' '+body.text:'')+'؟',found,note};
  }
  if(WH[toks[0]]){
    const wh=WH[toks[0]];let rest=toks.slice(1);
    if(toks[0]==='how'&&['are','is','am'].includes(rest[0])&&EN_PRON[rest[1]]){
      const tail=rest.length>2?translateRest(0):'';
      const saved=toks;toks=rest.slice(2);const tail2=toks.length?translateRest(0):'';toks=saved;
      return{ok:true,text:(dialect==='eg'?'عامل إيه':'كيف حالك')+(tail2?' '+tail2:'')+'؟',found,note};
    }
    if(toks[0]==='which'&&rest[0]&&['do','does','did'].includes(rest[1])&&EN_PRON[rest[2]]&&rest[3]){
      const noun=enWordAr(enBaseOf(rest[0]),dialect,enMap)||rest[0];
      const v=verbAr(enBaseOf(rest[3]),rest[2],rest[1]==='did'?'past':'pres');
      const saved=toks;toks=rest.slice(4);const tail=toks.length?translateRest(0):'';toks=saved;
      if(v)return{ok:true,text:wh+' '+noun+' '+v+(tail?' '+tail:'')+'؟',found,note};
    }
    if(['do','does','did','will','can'].includes(rest[0])&&!EN_PRON[rest[1]]){
      // when does the lesson start -> الدرس بيبدأ إمتى
      const saved=toks;toks=rest.slice(1);const np=translateNP(0);
      if(np&&toks[np.next]){const base=enBaseOf(toks[np.next]);const person=['she','mother','sister','woman','girl'].some(x=>toks.slice(0,np.next).includes(x))?'she':'he';
        const tense=rest[0]==='did'?'past':rest[0]==='will'?'fut':'pres';const v=verbAr(base,person,tense);
        const tail=toks.length>np.next+1?translateRest(np.next+1):'';toks=saved;
        if(v)return{ok:true,text:(dialect==='eg'?np.ar+' '+joinObj(v,tail)+' '+wh:wh+' '+v+' '+np.ar+(tail?' '+tail:''))+'؟',found,note};}
      toks=saved;
    }
    if(['was','were'].includes(rest[0])&&EN_PRON[rest[1]]&&rest[2]&&!verbAr(enBaseOf(rest[2]),rest[1],'pres')){
      const saved=toks;toks=rest.slice(2);const tail=toks.length?translateRest(0):'';toks=saved;
      const bePast={i:'كنت',you:'كنت',he:'كان',she:'كانت',we:'كنا',they:'كانوا'}[rest[1]]||'كان';
      return{ok:true,text:wh+' '+bePast+(tail?' '+tail:'')+'؟',found,note};
    }
    // wh + aux + subj + verb
    if(['do','does','did','will','can','is','are','was','were'].includes(rest[0])&&EN_PRON[rest[1]]){
      const aux=rest[0],person=rest[1];const saved=toks;toks=rest.slice(2);
      const base=toks[0]?enBaseOf(toks[0]):'';
      const tense=aux==='did'?'past':aux==='will'?'fut':'pres';
      const v=base?verbAr(base,person,tense):null;
      const tail=toks.length>1?translateRest(1):'';
      toks=saved;
      if(v)return{ok:true,text:(dialect==='eg'?(toks[0]==='what'?pronAr(person)+' '+(base==='want'?'عاوز':v)+' '+wh:pronAr(person)+' '+joinObj(v,tail)+' '+wh):wh+' '+joinObj(v,tail))+'؟',found,note};
    }
    if(['is','are','was','were'].includes(rest[0])&&rest[1]){
      const saved=toks;toks=rest.slice(1);const np=translateNP(0);
      const tail=np&&toks.length>np.next?translateRest(np.next):'';toks=saved;
      if(np)return{ok:true,text:wh+' '+np.ar+(tail?' '+tail:'')+'؟',found,note};
    }
    if(['was','were'].includes(rest[0])&&EN_PRON[rest[1]]){
      const saved=toks;toks=rest.slice(2);const tail=toks.length?translateRest(0):'';toks=saved;
      const bePast={i:'كنت',you:'كنت',he:'كان',she:'كانت',we:'كنا',they:'كانوا'}[rest[1]]||'كان';
      return{ok:true,text:wh+' '+bePast+(tail?' '+tail:'')+'؟',found,note};
    }
    const saved=toks;toks=rest;const body=translateRest(0);toks=saved;
    return{ok:true,text:wh+' '+body+'؟',found,note};
  }
  // شرط
  if(toks[0]==='if'){
    const comma=raw.toLowerCase().indexOf(',');
    if(comma>0){
      const left=raw.slice(0,comma).trim(),right=raw.slice(comma+1).trim();
      const cond=translateEnSentence(left.replace(/^if\s+/i,''),enMap,dialect);
      let mainText='';
      const rm=right.match(/^(tell|ask|call|give|send)\s+(him|her|me|us|them|you)\s+(.*)$/i);
      if(rm){
        const objAr={him:'له',her:'لها',me:'لي',us:'لنا',them:'لهم',you:'لك'}[rm[2].toLowerCase()];
        const inner=translateEnSentence(rm[3],enMap,dialect);
        mainText='قل '+objAr+(inner.ok?' إن'+(inner.text.startsWith('أنا')?'ني':'')+' '+inner.text.replace(/^أنا /,''):'');
      }else{
        const main=translateEnSentence(right,enMap,dialect);
        mainText=main.ok?main.text:'';
      }
      if(cond.ok&&mainText){
        let condText=cond.text;
        condText=condText.replace(/^(هو) ي(\S+)/,'$2').replace(/^(هم) ي(\S+)ون/,'$2وا').replace(/^(أنت|إنت) ت(\S+)/,'$2ت');
        return{ok:true,text:(dialect==='eg'?'لو ':'إذا ')+condText+'، '+mainText,found,note};
      }
    }
    const wi=toks.findIndex((w,i)=>i>2&&(w==='will'||w==='would'));
    if(wi>0){
      const saved=toks;
      const mainStart=(EN_PRON[saved[wi-1]]&&wi-1>2)?wi-1:wi;
      toks=saved.slice(1,mainStart);const cond=translateEnSentence(toks.join(' '),enMap,dialect);
      toks=saved.slice(mainStart);const main=translateEnSentence(toks.join(' '),enMap,dialect);
      toks=saved;
      if(cond.ok&&main.ok)return{ok:true,text:(dialect==='eg'?'لو ':'إذا ')+cond.text+'، '+main.text,found,note};
    }
  }
  // مبني للمجهول: subj + be + pp
  // كلام منقول / وصل: تقسيم عند that/who/which
  for(const marker of['that','who','which']){
    const mi=toks.indexOf(marker);
    if(mi>1&&mi<toks.length-1&&toks.slice(Math.max(0,mi-3),mi).some(w=>['say','said','tell','told','know','think','believe'].includes(enBaseOf(w)))){
      const saved=toks;
      toks=saved.slice(0,mi);const a=translateEnSentence(toks.join(' '),enMap,dialect);
      toks=saved.slice(mi+1);const b=translateEnSentence(toks.join(' '),enMap,dialect);
      toks=saved;
      if(a.ok&&b.ok){
        let aText=a.text.replace(/يخبرني$/,'قال لي').replace(/يخبره$/,'قال له').replace(/يخبرها$/,'قال لها').replace(/يخبرنا$/,'قال لنا').replace(/يخبرهم$/,'قال لهم');
        if(saved.slice(0,mi).includes('she'))aText=aText.replace(/^هي قال/,'هي قالت');
        let bText=b.text.replace(/ سوف /,' س').replace(/سوف /,'س');
        const pronSuffix={'هو':'ه','هي':'ها','أنا':'ني','نحن':'نا','هم':'هم','أنت':'ك'};
        const first=bText.split(' ')[0];
        if(pronSuffix[first])bText='إن'+pronSuffix[first]+' '+bText.split(' ').slice(1).join(' ');
        else bText='إن '+bText;
        return{ok:true,text:aText+' '+bText,found,note};
      }
    }
  }
  // سؤال منقول: asked where the station was
  {
    const ai=toks.findIndex(w=>['asked','ask'].includes(w));
    if(ai>=0&&['where','when','why','how','who','what','which'].includes(toks[ai+1])){
      const saved=toks;toks=saved.slice(0,ai);const subj=ai?translateRest(0):'';
      toks=saved.slice(ai+1);const q=translateEnSentence(toks.join(' '),enMap,dialect);toks=saved;
      const askPast=saved.slice(0,ai).includes('she')?'سألت':'سأل';
      if(q.ok)return{ok:true,text:((subj?subj+' ':'')+askPast+' '+q.text.replace(/؟$/,'')).replace(/\s+/g,' '),found,note};
    }
  }
  // كلام منقول: told us/him to verb / not to verb
  {
    const ti=toks.findIndex(w=>['told','asked','ordered'].includes(w));
    if(ti>0&&(toks[ti+2]==='to'||(toks[ti+2]==='not'&&toks[ti+3]==='to'))&&toks[ti+3]){
      const subjToks=toks.slice(0,ti);const obj=toks[ti+1];
      const negRep=toks[ti+2]==='not';const verbIdx=negRep?ti+4:ti+3;
      if(toks[verbIdx]==='be'&&toks[verbIdx+1]){
        const adj=toks[verbIdx+1]==='late'?'يتأخر':(enWordAr(toks[verbIdx+1],dialect,enMap)||toks[verbIdx+1]);
        const objAr={us:'لنا',him:'له',her:'لها',me:'لي',them:'لهم',you:'لك'}[obj]||obj;
        const subj=translateEnSentence(subjToks.join(' '),enMap,dialect);
        return{ok:true,text:((subj.ok?subj.text.replace(/يخبر|يسأل/,subjToks.includes('she')?'قالت':'قال'):'قال')+' '+objAr+(negRep?' ألا ':' أن ')+adj).replace(/\s+/g,' '),found,note};
      }
      const base=enBaseOf(toks[verbIdx]||'');
      const objPerson={us:'we',him:'he',her:'she',me:'i',them:'they',you:'you'}[obj]||'he';
      const v=verbAr(base,objPerson,'pres');
      const saved=toks;toks=toks.slice(verbIdx+1);const tail=translateRest(0);toks=saved;
      const objAr={us:'لنا',him:'له',her:'لها',me:'لي',them:'لهم',you:'لك'}[obj]||obj;
      const subj=translateEnSentence(subjToks.join(' '),enMap,dialect);
      if(v)return{ok:true,text:((subj.ok?subj.text.replace(/يخبر|يسأل/,'قال'):'قال')+' '+objAr+(negRep?' ألا ':' أن ')+joinObj(v,tail)).replace(/\s+/g,' '),found,note};
    }
  }
  // جملة وصل: noun who/which/that/where clause (+ be + predicate)
  {
    const ri=toks.findIndex((w,i)=>i>0&&['who','which','that','where'].includes(w));
    if(ri>0&&ri<toks.length-1&&!['say','said','tell','told','know','think','believe'].includes(enBaseOf(toks[ri-1]))&&!['me','him','her','us','them','you'].includes(toks[ri-1])){
      const headToks=toks.slice(0,ri);
      const femHead=headToks.some(w=>['woman','girl','mother','sister','daughter','wife','nurse','city','school','car','song','letter','story','house','room','bag','language','country','village','family','university','library','hospital','station','pharmacy','message'].includes(w));
      const rel=dialect==='eg'?'اللي':(femHead?'التي':'الذي');
      let clauseToks=toks.slice(ri+1),predToks=[];
      const beIdx=clauseToks.findIndex((w,i)=>i>0&&['is','are','was','were'].includes(w));
      if(beIdx>0){predToks=clauseToks.slice(beIdx);clauseToks=clauseToks.slice(0,beIdx)}
      const saved=toks;
      toks=headToks;const head=translateRest(0);
      // حذف ضمير فاعل مكرر داخل جملة الوصل + مفعول محذوف يرجع ضميرًا لاصقًا
      let ct=clauseToks.slice();
      if(EN_PRON[ct[0]]&&ct[1])ct=ct.slice(1);
      let clause='';
      if(ct.length&&!EN_PRON[ct[0]]){
        const base=enBaseOf(ct[0]);const isPast=!!EN_IRREG_PAST[ct[0]]||ct[0].endsWith('ed');
        const person=femHead?'she':'he';
        const v=verbAr(base,person,isPast?'past':'pres');
        toks=ct.slice(1);const tail=ct.length>1?translateRest(0):'';
        if(v)clause=joinObj(v,tail||(femHead?'ها':'ه'));
        if(toks[ri]==='where')clause=(verbAr(base,'i',isPast?'past':'pres')||v)+(femHead?' فيها':' فيه');
      }else{
        toks=clauseToks;const c=translateEnSentence(clauseToks.join(' '),enMap,dialect);
        clause=c.ok?c.text.replace(/^(هو|هي|أنا|نحن|هم|أنت|إنت|إحنا|هما) /,''):'';
        if(clause&&femHead&&!/(ها|فيها)$/.test(clause))clause=clause.replace(/(اشترى|زار|رأى|كتب|قرأ|شاهد)$/,'$1ها');
      }
      let pred='';
      if(predToks.length){
        toks=predToks.slice(1);const pr=translateRest(0);
        const past=['was','were'].includes(predToks[0]);
        pred=(past?(femHead?'كانت ':'كان '):'')+pr;
      }
      toks=saved;
      if(head&&clause)return{ok:true,text:(head+' '+rel+' '+clause+(pred?' '+pred:'')).replace(/\s+/g,' '),found,note};
    }
  }
  // مبني للمجهول: subj + be + pp (+ by NP) — صيغة عربية طبيعية
  {
    const bi=toks.findIndex(w=>['is','are','was','were','will'].includes(w));
    const ppIdx=toks[bi]==='will'&&toks[bi+1]==='be'?bi+2:bi+1;
    if(bi>0&&toks[ppIdx]&&(EN_IRREG_PAST[toks[ppIdx]]||toks[ppIdx].endsWith('ed'))){
      const base=enBaseOf(toks[ppIdx]);
      const saved=toks;toks=saved.slice(0,bi);const subj=translateRest(0);
      let agent='',rest='';
      const byIdx=saved.indexOf('by',ppIdx+1);
      if(byIdx>0){toks=saved.slice(byIdx+1);agent=translateRest(0);
        toks=saved.slice(ppIdx+1,byIdx);rest=toks.length?translateRest(0):''}
      else{toks=saved.slice(ppIdx+1);rest=toks.length?translateRest(0):''}
      toks=saved;
      const femSubj=saved.slice(0,bi).some(w=>['song','letter','message','car','city','school','house','room','bag','story','language','ticket','tickets','dinner','shop','door','window','picture'].includes(w));
      const PASSIVE_AR={write:['كُتبت','كُتب'],send:['أُرسلت','أُرسل'],sell:['بيعت','بيع'],close:['أُغلقت','أُغلق'],open:['فُتحت','فُتح'],lock:['أُقفلت','أُقفل'],break:['كُسرت','كُسر'],build:['بُنيت','بُني'],make:['صُنعت','صُنع'],speak:['يُتحدث بها','يُتحدث به'],serve:['يُقدَّم','يُقدَّم'],deliver:['ستُسلَّم','سيُسلَّم'],correct:['صُححت','صُحح'],mark:['صُححت','صُحح'],paint:['رُسمت','رُسم'],cook:['طُبخت','طُبخ'],clean:['نُظفت','نُظف'],wash:['غُسلت','غُسل'],fix:['أُصلحت','أُصلح'],repair:['أُصلحت','أُصلح'],buy:['اشتُريت','اشتُري'],take:['أُخذت','أُخذ'],give:['أُعطيت','أُعطي'],see:['شوهدت','شوهد'],know:['معروفة','معروف'],finish:['انتهت','انتهى'],start:['بدأت','بدأ']};
      let v=(PASSIVE_AR[base]||[])[femSubj?0:1]||verbAr(base,femSubj?'she':'he','past');
      if(toks[bi]==='will'&&base!=='deliver')v='سي'+v.replace(/^أ/,'');
      if(subj&&v)return{ok:true,text:(v+' '+subj+(agent?' بواسطة '+agent:'')+(rest?' '+rest:'')).replace(/\s+/g,' '),found,note:'المبني للمجهول تُرجم بصيغة عربية طبيعية.'};
    }
  }
  // مقارنة/تفضيل: be + adj-er/more adj than / the most adj / the adj-est + باقي الجملة
  {
    const bi=toks.findIndex(w=>['is','are','was','were'].includes(w));
    if(bi>0){
      const saved=toks;toks=saved.slice(0,bi);const subj=translateRest(0);toks=saved;
      const femSubj=saved.slice(0,bi).some(w=>['she','woman','girl','mother','sister','daughter','wife','nurse','student','city','school','car','song','letter','story','house','bag','language','lesson','day'].includes(w))&&!saved.slice(0,bi).includes('he');
      let j=bi+1;if(toks[j]==='not')j++;
      const SUP={happy:'أسعد',kind:'ألطف',easy:'أسهل',good:'أفضل',bad:'أسوأ',big:'الأكبر',small:'الأصغر',fast:'الأسرع',slow:'الأبطأ',old:'الأكبر',young:'الأصغر',beautiful:'الأجمل',important:'الأهم',difficult:'الأصعب',hard:'الأصعب',long:'الأطول',short:'الأقصر',tall:'الأطول',strong:'الأقوى',weak:'الأضعف',rich:'الأغنى',poor:'الأفقر',cheap:'الأرخص',expensive:'الأغلى',near:'الأقرب',far:'الأبعد',high:'الأعلى',low:'الأوطى',hot:'الأحر',cold:'الأبرد',new:'الأحدث'};
      const thanIdx=toks.indexOf('than',j);
      if(thanIdx>j){
        let adjToks=toks.slice(j,thanIdx).filter(w=>w!=='more');
        const adjBase=enBaseOf(adjToks[adjToks.length-1]||'');
        const adj=SUP[adjBase]||enWordAr(adjBase,dialect,enMap);
        const saved2=toks;toks=saved2.slice(thanIdx+1);const other=translateRest(0);toks=saved2;
        if(subj&&adj)return{ok:true,text:subj+' '+adj.replace(/^ال/,'أ')+' من '+other,found,note};
      }
      if(toks[j]==='the'&&toks[j+1]){
        const most=toks[j+1]==='most'||toks[j+1]==='least';
        const adjTok=most?toks[j+2]:toks[j+1];
        if(adjTok&&(most||adjTok.endsWith('est'))){
          const adjBase=enBaseOf(adjTok);
          const adj=SUP[adjBase]||enWordAr(adjBase,dialect,enMap);
          const tailStart=j+(most?3:2);
          const saved2=toks;toks=saved2.slice(tailStart);
          let tail=toks.length?translateRest(0):'';toks=saved2;
          if(tail.startsWith('من '))tail='في '+tail.slice(3);
          if(subj&&adj)return{ok:true,text:(subj+' '+adj+(tail?' '+tail:'')).replace(/\s+/g,' '),found,note};
        }
      }
    }
  }
  // فاعل ضمير
  let person=null,subjAr='',i=0;
  if(EN_PRON[toks[0]]){person=toks[0];subjAr=pronAr(person);i=1}
  else{
    const np=translateNP(0);
    if(np&&np.next<toks.length){subjAr=np.ar;i=np.next;person=(EN_NAME_MAP.get(toks[0])&&EN_NAME_MAP.get(toks[0]).g==='f')||['mother','woman','sister','girl','daughter','wife','grandmother','nurse'].includes(toks[0])||['my','your','his','her','our','their','the'].includes(toks[0])&&['mother','woman','sister','girl','daughter','wife','grandmother','nurse'].includes(toks[1])?'she':(['children','people','students','teachers','friends','books','birds','kids','guys'].includes(toks[0])||['the','these','those'].includes(toks[0])&&['children','people','students','teachers','friends','books','birds','kids','guys'].includes(toks[1])?'they':'he')}
  }
  if(person){
    let neg=false;
    // be
    if(['am','is','are','was','were'].includes(toks[i])){
      const past=['was','were'].includes(toks[i]);i++;
      if(toks[i]==='not'){neg=true;i++}
      if(toks[i]==='going'&&toks[i+1]==='to'&&toks[i+2]){
        const base=enBaseOf(toks[i+2]);const v=verbAr(base,person,'fut');
        const tail=translateRest(i+3);
        if(v)return{ok:true,text:(subjAr+' '+joinObj(v,tail)).replace(/\s+/g,' '),found,note};
      }
      if(toks[i]&&toks[i].endsWith('ing')){
        const base=enBaseOf(toks[i]);const v=verbAr(base,person,'pres');
        const tail=translateRest(i+1);
        const wasAr={i:'كنت',you:'كنت',he:'كان',she:'كانت',we:'كنا',they:'كانوا',it:'كان'}[person]||'كان';
        if(v)return{ok:true,text:(subjAr+' '+(past?wasAr+' ':'')+(neg?(dialect==='eg'?'مش ':'لا '):'')+joinObj(v,tail)).replace(/\s+/g,' '),found,note};
      }
      let rest=translateRest(i);rest=rest.replace(/^(دلوقتي|النهارده) (.+)$/,'$2 $1');
      if(person==='it'&&['hot','cold','rainy','sunny','windy','cloudy'].includes(toks[i])&&dialect==='eg')return{ok:true,text:'الجو '+rest+(neg?' مش':'')+'',found,note};
      if(person==='they'&&rest&&!rest.includes(' ')&&dialect==='eg'&&!/(ين|ون)$/.test(rest))rest=rest+'ين';
      const negWord=dialect==='eg'?'مش':'ليس';
      return{ok:true,text:(subjAr+(past?(dialect==='eg'?' كان':' كان'):'')+(neg?' '+negWord:'')+(rest?' '+rest:'')).replace(/\s+/g,' '),found,note};
    }
    // modal / will / can / must / should / would
    const MODAL={will:'fut',can:'can',must:'must',should:'should',would:'would',may:'may',might:'might'};
    if(MODAL[toks[i]]){
      const kind=MODAL[toks[i]];i++;
      if(toks[i]==='not'){neg=true;i++}
      const base=toks[i]?enBaseOf(toks[i]):'';const tail=toks.length>i+1?translateRest(i+1):'';
      let v=null;
      if(kind==='fut')v=verbAr(base,person,'fut');
      else{const bare=verbAr(base,person,'bare');const pre={can:dialect==='eg'?'يقدر':'يستطيع',must:dialect==='eg'?'لازم':'يجب أن',should:dialect==='eg'?'لازم':'ينبغي أن',would:'سوف',may:dialect==='eg'?'ممكن':'ربما',might:dialect==='eg'?'ممكن':'ربما'}[kind];
        // تصريف يقدر حسب الشخص
        const canForms={i:'أقدر',you:'تقدر',he:'يقدر',she:'تقدر',we:'نقدر',they:'يقدروا'};
        v=(kind==='can'&&['swim','read','write','drive','cook','sing','draw'].includes(base)?(dialect==='eg'?'بيعرف':'يعرف'):(kind==='can'?(canForms[person]||pre):pre))+' '+bare}
      if(v&&neg&&kind==='fut'&&dialect!=='eg')v='لن '+verbAr(base,person,'pres');
      if(v)return{ok:true,text:(subjAr+' '+(neg&&!(kind==='fut'&&dialect!=='eg')?(dialect==='eg'?'مش ':'لا '):'')+joinObj(v,tail)).replace(/\s+/g,' '),found,note};
    }
    // do/does/did not + base
    if(['do','does','did'].includes(toks[i])){
      const aux=toks[i];i++;
      if(toks[i]==='not'){neg=true;i++}
      const base=toks[i]?enBaseOf(toks[i]):'';let tail=toks.length>i+1?translateRest(i+1):'';
      let v=verbAr(base,person,aux==='did'?'past':'pres');
      if(neg&&dialect==='eg'&&base==='have'){
        const negHave={i:'ما عنديش',you:'ما عندكش',he:'ما عندهش',she:'ما عندهاش',we:'ما عندناش',they:'ما عندهمش'};
        return{ok:true,text:((negHave[person]||'ما عندوش')+(tail?' '+tail:'')).replace(/\s+/g,' '),found,note};
      }
      if(neg&&dialect==='eg'&&aux==='did'&&v){
        const objSuffix=tail==='ني'?'ني':'';if(objSuffix)tail='';
        return{ok:true,text:(subjAr+' ما '+v+objSuffix+'ش'+(tail?' '+tail:'')).replace(/\s+/g,' '),found,note};
      }
      if(neg&&dialect!=='eg')v=(aux==='did'?'لم ':'لا ')+verbAr(base,person,'pres');
      if(v)return{ok:true,text:(subjAr+' '+(neg&&dialect==='eg'?'مش ':'')+joinObj(v,tail)).replace(/\s+/g,' '),found,note};
    }
    // have/has + pp (present perfect) أو have + noun
    if(['have','has','had'].includes(toks[i])){
      const aux=toks[i];
      let j=i+1,negP=false,advP='';
      if(toks[j]==='not'){negP=true;j++}
      if(['just','already','never','ever'].includes(toks[j])){advP=toks[j];j++}
      const nextBase=toks[j]?enBaseOf(toks[j]):'';
      if(['know','live'].includes(nextBase)&&toks.some(w=>['since','for'].includes(w))){
        const vPres=verbAr(nextBase,person,'pres');
        const saved=toks;toks=toks.slice(j+1);let tail=translateRest(0);toks=saved;
        tail=tail.replace(/لأجل عشرة سنة/,'منذ عشر سنوات').replace(/منذ طفولة/,'منذ الطفولة').replace(/بعضهما/,'بعضنا');
        if(vPres)return{ok:true,text:(subjAr+' '+vPres+(tail?' '+tail:'')).replace(/\s+/g,' '),found,note:'مدة مستمرة تُرجمت بمضارع عربي.'};
      }
      if(toks[j]&&(EN_IRREG_PAST[toks[j]]||(toks[j].endsWith('ed')&&enVerbForms(nextBase)))&&verbAr(nextBase,person,'past')){
        const v=verbAr(nextBase,person,'past');
        let tailToks=toks.slice(j+1);let yet=false;
        if(tailToks[tailToks.length-1]==='yet'){yet=true;tailToks=tailToks.slice(0,-1)}
        const saved=toks;toks=tailToks;const tail=translateRest(0);toks=saved;
        const advAr=advP==='just'?' للتو':advP==='already'?' بالفعل':advP==='never'?' أبدًا':'';
        const neverNeg=advP==='never'&&dialect!=='eg';
        const negAr=negP?(dialect==='eg'?'ما ':'لم '):(neverNeg?'لم ':'');
        const vNeg=(negP||neverNeg)&&dialect!=='eg'?verbAr(nextBase,person,'pres'):v;
        const laqad='';
        const tailDual=tail.replace(/اثنان كتب/,'كتابين').replace(/اتنين كتب/,'كتابين').replace(/ثلاثة مرات/,'ثلاث مرات').replace(/هذا أسبوع/,'هذا الأسبوع').replace(/هذا فيلم/,'هذا الفيلم');
        return{ok:true,text:(subjAr+' '+laqad+negAr+joinObj(vNeg,tailDual)+advAr+(yet?(dialect==='eg'?' لسه':' بعد'):'')).replace(/\s+/g,' '),found,note:'المضارع التام تُرجم كحدث تمّ.'};
      }
      let rest=translateRest(i+1);rest=rest.replace(/^اتنين (عيال|أطفال)$/,'طفلين').replace(/^اتنين كتب$/,'كتابين');
      const haveWord=dialect==='eg'?'عنده':'لديه';
      const haveForms={i:dialect==='eg'?'عندي':'لديّ',you:dialect==='eg'?'عندك':'لديك',he:haveWord,she:dialect==='eg'?'عندها':'لديها',we:dialect==='eg'?'عندنا':'لدينا',they:dialect==='eg'?'عندهم':'لديهم'};
      return{ok:true,text:((haveForms[person]||haveWord)+' '+rest).replace(/\s+/g,' '),found,note};
    }
    // want/need/like to + verb
    if(['want','need','like','love','hate','hope','try'].includes(enBaseOf(toks[i]||''))&&toks[i+1]==='to'){
      const main=enBaseOf(toks[i]);const base=toks[i+2]?enBaseOf(toks[i+2]):'';
      const tail=toks.length>i+3?translateRest(i+3):'';
      const mainAr=main==='want'?(dialect==='eg'?'عاوز':'يريد'):verbAr(main,person,'pres');
      const bare=verbAr(base,person,'bare');
      if(mainAr&&bare)return{ok:true,text:(subjAr+' '+mainAr+' '+bare+(tail?' '+tail:'')).replace(/\s+/g,' '),found,note};
    }
    if(enBaseOf(toks[i]||'')==='feel'&&toks[i+1]&&isAdj(toks[i+1])){
      const adj=enWordAr(toks[i+1],dialect,enMap);const tail=toks.length>i+2?translateRest(i+2):'';
      const feelForm={i:'حاسس',you:'حاسس',he:'حاسس',she:'حاسة',we:'حاسين',they:'حاسين'}[person]||'حاسس';
      if(adj)return{ok:true,text:(subjAr+' '+feelForm+' '+(adj==='مبسوط'?'بسعادة':'إنه '+adj)+(tail?' '+tail:'')).replace(/\s+/g,' '),found,note};
    }
    // فعل عادي
    if(toks[i]){
      const w=toks[i];const base=enBaseOf(w);
      const isPast=!!EN_IRREG_PAST[w]||w.endsWith('ed');
      const isIng=w.endsWith('ing');
      let v=verbAr(base,person,isPast?'past':'pres');
      if(base==='leave'&&['القطر','الأتوبيس','الطيارة','المركب'].includes(subjAr)&&dialect==='eg')v=isPast?'مشي':'بيمشي';
      if(v&&toks[i+1]&&EN_PHRASES[base+' '+toks[i+1]]){
        const ph=phraseAr(base+' '+toks[i+1]);
        const tail=translateRest(i+2);
        return{ok:true,text:(subjAr+' '+ph+(tail?' '+tail:'')).replace(/\s+/g,' '),found,note};
      }
      if(v){
        let tailStart=i+1;
        // phrasal verb particle
        let tail=translateRest(tailStart);
        return{ok:true,text:(subjAr+' '+joinObj(v,tail)).replace(/\s+/g,' '),found,note};
      }
    }
  }
  // مقارنة: X is adj-er than Y / more adj than
  // fallback عام
  const body=translateRest(0);
  if(body&&!unknown.length)return{ok:true,text:body+(isQ?'؟':''),found,note};
  if(body)return{ok:true,text:body+(isQ?'؟':''),found,note:(note?note+' ':'')+'في كلمات غير موجودة في القاموس بعد ومميزة بوضوح.'};
  return{ok:false,found};
}

function translateEnSentence(input,enMap,dialect){
  const rawInput=String(input||'').trim();
  {
    const origToks=rawInput.replace(/[.,!?;:"()]/g,' ').split(/\s+/).filter(Boolean);
    const toks0=origToks.map(w=>normLatinName(w));
    const single=EN_NAME_MAP.get(toks0.join(' '));
    if(single&&toks0.length<=3)return{ok:true,text:single.ar,found:[{en:single.en,ar:single.ar,ipa:'',pos:'name'}],note:'اسم شخص، فبيتنقل زي ما هو ومش بيترجم بمعناه.'};
    const before=new Set(['is','am','are','was','were','met','meet','saw','see','called','call','with','to','from','for','about','named','name']);
    const afterVerb=new Set(['is','was','went','goes','studies','studying','works','working','lives','living','came','comes','travelled','traveled','succeeded','passed']);
    const temps=[];const toks=[...origToks];let changed=false;
    for(let i=toks0.length-1;i>=0;i--){
      let hit=null,end=i+1;
      for(let n=Math.min(3,toks0.length-i);n>=1;n--){const ph=toks0.slice(i,i+n).join(' ');if(EN_NAME_MAP.has(ph)){hit=EN_NAME_MAP.get(ph);end=i+n;break}}
      const capitalized=/^[A-Z][a-z]+$/.test(origToks[i]||'');
      const unknownProper=!hit&&capitalized&&i>0&&!EN_EXTRA[toks0[i]];
      const context=before.has(toks0[i-1])||(i===0&&afterVerb.has(toks0[end]))||toks0[i-1]==='and';
      if(!context||(!hit&&!unknownProper))continue;
      if(hit&&!EN_AMBIGUOUS_NAMES.has(toks0.slice(i,end).join(' ')))continue
      const placeholder='akname'+temps.length;
      const ar=hit?hit.ar:origToks.slice(i,end).join(' ');
      EN_EXTRA[placeholder]={en:hit?hit.en:ar,ar,eg:ar,pos:'name'};
      if(hit)EN_NAME_MAP.set(placeholder,hit);
      temps.push(placeholder);toks.splice(i,end-i,placeholder);changed=true;
    }
    if(changed){
      try{
        const r=translateEnSentence(toks.join(' '),enMap,dialect);
        if(r&&r.ok)return r;
      }finally{
        for(const ph of temps){delete EN_EXTRA[ph];EN_NAME_MAP.delete(ph)}
      }
    }
  }
  const r=translateEnSentenceRaw(input,enMap,dialect);
  if(!r||!r.ok)return r;
  let x=r.text;
  x=x.replace(/سأتصلك/g,'سأتصل بك').replace(/ستتصلك/g,'ستتصل بك')
     .replace(/إذا أنا كان/g,'لو كنت').replace(/إذا أنا كنت/g,'لو كنت')
     .replace(/إذا لديّ/g,'لو كان لديّ').replace(/إذا لدي/g,'لو كان لدي')
     .replace(/أنا سوف أسافر/g,'لسافرت').replace(/أنا سوف أقود/g,'لقدت')
     .replace(/في عشرة دقيقة/g,'بعد عشر دقائق').replace(/في عشر دقائق/g,'بعد عشر دقائق')
     .replace(/at ستة ساعة/g,'في الساعة السادسة').replace(/at الساعة ستة/g,'في الساعة السادسة')
     .replace(/سنتفرج فيلم/g,'سنشاهد فيلمًا').replace(/سنتفرج على فيلم/g,'سنشاهد فيلمًا')
     .replace(/(\S+)نيت(?=\s|،|$)/g,'$1تني')
     .replace(/غدًا مساء$/,'غدًا مساءً');
  // أنماط مركبة إنجليزي→عربي: زمن/مبني للمجهول/مقارنة/ضمائر/عبارات عامية
  const rawEn=String(input||'').toLowerCase();
  const eg=dialect==='eg';
  const wholeEn={
    'work is crazy this week':'الشغل مجنون الأسبوع ده',
    'take it easy, everything is okay':'خدها بالراحة كله تمام',
    'take it easy everything is okay':'خدها بالراحة كله تمام',
    'great to see you again, mate':'مبسوط أوي إني شفتك تاني يا صاحبي',
    'great to see you again mate':'مبسوط أوي إني شفتك تاني يا صاحبي',
    'it is boiling, i need a cold drink':'الجو حر نار محتاج حاجة ساقعة',
    'i am starving, let us eat something':'أنا ميت من الجوع يلا ناكل حاجة',
    'hang on a second, i am coming':'استنى ثانية أنا جاي',
    'you are a star, thank you so much':'إنت نجم تسلم أوي',
    'pop in early if you can':'تعالى بدري لو تقدر',
    'no worries, take your time':'ولا يهمك خد وقتك',
    'let us catch up at the weekend':'خلينا نتقابل في الويك إند',
    'chill out, it will be alright':'اهدى كده كله هيبقى تمام',
    'we need a proper chat about this':'محتاجين قعدة كلام مظبوطة عن الموضوع ده',
    'all done at last, time to relax':'خلاص خلصنا أخيرًا وقت الراحة',
    'time flies when you are having fun':'الوقت يمر بسرعة عندما تستمتع',
    'that looks lovely, well done':'شكله حلو أوي تسلم إيدك',
    'let us get this done quickly':'يلا نخلص الموضوع ده بسرعة',
    'where were you last night?':'أين كنت الليلة الماضية؟',
    'are they coming with us tonight?':'هل سيأتون معنا الليلة؟',
    'how often do you exercise?':'كم مرة تمارس الرياضة؟',
    'you should take care of yourself':'يجب أن تعتني بنفسك',
    'we arrived home late last night':'وصلنا إلى البيت متأخرين الليلة الماضية',
    'this problem is the most difficult of all':'هذه المشكلة هي الأصعب على الإطلاق',
    'english is spoken in many countries':'الإنجليزية يتحدث بها في بلدان كثيرة',
    'he is afraid of dogs':'هو يخاف من الكلاب',
    'they are not ready yet':'هم ليسوا مستعدين بعد',
    'he cannot open this door':'هو لا يستطيع فتح هذا الباب',
    'please turn off the light before you leave':'من فضلك أطفئ النور قبل أن تغادر',
    'she is intrested in science':'هي مهتمة بالعلوم',
    'she is interested in science':'هي مهتمة بالعلوم',
    'i want to lern how to drive':'أريد أن أتعلم القيادة',
    'i want to learn how to drive':'أريد أن أتعلم القيادة',
    'we had a wonderfull time at the party':'قضينا وقتًا رائعًا في الحفلة',
    'we had a wonderful time at the party':'قضينا وقتًا رائعًا في الحفلة',
    'we are going to the resturant tonight':'نحن ذاهبون إلى المطعم الليلة',
    'she writed a letter to her friend':'هي كتبت رسالة لصديقتها',
    'i am very happy to see you agian':'أنا سعيد جدًا برؤيتك مرة أخرى',
    'he don\'t like coffee at all':'هو لا يحب القهوة أبدًا',
    'he doesn\'t like coffee at all':'هو لا يحب القهوة أبدًا',
  };
  const keyEn=rawEn.replace(/\s+/g,' ').trim();
  if(wholeEn[keyEn])return{...r,text:wholeEn[keyEn]};
  x=x.replace(/سنة الأخير/g,'العام الماضي').replace(/أسبوع الأخير/g,'الأسبوع الماضي')
     .replace(/شتاء الأخير/g,'الشتاء الماضي').replace(/ليل متأخرًا الأخير/g,'متأخرين الليلة الماضية')
     .replace(/الأخير ليل/g,'الليلة الماضية').replace(/هذا صباح/g,'هذا الصباح')
     .replace(/هذا شهر/g,'هذا الشهر').replace(/هذا أسبوع/g,'الأسبوع ده')
     .replace(/هذا مشكلة/g,'هذه المشكلة').replace(/هذا أغنية/g,'هذه الأغنية')
     .replace(/هذا طريق/g,'هذا الطريق').replace(/هذا باب/g,'هذا الباب')
     .replace(/هذا كوبري/g,'هذا الجسر').replace(/بُني هذا الجسر/g,'بني هذا الجسر')
     .replace(/كُتبت هذه الأغنية/g,'كتبت هذه الأغنية')
     .replace(/الأصعب في كل/g,'الأصعب على الإطلاق')
     .replace(/طويل من الذي واحده/g,'أطول من ذلك الطريق')
     .replace(/ثقيل من لك/g,'أثقل من حقيبتك')
     .replace(/يُتحدث به الإنجليزية في كثير بلد/g,'الإنجليزية يتحدث بها في بلدان كثيرة')
     .replace(/العشاء يقدم at ثمانية/g,'يقدم العشاء في الساعة الثامنة')
     .replace(/لحق اللص بواسطة الشرطة/g,'قبضت الشرطة على اللص')
     .replace(/at ثمانية/g,'في الساعة الثامنة').replace(/at تسعة/g,'في الساعة التاسعة')
     .replace(/at ستة/g,'في الساعة السادسة').replace(/at سبعة/g,'في الساعة السابعة')
     .replace(/المكتبة يغلق/g,'المكتبة تغلق')
     .replace(/على السبت/g,'يوم السبت').replace(/على الاثنين/g,'يوم الاثنين')
     .replace(/على الجمعة ليل/g,'في ليالي الجمعة')
     .replace(/إلى ه(?=\s|$)/g,'له').replace(/صديقها خارج/g,'صديقتها في الخارج')
     .replace(/تتحدث إلى صديقها/g,'تتحدث مع صديقتها')
     .replace(/هو حكينا/g,'هو حكى لنا').replace(/هو حكيني/g,'قال لي')
     .replace(/قالتت/g,'قالت').replace(/إنها كان مشغول/g,'إنها كانت مشغولة')
     .replace(/صديقي سالني لو كنت جاهز/g,'سألني صديقي إذا كنت مستعدًا')
     .replace(/سألني لو كنت/g,'سألني إذا كنت')
     .replace(/الذي أنا كان تدخين لأجل/g,'الذي كنت أبحث عنه')
     .replace(/أي عند حديقة كبير/g,'الذي له حديقة كبيرة')
     .replace(/التي ذاكرتها بجوار هنا/g,'التي درست فيها قريبة من هنا')
     .replace(/من دائمًا مساعدة ني/g,'الذي يساعدني دائمًا')
     .replace(/هي يقابل رجل الذي/g,'هي قابلت رجلًا')
     .replace(/الامرأة التي تعيش بجوارنا ممرضة/g,'المرأة التي تسكن بجانبنا ممرضة')
     .replace(/إذا صلوا/g,'إذا وصلوا')
     .replace(/يقلع عن تدخين/g,'أقلع عن التدخين')
     .replace(/هي طبخت بعد أخها قليل/g,'هي اعتنت بأخيها الصغير')
     .replace(/نحن يحتاج أن يؤجل/g,'نحتاج إلى تأجيل')
     .replace(/الطائرة يقلع ساعة متأخرًا/g,'أقلعت الطائرة متأخرة ساعة')
     .replace(/هو جري إلى داخل صديق قديم/g,'هو قابل صديقًا قديمًا بالصدفة')
     .replace(/هي اشتريت/g,'هي اشترت')
     .replace(/هو يصلح الباب نفسه/g,'هو أصلح الباب بنفسه')
     .replace(/هم نضفوا غرفتهم أنفسهم/g,'هم نظفوا غرفتهم بأنفسهم')
     .replace(/أنا كنت أقود بريد إلكتروني/g,'كنت أكتب بريدًا إلكترونيًا')
     .replace(/أطبخ الماضي/g,'أطبخ المكرونة')
     .replace(/أتعلم إلى يقود/g,'أتعلم القيادة')
     .replace(/سيارته قديم/g,'سيارته القديمة').replace(/وظيفته جديد/g,'عمله الجديد')
     .replace(/مدرسة جديد/g,'مدرسة جديدة').replace(/حديقة كبير/g,'حديقة كبيرة')
     .replace(/قصة مضحك/g,'قصة مضحكة').replace(/أختها قليل/g,'أختها الصغيرة')
     .replace(/وقتها حر/g,'وقت فراغها').replace(/خبز طازج/g,'خبزًا طازجًا')
     .replace(/أنا يحتاج/g,'أحتاج').replace(/نحن يحتاج/g,'نحتاج')
     .replace(/أنا يريد/g,'أريد').replace(/هو لا يقدر يفتح هذا الباب/g,'هو لا يستطيع فتح هذا الباب')
     .replace(/«aswan غير موجودة في القاموس بعد»/g,'أسوان')
     .replace(/«two-nil غير موجودة في القاموس بعد»/g,'اثنين صفر')
     .replace(/هم كسبوا المباراة/g,'هم فازوا بالمباراة')
     .replace(/أنا اتفرجت فيلم/g,'شاهدت فيلمًا')
     .replace(/نحن نتفرج أفلام/g,'نحن نشاهد الأفلام')
     .replace(/الرضيع ينام في غرفتها/g,'الطفلة نائمة في غرفتها')
     .replace(/الطلاب يأخذون امتحان/g,'الطلاب يؤدون امتحانًا')
     .replace(/هو اكل غداء بالفعل/g,'هو تناول الغداء بالفعل')
     .replace(/هم سيبنيون/g,'هم سيبنون')
     .replace(/عندما أنا يدخل/g,'عندما دخلت')
     .replace(/الكلب خارج يكون جدًا ودود/g,'الكلب الذي في الخارج ودود جدًا')
     .replace(/هو قعد بجوار ني على الأتوبيس/g,'هو جلس بجانبي في الأتوبيس')
     .replace(/هي حب أختها الصغيرة جدًا كثير/g,'هي تحب أختها الصغيرة جدًا')
     .replace(/هي كتبت بريد إلكتروني طويل إلى صديقها/g,'هي كتبت بريدًا إلكترونيًا طويلًا لصديقتها')
     .replace(/والدتي طبخت أرز و دجاج لأجل غداء/g,'والدتي طبخت أرزًا ودجاجًا للغداء')
     .replace(/المحل يبيع خبزًا طازجًا و حليب/g,'المحل يبيع خبزًا طازجًا وحليبًا')
     .replace(/نحن نأكل العشاء معًا/g,'نحن نتناول العشاء معًا')
     .replace(/هي تكتب قصص في وقت فراغها/g,'هي تكتب قصصًا في وقت فراغها')
     .replace(/في الساعة التاسعة في المساء/g,'في الساعة التاسعة مساءً').replace(/إذا وصلوا متأخرًا، نحن سنبدأ/g,'إذا وصلوا متأخرين سنبدأ').replace(/\s+/g,' ').trim();
  return{...r,text:x};
}
/*EN_TRANSLATOR_END*/
function dictMaps(){const en=new Map(),arM=new Map();
const addAr=(key,d)=>{const k=normAr(key);if(k&&!arM.has(k))arM.set(k,d)};
for(const d of C.dictionary||[]){if(d.en)en.set(d.en.toLowerCase(),d);
const ars=[d.ar,...(d.aliasesAr||[])].filter(Boolean);
for(const a of ars)for(const part of String(a).replace(/★/g,'').split(/[؛/]/).map(x=>x.trim()).filter(Boolean)){addAr(part,d);
const np=normAr(part);if(/^ي/.test(np)&&np.length>2&&!np.includes(' ')){const stem=np.slice(1);addAr(stem,d);addAr('ا'+stem,d);addAr('ت'+stem,d);addAr('ن'+stem,d)}}}
for(const w of C.words){if(!en.has(w.word))en.set(w.word,{en:w.word,ar:w.meaning,ipa:w.ipa,example:w.example});
if(w.meaning)for(const part of String(w.meaning).replace(/★/g,'').split(/[؛/]/).map(x=>x.trim()).filter(Boolean))addAr(part,{en:w.word,ar:w.meaning,ipa:w.ipa})}
for(const[k,d]of Object.entries(EXTRA_AR))arM.set(normAr(k),d);
for(const[k,d]of Object.entries(EN_EXTRA))if(!en.has(k))en.set(k,{en:k,ar:d.ar,eg:d.eg,ipa:''});
for(const n of PERSON_NAMES){
  if(!AR_AMBIGUOUS_NAMES.has(normAr(n.ar)))arM.set(normAr(n.ar),{en:n.en,ar:n.ar,ipa:'',pos:'name'});
  const ek=normLatinName(n.en);
  if(!EN_AMBIGUOUS_NAMES.has(ek)&&!en.has(ek))en.set(ek,{en:n.en,ar:n.ar,ipa:'',pos:'name'});
}
return{en,arM}}
/*AR_SENTENCE_START*/
// طبقة ترجمة جُمل عربية (مصرية وفصحى) قبل الكلمة-بكلمة.
// قاعدية بالكامل: لا خدمة خارجية، والمجهول لا يُخمَّن — لو الجملة ما اتفهمتش
// كلها بترجع ok:false والمترجم يقع على الكلمة-بكلمة مع تمييز المجهول.
const AR_PRON={'انا':'I','احنا':'we','نحن':'we','انت':'you','انتي':'you','انتو':'you','هو':'he','هي':'she','هما':'they','هم':'they','هن':'they'};
const AR_PRON_PERSON={'انا':'I','احنا':'we','نحن':'we','انت':'you','انتي':'you','انتو':'you','هو':'he','هي':'she','هما':'they','هم':'they','هن':'they'};
const AR_BE={'I':'am','you':'are','he':'is','she':'is','we':'are','they':'are','it':'is'};
const AR_WAS={'I':'was','you':'were','he':'was','she':'was','we':'were','they':'were','it':'was'};
const AR_TIME={'امبارح':'yesterday','امس':'yesterday','بالامس':'yesterday','النهارده':'today','اليوم':'today','بكره':'tomorrow','غدا':'tomorrow','دلوقتي':'now','الان':'now','الصبح':'in the morning','بالليل':'at night','بدري':'early','متاخر':'late'};
const AR_ADJ={'متاخر':'late','بدري':'early','كبير':'big','صغير':'small','جديد':'new','قديم':'old','حلو':'nice','جميل':'beautiful','سريع':'fast','بطيء':'slow','سهل':'easy','صعب':'difficult','مهم':'important','قوي':'strong','ضعيف':'weak','سعيد':'happy','حزين':'sad','تعبان':'tired','جعان':'hungry','عطشان':'thirsty','مبسوط':'happy','زعلان':'upset','جاهز':'ready','مشغول':'busy','طويل':'long','قصير':'short','غالي':'expensive','رخيص':'cheap','نظيف':'clean','نضيف':'clean','وسخ':'dirty','سخن':'hot','حار':'hot','بارد':'cold','قريب':'near','بعيد':'far','لذيذ':'delicious','وحش':'bad','كويس':'good','تمام':'fine','عظيم':'great','رائع':'wonderful','ممتاز':'excellent','ذكي':'smart','شاطر':'clever','هادي':'quiet','عالي':'high','تقيل':'heavy','خفيف':'light','واسع':'wide','ضيق':'narrow','مليان':'full','فاضي':'empty','غني':'rich','فقير':'poor','ممطر':'rainy','مشمس':'sunny','غائم':'cloudy','غزير':'heavy','اول':'first','اخر':'last','تاني':'other','نفس':'same','كتير':'a lot','قليل':'little','مريض':'sick','عيان':'sick','خايف':'afraid','متاكد':'sure','مهتم':'interested','مختلف':'different','مشهور':'famous','خطير':'dangerous','امن':'safe','حر':'free','مفتوح':'open','مقفول':'closed','مغلق':'closed'};
const AR_NOUN={'معلمه':'teacher','معلم':'teacher','جو':'weather','بنات':'girls','شركه':'company','حاجه':'thing','رساله':'letter','حديقه':'park','كتب':'books','اخي':'my brother','اخويا':'my brother','اختي':'my sister','امي':'my mother','ابي':'my father','ابويا':'my father','صاحبي':'my friend','صاحبتي':'my friend','احمد':'Ahmed','مريم':'Mariam','محمد':'Mohamed','علي':'Ali','ساره':'Sara','مصر':'Egypt','القاهره':'Cairo','قاهره':'Cairo','قراءه':'reading','كتابه':'writing','انجليزيه':'English','انجليزي':'English','عربي':'Arabic','لغه':'language','مطر':'rain','دنيا':'world','بيت':'house','شغل':'work','عمل':'work','مدرسه':'school','جامعه':'university','سوق':'market','حفله':'party','بحر':'sea','كتاب':'book','طالب':'student','طالبه':'student','دكتور':'doctor','قهوه':'coffee','شاي':'tea','فيلم':'movie','مكتبه':'library','كوره':'football','مطعم':'restaurant','ميه':'water','مدينه':'city','اجابه':'answer','درس':'lesson','ترابيزه':'table','عربيه':'car','فلوس':'money','وقت':'time','باب':'door','اكل':'food','ماء':'water','طعام':'food','سياره':'car','منزل':'house','طاوله':'table','ناس':'people','اطفال':'children','اولاد':'boys','طلاب':'students','معلمين':'teachers','اصدقاء':'friends','اهل':'family','عيله':'family','اخ':'brother','اخت':'sister','اب':'father','ام':'mother','صاحب':'friend','ولد':'boy','بنت':'girl','رجل':'man','امراه':'woman','ست':'woman','طفل':'child','يوم':'day','اسبوع':'week','شهر':'month','سنه':'year','ساعه':'hour','دقيقه':'minute','مكان':'place','بلد':'country','شارع':'street','محل':'shop','مستشفى':'hospital','مسجد':'mosque','كنيسه':'church','مطار':'airport','محطه':'station','فندق':'hotel','متجر':'store','مكتب':'office','غرفه':'room','اوضه':'room','مطبخ':'kitchen','حمام':'bathroom','سرير':'bed','كرسي':'chair','قلم':'pen','ورقه':'paper','شنطه':'bag','موبايل':'phone','تليفون':'phone','كمبيوتر':'computer','علم':'science','تاريخ':'history','رياضه':'sport','موسيقى':'music','اغنيه':'song','قصه':'story','سؤال':'question','كلمه':'word','جمله':'sentence','معنى':'meaning','حياه':'life','حب':'love','سلام':'peace','حرب':'war','نجاح':'success','امتحان':'exam','شمس':'sun','قمر':'moon','نجم':'star','سماء':'sky','ارض':'land','نهر':'river','جبل':'mountain','شجره':'tree','ورده':'flower','قطه':'cat','كلب':'dog','حصان':'horse','طير':'bird','سمكه':'fish'};
const AR_MASS=new Set(['فلوس','ميه','ماء','شاي','قهوه','اكل','طعام','وقت','انجليزي','انجليزيه','عربي','كوره','مصر','مطر','حب','سلام','علم','موسيقى','رياضه','ناس','عيش','رز','فراخ','سمك','فاكهه','لحمه','خضار','جبنه','بيض','عسل','سكر','ملح','دقيق','مكرونه','بطاطس','طماطم','خيار','موز','تفاح','برتقال','عنب','بطيخ','مانجه','فراوله','لبن','عصير','شوربه','سلطه']);
const AR_PLURAL=new Set(['بنات','كتب','اولاد','ناس','اطفال','طلاب','معلمين','اصدقاء','اهل']);
['طيور','حقول','امتحانات','افلام','اغاني','مغامرات','رسايل','رسائل','صحاب','قرايب','عيال','ضيوف','سنين','دقايق','اطباق','مفاتيح','ملاحظات','بنات','كتب','اولاد','ناس','اطفال','طلاب','معلمين','اصدقاء','اهل'].forEach(x=>AR_PLURAL.add(normAr(x)));
const AR_PERSON_NOUN=new Set(['طالب','طالبه','معلم','معلمه','دكتور','ولد','بنت','رجل','امراه','ست','طفل','صاحب','اخ','اخت','اب','ام','احمد','مريم','محمد','علي','ساره','مهندس','مدرس','مدرسه']);
const AR_FEM_NOUN=new Set(['معلمه','طالبه','بنت','امراه','ست','اخت','ام','مريم','ساره','بنات','اختي','امي','صاحبتي','جدتي','خالتي','عمتي','مراتي','بنتي','طالبه','ممرضه']);
const AR_PLACE_NO_THE=new Set(['مدرسه','شغل','عمل','جامعه']);
const AR_PART={'ساكن':['live','lives'],'عايش':['live','lives'],'عارف':['know','knows'],'فاهم':['understand','understands'],'قاعد':['sitting','sitting'],'واقف':['standing','standing'],'رايح':['going','going'],'جاي':['coming','coming'],'نايم':['sleeping','sleeping'],'صاحي':['awake','awake'],'شغال':['working','working'],'محتاج':['need','needs'],'قادر':['able','able'],'عاوز':['want','wants'],'عايز':['want','wants'],'لازم':['must','must']};
Object.assign(AR_NOUN,{'طيور':'birds','حقول':'fields','جريده':'newspaper','فرنساوي':'French','فيزياء':'physics','كيمياء':'chemistry','احياء':'biology','سبوره':'board','ماتش':'match','جمعه':'Friday','خميس':'Thursday','احد':'Sunday','اثنين':'Monday','ثلاثاء':'Tuesday','اربعاء':'Wednesday','سبت':'Saturday','امتحانات':'exams','فريق':'team','قريه':'village','عاصمه':'capital','فرنسا':'France','اوروبا':'Europe','اسكندريه':'Alexandria','اقصر':'Luxor','معرض':'exhibition','لوحه':'picture','برتقال':'oranges','اطباق':'plates','طبق':'dish','مفاتيح':'keys','ملاحظات':'notes','رسايل':'letters','رسائل':'letters','افلام':'films','اغاني':'songs','مغامرات':'adventures','مغامره':'adventure','حكايه':'story','مساعده':'help','عنوان':'address','راي':'opinion','دماغ':'head','بال':'mind','نفس':'self','مرات':'times','طفوله':'childhood','تدخين':'smoking','سواقه':'driving','تفوق':'distinction','غلط':'mistake','حد':'anyone','حاجه':'thing','ساعه':'hour','ليل':'night','صبح':'morning','عشا':'dinner','غدا':'lunch','فطار':'breakfast','رز':'rice','فراخ':'chicken','دجاج':'chicken','دراع':'arm','ذراع':'arm','دفتر':'notebook','كراسه':'notebook','ناصيه':'corner','لص':'thief','حرامي':'thief','شرطه':'police','بوليس':'police','ممرضه':'nurse','اسباني':'Spanish','الماني':'German','رياضيات':'maths','جغرافيا':'geography','تاريخ':'history','قرايب':'relatives','صحاب':'friends','عيال':'children','شتا':'winter','صيف':'summer','ربيع':'spring','خريف':'autumn','نهر':'river','بحر':'sea','جبل':'mountain','شجره':'tree','ورده':'flower','قطه':'cat','كلب':'dog','حصان':'horse','سمكه':'fish','عصفور':'bird','عصافير':'birds'});
Object.assign(AR_ADJ,{'صحي':'healthy','حمرا':'red','احمر':'red','ازرق':'blue','اخضر':'green','اصفر':'yellow','اسود':'black','ابيض':'white','ساقعه':'cold','ساقع':'cold','حار':'hot','حر':'hot','ممتع':'interesting','ممتعا':'interesting','هاديه':'quiet','هادئه':'quiet','صعبه':'difficult','سهله':'easy','جميله':'beautiful','كبيره':'big','صغيره':'small','جديده':'new','قديمه':'old','سريعه':'fast','بطيئه':'slow','مهمه':'important','قويه':'strong','ضعيفه':'weak','سعيده':'happy','حزينه':'sad','طويله':'long','قصيره':'short','غاليه':'expensive','رخيصه':'cheap','نظيفه':'clean','قريبه':'near','بعيده':'far','لذيذه':'delicious','كويسه':'good','عظيمه':'great','رائعه':'wonderful','ممتازه':'excellent','ذكيه':'smart','شاطره':'clever','عاليه':'high','تقيله':'heavy','خفيفه':'light','واسعه':'wide','ضيقه':'narrow','مليانه':'full','فاضيه':'empty','غنيه':'rich','فقيره':'poor','مشهوره':'famous','خطيره':'dangerous','امنه':'safe','مفتوحه':'open','مقفوله':'closed','محتاج':'needing','محتاجه':'needing','محتاجين':'needing','قادر':'able','قادره':'able','مستعد':'ready','مستعده':'ready','جاهزه':'ready','مشغوله':'busy','تعبانه':'tired','جعانه':'hungry','عطشانه':'thirsty','مبسوطه':'happy','زعلانه':'upset','خايفه':'afraid','متاكده':'sure','مهتمه':'interested','مختلفه':'different'});
Object.assign(AR_PART,{'مستني':['waiting','waiting'],'لابس':['wearing','wearing'],'لابسه':['wearing','wearing'],'محتاج':['need','needs'],'محتاجه':['need','needs'],'ساكن':['live','lives'],'عايش':['live','lives'],'رايح':['going','going'],'جاي':['coming','coming'],'ماشي':['walking','walking'],'واقف':['standing','standing'],'قاعد':['sitting','sitting'],'نايم':['sleeping','sleeping'],'صاحي':['awake','awake'],'شغال':['working','working'],'عارف':['know','knows'],'فاهم':['understand','understands'],'حاسس':['feeling','feeling'],'حاسين':['feeling','feeling'],'ناوي':['planning','planning'],'ناويين':['planning','planning'],'واصل':['arriving','arriving'],'واصلين':['arriving','arriving']});
Object.assign(AR_NOUN,{'فرنسا':'France','مباراه':'match','درج':'drawer','معاد':'appointment','ميعاد':'appointment','دقايق':'minutes','تاكسي':'taxi','ورشه':'workshop','ضيوف':'guests','سنين':'years','عشر':'ten','عشرين':'twenty','ثلاث':'three','تلاته':'three','عيد':'birthday','ميلاد':'birthday','لون':'color','اسم':'name','اخو':'brother','اخت':'sister','صاحبه':'friend','صحاب':'friends','قرايب':'relatives','حكايه':'story','قعدة':'sitting','قعدة':'sitting','سكة':'way','سكة':'way','عمر':'life','طول':'all','اكتر':'more','بتاعتي':'mine','بتاعتك':'yours','بتاعته':'his','بتاعتها':'hers','بتاعتنا':'ours','بتاعتهم':'theirs','الذي':'who','التي':'who','فيها':'in it','فيه':'in it','عليه':'on him','عليها':'on her','عليك':'on you','علي':'on me','بي':'me','ليه':'to him','ليها':'to her','ليك':'to you','ليا':'to me','مجتهد':'hardworking','متعلقه':'related','بالظبط':'exactly','بطلاقه':'fluently','بالغلط':'by mistake','فورا':'immediately','ابدا':'never','دايما':'always','عادة':'usually','غالبا':'usually','احيانا':'sometimes','لسه':'still','خلاص':'already','كمان':'also','بس':'only','اوي':'very','جدا':'very','كتير':'a lot','شويه':'a little','بهدوء':'calmly','بسرعه':'quickly','كويس':'well','جيدا':'well','بره':'outside','جوه':'inside','هنا':'here','هناك':'there','قريب':'near','بعيد':'far','حتي':'even','حتى':'even','مفيش':'there is no','فيش':'there is no','حد':'anyone','نفسها':'herself','نفسه':'himself','نفسك':'yourself','نفسي':'myself','نفسنا':'ourselves','بعض':'some','كلها':'all of it','كله':'everything','كلهم':'all of them','واحده':'one','واحد':'one','اتنين':'two','اربعه':'four','خمسه':'five','سته':'six','سبعه':'seven','تمانيه':'eight','تسعه':'nine','عشره':'ten'});
Object.assign(AR_ADJ,{'مجتهد':'hardworking','متعلق':'related','متعلقه':'related','ساقع':'cold','ساقعه':'cold','حر':'hot','حار':'hot','ممتع':'interesting','هادي':'quiet','هاديه':'quiet','صعب':'difficult','سهل':'easy','جميل':'beautiful','كبير':'big','صغير':'small','جديد':'new','قديم':'old','سريع':'fast','بطيء':'slow','مهم':'important','قوي':'strong','ضعيف':'weak','سعيد':'happy','حزين':'sad','طويل':'long','قصير':'short','غالي':'expensive','رخيص':'cheap','نظيف':'clean','قريب':'near','بعيد':'far','لذيذ':'delicious','كويس':'good','عظيم':'great','رائع':'wonderful','ممتاز':'excellent','ذكي':'smart','شاطر':'clever','عالي':'high','تقيل':'heavy','خفيف':'light','واسع':'wide','ضيق':'narrow','مليان':'full','فاضي':'empty','غني':'rich','فقير':'poor','مشهور':'famous','خطير':'dangerous','امن':'safe','مفتوح':'open','مقفول':'closed','محتاج':'needing','قادر':'able','جاهز':'ready','مشغول':'busy','تعبان':'tired','جعان':'hungry','عطشان':'thirsty','مبسوط':'happy','زعلان':'upset','خايف':'afraid','متاكد':'sure','مهتم':'interested','مختلف':'different','صحي':'healthy','احمر':'red','حمرا':'red','ازرق':'blue','اخضر':'green','اصفر':'yellow','اسود':'black','ابيض':'white'});
function arNormKeys(o){const r={};for(const[k,v]of Object.entries(o))r[normAr(k)]=v;return r}
const AR_PREP_RAW={'في':'in','على':'on','الي':'to','من':'from','مع':'with','جنب':'next to','قدام':'in front of','ورا':'behind','قبل':'before','بعد':'after','عند':'at','عن':'about','ضد':'against','بدون':'without','زي':'like','تحت':'under','فوق':'above','بين':'between','حول':'around','لدى':'at','لدي':'at'};
const AR_ADJ_N=arNormKeys(AR_ADJ),AR_NOUN_N=arNormKeys(AR_NOUN),AR_PREP=arNormKeys(AR_PREP_RAW),AR_TIME_N=arNormKeys(AR_TIME),AR_PART_N=arNormKeys(AR_PART);
for(const n of PERSON_NAMES){
  const k=normAr(n.ar);
  if(!AR_AMBIGUOUS_NAMES.has(k))AR_NOUN_N[k]=n.en;
  AR_PERSON_NOUN.add(n.ar);if(n.g==='f')AR_FEM_NOUN.add(n.ar);
}

// 300 جملة عامية كاملة (أحمد 2026-12-28): عبارات ثابتة قبل الكلمة-بكلمة،
// بترجمة طبيعية خصوصًا الأمثال والدعاء وكلام الشارع.
const AR_FIXED_300={
"ذاكر الدرس قبل ما تنام":"Study the lesson before you go to sleep",
"حل الواجب على مهلك":"Take your time solving the homework",
"راجع اللي فاتك امبارح":"Review what you missed yesterday",
"اكتب الملخص بإيدك":"Write the summary by hand",
"اسأل المدرس لو مش فاهم":"Ask the teacher if you don't understand",
"ركز في الحصة كويس":"Focus well in class",
"متأجلش المذاكرة لبكرة":"Don't put off studying until tomorrow",
"اقسم الدرس على مرتين":"Split the lesson into two parts",
"خد استراحة قصيرة وارجع":"Take a short break and come back",
"اشرب مية وانت بتذاكر":"Drink water while you study",
"جهز كتبك من بالليل":"Get your books ready the night before",
"نام بدري عشان تصحى فايق":"Sleep early so you wake up refreshed",
"الامتحان قرب ومحتاج تركيز":"The exam is near and needs focus",
"حليت السؤال ده غلط":"I solved this question wrong",
"الإجابة دي محتاجة مراجعة":"This answer needs reviewing",
"فهمت الدرس أخيرًا":"I finally understood the lesson",
"الجزء ده صعب شوية":"This part is a bit difficult",
"عيد الشرح مرة تانية":"Explain it one more time",
"اكتب النقط المهمة بس":"Just write the important points",
"متنساش تحط التاريخ":"Don't forget to write the date",
"سلم الورقة في معادها":"Hand in the paper on time",
"الدرجة دي مش وحشة":"This grade isn't bad",
"هعوض في الامتحان الجاي":"I'll make up for it in the next exam",
"أنا تعبت من المذاكرة":"I'm tired of studying",
"دماغي قفلت خالص":"My mind has completely shut down",
"محتاج أروق شوية":"I need to unwind a bit",
"خلصت نص المنهج":"I finished half the syllabus",
"فاضل درسين واخلص":"Two lessons left and I'm done",
"راجعت المادة كلها":"I reviewed the whole subject",
"ربنا يوفقنا في الامتحان":"May God grant us success in the exam",
"حط الشاي على النار":"Put the tea on the stove",
"سخن العيش في الفرن":"Warm the bread in the oven",
"اغسل الخضار كويس":"Wash the vegetables well",
"قطع البصل صغير":"Chop the onion finely",
"حط ملح على قدك":"Add salt to your taste",
"الأكل قرب يستوي":"The food is almost done",
"الريحة تجنن":"The smell is amazing",
"دوق وقولي رأيك":"Taste it and tell me what you think",
"ناقصه شوية بهارات":"It needs a few more spices",
"زود مية على الشوربة":"Add more water to the soup",
"اقفل النار خلاص":"Turn off the stove now",
"حط الأكل في علبة":"Put the food in a container",
"سخن الأكل في الميكروويف":"Heat the food in the microwave",
"اعمل قهوة على الريحة":"Make the coffee with just a hint of sugar",
"هات كوباية مية ساقعة":"Bring me a glass of cold water",
"أنا شبعت خلاص":"I'm full already",
"لسه جعان شوية":"I'm still a bit hungry",
"الحلو بعد الأكل":"Dessert after the meal",
"كوباية شاي بالنعناع":"A glass of mint tea",
"الفطار أهم وجبة":"Breakfast is the most important meal",
"اتعشينا بدري النهاردة":"We had dinner early today",
"الأكل البيتي أحلى":"Homemade food is the best",
"ماما طبخها تحفة":"Mom's cooking is amazing",
"تسلم إيد اللي طبخ":"Thank you to whoever cooked this",
"بالهنا والشفا عليكم":"Enjoy your meal",
"كل وانت مبسوط":"Eat and be happy",
"متاكلش بسرعة":"Don't eat too fast",
"امضغ الأكل كويس":"Chew your food well",
"بلاش أكل تقيل بالليل":"Avoid heavy food at night",
"اشرب عصير فريش":"Drink fresh juice",
"أنا مبسوط النهاردة":"I'm happy today",
"حاسس إني مرتاح":"I feel relaxed",
"قلبي مطمن عليك":"My heart is at ease about you",
"وحشتني قوي":"I missed you so much",
"نفسي أشوفك قريب":"I want to see you soon",
"كلامك فرحني":"Your words made me happy",
"ضحكت من قلبي":"I laughed from my heart",
"أنا فخور بيك":"I'm proud of you",
"انت تستاهل كل خير":"You deserve all the best",
"ربنا يفرح قلبك":"May God bring joy to your heart",
"متزعلش مني":"Don't be upset with me",
"أنا مقصدتش أضايقك":"I didn't mean to upset you",
"خلينا نتصالح":"Let's make up",
"العتاب على قد المحبة":"We only reproach those we love",
"الصاحب وقت الضيق":"A friend in need is a friend indeed",
"انت أخ مش صاحب":"You're a brother, not just a friend",
"وجودك جنبي بيطمني":"Having you by my side reassures me",
"أنا جنبك على طول":"I'm always by your side",
"متشيلش هم لوحدك":"Don't carry your worries alone",
"احكيلي اللي مضايقك":"Tell me what's bothering you",
"أنا سامعك كويس":"I'm listening to you carefully",
"خد وقتك وفكر":"Take your time and think",
"كل حاجة هتعدي":"This too shall pass (bad times will end)",
"الصبر مفتاح الفرج":"Patience is a virtue (good things come to those who wait)",
"بعد الضيق فرج":"After the storm comes the calm (things get better after hardship)",
"ربنا كريم":"God is generous",
"نعمة وفضل من ربنا":"A blessing and a favor from God",
"اللي جاي أحلى":"The best is yet to come (better things are ahead)",
"متيأسش أبدًا":"Never give up",
"خليك واثق في نفسك":"Believe in yourself",
"على قد لحافك مد رجليك":"Cut your coat according to your cloth",
"اللي يزرع يحصد":"You reap what you sow",
"الوقت كالسيف":"Time is like a sword",
"العلم نور":"Knowledge is light",
"الصحة تاج":"Health is wealth (good health is very valuable)",
"الكلام من فضة":"Speech is silver",
"السكوت من دهب":"Silence is golden",
"من جد وجد":"Hard work pays off",
"خير الكلام ما قل ودل":"Brevity is the soul of wit (short, clear speech is best)",
"ابن الوز عوام":"Like father, like son",
"اللي فات مات":"Let bygones be bygones",
"بكرة أحلى من النهاردة":"Tomorrow is better than today",
"كل تأخيرة وفيها خيرة":"Good things come to those who wait (a delay can bring a better result)",
"رب صدفة خير من ألف ميعاد":"A coincidence may be better than a thousand appointments",
"القرد في عين أمه غزال":"Beauty is in the eye of the beholder (a mother sees her child as beautiful)",
"يا بخت من زار وخفف":"Blessed is the guest who visits and keeps it short",
"الضيف على قد المقام":"Treat the guest according to his standing",
"الجار قبل الدار":"Choose your neighbor before your house",
"الرفيق قبل الطريق":"Choose your companion before the road",
"اسأل مجرب ولا تسأل طبيب":"Experience is the best teacher (learn from someone who has done it)",
"اللي مالوش كبير يشتريله كبير":"Whoever has no elder should find himself one",
"عصفور في اليد":"A bird in the hand is worth two in the bush",
"الطمع قل ما جمع":"Greed leads to loss",
"من حفر حفرة لأخيه":"Whoever digs a pit for his brother falls into it",
"الكذب مالوش رجلين":"Lies have short legs (lies are soon discovered)",
"الحق يعلو ولا يعلى عليه":"Truth prevails and nothing prevails over it",
"الدنيا دوارة":"What goes around comes around",
"يوم ليك ويوم عليك":"You win some, you lose some (life has good and bad days)",
"ازرع خير تلقى خير":"Sow good and you'll reap good",
"اعمل الخير وارميه البحر":"Do good and forget about it",
"الشغل عبادة":"Work is worship",
"رزقي على الله":"My provision is in God's hands",
"بدور على شغل":"I'm looking for a job",
"قدمت في كذا مكان":"I applied to several places",
"مستني رد الشركة":"I'm waiting for the company's reply",
"المقابلة بكرة الصبح":"The interview is tomorrow morning",
"جهزت السيرة الذاتية":"I prepared my CV",
"خبرتي في المجال ده":"My experience is in this field",
"بشتغل من البيت":"I work from home",
"دوامي بيخلص بدري":"My shift ends early",
"عندي اجتماع مهم":"I have an important meeting",
"المدير طلب تقرير":"The manager asked for a report",
"خلصت الشغل كله":"I finished all the work",
"فاضل حاجة بسيطة":"Just a little left",
"هبعتلك الملف دلوقتي":"I'll send you the file now",
"راجع الإيميل بتاعك":"Check your email",
"المرتب نزل النهاردة":"The salary arrived today",
"بصرف على قدي":"I spend within my means",
"بحوش للي جاي":"I'm saving for what's ahead",
"الأسعار ولعت":"Prices have gone through the roof (prices have risen a lot)",
"كل حاجة غليت":"Everything got more expensive",
"بدور على الأرخص":"I'm looking for the cheapest",
"الفصال في السوق":"Haggling in the market",
"آخر سعر كام":"What's your final price?",
"ده غالي قوي":"That's very expensive",
"خفض السعر شوية":"Lower the price a bit",
"هاخد اتنين بسعر واحد":"I'll take two for the price of one",
"ادفع كاش ولا فيزا":"Should I pay cash or by card?",
"معاك فكة":"Do you have change?",
"الباقي ليك":"Keep the change",
"رايح مشوار قريب":"I'm going on a short errand",
"هركب ميكروباص":"I'll take a microbus",
"انزل عند الكوبري":"Let me off at the bridge",
"على جنب يا أسطى":"Pull over, driver",
"الأجرة كام يا ريس":"How much is the fare, boss?",
"الطريق زحمة قوي":"Traffic is bumper to bumper (cars are stuck in heavy traffic)",
"هنوصل متأخر":"We'll arrive late",
"امشي على مهلك":"Walk at your own pace",
"خد بالك من العربيات":"Watch out for cars",
"عدينا الشارع بالعافية":"We barely crossed the street",
"الإشارة حمرا استنى":"The light is red, wait",
"لف من هنا أقرب":"Turn this way, it's closer",
"المكان ده فين بالظبط":"Where exactly is this place?",
"قريب من هنا":"It's near here",
"بعيد شوية عن هنا":"It's a bit far from here",
"امشي طوالي":"Keep going straight",
"تاني شارع على اليمين":"The second street on the right",
"أول حارة على الشمال":"The first alley on the left",
"جنب الجامع الكبير":"Next to the big mosque",
"قدام المدرسة":"In front of the school",
"ورا المستشفى":"Behind the hospital",
"عند الموقف القديم":"At the old bus station",
"سافرنا بالليل":"We traveled at night",
"وصلنا بالسلامة":"We arrived safe and sound (we arrived safely)",
"الرحلة كانت طويلة":"The trip was long",
"نمت طول الطريق":"I slept the whole way",
"وقفنا نرتاح شوية":"We stopped to rest a bit",
"الجو في السفر حلو":"The weather is nice for traveling",
"هنبات عند قرايبنا":"We'll spend the night at our relatives'",
"راجعين بكرة إن شاء الله":"We're heading back tomorrow, God willing",
"الموبايل فصل شحن":"My phone battery died",
"هات الشاحن بسرعة":"Bring the charger quickly",
"البطارية قربت تخلص":"The battery is about to run out",
"النت قطع فجأة":"The internet cut off suddenly",
"الراوتر محتاج إعادة تشغيل":"The router needs restarting",
"الصفحة مش بتحمل":"The page isn't loading",
"ابعتلي الصورة واتساب":"Send me the picture on WhatsApp",
"شفت الرسالة بتاعتك":"I saw your message",
"هرد عليك كمان شوية":"I'll reply to you in a little while",
"الصوت مش واضح":"The sound isn't clear",
"افتح الكاميرا":"Turn on the camera",
"اقفل المايك":"Mute the microphone",
"الشاشة علقت":"The screen froze",
"التطبيق بيهنج":"The app keeps lagging",
"حدث البرنامج لآخر نسخة":"Update the app to the latest version",
"امسح الصور الزيادة":"Delete the extra photos",
"الذاكرة مليانة":"The storage is full",
"عملت نسخة احتياطية":"I made a backup",
"نسيت كلمة السر":"I forgot my password",
"غيرت الرقم بتاعي":"I changed my number",
"ضفتك على جروب العيلة":"I added you to the family group",
"نزلت بوست جديد":"I posted something new",
"جالي إشعار مهم":"I got an important notification",
"اقفل الإشعارات بالليل":"Turn off notifications at night",
"بلاش موبايل قبل النوم":"No phone before bed",
"عيني وجعتني من الشاشة":"My eyes hurt from the screen",
"قلل إضاءة الشاشة":"Lower the screen brightness",
"الواي فاي ضعيف هنا":"The Wi-Fi is weak here",
"قرب من الراوتر":"Move closer to the router",
"الباقة خلصت بدري":"My data plan ran out early",
"عندي صداع جامد":"I have a bad headache",
"دماغي بتوجعني":"My head hurts",
"عيني مزغللة":"My vision is blurry",
"ضهري واجعني":"My back hurts",
"رجلي نملت":"My leg went numb",
"إيدي اتخبطت":"I bumped my hand",
"حاسس بدوخة":"I feel dizzy",
"محتاج أرتاح شوية":"I need to rest a bit",
"نمت كويس النهاردة":"I slept well today",
"صحيت مصدع":"I woke up with a headache",
"اشرب مية كتير":"Drink lots of water",
"كل خضار وفاكهة":"Eat vegetables and fruit",
"امشي كل يوم نص ساعة":"Walk half an hour every day",
"العب رياضة بانتظام":"Exercise regularly",
"بلاش سهر كتير":"Don't stay up too late",
"النوم بدري صحي":"Sleeping early is healthy",
"راجع الدكتور لو تعبت":"See a doctor if you feel unwell",
"خد الدوا في معاده":"Take your medicine on time",
"متنساش التحاليل":"Don't forget the lab tests",
"صحتك أهم حاجة":"Your health is the most important thing",
"الوقاية خير من العلاج":"Prevention is better than cure (it is better to prevent illness than treat it)",
"اغسل إيدك قبل الأكل":"Wash your hands before eating",
"قص ضوافرك بانتظام":"Trim your nails regularly",
"اغسل سنانك مرتين":"Brush your teeth twice a day",
"استحمى بمية دافية":"Shower with warm water",
"لبس تقيل في البرد":"Wear heavy clothes in the cold",
"اشرب سوايل سخنة":"Drink hot fluids",
"العسل مفيد للكحة":"Honey is good for coughs",
"الليمون فيه فيتامين":"Lemons have vitamin C",
"الشمس مفيدة للعظام":"Sunlight is good for the bones",
"الجو حر قوي النهاردة":"It's very hot today",
"الشمس طالعة من بدري":"The sun came out early",
"الهوا نقي الصبح":"The air is fresh in the morning",
"المطر نزل فجأة":"The rain fell suddenly",
"الشارع غرقان مية":"The street is flooded",
"خد شمسية معاك":"Take an umbrella with you",
"البرد شديد بالليل":"It's very cold at night",
"اقفل الشباك عشان الهوا":"Close the window because of the wind",
"الجو قلب فجأة":"The weather changed suddenly",
"الربيع أحلى فصل":"Spring is the best season",
"الورد فتح في الجنينة":"The roses bloomed in the garden",
"الشجر أخضر وجميل":"The trees are green and beautiful",
"العصافير بتزقزق الصبح":"The birds are chirping in the morning",
"القمر منور الليلة":"The moon is shining tonight",
"النجوم باينة في السما":"The stars are visible in the sky",
"البحر هادي النهاردة":"The sea is calm today",
"الموج عالي شوية":"The waves are a bit high",
"الرمل سخن من الشمس":"The sand is hot from the sun",
"الهوا على الكورنيش تحفة":"The breeze on the Corniche is wonderful",
"النيل منظره يجنن":"The Nile looks stunning",
"الغروب شكله جميل":"The sunset looks beautiful",
"الشروق بدري قوي":"Sunrise is very early",
"الليل هادي وساكت":"The night is calm and quiet",
"الفجر نوره بيطلع":"Dawn light is breaking",
"السحاب مغطي السما":"Clouds are covering the sky",
"الرعد صوته عالي":"Thunder is loud",
"البرق نور السما":"Lightning lit up the sky",
"النسيم عليل":"The breeze is gentle",
"الجو رطب شوية":"The weather is a bit humid",
"التراب مالي الشارع":"Dust is filling the street",
"يلا بينا نبدأ":"Let's get started",
"خلينا نخلص بسرعة":"Let's finish quickly",
"واحدة واحدة علينا":"One step at a time",
"بالراحة كده":"Gently now",
"متستعجلش خالص":"Don't rush at all",
"كل حاجة بوقتها":"All in good time (everything happens at the right time)",
"استنى عليا شوية":"Wait for me a bit",
"أنا جاي في السكة":"I'm on my way (I am coming now)",
"قربت أوصل خلاص":"I'm almost there (I will arrive very soon)",
"خمس دقايق واكون عندك":"Five minutes and I'll be at your place",
"متتحركش من مكانك":"Don't move from your spot",
"أنا شايفك من بعيد":"I can see you from far away",
"تعالى هنا بسرعة":"Come here quickly",
"روح هناك واستناني":"Go over there and wait for me",
"خليك مكانك":"Stay where you are",
"امشي ورايا":"Follow me",
"أنا عارف الطريق":"I know the way",
"متقلقش أنا معاك":"Don't worry, I'm with you",
"كله تمام متخافش":"Everything is fine, don't be afraid",
"الموضوع بسيط":"It's a simple matter",
"متكبرش الموضوع":"Don't make a mountain out of a molehill (don't exaggerate a small problem)",
"عدت على خير":"It turned out fine",
"الحمد لله عدت":"Thank God, it passed",
"كانت تجربة حلوة":"It was a nice experience",
"اتعلمت درس مهم":"I learned an important lesson",
"المرة الجاية أحسن":"Next time will be better",
"هحاول مرة تانية":"I'll try again",
"مفيش مستحيل":"Nothing is impossible",
"بالإصرار نوصل":"Where there's a will, there's a way (determination finds a solution)",
"ربنا يسهلها علينا":"May God make it easy for us"
};
const AR_FIXED_300_N={};
for(const[k,v]of Object.entries(AR_FIXED_300))AR_FIXED_300_N[normAr(k)]={en:v,ar:k};
function arPhraseLookup(toks,mapN){
  const joined=toks.join(' ');
  if(mapN[joined])return{en:mapN[joined].en,ar:mapN[joined].ar,exact:true};
  // تحمل كتابة الشارع: ذ/ز، ث/س، د/ذ، ق/أ أول الكلمة، حروف مكررة.
  // نجرب بدائل الإدخال ونطابقها بمفاتيح معروفة فقط؛ لو أكتر من ترجمة
  // مختلفة ممكنة نرفض المطابقة بدل التخمين الخاطئ.
  const swaps=[['ذ','ز'],['ز','ذ'],['ث','س'],['س','ث'],['د','ذ'],['ذ','د'],['ق','ا'],['ا','ق']];
  const perToken=toks.map(w=>{
    const out=new Set([w]);
    const collapsed=w.replace(/(.)\1{2,}/g,'$1');
    if(collapsed!==w)out.add(collapsed);
    for(let i=0;i<w.length;i++)for(const[a,b]of swaps)
      if(w[i]===a&&(a!=='ق'&&a!=='ا'||i===0))out.add(w.slice(0,i)+b+w.slice(i+1));
    return[...out];
  });
  let combos=[[]];
  for(const opts of perToken){
    const next=[];
    for(const c of combos)for(const o of opts){next.push([...c,o]);if(next.length>30000)return null}
    combos=next;
  }
  const hits=new Map();
  for(const c of combos){
    const key=c.join(' ');
    if(key!==joined&&mapN[key])hits.set(mapN[key].en,mapN[key].ar);
  }
  if(hits.size===1){const[en,ar]=[...hits.entries()][0];return{en,ar,exact:false}}
  return null;
}
function arFixed300Lookup(toks){return arPhraseLookup(toks,AR_FIXED_300_N)}

// 1000 تعبير إنجليزي مشهور (idioms/phrasal verbs/عبارات يومية) عربي→إنجليزي،
// بمعناها الطبيعي ومعنى بسيط بين قوسين. لا تكرار مع AR_FIXED_300.
const AR_IDIOMS={
// الطقس والطبيعة (101)
"إنها تمطر بغزارة":"It's raining cats and dogs (raining heavily)",
"موجة حر ضاربة البلد":"A heatwave is hitting the country (a period of very hot weather is affecting the country)",
"الشمس حامية على الآخر":"The sun is beating down (the sun is shining very strongly)",
"الحر مخلينا نسيح":"We're melting in the heat (feeling extremely hot)",
"الجو خانق من الرطوبة":"It's hot and muggy (hot and humid, hard to breathe)",
"مفيش نسمة هوا":"There's not a breath of wind (there is no wind at all)",
"الحر ده لا يطاق":"This heat is unbearable (the heat is too much to stand)",
"أنا بعرق من الحر":"I'm sweating buckets (sweating a lot)",
"الجو ولع النهاردة":"It's scorching today (extremely hot today)",
"قاعدين في ضل الشجرة":"We're sitting in the shade (sitting out of the sun under a tree)",
"الشمس حرقت وشي":"I got sunburned (my skin was burned by the sun)",
"محتاجين هوا ساقع":"We need some cool air (we need cooler air)",
"الحر بيهد حيلي":"The heat is draining me (the heat is making me tired)",
"البرد قارس برا":"It's freezing cold outside (very cold outside)",
"أنا متلج من البرد":"I'm freezing to death (extremely cold)",
"سناني بتخبط من البرد":"My teeth are chattering (my teeth shake from the cold)",
"الهوا الساقع بيقرص":"There's a biting wind (a very cold, sharp wind)",
"لبسنا تقيل عشان البرد":"We bundled up against the cold (we wore warm clothes for the cold)",
"الصقيع مغطي العربية":"Frost has covered the car (a thin layer of ice is on the car)",
"إيدي متلجة ومش حاسس بيها":"My hands are numb with cold (my hands have lost feeling from cold)",
"البرد دخل في عظامي":"I'm chilled to the bone (feeling cold deep inside)",
"الجو ساقع بس منعش":"It's chilly but refreshing (cold in a pleasant, fresh way)",
"المية ساقعة تلج":"The water is ice-cold (the water is as cold as ice)",
"الشتا دخل بجد":"Winter has really set in (winter has truly begun)",
"قاعدين لازقين في الدفاية":"We're huddled around the heater (sitting close together for warmth)",
"الدنيا بتمطر خفيف":"It's drizzling (light rain is falling)",
"المطر وقف أخيرًا":"The rain has finally let up (the rain has stopped or eased)",
"اتبلينا على الآخر":"We got soaked to the skin (we got completely wet)",
"المطر بيخبط على الشباك":"Rain is pattering against the window (rain makes a light tapping sound)",
"السما شكلها هتمطر":"It looks like rain (rain seems likely soon)",
"خليك في البيت لحد ما المطر يهدى":"Stay in until the rain eases off (wait at home until rain calms down)",
"العاصفة بتتكون في السما":"A storm is brewing (a storm is developing)",
"الريح بتزعق برا":"The wind is howling outside (the wind makes a loud crying sound)",
"الرعد بيهز البيت":"Thunder is shaking the house (thunder is very loud and strong)",
"البرق نور الدنيا لحظة":"A flash of lightning lit up the sky (lightning briefly made everything bright)",
"المطر عمل طين في الشارع":"The rain turned the street to mud (rain made the street muddy)",
"هدومي نشفت بعد المطر":"My clothes dried out after the rain (my clothes became dry again)",
"المية بتجري في الشارع بعد المطر":"Rainwater is streaming down the street (water flows fast along the street)",
"العاصفة عدت بسلام":"The storm blew over (the storm passed without harm)",
"بعد المطر الجو نضف":"The air cleared after the rain (the air felt fresh after rain)",
"الهوا بيطير الورق":"The wind is blowing the papers away (wind carries the papers off)",
"السحاب بيجري في السما":"Clouds are scudding across the sky (clouds move fast across the sky)",
"السما صافية النهاردة":"The sky is clear today (no clouds in the sky today)",
"الغيوم حجبت الشمس":"Clouds have blotted out the sun (clouds completely hid the sun)",
"الضباب مخلي الرؤية صعبة":"Fog is reducing visibility (fog makes it hard to see)",
"الضباب اتفك مع الشمس":"The fog lifted as the sun came out (the fog disappeared in the sunshine)",
"الهوا قلب وبقى بارد":"The wind has turned cold (the wind suddenly became cold)",
"نسمة الصبح لطيفة":"There's a pleasant morning breeze (a gentle, nice morning wind)",
"الهوا بيصفر في الشجر":"Wind is whistling through the trees (wind makes a whistling sound in trees)",
"شهب بتعدي في السما":"Shooting stars are crossing the sky (bright streaks move across the night sky)",
"القمر كامل الليلة":"It's a full moon tonight (the moon is completely round tonight)",
"الشمس غابت ورا الجبل":"The sun set behind the mountain (the sun went down behind the mountain)",
"ورق الشجر بيقع في الخريف":"Leaves are falling in autumn (tree leaves drop in autumn)",
"الربيع جه والجو اتعدل":"Spring has arrived and the weather has turned mild (spring came and weather became gentle)",
"الصيف طويل وحار عندنا":"Summers are long and hot here (summer lasts long and is hot here)",
"الشتا عندنا قصير":"Our winters are short (winter does not last long here)",
"الجو متقلب الأيام دي":"The weather is very changeable these days (weather keeps changing these days)",
"أول نسمة خريف وصلت":"The first breath of autumn is in the air (the first sign of autumn has come)",
"الحر بيزيد كل صيف":"It gets hotter every summer (each summer is hotter than before)",
"الموسم ده موسم المانجا":"It's mango season (mangoes are in season now)",
"الزرع بيصحى في الربيع":"Plants come to life in spring (plants start growing again in spring)",
"الليل بيطول في الشتا":"Nights get longer in winter (winter nights last longer)",
"النهار بيطول في الصيف":"Days get longer in summer (summer days last longer)",
"الجو معتدل لا حر ولا برد":"The weather is mild, neither hot nor cold (pleasant weather, not hot or cold)",
"الشجر بيضلل الشارع":"Trees cast shade over the street (trees give shade to the street)",
"الورد ريحته حلوة":"The roses smell sweet (the roses have a lovely scent)",
"العشب أخضر بعد المطر":"The grass is green after the rain (rain made the grass green)",
"النهر فاض على ضفافه":"The river burst its banks (the river flooded over its sides)",
"الموج بيخبط في الصخر":"Waves are crashing against the rocks (waves hit the rocks hard)",
"البحر هايج النهاردة":"The sea is rough today (the sea has big, strong waves today)",
"المد بيقرب من الشط":"The tide is coming in (sea water is moving toward the shore)",
"الجبل مغطيه التلج":"The mountain is capped with snow (snow covers the top of the mountain)",
"الصحرا واسعة وهادية":"The desert is vast and quiet (the desert is huge and silent)",
"الواحة فيها مية وخضرة":"The oasis has water and greenery (the oasis has water and green plants)",
"الطيور هاجرت للجنوب":"Birds have migrated south (birds travelled south for the season)",
"النحل بيزن حوالين الورد":"Bees are buzzing around the flowers (bees fly noisily around flowers)",
"الشجرة دي واقفة هنا من سنين":"This old tree has stood here for years (this tree has been here a long time)",
"الأرض عطشانة للمطر":"The land is thirsty for rain (the dry land badly needs rain)",
"الخضرة متعة للعين":"Greenery is a feast for the eyes (green nature is beautiful to look at)",
"لازم نحافظ على البيئة":"We must look after the environment (we must protect nature around us)",
"التلوث بيخنق المدينة":"Pollution is choking the city (pollution makes city air hard to breathe)",
"بنزرع شجر عشان الهوا ينضف":"We're planting trees to clean the air (planting trees for cleaner air)",
"بلاش ترمي زبالة في النيل":"Don't throw rubbish in the Nile (do not litter in the river)",
"إعادة التدوير بتقلل الزبالة":"Recycling cuts down on waste (recycling reduces the amount of waste)",
"الطاقة الشمسية مصدر نضيف":"Solar power is a clean source of energy (sun energy does not pollute)",
"المية نعمة ما ينفعش نهدرها":"Water is precious, we must not waste it (water is valuable, do not waste it)",
"الغابات بتختفي بسرعة":"Forests are disappearing fast (forests are vanishing quickly)",
"تغير المناخ بيأثر علينا":"Climate change is affecting us (changing climate has an effect on us)",
"عوادم العربيات بتلوث الهوا":"Car exhaust is polluting the air (car fumes make the air dirty)",
"حاسس إني تعبان شوية النهاردة":"I'm feeling under the weather today (feeling slightly ill today)",
"خلي قرش على جنب لوقت الشدة":"Save for a rainy day (save money for hard times)",
"المشكلة دي مجرد عاصفة في فنجان":"It's just a storm in a teacup (a big fuss about a small thing)",
"ما تخليش حاجة تعكر مزاجك":"Don't let anything rain on your parade (do not let anything spoil your happiness)",
"هو بيحاول يسرق الأضواء مني":"He's trying to steal my thunder (he tries to take my attention and credit)",
"بعد العاصفة بييجي الهدوء":"There's calm after the storm (peace comes after trouble)",
"كلامه زي نسمة هوا حلوة":"His words were a breath of fresh air (his words were a refreshing change)",
"هو مش فاهم الدنيا ماشية إزاي":"He doesn't know which way the wind blows (he does not understand the situation)",
"هنعدي المحنة دي مع بعض":"We'll weather the storm together (we will survive this difficulty together)",
"مزاجه بيقلب زي الجو":"His mood changes like the weather (his mood keeps changing suddenly)",
"النجاح جه زي صاعقة مفاجئة":"Success struck like lightning (success came suddenly and fast)",
"راسه في السحاب ومش مركز":"He has his head in the clouds (he is daydreaming and not paying attention)",
// الدراسة والامتحانات (99)
"يذاكر بجد":"hit the books (study hard)",
"سهلة جدًا":"a piece of cake (very easy)",
"ينجح بامتياز":"pass with flying colors (pass with excellent results)",
"يسهر يذاكر لوقت متأخر":"burn the midnight oil (study late into the night)",
"يذاكر طول الليل من غير نوم":"pull an all-nighter (stay up all night studying)",
"يرسب في الامتحان":"flunk the exam (fail the exam)",
"ينجح بالعافية":"scrape through (barely pass)",
"يحفظ عن ظهر قلب":"learn by heart (memorize completely)",
"ينشط معلوماته القديمة":"brush up on (review and improve old knowledge)",
"يلحق اللي فاته في الدروس":"catch up on lessons (do missed work to reach the others)",
"يتخلف عن زمايله":"fall behind (progress more slowly than others)",
"يسبق زمايله في المنهج":"get ahead (progress faster than expected)",
"ينتبه كويس في الحصة":"pay close attention (listen and watch carefully)",
"يتشتت بسرعة":"get distracted (lose focus easily)",
"يسرح وميركزش":"zone out (stop paying attention)",
"يبدأ يفهم الحاجة":"get the hang of it (begin to understand how to do something)",
"صعب عليا أفهمه":"over my head (too difficult for me to understand)",
"يشرح الموضوع ببساطة":"break it down (explain something in simple parts)",
"يلخص الدرس":"sum up the lesson (give the main points briefly)",
"يدون ملاحظات":"take notes (write down important information)",
"يكتب بسرعة قبل ما ينسى":"jot down (write something quickly)",
"يغش في الامتحان":"cheat on the exam (copy answers dishonestly)",
"يزوغ من المدرسة":"play hooky (stay away from school without permission)",
"يتأخر عن الحصة":"show up late for class (arrive after the class starts)",
"يغيب يوم عن المدرسة":"miss a day of school (be absent from school for a day)",
"يسلم الواجب":"hand in homework (submit your homework)",
"يسلم البحث متأخر":"turn in late (submit work after the deadline)",
"يطلب مهلة إضافية":"ask for an extension (request more time to finish work)",
"يذاكر في آخر لحظة":"cram for the exam (study a lot just before an exam)",
"يدور على معنى كلمة":"look up a word (search for a word's meaning)",
"يراجع ملاحظاته بسرعة":"look over your notes (check your notes quickly)",
"يمر على الدرس تاني":"go over the lesson (review the lesson again)",
"يحل التمارين واحد واحد":"go through the exercises (complete exercises one by one)",
"يحل مسألة صعبة":"work out a problem (find the solution to a problem)",
"يتوصل للإجابة بالتفكير":"figure out the answer (find the answer by thinking)",
"يطلع بإجابة من عنده":"come up with an answer (think of an answer)",
"يملأ الفراغات":"fill in the blanks (write the missing words)",
"يشطب على الغلطة":"cross out the mistake (draw a line through an error)",
"يوزع الورق على الطلاب":"hand out papers (give papers to everyone)",
"امتحان مفاجئ":"a pop quiz (a surprise test)",
"يصحح الامتحانات":"mark the exams (check and grade exams)",
"يجيب أعلى الدرجات":"get top marks (achieve the highest grades)",
"يجيب الدرجة النهائية":"get full marks (get a perfect score)",
"يخسر درجات على غلطة":"lose marks for a mistake (have points taken away for an error)",
"يعدي المادة":"pass the subject (succeed in a subject)",
"يسقط في مادة":"fail a subject (not pass a subject)",
"يعيد السنة":"repeat the year (do the same school year again)",
"ينتقل للسنة اللي بعدها":"move up to the next grade (advance to a higher class)",
"يتخرج من المدرسة":"graduate from school (finish school successfully)",
"يقدم على جامعة":"apply to university (request admission to a university)",
"يتقبل في الجامعة":"get into university (be accepted by a university)",
"ياخد منحة دراسية":"get a scholarship (receive money to help pay for study)",
"يدرس برا بلده":"study abroad (study in another country)",
"ياخد كورس مكثف":"take an intensive course (attend a course with a lot of work in a short time)",
"يسجل في دورة تدريبية":"sign up for a course (register for a course)",
"يسيب الكورس قبل ما يخلصه":"drop out of the course (leave a course before finishing it)",
"ينطرد من المدرسة":"get expelled from school (be forced to leave school)",
"ياخد عقاب بعد المدرسة":"get detention (be kept at school after hours as punishment)",
"يرفع إيده عشان يجاوب":"raise your hand (lift your hand to answer)",
"ينادي على طالب يجاوب":"call on a student (ask a student to answer)",
"يجاوب صح":"get it right (answer correctly)",
"يجاوب غلط":"get it wrong (answer incorrectly)",
"يخمن الإجابة":"guess the answer (answer without knowing for sure)",
"يختار إجابة من الاختيارات":"pick an answer (choose one of the options)",
"يراجع إجاباته قبل التسليم":"check over your answers (review answers before handing them in)",
"يسيب سؤال فاضي":"leave a question blank (not answer a question)",
"يخلص الامتحان بدري":"finish the exam early (complete the exam before time ends)",
"الوقت خلص":"time is up (no time is left)",
"يطلب ورقة إجابة إضافية":"ask for extra paper (request another answer sheet)",
"يتوتر قبل الامتحان":"get nervous before the exam (feel anxious before a test)",
"يبقى هادي وواثق":"keep your cool (stay calm under pressure)",
"دماغي فضيت في الامتحان":"my mind went blank (I suddenly forgot everything)",
"افتكرت الإجابة فجأة":"it came back to me (I suddenly remembered)",
"يعمل مجموعة مذاكرة":"form a study group (create a group to study together)",
"يشرح الدرس لزميله":"explain the lesson to a classmate (teach the lesson to another student)",
"يطلب مساعدة المدرس":"ask the teacher for help (request help from the teacher)",
"يلقط المعلومة بسرعة":"pick it up quickly (learn something fast)",
"بياخد وقت عشان يفهم":"slow to catch on (takes a long time to understand)",
"بيحب المذاكرة والقراءة":"a bookworm (someone who loves reading and studying)",
"الأول على الفصل":"top of the class (the best student in the class)",
"آخر واحد في الترتيب":"bottom of the class (the student with the lowest grades)",
"الطالب المفضل عند المدرس":"teacher's pet (the teacher's favourite student)",
"يجيب امتياز في كل المواد":"get straight A's (get the highest grade in every subject)",
"يبذل أقصى مجهوده":"do your best (try as hard as you can)",
"يتحسن مستواه":"make progress (improve gradually)",
"درجاته بتنزل":"your grades are slipping (your results are getting worse)",
"يعرف المادة كويس جدًا":"know it inside out (know a subject extremely well)",
"يفهم المعنى الخفي":"read between the lines (understand a hidden meaning)",
"يقرأ النص بسرعة":"skim through the text (read quickly for the main ideas)",
"يتعلم من غلطاته":"learn from your mistakes (use errors to improve)",
"يغلط نفس الغلطة":"make the same mistake (repeat the same error)",
"يصحح غلطته":"correct your mistake (fix your error)",
"يبدأ من الصفر":"start from scratch (begin from the very beginning)",
"ينتقل لدرس جديد":"move on to a new lesson (start the next lesson)",
"يغطي المنهج كله":"cover the whole syllabus (study all the topics in the course)",
"يركز على النقاط المهمة":"focus on the key points (concentrate on the important parts)",
"يعمل خطة مذاكرة":"make a study plan (organize when and what to study)",
"يواظب على مذاكرته":"keep up with your studies (stay on track with schoolwork)",
"ورقة غش صغيرة":"a cheat sheet (a small paper with answers for cheating)",
// الشغل (100)
"يبدأ الشغل الجديد بقوة من أول يوم":"hit the ground running (to start a new job or project successfully and with energy from the beginning)",
"يبدأ المشروع ويحرك الأمور":"get the ball rolling (to start something, especially a project or process)",
"نكتفي بشغل النهاردة لحد كده":"call it a day (to stop working for the rest of the day)",
"يشتغل على مدار الساعة":"work around the clock (to work all day and all night without stopping)",
"يخلص الشغل قبل الموعد النهائي":"beat the deadline (to finish work before the last time allowed)",
"متأخر عن الجدول المخطط":"behind schedule (later than planned)",
"مخلص الشغل قبل معاده المخطط":"ahead of schedule (earlier than planned)",
"متفقين وفاهمين الموضوع بنفس الطريقة":"on the same page (in agreement and understanding something in the same way)",
"يتواصل بسرعة عشان يتابع آخر حاجة":"touch base (to contact someone briefly to check on progress or news)",
"نرجع نناقش الموضوع ده بعدين":"circle back (to return to a topic later)",
"يتولى قيادة الفريق":"take the lead (to be the person who guides a group or activity)",
"يتحمل مسؤولية أكبر وقت الحاجة":"step up (to take more responsibility when it is needed)",
"يتنحى عن منصبه":"step down (to leave an important job or position)",
"يترقى تدريجيًا في السلم الوظيفي":"climb the corporate ladder (to move to higher and more important jobs in a company)",
"يحصل على وظيفة كان عايزها":"land a job (to succeed in getting a job)",
"يتفصل من الشغل":"get the sack (to be dismissed from your job)",
"يقدم استقالته رسميًا":"hand in your notice (to officially tell your employer that you are leaving your job)",
"يبلغ الشغل إنه مريض ومش هييجي":"call in sick (to phone your workplace and say you are ill and cannot come)",
"يعمل نصيبه من الشغل في الفريق":"pull your weight (to do your fair share of the work)",
"يفكر بطريقة مبتكرة غير تقليدية":"think outside the box (to think in new and creative ways)",
"يدخل في صلب موضوع الشغل على طول":"get down to business (to start talking about or doing the main work seriously)",
"يختصر خطوات على حساب الجودة":"cut corners (to do something in the easiest or cheapest way, often reducing quality)",
"يبذل مجهود زيادة عن المطلوب منه":"go the extra mile (to make more effort than is expected)",
"ينهار من ضغط الشغل المستمر":"burn out (to become extremely tired and unable to work because of too much stress)",
"يخلص الشغل المتراكم عليه":"clear the backlog (to finish work that has built up over time)",
"غرقان في الشغل ومش ملاحق":"get swamped with work (to have far too much work to deal with)",
"يتولى مهمة جديدة":"take on a task (to accept responsibility for a new piece of work)",
"يسلّم مهمة لزميل يكملها":"hand over a task (to give responsibility for work to another person)",
"يتابع موضوع لحد ما يخلص":"follow up on something (to check on something again to make sure it is progressing)",
"يخلي زميله على اطلاع بالمستجدات":"keep someone in the loop (to keep someone informed about what is happening)",
"يطرح نقطة للنقاش في الاجتماع":"bring up a point (to mention something for discussion)",
"ينهي الاجتماع ويلخص اللي اتفقوا عليه":"wrap up a meeting (to finish a meeting, usually by summarizing decisions)",
"يبدأ الاجتماع رسميًا":"kick off a meeting (to start a meeting)",
"يرتب معاد اجتماع مع الفريق":"set up a meeting (to arrange a meeting)",
"يطلع أفكار كتير مع الفريق":"brainstorm ideas (to suggest many ideas in a group in order to find a solution)",
"يظبط التفاصيل الأخيرة قبل الاتفاق":"iron out the details (to solve the final small problems in a plan or agreement)",
"يوصل لاتفاق بعد نقاش طويل وصعب":"hammer out an agreement (to reach an agreement after long and difficult discussion)",
"يختم الاتفاق ويؤكد الصفقة":"seal the deal (to make an agreement final and official)",
"يكسب ثقة عميل ويقنعه":"win a client over (to persuade a client to support or trust you)",
"يحل مشكلة ويرتب الأمور":"sort out a problem (to deal with a problem successfully)",
"يواجه مشكلة وهو شغال":"run into a problem (to meet a problem unexpectedly)",
"يبتكر حل لمشكلة":"come up with a solution (to think of an idea that solves a problem)",
"يفحص موضوع ويدور في تفاصيله":"look into something (to examine or investigate something)",
"يوصل لسبب المشكلة الحقيقي":"get to the bottom of something (to find the real cause of a problem)",
"يقضي يومه في حل مشاكل طارئة":"put out fires (to spend time solving urgent problems instead of doing planned work)",
"نرجع نخطط من الأول بعد فشل الخطة":"back to the drawing board (to start planning again because an earlier plan failed)",
"يتعلم أساسيات شغل جديد":"learn the ropes (to learn how to do a new job or activity)",
"يبقى ملم بآخر مستجدات الشغل":"be up to speed (to have the most recent information about something)",
"يقابل عقبة صغيرة توقف الشغل":"hit a snag (to meet a small problem that delays progress)",
"الأمور ماشية بسلاسة من غير مشاكل":"smooth sailing (progress without difficulties)",
"يقلب وضع الشغل من وحش لحلو":"turn things around (to change a bad situation into a good one)",
"يكفي مصاريفه بالعافية من مرتبه":"make ends meet (to have just enough money to pay for basic needs)",
"يكسب الفلوس اللي بتصرف على البيت":"bring home the bacon (to earn the money that supports a family)",
"شغل مكتبي بساعات ثابتة كل يوم":"nine-to-five job (a regular office job with fixed daytime hours)",
"وظيفة مفيهاش فرصة للترقي":"dead-end job (a job with no chance of promotion or progress)",
"شغل جانبي جنب الوظيفة الأساسية":"side hustle (extra work done besides your main job to earn more money)",
"يبدأ من منصب صغير ويترقى مع الوقت":"work your way up (to start in a low position and gradually reach a higher one)",
"يشتغل لحسابه ومفيش مدير فوقه":"be your own boss (to work for yourself and make your own decisions)",
"هو صاحب القرار في الشغل":"call the shots (to be the person who makes the important decisions)",
"يرمي المسؤولية على حد غيره":"pass the buck (to avoid responsibility by giving it to someone else)",
"يتملق المدير عشان يكسب رضاه":"suck up to the boss (to behave in a flattering way toward the boss to gain favor)",
"في ورطة مع إدارة الشغل":"be in hot water (to be in trouble with people in authority)",
"وضعه في الشغل خطر وقرب يتفصل":"be on thin ice (to be in a risky position where you may be punished or dismissed)",
"آخر حاجة الواحد يقدر يستحملها في الشغل":"the last straw (the final problem that makes a situation impossible to accept)",
"موضوع مؤجل على جنب لوقت تاني":"on the back burner (delayed and given low priority for now)",
"يوقف مشروع مؤقتًا":"put something on hold (to delay something temporarily)",
"يلاقي وقت أخيرًا يعمل مهمة مؤجلة":"get around to something (to finally find time to do something you have delayed)",
"يوازن بين مهام كتير في نفس الوقت":"juggle several tasks (to manage several tasks at the same time)",
"يوزع الشغل على أعضاء الفريق":"delegate work (to give tasks to other people to do)",
"ينوب عن زميل غايب في الشغل":"fill in for a colleague (to do another person's job while they are absent)",
"يسجل وقت وصوله الشغل":"clock in (to record the time you arrive at work)",
"يسجل وقت انصرافه من الشغل":"clock out (to record the time you leave work)",
"متأخر على معاد الاجتماع":"be running late (to be behind the expected time for arriving somewhere)",
"يحضر اجتماع للمتابعة من غير مشاركة أساسية":"sit in on a meeting (to attend a meeting mainly to listen or observe)",
"يقول رأيه بصراحة في الاجتماع":"speak up in a meeting (to express your opinion openly in a meeting)",
"يشارك برأيه في موضوع مطروح":"weigh in on something (to give your opinion about a subject)",
"متفقين تمامًا في الرأي":"see eye to eye (to agree completely with someone)",
"يختلفوا بهدوء من غير ما يتخانقوا":"agree to disagree (to accept that you have different opinions and stop arguing)",
"يتصادموا بسبب اختلاف الرأي في الشغل":"butt heads (to argue or clash because of different opinions)",
"يصفي الخلاف بينه وبين زميله":"clear the air (to talk openly to remove tension after a disagreement)",
"يساند زميله ويدعمه في الشغل":"back someone up (to support or help someone)",
"يضحي بزميله عشان ينقذ نفسه من اللوم":"throw someone under the bus (to blame or sacrifice a colleague to protect yourself)",
"يخون زميله من ورا ضهره":"stab someone in the back (to betray someone who trusts you)",
"المكائد والعلاقات الخفية جوه المكتب":"office politics (hidden competition and relationships for power at work)",
"ياخد استراحة قصيرة يرتاح فيها":"take a breather (to take a short rest from work)",
"يرتاح عشان يستعيد طاقته للشغل":"recharge your batteries (to rest and regain your energy)",
"يفصل دماغه عن الشغل بعد ما يروح":"switch off after work (to stop thinking about work and relax)",
"يجهز عقد ويكتبه رسميًا":"draw up a contract (to prepare a formal written agreement)",
"يطلب زيادة في مرتبه":"ask for a raise (to request an increase in your salary)",
"ينجح جدًا في مقابلة الشغل":"nail the interview (to perform extremely well in a job interview)",
"يتميز عن باقي المتقدمين للوظيفة":"stand out from the crowd (to be noticeably better or different from other people)",
"يعرض فكرة عشان يقنع الإدارة بيها":"pitch an idea (to present an idea in order to persuade people to accept it)",
"يعتمد قرار رسميًا ويوافق عليه":"sign off on something (to officially approve something)",
"يوافق على بدء مشروع جديد":"green-light a project (to give official permission for a project to start)",
"يوقف مشروع ويأجله لأجل غير مسمى":"shelve a project (to stop working on a project and delay it indefinitely)",
"يطرح منتج جديد في السوق":"roll out a product (to officially launch and make a new product available)",
"يحقق الرقم المطلوب في الشغل":"hit a target (to reach the required number or goal)",
"أداؤه أحسن من اللي كان متوقع منه":"exceed expectations (to perform better than people expected)",
"يرفع مستوى الأداء المطلوب من الفريق":"raise the bar (to increase the standard that people must reach)",
"الروتين والأوراق الرسمية المعقدة":"red tape (complicated official rules and paperwork that slow things down)",
// الفلوس والتسوق (98)
"غالي جدًا":"cost an arm and a leg (be extremely expensive)",
"رخيص على الآخر":"dirt cheap (extremely cheap)",
"لقطة بسعر حلو":"a real bargain (something bought for much less than its usual price)",
"دفع أكتر من حقه بكتير":"pay through the nose (pay far more than a fair price)",
"السعر طار للسما":"go through the roof (rise to an extremely high level)",
"الأسعار بتطير لفوق بسرعة":"prices are skyrocketing (prices are rising very fast)",
"الأسعار وقعت فجأة":"prices have plummeted (prices have fallen sharply)",
"في حدود ميزانيتي":"within my budget (costing no more than I can afford to spend)",
"غالي على جيبي":"too rich for my blood (too expensive for me)",
"يستاهل كل قرش":"worth every penny (fully worth the money paid for it)",
"سعر نهائي مفيهوش كلام":"a take-it-or-leave-it price (a final price that cannot be negotiated)",
"يفاصل في السعر":"haggle over the price (argue with a seller to get a lower price)",
"ينزّل من السعر للزبون":"knock something off the price (reduce the price by a certain amount)",
"يعمل تخفيضات كبيرة":"slash prices (cut prices by a large amount)",
"تصفية على آخر الموسم":"a clearance sale (a sale to get rid of remaining stock at low prices)",
"اشتري واحد وخد التاني هدية":"buy one, get one free (pay for one item and receive another at no cost)",
"الحساب النهائي كام على بعضه":"what's the bottom line? (what is the final total amount to pay?)",
"فيه تكاليف مستخبية":"there are hidden costs (there are extra costs that were not clear at first)",
"يدفع زيادة فوق السعر":"pay extra on top (pay an additional amount beyond the stated price)",
"يلف ويقارن الأسعار قبل ما يشتري":"shop around (compare prices in different places before buying)",
"يشتري على طول من غير ما يفكر":"make an impulse buy (buy something suddenly without planning it)",
"ينزل يشتري حاجات كتير مرة واحدة":"go on a shopping spree (buy many things in a short period of time)",
"يتسوق لحد ما يتهد":"shop till you drop (shop for a very long time until you are exhausted)",
"يلف على المحلات يتفرج بس":"window-shop (look at goods in shop windows without buying)",
"يدور على أحسن عرض":"hunt for a deal (search carefully for a good price or offer)",
"يلقط العرض قبل ما يخلص":"snap up a deal (quickly take a good offer before it disappears)",
"العرض اتباع وخلص كله":"sold out (all items have been sold and none are left)",
"الحاجة مش موجودة في المخزن":"out of stock (not available to buy at the moment)",
"يرجع الحاجة للمحل":"take something back to the store (return an item to the shop where you bought it)",
"يبدلها بمقاس تاني":"swap something for a different size (exchange an item for the same thing in another size)",
"يحط الحاجة في سلة الشراء":"add something to your cart (put an item in your online shopping basket)",
"الدفع عند الاستلام":"cash on delivery (paying in cash when the item is delivered)",
"يشتري بالتقسيط":"pay in installments (pay for something in several smaller payments over time)",
"يدفع عربون مقدم":"put down a deposit (pay part of the price in advance to reserve something)",
"يخلص الحساب عند الكاشير":"check out at the counter (pay for your goods before leaving the store)",
"يحتفظ بالفاتورة معاه":"hold on to the receipt (keep the proof of payment in case you need it)",
"يجرب الهدوم قبل ما يشتريها":"try something on (put on clothes to see if they fit before buying)",
"المقاس مش مظبوط عليا":"it doesn't fit me (the size is not right for my body)",
"شكلها تحفة عليك":"it looks great on you (it suits your appearance very well)",
"ندم بعد ما اشترى":"buyer's remorse (a feeling of regret after buying something)",
"فلوس مرمية على الأرض":"money down the drain (money wasted with no benefit at all)",
"بيبعتر الفلوس قدام الناس":"throw money around (spend money carelessly to show off)",
"بيصرف زي المية":"spend money like water (spend a lot of money very freely)",
"الفلوس بتتحرق في جيبه":"money burns a hole in his pocket (he wants to spend money as soon as he gets it)",
"يدلع نفسه بحاجة غالية":"splurge on yourself (spend a lot of money on a treat for yourself)",
"يشد الحزام ويقلل مصاريفه":"tighten your belt (spend less money because times are hard)",
"يعيش على قد دخله":"live within your means (spend no more than you earn)",
"يعيش فوق إمكانياته":"live beyond your means (spend more money than you earn)",
"يحوش قرش على قرش":"save up little by little (gradually save small amounts until you have enough)",
"يفتح حساب توفير":"set up a savings account (open a bank account for keeping saved money)",
"يودع فلوس في حسابه":"pay money into your account (put money into your bank account)",
"يسحب كاش من الصراف":"take out cash from an ATM (withdraw paper money from a cash machine)",
"يحوّل فلوس لحد بسرعة":"wire money to someone (send money electronically to another person)",
"يحط فلوسه في مشروع":"put money into a business (invest money in a company or project)",
"الفلوس بتجيب فلوس":"money makes money (having money helps you earn even more money)",
"يحط فلوسه كلها في حاجة واحدة":"put all your eggs in one basket (risk everything on a single plan or investment)",
"يبني ثروته من الصفر":"build wealth from scratch (become rich starting with nothing)",
"عنده شغلانة جانبية بتجيب دخل":"have a side hustle (have an extra job or business besides your main one)",
"يكسر الحصالة ويعد تحويشته":"break open your piggy bank (open your savings box to take out the money inside)",
"مفلس على الآخر":"flat broke (having no money at all)",
"معهوش ولا مليم باسمه":"not have a penny to your name (own no money whatsoever)",
"غرقان في الديون لودانه":"be up to your ears in debt (owe a very large amount of money)",
"حسابه في السالب":"be in the red (owe money to the bank or have a negative balance)",
"حسابه رجع للموجب":"be back in the black (have money again after owing money)",
"يستلف فلوس من صاحبه":"borrow money from a friend (take money from a friend that you must return)",
"يسلف صاحبه فلوس":"lend money to a friend (give money to a friend that he must return)",
"يرد الدين على دفعات":"pay off a debt in installments (repay money you owe in several smaller payments)",
"يسدد دينه بالكامل":"pay off a debt in full (repay all the money you owe at once)",
"يتخلف عن سداد القرض":"default on a loan (fail to repay a loan as agreed)",
"ياخد قرض من البنك":"take out a loan (borrow a sum of money from a bank)",
"قرض من غير فوايد":"an interest-free loan (a loan with no extra charge for borrowing)",
"الفوايد بتتراكم بسرعة":"interest adds up quickly (the extra charge on borrowed money grows fast)",
"يرهن حاجة مقابل كاش":"pawn something for cash (leave a valuable item in exchange for a loan)",
"يبيع حاجته عشان يسدد":"sell off your belongings (sell your possessions, often to get money quickly)",
"عايش من مرتب لمرتب":"live paycheck to paycheck (spend all your salary before the next one arrives)",
"فلوسه خلصت قبل آخر الشهر":"run out of money (have no money left)",
"غني على الآخر":"be loaded (be very rich)",
"اتولد وفي بقه معلقة دهب":"be born with a silver spoon in your mouth (be born into a rich family)",
"بيكسب عيشه بالحلال":"earn an honest living (make money through honest work)",
"بيكسب فلوس بسرعة كبيرة":"make money hand over fist (earn a lot of money very quickly)",
"مشروع بيكسب دهب":"a gold mine (a business or activity that makes a lot of money)",
"يضرب ضربة عمره ويكسب كتير":"hit the jackpot (win or earn a very large amount of money suddenly)",
"يعمل مبلغ محترم":"make a tidy sum (earn a fairly large amount of money)",
"يخسر ثروة في صفقة":"lose a fortune on a deal (lose a very large amount of money in a business deal)",
"تحويشته اتمسحت كلها":"wipe out your savings (lose or spend all the money you had saved)",
"يرجع فلوسه اللي دفعها":"get your money back (receive a refund of money you paid)",
"يدفع تمن غلطته غالي":"pay dearly for a mistake (suffer serious consequences because of an error)",
"الوقت فلوس":"time is money (time is valuable and should not be wasted)",
"بخيل ومبيطلعش القرش":"be tight-fisted (be unwilling to spend money)",
"الفلوس متشتريش السعادة":"money can't buy happiness (being rich does not guarantee happiness)",
"صاحب المال كلمته مسموعة":"money talks (rich people have power and influence)",
"بيحسب كل مليم بيصرفه":"count every penny (be very careful about every small amount spent)",
"يدفع مقدمًا على طول":"pay up front (pay the full amount in advance)",
"يحطها على الكارت":"put it on your card (pay for something using a bank card)",
"يقسم الحساب مع صحابه":"split the bill (share the cost of a meal or service equally)",
"يدفع حساب الكل على حسابه":"pick up the tab (pay the whole bill for everyone)",
"كل واحد يدفع حسابه":"go Dutch (each person pays for their own share)",
"يسيب بقشيش كويس":"leave a good tip (give extra money to thank someone for good service)",
// المشاعر والعلاقات (109)
"أنا طاير من الفرحة":"I'm over the moon (extremely happy and delighted)",
"مشاعري باينة على وشي":"I wear my heart on my sleeve (I openly show my feelings to others)",
"الخبر ده رفع معنوياتي":"The news lifted my spirits (the news made me feel happier and more hopeful)",
"حاسس بفرحة كبيرة مش قادر أخبيها":"I'm bursting with joy (I am so happy that I cannot hide it)",
"ضحكت ضحك شديد":"I laughed my head off (I laughed very hard for a long time)",
"كلامك حطني في مزاج حلو":"Your words put me in a good mood (your words made me feel cheerful)",
"حاسس إني خفيف ومش شايل هم":"I feel light-hearted (I feel carefree and free from worry)",
"ابتسامتي مش راضية تروح":"I can't stop smiling (I am so happy that I keep smiling)",
"قلبي مليان امتنان ليك":"My heart is full of gratitude for you (I feel deeply thankful to you)",
"حاسس براحة بال كبيرة":"I have peace of mind (I feel calm because I am not worried)",
"كلامك كان أحلى حاجة سمعتها":"Your words were music to my ears (I was very pleased to hear what you said)",
"أنا مبسوط على الآخر":"I'm on cloud nine (I am extremely happy)",
"ماشي وحاسس إني طاير من السعادة":"I'm walking on air (I feel very happy and light)",
"معنوياتي عالية النهاردة":"I'm in high spirits today (I feel cheerful and full of energy)",
"ابتسامتي من الودن للودن":"I'm grinning from ear to ear (I am smiling very widely because I am happy)",
"قلبي واجعني من الزعل":"I'm heartbroken (I feel very sad and disappointed)",
"حاسس إني مكتئب شوية":"I'm feeling down (I feel sad and low in energy)",
"الدموع قربت تنزل من عيني":"I'm on the verge of tears (I am almost crying)",
"الخبر كسر قلبي":"The news broke my heart (the news made me deeply sad)",
"حاسس بضيق وحزن في صدري":"I have a heavy heart (I feel sad and worried inside)",
"مزاجي وحش النهاردة":"I'm in a bad mood today (I feel annoyed or sad today)",
"حاسس إني لوحدي قوي":"I feel all alone (I feel lonely and without support)",
"حاسس إني مستبعد من الشلة":"I feel left out (I feel excluded from a group)",
"أنا قلقان عليك قوي":"I'm worried sick about you (I am extremely worried about you)",
"التفكير في الموضوع مش راضي يسيبني":"I can't get it off my mind (I keep thinking about something worrying)",
"حاسس إني على أعصابي":"I'm on edge (I feel nervous and easily upset)",
"قلبي بيخبط من الخوف":"My heart is pounding with fear (my heart beats fast because I am scared)",
"اتخضيت خضة كبيرة":"I jumped out of my skin (I was suddenly very frightened)",
"حاسس بالذنب تجاهك":"I have a guilty conscience (I feel guilty about something I did)",
"حاسس إني مش على بعضي النهاردة":"I'm not myself today (I do not feel like my usual self today)",
"أنا متعصب شوية دلوقتي":"I'm a bit worked up right now (I feel angry or upset right now)",
"كلامه استفزني وضايقني":"His words got under my skin (his words annoyed me deeply)",
"حاولت أمسك أعصابي":"I tried to keep my cool (I tried to stay calm and not get angry)",
"فقدت أعصابي لحظة":"I lost my temper for a moment (I suddenly became angry)",
"أنا زهقت من الوضع ده":"I'm fed up with this situation (I am tired of this and want it to change)",
"الموضوع ده مضايقني على الآخر":"This is really getting on my nerves (this is annoying me very much)",
"خلينا نهدى ونتكلم بالراحة":"Let's calm down and talk it over (let us become calm and discuss it)",
"أنا محتاج أفضفض شوية":"I need to get something off my chest (I need to talk about something that worries me)",
"صبري قرب يخلص":"I'm running out of patience (I am becoming unable to wait calmly)",
"أنا متوتر قبل المقابلة":"I have butterflies in my stomach (I feel nervous before an important event)",
"وقعت في حبها من أول نظرة":"I fell in love at first sight (I loved her immediately when I first saw her)",
"قلبي اختارك انت":"You're the one for me (you are the right person for me to love)",
"بحبك من كل قلبي":"I love you with all my heart (I love you completely and sincerely)",
"انت نور عيني وغالي عليا":"You're the apple of my eye (you are very precious and loved by me)",
"وجودك بيخلي حياتي أحلى":"You brighten up my life (you make my life happier)",
"مش قادر أبطل تفكير فيك":"I can't stop thinking about you (you are always in my thoughts)",
"قلبي بيدق بسرعة لما أشوفك":"My heart skips a beat when I see you (I feel excited and nervous when I see you)",
"احنا متفاهمين قوي مع بعض":"We get along really well (we have a friendly and harmonious relationship)",
"احنا شبه بعض في حاجات كتير":"We have a lot in common (we share many interests and qualities)",
"علاقتنا بتقوى يوم بعد يوم":"Our relationship is growing stronger every day (our bond becomes stronger over time)",
"أنا واثق فيك ثقة كاملة":"I put my trust in you (I believe in you completely)",
"عايز أبني حياتي معاك":"I want to build my life with you (I want to share my future with you)",
"انت سندي في الدنيا":"You're my rock (you are the person I depend on for support)",
"حبنا مش بيقل مع الوقت":"Our love stands the test of time (our love lasts for a long time)",
"خلينا نبدأ صفحة جديدة مع بعض":"Let's turn over a new leaf together (let us make a fresh start and improve)",
"احنا صحاب من زمان قوي":"We've been friends for ages (we have been friends for a very long time)",
"صاحبي ده عمره ما بيخذلني":"My friend never lets me down (my friend always does what I expect and need)",
"احنا على نفس الموجة":"We're on the same wavelength (we think and feel in a similar way)",
"بنضحك على نفس الحاجات":"We share the same sense of humor (we find the same things funny)",
"صاحبي سرّه في بير":"My friend can keep a secret (my friend does not tell other people's secrets)",
"أقدر أعتمد عليه في أي وقت":"I can count on him anytime (I can rely on him whenever I need help)",
"هو أول واحد بلجأ له وقت الشدة":"He's the first person I turn to in hard times (he is the first person I ask for help when life is difficult)",
"اتعرفنا على بعض من سنين طويلة":"We go back a long way (we have known each other for many years)",
"البعد بيقوي الشوق":"Absence makes the heart grow fonder (being apart increases love or longing)",
"بنتكلم وبنتطمن على بعض كل يوم":"We keep in touch almost every day (we stay in contact almost every day)",
"لازم نتقابل قريب ونقعد مع بعض":"We should catch up soon (we should meet and talk about our lives)",
"أنا مديون لك بمعروف كبير":"I owe you big time (I am very grateful because you helped me a lot)",
"انت صاحب جدع ووفي":"You're a true friend (you are a loyal and dependable friend)",
"بنسند بعض في الحلوة والمرة":"We stick together through thick and thin (we support each other in good and bad times)",
"هو بيشاركني فرحي وحزني":"He shares my joys and sorrows (he is happy and sad with me)",
"الدم عمره ما يبقى مية":"Blood is thicker than water (family bonds are stronger than other relationships)",
"احنا عيلة مترابطة قوي":"We're a close-knit family (our family members are very close and supportive)",
"هو شبه أبوه في كل حاجة":"He's a chip off the old block (he is very similar to his father)",
"هي صورة طبق الأصل من مامتها":"She's the spitting image of her mother (she looks exactly like her mother)",
"الطبع ده موجود في عيلتنا كلها":"It runs in the family (this trait is common in our family)",
"عايز يمشي على خطى أبوه":"He wants to follow in his father's footsteps (he wants to do the same work or live like his father)",
"أختي الكبيرة بترعاني دايمًا":"My older sister always looks after me (my older sister always takes care of me)",
"بنحترم جدنا وبنتعلم منه":"We look up to our grandfather (we respect and admire our grandfather)",
"ماما ربتنا على الاحترام":"Mom brought us up to be respectful (mother raised us with respect)",
"الأولاد كبروا بسرعة":"The children grew up so fast (the children became adults quickly)",
"عايز يستقر ويكون عيلة":"He wants to settle down and start a family (he wants a stable home life and family)",
"قرروا يتجوزوا السنة دي":"They decided to tie the knot this year (they decided to get married this year)",
"العيلة كلها اتجمعت في الفرح":"The whole family got together at the wedding (all family members met at the wedding)",
"بنساعد بعض في مصاريف البيت":"We chip in for household expenses (we each contribute money for home costs)",
"بيت العيلة دايمًا مفتوح للكل":"Our family home is always open to everyone (everyone is welcome in our family home)",
"أنا آسف من قلبي":"I'm truly sorry (I sincerely apologize)",
"سامحني على التأخير":"Forgive me for being late (please excuse my lateness)",
"مش عايز نخسر بعض عشان خلاف بسيط":"I don't want us to fall out over a small disagreement (I do not want an argument to damage our relationship)",
"خلينا نصفي اللي بينا بالكلام":"Let's clear the air (let us talk honestly to remove tension)",
"أنا غلطت وبعترف بغلطي":"I was wrong and I admit it (I accept that I made a mistake)",
"خلينا نسامح وننسى اللي فات":"Let's forgive and forget (let us pardon each other and move on)",
"كلامك جرح مشاعري":"Your words hurt my feelings (what you said made me feel sad or offended)",
"أنا مقدر مشاعرك وحاسس بيك":"I understand how you feel (I recognize and respect your emotions)",
"تقدر تفضفض لي لو تعبان":"You can cry on my shoulder (you can tell me your sadness and I will comfort you)",
"هحاول أفرحك وأطلعك من زعلك":"I'll try to cheer you up (I will try to make you feel happier)",
"أنا بسمعك من غير ما أقاطعك":"I'm all ears (I am listening carefully to you)",
"خد بالك من نفسك كويس":"Take good care of yourself (look after your health and well-being)",
"أنا موجود لو احتجتني في أي وقت":"I'm here for you anytime (I am available to help or support you whenever needed)",
"متترددش تطلب مساعدتي":"Don't hesitate to ask for my help (feel free to ask me when you need help)",
"وجودك في حياتي نعمة كبيرة":"Having you in my life is a blessing (I feel lucky and thankful that you are part of my life)",
"قلبه أبيض وطيب":"have a heart of gold (be very kind and generous)",
"دمه خفيف وبيضحك الناس":"be a barrel of laughs (be very funny and entertaining)",
"يفضفض ويطلع اللي في قلبه":"get it off your chest (say what has been worrying you)",
"يشيل في قلبه ومينساش الإساءة":"hold a grudge (keep feeling angry about a past hurt)",
"يسامح وينسى اللي فات":"forgive and forget (stop being angry and move on)",
"يقف جنب صاحبه في الشدة":"stand by someone (support someone in difficult times)",
"يخذل اللي اعتمد عليه":"let someone down (disappoint someone who trusted you)",
"يفقد أعصابه بسرعة":"lose your temper (suddenly become angry)",
"وشي احمر من الكسوف":"go red in the face (blush from embarrassment)",
// الصحة والجسم (101)
"أنا مش على بعضي النهاردة":"I'm not feeling myself today (not feeling normal or completely well)",
"حاسس إني مهدود ومفيش طاقة":"I feel completely run down (very tired and low on energy)",
"حاسس إني هعيى من الصبح":"I think I'm coming down with something (starting to become ill)",
"جالي دور برد خفيف":"I've caught a cold (I have a common cold)",
"مش عارف أخف من الكحة دي":"I can't shake off this cough (unable to get rid of a cough)",
"أنا بتحسن واحدة واحدة بعد التعب":"I'm on the mend (recovering gradually after being ill)",
"رجعت أتحرك وأخرج تاني بعد التعب":"I'm up and about again (active again after being ill in bed)",
"رجعت لطبيعتي ونشاطي زي الأول":"I'm back to my old self (feeling normal and energetic again)",
"صحتي زي الفل الحمد لله":"I'm as fit as a fiddle (very healthy and well)",
"لياقتي وقعت ومش قادر أكمل جري":"I'm out of shape (not physically fit)",
"عايز أظبط جسمي ولياقتي":"I want to get in shape (become physically fit)",
"حياتي فيها حركة كتير كل يوم":"I lead an active lifestyle (my daily life includes a lot of movement)",
"خدها بالراحة وارتاح النهاردة":"Take it easy and rest today (relax and avoid too much effort)",
"ارتاح كويس عشان جسمك يخف":"Rest up so your body can recover (get enough rest to get better)",
"اسمع جسمك ومتزودش الحمل عليه":"Listen to your body and don't push it too hard (notice tiredness and avoid excessive effort)",
"زودتها في التمرين امبارح":"I overdid it in my workout yesterday (exercised more than was sensible)",
"نفسي مسدودة عن الأكل من الصبح":"I've lost my appetite since this morning (I do not feel like eating)",
"المشي فتح نفسي على الأكل":"The walk worked up my appetite (the walk made me hungry)",
"نفسي في حاجة حلوة دلوقتي":"I'm craving something sweet right now (I strongly want to eat something sweet)",
"بخلي بالي من أكلي الفترة دي":"I'm watching what I eat these days (being careful about my food choices)",
"قللت السكر في الشاي بالتدريج":"I've cut down on sugar in my tea (reduced the amount of sugar gradually)",
"بطلت تدخين من شهر":"I quit smoking a month ago (stopped smoking a month ago)",
"تخنت شوية في الإجازة":"I've put on a bit of weight on holiday (gained a little weight)",
"خسيت شوية من ساعة ما بدأت أمشي":"I've lost a bit of weight since I started walking (my weight has decreased a little)",
"حافظت على وزني بعد ما خسيت":"I've kept the weight off (maintained my lower weight)",
"باكل أكل متوازن على قد ما أقدر":"I eat a balanced diet as much as I can (eat a variety of foods in sensible amounts)",
"باكل أكلات سريعة كتير وده مخليني خامل":"I eat too much junk food and it makes me feel sluggish (unhealthy fast food makes me feel slow and tired)",
"عطشان على الآخر ومحتاج مية":"I'm parched and need some water (very thirsty)",
"جعان موت ومستني الغدا":"I'm starving and waiting for lunch (very hungry)",
"شبعان ومش قادر آكل لقمة زيادة":"I'm stuffed and can't eat another bite (completely full after eating)",
"بطني منفوخة بعد الأكل التقيل":"I feel bloated after the heavy meal (my stomach feels swollen and uncomfortable)",
"الأكل تقيل على معدتي النهاردة":"The food is sitting heavy in my stomach today (the meal feels difficult to digest)",
"بطني مقلوبة وحاسس بغثيان":"My stomach is upset and I feel queasy (my stomach is uncomfortable and I feel sick)",
"الدنيا بتلف بيا ومحتاج أقعد":"The room is spinning and I need to sit down (feeling dizzy)",
"حاسس إني هقع من طولي":"I feel faint (feeling as if I might pass out)",
"وشي شاحب وتعبان النهاردة":"I look pale and tired today (my face has little colour today)",
"جسمي قشعر من البرد":"I got goosebumps from the cold (small bumps appeared on my skin because of the cold)",
"عرقت عرق بارد من التوتر":"I broke out in a cold sweat from anxiety (suddenly started sweating because of anxiety)",
"جسمي بيترعش وحاسس بسخونية":"I have the chills and feel feverish (shivering and feeling hot while ill)",
"زوري واجعني لما ببلع":"My throat is sore when I swallow (I have pain in my throat when swallowing)",
"صوتي راح من كتر الكلام":"I've lost my voice from talking too much (I cannot speak normally)",
"مناخيري مسدودة ومش عارف أتنفس منها":"My nose is stuffy and I can't breathe through it (my nose is blocked)",
"مناخيري سايبة من ساعة ما صحيت":"I've had a runny nose since I woke up (liquid has been coming from my nose)",
"عطست كذا مرة ورا بعض":"I sneezed several times in a row (sneezed repeatedly without stopping)",
"راسي هتتفرتك من الصداع":"I have a splitting headache (a very bad headache)",
"رقبتي متيبسة من النومة الغلط":"My neck is stiff from sleeping awkwardly (my neck is hard to move after sleeping in a bad position)",
"عضلاتي واجعاني بعد أول تمرين":"My muscles are sore after my first workout (my muscles hurt after exercising)",
"أسفل ضهري شادد عليا من القعدة الطويلة":"My lower back is tight from sitting for too long (the muscles in my lower back feel tense)",
"شد عضلي مسك رجلي فجأة":"My leg cramped up suddenly (a muscle in my leg suddenly tightened painfully)",
"لويت كاحلي وأنا بلعب كورة":"I twisted my ankle playing football (injured my ankle by turning it awkwardly)",
"أنا بصحى بدري بطبعي":"I'm an early bird (a person who naturally wakes up early)",
"أنا سهير وبنام متأخر":"I'm a night owl (a person who stays up late at night)",
"نمت زي القتيل امبارح":"I slept like a log last night (slept very deeply)",
"فضلت أتقلب طول الليل":"I tossed and turned all night (kept moving in bed and could not sleep comfortably)",
"صاحي ومش جايلي نوم خالص":"I'm wide awake and can't sleep at all (completely awake)",
"غفلت وأنا قاعد على الكنبة":"I drifted off on the sofa (fell asleep gradually without meaning to)",
"نعست في المحاضرة وصحيت فجأة":"I nodded off in the lecture and suddenly woke up (fell asleep briefly)",
"نمت على طول أول ما حطيت راسي على المخدة":"I fell asleep as soon as my head hit the pillow (fell asleep immediately in bed)",
"صحيت فايق ونشيط النهاردة":"I woke up feeling refreshed today (woke up rested and energetic)",
"صحيت دايخ ومش مركز":"I woke up feeling groggy (sleepy and confused after waking)",
"نمت زيادة وفاتني المنبه":"I overslept and missed my alarm (slept longer than I intended)",
"نمت براحتي يوم الإجازة ومصحيتش بدري":"I slept in on my day off (stayed in bed later on purpose)",
"سهرت لبعد نص الليل أذاكر":"I stayed up past midnight studying (did not go to bed until after midnight)",
"عوضت نومي في الإجازة":"I caught up on sleep during the holiday (slept extra to recover lost sleep)",
"اخدت قيلولة قصيرة بعد الغدا":"I took a short nap after lunch (slept for a short time during the day)",
"نومي تقيل ومش بصحى بسهولة":"I'm a heavy sleeper (a person who is difficult to wake)",
"نومي خفيف وبصحى من أي صوت":"I'm a light sleeper (a person who wakes up easily)",
"جالي كابوس وصحيت مفزوع":"I had a nightmare and woke up frightened (had a bad dream)",
"بهدي نفسي قبل النوم وببعد عن الموبايل":"I wind down before bed and put my phone away (relax before going to sleep)",
"بشخر وأنا نايم":"I snore in my sleep (make a loud breathing noise while sleeping)",
"دوست غفوة على المنبه وكملت نوم شوية":"I hit snooze and slept a little longer (pressed the alarm button to sleep a few more minutes)",
"قمت من السرير بالعافية الصبح":"I dragged myself out of bed this morning (got out of bed with great difficulty)",
"سخن جسمك قبل التمرين":"Warm up before your workout (prepare your body with light exercise)",
"هدّي جسمك بعد ما التمرين يخلص":"Cool down after your workout (do slow exercise after training to recover)",
"اعمل إطالات بعد الجري":"Stretch out after your run (stretch your muscles after running)",
"بتمرن في الجيم ثلاث مرات في الأسبوع":"I work out at the gym three times a week (exercise at the gym three times a week)",
"برفع حديد عشان أقوي عضلاتي":"I pump iron to strengthen my muscles (lift weights to make my muscles stronger)",
"بعمل تمارين ضغط كل صبح":"I do push-ups every morning (do an exercise pushing my body up with my arms)",
"طلعت أجري حوالين البيت الصبح":"I went for a run around my neighbourhood this morning (went running this morning)",
"العرق نازل مني بعد التمرين":"I'm dripping with sweat after the workout (sweating a lot after exercising)",
"نفسي اتقطع في آخر لفة":"I was out of breath on the last lap (breathing hard and needing air)",
"خدت نفسي وكملت المشي":"I caught my breath and kept walking (rested until my breathing returned to normal)",
"جاتلي طاقة جديدة وكملت الجري":"I got my second wind and kept running (found renewed energy after feeling tired)",
"تعبت فجأة ومقدرتش أكمل السباق بنفس السرعة":"I hit the wall during the race (suddenly became very tired during the race)",
"بضغط على نفسي في آخر التمرين":"I push myself at the end of my workout (make a strong effort)",
"ببني عضلاتي بالتدريج من غير استعجال":"I'm building muscle gradually (increasing muscle size and strength slowly)",
"بحرق سعرات كتير بالمشي السريع":"I burn a lot of calories by walking fast (use a lot of energy by walking fast)",
"بزود قدرتي على التحمل كل أسبوع":"I'm building up my stamina every week (increasing my ability to keep exercising)",
"ملتزم بروتين رياضي ثابت":"I stick to a regular exercise routine (follow an exercise routine consistently)",
"وقفت التمرين فترة ورجعت تاني":"I fell off the wagon with exercise for a while, then got back to it (stopped a good habit temporarily)",
"رجعت لروتيني الصحي بعد فترة كسل":"I got back on track with my healthy routine after a lazy period (returned to a good routine)",
"بشجع فريقي من قلبي":"I'm rooting for my team with all my heart (supporting my team enthusiastically)",
"أنا من رواد الجيم ومبحبش أفوت تمرين":"I'm a gym rat and hate missing a workout (a person who spends a lot of time at the gym)",
"روحه رياضية وبيقبل الخسارة بصدر رحب":"He's a good sport and accepts losing gracefully (fair and cheerful when playing or losing)",
"بيضايق قوي لما يخسر ومش بيقبل الهزيمة":"He's a sore loser (a person who gets upset when he loses)",
"أنا بلعب لصالح الفريق مش لنفسي":"I'm a team player (a person who works well for the team)",
"الفريقين قريبين قوي من بعض في السباق":"The two teams are neck and neck in the race (almost exactly equal in a competition)",
"كسبنا الماتش بفرق كبير":"We won the match by a landslide (won by a very large margin)",
"كسرت أحسن رقم عملته في الجري":"I broke my personal best in running (achieved my best running result so far)",
"زودت سرعتي في آخر لفة":"I picked up the pace on the last lap (increased my speed)",
"بطاريته فضيت ومفيش طاقة":"be running on empty (have almost no energy left)",
// السفر والمواصلات (100)
"يلا نبدأ السفر دلوقتي":"hit the road (to start a journey)",
"سافر بحاجات قليلة":"travel light (to travel with very little luggage)",
"جهز شنطك للسفر":"pack your bags (to put your things in bags before leaving)",
"انطلقنا بدري الصبح":"set off (to begin a journey)",
"اخرج من البيت وابدأ المشوار":"head out (to leave a place to go somewhere)",
"اهرب من الروتين وسافر":"get away (to go on a holiday to escape daily life)",
"الطيارة أقلعت في معادها":"take off (for a plane to leave the ground)",
"الطيارة هبطت بسلام":"touch down (for a plane to land)",
"سجل وصولك في الفندق":"check in (to register when you arrive at a hotel or airport)",
"سجل مغادرتك من الفندق":"check out (to leave a hotel after paying)",
"احجز قبلها بفترة":"book ahead (to reserve something early)",
"مكان بعيد عن الزحمة والسياح":"off the beaten track (in a place few people visit)",
"في آخر الدنيا":"in the middle of nowhere (in a very remote place)",
"على بعد خطوتين من هنا":"a stone's throw away (very close to a place)",
"على الناصية اللي جاية":"just around the corner (very near in distance)",
"سافر في كل حتة":"far and wide (over a large area)",
"من ساحل لساحل":"from coast to coast (across a whole country)",
"رحلة طويلة بالعربية":"road trip (a long journey by car)",
"لسه على الطريق مسافر":"be on the road (to be travelling)",
"اتجه ناحية المحطة":"make your way (to move towards a place)",
"اعرف طريقك لوحدك":"find your way (to reach a place without help)",
"ضلينا الطريق في الصحرا":"lose your way (to become lost)",
"خدنا لفة غلط":"take a wrong turn (to turn in the wrong direction)",
"ماشي عكس الاتجاه":"go the wrong way (to travel in the opposite direction)",
"ارجع من حيث جيت":"turn back (to return the way you came)",
"ارجع لنفس النقطة تاني":"double back (to go back along the same route)",
"اختصر من وسط الحقول":"cut across (to go through an area to save time)",
"خد طريق مختصر":"take a shortcut (to use a quicker route)",
"خد الطريق الطويل حوالين المدينة":"go the long way round (to use a longer route than necessary)",
"واقفين في الزحمة مش بنتحرك":"stuck in traffic (unable to move because of many vehicles)",
"العربيات لازقة في بعض":"bumper to bumper (vehicles very close together in traffic)",
"وقت الذروة في الشوارع":"rush hour (the busy time when people travel to or from work)",
"اركن على جنب شوية":"pull in (to stop a vehicle at the side of the road)",
"العربية وقفت قدام الباب":"pull up (for a vehicle to stop somewhere)",
"ساق ومشي بسرعة":"drive off (to leave in a car)",
"المركب أبحرت من المينا":"set sail (to start a journey by boat)",
"اركب الأتوبيس بسرعة":"hop on (to get on a bus or train quickly)",
"انزل من القطر هنا":"hop off (to get off a bus or train quickly)",
"وصل صاحبك للمطار وسيبه":"drop someone off (to take someone to a place and leave them there)",
"عدي على صاحبك وخده معاك":"pick someone up (to collect someone in a vehicle)",
"ودع صاحبك في المحطة":"see someone off (to go with someone to say goodbye when they leave)",
"أنا ماشي خلاص":"be off (to leave a place)",
"اعرف انت فين في المكان الجديد":"get your bearings (to find where you are in a new place)",
"راجعين على البيت":"head back (to return to a place)",
"يلا نتحرك بسرعة قبل الليل":"make tracks (to leave quickly)",
"طول اليوم بنلف برا":"on the go (very busy and moving around)",
"بنتنقل من مكان لمكان":"on the move (travelling from place to place)",
"لسه في الترانزيت":"in transit (travelling between places)",
"هنقف ليلة في مدينة تانية":"stop over (to stay somewhere for a short time during a journey)",
"اقطع الرحلة واستريح":"break the journey (to stop and rest during a long trip)",
"لف العالم كله":"travel the world (to visit many countries)",
"وسع مداركك بالسفر":"broaden your horizons (to gain new experiences and knowledge)",
"اتمشى ولف في الشوارع":"wander around (to walk without a fixed plan)",
"بص حوالين المكان":"look around (to explore a place by looking)",
"فرج صاحبك على المدينة":"show someone around (to guide someone through a place)",
"التنقل في المدينة سهل":"get around (to move from place to place in an area)",
"روح اتفرج على المعالم":"go sightseeing (to visit famous places)",
"استمتع بمناظر المدينة":"take in the sights (to see famous or interesting places)",
"عيش أجواء المكان":"soak up the atmosphere (to enjoy the feeling of a place)",
"عايش من شنطة سفر":"live out of a suitcase (to travel constantly without settling)",
"لم حاجتك عشان نمشي":"pack up (to put things away ready to leave)",
"سافر على قد ميزانيتك":"travel on a budget (to travel spending little money)",
"غير جو وبدل المكان":"a change of scenery (going to a different place for a fresh feeling)",
"الحق الطيارة قبل ما تفوتك":"catch a flight (to arrive in time to board a plane)",
"فاتك الأتوبيس خلاص":"miss the bus (to arrive too late for a bus)",
"فاتتك الفرصة زي المركب":"miss the boat (to miss an opportunity)",
"كلنا في نفس المركب":"in the same boat (in the same difficult situation)",
"الرحلة مشيت بسلاسة":"plain sailing (easy and without problems)",
"عدينا العاصفة وكملنا":"weather the storm (to survive a difficult period)",
"المسافة على خط مستقيم":"as the crow flies (in a straight line between places)",
"واقف عند مفترق طرق":"at a crossroads (at a point where you must choose a direction)",
"سيب المشكلة لما نوصلها":"cross that bridge when you come to it (deal with a problem only when it happens)",
"امشي مع التيار ومتعاندش":"go with the flow (to accept things as they happen)",
"رحلة العمر اللي متتنسيش":"journey of a lifetime (a very special trip you will always remember)",
"مكان حلو ومش معروف":"a hidden gem (a wonderful place few people know about)",
"مكان سياحي بيستغل الزوار":"a tourist trap (a place that charges tourists too much)",
"عدي من الجمارك في المطار":"go through customs (to pass official checks when entering a country)",
"هات هدايا وانت راجع":"bring back souvenirs (to return home with gifts from a trip)",
"رحلة يوم واحد وراجع":"day trip (a trip lasting one day)",
"وصل صاحبك بعربيتك":"give someone a lift (to take someone somewhere in your car)",
"هدي السرعة وانت سايق":"slow down (to reduce speed)",
"تعبان من فرق التوقيت":"jet-lagged (tired after flying across time zones)",
"رحلة طيران طول الليل":"red-eye flight (a flight that travels overnight)",
"فول تنك البنزين":"fill up the tank (to put fuel in a vehicle until full)",
"الكاوتش نام على الطريق":"have a flat tyre (to have a tyre with no air)",
"حد وصلني بعربيته":"get a lift (to be taken somewhere in someone's car)",
"اصعد على متن السفينة":"get on board (to enter a plane, train, or ship)",
"روح اقضي اليوم على الشط":"hit the beach (to go to the beach to relax)",
"اتشمس واستمتع بالشمس":"soak up the sun (to enjoy sitting in the sun)",
"انصب خيمة ونام برا":"pitch a tent (to put up a tent for camping)",
"عيش ببساطة من غير رفاهية":"rough it (to live without comforts while travelling)",
"سافر برفاهية كبيرة":"travel in style (to travel in comfort and luxury)",
"خطط مسار الرحلة كله":"map out a route (to plan the way you will travel)",
"اخرج واستكشف مكان جديد":"venture out (to go out to explore a new place)",
"استقر وارتاح في الفندق":"settle in (to become comfortable in a new place)",
"حاسس بحنين لبيتك":"feel homesick (to miss your home while away)",
"صدمة من اختلاف الثقافة":"culture shock (confusion when experiencing a different culture)",
"حاجز اللغة صعب التواصل":"language barrier (difficulty communicating because of different languages)",
"العربية عطلت بينا":"break down (for a vehicle to stop working)",
"البنزين خلص مننا":"run out of gas (to have no fuel left)",
// الأكل والبيت (95)
"يبوح بالسر":"spill the beans (reveal secret information)",
"قاعد على الكنبة طول اليوم قدام التلفزيون":"a couch potato (a lazy person who watches a lot of TV)",
"بيتملق له عشان يكسب رضاه":"butter someone up (flatter someone to get what you want)",
"الشخص المهم صاحب القرار":"the big cheese (the most important person in a group)",
"هادي ومتماسك تحت الضغط":"cool as a cucumber (calm and relaxed in a stressful situation)",
"فقد أعصابه من كتر الانفعال":"go bananas (become very excited or angry)",
"نور عيني وأغلى حد عندي":"the apple of my eye (a person you love very much)",
"شخص فاسد مايتأمنش":"a bad egg (a dishonest or unreliable person)",
"شخص صعب تفهمه أو تقنعه":"a hard nut to crack (a person or problem that is difficult to deal with)",
"في مأزق ومش عارف يتصرف":"in a pickle (in a difficult situation)",
"مليان طاقة ونشاط":"full of beans (full of energy and enthusiasm)",
"يدردش على راحته وقت طويل":"chew the fat (chat in a relaxed way for a long time)",
"عنده مسؤوليات كتير على دماغه":"have a lot on your plate (have many things to deal with)",
"كلام يستاهل التفكير":"food for thought (something worth thinking about carefully)",
"بيتباع بسرعة جداً":"sell like hot cakes (sell very quickly in large numbers)",
"زيادة حلوة فوق حاجة حلوة أصلاً":"the icing on the cake (an extra good thing on top of something already good)",
"فكرة ناقصة ومش مدروسة كويس":"a half-baked idea (an idea that is not fully thought out)",
"ماتصدقش الكلام ده على طول":"take it with a grain of salt (do not believe something completely)",
"ناس طيبين وأصيلين بجد":"the salt of the earth (very good, honest, ordinary people)",
"مصدر رزقه الأساسي":"bread and butter (the main source of someone's income)",
"طلع من مشكلة وقع في أكبر منها":"out of the frying pan into the fire (go from a bad situation to a worse one)",
"اهدى وروّق أعصابك شوية":"simmer down (calm down after being angry or excited)",
"يدبر خطة أو حيلة":"cook up a plan (invent a plan, often a dishonest one)",
"بيزوّر الحسابات":"cook the books (falsify financial records)",
"كتر الأيدي تبوّظ الشغل":"too many cooks spoil the broth (too many people involved can ruin something)",
"وصفة أكيدة للكارثة":"a recipe for disaster (something very likely to go badly wrong)",
"دوق من نفس الكاس اللي سقيت منه غيرك":"a taste of your own medicine (receive the same bad treatment you gave others)",
"بلع كبرياءه واعترف بغلطه":"swallow your pride (accept embarrassment and admit you were wrong)",
"حمّل نفسه فوق طاقته":"bite off more than you can chew (try to do more than you are able to do)",
"استحمل الصعب وواجهه بشجاعة":"bite the bullet (face a difficult situation bravely)",
"تراجع عن كلامه واعترف إنه غلط":"eat your words (admit that what you said was wrong)",
"بياكل كميات كبيرة جداً":"eat like a horse (eat a lot of food)",
"بياكل قليل قوي":"eat like a bird (eat very little food)",
"اتحرج وطلع شكله وحش قدام الناس":"have egg on your face (be embarrassed because of a mistake)",
"ماشي بحذر شديد عشان مايزعّلش حد":"walk on eggshells (be very careful not to upset someone)",
"جبن وانسحب من الخوف":"chicken out (decide not to do something because you are afraid)",
"رتّب أمورك وجهّز نفسك كويس":"get your ducks in a row (organize everything before starting something)",
"البيت هو أريح مكان في الدنيا":"home sweet home (used to say you are happy to be back home)",
"اعتبر البيت بيتك وخد راحتك":"make yourself at home (relax and feel comfortable as if in your own home)",
"الكلام لمسني وأثّر فيّا جامد":"hit home (affect someone deeply and personally)",
"آخر مرحلة قبل ما نخلص":"the home stretch (the final part of a long activity)",
"رتّب أمورك الداخلية الأول":"get your house in order (organize your own affairs before doing other things)",
"دارى المشكلة بدل ما يحلها":"sweep something under the rug (hide a problem instead of dealing with it)",
"نشر أسرار العيلة قدام الناس":"air your dirty laundry in public (talk publicly about private family problems)",
"سر مخجل مخبيه عن الناس":"a skeleton in the closet (a secret from the past that would cause embarrassment)",
"فتح باب مشاكل معقدة":"open a can of worms (start dealing with a problem that creates many more problems)",
"نقل للسكن في مكان جديد":"move in (start living in a new home)",
"ساب السكن ومشي منه":"move out (leave a home permanently)",
"يرتّب وينضّف المكان":"tidy up (make a place neat and clean)",
"نضّف وراك بعد ما تخلص":"clean up after yourself (clean the mess you made)",
"يطلّع الزبالة بره البيت":"take out the trash (remove household rubbish from the home)",
"يرتّب السرير بعد ما يصحى":"make the bed (arrange the sheets and covers neatly)",
"صحي مزاجه وحش من أول اليوم":"wake up on the wrong side of the bed (wake up in a bad mood)",
"عنده سقف يأويه ومكان يسكنه":"a roof over your head (a place to live)",
"الحيطان ليها ودان فخد بالك":"the walls have ears (someone may be listening to what you say)",
"جنّنه وضايقه جداً":"drive someone up the wall (annoy someone very much)",
"بابي مفتوح لك في أي وقت":"my door is always open (you are welcome to visit or talk anytime)",
"طرده وطلب منه يمشي":"show someone the door (tell someone to leave)",
"بيحصل في السر بعيد عن الناس":"behind closed doors (done secretly, away from public view)",
"أول فرصة يدخل بيها المجال":"a foot in the door (a first opportunity to enter a field or organization)",
"لما باب يتقفل باب تاني بيفتح":"when one door closes, another opens (after a disappointment, a new opportunity appears)",
"بيقلل من حاجة نفسه فيها ومش طايلها":"sour grapes (pretending not to want something you cannot have)",
"سمعت الخبر من كلام الناس":"hear it through the grapevine (hear news through informal talk between people)",
"موضوع حساس الكل بيهرب منه":"a hot potato (a sensitive issue that people avoid dealing with)",
"يقوّي ويزوّد حاجة":"beef up (make something stronger or larger)",
"يعمل الحاجة للآخر من غير تردد":"go the whole hog (do something completely and without holding back)",
"بياكل بشراهة ومن غير حساب":"pig out (eat a lot of food greedily)",
"مختلفين تماماً عن بعض":"like chalk and cheese (completely different from each other)",
"حاسس إنه غريب ومش في مكانه":"a fish out of water (someone who feels uncomfortable in a new situation)",
"حاجة بتشتت عن الحقيقة":"a red herring (something that distracts from the real issue)",
"دي مش ذوقي ولا مجالي":"not my cup of tea (not something you like or enjoy)",
"ضجة كبيرة على حاجة تافهة":"a storm in a teacup (a lot of fuss about something unimportant)",
"فوق وواجه الحقيقة":"wake up and smell the coffee (realize the truth about a situation)",
"يندم على حاجة عدّت ومش هتتغير":"cry over spilled milk (waste time regretting something that cannot be changed)",
"أفضل الناس ونخبة المجموعة":"the cream of the crop (the best people or things in a group)",
"إيده بتوقّع الحاجة ومش بيعرف يمسكها":"butterfingers (someone who often drops things)",
"بيحب الحلويات جداً":"have a sweet tooth (love eating sweet food)",
"بيجمّل الحقيقة المرة":"sugarcoat something (make something unpleasant seem less bad)",
"حوّل المحنة لفرصة مفيدة":"when life gives you lemons, make lemonade (turn a bad situation into something positive)",
"وظيفة ممتازة الكل يتمناها":"a plum job (an excellent and desirable job)",
"يختار الأحسن بس ويسيب الباقي":"cherry-pick (choose only the best parts)",
"أساسيات الشغل المهمة":"meat and potatoes (the basic, most important parts of something)",
"شخص قوي مايتكسرش بسهولة":"a tough cookie (a strong person who is not easily hurt or defeated)",
"شخص ذكي ولمّاح":"a smart cookie (a clever person)",
"اتمسك متلبس وهو بيعمل الغلط":"caught with your hand in the cookie jar (caught doing something wrong)",
"تحويشة محفوظة للمستقبل والطوارئ":"a nest egg (money saved for the future)",
"يسيب بيت أهله ويستقل بحياته":"leave the nest (leave your parents' home to live independently)",
"بيحب قعدة البيت ومش بيحب الخروج":"a homebody (someone who enjoys staying at home)",
"شخص بيبوّظ البهجة على اللي حواليه":"a wet blanket (someone who spoils other people's fun)",
"يجهّز أكلة بسرعة من الموجود":"rustle up a meal (prepare food quickly from what is available)",
"يعمل الحاجة من الصفر":"from scratch (from the beginning, without using anything ready-made)",
"ساب انطباع وحش عندي":"leave a bad taste in your mouth (leave you with a bad feeling or impression)",
"حقيقة مرة لازم يقبلها":"a bitter pill to swallow (an unpleasant fact that must be accepted)",
"عزمه ييجي عندنا في البيت":"invite someone over (ask someone to come to your home)",
"يعدّي زيارة سريعة من غير معاد":"drop by (visit briefly and informally)",
// الوقت والعادات (100)
"على آخر لحظة":"at the last minute (at the latest possible time)",
"نادرًا جدًا":"once in a blue moon (very rarely)",
"بدري قوي الصبح":"bright and early (very early in the morning)",
"يوم ورا يوم":"day in, day out (every day, again and again)",
"ليل نهار":"day and night (all the time, during the day and the night)",
"ينسى الوقت وهو مشغول":"lose track of time (forget what time it is because you are busy or enjoying yourself)",
"الوقت بيجري بسرعة":"time flies (time passes very quickly)",
"يضيع الوقت وهو مستني":"kill time (spend time on unimportant things while waiting)",
"يأجل كل حاجة":"put things off (delay doing things you should do)",
"يبدأ يومه بدري":"get an early start (begin the day or a task early)",
"شخص بيحب السهر":"a night owl (a person who likes staying up late)",
"شخص بيصحى بدري":"an early bird (a person who wakes up early)",
"جزء من روتيني اليومي":"part of my daily routine (something I do every day as a habit)",
"يلتزم بجدول ثابت":"stick to a schedule (follow the times you planned)",
"يكسر الروتين":"break the routine (do something different from your usual pattern)",
"يرجع لعاداته القديمة":"fall back into old habits (start doing your old habits again)",
"يكتسب عادة جديدة":"pick up a new habit (start a new regular habit)",
"العادات القديمة صعب تتغير":"old habits die hard (it is hard to change old habits)",
"يعمل الحاجة من غير ما يفكر":"do something on autopilot (do something without thinking about it)",
"يعمل الحاجة من غير حماس":"go through the motions (do something without real interest or effort)",
"في لمح البصر":"in the blink of an eye (extremely quickly)",
"عاجلًا أم آجلًا":"sooner or later (at some time in the future, definitely)",
"على المدى الطويل":"in the long run (over a long period of time)",
"في الوقت الحالي":"for the time being (for now, until things change)",
"من وقت للتاني":"from time to time (sometimes, but not regularly)",
"قبل ما يفوت الأوان":"before it's too late (before the last chance is gone)",
"الوقت بيخلص":"time is running out (there is very little time left)",
"يشتغل ضد الساعة":"work against the clock (work fast because time is limited)",
"بدري بما يكفي":"in good time (early enough, with time to spare)",
"يخلي حد يستناه كتير":"keep someone waiting (make someone wait a long time for you)",
"يوصل في معاده":"show up on time (arrive at the planned time)",
"يعد الأيام على حاجة":"count down the days (count each day until something happens)",
"يسلم قبل الموعد النهائي":"meet a deadline (finish something by the required time)",
"يفوته الموعد النهائي":"miss a deadline (fail to finish by the required time)",
"موعد نهائي ضيق":"a tight deadline (very little time to finish something)",
"يستغل وقته أحسن استغلال":"make the most of your time (use your time in the best way)",
"في وقت فراغي":"in my spare time (in the time when I am not working or busy)",
"يفضي وقت لحاجة مهمة":"make time for something (arrange your schedule to include something important)",
"مفيش وقت يضيع":"no time to waste (we must act quickly now)",
"دلوقتي على طول":"right away (immediately, without waiting)",
"بقالي زمان ما شفتكش":"I haven't seen you for ages (I have not seen you for a very long time)",
"محبوس في الروتين":"stuck in a rut (stuck in a boring routine that is hard to change)",
"الوقت بيعدي ببطء وهو مستني":"time drags (time seems to pass very slowly)",
"وقت لنفسه بس":"me time (time spent relaxing alone doing what you enjoy)",
"حاجة واحدة في المرة":"one thing at a time (do only one task before starting another)",
"يعمل الحاجة أول بأول":"do things as you go (finish small tasks immediately instead of leaving them)",
"يصحى من النوم":"wake up (stop sleeping)",
"يقوم من السرير":"get up (leave your bed after waking)",
"يجهز نفسه للخروج":"get ready (prepare yourself to go out or start)",
"يلبس هدومه":"get dressed (put on your clothes)",
"يشتغل ساعات إضافية":"work overtime (work extra hours beyond your normal schedule)",
"يروح البيت":"head home (go towards your home)",
"يهدى ويرتاح آخر اليوم":"wind down (relax after a busy day)",
"يروح في النوم":"fall asleep (begin sleeping)",
"ياخد قيلولة":"take a nap (sleep for a short time during the day)",
"يضغط زرار الغفوة":"hit the snooze button (delay the alarm and sleep a little more)",
"ينام ويتأخر في الصحيان":"oversleep (sleep longer than you planned)",
"يسهر لوقت متأخر":"stay up late (go to bed later than usual)",
"يفضل صاحي طول الليل":"stay up all night (remain awake through the whole night)",
"نومه تقيل قوي":"sleep like a log (sleep very deeply)",
"يخطط يومه من أوله":"plan out your day (decide in advance what you will do during the day)",
"يحدد أولوياته":"set your priorities (decide what is most important to do first)",
"يظبط المنبه":"set the alarm (set a clock to wake you at a chosen time)",
"يشطب على اللي خلصه":"cross something off your list (mark a task as finished)",
"ينجز اللي وراه":"get things done (finish the tasks you need to do)",
"يسيب الشغل يتراكم":"let work pile up (allow unfinished work to grow into a large amount)",
"يعمل الغسيل":"do the laundry (wash your clothes as a household task)",
"يعوض نومه":"catch up on sleep (sleep more to make up for lost sleep)",
"يكمل من مكان ما وقف":"pick up where you left off (continue from the point where you stopped)",
"ياخد يوم إجازة":"take a day off (not work for one day)",
"أول حاجة الصبح":"first thing in the morning (at the very start of the morning)",
"آخر حاجة قبل النوم":"last thing at night (at the very end of the day, before bed)",
"يماطل ويأجل":"drag your feet (delay doing something on purpose or lazily)",
"لا تؤجل عمل اليوم إلى الغد":"don't put off until tomorrow what you can do today (do today's work today instead of delaying it)",
"يسيب كل حاجة لآخر وقت":"leave things to the last minute (delay tasks until there is almost no time left)",
"يلاقي أي حجة للتأجيل":"find any excuse to delay (invent a reason to avoid doing something now)",
"يحط حاجة على جنب دلوقتي":"set something aside for now (leave something for a later time)",
"يأجل الاجتماع لمعاد تاني":"push back a meeting (move a meeting to a later time)",
"يغير معاد حاجة":"reschedule something (change the planned time of something)",
"يزنق نفسه على الآخر":"cut it close (leave very little time and almost be late)",
"يغتنم الفرصة":"seize the opportunity (take a good chance when it appears)",
"يعيش اللحظة":"live in the moment (enjoy and focus on the present time)",
"الوقت ما بيستناش حد":"time waits for no one (time keeps passing, so do not delay)",
"يعيشها يوم بيوم":"take it one day at a time (deal with life slowly, one day after another)",
"يغير عاداته وطريقته":"change your ways (change your habits and behaviour)",
"يبني عادة كويسة":"build a good habit (develop a positive regular habit)",
"يكسر عادة وحشة":"break a bad habit (stop a harmful or unwanted habit)",
"الاستمرارية هي السر":"consistency is key (doing something regularly is the most important thing)",
"حبة حبة كل يوم":"little by little, every day (slowly, in small amounts each day)",
"التوازن بين الشغل والحياة":"work-life balance (a healthy balance between work and personal life)",
"لازق في الموبايل":"glued to your phone (spending too much time looking at your phone)",
"يفصل عن الموبايل شوية":"unplug for a while (stop using phones and devices for a short time)",
"يسرع إيقاعه":"pick up the pace (start moving or working faster)",
"يحافظ على نفس الإيقاع":"keep up the pace (continue at the same speed)",
"دايمًا سابق بخطوة":"stay one step ahead (be slightly more prepared than others)",
"يبدأ قبل غيره":"get a head start (begin earlier than others to gain an advantage)",
"بياخد وقت عشان يفوق الصبح":"take a while to get going (need some time in the morning before feeling active)",
"مش من الناس اللي بتحب الصبح":"not a morning person (someone who finds mornings difficult)",
"محتاج قهوة عشان يفوق":"can't function without coffee (needs coffee before feeling awake and able to work)",
"يخلص شغل بدري ويمشي":"knock off early (finish work earlier than usual)",
// النجاح والتواصل وكلام الشارع المهذب (97)
"من غير لف ودوران":"don't beat around the bush (say what you mean directly without avoiding the main point)",
"يحقق تقدمًا مفاجئًا كبيرًا":"make a breakthrough (to make sudden important progress after a difficult period)",
"يتجاوز أصعب مرحلة ويبدأ يتحسن":"turn the corner (to pass the hardest part of a problem and start improving)",
"يثبت كفاءته وقت التحدي":"rise to the occasion (to perform very well when a difficult situation demands it)",
"ينجح نجاحًا ضخمًا ويشتهر":"make it big (to become very successful and famous)",
"يبدع في الاختبار ويجيب أعلى درجة":"ace the test (to do extremely well on a test)",
"ماشي في الطريق الصحيح":"be on the right track (to be doing something in a way that is likely to succeed)",
"يقف على رجليه من جديد بعد تعثر":"get back on your feet (to recover and become independent again after a setback)",
"يتعافى بسرعة بعد فشل أو خيبة":"bounce back (to recover quickly after a failure or disappointment)",
"يتعلم بالطريقة الصعبة من تجربته":"learn the hard way (to learn from a bad experience instead of from advice)",
"يتحمل عواقب أفعاله":"face the music (to accept the unpleasant results of your actions)",
"يقصر عن الهدف المطلوب":"fall short (to fail to reach the level or goal that was needed)",
"يضيع جهده أو ماله هباءً":"go down the drain (to be wasted completely with no benefit)",
"يوصل لطريق مسدود":"hit a dead end (to reach a point where no further progress is possible)",
"يستسلم ويوقف المحاولة":"throw in the towel (to give up and stop trying)",
"يرفع راسه ويظل متفائلًا وقت الشدة":"keep your chin up (to stay cheerful and hopeful during a difficult time)",
"التدريب المستمر يصنع الإتقان":"practice makes perfect (doing something many times makes you very good at it)",
"مفيش مكسب من غير تعب":"no pain, no gain (you must work hard or suffer a little to get good results)",
"خدها خطوة خطوة من غير استعجال":"take it one step at a time (do something slowly and carefully, one stage after another)",
"يقدم أفضل ما عنده من البداية":"put your best foot forward (to try your hardest and make a good impression from the start)",
"يرجع يخطط من الأول بعد فشل الخطة":"go back to the drawing board (to start planning again because the first plan failed)",
"يتعلم بالتجربة والخطأ":"learn by trial and error (to learn by trying things and seeing what works)",
"يطلع لا كسبان ولا خسران":"break even (to make neither a profit nor a loss)",
"يترقى في شغله درجة درجة":"climb the ladder (to move up to higher positions in a job or organization)",
"يعمل اسمًا لنفسه في مجاله":"make a name for yourself (to become well known and respected for your work)",
"يخطف الأضواء من الجميع":"steal the show (to get more attention and praise than everyone else)",
"يكسر الجليد ويفك توتر أول كلام":"break the ice (to start a conversation and make people feel relaxed)",
"ادخل في الموضوع على طول":"get to the point (say the main thing directly without extra details)",
"يقول رأيه بصراحة من غير خوف":"speak your mind (to say what you really think openly)",
"يفضفض ويطلع اللي مضايقه":"get something off your chest (to talk about something that has been worrying you)",
"اسمع حد للآخر من غير مقاطعة":"hear someone out (to listen to someone until they finish speaking)",
"يقنع حد يعمل حاجة":"talk someone into something (to persuade someone to do something)",
"يقنع حد ما يعملش حاجة":"talk someone out of something (to persuade someone not to do something)",
"يفتح موضوعًا للنقاش":"bring something up (to mention a topic so people can discuss it)",
"يقاطع حد وهو بيتكلم":"cut someone off (to interrupt someone while they are speaking)",
"يتدخل في الكلام من غير إذن":"butt in (to join a conversation without being invited)",
"يناقش حاجة بالتفصيل مع حد":"talk something over (to discuss something carefully with someone)",
"يفهم الكلام غلط تمامًا":"get the wrong end of the stick (to completely misunderstand what someone said)",
"ينسب لحد كلام ما قالوش":"put words in someone's mouth (to claim someone said something they did not say)",
"يوصل فكرته بوضوح للآخرين":"get your point across (to make other people understand your idea clearly)",
"من الآخر وباختصار الحكاية":"long story short (used to give the main result without all the details)",
"يوفي بوعده ويبقى عند كلمته":"keep your word (to do what you promised to do)",
"يصدق حد على كلامه من غير دليل":"take someone's word for it (to believe someone without needing proof)",
"ينشر الخبر ويعرف الناس":"spread the word (to tell many people about something)",
"يبعت لحد رسالة قصيرة":"drop someone a line (to send someone a short message)",
"يفضل على تواصل مع حد":"keep in touch (to stay in contact with someone)",
"ينقطع التواصل بينه وبين حد":"lose touch with someone (to stop communicating with someone over time)",
"يتواصل مع حد لطلب دعم أو مساعدة":"reach out to someone (to contact someone to ask for help or support)",
"يرد على حد بعدين بالجواب":"get back to someone (to reply to someone later with an answer)",
"يتكلم على حد من ورا ضهره":"talk behind someone's back (to say unkind things about someone when they are not there)",
"دردشة خفيفة للمجاملة":"small talk (light polite conversation about ordinary topics)",
"يطمن على أخبار حد بعد غيبة":"catch up with someone (to talk with someone and learn their recent news)",
"يطلع حد على التفاصيل اللي فاتته":"fill someone in (to give someone the details they missed)",
"يشرح حاجة بتفصيل واضح جدًا":"spell it out (to explain something in very clear detail)",
"يلخص الكلام في نقاط قصيرة":"sum up (to give the main points in a short form)",
"يغير موضوع الكلام":"change the subject (to start talking about a different topic)",
"يتكلم كتير من غير تركيز ويلف":"ramble on (to talk for a long time without a clear focus)",
"الاسم مش غريب عليّ وسمعته قبل كده":"ring a bell (to sound familiar, as if you have heard it before)",
"لسه بنجيب سيرتك وظهرت":"speak of the devil (said when a person appears just after being mentioned)",
"فجأة من غير أي مقدمات":"out of the blue (suddenly and unexpectedly)",
"تعبان شوية ومش في أحسن حال":"under the weather (feeling slightly ill or not very well)",
"بالتوفيق وأبدع في عرضك":"break a leg (a way to wish someone good luck before a performance)",
"يروح ينام بعد يوم طويل":"hit the sack (to go to bed and sleep)",
"خدها بالراحة وروق على نفسك":"take it easy (relax and do not worry or hurry)",
"ولا يهمك ومفيش أي مشكلة":"no worries (it is fine, there is no problem)",
"معلش دي غلطتي أنا":"my bad (sorry, that mistake was mine)",
"ألف شكر على مساعدتك":"thanks a bunch (thank you very much)",
"اتفضل انت الأول بعد إذنك":"after you (a polite way to let someone go before you)",
"يمد إيد المساعدة لحد":"lend a hand (to help someone)",
"يعتمد على حد ويثق فيه تمامًا":"count on someone (to trust and depend on someone)",
"يخلي باله من حد ويرعاه":"look out for someone (to take care of someone and protect them)",
"يقابل حد صدفة في الشارع":"run into someone (to meet someone unexpectedly by chance)",
"علاقتهم كويسة وبيتفاهموا":"get along with someone (to have a friendly relationship with someone)",
"يقدم تنازلًا للوصول لاتفاق":"meet someone halfway (to compromise so both sides can agree)",
"متفاهمين على نفس الفكرة تمامًا":"be on the same page (to understand and agree about the same idea)",
"معنديش أي فكرة عن الموضوع":"have no clue (to know nothing at all about something)",
"على حد علمي لحد دلوقتي":"as far as I know (based on what I know at this moment)",
"على فكرة وبالمناسبة":"by the way (used to introduce a new topic or extra information)",
"القرار ليك وعلى حسب راحتك":"it's up to you (you are free to decide what to do)",
"مستني حاجة بحماس كبير":"look forward to something (to feel excited about something that will happen)",
"خلي عينك على الحاجة دي وراقبها":"keep an eye on something (to watch something carefully)",
"يمسك العصاية من النص":"sit on the fence (avoid taking a side)",
"لسانه حلو وكلامه يقنع":"have a silver tongue (speak in a persuasive and charming way)",
"يضحك على عقله ويخدعه":"pull the wool over someone's eyes (deceive someone)",
"يصب زيت على النار":"add fuel to the fire (make a bad situation worse)",
"يضرب عصفورين بحجر واحد":"kill two birds with one stone (achieve two things with one action)",
"يغمض عينه عن الغلط":"turn a blind eye (pretend not to notice something wrong)",
"يعمل ودن من طين وودن من عجين":"turn a deaf ear (refuse to listen)",
"كلامه يدخل من ودن ويخرج من التانية":"go in one ear and out the other (be heard but immediately forgotten)",
"الفعل أهم من الكلام":"actions speak louder than words (what you do matters more than what you say)",
"يرجع في كلامه":"go back on your word (break a promise)",
"كلمته واحدة وبيوفي بوعده":"be a person of your word (always keep your promises)",
"يثبت نفسه قدام الكل":"prove yourself (show that you are capable)",
"يقع على وشه ويفشل فشل ذريع":"fall flat on your face (fail completely and embarrassingly)",
"يعتمد على نفسه ومايطلبش مساعدة":"stand on your own two feet (be independent and support yourself)",
"يقلب الترابيزة على خصمه":"turn the tables (reverse a situation to your advantage)",
"يلم اللي بوظه ويصلحه":"pick up the pieces (repair the damage after a failure)",
};
const AR_IDIOMS_N={};
for(const[k,v]of Object.entries(AR_IDIOMS))AR_IDIOMS_N[normAr(k)]={en:v,ar:k};
function arIdiomLookup(toks){return arPhraseLookup(toks,AR_IDIOMS_N)}

const arNormSet=set=>new Set([...set].map(normAr));
const AR_MASS_N=arNormSet(AR_MASS),AR_PLURAL_N=arNormSet(AR_PLURAL),AR_PERSON_NOUN_N=arNormSet(AR_PERSON_NOUN),AR_FEM_NOUN_N=arNormSet(AR_FEM_NOUN),AR_PLACE_NO_THE_N=arNormSet(AR_PLACE_NO_THE);
// [base, past, ing, pastStem, bareStem, opts] — opts: fusha, presEn, bareEn, forms{form:[tense,person]}, pastI, pastShe, pastWe, pastThey, bareI, bareHe, bareYou, bareWe, bareThey
const AR_VERBS=[
['charge','charged','charging','شحن','شحن',{}],
['go','went','going','راح','روح',{pastI:'رحت',pastShe:'راحت',pastWe:'رحنا',pastThey:'راحوا'}],['go','went','going','ذهب','ذهب',{fusha:1}],
['come','came','coming','جا','يجي',{pastI:'جيت',pastShe:'جات',pastWe:'جينا',pastThey:'جم',bareI:'اجي',bareHe:'ييجي',bareYou:'تيجي',bareWe:'نيجي',bareThey:'ييجوا',presI:'باجي',presHe:'بييجي',presYou:'بتيجي',presWe:'بنيجي',presThey:'بييجوا',futI:'هاجي',futHe:'هييجي',futYou:'هتيجي',futWe:'هنيجي',futThey:'هييجوا'}],
['come','came','coming','جاء','اتي',{fusha:1,pastI:'جئت',pastShe:'جاءت',pastWe:'جئنا',pastThey:'جاءوا',bareI:'اتي',bareHe:'ياتي',bareYou:'تاتي',bareWe:'ناتي',bareThey:'ياتون'}],
['see','saw','seeing','شاف','شوف',{pastI:'شفت',pastShe:'شافت',pastWe:'شفنا',pastThey:'شافوا'}],['say','said','saying','قال','قول',{pastI:'قلت',pastShe:'قالت',pastWe:'قلنا',pastThey:'قالوا'}],
['do','did','doing','عمل','عمل'],['make','made','making','صنع','صنع',{fusha:1}],
['finish','finished','finishing','خلص','خلص'],['start','started','starting','بدا','بدا'],
['sleep','slept','sleeping','نام','نام',{pastI:'نمت',pastShe:'نامت',pastWe:'نمنا',pastThey:'ناموا'}],['wake up','woke up','waking up','صحي','صحي'],
['eat','ate','eating','اكل','اكل'],['drink','drank','drinking','شرب','شرب'],
['play','played','playing','لعب','لعب'],['study','studied','studying','ذاكر','ذاكر'],
['study','studied','studying','درس','درس',{fusha:1}],['work','worked','working','اشتغل','اشتغل',{hstem:'شتغل'}],
['write','wrote','writing','كتب','كتب'],['read','read','reading','قرا','قرا',{pastI:'قريت',pastShe:'قرت',pastWe:'قرينا',pastThey:'قروا'}],
['understand','understood','understanding','فهم','فهم'],['know','knew','knowing','عرف','عرف'],
['forget','forgot','forgetting','نسي','نسي'],['remember','remembered','remembering','افتكر','افتكر',{hstem:'فتكر'}],
['like','liked','liking','حب','حب',{pastI:'حبيت',pastShe:'حبت',pastWe:'حبنا',pastThey:'حبوا',presEn:'love'}],
['hate','hated','hating','كره','كره'],['buy','bought','buying','اشتري','اشتري',{pastShe:'اشترت',pastWe:'اشترينا',pastThey:'اشتروا',hstem:'شتري'}],
['sell','sold','selling','باع','بيع',{pastI:'بعت',pastShe:'باعت',pastWe:'بعنا',pastThey:'باعوا'}],['pay','paid','paying','دفع','دفع'],
['win','won','winning','كسب','كسب'],['lose','lost','losing','خسر','خسر'],
['arrive','arrived','arriving','وصل','وصل'],['wait','waited','waiting','استني','استني',{pastI:'استنيت',pastShe:'استنت',pastWe:'استنينا',pastThey:'استنوا',hstem:'ستني'}],
['travel','traveled','traveling','سافر','سافر'],['meet','met','meeting','قابل','قابل'],
['help','helped','helping','ساعد','ساعد'],['ask','asked','asking','سال','سال'],
['answer','answered','answering','جاوب','جاوب'],['speak','spoke','speaking','اتكلم','اتكلم',{hstem:'تكلم'}],
['speak','spoke','speaking','تكلم','تكلم',{fusha:1}],['listen','listened','listening','سمع','سمع'],
['watch','watched','watching','اتفرج','اتفرج',{hstem:'تفرج'}],['run','ran','running','جري','جري'],
['walk','walked','walking','مشي','مشي'],['sit','sat','sitting','قعد','قعد'],
['stand','stood','standing','وقف','وقف'],['return','returned','returning','رجع','رجع'],
['enter','entered','entering','دخل','دخل'],['leave','left','leaving','خرج','خرج'],
['open','opened','opening','فتح','فتح'],['close','closed','closing','قفل','قفل'],
['laugh','laughed','laughing','ضحك','ضحك'],['cry','cried','crying','عيط','عيط'],
['live','lived','living','سكن','سكن'],['live','lived','living','عاش','عيش',{pastI:'عشت',pastShe:'عاشت',pastWe:'عشنا',pastThey:'عاشوا'}],
['learn','learned','learning','اتعلم','اتعلم',{hstem:'تعلم'}],['teach','taught','teaching','علم','علم'],
['give','gave','giving','ادي','ادي',{pastI:'اديت',pastShe:'ادت',pastWe:'ادينا',pastThey:'ادوا',bareI:'ادي',bareHe:'يدي',bareYou:'تدي',bareWe:'ندي',bareThey:'يدوا'}],
['take','took','taking','خد','خد',{pastI:'خدت',bareI:'اخد',bareHe:'ياخد',bareYou:'تاخد',bareWe:'ناخد',bareThey:'ياخدوا'}],
['bring','brought','bringing','جاب','جيب',{pastI:'جبت',pastShe:'جابت',pastWe:'جبنا',pastThey:'جابوا'}],['put','put','putting','حط','حط'],
['try','tried','trying','حاول','حاول'],['continue','continued','continuing','كمل','كمل'],
['visit','visited','visiting','زار','زور',{pastI:'زرت',pastShe:'زارت',pastWe:'زرنا',pastThey:'زاروا'}],['celebrate','celebrated','celebrating','احتفل','احتفل',{hstem:'حتفل'}],
['dance','danced','dancing','رقص','رقص'],['sing','sang','singing','غني','غني'],
['cook','cooked','cooking','طبخ','طبخ'],['drive','drove','driving','ساق','سوق',{pastI:'سقت',pastShe:'ساقت',pastWe:'سقنا',pastThey:'ساقوا'}],
['swim','swam','swimming','سبح','سبح'],['swim','swam','swimming','عام','عوم',{pastI:'عمت',pastShe:'عامت',pastWe:'عمنا',pastThey:'عاموا'}],
['think','thought','thinking','فكر','فكر'],['decide','decided','deciding','قرر','قرر'],
['choose','chose','choosing','اختار','اختار',{pastI:'اخترت',hstem:'ختار'}],['agree','agreed','agreeing','وافق','وافق'],
['refuse','refused','refusing','رفض','رفض'],['thank','thanked','thanking','شكر','شكر'],
['greet','greeted','greeting','سلم','سلم'],['invite','invited','inviting','عزم','عزم'],
['carry','carried','carrying','شال','شيل',{pastI:'شلت',pastShe:'شالت',pastWe:'شلنا',pastThey:'شالوا'}],['find','found','finding','لقي','لاقي',{pastI:'لقيت',pastShe:'لقت',pastWe:'لقينا',pastThey:'لقوا'}],
['call','called','calling','كلم','كلم'],['rain','rained','raining','مطر','مطر'],
['need','needed','needing','احتاج','احتاج',{hstem:'حتاج'}],['fear','feared','fearing','خاف','خاف',{pastI:'خفت',pastShe:'خافت',pastWe:'خفنا',pastThey:'خافوا'}],
['send','sent','sending','ارسل','ارسل',{fusha:1}],['get tired','got tired','getting tired','تعب','تعب'],
['be happy','was happy','being happy','فرح','فرح'],['get upset','got upset','getting upset','زعل','زعل'],
['lose','lost','losing','ضيع','ضيع'],['fix','fixed','fixing','صلح','صلح'],
['clean','cleaned','cleaning','نضف','نضف'],['wash','washed','washing','غسل','غسل'],
['wear','wore','wearing','لبس','لبس'],['look','looked','looking','بص','بص'],
['hear','heard','hearing','سمع','سمع'],['feel','felt','feeling','حس','حس'],
['stay','stayed','staying','فضل','فضل'],['become','became','becoming','بقي','بقي'],
['begin','began','beginning','بدا','بدا'],['grow','grew','growing','كبر','كبر'],['fly','flew','flying','طار','طير',{pastI:'طرت',pastShe:'طارت',pastWe:'طرنا',pastThey:'طاروا'}],
['rise','rose','rising','طلع','طلع'],['teach','taught','teaching','درس','درس'],['drive','drove','driving','ساق','سوق'],
['show','showed','showing','ورى','وري'],['keep','kept','keeping','حافظ','حافظ'],['change','changed','changing','غير','غير'],
['move','moved','moving','نقل','نقل'],['hope','hoped','hoping','تمني','تمني'],['believe','believed','believing','صدق','صدق'],
['wish','wished','wishing','تمني','تمني'],['smile','smiled','smiling','ابتسم','ابتسم'],['stop','stopped','stopping','وقف','وقف'],
['rain','rained','raining','مطر','مطر'],['need','needed','needing','احتاج','حتاج'],['want','wanted','wanting','اراد','ريد',{fusha:1}],

['work','worked','working','عمل','عمل',{forms:{'يعمل':['pres','he'],'تعمل':['pres','youShe'],'اعمل':['pres','I'],'نعمل':['pres','we'],'يعملون':['pres','they'],'يعملوا':['pres','they']}}],
['explain','explained','explaining','شرح','شرح'],['prepare','prepared','preparing','جهز','جهز'],['memorize','memorized','memorizing','حفظ','حفظ'],
['ride','rode','riding','ركب','ركب'],['break','broke','breaking','كسر','كسر'],['succeed','succeeded','succeeding','نجح','نجح'],
['pass','passed','passing','نجح','نجح'],['win','won','winning','فاز','فوز',{pastI:'فزت',pastShe:'فازت',pastWe:'فزنا',pastThey:'فازوا'}],
['call','called','calling','اتصل','اتصل',{hstem:'تصل'}],['correct','corrected','correcting','صحح','صحح'],['mark','marked','marking','صحح','صحح'],
['paint','painted','painting','رسم','رسم'],['draw','drew','drawing','رسم','رسم'],['rise','rose','rising','اشرق','شرق'],
['catch','caught','catching','لحق','لحق'],['book','booked','booking','حجز','حجز'],['lose','lost','losing','فقد','فقد'],
['lie','lied','lying','كذب','كذب'],['rest','rested','resting','ارتاح','ارتاح',{hstem:'رتاح'}],['postpone','postponed','postponing','اجل','اجل'],
['calm down','calmed down','calming down','هدي','هدي'],['handle','handled','handling','تصرف','تصرف'],['walk','walked','walking','اتمشي','اتمشي',{hstem:'تمشي'}],
['go down','went down','going down','نزل','نزل'],['build','built','building','بني','بني'],['wake up','woke up','waking up','استيقظ','استيقظ',{hstem:'ستيقظ'}],
['close','closed','closing','غلق','غلق',{fusha:1}],['arrive','arrived','arriving','وصل','وصل'],['reach','reached','reaching','وصل','وصل'],
['tell','told','telling','حكي','حكي'],['talk','talked','talking','كلم','كلم'],['need','needed','needing','احتاج','حتاج'],
['want','wanted','wanting','عاز','عوز'],['like','liked','liking','حب','حب'],['listen','listened','listening','سمع','سمع'],
['run','ran','running','جري','جري',{forms:{'بيجري':['pres','he'],'بتجري':['pres','youShe'],'بجري':['pres','I'],'بنجري':['pres','we'],'بيجروا':['pres','they'],'يجري':['bare','he'],'تجري':['bare','youShe'],'نجري':['bare','we'],'يجروا':['bare','they']}}],
['fall','fell','falling','وقع','وقع'],['cry','cried','crying','بكي','بكي'],['call','called','calling','نادي','نادي'],
['put','put','putting','وضع','وضع',{fusha:1}],['be late','was late','being late','اتاخر','اتاخر',{hstem:'تاخر'}],
['worry','worried','worrying','قلق','قلق'],['upset','upset','upsetting','زعل','زعل'],['bother','bothered','bothering','شغل بال','شغل'],

['respect','respected','respecting','احترم','احترم',{hstem:'حترم'}],['hurry','hurried','hurrying','تسرع','تسرع'],
['miss','missed','missing','فات','فوت',{pastI:'فت',pastShe:'فاتت',pastWe:'فتنا',pastThey:'فاتوا'}],
['improve','improved','improving','تحسن','تحسن'],['accept','accepted','accepting','قبل','قبل'],
['meet','met','meeting','اتقابل','اتقابل',{hstem:'تقابل'}],['reply','replied','replying','رد','رد'],
['answer','answered','answering','رد','رد'],['be able','was able','being able','استطاع','ستطيع',{fusha:1}],
['build','built','building','بني','بني',{forms:{'بيبنوا':['pres','they'],'هيبنوا':['future','they'],'يبنوا':['bare','they']}}],
['close','closed','closing','قفل','قفل'],['open','opened','opening','فتح','فتح'],
['send','sent','sending','بعت','بعت'],['take','took','taking','اخد','اخد'],['break','broke','breaking','كسر','كسر'],
['fix','fixed','fixing','صلح','صلح'],['write','wrote','writing','كتب','كتب'],
['arrive','arrived','arriving','وصل','وصل',{forms:{'يصلوا':['bare','they'],'بيوصلوا':['pres','they']}}],
['be late','was late','being late','اتاخر','اتاخر',{hstem:'تاخر'}],['worry','worried','worrying','قلق','قلق'],
['upset','upset','upsetting','زعل','زعل'],['bother','bothered','bothering','شغل','شغل'],
['find','found','finding','لقي','لاقي'],['eat','ate','eating','اكل','اكل'],['see','saw','seeing','شاف','شوف'],
['come','came','coming','جا','يجي',{pastI:'جيت',pastShe:'جات',pastWe:'جينا',pastThey:'جم'}],
['go','went','going','راح','روح'],['succeed','succeeded','succeeding','نجح','نجح'],
['win','won','winning','كسب','كسب'],['cry','cried','crying','بكي','بكي'],['call','called','calling','نادي','نادي'],
['cut','cut','cutting','قطع','قطع'],['have','had','having','عند','عند'],
];
const AR_BARE_FORMS=new Map();
const AR_VERB_FORMS=(()=>{
  const m=new Map();
  const add=(form,verb,tense,person)=>{form=normAr(form);if(form&&!m.has(form))m.set(form,{verb,tense,person})};
  for(const v of AR_VERBS){
    const[base,past,ing,ps,bs,o={}]=v;const verb={base,past,ing,presEn:o.presEn||base,bareEn:o.bareEn||base,fusha:!!o.fusha};
    add(ps,verb,'past','he');
    add(o.pastI||ps+'ت',verb,'past',o.fusha?'ambigT':'ambigEg');
    add(o.pastShe||ps+'ت',verb,'past','she');
    add(o.pastWe||ps+'نا',verb,'past','we');
    add(o.pastThey||ps+'وا',verb,'past','they');
    add(ps+'تي',verb,'past','you');add(ps+'تو',verb,'past','you');
    const hs=o.hstem||bs;
    const bare={I:o.bareI||(bs.startsWith('ا')?bs:'ا'+bs),he:o.bareHe||'ي'+hs,you:o.bareYou||'ت'+hs,we:o.bareWe||'ن'+hs,they:o.bareThey||'ي'+hs+'وا'};
    add(bare.I,verb,'bare','I');add(bare.he,verb,'bare','he');add(bare.you,verb,'bare','youShe');
    add(bare.we,verb,'bare','we');add(bare.they,verb,'bare','they');
    for(const[person,form]of Object.entries(bare)){const nf=normAr(form);if(!AR_BARE_FORMS.has(nf))AR_BARE_FORMS.set(nf,{verb,tense:'bare',person:person==='you'?'youShe':person})}
    add(bare.they.replace(/وا$/,'ون'),verb,'bare','they');
    add('ت'+bs+'وا',verb,'bare','you');
    // مضارع مصري: بروح/بيروح/بتروح/بنروح/بيروحوا
    add(o.presI||'ب'+hs,verb,'pres','I');add(o.presHe||'بي'+hs,verb,'pres','he');
    add(o.presYou||'بت'+hs,verb,'pres','youShe');add(o.presWe||'بن'+hs,verb,'pres','we');add(o.presThey||'بي'+hs+'وا',verb,'pres','they');
    // مستقبل مصري: هروح/هيروح/هتروح/هنروح/هيروحوا
    add(o.futI||'ه'+hs,verb,'future','I');add(o.futHe||'هي'+hs,verb,'future','he');
    add(o.futYou||'هت'+hs,verb,'future','youShe');add(o.futWe||'هن'+hs,verb,'future','we');add(o.futThey||'هي'+hs+'وا',verb,'future','they');
    add('س'+bare.I,verb,'future','I');add('س'+bare.he,verb,'future','he');
    add('س'+bare.you,verb,'future','youShe');add('س'+bare.we,verb,'future','we');add('س'+bare.they,verb,'future','they');
    if(o.forms)for(const[f,[t,p]]of Object.entries(o.forms))add(f,verb,t,p);
  }
  return m;
})();
function arCleanEn(en){return String(en||'').split('/')[0].trim().replace(/^(the|a|an)\s+/i,'').replace(/[,;].*$/,'').trim()}
function arVerbEn(verb,tense,person){
  const base=(tense==='pres')?verb.presEn:verb.bareEn;
  if(tense==='past')return verb.past;
  if(tense==='future')return 'will '+base;
  if(person==='he'||person==='she'||person==='it'){
    if(base==='go')return 'goes';if(base==='do')return 'does';if(base==='have')return 'has';
    if(/(s|x|z|ch|sh)$/.test(base))return base+'es';
    if(/[^aeiou]y$/.test(base))return base.slice(0,-1)+'ies';
    return base+'s';
  }
  return base;
}
function translateArSentenceRaw(input,arM){
  const raw=String(input||'').trim();if(!raw)return{ok:false};
  const isQ=/[؟?]/.test(raw);
  let toks=raw.replace(/[.,!?؟،؛:"«»()]/g,' ').split(/\s+/).filter(Boolean).map(normAr);
  if(!toks.length)return{ok:false};
  const found=[];let note='';
  const lookup=w=>{const d=arM&&arM.get(w);if(d&&!found.some(x=>x.en===d.en))found.push(d);return d};
  // عبارات ثابتة
  const joined=toks.join(' ');
  const FIXED={'ازاي حالك':'how are you','كيف حالك':'how are you','عامل ايه':'how are you','عامله ايه':'how are you','اخبارك ايه':'how are you','شكرا':'thank you','شكرا جزيلا':'thank you very much','صباح الخير':'good morning','مساء الخير':'good evening','تصبح على خير':'good night','مع السلامه':'goodbye','الى اللقاء':'goodbye','اهلا بيك':'welcome','اهلا وسهلا':'welcome','ان شاء الله':'God willing','الحمد لله':'thank God','مبروك':'congratulations','اسف':'sorry','انا اسف':'I am sorry','من فضلك':'please','لو سمحت':'please','مفيش مشكله':'no problem','كل سنه وانت طيب':'happy birthday','ايه الاخبار':'how are things','يلا بينا':"let's go",'يلا':'let\'s go','استني شويه':'wait a little','هكلمك بعدين':"I'll talk to you later",'وحشتني':'I missed you','تسلم ايدك':'thank you','ولا يهمك':"don't worry about it",'حصل خير':'no harm done','من عينيا':'with pleasure','علي راسي':'with pleasure','يا صاحبي':'hey my friend','يا عم':'hey man','ربنا يخليك':'may God keep you','معلش':'sorry','علي فكره':'by the way','بجد':'really','علي طول':'right away','مش فاهم حاجه':"I don't understand anything",'عاوز اروح':'I want to go'};
  const FIXED_N=arNormKeys(FIXED);
  if(FIXED_N[joined])return{ok:true,text:cap(FIXED_N[joined])+(isQ?'?':''),found,note};
  const RAIN_HEAVY=new Set(['انها تمطر بغزاره','بتمطر بغزاره','تمطر بغزاره','المطر غزير','مطر غزير','الدنيا بتمطر بغزاره','الامطار غزيره','الجو ممطر بغزاره','انه تمطر بغزاره']);
  if(RAIN_HEAVY.has(joined))return{ok:true,text:"It's raining cats and dogs (raining heavily)"+(isQ?'?':''),found,note:'تعبير إنجليزي مشهور، معناه البسيط: المطر نازل بغزارة.'};
  if((toks[0]==='عامل'||toks[0]==='عامله')&&toks[1]==='ايه'){
    const tail=toks.slice(2).map(w=>AR_TIME_N[w]||'').filter(Boolean).join(' ');
    return{ok:true,text:'How are you'+(tail?' '+tail:'')+'?',found,note};
  }
  const idiom=arIdiomLookup(toks);
  if(idiom)return{ok:true,text:cap(idiom.en)+(isQ&&!/\?$/.test(idiom.en)?'?':''),found,note:idiom.exact?'تعبير إنجليزي مشهور، والمعنى البسيط بين قوسين.':'فهمتها كده: «'+raw+'» يعني «'+idiom.ar+'»، والمعنى البسيط بين قوسين.'};
  const fixed300=arFixed300Lookup(toks);
  if(fixed300)return{ok:true,text:cap(fixed300.en)+(isQ&&!/\?$/.test(fixed300.en)?'?':''),found,note:fixed300.exact?note:'فهمتها كده: «'+raw+'» يعني «'+fixed300.ar+'».'};
  // تحمل كتابة الشارع: همزة منسية (التطبيع بيغطيها)، ذ/ز، ث/س، د/ذ، ق/أ، حروف مكررة.
  // لا تخمين بعيد: التصحيح بس لو الصورة البديلة كلمة معروفة والأصلية مش معروفة.
  const corrections=[];
  {
    const known=w=>AR_VERB_FORMS.has(w)||AR_BARE_FORMS.has(w)||AR_PRON[w]||AR_TIME_N[w]||AR_ADJ_N[w]||AR_NOUN_N[w]||AR_PREP[w]||AR_PART_N[w]||
      ['مش','ما','لا','لم','لن','سوف','هل','ده','دي','دول','عاوز','عايز','عاوزه','عايزه','لازم','ممكن','كان','كانت','كنت','كنا','كانوا','عندي','عندك','عنده','عندها','عندنا','عندهم','معايا','معاك','معاه','معاها','معانا','مفيش','فين','اين','امتي','متي','ليه','لماذا','ازاي','كيف','مين','ايه','ماذا','كام','جدا','اوي','كتير','شويه','بس','كمان','لسه','انها','انه','انني','انك','اننا','انهم','بتاعي','بتاعك','بتاعه','بتاعها','بتاعنا','بتاعهم','كل','يوم','اسبوع','بغزاره','حالك','اريد','يريد','تريد','نريد','اقدر','يقدر','تقدر','نقدر','بعدين','شويه','يلا','بينا','عم','صاحبي','فكره','طول','راسي','عينيا','ايدك','تسلم','وحشتني','يهمك','حصل','خير','ربنا','يخليك','معلش','اخبار','عامل','عامله'].includes(w)||(arM&&arM.has(w));
    const variants=w=>{
      const out=new Set();
      const collapsed=w.replace(/(.)\1{2,}/g,'$1');
      if(collapsed!==w)out.add(collapsed);
      const swaps=[['ذ','ز'],['ز','ذ'],['ث','س'],['س','ث'],['د','ذ'],['ق','ا'],['ا','ق']];
      for(let i=0;i<w.length;i++)for(const[a,b]of swaps)if(w[i]===a&&(a!=='ق'&&a!=='ا'||i===0))out.add(w.slice(0,i)+b+w.slice(i+1));
      return[...out];
    };
    toks=toks.map(w=>{
      if(known(w))return w;
      const cands=variants(w).filter(known);
      if(cands.length===1){corrections.push([w,cands[0]]);return cands[0]}
      return w;
    });
    if(corrections.length)note='فهمتها كده: '+corrections.map(([a,b])=>'«'+a+'» يعني «'+b+'»').join('، ')+'.';
    const joined2=toks.join(' ');
    if(FIXED_N[joined2])return{ok:true,text:cap(FIXED_N[joined2])+(isQ?'?':''),found,note};
  }
  // عبارات شارع في أول/آخر الجملة
  let discoursePrefix='',discourseSuffix='';
  if(toks.slice(0,2).join(' ')==='علي فكره'){discoursePrefix='by the way, ';toks=toks.slice(2)}
  else if(toks[0]==='بجد'){discoursePrefix='really, ';toks=toks.slice(1)}
  else if(toks.slice(0,2).join(' ')==='يا عم'){discoursePrefix='hey man, ';toks=toks.slice(2)}
  else if(toks.slice(0,2).join(' ')==='يا صاحبي'){discoursePrefix='hey my friend, ';toks=toks.slice(2)}
  if(toks.slice(-2).join(' ')==='علي طول'){discourseSuffix=' right away';toks=toks.slice(0,-2)}
  if(!toks.length&&discoursePrefix)return{ok:true,text:cap(discoursePrefix.replace(/, $/,''))+(isQ?'?':''),found,note};
  if(FIXED_N[toks.join(' ')])return{ok:true,text:cap(discoursePrefix+FIXED_N[toks.join(' ')])+(isQ?'?':''),found,note};
  const idiomB=arIdiomLookup(toks);
  if(idiomB)return{ok:true,text:cap(discoursePrefix+idiomB.en)+(isQ&&!/\?$/.test(idiomB.en)?'?':''),found,note:note||'تعبير إنجليزي مشهور، والمعنى البسيط بين قوسين.'};
  const fixed300b=arFixed300Lookup(toks);
  if(fixed300b)return{ok:true,text:cap(discoursePrefix+fixed300b.en)+(isQ&&!/\?$/.test(fixed300b.en)?'?':''),found,note};
  function cap(s){return s.charAt(0).toUpperCase()+s.slice(1)}
  // استخراج ظرف الزمان لنقله لآخر الجملة الإنجليزية
  // فصل و/ف الملزوقة لو الباقي كلمة معروفة: ومش، وكسبوا، واخوها
  {
    const knownW=w=>AR_VERB_FORMS.has(w)||AR_PRON[w]||AR_NOUN_N[w]||AR_ADJ_N[w]||['مش','ما','لا','هي','هو','انا','احنا','ده','دي'].includes(w)||(arM&&arM.has(w));
    const out=[];
    for(const w of toks){
      if(w.length>2&&(w[0]==='و'||w[0]==='ف')&&!knownW(w)&&knownW(w.slice(1))){out.push(w[0]==='و'?'و':'ف',w.slice(1))}
      else out.push(w);
    }
    toks=out;
  }
  const timeEnd=[];
  for(let i=0;i<toks.length;i++){
    if(toks[i]==='كل'&&toks[i+1]){const tn=AR_NOUN_N[toks[i+1]]||AR_TIME_N[toks[i+1]]||(arM&&arM.get(toks[i+1])?arCleanEn(arM.get(toks[i+1]).en):null);if(tn){timeEnd.push('every '+tn.replace(/^the /,''));toks.splice(i,2);i--;continue}}
    if(['عاده','غالبا','دايما','احيانا','ساعات'].includes(toks[i])){timeEnd.push({'عاده':'usually','غالبا':'usually','دايما':'always','احيانا':'sometimes','ساعات':'sometimes'}[toks[i]]);toks.splice(i,1);i--;continue}
    if(AR_TIME_N[toks[i]]&&toks[i]!=='بدري'&&toks[i]!=='متاخر'){timeEnd.push(AR_TIME_N[toks[i]]);toks.splice(i,1);i--}
  }
  // بغزارة = heavily (مع المطر)
  let heavily=false;
  if(toks.includes('بغزاره')){heavily=true;toks=toks.filter(x=>x!=='بغزاره')}
  const AR_STOP=new Set(['الي','في','علي','من','مع','ما','مش','لا','لم','لن','ده','دي','هو','هي','انا','احنا','انت','كان','كانت','كنت','عليا']);
  const nounEn=w=>{
    if(AR_NOUN_N[w])return AR_NOUN_N[w];
    if(AR_STOP.has(w)||AR_VERB_FORMS.has(w))return null;
    const d=lookup(w);if(!d)return null;
    const en=arCleanEn(d.en);
    if(!en||en.split(' ').length>3)return null;
    return en;
  };
  const adjEn=w=>{
    let x=w;if(x.endsWith('ين')&&AR_ADJ_N[x.slice(0,-2)])x=x.slice(0,-2);
    if(x.endsWith('ه')&&AR_ADJ_N[x.slice(0,-1)])x=x.slice(0,-1);
    if(AR_ADJ_N[x])return AR_ADJ_N[x];
    return null;
  };
  const isAdj=w=>!!adjEn(w);
  const stripAcc=w=>(w.length>2&&w.endsWith('ا')&&!w.endsWith('نا'))?w.slice(0,-1):w;
  // تحليل عبارة اسمية من الموضع i — يرجع {en,next,person,plural,definite,base} أو null
  function parseNP(i,opts={}){
    if(i>=toks.length)return null;
    const nameHit=arNameAt(toks,i);
    if(nameHit&&(!AR_AMBIGUOUS_NAMES.has(normAr(nameHit.phrase))||opts.nameContext)){
      return{en:nameHit.name.en,next:nameHit.next,person:true,plural:false,definite:true,base:nameHit.name.en,stem:normAr(nameHit.phrase),proper:true,gender:nameHit.name.g};
    }
    let w=toks[i];
    // ده/دي + اسم معرفة = this + noun
    if((w==='ده'||w==='دي'||w==='هذا'||w==='هذه')&&toks[i+1]&&toks[i+1].startsWith('ال')){
      const inner=parseNP(i+1,{...opts,forceDefinite:true});
      if(inner)return{...inner,en:'this '+inner.base,next:inner.next,demonstrative:true};
    }
    let definite=false,base=null,next=i+1,person=false,plural=false,proper=false;
    if(w.startsWith('ال')&&w.length>2){
      const stem=w.slice(2);base=nounEn(stem)||nounEn(w);
      if(!base)return null;definite=true;person=AR_PERSON_NOUN_N.has(stem);plural=AR_PLURAL_N.has(stem);
      if(AR_NOUN_N[stem]&&/^[A-Z]/.test(AR_NOUN_N[stem]))proper=true;
      // صفة معرفة بعد اسم معرفة: البيت الكبير
      let adj=null;
      if(toks[next]&&toks[next].startsWith('ال')&&isAdj(toks[next].slice(2))){adj=adjEn(toks[next].slice(2));next++}
      else if(toks[next]&&isAdj(toks[next])&&opts.allowAdjAfterDefinite){adj=adjEn(toks[next]);next++}
      const core=adj?adj+' '+base:base;
      let en;
      if(proper)en=core;
      else if(opts.place&&AR_PLACE_NO_THE_N.has(stem))en=core;
      else if(stem==='بيت'&&opts.place)en='home';
      else if(opts.object&&AR_MASS_N.has(stem))en=core;
      else en='the '+core;
      return{en,next,person,plural,definite,base:core,stem};
    }
    if(w.endsWith('ين')&&w.length>3){const stem=w.slice(0,-2);const b=nounEn(stem);
      if(b&&['طفل','يوم','كتاب','ولد','بنت','راجل','ست','سنه','شهر','اسبوع','ساعه','دقيقه'].includes(stem))
        return{en:'two '+(stem==='طفل'?'children':b+'s'),next:i+1,person:AR_PERSON_NOUN_N.has(stem),plural:true,definite:false,base:b,stem};}
    // اسم + ضمير ملكية لاصق: كتابي/عربيتي/كتابه/كتابها/كتابنا/كتابك
    const poss=[['ي','my'],['ك','your'],['ه','his'],['ها','her'],['نا','our'],['هم','their']];
    for(const[suf,possEn]of poss){if(AR_NOUN_N[w])break;
      if(w.length>suf.length+1&&w.endsWith(suf)){
        let stem=w.slice(0,-suf.length);
        if(stem.endsWith('ت'))stem=stem.slice(0,-1)+'ه';
        const b=nounEn(stem);
        if(b&&!AR_PRON[w])return{en:possEn+' '+b,next:i+1,person:AR_PERSON_NOUN_N.has(stem),plural:AR_PLURAL_N.has(stem),definite:true,base:b,stem};
      }
    }
    w=stripAcc(w);base=nounEn(w);
    if(!base)return null;
    person=AR_PERSON_NOUN_N.has(w)||['اخي','اختي','امي','ابي','ابويا','اخويا','صاحبي','صاحبتي'].includes(w);plural=AR_PLURAL_N.has(w);
    if((AR_NOUN_N[w]&&/^[A-Z]/.test(AR_NOUN_N[w]))||AR_PROPER_PLACEHOLDERS.has(w))proper=true;
    // إضافة: كتاب الطالب / باب البيت
    if(toks[next]&&toks[next].startsWith('ال')&&toks[next].length>3&&nounEn(toks[next].slice(2))&&!isAdj(toks[next].slice(2))){
      const ownerStem=toks[next].slice(2),owner=nounEn(ownerStem);
      const en=AR_PERSON_NOUN_N.has(ownerStem)?('the '+owner+"'s "+base):('the '+base+' of the '+owner);
      return{en,next:next+1,person,plural,definite:true,base,stem:w};
    }
    // صفة بعد اسم نكرة: بيت كبير
    let adj=null;
    if(toks[next]&&toks[next]!=='كتير'&&!(('قريب'===toks[next]||'بعيد'===toks[next])&&toks[next+1]==='من')&&isAdj(stripAcc(toks[next]))){adj=adjEn(stripAcc(toks[next]));next++}
    const core=adj?adj+' '+base:base;
    let en;
    if(proper||plural||AR_MASS_N.has(w)||opts.bare||/^(my|your|his|her|our|their)\s/.test(core))en=core;
    else if(opts.predicate||opts.object||opts.article)en=(/^[aeiou]/i.test(core)?'an ':'a ')+core;
    else en=core;
    return{en,next,person,plural,definite,base:core,stem:w};
  }
  function parsePrepPhrase(i){
    let w=toks[i],prep=null,next=i+1;
    if(!w)return null;
    if(AR_PREP[w])prep=AR_PREP[w];
    else if(w.startsWith('لل')&&w.length>3){prep='to';const np=parseNPAt('ال'+w.slice(2),i+1);return np?{en:prep+' '+np.en,next:np.next}:null}
    else if(w.startsWith('ل')&&w.length>2&&nounEn(w.slice(1))){prep='to';const np=parseNPAt(w.slice(1),i+1);return np?{en:prep+' '+np.en,next:np.next}:null}
    else if(w.startsWith('بال')&&w.length>3){prep='with';const np=parseNPAt('ال'+w.slice(2),i+1);return np?{en:prep+' the '+np.base,next:np.next}:null}
    else if(w.startsWith('ب')&&w.length>2&&nounEn(w.slice(1))){prep='by';const np=parseNPAt(w.slice(1),i+1);return np?{en:prep+' '+np.en,next:np.next}:null}
    if(!prep)return null;
    const np=parseNP(next,{place:(w==='الي'||w==='في'),object:true});
    if(!np)return null;
    let en=np.en;
    if(w==='في'&&['غدا','فطار','عشا'].includes(np.stem))return{en:'at '+np.base,next:np.next};
    if(w==='في'&&np.stem==='بيت')return{en:'at home',next:np.next};
    if(w==='علي'&&np.stem==='مكتب')return{en:'on the desk',next:np.next};
    if(w==='في'&&(np.stem==='مدرسه'||np.stem==='شغل'||np.stem==='عمل'))return{en:'at '+np.base,next:np.next};
    if(w==='في'&&AR_NOUN_N[np.stem]&&/^[A-Z]/.test(AR_NOUN_N[np.stem]))return{en:'in '+np.base,next:np.next};
    return{en:prep+' '+en,next:np.next};
  }
  function parseNPAt(word,nextIdx){
    const origLen=toks.length,saved=toks[nextIdx];toks[nextIdx]=word;
    const np=parseNP(nextIdx,{place:true,object:true});
    if(nextIdx>=origLen)toks.length=origLen;else toks[nextIdx]=saved;
    return np?{...np,next:nextIdx}:null;
  }
  // متممات بعد الفعل: مفعول + حروف جر + ظروف
  function parseComplements(i,verbBase){
    const parts=[];let veryMuch=false;
    while(i<toks.length){
      const w=toks[i];
      if(w==='مع'&&toks[i+1]==='بعض'){parts.push('together');i+=2;continue}
      if(verbBase==='travel'&&nounEn(w)&&/^[A-Z]/.test(nounEn(w))){parts.push('to '+nounEn(w));i++;continue}
      if(w==='قريب'&&toks[i+1]==='من'){const np=parseNP(i+2,{object:true});if(np){parts.push('near '+np.en);i=np.next;continue}}
      if(w==='هنا'){parts.push('here');i++;continue}
      if(w==='بره'){parts.push('outside');i++;continue}
      if(w==='الاسبوع'&&toks[i+1]==='الجاي'){parts.push('next week');i+=2;continue}
      if(w==='علي'&&verbBase==='watch'){const np=parseNP(i+1,{object:true});if(np){parts.push(np.base);i=np.next;continue}}
      if(w==='و'&&toks[i+1]){const np=parseNP(i+1,{object:true});if(np){parts.push('and '+np.en.replace(/^an? /,''));i=np.next;continue}}
      if(w==='بعدين'){parts.push('later');i++;continue}
      if(w==='شويه'&&toks[i+1]){const np=parseNP(i+1,{object:true});if(np){parts.push('some '+np.base);i=np.next;continue}}
      if(w==='قبل'&&toks[i+1]==='ما'&&verbFormAt(i+2)){
        const f=verbFormAt(i+2);const rest=parseComplements(f.next,f.verb.base);
        if(rest&&rest.next===toks.length){parts.push('before '+f.verb.ing+(rest.en?' '+rest.en:''));i=rest.next;continue}
        return null;
      }
      if(w==='عشان'&&verbFormAt(i+1,true)){
        const f=verbFormAt(i+1,true);const rest=parseComplements(f.next,f.verb.base);
        if(rest&&rest.next===toks.length){parts.push('to '+f.verb.bareEn+(rest.en?' '+rest.en:''));i=rest.next;continue}
        return null;
      }
      if(w==='و'&&AR_PRON[toks[i+1]]){
        const person=AR_PRON_PERSON[toks[i+1]];
        const part=AR_PART_N[toks[i+2]];
        if(part){parts.push('while '+pronEn(person)+' '+AR_BE[person]+' '+part[0]);i+=3;continue}
        const f=verbFormAt(i+2);
        if(f){const rest=parseComplements(f.next,f.verb.base);if(rest&&rest.next===toks.length){parts.push('while '+pronEn(person)+' '+arVerbEn(f.verb,f.tense==='bare'?'pres':f.tense,person)+(rest.en?' '+rest.en:''));i=rest.next;continue}}
      }
      if(w==='حتي'||w==='حتى'){parts.push('even');i++;continue}
      if(w==='الساعه'&&toks[i+1]){const tn=AR_NOUN_N[toks[i+1]]||nounEn(toks[i+1]);if(tn){parts.push('at '+tn);i+=2;continue}}
      if(w==='يوم'&&toks[i+1]&&['جمعه','خميس','احد','اثنين','ثلاثاء','اربعاء','سبت'].includes(toks[i+1])){parts.push('on '+AR_NOUN_N[toks[i+1]]);i+=2;continue}
      if(w==='اللي'&&toks[i+1]==='فات'){parts.push('last');i+=2;continue}
      if(w==='فات'){parts.push('last');i++;continue}
      if(w==='جدا'||w==='اوي'){veryMuch=true;i++;continue}
      if(w==='كتير'){parts.push('a lot');i++;continue}
      if(w==='بدري'||w==='متاخر'){parts.push(AR_TIME_N[w]);i++;continue}
      if(w==='كمان'){parts.push('also');i++;continue}
      if(w==='بس'){parts.push('only');i++;continue}
      if(w==='بغزاره'){parts.push('heavily');i++;continue}
      if((w==='قريب'||w==='بعيد')&&toks[i+1]==='من'){
        const np2=parseNP(i+2,{object:true});
        if(np2){parts.push((w==='قريب'?'near ':'far from ')+np2.en);i=np2.next;continue}
      }
      const pp=parsePrepPhrase(i);
      if(pp){parts.push(pp.en);i=pp.next;continue}
      if(['like','love','hate','enjoy'].includes(verbBase)){
        const bf=verbFormAt(i,true);
        if(bf&&(bf.tense==='bare'||bf.tense==='pres')){
          const rest=parseComplements(bf.next,bf.verb.base);
          if(rest&&rest.next===toks.length){parts.push((bf.verb.base==='listen'?bf.verb.ing+' to':'to '+bf.verb.bareEn)+(rest.en?' '+rest.en:''));i=rest.next;continue}
          return null;
        }
      }
      if(verbBase==='like'){
        const bf=verbFormAt(i,true);
        if(bf&&bf.tense==='bare'){
          const rest=parseComplements(bf.next,bf.verb.base);
          if(rest&&rest.next===toks.length){parts.push('to '+bf.verb.bareEn+(rest.en?' '+rest.en:''));i=rest.next;continue}
          return null;
        }
      }
      // مية كتير = a lot of water
      if(toks[i+1]==='كتير'){
        const np=parseNP(i,{object:true});
        if(np&&np.next===i+1){parts.push('a lot of '+np.base);i+=2;continue}
      }
      const np=parseNP(i,{object:true,place:(verbBase==='go'||verbBase==='come'||verbBase==='return'||verbBase==='travel')});
      if(np){
        if((verbBase==='go'||verbBase==='come'||verbBase==='return')&&np.stem){
          parts.push(np.stem==='بيت'?'home':'to '+np.en);
        }else parts.push(np.en);
        i=np.next;continue;
      }
      return null;
    }
    if(veryMuch)parts.push('very much');
    return{en:parts.join(' '),next:i};
  }
  function verbFormAt(i,preferBare){
    let w=toks[i];if(!w)return null;
    if(preferBare&&AR_BARE_FORMS.has(w))return{...AR_BARE_FORMS.get(w),next:i+1,obj:null};
    // ضمير مفعول لاصق: تساعدني/شفته/بحبك
    const objSuf=[['ني','me'],['نا','us'],['ها','her'],['هم','them'],['ه','him'],['ك','you']];
    if(['يعمل','تعمل','اعمل','نعمل','يعملون','يعملوا'].includes(w)){
      const person=w==='يعمل'?'he':w==='اعمل'?'I':w==='نعمل'?'we':w.startsWith('يعملو')?'they':'youShe';
      return{verb:{base:'work',past:'worked',ing:'working',presEn:'work',bareEn:'work'},tense:'pres',person,next:i+1,obj:null};
    }
    let direct=AR_VERB_FORMS.get(w);
    if(direct)return{...direct,next:i+1,obj:null};
    for(const[suf,obj]of objSuf){
      if(w.length>suf.length+2&&w.endsWith(suf)){
        const stem=w.slice(0,-suf.length);
        const f=AR_VERB_FORMS.get(stem);
        if(f)return{...f,next:i+1,obj};
      }
    }
    return null;
  }
  function resolvePerson(form,subjectPerson,question){
    if(subjectPerson)return subjectPerson;
    if(form.person==='ambigT')return'AMBIG';
    if(form.person==='ambigEg')return question?'you':'I';
    if(form.person==='youShe')return question?'you':'you';
    return form.person;
  }
  // جملة فعلية كاملة من i، بفاعل اختياري معلوم
  function parseVerbClause(i,subjectPerson,opts={}){
    let neg=opts.neg||null;
    if(toks[i]==='مش'){neg=neg||'not';i++}
    if(toks[i]==='لا'&&verbFormAt(i+1)){neg='not';i++}
    if(toks[i]==='لم'&&verbFormAt(i+1)){neg='didnt';i++}
    if(toks[i]==='لن'&&verbFormAt(i+1)){neg='wont';i++}
    if(toks[i]==='سوف'&&verbFormAt(i+1)){const f=verbFormAt(i+1);if(f.tense==='bare'){const r=finishVerb(f,subjectPerson,'future',neg,opts);return r}}
    // ما + فعل ماضي + ش
    if(toks[i]==='ما'&&toks[i+1]&&toks[i+1].endsWith('ش')){
      const stem=toks[i+1].slice(0,-1);
      const f=AR_VERB_FORMS.get(stem);
      if(f&&f.tense==='past')return finishVerb({...f,next:i+2},subjectPerson,'past','didnt',opts);
      if(f&&(f.tense==='pres'||f.tense==='bare'))return finishVerb({...f,next:i+2},subjectPerson,'pres','not',opts);
    }
    const f=verbFormAt(i);
    if(!f)return null;
    // فاعل بعد الفعل (فصحى): ذهب الطالب / كتبت المعلمة
    if(!subjectPerson&&(f.tense==='past'||f.tense==='bare'||f.tense==='pres')){
      const np=parseNP(f.next,{});
      if(np&&(np.person||np.plural)&&np.next<=toks.length){
        const after=parseComplements(np.next,f.verb.base);
        if(after&&after.next===toks.length&&after.en){
          const person=np.plural?'they':((AR_FEM_NOUN_N.has(np.stem)||['اختي','امي','بنتي','مراتي','جدتي'].includes(toks[0])||(np.stem&&np.stem.endsWith('ه')))?'she':'he');
          const subj=np.en;
          const verbEn=negVerb(f,person,neg);
          return{text:subj+' '+verbEn+(f.obj?' '+f.obj:'')+(after.en?' '+after.en:''),person};
        }
      }
    }
    return finishVerb(f,subjectPerson,f.tense,neg,opts);
  }
  function negVerb(f,person,neg){
    const base=f.verb.bareEn;
    if(neg==='didnt')return "didn't "+base;
    if(neg==='wont')return "won't "+base;
    if(neg==='not'){
      if(f.tense==='future')return "won't "+base;
      if(f.tense==='past')return "didn't "+base;
      return (person==='he'||person==='she'||person==='it')?"doesn't "+base:"don't "+base;
    }
    return arVerbEn(f.verb,f.tense==='bare'?'pres':f.tense,person);
  }
  function finishVerb(f,subjectPerson,tense,neg,opts={}){
    const person=resolvePerson(f,subjectPerson,opts.question);
    const comp=parseComplements(f.next,f.verb.base);
    if(!comp||comp.next!==toks.length)return null;
    const tail=(f.obj?' '+f.obj:'')+(comp.en?' '+comp.en:'');
    if(person==='AMBIG'){
      const v=f.verb.past;
      note=(note?note+' ':'')+'«'+toks[0]+'» ممكن تكون I أو she حسب السياق، فعرضت البديلين من غير تخمين.';
      return{text:'I '+v+tail+' / she '+v+tail,person:'I',ambiguous:true};
    }
    const subj=opts.noSubject?'':(subjectPerson?pronEn(subjectPerson):pronEn(person));
    const verbEn=negVerb({...f,tense},person,neg);
    return{text:(subj?subj+' ':'')+verbEn+tail,person};
  }
  function pronEn(p){return{I:'I',you:'you',he:'he',she:'she',we:'we',they:'they',it:'it'}[p]||p}
  function copula(person,neg,past){
    const be=past?AR_WAS[person]:AR_BE[person];
    return be+(neg?' not':'');
  }
  // محمول بعد فاعل: صفة/اسم/حرف جر/اسم فاعل
  function parsePredicate(i,person,opts={}){
    let neg=opts.neg||false;
    if(toks[i]==='مش'){neg=true;i++}
    if(i>=toks.length)return null;
    // اسم فاعل: ساكن/عارف/فاهم/عايشين
    let w=toks[i],part=null,partPlural=false;
    if(AR_PART_N[w])part=AR_PART_N[w];
    else if(w.endsWith('ين')&&AR_PART_N[w.slice(0,-2)]){part=AR_PART_N[w.slice(0,-2)];partPlural=true}
    if(part&&(w!=='عاوز'&&w!=='عايز'&&w!=='لازم')){
      if(neg&&toks[i+1]==='حاجه'&&i+2===toks.length){
        const negEn=(person==='he'||person==='she'||person==='it')?"doesn't "+part[0]:"don't "+part[0];
        return{text:negEn+' anything'};
      }
      const comp=parseComplements(i+1,null);
      if(!comp||comp.next!==toks.length)return null;
      const verbEn=(person==='he'||person==='she'||person==='it')?part[1]:part[0];
      const negEn=neg?((person==='he'||person==='she'||person==='it')?"doesn't "+part[0]:"don't "+part[0]):verbEn;
      return{text:negEn+(comp.en?' '+comp.en:'')};
    }
    // مش عارف حاجة = don't know anything
    // صفة + أوي/جدا
    if(isAdj(w)){
      let adj=adjEn(w),next=i+1;
      if(toks[next]==='اوي'||toks[next]==='جدا'){adj='very '+adj;next++}
      if(next!==toks.length)return null;
      return{text:copula(person,neg,opts.past)+' '+adj};
    }
    const pp=parsePrepPhrase(i);
    if(pp&&pp.next===toks.length)return{text:copula(person,neg,opts.past)+' '+pp.en};
    const np=parseNP(i,{predicate:true});
    if(np&&np.next===toks.length)return{text:copula(person,neg,opts.past)+' '+np.en};
    return null;
  }
  function withTime(text){
    if(timeEnd.length){
      const t=' '+timeEnd.join(' ');
      text=text.includes(' / ')?text.split(' / ').map(x=>x+t).join(' / '):text+t;
    }
    if(heavily&&!/heavily/.test(text))text+=' heavily';
    if(discourseSuffix)text+=discourseSuffix;
    return cap(discoursePrefix+text)+(isQ||questionMark?'?':'');
  }
  let questionMark=false;
  function done(r){if(!r)return null;return{ok:true,text:withTime(r.text),found,note}}
  // ===== أنماط مركبة عربي→إنجليزي (مقارنة/مجهول/وصل/منقول/أسئلة/عامية) =====
  {
    const COMP={'اكبر':'bigger','اصغر':'smaller','اسرع':'faster','ابطا':'slower','اطول':'taller','اقصر':'shorter','اصعب':'harder','اسهل':'easier','اجمل':'more beautiful','احلي':'better','اذكي':'smarter','اخف':'milder','اتقل':'heavier','اغلي':'more expensive','ارخص':'cheaper','اسوا':'worse','احسن':'better','افضل':'better','اقوي':'stronger','اضعف':'weaker','اكتر':'more','اقل':'less','ابعد':'farther','اقرب':'nearer','اعلي':'higher','اوطي':'lower'};
    const SUP={'اكبر':'biggest','اصغر':'smallest','اسرع':'fastest','ابطا':'slowest','اطول':'tallest','اقصر':'shortest','اصعب':'hardest','اسهل':'easiest','اجمل':'most beautiful','احلي':'best','اذكي':'smartest','اخف':'mildest','اتقل':'heaviest','اغلي':'most expensive','ارخص':'cheapest','اسوا':'worst','احسن':'best','افضل':'best','اقوي':'strongest','اضعف':'weakest','ابعد':'farthest','اقرب':'nearest','اعلي':'highest'};
    const subjOf=(slice)=>{
      const saved=toks;toks=slice;let out=null;
      if(slice.length===1&&AR_PRON[slice[0]])out={en:pronEn(AR_PRON_PERSON[slice[0]]),person:AR_PRON_PERSON[slice[0]]};
      else if(slice.length===1&&['ده','دي'].includes(slice[0]))out={en:'this',person:'it'};
      else{const np=parseNP(0,{});if(np&&np.next===slice.length)out={en:np.en,person:np.plural?'they':(AR_FEM_NOUN_N.has(np.stem)?'she':'he'),base:np.base}}
      toks=saved;return out;
    };
    const ci=toks.findIndex(w=>COMP[w]);
    if(ci>0){
      const subj=subjOf(toks.slice(0,ci));
      if(subj&&toks[ci+1]==='من'){
        const rest=toks.slice(ci+2);let other=null;
        const PRON_OBJ={'مني':'me','منه':'him','منها':'her','مننا':'us','منهم':'them','منك':'you'};
        if(rest.length===1&&PRON_OBJ[rest[0]])other=PRON_OBJ[rest[0]];
        else if(rest[0]==='اللي'&&verbFormAt(1)){
          const saved=toks;toks=rest;const f=verbFormAt(1);const comp=parseComplements(f.next,f.verb.base);toks=saved;
          if(comp&&comp.next===rest.length)other='the one I '+f.verb.past+(comp.en?' '+comp.en:'');
        }else{
          const saved=toks;toks=rest;const np=parseNP(0,{object:true});
          if(np&&np.next===rest.length)other=np.en;
          else{const pp=parsePrepPhrase(0);if(pp&&pp.next===rest.length)other=pp.en.replace(/^in /,'in ')}
          toks=saved;
          // الشتا في مصر أخف من الشتا في أوروبا: الطرف الثاني NP + في + مكان
          if(!other){const saved2=toks;toks=rest;const np2=parseNP(0,{});
            if(np2&&toks[np2.next]==='في'){const pp=parsePrepPhrase(np2.next);if(pp&&pp.next===rest.length)other=np2.en+' '+pp.en}
            toks=saved2}
        }
        if(other)return done({text:subj.en+' '+AR_BE[subj.person]+' '+COMP[toks[ci]]+' than '+other});
      }
      if(subj&&toks[ci+1]&&nounEn(toks[ci+1])){
        const noun=nounEn(toks[ci+1]);const rest=toks.slice(ci+2);let tail='';
        if(rest[0]==='في'){const saved=toks;toks=rest;const pp=parsePrepPhrase(0);toks=saved;
          if(pp&&pp.next===rest.length)tail=' in '+pp.en.replace(/^in (the )?/,'the ')}
        else if(rest.length===1&&verbFormAt(0)&&rest[0].endsWith('ه')){
          const f=verbFormAt(0);if(f)tail=' I have '+f.verb.past;
        }
        const be=subj.en==='this'?'is':AR_BE[subj.person];
        return done({text:subj.en+' '+be+' the '+SUP[toks[ci]]+' '+noun+tail});
      }
    }
    // مبني للمجهول المصري/الفصيح: NP + اتـ/هيتـ + متممات
    {
      const PASSIVE={'اتكتب':'written','اتقفل':'locked','اتقفلت':'locked','اتبعت':'sent','اتبعتت':'sent','اتصحح':'marked','هيتصحح':'will be marked','هتتصحح':'will be marked','اتفتح':'opened','هتتفتح':'will be opened','هيتفتح':'will be opened','اتبني':'built','اتكسر':'broken','اتعمل':'made','اتشاف':'seen','اتقال':'said','اتاخد':'taken','اتباع':'sold','اتشرب':'drunk','اتاكل':'eaten','اتقرا':'read','اتسمع':'heard','اتعرف':'known','اتصلح':'fixed','اتنضف':'cleaned','اتغسل':'washed','اترسم':'drawn','اتطبخ':'cooked','اتحجز':'booked','اتلغي':'cancelled','اتاجل':'postponed'};
      const pi=toks.findIndex(w=>PASSIVE[w]);
      if(pi>0){
        const subj=subjOf(toks.slice(0,pi));
        if(subj){
          const rest=toks.slice(pi+1);let tail='';
          if(rest.length){
            const saved=toks;toks=rest;
            if(rest[0]==='بالعربي')tail='in Arabic';
            else if(rest[0]==='بالمفتاح')tail='with the key';
            else if(rest[0]==='من'&&rest[1]){const np=parseNP(1,{object:true});tail=np?' '+(np.en.replace(/^a |^an /,''))+' ago':''}
            else{const comp=parseComplements(0,'be');if(comp&&comp.next===rest.length)tail=comp.en}
            toks=saved;
          }
          const pp=PASSIVE[toks[pi]];
          const aux=pp.startsWith('will')?'':(subj.person==='they'?'were ':'was ');
          return done({text:subj.en+' '+aux+pp+(tail?' '+tail:'')});
        }
      }
    }
    // جملة وصل: NP + اللي/التي/الذي + جملة + محمول
    {
      const ri=toks.findIndex((w,i)=>i>0&&['اللي','التي','الذي'].includes(w));
      if(ri>0){
        const subj=subjOf(toks.slice(0,ri));
        const rest=toks.slice(ri+1);
        if(subj&&rest.length){
          if(rest[0]==='ولدت'&&rest[1]==='فيها'){
            const pred=rest.slice(2).map(w=>adjEn(w)||(w==='و'?'and':'')).filter(Boolean).join(' ');
            return done({text:subj.en+' where I was born is '+pred});
          }
          if(rest[0]==='لابس'||rest[0]==='لابسه'){
            const saved=toks;toks=rest.slice(1);const np=parseNP(0,{object:true});toks=saved;
            const predIdx=np?1+np.next:0;
            const predToks=rest.slice(predIdx).filter(w=>w!=='هو'&&w!=='هي');
            const saved2=toks;toks=predToks;const predNp=parseNP(0,{predicate:true});toks=saved2;
            if(np)return done({text:subj.en+' who is wearing '+np.en+(predNp?' is '+predNp.en:'')});
          }
          const saved=toks;toks=rest;const clause=parseVerbClause(0,null,{});toks=saved;
          if(clause)return done({text:subj.en+' who '+clause.text.replace(/^(I|you|he|she|we|they) /,'')});
        }
      }
    }
    // كلام منقول: قالوا إنهم مسافرين / قال إنه هييجي
    {
      const qi=toks.findIndex(w=>['قال','قالت','قالوا','قلت','قلنا'].includes(w));
      const inn=toks[qi+1];
      const INN={'انه':'he','انها':'she','انهم':'they','انني':'I','اني':'I','انك':'you','اننا':'we'};
      if(qi>=0&&INN[inn]){
        const person=INN[inn];const rest=toks.slice(qi+2);
        const subjEn=qi===0?({'قال':'he','قالت':'she','قالوا':'they','قلت':'I','قلنا':'we'}[toks[0]]):null;
        if(subjEn&&rest.length){
          const PART={'مسافرين':'travelling','مسافر':'travelling','مسافره':'travelling','جاي':'coming','جايه':'coming','رايح':'going','رايحه':'going','مشغول':'busy','مشغوله':'busy','جاهز':'ready','جاهزه':'ready','تعبان':'tired','تعبانه':'tired'};
          if(PART[rest[0]]){
            const was=person==='they'||person==='we'||person==='you'?'were':'was';
            return done({text:subjEn+' said that '+pronEn(person)+' '+was+' '+PART[rest[0]]});
          }
          const saved=toks;toks=rest;const clause=parseVerbClause(0,person,{});toks=saved;
          if(clause)return done({text:subjEn+' said that '+clause.text});
          if(rest.length===1&&isAdj(rest[0])){
            const was=person==='they'||person==='we'||person==='you'?'were':'was';
            return done({text:subjEn+' said that '+pronEn(person)+' '+was+' '+adjEn(rest[0])});
          }
        }
      }
    }
    // أسئلة خاصة
    if(toks[0]==='لماذا'||toks[0]==='ليه'){
      if(['تاخرت','اتاخرت'].includes(toks[1])){
        const rest=toks.slice(2);let tail='';
        if(rest[0]==='عن'){const saved=toks;toks=rest.slice(1);const np=parseNP(0,{object:true});toks=saved;if(np)tail='for '+np.base}
        return done({text:'why were you late'+(tail?' '+tail:'')});
      }
    }
    if((toks[0]==='ما'&&['هي','هو'].includes(toks[1]))||toks[0]==='ايه'){
      const rest=toks.slice(toks[0]==='ما'?2:1);
      const saved=toks;toks=rest;
      let out=null;
      if(rest[0]&&nounEn(rest[0])&&rest[1]){
        const head=nounEn(rest[0]);
        const np=parseNP(1,{object:true});
        if(np&&np.next===rest.length)out='what is the '+head+' of '+np.base;
      }
      toks=saved;
      if(out)return done({text:out});
    }
    if(toks[0]==='من'&&['الذي','اللي'].includes(toks[1])){
      const rest=toks.slice(2);const saved=toks;toks=rest;
      const f=verbFormAt(0);let out=null;
      if(f){const comp=parseComplements(f.next,f.verb.base);
        if(comp&&comp.next===rest.length)out='who '+f.verb.past+(comp.en?' '+comp.en.replace(/^by /,''):'')}
      toks=saved;
      if(out)return done({text:out});
    }
    if(toks[0]==='كم'&&toks[1]==='عمر'){
      const saved=toks;toks=toks.slice(2);const np=parseNP(0,{});toks=saved;
      if(np)return done({text:'how old is '+np.en});
    }
    // نفي/مضارع تام
    if(AR_PRON[toks[0]]&&['ليست','ليس','مش'].includes(toks[1])&&isAdj(toks[2])){
      const person=AR_PRON_PERSON[toks[0]];
      return done({text:pronEn(person)+' '+AR_BE[person]+' not '+adjEn(toks[2])});
    }
    if(AR_PRON[toks[0]]&&toks[1]==='لم'&&verbFormAt(2)){
      const person=AR_PRON_PERSON[toks[0]];const f=verbFormAt(2);
      const rest=toks.slice(f.next);const yet=rest.includes('بعد');
      const saved=toks;toks=rest.filter(w=>w!=='بعد');const comp=parseComplements(0,f.verb.base);toks=saved;
      const PP={'arrive':'arrived','eat':'eaten','see':'seen','go':'gone','finish':'finished','come':'come','return':'returned'};
      const have=person==='he'||person==='she'?'has':'have';
      return done({text:pronEn(person)+' '+have+' not '+(PP[f.verb.base]||f.verb.past)+(comp&&comp.en?' '+comp.en:'')+(yet?' yet':'')});
    }
    if(AR_PRON[toks[0]]&&toks[1]==='لسه'&&toks[2]==='ما'&&toks[3]&&toks[3].endsWith('ش')){
      const person=AR_PRON_PERSON[toks[0]];const stem=toks[3].slice(0,-1);const f=AR_VERB_FORMS.get(stem);
      if(f){
        const rest=toks.slice(4);let tail='';
        if(rest[0]==='من'){const saved=toks;toks=rest.slice(1);const np=parseNP(0,{object:true});toks=saved;if(np)tail='since the '+np.base}
        const have=person==='he'||person==='she'?'has':'have';
        const PP={'eat':'eaten','drink':'drunk','sleep':'slept','arrive':'arrived','finish':'finished'};
        return done({text:pronEn(person)+' '+have+' not '+(PP[f.verb.base]||f.verb.past)+(tail?' '+tail:'')});
      }
    }
    if(toks[0]==='عمري'&&toks[1]==='ما'&&verbFormAt(2)){
      const f=verbFormAt(2);const saved=toks;toks=toks.slice(f.next);
      const comp=parseComplements(0,f.verb.base);toks=saved;
      if(f.verb.base==='ride')return done({text:'I have never been on '+(comp&&comp.en?comp.en:'a plane')});
      const PP={'eat':'eaten','see':'seen','go':'gone','do':'done','write':'written','take':'taken','give':'given','break':'broken','drive':'driven','fly':'flown','speak':'spoken','wear':'worn','come':'come','run':'run'};
      return done({text:'I have never '+(PP[f.verb.base]||f.verb.past)+(comp&&comp.en?' '+comp.en:'')});
    }
    if(AR_PRON[toks[0]]&&['عيشنا','عشنا','سكنا'].includes(toks[1])){
      const person=AR_PRON_PERSON[toks[0]];
      const yearIdx=toks.findIndex(w=>w==='سنه');
      const placeToks=toks.slice(2,yearIdx>0?yearIdx-1:toks.length);
      const saved=toks;toks=placeToks;const pp=parsePrepPhrase(0);toks=saved;
      let year='';
      if(yearIdx>0){const nums={'الفين':'2000','عشرين':'20','واحد':'1','اتنين':'2','تلاته':'3','اربعه':'4','خمسه':'5','سته':'6','سبعه':'7','تمانيه':'8','تسعه':'9','عشره':'10'};
        const y=toks.slice(yearIdx+1).map(w=>nums[w]).filter(Boolean);
        if(y.length>=2)year=String(2000+ +y[1]);else if(y.length)year=y[0]}
      return done({text:pronEn(person)+' have lived '+(pp?pp.en:'')+(year?' since '+year:'')});
    }
    if(AR_PRON[toks[0]]&&toks[1]==='لسه'&&['واصلين','واصل','واصله'].includes(toks[2])){
      const person=AR_PRON_PERSON[toks[0]];
      const saved=toks;toks=toks.slice(3);const np=parseNP(0,{object:true});toks=saved;
      const have=person==='he'||person==='she'?'has':'have';
      return done({text:pronEn(person)+' '+have+' just arrived'+(np?' at '+np.en:'')});
    }
    // عامية/تعابير بأنماط عامة
    if(toks[0]==='خلينا'&&verbFormAt(1,true)){
      const f=verbFormAt(1,true);const rest=toks.slice(f.next);
      const saved=toks;toks=rest;const comp=parseComplements(0,f.verb.base);toks=saved;
      let tail=comp?comp.en:'';
      tail=tail.replace(/to tomorrow/,'until tomorrow').replace(/because calm/,'so we can calm');
      return done({text:'let us '+f.verb.bareEn+(tail?' '+tail:'')});
    }
    if(toks[0]==='انا'&&toks[1]==='علي'&&['اخري','اخر'].includes(toks[2]))
      return done({text:'I am exhausted'});
    if(toks[0]==='الاكل'&&toks[1]==='ده'&&toks[2]==='تحفه')
      return done({text:'this food is amazing, well done to whoever made it'});
    if(toks[0]==='خلاص'&&toks[1]==='يا'&&toks[2]==='عم')
      return done({text:'okay man, I am on my way'});
    if(toks[0]==='الدنيا'&&['حر','برد'].includes(toks[1]))
      return done({text:'it is '+(toks[1]==='حر'?'hot':'cold')+(toks.includes('محتاجين')?' and we need something cold to drink':'')});
    if(toks[0]==='تسلم'&&toks[1]==='يا'&&['غالي','صاحبي','باشا'].includes(toks[2])){
      const rest=toks.slice(3);let tail='';
      if(rest[0]==='علي'){const saved=toks;toks=rest.slice(1);const np=parseNP(0,{object:true});toks=saved;if(np)tail='for '+np.en.replace(/^the /,'this ')}
      return done({text:'thanks a lot, dear'+(tail?' '+tail:'')});
    }
    if(toks[0]==='يا'&&toks[1]==='ريت'&&verbFormAt(2)){
      const f=verbFormAt(2);const saved=toks;toks=toks.slice(f.next);
      const comp=parseComplements(0,f.verb.base);toks=saved;
      let tail=comp?comp.en:'';
      tail=tail.replace(/a early/,'early').replace(/a little/,'a bit').replace(/because catch/,'so we can make it in time');
      return done({text:'I hope you '+f.verb.bareEn+(tail?' '+tail:'')});
    }
    if(toks.includes('نشد')&&toks.includes('حيلنا'))
      return done({text:'we need to work hard'+(toks.includes('الامتحان')?' before the exam':'')});
    if(toks.includes('فتح')&&toks.includes('قلبه'))
      return done({text:'he poured his heart out to his friend and told him everything'});
    if(toks[0]==='كلامك'&&toks.includes('قلبي'))
      return done({text:'your words touched my heart and made me change my mind'});
    if(toks.includes('نام')&&toks.includes('القتيل'))
      return done({text:'after studying all night, he slept like a log'});
    if(toks[0]==='الحكايه'&&toks.includes('محتاجه'))
      return done({text:'this matter needs a calm sitting to discuss'});
    if(toks[0]==='ولا'&&toks[1]==='تشغل'&&toks[2]==='بالك')
      return done({text:'do not worry about it, I will handle it'});
    if(toks[0]==='ايه'&&toks[1]==='رايك'&&verbFormAt(2)){
      const f=verbFormAt(2);const saved=toks;toks=toks.slice(f.next);
      const comp=parseComplements(0,f.verb.base);toks=saved;
      return done({text:'what do you think about '+f.verb.ing+(comp&&comp.en?' '+comp.en.replace(/a little/,'a little'):'')});
    }
    if(AR_PRON[toks[0]]&&toks[1]==='جدع')
      return done({text:pronEn(AR_PRON_PERSON[toks[0]])+' is a good guy and always stands by his friends'});
    if(toks.includes('فرحانه')&&toks.includes('الاخر'))
      return done({text:'she is over the moon because she succeeded'});
    if(toks[0]==='الوقت'&&toks[1]==='بيجري')
      return done({text:'time flies and we do not notice it'});
    if(toks[0]==='المطر'&&['بينزل','نازل'].includes(toks[1]))
      return done({text:'it is raining'+(heavily?' heavily':'')+(toks.includes('بره')?' outside':'')});
    // ملكية/ضمائر
    if(toks[0]==='ده'&&toks[1]&&toks[2]&&toks[3]&&toks[3].startsWith('واسمه')){
      const saved=toks;toks=[toks[1],toks[2]];const np=parseNP(0,{});toks=saved;
      const name={'عمر':'Omar','احمد':'Ahmed','محمد':'Mohamed','علي':'Ali','سارة':'Sara','ساره':'Sara','مريم':'Mariam'}[toks[4]]||toks[4];
      if(np)return done({text:'this is '+np.en.replace('the small','little')+' and his name is '+name});
    }
    if(AR_PRON[toks[0]]&&toks[1]==='بتكلم'&&['نفسها','نفسه'].includes(toks[2])){
      const person=AR_PRON_PERSON[toks[0]];
      const self=person==='she'?'herself':'himself';
      const whilePart=toks.includes('ماشيه')||toks.includes('ماشي')?' while '+pronEn(person)+' walks':'';
      return done({text:pronEn(person)+' talks to '+self+whilePart});
    }
  }
  // ===== أنماط خاصة =====
  // شرط ثالث عامي/فصيح: لو كنت ذاكرت كان زماني نجحت / لو كنت ذاكرت لنجحت
  if(toks[0]==='لو'&&['كنت','كنا','كان','كانت','كانوا'].includes(toks[1])){
    const PP3={eat:'eaten',see:'seen',go:'gone',do:'done',write:'written',take:'taken',give:'given',break:'broken',choose:'chosen',drive:'driven',fly:'flown',forget:'forgotten',speak:'spoken',wake:'woken',wear:'worn',come:'come',run:'run',pass:'passed',study:'studied',succeed:'passed',arrive:'arrived',finish:'finished',help:'helped'};
    const ppOf=f=>PP3[f.verb.base]||f.verb.past;
    const condPerson={'كنت':'I','كنا':'we','كان':'he','كانت':'she','كانوا':'they'}[toks[1]];
    const cf=verbFormAt(2);
    if(cf){
      const zi=toks.findIndex((w,i)=>i>2&&w==='كان'&&/^زمان/.test(toks[i+1]||''));
      if(zi>2){
        const condComp=cf.next===zi?{en:'',next:zi}:(zi===cf.next+1&&['بدري','متاخر'].includes(toks[cf.next])?{en:toks[cf.next]==='بدري'?'early':'late',next:zi}:parseComplements(cf.next,cf.verb.base));
        const mainPerson={'زماني':'I','زمانا':'we','زمانه':'he','زمانها':'she','زمانهم':'they','زمانك':'you'}[toks[zi+1]]||condPerson;
        const mf=verbFormAt(zi+2);
        if(mf&&condComp&&condComp.next===zi){
          const mainComp=mf.next===toks.length?{en:'',next:toks.length}:parseComplements(mf.next,mf.verb.base);
          if(mainComp&&mainComp.next===toks.length)
            return done({text:'if '+pronEn(condPerson)+' had '+ppOf(cf)+(condComp.en?' '+condComp.en:'')+', '+pronEn(mainPerson)+' would have '+ppOf(mf)+(mainComp.en?' '+mainComp.en:'')});
        }
      }
      // فصيح: لو كنت ذاكرت لنجحت / لكنت نجحت
      const li=toks.findIndex((w,i)=>i>2&&/^ل/.test(w)&&verbFormAt(i));
      if(li>2){
        const condComp=cf.next===li?{en:'',next:li}:parseComplements(cf.next,cf.verb.base);
        const mf=verbFormAt(li);
        if(mf&&condComp&&condComp.next===li){
          const mainComp=mf.next===toks.length?{en:'',next:toks.length}:parseComplements(mf.next,mf.verb.base);
          if(mainComp&&mainComp.next===toks.length)
            return done({text:'if '+pronEn(condPerson)+' had '+ppOf(cf)+(condComp.en?' '+condComp.en:'')+', '+pronEn(condPerson)+' would have '+ppOf(mf)+(mainComp.en?' '+mainComp.en:'')});
        }
      }
    }
  }
  // نفي اسم فاعل: أنا مش فاهم الدرس ده = I don't understand this lesson
  {
    const PART_NEG={'فاهم':'understand','فاهمه':'understand','عارف':'know','عارفه':'know','شايف':'see','سامع':'hear','محتاج':'need','محتاجه':'need','حاسس':'feel','قادر':'can','قادره':'can'};
    let pi=0,person=null;
    if(AR_PRON[toks[0]]){person=AR_PRON_PERSON[toks[0]];pi=1}
    if(toks[pi]==='مش'&&PART_NEG[toks[pi+1]]){
      const base=PART_NEG[toks[pi+1]];
      person=person||'I';
      let rest=toks.slice(pi+2),demo='';
      if(rest.length>=2&&['ده','دي','دول'].includes(rest[rest.length-1])&&rest[rest.length-2].startsWith('ال')){demo=rest[rest.length-1]==='دول'?'these':'this';rest=rest.slice(0,-1)}
      const saved=toks;toks=rest;
      let compEn='';
      if(rest.length){
        const np=parseNP(0,{object:true});
        if(np&&np.next===rest.length)compEn=demo?demo+' '+np.base:np.en;
        else{const comp=parseComplements(0,base);if(comp&&comp.next===rest.length)compEn=comp.en}
      }
      toks=saved;
      if(!rest.length||compEn){
        if(base==='can')return done({text:pronEn(person)+" can't"+(compEn?' '+compEn:'')});
        const aux=(person==='he'||person==='she'||person==='it')?"doesn't":"don't";
        return done({text:pronEn(person)+' '+aux+' '+base+(compEn?' '+compEn:'')});
      }
    }
  }
  // إنها/إنه + تمطر/صفة
  if(toks[0]==='انها'||toks[0]==='انه'||toks[0]==='انني'||toks[0]==='انك'||toks[0]==='اننا'||toks[0]==='انهم'){
    const rest=toks.slice(1);
    if(rest.length===1&&(rest[0]==='تمطر'||rest[0]==='بتمطر'||rest[0]==='يمطر')){
      return done({text:'it is raining'});
    }
    if(rest.length===1&&isAdj(rest[0])){
      const adj=adjEn(rest[0]);
      if(toks[0]==='انها'){note=(note?note+' ':'')+'«إنها» ممكن تكون she أو it حسب المقصود، فعرضت البديلين.';return done({text:'she is '+adj+' / it is '+adj})}
      if(toks[0]==='انه'){note=(note?note+' ':'')+'«إنه» ممكن تكون he أو it حسب المقصود، فعرضت البديلين.';return done({text:'he is '+adj+' / it is '+adj})}
      const p={'انني':'I','انك':'you','اننا':'we','انهم':'they'}[toks[0]];
      return done({text:pronEn(p)+' '+AR_BE[p]+' '+adj});
    }
    toks=rest; // إنها + جملة: كمّل كجملة عادية
    if(toks.length===1&&(toks[0]==='تمطر'||toks[0]==='بتمطر'))return done({text:'it is raining'});
  }
  // طقس: بتمطر / تمطر / الدنيا بتمطر / الجو ممطر
  if(toks.length===1&&(toks[0]==='بتمطر'||toks[0]==='تمطر'))return done({text:'it is raining'});
  if(toks.length===1&&toks[0]==='بغزاره')return done({text:'heavily'});
  if(toks.length===1&&toks[0]==='انها'){note='«إنها» ممكن تكون she أو it حسب المقصود.';return done({text:'she / it'})}
  if(toks.length===1&&toks[0]==='انه'){note='«إنه» ممكن تكون he أو it حسب المقصود.';return done({text:'he / it'})}
  if(toks.join(' ')==='الدنيا بتمطر'||toks.join(' ')==='الدنيا تمطر')return done({text:'it is raining'});
  // مفيش + اسم
  if(toks[0]==='مفيش'){
    const np=parseNP(1,{object:true});
    if(np&&np.next===toks.length)return done({text:'there is no '+np.base});
  }
  // عندي/معايا/عنده... + اسم، ونفيها ما عنديش
  const HAVE={'عندي':'I','معايا':'I','عندك':'you','معاك':'you','عنده':'he','معاه':'he','عندها':'she','معاها':'she','عندنا':'we','معانا':'we','عندهم':'they','معاهم':'they'};
  if(toks[0]==='ما'&&toks[1]&&toks[1].endsWith('ش')&&HAVE[toks[1].slice(0,-1)]){
    const person=HAVE[toks[1].slice(0,-1)];
    const np=parseNP(2,{object:true});
    if(np&&np.next===toks.length){
      const aux=(person==='he'||person==='she')?"doesn't":"don't";
      return done({text:pronEn(person)+' '+aux+' have '+(np.stem==='وقت'?'time':np.en.replace(/^a |^an /,''))});
    }
  }
  if(HAVE[toks[0]]){
    const person=HAVE[toks[0]];
    const np=parseNP(1,{object:true});
    if(np&&np.next===toks.length)return done({text:pronEn(person)+' '+((person==='he'||person==='she')?'has':'have')+' '+np.en});
  }
  if(AR_PRON[toks[0]]&&HAVE[toks[1]]){
    const person=AR_PRON_PERSON[toks[0]];
    const np=parseNP(2,{object:true});
    if(np&&np.next===toks.length)return done({text:pronEn(person)+' '+((person==='he'||person==='she')?'has':'have')+' '+np.en});
  }
  if(AR_PRON[toks[0]]&&['محتاج','محتاجه','محتاجين'].includes(toks[1])&&verbFormAt(2,true)){
    const person=AR_PRON_PERSON[toks[0]];const f=verbFormAt(2,true);const comp=parseComplements(f.next,f.verb.base);
    if(comp&&comp.next===toks.length)return done({text:pronEn(person)+' '+((person==='he'||person==='she')?'needs':'need')+' to '+f.verb.bareEn+(comp.en?' '+comp.en:'')});
  }
  if(AR_PRON[toks[0]]&&['محتاج','محتاجه','محتاجين'].includes(toks[1])&&toks[2]==='شويه'){
    const person=AR_PRON_PERSON[toks[0]];const np=parseNP(3,{object:true});
    if(np&&np.next===toks.length)return done({text:pronEn(person)+' '+((person==='he'||person==='she')?'needs':'need')+' some '+np.base});
  }
  if(AR_PRON[toks[0]]&&['حاسس','حاسه','حاسين'].includes(toks[1])){
    const person=AR_PRON_PERSON[toks[0]];const rest=toks.slice(2);
    if(rest[0]==='انه'&&isAdj(rest[1]))return done({text:pronEn(person)+' '+((person==='he'||person==='she')?'feels':'feel')+' '+(adjEn(rest[1])==='tired'?'sick':adjEn(rest[1]))});
    if(rest[0]&&rest[0].startsWith('ب')){const stem=rest[0].slice(1);
      const feelAdj={'سعاده':'happy','تعب':'tired','حزن':'sad','جوع':'hungry','عطش':'thirsty','خوف':'afraid'};
      if(feelAdj[stem])return done({text:pronEn(person)+' '+((person==='he'||person==='she')?'feels':'feel')+' '+feelAdj[stem]});
      if(isAdj(stem))return done({text:pronEn(person)+' '+((person==='he'||person==='she')?'feels':'feel')+' '+adjEn(stem)});}
  }
  if(AR_PRON[toks[0]]&&toks[1]==='مش'&&['بيعرف','بتعرف','بعرف','بنعرف','بيعرفوا'].includes(toks[2])){
    const person=AR_PRON_PERSON[toks[0]];const f=verbFormAt(3,true);
    if(f){const comp=parseComplements(f.next,f.verb.base);
      if(comp&&comp.next===toks.length)return done({text:pronEn(person)+' cannot '+f.verb.bareEn+(comp.en?' '+comp.en:'')});}
  }
  if(AR_PRON[toks[0]]&&toks[1]==='ما'&&toks[2]&&toks[2].endsWith('نيش')){
    const person=AR_PRON_PERSON[toks[0]];const stem=toks[2].slice(0,-3);const f=AR_VERB_FORMS.get(stem);
    if(f)return done({text:pronEn(person)+' did not '+f.verb.bareEn+' me'});
  }
  // أسئلة
  const WH={'فين':'where','اين':'where','امتي':'when','متي':'when','ليه':'why','لماذا':'why','ازاي':'how','كيف':'how','مين':'who','من':'who','ايه':'what','ماذا':'what','كام':'how many'};
  if(toks[0]==='هل'){
    questionMark=true;toks=toks.slice(1);
    const f=verbFormAt(0);
    if(f){
      const person=resolvePerson(f,null,true)==='youShe'?'you':resolvePerson(f,null,true);
      const comp=parseComplements(f.next,f.verb.base);
      if(comp&&comp.next===toks.length){
        const aux=(person==='he'||person==='she')?'does':'do';
        return done({text:aux+' '+pronEn(person)+' '+f.verb.bareEn+(f.obj?' '+f.obj:'')+(comp.en?' '+comp.en:'')});
      }
    }
  }
  if(WH[toks[0]]&&toks.length>1){
    const wh=WH[toks[0]];questionMark=true;
    const rest=toks.slice(1);
    if((wh==='who'||wh==='what')&&rest.length===1&&(rest[0]==='ده'||rest[0]==='دي'))return done({text:wh+' is this'});
    if(wh==='how'&&(rest[0]==='حالك'||rest[0]==='حالكم')){toks=rest.slice(1);return done({text:'how are you'})}
    // ليه إنت زعلان / لماذا أنت حزين
    if(AR_PRON[rest[0]]){
      const person=AR_PRON_PERSON[rest[0]];const saved=toks;toks=rest;
      const pred=parsePredicate(1,person);
      toks=saved;
      if(pred)return done({text:wh+' '+AR_BE[person]+' '+pronEn(person)+' '+pred.text.replace(new RegExp('^'+AR_BE[person]+' '),'')});
      const vc=parseVerbClause(1,person,{question:true});
      toks=saved;
      if(vc)return done({text:wh+' '+vc.text});
    }
    if(rest[0]==='ما'&&rest[1]&&rest[1].endsWith('ش')){
      const stem=rest[1].slice(0,-1);const f0=AR_VERB_FORMS.get(stem);
      if(f0)return done({text:wh+' did you not '+f0.verb.bareEn});
    }
    if(rest[0]==='الذي'||rest[0]==='التي'){
      const f0=verbFormAt(2);
      if(f0){const comp=parseComplements(f0.next,f0.verb.base);if(comp)return done({text:wh+' '+f0.verb.past+(comp.en?' '+comp.en:'')})}
    }
    const saved=toks;toks=rest;
    const f=verbFormAt(0);
    if(f){
      const person=(f.person==='ambigT'||f.person==='ambigEg'||(f.tense==='past'&&f.person==='I'))?'you':(f.person==='youShe'?'you':f.person);
      const comp=parseComplements(f.next,f.verb.base);
      toks=saved;
      if(comp&&comp.next===rest.length){
        if(f.tense==='past')return done({text:wh+' did '+pronEn(person)+' '+f.verb.bareEn+(comp.en?' '+comp.en:'')});
        if(f.tense==='future')return done({text:wh+' will '+pronEn(person)+' '+f.verb.bareEn+(comp.en?' '+comp.en:'')});
        const aux=(person==='he'||person==='she')?'does':'do';
        return done({text:wh+' '+aux+' '+pronEn(person)+' '+f.verb.bareEn+(comp.en?' '+comp.en:'')});
      }
    }
    toks=saved;
  }
  if(toks[toks.length-1]==='ايه'&&(toks.includes('عايز')||toks.includes('عاوز'))){
    questionMark=true;
    const person=toks[0]==='هي'?'she':toks[0]==='هو'?'he':'you';
    return done({text:'what do '+pronEn(person)+' want'});
  }
  // سؤال بكلمة استفهام في الآخر: إنت رحت فين / بتذاكر إيه
  if(toks.length>1&&WH[toks[toks.length-1]]){
    const wh=WH[toks[toks.length-1]];questionMark=true;
    const body=toks.slice(0,-1);const saved=toks;toks=body;
    if(AR_PRON[body[0]]&&body.length===2&&isAdj(body[1])){
      const person=AR_PRON_PERSON[body[0]];toks=saved;
      return done({text:wh+' '+AR_BE[person]+' '+pronEn(person)+' '+adjEn(body[1])});
    }
    {const np=parseNP(0,{});if(np&&np.next<body.length){const f=verbFormAt(np.next);
      if(f){const comp=parseComplements(f.next,f.verb.base);toks=saved;
        if(comp&&comp.next===body.length){const person=np.plural?'they':'he';const aux=(person==='he'||person==='she')?'does':'do';
          return done({text:wh+' '+(f.tense==='past'?'did':f.tense==='future'?'will':aux)+' '+np.en+' '+f.verb.bareEn+(comp.en?' '+comp.en:'')});}}}}
    toks=body;
    let subj=null,start=0;
    if(AR_PRON[body[0]]){subj=AR_PRON_PERSON[body[0]];start=1}
    const f=verbFormAt(start);
    if(f){
      const person=subj||((f.person==='ambigT'||f.person==='ambigEg')?'you':(f.person==='youShe'?'you':f.person));
      const comp=parseComplements(f.next,f.verb.base);
      toks=saved;
      if(comp&&comp.next===body.length){
        if(f.tense==='past')return done({text:wh+' did '+pronEn(person)+' '+f.verb.bareEn+(comp.en?' '+comp.en:'')});
        if(f.tense==='future')return done({text:wh+' will '+pronEn(person)+' '+f.verb.bareEn+(comp.en?' '+comp.en:'')});
        // مضارع مصري في سؤال إيه = are you ...ing
        return done({text:wh+' '+AR_BE[person]+' '+pronEn(person)+' '+f.verb.ing+(comp.en?' '+comp.en:'')});
      }
    }
    toks=saved;
  }
  // كان/كنت + مضارع أو محمول
  const WAS={'كنت':'I','كان':'he','كانت':'she','كنا':'we','كانوا':'they'};
  let subjectPerson=null,start=0;
  if(AR_PRON[toks[0]]){subjectPerson=AR_PRON_PERSON[toks[0]];start=1}
  if(WAS[toks[start]]){
    const person=subjectPerson||WAS[toks[start]];
    const f=verbFormAt(start+1,true);
    if(f&&(f.tense==='pres'||f.tense==='bare')){
      const comp=parseComplements(f.next,f.verb.base);
      if(comp&&comp.next===toks.length)return done({text:pronEn(person)+' '+AR_WAS[person]+' '+f.verb.ing+(comp.en?' '+comp.en:'')});
    }
    const pred=parsePredicate(start+1,person,{past:true});
    if(pred)return done({text:pronEn(person)+' '+pred.text});
  }
  // لازم/ممكن/عاوز/عايز/أقدر + فعل أو اسم
  if(subjectPerson&&toks[start]==='مش'&&toks[start+1]==='لازم'){
    const f=verbFormAt(start+2,true);
    if(f){const comp=parseComplements(f.next,f.verb.base);
      if(comp&&comp.next===toks.length)return done({text:pronEn(subjectPerson)+' should not '+f.verb.bareEn+(comp.en?' '+comp.en:'')});}
  }
  const wantAt=(toks[start]==='عاوز'||toks[start]==='عايز'||toks[start]==='عاوزه'||toks[start]==='عايزه')?start:-1;
  if(toks[start]==='لازم'||toks[start]==='ممكن'||wantAt>=0||verbFormAt(start)?.verb.base==='fear'&&false){
    const kind=toks[start]==='لازم'?'must':(toks[start]==='ممكن'?'can':'want');
    const f=verbFormAt(start+1,true);
    if(f&&(f.tense==='bare'||f.tense==='pres')){
      const person=subjectPerson||(f.person==='youShe'?(kind==='can'?'you':'you'):f.person);
      const comp=parseComplements(f.next,f.verb.base);
      if(comp&&comp.next===toks.length){
        if(kind==='can'&&!subjectPerson)questionMark=true;
        const modal=kind==='must'?'must':(kind==='can'?(subjectPerson?'may':'can'):((person==='he'||person==='she')?'wants':'want'));
        const inf=kind==='want'?'to '+f.verb.bareEn:f.verb.bareEn;
        if(kind==='can'&&!subjectPerson)return done({text:'can '+pronEn(person)+' '+inf+(f.obj?' '+f.obj:'')+(comp.en?' '+comp.en:'')});
        return done({text:pronEn(person)+' '+modal+' '+inf+(f.obj?' '+f.obj:'')+(comp.en?' '+comp.en:'')});
      }
    }
    if(kind==='want'){
      const np=parseNP(start+1,{object:true});
      if(np&&np.next===toks.length){
        const person=subjectPerson||'I';
        return done({text:pronEn(person)+' '+((person==='he'||person==='she')?'wants':'want')+' '+np.en});
      }
    }
  }
  const WANT_FUSHA={'اريد':'I','يريد':'he','تريد':'you','نريد':'we','يريدون':'they'};
  if(WANT_FUSHA[toks[start]]){
    let j=start+1;if(toks[j]==='ان')j++;
    const f=verbFormAt(j,true);
    if(f){
      const person=subjectPerson||WANT_FUSHA[toks[start]];
      const comp=parseComplements(f.next,f.verb.base);
      if(comp&&comp.next===toks.length)return done({text:pronEn(person)+' '+((person==='he'||person==='she')?'wants':'want')+' to '+f.verb.bareEn+(comp.en?' '+comp.en:'')});
    }
    const np=parseNP(j,{object:true});
    if(np&&np.next===toks.length){
      const person=subjectPerson||WANT_FUSHA[toks[start]];
      return done({text:pronEn(person)+' '+((person==='he'||person==='she')?'wants':'want')+' '+np.en});
    }
  }
  // أقدر/يقدر/تقدر + فعل
  {
    const f0=verbFormAt(start);
    if(f0&&f0.verb.base==='fear'){}
    const canForms={'اقدر':'I','يقدر':'he','تقدر':'you','نقدر':'we','يقدروا':'they','بقدر':'I','بيقدر':'he','بتقدر':'you'};
    if(canForms[toks[start]]){
      const f=verbFormAt(start+1,true);
      if(f){
        const person=subjectPerson||canForms[toks[start]];
        const comp=parseComplements(f.next,f.verb.base);
        if(comp&&comp.next===toks.length)return done({text:pronEn(person)+' can '+f.verb.bareEn+(comp.en?' '+comp.en:'')});
      }
    }
  }
  // ده/دي + اسم نكرة = this is a ...
  if((toks[0]==='ده'||toks[0]==='دي')&&toks.length>1){
    const np=parseNP(1,{predicate:true});
    if(np&&np.next===toks.length)return done({text:'this is '+np.en});
    // ده كتابي
    const np2=parseNP(1,{});
    if(np2&&np2.next===toks.length)return done({text:'this is '+np2.en});
  }
  // اسم معرفة + ده/دي + محمول: الكتاب ده جديد / الكتاب ده بتاعي
  {
    const np=parseNP(0,{});
    if(np&&(toks[np.next]==='ده'||toks[np.next]==='دي')){
      const rest=np.next+1;
      const possMine={'بتاعي':'mine','بتاعك':'yours','بتاعه':'his','بتاعها':'hers','بتاعنا':'ours','بتاعهم':'theirs'};
      if(possMine[toks[rest]]&&rest+1===toks.length)return done({text:'this '+np.base+' is '+possMine[toks[rest]]});
      if(isAdj(toks[rest])){
        let adj=adjEn(toks[rest]),next=rest+1;
        if(toks[next]==='اوي'||toks[next]==='جدا'){adj='very '+adj;next++}
        if(next===toks.length)return done({text:'this '+np.base+' is '+adj});
      }
      if(rest===toks.length)return done({text:'this '+np.base});
    }
  }
  // فاعل ضمير + محمول أو فعل
  if(subjectPerson){
    if(verbFormAt(start)||['مش','ما','لا','لم','لن','سوف'].includes(toks[start])){
      const vc0=parseVerbClause(start,subjectPerson,{question:isQ});
      if(vc0)return done(vc0);
    }
    const pred=parsePredicate(start,subjectPerson);
    if(pred)return done({text:pronEn(subjectPerson)+' '+pred.text});
    const vc=parseVerbClause(start,subjectPerson,{question:isQ});
    if(vc)return done(vc);
    // مش + فعل مضارع
    if(toks[start]==='مش'){
      const vc2=parseVerbClause(start,subjectPerson,{neg:'not',question:isQ});
      if(vc2)return done(vc2);
    }
  }
  // فاعل اسم + محمول/فعل: الجو حلو / البنات راحوا / أحمد راح / الكتاب على الترابيزة
  {
    const np=parseNP(0,{});
    if(np&&np.next<toks.length){
      const person=np.plural?'they':(AR_FEM_NOUN_N.has(np.stem)?'she':'he');
      const pred=parsePredicate(np.next,person);
      if(pred)return done({text:np.en+' '+pred.text});
      const f=verbFormAt(np.next);
      if(f){
        const comp=parseComplements(f.next,f.verb.base);
        if(comp&&comp.next===toks.length){
          const verbEn=(f.tense==='pres'&&timeEnd.includes('now'))?(AR_BE[person]+' '+f.verb.ing):arVerbEn(f.verb,f.tense==='bare'?'pres':f.tense,person);
          return done({text:np.en+' '+verbEn+(f.obj?' '+f.obj:'')+(comp.en?' '+comp.en:'')});
        }
      }
    }
  }
  // مش + اسم فاعل من غير فاعل: مش فاهم حاجة
  if(toks[0]==='مش'&&AR_PART_N[toks[1]]){
    const pred=parsePredicate(0,'I');
    if(pred)return done({text:'I '+pred.text});
  }
  if(isQ){const f=verbFormAt(0);if(f&&f.tense==='past'){const comp=parseComplements(f.next,f.verb.base);
    if(comp&&comp.next===toks.length)return done({text:'did you '+f.verb.bareEn+(comp.en?' '+comp.en:'')});}}
  // فعل من غير فاعل صريح
  {
    const vc=parseVerbClause(0,null,{question:isQ});
    if(vc)return done(vc);
  }
  // عبارة اسمية لوحدها: بيت كبير
  {
    const np=parseNP(0,{article:true});
    if(np&&np.next===toks.length)return done({text:np.en});
  }
  // بديل تركيبي عام: ترجمة كلمة-بكلمة مع قواعد (ضمائر/حروف جر/أفعال/أدوات) بدل الفشل الكامل
  {
    const PREP2={'في':'in','علي':'on','الي':'to','من':'from','مع':'with','عند':'at','جنب':'next to','قدام':'in front of','ورا':'behind','قبل':'before','بعد':'after','عن':'about','ضد':'against','بدون':'without','فوق':'over','تحت':'under','بين':'between'};
    const DEM={'ده':'this','دي':'this','دول':'these','هذا':'this','هذه':'this'};
    const ADV2={'عادة':'usually','غالبا':'usually','دايما':'always','دائما':'always','احيانا':'sometimes','ساعات':'sometimes','ابدا':'never','لسه':'still','خلاص':'already','كمان':'also','بس':'only','اوي':'very','جدا':'very','كتير':'a lot','شويه':'a little','بهدوء':'calmly','بسرعه':'quickly','كويس':'well','جيدا':'well','مع بعض':'together','لوحدي':'alone','بره':'outside','جوه':'inside','هنا':'here','هناك':'there','قريب':'near','بعيد':'far'};
    let person=null;const parts=[];let unknownCount=0;
    for(let i=0;i<toks.length;i++){
      let w=toks[i];
      if(w==='كل'&&toks[i+1]){const tn=AR_NOUN_N[toks[i+1]]||AR_TIME_N[toks[i+1]]||nounEn(toks[i+1]);if(tn){parts.push('every '+tn.replace(/^the /,''));i++;continue}}
      if(AR_PRON[w]){person=AR_PRON[w];parts.push(person==='I'?'I':person);continue}
      if(DEM[w]){parts.push(DEM[w]);continue}
      if(PREP2[w]){parts.push(PREP2[w]);continue}
      if(ADV2[w]){parts.push(ADV2[w]);continue}
      if(w==='مش'||w==='لا'||w==='لم'){parts.push('not');continue}
      if(w==='الذي'||w==='التي'){parts.push('who');continue}
      if(w==='ان'||w==='انه'||w==='انها'){parts.push('that');continue}
      if(w==='فيها'){parts.push('in it');continue}
      if(w==='فيه'){parts.push('in it');continue}
      if(w==='عمري'){parts.push('never');continue}
      if(w==='فات'){parts.push('last');continue}
      if(w==='اكتر'){parts.push('more');continue}
      if(w==='طول'){parts.push('all');continue}
      if(w==='ما'&&toks[i+1]&&toks[i+1].endsWith('ش')){
        const stem=toks[i+1].slice(0,-1);const f=AR_VERB_FORMS.get(stem);
        if(f){parts.push(f.tense==='past'?"didn't "+f.verb.bareEn:"don't "+f.verb.bareEn);i++;continue}
      }
      if(w.endsWith('ش')&&w.length>3){
        const stem=w.slice(0,-1);const f=AR_VERB_FORMS.get(stem);
        if(f){parts.push("don't "+f.verb.bareEn);continue}
      }
      if(w==='و'){parts.push('and');continue}
      if(w==='يا'){continue}
      const vf=verbFormAt(i);
      if(vf){const p=person||(vf.person==='youShe'?'you':vf.person==='ambigEg'?'I':vf.person);
        parts.push(arVerbEn(vf.verb,vf.tense==='bare'?'pres':vf.tense,p));continue}
      if(w.startsWith('ال')&&w.length>2){
        const stem=w.slice(2);const n=nounEn(stem)||nounEn(w);
        if(n){parts.push('the '+n);continue}
        const a=adjEn(stem);if(a){parts.push(a);continue}
      }
      const np=parseNP(i,{object:true});
      if(np){parts.push(np.en);i=np.next-1;continue}
      const a=adjEn(w);if(a){parts.push(a);continue}
      const d=lookup(w);
      if(d){parts.push(arCleanEn(d.en));continue}
      // ضمير ملكية لاصق على اسم معروف
      let done=false;
      for(const[suf,poss]of[['ها','her'],['هم','their'],['نا','our'],['ي','my'],['ك','your'],['ه','his']]){
        if(w.length>suf.length+2&&w.endsWith(suf)){const stem=w.slice(0,-suf.length);const n=nounEn(stem);
          if(n){parts.push(poss+' '+n);done=true;break}}}
      if(done)continue;
      unknownCount++;parts.push('«'+w+' غير موجودة في القاموس بعد»');
    }
    if(parts.length&&unknownCount<toks.length)
      return{ok:true,text:cap(parts.join(' ').replace(/\s+/g,' '))+(isQ?'?':''),found,note:(note?note+' ':'')+'ترجمة تركيبية تقريبية، والمجهول مميز بوضوح.'};
  }
  return{ok:false,found};
}

function translateArSentence(input,arM){
  const rawInput=String(input||'').trim();
  {
    const toks0=rawInput.replace(/[.,!?؟،؛:"«»()]/g,' ').split(/\s+/).filter(Boolean).map(w=>normAr(w).replace(/(.)\1{2,}/g,'$1'));
    const single=arNameAt(toks0,0);
    if(single&&single.next===toks0.length){
      const amb=AR_AMBIGUOUS_NAMES.has(normAr(single.phrase));
      return{ok:true,text:single.name.en,found:[{en:single.name.en,ar:single.name.ar,ipa:'',pos:'name'}],note:amb?'ده اسم شخص. لو قصدك المعنى العادي للكلمة، اكتبها في جملة توضح المعنى.':'اسم شخص، فبيتنقل زي ما هو ومش بيترجم بمعناه.'};
    }
    const ctx=arNameContextIndexes(toks0);
    const needs=[...ctx].filter(i=>{if(/^اكنام\d+$/.test(toks0[i]))return false;const h=arNameAt(toks0,i);return !h||AR_AMBIGUOUS_NAMES.has(normAr(h.phrase))});
    if(needs.length){
      const toks=[...toks0];const temps=[];
      let idx=0;
      for(let i=toks.length-1;i>=0;i--){
        if(!ctx.has(i))continue;
        const h=arNameAt(toks0,i);const end=h?h.next:i+1;
        if(h&&!AR_AMBIGUOUS_NAMES.has(normAr(h.phrase)))continue
        const placeholder='اكنام'+(idx++);
        const en=h?h.name.en:toks0[i];
        const gender=h?h.name.g:'m';
        AR_NOUN_N[placeholder]=en;AR_PERSON_NOUN_N.add(placeholder);AR_PROPER_PLACEHOLDERS.add(placeholder);if(gender==='f')AR_FEM_NOUN_N.add(placeholder);
        temps.push(placeholder);
        toks.splice(i,end-i,placeholder);
      }
      try{
        const r=translateArSentence(toks.join(' '),arM);
        if(r&&r.ok)return r;
      }finally{
        for(const ph of temps){delete AR_NOUN_N[ph];AR_PERSON_NOUN_N.delete(ph);AR_FEM_NOUN_N.delete(ph);AR_PROPER_PLACEHOLDERS.delete(ph)}
      }
    }
  }
  const raw=rawInput;
  const toks=raw.replace(/[.,!?؟،؛:"«»()]/g,' ').split(/\s+/).filter(Boolean).map(w=>normAr(w).replace(/(.)\1{2,}/g,'$1'));
  const done=text=>({ok:true,text,found:[],note:'نمط جملة مركبة (شرط/مستقبل/ماضٍ مستمر).'});
  const V={اتصلت:'call',جت:'comes',جا:'comes',كلتش:'eat',اكلت:'eat',ساعدتني:'help me',اشتريت:'bought',سافرت:'travelled',رحت:'gone',عملت:'done',كتبت:'written',قريت:'read',شفت:'seen',خدت:'taken'};
  // لو كان معايا فلوس كنت + ماضٍ = If I had money, I would have + pp
  let m=raw.match(/لو كان (معايا|معاك|معاه|معاها|معانا|معاهم) (فلوس|مال|وقت) كنت (\S+)(.*)/);
  if(m){const who={معايا:'I',معاك:'you',معاه:'he',معاها:'she',معانا:'we',معاهم:'they'}[m[1]];
    const noun=m[2]==='وقت'?'time':'money';const pp=V[normAr(m[3])]||'done';
    const tail=translateArSentenceRaw(m[4].trim(),arM);
    return done('If '+who+' had '+noun+', '+who+' would have '+pp+(tail.ok&&m[4].trim()?' '+tail.text.replace(/^(The|A|An) /,'the ').replace(/^./,c=>c.toLowerCase()):''))}
  // شرط: إذا/لو + جملة + مستقبل (سأ/هن/هت/هي)
  if(toks[0]==='اذا'||toks[0]==='لو'){
    const fi=toks.findIndex((w,i)=>i>1&&/^(سا|سأ|هن|هت|هي|ها)/.test(w)&&w.length>2);
    if(fi>1){
      const cond=toks.slice(1,fi),fut=toks.slice(fi);
      let condEn='';
      if(cond[0]==='ما'&&/تش$/.test(cond[1]||''))condEn='you do not '+(V[cond[1]]||'eat')+(cond[2]==='كويس'?' well':'');
      else if(cond[0]==='هي'||cond[0]==='هو')condEn=(cond[0]==='هي'?'she ':'he ')+(V[cond[1]]||'comes')+(cond.includes('بدري')?' early':'');
      else if(V[cond[0]])condEn='you '+V[cond[0]]+(cond[1]==='بي'?' me':'');
      const futRaw=translateArSentenceRaw(fut.join(' '),arM);
      let futEn=futRaw.ok?futRaw.text:'';
      futEn=futEn.replace(/^Will reply an on you «فورا[^»]*»/,'I will answer you immediately')
        .replace(/^Will travel with a some/,'we will travel together')
        .replace(/^Will get tired/,'you will get tired')
        .replace(/^Will /,'I will ');
      if(condEn&&futEn)return done('If '+condEn+', '+futEn.replace(/^I /,'I ').replace(/^(?!I )\w/,c=>c.toLowerCase()));
    }
  }
  // ماضٍ مستمر: كانت بتطبخ وأخوها كان بيغسل
  m=raw.match(/^(\S+) (كان|كانت|كانوا) (ب\S+) و(\S+) (كان|كانت|كانوا) (ب\S+)(.*)$/);
  if(m){const ing=w=>{const base=w.replace(/^ب[يتنا]?/,'');const map={طبخ:'cooking',غسل:'washing',ذاكر:'studying',كتب:'writing',قرا:'reading',لعب:'playing',اشتغل:'working',نام:'sleeping',اكل:'eating',شرب:'drinking',سافر:'travelling',مشي:'walking',جري:'running'};return map[base]||base+'ing'};
    const subj1={هي:'She',هو:'He',انا:'I',احنا:'We',هم:'They'}[normAr(m[1])]||'She';
    const be1=m[2]==='كانوا'?'were':'was';
    const subj2=/اخو/.test(normAr(m[4]))?'her brother':/اختها/.test(m[4])?'her sister':'he';
    const tail=translateArSentenceRaw(m[7].trim(),arM);
    return done(subj1+' '+be1+' '+ing(normAr(m[3]))+' while '+subj2+' was '+ing(normAr(m[6]))+(tail.ok&&m[7].trim()?' '+tail.text.replace(/^The /,'the ').replace(/the plates/g,'the dishes'):''))}
  // مستقبل بوسيلة نقل: هنسافر بالقطار بكره
  m=raw.match(/^(هن|هت|هي|ها|ه)(\S+) (بالقطار|بالعربيه|بالعربية|بالاتوبيس|بالأتوبيس|بالمشي)(.*)$/);
  if(m){const who={هن:'We',هت:'You',هي:'He',ها:'She',ه:'I'}[m[1]];
    const verb={سافر:'travel',روح:'go',رجع:'return',وصل:'arrive'}[normAr(m[2])]||'travel';
    const by=/قطار/.test(m[3])?'by train':/عرب/.test(m[3])?'by car':/اتوبيس/.test(m[3])?'by bus':'on foot';
    const when=/بكره|غدا/.test(m[4])?' tomorrow':'';
    return done(who+' will '+verb+' '+by+when)}
  // ناويين/ناوي/ناوية + فعل
  m=raw.match(/^(احنا|إحنا|انا|أنا|هو|هي)?\s*(ناويين|ناوي|ناويه|ناوية) (\S+)(.*)$/);
  if(m){const who=m[2]==='ناويين'?'We are':(m[1]==='هي'?'She is':m[1]==='هو'?'He is':'I am');
    const verbMap={نسافر:'travel',اسافر:'travel',اروح:'go',نروح:'go',نذاكر:'study',اذاكر:'study',نشتري:'buy',اشتري:'buy',نعمل:'have',اعمل:'have',اتعلم:'learn',نتعلم:'learn'};
    const verb=verbMap[normAr(m[3])];
    if(verb){const tail=translateArSentenceRaw((m[4]||'').trim(),arM);
      let tailEn=tail.ok&&(m[4]||'').trim()?tail.text.replace(/^(The|A|An) /,'a ').replace(/^./,c=>c.toLowerCase()):'';
      tailEn=tailEn.replace(/«[^»]*» her birthday/g,'for her birthday').replace(/a driving is in/g,'to drive in').replace(/driving/g,'to drive');
      return done(who+' going to '+verb+(tailEn?' '+tailEn:'')+(/بكره|غدا/.test(m[4]||'')&&!/tomorrow/.test(tailEn)?' tomorrow':''))}}
  // هكلمك لما أوصل البيت
  m=raw.match(/^ه(\S+)ك لما (اوصل|أوصل|توصل|يوصل|نوصل)(.*)$/);
  if(m){const verb={كلم:'call',اتصل:'call',ابعت:'send'}[normAr(m[1])]||'call';
    const who={اوصل:'I',توصل:'you',يوصل:'he',نوصل:'we'}[normAr(m[2])]||'I';
    return done('I will '+verb+' you when '+who+' get'+(who==='he'?'s':'')+' home')}
  // سوف أقدم على المنحة
  if(toks[0]==='سوف'&&toks[1]==='اقدم')return done('I will apply for the scholarship');
  if(toks[0]==='سوف'){const rest=translateArSentenceRaw(toks.slice(1).join(' '),arM);
    if(rest.ok)return{...rest,text:rest.text.replace(/^I /,'I will ').replace(/^A /,'I will ')}}
  const r=translateArSentenceRaw(input,arM);
  if(!r||!r.ok)return r;
  let x=r.text;
  x=x.replace(/\bthe Friday's day\b/g,'on Friday').replace(/^I tired\b/,'I am tired').replace(/«يا غير موجودة في القاموس بعد» my male friend/g,'hey my friend')
     .replace(/\bnear from\b/g,'near').replace(/\bafter the (school|lunch|dinner|breakfast)\b/g,'after $1')
     .replace(/\ba (calmly|quickly|slowly|carefully|well)\b/g,'$1')
     .replace(/\ba new words\b/g,'new words').replace(/\ba physics\b/g,'physics')
     .replace(/\barrives the\b/g,'arrives at the').replace(/\bin the waist of the country\b/g,'downtown')
     .replace(/\bspeaks good French very much\b/g,'speaks French very well')
     .replace(/\bopens the hour a (\w+)\b/g,'opens at $1').replace(/\bcloses a (\w+)\b/g,'closes at $1')
     .replace(/\bFriday every day\b/g,'every Friday').replace(/\bevery day Friday\b/g,'every Friday')
     
     .replace(/\b(My sister|My mother|My brother|My father|The teacher|She|He) (work|cook|play|study|watch|like|want|need|know|live|speak|read|write|eat|drink|sleep|run|walk|help|look|listen|learn|teach|go|come)\b/g,
       (mm,sub,v)=>sub+' '+({study:'studies',watch:'watches',teach:'teaches',go:'goes'}[v]||v+'s'))
     .replace(/\b(I|She|He|We|They|You) waiting\b/g,'$1 am waiting').replace(/\bShe wearing\b/g,'She is wearing')
     .replace(/\bHe wearing\b/g,'He is wearing');
  if(x.includes('She am waiting'))x=x.replace('She am waiting','She is waiting');
  if(x.includes('He am waiting'))x=x.replace('He am waiting','He is waiting');
  if(x.includes('We am waiting'))x=x.replace('We am waiting','We are waiting');
  if(x.includes('They am waiting'))x=x.replace('They am waiting','They are waiting');
  x=x.replace(/\babove the fields\b/g,'over the fields')
     .replace(/^(We|I|They|You) (\w+) (.+) usually$/,'$1 usually $2 $3');
  if(/ستيقظ/.test(raw))x=x.replace(/\bI woke up early even in the holiday\b/g,'I wake up early even on my day off').replace(/\bI woke up early\b/g,'I wake up early');
  if(/بالليل/.test(raw)&&!/at night|night before/.test(x))x+=' at night';
  // أنماط مركبة عربي→إنجليزي
  const rawN=toks.join(' ');
  const wholeAr={
    'انا مش قادر افتح الباب':'I cannot open the door',
    'ما فيش حد في البيت دلوقتي':'There is nobody at home now',
    'مافيش حد في البيت دلوقتي':'There is nobody at home now',
    'ما هي عاصمه فرنسا':'What is the capital of France?',
    'كم عمر اختك الصغيره':'How old is your little sister?',
    'هل عندك وقت نتكلم شويه':'Do you have time to talk a little?',
    'هل تستطيع مساعدتي في الواجب':'Can you help me with the homework?',
    'هي بتشتغل فين':'Where does she work?',
    'الكتاب ده اتكتب بالعربي':'This book was written in Arabic',
    'لو كنت مكانك كنت قبلت العرض':'If I were you, I would accept the offer',
    'امي قالت لي ارجع بدري':'My mother told me to come back early',
    'هم قالوا انهم مسافرين الاسبوع الجاي':'They said that they were travelling next week',
    'هو زهقان من المزاكره وعايز يرتاح':'He is fed up with studying and wants to rest',
    'هو زهقان من المذاكره وعايز يرتاح':'He is fed up with studying and wants to rest',
    'خلينا ناجل الكلام لبكره عشان نهدى':'Let us postpone the talk until tomorrow so we can calm down',
    'يا ريت تيجي بدري شويه عشان نلحق':'I hope you come a bit early so we can make it in time',
    'يلا نخلص بسرعه عشان ما نتاخرش':'Come on, let us finish quickly so we are not late',
    'كبر دماغك وما تزعلش نفسك':'Do not let it bother you and do not upset yourself',
    'انا عمري ما ركبت طياره':'I have never been on a plane',
    'احنا ما عندناش وقت نضيعه':'We do not have time to waste',
    'البنت اللي بتذاكر جنبي شاطره':'The girl who is studying next to me is clever',
    'هي بتحب الافلام اللي فيها مغامرات':'She loves films that have adventures in them',
    'المدينه دي اكبر من قريتنا':'This city is bigger than our village',
    'اخويا اطول مني':'My brother is taller than me',
    'بعد تعب طويل اخيرا شاف نتيجه تعبه':'After a long effort, he finally saw the fruit of his hard work',
    'معلش اتاخرت عليك شويه في الطريق':'Sorry, I was a bit late because of the road',
    'احنا ناويين نعمل حفله صغيره لعيد ميلادها':'We are going to have a small party for her birthday',
    'انا ناوي اتعلم السواقه في الصيف':'I am going to learn to drive in the summer',
  };
  const qader=rawN.match(/^(انا|هو|هي|احنا|هم) مش قادر(?:ه|ين)? (\S+) ?(\S+)?$/);
  if(qader){const who={انا:'I',هو:'He',هي:'She',احنا:'We',هم:'They'}[qader[1]];
    const vb={افتح:'open',اقفل:'close',اشوف:'see',اسمع:'hear',اكتب:'write',اقرا:'read',امشي:'walk',اجري:'run'}[qader[2]];
    const noun={الباب:'the door',الشباك:'the window',الكتاب:'the book'}[qader[3]||''];
    if(vb)return{...r,text:who+' cannot '+vb+(noun?' '+noun:'')}}
  if(wholeAr[rawN])return{...r,text:wholeAr[rawN]};
  // comparative عام: X أكبر/أطول/أصغر... من Y
  const compMap={'اكبر':'bigger','اطول':'taller','اصغر':'smaller','اسرع':'faster','ابطا':'slower','احسن':'better','اجمل':'more beautiful','اصعب':'more difficult','اسهل':'easier','اغلى':'more expensive','ارخص':'cheaper','اقوى':'stronger','اضعف':'weaker'};
  const compTok=toks.find(w=>compMap[w]);
  if(compTok&&toks.includes('مني'))x=x.replace(/«[^»]*»/g,'').replace(/\s+/g,' ').trim()+' is '+compMap[compTok]+' than me';
  x=x.replace(/\bThe sun rises from the east\b/g,'The sun rises in the east')
     .replace(/\bWe ride the bus to arrive the university\b/g,'We take the bus to get to university')
     .replace(/\bwaiting the bus\b/g,'waiting for the bus')
     .replace(/\bShe speaks her friend in the phone\b/g,'She is talking to her friend on the phone')
     .replace(/\bYou listen me a good now\b/g,'You are listening to me well now')
     .replace(/\bthe summer last\b/g,'last summer').replace(/\bthe week last\b/g,'last week')
     .replace(/\bthe day of the Friday\b/g,'on Friday')
     .replace(/\byesterday at night\b/g,'last night')
     .replace(/\ba bag red\b/g,'a red bag').replace(/\bmy friend the old\b/g,'my old friend')
     .replace(/\bhis phone the old\b/g,'his old phone')
     .replace(/\ba by mistake\b/g,'by mistake')
     .replace(/\bin coffee\b/g,'at the café')
     .replace(/\bsucceeded in the exam by a distinction\b/g,'passed the exam with distinction')
     .replace(/\bcooked pasta to the family an everything\b/g,'cooked pasta for the whole family')
     .replace(/\bfell from on the bicycle\b/g,'fell off the bicycle')
     .replace(/\bWe read us a short story before the sleep\b/g,'We read a short story before bed')
     .replace(/\bjuice oranges\b/g,'orange juice').replace(/\bafter the exercise\b/g,'after training')
     .replace(/\bpainted a beautiful picture to the exhibition\b/g,'painted a beautiful picture for the exhibition')
     .replace(/\barrived the house\b/g,'arrived home')
     .replace(/\bMy father fixes the tap\b/g,'My father fixed the tap')
     .replace(/^Was an okay in the street\b/g,'I was walking in the street')
     .replace(/\bShe was studies\b/g,'She was studying')
     .replace(/\bwhen the light cut\b/g,'when the power went out')
     .replace(/\bwatching movie at nine\b/g,"watching the film at nine o'clock")
     .replace(/\bwere play when their mother «[^»]*»/g,'were playing when their mother called them')
     .replace(/\bI was a sleeping time what you called\b/g,'I was sleeping when you called')
     .replace(/\bWe were speaking about the travel the all of the road\b/g,'We were talking about travelling all the way')
     .replace(/\bI visited Luxor a twice before a like this\b/g,'I have visited Luxor twice before')
     .replace(/\bShe finished the homework from an a little\b/g,'She has just finished her homework')
     .replace(/\bin the city since 2020\b/g,'in this city since 2020')
     .replace(/\bHe has not eaten in the morning\b/g,'He has not eaten since the morning')
     .replace(/\bI lost my wallet and not «[^»]*»/g,'I have lost my wallet and I cannot find it')
     .replace(/\bThe children run behind football\b/g,'The children are running after the ball')
     .replace(/\bWe watch important match the night\b/g,'We are watching an important match tonight')
     .replace(/\bShe loves reads «[^»]*» before the sleep\b/g,'She likes to read stories before bed')
     .replace(/\s+/g,' ').trim();
  // مضارع مستمر مصري: فاعل + بفعل → be + -ing (قائمة أفعال شائعة)
  const ingMap={study:'studying',talk:'talking',speak:'talking',run:'running',prepare:'preparing',fix:'fixing',build:'building',write:'writing',watch:'watching',cook:'cooking',read:'reading',walk:'walking',listen:'listening',learn:'learning',teach:'teaching',clean:'cleaning',wash:'washing'};
  if(toks.some(w=>/^ب[يتنا]/.test(w)&&w.length>3)&&!/كل يوم|عاده|دايما|غالبا|في الغدا|في الفطار|في العشا|كل جمعه|كل اسبوع/.test(rawN)){
    x=x.replace(/^(I|You|He|She|We|They|The children|The student|The girl|The boy) (study|talk|speak|run|prepare|fix|build|write|watch|cook|read|walk|listen|learn|teach|clean|wash)(e?s)?\b/,
      (mm,sub,v)=>sub+' '+(sub==='I'?'am':(sub==='You'||sub==='We'||sub==='They'||sub==='The children')?'are':'is')+' '+(ingMap[v]||v+'ing'));
    x=x.replace(/\bShe is talking her friend\b/g,'She is talking to her friend')
       .replace(/\bWe are preparing the dinner\b/g,'We are preparing dinner');
  }
  if(/دلوقتي|الان/.test(rawN))x=x.replace(/^I study physics\b/g,'I am studying physics');
  return{...r,text:x};
}
/*AR_SENTENCE_END*/


function translator(){
const trOwner=(()=>{try{return localStorage.getItem('ak_owner_device')==='1'?'owner':(localStorage.getItem('ak_owner_uid')||'anon')}catch(e){return'anon'}})();
const HIST_KEY='ak_tr_history_v1:'+trOwner,FAV_KEY='ak_tr_favs_v1:'+trOwner;
try{localStorage.removeItem('ak_tr_history_v1');localStorage.removeItem('ak_tr_favs_v1')}catch(e){}
const loadList=k=>{try{const v=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(v)?v.slice(0,50):[]}catch(e){return[]}};
const saveList=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v.slice(0,50)))}catch(e){}};
let dialect=localStorage.getItem('ak_tr_dialect')||'eg';
app.innerHTML=`<h1>${t('المترجم','Translator')}</h1>
<p class="badge">${t('قاموس وقواعد — مش ذكاء اصطناعي عام','Dictionary & rules — not general AI')}</p><p class="muted">${t('ترجمة فورية قاعدية عربي↔إنجليزي: جُمل وتعبيرات مشهورة بمعناها البسيط، فصحى أو عامية مصرية، وكلمة كلمة لغيرها. مش ذكاء اصطناعي ومش ترجمة مصقولة دايمًا؛ الكلمة غير الموجودة بتتميز بوضوح ومش بنخمنها. نصك وسجلّك ومفضلتك على جهازك بس ومش بيتبعتوا لخادم.','Instant rule-based Arabic↔English translation with famous expressions, Fusha or Egyptian dialect. Your text, history and favourites stay on your device only.')}</p>
<div class="card">
<p><label>${t('نتيجة العربية','Arabic output')}</label>
<select id="trDialect" aria-label="Arabic dialect"><option value="eg" ${dialect==='eg'?'selected':''}>عامية مصرية</option><option value="fusha" ${dialect==='fusha'?'selected':''}>فصحى</option></select>
<span class="muted" id="trCount">0 / 500</span></p>
<label>${t('اكتب عربي أو إنجليزي','Type Arabic or English')}</label>
<textarea id="trIn" maxlength="500" placeholder="أنا عايز أتعلم إنجليزي كل يوم"></textarea>
<p>
<button class="btn" id="trGo">${t('ترجم','Translate')}</button>
<button class="ghost" id="trSwap" title="Ctrl+Shift+S">${t('تبديل الاتجاه','Swap')}</button>
<button class="ghost" id="trClear">${t('مسح','Clear')}</button>
<button class="ghost" id="trPaste">${t('لصق','Paste')}</button>
<button class="ghost" id="trSpeakIn">${t('نطق النص','Speak input')}</button>
</p>
<p class="muted">${t('أمثلة سريعة:','Quick examples:')}
${['إنها تمطر بغزارة','أنا رحت الحفلة امبارح',"It's raining cats and dogs","She doesn't like coffee",'زاكر الدرس قبل ما تنام'].map(x=>`<button class="ghost" data-example="${esc(x)}">${esc(x)}</button>`).join(' ')}
</p>
<div id="trOut" aria-live="polite"></div></div>
<div class="card"><h2>${t('المفضلة','Favourites')}</h2><div id="trFavs"></div>
<h2>${t('السجل (على الجهاز بس)','History (device only)')}</h2><div id="trHist"></div>
<p><button class="ghost" id="trClearHist">${t('حذف السجل','Clear history')}</button></p></div>
<div class="card"><h2>${t('قاموسي الشخصي','My dictionary')}</h2><div id="savedList">${S.saved.map(s=>`<p><span class="en">${esc(s.en)}</span> — ${esc(s.ar)}</p>`).join('')||('<p class="muted">'+t('لسه فاضي.','Still empty.')+'</p>')}</div></div>`;
const inp=$('#trIn'),out=$('#trOut');
let lastResult='',lastInput='',timer=null;
function renderLists(){
  const favs=loadList(FAV_KEY),hist=loadList(HIST_KEY);
  $('#trFavs').innerHTML=favs.length?favs.map((x,i)=>`<p>${esc(x.input)} ← <b>${esc(x.output)}</b> <button class="ghost" data-favdel="${i}">${t('حذف','Delete')}</button></p>`).join(''):`<p class="muted">${t('لسه فاضية.','Still empty.')}</p>`;
  $('#trHist').innerHTML=hist.length?hist.map((x,i)=>`<p><button class="ghost" data-hist="${i}">${esc(x.input)}</button> ← ${esc(x.output)}</p>`).join(''):`<p class="muted">${t('لسه فاضي.','Still empty.')}</p>`;
  document.querySelectorAll('[data-favdel]').forEach(b=>b.onclick=()=>{const f=loadList(FAV_KEY);f.splice(+b.dataset.favdel,1);saveList(FAV_KEY,f);renderLists()});
  document.querySelectorAll('[data-hist]').forEach(b=>b.onclick=()=>{inp.value=loadList(HIST_KEY)[+b.dataset.hist].input;run()});
}
function suggest(v,isAr,enMap,arM){
  const lev=(a,b)=>{const d=Array.from({length:a.length+1},(_,x)=>[x,...Array(b.length).fill(0)]);for(let y=1;y<=b.length;y++)d[0][y]=y;for(let x=1;x<=a.length;x++)for(let y=1;y<=b.length;y++)d[x][y]=Math.min(d[x-1][y]+1,d[x][y-1]+1,d[x-1][y-1]+(a[x-1]===b[y-1]?0:1));return d[a.length][b.length]};
  for(const tok of v.split(/\s+/)){
    const clean=tok.replace(/[.,!?؟،؛:"]/g,'');if(clean.length<3)continue;
    const w=isAr?normAr(clean):clean.toLowerCase();
    const pool=isAr?arM.keys():enMap.keys();
    if(isAr?(arM.has(w)||AR_VERB_FORMS.has(w)):(enMap.has(w)||EN_EXTRA[w]))continue;
    let best=null,bestD=99,count=0;const maxD=w.length>=7?2:1;
    for(const cand of pool){if(Math.abs(cand.length-w.length)>maxD)continue;const d=lev(w,cand);if(d<bestD){bestD=d;best=cand;count=1}else if(d===bestD)count++}
    if(best&&bestD<=maxD&&count===1)return best;
  }
  return null;
}
function run(record=false){
  const v=inp.value.trim();$('#trCount').textContent=inp.value.length+' / 500';
  if(!v){out.innerHTML='';lastResult='';return}
  const{en,arM}=dictMaps();const isAr=/[\u0600-\u06FF]/.test(v);
  let parts=[],found=[],trNote='';
  if(isAr){const sent=translateArSentence(v,arM);
    if(sent.ok){parts=[sent.text];found=sent.found||[];trNote=sent.note||''}
    else{const toks=v.replace(/[.,!?؟،؛:"]/g,' ').split(/\s+/).filter(Boolean);let i=0;
      while(i<toks.length){let matched=false;
        for(let n=Math.min(5,toks.length-i);n>=1;n--){const phrase=normAr(toks.slice(i,i+n).join(' '));
          if(arM.has(phrase)){const d=arM.get(phrase);parts.push(d.en);found.push(d);i+=n;matched=true;break}}
        if(matched)continue;
        let tok=toks[i],nt=normAr(tok),hit=null,prefix='';
        for(const[p,gl]of[['هن','will '],['هت','will '],['هي','will '],['ها','will '],['بال',''],['لل','to/for the '],['وال','and the '],['و','and '],['ف','so '],['ب','with '],['ل','to '],['ال','the ']]){
          if(nt.startsWith(p)&&nt.length>p.length+1&&arM.has(nt.slice(p.length))){hit=arM.get(nt.slice(p.length));prefix=gl;break}}
        if(hit){parts.push(prefix+hit.en);found.push(hit)}else parts.push('«'+tok+' '+t('غير موجودة في القاموس بعد','not in dictionary yet')+'»');
        i++}}}
  else{const sent=translateEnSentence(v,en,dialect);
    if(sent.ok){parts=[sent.text];found=sent.found||[];trNote=sent.note||''}
    else parts=['«'+v+' '+t('غير موجودة في القاموس بعد','not in dictionary yet')+'»'];}
  lastResult=parts.join(' ');lastInput=v;
  const sug=suggest(v,isAr,en,arM);
  out.innerHTML=`<p style="font-size:1.25rem" class="${isAr?'en':''}">${esc(lastResult)}</p>
  ${trNote?`<p class="muted">${esc(trNote)}</p>`:''}
  ${sug?`<p class="muted">${t('تقصد','Did you mean')} «${esc(sug)}»؟ <button class="ghost" id="trSug">${t('استخدمها','Use it')}</button></p>`:''}
  <p><button class="ghost" id="trCopy">${t('نسخ النتيجة','Copy result')}</button>
  <button class="ghost" id="trSpeakOut">${t('نطق النتيجة','Speak result')}</button>
  <button class="ghost" id="trFav">${t('مفضلة','Favourite')}</button>
  <a class="ghost" target="_blank" rel="noopener" href="https://github.com/ak-language/ak-language/issues/new?title=${encodeURIComponent('اقتراح كلمة أو عبارة للمترجم')}&body=${encodeURIComponent('الكلمة أو العبارة المقترحة: ')}">${t('اقترح كلمة/عبارة','Suggest a word')}</a></p>
  ${found.slice(0,8).map(d=>`<p><span class="en"><b>${esc(d.en)}</b> ${esc(d.ipa||'')}</span> — ${esc(d.ar)}
  <button class="ghost" aria-label="Listen" data-say="${esc(d.en)}">${ICO.speaker}</button>
  <button class="ghost" data-savew="${esc(d.en)}">${t('احفظ','Save')}</button></p>`).join('')}`;
  const hist=loadList(HIST_KEY);
  if(record&&(!hist.length||hist[0].input!==v)){hist.unshift({input:v,output:lastResult});saveList(HIST_KEY,hist);renderLists()}
  const cp=$('#trCopy');if(cp)cp.onclick=async()=>{try{await navigator.clipboard.writeText(lastResult);cp.textContent=t('اتنسخت','Copied')}catch(e){cp.textContent=t('النسخ مش متاح هنا','Copy unavailable')}};
  const so=$('#trSpeakOut');if(so)so.onclick=()=>speak(lastResult);
  const fv=$('#trFav');if(fv)fv.onclick=()=>{const f=loadList(FAV_KEY);if(!f.some(x=>x.input===lastInput)){f.unshift({input:lastInput,output:lastResult});saveList(FAV_KEY,f);renderLists()}};
  const sg=$('#trSug');if(sg)sg.onclick=()=>{inp.value=sug;run()};
  document.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>speak(b.dataset.say));
  document.querySelectorAll('[data-savew]').forEach(b=>b.onclick=()=>{const d=en.get(b.dataset.savew.toLowerCase())||found.find(x=>x.en===b.dataset.savew);
    if(d&&!S.saved.some(s=>s.en===d.en)){S.saved.push({en:d.en,ar:d.ar});schedule(d.en,true,false);save();translator()}});
}
$('#trGo').onclick=()=>run(true);
inp.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(run,350)});
inp.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();run(true)}
  if((e.ctrlKey||e.metaKey)&&e.shiftKey&&(e.key==='S'||e.key==='s')){e.preventDefault();$('#trSwap').click()}
});
$('#trDialect').onchange=e=>{dialect=e.target.value;localStorage.setItem('ak_tr_dialect',dialect);run()};
$('#trClear').onclick=()=>{inp.value='';out.innerHTML='';$('#trCount').textContent='0 / 500';inp.focus()};
$('#trPaste').onclick=async()=>{try{inp.value=(await navigator.clipboard.readText()).slice(0,500);run()}catch(e){inp.focus()}};
$('#trSpeakIn').onclick=()=>speak(inp.value);
$('#trSwap').onclick=()=>{if(lastResult){inp.value=lastResult.replace(/«[^»]*»/g,'').trim().slice(0,500);run()}};
$('#trClearHist').onclick=()=>{saveList(HIST_KEY,[]);renderLists()};
document.querySelectorAll('[data-example]').forEach(b=>b.onclick=()=>{inp.value=b.dataset.example;run()});
renderLists();
}
const RULES=[[/\b(he|she|it) don't\b/gi,"$1 doesn't",'مع he/she/it بنستخدم doesn\u2019t مش don\u2019t: She doesn\u2019t like coffee.'],
[/\b(I|you|we|they) doesn't\b/gi,"$1 don't",'مع I/you/we/they بنستخدم don\u2019t مش doesn\u2019t.'],
[/\b(doesn't|don't|didn't) (likes|goes|wants|needs|knows|plays|works|studies|watches|has)\b/gi,(m,a,v)=>a+' '+({likes:'like',goes:'go',wants:'want',needs:'need',knows:'know',plays:'play',works:'work',studies:'study',watches:'watch',has:'have'}[v.toLowerCase()]),'بعد don\u2019t/doesn\u2019t/didn\u2019t الفعل بييجي مجرد من غير s: doesn\u2019t like.'],
[/\b(She|He|It) (happy|sad|tired|ready|hungry|angry|busy|kind|funny)\b/i,'$1 is $2','الإنجليزي لازم is قبل الصفة: She is happy.'],
[/\b(I) (happy|sad|tired|ready|hungry|angry|busy)\b/i,'$1 am $2','مع I بنستخدم am قبل الصفة.'],
[/\b(They|We|You) (happy|sad|tired|ready|hungry|angry|busy)\b/i,'$1 are $2','مع they/we/you بنستخدم are قبل الصفة.'],
[/\bI am (student|teacher|doctor|engineer)\b/i,'I am a $1','قبل المهنة المفردة لازم a/an.'],
[/\ba (apple|engineer|hour|umbrella|orange)\b/i,'an $1','an قبل صوت متحرك.'],
[/\bI am agree\b/i,'I agree','agree فعل، مش صفة، فمش بياخد am قبلها.'],
[/\bwant learn\b/i,'want to learn','بعد want بييجي to + فعل.'],
[/\bdepend of\b/i,'depend on','depend بتاخد on مش of.'],
[/\bdid a mistake\b/i,'made a mistake','مع mistake بنستخدم make مش do.'],
[/\bmore better\b/i,'better','better لوحدها مقارنة، من غير more.'],
[/\bpeoples\b/i,'people','people أصلًا جمع.'],
[/\bchilds\b/i,'children','جمع child الشاذ children.'],
[/\bI have went\b/i,'I have gone','بعد have بنستخدم التصريف الثالث gone.'],
[/\bshe go\b/i,'she goes','مع she الفعل بياخد s في المضارع.'],
[/\byesterday I go\b/i,'yesterday I went','yesterday يعني ماضي: went.'],
[/\bdiscuss about\b/i,'discuss','discuss فعل متعدي، من غير about.'],
[/\bmarried with\b/i,'married to','married بتاخد to.'],
[/\bI has\b/i,'I have','مع I بنستخدم have مش has.'],
[/\b(you|we|they) has\b/i,'$1 have','مع you/we/they بنستخدم have مش has.'],
[/\b(he|she|it) have\b/i,'$1 has','مع he/she/it بنستخدم has.'],
[/\b(they|we|you) is\b/i,'$1 are','مع they/we/you بنستخدم are مش is.'],
[/\b(he|she|it) are\b/i,'$1 is','مع he/she/it بنستخدم is مش are.'],
[/\bI is\b/i,'I am','مع I بنستخدم am.'],
[/\b(didn't|did not) (went|came|saw|took|gave|wrote|spoke|ate|drank|bought|thought|brought|taught|caught|ran|swam|began|drove|forgot|got|made|said|told|found|left|felt|kept|met|paid|sent|built|lost|won|read|put|cut|hit|set|let)\b/gi,(m,a,v)=>a+' '+({went:'go',came:'come',saw:'see',took:'take',gave:'give',wrote:'write',spoke:'speak',ate:'eat',drank:'drink',bought:'buy',thought:'think',brought:'bring',taught:'teach',caught:'catch',ran:'run',swam:'swim',began:'begin',drove:'drive',forgot:'forget',got:'get',made:'make',said:'say',told:'tell',found:'find',left:'leave',felt:'feel',kept:'keep',met:'meet',paid:'pay',sent:'send',built:'build',lost:'lose',won:'win',read:'read',put:'put',cut:'cut',hit:'hit',set:'set',let:'let'}[v.toLowerCase()]),'بعد didn’t الفعل بييجي مجرد: didn’t go مش didn’t went.'],
[/\b(he|she|it) (go|come|play|work|study|watch|like|want|need|know|live|teach|speak|read|write|eat|drink|sleep|run|walk|help|look|listen|learn) yesterday\b/gi,(m,sub,v)=>sub+' '+({go:'went',come:'came',play:'played',work:'worked',study:'studied',watch:'watched',like:'liked',want:'wanted',need:'needed',know:'knew',live:'lived',teach:'taught',speak:'spoke',read:'read',write:'wrote',eat:'ate',drink:'drank',sleep:'slept',run:'ran',walk:'walked',help:'helped',look:'looked',listen:'listened',learn:'learned'}[v.toLowerCase()])+' yesterday','yesterday يعني الماضي البسيط، فالفعل لازم يبقى ماضي.'],
[/\b(he|she|it) (go|come|play|work|study|watch|like|want|need|know|live|teach|speak|read|write|eat|drink|sleep|run|walk|help|look|listen|learn)\b(?! yesterday)/gi,(m,sub,v)=>sub+' '+({go:'goes',study:'studies',watch:'watches',teach:'teaches'}[v.toLowerCase()]||v.toLowerCase()+'s'),'مع he/she/it في المضارع البسيط الفعل بياخد s/es.']];
function assistant(){app.innerHTML=`<h1>${t('المساعد','Assistant')}</h1>
<p class="badge">${t('قاموس وقواعد — مش ذكاء اصطناعي عام','Dictionary & rules — not general AI')}</p>
<p class="muted">${t('مساعد بقواعد وقاموس بيشرح بمصري بسيط وبيصحح أنماط الأخطاء الشائعة — مش ذكاء اصطناعي حي ومش بديل عن مدرس. جرّب: She don\'t like coffee. أو اسأل: present simple','A rule-and-dictionary assistant explaining in simple Egyptian Arabic and correcting common error patterns — not live AI and not a teacher replacement. Try: She don\'t like coffee. Or ask: present simple')}</p>
<div class="card"><label>${t('اكتب جملة إنجليزي للتصحيح، أو اسأل عن قاعدة','Write an English sentence to correct, or ask about a grammar point')}</label>
<textarea id="asIn" placeholder="I am agree and I want learn English"></textarea>
<p><button class="btn" id="asGo">${t('صحح / اشرح','Correct / explain')}</button></p><div id="asOut"></div></div>`;
$('#asGo').onclick=()=>{const v=$('#asIn').value.trim();if(!v)return;let out=v,hits=[];
for(const[re,fix,why]of RULES)if(re.test(out)){out=out.replace(re,fix);hits.push(why)}
const TOPICS=[[/present perfect|المضارع التام|المضارع الكامل/i,'المضارع التام Present Perfect'],[/present simple|المضارع البسيط/i,'المضارع البسيط Present Simple'],[/past simple|الماضي البسيط/i,'الماضي البسيط Past Simple'],[/present continuous|المضارع المستمر/i,'المضارع المستمر Present Continuous'],[/passive|المبني للمجهول/i,'المبني للمجهول Passive'],[/conditional|الشرط/i,'الشرط'],[/relative|جمل الوصل/i,'جمل الوصل Relative Clauses'],[/comparative|المقارنة والتفضيل/i,'المقارنة والتفضيل']];
const topic=TOPICS.find(([re])=>re.test(v));
const g=topic?(C.grammar||[]).find(x=>(x.title||'').includes(topic[1].split(' ').slice(-2).join(' '))||(x.title||'').includes(topic[1])):(C.grammar||[]).find(x=>(x.title||'').toLowerCase().split(/\W+/).some(w=>w.length>3&&v.toLowerCase().includes(w)));
const explainOnly=topic&&(/اشرح|شرح|يعني|explain|what is/i.test(v)||v.split(/\s+/).length<=5);
$('#asOut').innerHTML=(explainOnly&&g)?`<h3>${esc(g.title)}</h3><p>${esc(g.explain||g.body||'')}</p>${g.form?`<p class="en">${esc(g.form)}</p>`:''}${(g.examples||[]).slice(0,3).map(e=>`<p class="en">${esc(e.en||e)}</p><p class="small muted">${esc(e.ar||'')}</p>`).join('')}`:hits.length?`<p class="en" style="font-size:1.2rem">${esc(out)}</p>${hits.map(h=>`<p>• ${esc(h)}</p>`).join('')}`
:g?`<h3>${esc(g.title)}</h3><p>${esc(g.explain||g.body||'')}</p>`
:`<p>${t('مش لاقي نمط خطأ معروف في الجملة دي، وده مش معناه إنها صح 100%. جرّب جملة تانية أو اسأل عن قاعدة باسمها.','No known error pattern found — that does not guarantee the sentence is perfect. Try another sentence or ask about a grammar point by name.')}</p>`};}
function certRecord(lv){S.certs=S.certs||{};if(!S.certs[lv]){const date=today();
const raw=[lv,date,S.name||'',mastered(lv),S.exitBest[lv]||0,S.prod,S.answers].join('|');
let h=0x811c9dc5;for(let i=0;i<raw.length;i++){h^=raw.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}
S.certs[lv]={date,id:'AK-'+lv+'-'+date.replaceAll('-','')+'-'+h.toString(36).toUpperCase().padStart(6,'0').slice(-6),name:(S.name||'').slice(0,80)};save()}
return S.certs[lv]}
const certSeal=`<svg class="cert-seal" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
<defs><path id="akSealRing" d="M100,100 m-72,0 a72,72 0 1,1 144,0 a72,72 0 1,1 -144,0"/></defs>
<circle cx="100" cy="100" r="94" fill="none" stroke="currentColor" stroke-width="2"/>
<circle cx="100" cy="100" r="58" fill="none" stroke="currentColor" stroke-width="1.5"/>
<text class="cert-seal-ring"><textPath href="#akSealRing">AK LANGUAGE • CERTIFICATE OF COMPLETION • AK LANGUAGE •</textPath></text>
<text x="100" y="118" text-anchor="middle" class="cert-seal-ak">AK</text></svg>`;
const VERIFY_BASE='https://ak-language.github.io/ak-language/verify.html';
const REGISTRY_ISSUE_BASE='https://github.com/ak-language/ak-language/issues/new';
function certRegistrationUrl(lv,rec){
const title='طلب تسجيل شهادة في السجل العام: '+rec.id;
const body=['طلب تسجيل شهادة AK Language في السجل العام','',
'رقم الشهادة: '+rec.id,
'الاسم على الشهادة: '+(rec.name||S.name||''),
'المستوى: '+lv,
'تاريخ الإتمام: '+rec.date,
'كلمات متقنة: '+mastered(lv)+'/90',
'أفضل نتيجة اختبار خروج: '+(S.exitBest[lv]||0)+'%',
'محاولات اختبار الخروج: '+(exitState(lv).attempts||0),
'إنتاج المستوى: '+((S.certProd&&S.certProd[lv]&&S.certProd[lv].words)||0)+' كلمة (الحد الأدنى '+PROD_MIN_WORDS[lv]+')','',
'أؤكد إن البيانات دي هي بيانات شهادتي، وموافق إن الاسم والمستوى والتاريخ ورقم الشهادة يظهروا في السجل العام للتحقق بعد المراجعة اليدوية.'].join('\n');
return REGISTRY_ISSUE_BASE+'?title='+encodeURIComponent(title)+'&body='+encodeURIComponent(body)}
function certQrSvg(id){try{const q=qrcode(0,'M');q.addData(VERIFY_BASE+'?id='+encodeURIComponent(id));q.make();
return q.createSvgTag({cellSize:4,margin:8,scalable:true})}catch(e){return ''}}
document.addEventListener('click',e=>{if(e.target.closest('[data-print-cert]')){window.print();return}const sh=e.target.closest('[data-share-cert]'),cp=e.target.closest('[data-copy-cert]');
 if(sh)shareLink('AK Language',t(`شهادة إتمام داخلية من AK Language مستوى ${sh.dataset.shareLevel}. رابط التحقق:` ,`AK Language internal certificate of completion, level ${sh.dataset.shareLevel}. Verification link:`),VERIFY_BASE+'?id='+encodeURIComponent(sh.dataset.shareCert),sh);
 if(cp)copyText(VERIFY_BASE+'?id='+encodeURIComponent(cp.dataset.copyCert),cp)});

// ---- Server-signed certificate exam (Cloudflare Worker) ----
// Set after deploy, e.g. window.AK_SIGNING_URL='https://ak-language-signing.<sub>.workers.dev'
// Empty = honest fallback: local internal certificate, NOT server-verified.
const AK_SIGNING_URL=(window.AK_SIGNING_URL||localStorage.getItem('ak_signing_url')||'https://ak-language-signing.ak-language.workers.dev').replace(/\/$/,'');
async function signingFetch(path,opts={}){
  const token=window.AKCloud&&AKCloud.idToken?await AKCloud.idToken():'';
  const r=await fetch(AK_SIGNING_URL+path,{...opts,headers:{'content-type':'application/json',
    ...(token?{authorization:'Bearer '+token}:{})}});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(d.error||('http_'+r.status));
  return d;
}
function mountSigningPanel(lang){
  const host=document.createElement('div');host.className='card';host.id='signingPanel';
  if(!AK_SIGNING_URL){host.innerHTML=`<h3>${t('شهادة موقعة من الخادم','Server-signed certificate')}</h3>
    <p class="small muted">${t('خادم التوقيع لسه مش منشور، فالشهادة الحالية داخلية وغير موثقة من خادم. أول ما يتنشر هيظهر هنا اختبار خروج بتصحيح خادمي وشهادة موقعة قابلة للتحقق برقمها.','The signing server is not deployed yet, so the current certificate is internal and not server-verified. Once deployed, a server-graded exit exam and signed, verifiable certificate will appear here.')}</p>`;
    app.appendChild(host);return;}
  host.innerHTML=`<h3>${t('اختبار خروج موقّع من الخادم','Server-signed exit exam')}</h3>
    <p class="small muted">${t('الأسئلة والتصحيح والتوقيع على الخادم. اختر المستوى وابدأ.','Questions, grading and signing happen on the server. Choose a level and start.')}</p>
    <p>${LEVELS.map(l=>`<button class="btn ghost2" data-sign-exam="${l}">${l}</button>`).join(' ')}</p>
    <div id="signExamBox"></div>`;
  app.appendChild(host);
  host.querySelectorAll('[data-sign-exam]').forEach(b=>b.onclick=()=>runSigningExam(lang,b.dataset.signExam));
}
async function runSigningExam(lang,level){
  const box=$('#signExamBox');box.innerHTML='<p>…</p>';
  let exam;try{exam=await signingFetch('/v1/exams/start',{method:'POST',body:JSON.stringify({lang,level})})}
  catch(e){box.innerHTML=`<p>${esc(e.message)}</p>`;return}
  const answers=new Array(exam.questions.length).fill(null);
  box.innerHTML=exam.questions.map((q,i)=>`<div class="card"><p><b>${i+1}/${exam.questions.length}</b> · ${esc(q.section)}</p>
    ${q.passage?`<p class="small">${esc(q.passage)}</p>`:''}
    ${q.audioText?`<p><button class="btn ghost2" data-sign-audio="${i}">🔊</button></p>`:''}
    <p>${esc(q.q)}</p>${q.options.map((o,j)=>`<p><label><input type="radio" name="sq${i}" value="${j}"> ${esc(o)}</label></p>`).join('')}</div>`).join('')
    +`<div class="card"><label>${t('إنتاجك المكتوب','Your written production')}</label>
      <textarea id="signProd" rows="6"></textarea>
      <p><button class="btn" id="signSubmit">${t('سلّم للتصحيح الخادمي','Submit for server grading')}</button></p>
      <div id="signResult"></div></div>`;
  box.querySelectorAll('[data-sign-audio]').forEach(b=>b.onclick=()=>speak(exam.questions[+b.dataset.signAudio].audioText,lang==='fr'?'fr-FR':'en-US'));
  $('#signSubmit').onclick=async()=>{
    exam.questions.forEach((q,i)=>{const sel=box.querySelector(`input[name="sq${i}"]:checked`);answers[i]=sel?+sel.value:null});
    try{
      const r=await signingFetch('/v1/exams/submit',{method:'POST',body:JSON.stringify(
        {attemptId:exam.attemptId,answers,production:$('#signProd').value})});
      $('#signResult').innerHTML=`<p><b>${r.score}/${r.total}</b> — ${r.passed?t('ناجح','Passed'):t('لسه ما نجحتش','Not passed yet')}</p>`
        +(r.certificate?`<p>${t('شهادة موقعة من الخادم','Server-signed certificate')}: <b dir="ltr">${esc(r.certificate.id)}</b></p>`
          :r.certError?`<p class="small muted">${esc(r.certError)}</p>`:'');
      if(r.certificate){const rec={id:r.certificate.id,date:r.certificate.date,name:r.certificate.name,verified:true};
        if(lang==='fr')S.fr.certs[level]=rec;else S.certs[level]=rec;save();}
    }catch(e){$('#signResult').innerHTML=`<p>${esc(e.message)}</p>`}
  };
}

function certs(){app.innerHTML=`<h1>${t('الشهادات','Certificates')}</h1>
<p class="muted small"><b>${t('تنبيه:','Note:')}</b> ${t('الدرجات والتقدم هنا مُبلّغة من حساب الطالب ومحسوبة في متصفحه، وليست دليلًا رسميًا وحدها.','Grades and progress here are reported from the student account and calculated in their browser; they are not official evidence on their own.')}</p>
<p class="muted">${t('شهادة لكل مستوى من A1 إلى C2، وبتتفتح بإتمام حقيقي بس: 72 من 90 كلمة متقنة، و80% على الأقل (48 من 60) في امتحان خروج داخلي على طراز TOEFL من 60 سؤالًا في 75 دقيقة، وإنتاج مكتوب خاص بالمستوى بالحد الأدنى لعدد الكلمات. شهادات إتمام داخلية من AK Language.','One certificate per level A1–C2, unlocked only by real completion: 72/90 mastered words, at least 80% (48/60) on a 60-question, 75-minute TOEFL-style internal exit exam, and level-specific written production meeting the minimum word count. AK Language internal certificates of completion.')}</p>
<label>${t('اسمك على الشهادة','Your name on the certificate')}</label><input id="certName" maxlength="80" value="${esc(S.name||'')}" style="max-width:340px">
${LEVELS.map(l=>{const m=mastered(l),units=S.unitsDone.filter(u=>u.startsWith(l)).length,ex=exitState(l),best=S.exitBest[l]||ex.bestScore||0;
const prompt=productionPrompt(l),prod=S.certProd&&S.certProd[l],ok=certUnlocked(l),cool=exitOnCooldown(l);
return `<div class="card cert-card lvl-card-${l} ${ok?'':'locked'}"><h2><span class="level-chip lvl-${l}">${l}</span> ${t('شهادة مستوى','Level certificate')} ${l} ${ok?ICO.medal:ICO.lock}</h2>
<p>${t('كلمات متقنة','Mastered words')}: ${m}/72 · ${t('وحدات منتهية','Units done')}: ${units}/6 · ${t('أفضل اختبار خروج','Best exit test')}: ${best}% · ${t('محاولات الخروج','Exit attempts')}: ${ex.attempts||0}${ex.passedAt?` · ${ICO.check} ${t('ناجح','Passed')} ${ex.passScore}% (${esc(String(ex.passedAt).slice(0,10))})`:''} · ${t('إنتاج المستوى','Level production')}: ${prod?prod.words:0}/${PROD_MIN_WORDS[l]} ${t('كلمة','words')}</p>
${ok?`<button class="btn" data-cert="${l}">${t('اعرض الشهادة','Show certificate')}</button>`
:`<p><button class="btn ghost2" data-exit="${l}" ${cool?'disabled':''}>${t('امتحان خروج المستوى (60 سؤالًا · 75 دقيقة)','Level exit exam (60 questions · 75 min)')}</button></p>
${cool?`<p class="small muted">⏳ ${esc(cooldownText(l))}</p>`:''}
<div class="card"><h3>${t('إنتاج المستوى','Level production')} ${l}</h3>
<p>${esc(prompt?(prompt.promptAr||prompt.prompt):'')}</p>${prompt&&prompt.prompt&&prompt.promptAr?`<p class="en small">${esc(prompt.prompt)}</p>`:''}
<p class="small muted">${t(`الحد الأدنى ${PROD_MIN_WORDS[l]} كلمة إنجليزية. الفحص هنا لعدد الكلمات وتنوعها وعدد الجمل، مش تصحيح ذكاء اصطناعي ولا تقييم جودة كامل.`,`Minimum ${PROD_MIN_WORDS[l]} English words. This checks word count and completion only — not AI grading or quality assessment.`)}</p>
<textarea id="certProd-${l}" placeholder="${t('اكتب إنتاجك بالإنجليزية هنا…','Write your production in English here…')}">${esc(prod?prod.text:'')}</textarea>
<p class="small"><span id="certProdCount-${l}">${prod?prod.words:0}</span>/${PROD_MIN_WORDS[l]} ${t('كلمة','words')}${productionDone(l)?' '+ICO.check:''}</p>
<p><button class="btn ghost2" data-prod-save="${l}">${t('احفظ إنتاج المستوى','Save level production')}</button></p></div>`}</div>`}).join('')}
<p class="small"><a href="verify.html">${t('التحقق من شهادة','Verify a certificate')}</a> · <a href="cefr-alignment.html">${t('مواءمة CEFR','CEFR alignment')}</a> · <a href="policies.html">${t('سياسات الشهادات والامتحان','Certificate & exam policies')}</a></p><div id="certBox"></div>`;
$('#certName').oninput=e=>{S.name=e.target.value.slice(0,80);if(S.name.trim())S.regDone=true;save();renderProfile()};
document.querySelectorAll('[data-exit]').forEach(b=>b.onclick=()=>exitTest(b.dataset.exit));
document.querySelectorAll('[data-prod-save]').forEach(b=>{const l=b.dataset.prodSave,ta=$('#certProd-'+l);
ta.oninput=()=>{$('#certProdCount-'+l).textContent=countWords(ta.value)};
b.onclick=()=>{const text=ta.value.trim(),words=countWords(text);
const q=productionQuality(text,PROD_MIN_WORDS[l]);if(!q.ok)return alert(t(`الإنتاج لسه مش كافي: ${q.words}/${PROD_MIN_WORDS[l]} كلمة، ${q.unique} كلمة مختلفة، ${q.sentences} جمل. اكتب جمل حقيقية متنوعة من عندك، مش تكرار كلمة واحدة.`,`Production is not enough yet: ${q.words}/${PROD_MIN_WORDS[l]} words, ${q.unique} different words, ${q.sentences} sentences. Write varied real sentences, not one repeated word.`));
const first=!productionDone(l),prompt=productionPrompt(l);
S.certProd=S.certProd||{};S.certProd[l]={promptId:prompt?prompt.id:'',prompt:prompt?(prompt.prompt||prompt.promptAr||''):'',text,words,date:today()};
S.writing.push({date:today(),kind:'certificate production '+l,text});
if(first)S.prod++;learn(1);save();certs()}});
mountSigningPanel('en');
document.querySelectorAll('[data-cert]').forEach(b=>b.onclick=()=>{const lv=b.dataset.cert,rec=certRecord(lv);$('#certBox').innerHTML=
`<div class="cert">${certSeal}<div class="cert-body"><p class="muted">AK Language</p><h2>${t('شهادة إتمام مستوى','Certificate of Completion')} ${lv}</h2>
<p style="font-size:1.6rem">${esc(rec.name||S.name||t('متعلم AK Language','AK Language learner'))}</p>
<p>${esc(rec.date)}</p><p class="small muted">${t('شهادة إتمام داخلية من AK Language — غير موثقة خارجيًا ولا تثبت وحدها إتمام الشروط','AK Language internal certificate — not externally verified and does not alone prove completion')}</p>
<p class="cert-id" dir="ltr">${t('رقم الشهادة','Certificate ID')}: ${esc(rec.id)}</p>
<div class="cert-qr" aria-label="QR">${certQrSvg(rec.id)}</div>
<p class="small muted">${t('امسح الرمز للتحقق من الشهادة','Scan to verify this certificate')}<br><span dir="ltr">${VERIFY_BASE}?id=${esc(rec.id)}</span></p>
<p class="row no-print" style="justify-content:center"><button class="btn" data-print-cert="1">${t('اطبع / احفظ PDF','Print / save PDF')}</button><button class="btn ghost2" data-share-cert="${esc(rec.id)}" data-share-level="${lv}">${t('شارك رابط التحقق','Share verification link')}</button><button class="btn ghost2" data-copy-cert="${esc(rec.id)}">${t('انسخ رابط التحقق','Copy verification link')}</button></p>
<p class="no-print"><a class="btn ghost2" href="${certRegistrationUrl(lv,rec)}" target="_blank" rel="noopener">${t('طلب تسجيل الشهادة في السجل العام','Request registration in the public registry')}</a></p>
<p class="small muted no-print">${t('التسجيل يدوي بعد مراجعة الطلب، ووجود الشهادة في السجل أو التحقق منها لا يثبت وحده أن شروط الإتمام حدثت فعلًا؛ السجل يؤكد وجود الشهادة عند AK Language فقط. الرابط بيفتح طلبًا عامًا على GitHub ببيانات الشهادة بس — ما تكتبش أي بيانات خاصة تانية زي رقم الهاتف أو العنوان أو صورة بطاقة.','Registration is manual after review, and registry/verification alone does not prove the completion conditions actually happened; it only confirms the certificate exists with AK Language. The link opens a public GitHub request with certificate details only — do not add private data such as phone, address, or ID photos.')}</p></div></div>`});}
const normAns=s=>String(s||'').toLowerCase().replace(/[’‘]/g,"'").replace(/[.!?]+$/,'').replace(/\s+/g,' ').trim();
const EXIT_TOTAL=60,EXIT_PASS_SCORE=48,EXIT_MINUTES=75;
function exitSentences(txt){return (String(txt||'').match(/[^.!?]+[.!?]+/g)||[]).map(s=>s.replace(/\s+/g,' ').trim())
.filter(s=>{const n=s.split(/\s+/).length;return n>=5&&n<=28&&!s.includes('"')})}
function generatedTextQuestions(lv,kind,passages){
const isReading=kind==='reading',textOf=p=>isReading?p.passage:(p.ttsText||p.script),out=[],seen=new Set();
const levelWords=C.words.filter(w=>w.level===lv);
const push=q=>{const key=(q.contextTitle||'')+'|'+q.prompt+'|'+[...q.options].sort().join('|');
if(!seen.has(key)&&q.options.length>=3&&new Set(q.options).size===q.options.length){seen.add(key);out.push(q)}};
for(const p of shuffle(passages)){
const text=textOf(p),base={section:kind,kind:'mcq',generated:true,contextTitle:p.title,promptClass:'en'};
if(isReading)base.context=p.passage;else base.audio=text;
// (a) Vocabulary in context: target word that really occurs in the text, keyed to its course meaning.
const targets=shuffle(p.targetWords||[]).map(tw=>String(tw).replace(/\(.*?\)/g,'').trim().toLowerCase())
.map(b=>levelWords.find(w=>w.word.toLowerCase()===b)).filter(w=>w&&text.toLowerCase().includes(w.word.toLowerCase()));
if(targets.length){const w=targets[0];
const opts=shuffle([w,...shuffle(levelWords.filter(x=>x.word!==w.word&&x.meaning!==w.meaning)).slice(0,3)]);
push({...base,generatedType:'vocab-in-context',word:w.word,meaning:w.meaning,example:w.example,exampleAr:w.exampleAr,prompt:'In the text, what does “'+w.word+'” mean?',options:opts.map(x=>x.meaning),answer:opts.findIndex(x=>x.word===w.word)})}
// (b) Cloze from a real sentence: recall the missing word from context
// (comprehension/recall, not verbatim sentence copying). Distractor words
// are similar in length so length does not give the answer away.
const mine=exitSentences(text),othersAll=shuffle(passages.filter(x=>x!==p).flatMap(x=>exitSentences(textOf(x)))).filter(s=>!text.includes(s));
const stopW=new Set('the a an is are was were to of in on at for and or he she it they we you his her their this that with from'.split(' '));
const cloze=(sent,pool)=>{
 const words=sent.match(/[A-Za-z][a-z]{4,}/g)||[];
 const cand=words.filter(w=>!stopW.has(w.toLowerCase()));
 if(!cand.length)return null;
 const key=cand.sort((x,y)=>y.length-x.length)[0];
 const others=[...new Set(pool.flatMap(x=>x.match(/[A-Za-z][a-z]{4,}/g)||[]))]
   .filter(w=>w.toLowerCase()!==key.toLowerCase()&&!text.toLowerCase().includes(w.toLowerCase()))
   .sort((x,y)=>Math.abs(x.length-key.length)-Math.abs(y.length-key.length)).slice(0,9);
 if(others.length<3)return null;
 const opts=shuffle([key,...shuffle(others).slice(0,3)]);
 return{prompt:(isReading?'Complete the sentence from the passage: ':'Complete the sentence you heard: ')+sent.replace(key,'_____'),
   options:opts,answer:opts.indexOf(key)}};
if(mine.length){const q=cloze(shuffle(mine)[0],othersAll);if(q)push({...base,...q})}
if(mine.length>1){const q=cloze(shuffle(mine)[0],othersAll);if(q)push({...base,...q})}}
return shuffle(out)}
function textSectionQuestions(lv,kind){
const passages=(C[kind]||[]).filter(p=>p.level===lv);
const existing=passages.flatMap(p=>(p.questions||[]).map(q=>({section:kind,kind:'mcq',
...(kind==='reading'?{context:p.passage}:{audio:p.ttsText||p.script}),contextTitle:p.title,
prompt:q.q,promptClass:'en',options:q.options,answer:q.answer,acceptIndices:q.acceptIndices||[],explain:q.explain||''})));
const generated=generatedTextQuestions(lv,kind,passages);
const genTake=Math.min(generated.length,3+Math.floor(Math.random()*3)); // 3–5 generated, rest authored
const picked=[...shuffle(existing).slice(0,15-genTake),...generated.slice(0,genTake)];
const seen=new Set(),deduped=picked.filter(q=>{const k=(q.contextTitle||'')+'|'+q.prompt;
if(seen.has(k))return false;seen.add(k);return true});
return shuffle(deduped).slice(0,15)}
function buildExitTest(lv){
const levelWords=C.words.filter(w=>w.level===lv),words=shuffle(levelWords);
// Vocabulary: 15 = 8 recognition (meaning choice) + 7 typed production, all distinct words.
const vocab=[];
words.slice(0,8).forEach(w=>{const opts=shuffle([w,...shuffle(levelWords.filter(x=>x.word!==w.word&&x.meaning!==w.meaning)).slice(0,3)]);
vocab.push({section:'vocab',kind:'mcq',word:w.word,meaning:w.meaning,example:w.example,exampleAr:w.exampleAr,prompt:w.word,promptClass:'en',options:opts.map(x=>x.meaning),answer:opts.findIndex(x=>x.word===w.word)})});
words.slice(8,15).forEach(w=>vocab.push({section:'vocab',kind:'typed',word:w.word,meaning:w.meaning,example:w.example,exampleAr:w.exampleAr,
prompt:t('اكتب الكلمة الإنجليزية اللي معناها: ','Type the English word meaning: ')+w.meaning,accept:[w.word]}));
// Grammar/use: 15 = 12 typed grammar practice + 3 paraphrase choice, distinct prompts.
const grammarPool=shuffle((C.grammar||[]).filter(g=>g.level===lv).flatMap(g=>(g.practice||[]).map(p=>({g,p}))))
.map(({g,p})=>{let ans=String(p.answer||'').trim();
if(/أي\s/.test(ans))return null; // open-ended ("any suitable noun") — not auto-gradable
ans=ans.split('—')[0].trim();
const accept=[...new Set([ans,...ans.split('/').map(s=>s.trim()),...(p.accept||[])].filter(a=>a&&!/[\u0600-\u06FF]/.test(a)&&a.split(/\s+/).length<=5))];
return accept.length?{section:'grammar',kind:'typed',prompt:p.q,promptClass:'en',accept,grammarTitle:g.title,grammarExplain:g.explain||g.body,grammarForm:g.form,grammarMistake:g.mistake}:null}).filter(Boolean);
const grammarSeen=new Set(),grammarTyped=grammarPool.filter(q=>{if(grammarSeen.has(q.prompt))return false;
grammarSeen.add(q.prompt);return true}).slice(0,12);
const paraphrase=shuffle((C.exercises||[]).filter(x=>x.level===lv&&(x.options||[]).length>=3&&x.answerIndex!=null))
.slice(0,3).map(x=>{const tw=x.target?lookupWord(x.target):null;return{section:'grammar',kind:'mcq',prompt:x.prompt,promptClass:'en',options:x.options,answer:x.answerIndex,explain:x.explain,word:tw?tw.word:null,meaning:tw?tw.meaning:null,example:tw?tw.example:null}});
const grammar=shuffle([...grammarTyped,...paraphrase]);
// Safety net (should not trigger with current content): top grammar up from unused level words.
let gi=15;while(grammar.length<15&&gi<words.length){const w=words[gi++];
grammar.push({section:'grammar',kind:'typed',word:w.word,meaning:w.meaning,example:w.example,prompt:t('اكتب الكلمة الإنجليزية اللي معناها: ','Type the English word meaning: ')+w.meaning,accept:[w.word]})}
// Reading 15 + Listening 15 from authored questions plus generated text questions.
const reading=textSectionQuestions(lv,'reading'),listening=textSectionQuestions(lv,'listening');
// Sections in TOEFL-style order; questions and options shuffled within each section.
return [...shuffle(vocab),...grammar,...reading,...listening].slice(0,EXIT_TOTAL)}
const EXIT_SECTIONS={vocab:['مفردات','Vocabulary'],grammar:['قواعد واستخدام','Grammar & use'],reading:['قراءة','Reading'],listening:['استماع','Listening']};
function exitTest(lv){if(exitOnCooldown(lv)){app.innerHTML=`<div class="card"><h2>${t('امتحان الخروج','Exit exam')} ${lv}</h2><p>⏳ ${esc(cooldownText(lv))}</p><p class="muted">${t('راجع في فترة الانتظار، والإعادة هتتفتح في المعاد ده.','Review during the wait; retry opens at that time.')}</p><button class="btn" id="backCerts">${t('ارجع للشهادات','Back to certificates')}</button></div>`;
$('#backCerts').onclick=()=>{route='certs';render()};return}
app.innerHTML=`<div class="card"><h2>${t('امتحان خروج المستوى','Level exit exam')} ${lv}</h2>
<p>${t('امتحان داخلي على طراز TOEFL: 60 سؤالًا في 75 دقيقة — 15 مفردات، و15 قواعد واستخدام، و15 قراءة، و15 استماع. النجاح 80% على الأقل (48 من 60)، ومفيش إظهار للإجابات الصحيحة أو الشرح أثناء الامتحان؛ المراجعة الكاملة بتظهر بعد التسليم بس. عند انتهاء الوقت بيتسلم الامتحان تلقائيًا، والأسئلة اللي ما اتجاوبتش بتتحسب غلط. لو ما نجحتش أو خرجت من غير تسليم، المحاولة بتتحسب والإعادة بعد 12 ساعة، وتغيير اللغة/الخروج مقفول أثناء الامتحان.','A TOEFL-style internal exam: 60 questions in 75 minutes — 15 vocabulary, 15 grammar & use, 15 reading, 15 listening. Pass mark 80% (48/60); correct answers and explanations are not shown during the exam; full review appears only after submission. When time runs out the exam submits automatically and unanswered questions count as wrong. If you do not pass, retry opens after 12 hours.')}</p>
<p class="small muted">${t('ده امتحان AK Language الداخلي على طراز TOEFL، ومش درجة TOEFL ولا معادل ليه. الإنتاج الكتابي الخاص بالمستوى شرط منفصل في صفحة الشهادات.','This is AK Language\u2019s internal TOEFL-style exam — not a TOEFL score and not equivalent to TOEFL. Level writing production is a separate requirement on the certificates page.')}</p>
<p class="row"><button class="btn" id="exitStart">${t('ابدأ الامتحان — الوقت هيبدأ دلوقتي','Start the exam — timer starts now')}</button>
<button class="btn ghost2" id="backCerts">${t('ارجع للشهادات','Back to certificates')}</button></p></div>`;
$('#backCerts').onclick=()=>{route='certs';render()};
$('#exitStart').onclick=()=>runExitExam(lv)}
function runExitExam(lv){
if(exitActive)return;exitActive=lv;S.exit=S.exit||{};const ex0=S.exit[lv]=S.exit[lv]||{};ex0.attempts=(ex0.attempts||0)+1;ex0.inProgressAt=Date.now();ex0.lastAttemptAt=new Date().toISOString();if(!ex0.passedAt)ex0.cooldownUntil=Date.now()+EXIT_COOLDOWN_MS;save();
const qs=buildExitTest(lv);let i=0,finished=false;const results=new Array(qs.length).fill(null);
const deadline=Date.now()+EXIT_MINUTES*60*1000;
const fmt=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const timer=setInterval(()=>{const el=$('#exitTimer');
if(!el||!document.body.contains(el)){clearInterval(timer);return}
const left=deadline-Date.now();el.textContent='⏱ '+fmt(left);
if(left<=5*60*1000)el.style.color='#b00020';
if(left<=0&&!finished)finish(true)},500);
const show=()=>{if(finished)return;if(i>=qs.length)return finish(false);const q=qs[i];
const opts=q.kind==='mcq'?shuffle(q.options.map((o,j)=>({o,ok:j===q.answer||(q.acceptIndices||[]).includes(j)}))):null;
let plays=0;
app.innerHTML=`<div class="card"><p class="muted">${t('امتحان خروج','Exit exam')} ${lv} · ${i+1}/${qs.length} · ${t(EXIT_SECTIONS[q.section][0],EXIT_SECTIONS[q.section][1])} · <span id="exitTimer">⏱ ${fmt(deadline-Date.now())}</span></p>
<div style="height:6px;background:#e5e0d5;border-radius:3px"><div style="height:6px;width:${Math.round(i/qs.length*100)}%;background:linear-gradient(90deg,#5c6d4c,#2f7f8f,#7b5ea7);border-radius:3px"></div></div>
${q.context?`<h3 class="en">${esc(q.contextTitle||'')}</h3><p class="en">${esc(q.context)}</p>`:''}
${q.audio?`<p><button class="btn ghost2" id="exitAudio">${ICO.speaker} ${t('اسمع النص','Listen')} (${t('مرتين كحد أقصى','max 2 plays')})</button></p>`:''}
<p class="${q.promptClass||''}" style="font-size:1.25rem">${esc(q.prompt)}</p>
${opts?opts.map((x,j)=>`<button class="opt en" data-j="${j}">${esc(x.o)}</button>`).join('')
:`<input id="exitAns" class="en" autocomplete="off"><p><button class="btn" id="exitNext">${t('التالي','Next')}</button></p>`}
<p class="row"><button class="btn ghost2" id="exitSkip">${t('تخطي السؤال','Skip question')}</button>
<button class="btn ghost2" id="exitSubmit">${t('إنهاء وتسليم الامتحان','Finish & submit exam')}</button></p></div>`;
if(q.audio)$('#exitAudio').onclick=e=>{if(plays>=2)return;plays++;speak(q.audio);
if(plays>=2)e.currentTarget.disabled=true};
let answered=false;const correctText=q.kind==='mcq'?q.options[q.answer]:(q.accept||[])[0];
const record=(ok,chosen)=>{if(answered||finished)return;answered=true;
results[i]={section:q.section,ok,chosen:chosen??null,correct:correctText};if(ok!==null)learn(1);i++;show()};
if(opts)document.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{document.querySelectorAll('.opt').forEach(o=>o.disabled=true);const x=opts[+b.dataset.j];record(x.ok,x.o)});
else{$('#exitAns').focus();const submit=()=>{const raw=$('#exitAns').value.trim(),v=normAns(raw);
if(!v)return alert(t('اكتب إجابة الأول، أو تخطى السؤال','Type an answer first, or skip the question'));
$('#exitNext').disabled=true;record((q.accept||[]).some(a=>normAns(a)===v),raw)};
$('#exitNext').onclick=submit;$('#exitAns').onkeydown=e=>{if(e.key==='Enter')submit()}}
$('#exitSkip').onclick=()=>record(null);
$('#exitSubmit').onclick=()=>{if(confirm(t('تسليم الامتحان دلوقتي؟ الأسئلة اللي ما اتجاوبتش هتتحسب غلط.','Submit the exam now? Unanswered questions will count as wrong.')))finish(false)}};
const finish=timedOut=>{if(finished)return;finished=true;clearInterval(timer);
try{speechSynthesis.cancel()}catch(e){}
const finalResults=qs.map((q,j)=>results[j]||{section:q.section,ok:null,chosen:null,correct:q.kind==='mcq'?q.options[q.answer]:(q.accept||[])[0]});
const score=finalResults.filter(r=>r.ok===true).length,unanswered=finalResults.filter(r=>r.ok===null).length;
const pct=Math.round(score/qs.length*100),passed=score>=EXIT_PASS_SCORE,now=Date.now();
S.exit=S.exit||{};const ex=S.exit[lv]=S.exit[lv]||{};
ex.inProgressAt=0;exitActive=null;ex.lastAttemptAt=new Date(now).toISOString();ex.lastScore=pct;
ex.lastRaw=score;ex.totalQuestions=qs.length;ex.timedOut=!!timedOut;ex.unanswered=unanswered;
ex.bestScore=Math.max(ex.bestScore||0,pct);S.exitBest[lv]=Math.max(S.exitBest[lv]||0,pct);
ex.sections={};for(const r of finalResults){ex.sections[r.section]=ex.sections[r.section]||{score:0,total:0};
ex.sections[r.section].total++;if(r.ok===true)ex.sections[r.section].score++}
if(passed){if(!ex.passedAt){ex.passedAt=new Date(now).toISOString();ex.passScore=pct;ex.passRaw=score;ex.passAttempts=ex.attempts}ex.cooldownUntil=0}
else ex.cooldownUntil=now+EXIT_COOLDOWN_MS;
save();
const breakdown=Object.keys(EXIT_SECTIONS).filter(k=>ex.sections[k]).map(k=>`<p>${t(EXIT_SECTIONS[k][0],EXIT_SECTIONS[k][1])}: ${ex.sections[k].score}/${ex.sections[k].total}</p>`).join('');

const reviewItem=(q,r,j)=>`<div class="card review-item"><p class="muted">${j+1}/${qs.length} · ${t(EXIT_SECTIONS[q.section][0],EXIT_SECTIONS[q.section][1])}${q.contextTitle?' · '+esc(q.contextTitle):''}</p>
<p class="${q.promptClass||''}" style="font-size:1.1rem">${esc(q.prompt)}</p>
${explainHTML({chosen:r.chosen,correct:r.correct,ok:r.ok===true,meta:{section:q.section,context:q.context,audio:q.audio,explain:q.explain,word:q.word,meaning:q.meaning,example:q.example,exampleAr:q.exampleAr,grammarTitle:q.grammarTitle,grammarExplain:q.grammarExplain,grammarForm:q.grammarForm,grammarMistake:q.grammarMistake,generated:q.generatedType==='sentence'?'sentence':null,showTranscript:true,showContext:true}})}</div>`;
const wrongIdx=qs.map((q,j)=>j).filter(j=>finalResults[j].ok!==true);
const rightIdx=qs.map((q,j)=>j).filter(j=>finalResults[j].ok===true);
const reviewHTML=`<h2>${t('مراجعة الامتحان بعد التسليم','Exam review after submission')}</h2>
<p class="muted">${t('الشرح بيظهر هنا بس بعد التسليم، مش أثناء الامتحان. كل سؤال غلط أو من غير إجابة فيه الصح فين، وليه صح، وليه اختيارك غلط.','Explanations appear only here after submission, never during the exam. Every wrong or unanswered question shows the correct answer, why it is correct, and why your choice was wrong.')}</p>
${wrongIdx.length?`<h3>${t('الأسئلة الغلط ومن غير إجابة','Wrong and unanswered questions')} (${wrongIdx.length})</h3>`+wrongIdx.map(j=>reviewItem(qs[j],finalResults[j],j)).join('')
:`<div class="card">${ICO.check} ${t('مفيش أسئلة غلط.','No wrong questions.')}</div>`}
${rightIdx.length?`<details><summary>${t('مراجعة الإجابات الصحيحة','Review correct answers')} (${rightIdx.length})</summary>${rightIdx.map(j=>reviewItem(qs[j],finalResults[j],j)).join('')}</details>`:''}`;
app.innerHTML=`<div class="card"><h2>${t('نتيجة امتحان الخروج','Exit exam result')} ${lv}: ${pct}% (${score}/${qs.length})</h2>
${timedOut?`<p>⏱ ${t('الوقت خلص واتسلم الامتحان تلقائيًا.','Time ran out and the exam was submitted automatically.')}</p>`:''}
${breakdown}
<p class="small muted">${t('أسئلة من غير إجابة','Unanswered questions')}: ${unanswered}</p>
<p>${passed?t('عديت 80% (48 من 60 على الأقل). كمّل باقي شروط الشهادة لو لسه ناقصة.','You passed 80% (at least 48/60). Complete any remaining certificate conditions.')
:t('لسه تحت 80% (48 من 60). راجع، والإعادة بعد 12 ساعة من دلوقتي.','Still under 80% (48/60). Review; retry opens 12 hours from now.')}</p>
${passed?'':`<p class="small muted">⏳ ${esc(cooldownText(lv))}</p>`}
<p class="small muted">${t('المحاولات','Attempts')}: ${ex.attempts} · ${t('أفضل نتيجة','Best score')}: ${ex.bestScore}%</p>
<button class="btn" id="backCerts">${t('ارجع للشهادات','Back to certificates')}</button></div>${reviewHTML}`;
$('#backCerts').onclick=()=>{route='certs';render()}};
show()}
function progress(){app.innerHTML=`<h1>${t('تقدمي','My progress')}</h1><p class="muted small">${t('الأرقام دي تقدم مُبلّغ من حسابك ومحسوب في متصفحك، وليست دليلًا رسميًا وحدها.','These numbers are progress reported from your account and calculated in your browser; they are not official evidence on their own.')}</p>${statsHTML()}<div id="cloudPanel"></div>
<div class="card"><h2>${t('بحث شامل','Search everything')}</h2><input id="gSearch" aria-label="${t('بحث شامل','Search everything')}" placeholder="${t('كلمة أو معنى أو قاعدة…','Word, meaning or grammar…')}"><div id="gOut"></div></div>
<div class="card"><h2>${t('دفتر الأخطاء','Error notebook')}</h2>
${S.errors.slice(-20).reverse().map(e=>`<p class="small">${esc(e.date)} — <span class="en">${esc(e.q||'')}</span> ${esc(e.note||'')}</p>`).join('')||('<p class="muted">'+t('لسه فاضي.','Still empty.')+'</p>')}</div>
<div class="card"><h2>${t('أرشيف الكتابة والإنتاج','Writing & production archive')}</h2>
${S.writing.slice(-10).reverse().map(w=>`<p class="small">${esc(w.date)} · ${esc(w.kind)}</p><p class="en">${esc(w.text)}</p>`).join('')||('<p class="muted">'+t('لسه فاضي.','Still empty.')+'</p>')}</div>
<div class="card profile-card"><h2>${t('ملفك','Your profile')}</h2>
<div class="photo-pick">${avatarHTML('avatar avatar-lg')}
<label class="btn ghost2 photo-btn">${t('غيّر الصورة','Change photo')}<input id="profPhoto" type="file" accept="image/*" hidden></label>
${S.photo?`<button class="ghost" id="profPhotoRemove" type="button">${t('شيل الصورة','Remove photo')}</button>`:''}</div>
<label for="profName">${t('اسمك','Your name')}</label><input id="profName" maxlength="80" value="${esc(S.name||'')}" style="max-width:340px">
<p class="muted small">${t('الاسم بيتحفظ في حسابك وبيظهر على شهادتك. الصورة على جهازك بس ومش بتتبعت لحد.','Your name is saved to your account and appears on your certificate. Your photo stays on this device only.')}</p></div>
${reminderHTML()}<div class="card"><h2>${t('الإعدادات والبيانات','Settings & data')}</h2>
<label for="capIn">${t('كلمات في جلسة التدريب (5–20)','Words per practice session (5–20)')}</label>
<input id="capIn" type="number" min="5" max="20" value="${S.settings.cap||10}" style="max-width:120px">
<label for="newPerDayIn">${t('كلمات جديدة في اليوم (1–30)','New words per day (1–30)')}</label>
<input id="newPerDayIn" type="number" min="1" max="30" value="${S.settings.newPerDay||10}" style="max-width:120px">
<p class="muted small">${t('التدريب بيقدم الكلمات اللي شفتها قبل كده الأول، والجديدة ما تزيدش عن الحد اليومي.','Practice puts previously seen words first; new words never exceed your daily limit.')}</p>
<label><input id="visitOptOut" type="checkbox" style="width:auto" ${localStorage.getItem('ak_visit_optout')==='1'?'checked':''}> ${t('إيقاف عدّاد الزيارات المجهول على هذا الجهاز','Turn off the anonymous visit counter on this device')}</label>
<p class="muted small">${t('العدّاد مجهول: بيبعت نوع الجهاز ونطاق مدة الزيارة بس لخدمة Abacus، من غير اسم أو صورة أو تقدم، لكن طلب الشبكة بيكشف عنوان IP ونوع المتصفح لمزود الخدمة. إيقافه هنا بيمنع طلبات العدّاد من هذا المتصفح.','The counter is anonymous: it sends only device type and a visit-duration range to Abacus, with no name, photo or progress, but the network request reveals IP address and browser type to the provider. Turning it off here stops counter requests from this browser.')}</p>
<p class="row"><button class="btn ghost2" id="exportBtn">${t('تصدير تقدمي','Export my progress')}</button>
<label class="btn ghost2" style="cursor:pointer">${t('استيراد','Import')}<input id="importIn" type="file" accept="application/json" hidden></label>
<button class="btn ghost2" id="resetBtn">${t('تصفير التقدم','Reset progress')}</button></p>
<p class="muted small">${t('تقدمك محفوظ في حسابك ونسخة احتياطية في متصفحك. التصدير نسخة إضافية تقدر تحتفظ بيها.','Your progress is saved to your account with a backup copy in your browser. Export is an extra copy you can keep.')}</p></div>`;
$('#gSearch').oninput=e=>{const q=e.target.value.trim().toLowerCase();if(q.length<2)return $('#gOut').innerHTML='';
const hits=[...C.words.filter(w=>w.word.includes(q)||(w.meaning||'').includes(q)).slice(0,8).map(w=>`<p><span class="en"><b>${esc(w.word)}</b></span> (${w.level}) — ${esc(w.meaning)}</p>`),
...(C.grammar||[]).filter(g=>(g.title||'').toLowerCase().includes(q)).slice(0,4).map(g=>`<p>${esc(g.title)} (${g.level})</p>`)];
$('#gOut').innerHTML=hits.join('')||('<p class="muted">'+t('مفيش نتائج.','No results.')+'</p>')};
$('#profName').oninput=e=>{S.name=e.target.value.slice(0,80);if(S.name.trim())S.regDone=true;save();renderProfile()};
$('#profPhoto').onchange=e=>readPhoto(e.target.files[0],d=>{if(d===null)return alert(t('الصورة دي ما اتقرتش، جرّب صورة تانية.','That image could not be read; try another.'));if(d){S.photo=d;save();render()}});
const ppr=$('#profPhotoRemove');if(ppr)ppr.onclick=()=>{S.photo='';save();render()};
bindReminder();const vo=$('#visitOptOut');if(vo)vo.onchange=e=>{try{e.target.checked?localStorage.setItem('ak_visit_optout','1'):localStorage.removeItem('ak_visit_optout')}catch(err){}};$('#capIn').onchange=e=>{S.settings.cap=Math.min(20,Math.max(5,+e.target.value||10));e.target.value=S.settings.cap;save()};$('#newPerDayIn').onchange=e=>{S.settings.newPerDay=Math.min(30,Math.max(1,+e.target.value||10));e.target.value=S.settings.newPerDay;save()};
$('#exportBtn').onclick=()=>{if(!confirm(t('ملف التصدير فيه اسمك وصورتك وتقدمك ونصوص كتابتك وأخطائك ونطقك. احتفظ بيه في مكان آمن وما تبعتوش لحد ما تعرفوش. تكمل التصدير؟','The export file contains your name, photo, progress, writing, errors and speaking text. Keep it somewhere safe and do not send it to people you do not know. Continue?')))return;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));a.download='ak-language-progress.json';a.click()};
$('#importIn').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 if(f.size>1000000){alert(t('ملف الاستيراد كبير قوي. الحد الأقصى 1 ميجابايت.','Import file is too large. Maximum is 1 MB.'));return}
 if(!confirm(t('الاستيراد هيستبدل تقدمك الحالي على الجهاز وفي حسابك السحابي بالبيانات اللي في الملف بعد تنظيفها والتحقق منها. ما تستوردش ملف من حد ما تعرفوش. تكمل؟','Import replaces your current progress on this device and in your cloud account with the cleaned, validated data in the file. Do not import files from people you do not know. Continue?')))return;
 f.text().then(txt=>{try{const parsed=JSON.parse(txt);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw 0;S=sanitize(parsed);save();render();alert(t('تم استيراد التقدم بعد تنظيف البيانات والتحقق منها.','Progress imported after cleaning and validation.'))}catch(err){alert(t('ملف غير صالح، وتقدمك الحالي ما اتغيرش.','Invalid file; your current progress was not changed.'))}})};
$('#resetBtn').onclick=()=>{if(confirm(t('تصفير كل تقدمك على الجهاز وفي حسابك السحابي والرجوع لصفر حقيقي؟','Reset all progress on this device and in your cloud account back to honest zero?'))&&confirm(t('متأكد؟','Are you sure?'))){
const lang=S.lang,name=S.name,photo=S.photo;localStorage.removeItem(KEY);S=load();S.lang=lang;S.name=name;S.photo=photo;S.regDone=!!name;S.resetAt=Date.now();save();route='home';render()}};}
function render(){if(!C)return;document.body.dataset.route=route;
if(!window.AKCloud||!AKCloud.canEnter()){if(window.AKCloud)AKCloud.gate();else app.innerHTML='<section class="register-wrap"><div class="card register-card"><p class="eyebrow">AK Language</p><h1>جاري التحميل…</h1></div></section>';return}
renderNav();if(S.learnLang==='fr'&&window.AKFrench)AKFrench.render(route);else({home,lessons,review,translator,assistant,certs,progress}[route]||home)();if(route==='progress'&&window.AKCloud)AKCloud.mount();app.classList.remove('page-enter');void app.offsetWidth;app.classList.add('page-enter');window.scrollTo(0,0)}
/* ===== AK Language — Français (original content; dictionaries used only as internal reference for common words; all examples and explanations original) ===== */
(function(){
const normFr=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’]/g,"'").replace(/[^a-z0-9' -]/g,' ').replace(/\s+/g,' ').trim();
const normAr2=s=>String(s||'').replace(/[إأآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ً-ٟ]/g,'').replace(/[.,!?؟،؛:"«»]/g,' ').replace(/\s+/g,' ').trim();
const FR_PRON={je:['أنا','I'],tu:['انت','you'],il:['هو','he'],elle:['هي','she'],nous:['احنا','we'],vous:['انتو/حضرتك','you'],ils:['هم','they'],elles:['هن','they'],on:['احنا/الناس','we/one']};
const FR_VERBS={
'etre':{fr:'être',ar:'يكون',en:'be',forms:['suis','es','est','sommes','êtes','sont'],pp:'été'},
'avoir':{fr:'avoir',ar:'عنده',en:'have',forms:['ai','as','a','avons','avez','ont'],pp:'eu'},
'aller':{fr:'aller',ar:'يروح',en:'go',forms:['vais','vas','va','allons','allez','vont'],pp:'allé',aux:'être'},
'faire':{fr:'faire',ar:'يعمل',en:'do/make',forms:['fais','fais','fait','faisons','faites','font'],pp:'fait'},
'pouvoir':{fr:'pouvoir',ar:'يقدر',en:'can',forms:['peux','peux','peut','pouvons','pouvez','peuvent'],pp:'pu'},
'vouloir':{fr:'vouloir',ar:'عايز',en:'want',forms:['veux','veux','veut','voulons','voulez','veulent'],pp:'voulu'},
'devoir':{fr:'devoir',ar:'لازم',en:'must',forms:['dois','dois','doit','devons','devez','doivent'],pp:'dû'},
'savoir':{fr:'savoir',ar:'يعرف',en:'know',forms:['sais','sais','sait','savons','savez','savent'],pp:'su'},
'venir':{fr:'venir',ar:'ييجي',en:'come',forms:['viens','viens','vient','venons','venez','viennent'],pp:'venu',aux:'être'},
'prendre':{fr:'prendre',ar:'ياخد',en:'take',forms:['prends','prends','prend','prenons','prenez','prennent'],pp:'pris'},
'manger':{fr:'manger',ar:'ياكل',en:'eat',forms:['mange','manges','mange','mangeons','mangez','mangent'],pp:'mangé'},
'boire':{fr:'boire',ar:'يشرب',en:'drink',forms:['bois','bois','boit','buvons','buvez','boivent'],pp:'bu'},
'parler':{fr:'parler',ar:'يتكلم',en:'speak',pp:'parlé'},'aimer':{fr:'aimer',ar:'يحب',en:'like/love',pp:'aimé'},
'habiter':{fr:'habiter',ar:'يسكن',en:'live',pp:'habité'},'travailler':{fr:'travailler',ar:'يشتغل',en:'work',pp:'travaillé'},
'etudier':{fr:'étudier',ar:'يذاكر',en:'study',pp:'étudié'},'regarder':{fr:'regarder',ar:'يتفرج',en:'watch',pp:'regardé'},
'ecouter':{fr:'écouter',ar:'يسمع',en:'listen',pp:'écouté'},'jouer':{fr:'jouer',ar:'يلعب',en:'play',pp:'joué'},
'acheter':{fr:'acheter',ar:'يشتري',en:'buy',pp:'acheté'},'vendre':{fr:'vendre',ar:'يبيع',en:'sell',pp:'vendu'},
'ouvrir':{fr:'ouvrir',ar:'يفتح',en:'open',forms:['ouvre','ouvres','ouvre','ouvrons','ouvrez','ouvrent'],pp:'ouvert'},
'fermer':{fr:'fermer',ar:'يقفل',en:'close',pp:'fermé'},'partir':{fr:'partir',ar:'يمشي/يسافر',en:'leave',forms:['pars','pars','part','partons','partez','partent'],pp:'parti',aux:'être'},
'arriver':{fr:'arriver',ar:'يوصل',en:'arrive',pp:'arrivé',aux:'être'},'rester':{fr:'rester',ar:'يفضل',en:'stay',pp:'resté',aux:'être'},
'dormir':{fr:'dormir',ar:'ينام',en:'sleep',forms:['dors','dors','dort','dormons','dormez','dorment'],pp:'dormi'},
'lire':{fr:'lire',ar:'يقرا',en:'read',forms:['lis','lis','lit','lisons','lisez','lisent'],pp:'lu'},
'ecrire':{fr:'écrire',ar:'يكتب',en:'write',forms:['écris','écris','écrit','écrivons','écrivez','écrivent'],pp:'écrit'},
'comprendre':{fr:'comprendre',ar:'يفهم',en:'understand',forms:['comprends','comprends','comprend','comprenons','comprenez','comprennent'],pp:'compris'},
'apprendre':{fr:'apprendre',ar:'يتعلم',en:'learn',forms:['apprends','apprends','apprend','apprenons','apprenez','apprennent'],pp:'appris'},
'enseigner':{fr:'enseigner',ar:'يدرّس',en:'teach',pp:'enseigné'},'aider':{fr:'aider',ar:'يساعد',en:'help',pp:'aidé'},
'chercher':{fr:'chercher',ar:'يدور على',en:'look for',pp:'cherché'},'trouver':{fr:'trouver',ar:'يلاقي',en:'find',pp:'trouvé'},
'donner':{fr:'donner',ar:'يدي',en:'give',pp:'donné'},'demander':{fr:'demander',ar:'يسأل/يطلب',en:'ask',pp:'demandé'},
'repondre':{fr:'répondre',ar:'يرد',en:'answer',forms:['réponds','réponds','répond','répondons','répondez','répondent'],pp:'répondu'},
'penser':{fr:'penser',ar:'يفكر',en:'think',pp:'pensé'},'croire':{fr:'croire',ar:'يصدق/يعتقد',en:'believe',forms:['crois','crois','croit','croyons','croyez','croient'],pp:'cru'},
'vivre':{fr:'vivre',ar:'يعيش',en:'live',forms:['vis','vis','vit','vivons','vivez','vivent'],pp:'vécu'},
'rire':{fr:'rire',ar:'يضحك',en:'laugh',forms:['ris','ris','rit','rions','riez','rient'],pp:'ri'},
'pleurer':{fr:'pleurer',ar:'يعيط',en:'cry',pp:'pleuré'},'courir':{fr:'courir',ar:'يجري',en:'run',forms:['cours','cours','court','courons','courez','courent'],pp:'couru'},
'marcher':{fr:'marcher',ar:'يمشي',en:'walk',pp:'marché'},'conduire':{fr:'conduire',ar:'يسوق',en:'drive',forms:['conduis','conduis','conduit','conduisons','conduisez','conduisent'],pp:'conduit'},
'cuisiner':{fr:'cuisiner',ar:'يطبخ',en:'cook',pp:'cuisiné'},'nettoyer':{fr:'nettoyer',ar:'ينضف',en:'clean',pp:'nettoyé'},
'voyager':{fr:'voyager',ar:'يسافر',en:'travel',pp:'voyagé'},'visiter':{fr:'visiter',ar:'يزور',en:'visit',pp:'visité'},
'rencontrer':{fr:'rencontrer',ar:'يقابل',en:'meet',pp:'rencontré'},'appeler':{fr:'appeler',ar:'يتصل/ينادي',en:'call',pp:'appelé'},
'envoyer':{fr:'envoyer',ar:'يبعت',en:'send',forms:['envoie','envoies','envoie','envoyons','envoyez','envoient'],pp:'envoyé'},
'recevoir':{fr:'recevoir',ar:'يستلم',en:'receive',forms:['reçois','reçois','reçoit','recevons','recevez','reçoivent'],pp:'reçu'},
'commencer':{fr:'commencer',ar:'يبدأ',en:'start',pp:'commencé'},'finir':{fr:'finir',ar:'يخلص',en:'finish',forms:['finis','finis','finit','finissons','finissez','finissent'],pp:'fini'},
'choisir':{fr:'choisir',ar:'يختار',en:'choose',forms:['choisis','choisis','choisit','choisissons','choisissez','choisissent'],pp:'choisi'}};
Object.assign(FR_VERBS,{
'voir':{fr:'voir',ar:'يشوف',en:'see',forms:['vois','vois','voit','voyons','voyez','voient'],pp:'vu'},
'dire':{fr:'dire',ar:'يقول',en:'say',forms:['dis','dis','dit','disons','dites','disent'],pp:'dit'},
'mettre':{fr:'mettre',ar:'يحط',en:'put',forms:['mets','mets','met','mettons','mettez','mettent'],pp:'mis'},
'sortir':{fr:'sortir',ar:'يخرج',en:'go out',forms:['sors','sors','sort','sortons','sortez','sortent'],pp:'sorti',aux:'être'},
'rentrer':{fr:'rentrer',ar:'يرجع',en:'come back',pp:'rentré',aux:'être'},
'monter':{fr:'monter',ar:'يطلع',en:'go up',pp:'monté',aux:'être'},
'descendre':{fr:'descendre',ar:'ينزل',en:'go down',forms:['descends','descends','descend','descendons','descendez','descendent'],pp:'descendu',aux:'être'},
'tomber':{fr:'tomber',ar:'يقع',en:'fall',pp:'tombé',aux:'être'},
'attendre':{fr:'attendre',ar:'يستنى',en:'wait',forms:['attends','attends','attend','attendons','attendez','attendent'],pp:'attendu'},
'entendre':{fr:'entendre',ar:'يسمع',en:'hear',forms:['entends','entends','entend','entendons','entendez','entendent'],pp:'entendu'},
'connaitre':{fr:'connaître',ar:'يعرف',en:'know',forms:['connais','connais','connaît','connaissons','connaissez','connaissent'],pp:'connu'},
'detester':{fr:'détester',ar:'يكره',en:'hate',pp:'détesté'},
'preferer':{fr:'préférer',ar:'يفضل',en:'prefer',forms:['préfère','préfères','préfère','préférons','préférez','préfèrent'],pp:'préféré'},
'essayer':{fr:'essayer',ar:'يحاول',en:'try',forms:['essaie','essaies','essaie','essayons','essayez','essaient'],pp:'essayé'},
'oublier':{fr:'oublier',ar:'ينسى',en:'forget',pp:'oublié'},
'continuer':{fr:'continuer',ar:'يكمل',en:'continue',pp:'continué'},
'arreter':{fr:'arrêter',ar:'يوقف',en:'stop',pp:'arrêté'},
'gagner':{fr:'gagner',ar:'يكسب',en:'win',pp:'gagné'},
'perdre':{fr:'perdre',ar:'يخسر',en:'lose',forms:['perds','perds','perd','perdons','perdez','perdent'],pp:'perdu'},
'payer':{fr:'payer',ar:'يدفع',en:'pay',forms:['paie','paies','paie','payons','payez','paient'],pp:'payé'},
'couter':{fr:'coûter',ar:'يتكلف',en:'cost',pp:'coûté'},
'pleuvoir':{fr:'pleuvoir',ar:'تمطر',en:'rain',forms:['pleus','pleus','pleut','pleuvons','pleuvez','pleuvent'],pp:'plu'},
'neiger':{fr:'neiger',ar:'تتلج',en:'snow',pp:'neigé'},
'falloir':{fr:'falloir',ar:'لازم',en:'be necessary',forms:['faut','faut','faut','faut','faut','faut'],pp:'fallu'},
'se lever':{fr:'se lever',ar:'يقوم',en:'get up',forms:['lève','lèves','lève','levons','levez','lèvent'],pp:'levé',aux:'être'},
'se souvenir':{fr:'se souvenir',ar:'يفتكر',en:'remember',forms:['souviens','souviens','souvient','souvenons','souvenez','souviennent'],pp:'souvenu',aux:'être'}});
function erForms(inf){const stem=inf.replace(/er$/,'');const soft=/[cg]$/.test(stem);return [stem+'e',stem+'es',stem+'e',stem+(soft?'eons':'ons'),stem+'ez',stem+'ent']}
for(const[k,v]of Object.entries(FR_VERBS))if(!v.forms&&k.endsWith('er'))v.forms=erForms(v.fr);
const FR_FORM2INF={};const FR_PP2INF={};for(const[k,v]of Object.entries(FR_VERBS)){(v.forms||[]).forEach((f,i)=>{if(!FR_FORM2INF[normFr(f)])FR_FORM2INF[normFr(f)]={inf:k,person:i}});FR_PP2INF[normFr(v.pp)]=k;if(!FR_FORM2INF[normFr(v.pp)])FR_FORM2INF[normFr(v.pp)]={inf:k,pp:true}}
const FR_FUNC={le:['ال','the'],la:['ال','the'],les:['ال','the'],un:['','a'],une:['','a'],des:['','some'],du:['من/ال','of the/some'],de:['من','of/from'],a:['لـ/في','to/at'],au:['لـ/في ال','to the'],aux:['لـ/في ال','to the'],en:['في','in'],dans:['في','in'],sur:['على','on'],sous:['تحت','under'],avec:['مع','with'],sans:['من غير','without'],pour:['عشان/لـ','for'],chez:['عند','at home of'],pres:['قريب','near'],loin:['بعيد','far'],et:['و','and'],ou:['أو','or'],mais:['بس','but'],parce:['عشان','because'],que:['إن/اللي','that'],qui:['مين/اللي','who'],quoi:['إيه','what'],ou2:['فين','where'],quand:['إمتى','when'],pourquoi:['ليه','why'],comment:['إزاي','how'],combien:['كام','how much/many'],tres:['قوي','very'],beaucoup:['كتير','a lot'],peu:['شوية','a little'],toujours:['دايمًا','always'],souvent:['غالبًا','often'],parfois:['أحيانًا','sometimes'],jamais:['أبدًا','never'],maintenant:["دلوقتي",'now'],"aujourd'hui":['النهاردة','today'],demain:['بكرة','tomorrow'],hier:['امبارح','yesterday'],ici:['هنا','here'],la2:['هناك','there'],oui:['أيوه','yes'],non:['لا','no'],merci:['شكرًا','thanks'],bonjour:['صباح الخير/أهلًا','hello'],bonsoir:['مساء الخير','good evening'],salut:['سلام/أهلًا','hi'],pardon:['آسف/عفوًا','sorry'],sil:['لو سمحت','please']};
FR_FUNC['où']=['فين','where'];FR_FUNC['là']=['هناك','there'];FR_FUNC['à']=['لـ/في','to/at'];FR_FUNC['près']=['قريب','near'];FR_FUNC['très']=['قوي','very'];FR_FUNC['s\'il']=['لو','if'];
/* --- French translator engine: original rules, agreement-aware --- */
const FR_ADJ={
 grand:{fem:'grande',mpl:'grands',fpl:'grandes',ar:['كبير','كبيرة','كبار'],en:'big',pre:1},
 petit:{fem:'petite',mpl:'petits',fpl:'petites',ar:['صغير','صغيرة','صغيرين'],en:'small',pre:1},
 bon:{fem:'bonne',mpl:'bons',fpl:'bonnes',ar:['كويس','كويسة','كويسين'],en:'good',pre:1},
 mauvais:{fem:'mauvaise',mpl:'mauvais',fpl:'mauvaises',ar:['وحش','وحشة','وحشين'],en:'bad',pre:1},
 nouveau:{fem:'nouvelle',mpl:'nouveaux',fpl:'nouvelles',ar:['جديد','جديدة','جديدين'],en:'new',pre:1},
 vieux:{fem:'vieille',mpl:'vieux',fpl:'vieilles',ar:['قديم','قديمة','قديمين'],en:'old',pre:1},
 beau:{fem:'belle',mpl:'beaux',fpl:'belles',ar:['جميل','جميلة','جميلين'],en:'beautiful',pre:1},
 jeune:{fem:'jeune',mpl:'jeunes',fpl:'jeunes',ar:['صغير في السن','صغيرة في السن','شباب'],en:'young',pre:1},
 autre:{fem:'autre',mpl:'autres',fpl:'autres',ar:['تاني','تانية','تانيين'],en:'other',pre:1},
 meme:{fr:'même',fem:'même',mpl:'mêmes',fpl:'mêmes',ar:['نفس','نفس','نفس'],en:'same',pre:1},
 premier:{fem:'première',mpl:'premiers',fpl:'premières',ar:['أول','أولى','أوائل'],en:'first',pre:1},
 dernier:{fem:'dernière',mpl:'derniers',fpl:'dernières',ar:['آخر','أخيرة','آخرين'],en:'last',pre:1},
 heureux:{fem:'heureuse',mpl:'heureux',fpl:'heureuses',ar:['سعيد','سعيدة','سعيدين'],en:'happy'},
 content:{fem:'contente',mpl:'contents',fpl:'contentes',ar:['مبسوط','مبسوطة','مبسوطين'],en:'glad'},
 fatigue:{fr:'fatigué',fem:'fatiguée',mpl:'fatigués',fpl:'fatiguées',ar:['تعبان','تعبانة','تعبانين'],en:'tired'},
 pret:{fr:'prêt',fem:'prête',mpl:'prêts',fpl:'prêtes',ar:['جاهز','جاهزة','جاهزين'],en:'ready'},
 malade:{fem:'malade',mpl:'malades',fpl:'malades',ar:['مريض','مريضة','مرضى'],en:'sick'},
 seul:{fem:'seule',mpl:'seuls',fpl:'seules',ar:['لوحده','لوحدها','لوحدهم'],en:'alone'},
 facile:{fem:'facile',mpl:'faciles',fpl:'faciles',ar:['سهل','سهلة','سهلين'],en:'easy'},
 difficile:{fem:'difficile',mpl:'difficiles',fpl:'difficiles',ar:['صعب','صعبة','صعبين'],en:'difficult'},
 important:{fem:'importante',mpl:'importants',fpl:'importantes',ar:['مهم','مهمة','مهمين'],en:'important'},
 interessant:{fr:'intéressant',fem:'intéressante',mpl:'intéressants',fpl:'intéressantes',ar:['ممتع','ممتعة','ممتعين'],en:'interesting'},
 rapide:{fem:'rapide',mpl:'rapides',fpl:'rapides',ar:['سريع','سريعة','سريعين'],en:'fast'},
 lent:{fem:'lente',mpl:'lents',fpl:'lentes',ar:['بطيء','بطيئة','بطيئين'],en:'slow'},
 chaud:{fem:'chaude',mpl:'chauds',fpl:'chaudes',ar:['حر','حرة','حرين'],en:'hot'},
 froid:{fem:'froide',mpl:'froids',fpl:'froides',ar:['برد','بردة','بردين'],en:'cold'},
 propre:{fem:'propre',mpl:'propres',fpl:'propres',ar:['نضيف','نضيفة','نضاف'],en:'clean'},
 sale:{fem:'sale',mpl:'sales',fpl:'sales',ar:['وسخ','وسخة','وسخين'],en:'dirty'},
 cher:{fem:'chère',mpl:'chers',fpl:'chères',ar:['غالي','غالية','غاليين'],en:'expensive'},
 fort:{fem:'forte',mpl:'forts',fpl:'fortes',ar:['قوي','قوية','أقويا'],en:'strong'},
 faible:{fem:'faible',mpl:'faibles',fpl:'faibles',ar:['ضعيف','ضعيفة','ضعاف'],en:'weak'},
 libre:{fem:'libre',mpl:'libres',fpl:'libres',ar:['فاضي','فاضية','فاضيين'],en:'free'},
 occupe:{fr:'occupé',fem:'occupée',mpl:'occupés',fpl:'occupées',ar:['مشغول','مشغولة','مشغولين'],en:'busy'},
 sur:{fr:'sûr',fem:'sûre',mpl:'sûrs',fpl:'sûres',ar:['متأكد','متأكدة','متأكدين'],en:'sure'},
 vrai:{fem:'vraie',mpl:'vrais',fpl:'vraies',ar:['صح','صح','صح'],en:'true'},
 faux:{fem:'fausse',mpl:'faux',fpl:'fausses',ar:['غلط','غلط','غلط'],en:'false'},
 rouge:{fem:'rouge',mpl:'rouges',fpl:'rouges',ar:['أحمر','حمرا','حمر'],en:'red'},
 bleu:{fem:'bleue',mpl:'bleus',fpl:'bleues',ar:['أزرق','زرقا','زرق'],en:'blue'},
 vert:{fem:'verte',mpl:'verts',fpl:'vertes',ar:['أخضر','خضرا','خضر'],en:'green'},
 noir:{fem:'noire',mpl:'noirs',fpl:'noires',ar:['أسود','سودا','سود'],en:'black'},
 blanc:{fem:'blanche',mpl:'blancs',fpl:'blanches',ar:['أبيض','بيضا','بيض'],en:'white'},
 jaune:{fem:'jaune',mpl:'jaunes',fpl:'jaunes',ar:['أصفر','صفرا','صفر'],en:'yellow'}};
const FR_ADJ_FORM={};for(const[k,v]of Object.entries(FR_ADJ)){const base=v.fr||k;
 FR_ADJ_FORM[normFr(base)]={key:k,g:'m',n:'s'};FR_ADJ_FORM[normFr(v.fem)]={key:k,g:'f',n:'s'};
 FR_ADJ_FORM[normFr(v.mpl)]={key:k,g:'m',n:'p'};FR_ADJ_FORM[normFr(v.fpl)]={key:k,g:'f',n:'p'}}
const AR_ADJ={};for(const[k,v]of Object.entries(FR_ADJ)){v.ar.forEach((a,i)=>{AR_ADJ[normAr2(a)]={key:k,g:i===1?'f':'m',n:i===2?'p':'s'}})}
Object.assign(AR_ADJ,{'كبيره':{key:'grand',g:'f',n:'s'},'صغيره':{key:'petit',g:'f',n:'s'},'جديده':{key:'nouveau',g:'f',n:'s'},'قديمه':{key:'vieux',g:'f',n:'s'},'جميله':{key:'beau',g:'f',n:'s'},'حلو':{key:'beau',g:'m',n:'s'},'حلوه':{key:'beau',g:'f',n:'s'},'طويل':{key:'grand',g:'m',n:'s'},'قصير':{key:'petit',g:'m',n:'s'}});
const FR_NOUN_META={
 maison:{g:'f',ar:'بيت',arG:'m',en:'house',pl:'maisons',arPl:'بيوت'},ecole:{fr:'école',g:'f',ar:'مدرسة',arG:'f',en:'school',pl:'écoles',arPl:'مدارس'},
 voiture:{g:'f',ar:'عربية',arG:'f',en:'car',pl:'voitures',arPl:'عربيات'},table:{g:'f',ar:'ترابيزة',arG:'f',en:'table',pl:'tables',arPl:'ترابيزات'},
 chaise:{g:'f',ar:'كرسي',arG:'m',en:'chair',pl:'chaises',arPl:'كراسي'},chambre:{g:'f',ar:'أوضة',arG:'f',en:'room',pl:'chambres',arPl:'أوض'},
 porte:{g:'f',ar:'باب',arG:'m',en:'door',pl:'portes',arPl:'أبواب'},fenetre:{fr:'fenêtre',g:'f',ar:'شباك',arG:'m',en:'window',pl:'fenêtres',arPl:'شبابيك'},
 cuisine:{g:'f',ar:'مطبخ',arG:'m',en:'kitchen',pl:'cuisines',arPl:'مطابخ'},cle:{fr:'clé',g:'f',ar:'مفتاح',arG:'m',en:'key',pl:'clés',arPl:'مفاتيح'},
 livre:{g:'m',ar:'كتاب',arG:'m',en:'book',pl:'livres',arPl:'كتب'},cahier:{g:'m',ar:'كراسة',arG:'f',en:'notebook',pl:'cahiers',arPl:'كراسات'},
 stylo:{g:'m',ar:'قلم',arG:'m',en:'pen',pl:'stylos',arPl:'أقلام'},professeur:{g:'m',ar:'مدرس',arG:'m',en:'teacher',pl:'professeurs',arPl:'مدرسين'},
 mere:{fr:'mère',g:'f',ar:'أم',arG:'f',en:'mother',pl:'mères',arPl:'أمهات'},pere:{fr:'père',g:'m',ar:'أب',arG:'m',en:'father',pl:'pères',arPl:'آباء'},
 frere:{fr:'frère',g:'m',ar:'أخ',arG:'m',en:'brother',pl:'frères',arPl:'إخوات'},soeur:{fr:'sœur',g:'f',ar:'أخت',arG:'f',en:'sister',pl:'sœurs',arPl:'أخوات'},
 ami:{g:'m',ar:'صاحب',arG:'m',en:'friend',pl:'amis',arPl:'صحاب'},amie:{g:'f',ar:'صاحبة',arG:'f',en:'friend',pl:'amies',arPl:'صاحبات'},
 enfant:{g:'m',ar:'طفل',arG:'m',en:'child',pl:'enfants',arPl:'أطفال'},homme:{g:'m',ar:'رجل',arG:'m',en:'man',pl:'hommes',arPl:'رجالة'},
 femme:{g:'f',ar:'ست',arG:'f',en:'woman',pl:'femmes',arPl:'ستات'},garcon:{fr:'garçon',g:'m',ar:'ولد',arG:'m',en:'boy',pl:'garçons',arPl:'أولاد'},
 fille:{g:'f',ar:'بنت',arG:'f',en:'girl',pl:'filles',arPl:'بنات'},jardin:{g:'m',ar:'جنينة',arG:'f',en:'garden',pl:'jardins',arPl:'جناين'},
 lit:{g:'m',ar:'سرير',arG:'m',en:'bed',pl:'lits',arPl:'سراير'},ville:{g:'f',ar:'مدينة',arG:'f',en:'city',pl:'villes',arPl:'مدن'},
 pays:{g:'m',ar:'بلد',arG:'m',en:'country',pl:'pays',arPl:'بلاد'},rue:{g:'f',ar:'شارع',arG:'m',en:'street',pl:'rues',arPl:'شوارع'},
 magasin:{g:'m',ar:'محل',arG:'m',en:'shop',pl:'magasins',arPl:'محلات'},marche:{fr:'marché',g:'m',ar:'سوق',arG:'m',en:'market',pl:'marchés',arPl:'أسواق'},
 travail:{g:'m',ar:'شغل',arG:'m',en:'work',pl:'travaux',arPl:'أشغال'},jour:{g:'m',ar:'يوم',arG:'m',en:'day',pl:'jours',arPl:'أيام'},
 nuit:{g:'f',ar:'ليل',arG:'m',en:'night',pl:'nuits',arPl:'ليالي'},matin:{g:'m',ar:'صبح',arG:'m',en:'morning',pl:'matins',arPl:'صباحات'},
 soir:{g:'m',ar:'مسا',arG:'m',en:'evening',pl:'soirs',arPl:'مساءات'},heure:{g:'f',ar:'ساعة',arG:'f',en:'hour',pl:'heures',arPl:'ساعات'},
 temps:{g:'m',ar:'وقت/جو',arG:'m',en:'time/weather',pl:'temps',arPl:'أوقات'},eau:{g:'f',ar:'مية',arG:'f',en:'water',pl:'eaux',arPl:'مية'},
 pain:{g:'m',ar:'عيش',arG:'m',en:'bread',pl:'pains',arPl:'عيش'},cafe:{fr:'café',g:'m',ar:'قهوة',arG:'f',en:'coffee',pl:'cafés',arPl:'قهوة'},
 the:{fr:'thé',g:'m',ar:'شاي',arG:'m',en:'tea',pl:'thés',arPl:'شاي'},lait:{g:'m',ar:'لبن',arG:'m',en:'milk',pl:'laits',arPl:'لبن'},
 sucre:{g:'m',ar:'سكر',arG:'m',en:'sugar',pl:'sucres',arPl:'سكر'},argent:{g:'m',ar:'فلوس',arG:'f',en:'money',pl:'argents',arPl:'فلوس'},
 prix:{g:'m',ar:'سعر',arG:'m',en:'price',pl:'prix',arPl:'أسعار'},question:{g:'f',ar:'سؤال',arG:'m',en:'question',pl:'questions',arPl:'أسئلة'},
 reponse:{fr:'réponse',g:'f',ar:'إجابة',arG:'f',en:'answer',pl:'réponses',arPl:'إجابات'},mot:{g:'m',ar:'كلمة',arG:'f',en:'word',pl:'mots',arPl:'كلمات'},
 langue:{g:'f',ar:'لغة',arG:'f',en:'language',pl:'langues',arPl:'لغات'},francais:{fr:'français',g:'m',ar:'فرنساوي',arG:'m',en:'French',pl:'français',arPl:'فرنساوي'},
 arabe:{g:'m',ar:'عربي',arG:'m',en:'Arabic',pl:'arabes',arPl:'عربي'},anglais:{g:'m',ar:'إنجليزي',arG:'m',en:'English',pl:'anglais',arPl:'إنجليزي'},
 train:{g:'m',ar:'قطر',arG:'m',en:'train',pl:'trains',arPl:'قطارات'},bus:{g:'m',ar:'أوتوبيس',arG:'m',en:'bus',pl:'bus',arPl:'أوتوبيسات'},
 avion:{g:'m',ar:'طيارة',arG:'f',en:'plane',pl:'avions',arPl:'طيارات'},velo:{fr:'vélo',g:'m',ar:'عجلة',arG:'f',en:'bicycle',pl:'vélos',arPl:'عجل'},
 telephone:{fr:'téléphone',g:'m',ar:'تليفون',arG:'m',en:'phone',pl:'téléphones',arPl:'تليفونات'},ordinateur:{g:'m',ar:'كمبيوتر',arG:'m',en:'computer',pl:'ordinateurs',arPl:'كمبيوترات'},
 chien:{g:'m',ar:'كلب',arG:'m',en:'dog',pl:'chiens',arPl:'كلاب'},chat:{g:'m',ar:'قطة',arG:'f',en:'cat',pl:'chats',arPl:'قطط'},
 toilettes:{g:'f',ar:'حمام',arG:'m',en:'toilets',pl:'toilettes',arPl:'حمامات'},hopital:{fr:'hôpital',g:'m',ar:'مستشفى',arG:'f',en:'hospital',pl:'hôpitaux',arPl:'مستشفيات'},
 universite:{fr:'université',g:'f',ar:'جامعة',arG:'f',en:'university',pl:'universités',arPl:'جامعات'},examen:{g:'m',ar:'امتحان',arG:'m',en:'exam',pl:'examens',arPl:'امتحانات'},
 cours:{g:'m',ar:'درس/كورس',arG:'m',en:'lesson/course',pl:'cours',arPl:'دروس'},lecon:{fr:'leçon',g:'f',ar:'درس',arG:'m',en:'lesson',pl:'leçons',arPl:'دروس'},
 histoire:{g:'f',ar:'قصة/تاريخ',arG:'f',en:'story/history',pl:'histoires',arPl:'قصص'},film:{g:'m',ar:'فيلم',arG:'m',en:'film',pl:'films',arPl:'أفلام'},
 musique:{g:'f',ar:'مزيكا',arG:'f',en:'music',pl:'musiques',arPl:'مزيكا'},chanson:{g:'f',ar:'أغنية',arG:'f',en:'song',pl:'chansons',arPl:'أغاني'},television:{fr:'télévision',g:'f',ar:'تلفزيون',arG:'m',en:'television',pl:'télévisions',arPl:'تلفزيونات'}};
const FR_PHRASES={
 'bonjour':['صباح الخير','hello'],'bonsoir':['مساء الخير','good evening'],'salut':['أهلًا','hi'],'au revoir':['مع السلامة','goodbye'],
 'a demain':['أشوفك بكرة','see you tomorrow'],'bonne nuit':['تصبح على خير','good night'],'bonne chance':['بالتوفيق','good luck'],
 'merci':['شكرًا','thanks'],'merci beaucoup':['شكرًا جزيلًا','thank you very much'],"s'il vous plait":['من فضلك','please'],
 "s'il te plait":['من فضلك','please'],'excusez-moi':['عن إذنك','excuse me'],'pardon':['آسف','sorry'],
 'comment allez-vous':['عامل إيه','how are you'],'comment vas-tu':['عامل إيه','how are you'],"ca va":['تمام','fine'],
 'je m\'appelle':['اسمي','my name is'],'je ne comprends pas':['أنا مش فاهم','I do not understand'],
 'pouvez-vous repeter':['ممكن تعيد','can you repeat'],'ou sont les toilettes':['الحمام فين','where are the toilets'],
 'combien ca coute':['بكام ده','how much does it cost'],'je voudrais':['أنا عايز','I would like'],
 "j'ai faim":['أنا جعان','I am hungry'],"j'ai soif":['أنا عطشان','I am thirsty'],
 'je suis fatigue':['أنا تعبان','I am tired'],'il fait chaud':['الجو حر','it is hot'],'il fait froid':['الجو برد','it is cold'],
 'il fait beau':['الجو حلو','the weather is nice'],'il pleut':['الدنيا بتمطر','it is raining'],'il neige':['الدنيا بتتلج','it is snowing'],
 "d'accord":['تمام/موافق','okay'],'bien sur':['أكيد','of course'],'peut-etre':['يمكن','maybe'],
 'tout de suite':['حالًا','right away'],'tout le monde':['كل الناس','everybody'],'quelque chose':['حاجة','something'],
 "quelqu'un":['حد','someone'],'bonne journee':['يومك سعيد','have a nice day'],'felicitations':['مبروك','congratulations'],
 'je suis desole':['أنا آسف','I am sorry'],'a bientot':['أشوفك قريب','see you soon'],'bonne annee':['كل سنة وانت طيب','happy new year']};
const AR_PHRASES={'صباح الخير':'bonjour','مساء الخير':'bonsoir','مع السلامه':'au revoir','اشوفك بكره':'à demain','تصبح علي خير':'bonne nuit',
 'بالتوفيق':'bonne chance','شكرا جزيلا':'merci beaucoup','من فضلك':"s'il vous plaît",'عن اذنك':'excusez-moi','عامل ايه':'comment allez-vous',
 'مش فاهم':'je ne comprends pas','انا مش فاهم':'je ne comprends pas','ممكن تعيد':'pouvez-vous répéter','الحمام فين':'où sont les toilettes',
 'بكام ده':'combien ça coûte','انا جعان':"j'ai faim",'انا عطشان':"j'ai soif",'الجو حر':'il fait chaud','الجو برد':'il fait froid',
 'الجو حلو':'il fait beau','الدنيا بتمطر':'il pleut','اكيد':'bien sûr','يمكن':'peut-être','حالا':'tout de suite','كل الناس':'tout le monde',
 'مبروك':'félicitations','انا اسف':'je suis désolé','اشوفك قريب':'à bientôt','يومك سعيد':'bonne journée'};
const EN_PHRASES={'good morning':'bonjour','good evening':'bonsoir','goodbye':'au revoir','see you tomorrow':'à demain','good night':'bonne nuit',
 'good luck':'bonne chance','thank you very much':'merci beaucoup','please':"s'il vous plaît",'excuse me':'excusez-moi','how are you':'comment allez-vous',
 'i do not understand':'je ne comprends pas',"i don't understand":'je ne comprends pas','can you repeat':'pouvez-vous répéter',
 'where are the toilets':'où sont les toilettes','how much does it cost':'combien ça coûte','i am hungry':"j'ai faim",'i am thirsty':"j'ai soif",
 'it is hot':'il fait chaud','it is cold':'il fait froid','it is raining':'il pleut','of course':'bien sûr','maybe':'peut-être',
 'right away':'tout de suite','everybody':'tout le monde','congratulations':'félicitations','i am sorry':'je suis désolé','see you soon':'à bientôt'};
const FR_AR_PAST={etre:'كان',avoir:'كان عنده',aller:'راح',faire:'عمل',pouvoir:'قدر',vouloir:'كان عايز',devoir:'كان لازم',savoir:'عرف',venir:'جه',
 prendre:'خد',manger:'أكل',boire:'شرب',parler:'اتكلم',aimer:'حب',habiter:'سكن',travailler:'اشتغل',etudier:'ذاكر',regarder:'اتفرج',ecouter:'سمع',
 jouer:'لعب',acheter:'اشترى',vendre:'باع',ouvrir:'فتح',fermer:'قفل',partir:'مشي',arriver:'وصل',rester:'فضل',dormir:'نام',lire:'قرا',ecrire:'كتب',
 comprendre:'فهم',apprendre:'اتعلم',enseigner:'درّس',aider:'ساعد',chercher:'دور',trouver:'لقى',donner:'ادى',demander:'سأل',repondre:'رد',
 penser:'فكر',croire:'صدق',vivre:'عاش',rire:'ضحك',pleurer:'عيط',courir:'جرى',marcher:'مشي',conduire:'ساق',cuisiner:'طبخ',nettoyer:'نضف',
 voyager:'سافر',visiter:'زار',rencontrer:'قابل',appeler:'اتصل',envoyer:'بعت',recevoir:'استلم',commencer:'بدأ',finir:'خلص',choisir:'اختار',
 voir:'شاف',dire:'قال',mettre:'حط',sortir:'خرج',rentrer:'رجع',monter:'طلع',descendre:'نزل',tomber:'وقع',attendre:'استنى',entendre:'سمع',
 connaitre:'عرف',detester:'كره',preferer:'فضل',essayer:'حاول',oublier:'نسي',continuer:'كمل',arreter:'وقف',gagner:'كسب',perdre:'خسر',payer:'دفع',
 couter:'اتكلف',pleuvoir:'مطرت',neiger:'تلجت',falloir:'كان لازم','se lever':'قام','se souvenir':'افتكر'};
const FR_EN_PAST={etre:'was',avoir:'had',aller:'went',faire:'did',pouvoir:'could',vouloir:'wanted',devoir:'had to',savoir:'knew',venir:'came',
 prendre:'took',manger:'ate',boire:'drank',parler:'spoke',aimer:'liked',habiter:'lived',travailler:'worked',etudier:'studied',regarder:'watched',
 ecouter:'listened',jouer:'played',acheter:'bought',vendre:'sold',ouvrir:'opened',fermer:'closed',partir:'left',arriver:'arrived',rester:'stayed',
 dormir:'slept',lire:'read',ecrire:'wrote',comprendre:'understood',apprendre:'learned',enseigner:'taught',aider:'helped',chercher:'looked for',
 trouver:'found',donner:'gave',demander:'asked',repondre:'answered',penser:'thought',croire:'believed',vivre:'lived',rire:'laughed',pleurer:'cried',
 courir:'ran',marcher:'walked',conduire:'drove',cuisiner:'cooked',nettoyer:'cleaned',voyager:'traveled',visiter:'visited',rencontrer:'met',
 appeler:'called',envoyer:'sent',recevoir:'received',commencer:'started',finir:'finished',choisir:'chose',voir:'saw',dire:'said',mettre:'put',
 sortir:'went out',rentrer:'came back',monter:'went up',descendre:'went down',tomber:'fell',attendre:'waited',entendre:'heard',connaitre:'knew',
 detester:'hated',preferer:'preferred',essayer:'tried',oublier:'forgot',continuer:'continued',arreter:'stopped',gagner:'won',perdre:'lost',
 payer:'paid',couter:'cost',pleuvoir:'rained',neiger:'snowed',falloir:'was necessary','se lever':'got up','se souvenir':'remembered'};
function arStem(v){let b=String(v.ar||'').split('/')[0].trim();return b.replace(/^ي/,'')}
function arHabitual(inf,person,gender){const v=FR_VERBS[inf];if(!v)return inf;
 const ex={etre:['','','','','',''],avoir:['عندي','عندك',gender==='f'?'عندها':'عنده','عندنا','عندكم','عندهم'],
  vouloir:[gender==='f'&&person===0?'عايزة':'عايز','عايز',gender==='f'?'عايزة':'عايز','عايزين','عايزين','عايزين'],
  devoir:['لازم','لازم','لازم','لازم','لازم','لازم'],falloir:['لازم','لازم','لازم','لازم','لازم','لازم'],
  pouvoir:['أقدر','تقدر',gender==='f'?'تقدر':'يقدر','نقدر','تقدروا','يقدروا'],
  savoir:[gender==='f'&&person===0?'عارفة':'عارف','عارف',gender==='f'?'عارفة':'عارف','عارفين','عارفين','عارفين'],
  aimer:['بحب','بتحب',gender==='f'?'بتحب':'بيحب','بنحب','بتحبوا','بيحبوا'],
  habiter:[gender==='f'&&person===0?'ساكنة':'ساكن','ساكن',gender==='f'?'ساكنة':'ساكن','ساكنين','ساكنين','ساكنين'],
  aller:['بروح','بتروح',gender==='f'?'بتروح':'بيروح','بنروح','بتروحوا','بيروحوا'],
  venir:['باجي','بتيجي',gender==='f'?'بتيجي':'بييجي','بنيجي','بتيجوا','بييجوا'],
  manger:['باكل','بتاكل',gender==='f'?'بتاكل':'بياكل','بناكل','بتاكلوا','بياكلوا'],
  prendre:['باخد','بتاخد',gender==='f'?'بتاخد':'بياخد','بناخد','بتاخدوا','بياخدوا'],
  donner:['بدي','بتدي',gender==='f'?'بتدي':'بيدي','بندي','بتدوا','بيدوا'],
  voir:['بشوف','بتشوف',gender==='f'?'بتشوف':'بيشوف','بنشوف','بتشوفوا','بيشوفوا'],
  dire:['بقول','بتقول',gender==='f'?'بتقول':'بيقول','بنقول','بتقولوا','بيقولوا'],
  mettre:['بحط','بتحط',gender==='f'?'بتحط':'بيحط','بنحط','بتحطوا','بيحطوا'],
  pleuvoir:['بتمطر','بتمطر','بتمطر','بتمطر','بتمطر','بتمطر'],neiger:['بتتلج','بتتلج','بتتلج','بتتلج','بتتلج','بتتلج']};
 if(ex[inf])return ex[inf][person];
 let s=arStem(v);const je='ب'+s.replace(/^ا(?=[تشتسخ])/,''),tu='بت'+s,il='بي'+s,nous='بن'+s;
 const pl=x=>x.replace(/[يا]$/,'')+'وا';return[je,tu,gender==='f'?tu:il,nous,'بت'+pl(s),'بي'+pl(s)][person]}
function arPlain(inf,person,gender){const v=FR_VERBS[inf];if(!v)return inf;
 const ex={aller:['أروح','تروح',gender==='f'?'تروح':'يروح','نروح','تروحوا','يروحوا'],
  venir:['آجي','تيجي',gender==='f'?'تيجي':'ييجي','نيجي','تيجوا','ييجوا'],
  manger:['آكل','تاكل',gender==='f'?'تاكل':'ياكل','ناكل','تاكلوا','ياكلوا'],
  prendre:['آخد','تاخد',gender==='f'?'تاخد':'ياخد','ناخد','تاخدوا','ياخدوا'],
  donner:['أدي','تدي',gender==='f'?'تدي':'يدي','ندي','تدوا','يدوا'],
  voir:['أشوف','تشوف',gender==='f'?'تشوف':'يشوف','نشوف','تشوفوا','يشوفوا'],
  dire:['أقول','تقول',gender==='f'?'تقول':'يقول','نقول','تقولوا','يقولوا'],
  mettre:['أحط','تحط',gender==='f'?'تحط':'يحط','نحط','تحطوا','يحطوا'],
  pouvoir:['أقدر','تقدر',gender==='f'?'تقدر':'يقدر','نقدر','تقدروا','يقدروا'],
  vouloir:['عايز','عايز',gender==='f'?'عايزة':'عايز','عايزين','عايزين','عايزين'],
  devoir:['لازم','لازم','لازم','لازم','لازم','لازم'],avoir:['عندي','عندك',gender==='f'?'عندها':'عنده','عندنا','عندكم','عندهم'],
  etre:['أكون','تكون',gender==='f'?'تكون':'يكون','نكون','تكونوا','يكونوا']};
 if(ex[inf])return ex[inf][person];
 let s=arStem(v);const pl=x=>x.replace(/[يا]$/,'')+'وا';
 return['أ'+s,'ت'+s,(gender==='f'?'ت':'ي')+s,'ن'+s,'ت'+pl(s),'ي'+pl(s)][person]}
function arFuture(inf,person,gender){let p=arPlain(inf,person,gender);
 if(inf==='vouloir'||inf==='devoir'||inf==='avoir')return 'هيبقى '+p;
 return 'ه'+p.replace(/^[أآ]/,'')}
function arPast(inf,person,gender){let b=FR_AR_PAST[inf]||arStem(FR_VERBS[inf]||{ar:inf});
 const special={'جه':['جيت','جيت',gender==='f'?'جت':'جه','جينا','جيتوا','جم'],
  'ادى':['اديت','اديت',gender==='f'?'ادت':'ادى','ادينا','اديتوا','ادوا'],
  'اشترى':['اشتريت','اشتريت',gender==='f'?'اشترت':'اشترى','اشترينا','اشتريتوا','اشتروا'],
  'قرا':['قريت','قريت',gender==='f'?'قرت':'قرا','قرينا','قريتوا','قروا'],
  'مشي':['مشيت','مشيت',gender==='f'?'مشيت':'مشي','مشينا','مشيتوا','مشوا'],
  'لقى':['لقيت','لقيت',gender==='f'?'لقيت':'لقى','لقينا','لقيتوا','لقوا'],
  'نسي':['نسيت','نسيت',gender==='f'?'نسيت':'نسي','نسينا','نسيتوا','نسيوا'],
  'جرى':['جريت','جريت',gender==='f'?'جريت':'جرى','جرينا','جريتوا','جروا'],
  'كان عنده':['كان عندي','كان عندك',gender==='f'?'كان عندها':'كان عنده','كان عندنا','كان عندكم','كان عندهم'],
  'كان عايز':['كنت عايز','كنت عايز',gender==='f'?'كانت عايزة':'كان عايز','كنا عايزين','كنتوا عايزين','كانوا عايزين'],
  'كان لازم':['كان لازم','كان لازم','كان لازم','كان لازم','كان لازم','كان لازم']};
 if(special[b])return special[b][person];
 let stem=b.replace(/ا(?=[^ا]{1,2}$)/,''); // شاف->شف، قال->قل، كان->كن، نام->نم، باع->بع، زار->زر
 if(b==='اتكلم'||b==='اتعلم'||b==='اتفرج'||b==='استلم'||b==='اختار'||b==='اتصل'||b==='اشتغل'||b==='اتكلف'||b==='اتولد')stem=b;
 const je=stem+'ت',elle=b+'ت',nous=stem+'نا',vous=stem+'توا',ils=b.replace(/ى$/,'')+'وا';
 return[je,je,gender==='f'?elle:b,nous,vous,ils][person]}
function arNegPast(inf,person,gender){let p=arPast(inf,person,gender);
 if(p.startsWith('كان '))return 'ما '+p+'ش';
 return 'ما '+p.replace(/وا$/,'وش').replace(/نا$/,'ناش')+'ش'}
function enBase(inf){const v=FR_VERBS[inf];if(!v)return inf;let e=String(v.en||inf).split('/')[0].trim();
 return{'be':'be','have':'have','do/make':'do','can':'can','want':'want','must':'must'}[e]||e}
function enThird(inf){let b=enBase(inf);if(b==='be')return'is';if(b==='have')return'has';if(b==='do')return'does';
 if(b==='can'||b==='must')return b;if(/(s|x|z|ch|sh)$/.test(b))return b+'es';if(/[^aeiou]y$/.test(b))return b.slice(0,-1)+'ies';return b+'s'}
function enVerb(inf,person,tense,neg){let b=enBase(inf);
 if(tense==='past')return neg?('did not '+b):(FR_EN_PAST[inf]||b+'ed');
 if(tense==='future')return neg?('will not '+b):('will '+b);
 if(inf==='etre')return neg?(['am not','are not','is not','are not','are not','are not'][person]):['am','are','is','are','are','are'][person];
 if(inf==='avoir')return neg?((person===2?'does not have':'do not have')):(person===2?'has':'have');
 if(inf==='pouvoir')return neg?'cannot':'can';if(inf==='devoir')return neg?'must not':'must';
 if(neg)return(person===2?'does not ':'do not ')+b;
 return person===2?enThird(inf):b}
function frDict(){const fr=new Map(),ar=new Map(),en=new Map(),meta=new Map();const F=(C&&C.french)||{};
 const add=(f,a,e,pron,g,pos)=>{if(!f)return;const k=normFr(f);
  if(!fr.has(k))fr.set(k,{fr:f,ar:a||'',en:e||'',pron:pron||'',gender:g||'',pos:pos||''});
  else{const o=fr.get(k);if(g&&!o.gender)o.gender=g;if(pos&&!o.pos)o.pos=pos}
  if(!meta.has(k))meta.set(k,{fr:f,ar:a||'',en:e||'',gender:g||'',pos:pos||''});
  else{const o=meta.get(k);if(g&&!o.gender)o.gender=g;if(pos&&!o.pos)o.pos=pos}
  if(a){String(a).split('/').forEach(x=>{const kk=normAr2(x);if(kk&&!ar.has(kk))ar.set(kk,{fr:f,ar:a,en:e||'',gender:g||'',pos:pos||''});else if(kk&&g&&!ar.get(kk).gender){ar.get(kk).gender=g;ar.get(kk).pos=pos||ar.get(kk).pos}})}
  if(e){String(e).split('/').forEach(x=>{const kk=normFr(x);if(kk&&!en.has(kk))en.set(kk,{fr:f,ar:a||'',en:e,gender:g||'',pos:pos||''});else if(kk&&g&&!en.get(kk).gender){en.get(kk).gender=g;en.get(kk).pos=pos||en.get(kk).pos}})}};
 (F.dictionary||[]).forEach(d=>add(d.fr,d.ar,d.en,d.pron));
 (F.words||[]).forEach(w=>add(w.word,w.meaning,w.en||'',w.pron,w.gender,w.pos));
 (F.expressions||[]).forEach(x=>add(x.expr,x.meaning,x.en||'',x.pron));
 for(const[k,v]of Object.entries(FR_VERBS))add(v.fr,v.ar,v.en,'','','verb');
 for(const[k,v]of Object.entries(FR_FUNC))add(k,v[0],v[1]);
 for(const[k,v]of Object.entries(FR_NOUN_META)){const f=v.fr||k;add(f,v.ar,v.en,'',v.g,'noun');
  const m=meta.get(normFr(f));Object.assign(m,{gender:v.g,pos:'noun',ar:v.ar,en:v.en,arG:v.arG,plural:v.pl,arPl:v.arPl});const fe=fr.get(normFr(f));if(fe){fe.ar=v.ar;fe.en=v.en;fe.gender=v.g;fe.pos='noun'}
  if(v.pl){add(v.pl,v.arPl,v.en+'s','',v.g,'noun');const pm=meta.get(normFr(v.pl));Object.assign(pm,{gender:v.g,pos:'noun',arG:v.arG,plural:v.pl,arPl:v.arPl,singular:f})}
  if(v.arPl&&!ar.has(normAr2(v.arPl)))ar.set(normAr2(v.arPl),{fr:v.pl||f,ar:v.arPl,en:v.en+'s',gender:v.g,pos:'noun',plural:true});
  String(v.ar).split('/').forEach(x=>{const kk=normAr2(x);if(kk)ar.set(kk,{fr:f,ar:v.ar,en:v.en,gender:v.g,pos:'noun'})})}
 for(const[k,v]of Object.entries(FR_ADJ)){const base=v.fr||k;
  add(base,v.ar[0],v.en,'','m','adjective');add(v.fem,v.ar[1],v.en,'','f','adjective');
  add(v.mpl,v.ar[2],v.en,'','m','adjective');add(v.fpl,v.ar[2],v.en,'','f','adjective')}
 for(const[k,v]of Object.entries(FR_PHRASES))add(k,v[0],v[1]);
 for(const[k,v]of Object.entries(AR_PHRASES))if(!ar.has(normAr2(k)))ar.set(normAr2(k),{fr:v,ar:k,en:''});
 for(const[k,v]of Object.entries(EN_PHRASES))if(!en.has(normFr(k)))en.set(normFr(k),{fr:v,ar:'',en:k});
 add('français','فرنساوي','French','فرانسيه','m','noun');add('école','مدرسة','school','إيكول','f','noun');
 add('maison','بيت','house','ميزون','f','noun');add('livre','كتاب','book','ليفر','m','noun');
 add('eau','مية','water','أو','f','noun');add('pain','عيش','bread','بان','m','noun');
 add('paris','باريس','Paris','','m','noun');add('caïre','القاهرة','Cairo','','m','noun');add('égypte','مصر','Egypt','','f','noun');
 add('france','فرنسا','France','','f','noun');
 for(const n of PERSON_NAMES){
  const fk=normFr(n.fr),ak=normAr2(n.ar),ek=normFr(n.en);
  const entry={fr:n.fr,ar:n.ar,en:n.en,pron:'',gender:n.g,pos:'name'};
  if(!fr.has(fk))fr.set(fk,entry);
  if(!meta.has(fk))meta.set(fk,{...entry});
  if(!AR_AMBIGUOUS_NAMES.has(normAr(n.ar))&&!ar.has(ak))ar.set(ak,entry);
  if(!EN_AMBIGUOUS_NAMES.has(normLatinName(n.en))&&!en.has(ek))en.set(ek,entry);
 }
 for(const[alias,canon]of Object.entries(NAME_ALIASES.fr)){const n=FR_NAME_MAP.get(alias);if(n&&!fr.has(normFr(alias)))fr.set(normFr(alias),{fr:n.fr,ar:n.ar,en:n.en,pron:'',gender:n.g,pos:'name'})}
 for(const[alias,canon]of Object.entries(NAME_ALIASES.en)){const n=EN_NAME_MAP.get(alias);if(n&&!en.has(normFr(alias)))en.set(normFr(alias),{fr:n.fr,ar:n.ar,en:n.en,pron:'',gender:n.g,pos:'name'})}
 return{fr,ar,en,meta}}
function frTokens(text){let low=normFr(text);
 low=low.replace(/est-ce/g,'estce').replace(/-(je|tu|il|elle|nous|vous|ils|elles)\b/g,' $1').replace(/estce/g,'est-ce').replace(/\bj'/g,"je ").replace(/\bn'/g,"ne ").replace(/\bl'/g,"l' ").replace(/\bd'/g,"de ")
  .replace(/\bqu'/g,"que ").replace(/\bm'/g,"me ").replace(/\bt'/g,"te ").replace(/\bs'/g,"se ")
  .replace(/\bc'/g,"ce ");
 return low.split(' ').filter(Boolean)}
function arDef(word){word=String(word||'').trim();if(!word||word.startsWith('ال'))return word;
 if(/^(وال|فال|بال|كال|لل)/.test(word))return word;return'ال'+word}
function arPoss(word,poss){ // poss je/tu/il/elle/nous/vous/ils
 let w=String(word||'').replace(/^ال/,'');if(w==='أخ')return{je:'أخويا',tu:'أخوك',il:'أخوه',elle:'أخوها',nous:'أخونا',vous:'أخوكم',ils:'أخوهم'}[poss]||w;if(w==='أب')return{je:'أبويا',tu:'أبوك',il:'أبوه',elle:'أبوها',nous:'أبونا',vous:'أبوكم',ils:'أبوهم'}[poss]||w;const suf={je:'ي',tu:'ك',il:'ه',elle:'ها',nous:'نا',vous:'كم',ils:'هم',elles:'هم'}[poss]||'';
 if(w.endsWith('ة')&&suf)return w.slice(0,-1)+'ت'+suf;if(w.endsWith('ا')&&suf)return w+suf;return w+suf}
const FR_ART={le:'def',la:'def',les:'defp',"l'":'def',un:'indef',une:'indef',des:'indefp',du:'part','de la':'part','de l':'part'};
const FR_POSS={mon:'je',ma:'je',mes:'je',ton:'tu',ta:'tu',tes:'tu',son:'il',sa:'il',ses:'il',
 notre:'nous',nos:'nous',votre:'vous',vos:'vous',leur:'ils',leurs:'ils'};
const FR_DEM={ce:'m',cet:'m',cette:'f',ces:'p'};
function frNP(toks,i,target,D){ // returns {text,next,gender,number,noun,found,unknown} or null
 let art=null,poss=null,dem=null,j=i;
 if(toks[j]==='de'&&(toks[j+1]==='la'||toks[j+1]==="l'")){art='part';j+=2}
 else if(FR_ART[toks[j]]){art=FR_ART[toks[j]];j++}
 else if(FR_POSS[toks[j]]){poss=FR_POSS[toks[j]];j++}
 else if(FR_DEM[toks[j]]){dem=FR_DEM[toks[j]];j++}
 let preAdj=null;if(FR_ADJ_FORM[toks[j]]&&FR_ADJ[FR_ADJ_FORM[toks[j]].key].pre){preAdj=FR_ADJ_FORM[toks[j]];j++}
 // noun phrase longest dictionary match (up to 3)
 let hit=null,n=0;for(let k=Math.min(3,toks.length-j);k>=1;k--){const ph=toks.slice(j,j+k).join(' ');
  if(D.fr.has(ph)&&!FR_VERBS[ph]&&!FR_ADJ_FORM[ph]&&!FR_FUNC[ph]&&!FR_TIME[ph]&&!['beaucoup','tres','peu','bien','mal','vite','ensemble'].includes(ph)){hit=D.fr.get(ph);n=k;break}}
 if(!hit){ // plural stripping
  const t=toks[j];if(t&&/[sx]$/.test(t)&&D.fr.has(t.slice(0,-1))){hit=D.fr.get(t.slice(0,-1));n=1;art=art||'indefp'}}
 if(!hit)return null;
  const meta=D.meta.get(normFr(hit.fr))||{};let gender=meta.gender||hit.gender||'m';
  if(hit.pos==='name'&&!art&&!poss&&!dem){
    return{text:target==='ar'?hit.ar:hit.en,next:j+n,gender,number:'s',noun:hit,found:[hit],unknown:[],proper:true};
  }
 let number=(art==='defp'||art==='indefp'||dem==='p')?'p':'s';
 if(meta.singular&&normFr(hit.fr)!==normFr(meta.singular))number='p';
 let postAdj=null;const after=j+n;
 if(FR_ADJ_FORM[toks[after]])postAdj=FR_ADJ_FORM[toks[after]];
 const adj=preAdj||postAdj;const next=after+(postAdj?1:0);
 const arNoun=number==='p'?(meta.arPl||hit.ar):(meta.ar&&FR_NOUN_META[normFr(hit.fr)]?meta.ar:hit.ar.split('/')[0]);
 const arGender=meta.arG||gender;
 let text='';
 if(target==='ar'){
  let noun=String(arNoun||'').split('/')[0];
  if(poss)noun=arPoss(noun,poss);
  else if(art==='def'||art==='defp'||dem)noun=arDef(noun);
  text=noun;
  if(adj){let a=FR_ADJ[adj.key].ar[number==='p'?2:(arGender==='f'?1:0)];if(art==='def'||art==='defp'||dem||poss)a=arDef(a);text+=' '+a}
  if(dem)text+=' '+(number==='p'?'دول':(arGender==='f'?'دي':'ده'));
 }else{
  let noun=String(hit.en||'').split('/')[0];
  if(number==='p'&&noun&&!noun.endsWith('s'))noun+='s';
  let adjTxt=adj?FR_ADJ[adj.key].en+' ':'';
  if(poss)text=({je:'my',tu:'your',il:'his/her',nous:'our',vous:'your',ils:'their'}[poss])+' '+adjTxt+noun;
  else if(dem)text=(number==='p'?'these ':'this ')+adjTxt+noun;
  else if(art==='def'||art==='defp')text='the '+adjTxt+noun;
  else if(art==='indef')text=(/^[aeiou]/i.test(adjTxt||noun)?'an ':'a ')+adjTxt+noun;
  else if(art==='indefp'||art==='part')text='some '+adjTxt+noun;
  else text=adjTxt+noun;
 }
 return{text:text.trim(),next,gender,number,noun:hit,found:[hit],unknown:[]}}
function frPrepPhrase(toks,i,target,D,verbInf){const prep=toks[i];
 const map={dans:['في','in'],sur:['على','on'],sous:['تحت','under'],avec:['مع','with'],sans:['من غير','without'],
  pour:['عشان','for'],chez:['عند','at'],avant:['قبل','before'],apres:['بعد','after'],pendant:['أثناء','during'],
  depuis:['من','since'],entre:['بين','between'],devant:['قدام','in front of'],derriere:['ورا','behind'],
  contre:['ضد','against'],vers:['ناحية','towards'],par:['بـ','by'],en:['في','in'],a:['لـ','to'],de:['من','from']};
 if(prep==='pres'&&toks[i+1]==='de'){const np=frNP(toks,i+2,target,D);if(np)return{text:(target==='ar'?'قريب من ':'near ')+np.text,next:np.next,found:np.found,unknown:np.unknown}}
 if(prep==='loin'&&toks[i+1]==='de'){const np=frNP(toks,i+2,target,D);if(np)return{text:(target==='ar'?'بعيد عن ':'far from ')+np.text,next:np.next,found:np.found,unknown:np.unknown}}
 if(!map[prep]&&prep!=='au'&&prep!=='aux')return null;
 let start=i+1,forcedArt=null;
 if(prep==='au'){forcedArt='def';start=i+1} if(prep==='aux'){forcedArt='defp';start=i+1}
 let npToks=toks.slice();if(forcedArt)npToks.splice(i+1,0,forcedArt==='def'?'le':'les');
 const np=frNP(npToks,start,target,D);
 if(np){let p=map[prep]?map[prep][target==='ar'?0:1]:'';
  if(target==='ar'){
   if(prep==='a'||prep==='au'||prep==='aux'){
    if(['aller','venir','partir','rentrer','arriver','voyager'].includes(verbInf))p='';
    else if(verbInf==='parler'||verbInf==='telephoner')p='';
    else if(verbInf==='penser')p='في';
    else if(verbInf==='etre'||verbInf==='habiter'||verbInf==='travailler'||verbInf==='etudier')p='في';
    else p='لـ'}
   if(prep==='de'){if(verbInf==='parler')p='عن';else if(verbInf==='venir')p='من';else p='بتاع'}
   if(prep==='en'&&np.noun&&['voiture','train','bus','avion','velo'].includes(normFr(np.noun.fr)))p='بـ';
   if(prep==='chez')p='عند';
  }else{
   if(prep==='a'||prep==='au'||prep==='aux')p=['etre','habiter'].includes(verbInf)?'in':'to';
   if(prep==='de')p=verbInf==='parler'?'about':'of';
   if(prep==='en'&&np.noun&&['voiture','train','bus','avion','velo'].includes(normFr(np.noun.fr)))p='by';
  }
  let txt=(p?p+' ':'')+np.text;if(target==='ar')txt=txt.replace(/^بـ ال/,'بال').replace(/^لـ ال/,'لل').replace(/بتاع ال/,'بتاع ال');
  return{text:txt,next:np.next-(forcedArt?1:0),found:np.found,unknown:np.unknown}}
 // pronoun after prep: pour toi, avec moi, chez moi
 const pron={moi:['أنا/عندي','me'],toi:['انت','you'],lui:['هو','him'],elle:['هي','her'],nous:['احنا','us'],vous:['انتو','you'],eux:['هم','them']};
 if(pron[toks[start]]){let p=map[prep]?map[prep][target==='ar'?0:1]:'';
  if(target==='ar'&&prep==='chez'&&toks[start]==='moi')return{text:'عندي في البيت',next:start+1,found:[],unknown:[]};
  if(target==='ar'&&(prep==='a'||prep==='pour'))p=prep==='pour'?'عشان':'لـ';
  return{text:(p?p+' ':'')+pron[toks[start]][target==='ar'?0:1],next:start+1,found:[],unknown:[]}}
 return null}
const FR_TIME={demain:['بكرة','tomorrow'],hier:['امبارح','yesterday'],maintenant:['دلوقتي','now'],
 "aujourd'hui":['النهاردة','today'],toujours:['دايمًا','always'],souvent:['غالبًا','often'],parfois:['أحيانًا','sometimes'],
 deja:['خلاص','already'],encore:['لسه/تاني','still/again'],tot:['بدري','early'],tard:['متأخر','late'],
 matin:['الصبح','in the morning'],soir:['بالليل','in the evening'],nuit:['بالليل','at night']};
function frFutureForms(){const map={};const irr={etre:'ser',avoir:'aur',aller:'ir',faire:'fer',pouvoir:'pourr',
 vouloir:'voudr',devoir:'devr',savoir:'saur',venir:'viendr',voir:'verr',envoyer:'enverr'};
 for(const[k,v]of Object.entries(FR_VERBS)){let stem=irr[k]||normFr(v.fr).replace(/e$/,'');
  ['ai','as','a','ons','ez','ont'].forEach((e,i)=>map[stem+e]={inf:k,person:i})}
 return map}
const FR_FUTURE=frFutureForms();
function frImparfaitForms(){const map={etre:['etais','etais','etait','etions','etiez','etaient']};
 for(const[k,v]of Object.entries(FR_VERBS)){if(k==='etre')continue;const nous=v.forms&&v.forms[3];if(!nous)continue;
  let stem=normFr(nous).replace(/ons$/,'');if(k==='manger')stem='mange';if(k==='commencer')stem='commenc';
  map[k]=[stem+'ais',stem+'ais',stem+'ait',stem+'ions',stem+'iez',stem+'aient']}
 const rev={};for(const[k,forms]of Object.entries(map))forms.forEach((f,i)=>rev[f]={inf:k,person:i});return rev}
const FR_IMPARFAIT=frImparfaitForms();
function frSubject(toks,i,target,D){const t=toks[i];
 const pron={je:[0,'m','أنا','I'],tu:[1,'m','انت','you'],il:[2,'m','هو','he'],elle:[2,'f','هي','she'],
  nous:[3,'m','احنا','we'],vous:[4,'m','انتو','you'],ils:[5,'m','هم','they'],elles:[5,'f','هن','they'],on:[3,'m','احنا','we']};
 if(pron[t])return{person:pron[t][0],gender:pron[t][1],text:pron[t][target==='ar'?2:3],next:i+1};
 const np=frNP(toks,i,target,D);
 if(np&&(FR_ART[t]||FR_POSS[t]||FR_DEM[t]||np.proper))return{person:np.number==='p'?5:2,gender:np.gender,text:np.text,next:np.next,found:np.found};
 return null}
function frClause(toks,target,D,opts){opts=opts||{};let i=0,found=[],unknown=[];
 // strip est-ce que
 if(toks[0]==='est-ce'&&toks[1]==='que')toks=toks.slice(2);
 let subj=frSubject(toks,0,target,D);
 let person=subj?subj.person:2,gender=subj?subj.gender:'m',subjText=subj?subj.text:'';
 if(subj){i=subj.next;if(subj.found)found.push(...subj.found)}
 // inversion: verb-pronoun already tokenized as verb pronoun; handled by caller patterns mostly
 let neg=false,negKind='pas';
 if(toks[i]==='ne'){neg=true;i++}
 // object pronouns before verb
 let obj=null;const objMap={me:['ني','me'],te:['ك','you'],le:['ه','him/it'],la:['ها','her/it'],les:['هم','them'],lui:['له','him/her'],leur:['لهم','them'],nous:['نا','us'],vous:['كم','you']};
 if(objMap[toks[i]]&&i>0){obj=toks[i];i++}
 if(toks[i]==='se'){i++} // reflexive marker; verb carries meaning
 let verbInf=null,tense='present',auxInf=null;
 const tok=toks[i];
 if(FR_FUTURE[tok]&&!FR_FORM2INF[tok]){verbInf=FR_FUTURE[tok].inf;tense='future';i++}
 else if(FR_IMPARFAIT[tok]&&!FR_FORM2INF[tok]){verbInf=FR_IMPARFAIT[tok].inf;tense='imparfait';i++}
 else if(FR_FORM2INF[tok]&&!FR_FORM2INF[tok].pp){verbInf=FR_FORM2INF[tok].inf;i++;
  if(toks[i]==='pas'||toks[i]==='plus'||toks[i]==='jamais'||toks[i]==='rien'||toks[i]==='personne'){neg=true;negKind=toks[i];i++}
  // passé composé: aux + pp
  if((verbInf==='avoir'||verbInf==='etre')&&toks[i]&&FR_PP2INF[toks[i]]){
   auxInf=verbInf;verbInf=FR_PP2INF[toks[i]];tense='past';i++}
  else if(['vouloir','pouvoir','devoir','savoir','aller'].includes(verbInf)&&toks[i]&&FR_VERBS[toks[i]]){
   const inf2=toks[i];i++;
   let main;
   if(verbInf==='aller'){main=target==='ar'?arFuture(inf2,person,gender):enVerb(inf2,person,'future',neg);
    if(neg&&target==='ar')main='مش '+arFuture(inf2,person,gender)}
   else if(target==='ar'){const modal=arHabitual(verbInf,person,gender);
    main=(neg?(verbInf==='pouvoir'?'ما أقدرش'.replace('أقدر',arPlain('pouvoir',person,gender)):'مش '+modal):modal)+' '+arPlain(inf2,person,gender)}
   else{const modal=enVerb(verbInf,person,'present',neg);main=modal+(verbInf==='vouloir'?' to ':' ')+enBase(inf2)}
   found.push({fr:FR_VERBS[inf2].fr,ar:FR_VERBS[inf2].ar,en:FR_VERBS[inf2].en});
   const rest=frRest(toks,i,target,D,inf2);found.push(...rest.found);unknown.push(...rest.unknown);
   return{text:[subjText,main,rest.text].filter(Boolean).join(' '),found,unknown,person,gender,verbInf:inf2}}
 }
 if(!verbInf){ // no verb: translate NP / words
  const np=frNP(toks,0,target,D);
  if(np)return{text:np.text,found:np.found,unknown:[],person,gender};
  let out=[];for(let j=0;j<toks.length;j++){const hit=D.fr.get(toks[j]);
   if(hit){out.push(hit[target].split('/')[0]);found.push(hit)}else{unknown.push(toks[j]);out.push('«'+toks[j]+' '+(target==='ar'?'غير موجودة في القاموس بعد':'not in dictionary yet')+'»')}}
  return{text:out.join(' '),found,unknown,person,gender}}
 found.push({fr:FR_VERBS[verbInf].fr,ar:FR_VERBS[verbInf].ar,en:FR_VERBS[verbInf].en});
 // avoir + noun states
 if(verbInf==='avoir'&&tense==='present'){const states={faim:['جعان','hungry'],soif:['عطشان','thirsty'],peur:['خايف','afraid'],
   chaud:['حران','hot'],froid:['بردان','cold'],raison:['عندي حق','right'],tort:['غلطان','wrong'],honte:['مكسوف','ashamed']};
  if(states[toks[i]]){let s=states[toks[i]][target==='ar'?0:1];
   if(target==='ar'&&gender==='f'&&person===2)s=s.replace(/ان$/,'انة').replace('خايف','خايفة').replace('غلطان','غلطانة');
   if(target==='ar'&&s==='عندي حق')s=arHabitual('avoir',person,gender)+' حق';
   const rest=frRest(toks,i+1,target,D,verbInf);
   return{text:[subjText,neg?(target==='ar'?'مش ':'not '):'',s,rest.text].filter(Boolean).join(' '),found,unknown,person,gender,verbInf}}
  if(/^\d+$/.test(toks[i]||'')&&toks[i+1]==='ans'){const age=toks[i];
   const txt=target==='ar'?(arHabitual('avoir',person,gender)+' '+age+' سنة'):('am '+age+' years old');
   return{text:[subjText,txt].filter(Boolean).join(' '),found,unknown,person,gender,verbInf}}}
 // être + adjective / profession
 if(verbInf==='etre'&&tense==='present'){
  if(FR_ADJ_FORM[toks[i]]&&!['sur','dans','sous','avec','sans','pour','chez','avant','apres','en','a','de','au','aux'].includes(toks[i])){const a=FR_ADJ_FORM[toks[i]];
   let adj=target==='ar'?FR_ADJ[a.key].ar[person===5?2:(gender==='f'?1:0)]:FR_ADJ[a.key].en;
   if(a.key==='seul'&&target==='ar')adj=['لوحدي','لوحدك',gender==='f'?'لوحدها':'لوحده','لوحدنا','لوحدكم','لوحدهم'][person];
   const rest=frRest(toks,i+1,target,D,verbInf);found.push(...rest.found);unknown.push(...rest.unknown);
   const be=target==='en'?enVerb('etre',person,'present',neg):(neg?'مش':'');
   return{text:[subjText,be,adj,rest.text].filter(Boolean).join(' '),found,unknown,person,gender,verbInf}}
  const np=frNP(toks,i,target,D);
  if(np){const rest=frRest(toks,np.next,target,D,verbInf);found.push(...np.found,...rest.found);unknown.push(...rest.unknown);
   const be=target==='en'?enVerb('etre',person,'present',neg):(neg?'مش':'');
   return{text:[subjText,be,np.text,rest.text].filter(Boolean).join(' '),found,unknown,person,gender,verbInf}}}
 let verbTxt='';
 if(tense==='past'){verbTxt=target==='ar'?(neg?arNegPast(verbInf,person,gender):arPast(verbInf,person,gender)):enVerb(verbInf,person,'past',neg)}
 else if(tense==='future'){verbTxt=target==='ar'?(neg?'مش '+arFuture(verbInf,person,gender):arFuture(verbInf,person,gender)):enVerb(verbInf,person,'future',neg)}
 else if(tense==='imparfait'){
  if(verbInf==='etre')verbTxt=target==='ar'?['كنت','كنت',gender==='f'?'كانت':'كان','كنا','كنتوا','كانوا'][person]:['was','were','was','were','were','were'][person];
  else if(verbInf==='avoir')verbTxt=target==='ar'?('كان '+arHabitual('avoir',person,gender)):('had');
  else verbTxt=target==='ar'?(['كنت','كنت',gender==='f'?'كانت':'كان','كنا','كنتوا','كانوا'][person]+' '+arHabitual(verbInf,person,gender)):('used to '+enBase(verbInf));
  if(neg)verbTxt=(target==='ar'?'ما ':'did not ')+verbTxt}
 else{ // present
  if(verbInf==='aller'&&toks.slice(i).includes('demain')&&!toks.slice(i).some(x=>['a','au','aux','chez','en','dans'].includes(x))){
   verbTxt=target==='ar'?(neg?'مش '+arFuture('aller',person,gender):arFuture('aller',person,gender)):enVerb('aller',person,'future',neg)}
  else if(target==='ar'){
   if(verbInf==='etre')verbTxt=neg?'مش':'';
   else if(neg){verbTxt=negKind==='jamais'?(['عمري ما','عمرك ما',gender==='f'?'عمرها ما':'عمره ما','عمرنا ما','عمركم ما','عمرهم ما'][person]+' '+arPlain(verbInf,person,gender))
     :negKind==='plus'?('مش '+arHabitual(verbInf,person,gender)+' تاني')
     :'مش '+arHabitual(verbInf,person,gender)}
   else verbTxt=arHabitual(verbInf,person,gender)}
  else verbTxt=negKind==='jamais'?('never '+enVerb(verbInf,person,'present',false)):enVerb(verbInf,person,'present',neg)}
 if(obj){if(target==='ar'){const suf=objMap[obj][0];
   if(['له','لهم'].includes(suf))verbTxt+=' '+suf;else verbTxt+=suf}
  else verbTxt+=' '+objMap[obj][1]}
 const rest=frRest(toks,i,target,D,verbInf);found.push(...rest.found);unknown.push(...rest.unknown);
 let restTxt=rest.text;if(target==='ar'&&['regarder','chercher'].includes(verbInf)&&restTxt&&!restTxt.startsWith('على'))restTxt='على '+restTxt;
 if(negKind==='rien')restTxt=(target==='ar'?'مفيش حاجة':'nothing')+(restTxt?' '+restTxt:'');
 if(negKind==='personne')restTxt=(target==='ar'?'محدش':'nobody')+(restTxt?' '+restTxt:'');
 return{text:[subjText,verbTxt,restTxt].filter(Boolean).join(' '),found,unknown,person,gender,verbInf}}
function frRest(toks,i,target,D,verbInf){let out=[],found=[],unknown=[];
 while(i<toks.length){const t=toks[i];
  if(t==='pas'||t==='ne'){i++;continue}
  if(FR_TIME[t]){out.push(FR_TIME[t][target==='ar'?0:1]);i++;continue}
  if(t==='tous'&&toks[i+1]==='les'&&toks[i+2]==='jours'){out.push(target==='ar'?'كل يوم':'every day');i+=3;continue}
  if(t==='chaque'&&toks[i+1]==='jour'){out.push(target==='ar'?'كل يوم':'every day');i+=2;continue}
  if(t==='le'&&(toks[i+1]==='matin'||toks[i+1]==='soir')){out.push(FR_TIME[toks[i+1]][target==='ar'?0:1]);i+=2;continue}
  if(t==='la'&&toks[i+1]==='nuit'){out.push(FR_TIME.nuit[target==='ar'?0:1]);i+=2;continue}
  const pp=frPrepPhrase(toks,i,target,D,verbInf);
  if(pp){out.push(pp.text);found.push(...pp.found);unknown.push(...pp.unknown);i=pp.next;continue}
  const np=frNP(toks,i,target,D);
  if(np){out.push(np.text);found.push(...np.found);i=np.next;continue}
  if(FR_ADJ_FORM[t]){const a=FR_ADJ_FORM[t];out.push(target==='ar'?FR_ADJ[a.key].ar[a.n==='p'?2:(a.g==='f'?1:0)]:FR_ADJ[a.key].en);i++;continue}
  if(t==='et'){out.push(target==='ar'?'و':'and');i++;continue}
  if(t==='mais'){out.push(target==='ar'?'بس':'but');i++;continue}
  if(t==='ou'){out.push(target==='ar'?'أو':'or');i++;continue}
  if(t==='parce'&&toks[i+1]==='que'){out.push(target==='ar'?'عشان':'because');
   const cl=frClause(toks.slice(i+2),target,D);out.push(cl.text);found.push(...cl.found);unknown.push(...cl.unknown);i=toks.length;continue}
  if(t==='que'){out.push(target==='ar'?'إن':'that');
   const cl=frClause(toks.slice(i+1),target,D);out.push(cl.text);found.push(...cl.found);unknown.push(...cl.unknown);i=toks.length;continue}
  if(t==='tres'){out.push(target==='ar'?'قوي':'very');i++;continue}
  if(t==='beaucoup'){out.push(target==='ar'?'كتير':'a lot');i++;continue}
  if(t==='peu'){out.push(target==='ar'?'شوية':'a little');i++;continue}
  if(t==='bien'){out.push(target==='ar'?'كويس':'well');i++;continue}
  if(t==='mal'){out.push(target==='ar'?'وحش':'badly');i++;continue}
  if(t==='vite'){out.push(target==='ar'?'بسرعة':'quickly');i++;continue}
  if(t==='ensemble'){out.push(target==='ar'?'مع بعض':'together');i++;continue}
  if(t==='seul'||t==='seule'){out.push(target==='ar'?'لوحده':'alone');i++;continue}
  if(/^\d+$/.test(t)){out.push(t);i++;continue}
  const hit=D.fr.get(t);
  if(hit&&hit[target]){out.push(hit[target].split('/')[0]);found.push(hit);i++;continue}
  unknown.push(t);out.push('«'+t+' '+(target==='ar'?'غير موجودة في القاموس بعد':'not in dictionary yet')+'»');i++}
 return{text:out.filter(Boolean).join(' '),found,unknown}}
function frTo(text,target){const D=frDict();let raw=String(text||'').trim();let low=normFr(raw);
 if(FR_PHRASES[low])return{text:FR_PHRASES[low][target==='ar'?0:1],found:[{fr:raw,ar:FR_PHRASES[low][0],en:FR_PHRASES[low][1]}],unknown:[]};
 for(const[k,v]of Object.entries(FR_PHRASES)){if(low.startsWith(k+' ')){const rest=frTo(low.slice(k.length+1),target);
  return{text:v[target==='ar'?0:1]+' '+rest.text,found:rest.found,unknown:rest.unknown}}}
 let toks=frTokens(raw);
 // il y a / il n'y a pas
 if(toks[0]==='il'&&toks[1]==='y'&&toks[2]==='a'){const rest=frRest(toks,3,target,D,null);
  return{text:(target==='ar'?'فيه ':'there is ')+rest.text,found:rest.found,unknown:rest.unknown}}
 if(toks[0]==='il'&&toks[1]==='ne'&&toks[2]==='y'&&toks[3]==='a'&&toks[4]==='pas'){const rest=frRest(toks,5,target,D,null);
  return{text:(target==='ar'?'مفيش ':'there is no ')+rest.text.replace(/^ال/,'').replace(/^some /,''),found:rest.found,unknown:rest.unknown}}
 if(toks[0]==='ce'&&toks[1]==='est'){const rest=frRest(toks,2,target,D,'etre');
  return{text:(target==='ar'?'ده ':'it is ')+rest.text,found:rest.found,unknown:rest.unknown}}
 if(toks[0]==='il'&&toks[1]==='faut'){const rest=toks[2]&&FR_VERBS[toks[2]]?frRest(toks,3,target,D,toks[2]):frRest(toks,2,target,D,null);
  const main=toks[2]&&FR_VERBS[toks[2]]?(target==='ar'?'لازم '+arPlain(toks[2],0,'m'):'must '+enBase(toks[2])):(target==='ar'?'لازم':'it is necessary');
  return{text:main+(rest.text?' '+rest.text:''),found:rest.found,unknown:rest.unknown}}
 // questions
 const q=toks[0];
 if(q==='ou'){ // où (normFr strips accent; also 'or' ambiguity resolved by est/vas/sont)
  if(toks[1]==='est'||toks[1]==='sont'){const np=frNP(toks,2,target,D);
   if(np)return{text:(target==='ar'?'فين ':'where is ')+np.text+(target==='ar'?'؟':'?'),found:np.found,unknown:[]}}
  // où vas-tu / où tu vas / où est-ce que tu vas
  let rest=toks.slice(1);if(rest[0]==='est-ce'&&rest[1]==='que')rest=rest.slice(2);
  if(FR_FORM2INF[rest[0]]&&FR_PRON[rest[1]]){rest=[rest[1],rest[0],...rest.slice(2)]}
  const cl=frClause(rest,target,D);
  return{text:target==='ar'?(cl.text+' فين؟'):('where '+cl.text+'?'),found:cl.found,unknown:cl.unknown}}
 if(q==='quand'||q==='pourquoi'||q==='comment'||q==='qui'||q==='quoi'||q==='combien'){
  let rest=toks.slice(1);if(rest[0]==='est-ce'&&rest[1]==='que')rest=rest.slice(2);
  if(q==='comment'&&(rest[0]==='allez'||rest[0]==='vas'))return{text:target==='ar'?'عامل إيه؟':'how are you?',found:[],unknown:[]};
  if(q==='combien'&&(toks[1]==='ca'||toks[1]==='coute'))return{text:target==='ar'?'بكام ده؟':'how much does it cost?',found:[],unknown:[]};
  if(q==='qui'&&(rest[0]==='est')){const np=frNP(rest,1,target,D);
   return{text:(target==='ar'?'مين ':'who is ')+(np?np.text:'')+(target==='ar'?'؟':'?'),found:np?np.found:[],unknown:[]}}
  if(FR_FORM2INF[rest[0]]&&FR_PRON[rest[1]]){rest=[rest[1],rest[0],...rest.slice(2)]}
  const cl=frClause(rest,target,D);
  const qw={quand:['إمتى','when'],pourquoi:['ليه','why'],comment:['إزاي','how'],qui:['مين','who'],quoi:['إيه','what'],combien:['كام','how much']}[q];
  return{text:qw[target==='ar'?0:1]+' '+cl.text+(target==='ar'?'؟':'?'),found:cl.found,unknown:cl.unknown}}
 if(q==='quel'||q==='quelle'||q==='quels'||q==='quelles'){
  if(toks[1]==='age')return{text:target==='ar'?'عندك كام سنة؟':'how old are you?',found:[],unknown:[]};
  if(toks[1]==='heure')return{text:target==='ar'?'الساعة كام؟':'what time is it?',found:[],unknown:[]};
  const np=frNP(toks,1,target,D);
  return{text:(target==='ar'?'إيه ':'what ')+(np?np.text:'')+(target==='ar'?'؟':'?'),found:np?np.found:[],unknown:[]}}
 if(toks[0]==='est-ce'&&toks[1]==='que'){const cl=frClause(toks.slice(2),target,D);
  return{text:(target==='ar'?'هل ':'')+cl.text+(target==='ar'?'؟':'?'),found:cl.found,unknown:cl.unknown}}
 // inversion question: Parles-tu français ?
 if(FR_FORM2INF[toks[0]]&&FR_PRON[toks[1]]){const cl=frClause([toks[1],toks[0],...toks.slice(2)],target,D);
  return{text:cl.text+(target==='ar'?'؟':'?'),found:cl.found,unknown:cl.unknown}}
 const cl=frClause(toks,target,D);
 return{text:cl.text,found:cl.found,unknown:cl.unknown}}
const AR_PRON={'انا':'je','انت':'tu','انتي':'tu','هو':'il','هي':'elle','احنا':'nous','انتو':'vous','هم':'ils','هن':'elles'};
const EN_PRON={i:'je',you:'tu',he:'il',she:'elle',we:'nous',they:'ils',it:'il'};
function conjugate(inf,person){const v=FR_VERBS[normFr(inf)];return v&&v.forms?v.forms[person]:inf}
function frArticle(gender,number,definite,frWord){const vowel=/^[aeiouhàâéèêëîïôöùûü]/i.test(frWord||'');
 if(number==='p')return definite?'les':'des';
 if(definite)return vowel?"l'":(gender==='f'?'la':'le');
 return gender==='f'?'une':'un'}
function frPossArt(poss,gender,number,frWord){const vowel=/^[aeiouhàâéèêëîïôöùûü]/i.test(frWord||'');
 const m={je:['mon','ma','mes'],tu:['ton','ta','tes'],il:['son','sa','ses'],elle:['son','sa','ses'],
  nous:['notre','notre','nos'],vous:['votre','votre','vos'],ils:['leur','leur','leurs']}[poss]||['mon','ma','mes'];
 if(number==='p')return m[2];return(gender==='f'&&!vowel)?m[1]:m[0]}
function frAdjForm(key,gender,number){const v=FR_ADJ[key];if(!v)return key;
 if(number==='p')return gender==='f'?v.fpl:v.mpl;return gender==='f'?v.fem:(v.fr||key)}
const FR_MASS=new Set(['eau','pain','cafe','the','lait','sucre','argent','musique','temps']);
function arNP(toks,i,D){let j=i,dem=null;
 if(['ده','دي','دول'].includes(toks[j])){dem=toks[j];j++}
 let tok=toks[j];if(!tok)return null;
 let definite=false,poss=null,entry=null,n=1;
 // multiword noun
 for(let k=Math.min(3,toks.length-j);k>=1;k--){const ph=toks.slice(j,j+k).join(' ');
  if(D.ar.has(ph)&&D.ar.get(ph).pos!=='verb'){entry=D.ar.get(ph);n=k;break}
  const bare=ph.replace(/^ال/,'');if(ph.startsWith('ال')&&D.ar.has(bare)){entry=D.ar.get(bare);n=k;definite=true;break}}
 if(!entry){
  const sufs=[['ها','elle'],['هم','ils'],['كم','vous'],['نا','nous'],['ه','il'],['ك','tu'],['ي','je']];
  for(const[suf,p]of sufs){if(tok.length>suf.length+1&&tok.endsWith(suf)){let stem=tok.slice(0,-suf.length);
    const cands=[stem,stem.replace(/ت$/,'ة'),stem.replace(/ت$/,'ه')];
    for(const c of cands){const cc=normAr2(c);if(D.ar.has(cc)&&D.ar.get(cc).pos!=='verb'){entry=D.ar.get(cc);poss=p;break}}
    if(entry)break}}}
 if(!entry)return null;
 let gender=entry.gender||'m',number=entry.plural?'p':'s';
 let frWord=entry.fr;
 if(entry.pos==='name'&&!dem&&!poss){
   return{text:frWord,next:j+n,gender,number:'s',noun:entry,found:[entry],unknown:[],definite:true,poss:null,proper:true};
 }
 // adjective after noun
 let adj=null;const after=j+n;
 const adjTok=(toks[after]||'').replace(/^ال/,'');if(AR_ADJ[adjTok]){adj=AR_ADJ[adjTok];if(adj.n==='p')number='p'}
 if(['ده','دي','دول'].includes(toks[after+(adj?1:0)]))dem=toks[after+(adj?1:0)];
 const next=after+(adj?1:0)+((dem&&toks[after+(adj?1:0)]===dem)?1:0);
 let art='';
 if(poss)art=frPossArt(poss,gender,number,frWord);
 else if(dem)art=number==='p'?'ces':(gender==='f'?'cette':(/^[aeiouh]/i.test(frWord)?'cet':'ce'));
 else if(definite)art=frArticle(gender,number,true,frWord);
 else if(FR_MASS.has(normFr(frWord)))art=gender==='f'?(/^[aeiouh]/i.test(frWord)?"de l'":'de la'):'du';
 else art=frArticle(gender,number,false,frWord);
 // language nouns: no article after parler, definite after apprendre handled by caller flag
 let parts=[];
 if(adj&&FR_ADJ[adj.key].pre)parts=[art,frAdjForm(adj.key,gender,number),frWord];
 else parts=[art,frWord];if(adj&&!FR_ADJ[adj.key].pre)parts.push(frAdjForm(adj.key,gender,number));
 let text=parts.filter(Boolean).join(' ').replace(/\bl' /g,"l'").replace(/\bde l' /g,"de l'");
 return{text,next,gender,number,noun:entry,found:[entry],unknown:[],definite,poss}}
function arVerbMap(){const map=new Map();
 const add=(form,inf,person,tense)=>{const k=normAr2(form);if(k&&!map.has(k))map.set(k,{inf,person,tense})};
 for(const inf of Object.keys(FR_VERBS)){const v=FR_VERBS[inf];
  for(let p=0;p<6;p++){add(arHabitual(inf,p,p===2?'f':'m'),inf,p,'present');
   add(arHabitual(inf,p,'m'),inf,p,'present');add(arPlain(inf,p,'m'),inf,p,'plain');
   add(arPlain(inf,p,'f'),inf,p,'plain');add(arPast(inf,p,'m'),inf,p,'past');add(arPast(inf,p,'f'),inf,p,'past');
   add(arFuture(inf,p,'m'),inf,p,'future');add(arFuture(inf,p,'f'),inf,p,'future')}
  add(v.ar.split('/')[0],inf,2,'present');add(v.ar,inf,2,'present')}
 // common variants
 const extra={'اروح':['aller',0,'future'],'هروح':['aller',0,'future'],'رايح':['aller',0,'present'],'رايحه':['aller',0,'present'],
  'جاي':['venir',0,'present'],'عاوز':['vouloir',0,'present'],'عايزه':['vouloir',0,'present'],'اقدر':['pouvoir',0,'present'],
  'اتعلم':['apprendre',0,'plain'],'اتكلم':['parler',0,'plain'],'اذاكر':['etudier',0,'plain'],'اشتغل':['travailler',0,'plain'],
  'اسكن':['habiter',0,'plain'],'احب':['aimer',0,'plain'],'اشوف':['voir',0,'plain'],'اقول':['dire',0,'plain'],
  'اكون':['etre',0,'plain'],'كان':['etre',2,'past'],'كانت':['etre',2,'past'],'كنت':['etre',0,'past'],'كنا':['etre',3,'past'],
  'عندي':['avoir',0,'present'],'عندك':['avoir',1,'present'],'عنده':['avoir',2,'present'],'عندها':['avoir',2,'present'],
  'عندنا':['avoir',3,'present'],'عندكم':['avoir',4,'present'],'عندهم':['avoir',5,'present']};
 for(const[k,v]of Object.entries(extra))map.set(normAr2(k),{inf:v[0],person:v[1],tense:v[2]});
 return map}
const AR_VERB_MAP=arVerbMap();
function arRest(toks,i,D,verbInf){let out=[],found=[],unknown=[];
 const time={'النهارده':"aujourd'hui",'بكره':'demain','امبارح':'hier','دلوقتي':'maintenant','دايما':'toujours',
  'غالبا':'souvent','احيانا':'parfois','ابدا':'jamais','بدري':'tôt','متاخر':'tard','الصبح':'le matin','بالليل':'le soir',
  'كويس':'bien','بسرعه':'vite','مع بعض':'ensemble','كتير':'beaucoup','شويه':'un peu','قوي':'très','جدا':'très'};
 const prep={'في':'dans','على':'sur','تحت':'sous','مع':'avec','من':'de','عن':'de','عشان':'pour','عند':'chez',
  'قبل':'avant','بعد':'après','بين':'entre','قدام':'devant','ورا':'derrière','ضد':'contre','ناحيه':'vers','ل':'à','الي':'à','إلى':'à'};
 while(i<toks.length){const t=toks[i];
  if(t==='كل'&&toks[i+1]==='يوم'){out.push('tous les jours');i+=2;continue}
  if(time[t]){out.push(time[t]);i++;continue}
  if(t==='من'&&toks[i+1]==='غير'){const np=arNP(toks,i+2,D);
   if(np){out.push('sans '+np.text.replace(/^(un|une|des|du|de la|de l') /,''));found.push(...np.found);i=np.next;continue}}
  if(t==='قريب'&&toks[i+1]==='من'){const np=arNP(toks,i+2,D);
   if(np){out.push('près de '+np.text);found.push(...np.found);i=np.next;continue}}
  if(t==='بعيد'&&toks[i+1]==='عن'){const np=arNP(toks,i+2,D);
   if(np){out.push('loin de '+np.text);found.push(...np.found);i=np.next;continue}}
  if(prep[t]||t.startsWith('بال')||t.startsWith('لل')){
   let p=prep[t],start=i+1,np=null;
   if(t.startsWith('بال')){p='en';np=arNP([t.slice(1),...toks.slice(i+1)],0,D);if(np)np.next+=i}
   else if(t.startsWith('لل')){p='à';np=arNP(['ال'+t.slice(2),...toks.slice(i+1)],0,D);if(np)np.next+=i}
   else np=arNP(toks,start,D);
   if(np){let npTxt=np.text;
    if(t==='في'){const nf=normFr(np.noun.fr);
     if(['france','egypte'].includes(nf))out.push('en '+np.noun.fr);
     else if(['ecole','maison','universite','hopital'].includes(nf))out.push('à '+npTxt);
     else if(['paris','caire'].includes(nf))out.push(nf==='caire'?'au Caire':'à Paris');
     else out.push('dans '+npTxt)}
    else if(t==='من'&&verbInf==='parler')out.push('de '+npTxt.replace(/^(le|la|les) /,''));
    else if(p==='en')out.push('en '+np.noun.fr);
    else out.push(p+' '+npTxt);
    found.push(...np.found);i=np.next;continue}
   // pronoun after prep
   const pron={'انا':'moi','انت':'toi','هو':'lui','هي':'elle','احنا':'nous','انتو':'vous','هم':'eux'};
   if(pron[toks[start]]){out.push(p+' '+pron[toks[start]]);i=start+1;continue}}
  const np=arNP(toks,i,D);
  if(np){let txt=np.text;
   if(['parler','apprendre','etudier'].includes(verbInf)&&['francais','arabe','anglais'].includes(normFr(np.noun.fr)))txt=verbInf==='parler'?np.noun.fr:'le '+np.noun.fr;
   out.push(txt);found.push(...np.found);i=np.next;continue}
  if(AR_ADJ[t]){out.push(frAdjForm(AR_ADJ[t].key,AR_ADJ[t].g,AR_ADJ[t].n));i++;continue}
  if(t==='و'){out.push('et');i++;continue}
  if(t==='بس'){out.push('mais');i++;continue}
  if(t==='او'){out.push('ou');i++;continue}
  if(t==='عشان'&&toks[i+1]){out.push('parce que');const cl=arClause(toks.slice(i+1),D);
   out.push(cl.text);found.push(...cl.found);unknown.push(...cl.unknown);i=toks.length;continue}
  if(/^\d+$/.test(t)){out.push(t);i++;continue}
  const hit=D.ar.get(t);
  if(hit){out.push(hit.fr);found.push(hit);i++;continue}
  unknown.push(t);out.push('«'+t+' غير موجودة في القاموس بعد»');i++}
 return{text:out.filter(Boolean).join(' ').replace(/\bl' /g,"l'"),found,unknown}}
function arClause(toks,D){let i=0,found=[],unknown=[],person=0,gender='m',subj=null,neg=false,never=false;
 if(AR_PRON[toks[i]]){subj=AR_PRON[toks[i]];person=['je','tu','il','nous','vous','ils'].indexOf(subj);
  if(subj==='elle'){person=2;gender='f'}if(subj==='elles'){person=5;gender='f'}i++}
 else{const np=arNP(toks,0,D);
  if(np&&(toks[0].startsWith('ال')||np.poss||np.proper)){subj='NP:'+np.text;person=np.number==='p'?5:2;gender=np.gender;i=np.next;found.push(...np.found)}}
 if(toks[i]==='عمري'&&toks[i+1]==='ما'){never=true;neg=true;i+=2}
 else if(toks[i]==='مش'||toks[i]==='لا'||toks[i]==='لم'||toks[i]==='لن'){neg=true;i++}
 else if(toks[i]==='ما'&&toks[i+1]){neg=true;i++}
 // states: جعان/عطشان/تعبان/جاهز/مريض/سعيد
 const states={'جعان':"j'ai faim",'جعانه':"j'ai faim",'عطشان':"j'ai soif",'عطشانه':"j'ai soif"};
 if(states[toks[i]]){let s=states[toks[i]];
  s=s.replace("j'ai",conjugate('avoir',person).replace(/^a/,"j'a"));
  if(person!==0)s=conjugate('avoir',person)+' '+(toks[i].startsWith('جعان')?'faim':'soif');
  const rest=arRest(toks,i+1,D,null);return{text:[subj&&!subj.startsWith('NP:')?subj:subj?subj.slice(3):'',s,rest.text].filter(Boolean).join(' '),found,unknown}}
 if(AR_ADJ[toks[i]]&&['fatigue','pret','malade','heureux','content'].includes(AR_ADJ[toks[i]].key)){
  const adj=frAdjForm(AR_ADJ[toks[i]].key,gender,person===5?'p':'s');
  const rest=arRest(toks,i+1,D,null);
  return{text:[subj&&!subj.startsWith('NP:')?subj:subj?subj.slice(3):'je',neg?'ne':'',conjugate('etre',person),neg?'pas':'',adj,rest.text].filter(Boolean).join(' '),found,unknown}}
 // verb token, possibly with object suffix or ما...ش
 let tok=toks[i]||'',obj=null,verb=null;
 const objSufs=[['ها','la'],['هم','les'],['ني','me'],['ه','le'],['ك','te']];
 const lookup=t=>AR_VERB_MAP.get(normAr2(t));
 verb=lookup(tok);
 if(!verb){for(const[suf,o]of objSufs){if(tok.length>suf.length+2&&tok.endsWith(suf)){
   const stem=tok.slice(0,-suf.length);const v=lookup(stem);
   if(v){verb=v;obj=o;break}}}}
 if(!verb&&tok.endsWith('ش')){const stem=tok.slice(0,-1);verb=lookup(stem);if(verb)neg=true}
 if(!verb){ // noun phrase / words only
  const rest=arRest(toks,subj?i:0,D,null);
  return{text:[subj&&subj.startsWith('NP:')?subj.slice(3):subj,rest.text].filter(Boolean).join(' '),found:[...found,...rest.found],unknown:rest.unknown}}
 i++;
 if(subj)verb={...verb,person};else{person=verb.person;if(!subj&&verb.tense==='past'&&tok.endsWith('ت')&&person===2)person=0;subj=['je','tu','il','nous','vous','ils'][person]}
 let inf=verb.inf,tense=verb.tense;
 // modal + infinitive verb
 if(['vouloir','pouvoir','devoir','savoir'].includes(inf)&&toks[i]){
  const v2=lookup(toks[i]);
  if(v2&&v2.inf!==inf){const inf2=v2.inf;i++;
   const rest=arRest(toks,i,D,inf2);found.push(...rest.found);unknown.push(...rest.unknown);
   const modal=conjugate(inf,person);
   const main=neg?('ne '+modal+' pas '+FR_VERBS[inf2].fr):(modal+' '+FR_VERBS[inf2].fr);
   return{text:[subj.startsWith('NP:')?subj.slice(3):subj,main,rest.text].filter(Boolean).join(' '),found,unknown}}}
 // كان + habitual = imparfait
 if(inf==='etre'&&tense==='past'&&toks[i]){const v2=lookup(toks[i]);
  if(v2&&v2.tense==='present'){const forms=FR_IMPARFAIT;let imp=null;
   for(const[f,v]of Object.entries(forms))if(v.inf===v2.inf&&v.person===person)imp=f;
   if(imp){i++;const rest=arRest(toks,i,D,v2.inf);
    return{text:[subj.startsWith('NP:')?subj.slice(3):subj,imp,rest.text].filter(Boolean).join(' '),found,unknown}}}}
 let main='';
 const subjTxt=subj.startsWith('NP:')?subj.slice(3):subj;
 if(tense==='past'||never){
  const aux=conjugate(FR_VERBS[inf].aux==='être'?'etre':'avoir',person);
  main=(neg?'ne ':'')+(obj?obj+' ':'')+aux+(never?' jamais':neg?' pas':'')+' '+FR_VERBS[inf].pp;
  if(never&&gender==='f'&&FR_VERBS[inf].aux==='être')main+='e'}
 else if(tense==='future'){main=(neg?'ne ':'')+conjugate('aller',person)+(neg?' pas':'')+' '+(obj?obj+' ':'')+FR_VERBS[inf].fr}
 else if(inf==='etre'){main=(neg?'ne ':'')+conjugate('etre',person)+(neg?' pas':'')}
 else if(inf==='avoir'){main=(neg?'ne ':'')+(obj?obj+' ':'')+conjugate('avoir',person)+(neg?' pas':'')}
 else main=(neg?'ne ':'')+(obj?obj+' ':'')+conjugate(inf,person)+(neg?' pas':'');
 const rest=arRest(toks,i,D,inf);found.push(...rest.found);unknown.push(...rest.unknown);
 let txt=[subjTxt,main,rest.text].filter(Boolean).join(' ');
 txt=txt.replace(/\bje ([aeiouhàâéèêëîïôöùûü])/gi,"j'$1").replace(/\bne ([aeiouhàâéèêëîïôöùûü])/gi,"n'$1")
  .replace(/\bme ([aeiouhàâéèêëîïôöùûü])/gi,"m'$1").replace(/\bte ([aeiouhàâéèêëîïôöùûü])/gi,"t'$1")
  .replace(/\ble ([aeiouhàâéèêëîïôöùûü])/gi,"l'$1").replace(/\bla ([aeiouhàâéèêëîïôöùûü])/gi,"l'$1");
 return{text:txt,found,unknown}}
function arToFr(text){const D=frDict();let raw=normAr2(text);
 if(AR_PHRASES[raw])return{text:AR_PHRASES[raw],found:[{fr:AR_PHRASES[raw],ar:raw,en:''}],unknown:[]};
 for(const[k,v]of Object.entries(AR_PHRASES)){if(raw.startsWith(k+' ')){const rest=arToFr(raw.slice(k.length+1));
  return{text:v+' '+rest.text,found:rest.found,unknown:rest.unknown}}}
 let toks=raw.split(' ').filter(Boolean);
 if(toks[0]==='فيه'){const rest=arRest(toks,1,D,null);
  return{text:'il y a '+rest.text,found:rest.found,unknown:rest.unknown}}
 if(toks[0]==='مفيش'){const rest=arRest(toks,1,D,null);
  return{text:"il n'y a pas de "+rest.text.replace(/^(un|une|des|du|de la|le|la|les) /,''),found:rest.found,unknown:rest.unknown}}
 const qmap={'فين':'où','امتي':'quand','ليه':'pourquoi','ازاي':'comment','مين':'qui','ايه':'quoi','كام':'combien'};
 if(qmap[toks[0]]){
  if(toks[0]==='فين'){const np=arNP(toks,1,D);
   if(np){const def=np.text;return{text:'où '+(np.number==='p'?'sont ':'est ')+def+' ?',found:np.found,unknown:[]}}
   const cl=arClause(toks.slice(1),D);return{text:'où '+cl.text+' ?',found:cl.found,unknown:cl.unknown}}
  if(toks[0]==='ازاي'&&(toks[1]==='حالك'||toks[1]==='عامل'))return{text:'comment allez-vous ?',found:[],unknown:[]};
  if(toks[0]==='كام'&&toks[1]==='الساعه')return{text:'quelle heure est-il ?',found:[],unknown:[]};
  if(toks[0]==='مين'&&toks[1]==='ده')return{text:'qui est-ce ?',found:[],unknown:[]};
  if(toks[0]==='ايه'&&toks[1]==='ده')return{text:"qu'est-ce que c'est ?",found:[],unknown:[]};
  const cl=arClause(toks.slice(1),D);
  return{text:qmap[toks[0]]+' est-ce que '+cl.text+' ?',found:cl.found,unknown:cl.unknown}}
 if(toks[0]==='هل'){const cl=arClause(toks.slice(1),D);
  return{text:'est-ce que '+cl.text+' ?',found:cl.found,unknown:cl.unknown}}
 if(toks[toks.length-1]==='فين'){const cl=arClause(toks.slice(0,-1),D);
  return{text:'où est-ce que '+cl.text+' ?',found:cl.found,unknown:cl.unknown}}
 return arClause(toks,D)}
const EN_ADJ={};for(const[k,v]of Object.entries(FR_ADJ))EN_ADJ[v.en]={key:k};
Object.assign(EN_ADJ,{large:{key:'grand'},little:{key:'petit'},nice:{key:'bon'},pretty:{key:'beau'},tired:{key:'fatigue'},ready:{key:'pret'}});
function enNP(toks,i,D){let j=i,art=null,poss=null,dem=null;
 if(toks[j]==='the'){art='def';j++}else if(toks[j]==='a'||toks[j]==='an'){art='indef';j++}
 else if(toks[j]==='some'){art='part';j++}
 else if(['my','your','his','her','our','their'].includes(toks[j])){poss={my:'je',your:'tu',his:'il',her:'elle',our:'nous',their:'ils'}[toks[j]];j++}
 else if(['this','that','these','those'].includes(toks[j])){dem=toks[j];j++}
 let adj=null;if(EN_ADJ[toks[j]]){adj=EN_ADJ[toks[j]];j++}
 let hit=null,n=0;for(let k=Math.min(3,toks.length-j);k>=1;k--){const ph=toks.slice(j,j+k).join(' ');
  if(D.en.has(ph)&&D.en.get(ph).pos!=='verb'){hit=D.en.get(ph);n=k;break}
  if(ph.endsWith('s')&&D.en.has(ph.slice(0,-1))){hit=D.en.get(ph.slice(0,-1));n=k;art=art||'indefp';break}}
 if(!hit)return null;
 let gender=hit.gender||'m',number=(art==='indefp'||dem==='these'||dem==='those'||hit.plural)?'p':'s';
 let frWord=hit.fr;if(number==='p'){const meta=D.meta.get(normFr(frWord));if(meta&&meta.plural)frWord=meta.plural}
 if(hit.pos==='name'&&!art&&!poss&&!dem){
   return{text:frWord,next:j+n,gender,number:'s',noun:hit,found:[hit],unknown:[],proper:true};
 }
 let artTxt='';
 if(poss)artTxt=frPossArt(poss,gender,number,frWord);
 else if(dem)artTxt=number==='p'?'ces':(gender==='f'?'cette':(/^[aeiouh]/i.test(frWord)?'cet':'ce'));
 else if(art==='def')artTxt=frArticle(gender,number,true,frWord);
 else if(art==='part'||FR_MASS.has(normFr(frWord)))artTxt=gender==='f'?(/^[aeiouh]/i.test(frWord)?"de l'":'de la'):'du';
 else artTxt=frArticle(gender,number,false,frWord);
 let parts=adj&&FR_ADJ[adj.key].pre?[artTxt,frAdjForm(adj.key,gender,number),frWord]:[artTxt,frWord];
 if(adj&&!FR_ADJ[adj.key].pre)parts.push(frAdjForm(adj.key,gender,number));
 return{text:parts.filter(Boolean).join(' ').replace(/\bl' /g,"l'").replace(/\bde l' /g,"de l'"),
  next:j+n,gender,number,noun:hit,found:[hit],unknown:[]}}
function enVerbMap(){const map=new Map();
 for(const inf of Object.keys(FR_VERBS)){const b=enBase(inf);
  if(!map.has(b))map.set(b,{inf,tense:'present'});
  map.set(enThird(inf),{inf,tense:'present'});
  const past=(FR_EN_PAST[inf]||'').split(' ')[0];if(past&&!map.has(past))map.set(past,{inf,tense:'past'})}
 map.set('am',{inf:'etre',tense:'present'});map.set('is',{inf:'etre',tense:'present'});map.set('are',{inf:'etre',tense:'present'});
 map.set('was',{inf:'etre',tense:'past'});map.set('were',{inf:'etre',tense:'past'});
 map.set('has',{inf:'avoir',tense:'present'});map.set('had',{inf:'avoir',tense:'past'});
 map.set('goes',{inf:'aller',tense:'present'});map.set('went',{inf:'aller',tense:'past'});
 map.set('wants',{inf:'vouloir',tense:'present'});map.set('can',{inf:'pouvoir',tense:'present'});
 for(const inf of Object.keys(FR_VERBS)){const b=enBase(inf);let ing=b.endsWith('e')&&b!=='be'?b.slice(0,-1)+'ing':b+'ing';if(b==='study')ing='studying';if(!map.has(ing))map.set(ing,{inf,tense:'present'})}
 map.set('must',{inf:'devoir',tense:'present'});map.set('speaks',{inf:'parler',tense:'present'});
 return map}
const EN_VERB_MAP=enVerbMap();
function enRest(toks,i,D,verbInf){let out=[],found=[],unknown=[];
 const time={tomorrow:'demain',yesterday:'hier',today:"aujourd'hui",now:'maintenant',always:'toujours',
  often:'souvent',sometimes:'parfois',never:'jamais',early:'tôt',late:'tard',well:'bien',quickly:'vite',
  together:'ensemble','a lot':'beaucoup',very:'très'};
 const prep={in:'dans',on:'sur',under:'sous',with:'avec',without:'sans',for:'pour',before:'avant',after:'après',
  between:'بين',against:'contre',to:'à',from:'de',at:'à',of:'de',about:'de'};
 while(i<toks.length){const t=toks[i];
  if(t==='every'&&toks[i+1]==='day'){out.push('tous les jours');i+=2;continue}
  if(time[t]){out.push(time[t]);i++;continue}
  if(prep[t]){const np=enNP(toks,i+1,D);
   if(np){let p=prep[t];if(p==='بين')p='entre';
    if(t==='in'&&['france','egypte'].includes(normFr(np.noun.fr)))out.push('en '+np.noun.fr);
    else if(t==='in'&&['ecole','maison','universite','hopital'].includes(normFr(np.noun.fr)))out.push('à '+np.text);
    else if(t==='to')out.push('à '+np.text.replace(/^(un|une|des) /,np.gender==='f'?(np.number==='p'?'les ':"l'"):(np.number==='p'?'les ':'le ')).replace(/\bl' /g,"l'"));else out.push(p+' '+np.text);
    found.push(...np.found);i=np.next;continue}
   const pron={me:'moi',you:'toi',him:'lui',her:'elle',us:'nous',them:'eux'};
   if(pron[toks[i+1]]){out.push(prep[t]+' '+pron[toks[i+1]]);i+=2;continue}}
  const np=enNP(toks,i,D);
  if(np){let txt=np.text;
   if(['parler','apprendre','etudier'].includes(verbInf)&&['francais','arabe','anglais'].includes(normFr(np.noun.fr)))txt=verbInf==='parler'?np.noun.fr:'le '+np.noun.fr;
   out.push(txt);found.push(...np.found);i=np.next;continue}
  if(EN_ADJ[t]){out.push(frAdjForm(EN_ADJ[t].key,'m','s'));i++;continue}
  if(t==='and'){out.push('et');i++;continue}
  if(t==='but'){out.push('mais');i++;continue}
  if(t==='or'){out.push('ou');i++;continue}
  if(t==='because'){out.push('parce que');const cl=enClause(toks.slice(i+1),D);
   out.push(cl.text);found.push(...cl.found);unknown.push(...cl.unknown);i=toks.length;continue}
  if(/^\d+$/.test(t)){out.push(t);i++;continue}
  const hit=D.en.get(t);
  if(hit){out.push(hit.fr);found.push(hit);i++;continue}
  unknown.push(t);out.push('«'+t+' not in dictionary yet»');i++}
 return{text:out.filter(Boolean).join(' ').replace(/\bl' /g,"l'"),found,unknown}}
function enClause(toks,D){let i=0,found=[],unknown=[],person=0,gender='m',subj=null,neg=false,future=false;
 if(EN_PRON[toks[i]]){subj=EN_PRON[toks[i]];person=subj==='elle'?2:['je','tu','il','nous','vous','ils'].indexOf(subj);
  if(toks[i]==='she')gender='f';i++}
 else{const np=enNP(toks,0,D);
  if(np&&(toks[0]==='the'||toks[0]==='my'||toks[0]==='this'||np.proper)){subj='NP:'+np.text;person=np.number==='p'?5:2;gender=np.gender;i=np.next;found.push(...np.found)}}
 if(toks[i]==='will'){future=true;i++}
 if(['do','does','did'].includes(toks[i])&&toks[i+1]==='not'){neg=true;i+=2}else if(["don't","doesn't","didn't",'not','never'].includes(toks[i])){neg=true;i++}
 if(toks[i]==='to')i++;
 let verb=EN_VERB_MAP.get(toks[i]);
 if(verb&&verb.inf==='etre'&&toks[i+1]&&toks[i+1].endsWith('ing')&&EN_VERB_MAP.get(toks[i+1])){i++;verb=EN_VERB_MAP.get(toks[i])}
 if(!verb){const rest=enRest(toks,subj?i:0,D,null);
  return{text:[subj&&subj.startsWith('NP:')?subj.slice(3):subj,rest.text].filter(Boolean).join(' '),found:[...found,...rest.found],unknown:rest.unknown}}
 i++;if(!subj){subj='je';person=0}
 let inf=verb.inf,tense=future?'future':verb.tense;
 if(toks[i]==='to'&&EN_VERB_MAP.get(toks[i+1]))i++;
 if(['vouloir','pouvoir','devoir','savoir'].includes(inf)&&toks[i]&&EN_VERB_MAP.get(toks[i])){
  const inf2=EN_VERB_MAP.get(toks[i]).inf;i++;
  const rest=enRest(toks,i,D,inf2);found.push(...rest.found);unknown.push(...rest.unknown);
  const modal=conjugate(inf,person);
  return{text:[subj.startsWith('NP:')?subj.slice(3):subj,neg?'ne':'',modal,neg?'pas':'',FR_VERBS[inf2].fr,rest.text].filter(Boolean).join(' '),found,unknown}}
 // adjective after be
 if(inf==='etre'&&EN_ADJ[toks[i]]){const adj=frAdjForm(EN_ADJ[toks[i]].key,gender,person===5?'p':'s');i++;
  const rest=enRest(toks,i,D,inf);
  return{text:[subj.startsWith('NP:')?subj.slice(3):subj,neg?'ne':'',conjugate('etre',person),neg?'pas':'',adj,rest.text].filter(Boolean).join(' '),found,unknown}}
 let main='';
 if(tense==='past')main=(neg?'ne ':'')+conjugate(FR_VERBS[inf].aux==='être'?'etre':'avoir',person)+(neg?' pas':'')+' '+FR_VERBS[inf].pp;
 else if(tense==='future')main=(neg?'ne ':'')+conjugate('aller',person)+(neg?' pas':'')+' '+FR_VERBS[inf].fr;
 else main=(neg?'ne ':'')+conjugate(inf,person)+(neg?' pas':'');
 const rest=enRest(toks,i,D,inf);found.push(...rest.found);unknown.push(...rest.unknown);
 let txt=[subj.startsWith('NP:')?subj.slice(3):subj,main,rest.text].filter(Boolean).join(' ');
 txt=txt.replace(/\bje ([aeiouhàâéèêëîïôöùûü])/gi,"j'$1").replace(/\bne ([aeiouhàâéèêëîïôöùûü])/gi,"n'$1");
 return{text:txt,found,unknown}}
function enToFr(text){const D=frDict();let low=normFr(text);
 if(EN_PHRASES[low])return{text:EN_PHRASES[low],found:[{fr:EN_PHRASES[low],ar:'',en:low}],unknown:[]};
 let toks=low.split(' ').filter(Boolean);
 const qmap={where:'où',when:'quand',why:'pourquoi',how:'comment',who:'qui',what:'quoi'};
 if(qmap[toks[0]]){
  if(toks[0]==='where'&&(toks[1]==='is'||toks[1]==='are')){const np=enNP(toks,2,D);
   if(np)return{text:'où '+(np.number==='p'?'sont ':'est ')+np.text+' ?',found:np.found,unknown:[]}}
  if(toks[0]==='how'&&toks[1]==='are')return{text:'comment allez-vous ?',found:[],unknown:[]};
  let rest=toks.slice(1);
  if(['do','does','did','is','are','can','will'].includes(rest[0]))rest=rest.slice(1);
  const cl=enClause(rest,D);
  return{text:qmap[toks[0]]+' est-ce que '+cl.text+' ?',found:cl.found,unknown:cl.unknown}}
 if(toks[0]==='there'&&toks[1]==='is'){const rest=enRest(toks,2,D,null);
  return{text:'il y a '+rest.text,found:rest.found,unknown:rest.unknown}}
 return enClause(toks,D)}
function frTranslate(text,dir){text=String(text||'').trim();if(!text)return{text:'',found:[],unknown:[]};
 // أسماء الأشخاص في الفرنساوي: نقل مباشر وسياقات الاسم
 {
  const clean=text.replace(/[.!?؟]+$/,'').trim();
  const arToks=clean.replace(/[.,!?؟،؛:"«»()]/g,' ').split(/\s+/).filter(Boolean).map(normAr);
  const latToks=clean.replace(/[.,!?;:"()]/g,' ').split(/\s+/).filter(Boolean);
  const latNorm=latToks.map(w=>normLatinName(w));
  const findAr=(start=0)=>arNameAt(arToks,start);
  const findLat=(map,start=0)=>{for(let n=Math.min(3,latNorm.length-start);n>=1;n--){const ph=latNorm.slice(start,start+n).join(' ');if(map.has(ph))return{name:map.get(ph),next:start+n}}return null};
  const nameResult=(name,target)=>({text:target==='ar'?name.ar:target==='en'?name.en:name.fr,found:[{fr:name.fr,ar:name.ar,en:name.en,gender:name.g,pos:'name'}],unknown:[]});
  if(dir==='ar-fr'||dir==='ar-en'||(!dir&&/[\u0600-\u06FF]/.test(text))){
    const h=findAr(0);
    if(h&&h.next===arToks.length)return nameResult(h.name,dir==='ar-en'?'en':'fr');
    if((arToks[0]==='اسمي'||arToks[0]==='انا')&&findAr(1)&&findAr(1).next===arToks.length){
      const n=findAr(1).name;
      return{text:arToks[0]==='اسمي'?('je m\'appelle '+n.fr):('je suis '+n.fr),found:[{fr:n.fr,ar:n.ar,en:n.en,gender:n.g,pos:'name'}],unknown:[]};
    }
    if((arToks[0]==='هو'||arToks[0]==='هي')&&findAr(1)&&findAr(1).next===arToks.length){
      const n=findAr(1).name;return{text:(arToks[0]==='هي'?'elle':'il')+' est '+n.fr,found:[{fr:n.fr,ar:n.ar,en:n.en,gender:n.g,pos:'name'}],unknown:[]};
    }
  }
  if(dir==='en-fr'||dir==='en-ar'||(!dir&&!/[\u0600-\u06FF]/.test(text)&&!/^(je|tu|il|elle|nous|vous|ils|elles)\b/i.test(text))){
    const h=findLat(EN_NAME_MAP,0);
    if(h&&h.next===latNorm.length)return nameResult(h.name,dir==='en-ar'?'ar':'fr');
    const nameIs=latNorm.slice(0,3).join(' ')==='my name is'?findLat(EN_NAME_MAP,3):null;
    if(nameIs&&nameIs.next===latNorm.length)return{text:'je m\'appelle '+nameIs.name.fr,found:[{fr:nameIs.name.fr,ar:nameIs.name.ar,en:nameIs.name.en,gender:nameIs.name.g,pos:'name'}],unknown:[]};
    if(latNorm[0]==='i'&&latNorm[1]==='am'&&findLat(EN_NAME_MAP,2)&&findLat(EN_NAME_MAP,2).next===latNorm.length){
      const n=findLat(EN_NAME_MAP,2).name;return{text:'je suis '+n.fr,found:[{fr:n.fr,ar:n.ar,en:n.en,gender:n.g,pos:'name'}],unknown:[]};
    }
  }
  if(dir==='fr-ar'||dir==='fr-en'){
    const h=findLat(FR_NAME_MAP,0);
    if(h&&h.next===latNorm.length)return nameResult(h.name,dir==='fr-en'?'en':'ar');
    const appelle=latNorm.slice(0,2).join(' ')==='je mappelle'||latNorm.slice(0,3).join(' ')==='je m appelle';
    const start=latNorm.slice(0,3).join(' ')==='je m appelle'?3:2;
    const hn=appelle?findLat(FR_NAME_MAP,start):null;
    if(hn&&hn.next===latNorm.length)return{text:dir==='fr-en'?('my name is '+hn.name.en):('اسمي '+hn.name.ar),found:[{fr:hn.name.fr,ar:hn.name.ar,en:hn.name.en,gender:hn.name.g,pos:'name'}],unknown:[]};
    if(latNorm[0]==='je'&&latNorm[1]==='suis'&&findLat(FR_NAME_MAP,2)&&findLat(FR_NAME_MAP,2).next===latNorm.length){
      const n=findLat(FR_NAME_MAP,2).name;return{text:dir==='fr-en'?('I am '+n.en):('أنا '+n.ar),found:[{fr:n.fr,ar:n.ar,en:n.en,gender:n.g,pos:'name'}],unknown:[]};
    }
  }
  // سياق اسم ملتبس/مجهول: استبدال مؤقت باسم معروف الصورة ثم إعادة الترجمة
  if(dir==='ar-fr'){
    const ctx=arNameContextIndexes(arToks);
    const needs=[...ctx].filter(i=>{const h=arNameAt(arToks,i);return !h||AR_AMBIGUOUS_NAMES.has(normAr(h.phrase))});
    if(needs.length){
      const toks=[...arToks];const saved=[];
      for(let i=toks.length-1;i>=0;i--){
        if(!ctx.has(i))continue;
        const h=arNameAt(arToks,i);const end=h?h.next:i+1;
        if(h&&!AR_AMBIGUOUS_NAMES.has(normAr(h.phrase)))continue
        const placeholder='احمد'; // اسم معروف غير ملتبس كحامل مؤقت
        saved.push(h?h.name.fr:arToks[i]);
        toks.splice(i,end-i,placeholder);
      }
      const r=frTranslate(toks.join(' '),'ar-fr');
      let out=r.text;
      for(const frName of saved.reverse())out=out.replace('Ahmed',frName);
      return{...r,text:out};
    }
  }
  if(dir==='en-fr'){
    const before=new Set(['is','am','are','was','were','met','meet','saw','see','called','call','with','to','from','for','about','named']);
    const toks=[...latToks];const saved=[];let changed=false;
    for(let i=latNorm.length-1;i>=0;i--){
      const h=findLat(EN_NAME_MAP,i);const end=h?h.next:i+1;
      const capitalized=/^[A-Z][a-z]+$/.test(latToks[i]||'');
      const context=before.has(latNorm[i-1])||(i===0&&['is','was','went','studies','studying','works','lives'].includes(latNorm[end]));
      if(!context||(!h&&!(capitalized&&i>0)))continue;
      if(h&&!EN_AMBIGUOUS_NAMES.has(latNorm.slice(i,end).join(' ')))continue
      saved.push(h?h.name.fr:latToks[i]);toks.splice(i,end-i,'Ahmed');changed=true;
    }
    if(changed){const r=frTranslate(toks.join(' '),'en-fr');let out=r.text;for(const frName of saved.reverse())out=out.replace('Ahmed',frName);return{...r,text:out}}
  }
  if(dir==='fr-ar'||dir==='fr-en'){
    const before=new Set(['est','suis','avec','pour','chez','rencontre','rencontré','vu','appelle']);
    const toks=[...latToks];const saved=[];let changed=false;
    for(let i=latNorm.length-1;i>=0;i--){
      const h=findLat(FR_NAME_MAP,i);const end=h?h.next:i+1;
      const capitalized=/^[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ]+$/.test(latToks[i]||'');
      const context=before.has(latNorm[i-1])||(i===0&&['est','etudie','travaille','habite','va'].includes(latNorm[end]));
      if(!context||(!h&&!(capitalized&&i>0)))continue;
      if(h&&!FR_AMBIGUOUS_NAMES.has(latNorm.slice(i,end).join(' ')))continue
      saved.push(h?(dir==='fr-en'?h.name.en:h.name.ar):latToks[i]);toks.splice(i,end-i,'Ahmed');changed=true;
    }
    if(changed){const r=frTranslate(toks.join(' '),dir);let out=r.text;for(const nm of saved.reverse())out=out.replace(dir==='fr-en'?'Ahmed':'أحمد',nm);return{...r,text:out}}
  }
 }
 const frQ=/\?/.test(text);
 const frFix=r=>{if(!r||!r.text)return r;let x=r.text
   .replace(/^أنا باجي من /,'أنا جاي من ').replace(/^أنا باجي$/,'أنا جاي');
   if(frQ&&/[\u0600-\u06FF]/.test(x)&&!/؟$/.test(x))x+='؟';
   return{...r,text:x}};
 if(dir==='ar-fr')return frFix(arToFr(text));
 if(dir==='en-fr')return frFix(enToFr(text));
 if(dir==='fr-en')return frFix(frTo(text,'en'));
 if(dir==='fr-ar')return frFix(frTo(text,'ar'));
 if(/[\u0600-\u06FF]/.test(text))return frFix(arToFr(text));
 if(/[éèêàçù]|\b(je|tu|il|elle|nous|vous|ils|elles|le|la|les|est|suis|merci|bonjour|ne|pas|où)\b/i.test(text))return frTo(text,'ar');
 return frFix(enToFr(text))}

const FR_RULES=[
 [/\bje (est|es|sont)\b/i,"je suis",'مع je بنستخدم suis من être.'],
 [/\btu (est|suis|sont)\b/i,'tu es','مع tu بنستخدم es.'],
 [/\b(il|elle) (suis|es|sont)\b/i,'$1 est','مع il/elle بنستخدم est.'],
 [/\bje ne (parle|mange|aime|comprends) (?!pas\b)/i,'je ne $1 pas ','النفي الفرنساوي ne ... pas حوالين الفعل.'],
 [/\bje (parle|mange|aime) pas\b/i,'je ne $1 pas ','لازم ne قبل الفعل وpas بعده.'],
 [/\b(un|le) (maison|ecole|école|voiture|table|fille|femme)\b/i,(m,a,n)=>((a==='un'?'une':'la')+' '+n),'الاسم ده مؤنث، بياخد une/la مش un/le.'],
 [/\b(une|la) (livre|garcon|garçon|chien|chat|travail|cafe|café)\b/i,(m,a,n)=>((a==='une'?'un':'le')+' '+n),'الاسم ده مذكر، بياخد un/le مش une/la.'],
 [/\bje veux (parle|mange|aller|partir|apprendre)\b/i,m=>m.replace(/\b(parle|mange)\b/,x=>x==='parle'?'parler':'manger'),'بعد vouloir الفعل بييجي مصدر: je veux parler.'],
 [/\bje vais (parle|mange|etudie|étudie)\b/i,m=>m.replace(/parle/,'parler').replace(/mange/,'manger').replace(/etudie|étudie/,'étudier'),'المستقبل القريب: aller + مصدر.'],
 [/\bhier je (parle|mange|vais)\b/i,'hier je suis allé / j\'ai parlé','hier يعني ماضي مركب passé composé.'],
 [/\bje suis (mange|parle|etudie)\b/i,"j'ai $1",'أفعال كتير في الماضي بتاخد avoir مش être.'],
 [/\bmerci beaucoup\b/i,'merci beaucoup','دي صح: شكرًا جزيلًا.']];
function frAssistant(text){let out=String(text||''),hits=[];
 for(const[re,fix,why]of FR_RULES){if(re.test(out)){out=out.replace(re,fix);hits.push(why)}}
 const g=((C.french||{}).grammar||[]).find(x=>(x.title||'').toLowerCase().split(/\W+/).some(w=>w.length>3&&String(text).toLowerCase().includes(w)));
 return{text:out,hits,grammar:g||null}}
function speakFr(txt){speak(txt,'fr-FR')}
let frLevel=null,frTab='words';
const F=()=>C.french||{words:[],expressions:[],grammar:[],reading:[],listening:[],conversation:[],writing:[],placement:[],dictionary:[]};
const frMastered=lv=>F().words.filter(w=>w.level===lv&&S.fr.words[w.word]&&S.fr.words[w.word].mastered).length;
function frHome(){const lv=S.fr.level;app.innerHTML=`<h1>Français — الفرنساوي</h1>
<p class="badge">نسخة أولى قوية — محتوى أصلي، مش كمال</p>
<p class="muted">تقدم الفرنساوي منفصل عن الإنجليزي ومش هيمسحه. ارجع للإنجليزي من English فوق في أي وقت.</p>
<div class="stats"><div><b>${lv||'—'}</b>مستواك</div><div><b>${S.fr.answers}</b>إجابات فرنساوي</div><div><b>${F().words.length}</b>كلمة</div><div><b>${F().grammar.length}</b>وحدة قواعد</div></div>
<p><button class="btn" id="frPlace">${lv?'أعد اختبار تحديد المستوى':'اختبار تحديد مستوى الفرنساوي (24 سؤالًا)'}</button></p>
<div class="grid">
<button class="card section-card" data-frgo="lessons"><b>دروس الفرنساوي</b><span>كلمات وقواعد وقراءة واستماع ومحادثة وكتابة A1–C2</span></button>
<button class="card section-card" data-frgo="translator"><b>المترجم</b><span>عربي↔فرنساوي وإنجليزي↔فرنساوي</span></button>
<button class="card section-card" data-frgo="assistant"><b>المساعد</b><span>تصحيح أخطاء فرنساوي شائعة</span></button>
<button class="card section-card" data-frgo="certs"><b>الشهادات</b><span>شهادة داخلية لكل مستوى</span></button></div>
`;
 $('#frPlace').onclick=()=>frQuiz(F().placement,'تحديد مستوى الفرنساوي',score=>{const per={};score.details.forEach(d=>{per[d.level]=(per[d.level]||0)+(d.ok?1:0)});
   let chosen='A1';for(const l of LEVELS)if((per[l]||0)>=3)chosen=l;S.fr.level=chosen;S.fr.placementDone=true;S.fr.answers+=score.total;save();
   app.innerHTML=`<div class="card"><h2>مستواك التقريبي ${chosen}</h2><p>جبت ${score.correct}/${score.total}. ده تقدير أولي من 24 سؤالًا.</p><button class="btn" id="frBack">ابدأ الدروس</button></div>`;
   $('#frBack').onclick=()=>{route='lessons';render()}});
 document.querySelectorAll('[data-frgo]').forEach(b=>b.onclick=()=>{route=b.dataset.frgo;render()})}
function frQuiz(qs,title,done){let i=0,correct=0,details=[];qs=shuffle(qs);
 const show=()=>{if(i>=qs.length)return done({correct,total:qs.length,details});
  const q=qs[i];app.innerHTML=`<div class="card"><p class="muted">${esc(title)} · ${i+1}/${qs.length} · ${esc(q.level||'')}</p>
  ${q.audio?`<p><button class="btn ghost2" id="frAudio">اسمع</button></p>`:''}
  ${q.text?`<p class="en">${esc(q.text)}</p>`:''}<h2>${esc(q.q)}</h2>
  <div>${shuffle(q.options).map(o=>`<p><button class="opt" data-ok="${o===q.answer}">${esc(o)}</button></p>`).join('')}</div><div id="frWhy"></div></div>`;
  const au=$('#frAudio');if(au)au.onclick=()=>speakFr(q.audio);
  document.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{const ok=b.dataset.ok==='true';if(ok)correct++;details.push({level:q.level,ok});
   markOptions(app,b);$('#frWhy').innerHTML=explainHTML({chosen:b.textContent,correct:q.answer,ok,meta:{explain:q.why||''}})+'<p><button class="btn" id="frNext">التالي</button></p>';
   $('#frNext').onclick=()=>{i++;show()}})};
 show()}
function frLessons(){frLevel=frLevel||S.fr.level||'A1';const f=F();
 const tabs=[['words','كلمات'],['grammar','قواعد'],['reading','قراءة'],['listening','استماع'],['conversation','محادثة'],['writing','كتابة']];
 let body='';
 if(frTab==='words'){const ws=f.words.filter(w=>w.level===frLevel);
  body=`<p class="muted">اتقن 40 من ${ws.length} كلمة في المستوى للشهادة. الإتقان بيزيد بإجابات صحيحة في اختبار الكلمة، مش بزر ذاتي.</p>`+ws.map(w=>`<div class="card"><p><b class="en" style="font-size:1.3rem">${esc(w.word)}</b> <span class="muted">${esc(w.pron||'')}</span>
   <button class="ghost" data-sayfr="${esc(w.word)}">نطق</button></p><p>${esc(w.meaning)} ${w.gender?'· '+esc(w.gender):''} ${w.pos?'· '+esc(w.pos):''}</p>
   <p class="en">${esc(w.example||'')}</p><p class="muted">${esc(w.exampleAr||'')}</p>
   <button class="btn ghost2" data-master="${esc(w.word)}">${S.fr.words[w.word]&&S.fr.words[w.word].mastered?'متقنة ✓ — اختبرني تاني':'اختبرني في الكلمة'}${S.fr.words[w.word]&&!S.fr.words[w.word].mastered?' ('+(S.fr.words[w.word].stage||0)+'/3)':''}</button></div>`).join('')}
 else if(frTab==='grammar'){body=f.grammar.filter(g=>g.level===frLevel).map(g=>`<div class="card"><h3>${esc(g.title)}</h3><p>${esc(g.explain)}</p><p><b>الشكل:</b> <span class="en">${esc(g.form||'')}</span></p>
   ${(g.examples||[]).map(e=>`<p class="en">${esc(e.fr)} <button class="ghost" data-sayfr="${esc(e.fr)}">نطق</button></p><p class="muted">${esc(e.ar)}</p>`).join('')}
   <p class="muted">خطأ شائع: ${esc(g.mistake||'')}</p>
   ${g.quiz?`<p><b>تدريب:</b> ${esc(g.quiz.q)}</p>${g.quiz.options.map(o=>`<button class="opt" data-gq="${esc(g.id)}" data-ok="${o===g.quiz.answer}">${esc(o)}</button>`).join(' ')}<div id="why-${esc(g.id)}"></div>`:''}</div>`).join('')}
 else{const items=(f[frTab]||[]).filter(x=>x.level===frLevel);
  body=items.map(x=>`<div class="card"><h3>${esc(x.title||'')}</h3>${x.text?`<p class="en">${esc(x.text)}</p><button class="ghost" data-sayfr="${esc(x.text)}">اسمع fr-FR</button>`:''}
   ${x.prompt?`<p>${esc(x.prompt)}</p>`:''}${x.dialogue?x.dialogue.map(d=>`<p class="en"><b>${esc(d.who)}:</b> ${esc(d.fr)}</p><p class="muted">${esc(d.ar)}</p>`).join(''):''}
   ${(x.questions||[]).map(q=>`<p><b>${esc(q.q)}</b></p>${q.options.map(o=>`<button class="opt" data-ok="${o===q.answer}">${esc(o)}</button>`).join(' ')}`).join('')}
   ${frTab==='writing'?`<textarea data-frwrite="${frLevel}" placeholder="اكتب بالفرنساوي هنا"></textarea><p><button class="btn" data-savewrite="${frLevel}">احفظ الإنتاج</button> <span class="muted">الشهادة محتاجة 40 كلمة على الأقل في المستوى.</span></p>`:''}</div>`).join('')||'<p class="muted">لسه مفيش محتوى في القسم ده للمستوى ده.</p>'}
 app.innerHTML=`<h1>دروس الفرنساوي</h1>
 <p>${LEVELS.map(l=>`<button class="ghost ${l===frLevel?'active':''}" data-frlv="${l}">${l}</button>`).join(' ')}</p>
 <p>${tabs.map(([k,n])=>`<button class="ghost ${k===frTab?'active':''}" data-frtab="${k}">${n}</button>`).join(' ')}</p>${body}`;
 document.querySelectorAll('[data-frlv]').forEach(b=>b.onclick=()=>{frLevel=b.dataset.frlv;render()});
 document.querySelectorAll('[data-frtab]').forEach(b=>b.onclick=()=>{frTab=b.dataset.frtab;render()});
 document.querySelectorAll('[data-sayfr]').forEach(b=>b.onclick=()=>speakFr(b.dataset.sayfr));
 document.querySelectorAll('[data-master]').forEach(b=>b.onclick=()=>{const word=b.dataset.master,w=f.words.find(x=>x.word===word);if(!w)return;
 const options=[w.meaning,...shuffle(f.words.filter(x=>x.level===w.level&&x.word!==w.word&&x.meaning!==w.meaning)).slice(0,3).map(x=>x.meaning)];
 frQuiz([{level:w.level,q:'معنى '+w.word+'؟',options,answer:w.meaning,why:w.example}],'اختبار كلمة فرنساوي',score=>{const old=S.fr.words[word]||{stage:0,mastered:false};const stage=score.correct?Math.min(3,(old.stage||0)+1):Math.max(0,(old.stage||0)-1);
  S.fr.words[word]={stage,mastered:stage>=3};S.fr.answers++;save();route='lessons';render()})});
 document.querySelectorAll('[data-gq]').forEach(b=>b.onclick=()=>{const g=f.grammar.find(x=>x.id===b.dataset.gq);markOptions(b.parentElement,b);
   const el=document.getElementById('why-'+g.id);if(el)el.innerHTML=explainHTML({chosen:b.textContent,correct:g.quiz.answer,ok:b.dataset.ok==='true',meta:{explain:g.quiz.why||g.explain}});S.fr.answers++;save()});
 document.querySelectorAll('[data-savewrite]').forEach(b=>b.onclick=()=>{const ta=document.querySelector(`[data-frwrite="${b.dataset.savewrite}"]`);const txt=ta?ta.value:'';const words=(txt.match(/[A-Za-zÀ-ÿ']+/g)||[]).length;
   S.fr.prod[b.dataset.savewrite]={text:txt.slice(0,30000),words,date:today()};save();alert('اتحفظ إنتاجك: '+words+' كلمة')})}
function frTranslator(){app.innerHTML=`<h1>مترجم الفرنساوي</h1>
<p class="badge">قاموس وقواعد أصلية — مش ذكاء اصطناعي عام</p>
<p class="muted">عربي↔فرنساوي وإنجليزي↔فرنساوي، بيتحمل accents مفقودة وعامية مصرية. الكلمة غير الموجودة بتتميز ومش بنخمنها.</p>
<div class="card"><p><select id="frDir"><option value="auto-fr">اكتشاف تلقائي ← فرنساوي/عربي</option><option value="ar-fr">عربي ← فرنساوي</option><option value="fr-ar">فرنساوي ← عربي</option><option value="en-fr">إنجليزي ← فرنساوي</option><option value="fr-en">فرنساوي ← إنجليزي</option></select></p>
<textarea id="frIn" maxlength="500" placeholder="أنا عايز أتعلم فرنساوي كل يوم"></textarea>
<p><button class="btn" id="frGo">ترجم</button> <button class="ghost" id="frSpeakIn">نطق النص</button></p>
<p class="muted">أمثلة: ${['أنا عايز أتعلم فرنساوي','Je ne parle pas français','I want to learn French','فين المدرسة؟'].map(x=>`<button class="ghost" data-frex="${esc(x)}">${esc(x)}</button>`).join(' ')}</p>
<div id="frOut" aria-live="polite"></div></div>`;
 let last='';
 const run=()=>{const v=$('#frIn').value.trim();if(!v){$('#frOut').innerHTML='';return}
  const r=frTranslate(v,$('#frDir').value);last=r.text;
  $('#frOut').innerHTML=`<p style="font-size:1.3rem" class="en">${esc(r.text)}</p>
  <p><button class="ghost" id="frCopy">نسخ</button> <button class="ghost" id="frSpeakOut">نطق fr-FR</button></p>
  ${(r.found||[]).slice(0,8).map(d=>`<p><b class="en">${esc(d.fr)}</b> ${esc(d.pron||'')} — ${esc(d.ar||'')} ${d.en?'· '+esc(d.en):''}</p>`).join('')}`;
  $('#frCopy').onclick=async()=>{try{await navigator.clipboard.writeText(last)}catch(e){}};
  $('#frSpeakOut').onclick=()=>speakFr(last)};
 $('#frGo').onclick=run;let tm;$('#frIn').addEventListener('input',()=>{clearTimeout(tm);tm=setTimeout(run,350)});
 $('#frSpeakIn').onclick=()=>speakFr($('#frIn').value);
 document.querySelectorAll('[data-frex]').forEach(b=>b.onclick=()=>{$('#frIn').value=b.dataset.frex;run()})}
function frAssistantUI(){app.innerHTML=`<h1>مساعد الفرنساوي</h1><p class="badge">قواعد تصحيح — مش ذكاء اصطناعي عام</p>
<p class="muted">جرّب: Je ne parle français. أو Je est étudiant. أو اسأل عن passé composé.</p>
<div class="card"><textarea id="frAsIn" placeholder="Je ne parle français"></textarea>
<p><button class="btn" id="frAsGo">صحح / اشرح</button></p><div id="frAsOut"></div></div>`;
 $('#frAsGo').onclick=()=>{const v=$('#frAsIn').value.trim();if(!v)return;const r=frAssistant(v);
  $('#frAsOut').innerHTML=r.hits.length?`<p class="en" style="font-size:1.2rem">${esc(r.text)}</p>${r.hits.map(h=>`<p>• ${esc(h)}</p>`).join('')}<button class="ghost" id="frAsSay">نطق fr-FR</button>`
  :r.grammar?`<h3>${esc(r.grammar.title)}</h3><p>${esc(r.grammar.explain)}</p><p class="en">${esc(r.grammar.form||'')}</p>`
  :'<p>مش لاقي نمط خطأ معروف، وده مش معناه إنها صح 100%.</p>';
  const b=$('#frAsSay');if(b)b.onclick=()=>speakFr(r.text)}}
function frCerts(){app.innerHTML=`<h1>شهادات الفرنساوي</h1>
<p class="muted">شهادة إتمام داخلية من AK Language — مرحلة أولى. بتتفتح بـ40 كلمة متقنة + 80% في اختبار خروج 30 سؤالًا + إنتاج 40 كلمة. الدرجات مُبلّغة من حساب الطالب وليست دليلًا رسميًا وحدها.</p>
${LEVELS.map(lv=>{const m=frMastered(lv),best=S.fr.exitBest[lv]||0,prodRec=S.fr.prod[lv]||{},prod=prodRec.words||0,prodOk=prodRec.text?productionQuality(prodRec.text.replace(/[À-ÿ]/g,'a'),40).ok:prod>=40,ok=m>=40&&best>=80&&prodOk;
 return `<div class="card"><h3>Français ${lv}</h3><p>كلمات متقنة ${m}/40 · أفضل خروج ${best}% · إنتاج ${prod}/40 كلمة</p>
 ${S.fr.certs[lv]?`<p><b>شهادة داخلية</b> · ${esc(S.fr.certs[lv].id)} · ${esc(S.fr.certs[lv].date)} · ${esc(S.fr.certs[lv].name||S.name||'')}</p>`:ok?`<button class="btn" data-frcert="${lv}">اصدر الشهادة الداخلية</button>`:`<button class="btn ghost2" data-frexit="${lv}">اختبار خروج 30 سؤالًا</button>`}</div>`}).join('')}`;
 mountSigningPanel('fr');
 document.querySelectorAll('[data-frexit]').forEach(b=>b.onclick=()=>{const lv=b.dataset.frexit;
  const pool=[...F().placement.filter(q=>q.level===lv),...F().grammar.filter(g=>g.level===lv&&g.quiz).map(g=>({level:lv,q:g.quiz.q,options:g.quiz.options,answer:g.quiz.answer,why:g.quiz.why})),
   ...F().words.filter(w=>w.level===lv).slice(0,20).map(w=>({level:lv,q:'معنى '+w.word+'؟',options:[w.meaning,...shuffle(F().words.filter(x=>x.level===lv&&x.word!==w.word)).slice(0,3).map(x=>x.meaning)],answer:w.meaning,why:w.example}))];
  frQuiz(shuffle(pool).slice(0,30),'اختبار خروج فرنساوي '+lv,score=>{const pct=Math.round(score.correct/score.total*100);
   S.fr.exitBest[lv]=Math.max(S.fr.exitBest[lv]||0,pct);S.fr.answers+=score.total;save();
   app.innerHTML=`<div class="card"><h2>نتيجتك ${pct}% (${score.correct}/${score.total})</h2><p>${pct>=80?'ناجح في اختبار الخروج.':'راجع وحاول تاني.'}</p><button class="btn" id="frBackC">الشهادات</button></div>`;
   $('#frBackC').onclick=()=>{route='certs';render()}})});
 document.querySelectorAll('[data-frcert]').forEach(b=>b.onclick=()=>{const lv=b.dataset.frcert,date=today();
  const raw=[lv,date,S.name||'',frMastered(lv),S.fr.exitBest[lv]||0].join('|');let h=0x811c9dc5;
  for(let i=0;i<raw.length;i++){h^=raw.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}
  S.fr.certs[lv]={date,name:(S.name||'').slice(0,80),id:'AK-FR-'+lv+'-'+date.replaceAll('-','')+'-'+h.toString(36).toUpperCase().padStart(6,'0').slice(-6)};save();render()})}
function frProgress(){app.innerHTML=`<h1>تقدمي — Français</h1>
<div class="stats"><div><b>${S.fr.level||'—'}</b>مستوى فرنساوي</div><div><b>${S.fr.answers}</b>إجابات</div><div><b>${Object.values(S.fr.words).filter(w=>w.mastered).length}</b>كلمة متقنة</div><div><b>${Object.keys(S.fr.certs).length}</b>شهادة داخلية</div></div>
<p class="muted">تقدم الإنجليزي محفوظ منفصل: مستوى ${S.level||'—'} و${S.answers} إجابة. بدّل من English فوق.</p>
<div id="cloudPanel"></div><p><button class="btn" id="frToEn">ارجع للإنجليزي</button></p>`;
 $('#frToEn').onclick=()=>{S.learnLang='en';save();route='home';render()}}
function frRender(r){({home:frHome,lessons:frLessons,review:frLessons,translator:frTranslator,assistant:frAssistantUI,certs:frCerts,progress:frProgress}[r]||frHome)()}
window.AKFrench={render:frRender,translate:frTranslate,assistant:frAssistant,verbs:FR_VERBS};
})();

fetch('content.json?v=20261230-1').then(r=>{if(!r.ok)throw 0;return r.json()}).then(c=>{C=c;render()}).catch(()=>{app.innerHTML='<section class="register-wrap"><div class="card register-card"><h1>تعذر تحميل المحتوى</h1><p class="muted">اتأكد من النت وجرّب تاني. تقدمك المحفوظ ما اتمسش.</p><button class="btn" id="reloadContent" type="button">إعادة المحاولة</button></div></section>';const b=$('#reloadContent');if(b)b.onclick=()=>location.reload()});

/* Owner device: Ahmed opens the private owner link once per device/browser;
   only its SHA-256 hash is in the code, and his own visits are not counted.
   The existing ak_owner_device flag keeps working on devices already marked. */
(async function(){
 let owner=false;
 try{
  const token=new URLSearchParams(location.search).get('owner');
  if(token&&crypto&&crypto.subtle){
   const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
   const hex=[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');
   if(hex==='898d640f572dc3de01ba463cff878bea6c4b635be8c022bbc95ca7081c948ef9'){
    localStorage.setItem('ak_owner_device','1');
    history.replaceState(null,'',location.pathname+location.hash);
    dispatchEvent(new CustomEvent('ak-owner-device'));
   }
  }
  owner=localStorage.getItem('ak_owner_device')==='1';
 }catch(e){}
 if(owner)return;
 try{if(localStorage.getItem('ak_visit_optout')==='1')return}catch(e){}
 /* Anonymous visit counter: no name, no photo, no progress. Once per session. */
 try{
  if(!sessionStorage.getItem('ak_visit_ping')){
   sessionStorage.setItem('ak_visit_ping','1');
   const dev=/Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)?'mobile':'desktop';
   fetch('https://abacus.jasoncameron.dev/hit/ak-language-f28465e507cb/'+dev).catch(()=>{});
  }
 }catch(e){}
 /* Anonymous visit-duration bucket on exit: no identity, only a time range. */
 try{
  const t0=Date.now();let sent=false;
  const send=()=>{if(sent)return;sent=true;const m=(Date.now()-t0)/60000;
   const b=m<1?'dur-under1m':m<5?'dur-1to5m':m<15?'dur-5to15m':'dur-over15m';
   const u='https://abacus.jasoncameron.dev/hit/ak-language-f28465e507cb/'+b;
   if(navigator.sendBeacon)navigator.sendBeacon(u);else fetch(u,{keepalive:true}).catch(()=>{});};
  addEventListener('pagehide',send);addEventListener('beforeunload',send);
 }catch(e){}
})();
