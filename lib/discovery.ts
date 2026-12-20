export const sources = ['Freelancer','Bluesky','Hacker News','Lemmy','Stack Exchange','LinkedIn','Facebook','Reddit'] as const
export type Source = typeof sources[number]
export type Lead = {
 name:string, location:string, need:string, detail:string, platform:string, date:number,
 link:string, action:string, topic:string, product:string, id:string, example?:boolean, expires?:number, related?:boolean
}
export type Report = {directIndex?:boolean,area:string,category:string,mapQuery:string,businesses?:import('./contacts').ContactReport,provider:string,product:string, topic:string, leads:Lead[], failed:string[], issues:string[], reason:string, at:number}
export const day=86400000
export function publicUrl(input:string) {
  let u:URL
  try{ u=new URL(/^https?:\/\//i.test(input)?input:'https://'+input) }catch{return null}
  const host=u.hostname.toLowerCase()
  if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.port||input.length>1500||
     !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,63}$/.test(host)||
     /\.(localhost|internal|local|test|invalid|home|arpa|example|lan|onion|localdomain)$/.test(host)||
     /^(?!https?:)[a-z]+:/i.test(input))return null
  u.hash=''; u.search=''
  return u.href
}
const topics:[RegExp,string][]=[
 [/inventory|stock (control|track|management)|warehouse management/i,'inventory management'],
 [/point of sale|\bpos system/i,'point of sale'],
 [/appointment|booking|scheduling|calendly/i,'appointment booking'],
 [/customer relationship|\bcrm\b|salesforce|hubspot/i,'CRM'],
 [/invoic|billing software/i,'invoicing'],[/accounting|bookkeeping/i,'accounting software'],
 [/payroll/i,'payroll'],[/ecommerce|e-commerce|online store|shopify/i,'ecommerce'],
 [/project management|kanban|trello/i,'project management'],[/property management/i,'property management'],
 [/hris|human resources|hr management/i,'HR management'],[/learning management|\blms\b/i,'learning management'],
 [/school management/i,'school management'],[/restaurant management/i,'restaurant management'],
 [/expense track/i,'expense tracker'],[/email marketing/i,'email marketing'],
 [/social media management/i,'social media management'],[/time track/i,'time tracking'],
 [/website design|web design|web development/i,'web design'],[/chatbot/i,'chatbot'],
 [/help desk|customer support/i,'help desk'],[/\berp\b/i,'ERP'],[/\bseo\b/i,'SEO'],
 [/graphic design/i,'graphic design'],[/real estate/i,'real estate software']
]
export function detect(url:string,title:string,desc:string) {
 const u=new URL(url)
 const path=(u.pathname+' '+u.hostname).replace(/[./_-]/g,' ')
 for(const s of [u.pathname.replace(/[-_]/g,' '),title,path,desc]){
   const found=topics.find(([r])=>r.test(s))
   if(found)return found[1]
 }
 const words=title.split(/ [|–—:-] |\|/).sort((a,b)=>b.split(' ').length-a.split(' ').length)[0]
 const cleaned=words.replace(/[^\p{L}\p{N} +]/gu,' ').split(/\s+/).filter(t=>t.length>1&&!/^(your|the|for|free|and|our|of|to|in|with|best|top|an|simple|easy|online|new|from|home|error|welcome|just|moment|access|denied|login|sign|official|website|all|one|you|by|on|more|not|found|verification|security|enable|javascript|please|loading|cloudflare|verify|human|[0-9]+)$/i.test(t))
 return cleaned.length>=2 ? cleaned.slice(0,3).join(' ').slice(0,60):''
}
export function plain(t:string=''){
 return t.replace(/<[^>]*>/g,' ').replace(/&(?:#(x?[\da-f]+)|(amp|lt|gt|quot|apos|nbsp));/gi,(_,num,key)=>{
  const n=num?parseInt(num.replace(/^x/i,''),/^x/i.test(num)?16:10):0
  return num?(n>0&&n<0x110000?String.fromCodePoint(n):' '):({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '} as Record<string,string>)[key]||' '
 }).replace(/\s+/g,' ').trim()
}
export function matches(lead:Lead,now:number) {
 if(!Number.isFinite(lead.date)||lead.date<now-30*day||lead.date>now||lead.expires&&lead.expires<=now)return false
 const body=(lead.need+' '+lead.detail).toLowerCase()
 if(/\b(no longer (?:looking|need)|already (?:found|hired)|position filled|found (?:a |the )?(?:solution|developer)|bidding closed|solved|request closed|do not (?:contact|pitch)|no solicitations|no self.promotion)\b/i.test(body))return false
 const keys=lead.topic.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
 const terms=keys.filter(w=>!['software','system','app','tool','management','platform','of','the','a','for'].includes(w))
 const relevant=(s:string)=>(terms.length?terms:keys).every(w=>w.length>3?s.includes(w):s.split(/[^\p{L}\p{N}]+/u).includes(w))
 if(!relevant(body))return false
 if(lead.platform==='Freelancer'){
   const title=lead.need.toLowerCase()
   if(/meet \S+ \(https?:|collaboration opportunities|free trial|sign up today|try it now|our services include/i.test(body))return false
   if(/\b(data entry|virtual assistant|copy paste|product listing|data input|bookkeep\w*|inventory clerk|sales representative|data scraping|sourcing|fulfillment specialist|amazon fba|product discovery|sales manager|store manager|order processing|operations assistant|product research)\b/i.test(title))return false
   const software=/software|apps?\b|platform|tool\b|dashboard|system|develop|implement|integrat|automat|web|module|solution|track|portal|database|customiz|program|design|\bERP\b|\bPOS\b|\bCRM\b|spreadsheet|excel|odoo|saas/i
   if(!software.test(body))return false
   if(relevant(title)||relevant(body.slice(0,420))&&software.test(title))return true
   return software.test(title)&&body.split(/[.!?]/).some(part=>relevant(part)&&software.test(part)&&part.length<390)
 }
 if(/\b(we sell|book a demo|book your demo|our software|our solution|our platform|contact us today|if you need|our services|dm me for|introducing our|try it for free|do you need|why you need|we provide)\b/i.test(body))return false
 if(/\b(location:|remote:|resume:|résumé|seeking work|my portfolio|i built|we built|we offer|try our|i created|we created|my new|our new|we launched|i launched|sign up|check out|show hn|looking for (?:feedback|users|beta)|anyone looking for|are you looking|if you('re| are) looking|looking for (a )?(job|work|clients))|who wants to be hired/i.test(body))return false
 const intent=/\b(looking (?:for|to (?:buy|find|replace|hire))|(?:i|we) (?:really )?(?:need|want to buy|want to replace|am seeking|are seeking)|(?:any|need|seeking|for) recommendations?|can (?:anyone|someone|you) (?:suggest|recommend)|any (?:good |decent )?(?:tools|alternatives|suggestions|advice)|what (?:do you|are you|should (?:i|we)) (?:all )?(?:use|using)|is there (?:a|any)|in search of|seeking (?:a|an)|need (?:a|an|help)|does anyone (?:know|use)|wanted)\b/i
 return body.split(/[.!?]/).some(s=>s.length<380&&intent.test(s)&&relevant(s)) ||
    (lead.platform!=='Hacker News'||lead.location==='Ask HN')&&relevant(lead.need.toLowerCase())&&intent.test(lead.detail.slice(0,260))
}
export function filterLeads(items:Lead[],now:number){
 const seen=new Set<string>()
 return items.filter(x=>matches(x,now)).sort((a,b)=>Number(!!a.related)-Number(!!b.related)||b.date-a.date).filter(x=>{
  const k=x.platform+':'+(['Project owner','Public post'].includes(x.name)?x.id:x.name.toLowerCase())
  const signature=x.platform+':'+x.need.replace(/\s*--\s*\d+$/,'').toLowerCase().trim()+'|'+x.detail.slice(0,160).toLowerCase()
  if(seen.has(k)||seen.has(x.link)||x.detail.length>50&&seen.has(signature))return false
  seen.add(signature)
  seen.add(k);seen.add(x.link);return true
 }).slice(0,60)
}

export function excerpt(l:Lead){
 if(l.name!=='Project owner'||!l.detail)return l.need
 const keyword=l.topic.split(' ').find(t=>t.length>=3&&!/^(app|software|management|platform|system)$/i.test(t))||l.topic
 const i=l.detail.toLowerCase().indexOf(keyword.toLowerCase())
 const start=i>52?l.detail.lastIndexOf(' ',i-34)+1:0
 return (start?'…':'')+l.detail.slice(start)
}

const sourceDomains:Record<string,string>={
 LinkedIn:'linkedin.com',Facebook:'facebook.com',Reddit:'reddit.com',
 Freelancer:'freelancer.com',Bluesky:'bsky.app','Hacker News':'news.ycombinator.com',
 Lemmy:'lemmy.world','Stack Exchange':'softwarerecs.stackexchange.com'
}
export function originalRequest(lead:Pick<Lead,'link'|'platform'|'location'|'example'>){
 if(lead.example||!lead.link)return null
 let url:URL
 try{url=new URL(lead.link)}catch{return null}
 const domain=sourceDomains[lead.platform]
 if(!domain||url.protocol!=='https:'||url.username||url.password||url.port||
    !(url.hostname===domain||url.hostname.endsWith('.'+domain))||url.pathname==='/')return null
 const comment=lead.platform==='Hacker News'&&lead.location==='Comment'||
  lead.platform==='Reddit'&&/\/comments\/[^/]+\/[^/]+\/[a-z0-9]+\/?$/i.test(url.pathname)
 const label=lead.platform==='Freelancer'?'View project':lead.platform==='Stack Exchange'?'View question':comment?'View comment':'View post'
 return {href:url.href,label}
}

// Legacy bookmarks may contain demonstration rows from earlier versions.
export function isSearchMatch(row:Lead):boolean{
 return !!row && typeof row.id==='string' && !!row.id && !row.id.startsWith('sample-') &&
  typeof row.name==='string' && typeof row.need==='string' && typeof row.detail==='string' &&
  typeof row.topic==='string' && Number.isFinite(row.date) && row.date>0 &&
  typeof row.product==='string' && !!publicUrl(row.product) && !!originalRequest(row)
}
