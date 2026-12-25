// Illustrative growing ranges only. Variety, season and local advice matter.
const growing=[
 ['20–27°C','Use well-drained beds and full sun. Support tall vines.','Water at the base. Avoid uneven moisture when fruits swell.','Rotate away from related crops. Remove diseased foliage.','Pick firm fruit at colour break for travel.','Use shallow shaded crates. Separate cracked fruit.'],
 ['15–20°C','Plant healthy seed tubers in loose, drained soil.','Keep moisture even while tubers form.','Rotate crops. Cover exposed tubers and remove diseased plants.','Lift after foliage yellows and skins set.','Cure sound tubers, then keep dark and ventilated.'],
 ['13–25°C','Use sunny, raised, well-drained beds.','Irrigate lightly and reduce water as tops fall.','Check for thrips. Clear weeds and rotate beds.','Harvest mature bulbs when tops fall.','Cure thoroughly in shade with airflow. Keep dry.'],
 ['15–21°C','Choose a season-suitable variety and fertile soil.','Keep the root zone evenly moist.','Use insect netting and check the undersides of leaves for caterpillars.','Cut tight heads before florets separate.','Shade promptly. Keep cool without crushing heads.'],
 ['15–22°C','Direct sow into deep soil free of stones.','Water gently during germination and root growth.','Rotate beds and thin for airflow.','Pull when shoulders reach the desired size.','Trim tops. Keep cool and protect against drying.'],
 ['20–26°C','Use sunny beds with good drainage. Stake heavy plants.','Keep moisture consistent through flowering.','Inspect for mites and aphids. Preserve beneficial insects.','Pick firm, full-size fruit with clean tools.','Shade and avoid stacking fruit deeply.'],
 ['22–30°C','Transplant into warm, sunny beds with compost.','Use a regular root-zone watering schedule.','Remove borer-damaged shoots and monitor pheromone traps.','Cut when skin is glossy and flesh firm.','Avoid bruising and excessive chilling.'],
 ['22–28°C','Use warm soil and trellises for airflow.','Keep moisture steady, especially at fruit set.','Inspect for mildew and keep leaves dry overnight.','Harvest before seeds harden.','Move to shade quickly and avoid chilling.'],
 ['10–22°C','Sow in fertile soil during a cooler period.','Water shallow roots regularly without waterlogging.','Space plants for airflow. Inspect leaves for miners.','Cut tender leaves before bolting.','Cool promptly and use clean containers.']
]
let chosenCrop='0'
function guidePage(){
 const item=growing[chosenCrop]
 return heading(t('Grow guide','खेती की सलाह'),t('General guidance. Check your variety and local extension advice.','स्थानीय कृषि विशेषज्ञ से सलाह लें।'),placeButton())+
 `<div class="columns"><div class="card stack">
 ${select(t('Select crop','फ़सल चुनें'),'guideCrop',products.map((p,i)=>[String(i),crop(i)]),chosenCrop)}
 <div class="row">${pic(chosenCrop)}<div><h2>${crop(chosenCrop)}</h2><p>${item[0]} · Illustrative growing range</p></div></div>
 ${['Planting','Watering','Organic pest prevention','When to harvest','Storage'].map((s,i)=>`<div><h3>${s}</h3><p class="sub">${item[i+1]}</p></div>`).join('')}</div>
 <div class="card stack"><h2>${t('Weather & field notes','मौसम और खेती')}</h2>
 <div class="summary stack tight" id="wxInfo">Loading forecast…</div>${btn('refreshWeather','Refresh forecast','soft','reset')}
 <p>Current air temperature alone cannot predict crop quality, storage life or payment.</p><h3>Organic growing</h3>
 <p>Rotate crop families, feed soil with mature compost and use mulch to conserve water. Inspect plants often. Ask a local agronomist about permitted organic treatments before applying any.</p>
 <small>Advice and temperatures are illustrative. This app does not certify organic produce.</small></div></div>`
}
