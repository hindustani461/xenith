let storedOffer=''
function storagePage(){
 const partner=is('storage')
 const list=db.facilities.filter(f=>admin()||(partner?f.owner===me:f.status==='Accepted'&&profile(f.owner).active)).sort(recent)
 const books=db.bookings.slice().sort(recent)
 const showFacilities=!(partner&&view==='storage')
 const showBookings=!(partner&&view==='home')
 return heading(partner?(showFacilities?'My facilities':'Booking requests'):t('Produce storage','भंडारण'),t('Sample sites and rates per kg per day. Confirm availability with the partner.','उदाहरण केंद्र और प्रति किलो प्रतिदिन का भाव।'),partner?btn('facility','Register facility','green','plus'):'')+
 `${storedOffer&&is('centre','business','farmer')?`<div class="line summary">${t('For offer','प्रस्ताव')} #${reference({id:storedOffer})}${link('clearOffer','Clear')}</div>`:''}
 ${showFacilities?`<div class="tiles">${list.map(facilityCard).join('')||empty('No facilities available')}</div>`:''}
 ${showBookings?`<div class="section"><h2>${partner?'Incoming requests':'Storage requests'}</h2></div>
 <div class="history">${books.map(bookingCard).join('')||empty(t('No requests yet','कोई अनुरोध नहीं'))}</div>`:''}`
}
function reviewActions(table,r){
 const base='review:'+table+':'+r.id+':'
 return r.status==='Submitted'?btn(base+'Reviewed','Mark reviewed','soft'):r.status==='Reviewed'?
 `<div class="row flow">${btn(base+'Accepted','Accept','green')}${btn(base+'Declined','Decline','warn')}</div>`:''
}
function facilityCard(f){
 const can=is('storage','admin'),available=f.available&&f.status==='Accepted'
 return `<article class="card stack"><div class="line"><div class="row">${icon(f.type==='Cold storage'?'snow':'centre')}<h3>${esc(f.name)}</h3></div>${status(available?'Available':f.status==='Accepted'?'Paused':f.status)}</div>
 <p>${esc(f.type)} · ${esc(f.location)} · ${city(f.district)}</p>
 ${moneyLine('Total capacity',quantity(f.capacity))}${moneyLine('Temperature',f.low+' to '+f.high+'°C')}
 <p class="muted">${f.suitable.map(crop).join(', ')}<br>${esc(f.services)}</p>
 ${moneyLine('Sample rate',rupees(f.rate)+'/kg/day')}
 ${f.note?`<p>${esc(f.note)}</p>`:''}
 ${can?btn('availability:facilities:'+f.id,f.available?'Pause listing':'Enable listing'):available?btn('requestStorage:'+f.id,t('Request storage','अनुरोध करें'),'soft','calendar'):''}
 ${admin()?reviewActions('facilities',f):''}${can?historyBlock(f.id):''}</article>`
}
function chooseCrops(key,selected=[]){
 return `<fieldset><legend>Suitable crops</legend><div class="checks">${cropOptions().map(([id,c])=>`<label class="row"><input type="checkbox" name="${key}" value="${id}" ${selected.includes(id)?'checked':''}>${c}</label>`).join('')}</div></fieldset>`
}
function registerFacility(){
 dialog('Register facility',`${field('Facility name','name')+pair(select('Type','type',['Warehouse','Godown','Cold storage']),select('District','district',regions,district))}
 ${field('Location or village','location')}
 ${pair(numberField('Capacity · kg','capacity',''),numberField('₹ per kg per day','rate',''))}
 ${pair(numberField('Minimum °C','low','',-40,60),numberField('Maximum °C','high','',-40,65))}
 ${chooseCrops('suitable')}${field('Services offered','services')}
 <label class="row check"><input type="checkbox" name="available" checked>Accept requests after approval</label>
 ${submit('Submit for admin review')}`,'facility',true)
}
function requestStorage(id){
 const f=find(db,'facilities',id)
 const eligible=db.offers.filter(o=>o.status!=='Draft'&&o.status!=='Cancelled'&&linesOf(o.id).some(l=>f.suitable.includes(l.crop)))
 const selected=eligible.find(o=>o.id===storedOffer)
 if(storedOffer)ensure(selected,'This facility does not accept a crop on the selected offer.')
 const cropId=selected?linesOf(selected.id).find(l=>f.suitable.includes(l.crop)).crop:f.suitable[0]
 dialog('Request storage',`<input type="hidden" name="facility" value="${id}"><h3>${esc(f.name)}</h3>
 ${select('Link an offer','offer',[['none','No linked offer'],...eligible.map(o=>[o.id,offerName(o)+' #'+reference(o)])],selected?.id)}
 ${pair(select('Crop','crop',f.suitable.map(c=>[c,crop(c)]),cropId),numberField('Quantity · kg','qty','',.01,f.capacity))}
 ${pair(field('From','start',today(),'date','min="'+today()+'" required'),field('Through','end',today(2),'date','min="'+today()+'" required'))}
 <p class="summary" id="storageEstimate"></p>
 <small>Request only. The partner must review and accept it. Dates include both endpoints.</small>${submit('Submit request')}`,'booking')
 estimateStorage()
}
function estimateStorage(){
 const form=Object.fromEntries(new FormData($('#modal form')))
 const f=find(db,'facilities',form.facility)
 const days=(Date.parse(form.end)-Date.parse(form.start))/86400000+1
 $('#storageEstimate').textContent=days>0?rupees(f.rate)+'/kg/day · '+days+' days · Estimate '+rupees(round(f.rate*days*(+form.qty||0))):'Select valid dates.'
}
function bookingCard(b){
 const f=db.facilities.find(r=>r.id===b.facility)
 return `<article class="card stack"><div class="line flow"><h3>${esc(f?.name||'Facility')} · ${crop(b.crop)} · ${quantity(b.qty)}</h3>${status(b.status)}</div>
 <p>${esc(nameOf(b.owner))} · ${b.start} – ${b.end} · ${rupees(b.amount)} ${b.offer?' · Offer #'+reference({id:b.offer}):''}</p>
 ${b.note?`<p>${esc(b.note)}</p>`:''}
 ${is('storage','admin')?reviewActions('bookings',b):''}${historyBlock(b.id)}${disputesFor(b.id,'bookings')}</article>`
}
