const mitraBox=$('#mitraDialog')
const mitraSession={
 owner:'',turns:[],mode:'local',language:'auto',request:null,online:false,loading:false,recording:null
}
const mitraAudience=()=>view==='market'?'market':role()
const mitraTitle=()=>t('Ask Mitra','मित्र से पूछें')
const mitraLoc=()=>mitraSession.language==='auto'?lang:mitraSession.language
const mitraPack=()=>mitraPacks[mitraLoc()]||mitraPacks[lang]
const aiModes=()=>[['local',t('Quick help','त्वरित मदद')],...(mitraSession.online?[['online',t('Online AI','ऑनलाइन AI')]]:[]),['device',t('Device AI','डिवाइस AI')]]
// Quick help has hand-written translations. For AI, also allow an explicit
// target language, even when the user types in a different script.
const mitraLanguages=new Map(Object.entries(mitraPacks).map(([code,p])=>[code,p.name]))
function mitraLanguageOptions(){
 const m=mitraSession
 const basic=[['auto',t('Auto language','अपने आप')],...Object.keys(mitraPacks).map(code=>[code,mitraLanguages.get(code)])]
 let html=opts(basic,m.language)
 if(m.mode==='local'||!Intl.DisplayNames)return html
 const names=new Intl.DisplayNames(['en'],{type:'language',fallback:'none'})
 const codes='aa ab ae af ak am an ar av ay az ba be bg bh bi bm bo br bs ca ce ch co cr cs cu cv cy da de dv dz ee el eo es et eu fa ff fi fj fo fr fy ga gd gl gn gv ha he ho hr ht hu hy hz ia id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km ko kr ks ku kv kw ky la lb lg li ln lo lt lu lv mg mh mi mk mn mo ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om os pi pl ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq sr ss st su sv sw tg th ti tk tl tn to tr ts tt tw ty ug uk uz ve vi vo wa wo xh yi yo za zh zu brx doi gom kok mai mni sat bho'.split(' ')
 const other=[]
 for(const code of codes){
  const name=names.of(code)
  if(!name)continue
  mitraLanguages.set(code,name)
  other.push([code,name])
 }
 other.sort((a,b)=>a[1].localeCompare(b[1]))
 return html+`<optgroup label="${t('More languages · AI','अन्य भाषाएँ · AI')}">${opts(other,m.language)}</optgroup>`
}
const mitraPromptTopics=()=>{
 switch(mitraAudience()){
 case 'farmer':return ['sell','rates','payment','storage']
 case 'consumer':return ['shop','orders','cancel','discount']
 case 'business':return ['bulk','shop','orders','storage']
 default:return ['sell','shop','payment','orders','storage','discount']
 }
}
function mitraTopic(topic,code){
 const pack=mitraPacks[code]||mitraPacks[lang]
 if(pack.topics[topic])return pack.topics[topic]
 const extra=mitraMore[topic]
 if(!extra)return null
 const i=code==='hi'?2:0
 return {title:extra[i],answer:extra[i+1]}
}
function resetMitra(){
 mitraSession.request?.abort()
 mitraSession.recording?.abort()
 window.speechSynthesis?.cancel()
 mitraBox.close()
 mitraBox.replaceChildren()
 Object.assign(mitraSession,{turns:[],request:null,owner:'',mode:'local',language:'auto',recording:null})
}
function updateMitraDock(){
 const visible=me&&(view==='market'||is('farmer','consumer','business'))
 const owner=visible?[me,district,mitraAudience()].join(':'):''
 if(owner!==mitraSession.owner)resetMitra()
 mitraSession.owner=owner
 const dock=$('#assistantDock')
 dock.replaceChildren()
 if(!visible)return
 const button=`<button data-go="helpBot" class="mitraLaunch" aria-label="${mitraTitle()}" aria-haspopup="dialog">${icon('spark')}<span>${mitraTitle()}</span><b>${t('Mitra','मित्र')}</b></button>`
 if(view==='market')dock.innerHTML=button
 else $('#top .tools').insertAdjacentHTML('afterbegin',button)
}
function mitraGuide(topic,id){
 const who=mitraAudience()
 if(view==='offer')return // Do not navigate away from a partly filled offer.
 const buy=['shop','orders','cancel','discount','quantity','saved','pickup']
 const farmer=['sell','network','payment','storage','guide','weather']
 const destination=buy.includes(topic)?'consumer':farmer.includes(topic)?'farmer':topic==='bulk'?'business':who
 if(who!=='market'&&who!==destination&&!(who==='business'&&destination==='consumer'))return
 if(topic==='register')return {action:'register',text:t('Register','पंजीकरण')}
 if(who==='market'){
  if(destination==='market')return
  return {action:'enter:'+destination,text:roleText(destination)+' · '+t('Open demo','डेमो खोलें')}
 }
 const paths={
  sell:['new'+(id?':'+id:''),newOffer()],
  rates:[who==='farmer'&&id?'rate:'+id:'home',who==='farmer'?t('View prices','भाव देखें'):t('Open market','बाज़ार देखें')],
  network:['directory',t('Find buyers','खरीदार खोजें')],
  storage:['storage',t('Storage','भंडारण')],
  payment:['offers',t('My offers','मेरे प्रस्ताव')],
  guide:['grow:'+(id||'0'),t('Grow guide','खेती की सलाह')],
  weather:['weather',t('Weather','मौसम')],
  shop:['home',t('Open market','बाज़ार देखें')],
  saved:['home',t('Open market','बाज़ार देखें')],
  pickup:['bag',t('Basket','टोकरी')],
  quantity:['bag',t('Basket','टोकरी')],
  orders:['orders',t('My orders','मेरे ऑर्डर')],
  cancel:['orders',t('My orders','मेरे ऑर्डर')],
  discount:['bag',t('Basket','टोकरी')],
  dispute:who==='farmer'?['offers',t('My offers','मेरे प्रस्ताव')]:['orders',t('My orders','मेरे ऑर्डर')],
  bulk:['new',bulkLabel()]
 }
 const path=paths[topic]
 if(path)return {action:path[0],text:path[1]}
}
function mitraRateText(id,code){
 if(!id||!db.crops.some(c=>c.active&&c.id===id))return ''
 const values=side=>['A','B'].map(grade=>grade+' '+rupees(price(db,id,district,side,grade))+'/kg').join(' · ')
 const who=mitraAudience()
 const buy=values('buy'),sell=values('sell')
 const rate=who==='market'?t('Farmer','किसान')+' '+buy+'\n'+t('Shop','बाज़ार')+' '+sell:who==='farmer'?buy:sell
 return '\n\n'+products[id][code==='hi'?1:0]+' · '+district+'\n'+rate
}
function mitraLocalAnswer(topic,cropId,code){
 const pack=mitraPacks[code]||mitraPacks[lang]
 if(topic==='greet')return pack.greeting
 const info=mitraTopic(topic,code)
 if(!info){
  if(code==='en')return 'I couldn’t match that question. Try a topic below, or select an AI mode for a longer question.'
  if(code==='hi')return 'मैं यह सवाल समझ नहीं पाया। नीचे कोई विषय चुनें या ज़्यादा जानकारी के लिए AI मोड चुनें।'
  return pack.hint
 }
 return info.answer+(topic==='rates'?mitraRateText(cropId,code):'')
}
function helpBot(){
 const m=mitraSession
 if(!m.owner)return
 mitraBox.innerHTML=`<div class="mitraTop">
  <div class="line"><div class="row"><i>${icon('spark')}</i><div><h2 id="mitraTitle">${mitraTitle()}</h2>
  <small>${view==='market'?t('Market help','बाज़ार में मदद'):roleText(role())+' · '+city()}</small></div></div>
  <div class="row"><button class="icon" data-chat="clear" title="${t('Clear conversation','बातचीत मिटाएँ')}" aria-label="${t('Clear conversation','बातचीत मिटाएँ')}">${icon('reset')}</button>
  <button class="icon" data-chat="close" aria-label="${t('Close','बंद करें')}">${icon('close')}</button></div></div>
  <div class="mitraSettings"><label>${icon('globe')}<select id="replyLang" aria-label="${t('Reply language','जवाब की भाषा')}">${mitraLanguageOptions()}</select></label>
  <select id="mitraMode" aria-label="${t('Help mode','सहायता मोड')}">${opts(aiModes(),m.mode)}</select></div>
  <div id="modeHelp"></div></div>
  <div class="mitraBody"><div id="mitraLog" role="log" aria-live="polite"></div>
  <div id="mitraStatus" role="status"></div><div id="mitraTopics"></div></div>
  <form id="askForm"><div class="mitraCompose">
  <input name="question" dir="auto" type="text" required maxlength="600" autocomplete="off" aria-label="${t('Ask a question','प्रश्न पूछें')}">
  ${window.SpeechRecognition||window.webkitSpeechRecognition?`<button type="button" data-chat="mic" aria-label="${t('Speak a question','बोलकर पूछें')}" class="icon">${icon('mic')}</button>`:''}
  <button type="submit" class="icon green" aria-label="${t('Send','भेजें')}">${icon('send')}</button></div>
  <small>${t('Use sample details only. Never share passwords or OTPs.','केवल काल्पनिक विवरण दें। पासवर्ड या OTP कभी न दें।')}</small></form>`
 drawMitra()
 mitraBox.showModal()
 scrollMitra()
 if(location.protocol.startsWith('http')&&!m.online){
  fetch('/api/mitra',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout?.(4500)})
   .then(r=>r.ok&&r.headers.get('content-type')?.includes('application/json')?r.json():null)
   .then(info=>{
    if(!info?.mitra)return
    m.online=true
    if(mitraBox.open){
     $('#mitraMode').innerHTML=opts(aiModes(),m.mode)
     showMitraMode()
    }
   }).catch(()=>{})
 }
}
function mitraLoadingText(){
 const percent=mitraSession.percent
 return percent==null?t('Loading model…','मॉडल लोड हो रहा है…'):
  percent>=100?t('Starting AI…','AI शुरू हो रहा है…'):t('Loading','लोड हो रहा है')+' · '+percent+'%'
}
function showMitraMode(){
 const m=mitraSession
 const device=m.mode==='device'&&!mitraGenerator
 const online=m.mode==='online'
 const target=$('#modeHelp')
 if(device){
  target.innerHTML=`<p>${t('Run multilingual Qwen on this device. Download about 550–610 MB. Use Wi-Fi and a device with spare memory.','इस डिवाइस पर बहुभाषी Qwen चलाएँ। लगभग 550–610 MB डाउनलोड होगा। वाई-फाई और पर्याप्त मेमोरी चाहिए।')}</p>
   <button data-chat="download" class="btn soft" ${m.loading?'disabled':''}>${m.loading?mitraLoadingText():t('Load device AI','डिवाइस AI लोड करें')}</button>`
 }else{
  target.textContent=online?t('AI replies in your language. OpenAI receives your question and up to two previous exchanges.','आपकी भाषा में AI सहायता। सवाल और पिछली दो बातचीत OpenAI को भेजी जाएँगी।'):
   m.mode==='device'?t('AI runs here. Ask in your language. Check important answers.','AI इसी डिवाइस पर है। अपनी भाषा में पूछें। ज़रूरी जानकारी जाँचें।'):
   m.online?t('Quick answers on this device. Select Online AI for more languages.','त्वरित जवाब। ज़्यादा भाषाओं के लिए ऑनलाइन AI चुनें।'):
   t('Quick answers on this device. Select Device AI for more languages.','त्वरित जवाब। ज़्यादा भाषाओं के लिए डिवाइस AI चुनें।')
 }
}
function mitraBubble(msg,i){
 const user=msg.role==='user'
 const guide=user?null:mitraGuide(msg.topic,msg.cropId)
 return `<div class="mitraBubble ${user?'fromUser':''}">
   <p dir="auto" lang="${esc(msg.code)}">${esc(msg.content)}</p>
   ${user?'':`<div class="row flow">
    ${guide?`<button data-chat="jump" data-index="${i}">${esc(guide.text)} ${icon('chevron')}</button>`:''}
    ${window.speechSynthesis?`<button data-chat="speak" data-index="${i}" aria-label="${t('Listen','सुनें')}">${icon('sound')}</button>`:''}
    <small>${esc(msg.source||'Mitra')}</small></div>`}
  </div>`
}
function scrollMitra(){
 const box=$('.mitraBody')
 if(box)box.scrollTop=box.scrollHeight
}
function drawMitra(){
 const m=mitraSession,p=mitraPack()
 showMitraMode()
 $('#mitraLog').innerHTML=mitraBubble({role:'assistant',code:mitraLoc(),content:p.greeting},-1)+m.turns.map(mitraBubble).join('')
 $('#mitraTopics').innerHTML=mitraPromptTopics().map(id=>`<button data-chat="topic" data-topic="${id}" dir="auto">${esc(mitraTopic(id,mitraLoc()).title)}</button>`).join('')
 $('#askForm input').placeholder=p.hint
 $('#mitraStatus').textContent=m.request?t('Mitra is replying…','मित्र जवाब दे रहा है…'):''
 for(const el of $$('#mitraTopics button,#mitraMode,#replyLang,#askForm button'))el.disabled=!!m.request
 scrollMitra()
}
async function askMitra(raw,quick){
 const m=mitraSession,text=raw.trim()
 if(!text||m.request)return
 const prev=m.turns.at(-1)
 const detected=languageScripts.find(([,pattern])=>pattern.test(text))?.[0]
 const code=m.language==='auto'?(quick?lang:detected||lang):m.language
 const {topic,cropId}=quick?{topic:quick,cropId:''}:mitraMatch(text,mitraAudience(),prev?.topic)
 const model=m.mode==='online'||m.mode==='device'&&!!mitraGenerator
 const controller=new AbortController()
 m.request=controller
 m.turns.push({role:'user',content:text,code})
 $('#askForm input').value=''
 drawMitra()
 const fallback=mitraLocalAnswer(topic,cropId,code)
 let answer=fallback,source=t('Quick help','त्वरित मदद')
 let timer
 try{
  const extended=!mitraPacks[code]
  // Use the verified steps for a direct match, including on slower phones.
  const exact=m.mode==='device'&&!extended&&mitraPacks[code].topics[topic]&&
   (m.language!=='auto'||code!=='en'||/\b(my|how|where|can|what|order|cancel|payment|price|sell|buy|shop|storage)\b/i.test(text))
  if(model&&!exact&&(!quick||extended)&&!(topic==='rates'&&cropId)){
   const messages=m.turns.slice(-5).map(({role,content})=>({role,content:content.slice(0,800)}))
   const language=m.language==='auto'?'auto':mitraLanguages.get(m.language)
   if(m.mode==='online')timer=setTimeout(()=>controller.abort(),24000)
   answer=await mitraGenerate(m.mode,mitraAudience(),language,messages,controller.signal)
   source=m.mode==='online'?'Online AI':'Qwen · Device AI'
  }
 }catch{
  source=t('AI unavailable · Quick help','AI उपलब्ध नहीं · त्वरित मदद')
 }finally{
  clearTimeout(timer)
  if(m.request===controller){
   m.request=null
   m.turns.push({role:'assistant',content:answer,code,source,topic,cropId})
   m.turns=m.turns.slice(-20)
   drawMitra()
  }
 }
}
function mitraVoice(code=mitraLoc()){
 return code==='hi-Latn'?'hi-IN':code==='es'?'es-ES':mitraPacks[code]?code+'-IN':code
}
function dictateMitra(){
 const m=mitraSession
 if(m.recording){m.recording.stop();return}
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
 const speech=new Speech()
 m.recording=speech
 speech.lang=mitraVoice()
 speech.onresult=e=>{
  if(m.recording===speech)$('#askForm input').value=e.results[0][0].transcript.slice(0,600)
 }
 speech.onend=()=>{
  if(m.recording!==speech)return
  m.recording=null
  $('#mitraStatus').textContent=''
 }
 speech.onerror=()=>{
  if(m.recording!==speech)return
  m.recording=null
  $('#mitraStatus').textContent=t('Voice unavailable. Type your question instead.','आवाज़ उपलब्ध नहीं है। अपना सवाल लिखें।')
 }
 $('#mitraStatus').textContent=t('Listening… Tap the mic again to stop.','सुन रहा हूँ… रोकने के लिए माइक दबाएँ।')
 try{speech.start()}catch{speech.onerror()}
}
mitraBox.addEventListener('submit',e=>{
 e.preventDefault();e.stopPropagation()
 askMitra(e.target.elements.question.value)
})
mitraBox.addEventListener('change',e=>{
 const m=mitraSession
 if(e.target.id==='replyLang')m.language=e.target.value
 if(e.target.id==='mitraMode'){
  m.mode=e.target.value
  if(m.mode==='local'&&!mitraPacks[m.language])m.language='auto'
  $('#replyLang').innerHTML=mitraLanguageOptions()
  m.turns=[] // Never forward history from another mode.
 }
 drawMitra()
})
mitraBox.addEventListener('close',()=>{
 const m=mitraSession
 if(m.request){m.request.abort();m.request=null;m.turns.pop()}
 m.recording?.abort();m.recording=null
 window.speechSynthesis?.cancel()
})
mitraBox.addEventListener('click',async e=>{
 const el=e.target.closest('[data-chat]')
 if(!el)return
 const m=mitraSession,action=el.dataset.chat,msg=m.turns[Number(el.dataset.index)]
 switch(action){
 case 'close':mitraBox.close();break
 case 'clear':
  m.request?.abort();m.request=null;m.turns=[]
  m.recording?.abort();m.recording=null
  window.speechSynthesis?.cancel()
  $('#askForm input').value='';drawMitra();break
 case 'topic':
  await askMitra(el.textContent,el.dataset.topic);break
 case 'mic':dictateMitra();break
 case 'speak':{
  const speech=window.speechSynthesis
  const stop=speech.speaking
  speech.cancel()
  if(!stop){
   const voice=new SpeechSynthesisUtterance(msg?.content||mitraPack().greeting)
   const code=msg?.code||mitraLoc()
   voice.lang=mitraVoice(code)
   speech.speak(voice)
  }
  break
 }
 case 'jump':{
  const path=mitraGuide(msg.topic,msg.cropId)
  if(path){mitraBox.close();await locked(null,()=>click(...path.action.split(':')))}
  break
 }
 case 'download':{
  el.disabled=true;m.loading=true;m.percent=null;showMitraMode()
  let failed=false
  try{
   await mitraDevice(percent=>{
    if(m.percent===percent)return
    m.percent=percent
    const node=$('[data-chat="download"]')
    if(node)node.textContent=mitraLoadingText()
   })
  }catch{failed=true}
  m.loading=false
  if(mitraBox.open&&m.mode==='device'){
   showMitraMode()
   if(failed)$('#mitraStatus').textContent=t('The model could not load on this device. Quick help is available.','मॉडल लोड नहीं हो पाया। त्वरित मदद उपलब्ध है।')
  }
  break
 }
 }
})
