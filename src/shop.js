function saveCart(){save('cart.'+me+'.'+district,JSON.stringify(cart))}
function basketSummary(q){
 return `<div class="stack tight">
 ${moneyLine('Subtotal',rupees(q.subtotal))}
 ${q.discount?moneyLine('Bulk discount · 5%', '−'+rupees(q.discount)):''}
 ${moneyLine(t('Collection & platform fees','केंद्र व प्लेटफ़ॉर्म शुल्क'),'₹0')}
 <div class="summary">${moneyLine(t('Total','कुल')+' · '+quantity(q.totalKg),rupees(q.total))}</div></div>`
}
function marketCentre(){
 return db.centres.find(c=>c.district===district&&c.active&&c.available&&profile(c.owner).active)
}
let savedOnly=false
function savedCrops(){
 return new Set(JSON.parse(read('saved.'+me)||'[]'))
}
function toggleSaved(id){
 ensure(is('consumer'))
 const ids=savedCrops()
 if(ids.has(id))ids.delete(id);else ids.add(id)
 save('saved.'+me,JSON.stringify([...ids]))
 go('home','',true)
}
function changeBasket(id,delta){
 ensure(is('consumer'))
 const lot=find(db,'lots',id)
 const next=round(Math.max(0,(cart[id]||0)+delta))
 ensure(lot.owner===marketCentre()?.id&&find(db,'crops',lot.crop).active&&
   (delta<0||next<=lot.qty),t('Check available weight.','उपलब्ध वजन देखें।'))
 if(next<.1)delete cart[id];else cart[id]=next
 saveCart()
 go('home','',true)
}
function grocery(c){
 const open=db.orders.filter(o=>o.owner===me&&['Ordered','Ready for pickup'].includes(o.status)).sort(recent)[0]
 return `<section class="produceBanner">
  <div class="produceIntro">${placeButton()}
  <h1>${t('Fresh from local farms','खेतों से ताज़ी फ़सल')}</h1>
  <p>${t('Choose a pickup time at checkout. Get 5% off baskets of 25 kg or more.','ऑर्डर करते समय पिकअप चुनें। 25 किलो या अधिक पर 5% की छूट पाएँ।')}</p>
  ${searchBox(shopSearch)}</div>
 </section>
 ${open?`<button class="nextOrder line" data-go="order:${open.id}">${icon('bag')}<span class="grow">${open.status==='Ordered'?t('Order placed','ऑर्डर हुआ'):t('Ready for pickup','पिकअप के लिए तैयार')} · ${esc(centreName(open.other))} · ${dateTime(open.slot)} IST</span>${icon('chevron')}</button>`:''}
 <div class="line section"><div><h2>${t('Shop vegetables','सब्ज़ियाँ खरीदें')}</h2>
 <p class="sub">${esc(c?.name||t('No active centre','कोई सक्रिय केंद्र नहीं'))} · ${t('Sample prices','उदाहरण भाव')}</p></div>
 ${btn(cloud?'register':'business',t('Buying in bulk?','थोक में चाहिए?'),'plain','shop')}</div>
 <div class="line controls flow">
 <div class="filter">${['All','Fruiting','Roots','Greens'].map((cat,i)=>btn('category:'+cat,t(cat,['सभी','फल वाली','जड़ वाली','हरी सब्ज़ियाँ'][i]),shopCategory===cat?'active':'')).join('')}</div>
 <div class="row"><button type="button" class="btn saveToggle" aria-pressed="${savedOnly}" data-go="savedOnly">${icon('heart')}${t('Saved','पसंद')}</button>
 ${btn('filters',t('Filters','फ़िल्टर')+' · '+shopGrade,'','list')}</div></div>`
}
function shop(){
 const bulk=is('business'), c=marketCentre()
 if(!bulk)return grocery(c)+`<div class="grid" id="catalogue">${shopCards()}</div><div id="bagBar" class="bag">${bagBar()}</div>`
 return `<div class="shopBanner line"><div><h1>${t('Fresh from local farms','खेतों से ताज़ी फ़सल')}</h1><p>${t('Centre pickup · No fees · 5% off from 25 kg','पिकअप पर शुल्क नहीं · 25 किलो से 5% छूट')}</p></div>
 <div class="row flow">${placeButton()}${bulk?btn('new',bulkLabel(),'green','chat'):btn(cloud?'register':'business',t('Buying in bulk?','थोक में चाहिए?'),'soft','shop')}</div></div>
 <div class="line section"><div><h2>${t('Shop vegetables','सब्ज़ियाँ खरीदें')}</h2>
 <p class="sub">${c?esc(c.name):'No active centre'} · ${t('Sample rates per kg','प्रति किलो उदाहरण भाव')} · ${dateTime(Math.max(...db.rates.filter(r=>r.district===district).map(r=>r.updated)))} IST</p></div>${searchBox(shopSearch)}</div>
 <div class="line flow controls"><div class="filter">${['All','Fruiting','Roots','Greens'].map((cat,i)=>btn('category:'+cat,t(cat,['सभी','फल वाली','जड़ वाली','हरी सब्ज़ियाँ'][i]),shopCategory===cat?'active':'')).join('')}</div>
 <div class="row flow">${btn('filters',t('Filters','फ़िल्टर')+' · '+shopGrade,'','list')}${btn('bag',t('Basket','टोकरी')+' ('+Object.keys(cart).length+')','soft','basket')}</div></div>
 <div class="grid" id="catalogue">${shopCards()}</div>
 <div id="bagBar" class="bag">${bagBar()}</div>`
}
function shopCards(){
 const c=marketCentre()
 if(!c)return empty('No collection centre in this region yet','Try a different district.',btn('district','Change district'))
 let list=db.lots.filter(l=>l.owner===c.id&&l.grade===shopGrade&&find(db,'crops',l.crop).active)
 list=list.filter(l=>(!shopOrigin||l.origin===shopOrigin)&&(!shopStock||l.qty>0)&&l.qty>=Number(shopMin||0)&&
   products[l.crop].slice(0,2).join(' ').toLowerCase().includes(shopSearch.toLowerCase().trim())&&
   (shopCategory==='All'||products[l.crop][5]===shopCategory))
 const saved=savedCrops()
 if(is('consumer')&&savedOnly){
  list=list.filter(l=>saved.has(l.crop))
  if(!list.length)return empty(t('No saved produce here','यहाँ कोई पसंदीदा फ़सल नहीं'),t('Tap the heart on a vegetable to save it.','पसंद की सब्ज़ी पर दिल दबाएँ।'),btn('savedOnly',t('Show all','सभी देखें'),'soft'))
 }
 const rate=l=>price(db,l.crop,l.district,'sell',l.grade)
 list.sort((a,b)=>shopSort==='price'?rate(a)-rate(b):shopSort==='stock'?b.qty-a.qty:b.created-a.created)
 if(is('consumer'))return list.map(l=>{
  const qty=cart[l.id]||0,canAdd=round(qty+1)<=l.qty
  const grade=t('Grade','ग्रेड')+' '+l.grade
  return `<article class="product groceryCard">
  <button class="saveCrop icon" aria-pressed="${saved.has(l.crop)}" data-go="saveCrop:${l.crop}" aria-label="${t('Save ','पसंद ')+crop(l.crop)}">${icon('heart')}</button>
  <button class="groceryDetails" data-go="lot:${l.id}">${pic(l.crop)}
    <strong>${crop(l.crop)}</strong>
    <span>${city(l.origin)} · ${grade}</span>
  </button>
  <div class="line buyLine"><div class="price">${rupees(rate(l))}<small>/kg</small></div>
    ${!qty?(l.qty>=.1?btn('add:'+l.id,t('Add','जोड़ें'),'soft','plus'):tag(t('Sold out','स्टॉक खत्म'),'gray')):
      `<div class="kgControl">
      <button data-go="freshStep:${l.id}:-1" aria-label="${t('Remove 1 kg','1 किलो घटाएँ')}">${icon('minus')}</button>
      <button data-go="add:${l.id}" aria-label="${t('Edit quantity','मात्रा बदलें')}">${quantity(qty)}</button>
      <button data-go="freshStep:${l.id}:1" aria-label="${t('Add 1 kg','1 किलो जोड़ें')}" ${canAdd?'':'disabled'}>${icon('plus')}</button>
      </div>`}
  </div></article>`
 }).join('')||noMatches()
 return list.map(l=>`<article class="product shop">
 ${pic(l.crop)}
 <button class="productInfo" data-go="lot:${l.id}"><h3>${crop(l.crop)} ${icon('info')}</h3></button>
 <p class="meta">${city(l.origin)} · ${t('Grade','ग्रेड')} ${l.grade}<br>${l.qty?quantity(l.qty)+' '+t('available','उपलब्ध'):t('Sold out','स्टॉक खत्म')}</p>
 <div class="line"><div class="price">${rupees(rate(l))}<small> / kg</small></div>
 ${l.qty||cart[l.id]?btn('add:'+l.id,cart[l.id]?quantity(cart[l.id]):t('Add','जोड़ें'),'soft'):''}</div></article>`).join('')||noMatches()
}
function filterDialog(){
 dialog(t('Filter produce','फ़िल्टर'),`${select('Quality grade','grade',[['A','A · Fresh and uniform'],['B','B · Minor marks allowed']],shopGrade)}
 ${select('Origin','origin',[['all','Any region'],...regions],shopOrigin||'all')}
 ${field('Minimum available kg','min',shopMin,'number','min="0" step="0.01" max="1000000"')}
 ${select('Availability','stock',[['all','All listings'],['stock','In stock only']],shopStock?'stock':'all')}
 ${select('Sort by','sort',[['default','Recently received'],['price','Lowest price'],['stock','Largest lots']],shopSort)}
 ${submit('Apply filters')}${link('clearFilters','Clear filters')}`,'filters')
}
function lotDialog(id,edit){
 const l=find(db,'lots',id),rate=price(db,l.crop,l.district,'sell',l.grade),updated=db.rates.find(r=>r.district===l.district&&r.crop===l.crop).updated
 dialog(crop(l.crop),`<div class="row">${pic(l.crop)}<div><h3>${rupees(rate)} / kg</h3><small>${quantity(l.qty)} available · ${city(l.district)}</small></div></div>
 ${moneyLine('Grade '+l.grade,l.grade==='A'?'Fresh and uniform':'Minor marks allowed')}
 ${moneyLine('Inspection',l.sample?'Sample · inspected':'Centre check recorded')}
 ${moneyLine('Origin',city(l.origin))}${moneyLine('Harvest',l.harvest||'Unknown')}
 <small>Lot #${reference(l)} ${l.offer?' · Offer #'+reference({id:l.offer}):''} · Sample selling price · ${dateTime(updated)} IST · Centre pickup ₹0</small>
 ${l.qty?`<input type="hidden" name="id" value="${id}">
 ${numberField(t('Quantity in kg','किलो में मात्रा'),'qty',Math.min(l.qty,cart[l.id]||1),.1,Math.min(l.qty,100000))}
 ${submit(cart[id]?t('Update basket','टोकरी अपडेट करें'):t('Add to basket','टोकरी में डालें'))}`:''}
 ${cart[id]?link('remove:'+id,t('Remove','हटाएँ')):''}
 ${is('business')&&!edit?link('request:'+l.crop+':'+l.owner,bulkLabel()):''}`,'add')
}
function bagBar(){
 const q=quoteCart(db,cart)
 return q.totalKg?btn('bag',t('View basket','टोकरी देखें')+' · '+quantity(q.totalKg)+' · '+rupees(q.total),'green','basket'):''
}
function showCart(checkout=false){
 const q=quoteCart(db,cart),c=marketCentre()
 if(!q.lines.length)return dialog(t('Your basket','टोकरी'),empty('Your basket is empty','Add a crop to begin.',btn('close','Continue shopping')))
 const times=[]
 for(let d=0;d<5;d++)for(const h of ['08:00','11:00','15:00']){
  const time=today(d)+'T'+h;if(time>india())times.push([time,dateTime(time)+' IST'])
 }
 const conflict=!c||q.lines.some(l=>{
  const lot=find(db,'lots',l.lot)
  return lot.qty<l.qty||lot.owner!==c.id||!find(db,'crops',lot.crop).active
 })
 dialog(checkout?t('Confirm pickup','पिकअप तय करें'):t('Your basket','टोकरी'),
 `${q.lines.map(l=>`<div class="row">${pic(l.crop)}<div class="grow"><b>${crop(l.crop)} · ${l.grade}</b><small>${quantity(l.qty)} × ${rupees(l.rate)}</small></div>
 <b>${rupees(l.amount)}</b>${checkout?'':link('add:'+l.lot,t('Edit','बदलें'))}</div>`).join('')}
 ${basketSummary(q)}
 ${conflict?'<p class="danger">Stock changed. Edit or remove unavailable items.</p>':checkout?
 `<p>${esc(c.name)} · ${esc(c.location)}</p>${select(t('Pickup time','पिकअप का समय'),'slot',times)}
 <small>${t('Pay at pickup. This is a demo order with no real payment or pickup.','पिकअप पर भुगतान। डेमो में असली लेन-देन नहीं होता।')}</small>
 ${submit(t('Place demo order','डेमो ऑर्डर करें'))}${link('bag','Edit basket')}`:btn('checkout',t('Checkout','ऑर्डर करें'),'green block')}
 ${link('emptyCart',t('Clear basket','टोकरी खाली करें'))}`,checkout?'checkout':'')
}
function orders(){
 const list=db.orders.slice().sort(recent)
 return heading(is('centre','admin')?t('Pickup orders','पिकअप ऑर्डर'):t('My orders','मेरे ऑर्डर'),t('Pickup and payment are recorded separately.','पिकअप और भुगतान अलग दर्ज होते हैं।'),is('consumer','business')?btn('home',t('Shop','खरीदें'),'green','basket'):'')+
 `<div class="history">${list.map(o=>`<article class="ticket card">${pic(o.lines[0].crop)}<div class="grow"><div class="row"><h3>${o.lines.map(l=>crop(l.crop)).join(', ')}</h3>${status(o.status)}</div><div class="meta">${esc(centreName(o.other))} · #${reference(o)} · ${dateTime(o.slot)} IST</div></div>
 <div class="actions"><b>${rupees(o.total)}</b>${btn('order:'+o.id,t('View order','ऑर्डर देखें'),'soft')}</div></article>`).join('')||empty(t('No orders yet','अभी कोई ऑर्डर नहीं'))}</div>`
}
function orderDialog(id){
 const o=find(db,'orders',id),can=is('centre','admin')
 const next=({Ordered:'Ready for pickup','Ready for pickup':'Collected',Collected:'Paid'})[o.status]
 dialog(t('Order','ऑर्डर')+' #'+reference(o),`<div class="line">${status(o.status)}<b>${dateTime(o.slot)} IST</b></div>
 <p>${esc(centreName(o.other))} · ${esc(nameOf(o.owner))}</p>
 ${o.lines.map(l=>`<div>${moneyLine(crop(l.crop)+' '+l.grade+' · '+quantity(l.qty),rupees(l.amount))}
 <small>${city(l.origin)} · ${l.harvest||'Unknown harvest'} · Lot #${reference({id:l.lot})} ${l.source?' · Source #'+reference({id:l.source}):''}</small></div>`).join('')}
 ${basketSummary(o)}${historyBlock(id)}
 <small>Pickup only · No real payments or deliveries.</small>
 ${can&&next?btn('orderStep:'+id+':'+next,next==='Paid'?'Record demo payment':'Mark '+next,'green'):''}
 ${o.status==='Ordered'&&(!can||admin())?btn('orderStep:'+id+':Cancelled','Cancel order','warn'):''}
 ${disputesFor(id,'orders')}`)
}
