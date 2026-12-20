export type Found={email:string,phone:string,emailSource:string,phoneSource:string}
export type Business=Found & {
 title:string,website:string,address:string,map:string,source:string,
 origin:'web'|'google',indexed?:boolean,attributions?:{provider:string,providerUri?:string}[]
}
export type ContactReport={businesses:Business[],mode:'web'|'google',notice:string}
export const empty=():Found=>({email:'',phone:'',emailSource:'',phoneSource:''})
export function safeWeb(value:unknown){
 if(typeof value!=='string'||value.length>1800)return ''
 try{
  const u=new URL(value)
  if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.port||
     !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,63}$/.test(u.hostname)||
     /\.(?:localhost|internal|local|test|invalid|home|arpa|example|lan|onion|localdomain)$/.test(u.hostname))return ''
  u.hash=''
  u.search=''
  return u.href
 }catch{return ''}
}
export function businessHost(url:string){return new URL(url).hostname.replace(/^www\./,'')}
export function sameSite(href:string,base:string){
 try{
  const url=safeWeb(new URL(href,base).href)
  return url&&businessHost(url)===businessHost(base)?url:''
 }catch{return ''}
}
export function isBusiness(url:string) {
 const web=safeWeb(url)
 if(!web)return false
 const host=businessHost(web)
 return !/(^|\.)(google\.[a-z.]+|facebook\.com|instagram\.com|tiktok\.com|reddit\.com|linkedin\.com|x\.com|threads\.net|twitter\.com|youtube\.com|wikipedia\.org|yelp\.[a-z.]+|bing\.com|tripadvisor\.[a-z.]+|yellow-pages\.ph|yellowpages\.[a-z.]+|businesslist\.ph|cybo\.com|findglocal\.com|phlpost\.gov\.ph|indeed\.com|jobstreet\.[a-z.]+|zoominfo\.com|dnb\.com|lusha\.com|rocketreach\.co|signalhire\.com|kompass\.com|tophub\.today|clutch\.co|themanifest\.com|justdial\.com|alibaba\.com|scribd\.com|crunchbase\.com|mapquest\.com|linktr\.ee|yahoo\.com|chatgpt\.site|workers\.dev|docs\.google\.com|gov|gov\.ph|gov\.uk|nip\.io|sslip\.io|localtest\.me)$/i.test(host)&&
  !/\.(pdf|xls|xlsx|docx?|ppt|pptx|zip|jpe?g|png)$/i.test(web)
}
function decode(text:string){
 return text.replace(/&(?:amp|#38);/gi,'&').replace(/&#(?:x40|64);|&commat;|%40/gi,'@').replace(/&#(?:x2e|46);|&period;/gi,'.').replace(/&#(?:43|x2b);/ig,'+').replace(/&nbsp;|&#160;|%20/g,' ').replace(/&quot;|&#34;/g,'"')
}
function publicEmail(value:string,source:string){
 const matches=value.match(/[a-z0-9][a-z0-9._%+-]{0,62}@[a-z0-9.-]{1,175}\.[a-z]{2,24}\b/gi)||[]
 const host=businessHost(source)
 const results=new Map<string,number>()
 for(const full of matches){
  const address=full.toLowerCase()
  const [name,domain]=address.split('@')
  if(/no.?reply|do.?not.?reply|abuse|privacy|careers?|resume|legal|press|security|recruitment|jobs|webmaster|^hr$|^test$|^sample$|^example$|^user$|^your(name|email)|^name$|^admin@localhost/.test(name)||
    /^(?:example|test|domain|yourdomain|company|yourcompany)\.|(?:sentry|wixpress|schema\.org|cloudflare|wordpress\.com|gravatar\.com)|\.(?:png|svg|jpe?g|webp|gif|css|js|invalid|example|test)$/i.test(domain)||
    address.includes('..')||name.length>38)continue
  const role=/^(?:info|hello|sales|office|enquir|inquir|contact|business|customercare|customerservice|admin|marketing|reception|support|bookings|orders|service|shop|team|connect|general|commercial|partnerships)/i.test(name)
  const owned=domain===host||host.endsWith('.'+domain)||domain.endsWith('.'+host)
  if(!owned&&!role&&!/^(?:gmail|outlook|hotmail|yahoo|icloud)\.(?:com|com\.ph)$/.test(domain))continue
  if(!owned&&!role&&!name.includes(host.split('.')[0].slice(0,5)))continue
  results.set(address,(owned?4:0)+(role?8:0)+(/^(?:sales|info|contact|hello|inquir)/i.test(name)?2:0))
 }
 return [...results.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]||''
}
function validPhone(value:string){
 const p=value.trim().replace(/[ .(-]+$/,'').replace(/\s+\(\d{1,4}\)\s*$/,'').replace(/\s+/g,' ')
 const digits=p.replace(/\D/g,'')
 if((p.match(/\(/g)||[]).length!==(p.match(/\)/g)||[]).length||digits.length<7||digits.length>15||!/^(\+?[\d(])[\d .()-]*$/.test(p)||
  /^(\d)\1+$/.test(digits)||/^(?:1234567|0000000|1234567890|0123456789)$/.test(digits)||
  /^\d{4}[-.]\d\d?[-.]\d\d?$/.test(p)||/^\d{4}\s*-\s*\d{4}$/.test(p))return ''
 return p
}
export function extract(text:string,url:string,area=''):Found{
 const src=safeWeb(url)
 if(!src||!text)return empty()
 const trimmed=decode(text.slice(0,480000)).replace(/<!--[\s\S]*?-->|<(?:style|noscript|svg)\b[^>]*>[\s\S]*?<\/(?:style|noscript|svg)\s*>/gi,' ')
 const schema=[...trimmed.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).join(' ')
 const html=trimmed.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ')
 const visible=html.replace(/<[^>]{1,3000}>/g,' ').replace(/\s+/g,' ')
 const email=publicEmail([...html.matchAll(/mailto:([^?\s"'<>]+)/gi)].map(m=>m[1]).join(' ')+' '+visible+' '+schema,src)
 const list=[
  ...[...html.matchAll(/tel:\s*([+0-9(). \t-]{7,30})/gi)].map(m=>m[1]),
  ...[...schema.matchAll(/"telephone"\s*:\s*"([+0-9(). -]{7,30})/gi)].map(m=>m[1]),
  ...[...visible.matchAll(/(?:tel(?:ephone)?|phone|mobile|call(?: us)?|whatsapp|viber|hotline|landline|contact (?:number|no\.?)|cell(?:phone)?)\b[^\d+(]{0,16}([+(]?\d[\d() .-]{6,24})/gi)].map(m=>m[1]),
  ...[...visible.matchAll(/(?:^|[^\d])(\+\d{1,3}[ .()-]*\d[\d .()-]{6,21}\d|09\d{2}[- ]?\d{3}[- ]?\d{4}|\(\d{2,4}\) ?\d{3,4}[- ]\d{3,4})\b/g)].map(m=>m[1])
 ]
 const candidates=list.map(validPhone).filter(Boolean)
 const philippines=/\b(philippines|metro manila|manila|cebu|davao|quezon city|pampanga|laguna|makati|pasig|taguig|ph)\b/i.test(area)||businessHost(src).endsWith('.ph')
 const isLocal=(s:string)=>/^(?:(?:\+?63|0)\d{9,10})$/.test(s.replace(/[^+\d]/g,''))
 const phone=(philippines&&candidates.find(isLocal))||candidates[0]||''
 return {email,phone,emailSource:email?src:'',phoneSource:phone?src:''}
}
export function contactLink(html:string,base:string){
 const links=[...html.matchAll(/<a\b[^>]{0,1200}?\bhref\s*=\s*["']([^"']+)["'][^>]*>([^<]{0,140})/gi)]
 for(const [,path,label] of links){
  const url=sameSite(path,base)
  if(url&&url!==base&&/(?:contact|reach-us|get-in-touch|inquir|connect-with-us)/i.test(new URL(url).pathname+' '+label)&&!/\.(pdf|vcard|zip)$/i.test(url))return url
 }
 return ''
}
export function getMore(first:Found,next:Found):Found{
 return {email:first.email||next.email,emailSource:first.email?first.emailSource:next.emailSource,phone:first.phone||next.phone,phoneSource:first.phone?first.phoneSource:next.phoneSource}
}
export function websiteCandidates(list:{title:string,url:string,body?:string}[],area:string):Business[]{
 const byHost=new Map<string,Business>()
 for(const item of list){
  const source=safeWeb(item.url)
  if(!source||!isBusiness(source))continue
  const host=businessHost(source)
  const title=String(item.title||'').replace(/&amp;/g,'&').replace(/^Contact (?!Us\b|Information\b|Page\b)(?=[A-Z])/,'').replace(/^\s*(?:contact(?: us)?|home|about(?: us)?|get in touch)\s*[·—|–:-]+\s*/i,'').replace(/\s+[|–—]\s+.*$/,'').replace(/\s+-\s+(?:contact(?: us)?|home|about(?: us)?|get in touch).*$/i,'').trim()
  if(/(?:\b(top|best|leading)\s+\d+|list of|directory of|business directory|permanently closed|temporarily closed|no longer operating|cease[d]? operations|out of business|[\d]+ (?:best|top))\b/i.test(title+' '+String(item.body||'').slice(0,240)))continue
  if(/\/(?:blog|directory|wiki|search|listings|articles|news|jobs|companies|category|tags?|top-\d+)(?:\/|$)/i.test(new URL(source).pathname))continue
  const existing=byHost.get(host)
  const name=title&&!/^(contact( us)?|home|contact information|contacts|about( us)?|get in touch|welcome|contact page)$/i.test(title)?title.slice(0,100):host
  const fields=extract(String(item.body||''),source,area)
  const business={...fields,title:name,address:'',source,origin:'web' as const,website:new URL(source).origin+'/',map:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(name+' '+area)}
  if(existing)byHost.set(host,{...existing,...getMore(existing,fields)})
  else byHost.set(host,business)
 }
 return [...byHost.values()].sort((a,b)=>Number(!!b.email)+Number(!!b.phone)-Number(!!a.email)-Number(!!a.phone)).slice(0,8)
}
export function googleBusinesses(data:any[]):Business[]{
 const seen=new Set<string>(),out:Business[]=[]
 for(const p of data){
  const title=String(p.displayName?.text||'').trim()
  if(!title||p.businessStatus!=='OPERATIONAL'||!p.id||seen.has(p.id))continue
  seen.add(p.id)
  const address=String(p.formattedAddress||'')
  const website=safeWeb(p.websiteUri)
  const phone=validPhone(String(p.internationalPhoneNumber||p.nationalPhoneNumber||''))
  const map='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(title+' '+address)+'&query_place_id='+encodeURIComponent(p.id)
  const attributions=Array.isArray(p.attributions)?p.attributions.filter((a:any)=>a.provider).map((a:any)=>({provider:String(a.provider),providerUri:safeWeb(a.providerUri)})):[]
  out.push({...empty(),title,address,map,source:map,website,origin:'google',phone,phoneSource:phone?map:'',attributions})
 }
 return out.slice(0,8)
}
export async function placesSearch(q:string,key:string){
 const response=await fetch('https://places.googleapis.com/v1/places:searchText',{
  method:'POST',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(12000),
  headers:{'Content-Type':'application/json','X-Goog-Api-Key':key,'X-Goog-FieldMask':'places.id,places.displayName,places.formattedAddress,places.businessStatus,places.internationalPhoneNumber,places.nationalPhoneNumber,places.websiteUri,places.attributions'},
  body:JSON.stringify({textQuery:q,pageSize:8})
 })
 if(!response.ok)throw Error('Google Places '+response.status)
 const payload=await response.json() as {places?:any[]}
 return googleBusinesses(payload.places||[])
}
