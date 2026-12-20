import type {Lead} from './discovery'
export type Network='LinkedIn'|'Facebook'|'Reddit'
const domains={LinkedIn:'linkedin.com',Reddit:'reddit.com',Facebook:'facebook.com'}

type Listing={url:string,title:string,date:string,body:string,author?:string}
const ms=86400000
export function parseDate(value:string,now:number){
 const text=String(value||'').trim()
 const match=text.match(/^(\d+)\s*(minute|hour|day|week)s? ago$/i)
 if(match)return now-Number(match[1])*({minute:60000,hour:3600000,day:ms,week:7*ms} as Record<string,number>)[match[2].toLowerCase()]
 if(!/\b20\d\d/.test(text))return NaN
 return Date.parse(text)
}
export function socialRows(platform:Network,rows:Listing[],topic:string,product:string,now:number):Lead[]{
 const output:Lead[]=[]
 for(const row of rows){
  let u:URL
  try{u=new URL(row.url)}catch{continue}
  const domain=domains[platform]
  if(u.protocol!=='https:'||u.port||u.username||u.password||!(u.hostname===domain||u.hostname.endsWith('.'+domain)))continue
  if(platform==='LinkedIn'&&!/^\/(?:posts\/|feed\/update\/)/i.test(u.pathname))continue
  if(platform==='Facebook'&&!/\/(posts|permalink)\//i.test(u.pathname)&&!(/^\/permalink\.php/.test(u.pathname)&&u.searchParams.has('story_fbid')))continue
  if(platform==='Reddit'&&!/\/comments\/[a-z0-9]+/i.test(u.pathname))continue
  for(const k of Array.from(u.searchParams.keys()))if(!['story_fbid','id'].includes(k))u.searchParams.delete(k)
  u.hash=''
  const date=parseDate(row.date,now)
  if(!Number.isFinite(date)||date>now||date<now-30*ms)continue
  const clean=(v:string)=>String(v||'').replace(/<[^>]*>|\s+/g,' ').trim()
  const need=clean(row.title).replace(/\s*[|\-]\s*(Facebook|Reddit|LinkedIn)$/i,'').slice(0,240)
  const detail=clean(row.body).replace(/^# .*? --- /,'').replace(/\*\*/g,'').slice(0,1200)
  if(!need&&!detail||/(\[removed\]|\[deleted\]|comments are locked|group is private|post is unavailable)/i.test(need+' '+detail))continue
  const community=u.pathname.match(/^\/r\/([^/]+)/)?.[1]
  output.push({id:platform+'-'+u.pathname+u.search,name:clean(row.author||'').slice(0,64)||'Public post',location:community?'r/'+community:'Indexed post',platform,action:'View on '+platform,link:u.href,topic,product,need:need||detail.slice(0,130),detail:detail||need,date})
 }
 return output
}
export function parseIndex(raw:string):Listing[]{
 const events=raw.split(/\r?\n/).filter(s=>s.startsWith('data:')).map(s=>s.slice(5).trim()).filter(s=>s&&s!=='[DONE]')
 const msg=JSON.parse(events.at(-1)||raw)
 if(msg.error||msg.result?.isError)throw Error('Search provider unavailable')
 const blocks=msg.result?.content
 if(!Array.isArray(blocks))throw Error('Unexpected response')
 let unknown=false
 const rows:Listing[]=[]
 for(const block of blocks){
  const text=String(block.text||'')
  if(/rate limit|too many requests|unauthorized|api key required/i.test(text.slice(0,130)))throw Error('Search limit reached')
  if(/no (?:search )?results|no (?:relevant )?matches/i.test(text.slice(0,80)))continue
  let parsed:any
  try{parsed=JSON.parse(text)}catch{}
  if(parsed?.requestId&&typeof parsed.searchTime==='number'&&!parsed.results&&!parsed.error)continue
  const records=Array.isArray(parsed)?parsed:parsed?.results??(parsed?.url?[parsed]:null)
  if(Array.isArray(records)){
   for(const item of records)rows.push({url:item.url,title:item.title,date:item.publishedDate,body:item.text||item.highlights?.join(' '),author:item.author})
   continue
  }
  const results=text.replace(/\*\*/g,'').split(/\r?\n(?=Title:\s*)/i)
  for(const result of results){
   const get=(pattern:RegExp)=>result.match(pattern)?.[1]?.trim()||''
   const url=get(/^URL:[ \t]*(https:\/\/[^\s]+)/im)
   if(!url)continue
   rows.push({url,title:get(/^Title:[ \t]*(.*)$/im),date:get(/^Published(?: Date|Date)?:[ \t]*(.*)$/im),author:get(/^Author:[ \t]*(.*)$/im),body:get(/^(?:Text|Highlights|Content):\s*([\s\S]*)/im)})
  }
  if(!rows.length&&text.trim())unknown=true
 }
 if(unknown&&!rows.length)throw Error('Unexpected response')
 return rows
}
async function post(url:string,body:unknown,headers:Record<string,string>){
 const response=await fetch(url,{method:'POST',redirect:'manual',referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(11400),headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)})
 if(!response.ok)throw Error('HTTP '+response.status)
 const text=await response.text()
 if(text.length>2200000)throw Error('Too much data')
 return text
}
async function serper(path:'search',key:string,body:any){
 const data=JSON.parse(await post('https://google.serper.dev/'+path,body,{'X-API-KEY':key}))
 if(data.error||data.statusCode>=400)throw Error('Search provider unavailable')
 return data
}
export async function socialSearch(platform:Network,topic:string,product:string,now:number,key:string){
 const host=domains[platform]
 if(key){
  const result=await serper('search',key,{q:'site:'+host+(platform==='LinkedIn'?'/posts':'')+' "'+topic+'" ("looking for" OR "need" OR "recommend")',tbs:'qdr:m',num:20,hl:'en'})
  if(!Array.isArray(result.organic))throw Error('Unexpected response')
  return socialRows(platform,result.organic.map((x:any)=>({title:x.title,body:x.snippet,url:x.link,date:x.date})),topic,product,now)
 }
 const raw=await post('https://mcp.exa.ai/mcp?tools=web_search_advanced_exa',{jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'web_search_advanced_exa',arguments:{
  query:'Looking for '+topic+' software. Can anyone recommend a solution?',includeDomains:[host+(platform==='LinkedIn'?'/posts':'')],startPublishedDate:new Date(now-30*ms).toISOString(),numResults:12
 }}},{Accept:'application/json, text/event-stream'})
 return socialRows(platform,parseIndex(raw),topic,product,now)
}
export function mapQuery(topic:string,area:string,category:string){
 const options:[RegExp,string][]=[[/inventory|stock|warehouse|erp|point of sale/i,'wholesale distributors'],[/booking|appointment|salon/i,'beauty salons'],[/human resources|payroll|accounting|time track/i,'small businesses'],[/real estate|property/i,'real estate agencies'],[/restaurant|food/i,'restaurants'],[/school|learning/i,'training centers'],[/crm|marketing|design|web|chatbot|seo/i,'local businesses']]
 const what=category||options.find(([re])=>re.test(topic))?.[1]||topic
 return what+(area?' in '+area:'')
}
export async function businessSearch(query:string){
 const raw=await post('https://mcp.exa.ai/mcp?tools=web_search_advanced_exa',{
  jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'web_search_advanced_exa',arguments:{
   query:query+' official company websites contact us email phone number sales office address',
   excludeDomains:['facebook.com','reddit.com','linkedin.com','instagram.com','youtube.com','yelp.com','wikipedia.org','tiktok.com','bizdirectasia.com','dnb.com','yellow-pages.ph','zoominfo.com','scribd.com','businesslist.ph'],
   numResults:18
  }}
 },{Accept:'application/json, text/event-stream'})
 return parseIndex(raw)
}
