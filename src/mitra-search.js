// Lightweight retrieval for instant help on small phones. Learn IDF weights from
// example questions, then classify by cosine similarity over words and character
// n-grams. Low confidence queries get a choice of topics instead of a guessed answer.
const mitraExamples={
 sell:['vender','vender mi cosecha','hacer una oferta','sell','sell my crop','how do I sell tomatoes','list produce','submit an offer','create a new offer','send my harvest','fasal bechna hai','kaise bechu','फसल कैसे बेचें','बेचना है','नया प्रस्ताव','বিক্রি','विकायचे','विक्री','বিক্ৰী','વેચવી','ਵੇਚਣਾ','விற்க','అమ్మడం','ಮಾರಾಟ','വിൽക്കണം','بیچنا','ବିକ୍ରି'],
 rates:['precio','cuánto cuesta','precios','rates','price','current market prices','what is the rate today','how much per kg','how much for tomatoes','mandi bhav','aaj ka daam','आज का रेट','भाव','क्या दाम है','कितने रुपये किलो','कीमत','দাম','দর','भाव','किंमत','விலை','ధర','ભાવ','ਭਾਅ','ಬೆಲೆ','വില','قیمت','ଦର'],
 storage:['almacén','almacenamiento','storage','cold store','godown','warehouse','store my crop','store my harvest','cold storage','भंडारण','गोदाम','कोल्ड स्टोरेज','গুদাম','கிடங்கு','గిడ్డంగి','ಗೋದಾಮು'],
 payment:['pago','cuándo me pagan','recibo','पैसा कब मिलेगा','मुझे पैसा कब मिलेगा','किसान को पैसा कब मिलता है','पैसे कब मिलेंगे','payment kab milegi','paise kab milenge','paisa','payment','when will i get paid','receipt','money due','not paid','payout','pending payment','paise nahi mile','paisa kab ayega','पेमेंट','भुगतान','पैसे नहीं मिले','रसीद','টাকা','पैसे','பணம்','డబ్బులు','પૈસા','ਪੈਸੇ','ಹಣ','പണം','پیسے','ଟଙ୍କା','টকা'],
 shop:['comprar','hacer un pedido','cesta','verduras','buy','how do i buy','order vegetables','place an order','basket','cart','shop','how to add vegetables','checkout','add to cart','choose pickup time','sabji kharidna hai','खरीदना है','सब्जी खरीदें','टोकरी','खरेदी','কিনতে','வாங்க','కొనాలి','ખરીદી','ਖਰੀਦ','ಖರೀದಿ','വാങ്ങാൻ','خریدنا','କିଣିବି'],
 orders:['pedido','ver mi pedido','dónde está mi pedido','estado del pedido','seguimiento','order','track','where is my order','my order status','when can I collect my order','check my pickup','track pickup','order history','mera order','ऑर्डर की स्थिति','ऑर्डर ट्रैक','मेरा ऑर्डर','অর্ডার','ऑर्डर','ஆர்டர்','ఆర్డర్','ઓર્ડર','ਆਰਡਰ','ಆರ್ಡರ್','ഓർഡർ','آرڈر','ଅର୍ଡର','অৰ্ডাৰ'],
 cancel:['cancel','how to cancel my order','cancel my pickup','cancel order','order cancel','order hatao','रद्द','ऑर्डर कैंसिल','बंद करना है','বাতিল','रद्द','ரத்து','రద్దు','રદ','ਰੱਦ','ರದ್ದು','റദ്ദാക്കുക','منسوخ','ବାତିଲ'],
 discount:['descuento','bulk discount','save money','5 percent discount','25 kg','chhoot','छूट','डिस्काउंट','ছাড়','सूट','தள்ளுபடி','తగ్గింపు','છૂટ','ਛੋਟ','ರಿಯಾಯಿತಿ','കിഴിവ്','چھوٹ','ରିହାତି','ৰেহাই'],
 saved:['save a product','save a vegetable','heart','what does the heart do','favourite','favorite','saved items','पसंद','दिल का निशान','सेव कैसे करें'],
 quantity:['change quantity','adjust kg','edit basket','change the weight','remove item','clear basket','cart quantity','वजन बदलना','मात्रा बदलें','टोकरी खाली'],
 pickup:['delivery available','home delivery','delivery fee','pickup fees','how can I pay','cash on delivery','होम डिलीवरी','घर पर','डिलीवरी चार्ज','भुगतान कैसे करें'],
 network:['केन्द्र का पता कहाँ है','केंद्र का पता','centre location','opening hours','centres near me','find buyer','nearby centre','where are collection centers','centre address','buyers','network','kharidar','खरीदार','संग्रह केंद्र','नजदीकी केंद्र'],
 guide:['grow guide','farming tips','how to grow','planting','harvest tips','खेती','कैसे उगाएं'],
 weather:['weather','rain','temperature','forecast','mausam','मौसम','बारिश'],
 quality:['quality','grade','inspection','who weighs the crops','how is quality checked','weight','difference between grade a and b','ग्रेड','गुणवत्ता','वजन','जाँच'],
 bulk:['wholesale','business buyer','bulk quote','buy in bulk','थोक','व्यापार'],
 register:['register','sign up','create account','registration','नया खाता','पंजीकरण'],
 dispute:['refund','रिफंड','something went wrong','complaint','raise dispute','report issue','शिकायत','समस्या'],
 greet:['hola','hello','hi','hey','namaste','नमस्ते','हेलो','नमस्कार','வணக்கம்','سلام','నమస్కారం','નમસ્તે','നമസ്കാരം','নমস্কার','ನಮಸ್ಕಾರ']
}
const mitraMore={
 saved:['Saved vegetables','Tap the heart on a vegetable in Market. Choose Saved to see your favourites. Tap the heart again to remove it.','पसंदीदा सब्ज़ियाँ','बाज़ार में सब्ज़ी के दिल के निशान पर टैप करें। सूची देखने के लिए पसंद चुनें। हटाने के लिए दोबारा दिल पर टैप करें।'],
 quantity:['Change quantity','Use + or − on a vegetable to adjust by 1 kg. Tap the weight for an exact quantity. To remove an item, open Basket and choose Edit.','मात्रा बदलें','सब्ज़ी पर + या − से एक किलो बढ़ाएँ या घटाएँ। सही मात्रा भरने के लिए वज़न पर टैप करें। सामान हटाने के लिए टोकरी में बदलें चुनें।'],
 pickup:['Pickup and payment','Choose a free centre pickup time at Checkout. The demo simulates payment at pickup. Home delivery and real payments are unavailable.','पिकअप और भुगतान','ऑर्डर करते समय केंद्र से सामान लेने का समय चुनें। पिकअप मुफ़्त है। इस डेमो में घर पर डिलीवरी या असली भुगतान नहीं होता।'],
 network:['Find buyers','Open Network to compare centres and direct buyers. Pick a partner and select Contact with an offer.','खरीदार खोजें','संपर्क में केंद्र या खरीदार देखें। साझेदार चुनें और प्रस्ताव भेजें।'],
 guide:['Grow guide','Open Grow guide, then select a crop for planting, watering and harvest tips. Confirm advice with a local expert.','खेती की सलाह','खेती में फ़सल चुनकर बुआई, सिंचाई और कटाई की जानकारी देखें। स्थानीय विशेषज्ञ से पुष्टि करें।'],
 weather:['Local weather','Choose your district. Tap the weather next to it for the source and time. Cached or sample weather may be out of date.','स्थानीय मौसम','ज़िला चुनें और पास के मौसम बटन पर टैप करें। समय और स्रोत देखें। सहेजा गया मौसम पुराना हो सकता है।'],
 quality:['Quality check','The receiver checks weight and quality at handover. A means fresh and uniform. B allows small cosmetic marks. Farmers can check the receipt and report a difference.','गुणवत्ता जाँच','खरीदार वजन और गुणवत्ता जाँचता है। A ताज़ी और एक जैसी उपज है। B में हल्के बाहरी निशान हो सकते हैं। रसीद में गलती हो तो शिकायत करें।'],
 bulk:['Buy in bulk','Use a business buyer account and select Request bulk quote to agree on quantity, price and transport.','थोक में खरीदें','थोक खरीदार के खाते में थोक भाव माँगें से मात्रा, भाव और परिवहन तय करें।'],
 register:['Register','Use Register in the account menu and choose your role. Use fictional details for the demo.','पंजीकरण','खाता खोलकर पंजीकरण और अपनी भूमिका चुनें। डेमो में काल्पनिक जानकारी दें।'],
 dispute:['Report an issue','Open the relevant deal or order and use Report an issue. Describe the problem for the admin.','समस्या दर्ज करें','अपना सौदा या ऑर्डर खोलें। Report an issue चुनकर समस्या लिखें।']
}
const languageScripts=[
 ['ta',/\p{Script=Tamil}/u],['te',/\p{Script=Telugu}/u],['gu',/\p{Script=Gujarati}/u],
 ['pa',/\p{Script=Gurmukhi}/u],['kn',/\p{Script=Kannada}/u],['ml',/\p{Script=Malayalam}/u],
 ['or',/\p{Script=Oriya}/u],['mr',/कसे|कशी|आहे|माझ|पैसे कधी|आजचा|मिळ|पिकाचा|विकाय|विक्री|भाजी/],
 ['hi',/\p{Script=Devanagari}/u],['as',/[ৰৱ]|মোৰ|কেনেকৈ/],['bn',/\p{Script=Bengali}/u],
 ['ur',/\p{Script=Arabic}/u],['hi-Latn',/\b(kaise|mera|mere|meri|kya|kahan|hai|karu|bhav|bechu|paise|kharidu|fasal|sabzi|kitna|kab|mausam|tamatar|chahiye|namaste)\b/i],
 ['es',/[¿¡ñ]|\b(hola|vender|oferta|pedido|pedidos|comprar|cesta|cuánto|recibo|pago|almacén|almacenamiento|precios?|descuento|verduras|cosecha|cancelar|dónde|tomates?|cebollas?|patatas?)\b/iu],
 ['en',/[a-z]/i]
]
const mitraCropWords=[
 ['tomate','tomato','tomatoes','tamatar','टमाटर','टोमॅटो','টমেটো','தக்காளி','టమాటా','ટામેટા','ਟਮਾਟਰ','ಟೊಮೆಟೊ','തക്കാളി','ٹماٹر','ଟମାଟୋ','বিলাহী'],
 ['patata','papa','potato','potatoes','aloo','aalu','आलू','बटाटा','আলু','உருளைக்கிழங்கு','బంగాళదుంప','બટાકા','ਆਲੂ','ಆಲೂಗಡ್ಡೆ','ഉരുളക്കിഴങ്ങ്','آلو','ଆଳୁ'],
 ['cebolla','onions','onion','pyaaz','pyaz','प्याज','प्याज़','कांदा','পেঁয়াজ','வெங்காயம்','ఉల్లి','ડુંગળી','ਪਿਆਜ਼','ಈರುಳ್ಳಿ','ഉള്ളി','پیاز','ପିଆଜ'],
 ['coliflor','gobhi','gobi','गोभी'],['zanahoria','gajar'],['pimiento','shimla mirch'],['berenjena','baingan'],['pepino','kheera'],['espinaca','palak']
]
function mitraCropId(q){
 const match=products.findIndex((item,i)=>[...item.slice(0,2),...mitraCropWords[i]].some(word=>q.toLowerCase().normalize().includes(word.toLowerCase().normalize())))
 return match<0?'':String(match)
}
function mitraIndex(){
 const samples=[],freq=new Map()
 function tokens(text){
  const words=text.toLowerCase().normalize().match(/[\p{L}\p{M}\p{N}]+/gu)||[]
  const keys=new Map()
  for(const w of words){
   if(/^(a|the|how|can|my|do|is|i|what|where|to|are|me|please|you|mera|kaise|ka|hai|kya|का|के|की|में|को|कैसे|है|क्या|हूँ|मुझे|मैं)$/.test(w))continue
   keys.set(w,2)
   const padded=' '+w+' '
   for(let n=0;n<padded.length-2;n++)keys.set('#'+padded.slice(n,n+3),1)
  }
  return keys
 }
 for(const [topic,examples] of Object.entries(mitraExamples)){
  const titles=Object.values(mitraPacks).map(p=>p.topics[topic]?.title).filter(Boolean)
  for(const text of new Set([...examples,...titles])){
   const keys=tokens(text)
   for(const key of keys.keys())freq.set(key,(freq.get(key)||0)+1)
   samples.push({topic,keys})
  }
 }
 function vector(keys){
  let norm=0
  for(const [k,v] of keys){
   const w=v*Math.log(1+samples.length/(1+(freq.get(k)||0)))
   keys.set(k,w);norm+=w*w
  }
  return Math.sqrt(norm)||1
 }
 for(const s of samples)s.norm=vector(s.keys)
 return text=>{
  const input=tokens(text),norm=vector(input)
  let best='',score=0
  for(const s of samples){
   let dot=0
   for(const [k,v] of s.keys)dot+=v*(input.get(k)||0)
   const similarity=dot/(norm*s.norm)
   if(similarity>score){best=s.topic;score=similarity}
  }
  return score>=.27?best:''
 }
}
let classifyHelp
function mitraMatch(text,who,previous){
 classifyHelp??=mitraIndex()
 const cropId=mitraCropId(text)
 let topic=classifyHelp(text)
 // Give cancellations priority over generic order questions.
 if(/cancel|रद्द|कैंसिल|বাতিল|ரத்து|రద్దు|રદ|ਰੱਦ|ರದ್ದು|റദ്ദ|منسوخ|ବାତିଲ/iu.test(text))topic='cancel'
 else if(/descuento|discount|chhoot|छूट|छुट|सूट|ತಗ್ಗು|ছাড়|தள்ளுபடி|తగ్గింపు|છૂટ|ਛੋਟ|ರಿಯಾಯಿತಿ|കിഴിവ്|چھوٹ|ରିହାତି/iu.test(text))topic='discount'
 else if(cropId&&(!topic||previous==='rates'&&topic==='greet'||/price|rates?|cost|bhav|bhaav|daam|भाव|दाम|कीमत|रेट|দাম|விலை|ధర|ಬೆಲೆ/iu.test(text)))topic='rates'
 if(who==='consumer'&&topic==='payment')topic='orders'
 if(who==='consumer'&&topic==='network')topic='pickup'
 if(who==='farmer'&&topic==='pickup')topic='sell'
 if(who==='farmer'&&topic==='quantity')topic='quality'
 return {topic,cropId}
}
