import {publicPage} from '../../../lib/public-page'
import {mapQuery,socialSearch} from '../../../lib/public-search'
import {rate} from '../../../lib/scoring'
import {detect,day,filterLeads,plain,publicUrl,sources,type Source,type Lead} from '../../../lib/discovery'
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
async function read(r:Response|Awaited<ReturnType<typeof publicPage>>,max:number,partial=false) {
 if(!r.ok||!r.body)throw Error('HTTP '+r.status)
 const reader=r.body.getReader(), decoder=new TextDecoder()
 let total=0,out=''
 try{while(total<max){
   const chunk=await reader.read()
   if(chunk.done)return out+decoder.decode()
   total+=chunk.value.length
   out+=decoder.decode(chunk.value,{stream:true})
 }}finally{await reader.cancel().catch(()=>{})}
 if(!partial)throw Error('Too much data')
 return out
}
async function infer(product:string){
 let at=product
 const timeout=AbortSignal.timeout(5400)
 try{
  for(let hop=0;hop<4;hop++){
    const r=await publicPage(at,timeout)
    if(r.status>=300&&r.status<400){
      const location=r.headers.get('location')
      await r.body?.cancel()
      const next=location&&publicUrl(new URL(location,at).href)
      if(!next)break
      at=next;continue
    }
    if(!r.headers.get('content-type')?.includes('text/html')){await r.body?.cancel(); break}
    const html=await read(r,160000,true)
    const title=plain(html.match(/<title[^>]*>([^<]*)/i)?.[1]||'')
    const desc=plain((html.match(/<meta\b[^>]{0,2000}(?:name|property)=["'](?:og:)?description["'][^>]*>/i)?.[0]||'').match(/content=(?:"([^"]*)"|'([^']*)')/i)?.slice(1).join('')||'')
    const topic=detect(product,title,desc)
    if(topic)return {topic,reason:'From your page'}
    break
  }
 }catch{}
 return {topic:detect(product,'',''),reason:'From your URL'}
}
async function data(url:string,options:Record<string,string>){
 const r=await fetch(url+'?'+new URLSearchParams(options),{signal:AbortSignal.timeout(9300),headers:{Accept:'application/json'},redirect:'follow'})
 const raw=await read(r,4200000)
 try{return JSON.parse(raw)}catch {throw Error('Unexpected response')}
}
async function collect(platform:Source,topic:string,product:string,now:number):Promise<Lead[]>{
 const since=now-30*day,from=String(Math.floor(since/1000))
 const base={platform,topic,product}
 // Keep project and post links on the source's own domain.
 if(platform==='Freelancer'){
  const searchTerm=topic.replace(/ (management|software|system)$/i,'')
  const res=await data('https://www.freelancer.com/api/projects/0.1/projects/active/',{query:searchTerm,limit:'60',user_details:'true',user_country_details:'true',full_description:'true'})
  const users=res.result.users||{}
  return res.result.projects.filter((p:any)=>p.status==='active'&&!p.deleted&&!p.is_cancelled&&!p.is_closed&&!p.is_hire_me&&!p.selected_bids?.length&&p.id).map((p:any)=>{
    const u=users[p.owner_id]||{},end=p.time_submitted&&Number(p.bidperiod)>0?(Number(p.time_submitted)+Number(p.bidperiod)*86400)*1000:undefined
    const slug=/^[\w-]+\/[\w-]+$/.test(p.seo_url)?p.seo_url:'project-'+Number(p.id)
    return {...base,id:'fl-'+p.id,name:u.public_name||u.username||(p.owner_id?'Buyer #'+p.owner_id:'Project owner'),location:u.location?.country?.name||(p.budget?.minimum&&p.budget?.maximum&&p.currency?.code?p.currency.code+' '+p.budget.minimum+'–'+p.budget.maximum:'Project #'+p.id),related:!plain(p.title).toLowerCase().includes(searchTerm.toLowerCase()),need:plain(p.title),detail:plain(p.description||p.preview_description).slice(0,1800),link:'https://www.freelancer.com/projects/'+slug,action:'View project & bid',date:Number(p.time_submitted)*1000,expires:end}
  })
 }
 if(platform==='Bluesky'){
   const res=await data('https://public.api.bsky.app/xrpc/app.bsky.feed.searchPosts',{q:'"'+topic+'"',sort:'latest',since:new Date(since).toISOString(),limit:'100'})
   return res.posts.filter((p:any)=>!p.viewer?.replyDisabled&&!p.author.viewer?.blocking).map((p:any)=>{
    const id=p.uri.split('/').at(-1),detail=plain(p.record.text)
    return {...base,id:p.uri,name:p.author.displayName||p.author.handle,location:'@'+p.author.handle,need:detail.split(/(?<=[.!?])\s/)[0],detail,link:'https://bsky.app/profile/'+encodeURIComponent(p.author.did)+'/post/'+encodeURIComponent(id),action:'Reply on Bluesky',date:Date.parse(p.record.createdAt)}
   })
 }
 if(platform==='Hacker News'){
  const res=await data('https://hn.algolia.com/api/v1/search_by_date',{query:topic,tags:'(ask_hn,comment)',numericFilters:'created_at_i>'+from,hitsPerPage:'100'})
  return res.hits.filter((p:any)=>p.author&&p.author!=='[deleted]'&&!/who (?:wants to be hired|is hiring)|freelancer\? seeking|seeking work/i.test(p.story_title||'')).map((p:any)=>{
   const detail=plain(p.comment_text||p.story_text||p.title)
   return {...base,id:'hn-'+p.objectID,name:p.author,location:p.comment_text?'Comment':'Ask HN',need:plain(p.title||detail.split(/(?<=[.!?])\s/)[0]),detail:detail.slice(0,1800),link:'https://news.ycombinator.com/item?id='+Number(p.objectID),action:'Reply on Hacker News',date:Number(p.created_at_i)*1000}
  })
 }
 if(platform==='Lemmy'){
   const res=await data('https://lemmy.world/api/v3/search',{q:topic,type_:'Posts',sort:'New',limit:'40'})
   return res.posts.filter((p:any)=>!p.post.removed&&!p.post.deleted&&!p.post.locked&&!p.post.nsfw&&!p.creator.bot_account&&!p.creator.banned).map((p:any)=>({
    ...base,id:'lemmy-'+p.post.id,name:p.creator.name,location:'!'+p.community.name,need:plain(p.post.name),detail:plain(p.post.body||'').slice(0,1800),date:Date.parse(p.post.published),link:'https://lemmy.world/post/'+Number(p.post.id),action:'Reply on Lemmy'
   }))
 }
 const res=await data('https://api.stackexchange.com/2.3/search/advanced',{site:'softwarerecs',q:topic,fromdate:from,closed:'false',accepted:'false',sort:'creation',filter:'withbody',pagesize:'50'})
 return res.items.filter((p:any)=>!p.is_answered&&!p.closed_date&&p.owner?.display_name).map((p:any)=>({
  ...base,id:'se-'+p.question_id,name:plain(p.owner.display_name),location:'Software Recommendations',need:plain(p.title),detail:plain(p.body).slice(0,1800),link:'https://softwarerecs.stackexchange.com/questions/'+Number(p.question_id),action:'View question',date:Number(p.creation_date)*1000
 }))
}
export async function POST(req:Request){
 if(!req.headers.get('content-type')?.includes('application/json')||Number(req.headers.get('content-length'))>4096)return reply({error:'Invalid request.'},400)
 const body=await req.json().catch(()=>null) as {product?:unknown,topic?:unknown,area?:unknown,category?:unknown,directIndex?:boolean}|null
 const product=typeof body?.product==='string'&&publicUrl(body.product.trim())
 if(!product)return reply({error:'Enter a public website address, such as zoho.com/inventory.'},400)
 const override=typeof body.topic==='string'?body.topic.replace(/[^\p{L}\p{N} +#-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,60):''
 const {topic,reason}=override?{topic:override,reason:'Your keywords'}:await infer(product)
 if(!topic||!/[\p{L}\p{N}]/u.test(topic))return reply({clarify:true})
 const at=Date.now()
 const clean=(s:unknown)=>typeof s==='string'?s.replace(/[^\p{L}\p{N} +.,'-]/gu,' ').trim().slice(0,80):''
 const key=req.headers.get('X-Search-Credential')?.trim()||process.env.SERPER_API_KEY||''
 if(key&&!/^[a-zA-Z0-9_-]{12,150}$/.test(key))return reply({error:'Check your Serper key in Search settings.'},400)
 const area=clean(body.area),category=clean(body.category),query=mapQuery(topic,area,category)
 const directIndex=body.directIndex===true&&!key

 const results=await Promise.allSettled(sources.map(s=>s==='LinkedIn'||s==='Facebook'||s==='Reddit'?(directIndex?Promise.resolve([]):socialSearch(s,topic,product,at,key)):collect(s,topic,product,at)))

 const failed=sources.filter((_,i)=>results[i].status==='rejected')
 const leads=filterLeads(results.flatMap(r=>r.status==='fulfilled'?r.value:[]),at).map(l=>({...l,score:rate(l,at).score})).sort((a,b)=>b.score-a.score||b.date-a.date)
 const issues=results.flatMap((r,i)=>{
   if(r.status==='fulfilled')return []
   const msg=String(r.reason?.message||'')
   const kind=/^HTTP [0-9]{3}$|^Too much data$|^Search limit reached$|^Search provider unavailable$|^Unexpected response$/.test(msg)?msg:r.reason?.name==='TimeoutError'?'Timeout':msg.includes('undefined')?'Missing fields':'Connection failed'
   return [sources[i]+' ('+kind+')']
 })
 return reply({product,topic,reason,at,failed,issues,leads,directIndex,area,category,mapQuery:query,provider:key?'Serper':'Exa'})
}
