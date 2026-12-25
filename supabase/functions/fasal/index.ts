// Supabase Edge Function. The browser sends one action, never a state snapshot.
// The runtime provides the server credentials. Only Auth decides which user is calling.
import { freshState, transact, visible } from './domain.js'

const base = Deno.env.get('SUPABASE_URL')
const serverKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type, x-supabase-api-version',
  'Cache-Control': 'no-store'
}
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors })
const fail = (message: string, status: number) => reply({error: message}, status)

// Both RPCs are revoked from public, anon and authenticated users.
async function rpc(name: string, params: Record<string, unknown> = {}) {
  const response = await fetch(base + '/rest/v1/rpc/' + name, {
    method: 'POST', headers: {
      apikey: serverKey!, Authorization: 'Bearer ' + serverKey, 'Content-Type': 'application/json'
    }, body: JSON.stringify(params)
  })
  if (!response.ok) throw new Error('Database request failed')
  return await response.json()
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response(null,{status:204,headers:cors})
  if (request.method !== 'POST') return fail('Use POST.',405)
  if (!base || !serverKey) return fail('Server configuration is incomplete.',503)
  const bearer = request.headers.get('Authorization') || ''
  if (!/^Bearer [^ ]+$/.test(bearer)) return fail('Sign in first.',401)
  try {
    const check = await fetch(base + '/auth/v1/user',{headers:{apikey:serverKey,Authorization:bearer}})
    if (!check.ok) return fail('Session unavailable. Sign in again.',401)
    const user = await check.json()
    if (!user.id || user.role !== 'authenticated' || user.is_anonymous) return fail('A verified session is required.',401)
    const raw = await request.text()
    if (raw.length > 32000) return fail('Request too large.',413)
    let body
    try { body = JSON.parse(raw) } catch { return fail('Invalid request.',400) }
    const {action,input,revision,as} = body || {}
    if (typeof action !== 'string' || action === 'register' || (as && as !== user.id)) {
      return fail('Account changed. Reopen the app.',403)
    }
    let state = await rpc('fm_snapshot')
    const originalRevision = state.revision
    const profile = state.profiles.find((r:{id:string}) => r.id === user.id)
    if (profile && !profile.active) return reply({pending:true})
    let result = ''
    if (!profile || action !== 'view') {
      if (!profile && action !== 'view') return fail('Sign in to finish registration.',403)
      if (profile && (as !== user.id || revision !== originalRevision)) {
        return fail('Records changed. Reopen the latest record and try again.',409)
      }
      if (!profile && !originalRevision) state = freshState(false)
      try {
        const change = !profile
          ? transact(state,user.id,'register',user.user_metadata?.application || {})
          : transact(state,user.id,action,input || {})
        state = change.state
        result = change.result
      } catch (error) {
        return fail(error instanceof Error ? error.message : 'Please check your request.',400)
      }
      const saved = await rpc('fm_commit',{p_actor:user.id,p_revision:originalRevision,p_state:state})
      if (!saved) return fail('A second change arrived. Refresh before continuing.',409)
      if (!profile && !state.profiles.find((r:{id:string}) => r.id===user.id)?.active) return reply({pending:true})
    }
    return reply({state:visible(state,user.id),me:user.id,result})
  } catch {
    return fail('Cannot load shared data. Check the project migration and connection.',503)
  }
})
