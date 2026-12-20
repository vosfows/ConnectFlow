import model from './intent-model.json' with {type:'json'}
import type {Lead} from './discovery'
const coefficients=new Map(Object.entries(model.weights))
const DAY=86400000
export function intent(text:string) {
 const w=text.toLowerCase().match(/[a-z]+/g)||[]
 const terms=new Set([...w,...w.slice(1).map((t,i)=>w[i]+' '+t)])
 let z=model.intercept
 for(const term of terms)z+=coefficients.get(term)||0
 return 1/(1+Math.exp(-z))
}
export function rate(l:Lead,now:number) {
 const text=l.need===l.detail?l.need:l.need+'. '+l.detail
 const sentences=text.split(/[.!?\n]+/).map(s=>s.trim()).filter(Boolean).slice(0,10)
 const predictions=sentences.map(s=>intent(s.slice(0,250)))
 const signal=.65*Math.max(0,...predictions)+.35*(predictions[0]??0)
 const bid=l.platform==='Freelancer'
 const request=Math.round((bid?.7*signal+.3:signal)*40)
 const words=l.topic.toLowerCase().split(/\s+/).filter(t=>!['the','of','for','management','software','system','app'].includes(t))
 const contains=(s:string)=>words.length>0&&words.every(w=>s.toLowerCase().includes(w))
 const fit=l.related?16:contains(l.need)?35:contains(l.detail)?27:20
 const age=Math.max(0,now-l.date)
 const fresh=age<DAY?15:age<3*DAY?13:age<7*DAY?10:age<14*DAY?6:2
 const rush=/\b(?:urgent(?:ly)?|asap|by (?:tomorrow|friday|monday)|this week|immediately|as soon as possible|within \d+ (?:days?|hours?))\b/i.test(text)
 const timing=rush?10:l.expires&&l.expires-now<=2*DAY?7:l.expires?3:0
 const stale=age>30*DAY||Boolean(l.expires&&l.expires<=now)
 const breakdown=[
  {title:'Product relevance',value:fit,max:35,why:l.related?'Part of a broader project':fit===35?'Keywords in the request title':fit===27?'Keywords in the description':'Related wording'},
  {title:'Buying intent',value:request,max:40,why:bid?'Request language and open bid':'Language of the request'},
  {title:'Recency',value:fresh,max:15,why:age<DAY?'Posted in the last day':Math.floor(age/DAY)+' days since posting'},
  {title:'Urgency',value:timing,max:10,why:rush?'Time-sensitive wording':timing===7?'Bid period ends within two days':timing?'Bidding deadline listed':'No clear deadline'}
 ]
 return {score:stale?0:request+fit+fresh+timing,breakdown,stale}
}
