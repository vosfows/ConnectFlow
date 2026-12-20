'use client'
import {useState,useEffect,useRef,type ReactNode} from 'react'
import {Search,Bookmark,History,ChartNoAxesColumn,CircleHelp,Link2,Layers,CalendarDays,ChevronDown,Download,Mail,X,Check,Copy,RefreshCw,SlidersHorizontal,LoaderCircle,Trash2,Compass,Globe,MapPin,Info,Package,Inbox,PenLine} from 'lucide-react'
import {type Lead,type Report,day,publicUrl,sources,excerpt,filterLeads,originalRequest} from '../lib/discovery'
import {samples} from '../lib/examples'
import {Avatar,Platform} from './marks'
import {socialSearch} from '../lib/public-search'
import {rate} from '../lib/scoring'
import Businesses from './businesses'
import {findContacts} from '../lib/business-search'
type Options={area:string,category:string,key:string,googleKey:string}
const tabs=['Discover','Saved','History'] as const
type Tab=typeof tabs[number]
type Run=Pick<Report,'product'|'topic'|'at'>&{count:number,area?:string,category?:string}
const dateLabel=(t:number)=>new Date(t).toLocaleString('en-US',{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
function age(t:number,now:number){
 const hours=(now-t)/3600000
 return hours<1?Math.max(1,Math.floor(hours*60))+'m ago':hours<24?Math.floor(hours)+'h ago':Math.floor(hours/24)+'d ago'
}
function exportMatches(leads:Lead[]){
 const csv=[['Type','AI match score','Client','Location, budget or handle','Request','Match','Excerpt','Platform','Posted (UTC)','Contact method','Source','Product','Keywords'],...leads.map(l=>[l.example?'Fictional example':'Public request',String(rate(l,Date.now()).score),l.name,l.location,l.need,l.related?'Related project':'Topic match',excerpt(l).slice(0,280),l.platform,new Date(l.date).toISOString(),l.action,l.link,l.product,l.topic])].map(row=>row.map(text=>'"'+(/^[\s]*[=+@-]/.test(text)?"'":"")+text.replaceAll('"','""')+'"').join(',')).join('\r\n')
 const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8;'}))
 const a=document.createElement('a');a.href=url;a.download=(leads.some(l=>l.example)?'sample-':'')+'client-matches.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function Modal({children,close}:{children:ReactNode,close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[])
 return <dialog ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}} aria-labelledby="dialog-label"><div className="dialogbody"><button className="icon close" onClick={close} aria-label="Close"><X/></button>{children}</div></dialog>
}
function Filter({value,icon,options,set,label}:{value:string,icon:ReactNode,options:string[],set:(t:string)=>void,label:string}){
 return <label className="filter">{icon}<select aria-label={label} value={value} onChange={e=>set(e.target.value)}>{options.map(x=><option key={x}>{x}</option>)}</select><ChevronDown size={15}/></label>
}
function Score({l,now}:{l:Lead,now:number}){
 const {score,breakdown,stale}=rate(l,now)
 return <section className="scorecard">
 <div className="wrap"><h3>AI match score</h3><b>{score} / 100</b></div>
 {stale?<p>Outside the active window.</p>:breakdown.map(x=><div className="metric" key={x.title}><span>{x.title}<small>{x.why}</small></span><meter min="0" max={x.max} value={x.value}/><span>{x.value} / {x.max}</span></div>)}
 <small>The model estimates buying intent from the text. The total helps rank requests and doesn’t predict a sale.</small>
 </section>
}
function Connections({close,options,apply}:{close:()=>void,options:Options,apply:(s:Options)=>void}){
 const [entry,setEntry]=useState(options)
 return <Modal close={close}><h2 id="dialog-label">Search settings</h2>
 <form onSubmit={e=>{e.preventDefault();apply({...entry,googleKey:entry.googleKey.trim(),key:entry.key.trim(),area:entry.area.trim(),category:entry.category.trim()});close()}}>
 <h3>Google Maps</h3><p>Get business contacts without a key. We use the same business type and area for Google Maps and a separate search of public business websites.</p>
 <label className="label">City or region<input value={entry.area} onChange={e=>setEntry({...entry,area:e.target.value})} maxLength={80} placeholder="e.g. Metro Manila"/></label>
 <label className="label">Business type<input value={entry.category} onChange={e=>setEntry({...entry,category:e.target.value})} maxLength={80} placeholder="e.g. retail stores"/></label>
 <details className="connectDetail" open={!!options.googleKey}><summary>Google Places API (optional)</summary>
 <p>Use Google Maps listings for phone numbers and websites. Email still comes from public business pages. This option sends one Text Search request to Google per lookup and may incur charges on your Google billing account.</p>
 <label className="label">Google Places API key<input type="password" autoComplete="off" spellCheck={false} value={entry.googleKey} maxLength={180} onChange={e=>setEntry({...entry,googleKey:e.target.value})} placeholder="Leave blank for keyless search"/></label>
 <p className="fine">The key goes directly to Google from this tab and clears on reload. Restrict it to this website and Places API (New). <a className="text" href="https://developers.google.com/maps/documentation/places/web-service/get-api-key" target="_blank" rel="noopener noreferrer">Google setup guide</a></p>
 {entry.googleKey&&<button type="button" className="secondary" onClick={()=>setEntry({...entry,googleKey:''})}>Remove Google key</button>}</details>
 <details className="connectDetail" open={!!options.key}><summary>Social search provider (optional)</summary>
 <p>Exa searches public posts by default. To use Serper for LinkedIn, Facebook and Reddit only, connect a key below. Serper is never used for business contacts.</p>
 <label className="label">Serper API key<input type="password" autoComplete="off" spellCheck={false} value={entry.key} onChange={e=>setEntry({...entry,key:e.target.value})} maxLength={150} placeholder="Optional social search key"/></label>
 <p className="fine">Three searches use Serper credits. The key is sent through the app to Serper and clears on reload.</p>
 {entry.key&&<button type="button" className="secondary" onClick={()=>setEntry({...entry,key:''})}>Remove social key</button>}</details>
 <div className="wrap"><button className="primary">Apply settings</button></div>
 <small>Run Find clients again after changing the area or business type.</small></form></Modal>
}
function Coverage({r,settings}:{r:Report,settings:()=>void}){
 return <details className="coverage"><summary>{sources.length-r.failed.length} of {sources.length} request sources checked · {r.provider} public search · {r.businesses?.mode==='google'?'Google Places':'Business websites'}</summary>
 <p>LinkedIn, Reddit and Facebook results come from publicly indexed posts. Only dated requests that match the keywords and activity filters are shown. Source dates can be estimates.</p>
 <div className="sourcegrid">{sources.map((s,i)=><div key={i}><Platform name={s}/><small>{r.failed.includes(s)?r.issues.find(a=>a.startsWith(s+' '))?.slice(s.length+2,-1)||'Unavailable':r.leads.filter(l=>l.platform===s).length===1?'1 match':r.leads.filter(l=>l.platform===s).length+' matches'}</small></div>)}</div>
 <button onClick={settings} className="text">Manage search connections</button></details>
}
function PostLink({lead,preview}:{lead:Lead,preview?:()=>void}){
 const source=originalRequest(lead)
 if(lead.example&&preview)return <button type="button" className="postLink" onClick={preview}>Preview sample</button>
 if(!source)return <span className="noSource">No source link</span>
 const title=source.label+' on '+lead.platform+' (opens in a new tab)'
 return <a className="postLink" href={source.href} target="_blank" rel="noopener noreferrer" title={title}
  aria-label={source.label+' on '+lead.platform+' — '+lead.need.slice(0,92)+' (opens in a new tab)'}>
  <Link2 size={15} aria-hidden="true"/>{source.label}
 </a>
}
function Contact({l,close,save,saved}:{l:Lead,close:()=>void,save:()=>void,saved:boolean}){
 const [copy,setCopy]=useState('Copy draft')
 const [draft,setDraft]=useState('Hi! I saw your '+(l.platform==='Freelancer'?'project':'post')+' about '+l.topic+'. I work on a product that may fit what you described. Here’s a link so you can take a look: '+l.product+'\n\nWould a short walkthrough of how it could work for you be useful?')
 const expired=l.expires&&l.expires<=Date.now()||l.date<Date.now()-30*day
 return <Modal close={close}><div className="client"><Avatar {...l}/><div><h2 id="dialog-label">{l.name}</h2><small>{l.location}</small></div></div>
 <div className="subline"><Platform name={l.platform}/>{!l.example&&<PostLink lead={l}/>}<small>{l.example?'Fictional example':dateLabel(l.date)}</small></div>
 <Score l={l} now={Date.now()}/><h3>{l.need}</h3>{l.related&&<p className="notice">Related project · The keywords appear in the description. Check whether your product covers enough of the project.</p>}{l.detail!==l.need&&<p className="excerpt">{l.detail}</p>}
 {l.example?<p className="notice">This sample has no real contact. Run a live search to get links to original requests.</p>:<><p>{l.name==='Project owner'?'The buyer’s name is hidden. ':''}Use the original {l.platform} {l.platform==='Freelancer'?'listing to review the requirements and submit your bid.':'thread to reply. Check that the request is still open and follow the community rules.'} {l.platform==='Stack Exchange'&&'Only post a useful answer and disclose your affiliation.'}</p>
 {expired&&<p className="notice">This saved request is past its original activity window.</p>}
 {originalRequest(l)&&<a className="primary" target="_blank" rel="noopener noreferrer" href={l.link}><Link2 size={18}/>{l.action}</a>}</>}
 <label className="label" htmlFor="draft">Proposal draft</label><textarea id="draft" rows={6} value={draft} onChange={e=>{setCopy('Copy draft');setDraft(e.target.value)}}/>
 <div className="wrap"><button className="secondary" onClick={async()=>{try{await navigator.clipboard.writeText(draft);setCopy('Copied')}catch{(document.querySelector('#draft') as HTMLTextAreaElement)?.select();setCopy('Press Ctrl/Cmd + C')}}}>{copy==='Copied'?<Check size={16}/>:<Copy size={16}/>}{copy}</button>
 <button className="secondary" onClick={save}><Bookmark size={16} fill={saved?'currentColor':'none'}/>{saved?'Remove from saved':'Save client'}</button></div></Modal>
}
export default function App(){
 const [tab,setTab]=useState<Tab>('Discover'),[url,setUrl]=useState(''),[term,setTerm]=useState(''),[edit,setEdit]=useState(false),[busy,setBusy]=useState(false)
 const [settings,setSettings]=useState(false),[options,setOptions]=useState<Options>({area:'Philippines',category:'',key:'',googleKey:''})
 const [sort,setSort]=useState('Top score')
 const [includeRelated,setRelated]=useState(true)
 const [report,setReport]=useState<Report|null>(null),[now,setNow]=useState(0),[error,setError]=useState(''),[help,setHelp]=useState(false),[contact,setContact]=useState<Lead|null>(null)
 const [saved,setSaved]=useState<Lead[]>([]),[past,setPast]=useState<Run[]>([]),[platform,setPlatform]=useState('All platforms'),[date,setDate]=useState('Last 30 days'),[limit,setLimit]=useState(8),[warning,setWarning]=useState('')
 const input=useRef<HTMLInputElement>(null),kw=useRef<HTMLInputElement>(null)
 useEffect(()=>{
   setNow(Date.now())
   try{setSaved(JSON.parse(localStorage.getItem('yfm.saved')||'[]'));setPast(JSON.parse(localStorage.getItem('yfm.history')||'[]'))}catch{setWarning('Browser storage unavailable. Changes may be lost on reload.')}
   const timer=setInterval(()=>setNow(Date.now()),60000)
   return ()=>clearInterval(timer)
 },[])
 function store(key:string,value:unknown){try{localStorage.setItem('yfm.'+key,JSON.stringify(value))}catch{setWarning('Could not save changes to this browser.')}}
 function change(t:Tab){
  setTab(t);setSort("Top score");setRelated(true);setPlatform('All platforms');setDate(t==='Saved'?'All dates':'Last 30 days');setLimit(8);setError('')
 }
 function toggle(l:Lead){
  const next=saved.some(x=>x.id===l.id)?saved.filter(x=>x.id!==l.id):[l,...saved]
  setSaved(next);store('saved',next)
  if(tab==='Saved'&&platform!=='All platforms'&&!next.some(x=>x.platform===platform))setPlatform('All platforms')
 }
 function loadBusinesses(r:Report,key:string){
  const pending={...r,businesses:undefined}
  setReport(pending)
  findContacts(pending.mapQuery,pending.area,key).then(businesses=>setReport(old=>old===pending?{...old,businesses}:old)).catch(()=>setReport(old=>old===pending?{...old,businesses:{mode:'web',businesses:[],notice:'Business lookup failed. Refresh contacts to try again.'}}:old))
 }
 async function search(raw=url,override=term,config=options){
  if(busy)return
  const product=publicUrl(raw.trim())
  if(!product){setError('Enter a public product URL, such as zoho.com/inventory.');input.current?.focus();return}
  change('Discover');setReport(null);setBusy(true);setUrl(product);setTerm(override);setEdit(!!override)
  try{
   const r=await fetch('/api/find',{method:'POST',headers:{'Content-Type':'application/json',...(config.key?{'X-Search-Credential':config.key}:{})},body:JSON.stringify({product,topic:override,area:config.area,category:config.category,directIndex:true}),signal:AbortSignal.timeout(26000)})
   const result=await r.json() as Report&{clarify?:boolean}
   if(result.clarify){setEdit(true);setError('We couldn’t identify the product. Add a short phrase like “inventory management” and search again.');setTimeout(()=>kw.current?.focus(),50);return}
   if(!r.ok){setError((result as {error?:string}).error||'Search could not complete.');return}
   if(result.directIndex){
    const networks=['LinkedIn','Facebook','Reddit'] as const
    const indexed=await Promise.allSettled(networks.map(n=>socialSearch(n,result.topic,product,result.at,'')))
    indexed.forEach((r,i)=>{
     if(r.status==='fulfilled'){result.leads.push(...r.value);return}
     const msg=String(r.reason?.message||'')
     const why=/^HTTP [0-9]{3}$|^Search limit reached$|^Unexpected response$|^Search provider unavailable$/.test(msg)?msg:'Connection failed'
     result.failed.push(networks[i]);result.issues.push(networks[i]+' ('+why+')')
    })
    result.leads=filterLeads(result.leads,result.at)
   }
   loadBusinesses(result,config.googleKey);setNow(Date.now());setEdit(false)
   const next=[{product,area:config.area,category:config.category,topic:result.topic,at:result.at,count:result.leads.length},...past.filter(h=>h.product!==product||h.topic!==result.topic)].slice(0,25)
   setPast(next);store('history',next)
  }catch{setError('The search could not complete. Check your connection and try again.')}finally{setBusy(false)}
 }
 const discover=tab==='Discover',demo=discover&&!report&&!busy
 const leads=discover?report?.leads??samples(now):saved
 const days=date==='Last 24 hours'?1:date==='Last 7 days'?7:date==='All dates'?Infinity:30
 const scores=new Map(leads.map(l=>[l.id,rate(l,now).score]))
 const points=(l:Lead)=>scores.get(l.id)||0
 const filtered=leads.filter(l=>(!discover||includeRelated||!l.related)&&(platform==='All platforms'||l.platform===platform)&&l.date>=now-days*day&&(!discover||!l.expires||l.expires>now)).sort((a,b)=>(sort==="Top score"?points(b)-points(a):0)||b.date-a.date)
 const bookmarks=saved.map(x=>x.id)
 return <>
 <header><div className="container bar">
 <button className="logo" onClick={()=>{change('Discover');if(!busy){setUrl('');setTerm('');setEdit(false);setReport(null)}}}><img src="/favicon.svg" width="34" height="38" alt=""/>ConnectFlow</button>
 <nav>{tabs.map((t,i)=>{const Icon=[Compass,Bookmark,History][i];return <button key={t} aria-current={tab===t?'page':undefined} onClick={()=>change(t)}><Icon size={18}/>{t}{t==='Saved'&&saved.length>0&&<b>{saved.length}</b>}</button>})}</nav>
 <button className="help" onClick={()=>setHelp(true)} aria-label="How it works"><CircleHelp size={19}/><span>How it works</span></button>
 </div></header>
 <main className="container">
 {warning&&<p role="status">{warning}</p>}
 {discover&&<>
 <section className="hero">
 <h1>Find your next client<span>.</span></h1>
 <p>Paste your product URL to find people actively looking for what you offer.</p>
 <form onSubmit={e=>{e.preventDefault();search()}}>
 <div className="urlbox"><Link2 size={22}/><input ref={input} value={url} onChange={e=>{setUrl(e.target.value);setError('');if(!edit)setTerm('')}} disabled={busy} aria-label="Product URL" inputMode="url" placeholder="Paste your product URL here" maxLength={1500}/><button className="primary" disabled={busy}>{busy?<LoaderCircle className="spin"/>:<Search size={19}/>}{busy?'Searching…':'Find clients'}</button></div>
 <div className="extras"><button type="button" disabled={busy} onClick={()=>{setUrl('https://www.zoho.com/inventory/');setTerm('');setEdit(false);setError('');input.current?.focus()}}><Package size={16}/>Try inventory example</button><i/><button type="button" disabled={busy} onClick={()=>{if(edit)setTerm('');setEdit(!edit);setTimeout(()=>kw.current?.focus(),10)}}><SlidersHorizontal size={15}/>{edit?'Use automatic keywords':'Edit keywords'}</button><i/><button type="button" disabled={busy} onClick={()=>setSettings(true)}><MapPin size={16}/>{options.googleKey?'Google connected':'Search settings'}</button></div>
 {edit&&<input className="keywords" ref={kw} aria-label="Product keywords" maxLength={60} value={term} placeholder="Product keywords, e.g. inventory management" onChange={e=>setTerm(e.target.value)}/>}
 {error&&<div className="error" role="alert">{error}</div>}
 </form></section>
 </>}
 {tab==='History'?<><div className="sectionhead"><h1>Search history</h1>{past.length>0&&<button className="secondary" onClick={()=>{store('history',[]);setPast([])}}><Trash2 size={16}/>Clear history</button>}</div>
 <div className="box">{past.length?past.map(h=><div className="history" key={h.at}><div><strong>{h.topic}</strong><small>{h.product}</small></div><div>{h.count} matches<small>{dateLabel(h.at)}</small></div><button className="secondary" disabled={busy} onClick={()=>search(h.product,h.topic,{...options,area:h.area||options.area,category:h.category||options.category})}><RefreshCw size={16}/>Search again</button></div>):<div className="empty"><History/><h3>No searches yet</h3><p>Your last 25 searches will appear in this browser.</p><button className="secondary" onClick={()=>change('Discover')}>Discover clients</button></div>}</div></>:busy&&discover?<div className="empty" role="status"><LoaderCircle className="spin"/><h3>Finding recent requests…</h3><p>Checking public sources and filtering out older or closed requests.</p></div>:<>
 <div className="sectionhead"><div className="heading"><h2>{discover?'Client matches':'Saved clients'}</h2>{demo?<span className="tag">Sample data</span>:<span className="tag">{filtered.length}</span>}</div>
 <div className="controls">
 <Filter icon={<ChartNoAxesColumn size={16}/>} options={["Top score","Newest"]} value={sort} set={setSort} label="Sort matches"/>
 <Filter icon={<Layers size={16}/>} options={['All platforms',...new Set(leads.map(l=>l.platform))]} value={platform} set={setPlatform} label="Platform"/>
 <Filter icon={<CalendarDays size={16}/>} options={[...(!discover?['All dates']:[]),'Last 24 hours','Last 7 days','Last 30 days']} value={date} set={setDate} label="When posted"/>
 <button className="secondary export" disabled={!filtered.length} onClick={()=>exportMatches(filtered)} aria-label="Export CSV" title="Export CSV"><Download size={17}/><span>Export</span></button>
 </div></div>
 {discover&&report&&<div className="report"><div className="wrap"><button className="topic" title={report.reason} onClick={()=>{setUrl(report.product);setTerm(report.topic);setEdit(true);setTimeout(()=>kw.current?.focus(),10)}}><PenLine size={15}/>{report.topic}</button><button className="text" onClick={()=>search(report.product,report.topic)}><RefreshCw size={15}/>Refresh</button>{report.leads.some(l=>l.related)&&<label className="related"><input type="checkbox" checked={includeRelated} onChange={e=>setRelated(e.target.checked)}/>Include related projects</label>}</div>
 <Coverage r={report} settings={()=>setSettings(true)}/>{report.failed.length>0&&<small role="status">Unavailable this time — {report.failed.join(', ')}. {report.failed.some(n=>['LinkedIn','Facebook','Reddit'].includes(n))&&<button className="text" onClick={()=>setSettings(true)}>{report.provider==='Exa'?'Connect Serper':'Check connection'}</button>}</small>}<a className="mapJump" href="#businesses"><MapPin size={15}/>Business contacts · {report.mapQuery} {report.businesses?'('+report.businesses.businesses.length+')':'· Checking…'}</a></div>}
 {tab==='Saved'&&!!saved.length&&<p className="savednote">Saved in this browser. Check each original request before contacting the author.</p>}
 <div className="box">
 {filtered.length?<><div className="row headings"><span>{demo?"Client":"Client or project"}</span><span>What they need</span><span>Platform</span><span>AI score</span><span>Posted</span><span>Contact</span><span/></div>
 {filtered.slice(0,limit).map(l=><article className="row" key={l.id}>
 <button className="client" title={l.need} onClick={()=>setContact(l)}><Avatar {...l} name={l.name==="Project owner"?l.need:l.name}/><span><strong>{l.name==="Project owner"?l.need:l.name}</strong><small>{l.related?"Related · ":""}{l.example&&!discover?'Sample • ':''}{l.location}</small></span></button>
 <button className="need" onClick={()=>setContact(l)}><span>{excerpt(l)}</span></button>
 <div className="postSource"><Platform name={l.platform}/><PostLink lead={l} preview={()=>setContact(l)}/></div>
 <button className={'score '+(points(l)>=75?'high':points(l)<50?'low':'')} aria-label={'Explain AI match score '+points(l)+' out of 100'} title="View score breakdown" onClick={()=>setContact(l)}><ChartNoAxesColumn size={16}/>{points(l)}</button>
 <span className="age"  title={now?dateLabel(l.date):undefined}>{l.date>=now-7*day&&(!l.expires||l.expires>now)&&<i/>}{age(l.date,now)}</span>
 <button className="view" aria-label={"View contact for "+(l.name==="Project owner"?l.need:l.name)} onClick={()=>setContact(l)}><Mail size={16}/>View contact</button>
 <button className={'icon star '+(bookmarks.includes(l.id)?'active':'')} onClick={()=>toggle(l)} aria-label={(bookmarks.includes(l.id)?'Unsave ':'Save ')+(l.name==='Project owner'?l.need:l.name)} aria-pressed={bookmarks.includes(l.id)}><Bookmark size={20} fill={bookmarks.includes(l.id)?'currentColor':'none'}/></button>
 </article>)}
 {filtered.length>limit&&<button className="load" onClick={()=>setLimit(limit+8)}>Show more matches <ChevronDown size={16}/></button>}</>:<div className="empty"><Inbox/><h3>{!discover&&!saved.length?'No saved clients yet':discover&&report?.failed.length===sources.length?'Sources unavailable':!leads.length?'No recent matches':'No matches with these filters'}</h3>
 {!discover&&!saved.length?<><p>Bookmark a client to keep their request and contact link here.</p><button className="secondary" onClick={()=>change('Discover')}>Discover clients</button></>:leads.length?<button className="secondary" onClick={()=>change(tab)}>Reset filters</button>:<><p>Try broader keywords or check the source status above.</p><button className="secondary" onClick={()=>{setUrl(report?.product||'');setTerm(report?.topic||'');setEdit(true);setTimeout(()=>kw.current?.focus(),10)}}>Edit keywords</button></>}</div>}
 </div>
 {discover&&(report?<Businesses report={report} settings={()=>setSettings(true)} retry={()=>loadBusinesses(report,options.googleKey)}/>:<p className="foot"><Info size={15}/>These fictional matches illustrate an inventory search. Enter a URL to search live sources.</p>)}
 </>}
 </main>
 {settings&&<Connections close={()=>setSettings(false)} options={options} apply={setOptions}/>}
 {contact&&<Contact l={contact} saved={bookmarks.includes(contact.id)} save={()=>toggle(contact)} close={()=>setContact(null)}/>}
 {help&&<Modal close={()=>setHelp(false)}><h2 id="dialog-label">How it works</h2>
 <h3>Share a public product page</h3><p>Paste a link and select Find clients. We use the page title, description and URL to identify keywords. Query strings and fragments are removed. For private apps, use a public landing page and enter keywords yourself.</p>
 <h3>Review recent requests</h3><p>Your browser sends search terms to Exa when you use the default public search. We send keywords to Freelancer, Hacker News, Lemmy, Bluesky and Software Recommendations on Stack Exchange. Availability varies. We look for open projects or buying language from the last 30 days and remove obvious closed requests and duplicates. A green dot means posted within seven days.</p>
 <p>Recency can’t confirm that a buyer still needs help. Each search also checks indexed posts on LinkedIn, Reddit and Facebook through Exa or your connected Serper account. A Google Maps search runs separately. These providers receive search keywords or the business query and area. A Maps listing isn’t a confirmed request. The initial sample rows are fictional.</p>
 <h3>Find business contacts</h3><p>Use Search settings to change the default Philippines region. Contact lookup runs separately from scored leads. Exa finds public websites for the same search as the map. Listings and sites may differ. The app looks for published emails and phone numbers on those sites. An optional Google Places key retrieves actual Maps listings instead. A missing contact stays blank.</p>
 <h3>Understand the AI score</h3><p>Click a score for the breakdown. A local logistic regression model trained on 110 illustrative English requests and counterexamples estimates buying intent (40 points). An open project is an additional signal. Keyword relevance (35), recency (15) and urgency (10) complete the score. These rankings are estimates, especially for brief posts and other languages.</p>
 <h3>Reach out on the original platform</h3><p>In Discover or Saved, select View post under the platform name to open the original request in a new tab. Projects, comments and questions have their own links. Some platforms require sign-in. View contact lets you review the request and personalize a draft before replying. No private emails are inferred and nothing is sent for you.</p>
 <h3>Keep your shortlist</h3><p>Bookmarks and history stay in this browser. Export a CSV to keep a separate copy.</p></Modal>}
 </>
}
