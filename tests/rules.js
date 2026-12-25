// Optional Deno tests for the exact rules used by both modes. No network required.
import { freshState, transact, visible, today, india, quoteCart } from '../supabase/functions/fasal/domain.js'

function check(value) {
  if (!value) throw Error('Expected the rule to hold')
}
function denied(work) {
  try { work() } catch { return }
  throw Error('Expected the action to be denied')
}
function scenario() {
  let state = freshState(true)
  const run = (who, action, input) => {
    const change = transact(state, who, action, input)
    state = change.state
    return change.result
  }
  return {run, get db(){return state}}
}
const terms = {
  to:'centre', items:[{crop:'0',qty:20,unit:'kg',harvest:today()}],
  lines:[{kg:20,rate:20}], transport:'pickup', at:india(1),
  grade:'A', inspection:'Weigh and check'
}

Deno.test('Offer ownership, stale terms, transport authority and explicit payment', () => {
  const s = scenario()
  const id = s.run('farmer','offer',{...terms,draft:true})
  check(visible(s.db,'centre').offers.length === 0)
  s.run('farmer','offer',{...terms,draftId:id})
  const first = s.db.offers[0].current
  denied(()=>s.run('farmer','accept',{id,version:first}))
  s.run('centre','counter',{...terms,id,version:first,lines:[{kg:19,rate:23}]})
  denied(()=>s.run('farmer','accept',{id,version:first}))
  s.run('farmer','accept',{id,version:s.db.offers[0].current})
  check(s.db.terms.at(-1).consent.length===2)
  denied(()=>s.run('farmer','schedule',{id}))
  for(const command of ['schedule','move','deliver'])s.run('centre',command,{id})
  const input={id,lines:[{weight:18,grade:'B',handling:'Standard',note:'Tare'}]}
  denied(()=>s.run('farmer','inspect',input))
  denied(()=>s.run('centre','pay',{id}))
  s.run('centre','inspect',input)
  check(s.db.offers[0].status==='Payment pending' && s.db.offers[0].amount===414)
  check(visible(s.db,'consumer').inspections.length===0)
  denied(()=>s.run('farmer','pay',{id}))
  s.run('centre','pay',{id})
  denied(()=>s.run('centre','pay',{id}))
})

Deno.test('Bulk reservations return rejected stock to the exact centre lot', () => {
  const s=scenario(), before=s.db.lots[0].qty
  const id=s.run('business','offer',terms)
  s.run('centre','accept',{id,version:s.db.offers[0].current})
  check(s.db.lots[0].qty===before-20)
  for(const action of ['schedule','move','deliver'])s.run('business',action,{id})
  const line={grade:'Rejected',weight:20,handling:'Separate for review'}
  denied(()=>s.run('business','inspect',{id,lines:[line]}))
  s.run('business','inspect',{id,lines:[{...line,note:'Test rejection'}]})
  check(s.db.lots[0].qty===before && s.db.offers[0].amount===0)
  denied(()=>s.run('business','pay',{id}))
})

Deno.test('Invalid quantities and stock shortages cannot change the basket inventory', () => {
  const s=scenario(), lot=s.db.lots[0]
  for(const qty of [-1,0,0.009,'NaN'])denied(()=>quoteCart(s.db,{[lot.id]:qty}))
  const order=qty=>{
    const cart={[lot.id]:qty}
    return s.run('consumer','order',{centre:'centre',cart,slot:india(1),total:quoteCart(s.db,cart).total})
  }
  denied(()=>order(lot.qty+1))
  const id=order(25)
  check(s.db.orders[0].discount===37.5)
  s.run('consumer','orderStep',{id,next:'Cancelled'})
  check(s.db.lots[0].qty===lot.qty)
})

Deno.test('Overlapping storage requests are checked again on acceptance', () => {
  const s=scenario()
  const request={facility:'cool01',qty:4000,crop:'0',start:today(),end:today(2)}
  const first=s.run('farmer','booking',request)
  const second=s.run('centre','booking',{...request,start:today(2),end:today(4)})
  const decide=(id,next)=>s.run('storage','review',{id,table:'bookings',next})
  for(const id of [first,second])decide(id,'Reviewed')
  decide(first,'Accepted')
  denied(()=>decide(second,'Accepted'))
  check(s.db.bookings[1].status==='Reviewed')
})
