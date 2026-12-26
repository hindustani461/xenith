// Keep downloads and inference off the UI thread. The worker has no account
// data. Its source is embedded so the standalone HTML uses the same code.
let mitraGenerator,mitraLocalTask
async function mitraDeviceThread(){
 let model
 self.onmessage=async ({data})=>{
  try{
   if(data.load){
    let adapter
    try{adapter=await navigator.gpu?.requestAdapter()}catch{/* Use the CPU. */}
    const gpu=!!adapter?.features.has('shader-f16')
    const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js')
    env.allowLocalModels=false
    env.backends.onnx.wasm.numThreads=1
    let last=-1
    const name=gpu?'onnx-community/Qwen3-0.6B-ONNX':'onnx-community/Qwen2.5-0.5B-Instruct'
    model=await pipeline('text-generation',name,{
     revision:gpu?'79346d370dfae34801d26993fda9ae2372900fd0':'22942cb7d7ba4cc81bb4673549ca4d4614469b5e',
     device:gpu?'webgpu':'wasm',dtype:gpu?'q4f16':'q8',
     progress_callback:e=>{
      if(e.status!=='progress'||!e.file?.endsWith('.onnx')||!e.total)return
      const percent=Math.floor(100*e.loaded/e.total)
      if(last!==percent)self.postMessage({percent:last=percent})
     }
    })
    self.postMessage({ready:true})
   }else{
    const prompt=model.tokenizer.apply_chat_template(data.messages,{
     tokenize:false,add_generation_prompt:true,enable_thinking:false
    })
    const result=await model(prompt,{max_new_tokens:110,do_sample:false,return_full_text:false})
    const answer=result[0].generated_text.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi,'').trim()
    self.postMessage({answer})
   }
  }catch{self.postMessage({failed:true})}
 }
}
function mitraDevice(progress){
 if(mitraGenerator)return Promise.resolve(mitraGenerator)
 if(mitraLocalTask)return mitraLocalTask
 mitraLocalTask=new Promise((resolve,reject)=>{
  const code='('+mitraDeviceThread.toString()+')()'
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
  let worker
  try{worker=new Worker(url,{type:'module'})}finally{URL.revokeObjectURL(url)}
  let pending
  function stop(){
   worker.terminate()
   mitraGenerator=null
   const error=Error('Device AI unavailable')
   pending?.reject(error)
   pending=null
   reject(error)
  }
  worker.onerror=stop
  worker.onmessage=({data})=>{
   if(data.percent!=null)return progress(data.percent)
   if(data.ready){
    mitraGenerator=(messages,signal)=>new Promise((done,fail)=>{
     if(pending||signal.aborted)return fail(Error('Device is busy'))
     pending={resolve:done,reject:fail}
     worker.postMessage({messages})
    })
    resolve(mitraGenerator)
   }else if(pending){
    if(data.answer)pending.resolve(data.answer)
    else pending.reject(Error('No reply'))
    pending=null
   }else stop()
  }
  worker.postMessage({load:true})
 }).finally(()=>mitraLocalTask=null)
 return mitraLocalTask
}
function deviceInstructions(audience,language){
 const sell='A farmer can check sample crop rates on My farm and choose New offer to sell produce to a buyer. The buyer checks weight and quality. Look in My offers for receipts. Storage lists warehouses.'
 const shop='A customer adds produce to Basket, uses Checkout and chooses a centre pickup time. Orders from 25 kg get 5% off. To check an order, tap My orders then View order. Cancellation is possible only while Ordered. Pickup only, no home delivery.'
 const facts=audience==='farmer'?sell:audience==='consumer'?shop:sell+' '+shop
 const target=language==='auto'?'the language of the question':language
 return 'You are a helpful assistant. Answer in '+target+'. Use this FasalMitra guide. '+facts+' Payments are simulated. Do not request personal information. Give a short answer.'
}
async function mitraGenerate(mode,audience,language,messages,signal){
 if(mode==='online'){
  const response=await fetch('/api/mitra',{
   method:'POST',headers:{'Content-Type':'application/json'},signal,credentials:'omit',
   body:JSON.stringify({audience,language,messages})
  })
  if(!response.ok)throw Error('Service unavailable')
  const data=await response.json()
  if(typeof data.answer!=='string'||!data.answer.trim())throw Error('No reply')
  return data.answer
 }
 return mitraGenerator([
  {role:'system',content:deviceInstructions(audience,language)},
  ...messages.slice(-3)
 ],signal)
}
