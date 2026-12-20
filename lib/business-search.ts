import {businessSearch} from './public-search'
import {getMore,placesSearch,websiteCandidates,isBusiness,type Business,type ContactReport,type Found} from './contacts'

export async function findContacts(query:string,area:string,key:string):Promise<ContactReport>{
 let businesses:Business[]=[],notice='',mode:ContactReport['mode']='web'
 if(key){
  try{
   businesses=await placesSearch(query,key)
   mode='google'
  }catch{
   notice='Google Places was unavailable. Check the key, restrictions and billing. Showing public website results instead.'
  }
 }
 if(mode==='web'){
  try{
   businesses=websiteCandidates(await businessSearch(query),area)
  }catch{
   return {mode,businesses:[],notice:(notice?'Google Places and the public website search were unavailable.':'The public website search was unavailable.')+' Retry in a moment or change your search area.'}
  }
 }
 const results=await Promise.all(businesses.map(async b=>{
  const url=b.origin==='web'?b.source:b.website
  if(!url||!isBusiness(url))return b
  try{
   const res=await fetch('/api/business',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url,area}),signal:AbortSignal.timeout(10500)})
   if(!res.ok)throw Error()
   const found=await res.json() as Found
   const values=b.origin==='google'?getMore(b,found):getMore(found,b)
   return {...b,...values,indexed:b.origin==='web'&&!!((!found.email&&b.email)||(!found.phone&&b.phone))}
  }catch{return {...b,indexed:b.origin==='web'&&Boolean(b.phone||b.email)}}
 }))
 const count=(b:Business)=>Number(Boolean(b.email))+Number(Boolean(b.phone))+Number(Boolean(b.website))
 return {businesses:results.sort((a,b)=>count(b)-count(a)),mode,notice}
}
