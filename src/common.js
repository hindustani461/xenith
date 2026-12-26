const $=selector=>document.querySelector(selector)
const $$=selector=>Array.from(document.querySelectorAll(selector))
const modal=$('#modal')
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const cache={}
let memoryOnly=false
function read(k,session=false){
 try{return (session?sessionStorage:localStorage).getItem('fm3.'+k)}catch{return cache[k]||null}
}
function save(k,v,session=false){
 try{
  const store=session?sessionStorage:localStorage
  if(v==null)store.removeItem('fm3.'+k)
  else store.setItem('fm3.'+k,v)
 }catch(err){
   if(err.name==='QuotaExceededError')throw Error('Browser storage is full. Free some space and retry.')
   memoryOnly=true
   cache[k]=v
 }
}
let lang=read('lang')||'en', district=read('district')||'Patna'
const t=(en,hi)=>lang==='hi'&&hi?hi:en
const city=(r=district)=>t(r,['पटना','नालंदा','नाशिक','कोलार'][regions.indexOf(r)])
let db,me,view='home',detailId='',cloud=null,busy=false,activeFilter='',timer,weather=null
let offersFilter='All',cart={},shopGrade='A',shopCategory='All',shopSort='default',shopStock=false,shopMin='',shopOrigin='',shopSearch=''
const nameOf=id=>db.profiles.find(p=>p.id===id)?.name||'Member'
const profile=id=>find(db,'profiles',id)
const self=()=>profile(me)
const role=()=>self().role
const is=(...roles)=>roles.includes(role())
const admin=()=>is('admin')
const crop=id=>t(products[id]?.[0],products[id]?.[1])
const rupees=n=>'₹'+Number(n).toLocaleString('en-IN',{maximumFractionDigits:2})
const quantity=n=>Number(n).toLocaleString('en-IN',{maximumFractionDigits:2})+' '+t('kg','किलो')
const dateTime=(x,time=true)=>{
 if(!x)return '—'
 const value=typeof x==='string'&&x.length===16?x+':00+05:30':x
 return new Date(value).toLocaleString(t('en-IN','hi-IN'),{timeZone:'Asia/Kolkata',day:'numeric',month:'short',...(time?{hour:'numeric',minute:'2-digit'}:{})})
}
const btn=(action,title,style='',symbol='')=>`<button type="button" class="btn ${style}" data-go="${esc(action)}">${symbol?icon(symbol):''}${esc(title)}</button>`
const link=(action,title)=>btn(action,title,'plain')
const submit=(title,style='green block',extra='')=>`<button type="submit" class="btn ${style}" ${extra}>${esc(title)}</button>`
const option=(value,label,pick)=>`<option value="${esc(value)}" ${String(value)===String(pick)?'selected':''}>${esc(label)}</option>`
const opts=(entries,pick)=>entries.map(o=>Array.isArray(o)?option(o[0],o[1],pick):option(o,o,pick)).join('')
const field=(label,key,value='',type='text',extra='required')=>`<label>${esc(label)}<input name="${key}" type="${type}" value="${esc(value)}" ${extra}></label>`
const numberField=(label,key,value,min=.01,max=1000000)=>field(label,key,value,'number',`min="${min}" max="${max}" step="0.01" required inputmode="decimal"`)
const select=(label,key,values,pick,extra='')=>`<label>${esc(label)}<select name="${key}" required ${extra}>${opts(values,pick)}</select></label>`
const notes=(label,key,value='',extra='')=>`<label>${esc(label)}<textarea name="${key}" rows="2" maxlength="400" ${extra}>${esc(value)}</textarea></label>`
const pair=(a,b)=>`<div class="pair">${a}${b}</div>`
const moneyLine=(label,value)=>`<div class="line receipt"><span>${esc(label)}</span><b>${esc(value)}</b></div>`
const tag=(label,color='')=>`<span class="tag ${color}">${esc(label)}</span>`
const status=s=>tag(s,['Rejected','Declined','Cancelled','Returned'].includes(s)?'red':['Proposed','Negotiating','Payment pending','Submitted','Pending','Open','Offer sent'].includes(s)?'amber':s==='Draft'||s==='Superseded'?'gray':'')
const empty=(title,copy='',action='')=>`<div class="empty">${icon('sprout')}<h3>${esc(title)}</h3><p class="sub">${esc(copy)}</p>${action}</div>`
const heading=(title,desc='',action='')=>`<div class="panelTitle line"><div><h1>${esc(title)}</h1>${desc?`<p class="sub">${esc(desc)}</p>`:''}</div>${action}</div>`
const cropOptions=()=>db.crops.filter(c=>c.active).map(c=>[c.id,crop(c.id)])
const roleText=r=>t(labels[r],{farmer:'किसान',consumer:'ग्राहक',business:'थोक खरीदार',centre:'केंद्र कर्मचारी',storage:'भंडारण',admin:'प्रशासक'}[r])
const initials=name=>name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()
function notify(msg){
 clearTimeout(timer)
 const el=$('#toast')
 el.textContent=msg;el.hidden=false
 timer=setTimeout(()=>el.hidden=true,3300)
}
function problem(e){
 const message=e.message||String(e)
 const el=modal.open?$('#modal .error'):$('#main form .error')||$('#alerts')
 el.classList.add('error')
 el.textContent=message
 el.scrollIntoView({block:'nearest'})
}
function dialog(title,body,kind='',wide=false){
 modal.classList.toggle('wide',wide)
 modal.innerHTML=`<div class="line modalHead"><h2 id="title">${esc(title)}</h2><button type="button" class="icon" data-go="close" aria-label="Close">${icon('close')}</button></div>
 <form class="stack modalBody" data-form="${kind}">${body}<p role="alert" class="error"></p></form>`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function go(page='home',id='',keep=false){
 const y=scrollY
 modal.close();view=page;detailId=id
 $('#alerts').textContent=''
 $('#alerts').classList.remove('error')
 document.documentElement.lang=t('en-IN','hi-IN')
 document.body.classList.toggle("marketView",page==="market"&&!!me)
 document.body.dataset.space=me&&view!=='market'?role():'market'
 header()
 updateMitraDock()
 if(page==="market"&&me)marketHeader()
 const pages={market,home,shop,orders,offers,offer:offerPage,deal:dealPage,directory,storage:storagePage,guide:guidePage,admin:adminPage,about,signin:signInPage}
 $('#main').innerHTML=me?(pages[page]||home)():signInPage()
 if(me&&page==='about')chart()
 if(me&&is('farmer')&&['home','guide'].includes(page))showWeather()
 if(me&&page==='offer')estimate()
 if(!keep)$('#main').focus({preventScroll:true})
 scrollTo(0,keep?y:0)
}
const farmerLinks=[['home','My farm','मेरा खेत','sprout'],['offers','My offers','मेरे प्रस्ताव','box'],['directory','Network','संपर्क','users'],['storage','Storage','भंडारण','centre'],['guide','Grow guide','खेती','leaf']]
function navigation(){
 if(is('farmer'))return farmerLinks
 if(is('consumer'))return [['home','Market','बाज़ार','shop'],['bag','Basket ('+Object.keys(cart).length+')','टोकरी ('+Object.keys(cart).length+')','basket'],['orders','My orders','मेरे ऑर्डर','receipt']]
 if(is('storage'))return [['home','My facilities','मेरे गोदाम','centre'],['storage','Bookings','बुकिंग','calendar']]
 if(admin())return [['home','Manage','प्रबंधन','list'],['offers','Deals','सौदे','box'],['orders','Orders','ऑर्डर','receipt'],['storage','Storage','भंडारण','centre']]
 if(is('centre'))return [['home','Incoming','आवक','box'],['orders','Orders','ऑर्डर','receipt'],['storage','Storage','भंडारण','centre']]
 return [['home','Shop','खरीदें','basket'],['orders','Orders','ऑर्डर','receipt'],...(is('business')?[['offers','Bulk deals','थोक सौदे','box'],['directory','Network','संपर्क','users'],['storage','Storage','भंडारण','centre']]:[])]
}
function header(){
 const tabs=me?navigation():[]
 const tab=['offer','deal'].includes(view)?(is('centre')?'home':'offers'):view
 const top=`<button type="button" class="brand" data-go="${me&&!cloud?'market':'home'}">${logo}<span>Fasal<span>Mitra</span></span></button>`
 const language=`<button class="row lang" data-go="language">${icon('globe')}${t('हिन्दी','English')}</button>`
 $('#top').innerHTML=`<div class="wrap line topbar">${top}
 ${tabs.length?`<nav class="nav" aria-label="Menu">${tabs.map(([id,en,hi,i])=>`<button class="${tab===id?'active':''}" data-go="${id}">${icon(i)}${t(en,hi)}</button>`).join('')}</nav>`:''}
 <div class="row tools">${language}
 ${me?`<button class="profile" data-go="account" aria-label="${cloud?'Account':'Switch demo account'}"><b class="avatar">${esc(initials(self().name))}</b><span><b>${esc(self().name)}</b><small>${roleText(role())}${cloud?'':`<em class="demoRole"> · ${t('Demo','डेमो')}</em>`}</small></span>${icon('down')}</button>`:btn('register',t('Register','पंजीकरण'),'green')}
 </div></div>`
 $('#footer').innerHTML=`<div class="line flow"><div class="row flow">${me?link('about',t('About FasalMitra','फ़सलमित्र के बारे में')):''}${cloud?'':link('reset',t('Reset Demo Data','डेमो रीसेट करें'))}</div>
 ${cloud?tag('Supabase connected'):tag(memoryOnly?'Memory only · Storage blocked':t('Demo · Saved in this browser only','डेमो · सिर्फ इस ब्राउज़र में सेव'),'amber')}</div>
 <p>${t('Prototype · Verify sample rates, weather fallbacks, crop advice and business assumptions in the field. No money or goods change hands.','प्रोटोटाइप · भाव, मौसम, खेती की सलाह और व्यावसायिक मान्यताओं की पुष्टि करें। कोई वास्तविक लेन-देन नहीं होता।')}</p>`
}
