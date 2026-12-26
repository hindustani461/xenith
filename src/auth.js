// Demo and connected modes never mix their records. Tab-local identity makes role
// switching possible while multiple views share the same localStorage data.
let localState, localLogins=[], pendingAction='', watchers, recovery=false
const dbKey='pilot'
function getDemo(){
 const raw=read(dbKey)
 const pack=raw?JSON.parse(raw):{state:freshState(true),accounts:[]}
 localState=pack.state;localLogins=pack.accounts
 if(!raw)save(dbKey,JSON.stringify(pack))
}
function persist(){save(dbKey,JSON.stringify({state:localState,accounts:localLogins}))}
function session(id){
 me=id||''
 save('tab',me||'-',true)
 save('last',me||'-')
}
function changeCity(next){
 district=next;save('district',next)
 weather=null
 if(me)cart=JSON.parse(read('cart.'+me+'.'+next)||'{}')
}
function loadUser(id,page='home',detail='',init=false){
 getDemo()
 const p=localState.profiles.find(x=>x.id===id)
 if(!p?.active){session('');go('signin');return}
 session(id)
 db=visible(localState,me)
 changeCity(init&&regions.includes(read('district'))?read('district'):p.district)
 activeFilter='';offersFilter='All';shopSearch='';shopOrigin='';shopGrade='A';storedOffer='';savedOnly=false;shopCategory='All';shopMin='';shopSort='default';shopStock=false
 if(!p.sample)save('known.'+id,'true',true)
 go(page,detail)
}
function quick(p){return !cloud&&p.active&&(p.sample||read('known.'+p.id,true)==='true')}
function switchCard(p,redirect=''){
 return `<button type="button" class="pick line ${p.id===me?'selected':''}" data-go="switch:${p.id}${redirect}">
 <b class="avatar">${esc(initials(p.name))}</b><span class="grow"><b>${esc(p.name)}</b><small>${roleText(p.role)} · ${city(p.district)}</small></span>${icon(p.id===me?'check':'switch')}</button>`
}
function account(){
 const demo=!cloud
 const selectDemo=demo?localState.profiles.filter(p=>quick(p)).sort((a,b)=>Number(!a.sample)-Number(!b.sample)):[] 
 dialog(t('My account','मेरा खाता'),`${demo?btn('market','Market home','soft','home'):''}<div class="summary"><h3>${esc(self().name)}</h3><p>${roleText(role())} · ${city(self().district)}</p></div>
 <div class="row flow">${btn('register',t('Register','पंजीकरण'),'green','plus')}${demo?btn('login',t('Sign in','साइन इन')):''}${btn('logout',t('Sign out','साइन आउट'))}</div>
 ${demo?`<div><h3>${t('Switch demo account','डेमो खाता बदलें')}</h3><p class="sub small">${t('Fictional data stays in this browser. Switch roles to continue a deal.','डेटा इसी ब्राउज़र में रहता है। आगे बढ़ने के लिए भूमिका बदलें।')}</p></div><div class="stack tight">${selectDemo.map(p=>switchCard(p)).join('')}</div>`:
 '<p>Supabase · Use your email and password on another device.</p>'}
 ${link('about',t('About FasalMitra','फ़सलमित्र के बारे में'))}`)
}
function signInPage(){
 return `<section class="card signin stack"><h1>${t('Welcome to FasalMitra','फ़सलमित्र में स्वागत है')}</h1>
 <p>${t('Sell your harvest, buy produce or manage a collection centre.','फ़सल बेचें, सब्ज़ियाँ खरीदें या केंद्र सँभालें।')}</p>
 ${btn('login',t('Sign in','साइन इन'),'green block','user')}${btn('register',t('Create an account','नया खाता बनाएँ'))}
 ${!cloud?`<h3>${t('Try a demo account','डेमो खाता चुनें')}</h3><div class="stack tight">${localState.profiles.filter(p=>p.sample&&p.active).map(p=>switchCard(p)).join('')}</div>`:''}</section>`
}
function register(){
 const roles=['farmer','consumer','business','storage','centre']
 dialog(t('Create an account','नया खाता'),`${cloud?'<small>Supabase registration · Staff profiles require approval.</small>':`<p class="summary small">${t('Local demo. Use made-up details and a unique demo password. Never enter real personal information.','डेमो में केवल काल्पनिक जानकारी डालें।')}</p>`}
 ${select(t('Account type','भूमिका'),'role',roles.map(k=>[k,roleText(k)]),me&&is('consumer','business','storage')?role():'farmer')}
 ${field(t('Name or business name','नाम या व्यापार का नाम'),'name','','text','minlength="2" maxlength="50" required')}
 ${pair(field(t('Phone · 10 digits','फ़ोन · 10 अंक'),'phone','','tel','required pattern="[0-9]{10}" maxlength="10" inputmode="numeric" placeholder="0000000000"'),select(t('District','ज़िला'),'district',regions,district))}
 <div class="stack" id="profileExtra"></div>
 ${field(t('Email','ईमेल'),'email','','email','required autocomplete="email" placeholder="name@example.com"')}
 ${field(t('Password · 8+ characters','पासवर्ड · 8 अक्षर या अधिक'),'password','','password','required minlength="8" maxlength="100" autocomplete="new-password"')}
 ${submit(t('Register','पंजीकरण करें'))}${link('login',t('I already have an account','मेरा खाता है'))}`,'register')
 profileFields()
}
function profileFields(){
 const r=$('#modal [name=role]').value
 $('#profileExtra').innerHTML=r==='farmer'?field(t('Village','गाँव'),'village')+field(t('Farm size and crops','खेत का आकार और फ़सलें'),'farm','','text','required placeholder="2 acres, tomatoes" minlength="2" maxlength="180"'):
   r==='business'?select(t('Business type','व्यापार'),'kind',sectors):r==='centre'?'<small>Admin approval and centre assignment required before intake.</small>':''
}
function login(mode='login'){
 const reset=mode==='recover',newPass=mode==='newPassword'
 dialog(reset?t('Reset password','पासवर्ड रीसेट करें'):newPass?'Choose a new password':t('Sign in','साइन इन'),
 `${reset&&!cloud?'<p class="summary">Demo reset changes this browser only. Enter the sample phone on your profile. This does not verify identity by SMS.</p>':''}
 ${newPass?'':field(t('Email','ईमेल'),'email','','email','required autocomplete="email"')}
 ${reset&&!cloud?field('Sample phone on the account','phone','','tel','required pattern="[0-9]{10}"'):''}
 ${reset&&cloud?'':field(reset||newPass?t('New password','नया पासवर्ड'):t('Password','पासवर्ड'),'password','','password','required minlength="8" maxlength="100"')}
 ${submit(reset?(cloud?'Send reset email':'Reset demo password'):newPass?'Save password':t('Sign in','साइन इन'))}
 ${mode==='login'?link('recover',t('Forgot password?','पासवर्ड भूल गए?'))+link('register',t('Register instead','नया खाता बनाएँ')):''}`,mode)
}
async function demoVerifier(password,salt){
 // Browser-local convenience only. Anyone controlling this device can edit demo data.
 const enc=new TextEncoder()
 ensure(crypto.subtle,'Use the downloadable file or localhost for account registration.')
 const key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits'])
 const value=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:150000,hash:'SHA-256'},key,256)
 return Array.from(new Uint8Array(value)).join('.')
}
async function authenticate(kind,b){
 const email=b.email?.trim().toLowerCase()
 if(cloud)return cloudAccount(kind,{...b,email})
 getDemo()
 const acc=localLogins.find(x=>x.email===email)
 if(kind==='register'){
  ensure(!acc,'This email is already registered.')
  const id=uid(),salt=uid(),check=await demoVerifier(b.password,salt)
  getDemo()
  ensure(!localLogins.some(x=>x.email===email),'Email already registered.')
  localState=transact(localState,id,'register',b).state
  localLogins.push({id,email,salt,check});persist()
  const pending=b.role==='centre'
  if(!pending)loadUser(id)
  else {modal.close();if(me)db=visible(localState,me)}
  notify(pending?'Profile submitted. Ask the admin to approve your centre.':t('Account created','खाता बन गया'))
 }else if(kind==='login'){
  ensure(acc&&await demoVerifier(b.password,acc.salt)===acc.check,'Email or password does not match this browser.')
  ensure(find(localState,'profiles',acc.id).active,'Account pending approval or disabled.')
  loadUser(acc.id)
 }else if(kind==='recover'){
  ensure(acc&&find(localState,'profiles',acc.id).phone===b.phone,'Details do not match a demo account.')
  acc.salt=uid();acc.check=await demoVerifier(b.password,acc.salt);persist()
  login()
 }
}
async function logout(){
 if(cloud){const {error}=await cloud.auth.signOut({scope:'local'});if(error)throw error;me=''}
 else{save('known.'+me,null,true);session('')}
 db=null;cart={};go('signin')
}
function resetDialog(){
 dialog('Reset Demo Data',`<p>Restore the fictional profiles and sample stock? This removes local FasalMitra registrations, baskets, messages and transactions in this browser. Connected data is unaffected.</p>${btn('resetNow','Reset Demo Data','warn')}${btn('close','Cancel')}`)
}
function resetDemo(){
 resetMitra()
 ensure(!cloud)
 for(const store of [localStorage,sessionStorage]){
  for(const key of Object.keys(store))if(key.startsWith('fm3.'))store.removeItem(key)
 }
 for(const key of Object.keys(cache))delete cache[key]
 lang='en';district='Patna';shopCategory='All';shopMin='';shopSort='default';shopStock=false
 loadUser('farmer');notify('Demo restored')
}
async function act(action,input={}){
 if(cloud)return remote(action,input)
 const update=()=>{
  getDemo()
  ensure(localState.revision===db.revision,'Another tab changed the demo. Refresh before trying again.')
  const next=transact(localState,me,action,input)
  localState=next.state;persist();db=visible(localState,me)
  return next.result
 }
 return navigator.locks?navigator.locks.request('fm3-pilot',update):update()
}
async function remote(action,input={},poll=false){
 const before=db,who=me
 const {data,error}=await cloud.functions.invoke('fasal',{body:{action,input,revision:db?.revision,as:me}})
 if(error){
   let message=error.message
   try{message=(await error.context.json()).error||message}catch{}
   throw Error(message)
 }
 ensure(!data.error,data.error)
 if(poll&&(db!==before||me!==who||busy||modal.open||view==='offer'||document.querySelector('[name=body]')?.value))return
 if(data.pending){
  await logout()
  notify('Account awaiting approval or disabled. Contact the admin.')
  if(action!=='view')throw Error('This account is inactive.')
  return
 }
 db=data.state;me=data.me
 return data.result
}
async function cloudStart(){
 const config=await fetch('/config.json',{cache:'no-store'}).then(r=>r.json())
 ensure(config.url==='https://flflubmuzkotgdfjpved.supabase.co'&&config.publishableKey?.startsWith('sb_publishable_'),'Configure the project URL and publishable client key in hosting settings.')
 await new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js'
  script.onload=resolve;script.onerror=()=>reject(Error('Cannot load the Supabase client.'))
  document.head.append(script)
 })
 cloud=window.supabase.createClient(config.url,config.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}})
 cloud.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY'){recovery=true;setTimeout(()=>login('newPassword'),0)}})
 await restoreCloud()
}
async function restoreCloud(){
 const {data,error}=await cloud.auth.getSession()
 if(error)throw error
 me=null;db=null
 if(data.session){
  await remote('view')
  if(me)changeCity(self().district)
 }
 go(me?'home':'signin')
 if(recovery)login('newPassword')
}
async function cloudAccount(kind,b){
 const {email,password}=b,back=location.origin+location.pathname+'?shared=1'
 if(kind==='register'){
   const {password:ignored,email:address,...profileData}=b
   const {data,error}=await cloud.auth.signUp({email,password,options:{emailRedirectTo:back,data:{application:profileData}}})
   if(error)throw error
   if(!data.session){modal.close();notify('Check your email to confirm registration.');return}
 }else if(kind==='recover'){
   const {error}=await cloud.auth.resetPasswordForEmail(email,{redirectTo:back})
   if(error)throw error
   modal.close();notify('Check your inbox for the reset link.');return
 }else if(kind==='newPassword'){
   const {error}=await cloud.auth.updateUser({password})
   if(error)throw error
   recovery=false
 }else{
   const {error}=await cloud.auth.signInWithPassword({email,password})
   if(error)throw error
 }
 await restoreCloud()
}
function sync(){
 if(!me||busy||modal.open||['offer'].includes(view)||document.hidden||document.querySelector('[name=body]')?.value)return
 if(cloud){
  const revision=db.revision
  remote('view',{},true).then(()=>{if(db&&revision!==db.revision&&!busy&&!modal.open)go(view,detailId,true)}).catch(problem)
 }else{
  getDemo()
  if(!localState.profiles.some(p=>p.id===me&&p.active)){loadUser('');return}
  if(localState.revision!==db.revision){db=visible(localState,me);go(view,detailId,true)}
 }
}
