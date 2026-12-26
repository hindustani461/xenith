// Optional Vercel Function. The standalone demo and browser model require no keys.
import {helpInstructions} from '../src/mitra-knowledge.mjs'
const limits=new Map()
function allowed(req){
 const now=Date.now()
 const ip=req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress||'local'
 for(const [key,entry] of limits)if(now>=entry.until)limits.delete(key)
 if(!limits.has(ip)){
  if(limits.size>=1000)return false
  limits.set(ip,{count:0,until:now+60000})
 }
 return ++limits.get(ip).count<=10
}

export default async function mitra(req,res){
 res.setHeader('Cache-Control','no-store')
 const ready=process.env.MITRA_ENABLED==='true'&&!!process.env.OPENAI_API_KEY
 if(req.method==='GET')return res.json({mitra:ready})
 if(req.method!=='POST')return res.status(405).end()
 if(!ready)return res.status(503).end()
 if(!/^application\/json\b/i.test(req.headers['content-type']||''))return res.status(415).end()
 const origin=req.headers.origin
 if(!origin||![ 'https://'+req.headers.host, 'http://localhost:'+req.socket?.localPort ].includes(origin))return res.status(403).end()
 if(!allowed(req))return res.status(429).end()
 const {audience,language,messages}=req.body||{}
 if(!['farmer','consumer','market','business'].includes(audience)||
    typeof language!=='string'||!(/^[\p{L}\p{M}\p{Zs}-]{1,45}$/u).test(language)||
    !Array.isArray(messages)||!messages.length||messages.length>5||
    messages.some((m,i)=>typeof m?.content!=='string'||!m.content.trim()||m.content.length>800||
      m.role!==((messages.length-i)%2?'user':'assistant')))return res.status(400).end()
 try{
  const response=await fetch('https://api.openai.com/v1/responses',{
   method:'POST',signal:AbortSignal.timeout(18000),
   headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({
    model:process.env.MITRA_MODEL||'gpt-4.1-mini',store:false,max_output_tokens:280,
    instructions:helpInstructions(audience,language),
    input:messages.map(({role,content})=>({role,content}))
   })
  })
  if(!response.ok)return res.status(502).end()
  const result=await response.json()
  const answer=result.output?.flatMap(o=>o.content||[]).filter(o=>o.type==='output_text').map(o=>o.text).join(' ').trim()
  if(!answer)return res.status(502).end()
  res.json({answer:answer.slice(0,1600)})
 }catch{res.status(503).end()}
}
