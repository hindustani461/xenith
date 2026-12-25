let adminTab='Users'
function adminPage(){
 if(!admin())return home()
 const sections=['Users','Centres','Crops','Rates','Inspections','Payments','Disputes','Audit']
 return heading('Cooperative admin','Operations, approvals and transaction history',placeButton())+
 `<div class="filter">${sections.map(s=>btn('manage:'+s,s,s===adminTab?'active':'')).join('')}</div>
 <div class="history">${adminRows()||empty('No records in this section')}</div>`
}
function adminRows(){
 const row=(name,info,action='',extra='')=>`<div class="card stack tight"><div class="line flow"><div class="grow"><h3>${esc(name)}</h3><p class="sub">${esc(info)}</p></div><div class="row flow">${action}</div></div>${extra}</div>`
 const toggle=(table,item)=>btn('toggle:'+table+':'+item.id,item.active?'Disable':'Enable',item.active?'':'soft')
 switch(adminTab){
  case 'Users':return db.profiles.map(p=>row(p.name,labels[p.role]+' · '+p.district,p.role==='admin'?tag('Admin'):tag(p.active?'Active':'Disabled',p.active?'':'gray')+toggle('profiles',p))).join('')
  case 'Centres':return db.profiles.filter(p=>p.role==='centre').map(p=>{
    const c=db.centres.find(c=>c.id===p.id)
    return row(c?.name||p.name,p.name+' · '+p.district+' · '+(c?.hours||'Needs assignment'),p.active?btn('centreForm:'+p.id,c?'Edit':'Assign centre')+(c?toggle('centres',c):''):tag('Approve in Users','amber'))
  }).join('')
  case 'Crops':return db.crops.map(c=>row(c.name,c.category+' · '+(c.active?'Listed':'Hidden'),toggle('crops',c))).join('')
  case 'Rates':return db.rates.filter(r=>r.district===district).map(r=>row(crop(r.crop),r.district+' · Buy '+rupees(r.buy)+' · Sell '+rupees(r.sell)+' per kg · '+dateTime(r.updated),btn('setRate:'+r.id,'Edit rates'))).join('')
  case 'Inspections':return db.inspections.map(i=>row(crop(i.crop)+' · '+i.grade,nameOf(i.staff)+' · '+dateTime(i.created)+' · '+quantity(i.weight)+' · '+i.note,btn('deal:'+i.offer,'Review receipt'))).join('')
  case 'Payments':return db.offers.filter(o=>['Payment pending','Paid'].includes(o.status)).map(o=>offerRow(o)).join('')+
     db.orders.filter(o=>['Collected','Paid'].includes(o.status)).map(o=>row('Order #'+reference(o),o.status+' · '+rupees(o.total),btn('order:'+o.id,'Review'))).join('')
  case 'Disputes':return db.disputes.map(d=>row('Case #'+reference(d)+' · '+d.status,nameOf(d.owner)+' on #'+reference({id:d.parent})+' · '+d.reason,d.status==='Open'?btn('resolve:'+d.id,'Resolve'):tag('Resolved'),esc(d.reply||''))).join('')
  case 'Audit':return db.history.slice().reverse().map(e=>row(e.text,esc(nameOf(e.actor))+' · '+dateTime(e.created)+' IST · #'+reference({id:e.parent}),'',Object.keys(e.detail).length?`<details><summary>Recorded details</summary><pre>${esc(JSON.stringify(e.detail,null,2))}</pre></details>`:'')).join('')
 }
}
function editCentre(id){
 const c=db.centres.find(r=>r.id===id)
 dialog('Centre details',`<input type="hidden" name="staff" value="${id}">${field('Centre name','name',c?.name)}${field('Location','location',c?.location)}${field('Hours','hours',c?.hours)}${chooseCrops('accepts',c?.accepts)}${submit('Save centre')}`,'centre')
}
function editRate(id){
 const r=find(db,'rates',id)
 dialog(crop(r.crop)+' · '+r.district,`<input type="hidden" name="id" value="${r.id}">
 ${numberField('Indicative buying rate · ₹/kg','buy',r.buy)}
 ${numberField('Selling rate · ₹/kg','sell',r.sell)}
 <small>Grade B uses 80% of these illustrative Grade A rates. Existing orders and terms keep their recorded prices.</small>${submit('Save rates')}`,'rate')
}
function about(){
 return heading('How FasalMitra works','Cooperative overview and project assumptions',btn('home','Back to service'))+
 `<div class="columns"><div class="card stack">
 <h2>From field to buyer</h2>
 <p>Farmers choose a collection centre or negotiate directly with a business. The two parties agree on price, quantity and transport. After delivery, the receiver weighs and inspects each crop. Payment is recorded separately.</p>
 <p>Centres pool accepted lots for households and larger buyers. Storage partners review date-specific requests. Retail orders retain their lot references.</p>
 <h3>What is real in this prototype?</h3>
 <p>${cloud?'Connected accounts and records use Supabase.':'All accounts and records are local to this browser. Demo role switching lets one presenter act out both sides.'} Messages update within the app. No SMS or push alerts are sent.</p>
 <p>Open-Meteo supplies forecasts when available. All rates, partner listings, distance estimates, pickup arrangements, staff checks and payments are illustrative. No real buyer, vehicle, transfer or warehouse is booked.</p>
 <h3>Infrastructure · supplied demo estimates</h3>
 ${moneyLine('Pack-houses','~1,300 / 70,080 needed')+moneyLine('Reefer vehicles','~9,000 / 61,826 needed')+moneyLine('Post-harvest losses','7%–16%')}
 <small>Perishable fruits and vegetables · Sources to verify. These figures were supplied for the project demo.</small></div>
 <div class="card stack"><h2>The ₹100 farmer share</h2>
 <p>Illustrative targets for each ₹100 customers spend. The remaining value covers other supply-chain costs. Results are not guaranteed.</p>
 <div class="chart"><canvas id="chart" aria-label="Farmer share comparison. Figures are also shown below."></canvas></div><small id="chartNote" role="status"></small>
 ${moneyLine('Milk · Amul benchmark','₹70')+moneyLine('Tomato','₹33 mandi · ₹58 target')+moneyLine('Potato','₹37 mandi · ₹62 target')+moneyLine('Onion','₹38 mandi · ₹60 target')}
 <small>Targets are for FasalMitra. The benchmark and comparisons are unverified demo inputs.</small></div></div>`
}
let graph
function chart(){
 if(!$('#chart'))return
 try{
  if(!window.Chart)throw Error()
  graph?.destroy()
  $('.chart').hidden=false
  graph=new Chart($('#chart'),{type:'bar',data:{labels:['Tomato','Potato','Onion','Milk'],datasets:[
   {label:'Mandi',data:[33,37,38,null],backgroundColor:'#df6660'},
   {label:'FasalMitra target',data:[58,62,60,null],backgroundColor:'#059669'},
   {label:'Benchmark',data:[null,null,null,70],backgroundColor:'#5b7fc2'}
  ]},options:{responsive:true,maintainAspectRatio:false,animation:false,scales:{y:{beginAtZero:true,max:100}}}})
  $('#chartNote').textContent=''
 }catch{
  $('.chart').hidden=true
  $('#chartNote').textContent='Chart.js unavailable. Read the same values below or reconnect and reopen this page.'
 }
}
