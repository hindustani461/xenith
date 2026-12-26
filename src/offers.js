const recent=(a,b)=>(b.updated||b.created)-(a.updated||a.created)
const getOffer=id=>find(db,'offers',id)
const linesOf=id=>db.crop_items.filter(r=>r.offer===id)
const current=o=>find(db,'terms',o.current)
const counterparty=o=>me===o.owner?o.destination:o.owner
const openDeal=o=>['Offer sent','Negotiating'].includes(o.status)
const gradeChoices=[['Any sound produce',t('Any sound produce','कोई भी अच्छी उपज')],['A',t('A · Fresh, uniform','A · ताज़ा, समान')],['B',t('B · Minor marks allowed','B · हल्के निशान')]]
const transportOptions=[['deliver',t('Seller delivers','विक्रेता पहुँचाएगा')],['pickup',t('Recipient arranges pickup','खरीदार पिकअप कराएगा')]]
const offerName=o=>linesOf(o.id).map(i=>crop(i.crop)).join(', ')
function offerRow(o){
 const term=current(o),items=linesOf(o.id)
 const partner=admin()?centreName(o.seller)+' · '+centreName(o.buyer):centreName(counterparty(o))
 const draft=o.status==='Draft'
 return `<article class="card ticket">${pic(items[0].crop)}<div class="grow">
 <div class="row"><h3>${offerName(o)}</h3>${status(o.status)}</div>
 <p class="meta">${esc(partner)} · #${reference(o)} · ${dateTime(o.updated)}</p>
 <p class="small">${quantity(round(term.lines.reduce((sum,l)=>sum+l.kg,0)))} · ${term.transport==='pickup'?openDeal(o)?'Pickup requested':'Pickup':'Seller delivery'}</p>
 </div><div class="actions">${o.status==='Rejected'||o.status==='Cancelled'?'':`<b>${rupees(o.amount??term.total)}<small>${o.amount==null?t('Estimate','अनुमान'):o.status==='Paid'?t('Paid · demo','डेमो भुगतान'):t('Due','बकाया')}</small></b>`}
 ${btn((draft?'edit:':'deal:')+o.id,draft?t('Edit draft','ड्राफ्ट बदलें'):t('View details','विवरण'),'soft')}</div></article>`
}
function offers(){
 const centre=is('centre'),farmer=is('farmer')
 const list=db.offers.filter(o=>o.status!=='Draft'||o.owner===me).sort(recent)
 const c=db.centres.find(c=>c.id===me)
 const filter=['All','Negotiating','In transit','Inspection','Payments','Closed',...(farmer||is('business')?['Draft']:[])]
 const groups={Negotiating:['Offer sent','Negotiating'],'In transit':['Terms agreed','Pickup confirmed','Delivery planned','Dispatched','Picked up'],Inspection:['Awaiting inspection'],Payments:['Payment pending'],Closed:['Paid','Cancelled','Rejected'],Draft:['Draft']}
 const showing=list.filter(o=>offersFilter==='Active'?!['Cancelled','Rejected','Paid','Draft'].includes(o.status):offersFilter==='All'||groups[offersFilter]?.includes(o.status))
 if(farmer)filter.splice(1,0,'Active')
 return heading(centre?t('Centre deliveries','केंद्र पर आवक'):farmer?t('My offers','मेरे प्रस्ताव'):t('Bulk deals','थोक सौदे'),centre?centreName(me):t('Follow each lot from discussion to payment.','हर सौदे का प्रस्ताव से भुगतान तक विवरण।'),
 farmer||is('business')?btn('new',farmer?newOffer():bulkLabel(),'green','plus'):c?btn('availability:centres:'+c.id,c.available?'Pause requests':'Resume requests'):'')+
 `<div class="filter">${filter.map(f=>btn('offerFilter:'+f,f,offersFilter===f?'active':'')).join('')}</div>
  <div class="history">${showing.map(offerRow).join('')||empty(t('No offers here yet','अभी कोई प्रस्ताव नहीं'),t('New activity will appear here.','नई गतिविधि यहाँ दिखेगी।'))}</div>`
}
let offerForm
function startOffer(id='0',to='',draftId=''){
 ensure(is('farmer','business'))
 if(!cropOptions().length){notify('No active crops. Ask the admin to list a crop.');return}
 const opts=directoryPeople().filter(p=>p.role!=='centre'||db.centres.find(c=>c.id===p.id)?.available)
 if(!opts.length){notify('No available counterparties. Register a partner or ask the admin to assign a centre.');return}
 const peer=to||opts.find(p=>p.district===district&&p.role==='centre')?.id||opts[0].id
 const draft=draftId?getOffer(draftId):null,terms=draft?current(draft):null
 offerForm={draftId,to:draft?.destination||peer,at:terms?.at||today(1)+'T10:00',grade:terms?.grade||'Any sound produce',
 transport:terms?.transport||'deliver',inspection:terms?.inspection||'Weigh and visually inspect on arrival',details:terms?.details||'',
 items:draft?linesOf(draftId).map((line,i)=>({...line,rate:terms.lines[i].rate})):
 [{crop:id,qty:'',unit:'kg',harvest:is('farmer')?today():'',notes:'',rate:0}]}
 go('offer')
}
function lineEditor(item,i){
 const farmer=is('farmer')
 return `<section class="entry stack" data-line="${i}"><div class="line"><div class="row"><div class="thumb">${pic(item.crop)}</div><h3>${t('Crop','फ़सल')} ${i+1}</h3></div>
 ${offerForm.items.length>1?link('removeLine:'+i,t('Remove','हटाएँ')):''}</div>
 ${pair(select(t('Crop','फ़सल'),'crop',cropOptions(),item.crop),field(farmer?t('Harvest or expected date','कटाई की तारीख'):t('Requested harvest · optional','कटाई · वैकल्पिक'),'harvest',item.harvest,'date',farmer?'required':''))}
 <div class="triplet">${numberField(t('Quantity','मात्रा'),'qty',item.qty)}${select(t('Unit','इकाई'),'unit',[['kg','kg'],['quintal','Quintal · 100 kg'],['tonne','Tonne · 1,000 kg']],item.unit)}${numberField(t('Rate · ₹/kg','भाव · ₹/किलो'),'rate',item.rate||defaultRate(item.crop,offerForm.to),.01,100000)}</div>
 ${field(t('Crop notes · optional','फ़सल का विवरण · वैकल्पिक'),'notes',item.notes,'text','maxlength="240" placeholder="e.g. Packed in crates"')}</section>`
}
function defaultRate(id,to){
 const target=profile(to)
 return price(db,id,target.district,is('business')&&target.role==='centre'?'sell':'buy')
}
function tradeFields(o){
 const farmer=is('farmer'),business=is('business')
 const who=farmer?t('I will deliver','मैं पहुँचाऊँगा'):business?t('Supplier delivers','विक्रेता पहुँचाएगा'):t('Seller delivers','विक्रेता पहुँचाएगा')
 return `${select(t('Transport preference','परिवहन का विकल्प'),'transport',[['deliver',who],['pickup',farmer?t('Request pickup by centre or buyer','केंद्र या खरीदार पिकअप कराए'):t('Recipient arranges pickup','खरीदार पिकअप कराएगा')]],o.transport)}
 ${field(t('Proposed time · IST','प्रस्तावित समय · IST'),'at',o.at,'datetime-local',`required min="${india()}"`)}
 <details ${farmer?'':'open'}><summary>${t('Quality and inspection terms','गुणवत्ता और जाँच की शर्तें')}</summary>
 <div class="stack tight">
 <small>${t('The receiving centre or buyer checks and grades each crop after delivery.','केंद्र या खरीदार डिलीवरी के बाद फ़सल की जाँच और ग्रेड तय करेगा।')}</small>
 ${select(t('Expected quality','अपेक्षित गुणवत्ता'),'grade',gradeChoices,o.grade)}
 ${field(t('Inspection method','जाँच का तरीका'),'inspection',o.inspection,'text','required minlength="3" maxlength="160"')}
 </div></details>
 ${notes(t('Meeting point, freight and other terms','स्थान, भाड़ा और अन्य शर्तें'),'details',o.details)}`
}
function offerPage(){
 if(!offerForm)return offers()
 const o=offerForm
 const options=directoryPeople().filter(p=>p.role!=='centre'||db.centres.find(c=>c.id===p.id)?.available)
 return heading(is('farmer')?newOffer():bulkLabel(),t('Agree with the other party before moving produce.','फ़सल भेजने से पहले सहमति लें।'),link('offers',t('My deals','मेरे सौदे')))+
 `<form id="offerForm" data-form="offer" class="columns">
 <div class="stack card">
 ${select(is('farmer')?t('Send to a centre or direct buyer','केंद्र या खरीदार चुनें'):t('Request a quote from','भाव माँगें'),'to',options.map(p=>[p.id,centreName(p.id)+' · '+roleText(p.role)+' · '+city(p.district)]),o.to)}
 <div id="destination" class="small muted"></div>
 <div id="entries" class="stack">${o.items.map(lineEditor).join('')}</div>
 ${o.items.length<9?btn('addLine',t('Add another crop','और फ़सल जोड़ें'),'soft','plus'):''}
 </div><div class="card stack"><h2>${t('Propose terms','शर्तें रखें')}</h2>${tradeFields(o)}
 <div class="summary" id="estimate"></div>
 <small>${t('Sending means you agree to these proposed terms. The other party must accept the same version. Prices are examples.','भेजने पर आपकी सहमति दर्ज होगी। दूसरे पक्ष की सहमति भी ज़रूरी है। भाव उदाहरण हैं।')}</small>
 ${submit(is('farmer')?t('Agree & send offer','सहमत हूँ, प्रस्ताव भेजें'):t('Agree & send request','सहमति देकर भेजें'))}
 ${submit(t('Save draft','ड्राफ्ट सहेजें'),'block','name="draft" value="yes"')}<p class="error" role="alert"></p></div></form>`
}
function readLines(form){
 return Array.from(form.querySelectorAll('[data-line]')).map(line=>Object.fromEntries(Array.from(line.querySelectorAll('input,select,textarea')).map(i=>[i.name,i.value])))
}
function collectOffer(){
 const f=$('#offerForm')
 const {to,transport,at,grade,inspection,details}=Object.fromEntries(new FormData(f))
 const items=readLines(f)
 return {...offerForm,to,transport,at,grade,inspection,details,items,lines:items.map(x=>({kg:round(+x.qty*unitFactor[x.unit]),rate:+x.rate}))}
}
function estimate(){
 if(!$('#offerForm'))return
 const o=collectOffer(),p=profile(o.to),c=db.centres.find(c=>c.id===o.to)
 $('#destination').textContent=c?c.location+' · '+c.hours+' · '+c.accepts.map(crop).join(', '):p.name+' · '+city(p.district)
 const amount=round(o.lines.reduce((sum,l)=>sum+round(l.kg*l.rate),0))
 $('#estimate').innerHTML=`<small>${is('farmer')?t('Estimated payout','अनुमानित भुगतान'):t('Estimated total','अनुमानित कुल')}</small><strong>${rupees(Math.max(0,amount))}</strong>
 ${o.lines.map((l,i)=>`<div class="line small"><span>${crop(o.items[i].crop)} · ${quantity(l.kg)} × ${rupees(l.rate)}</span><b>${rupees(round(l.kg*l.rate))}</b></div>`).join('')}`
}
function editLines(add,i){
 offerForm=collectOffer()
 if(add){
  const next=cropOptions().find(([id])=>!offerForm.items.some(l=>l.crop===id))
  ensure(next,'All available crops are included.')
  offerForm.items.push({crop:next[0],qty:'',harvest:is('farmer')?today():'',unit:'kg',notes:''})
 }else offerForm.items.splice(i,1)
 go('offer','',true)
 const targets=$$('[data-line] select[name=crop]')
 if(add)targets.at(-1)?.focus()
}
function termCard(term){
 const lines=term.lines.map(l=>moneyLine(crop(l.crop)+' · '+quantity(l.kg)+' × '+rupees(l.rate),rupees(round(l.kg*l.rate)))).join('')
 return `<div class="stack tight"><div class="line"><b>${t('Version','संस्करण')} ${term.version} · ${esc(nameOf(term.by))}</b>${status(term.status)}</div>
 ${lines}<div class="summary">${moneyLine(t('Total before inspection','जाँच से पहले कुल'),rupees(term.total))}</div>
 ${moneyLine(t('Transport','परिवहन'),term.transport==='pickup'?t('Recipient picks up','खरीदार पिकअप'):t('Seller delivers','विक्रेता पहुँचाएगा'))}
 ${moneyLine(t('Time','समय'),dateTime(term.at)+' IST')}
 ${moneyLine(t('Expected quality','अपेक्षित गुणवत्ता'),term.grade)}
 ${moneyLine(t('Inspection','जाँच'),term.inspection)}
 ${term.details?`<p class="sub">${esc(term.details)}</p>`:''}
 <small>${t('Agreed by','सहमत पक्ष')} · ${esc(term.consent.map(nameOf).join(' + '))} · ${dateTime(term.created)}</small>
 ${term.reason?`<p>${esc(term.reason)}</p>`:''}</div>`
}
function historyBlock(id){
 return `<details class="audit"><summary>${t('Status history','स्थिति का इतिहास')}</summary>
 ${db.history.filter(r=>r.parent===id).sort((a,b)=>a.created-b.created).map(e=>`<div class="event"><b>${esc(e.text)}</b><small>${esc(nameOf(e.actor))} · ${dateTime(e.created)} IST</small></div>`).join('')}</details>`
}
function nextStep(o){
 const term=current(o),respond=term.by!==me&&term.status==='Proposed'
 const carrier=term.transport==='pickup'?o.buyer:o.seller
 const buyer=me===o.buyer,party=me===o.owner||me===o.other
 const actions=[]
 let waiting=''
 if(openDeal(o)){
   if(respond&&party)actions.push(btn('accept',t('Accept these terms','शर्तें स्वीकार करें'),'green','check'))
   if(party)actions.push(btn('counter',t('Propose changes','शर्तें बदलें'),'soft'))
   if(respond&&party)actions.push(btn('decline',t('Reject terms','शर्तें अस्वीकार करें'),'warn'))
   if(o.owner===me)actions.push(link('cancelOffer',t('Cancel offer','प्रस्ताव रद्द करें')))
   waiting=term.status==='Rejected'?t('Terms rejected. Either side may propose a new version.','शर्तें अस्वीकार हुईं। नया प्रस्ताव दें।'):
    respond?t('Review the proposal before accepting.','सहमति से पहले जाँचें।'):t('Waiting for the other party to agree.','दूसरे पक्ष की सहमति बाकी है।')
 }else{
   const stage={
    'Terms agreed':[carrier,'schedule',term.transport==='pickup'?t('Confirm pickup','पिकअप तय करें'):t('Plan delivery','डिलीवरी तय करें')],
    'Pickup confirmed':[carrier,'move',t('Mark picked up','पिकअप हुआ')],
    'Delivery planned':[carrier,'move',t('Mark dispatched','रवाना किया')],
    'Picked up':[carrier,'deliver',t('Mark delivered','पहुँच गया')],
    'Dispatched':[carrier,'deliver',t('Mark delivered','पहुँच गया')],
    'Awaiting inspection':[o.buyer,'inspect',t('Inspect delivery','जाँच करें')],
    'Payment pending':[o.buyer,'pay',t('Record demo payment','डेमो भुगतान दर्ज करें')]
   }[o.status]
   if(stage){
    if(me===stage[0]||buyer&&stage[1]==='deliver'||admin()&&stage[1]==='pay')actions.push(btn(stage[1],stage[2],'green'))
    else waiting=t('Next action for ','अगला चरण ')+nameOf(stage[0])+' · '+stage[2]
   }
 }
 const peer=profile(counterparty(o))
 return `${waiting?`<p class="small hint">${esc(waiting)}</p>`:''}<div class="row flow">${actions.join('')}</div>
 ${party&&quick(peer)?btn('switch:'+peer.id+':'+o.id,t('Continue as ','भूमिका बदलें · ')+peer.name,'roleBtn','switch'):''}`
}
function inspectionReceipt(o){
 const checks=db.inspections.filter(r=>r.offer===o.id)
 if(!checks.length)return ''
 return `<div class="card stack"><h2>${t('Inspection receipt','जाँच रसीद')}</h2>
 <small>${esc(nameOf(checks[0].staff))} · ${dateTime(checks[0].created)} IST</small>
 ${checks.map(i=>`<div class="entry stack tight"><div class="line"><h3>${crop(i.crop)}</h3>${status(i.grade==='Rejected'?i.grade:'Grade '+i.grade)}</div>
 ${moneyLine('Submitted / agreed',quantity(i.submitted)+' / '+quantity(i.agreed))}
 ${moneyLine('Measured',quantity(i.weight)+' × '+rupees(i.rate)+'/kg')}
 <small>${esc(i.handling)} · ${esc(i.note||'No exceptions')}</small>
 ${moneyLine('Accepted value',rupees(i.amount))}</div>`).join('')}
 <div class="summary">${moneyLine(o.status==='Paid'?'Paid · demo':o.status==='Rejected'?'No payout':'Payment pending',rupees(o.amount))}</div>
 <small>${t('No funds transferred.','कोई असली भुगतान नहीं हुआ।')}</small></div>`
}

function dealPage(){
 const o=getOffer(detailId),term=current(o),party=me===o.owner||me===o.other
 const chat=db.messages.filter(m=>m.offer===o.id)
 const previous=db.terms.filter(p=>p.offer===o.id&&p.id!==o.current)
 const storage=db.bookings.filter(b=>b.offer===o.id)
 return heading(offerName(o),centreName(o.seller)+' · '+centreName(o.buyer)+' · #'+reference(o),link(is('centre')?'home':'offers',t('All deals','सभी सौदे')))+
 `<div class="columns"><div class="stack">
  <div class="card stack"><div class="line flow"><h2>${o.agreed?t('Agreed terms','सहमति'):t('Proposed terms','प्रस्तावित शर्तें')}</h2>${status(o.status)}</div>
  ${termCard(term)}${nextStep(o)}
  ${previous.length?`<details><summary>${t('Previous versions','पिछली शर्तें')} (${previous.length})</summary>${previous.map(p=>`<div class="rule">${termCard(p)}</div>`).join('')}</details>`:''}
  </div>
  ${inspectionReceipt(o)}
  <div class="card stack"><h3>${t('Original produce','मूल फ़सल')}</h3>
  ${linesOf(o.id).map(l=>`<div class="row">${pic(l.crop)}<div class="grow"><b>${crop(l.crop)} · ${l.qty} ${l.unit}</b><small>${l.harvest?'Harvest · '+l.harvest:'Harvest to be agreed'} · ${esc(l.notes)}</small></div></div>`).join('')}
  ${historyBlock(o.id)}
  ${storage.map(b=>moneyLine('Storage #'+reference(b),b.status)).join('')}
  ${party&&o.status!=='Cancelled'?btn('storeOffer:'+o.id,t('Find storage','भंडारण खोजें'),'soft','centre'):''}
  ${disputesFor(o.id,'offers')}</div>
 </div><div class="card stack thread"><div class="line"><h2>${t('Conversation','बातचीत')}</h2>${icon('chat')}</div>
 <small>${cloud?'Private trade thread':'Local demo thread'} · ${esc(nameOf(o.owner))} &amp; ${esc(nameOf(o.other))}</small>
 <div class="bubbles" aria-live="polite">${chat.length?chat.map(m=>`<div class="bubble ${m.sender===me?'mine':''}"><small>${esc(nameOf(m.sender))} · ${dateTime(m.created)} IST</small><p>${esc(m.body)}</p></div>`).join(''):`<p class="muted">${t('Discuss collection, rates or inspection. Only accepted terms confirm a deal.','भाव, पिकअप या जाँच पर चर्चा करें। शर्तें स्वीकार करने के बाद ही सौदा पक्का होगा।')}</p>`}</div>
 ${party?`<form class="stack tight" data-form="message">${notes(t('Message','संदेश'),'body','','required placeholder="…"')}${submit(t('Send message','भेजें'),'soft')}<p class="error" role="alert"></p></form>`:''}
 </div></div>`
}
function counterDialog(){
 const o=getOffer(detailId),term=current(o)
 dialog(t('Propose changes','शर्तें बदलें'),`<p>${t('Both parties must agree to this new version.','नए प्रस्ताव पर दोनों पक्षों की सहमति ज़रूरी है।')}</p>
 ${term.lines.map((l,i)=>`<div class="entry stack tight" data-line="${i}"><b>${crop(l.crop)}</b>${pair(numberField('Quantity · kg','kg',l.kg),numberField('Rate · ₹/kg','rate',l.rate,.01,100000))}</div>`).join('')}
 ${tradeFields(term)}${submit(t('Agree & send revision','सहमति देकर भेजें'))}`,'counter')
}
function inspectDialog(){
 const o=getOffer(detailId),term=current(o)
 dialog(t('Inspect delivery','जाँच करें'),`<p>${esc(self().name)} · ${dateTime(Date.now())} IST</p><small>Record a manual check. Grade A is uniform and fresh. B allows minor marks. Reject unsound lots. Explain any rejection or weight difference. The agreed rate applies to accepted weight.</small>
 ${term.lines.map((l,i)=>{
   const submitted=linesOf(o.id).find(r=>r.crop===l.crop).kg
   return `<div class="entry stack" data-line="${i}"><h3>${crop(l.crop)} · ${rupees(l.rate)}/kg</h3>
    ${moneyLine('Submitted / agreed',quantity(submitted)+' / '+quantity(l.kg))}
    ${pair(numberField('Measured kg','weight',l.kg,0,l.kg),select('Inspection decision','grade',[['','Choose grade'],['A','Accept · A'],['B','Accept · B'],['Rejected','Reject lot']]))}
    ${select('Handling','handling',['Standard','Priority dispatch','Separate for review'])}
    ${field('Reason or inspection notes','note','','text','maxlength="220"')}</div>`
 }).join('')}<div class="summary" id="amountPreview">Select an inspection result for each crop.</div>
 ${submit(t('Confirm inspection','जाँच दर्ज करें'))}`,'inspect',true)
}
function previewInspection(){
 for(const row of $$('#modal [data-line]')){
   const note=row.querySelector('[name=note]'), weight=row.querySelector('[name=weight]')
   const required=row.querySelector('[name=grade]').value==='Rejected'||Number(weight.value)!==Number(weight.max)
   note.required=required
   note.minLength=required?3:0
   note.placeholder=required?'Explain the rejection or weight change':'Optional'
 }
 const checks=readLines($('#modal form'))
 const lines=current(getOffer(detailId)).lines
 const due=checks.reduce((n,c,i)=>n+(['A','B'].includes(c.grade)?round(lines[i].rate*Number(c.weight)):0),0)
 $('#amountPreview').textContent='Payment due after acceptance · '+rupees(round(due))
}
function disputesFor(id,table){
 const list=db.disputes.filter(d=>d.parent===id)
 return list.map(d=>`<div class="entry"><b>${d.status} · ${esc(d.reason)}</b><p>${esc(d.reply||'Awaiting admin review')}</p></div>`).join('')+
 (admin()||list.some(d=>d.status==='Open')?'':link('dispute:'+table+':'+id,t('Report an issue','समस्या बताएँ')))
}
