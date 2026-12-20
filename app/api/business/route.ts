import {publicPage} from '../../../lib/public-page'
import {businessHost,contactLink,empty,extract,getMore,isBusiness,safeWeb,sameSite} from '../../../lib/contacts'

const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
async function page(initial:string,signal:AbortSignal){
 let url=initial
 for(let i=0;i<3;i++){
  const response=await publicPage(url,signal)
  if(response.status>=300&&response.status<400){
   const to=response.headers.get('location')
   await response.body?.cancel()
   const next=to&&sameSite(to,url)
   if(!next||next===url)return
   url=next;continue
  }
  if(!response.ok||!response.body||!/(text\/html|application\/xhtml)/i.test(response.headers.get('content-type')||'')){
   await response.body?.cancel()
   return
  }
  let html=''
  const decoder=new TextDecoder(),reader=response.body.getReader()
  try{
   while(html.length<480000){
    const chunk=await reader.read()
    if(chunk.done)break
    html+=decoder.decode(chunk.value,{stream:true})
   }
  }finally{await reader.cancel().catch(()=>{})}
  return {url,html:html.slice(0,480000)}
 }
}
export async function POST(request:Request){
 if(!request.headers.get('content-type')?.includes('application/json')||Number(request.headers.get('content-length'))>3500)return reply({error:'Invalid request'},400)
 const input=await request.json().catch(()=>null) as {url?:unknown,area?:unknown}|null
 const url=safeWeb(input?.url)
 if(!url||!isBusiness(url)||businessHost(url)===businessHost(request.url))return reply({error:'Invalid website'},400)
 const area=typeof input?.area==='string'?input.area.slice(0,80):''
 const signal=AbortSignal.timeout(8000)
 const first=await page(url,signal).catch(()=>null)
 let result=first?extract(first.html,first.url,area):empty()
 let read=Boolean(first)
 if(!result.email||!result.phone){
  const home=new URL(first?.url||url).origin+'/'
  const more=first&&contactLink(first.html,first.url)||(home!==(first?.url||url)?home:'')
  if(more){
   const next=await page(more,signal).catch(()=>null)
   if(next){
    read=true
    result=getMore(result,extract(next.html,next.url,area))
   }
  }
 }
 return reply({...result,read})
}
