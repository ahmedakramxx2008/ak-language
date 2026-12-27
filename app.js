'use strict';
const $=s=>document.querySelector(s), app=$('#app');
const LEVELS=['A1','A2','B1','B2','C1','C2'];
let C=null; // content
const KEY='ak_public_v1';
const DEFAULTS=()=>({lang:'ar',level:null,answers:0,days:{},words:{},favs:[],saved:[],errors:[],writing:[],unitsDone:[],exitBest:{},exit:{},certProd:{},prodPrompt:{},certs:{},name:'',photo:'',regDone:false,settings:{cap:10,session:25},prod:0});
function sanitize(o){const d=DEFAULTS();if(!o||typeof o!=='object')return d;const r=Object.assign(d,o);for(const k of['days','words','exitBest','exit','certProd','prodPrompt','certs'])if(!r[k]||typeof r[k]!=='object'||Array.isArray(r[k]))r[k]={};for(const k of['favs','saved','errors','writing','unitsDone'])if(!Array.isArray(r[k]))r[k]=[];if(!r.settings||typeof r.settings!=='object')r.settings={cap:10,session:25};r.settings.cap=(+r.settings.cap>=5&&+r.settings.cap<=20)?+r.settings.cap:10;if(!LEVELS.includes(r.level))r.level=null;if(!['ar','en'].includes(r.lang))r.lang='ar';delete r.mood;delete r.light;r.answers=+r.answers||0;r.prod=+r.prod||0;r.name=String(r.name||'').slice(0,80);r.photo=(typeof r.photo==='string'&&r.photo.startsWith('data:image/')&&r.photo.length<400000)?r.photo:'';r.regDone=!!r.regDone||!!r.name.trim();return r}
function load(){try{return sanitize(JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){return DEFAULTS()}}
let S=load();
function save(){localStorage.setItem(KEY,JSON.stringify(S))}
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
function speak(text){try{const u=new SpeechSynthesisUtterance(String(text).replace(/Speaker (one|two)\.?/gi,''));u.lang='en-US';u.rate=.92;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}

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
const productionDone=lv=>{const r=S.certProd&&S.certProd[lv];return !!(r&&r.words>=PROD_MIN_WORDS[lv])};
const certUnlocked=lv=>!!(S.certs&&S.certs[lv])||(mastered(lv)>=72&&exitPassed(lv)&&productionDone(lv));
let route='home',lessonTab='words',curLevel=null;
const NAV=[['home','الرئيسية','Home'],['lessons','دروسي','Lessons'],['review','المراجعة','Review'],['translator','المترجم','Translator'],['assistant','المساعد','Assistant'],['certs','الشهادات','Certificates'],['progress','تقدمي','Progress']];

function avatarHTML(cls){const initial=esc((S.name||'A').trim().charAt(0).toUpperCase()||'A');return S.photo?`<img class="${cls}" src="${S.photo}" alt="">`:`<span class="${cls} avatar-initial" aria-hidden="true">${initial}</span>`}
function renderProfile(){const el=$('#profileChip');if(!el)return;if(!S.name.trim()){el.innerHTML='';el.hidden=true;return}el.hidden=false;el.innerHTML=`${avatarHTML('avatar')}<span class="profile-name">${esc(S.name)}</span>`;el.title=t('ملفك وإعداداتك','Your profile & settings')}
function readPhoto(file,cb){if(!file)return cb('');if(!file.type.startsWith('image/'))return cb(null);const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{const size=256,c=document.createElement('canvas');c.width=size;c.height=size;const x=c.getContext('2d'),m=Math.min(img.width,img.height);x.drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,size,size);URL.revokeObjectURL(url);cb(c.toDataURL('image/jpeg',.82))};img.onerror=()=>{URL.revokeObjectURL(url);cb(null)};img.src=url}
function registration(){let photo=S.photo||'';const hasProgress=S.answers>0||S.level||Object.keys(S.words).length>0;
app.innerHTML=`<section class="register-wrap"><div class="card register-card">
<p class="eyebrow">AK Language</p><h1>${t('مرحبًا بك','Welcome')}</h1>
<p class="muted">${hasProgress?t('قبل ما تكمل، سجّل اسمك. تقدمك الحالي محفوظ زي ما هو ومش هيضيع.','Before you continue, add your name. Your current progress is kept exactly as it is.'):t('قبل ما تبدأ، سجّل اسمك عشان يظهر في الموقع وعلى شهادتك.','Before you start, add your name so it appears in the site and on your certificate.')}</p>
<div class="photo-pick"><span id="regAvatar">${photo?`<img class="avatar avatar-lg" src="${photo}" alt="">`:'<span class="avatar avatar-lg avatar-initial">A</span>'}</span>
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
function registrationPhotoRefresh(d){$('#regAvatar').innerHTML=`<img class="avatar avatar-lg" src="${d}" alt="">`}
const rm=$('#regPhotoRemove');if(rm)rm.onclick=()=>{photo='';S.photo='';save();registration()};
start.onclick=()=>{const n=nameIn.value.trim();if(!n)return;S.name=n;S.photo=photo;S.regDone=true;save();route='home';render()};}
function renderNav(){renderProfile();$('#mainNav').innerHTML=NAV.map(([r,a,e])=>`<button data-r="${r}" class="nav-${r} ${route===r?'active':''}">${t(a,e)}</button>`).join('');
document.querySelectorAll('#mainNav button').forEach(b=>b.onclick=()=>{route=b.dataset.r;render()});
$('#langToggle').textContent=ar()?'EN':'عربي';
document.documentElement.lang=S.lang;document.documentElement.dir=ar()?'rtl':'ltr';}
$('#langToggle').onclick=()=>{S.lang=ar()?'en':'ar';save();if(C)render()};
const profileEl=$('#profileChip');if(profileEl)profileEl.onclick=()=>{route='progress';if(C)render()};
const brandEl=document.querySelector('.brand');if(brandEl)brandEl.onclick=e=>{e.preventDefault();route='home';if(C)render()};
function statsHTML(){return `<div class="stats">
<div><b>${S.level||'—'}</b>${t('مستواك','Your level')}</div>
<div><b>${streak()}</b>${t('يوم متتالي','day streak')}</div>
<div><b>${dueWords().length}</b>${t('مراجعة مستحقة','reviews due')}</div>
<div><b>${LEVELS.reduce((a,l)=>a+mastered(l),0)}</b>${t('كلمة متقنة','words mastered')}</div></div>`}
function home(){const w=wordOfDay();const levelNames={A1:['مبتدئ','Beginner'],A2:['أساسي','Elementary'],B1:['متوسط','Intermediate'],B2:['متوسط متقدم','Upper intermediate'],C1:['متقدم','Advanced'],C2:['إتقان','Mastery']};
app.innerHTML=`<section class="home-hero">
<div class="hero-copy"><p class="eyebrow">${t('منصة تعلم الإنجليزية','English learning platform')}</p>
<h1>${t('تعلّم الإنجليزية بهدوء وثقة','Learn English calmly, with confidence')}</h1>
<p class="muted">${t('مسار واضح من A1 إلى C2: دروس قصيرة، مراجعة متباعدة، وإنتاج حقيقي منك في كل درس.','A clear path from A1 to C2: short lessons, spaced review, and real production in every lesson.')}</p>
${S.level?`<button class="btn" id="startBtn">${t('ابدأ درس اليوم','Start today\u2019s lesson')}</button>`
:`<button class="btn" id="placeBtn">${t('اختبار تحديد المستوى','Placement test')}</button><p class="muted small">${t('لسه ما حددتش مستواك. ابدأ باختبار قصير 24 سؤال.','You have not placed yet. Start with a short 24-question test.')}</p>`}
${statsHTML()}</div>
<div class="card word-card"><p class="eyebrow">${t('كلمة اليوم','Word of the day')}</p>
<div class="w en">${esc(w.word)}</div><p class="ipa">${esc(w.ipa||'')}</p>
<p class="word-meaning">${esc(w.meaning)}</p><p class="en">${esc(w.example||'')}</p>
<p><button class="btn ghost2" id="sayW">${ICO.speaker} ${t('اسمع النطق','Listen')}</button></p></div>
</section>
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
document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{curLevel=b.dataset.level;route='lessons';render()});}
function placement(){let i=0,score={},qs=shuffle(C.placement).sort((a,b)=>LEVELS.indexOf(a.level)-LEVELS.indexOf(b.level));
const show=()=>{if(i>=qs.length)return finish();const q=qs[i];const opts=shuffle(q.options.map((o,j)=>({o,ok:j===q.answer||(q.acceptIndices||[]).includes(j)})));
app.innerHTML=`<h1>${t('اختبار تحديد المستوى','Placement test')}</h1><p class="muted">${i+1} / ${qs.length} · ${q.level}</p>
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
<p>${t('دي نقطة بداية للتعلم، مش شهادة مستوى رسمية.','This is a learning starting point, not an official level certificate.')}</p>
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
function starBtn(key){const on=S.favs.includes(key);return `<button class="star ${on?'on':''}" data-star="${esc(key)}" aria-label="favorite" title="favorite">★</button>`}
function bindStars(){document.querySelectorAll('[data-star]').forEach(b=>b.onclick=()=>{const k=b.dataset.star;S.favs=S.favs.includes(k)?S.favs.filter(x=>x!==k):[...S.favs,k];save();b.classList.toggle('on')})}
function schedule(word,ok,prod){const st=S.words[word]||{stage:0,prodDays:[]};const steps=[1,3,7,14,30];
st.stage=ok?Math.min(st.stage+1,steps.length):0;const d=new Date(today()+'T12:00:00');d.setDate(d.getDate()+(ok?steps[Math.min(st.stage,4)]:1));
st.due=d.toLocaleDateString('en-CA');if(ok&&prod&&!st.prodDays.includes(today()))st.prodDays.push(today());
st.mastered=st.prodDays.length>=2&&st.stage>=3;S.words[word]=st;save()}
function tabWords(){const ws=C.words.filter(w=>w.level===curLevel);
body().innerHTML=`<p class="muted">${ws.length} ${t('كلمة في المستوى','words in level')} ${curLevel} · ${t('المتقن','mastered')} ${mastered(curLevel)}/${ws.length}</p>
<div class="row"><button class="btn" id="quizBtn">${t('تدريب كلمات','Word practice')}</button>
<input id="wSearch" placeholder="${t('ابحث بالعربي أو الإنجليزي','Search Arabic or English')}" style="max-width:320px"></div><div id="wList"></div>`;
const list=q=>{const f=ws.filter(w=>!q||w.word.includes(q.toLowerCase())||(w.meaning||'').includes(q));
$('#wList').innerHTML='<div class="grid">'+f.map(w=>`<div class="card"><div class="row"><span class="en" style="font-size:1.35rem">${esc(w.word)}</span>${starBtn(w.word)}
<button class="ghost" aria-label="Listen" data-say="${esc(w.word)}">${ICO.speaker}</button></div><p class="muted en">${esc(w.ipa||'')}</p><p>${esc(w.meaning)}</p>
${w.collocation?`<p class="en small">${esc(w.collocation)}</p>`:''}<p class="en">${esc(w.example||'')}</p><p class="small muted">${esc(w.exampleAr||'')}</p></div>`).join('')+'</div>';
bindStars();document.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>speak(b.dataset.say))};
list('');$('#wSearch').oninput=e=>list(e.target.value.trim());
$('#quizBtn').onclick=()=>wordQuiz(ws);}
function wordQuiz(ws){let pool=shuffle(ws).slice(0,S.settings.cap||10),i=0;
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
${shuffle([w,...shuffle(C.words.filter(x=>x.level===curLevel&&x.word!==w.word)).slice(0,3)]).map(x=>`<button class="opt" data-ok="${x.word===w.word}" data-word="${esc(x.word)}" data-meaning="${esc(x.meaning)}">${esc(x.meaning)}</button>`).join('')}`}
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
document.querySelectorAll('[data-gp]').forEach(b=>b.onclick=()=>{const[gid,i]=b.dataset.gp.split('|');const g=gs.find(x=>x.id===gid),pr=g.practice[+i];const raw=$('#gp-'+gid+'-'+i).value.trim(),v=raw.toLowerCase();const ok=[pr.answer,...(pr.accept||[])].some(a=>String(a).toLowerCase()===v);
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
const a=norm($('#dAns').value),b=norm(line);const hit=b.filter((w,i)=>a[i]===w).length;const pct=Math.round(hit/b.length*100);learn(1);
b.forEach(w=>{if(!a.includes(w)&&C.words.some(x=>x.word===w))schedule(w,false,false)});
const missed=b.filter((w,i)=>a[i]!==w);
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
body().innerHTML=`<p class="muted">${t('تدريب وتقييم ذاتي — مفيش تصحيح نطق تلقائي.','Practice and self-rating — no automatic pronunciation scoring.')}</p>`+
(items.length?`<div class="card"><h3>${esc(items[0].categoryTitle||'')}</h3><p class="small">${esc(items[0].categoryTipAr||'')}</p></div>`:'')+
items.map(p=>`<div class="card"><p class="en">${esc(p.item||p.text||p.pair||p.sentence||'')}</p>
<p class="small">${esc(p.tipAr||p.tip||p.note||'')}</p><p class="en small">${esc(p.practice||'')}</p><button class="ghost" aria-label="Listen" data-say="${esc(p.item||p.practice||'')}">${ICO.speaker}</button></div>`).join('');
document.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>speak(b.dataset.say))}
function tabWriting(){const ws=[...(C.writing||[]).filter(x=>x.level===curLevel),...(C.production||[]).filter(x=>x.level===curLevel)];
body().innerHTML=ws.map((w,i)=>`<div class="card"><h3>${esc(w.titleAr||w.title||w.kind||t('إنتاج','Production'))}</h3><p>${esc(w.promptAr||w.prompt||w.instruction||'')}</p>${w.prompt&&w.promptAr?`<p class="en small">${esc(w.prompt)}</p>`:''}${w.length?`<p class="small muted">${esc(w.length)}</p>`:''}${(w.checklist||[]).map(c=>`<p class="small">☐ ${esc(c)}</p>`).join('')}
${w.model?`<details><summary>${t('نموذج إجابة','Model answer')}</summary><p class="en">${esc(w.model)}</p></details>`:''}
<textarea id="wr${i}" placeholder="${t('اكتب هنا…','Write here…')}"></textarea>
<p><button class="btn" data-save="${i}">${t('احفظ في أرشيفي','Save to my archive')}</button></p></div>`).join('')||emptyMsg();
document.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>{const v=$('#wr'+b.dataset.save).value.trim();if(v.length<15)return alert(t('اكتب أكتر شوية الأول','Write a bit more first'));
S.writing.push({date:today(),kind:'writing '+curLevel,text:v});S.prod++;learn(1);save();b.innerHTML=ICO.check})}
function tabConversation(){const ts=(C.conversation||[]).filter(x=>x.level===curLevel);
body().innerHTML=ts.map(x=>`<div class="card"><h3>${esc(x.titleAr||x.title||'')}</h3>${x.titleAr&&x.title?`<p class="en muted">${esc(x.title)}</p>`:''}
${(x.questions||[]).map(q=>`<p class="en">${esc(q)}</p>`).join('')}
${(x.phrases||[]).length?(x.phrases||[]).map((p,i)=>`<p class="en">${esc(p)} <span class="muted">— ${esc((x.phraseAr||[])[i]||'')}</span></p>`).join(''):(x.phraseAr||[]).map(p=>`<p>${esc(p)}</p>`).join('')}</div>`).join('')||emptyMsg()}
function tabExams(){const ex=(C.miniexams||[]).filter(x=>x.level===curLevel);
body().innerHTML=`<p class="muted">${t('تقدير تدريبي داخلي، مش درجة IELTS أو TOEFL رسمية.','Internal training estimate, not an official IELTS/TOEFL score.')}</p>`+
(ex.length?ex.map((x,i)=>`<div class="card"><h3>${esc(x.title||'')}</h3><p class="en">${esc((x.reading&&x.reading.passage)||x.reading||x.text||'')}</p>
<button class="btn" data-ex="${i}">${t('ابدأ الأسئلة','Start questions')}</button></div>`).join('')
:`<div class="card">${t('الامتحانات المصغرة من B1 إلى C2. اختار مستوى من دول.','Mini-exams run B1–C2. Pick one of those levels.')}</div>`);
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
const EXTRA_AR={'كنت':{en:'was',ar:'كنت',ipa:'/wʌz/'},'كان':{en:'was',ar:'كان',ipa:'/wʌz/'},'كانت':{en:'was',ar:'كانت',ipa:'/wʌz/'},'كنا':{en:'were',ar:'كنا',ipa:'/wɜːr/'},'كانوا':{en:'were',ar:'كانوا',ipa:'/wɜːr/'},'بالامس':{en:'yesterday',ar:'بالأمس',ipa:'/ˈjestərdeɪ/'},'امبارح':{en:'yesterday',ar:'امبارح',ipa:'/ˈjestərdeɪ/'},'دلوقتي':{en:'now',ar:'دلوقتي',ipa:'/naʊ/'},'بكره':{en:'tomorrow',ar:'بكره',ipa:'/təˈmɑːroʊ/'},'غدا':{en:'tomorrow',ar:'غدًا',ipa:'/təˈmɑːroʊ/'},'النهارده':{en:'today',ar:'النهارده',ipa:'/təˈdeɪ/'},'اوي':{en:'very',ar:'أوي',ipa:'/ˈveri/'},'قوي':{en:'very',ar:'قوي',ipa:'/ˈveri/'},'مش':{en:'not',ar:'مش',ipa:'/nɑːt/'},'عشان':{en:'because',ar:'عشان',ipa:'/bɪˈkʌz/'},'لما':{en:'when',ar:'لما',ipa:'/wen/'},'ازاي':{en:'how',ar:'إزاي',ipa:'/haʊ/'},'ليه':{en:'why',ar:'ليه',ipa:'/waɪ/'},'فين':{en:'where',ar:'فين',ipa:'/wer/'},'امتي':{en:'when',ar:'إمتى',ipa:'/wen/'},'مين':{en:'who',ar:'مين',ipa:'/huː/'},'ايه':{en:'what',ar:'إيه',ipa:'/wʌt/'},'احنا':{en:'we',ar:'إحنا',ipa:'/wiː/'},'انت':{en:'you',ar:'إنت',ipa:'/juː/'},'انتي':{en:'you',ar:'إنتي',ipa:'/juː/'},'انتو':{en:'you',ar:'إنتو',ipa:'/juː/'},'هما':{en:'they',ar:'هما',ipa:'/ðeɪ/'},'تعبان':{en:'tired',ar:'تعبان',ipa:'/ˈtaɪərd/'},'تعبانه':{en:'tired',ar:'تعبانة',ipa:'/ˈtaɪərd/'},'مبسوط':{en:'happy',ar:'مبسوط',ipa:'/ˈhæpi/'},'زعلان':{en:'sad',ar:'زعلان',ipa:'/sæd/'},'جعان':{en:'hungry',ar:'جعان',ipa:'/ˈhʌŋɡri/'},'عطشان':{en:'thirsty',ar:'عطشان',ipa:'/ˈθɜːrsti/'},'عاوز':{en:'want',ar:'عاوز',ipa:''},'كده':{en:'like this',ar:'كده',ipa:''},'خالص':{en:'at all / completely',ar:'خالص',ipa:''},'شويه':{en:'a little',ar:'شوية',ipa:''},'حبه':{en:'a little bit',ar:'حبة',ipa:''},'جدع':{en:'a good man / brave',ar:'جدع',ipa:''},'صاحب':{en:'friend',ar:'صاحب',ipa:''},'حبيبي':{en:'my dear',ar:'حبيبي',ipa:''},'يا عم':{en:'hey man',ar:'يا عم',ipa:''},'معلش':{en:'sorry / never mind',ar:'معلش',ipa:''},'ماشي':{en:'okay',ar:'ماشي',ipa:''},'تمام':{en:'perfect / okay',ar:'تمام',ipa:''},'حاضر':{en:'okay / present',ar:'حاضر',ipa:''},'عادي':{en:'normal / ordinary',ar:'عادي',ipa:''},'براحتك':{en:'as you like',ar:'براحتك',ipa:''},'سيبك':{en:'forget it',ar:'سيبك',ipa:''},'فكك':{en:'forget it / let it go',ar:'فكك',ipa:''},'خلاص':{en:'enough / done',ar:'خلاص',ipa:''},'يلا':{en:'lets go',ar:'يلا',ipa:''},'استني':{en:'wait',ar:'استنى',ipa:''},'تعالي':{en:'come',ar:'تعالى',ipa:''},'روح':{en:'go',ar:'روح',ipa:''},'اجري':{en:'run',ar:'اجري',ipa:''},'بص':{en:'look',ar:'بص',ipa:''},'شوف':{en:'see / look',ar:'شوف',ipa:''},'اسمع':{en:'listen',ar:'اسمع',ipa:''},'قول':{en:'say / tell',ar:'قول',ipa:''},'عارف':{en:'know',ar:'عارف',ipa:''},'فاهم':{en:'understand',ar:'فاهم',ipa:''},'مش عارف':{en:'do not know',ar:'مش عارف',ipa:''},'كام':{en:'how many / how much',ar:'كام',ipa:''},'بكام':{en:'how much does it cost',ar:'بكام',ipa:''},'غالي':{en:'expensive',ar:'غالي',ipa:''},'رخيص':{en:'cheap',ar:'رخيص',ipa:''},'فلوس':{en:'money',ar:'فلوس',ipa:''},'جنيه':{en:'Egyptian pound',ar:'جنيه',ipa:''},'قرش':{en:'piastre',ar:'قرش',ipa:''},'اكل':{en:'food / eat',ar:'أكل',ipa:''},'شرب':{en:'drink',ar:'شرب',ipa:''},'عيش':{en:'bread',ar:'عيش',ipa:''},'فول':{en:'fava beans',ar:'فول',ipa:''},'طعميه':{en:'falafel',ar:'طعمية',ipa:''},'كشري':{en:'koshari',ar:'كشري',ipa:''},'شاي':{en:'tea',ar:'شاي',ipa:''},'قهوه':{en:'coffee',ar:'قهوة',ipa:''},'سكر':{en:'sugar',ar:'سكر',ipa:''},'ميه':{en:'water',ar:'مية',ipa:''},'بيت':{en:'house / home',ar:'بيت',ipa:''},'شارع':{en:'street',ar:'شارع',ipa:''},'حاره':{en:'alley',ar:'حارة',ipa:''},'عربيه':{en:'car',ar:'عربية',ipa:''},'مواصلات':{en:'transportation',ar:'مواصلات',ipa:''},'ميكروباص':{en:'minibus',ar:'ميكروباص',ipa:''},'توكتوك':{en:'tuk-tuk',ar:'توكتوك',ipa:''},'شغل':{en:'work',ar:'شغل',ipa:''},'مدرسه':{en:'school',ar:'مدرسة',ipa:''},'درس':{en:'lesson',ar:'درس',ipa:''},'مذاكره':{en:'studying',ar:'مذاكرة',ipa:''},'امتحان':{en:'exam',ar:'امتحان',ipa:''},'نجاح':{en:'success',ar:'نجاح',ipa:''},'تعب':{en:'tiredness / effort',ar:'تعب',ipa:''},'نوم':{en:'sleep',ar:'نوم',ipa:''},'صحيان':{en:'waking up',ar:'صحيان',ipa:''},'زهقان':{en:'bored / fed up',ar:'زهقان',ipa:''},'خايف':{en:'afraid',ar:'خايف',ipa:''},'قلقان':{en:'worried',ar:'قلقان',ipa:''},'حلو':{en:'nice / sweet',ar:'حلو',ipa:''},'وحش':{en:'bad / ugly',ar:'وحش',ipa:''},'جميل':{en:'beautiful',ar:'جميل',ipa:''},'جامد':{en:'awesome / solid',ar:'جامد',ipa:''},'تقيل':{en:'heavy',ar:'تقيل',ipa:''},'خفيف':{en:'light',ar:'خفيف',ipa:''},'سريع':{en:'fast',ar:'سريع',ipa:''},'بطيء':{en:'slow',ar:'بطيء',ipa:''},'قريب':{en:'near / close',ar:'قريب',ipa:''},'بعيد':{en:'far',ar:'بعيد',ipa:''},'فوق':{en:'above / up',ar:'فوق',ipa:''},'تحت':{en:'below / under',ar:'تحت',ipa:''},'جنب':{en:'beside / next to',ar:'جنب',ipa:''},'قدام':{en:'in front of',ar:'قدام',ipa:''},'ورا':{en:'behind',ar:'ورا',ipa:''},'بره':{en:'outside',ar:'بره',ipa:''},'جوه':{en:'inside',ar:'جوه',ipa:''},'هنا':{en:'here',ar:'هنا',ipa:''},'هناك':{en:'there',ar:'هناك',ipa:''},'مع السلامه':{en:'goodbye',ar:'مع السلامة',ipa:''},'يايس':{en:'desperate',ar:'يائس',ipa:''},'متفايل':{en:'optimistic',ar:'متفائل',ipa:''},'متشايم':{en:'pessimistic',ar:'متشائم',ipa:''},'وحيد':{en:'lonely',ar:'وحيد',ipa:''},'مكسور الخاطر':{en:'heartbroken',ar:'مكسور الخاطر',ipa:''},'قلبه واجعه':{en:'his heart aches',ar:'قلبه واجعه',ipa:''},'دماغه مشغوله':{en:'his mind is busy',ar:'دماغه مشغولة',ipa:''},'مصدوم':{en:'shocked',ar:'مصدوم',ipa:''},'عينه مدمعه':{en:'his eyes are teary',ar:'عينه مدمعة',ipa:''},'بيضحك من قلبه':{en:'laughing from his heart',ar:'بيضحك من قلبه',ipa:''},'نفسه مفتوحه':{en:'has an appetite',ar:'نفسه مفتوحة',ipa:''},'مالهوش نفس':{en:'has no appetite',ar:'مالهوش نفس',ipa:''},'حاسس بالذنب':{en:'feeling guilty',ar:'حاسس بالذنب',ipa:''},'ندمان':{en:'regretful',ar:'ندمان',ipa:''},'الصبح':{en:'morning',ar:'الصبح',ipa:''},'الضهر':{en:'noon',ar:'الضهر',ipa:''},'العصر':{en:'afternoon',ar:'العصر',ipa:''},'المغرب':{en:'sunset',ar:'المغرب',ipa:''},'العشا':{en:'evening',ar:'العشا',ipa:''},'بالليل':{en:'at night',ar:'بالليل',ipa:''},'الفجر':{en:'dawn',ar:'الفجر',ipa:''},'الشروق':{en:'sunrise',ar:'الشروق',ipa:''},'الغروب':{en:'sunset',ar:'الغروب',ipa:''},'بدري':{en:'early',ar:'بدري',ipa:''},'متاخر':{en:'late',ar:'متأخر',ipa:''},'اسبوع':{en:'week',ar:'أسبوع',ipa:''},'شهر':{en:'month',ar:'شهر',ipa:''},'سنه':{en:'year',ar:'سنة',ipa:''},'ساعه':{en:'hour / clock',ar:'ساعة',ipa:''},'دقيقه':{en:'minute',ar:'دقيقة',ipa:''},'ثانيه':{en:'second',ar:'ثانية',ipa:''},'لحظه':{en:'moment',ar:'لحظة',ipa:''},'يوم':{en:'day',ar:'يوم',ipa:''},'يومين':{en:'two days',ar:'يومين',ipa:''},'اسبوعين':{en:'two weeks',ar:'أسبوعين',ipa:''},'شهرين':{en:'two months',ar:'شهرين',ipa:''},'سنتين':{en:'two years',ar:'سنتين',ipa:''},'نص الليل':{en:'midnight',ar:'نص الليل',ipa:''},'اخر الليل':{en:'late night',ar:'آخر الليل',ipa:''},'اول النهار':{en:'early morning',ar:'أول النهار',ipa:''},'اخر النهار':{en:'end of the day',ar:'آخر النهار',ipa:''},'دهر':{en:'a long time',ar:'دهر',ipa:''},'زمن':{en:'time / era',ar:'زمن',ipa:''},'حر':{en:'heat / hot',ar:'حر',ipa:''},'برد':{en:'cold',ar:'برد',ipa:''},'سقعه':{en:'freezing cold',ar:'سقعة',ipa:''},'دفا':{en:'warmth',ar:'دفا',ipa:''},'رطوبه':{en:'humidity',ar:'رطوبة',ipa:''},'مطر':{en:'rain',ar:'مطر',ipa:''},'سحاب':{en:'clouds',ar:'سحاب',ipa:''},'غيوم':{en:'clouds',ar:'غيوم',ipa:''},'رعد':{en:'thunder',ar:'رعد',ipa:''},'برق':{en:'lightning',ar:'برق',ipa:''},'رياح':{en:'wind',ar:'رياح',ipa:''},'نسمه':{en:'breeze',ar:'نسمة',ipa:''},'عاصفه':{en:'storm',ar:'عاصفة',ipa:''},'شبوره':{en:'fog',ar:'شبورة',ipa:''},'ضباب':{en:'fog',ar:'ضباب',ipa:''},'تلج':{en:'snow / ice',ar:'تلج',ipa:''},'صقيع':{en:'frost',ar:'صقيع',ipa:''},'رذاذ':{en:'drizzle',ar:'رذاذ',ipa:''},'سيول':{en:'floods',ar:'سيول',ipa:''},'نوه':{en:'storm',ar:'نوة',ipa:''},'خماسين':{en:'hot dusty wind',ar:'خماسين',ipa:''},'زعابيب':{en:'dust storms',ar:'زعابيب',ipa:''},'كتمه':{en:'stuffy air',ar:'كتمة',ipa:''},'طراوه':{en:'cool fresh air',ar:'طراوة',ipa:''},'احمر':{en:'red',ar:'أحمر',ipa:''},'ازرق':{en:'blue',ar:'أزرق',ipa:''},'اخضر':{en:'green',ar:'أخضر',ipa:''},'اصفر':{en:'yellow',ar:'أصفر',ipa:''},'ابيض':{en:'white',ar:'أبيض',ipa:''},'اسود':{en:'black',ar:'أسود',ipa:''},'بني':{en:'brown',ar:'بني',ipa:''},'رمادي':{en:'gray',ar:'رمادي',ipa:''},'برتقالي':{en:'orange',ar:'برتقالي',ipa:''},'بنفسجي':{en:'purple',ar:'بنفسجي',ipa:''},'وردي':{en:'pink',ar:'وردي',ipa:''},'دهبي':{en:'golden',ar:'دهبي',ipa:''},'فضي':{en:'silver',ar:'فضي',ipa:''},'بيج':{en:'beige',ar:'بيج',ipa:''},'كحلي':{en:'navy blue',ar:'كحلي',ipa:''},'لبني':{en:'light blue',ar:'لبني',ipa:''},'زيتوني':{en:'olive',ar:'زيتوني',ipa:''},'عنابي':{en:'burgundy',ar:'عنابي',ipa:''},'تركوازي':{en:'turquoise',ar:'تركوازي',ipa:''},'موف':{en:'mauve',ar:'موف',ipa:''},'واحد':{en:'one',ar:'واحد',ipa:''},'اتنين':{en:'two',ar:'اتنين',ipa:''},'تلاته':{en:'three',ar:'تلاتة',ipa:''},'اربعه':{en:'four',ar:'أربعة',ipa:''},'خمسه':{en:'five',ar:'خمسة',ipa:''},'سته':{en:'six',ar:'ستة',ipa:''},'سبعه':{en:'seven',ar:'سبعة',ipa:''},'تمانيه':{en:'eight',ar:'تمانية',ipa:''},'تسعه':{en:'nine',ar:'تسعة',ipa:''},'عشره':{en:'ten',ar:'عشرة',ipa:''},'حداشر':{en:'eleven',ar:'حداشر',ipa:''},'اتناشر':{en:'twelve',ar:'اتناشر',ipa:''},'تلتاشر':{en:'thirteen',ar:'تلتاشر',ipa:''},'اربعتاشر':{en:'fourteen',ar:'أربعتاشر',ipa:''},'خمستاشر':{en:'fifteen',ar:'خمستاشر',ipa:''},'ستاشر':{en:'sixteen',ar:'ستاشر',ipa:''},'سبعتاشر':{en:'seventeen',ar:'سبعتاشر',ipa:''},'تمنتاشر':{en:'eighteen',ar:'تمنتاشر',ipa:''},'تسعتاشر':{en:'nineteen',ar:'تسعتاشر',ipa:''},'عشرين':{en:'twenty',ar:'عشرين',ipa:''},'تلاتين':{en:'thirty',ar:'تلاتين',ipa:''},'اربعين':{en:'forty',ar:'أربعين',ipa:''},'خمسين':{en:'fifty',ar:'خمسين',ipa:''},'ستين':{en:'sixty',ar:'ستين',ipa:''},'سبعين':{en:'seventy',ar:'سبعين',ipa:''},'تمانين':{en:'eighty',ar:'تمانين',ipa:''},'تسعين':{en:'ninety',ar:'تسعين',ipa:''},'متين':{en:'two hundred',ar:'متين',ipa:''},'الف':{en:'thousand',ar:'ألف',ipa:''},'مليون':{en:'million',ar:'مليون',ipa:''},'بحيره':{en:'lake',ar:'بحيرة',ipa:''},'جبل':{en:'mountain',ar:'جبل',ipa:''},'صحرا':{en:'desert',ar:'صحرا',ipa:''},'وادي':{en:'valley',ar:'وادي',ipa:''},'شجره':{en:'tree',ar:'شجرة',ipa:''},'نخله':{en:'palm tree',ar:'نخلة',ipa:''},'ورده':{en:'rose',ar:'وردة',ipa:''},'زرع':{en:'crops',ar:'زرع',ipa:''},'ارض':{en:'land / earth',ar:'أرض',ipa:''},'سما':{en:'sky',ar:'سما',ipa:''},'قمر':{en:'moon',ar:'قمر',ipa:''},'نجوم':{en:'stars',ar:'نجوم',ipa:''},'هلال':{en:'crescent',ar:'هلال',ipa:''},'رمل':{en:'sand',ar:'رمل',ipa:''},'حجر':{en:'stone',ar:'حجر',ipa:''},'غابه':{en:'forest',ar:'غابة',ipa:''},'جزيره':{en:'island',ar:'جزيرة',ipa:''},'شط':{en:'shore',ar:'شط',ipa:''},'موجه':{en:'wave',ar:'موجة',ipa:''},'صخره':{en:'rock',ar:'صخرة',ipa:''},'كلب':{en:'dog',ar:'كلب',ipa:''},'قطه':{en:'cat',ar:'قطة',ipa:''},'حصان':{en:'horse',ar:'حصان',ipa:''},'حمار':{en:'donkey',ar:'حمار',ipa:''},'بقره':{en:'cow',ar:'بقرة',ipa:''},'جاموسه':{en:'buffalo',ar:'جاموسة',ipa:''},'خروف':{en:'sheep',ar:'خروف',ipa:''},'معزه':{en:'goat',ar:'معزة',ipa:''},'جمل':{en:'camel',ar:'جمل',ipa:''},'ارنب':{en:'rabbit',ar:'أرنب',ipa:''},'فرخه':{en:'chicken',ar:'فرخة',ipa:''},'بطه':{en:'duck',ar:'بطة',ipa:''},'وزه':{en:'goose',ar:'وزة',ipa:''},'حمامه':{en:'pigeon',ar:'حمامة',ipa:''},'عصفور':{en:'bird',ar:'عصفور',ipa:''},'غراب':{en:'crow',ar:'غراب',ipa:''},'بومه':{en:'owl',ar:'بومة',ipa:''},'تعلب':{en:'fox',ar:'تعلب',ipa:''},'ديب':{en:'wolf',ar:'ديب',ipa:''},'اسد':{en:'lion',ar:'أسد',ipa:''},'نمر':{en:'tiger',ar:'نمر',ipa:''},'قرد':{en:'monkey',ar:'قرد',ipa:''},'فيل':{en:'elephant',ar:'فيل',ipa:''},'سمكه':{en:'fish',ar:'سمكة',ipa:''},'سلحفاه':{en:'turtle',ar:'سلحفاة',ipa:''},'نحله':{en:'bee',ar:'نحلة',ipa:''},'نمله':{en:'ant',ar:'نملة',ipa:''},'عنكبوت':{en:'spider',ar:'عنكبوت',ipa:''},'فراشه':{en:'butterfly',ar:'فراشة',ipa:''},'دبانه':{en:'fly',ar:'دبانة',ipa:''},'ناموسه':{en:'mosquito',ar:'ناموسة',ipa:''},'كشكول':{en:'notebook',ar:'كشكول',ipa:''},'كراسه':{en:'copybook',ar:'كراسة',ipa:''},'قلم رصاص':{en:'pencil',ar:'قلم رصاص',ipa:''},'استيكه':{en:'eraser',ar:'أستيكة',ipa:''},'برايه':{en:'sharpener',ar:'براية',ipa:''},'مسطره':{en:'ruler',ar:'مسطرة',ipa:''},'شنطه الضهر':{en:'backpack',ar:'شنطة الضهر',ipa:''},'جدول الحصص':{en:'class schedule',ar:'جدول الحصص',ipa:''},'واجب':{en:'homework',ar:'واجب',ipa:''},'مراجعه اخيره':{en:'final revision',ar:'مراجعة أخيرة',ipa:''},'تلخيص':{en:'summary',ar:'تلخيص',ipa:''},'خرايط ذهنيه':{en:'mind maps',ar:'خرايط ذهنية',ipa:''},'اسيله اختيار من متعدد':{en:'multiple choice questions',ar:'أسئلة اختيار من متعدد',ipa:''},'بنك اسيله':{en:'question bank',ar:'بنك أسئلة',ipa:''},'نموذج اجابه':{en:'answer key',ar:'نموذج إجابة',ipa:''},'درجات اعمال السنه':{en:'coursework grades',ar:'درجات أعمال السنة',ipa:''},'مجموع كلي':{en:'total score',ar:'مجموع كلي',ipa:''},'تنسيق الجامعات':{en:'university admission coordination',ar:'تنسيق الجامعات',ipa:''},'كليه قمه':{en:'top faculty',ar:'كلية قمة',ipa:''},'معهد عالي':{en:'higher institute',ar:'معهد عالي',ipa:''},'دبلومه':{en:'diploma',ar:'دبلومة',ipa:''},'كورس تقويه':{en:'remedial course',ar:'كورس تقوية',ipa:''},'محاضره':{en:'lecture',ar:'محاضرة',ipa:''},'سكشن':{en:'section',ar:'سكشن',ipa:''},'معمل':{en:'lab',ar:'معمل',ipa:''},'بحث علمي':{en:'scientific research',ar:'بحث علمي',ipa:''},'مشروع تخرج':{en:'graduation project',ar:'مشروع تخرج',ipa:''},'مناقشه رساله':{en:'thesis defense',ar:'مناقشة رسالة',ipa:''},'شهاده تقدير':{en:'certificate of appreciation',ar:'شهادة تقدير',ipa:''},'لوحه شرف':{en:'honor board',ar:'لوحة شرف',ipa:''},'اوايل الطلبه':{en:'top students',ar:'أوائل الطلبة',ipa:''},'غياب وحضور':{en:'attendance',ar:'غياب وحضور',ipa:''},'انذار بالفصل':{en:'expulsion warning',ar:'إنذار بالفصل',ipa:''},'فصل دراسي':{en:'semester',ar:'فصل دراسي',ipa:''},'اجازه نص السنه':{en:'mid-year break',ar:'إجازة نص السنة',ipa:''},'موبايل':{en:'mobile phone',ar:'موبايل',ipa:''},'تابلت':{en:'tablet',ar:'تابلت',ipa:''},'لابتوب':{en:'laptop',ar:'لابتوب',ipa:''},'شاحن':{en:'charger',ar:'شاحن',ipa:''},'سماعه بلوتوث':{en:'bluetooth headset',ar:'سماعة بلوتوث',ipa:''},'باور بانك':{en:'power bank',ar:'باور بانك',ipa:''},'واي فاي':{en:'wifi',ar:'واي فاي',ipa:''},'راوتر':{en:'router',ar:'راوتر',ipa:''},'باقه نت':{en:'internet bundle',ar:'باقة نت',ipa:''},'شريحه اتصال':{en:'SIM card',ar:'شريحة اتصال',ipa:''},'كارت ميموري':{en:'memory card',ar:'كارت ميموري',ipa:''},'فلاشه':{en:'USB flash drive',ar:'فلاشة',ipa:''},'هارد خارجي':{en:'external hard drive',ar:'هارد خارجي',ipa:''},'كيبورد':{en:'keyboard',ar:'كيبورد',ipa:''},'ماوس':{en:'mouse',ar:'ماوس',ipa:''},'شاشه لمس':{en:'touchscreen',ar:'شاشة لمس',ipa:''},'كاميرا اماميه':{en:'front camera',ar:'كاميرا أمامية',ipa:''},'قفل الشاشه':{en:'screen lock',ar:'قفل الشاشة',ipa:''},'فتح بالوش':{en:'face unlock',ar:'فتح بالوش',ipa:''},'تحديث نظام':{en:'system update',ar:'تحديث نظام',ipa:''},'اعاده تشغيل':{en:'restart',ar:'إعادة تشغيل',ipa:''},'وضع الطيران':{en:'airplane mode',ar:'وضع الطيران',ipa:''},'اشعارات':{en:'notifications',ar:'إشعارات',ipa:''},'تطبيق':{en:'app',ar:'تطبيق',ipa:''},'تحميل':{en:'download',ar:'تحميل',ipa:''},'رفع ملفات':{en:'file upload',ar:'رفع ملفات',ipa:''},'نسخه احتياطيه':{en:'backup',ar:'نسخة احتياطية',ipa:''},'كلمه سر':{en:'password',ar:'كلمة سر',ipa:''},'حساب شخصي':{en:'personal account',ar:'حساب شخصي',ipa:''},'صفحه رييسيه':{en:'homepage',ar:'صفحة رئيسية',ipa:''},'رابط':{en:'link',ar:'رابط',ipa:''},'بحث علي النت':{en:'internet search',ar:'بحث على النت',ipa:''},'بث مباشر':{en:'live stream',ar:'بث مباشر',ipa:''},'مكالمه فيديو':{en:'video call',ar:'مكالمة فيديو',ipa:''},'كوره قدم':{en:'football',ar:'كورة قدم',ipa:''},'جون':{en:'goal',ar:'جون',ipa:''},'ضربه جزاء':{en:'penalty kick',ar:'ضربة جزاء',ipa:''},'ركنيه':{en:'corner kick',ar:'ركنية',ipa:''},'اوفسايد':{en:'offside',ar:'أوفسايد',ipa:''},'حكم ساحه':{en:'referee',ar:'حكم ساحة',ipa:''},'كارت اصفر':{en:'yellow card',ar:'كارت أصفر',ipa:''},'كارت احمر':{en:'red card',ar:'كارت أحمر',ipa:''},'تبديل':{en:'substitution',ar:'تبديل',ipa:''},'تشكيله اساسيه':{en:'starting lineup',ar:'تشكيلة أساسية',ipa:''},'دكه احتياطي':{en:'substitutes bench',ar:'دكة احتياطي',ipa:''},'ملعب خماسي':{en:'five-a-side pitch',ar:'ملعب خماسي',ipa:''}};
function dictMaps(){const en=new Map(),arM=new Map();
const addAr=(key,d)=>{const k=normAr(key);if(k&&!arM.has(k))arM.set(k,d)};
for(const d of C.dictionary||[]){if(d.en)en.set(d.en.toLowerCase(),d);
const ars=[d.ar,...(d.aliasesAr||[])].filter(Boolean);
for(const a of ars)for(const part of String(a).replace(/★/g,'').split(/[؛/]/).map(x=>x.trim()).filter(Boolean)){addAr(part,d);
const np=normAr(part);if(/^ي/.test(np)&&np.length>2&&!np.includes(' ')){const stem=np.slice(1);addAr(stem,d);addAr('ا'+stem,d);addAr('ت'+stem,d);addAr('ن'+stem,d)}}}
for(const w of C.words){if(!en.has(w.word))en.set(w.word,{en:w.word,ar:w.meaning,ipa:w.ipa,example:w.example});
if(w.meaning)for(const part of String(w.meaning).replace(/★/g,'').split(/[؛/]/).map(x=>x.trim()).filter(Boolean))addAr(part,{en:w.word,ar:w.meaning,ipa:w.ipa})}
for(const[k,d]of Object.entries(EXTRA_AR))arM.set(normAr(k),d);
return{en,arM}}
function translator(){app.innerHTML=`<h1>${t('المترجم','Translator')}</h1>
<p class="muted">${t('ترجمة قاموسية كلمة كلمة للفهم، مش ترجمة مصقولة. الكلمة غير الموجودة بتتميز بوضوح ومش بنخمنها.','Dictionary word-by-word gloss for understanding, not polished translation. Unknown words are marked, never guessed.')}</p>
<div class="card"><label>${t('اكتب عربي أو إنجليزي','Type Arabic or English')}</label>
<textarea id="trIn" placeholder="أنا عايز أتعلم إنجليزي كل يوم"></textarea>
<p><button class="btn" id="trGo">${t('ترجم','Translate')}</button></p><div id="trOut"></div></div>
<div class="card"><h2>${t('قاموسي الشخصي','My dictionary')}</h2><div id="savedList">${S.saved.map(s=>`<p><span class="en">${esc(s.en)}</span> — ${esc(s.ar)}</p>`).join('')||('<p class="muted">'+t('لسه فاضي.','Still empty.')+'</p>')}</div></div>`;
$('#trGo').onclick=()=>{const v=$('#trIn').value.trim();if(!v)return;const{en,arM}=dictMaps();const isAr=/[\u0600-\u06FF]/.test(v);
let parts=[],found=[];
if(isAr){const toks=v.replace(/[.,!?؟،؛:"]/g,' ').split(/\s+/).filter(Boolean);let i=0;
while(i<toks.length){let matched=false;
for(let n=Math.min(3,toks.length-i);n>=1;n--){const phrase=normAr(toks.slice(i,i+n).join(' '));
if(arM.has(phrase)){const d=arM.get(phrase);parts.push(d.en);found.push(d);i+=n;matched=true;break}}
if(matched)continue;
let tok=toks[i],nt=normAr(tok),hit=null,prefix='';
for(const[p,gl]of[['هن','will '],['هت','will '],['هي','will '],['ها','will '],['بال',''],['لل','to/for the '],['وال','and the '],['و','and '],['ف','so '],['ب','with '],['ل','to '],['ال','the ']]){
if(nt.startsWith(p)&&nt.length>p.length+1&&arM.has(nt.slice(p.length))){hit=arM.get(nt.slice(p.length));prefix=gl;break}}
if(hit){parts.push(prefix+hit.en);found.push(hit)}else parts.push('«'+tok+' '+t('غير موجودة في القاموس بعد','not in dictionary yet')+'»');
i++}}
else{let rest=' '+v.toLowerCase().replace(/[^a-z' -]/g,' ').replace(/\s+/g,' ').trim()+' ';
const phraseKeys=[...en.keys()].filter(k=>k.includes(' ')).sort((a,b)=>b.length-a.length);
while(rest.trim()){const pk=phraseKeys.find(k=>rest.startsWith(' '+k+' '));
if(pk){const d=en.get(pk);parts.push(d.ar);found.push(d);rest=' '+rest.slice(pk.length+2);continue}
const tok=rest.trim().split(' ')[0];
let d=en.get(tok)||en.get(tok.replace(/ies$/,'y'))||en.get(tok.replace(/(ed|ing|es|s)$/,''));
if(d){parts.push(d.ar);found.push(d)}else parts.push('«'+tok+' '+t('غير موجودة في القاموس بعد','not in dictionary yet')+'»');
rest=' '+rest.trim().slice(tok.length).trim()+' '}}
$('#trOut').innerHTML=`<p style="font-size:1.25rem" class="${isAr?'en':''}">${esc(parts.join(' '))}</p>
${found.slice(0,8).map(d=>`<p><span class="en"><b>${esc(d.en)}</b> ${esc(d.ipa||'')}</span> — ${esc(d.ar)}
<button class="ghost" aria-label="Listen" data-say="${esc(d.en)}">${ICO.speaker}</button>
<button class="ghost" data-savew="${esc(d.en)}">${t('احفظ','Save')}</button></p>`).join('')}`;
document.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>speak(b.dataset.say));
document.querySelectorAll('[data-savew]').forEach(b=>b.onclick=()=>{const d=en.get(b.dataset.savew.toLowerCase())||found.find(x=>x.en===b.dataset.savew);
if(d&&!S.saved.some(s=>s.en===d.en)){S.saved.push({en:d.en,ar:d.ar});schedule(d.en,true,false);save();translator()}})};}
const RULES=[[/\b(She|He|It) (happy|sad|tired|ready|hungry|angry|busy|kind|funny)\b/i,'$1 is $2','الإنجليزي لازم is قبل الصفة: She is happy.'],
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
[/\bmarried with\b/i,'married to','married بتاخد to.']];
function assistant(){app.innerHTML=`<h1>${t('المساعد','Assistant')}</h1>
<p class="muted">${t('مساعد بقواعد وقاموس بيشرح بمصري بسيط وبيصحح أنماط الأخطاء الشائعة — مش ذكاء اصطناعي حي ومش بديل عن مدرس.','A rule-and-dictionary assistant explaining in simple Egyptian Arabic and correcting common error patterns — not live AI and not a teacher replacement.')}</p>
<div class="card"><label>${t('اكتب جملة إنجليزي للتصحيح، أو اسأل عن قاعدة','Write an English sentence to correct, or ask about a grammar point')}</label>
<textarea id="asIn" placeholder="I am agree and I want learn English"></textarea>
<p><button class="btn" id="asGo">${t('صحح / اشرح','Correct / explain')}</button></p><div id="asOut"></div></div>`;
$('#asGo').onclick=()=>{const v=$('#asIn').value.trim();if(!v)return;let out=v,hits=[];
for(const[re,fix,why]of RULES)if(re.test(out)){out=out.replace(re,fix);hits.push(why)}
const g=(C.grammar||[]).find(x=>(x.title||'').toLowerCase().split(/\W+/).some(w=>w.length>3&&v.toLowerCase().includes(w)));
$('#asOut').innerHTML=hits.length?`<p class="en" style="font-size:1.2rem">${esc(out)}</p>${hits.map(h=>`<p>• ${esc(h)}</p>`).join('')}`
:g?`<h3>${esc(g.title)}</h3><p>${esc(g.explain||g.body||'')}</p>`
:`<p>${t('مش لاقي نمط خطأ معروف في الجملة دي، وده مش معناه إنها صح 100%. جرّب جملة تانية أو اسأل عن قاعدة باسمها.','No known error pattern found — that does not guarantee the sentence is perfect. Try another sentence or ask about a grammar point by name.')}</p>`};}
function certRecord(lv){S.certs=S.certs||{};if(!S.certs[lv]){const date=today();
const raw=[lv,date,S.name||'',mastered(lv),S.exitBest[lv]||0,S.prod,S.answers].join('|');
let h=0x811c9dc5;for(let i=0;i<raw.length;i++){h^=raw.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}
S.certs[lv]={date,id:'AK-'+lv+'-'+date.replaceAll('-','')+'-'+h.toString(36).toUpperCase().padStart(6,'0').slice(-6)};save()}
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
'الاسم على الشهادة: '+(S.name||''),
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
function certs(){app.innerHTML=`<h1>${t('الشهادات','Certificates')}</h1>
<p class="muted">${t('شهادة لكل مستوى من A1 إلى C2، وبتتفتح بإتمام حقيقي بس: 72 من 90 كلمة متقنة، و80% على الأقل (48 من 60) في امتحان خروج داخلي على طراز TOEFL من 60 سؤالًا في 75 دقيقة، وإنتاج مكتوب خاص بالمستوى بالحد الأدنى لعدد الكلمات. شهادات إتمام داخلية من AK Language.','One certificate per level A1–C2, unlocked only by real completion: 72/90 mastered words, at least 80% (48/60) on a 60-question, 75-minute TOEFL-style internal exit exam, and level-specific written production meeting the minimum word count. AK Language internal certificates of completion.')}</p>
<label>${t('اسمك على الشهادة','Your name on the certificate')}</label><input id="certName" value="${esc(S.name||'')}" style="max-width:340px">
${LEVELS.map(l=>{const m=mastered(l),units=S.unitsDone.filter(u=>u.startsWith(l)).length,ex=exitState(l),best=S.exitBest[l]||ex.bestScore||0;
const prompt=productionPrompt(l),prod=S.certProd&&S.certProd[l],ok=certUnlocked(l),cool=exitOnCooldown(l);
return `<div class="card cert-card lvl-card-${l} ${ok?'':'locked'}"><h2><span class="level-chip lvl-${l}">${l}</span> ${t('شهادة مستوى','Level certificate')} ${l} ${ok?ICO.medal:ICO.lock}</h2>
<p>${t('كلمات متقنة','Mastered words')}: ${m}/72 · ${t('وحدات منتهية','Units done')}: ${units}/6 · ${t('أفضل اختبار خروج','Best exit test')}: ${best}% · ${t('محاولات الخروج','Exit attempts')}: ${ex.attempts||0}${ex.passedAt?` · ${ICO.check} ${t('ناجح','Passed')} ${ex.passScore}% (${esc(String(ex.passedAt).slice(0,10))})`:''} · ${t('إنتاج المستوى','Level production')}: ${prod?prod.words:0}/${PROD_MIN_WORDS[l]} ${t('كلمة','words')}</p>
${ok?`<button class="btn" data-cert="${l}">${t('اعرض الشهادة','Show certificate')}</button>`
:`<p><button class="btn ghost2" data-exit="${l}" ${cool?'disabled':''}>${t('امتحان خروج المستوى (60 سؤالًا · 75 دقيقة)','Level exit exam (60 questions · 75 min)')}</button></p>
${cool?`<p class="small muted">⏳ ${esc(cooldownText(l))}</p>`:''}
<div class="card"><h3>${t('إنتاج المستوى','Level production')} ${l}</h3>
<p>${esc(prompt?(prompt.promptAr||prompt.prompt):'')}</p>${prompt&&prompt.prompt&&prompt.promptAr?`<p class="en small">${esc(prompt.prompt)}</p>`:''}
<p class="small muted">${t(`الحد الأدنى ${PROD_MIN_WORDS[l]} كلمة إنجليزية. الفحص هنا لعدد الكلمات والإتمام بس، مش تصحيح ذكاء اصطناعي ولا تقييم جودة.`,`Minimum ${PROD_MIN_WORDS[l]} English words. This checks word count and completion only — not AI grading or quality assessment.`)}</p>
<textarea id="certProd-${l}" placeholder="${t('اكتب إنتاجك بالإنجليزية هنا…','Write your production in English here…')}">${esc(prod?prod.text:'')}</textarea>
<p class="small"><span id="certProdCount-${l}">${prod?prod.words:0}</span>/${PROD_MIN_WORDS[l]} ${t('كلمة','words')}${productionDone(l)?' '+ICO.check:''}</p>
<p><button class="btn ghost2" data-prod-save="${l}">${t('احفظ إنتاج المستوى','Save level production')}</button></p></div>`}</div>`}).join('')}
<p class="small"><a href="verify.html">${t('التحقق من شهادة','Verify a certificate')}</a> · <a href="cefr-alignment.html">${t('مواءمة CEFR','CEFR alignment')}</a> · <a href="policies.html">${t('سياسات الشهادات والامتحان','Certificate & exam policies')}</a></p><div id="certBox"></div>`;
$('#certName').oninput=e=>{S.name=e.target.value;if(S.name.trim())S.regDone=true;save();renderProfile()};
document.querySelectorAll('[data-exit]').forEach(b=>b.onclick=()=>exitTest(b.dataset.exit));
document.querySelectorAll('[data-prod-save]').forEach(b=>{const l=b.dataset.prodSave,ta=$('#certProd-'+l);
ta.oninput=()=>{$('#certProdCount-'+l).textContent=countWords(ta.value)};
b.onclick=()=>{const text=ta.value.trim(),words=countWords(text);
if(words<PROD_MIN_WORDS[l])return alert(t(`لسه ${words} كلمة، والحد الأدنى ${PROD_MIN_WORDS[l]} كلمة. كمّل الكتابة الأول.`,`${words} words so far; minimum is ${PROD_MIN_WORDS[l]}. Keep writing first.`));
const first=!productionDone(l),prompt=productionPrompt(l);
S.certProd=S.certProd||{};S.certProd[l]={promptId:prompt?prompt.id:'',prompt:prompt?(prompt.prompt||prompt.promptAr||''):'',text,words,date:today()};
S.writing.push({date:today(),kind:'certificate production '+l,text});
if(first)S.prod++;learn(1);save();certs()}});
document.querySelectorAll('[data-cert]').forEach(b=>b.onclick=()=>{const lv=b.dataset.cert,rec=certRecord(lv);$('#certBox').innerHTML=
`<div class="cert">${certSeal}<div class="cert-body"><p class="muted">AK Language</p><h2>${t('شهادة إتمام مستوى','Certificate of Completion')} ${lv}</h2>
<p style="font-size:1.6rem">${esc(S.name||t('متعلم AK Language','AK Language learner'))}</p>
<p>${esc(rec.date)}</p><p class="small muted">${t('شهادة إتمام داخلية من AK Language','AK Language internal certificate of completion')}</p>
<p class="cert-id" dir="ltr">${t('رقم الشهادة','Certificate ID')}: ${esc(rec.id)}</p>
<div class="cert-qr" aria-label="QR">${certQrSvg(rec.id)}</div>
<p class="small muted">${t('امسح الرمز للتحقق من الشهادة','Scan to verify this certificate')}<br><span dir="ltr">${VERIFY_BASE}?id=${esc(rec.id)}</span></p>
<button class="btn no-print" onclick="window.print()">${t('اطبع / احفظ PDF','Print / save PDF')}</button>
<p class="no-print"><a class="btn ghost2" href="${certRegistrationUrl(lv,rec)}" target="_blank" rel="noopener">${t('طلب تسجيل الشهادة في السجل العام','Request registration in the public registry')}</a></p>
<p class="small muted no-print">${t('التسجيل يدوي بعد مراجعة الطلب. الرابط بيفتح طلبًا عامًا على GitHub ببيانات الشهادة بس — ما تكتبش أي بيانات خاصة تانية زي رقم الهاتف أو العنوان أو صورة بطاقة.','Registration is manual after review. The link opens a public GitHub request with certificate details only — do not add private data such as phone, address, or ID photos.')}</p></div></div>`});}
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
// (b) Sentence recognition: the key is a verbatim sentence of this text; distractors are verbatim
// sentences of other same-level texts, so exactly one option belongs to this text.
const mine=exitSentences(text),others=shuffle(passages.filter(x=>x!==p).flatMap(x=>exitSentences(textOf(x))))
.filter(s=>!text.includes(s));
if(mine.length&&others.length>=3){const key=shuffle(mine)[0];
const opts=shuffle([key,...others.slice(0,3)]);
push({...base,prompt:isReading?'Which sentence appears in the passage?':'Which sentence did you hear?',
options:opts,answer:opts.indexOf(key)})}
// (c) Second sentence-recognition item from a different sentence of the same text.
if(mine.length>1&&others.length>=6){const key=shuffle(mine)[0];
const opts=shuffle([key,...others.slice(3,6)]);
push({...base,prompt:isReading?'Which of these sentences is from the passage?':'Which of these sentences was in the recording?',
options:opts,answer:opts.indexOf(key)})}}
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
<p>${t('امتحان داخلي على طراز TOEFL: 60 سؤالًا في 75 دقيقة — 15 مفردات، و15 قواعد واستخدام، و15 قراءة، و15 استماع. النجاح 80% على الأقل (48 من 60)، ومفيش إظهار للإجابات الصحيحة أو الشرح أثناء الامتحان؛ المراجعة الكاملة بتظهر بعد التسليم بس. عند انتهاء الوقت بيتسلم الامتحان تلقائيًا، والأسئلة اللي ما اتجاوبتش بتتحسب غلط. لو ما نجحتش، الإعادة بعد 12 ساعة.','A TOEFL-style internal exam: 60 questions in 75 minutes — 15 vocabulary, 15 grammar & use, 15 reading, 15 listening. Pass mark 80% (48/60); correct answers and explanations are not shown during the exam; full review appears only after submission. When time runs out the exam submits automatically and unanswered questions count as wrong. If you do not pass, retry opens after 12 hours.')}</p>
<p class="small muted">${t('ده امتحان AK Language الداخلي على طراز TOEFL، ومش درجة TOEFL ولا معادل ليه. الإنتاج الكتابي الخاص بالمستوى شرط منفصل في صفحة الشهادات.','This is AK Language\u2019s internal TOEFL-style exam — not a TOEFL score and not equivalent to TOEFL. Level writing production is a separate requirement on the certificates page.')}</p>
<p class="row"><button class="btn" id="exitStart">${t('ابدأ الامتحان — الوقت هيبدأ دلوقتي','Start the exam — timer starts now')}</button>
<button class="btn ghost2" id="backCerts">${t('ارجع للشهادات','Back to certificates')}</button></p></div>`;
$('#backCerts').onclick=()=>{route='certs';render()};
$('#exitStart').onclick=()=>runExitExam(lv)}
function runExitExam(lv){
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
ex.attempts=(ex.attempts||0)+1;ex.lastAttemptAt=new Date(now).toISOString();ex.lastScore=pct;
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
function progress(){app.innerHTML=`<h1>${t('تقدمي','My progress')}</h1>${statsHTML()}
<div class="card"><h2>${t('بحث شامل','Search everything')}</h2><input id="gSearch" placeholder="${t('كلمة أو معنى أو قاعدة…','Word, meaning or grammar…')}"><div id="gOut"></div></div>
<div class="card"><h2>${t('دفتر الأخطاء','Error notebook')}</h2>
${S.errors.slice(-20).reverse().map(e=>`<p class="small">${esc(e.date)} — <span class="en">${esc(e.q||'')}</span> ${esc(e.note||'')}</p>`).join('')||('<p class="muted">'+t('لسه فاضي.','Still empty.')+'</p>')}</div>
<div class="card"><h2>${t('أرشيف الكتابة والإنتاج','Writing & production archive')}</h2>
${S.writing.slice(-10).reverse().map(w=>`<p class="small">${esc(w.date)} · ${esc(w.kind)}</p><p class="en">${esc(w.text)}</p>`).join('')||('<p class="muted">'+t('لسه فاضي.','Still empty.')+'</p>')}</div>
<div class="card profile-card"><h2>${t('ملفك','Your profile')}</h2>
<div class="photo-pick">${avatarHTML('avatar avatar-lg')}
<label class="btn ghost2 photo-btn">${t('غيّر الصورة','Change photo')}<input id="profPhoto" type="file" accept="image/*" hidden></label>
${S.photo?`<button class="ghost" id="profPhotoRemove" type="button">${t('شيل الصورة','Remove photo')}</button>`:''}</div>
<label for="profName">${t('اسمك','Your name')}</label><input id="profName" maxlength="80" value="${esc(S.name||'')}" style="max-width:340px">
<p class="muted small">${t('الاسم والصورة محفوظين في متصفحك على جهازك فقط، والاسم بيظهر على شهادتك.','Name and photo stay in your browser on this device only; the name appears on your certificate.')}</p></div>
<div class="card"><h2>${t('الإعدادات والبيانات','Settings & data')}</h2>
<label>${t('كلمات في جلسة التدريب (5–20)','Words per practice session (5–20)')}</label>
<input id="capIn" type="number" min="5" max="20" value="${S.settings.cap||10}" style="max-width:120px">
<p class="row"><button class="btn ghost2" id="exportBtn">${t('تصدير تقدمي','Export my progress')}</button>
<label class="btn ghost2" style="cursor:pointer">${t('استيراد','Import')}<input id="importIn" type="file" accept="application/json" hidden></label>
<button class="btn ghost2" id="resetBtn">${t('تصفير التقدم','Reset progress')}</button></p>
<p class="muted small">${t('تقدمك في متصفحك على جهازك فقط؛ التصدير بينقله لجهاز تاني.','Progress lives in your browser on this device; export moves it elsewhere.')}</p></div>`;
$('#gSearch').oninput=e=>{const q=e.target.value.trim().toLowerCase();if(q.length<2)return $('#gOut').innerHTML='';
const hits=[...C.words.filter(w=>w.word.includes(q)||(w.meaning||'').includes(q)).slice(0,8).map(w=>`<p><span class="en"><b>${esc(w.word)}</b></span> (${w.level}) — ${esc(w.meaning)}</p>`),
...(C.grammar||[]).filter(g=>(g.title||'').toLowerCase().includes(q)).slice(0,4).map(g=>`<p>${esc(g.title)} (${g.level})</p>`)];
$('#gOut').innerHTML=hits.join('')||('<p class="muted">'+t('مفيش نتائج.','No results.')+'</p>')};
$('#profName').oninput=e=>{S.name=e.target.value;if(S.name.trim())S.regDone=true;save();renderProfile()};
$('#profPhoto').onchange=e=>readPhoto(e.target.files[0],d=>{if(d===null)return alert(t('الصورة دي ما اتقرتش، جرّب صورة تانية.','That image could not be read; try another.'));if(d){S.photo=d;save();render()}});
const ppr=$('#profPhotoRemove');if(ppr)ppr.onclick=()=>{S.photo='';save();render()};
$('#capIn').onchange=e=>{S.settings.cap=Math.min(20,Math.max(5,+e.target.value||10));save()};
$('#exportBtn').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}));a.download='ak-language-progress.json';a.click()};
$('#importIn').onchange=e=>{const f=e.target.files[0];if(!f)return;f.text().then(txt=>{try{S=sanitize(JSON.parse(txt));save();render()}catch(err){alert(t('ملف غير صالح','Invalid file'))}})};
$('#resetBtn').onclick=()=>{if(confirm(t('تصفير كل تقدمك والرجوع لصفر حقيقي؟','Reset all progress back to honest zero?'))&&confirm(t('متأكد؟','Are you sure?'))){
const lang=S.lang;localStorage.removeItem(KEY);S=load();S.lang=lang;save();route='home';render()}};}
function render(){if(!C)return;document.body.dataset.route=route;renderNav();if(!S.regDone||!S.name.trim()){registration();app.classList.remove('page-enter');void app.offsetWidth;app.classList.add('page-enter');window.scrollTo(0,0);return}({home,lessons,review,translator,assistant,certs,progress}[route]||home)();app.classList.remove('page-enter');void app.offsetWidth;app.classList.add('page-enter');window.scrollTo(0,0)}
fetch('content.json').then(r=>{if(!r.ok)throw 0;return r.json()}).catch(()=>Promise.all(Array.from({length:16},(_,i)=>fetch('content-part-'+String(i).padStart(2,'0')+'.txt').then(r=>r.text()))).then(p=>JSON.parse(p.join('')))).then(c=>{C=c;render()}).catch(()=>{app.innerHTML='<div class="card">تعذر تحميل المحتوى. حدّث الصفحة.</div>'});
