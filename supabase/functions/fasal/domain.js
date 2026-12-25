// One set of rules for the offline demo and the optional Supabase Edge Function.
export const regions=['Patna','Nalanda','Nashik','Kolar']
export const products=[
 ['Tomato','टमाटर',20,30,82,'Fruiting'],['Potato','आलू',16,24,160,'Roots'],['Onion','प्याज़',22,32,120,'Roots'],
 ['Cauliflower','फूलगोभी',25,36,40,'Greens'],['Carrot','गाजर',28,40,65,'Roots'],['Capsicum','शिमला मिर्च',36,54,55,'Fruiting'],
 ['Brinjal','बैंगन',18,28,28,'Fruiting'],['Cucumber','खीरा',15,24,50,'Fruiting'],['Spinach','पालक',24,35,24,'Greens']
]
export const tables=['profiles','centres','crops','rates','offers','crop_items','terms','messages','inspections','lots','orders','facilities','bookings','disputes','history']
export const labels={farmer:'Farmer',consumer:'Consumer',business:'Business buyer',centre:'Centre staff',storage:'Storage partner',admin:'Admin'}
export const sectors=['Retailer','Restaurant','Hotel','Caterer','Distributor','Supermarket','Food processor','Quick commerce']
export const unitFactor={kg:1,quintal:100,tonne:1000}
export const round=n=>Math.round((n+Number.EPSILON)*100)/100
export const uid=()=>crypto.randomUUID().replaceAll('-','').slice(0,18)
export const india=(offset=0)=>new Date(Date.now()+19800000+offset*86400000).toISOString().slice(0,16)
export const today=(offset=0)=>india(offset).slice(0,10)
export const reference=o=>o.id.slice(-6).toUpperCase()
export function ensure(condition,why='Please check all fields.'){
 if(!condition)throw new Error(why)
}
export function find(s,table,id){
 const row=s[table].find(r=>r.id===id)
 ensure(row,'Record unavailable. Refresh and try again.')
 return row
}
function num(n,min=.01,max=1000000){
 const value=Number(n)
 ensure((typeof n==='number'||typeof n==='string')&&String(n).trim()&&Number.isFinite(value)&&value>=min&&value<=max&&round(value)===value,'Enter a valid number between '+min+' and '+max+' with up to two decimal places.')
 return value
}
function str(x,max=200,min=0){
 const text=String(x??'').trim()
 ensure(text.length>=min&&text.length<=max,'Enter between '+min+' and '+max+' characters.')
 return text
}
function choice(x,options){
 ensure(options.includes(x),'Choose a valid option.')
 return x
}
function validDay(day){
 ensure(/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day,'Enter a valid date.')
 return day
}
const activeCrops=s=>s.crops.filter(c=>c.active).map(c=>c.id)
export function price(s,crop,district,side='buy',grade='A'){
 const rate=s.rates.find(r=>r.crop===crop&&r.district===district)
 ensure(rate,'No rate is available for this region.')
 return round(rate[side]*(grade==='B'?.8:1))
}
export function freshState(demo=false){
 const s={revision:0}
 for(const key of tables)s[key]=[]
 const now=Date.now()
 products.forEach(([name,hindi,buy,sell,qty,category],i)=>{
  const crop=String(i)
  s.crops.push({id:crop,name,hindi,category,active:true})
  regions.forEach((district,d)=>{
   s.rates.push({id:crop+'-'+district,crop,district,buy:buy+d,sell:sell+d,updated:now})
  })
 })
 if(!demo)return s
 function person(id,role,name,d=0,kind=''){
  s.profiles.push({id,role,name,kind,district:regions[d],active:true,sample:true,email:id+'@demo.test',village:['Bihta','Rajgir','Niphad','Malur'][d],farm:role==='farmer'?'2 acres · Seasonal vegetables':''})
 }
 person('farmer','farmer','Asha Devi')
 person('consumer','consumer','Ravi Kumar')
 person('business','business','Greenleaf Kitchens',0,'Restaurant')
 person('storage','storage','Shanti Storage')
 person('admin','admin','Pilot admin')
 person('buyer2','business','Harvest Foods',1,'Food processor')
 person('grower2','farmer','Neelam Singh',1)
 regions.forEach((district,d)=>{
  const id=['centre','nalanda','nashik','kolar'][d], name=district+' Growers Centre'
  person(id,'centre',name,d)
  s.centres.push({id,owner:id,name,district,location:['Bihta Market Road','Rajgir Road','Niphad Market Yard','Malur Road'][d],
    hours:'7 am – 6 pm',active:true,accepts:activeCrops(s),available:true,sample:true})
  products.forEach((p,i)=>{
   for(const grade of ['A','B']){
    const crop=String(i), qty=grade==='A'?p[4]:Math.floor(p[4]/3)
    s.lots.push({id:id+'-'+crop+grade,owner:id,district,crop,qty,grade,origin:district,harvest:today(-1),sample:true,created:now})
   }
  })
 })
 s.facilities.push({id:'cool01',owner:'storage',name:'Shanti Cold Store',type:'Cold storage',location:'Bihta, Patna',district:'Patna',
   capacity:6000,suitable:['0','3','4','5','8'],low:4,high:14,services:'Cooling, crates, loading',rate:1.5,available:true,status:'Accepted',created:now,sample:true},
  {id:'dry001',owner:'storage',name:'Rajgir Farm Godown',type:'Godown',location:'Rajgir, Nalanda',district:'Nalanda',
   capacity:12000,suitable:['1','2'],low:15,high:28,services:'Ventilation, weighing',rate:.4,available:true,status:'Accepted',created:now,sample:true})
 return s
}
export function remaining(s,f,start,end,ignore=''){
 const bookings=s.bookings.filter(b=>b.id!==ignore&&b.facility===f.id&&b.status==='Accepted'&&b.start<=end&&b.end>=start)
 // Occupancy can only increase on a booking start date.
 const dates=[start,...bookings.map(b=>b.start).filter(x=>x>start)]
 const used=dates.map(day=>bookings.reduce((n,b)=>n+(b.start<=day&&day<=b.end?b.qty:0),0))
 return round(f.capacity-Math.max(...used))
}
export function quoteCart(s,cart){
 const lines=Object.entries(cart).map(([lot,count])=>{
  const l=find(s,'lots',lot),qty=num(count,.1,100000)
  const rate=price(s,l.crop,l.district,'sell',l.grade)
  return {lot,crop:l.crop,qty,rate,grade:l.grade,harvest:l.harvest,origin:l.origin,source:l.offer||'',amount:round(qty*rate)}
 })
 const totalKg=round(lines.reduce((a,l)=>a+l.qty,0))
 const subtotal=round(lines.reduce((a,l)=>a+l.amount,0))
 const discount=totalKg>=25?round(subtotal*.05):0
 return {lines,totalKg,subtotal,discount,total:round(subtotal-discount)}
}
export function visible(s,id){
 const p=s.profiles.find(r=>r.id===id)
 ensure(p?.active,'Account unavailable. Ask the demo admin to review access.')
 if(p.role==='admin')return s
 const result={revision:s.revision}
 const owns=r=>r.owner===id||r.other===id
 for(const k of tables){
  if(k==='profiles'){
    // Full private profile only for the signed-in user. Include name cards for
    // relevant directories, published listings and existing relationships.
    const contacts=new Set([id,...s.centres.map(c=>c.owner),...s.facilities.filter(f=>f.status==='Accepted').map(f=>f.owner)])
    for(const table of ['offers','orders','bookings','disputes','history']){
      for(const row of s[table].filter(owns)){
        for(const key of ['owner','other','destination','actor'])if(row[key])contacts.add(row[key])
      }
    }
    result[k]=s.profiles.filter(r=>contacts.has(r.id)||r.active&&(p.role==='farmer'&&r.role==='business'||p.role==='business'&&r.role==='farmer')).map(r=>r.id===id?r:{id:r.id,name:r.name,role:r.role,district:r.district,active:r.active,kind:r.kind,sample:r.sample})
  }else if(['centres','rates','crops','lots'].includes(k))result[k]=s[k]
  else result[k]=s[k].filter(r=>owns(r)||(k==='facilities'&&r.status==='Accepted'))
 }
 return result
}
function validProfile(a,id){
 const name=str(a.name,50,2),phone=str(a.phone,10,10)
 ensure(/^\d{10}$/.test(phone),'Use a 10-digit phone number.')
 ensure(/\p{L}/u.test(name),'Enter a name.')
 const role=choice(a.role,['farmer','consumer','business','storage','centre'])
 return {id,name,role,phone,district:choice(a.district,regions),village:str(a.village,80,role==='farmer'?2:0),
   kind:role==='business'?choice(a.kind,sectors):'',farm:str(a.farm,180,role==='farmer'?2:0),active:role!=='centre',created:Date.now()}
}
function termsFor(s,o,a){
 const items=s.crop_items.filter(i=>i.offer===o.id)
 ensure(a.lines?.length===items.length)
 const lines=items.map((item,i)=>({crop:item.crop,kg:num(a.lines[i].kg,.01,1000000),rate:num(a.lines[i].rate,.01,100000)}))
 const at=str(a.at,16,16)
 ensure(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(at)&&Number.isFinite(Date.parse(at))&&at>india(),'Select a future time in India.')
 ensure(items.every(item=>!item.harvest||item.harvest<=at.slice(0,10)),'Choose a time on or after the last harvest date.')
 return {lines,at,grade:choice(a.grade,['A','B','Any sound produce']),transport:choice(a.transport,['pickup','deliver']),
  inspection:str(a.inspection,160,3),details:str(a.details,400),total:round(lines.reduce((sum,l)=>sum+round(l.kg*l.rate),0))}
}
// Stock reserved from a centre is linked to the exact inspected lots used.
function allocate(s,centre,line,grade){
 let needed=line.kg
 const sources=[]
 for(const lot of s.lots){
  if(!needed||lot.owner!==centre||lot.crop!==line.crop||!lot.qty||(grade!=='Any sound produce'&&grade!==lot.grade))continue
  const qty=Math.min(needed,lot.qty)
  lot.qty=round(lot.qty-qty)
  sources.push({lot:lot.id,qty,source:lot.offer||''})
  needed=round(needed-qty)
 }
 ensure(needed===0,'The centre does not have that much inspected stock of the requested grade. Propose a smaller quantity or different grade.')
 return sources
}
// Work on a copy, then commit only if every check succeeds.
export function transact(original,actor,command,a={}){
 const s=structuredClone(original), now=Date.now()
 const push=(k,values)=>{const rec={id:uid(),created:now,...values};s[k].push(rec);return rec}
 const log=(target,text,detail={})=>{
  target.updated=now
  push('history',{parent:target.id,owner:target.owner||'admin',other:target.other,actor,text,detail})
 }
 let result=''
 const finish=()=>{s.revision++;return {state:s,result}}
 if(command==='register'){
   ensure(!s.profiles.some(p=>p.id===actor),'Profile already exists.')
   s.profiles.push(validProfile(a,actor))
   return finish()
 }
 const user=find(s,'profiles',actor)
 ensure(user.active,'This account is disabled.')
 const role=user.role, admin=role==='admin'
 const own=r=>r.owner===actor||r.other===actor
 const permit=test=>ensure(test,'This action belongs to the other account.')
 const participant=o=>({owner:o.owner,other:o.other,offer:o.id})
 if(command==='offer'){
   permit(['farmer','business'].includes(role))
   const to=find(s,'profiles',a.to)
   permit(to.active&&(role==='farmer'?['centre','business']:['centre','farmer']).includes(to.role))
   const seller=role==='farmer'?actor:to.id, buyer=role==='farmer'?to.id:actor
   const centre=to.role==='centre'?find(s,'centres',to.id):null
   if(centre)ensure(centre.active&&centre.available,'This centre is not taking requests.')
   const existing=a.draftId&&find(s,'offers',a.draftId)
   if(existing){
    permit(existing.owner===actor&&existing.status==='Draft')
    s.crop_items=s.crop_items.filter(i=>i.offer!==existing.id)
    s.terms=s.terms.filter(i=>i.offer!==existing.id)
   }
   const offer=existing||push('offers',{owner:actor})
   Object.assign(offer,{seller,buyer,request:role==='business',district:to.district,status:a.draft?'Draft':'Offer sent',other:a.draft?null:to.id,destination:to.id})
   ensure(Array.isArray(a.items)&&a.items.length&&a.items.length<=9,'Choose one to nine crops.')
   ensure(new Set(a.items.map(i=>i.crop)).size===a.items.length,'Combine duplicate crops into one entry.')
   for(const item of a.items){
     const crop=choice(item.crop,activeCrops(s)), unit=choice(item.unit,Object.keys(unitFactor)), qty=num(item.qty)
     if(centre)ensure(centre.accepts.includes(crop),'Choose crops accepted by this centre.')
     const harvest=item.harvest?validDay(item.harvest):''
     if(role==='farmer')ensure(harvest,'Enter the harvest date for each crop.')
     push('crop_items',{...participant(offer),crop,qty,unit,kg:num(round(qty*unitFactor[unit])),harvest,notes:str(item.notes,240)})
   }
   const terms=termsFor(s,offer,a)
   ensure(terms.lines.every((l,i)=>l.kg===round(a.items[i].qty*unitFactor[a.items[i].unit])))
   const version=push('terms',{...participant(offer),...terms,version:1,status:a.draft?'Draft':'Proposed',by:actor,consent:a.draft?[]:[actor]})
   offer.current=version.id
   log(offer,offer.status,{proposal:version.id,lines:version.lines})
   result=offer.id
 }else if(['message','counter','accept','decline','cancelOffer','schedule','move','deliver','inspect','pay'].includes(command)){
   const o=find(s,'offers',a.id), term=find(s,'terms',o.current)
   permit((own(o)||admin&&command==='pay')&&o.status!=='Draft')
   const buyer=actor===o.buyer, carrier=term.transport==='pickup'?o.buyer:o.seller
   const supplier=find(s,'profiles',o.seller), atCentre=supplier.role==='centre'
   const open=['Offer sent','Negotiating'].includes(o.status)
   const stage=(status,detail={})=>{o.status=status;log(o,status,detail)}
   result=o.id
   if(command==='message'){
     push('messages',{...participant(o),sender:actor,body:str(a.body,800,1)})
     o.updated=now
   }else if(command==='cancelOffer'){
     permit(open&&actor===o.owner)
     if(term.status==='Proposed')term.status='Withdrawn'
     stage('Cancelled')
   }else if(['counter','accept','decline'].includes(command)){
     ensure(open&&a.version===o.current,'Terms changed. Review the latest proposal.')
     if(command==='counter'){
       const revised=termsFor(s,o,a)
       if(term.status==='Proposed')term.status='Superseded'
       const fresh=push('terms',{...participant(o),...revised,version:term.version+1,status:'Proposed',by:actor,consent:[actor]})
       o.current=fresh.id
       stage('Negotiating',{proposal:fresh.id,version:fresh.version})
     }else{
       permit(term.by!==actor&&term.status==='Proposed')
       if(command==='decline'){
         term.status='Rejected';term.reason=str(a.reason,200,2);term.decided=now
         stage('Negotiating',{rejected:term.id,reason:term.reason})
       }else{
         ensure(term.at>india(),'That time has passed. Propose a new time.')
         if(atCentre)for(const line of term.lines)line.sources=allocate(s,o.seller,line,term.grade)
         term.status='Accepted';term.consent.push(actor);term.decided=now;o.agreed=term.id
         stage('Terms agreed',{version:term.version,transport:term.transport,time:term.at})
       }
     }
   }else if(command==='schedule'){
     permit(actor===carrier&&o.status==='Terms agreed')
     stage(term.transport==='pickup'?'Pickup confirmed':'Delivery planned',{at:term.at})
   }else if(command==='move'){
     permit(actor===carrier&&['Pickup confirmed','Delivery planned'].includes(o.status))
     stage(term.transport==='pickup'?'Picked up':'Dispatched')
   }else if(command==='deliver'){
     permit((actor===carrier||buyer)&&['Picked up','Dispatched'].includes(o.status))
     stage('Delivered');stage('Awaiting inspection')
   }else if(command==='inspect'){
     permit(buyer&&o.status==='Awaiting inspection')
     let total=0, accepted=0
     for(const [i,line] of term.lines.entries()){
       const item=s.crop_items.find(c=>c.offer===o.id&&c.crop===line.crop)
       const check=a.lines?.[i];ensure(check)
       const grade=choice(check.grade,['A','B','Rejected'])
       const rejected=grade==='Rejected', weight=num(check.weight,0,line.kg)
       ensure(rejected||weight>0,'Accepted lots need a positive measured weight.')
       const note=str(check.note,220)
       ensure(!rejected&&weight===line.kg||note.length>=3,'Add a reason for the rejection or weight change.')
       const amount=rejected?0:round(weight*line.rate)
       const inspection=push('inspections',{...participant(o),crop:line.crop,submitted:item.kg,agreed:line.kg,weight,grade,note,rate:line.rate,amount,
         staff:actor,handling:choice(check.handling,['Standard','Priority dispatch','Separate for review'])})
       if(!rejected){
         ensure(amount>0,'The accepted value must be at least one paisa.')
         accepted++
         total+=amount
         if(role==='centre')push('lots',{owner:actor,district:user.district,crop:line.crop,grade,qty:weight,origin:supplier.district,harvest:item.harvest,
           offer:o.id,inspection:inspection.id})
       }
       if(atCentre){
        let back=rejected?line.kg:round(line.kg-weight)
        for(const src of line.sources||[]){
          const n=Math.min(src.qty,back),lot=find(s,'lots',src.lot)
          lot.qty=round(lot.qty+n);back=round(back-n)
        }
       }
     }
     o.amount=round(total)
     stage(accepted?(accepted===term.lines.length?'Accepted':'Partially accepted'):'Rejected',{amount:o.amount})
     if(accepted)stage('Payment pending')
   }else if(command==='pay'){
     permit((buyer||admin)&&o.status==='Payment pending')
     stage('Paid',{amount:o.amount,simulated:true})
   }


 }else if(command==='order'){
   permit(['consumer','business'].includes(role))
   const c=find(s,'centres',a.centre)
   ensure(c.active&&c.available&&find(s,'profiles',c.owner).active,'Centre unavailable.')
   ensure(a.slot>india()&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(a.slot)&&Number.isFinite(Date.parse(a.slot)),'Choose a future pickup slot.')
   const quote=quoteCart(s,a.cart)
   ensure(quote.lines.length&&quote.total===a.total,'Review the latest prices before ordering.')
   for(const line of quote.lines){
     const lot=find(s,'lots',line.lot)
     ensure(lot.owner===c.owner&&lot.qty>=line.qty&&activeCrops(s).includes(line.crop),'Stock changed. Edit your basket.')
     lot.qty=round(lot.qty-line.qty)
   }
   const order=push('orders',{owner:actor,other:c.owner,slot:a.slot,status:'Ordered',...quote})
   log(order,'Ordered',{total:order.total});result=order.id
 }else if(command==='orderStep'){
   const row=find(s,'orders',a.id)
   if(a.next==='Cancelled'){
    permit((admin||row.owner===actor)&&row.status==='Ordered')
    for(const l of row.lines){const lot=find(s,'lots',l.lot);lot.qty=round(lot.qty+l.qty)}
   }else{
    permit((admin||actor===row.other)&&a.next&&a.next===({'Ordered':'Ready for pickup','Ready for pickup':'Collected','Collected':'Paid'})[row.status])
   }
   row.status=a.next;log(row,a.next)
 }else if(command==='facility'){
   permit(role==='storage')
   const low=num(a.low,-40,60),high=num(a.high,low,65)
   ensure(Array.isArray(a.suitable)&&a.suitable.length,'Select at least one suitable crop.')
   const f=push('facilities',{owner:actor,name:str(a.name,70,2),district:choice(a.district,regions),location:str(a.location,120,2),
    capacity:num(a.capacity),low,high,type:choice(a.type,['Cold storage','Godown','Warehouse']),services:str(a.services,200,2),
    suitable:a.suitable.map(c=>choice(c,activeCrops(s))),available:!!a.available,rate:num(a.rate),status:'Submitted'})
   log(f,'Facility submitted');result=f.id
 }else if(command==='booking'){
   permit(['centre','farmer','business'].includes(role))
   const f=find(s,'facilities',a.facility)
   ensure(f.status==='Accepted'&&f.available&&find(s,'profiles',f.owner).active,'Facility unavailable.')
   const crop=choice(a.crop,f.suitable),qty=num(a.qty),start=validDay(a.start),end=validDay(a.end)
   ensure(start>=today()&&end>=start,'Check the start and end dates.')
   ensure(qty<=remaining(s,f,start,end),'Insufficient capacity on those dates.')
   if(a.offer){
    const o=find(s,'offers',a.offer)
    permit(own(o)&&!['Draft','Cancelled'].includes(o.status)&&s.crop_items.some(i=>i.offer===o.id&&i.crop===crop))
   }
   const booking=push('bookings',{owner:actor,other:f.owner,crop,qty,start,end,facility:f.id,offer:a.offer||'',status:'Submitted',
     amount:round(qty*f.rate*((Date.parse(end)-Date.parse(start))/86400000+1))})
   log(booking,'Storage requested');result=booking.id
 }else if(command==='review'){
   const table=choice(a.table,['facilities','bookings']),row=find(s,table,a.id)
   permit(table==='facilities'?admin:row.other===actor||admin)
   ensure((row.status==='Submitted'&&a.next==='Reviewed')||(row.status==='Reviewed'&&['Accepted','Declined'].includes(a.next)),'Review the request before deciding.')
   if(a.next==='Accepted'&&table==='bookings'){
    const f=find(s,'facilities',row.facility)
    ensure(f.available&&f.status==='Accepted'&&find(s,'profiles',f.owner).active&&row.qty<=remaining(s,f,row.start,row.end),'Insufficient available capacity.')
   }
   row.note=str(a.note,150,a.next==='Declined'?2:0)
   row.status=a.next;log(row,row.status,{note:row.note})
 }else if(command==='dispute'){
   const row=find(s,choice(a.table,['orders','offers','bookings']),a.id)
   permit(own(row))
   const d=push('disputes',{owner:actor,other:row.owner===actor?row.other:row.owner,parent:row.id,reason:str(a.reason,500,4),status:'Open'})
   log(row,'Dispute opened',{case:d.id})
 }else if(command==='availability'){
   const row=find(s,choice(a.table,['centres','facilities']),a.id)
   permit(admin||row.owner===actor)
   row.available=!row.available;log(row,row.available?'Available':'Paused')
 }else{
   permit(admin)
   if(command==='resolve'){
    const row=find(s,'disputes',a.id);ensure(row.status==='Open')
    row.reply=str(a.reply,500,3);row.status='Resolved';log(row,'Resolved',{reply:row.reply})
   }else if(command==='toggle'){
    const row=find(s,choice(a.table,['profiles','centres','crops']),a.id)
    permit(row.id!==actor&&row.role!=='admin')
    row.active=!row.active
    log(row,row.active?'Enabled':'Disabled',{table:a.table})
   }else if(command==='rate'){
    const r=find(s,'rates',a.id)
    const before={buy:r.buy,sell:r.sell}
    r.buy=num(a.buy);r.sell=num(a.sell)
    log(r,'Rates changed',{before,buy:r.buy,sell:r.sell})
   }else if(command==='centre'){
    const staff=find(s,'profiles',a.staff)
    ensure(staff.role==='centre'&&staff.active,'Approve a centre staff profile first.')
    const current=s.centres.find(c=>c.id===staff.id)||push('centres',{id:staff.id,owner:staff.id,active:true,available:true})
    ensure(Array.isArray(a.accepts)&&a.accepts.length,'Choose crops.')
    Object.assign(current,{name:str(a.name,70,2),location:str(a.location,120,2),hours:str(a.hours,80,2),district:staff.district,accepts:a.accepts.map(c=>choice(c,activeCrops(s)))})
    log(current,'Centre updated',{location:current.location,hours:current.hours,accepts:current.accepts})
   }else ensure(false,'Unknown action.')
 }
 return finish()
}
