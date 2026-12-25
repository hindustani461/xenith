// The public entry uses the same local accounts, prices, baskets and lots as the dashboards.
function market(){
 const c=marketCentre()
 const lots=c?db.lots.filter(l=>l.owner===c.id&&l.grade==='A'&&l.qty>=.1&&find(db,'crops',l.crop).active).sort((a,b)=>b.created-a.created):[]
 const picks=lots.filter((l,i)=>lots.findIndex(x=>x.crop===l.crop)===i).slice(0,4)
 const shortcuts=[['farmer','Sell produce','Compare crop rates, send an offer and track your payment.'],['consumer','Shop for home','Fill your basket and choose a collection time.'],['business','Buy in bulk','Negotiate quantity, price and transport with suppliers.'],['centre','Manage a centre','Receive deliveries, inspect produce and prepare orders.'],['storage','Offer storage','List a facility and review requests for space.'],['admin','Manage operations','Review accounts, rates, payments and disputes.']]
 return `<section class="farmHero"><div>
 <h1>Fresh from the farm,<br>straight to your table</h1>
 <p>Shop local produce, sell your harvest or arrange a bulk order through FasalMitra.</p>
 <div class="row flow">${btn('enter:consumer','Shop produce','green','basket')}${btn('enter:farmer','Sell my harvest','outline','sprout')}</div>
 </div></section>
 <section id="produce" class="marketBand"><div class="wrap"><h2>Fresh picks in ${esc(district)}</h2>
 <div class="row flow centerRow">${placeButton()}<span>Sample prices · Grade A · Centre pickup</span></div>
 <div class="pickGrid">${picks.map(l=>`<button class="pickCrop" data-go="enter:consumer:${l.id}">${pic(l.crop)}<span>${crop(l.crop)}<small>${city(l.origin)} · ${quantity(l.qty)} available</small><strong>${rupees(price(db,l.crop,district,'sell'))} / kg</strong></span><b>${icon('plus')}</b></button>`).join('')}</div>
 ${!picks.length?'<p>No Grade A lots here yet. Choose another district or browse other grades.</p>':''}
 ${btn('enter:consumer','View all produce','soft','basket')}</div></section>
 <section class="marketBand story" id="story"><div class="wrap"><div><h2>From harvest to pickup</h2><p>Farmers agree on a price and delivery plan with a collection centre or a direct buyer. The receiver weighs and checks each crop, then records the payment due.</p><p>When a centre accepts a lot, shoppers can see its origin, grade and available quantity before placing an order.</p>${btn('about','How FasalMitra works','soft')}</div><div class="marketPhoto" role="img" aria-label="People shopping at an outdoor produce market"></div></div></section>
 <section id="roles" class="marketBand"><div class="wrap"><h2>Choose your dashboard</h2><p>Try a sample account. Demo activity stays in this browser.</p><div class="roleGrid">${shortcuts.map(([id,title,copy])=>`<button class="roleCard" data-go="enter:${id}"><strong>${title} →</strong><p>${copy}</p></button>`).join('')}</div>${btn('register','Create a demo account','green')} ${btn('login','Sign in')}</div></section>
 <section id="locations" class="marketBand locations"><div class="wrap"><h2>Collection centres</h2><p>Sample locations and opening hours · Check availability before travelling.</p><div class="pickGrid">${db.centres.filter(x=>x.active&&profile(x.owner).active).map(x=>`<div class="roleCard"><strong>${esc(x.name)}</strong><p>${esc(x.location)}<br>${esc(x.hours)}</p>${tag(x.available?'Taking requests':'Paused')}</div>`).join('')}</div>${btn('enter:farmer:network','Find centres and buyers','soft','pin')}</div></section>
 <button class="marketHelp btn green" data-go="helpBot">${icon('chat')} Ask Mitra</button>`
}
function marketHeader(){
 $('#top').innerHTML=`<div class="wrap marketTop line"><button class="brand" data-go="market">${logo}<span>Fasal<span>Mitra</span></span></button><div class="marketLinks">${[['produce','Produce'],['story','Our story'],['roles','Dashboards'],['locations','Centres']].map(([id,title])=>`<button data-go="jump:${id}">${title}</button>`).join('')}</div><div class="row">${btn('enter:consumer:cart','Basket','plain','basket')}${btn('home','My dashboard','green')}</div></div>`
}
function enterMarket(id,target){
 ensure(!cloud)
 const previous=district
 if(!is(id))loadUser(id)
 if(!me)return
 changeCity(previous)
 go(target==='network'?'directory':'home')
 if(target==='cart')showCart()
 else if(target&&target!=='network')lotDialog(target,true)
}
function helpBot(question=''){
 const choices=[
 [/payment|paid|receipt|status|offer/i,'Open your offers to check the inspection receipt and payment status. Only the receiver or admin can record a demo payment.','farmer','My offers','offers'],
 [/stor|warehouse|godown/i,'Find a facility for your crop, enter dates and weight, then wait for partner approval.','farmer','Find storage','storage'],
 [/centre|center|inspect|staff/i,'Centre staff review incoming offers and grade each crop after delivery.','centre','Centre dashboard'],
 [/bulk|business|quote/i,'Open a bulk quote to propose quantity, rate and transport.','business','Request bulk quote','new'],
 [/buy|shop|cart|basket|consumer|order/i,'Select a crop, add a quantity in kg and choose a centre pickup slot at checkout.','consumer','Shop produce'],
 [/sell|farm|harvest|crop|rate/i,'Check sample rates, then choose New offer to propose crops, quantities and pickup or delivery.','farmer','Farmer dashboard']]
 const match=question&&choices.find(x=>x[0].test(question))
 dialog('Ask Mitra',`<small>Guided demo help · Choose a topic or type a question. Links open sample dashboards.</small>
 ${question?`<p>${esc(question)}</p><div class="summary">${match?match[1]:'Try a topic below. I can help with buying, selling, storage and payments.'}</div>`:''}
 <div class="row flow">${(match?[match]:choices).map(([,text,id,title,page])=>btn('assist:'+id+':'+(page||''),title,'soft')).join('')}</div>
 ${field('What would you like to do?','question','','text','required maxlength="160" placeholder="How do I sell tomatoes?"')}${submit('Ask Mitra')}`,'ask')
}
