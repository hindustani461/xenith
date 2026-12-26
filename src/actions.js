function confirmStep(action,id,arg,description,label='Confirm'){
 dialog(label,`<p>${esc(description)}</p>${btn('confirmed:'+action+':'+(id||'')+':'+(arg||''),label,'green block')}${link('close','Go back')}`)
}
async function commitStep(action,id,arg){
 if(action==='orderStep'){
  await act('orderStep',{id,next:arg})
  go('orders','',true);orderDialog(id)
 }else{
  await act(action,{id,version:arg})
  go('deal',id,true)
 }
 notify(t('Updated','अपडेट हुआ'))
}
async function click(action,id,arg,extra){
 const deal=view==='deal'?getOffer(detailId):null
 const term=deal?current(deal):null
 switch(action){
 case 'market':go('market');break
 case 'jump':document.getElementById(id)?.scrollIntoView({behavior:'smooth'});break
 case 'enter':enterMarket(id,arg);break
 case 'helpBot':helpBot();break
 case 'farmList':offersFilter=id;go('offers');break
 case 'saveCrop':toggleSaved(id);break
 case 'freshStep':changeBasket(id,Number(arg));break
 case 'savedOnly':savedOnly=!savedOnly;go('home','',true);break
 case 'close':modal.close();break
 case 'home':case 'directory':case 'about':case 'guide':case 'orders':case 'admin':case 'offers':case 'storage':
  activeFilter='';offersFilter='All';storedOffer='';go(action);break
 case 'language':if(view==='offer')offerForm=collectOffer();lang=lang==='hi'?'en':'hi';save('lang',lang);go(view,detailId,true);break
 case 'account':account();break
 case 'register':register();break
 case 'login':login();break
 case 'logout':await logout();break
 case 'recover':login('recover');break
 case 'reset':resetDialog();break
 case 'resetNow':resetDemo();break
 case 'business':ensure(!cloud);loadUser('business');break
 case 'switch':
  ensure(!cloud&&quick(find(localState,'profiles',id)),'Sign in again to use this profile.')
  loadUser(id,arg?'deal':'home',arg||'');break
 case 'district':chooseDistrict();break
 case 'weather':weatherDialog();break
 case 'refreshWeather':await forecast(true);break
 case 'grow':chosenCrop=id;go('guide');break
 case 'rate':rateDetails(id);break
 case 'new':startOffer(id||cropOptions()[0]?.[0]);break
 case 'edit':startOffer('0','',id);break
 case 'request':startOffer(id,arg);break
 case 'contact':startOffer(db.centres.find(c=>c.id===id)?.accepts.find(i=>find(db,'crops',i).active)||cropOptions()[0]?.[0],id);break
 case 'addLine':editLines(true);break
 case 'removeLine':editLines(false,+id);break
 case 'filter':activeFilter=id||'';go('directory','',true);break
 case 'offerFilter':offersFilter=id;go(view,'',true);break
 case 'deal':go('deal',id);break
 case 'accept':confirmStep('accept',deal.id,term.id,'Accept version '+term.version+' for '+rupees(term.total)+' before inspection? This confirms the terms only.','Accept terms');break
 case 'decline':dialog('Reject proposal',field('Reason','reason','','text','required minlength="2" maxlength="200"')+submit('Reject terms','warn'),'decline');break
 case 'cancelOffer':confirmStep(action,deal.id,term.id,'Withdraw this offer? The other party will see the cancellation.','Cancel offer');break
 case 'counter':counterDialog();break
 case 'inspect':inspectDialog();break
 case 'schedule':case 'move':case 'deliver':await commitStep(action,deal.id,term.id);break
 case 'pay':confirmStep(action,deal.id,term.id,'Record '+rupees(deal.amount)+' as paid in the pilot? No funds will be transferred.','Record demo payment');break
 case 'confirmed':await commitStep(id,arg,extra);break
 case 'category':shopCategory=id;go(view,'',true);break
 case 'filters':filterDialog();break
 case 'clearFilters':savedOnly=false;shopGrade='A';shopMin='';shopSort='default';shopStock=false;shopOrigin='';shopCategory='All';shopSearch='';go(view,'',true);break
 case 'add':case 'lot':lotDialog(id,action==='add');break
 case 'remove':delete cart[id];saveCart();go(view,'',true);showCart();break
 case 'emptyCart':cart={};saveCart();go(view,'',true);break
 case 'checkout':showCart(true);break
 case 'bag':showCart();break
 case 'order':orderDialog(id);break
 case 'orderStep':
  if(['Cancelled','Paid'].includes(arg))confirmStep(action,id,arg,arg==='Paid'?'Record payment for this order? No real charge.':'Cancel the order and release stock?',arg==='Paid'?'Record payment':'Confirm cancellation')
  else await commitStep(action,id,arg)
  break
 case 'storeOffer':storedOffer=id;go('storage');break
 case 'clearOffer':storedOffer='';go('storage');break
 case 'facility':registerFacility();break
 case 'requestStorage':requestStorage(id);break
 case 'review':
  if(extra==='Declined'){
    pendingAction={table:id,id:arg,next:extra}
    dialog('Decline request',field('Reason','note','','text','required minlength="2" maxlength="150"')+submit('Decline','warn'),'review')
  }else{await act('review',{table:id,id:arg,next:extra});go(view,'',true);notify(extra)}
  break
 case 'availability':case 'toggle':
  await act(action,{table:id,id:arg});go(view,'',true);notify('Updated');break
 case 'manage':adminTab=id;go(view,'',true);break
 case 'setRate':editRate(id);break
 case 'centreForm':editCentre(id);break
 case 'dispute':pendingAction={table:id,id:arg};dialog('Report an issue',notes('Describe what happened','reason','','required minlength="4"')+submit('Submit to admin'),'dispute');break
 case 'resolve':pendingAction={id};dialog('Resolve dispute',notes('Resolution visible to both parties','reply','','required minlength="3"')+submit('Record resolution'),'resolve');break
 }
}
async function submitForm(form,button){
 const kind=form.dataset.form, fd=new FormData(form), b=Object.fromEntries(fd)
 if(['login','register','recover','newPassword'].includes(kind)){await authenticate(kind,b);return}
 if(kind==='district'){changeCity(b.district);go(view,detailId);return}
 if(kind==='offer'){
  const draft=button?.name==='draft'
  const id=await act('offer',{...collectOffer(),draft})
  offersFilter='All'
  go(draft?'offers':'deal',draft?'':id)
  notify(draft?t('Draft saved','ड्राफ्ट सेव हुआ'):t('Proposal sent. Waiting for agreement.','प्रस्ताव भेजा गया।'));return
 }
 if(['counter','message','decline','inspect'].includes(kind)){
  await act(kind,{...b,id:detailId,version:current(getOffer(detailId)).id,lines:readLines(form)})
  go(view,detailId,true)
  if(kind==='message'){$('.bubbles').scrollTop=$('.bubbles').scrollHeight;$('[name=body]').focus({preventScroll:true})}
  else notify(t('Recorded','दर्ज हुआ'))
  return
 }
 if(kind==='filters'){
   shopGrade=b.grade;shopOrigin=b.origin==='all'?'':b.origin;shopStock=b.stock==='stock';shopSort=b.sort;shopMin=b.min;go(view,'',true);return
 }
 if(kind==='add'){
  ensure(Number(b.qty)<=find(db,'lots',b.id).qty,'Insufficient stock.')
  cart[b.id]=Number(b.qty);saveCart();go(view,'',true);notify(t('Basket updated','टोकरी अपडेट हुई'));return
 }
 if(kind==='checkout'){
  const q=quoteCart(db,cart)
  const id=await act('order',{cart,slot:b.slot,centre:marketCentre().id,total:q.total})
  cart={};saveCart();go('orders');orderDialog(id);return
 }
 if(['facility','centre','booking','review','dispute','resolve','rate'].includes(kind)){
  if(kind==='facility')b.suitable=fd.getAll('suitable')
  if(kind==='centre')b.accepts=fd.getAll('accepts')
  if(kind==='booking'&&b.offer==='none')b.offer=''
  const pending=['review','dispute','resolve'].includes(kind)?pendingAction:{}
  await act(kind,{...b,...pending});go(view,detailId,true);notify(t('Saved','सेव हुआ'))
 }
}
async function locked(button,task){
 if(busy)return
 busy=true
 if(button)button.disabled=true
 const alert=modal.open?$('#modal .error'):$('#main form .error')||$('#alerts')
 if(alert){alert.textContent='';alert.classList.remove('error');if(alert.id!=='alerts')alert.classList.add('error')}
 try{await task()}catch(e){problem(e)}finally{
  busy=false;if(button)button.disabled=false
 }
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-go]')
 if(button)locked(button,()=>click(...button.dataset.go.split(':')))
})
document.addEventListener('invalid',e=>{const group=e.target.closest('details');if(group)group.open=true},true)
document.addEventListener('submit',e=>{
 e.preventDefault()
 locked(e.submitter,()=>submitForm(e.target,e.submitter))
})
document.addEventListener('input',e=>{
 const el=e.target
 const warning=el.closest('form')?.querySelector('.error')
 if(warning)warning.textContent=''
 if(el.id==='query'){
  if(is('farmer'))$('#catalogue').innerHTML=rateCards(el.value)
  else{shopSearch=el.value;$('#catalogue').innerHTML=shopCards()}
 }
 if(el.closest('#offerForm')){
  const line=el.closest('[data-line]')
  if(el.name==='to')for(const block of $$('[data-line]'))block.querySelector('[name=rate]').value=defaultRate(block.querySelector('[name=crop]').value,el.value)
  if(line&&el.name==='crop'){
    line.querySelector('.thumb').innerHTML=pic(el.value)
    line.querySelector('[name=rate]').value=defaultRate(el.value,$('[name=to]').value)
  }
  estimate()
 }
 if(el.closest('[data-form=inspect]'))previewInspection()
 if(el.closest('[data-form=booking]'))estimateStorage()
})
document.addEventListener('change',e=>{
 if(e.target.name==='role')profileFields()
 if(e.target.name==='guideCrop'){chosenCrop=e.target.value;go('guide','',true)}
})
modal.addEventListener('cancel',e=>{if(busy)e.preventDefault()})
window.addEventListener('offline',()=>forecast(true))
window.addEventListener('online',()=>forecast(true))
window.addEventListener('storage',e=>{if(e.key==='fm3.'+dbKey&&!cloud)sync()})
document.addEventListener('visibilitychange',sync)
$('#charts').addEventListener('load',()=>{if(view==='about')chart()})
async function start(){
 if(new URLSearchParams(location.search).get('shared')==='1'){
  try{await cloudStart();watchers=setInterval(()=>sync(),10000)}
  catch(e){
   $('#main').innerHTML=empty('Shared mode unavailable',e.message||'Check your Supabase configuration.')+'<p class="empty"><a href="./">Open separate local demo</a></p>'
  }
 }else{
  const id=read('tab',true)||read('last')||'farmer'
  loadUser(id,read('last')?'home':'market','',true)
 }
}
start().catch(problem)
