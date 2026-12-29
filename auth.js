'use strict';
/* AK Language accounts + teacher dashboard (Firebase Auth + Firestore).
   Registration with email/password is required before any content. No public
   guest entry. The owner's already-marked device (ak_owner_device, set by his
   private link) enters directly with local-only progress: no Firebase, no
   cloud sync, no teacher dashboard, and no account claim.
   Progress is cached locally under the existing ak_public_v1 key and synced to
   users/{uid}; the photo never leaves the device. */
(function(){
const FB='https://www.gstatic.com/firebasejs/10.12.2/';
const CONFIG={apiKey:'AIzaSyDBuKAO8AYKfH7e6Uaw2FdOtZrz7B_IKAw',authDomain:'ak-language.firebaseapp.com',projectId:'ak-language',storageBucket:'ak-language.firebasestorage.app',messagingSenderId:'588174891143',appId:'1:588174891143:web:04a4b2797d9d1568f38022'};
/* Firebase App Check (optional, fail-open until enforcement is deliberately
   enabled in the console after monitoring):
   1) Google Cloud Console > Fraud Defense/reCAPTCHA Enterprise: create a
      score-based Web key for ak-language.github.io (never localhost in the
      production key; leave checkbox challenge unselected).
   2) Firebase Console > Security > App Check > Apps: register
      "AK Language Web" with that same public site key.
   3) Paste ONLY the public site key below. Never paste a secret key,
      service-account JSON, or debug token into this public file.
   Empty siteKey = App Check is not initialized and the site works as before.
   provider may be 'recaptcha-enterprise' (recommended) or 'recaptcha-v3'. */
const APP_CHECK_CONFIG={provider:'recaptcha-enterprise',siteKey:'6Lfb41MuAAAAANNvu3gLCZ0SH2O-DrINNeA1xDWl'};
const OWNER_KEY='ak_owner_uid';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bridge=()=>window.AKState;
const ar=()=>{const b=bridge();return !b||b.get().lang==='ar'};
const t=(a,e)=>ar()?a:e;
let fb=null,user=null,profile=null,ready=false,loadError=false,syncTimer=null,syncing=false,pendingSync=false,hydratedUid=null;
const ownerMarked=()=>{try{return localStorage.getItem('ak_owner_device')==='1'}catch(e){return false}};
let ownerMode=ownerMarked(),firebaseStarted=false;
if(ownerMode)try{localStorage.setItem(OWNER_KEY,'__owner_device__')}catch(e){} // owner local progress must never upload to the next account
let myMemberships=[],myClasses=[],classMembers={};
const PENDING_ROLE_KEY='ak_pending_role_v1';
let authEpoch=0,hydratePromise=null,hydrateUid=null;
let syncState='idle',syncError='',lastSyncAt='';
function setSyncState(state,error=''){
  syncState=state;syncError=error;
  if(state==='ok')lastSyncAt=new Date().toLocaleTimeString(ar()?'ar-EG':'en-GB',{hour:'2-digit',minute:'2-digit'});
  const el=document.getElementById('syncStatus');if(el)el.textContent=syncStatusText();
}
function syncStatusText(){
  if(syncState==='syncing')return t('جاري حفظ تقدمك في حسابك…','Saving your progress to your account…');
  if(syncState==='error')return t('آخر حفظ سحابي ما نجحش. تقدمك محفوظ على الجهاز، وهنحاول تاني مع أي تغيير أو تحديث للصفحة.','The last cloud save failed. Your progress is saved on this device and we will retry on the next change or refresh.');
  if(syncState==='ok')return t('تقدمك محفوظ في حسابك','Your progress is saved to your account')+(lastSyncAt?' · '+lastSyncAt:'');
  return t('تقدمك بيتحفظ في حسابك تلقائيًا بعد كل تغيير.','Your progress saves to your account automatically after each change.');
}
function savePendingRole(email,name,role){
  try{localStorage.setItem(PENDING_ROLE_KEY,JSON.stringify({
    email:String(email||'').trim().toLowerCase(),name:String(name||'').slice(0,80),
    role:role==='teacher'?'teacher':'student',createdAt:Date.now()}))}catch(e){}
}
function pendingRoleFor(u){
  try{const x=JSON.parse(localStorage.getItem(PENDING_ROLE_KEY)||'null');
    if(x&&u&&Date.now()-(+x.createdAt||0)<7*24*60*60*1000&&x.email===String(u.email||'').trim().toLowerCase()
      &&['student','teacher'].includes(x.role))return x;
  }catch(e){}
  return null;
}
function clearPendingRole(u){
  const x=pendingRoleFor(u);if(x)try{localStorage.removeItem(PENDING_ROLE_KEY)}catch(e){}
}

function summaryOf(S){
  const LEVELS=['A1','A2','B1','B2','C1','C2'];
  const clamp=(v,min,max)=>{const n=Number(v);return Number.isFinite(n)?Math.round(Math.min(max,Math.max(min,n))):min};
  const mastered=Math.min(540,Object.values(S.words||{}).filter(w=>w&&w.mastered&&(w.stage===undefined||+w.stage>=3)&&(w.prodDays===undefined||(Array.isArray(w.prodDays)&&new Set(w.prodDays).size>=2))).length);
  const certs=LEVELS.filter(lv=>S.certs&&S.certs[lv]);
  const days=Object.keys(S.days||{}).filter(d=>/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(d)&&S.days[d]>0).sort();
  const exitBest={};for(const lv of LEVELS)if(S.exitBest&&lv in S.exitBest)exitBest[lv]=clamp(S.exitBest[lv],0,100);
  return {level:LEVELS.includes(S.level)?S.level:'',answers:clamp(S.answers,0,1000000),mastered,certs,
    exitBest,lastActive:days.length?days[days.length-1]:''};
}
function cloudState(S){
  const c=JSON.parse(JSON.stringify(S));
  delete c.photo; // photo stays on this device only
  c.errors=(c.errors||[]).slice(-100);
  c.writing=(c.writing||[]).slice(-50);
  let j=JSON.stringify(c);
  if(j.length>800000){c.writing=[];c.errors=(c.errors||[]).slice(-20);j=JSON.stringify(c)}
  return j;
}
function mergeState(local,cloud,sanitize){
  if(!cloud)return sanitize(local);
  if(!local)return sanitize(cloud);
  const a=sanitize(local),b=sanitize(cloud);
  const LEVELS=['A1','A2','B1','B2','C1','C2'];
  // A reset newer than the other side's last update wins outright, so an old
  // device cannot resurrect progress the user deliberately cleared.
  const resetSide=(a.resetAt>b.resetAt&&a.resetAt>b.updatedAt)?a:((b.resetAt>a.resetAt&&b.resetAt>a.updatedAt)?b:null);
  if(resetSide){const r=sanitize(resetSide);r.name=b.name||a.name;r.photo=a.photo||'';r.regDone=true;return sanitize(r)}
  const newer=a.updatedAt>=b.updatedAt?a:b,older=newer===a?b:a;
  const r=sanitize(newer);
  r.updatedAt=Math.max(a.updatedAt,b.updatedAt);r.resetAt=Math.max(a.resetAt,b.resetAt);
  r.answers=Math.max(a.answers,b.answers);r.prod=Math.max(a.prod,b.prod);
  r.level=newer.level||older.level;
  if(!a.updatedAt&&!b.updatedAt)r.level=LEVELS[Math.max(LEVELS.indexOf(a.level),LEVELS.indexOf(b.level))]||null;
  r.name=b.name||a.name;r.photo=a.photo||'';r.regDone=true;
  r.lang=newer.lang;r.settings=newer.settings;r.reminder=newer.reminder;r.learnLang=newer.learnLang;
  r.days={...b.days};for(const[k,v]of Object.entries(a.days))r.days[k]=Math.max(+v||0,+r.days[k]||0);
  r.words={};
  for(const k of new Set([...Object.keys(a.words),...Object.keys(b.words)])){
    const x=a.words[k],y=b.words[k];if(!x||!y){r.words[k]=x||y;continue}
    const prodDays=[...new Set([...(x.prodDays||[]),...(y.prodDays||[])])].sort();
    const stage=Math.max(x.stage||0,y.stage||0);
    r.words[k]={stage,box:Math.max(x.box||0,y.box||0),
      due:[x.due,y.due].filter(Boolean).sort().pop()||'',
      lastDay:[x.lastDay,y.lastDay].filter(Boolean).sort().pop()||'',firstDay:[x.firstDay,y.firstDay].filter(Boolean).sort()[0]||'',
      prodDays,mastered:stage>=3&&prodDays.length>=2};
  }
  const union=(x,y,key)=>{const m=new Map();[...(y||[]),...(x||[])].forEach(i=>m.set(key(i),i));return[...m.values()]};
  r.favs=union(a.favs,b.favs,x=>String(x));r.saved=union(a.saved,b.saved,x=>String(x));
  r.unitsDone=union(a.unitsDone,b.unitsDone,x=>String(x));
  r.errors=union(a.errors,b.errors,x=>JSON.stringify(x)).slice(-100);
  r.writing=union(a.writing,b.writing,x=>JSON.stringify(x)).slice(-50);
  r.daily={...(older.daily||{}),...(newer.daily||{})};
  r.speaking={...(older.speaking||{}),...(newer.speaking||{})};
  r.prodPrompt={...(older.prodPrompt||{}),...(newer.prodPrompt||{})};
  r.exitBest={};r.exit={};r.certs={};r.certProd={};
  for(const lv of LEVELS){
    r.exitBest[lv]=Math.max(+a.exitBest[lv]||0,+b.exitBest[lv]||0);
    const x=a.exit[lv],y=b.exit[lv];
    if(x||y){const last=(x&&y)?((x.lastAttemptAt||'')>=(y.lastAttemptAt||'')?x:y):(x||y);
      r.exit[lv]={...last,attempts:Math.max(x?.attempts||0,y?.attempts||0),
        bestScore:Math.max(x?.bestScore||0,y?.bestScore||0,r.exitBest[lv]),
        cooldownUntil:Math.max(x?.cooldownUntil||0,y?.cooldownUntil||0),
        inProgressAt:Math.max(x?.inProgressAt||0,y?.inProgressAt||0),
        passedAt:[x?.passedAt,y?.passedAt].filter(Boolean).sort()[0]||undefined};}
    const cx=a.certs[lv],cy=b.certs[lv];
    if(cx||cy)r.certs[lv]=(cx&&cy)?(cx.date<=cy.date?cx:cy):(cx||cy);
    const px=a.certProd[lv],py=b.certProd[lv];
    if(px||py)r.certProd[lv]=(px&&py)?((px.words||0)>=(py.words||0)?px:py):(px||py);
  }
  // French progress merges too (it used to be dropped entirely).
  const fa=a.fr||{},fb=b.fr||{},fNew=newer===a?fa:fb,fOld=newer===a?fb:fa;
  r.fr={level:fNew.level||fOld.level||null,answers:Math.max(fa.answers||0,fb.answers||0),
    placementDone:!!(fa.placementDone||fb.placementDone),words:{},
    unitsDone:union(fa.unitsDone,fb.unitsDone,x=>String(x)),exitBest:{},certs:{},prod:{}};
  if(!a.updatedAt&&!b.updatedAt)r.fr.level=LEVELS[Math.max(LEVELS.indexOf(fa.level),LEVELS.indexOf(fb.level))]||null;
  for(const k of new Set([...Object.keys(fa.words||{}),...Object.keys(fb.words||{})])){
    const x=(fa.words||{})[k],y=(fb.words||{})[k];
    r.fr.words[k]=(!x||!y)?(x||y):{stage:Math.max(x.stage||0,y.stage||0),mastered:!!(x.mastered||y.mastered)};}
  for(const lv of LEVELS){
    r.fr.exitBest[lv]=Math.max(+fa.exitBest?.[lv]||0,+fb.exitBest?.[lv]||0);
    const cx=fa.certs?.[lv],cy=fb.certs?.[lv];
    if(cx||cy)r.fr.certs[lv]=(cx&&cy)?(cx.date<=cy.date?cx:cy):(cx||cy);
    const px=fa.prod?.[lv],py=fb.prod?.[lv];
    if(px||py)r.fr.prod[lv]=(px&&py)?((px.words||0)>=(py.words||0)?px:py):(px||py);
  }
  return sanitize(r);
}
function authErrorAr(code){
  const m={
   'auth/email-already-in-use':t('ما قدرناش نعمل الحساب بالإيميل ده. لو عندك حساب سجّل دخول أو استخدم «نسيت كلمة السر».','We could not create an account with this email. If you already have one, sign in or reset your password.'),
   'auth/invalid-email':t('الإيميل مش مكتوب صح.','That email looks invalid.'),
   'auth/weak-password':t('كلمة السر ضعيفة. خليها 10 رموز على الأقل وفيها حروف وأرقام.','Weak password. Use at least 10 characters with letters and numbers.'),
   'auth/invalid-credential':t('بيانات الدخول مش صحيحة. اتأكد من الإيميل وكلمة السر.','Sign-in details are not correct. Check your email and password.'),
   'auth/wrong-password':t('بيانات الدخول مش صحيحة. اتأكد من الإيميل وكلمة السر.','Sign-in details are not correct. Check your email and password.'),
   'auth/user-not-found':t('بيانات الدخول مش صحيحة. اتأكد من الإيميل وكلمة السر.','Sign-in details are not correct. Check your email and password.'),
   'auth/too-many-requests':t('محاولات كتير. استنى شوية وجرّب تاني.','Too many attempts. Wait a bit and retry.'),
   'auth/network-request-failed':t('مشكلة في النت. اتأكد من الاتصال وجرّب تاني.','Network problem. Check your connection and retry.'),
   'permission-denied':t('مش مسموح بالعملية دي لحسابك.','This action is not allowed for your account.'),
   'unavailable':t('الخدمة مش متاحة دلوقتي. جرّب بعد شوية.','The service is unavailable right now. Try again soon.')};
  return m[code]||t('حصلت مشكلة. جرّب تاني، ولو استمرت حدّث الصفحة.','Something went wrong. Retry, or refresh the page.');
}
const validClassCode=c=>/^[A-HJ-NP-Z2-9]{8}$/.test(String(c||'').trim().toUpperCase());
// Teacher is an approved role, never self-granted. Legacy teacher accounts
// (created before teacherStatus existed) keep working until owner review.
const isApprovedTeacher=pr=>!!pr&&pr.role==='teacher'&&(!pr.teacherStatus||pr.teacherStatus==='approved');
const isTeacherPending=pr=>!!pr&&pr.role!=='teacher'&&pr.requestedRole==='teacher'&&pr.teacherStatus==='pending';
const isLegacyTeacher=pr=>!!pr&&pr.role==='teacher'&&!pr.teacherStatus;
const joinDelaySeconds=failures=>[20,60,180,600,1800][Math.min(Math.max((+failures||1)-1,0),4)];
const PHOTO_RE=/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const scopedPhoto=scope=>{try{const v=localStorage.getItem('ak_photo_v1:'+scope);return v&&v.length<=400000&&PHOTO_RE.test(v)?v:''}catch(e){return''}};
const storeScopedPhoto=(scope,photo)=>{try{if(photo)localStorage.setItem('ak_photo_v1:'+scope,photo);else localStorage.removeItem('ak_photo_v1:'+scope)}catch(e){}};
function appCheckPlan(config){
  const c=config||{},provider=String(c.provider||'').trim().toLowerCase();
  const siteKey=String(c.siteKey||'').trim();
  if(!siteKey)return{enabled:false,reason:'missing-site-key'};
  if(!['recaptcha-enterprise','recaptcha-v3'].includes(provider))return{enabled:false,reason:'unsupported-provider'};
  if(siteKey.length<20||/^(YOUR_|REPLACE|CHANGE|TODO|XXX)/i.test(siteKey)||/\s/.test(siteKey))
    return{enabled:false,reason:'invalid-site-key'};
  return{enabled:true,provider,siteKey};
}
window.AKCloudPure={mergeState,summaryOf,cloudState,authErrorAr,validClassCode,isApprovedTeacher,isTeacherPending,isLegacyTeacher,joinDelaySeconds,appCheckPlan};

async function loadFirebase(){
  const [appMod,authMod,fsMod]=await Promise.all([
    import(FB+'firebase-app.js'),import(FB+'firebase-auth.js'),import(FB+'firebase-firestore.js')]);
  const app=appMod.initializeApp(CONFIG);
  // App Check must initialize before Auth/Firestore are used. It is optional
  // and fail-open here: a missing/invalid public site key or a reCAPTCHA load
  // failure must not lock students out before console enforcement is enabled.
  let appCheck=null,appCheckStatus='disabled';
  const plan=appCheckPlan(APP_CHECK_CONFIG);
  if(plan.enabled){
    try{
      const acMod=await import(FB+'firebase-app-check.js');
      const Provider=plan.provider==='recaptcha-v3'?acMod.ReCaptchaV3Provider:acMod.ReCaptchaEnterpriseProvider;
      appCheck=acMod.initializeAppCheck(app,{provider:new Provider(plan.siteKey),isTokenAutoRefreshEnabled:true});
      appCheckStatus='initialized';
    }catch(e){appCheck=null;appCheckStatus='failed-open';}
  }
  fb={auth:authMod.getAuth(app),db:fsMod.getFirestore(app),A:authMod,F:fsMod,appCheck,appCheckStatus};
  await authMod.setPersistence(fb.auth,authMod.browserLocalPersistence).catch(()=>{});
}
function rerender(){const b=bridge();if(b)b.render()}
function canEnter(){return ownerMode||(ready&&!!user&&user.emailVerified&&!!profile)}
function gate(){
  const app=document.querySelector('#app');if(!app)return;
  document.querySelector('#mainNav').innerHTML='';
  const chip=document.querySelector('#profileChip');if(chip)chip.hidden=true;
  if(loadError){app.innerHTML=`<section class="register-wrap"><div class="card register-card">
    <p class="eyebrow">AK Language</p><h1>${t('تعذر تحميل تسجيل الدخول','Sign-in could not load')}</h1>
    <p class="muted">${t('المحتوى مش هيفتح من غير حساب. اتأكد من النت وجرّب تاني.','Content will not open without an account. Check your connection and retry.')}</p>
    <button class="btn" data-reload="1">${t('إعادة المحاولة','Retry')}</button></div></section>`;return}
  if(!ready){app.innerHTML=`<section class="register-wrap"><div class="card register-card">
    <p class="eyebrow">AK Language</p><h1>${t('جاري التحميل…','Loading…')}</h1></div></section>`;return}
  if(user&&!user.emailVerified){verifyScreen(app);return}
  if(user&&user.emailVerified&&!profile){app.innerHTML=`<section class="register-wrap"><div class="card register-card">
    <p class="eyebrow">AK Language</p><h1>${t('تعذر تحميل حسابك','Your account could not load')}</h1>
    <p class="muted">${t('تقدمك المحلي محفوظ زي ما هو. اتأكد من النت وجرّب تاني.','Your local progress is untouched. Check your connection and retry.')}</p>
    <p class="row"><button class="btn" data-reload="1">${t('إعادة المحاولة','Retry')}</button>
    <button class="btn ghost2" id="auOut2">${t('تسجيل الخروج','Sign out')}</button></p></div></section>`;
    document.getElementById('auOut2').onclick=()=>signOut();bindReload(app);return}
  authScreen(app);bindReload(app);
}
function bindReload(root){root.querySelectorAll('[data-reload]').forEach(b=>b.onclick=()=>location.reload())}
function cooldown(key,seconds){
  const k='ak_cooldown_'+key,now=Date.now();
  try{const last=+localStorage.getItem(k)||0;
    if(now-last<seconds*1000)return Math.ceil((seconds*1000-(now-last))/1000);
    localStorage.setItem(k,String(now));}catch(e){}
  return 0;
}
function msg(id,text,ok){const el=document.getElementById(id);if(el){el.textContent=text;el.className='auth-msg '+(ok?'ok':'bad')}}
function authScreen(app){
  const S=bridge().get();
  app.innerHTML=`<section class="register-wrap"><div class="card register-card">
  <p class="eyebrow">AK Language</p><h1>${t('سجّل عشان تبدأ','Sign in to start')}</h1>
  <p class="muted">${t('التسجيل بالإيميل وكلمة سر مطلوب قبل الدروس والاختبارات، عشان تقدمك يتحفظ في حسابك وتكمل من أي جهاز.','Email and password registration is required before lessons and tests, so your progress is saved to your account on any device.')}</p>
  <div class="auth-tabs" role="tablist">
    <button type="button" id="tabLogin" class="btn" role="tab" aria-selected="true" aria-controls="authForm">${t('عندي حساب','I have an account')}</button>
    <button type="button" id="tabSignup" class="btn ghost2" role="tab" aria-selected="false" aria-controls="authForm">${t('حساب جديد','New account')}</button>
  </div>
  <form id="authForm" role="tabpanel" novalidate>
    <div id="signupFields" hidden>
      <label for="auName">${t('اسمك','Your name')}</label>
      <input id="auName" maxlength="80" autocomplete="name" value="">
      <label for="auRole">${t('نوع الحساب','Account type')}</label>
      <select id="auRole"><option value="student">${t('طالب','Student')}</option><option value="teacher">${t('معلم (طلب يحتاج اعتماد الإدارة)','Teacher (request needs admin approval)')}</option></select>
      <p class="muted small">${t('اختيار «معلم» بيسجل طلب اعتماد بس، وحسابك بيشتغل كطالب لحد ما إدارة AK Language تعتمدك. ما حدش بيمنح نفسه صلاحية معلم.','Choosing “Teacher” only records an approval request; your account works as a student until AK Language admin approves you. Nobody grants themselves teacher access.')}</p>
    </div>
    <label for="auEmail">${t('الإيميل','Email')}</label>
    <input id="auEmail" type="email" autocomplete="email" dir="ltr">
    <label for="auPass">${t('كلمة السر','Password')}</label>
    <input id="auPass" type="password" autocomplete="current-password" dir="ltr">
    <p id="authMsg" class="auth-msg" role="alert"></p>
    <button class="btn register-start" id="auSubmit" type="submit">${t('تسجيل الدخول','Sign in')}</button>
  </form>
  <p><button type="button" class="ghost" id="auForgot">${t('نسيت كلمة السر؟','Forgot your password?')}</button></p>
  <p class="muted small">${t('لو نسيت كلمة السر، هنبعت لينك استرجاع على إيميلك تعمل منه كلمة سر جديدة.','If you forget your password, we email you a reset link to set a new one.')}</p>
  </div></section>`;
  let mode='login';
  const setMode=m=>{mode=m;document.getElementById('signupFields').hidden=m!=='signup';
    document.getElementById('tabLogin').className='btn'+(m==='login'?'':' ghost2');
    document.getElementById('tabSignup').className='btn'+(m==='signup'?'':' ghost2');
    document.getElementById('auSubmit').textContent=m==='signup'?t('إنشاء الحساب','Create account'):t('تسجيل الدخول','Sign in');
    document.getElementById('auPass').autocomplete=m==='signup'?'new-password':'current-password';document.getElementById('tabLogin').setAttribute('aria-selected',m==='login');document.getElementById('tabSignup').setAttribute('aria-selected',m==='signup')};
  document.getElementById('tabLogin').onclick=()=>setMode('login');
  document.getElementById('tabSignup').onclick=()=>setMode('signup');
  document.getElementById('authForm').onsubmit=async e=>{
    e.preventDefault();
    const email=document.getElementById('auEmail').value.trim();
    const pass=document.getElementById('auPass').value;
    const btn=document.getElementById('auSubmit');btn.disabled=true;msg('authMsg','');
    try{
      if(mode==='signup'){
        const name=document.getElementById('auName').value.trim();
        const role=document.getElementById('auRole').value;
        if(!name)throw{code:'name-required'};
        if(pass.length<10||!/[A-Za-z]/.test(pass)||!/[0-9]/.test(pass))throw{code:'auth/weak-password'};
        savePendingRole(email,name,role);
        const cred=await fb.A.createUserWithEmailAndPassword(fb.auth,email,pass);
        await fb.A.updateProfile(cred.user,{displayName:name}).catch(()=>{});
        await fb.A.sendEmailVerification(cred.user);
        try{await saveProfileDoc(cred.user,name,role);clearPendingRole(cred.user)}
        catch(e){/* pending role stays; hydrate retries profile creation after verification */}
        msg('authMsg',t('بعتنالك إيميل تفعيل. افتحه ودوس لينك التفعيل، وبعدين ارجع هنا.','We sent a verification email. Open it, tap the link, then come back.'),true);
      }else{
        await fb.A.signInWithEmailAndPassword(fb.auth,email,pass);
      }
    }catch(err){
      msg('authMsg',err&&err.code==='name-required'?t('اكتب اسمك الأول.','Write your name first.'):authErrorAr(err&&err.code));
    }finally{btn.disabled=false}
  };
  document.getElementById('auForgot').onclick=async()=>{
    const email=document.getElementById('auEmail').value.trim();
    if(!email){msg('authMsg',t('اكتب إيميلك الأول، وبعدين دوس «نسيت كلمة السر».','Write your email first, then tap “Forgot your password”.'));return}
    const wait=cooldown('reset',60);
    if(wait){msg('authMsg',t(`استنى ${wait} ثانية قبل طلب لينك استرجاع تاني.`,`Wait ${wait} seconds before requesting another reset link.`));return}
    try{await fb.A.sendPasswordResetEmail(fb.auth,email);
      msg('authMsg',t('لو الإيميل ده مسجل عندنا، هيوصله لينك استرجاع كلمة السر. شوف البريد الوارد والمهملات.','If this email is registered, a password reset link is on its way. Check inbox and spam.'),true);
    }catch(err){msg('authMsg',authErrorAr(err&&err.code))}
  };
}
function verifyScreen(app){
  app.innerHTML=`<section class="register-wrap"><div class="card register-card">
  <p class="eyebrow">AK Language</p><h1>${t('فعّل إيميلك','Verify your email')}</h1>
  <p class="muted">${t('بعتنالك لينك تفعيل على','We sent a verification link to')} <b dir="ltr">${esc(user.email||'')}</b>. ${t('افتحه ودوس اللينك، وبعدين ارجع هنا. المحتوى هيفتح بعد التفعيل.','Open it and tap the link, then come back. Content opens after verification.')}</p>
  <p id="authMsg" class="auth-msg" role="alert"></p>
  <p class="row"><button class="btn" id="auReload">${t('فعّلت الإيميل، حدّث','I verified, refresh')}</button>
  <button class="btn ghost2" id="auResend">${t('ابعت لينك التفعيل تاني','Resend verification email')}</button>
  <button class="btn ghost2" id="auOut">${t('تسجيل الخروج','Sign out')}</button></p>
  </div></section>`;
  document.getElementById('auReload').onclick=async()=>{
    try{await fb.A.reload(user);user=fb.auth.currentUser;
      if(user&&user.emailVerified){await hydrate();rerender()}
      else msg('authMsg',t('لسه مش متفعل. دوس لينك التفعيل في الإيميل الأول.','Not verified yet. Tap the link in the email first.'));
    }catch(err){msg('authMsg',authErrorAr(err&&err.code))}};
  document.getElementById('auResend').onclick=async()=>{
    const wait=cooldown('verify',60);
    if(wait){msg('authMsg',t(`استنى ${wait} ثانية قبل طلب لينك تفعيل تاني.`,`Wait ${wait} seconds before requesting another verification link.`));return}
    try{await fb.A.sendEmailVerification(user);msg('authMsg',t('اتبعت لينك تفعيل جديد.','A new verification link was sent.'),true)}
    catch(err){msg('authMsg',authErrorAr(err&&err.code))}};
  document.getElementById('auOut').onclick=()=>signOut();
}
async function saveProfileDoc(u,name,role){
  const {doc,setDoc,serverTimestamp}=fb.F;
  const wantsTeacher=role==='teacher';
  await setDoc(doc(fb.db,'users',u.uid),{
    name:name||u.displayName||'',email:u.email||'',role:'student',
    requestedRole:wantsTeacher?'teacher':'student',
    teacherStatus:wantsTeacher?'pending':'none',
    createdAt:serverTimestamp(),updatedAt:serverTimestamp()},{merge:true});
}
async function hydrate(){
  if(!user||!user.emailVerified||hydratedUid===user.uid)return;
  if(hydratePromise&&hydrateUid===user.uid)return hydratePromise;
  const uid=user.uid,epoch=authEpoch;
  hydrateUid=uid;
  hydratePromise=hydrateOnce(uid,epoch).finally(()=>{
    if(hydrateUid===uid){hydratePromise=null;hydrateUid=null}});
  return hydratePromise;
}
async function hydrateOnce(uid,epoch){
  const stillCurrent=()=>authEpoch===epoch&&user&&user.uid===uid&&user.emailVerified;
  if(!stillCurrent())return;
  const b=bridge(),{doc,getDoc,setDoc,serverTimestamp}=fb.F;
  const ref=doc(fb.db,'users',user.uid);
  let snap=await getDoc(ref);
  if(!stillCurrent())return;
  if(!snap.exists()){
    const pending=pendingRoleFor(user);
    await saveProfileDoc(user,(pending&&pending.name)||user.displayName||b.get().name||'',
      pending?pending.role:'student');
    if(!stillCurrent())return;
    clearPendingRole(user);
    snap=await getDoc(ref);
    if(!stillCurrent())return;
  }
  profile=snap.data();
  const localOwner=localStorage.getItem(OWNER_KEY);
  const local=b.get();
  let cloud=null;
  try{if(profile.stateJson)cloud=JSON.parse(profile.stateJson)}catch(e){}
  let merged;
  if(localOwner&&localOwner!==user.uid){
    // Cache belongs to a different account: never upload it to this one.
    merged=cloud?b.sanitize(cloud):b.defaults();
  }else{
    merged=mergeState(local,cloud,b.sanitize);
  }
  merged.name=profile.name||merged.name||user.displayName||'';
  merged.photo=scopedPhoto(user.uid)||((localOwner===user.uid||!localOwner)?(local.photo||''): '');
  merged.regDone=true;
  b.set(merged);b.saveLocal();
  // Confirm cloud save before tagging the cache as this account's.
  await setDoc(ref,{name:merged.name,
    summary:summaryOf(merged),stateJson:cloudState(merged),
    stateUpdatedAt:serverTimestamp(),updatedAt:serverTimestamp()},{merge:true});
  if(!stillCurrent())return;
  localStorage.setItem(OWNER_KEY,uid);storeScopedPhoto(uid,merged.photo);
  hydratedUid=uid;setSyncState('ok');
  await refreshMemberships();
  if(!stillCurrent()){profile=null;hydratedUid=null}
}
function schedule(){
  if(ownerMode||!canEnter()||!user||hydratedUid!==user.uid)return;
  setSyncState('syncing');
  clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,2500);
}
async function syncNow(){
  if(ownerMode||!canEnter()||!user||hydratedUid!==user.uid)return;
  if(syncing){pendingSync=true;return}
  syncing=true;setSyncState('syncing');
  try{
    const b=bridge(),S=b.get(),{doc,setDoc,updateDoc,serverTimestamp}=fb.F;
    const summary=summaryOf(S);
    await setDoc(doc(fb.db,'users',user.uid),{name:S.name||profile.name||'',
      summary,stateJson:cloudState(S),stateUpdatedAt:serverTimestamp(),
      updatedAt:serverTimestamp()},{merge:true});
    let membershipFailed=false;
    for(const m of myMemberships){
      await updateDoc(doc(fb.db,'memberships',m.id),
        {studentName:(S.name||m.studentName||'').slice(0,80),summary,updatedAt:serverTimestamp()})
        .catch(e=>{if(e&&(e.code==='not-found'||/no document/i.test(e.message||'')))
          myMemberships=myMemberships.filter(x=>x.id!==m.id);else membershipFailed=true});
    }
    if(membershipFailed)throw new Error('membership-sync-failed');
    setSyncState('ok');
  }catch(e){setSyncState('error',e&&e.code||'sync-failed')}
  syncing=false;
  if(pendingSync){pendingSync=false;schedule()}
}
async function refreshMemberships(){
  if(!user)return;
  const {collection,query,where,getDocs}=fb.F;
  try{
    const qs=await getDocs(query(collection(fb.db,'memberships'),where('studentUid','==',user.uid)));
    myMemberships=qs.docs.map(d=>({id:d.id,...d.data()}));
  }catch(e){myMemberships=[]}
  if(isApprovedTeacher(profile)){
    try{
      const qc=await getDocs(query(collection(fb.db,'classes'),where('teacherUid','==',user.uid)));
      myClasses=qc.docs.map(d=>({id:d.id,...d.data()}));
      const qm=await getDocs(query(collection(fb.db,'memberships'),where('teacherUid','==',user.uid)));
      classMembers={};
      qm.docs.forEach(d=>{const m={id:d.id,...d.data()};(classMembers[m.classId]=classMembers[m.classId]||[]).push(m)});
    }catch(e){myClasses=[];classMembers={}}
  }
}
async function signOut(){
  authEpoch++;
  await syncNow().catch(()=>{});
  hydratedUid=null;profile=null;myMemberships=[];myClasses=[];classMembers={};
  try{const b=bridge();if(b){if(user&&b.get().photo)storeScopedPhoto(user.uid,b.get().photo);b.set({...b.get(),photo:''});b.saveLocal()}}catch(e){}
  await fb.A.signOut(fb.auth).catch(()=>{});
}
function makeCode(){
  const chars='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let c='';
  const rnd=new Uint32Array(8);crypto.getRandomValues(rnd);
  for(let i=0;i<8;i++)c+=chars[rnd[i]%chars.length];
  return c;
}
function mount(){
  const panel=document.getElementById('cloudPanel');
  if(!panel||!canEnter())return;
  if(ownerMode){
    panel.innerHTML=`<div class="card"><h2>${t('دخول المالك الخاص','Private owner entry')}</h2>
    <p class="muted">${t('انت داخل بعلامة جهاز المالك من غير إيميل. ده مش حساب: تقدمك محفوظ على الجهاز ده بس، من غير مزامنة سحابية ومن غير لوحة معلم.','You entered with the owner-device mark, without email. This is not an account: progress is saved on this device only, with no cloud sync and no teacher dashboard.')}</p>
    <p><button class="btn ghost2" id="ownerUnmark">${t('إلغاء علامة الجهاز والعودة لتسجيل الدخول','Remove device mark and return to sign-in')}</button></p></div>`;
    document.getElementById('ownerUnmark').onclick=()=>{
      try{localStorage.removeItem('ak_owner_device')}catch(e){}
      ownerMode=false;clearTimeout(syncTimer);try{const b=bridge();if(b){if(b.get().photo)storeScopedPhoto('owner',b.get().photo);b.set({...b.get(),photo:''});b.saveLocal()}}catch(e){}
      if(!firebaseStarted){ready=false;startFirebase()}
      rerender();
    };
    return;
  }
  const S=bridge().get(),isTeacher=isApprovedTeacher(profile),teacherPending=isTeacherPending(profile),legacyTeacher=isLegacyTeacher(profile);
  const statusAr=s=>({pending:t('في انتظار موافقة المعلم','Waiting for teacher approval'),
    approved:t('مقبول في الفصل','Approved in class'),
    rejected:t('مرفوض','Rejected')}[s]||s);
  let html=`<div class="card"><h2>${t('حسابي','My account')}</h2>
  <p>${esc(profile.name||S.name)} · <span dir="ltr">${esc(user.email||'')}</span> · ${legacyTeacher?t('معلم معتمد — حساب قديم يحتاج مراجعة إدارة','Approved teacher — legacy account needing admin review'):isTeacher?t('معلم معتمد','Approved teacher'):teacherPending?t('طالب · طلب معلم قيد الاعتماد','Student · teacher request pending approval'):t('طالب','Student')}</p>
  <p class="muted small">${t('تقدمك محفوظ في حسابك وبيتزامن تلقائيًا. صورتك على جهازك بس ومش بتتبعت للمعلم.','Your progress is saved to your account and syncs automatically. Your photo stays on your device and is not sent to the teacher.')}</p>
  <p id="syncStatus" class="muted small" role="status">${esc(syncStatusText())}</p>
  <p><button class="btn ghost2" id="cloudOut">${t('تسجيل الخروج','Sign out')}</button></p>
  <p id="cloudMsg" class="auth-msg" role="alert"></p></div>`;
  if(!isTeacher){
    html+=teacherPending?`<div class="card"><h2>${t('طلب اعتماد معلم','Teacher approval request')}</h2>
    <p class="muted">${t('طلبك وصل ولسه قيد اعتماد إدارة AK Language. لحد الاعتماد حسابك طالب: تقدر تتعلم وتنضم لفصل بكود، لكن ما تقدرش تعمل فصل أو تشوف تقدم طلاب.','Your request is pending AK Language admin approval. Until then your account is a student: you can learn and join a class by code, but cannot create a class or see student progress.')}</p></div>`
    :`<div class="card"><h2>${t('هل أنت معلم؟','Are you a teacher?')}</h2>
    <p class="muted">${t('اطلب اعتماد معلم، والإدارة تراجع الطلب. الصلاحية ما بتتفعلش تلقائيًا.','Request teacher approval for admin review. Access is never activated automatically.')}</p>
    <p><button class="btn ghost2" id="requestTeacher">${t('اطلب اعتماد معلم','Request teacher approval')}</button></p></div>`;
    html+=`<div class="card"><h2>${t('فصلي','My class')}</h2>
    ${myMemberships.length?myMemberships.map(m=>`<p><b>${esc(m.className||'')}</b> — ${esc(statusAr(m.status))}</p>`).join('')
      :`<p class="muted">${t('لسه مش منضم لفصل. لو معلمك اداك كود فصل، دخّله هنا.','You have not joined a class yet. If your teacher gave you a class code, enter it here.')}</p>`}
    <label for="joinCode">${t('كود الفصل','Class code')}</label>
    <p class="row"><input id="joinCode" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false" dir="ltr" style="max-width:200px;text-transform:uppercase">
    <button class="btn" id="joinBtn">${t('اطلب الانضمام','Request to join')}</button></p></div>`;
  }else{
    html+=`<div class="card"><h2>${t('لوحة المعلم','Teacher dashboard')}</h2>${legacyTeacher?`<p class="muted small"><b>${t('حساب معلم قديم:','Legacy teacher account:')}</b> ${t('صلاحيتك شغالة عشان ما نكسرش حسابات معتمدة قبل نظام الاعتماد، لكن إدارة AK Language لازم تراجع الحساب وتثبت teacherStatus=approved أو تلغي الصلاحية من Firebase Console.','Your access still works so pre-approval accounts are not broken, but AK Language admin must review it and set teacherStatus=approved or revoke access in Firebase Console.')}</p>`:''}
    <p class="muted small"><b>${t('تنبيه مهم:','Important:')}</b> ${t('الأرقام اللي تحت تقدم مُبلّغ من حساب الطالب — ليس دليلًا رسميًا وحده. التقدم بيتحسب في متصفح الطالب، فما تعتمدش عليه لوحده في قرارات رسمية أو شهادات من غير تحقق إضافي.','The numbers below are progress reported from the student account — not official evidence on their own. Progress is calculated in the student browser, so do not rely on it alone for official decisions or certificates without additional verification.')}</p>
    <label for="className">${t('اسم فصل جديد','New class name')}</label>
    <p class="row"><input id="className" maxlength="80" style="max-width:320px">
    <button class="btn" id="createClass">${t('اعمل فصل','Create class')}</button></p>`;
    for(const c of myClasses){
      const members=classMembers[c.id]||[];
      const pending=members.filter(m=>m.status==='pending');
      const approved=members.filter(m=>m.status==='approved');
      html+=`<h3>${esc(c.name)}</h3>
      <p>${t('كود الفصل','Class code')}: <b dir="ltr">${esc(c.code)}</b>
      <button class="btn ghost2" data-copy="${esc(c.code)}">${t('انسخ الكود','Copy code')}</button>
      <button class="btn ghost2" data-toggle-class="${esc(c.id)}" data-code="${esc(c.code)}" data-active="${c.active===false?'0':'1'}">${c.active===false?t('فعّل كود الفصل','Enable class code'):t('أوقف كود الفصل','Disable class code')}</button></p>
      ${c.active===false?`<p class="muted small">${t('كود الفصل موقوف حاليًا، ومفيش طلبات انضمام جديدة هتتقبل بيه.','This class code is currently disabled; no new join requests can use it.')}</p>`:''}
      <p class="muted small">${t('الطالب يدخل الكود، وطلب انضمامه يوصلك هنا. ما حدش يدخل فصلك إلا بموافقتك.','Students enter the code and their join request appears here. Nobody enters your class without your approval.')}</p>`;
      const rejected=members.filter(m=>m.status==='rejected');
      if(rejected.length)html+=`<h4>${t('طلبات مرفوضة','Rejected requests')}</h4>`+rejected.map(m=>
        `<p>${esc(m.studentName)} · <span dir="ltr">${esc(m.studentEmail)}</span>
         <button class="btn" data-approve="${esc(m.id)}">${t('اقبل','Approve')}</button></p>`).join('');
      if(pending.length)html+=`<h4>${t('طلبات معلقة','Pending requests')}</h4>`+pending.map(m=>
        `<p>${esc(m.studentName)} · <span dir="ltr">${esc(m.studentEmail)}</span>
         <button class="btn" data-approve="${esc(m.id)}">${t('اقبل','Approve')}</button>
         <button class="btn ghost2" data-reject="${esc(m.id)}">${t('ارفض','Reject')}</button></p>`).join('');
      if(approved.length){
        html+=`<div class="table-wrap"><table class="class-table"><thead><tr>
        <th>${t('الطالب','Student')}</th><th>${t('الإيميل','Email')}</th><th>${t('المستوى','Level')}</th>
        <th>${t('إجابات','Answers')}</th><th>${t('كلمات متقنة','Mastered')}</th>
        <th>${t('شهادات','Certificates')}</th><th>${t('آخر نشاط','Last active')}</th><th></th></tr></thead><tbody>`+
        approved.map(m=>{const s=m.summary||{};return `<tr><td>${esc(m.studentName)}</td>
          <td dir="ltr">${esc(m.studentEmail)}</td><td>${esc(s.level||'—')}</td>
          <td>${+s.answers||0}</td><td>${+s.mastered||0}</td>
          <td>${esc((s.certs||[]).join(', ')||'—')}</td><td>${esc(s.lastActive||'—')}</td>
          <td><button class="btn ghost2" data-remove="${esc(m.id)}">${t('شيل','Remove')}</button></td></tr>`}).join('')+
        `</tbody></table></div>`;
      }else html+=`<p class="muted">${t('لسه مفيش طلاب مقبولين في الفصل ده.','No approved students in this class yet.')}</p>`;
    }
    html+=`</div>`;
  }
  panel.innerHTML=html;
  document.getElementById('cloudOut').onclick=()=>signOut();
  const reqTeacherBtn=document.getElementById('requestTeacher');
  if(reqTeacherBtn)reqTeacherBtn.onclick=async()=>{
    reqTeacherBtn.disabled=true;
    try{const {doc,updateDoc,serverTimestamp}=fb.F;
      await updateDoc(doc(fb.db,'users',user.uid),{requestedRole:'teacher',teacherStatus:'pending',updatedAt:serverTimestamp()});
      profile={...profile,requestedRole:'teacher',teacherStatus:'pending'};mount();
      msg('cloudMsg',t('اتبعت طلب اعتماد المعلم. حسابك لسه طالب لحد موافقة الإدارة.','Teacher approval request sent. Your account remains a student until admin approval.'),true);
    }catch(err){msg('cloudMsg',authErrorAr(err&&err.code));reqTeacherBtn.disabled=false}};
  const joinBtn=document.getElementById('joinBtn');
  if(joinBtn)joinBtn.onclick=async()=>{
    const code=document.getElementById('joinCode').value.trim().toUpperCase();
    if(!validClassCode(code)){msg('cloudMsg',t('كود الفصل 8 حروف وأرقام. اتأكد منه من معلمك.','A class code is 8 letters/digits. Check it with your teacher.'));return}
    const joinState=(()=>{try{return JSON.parse(localStorage.getItem('ak_cooldown_join')||'{}')}catch(e){return{}}})();
    const waitJoin=Math.max(0,Math.ceil(((+joinState.until||0)-Date.now())/1000));
    if(waitJoin){msg('cloudMsg',t(`محاولات كود غلط كتير. استنى ${waitJoin} ثانية قبل محاولة انضمام تانية.`,`Too many wrong code attempts. Wait ${waitJoin} seconds before another join attempt.`));return}
    try{localStorage.setItem('ak_cooldown_join',JSON.stringify({count:+joinState.count||0,until:Date.now()+20000}))}catch(e){}
    joinBtn.disabled=true;
    try{
      const {doc,getDoc,setDoc,updateDoc,serverTimestamp}=fb.F;
      const codeSnap=await getDoc(doc(fb.db,'classCodes',code));
      if(!codeSnap.exists()||codeSnap.data().active!==true)
        throw{code:'class-not-found'};
      const cd=codeSnap.data();
      const mid=cd.classId+'_'+user.uid;
      const existing=await getDoc(doc(fb.db,'memberships',mid));
      if(existing.exists()){
        if(existing.data().status==='rejected'){
          const S3=bridge().get();
          await updateDoc(doc(fb.db,'memberships',mid),{status:'pending',
            studentName:S3.name||profile.name||'',summary:summaryOf(S3),updatedAt:serverTimestamp()});
          try{localStorage.removeItem('ak_cooldown_join')}catch(e){}await refreshMemberships();mount();
          msg('cloudMsg',t('اتبعت طلب انضمام جديد. استنى موافقة المعلم.','A new join request was sent. Wait for teacher approval.'),true);return}
        try{localStorage.removeItem('ak_cooldown_join')}catch(e){}msg('cloudMsg',t('انت طلبت الانضمام للفصل ده قبل كده، وحالتك: ','You already requested this class. Status: ')+statusAr(existing.data().status),true);return}
      const S2=bridge().get();
      await setDoc(doc(fb.db,'memberships',mid),{
        classId:cd.classId,className:cd.className||'',code,teacherUid:cd.teacherUid,
        studentUid:user.uid,studentName:S2.name||profile.name||'',studentEmail:user.email||'',
        status:'pending',summary:summaryOf(S2),
        createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
      try{localStorage.removeItem('ak_cooldown_join')}catch(e){}await refreshMemberships();mount();
      msg('cloudMsg',t('اتبعت طلب الانضمام. استنى موافقة المعلم.','Join request sent. Wait for your teacher to approve.'),true);
    }catch(err){
      if(err&&err.code==='class-not-found'){const failures=(+joinState.count||0)+1;
        try{localStorage.setItem('ak_cooldown_join',JSON.stringify({count:failures,until:Date.now()+joinDelaySeconds(failures)*1000}))}catch(e){}}
      msg('cloudMsg',err&&err.code==='class-not-found'
        ?t('كود الفصل ده مش موجود. اتأكد من الحروف والأرقام.','That class code does not exist. Check the letters and digits.')
        :authErrorAr(err&&err.code));
    }finally{joinBtn.disabled=false}
  };
  const createBtn=document.getElementById('createClass');
  if(createBtn)createBtn.onclick=async()=>{
    const name=document.getElementById('className').value.trim();
    if(!name){msg('cloudMsg',t('اكتب اسم الفصل الأول.','Write the class name first.'));return}
    const waitCreate=cooldown('create-class',20);
    if(waitCreate){msg('cloudMsg',t(`استنى ${waitCreate} ثانية قبل إنشاء فصل تاني.`,`Wait ${waitCreate} seconds before creating another class.`));return}
    createBtn.disabled=true;
    try{
      const {doc,getDoc,setDoc,collection,serverTimestamp}=fb.F;
      let code='',tries=0;
      while(tries++<8){code=makeCode();
        const s=await getDoc(doc(fb.db,'classCodes',code));
        if(!s.exists())break;code='';}
      if(!code)throw{code:'unavailable'};
      const classRef=doc(collection(fb.db,'classes'));
      await setDoc(classRef,{teacherUid:user.uid,teacherName:profile.name||'',
        name,code,active:true,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
      await setDoc(doc(fb.db,'classCodes',code),{classId:classRef.id,className:name,
        teacherUid:user.uid,active:true,createdAt:serverTimestamp()});
      await refreshMemberships();mount();
      msg('cloudMsg',t('اتعمل الفصل. ادي الكود لطلابك بس.','Class created. Give the code only to your students.'),true);
    }catch(err){msg('cloudMsg',authErrorAr(err&&err.code))}
    finally{createBtn.disabled=false}
  };
  panel.querySelectorAll('[data-toggle-class]').forEach(b=>b.onclick=async()=>{
    const next=b.dataset.active!=='1';
    try{const {doc,updateDoc,serverTimestamp}=fb.F;
      await updateDoc(doc(fb.db,'classes',b.dataset.toggleClass),{active:next,updatedAt:serverTimestamp()});
      await updateDoc(doc(fb.db,'classCodes',b.dataset.code),{active:next});
      await refreshMemberships();mount();
      msg('cloudMsg',next?t('اتفعّل كود الفصل.','Class code enabled.'):t('اتوقف كود الفصل. الطلاب المقبولين لسه في الفصل.','Class code disabled. Approved students remain in the class.'),true);
    }catch(err){msg('cloudMsg',authErrorAr(err&&err.code))}});
  panel.querySelectorAll('[data-copy]').forEach(b=>b.onclick=()=>{
    if(navigator.clipboard)navigator.clipboard.writeText(b.dataset.copy);
    msg('cloudMsg',t('اتنسخ كود الفصل.','Class code copied.'),true)});
  const decide=async(id,status)=>{
    try{const {doc,updateDoc,serverTimestamp}=fb.F;
      await updateDoc(doc(fb.db,'memberships',id),{status,updatedAt:serverTimestamp()});
      await refreshMemberships();mount();
    }catch(err){msg('cloudMsg',authErrorAr(err&&err.code))}};
  panel.querySelectorAll('[data-approve]').forEach(b=>b.onclick=()=>decide(b.dataset.approve,'approved'));
  panel.querySelectorAll('[data-reject]').forEach(b=>b.onclick=()=>decide(b.dataset.reject,'rejected'));
  panel.querySelectorAll('[data-remove]').forEach(b=>b.onclick=async()=>{
    if(!confirm(t('تشيل الطالب ده من الفصل؟ تقدمه في حسابه مش هيتمسح.','Remove this student from the class? Their own progress is not deleted.')))return;
    try{const {doc,deleteDoc}=fb.F;
      await deleteDoc(doc(fb.db,'memberships',b.dataset.remove));
      await refreshMemberships();mount();
    }catch(err){msg('cloudMsg',authErrorAr(err&&err.code))}});
}
window.AKCloud={canEnter,gate,mount,schedule,syncNow,signOut,idToken:async()=>user?user.getIdToken():'',get ownerMode(){return ownerMode},
  get user(){return user},get profile(){return profile}};

function startFirebase(){
  if(firebaseStarted)return;firebaseStarted=true;
  loadFirebase().then(()=>{
    fb.A.onAuthStateChanged(fb.auth,async u=>{
      if((user&&user.uid)!==(u&&u.uid))authEpoch++;
      user=u;
      if(ownerMode){ready=true;rerender();return}
      if(u&&u.emailVerified){
        try{await hydrate()}catch(e){profile=null}
      }else{profile=null;hydratedUid=null}
      ready=true;rerender();
    });
  }).catch(()=>{loadError=true;ready=true;rerender()});
}
// The private owner link marks the device from app.js; enter at once then.
addEventListener('ak-owner-device',()=>{if(ownerMarked()){ownerMode=true;clearTimeout(syncTimer);rerender()}});
addEventListener('storage',e=>{
  if(e.key!=='ak_owner_device')return;
  ownerMode=ownerMarked();
  if(!ownerMode&&!firebaseStarted){ready=false;startFirebase()}
  rerender();
});
if(ownerMode)ready=true;else startFirebase();
})();
