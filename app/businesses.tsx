'use client'
import {useState} from 'react'
import {MapPin,Mail,Globe,Phone,SlidersHorizontal,LoaderCircle,RefreshCw,Download,MapPinned} from 'lucide-react'
import type {Report} from '../lib/discovery'
import {businessHost,type Business} from '../lib/contacts'

const external={target:'_blank',rel:'noopener noreferrer'}
function download(rows:Business[]){
 const csv=[['Business','Website','Email','Phone','Email source','Phone source','Search result','Indexed fallback'],...rows.map(b=>[b.title,b.website,b.email,b.phone,b.emailSource,b.phoneSource,b.source,b.indexed?'Yes':'No'])]
 const data=csv.map(row=>row.map(x=>'"'+(/^[\\s]*[=+@-]/.test(x)?"'":"")+x.replaceAll('"','""')+'"').join(',')).join('\r\n')
 const url=URL.createObjectURL(new Blob(['\uFEFF',data],{type:'text/csv;charset=utf-8;'}))
 const a=document.createElement('a');a.href=url;a.download='business-contacts.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function Line({type,value,source}:{type:'Email'|'Phone'|'Website',value:string,source:string}){
 const Icon=type==='Email'?Mail:type==='Website'?Globe:Phone
 const target=type==='Email'?'mailto:'+value:type==='Phone'?'tel:'+value.replace(/[^+0-9]/g,''):value
 return <div className="contactLine"><Icon size={17}/><span>{type}</span>{value?<a href={target} {...(type==='Website'?external:{})}>{type==='Website'?businessHost(value):value}</a>:<span className="missing">Not found</span>}
 {value&&source&&<a className="proof" href={source} {...external} aria-label={'Check '+type.toLowerCase()+' source for '+value}>Source</a>}</div>
}
export default function Businesses({report:r,settings,retry}:{report:Report,settings:()=>void,retry:()=>void}){
 const [selected,setSelected]=useState<Business|null>(null)
 const info=r.businesses
 const google=info?.mode==='google'
 const active=selected&&info?.businesses.includes(selected)?selected:null
 const query=active?active.title+' '+(active.address||r.area):r.mapQuery
 const q=encodeURIComponent(query)
 return <section id="businesses" className="more maps">
 <div className="wrap"><h3><MapPinned size={21}/>Business contacts</h3>{info&&<span className="tag">{info.businesses.length}</span>}<button className="text" onClick={settings}><SlidersHorizontal size={16}/>Search settings</button></div>
 <p>Searching for <b>{r.mapQuery}</b>. These businesses haven’t necessarily requested your product.</p>
 <iframe title={'Google Maps search for '+query} referrerPolicy="no-referrer-when-downgrade" allowFullScreen src={'https://maps.google.com/maps?q='+q+'&output=embed'}/>
 <div className="wrap mapControls"><a className="text" href={active?.map||'https://www.google.com/maps/search/?api=1&query='+q} {...external}>Open in Google Maps</a>
 {active&&<button className="text" onClick={()=>setSelected(null)}>Show full area</button>}
 {info&&<button className="text" onClick={retry}><RefreshCw size={15}/>Refresh contacts</button>}</div>
 {!info?<div className="finding" role="status"><LoaderCircle className="spin"/>Checking business websites for public contact details…</div>:<>
 <div className="contactIntro"><div><h3>{google?'Google Maps listings':'Public website results'}</h3>
 <p>{google?'Google Maps provides listings, websites and available phone numbers. Email addresses come from the businesses’ websites.':'These websites match the search terms and may differ from the map pins. Check each source to confirm the business and location.'}</p></div>
 {!google&&info.businesses.length>0&&<button className="secondary" onClick={()=>download(info.businesses)}><Download size={16}/>Export contacts</button>}</div>
 {info.notice&&<p role="status" className="notice">{info.notice}</p>}
 {!info.notice&&!info.businesses.length&&<p role="status">No matching businesses found. Try a nearby city or a broader business type in Search settings.</p>}
 <div className="businessGrid">{info.businesses.map(b=><article className="businessCard" key={b.map+b.website}>
 <h4>{b.title}</h4>{b.address&&<small>{b.address}</small>}
 <Line type="Email" value={b.email} source={b.emailSource}/>
 <Line type="Phone" value={b.phone} source={b.phoneSource}/>
 <Line type="Website" value={b.website} source={b.source}/>
 {b.indexed&&<small>Includes indexed details. Confirm them on the source page.</small>}
 <div className="businessFoot">{google?<a href={b.map} {...external}>Google Maps</a>:<button className="text" onClick={()=>{setSelected(b);document.getElementById('businesses')?.scrollIntoView({behavior:'smooth'})}}><MapPin size={15}/>Find on map</button>}
 {b.source&&<a className="text" href={b.source} {...external}>{google?'View listing':'View source page'}</a>}</div>
 {b.attributions?.map((p,i)=><small key={i}>{p.providerUri?<a href={p.providerUri} {...external}>{p.provider}</a>:p.provider}</small>)}
 </article>)}</div>
 </>}
 </section>
}
