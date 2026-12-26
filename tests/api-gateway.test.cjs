const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript'),{NextRequest}=require('next/server')
const load=(file,mocks,env,globals={})=>{
 const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,exports={}
 new Function('exports','require','process',...Object.keys(globals),source)(exports,n=>mocks[n]||require(n),{env},...Object.values(globals))
 return exports
}
async function setup(){
 const {gatewayBuildEnv}=await import('../scripts/gateway-env.mjs')
 const base={DASHBOARD_API_URL:'https://dash.test',NODE_ENV:'production'},env={...base,...gatewayBuildEnv(base)},upstream=[],wire=[]
 const format={'@/lib/gateway-wire':load('lib/gateway-wire.ts',{},{})}
 const route=load('app/api/g/route.ts',format,env,{fetch:async(url,init)=>{upstream.push({url:String(url),init});return Response.json({team:'Night Raiders'})}})
 const client=load('lib/api-gateway.ts',format,env,{window:{location:{origin:'https://host.test'}}})
 const send=async(url,init)=>{const res=await route.POST(new NextRequest('https://host.test'+url,init)),bytes=Buffer.from(await res.arrayBuffer());wire.push(Buffer.from(init.body),bytes);return new Response(bytes,{status:res.status})}
 return {client,send,upstream,wire}
}
test('host calls are unreadable on the wire and reach only the organizer API',async()=>{
 const {client,send,upstream,wire}=await setup()
 const res=await client.gatewayFetch('/api/host/teams?x=1',{method:'POST',body:'{"upi":"me@bank"}',headers:{Authorization:'Bearer t'}},send)
 assert.deepEqual(await res.json(),{team:'Night Raiders'})
 assert.equal(upstream[0].url,'https://dash.test/api/organizer/teams?x=1')
 for(const bytes of wire)for(const word of ['me@bank','Bearer','teams','Raiders'])assert.ok(!bytes.includes(word),word)
 assert.equal((await client.gatewayFetch('/api/host/a%2f..%2fb',{},send)).status,400)
 assert.equal(upstream.length,1)
 assert.equal(client.isGatewayUrl('/api/other'),false)
})
