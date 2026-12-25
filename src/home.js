const newOffer=()=>t('New offer','नया प्रस्ताव')
const bulkLabel=()=>t('Request bulk quote','थोक भाव माँगें')
const placeButton=()=>`<button type="button" class="location" data-go="district">${icon('pin')}${city()}${icon('down')}</button>`
function home(){
 if(is('admin'))return adminPage()
 if(is('storage'))return storagePage()
 if(is('centre'))return offers()
 if(is('consumer','business'))return shop()
 const active=db.offers.filter(o=>!['Cancelled','Rejected','Paid'].includes(o.status))
 return `<section class="hero"><div class="heroCopy">
   <div class="row weatherRow">${placeButton()}<button id="weather" data-go="weather">${sun}${t('Local weather','मौसम')}</button></div>
   <h1>${t('Sell your harvest','अपनी फ़सल बेचें')}</h1>
   <p>${t('Choose a collection centre or a direct buyer. Agree on a price and plan pickup or delivery.','केंद्र या खरीदार चुनें। भाव तय करें और पिकअप या डिलीवरी की योजना बनाएँ।')}</p>
   <div class="row">${btn('new',newOffer(),'green','plus')}${btn('directory',t('Find buyers','खरीदार खोजें'),'secondary','users')}</div>
   </div></section>
   ${active.length?`<div class="activity">${offerRow(active.sort(recent)[0])}</div>`:''}
   <div class="line section"><div><h2>${t('Today’s crop rates','आज के फ़सल भाव')}</h2>
    <p class="sub">${city()} · ${t('Sample buying rates','उदाहरण भाव')} · ${t('Grade A','ग्रेड A')} · ${dateTime(Math.max(...db.rates.filter(r=>r.district===district).map(r=>r.updated)))}&nbsp;IST</p></div>
    ${searchBox()}</div>
   <div id="catalogue" class="grid">${rateCards('')}</div>
   <div class="notice">${icon('info')}${t('Select a crop to see both sample rates. Your buyer checks quality after delivery. No farmer platform fee.','दोनों भाव देखने के लिए फ़सल चुनें। खरीदार डिलीवरी के बाद जाँच करेगा। किसान से कोई शुल्क नहीं।')}</div>`
}
function searchBox(value=''){
 return `<label class="search">${icon('search')}<input id="query" aria-label="${t('Search crops','फ़सल खोजें')}" type="search" value="${esc(value)}" placeholder="${t('Search crops','फ़सल खोजें')}"></label>`
}
function noMatches(){return empty(t('No matching produce','फ़सल नहीं मिली'),t('Try a different name or filter.','दूसरा नाम या फ़िल्टर चुनें।'))}
function rateCards(q){
 return cropOptions().filter(([id])=>products[id].slice(0,2).join(' ').toLowerCase().includes(q.toLowerCase().trim())).map(([id,name])=>`<article class="product">
 ${pic(id)}<div class="line"><div><h3>${name}</h3><span class="price">${rupees(price(db,id,district))}<small> / ${t('kg','किलो')}</small></span></div>
 <button class="hit" data-go="rate:${id}" aria-label="${t('View rates for ','भाव ')+name}"></button>
 <span aria-hidden="true" class="icon">${icon('plus')}</span></div></article>`).join('')||noMatches()
}
function rateDetails(id){
 const r=db.rates.find(r=>r.district===district&&r.crop===id)
 dialog(crop(id),`<div class="row">${pic(id)}<div>${city()} · ${t('Demo prices','डेमो भाव')}<small>${dateTime(r.updated)} IST</small></div></div>
 ${moneyLine(t('A · Fresh and uniform','A · ताज़ा और समान'),rupees(r.buy)+'/kg')}
 ${moneyLine(t('B · Minor cosmetic marks','B · हल्के बाहरी निशान'),rupees(price(db,id,district,'buy','B'))+'/kg')}
 <small>${t('Indicative rates only. Your agreed rate applies to the accepted weight. You never need to grade your crop.','ये उदाहरण भाव हैं। सहमत भाव स्वीकृत वजन पर लगेगा। ग्रेड आपको नहीं चुनना है।')}</small>
 ${btn('new:'+id,t('Offer this crop','प्रस्ताव भेजें'),'green','plus')}${link('grow:'+id,t('Growing tips','खेती की सलाह'))}`)
}
function chooseDistrict(){
 dialog(t('Select district','ज़िला चुनें'),`${select(t('Show rates and weather for','इस ज़िले का मौसम और भाव'),'district',regions.map(r=>[r,city(r)]),district)}
 <small>${t('You can still reach centres and buyers in any district. Baskets are separate by district.','हर ज़िले के केंद्र और खरीदार उपलब्ध हैं। हर ज़िले की टोकरी अलग है।')}</small>${submit(t('Apply','लागू करें'))}`,'district')
}
const coordinates={Patna:[25.5941,85.1376,32,74],Nalanda:[25.1357,85.4438,31,76],Nashik:[19.9975,73.7898,27,58],Kolar:[13.1367,78.1292,26,65]}
let weatherId=0
async function forecast(force=false){
 const [lat,lon,temp,rh]=coordinates[district],now=Date.now()
 if(!force&&navigator.onLine&&weather?.district===district&&weather.status!=='Offline'&&now-weather.checked<600000)return
 const request=++weatherId
 let prior
 try{prior=JSON.parse(read('weather.'+district))}catch{}
 const cached=prior&&prior.district===district&&Number.isFinite(prior.temp)&&Number.isFinite(prior.rh)&&Number.isFinite(prior.time)&&Math.abs(now-prior.time)<86400000
 const snapshot=cached?{district,temp:prior.temp,rh:prior.rh,source:'Open-Meteo · Saved forecast',time:prior.time}:{district,temp,rh,source:'Built-in sample',time:now}
 weather={...snapshot,status:navigator.onLine?'Cached snapshot':'Offline',checked:now}
 showWeather()
 if(!navigator.onLine)return
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),7500)
 try{
   const query=new URLSearchParams({latitude:lat,longitude:lon,current:'temperature_2m,relative_humidity_2m',hourly:'temperature_2m,relative_humidity_2m',forecast_days:2,timeformat:'unixtime',timezone:'Asia/Kolkata'})
   const response=await fetch('https://api.open-meteo.com/v1/forecast?'+query,{signal:controller.signal})
   if(!response.ok)throw Error('Weather unavailable')
   const raw=await response.json(),h=raw.hourly
   const valid=x=>x&&Number.isFinite(x.temperature_2m)&&Number.isFinite(x.relative_humidity_2m)&&x.relative_humidity_2m>=0&&x.relative_humidity_2m<=100&&Math.abs(x.temperature_2m)<75
   let current=raw.current
   if(!valid(current))current=h.time.map((time,i)=>({time,temperature_2m:h.temperature_2m[i],relative_humidity_2m:h.relative_humidity_2m[i]})).filter(valid).sort((a,b)=>Math.abs(a.time-now/1000)-Math.abs(b.time-now/1000))[0]
   if(!valid(current))throw Error('Missing data')
   if(request!==weatherId)return
   weather={district,temp:current.temperature_2m,rh:current.relative_humidity_2m,status:'Forecast data',source:'Open-Meteo · '+(current===raw.current?'Current forecast':'Nearest forecast hour'),time:current.time*1000||now,checked:now}
   try{save('weather.'+district,JSON.stringify(weather))}catch{}
 }catch{
   if(request!==weatherId||!weather)return
   weather.status=navigator.onLine?'Cached snapshot':'Offline'
 }finally{clearTimeout(timer)}
 showWeather()
}
function showWeather(){
 if(!me||(!$('#weather')&&!$('#wxInfo')))return
 if(!weather||weather.district!==district){forecast(true);return}
 const {temp,rh,status,source,time}=weather
 if($('#weather'))$('#weather').innerHTML=`${sun}<b>${temp}°C</b> <span>${status}</span>`
 if($('#wxInfo'))$('#wxInfo').innerHTML=`<div class="line"><h3>${city()} · ${temp}°C</h3>${tag(status)}</div><p>${rh}% ${t('relative humidity','आर्द्रता')}</p>
  <small>${esc(source)} · ${source==='Built-in sample'?'Sample loaded':'Updated'} ${dateTime(time)} IST</small>`
}
function weatherDialog(){
 dialog(t('Local weather','स्थानीय मौसम'),`<div id="wxInfo" class="summary stack tight"></div>
 <p>${t('For planning only. Weather does not set your grade, payment or acceptance.','केवल जानकारी के लिए। मौसम से ग्रेड, भुगतान या स्वीकृति तय नहीं होती।')}</p>
 ${btn('refreshWeather',t('Refresh forecast','मौसम अपडेट करें'),'green','reset')}${link('district',t('Change district','ज़िला बदलें'))}${link('guide',t('Growing guide','खेती की सलाह'))}`)
 showWeather()
}
function directoryPeople(){
 return db.profiles.filter(p=>p.active&&(p.role==='centre'?db.centres.some(c=>c.id===p.id&&c.active):is('farmer')?p.role==='business':p.role==='farmer'))
}
const centreName=id=>db.centres.find(c=>c.id===id)?.name||nameOf(id)
function directory(){
 const farmer=is('farmer')
 const entries=directoryPeople()
 return heading(t('Find a trading partner','संपर्क खोजें'),t('Sample listings. Distances are approximate district-to-district estimates, not live routing.','उदाहरण सूची। दूरी केवल ज़िलों के बीच का अनुमान है।'),placeButton())+
 `<div class="filter">${[['',t('All','सभी')],['centre',t('Collection centres','संग्रह केंद्र')],[farmer?'business':'farmer',farmer?t('Direct buyers','खरीदार'):t('Farmers','किसान')]].map(([key,label])=>btn('filter:'+key,label,key===activeFilter?'active':'')).join('')}</div>
 <div class="tiles">${entries.filter(p=>!activeFilter||p.role===activeFilter).map(p=>{
  const c=db.centres.find(c=>c.id===p.id)
  const km=[[8,82,1510,2060],[82,10,1460,1950],[1510,1460,7,960],[2060,1950,960,9]][regions.indexOf(district)][regions.indexOf(p.district)]
  return `<article class="card stack"><div class="line"><div class="row">${icon(c?'centre':farmer?'shop':'sprout')}<h3>${esc(centreName(p.id))}</h3></div>${tag(c?c.available?'Available':'Paused':p.kind||'Farm',c&&!c.available?'gray':'')}</div>
   <span class="small">${icon('pin')}${esc(c?.location||'Demo area')}, ${city(p.district)} · ~${km} km</span>
   <p class="small muted">${icon('clock')}${esc(c?.hours||'Discuss hours in chat')}</p>
   <p>${c?esc(c.accepts.map(crop).join(', ')):t('Discuss quantities, rate and pickup in an offer thread.','प्रस्ताव में भाव और परिवहन पर चर्चा करें।')}</p>
   ${!c||c.available?btn('contact:'+p.id,farmer?t('Contact with an offer','प्रस्ताव भेजें'):bulkLabel(),'soft','chat'):'<small>Requests paused</small>'}</article>`
 }).join('')||empty('No matching partners')}</div>`
}
