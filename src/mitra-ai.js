// Optional generation. No prompts are sent to a host in local or device mode.
let mitraGenerator,mitraLocalTask
async function mitraDevice(progress){
 if(mitraGenerator)return mitraGenerator
 if(!mitraLocalTask){
  mitraLocalTask=(async()=>{
   let adapter
   try{adapter=await navigator.gpu?.requestAdapter()}catch{/* Fall back to WebAssembly. */}
   const gpu=!!adapter?.features.has('shader-f16')
   const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js')
   env.allowLocalModels=false
   env.backends.onnx.wasm.numThreads=1
   return pipeline('text-generation','onnx-community/Qwen3-0.6B-ONNX',{
    revision:'79346d370dfae34801d26993fda9ae2372900fd0',
    device:gpu?'webgpu':'wasm',dtype:gpu?'q4f16':'q4',
    progress_callback:e=>{
     if(e.status==='progress'&&e.file.endsWith('.onnx')&&e.total)progress(Math.floor(100*e.loaded/e.total))
    }
   })
  })().finally(()=>mitraLocalTask=null)
 }
 mitraGenerator=await mitraLocalTask
 return mitraGenerator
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
 const model=mitraGenerator
 const prompt=model.tokenizer.apply_chat_template([
  {role:'system',content:helpInstructions(audience,language)},
  ...messages.slice(-3)
 ],{tokenize:false,add_generation_prompt:true,enable_thinking:false})
 const result=await model(prompt,{max_new_tokens:196,do_sample:false,return_full_text:false})
 const answer=result[0].generated_text.replace(/<think>[\s\S]*?(?:<\/think>|$)/gi,'').trim()
 if(!answer)throw Error('No reply')
 return answer
}
