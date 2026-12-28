'use strict';
/* AK Language accounts + teacher dashboard (Firebase Auth + Firestore).
   Registration with email/password is required before any content. No guest entry.
   Progress is cached locally under the existing ak_public_v1 key and synced to
   users/{uid}; the photo never leaves the device. */
(function(){
const FB='https://www.gstatic.com/firebasejs/10.12.2/';
const CONFIG={apiKey:'AIzaSyDBuKAO8AYKfH7e6Uaw2FdOtZrz7B_IKAw',authDomain:'ak-language.firebaseapp.com',projectId:'ak-language',storageBucket:'ak-language.firebasestorage.app',messagingSenderId:'588174891143',appId:'1:588174891143:web:04a4b2797d9d1568f38022'};
const OWNER_KEY='ak_owner_uid';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bridge=()=>window.AKState;
const ar=()=>{const b=bridge();return !b||b.get().lang==='ar'};
const t=(a,e)=>ar()?a:e;
let fb=null,user=null,profile=null,ready=false,loadError=false,syncTimer=null,syncing=false,pendingSync=false,hydratedUid=null;
let myMemberships=[],myClasses=[],classMembers={};

function summaryOf(S){
  const mastered=Object.values(S.words||{}).filter(w=>w&&w.mastered).length;
  const certs=Object.keys(S.certs||{});
  const days=Object.keys(S.days||{}).filter(d=>S.days[d]>0).sort();
  return {level:S.level||'',answers:+S.answers||0,mastered,certs,
    exitBest:Object.fromEntries(Object.entries(S.exitBest||{}).map(([k,v])=>[k,+v||0])),
    lastActive:days.length?days[days.length-1]:''};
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
  const a=sanitize(local),b=sanitize(cloud),r=sanitize(b);
  r.answers=Math.max(a.answers,b.answers);r.prod=Math.max(a.prod,b.prod);
  r.level=a.level||b.level;
  r.name=b.name||a.name;r.photo=a.photo||'';r.regDone=true;
  r.days={...b.days};for(const[k,v]of Object.entries(a.days))r.days[k]=Math.max(+v||0,+r.days[k]||0);
  r.words={...b.words};
  for(const[k,v]of Object.entries(a.words)){const w=r.words[k];
    if(!w)r.words[k]=v;
    else r.words[k]={...w,...v,mastered:!!(w.mastered||v.mastered),
      box:Math.max(+w.box||0,+v.box||0),due:[w.due,v.due].filter(Boolean).sort().pop()||w.due||v.due}}
  const union=(x,y,key)=>{const m=new Map();[...(y||[]),...(x||[])].forEach(i=>m.set(key(i),i));return[...m.values()]};
  r.favs=union(a.favs,b.favs,x=>String(x));r.saved=union(a.saved,b.saved,x=>String(x));
  r.unitsDone=union(a.unitsDone,b.unitsDone,x=>String(x));
  r.errors=union(a.errors,b.errors,x=>JSON.stringify(x)).slice(-100);
  r.writing=union(a.writing,b.writing,x=>JSON.stringify(x)).slice(-50);
  for(const f of['exitBest','exit','certProd','prodPrompt','certs','daily','speaking'])
    r[f]={...(b[f]||{}),...(a[f]||{})};
  for(const lv of Object.keys(r.exitBest))r.exitBest[lv]=Math.max(+a.exitBest[lv]||0,+b.exitBest[lv]||0);
  r.lang=a.lang||b.lang;r.settings=a.settings;r.reminder=a.reminder;
  return sanitize(r);
}
function authErrorAr(code){
  const m={
   'auth/email-already-in-use':t('الإيميل ده مسجل قبل كده. سجّل دخول، أو استخدم «نسيت كلمة السر».','This email is already registered. Sign in or reset your password.'),
   'auth/invalid-email':t('الإيميل مش مكتوب صح.','That email looks invalid.'),
   'auth/weak-password':t('كلمة السر ضعيفة. خليها 8 حروف أو أرقام على الأقل.','Weak password. Use at least 8 characters.'),
   'auth/invalid-credential':t('الإيميل أو كلمة السر غلط.','Wrong email or password.'),
   'auth/wrong-password':t('كلمة السر غلط.','Wrong password.'),
   'auth/user-not-found':t('مفيش حساب بالإيميل ده. اعمل حساب جديد.','No account with this email. Create one.'),
   'auth/too-many-requests':t('محاولات كتير. استنى شوية وجرّب تاني.','Too many attempts. Wait a bit and retry.'),
   'auth/network-request-failed':t('مشكلة في النت. اتأكد من الاتصال وجرّب تاني.','Network problem. Check your connection and retry.'),
   'permission-denied':t('مش مسموح بالعملية دي لحسابك.','This action is not allowed for your account.'),
   'unavailable':t('الخدمة مش متاحة دلوقتي. جرّب بعد شوية.','The service is unavailable right now. Try again soon.')};
  return m[code]||t('حصلت مشكلة. جرّب تاني، ولو استمرت حدّث الصفحة.','Something went wrong. Retry, or refresh the page.');
}
const validClassCode=c=>/^[A-HJ-NP-Z2-9]{8}$/.test(String(c||'').trim().toUpperCase());
window.AKCloudPure={mergeState,summaryOf,cloudState,authErrorAr,validClassCode};

async function loadFirebase(){
  const [appMod,authMod,fsMod]=await Promise.all([
    import(FB+'firebase-app.js'),import(FB+'firebase-auth.js'),import(FB+'firebase-firestore.js')]);
  const app=appMod.initializeApp(CONFIG);
  fb={auth:authMod.getAuth(app),db:fsMod.getFirestore(app),A:authMod,F:fsMod};
  await authMod.setPersistence(fb.auth,authMod.browserLocalPersistence).catch(()=>{});
}
function rerender(){const b=bridge();if(b)b.render()}
function canEnter(){return ready&&!!user&&user.emailVerified&&!!profile}
function gate(){
  const app=document.querySelector('#app');if(!app)return;
  document.querySelector('#mainNav').innerHTML='';
  const chip=document.querySelector('#profileChip');if(chip)chip.hidden=true;
  if(loadError){app.innerHTML=`<section class="register-wrap"><div class="card register-card">
    <p class="eyebrow">AK Language</p><h1>${t('تعذر تحميل تسجيل الدخول','Sign-in could not load')}</h1>
    <p class="muted">${t('المحتوى مش هيفتح من غير حساب. اتأكد من النت وجرّب تاني.','Content will not open without an account. Check your connection and retry.')}</p>
    <button class="btn" onclick="location.reload()">${t('إعادة المحاولة','Retry')}</button></div></section>`;return}
  if(!ready){app.innerHTML=`<section class="register-wrap"><div class="card register-card">
    <p class="eyebrow">AK Language</p><h1>${t('جاري التحميل…','Loading…')}</h1></div></section>`;return}
  if(user&&!user.emailVerified){verifyScreen(app);return}
  if(user&&user.emailVerified&&!profile){app.innerHTML=`<section class="register-wrap"><div class="card register-card">
    <p class="eyebrow">AK Language</p><h1>${t('تعذر تحميل حسابك','Your account could not load')}</h1>
    <p class="muted">${t('تقدمك المحلي محفوظ زي ما هو. اتأكد من النت وجرّب تاني.','Your local progress is untouched. Check your connection and retry.')}</p>
    <p class="row"><button class="btn" onclick="location.reload()">${t('إعادة المحاولة','Retry')}</button>
    <button class="btn ghost2" id="auOut2">${t('تسجيل الخروج','Sign out')}</button></p></div></section>`;
    document.getElementById('auOut2').onclick=()=>signOut();return}
  authScreen(app);
}
function msg(id,text,ok){const el=document.getElementById(id);if(el){el.textContent=text;el.className='auth-msg '+(ok?'ok':'bad')}}
function authScreen(app){
  const S=bridge().get();
  app.innerHTML=`<section class="register-wrap"><div class="card register-card">
  <p class="eyebrow">AK Language</p><h1>${t('سجّل عشان تبدأ','Sign in to start')}</h1>
  <p class="muted">${t('التسجيل بالإيميل وكلمة سر مطلوب قبل الدروس والاختبارات، عشان تقدمك يتحفظ في حسابك وتكمل من أي جهاز.','Email and password registration is required before lessons and tests, so your progress is saved to your account on any device.')}</p>
  <div class="auth-tabs" role="tablist">
    <button type="button" id="tabLogin" class="btn">${t('عندي حساب','I have an account')}</button>
    <button type="button" id="tabSignup" class="btn ghost2">${t('حساب جديد','New account')}</button>
  </div>
  <form id="authForm" novalidate>
    <div id="signupFields" hidden>
      <label for="auName">${t('اسمك','Your name')}</label>
      <input id="auName" maxlength="80" autocomplete="name" value="${esc(S.name||'')}">
      <label for="auRole">${t('نوع الحساب','Account type')}</label>
      <select id="auRole"><option value="student">${t('طالب','Student')}</option><option value="teacher">${t('معلم','Teacher')}</option></select>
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
    document.getElementById('auPass').autocomplete=m==='signup'?'new-password':'current-password'};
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
        if(pass.length<8)throw{code:'auth/weak-password'};
        const cred=await fb.A.createUserWithEmailAndPassword(fb.auth,email,pass);
        await fb.A.updateProfile(cred.user,{displayName:name}).catch(()=>{});
        await saveProfileDoc(cred.user,name,role);
        await fb.A.sendEmailVerification(cred.user);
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
    try{await fb.A.sendEmailVerification(user);msg('authMsg',t('اتبعت لينك تفعيل جديد.','A new verification link was sent.'),true)}
    catch(err){msg('authMsg',authErrorAr(err&&err.code))}};
  document.getElementById('auOut').onclick=()=>signOut();
}
async function saveProfileDoc(u,name,role){
  const {doc,setDoc,serverTimestamp}=fb.F;
  await setDoc(doc(fb.db,'users',u.uid),{
    name:name||u.displayName||'',email:u.email||'',role:role==='teacher'?'teacher':'student',
    createdAt:serverTimestamp(),updatedAt:serverTimestamp()},{merge:true});
}
async function hydrate(){
  if(!user||!user.emailVerified||hydratedUid===user.uid)return;
  const b=bridge(),{doc,getDoc,setDoc,serverTimestamp}=fb.F;
  const ref=doc(fb.db,'users',user.uid);
  let snap=await getDoc(ref);
  if(!snap.exists()){
    await saveProfileDoc(user,user.displayName||b.get().name||'','student');
    snap=await getDoc(ref);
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
  merged.photo=localOwner===user.uid||!localOwner?(local.photo||''):'';
  merged.regDone=true;
  b.set(merged);b.saveLocal();
  // Confirm cloud save before tagging the cache as this account's.
  await setDoc(ref,{name:merged.name,email:user.email||profile.email||'',
    summary:summaryOf(merged),stateJson:cloudState(merged),
    stateUpdatedAt:serverTimestamp(),updatedAt:serverTimestamp()},{merge:true});
  localStorage.setItem(OWNER_KEY,user.uid);
  hydratedUid=user.uid;
  await refreshMemberships();
}
function schedule(){
  if(!canEnter()||hydratedUid!==user.uid)return;
  clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,2500);
}
async function syncNow(){
  if(!canEnter()||hydratedUid!==user.uid)return;
  if(syncing){pendingSync=true;return}
  syncing=true;
  try{
    const b=bridge(),S=b.get(),{doc,setDoc,updateDoc,serverTimestamp}=fb.F;
    const summary=summaryOf(S);
    await setDoc(doc(fb.db,'users',user.uid),{name:S.name||profile.name||'',
      summary,stateJson:cloudState(S),stateUpdatedAt:serverTimestamp(),
      updatedAt:serverTimestamp()},{merge:true});
    for(const m of myMemberships){
      await updateDoc(doc(fb.db,'memberships',m.id),
        {studentName:S.name||m.studentName,summary,updatedAt:serverTimestamp()}).catch(()=>{});
    }
  }catch(e){/* local cache remains; next save retries */}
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
  if(profile&&profile.role==='teacher'){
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
  await syncNow().catch(()=>{});
  hydratedUid=null;profile=null;myMemberships=[];myClasses=[];classMembers={};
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
  const S=bridge().get(),isTeacher=profile.role==='teacher';
  const statusAr=s=>({pending:t('في انتظار موافقة المعلم','Waiting for teacher approval'),
    approved:t('مقبول في الفصل','Approved in class'),
    rejected:t('مرفوض','Rejected')}[s]||s);
  let html=`<div class="card"><h2>${t('حسابي','My account')}</h2>
  <p>${esc(profile.name||S.name)} · <span dir="ltr">${esc(user.email||'')}</span> · ${isTeacher?t('معلم','Teacher'):t('طالب','Student')}</p>
  <p class="muted small">${t('تقدمك محفوظ في حسابك وبيتزامن تلقائيًا. صورتك على جهازك بس ومش بتتبعت للمعلم.','Your progress is saved to your account and syncs automatically. Your photo stays on your device and is not sent to the teacher.')}</p>
  <p><button class="btn ghost2" id="cloudOut">${t('تسجيل الخروج','Sign out')}</button></p>
  <p id="cloudMsg" class="auth-msg" role="alert"></p></div>`;
  if(!isTeacher){
    html+=`<div class="card"><h2>${t('فصلي','My class')}</h2>
    ${myMemberships.length?myMemberships.map(m=>`<p><b>${esc(m.className||'')}</b> — ${esc(statusAr(m.status))}</p>`).join('')
      :`<p class="muted">${t('لسه مش منضم لفصل. لو معلمك اداك كود فصل، دخّله هنا.','You have not joined a class yet. If your teacher gave you a class code, enter it here.')}</p>`}
    <label for="joinCode">${t('كود الفصل','Class code')}</label>
    <p class="row"><input id="joinCode" maxlength="8" dir="ltr" style="max-width:200px;text-transform:uppercase">
    <button class="btn" id="joinBtn">${t('اطلب الانضمام','Request to join')}</button></p></div>`;
  }else{
    html+=`<div class="card"><h2>${t('لوحة المعلم','Teacher dashboard')}</h2>
    <label for="className">${t('اسم فصل جديد','New class name')}</label>
    <p class="row"><input id="className" maxlength="80" style="max-width:320px">
    <button class="btn" id="createClass">${t('اعمل فصل','Create class')}</button></p>`;
    for(const c of myClasses){
      const members=classMembers[c.id]||[];
      const pending=members.filter(m=>m.status==='pending');
      const approved=members.filter(m=>m.status==='approved');
      html+=`<h3>${esc(c.name)}</h3>
      <p>${t('كود الفصل','Class code')}: <b dir="ltr">${esc(c.code)}</b>
      <button class="btn ghost2" data-copy="${esc(c.code)}">${t('انسخ الكود','Copy code')}</button></p>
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
  const joinBtn=document.getElementById('joinBtn');
  if(joinBtn)joinBtn.onclick=async()=>{
    const code=document.getElementById('joinCode').value.trim().toUpperCase();
    if(!validClassCode(code)){msg('cloudMsg',t('كود الفصل 8 حروف وأرقام. اتأكد منه من معلمك.','A class code is 8 letters/digits. Check it with your teacher.'));return}
    joinBtn.disabled=true;
    try{
      const {doc,getDoc,setDoc,serverTimestamp}=fb.F;
      const codeSnap=await getDoc(doc(fb.db,'classCodes',code));
      if(!codeSnap.exists()||codeSnap.data().active!==true)
        throw{code:'class-not-found'};
      const cd=codeSnap.data();
      const mid=cd.classId+'_'+user.uid;
      const existing=await getDoc(doc(fb.db,'memberships',mid));
      if(existing.exists()){msg('cloudMsg',t('انت طلبت الانضمام للفصل ده قبل كده، وحالتك: ','You already requested this class. Status: ')+statusAr(existing.data().status),true);return}
      const S2=bridge().get();
      await setDoc(doc(fb.db,'memberships',mid),{
        classId:cd.classId,className:cd.className||'',code,teacherUid:cd.teacherUid,
        studentUid:user.uid,studentName:S2.name||profile.name||'',studentEmail:user.email||'',
        status:'pending',summary:summaryOf(S2),
        createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
      await refreshMemberships();mount();
      msg('cloudMsg',t('اتبعت طلب الانضمام. استنى موافقة المعلم.','Join request sent. Wait for your teacher to approve.'),true);
    }catch(err){
      msg('cloudMsg',err&&err.code==='class-not-found'
        ?t('كود الفصل ده مش موجود. اتأكد من الحروف والأرقام.','That class code does not exist. Check the letters and digits.')
        :authErrorAr(err&&err.code));
    }finally{joinBtn.disabled=false}
  };
  const createBtn=document.getElementById('createClass');
  if(createBtn)createBtn.onclick=async()=>{
    const name=document.getElementById('className').value.trim();
    if(!name){msg('cloudMsg',t('اكتب اسم الفصل الأول.','Write the class name first.'));return}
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
window.AKCloud={canEnter,gate,mount,schedule,syncNow,signOut,
  get user(){return user},get profile(){return profile}};

loadFirebase().then(()=>{
  fb.A.onAuthStateChanged(fb.auth,async u=>{
    user=u;
    if(u&&u.emailVerified){
      try{await hydrate()}catch(e){profile=null}
    }else{profile=null;hydratedUid=null}
    ready=true;rerender();
  });
}).catch(()=>{loadError=true;ready=true;rerender()});
})();
