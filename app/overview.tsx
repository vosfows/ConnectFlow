import {useState,useEffect} from 'react'
import {Info,UsersRound,Target,ChartNoAxesColumn,Layers,CalendarDays,ChevronDown,Search} from 'lucide-react'
import {day,type Lead} from '../lib/discovery'
import {rate} from '../lib/scoring'

export function Hint({text}:{text:string}){
 return <button type="button" className="hint" aria-label={text} data-tip={text}><Info size={15}/></button>
}

export function Tooltips(){
 const [tip,show]=useState<{x:number,y:number,below:boolean,text:string}|null>(null)
 useEffect(()=>{
  let target:HTMLElement|null=null
  const hide=()=>{target=null;show(null)}
  const open=(e:Event)=>{
   const el=e.target instanceof Element?e.target.closest<HTMLElement>('[data-tip]'):null
   if(!el||!el.dataset.tip){hide();return}
   if(el===target)return
   target=el
   const b=el.getBoundingClientRect(),below=b.top<100
   const half=Math.min(132,innerWidth/2)
   show({x:Math.min(innerWidth-half,Math.max(half,b.left+b.width/2)),y:below?b.bottom+9:b.top-9,below,text:el.dataset.tip})
  }
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape')hide()}
  const events=['pointerover','focusin','pointerdown']
  events.forEach(k=>document.addEventListener(k,open))
  document.addEventListener('keydown',key)
  document.addEventListener('click',dismiss)
  function dismiss(e:Event){if(!(e.target instanceof Element && e.target.closest('.hint')))hide()}
  document.addEventListener('focusout',hide)
  window.addEventListener('scroll',hide,true)
  window.addEventListener('resize',hide)
  window.addEventListener('blur',hide)
  return ()=>{
   events.forEach(k=>document.removeEventListener(k,open))
   document.removeEventListener('keydown',key)
   document.removeEventListener('click',dismiss)
   document.removeEventListener('focusout',hide)
   window.removeEventListener('scroll',hide,true)
   window.removeEventListener('resize',hide)
   window.removeEventListener('blur',hide)
  }
 },[])
 return tip?<div role="tooltip" className="tipbox" style={{left:tip.x,top:tip.y,transform:tip.below?'translateX(-50%)':'translate(-50%,-100%)'}}>{tip.text}</div>:null
}

const palette=['#2176ff','#13b897','#8956f5','#ff9f32','#ef597b','#37bdda','#8393ac','#e776c8']
function curve(values:number[],max:number){
 const step=100/(values.length-1)
 return values.map((n,i)=>{
  const x=i*step,y=100-n/max*96
  if(!i)return 'M0 '+y
  const prev=100-values[i-1]/max*96
  return 'C'+(x-step*.55)+' '+prev+' '+(x-step*.45)+' '+y+' '+x+' '+y
 }).join(' ')
}
function Line({values,color,id,max}:{values:number[],color:string,id:string,max:number}){
 const d=curve(values,max||1)
 return <svg viewBox="0 0 100 102" preserveAspectRatio="none" aria-hidden="true">
 <defs><linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop stopColor={color} stopOpacity=".19"/><stop offset="1" stopColor={color} stopOpacity=".01"/></linearGradient></defs>
 <path d={d+' L100 102 L0 102Z'} fill={'url(#'+id+')'}/><path d={d} fill="none" stroke={color} strokeWidth={id.includes('mini')?1.8:2.6} vectorEffect="non-scaling-stroke" strokeLinecap="round"/></svg>
}
function summarize(rows:Lead[],now:number){
 const scores=rows.map(l=>rate(l,now).score)
 return [rows.length,scores.filter(n=>n>=75).length,rows.length?Math.round(scores.reduce((a,b)=>a+b,0)/rows.length):0,new Set(rows.map(l=>l.platform)).size]
}
const labels=['Total matches','High intent','Avg. AI score','Platforms']
const tips=['Unique requests posted in the selected period, excluding expired bids.','Matches scoring at least 75 out of 100. Select a score to see why.','Mean AI match score out of 100. Scores estimate fit and buying intent, not sales.','Distinct sources with matching requests in this period.']
export function Overview({rows,now,range,setRange,demo,filter,search}:{rows:Lead[],now:number,range:number,setRange:(n:number)=>void,demo:boolean,filter:(s:string)=>void,search:()=>void}){
 const [hover,setHover]=useState<number|null>(null)
 const summary=summarize(rows,now)
 const points=Array.from({length:range},(_,i)=>{
  const end=now-(range-1-i)*day
  return {date:now?new Date(end).toLocaleDateString('en-US',{month:'short',day:'numeric'}):'',data:summarize(rows.filter(l=>l.date<=end&&l.date>end-day),now)}
 })
 const counts=Array.from(new Set(rows.map(l=>l.platform))).map(name=>({name,n:rows.filter(l=>l.platform===name).length})).sort((a,b)=>b.n-a.n)
 const step=Math.max(1,Math.ceil(Math.max(...points.map(p=>p.data[0]))/4)),max=step*4
 const active=hover==null?null:points[hover]
 let offset=0
 return <>
 <div className="dashTitle"><div><div className="titleline"><h1>Dashboard</h1>{demo&&<button className="demoBadge" data-tip="These are fictional examples. Start a search to see your own results." onClick={search}>Sample data <Info size={13}/></button>}</div><p>Track client matches and buying intent across platforms.</p></div>
 <label className="filter period"><CalendarDays size={17}/><select aria-label="Dashboard period" value={range} onChange={e=>{setHover(null);setRange(+e.target.value)}}>{[7,14,30].map(n=><option value={n} key={n}>Last {n} days</option>)}</select><ChevronDown size={16}/></label></div>
 <div className="stats">{labels.map((name,i)=>{
  const Icon=[UsersRound,Target,ChartNoAxesColumn,Layers][i],color=palette[i],v=points.map(p=>p.data[i])
  return <section className="panel stat" key={name}>
   <div className="statname"><span style={{color,backgroundColor:color+'14'}}><Icon size={19}/></span>{name}<Hint text={tips[i]}/></div>
   <div className="statnum"><b>{i===2&&!rows.length?'–':summary[i]}{i===2&&<em>/100</em>}</b><div className="spark"><Line values={v} max={Math.max(...v)} color={color} id={'mini'+i}/></div></div>
  </section>
 })}</div>
 <div className="charts">
 <section className="panel activity"><div className="paneltitle"><h2>Match activity</h2><Hint text="Counts by post date in rolling 24-hour intervals. Hover or focus a day for its totals."/></div>
 <div className="chartbody"><div className="chartkey"><span><i/>All matches</span><span><i/>High intent</span></div>
 <div className="plot" onPointerLeave={()=>setHover(null)} onBlur={()=>setHover(null)} onKeyDown={e=>{if(e.key==='Escape')setHover(null)}}>
 {[4,3,2,1,0].map(n=><div className="gridline" key={n} style={{top:25*(4-n)+'%'}}><span>{step*n}</span></div>)}
 {[0,1].map(i=><Line key={i} values={points.map(p=>p.data[i])} max={max} color={palette[i]} id={'activity'+i}/>)}
 {points.map((p,i)=>{
  const x=100*i/(range-1), half=50/(range-1)
  return <div key={i}>{(i===0||i===range-1||i%Math.ceil(range/6)===0&&i<range-2)&&<span className={'xlab '+(i!==0&&i!==range-1&&Math.round(i/Math.ceil(range/6))%2?'odd':'')} style={{left:x+'%'}}>{p.date}</span>}
  <button type="button" className="hitday" aria-label={p.date+', '+p.data[0]+' matches, '+p.data[1]+' high intent'} style={{left:Math.max(0,x-half)+'%',width:(i===0||i===range-1?half:half*2)+'%'}} onPointerEnter={()=>setHover(i)} onFocus={()=>setHover(i)} onClick={()=>setHover(i)}/></div>
 })}
 {active&&hover!==null&&<div className="crosshair" style={{left:hover*100/(range-1)+'%'}}><div className={hover>range/2-1?'leftpop':''}><b>{active.date}</b><span>All matches <b>{active.data[0]}</b></span><span>High intent <b>{active.data[1]}</b></span></div>{[0,1].map(i=><i key={i} style={{top:100-active.data[i]/max*96+'%',background:palette[i]}}/>)}</div>}
 {!rows.length&&<button className="chartEmpty secondary" onClick={search}><Search size={16}/>Find clients</button>}
 </div></div></section>
 <section className="panel sourcesPanel"><div className="paneltitle"><h2>Matches by platform</h2><Hint text="Select a platform to view its matches. Business directory listings are counted separately."/></div>
 <div className="sourceBody"><div className="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="51" stroke="#f1f4f9"/>{counts.map(({name,n},i)=>{
  const pct=100*n/rows.length,at=offset;offset+=pct
  return <circle key={name} cx="60" cy="60" r="51" pathLength="100" strokeDasharray={(counts.length===1?100:Math.max(.1,pct-.55))+' 100'} strokeDashoffset={-at} stroke={palette[i]} onClick={()=>filter(name)}/>
 })}</svg><strong>{rows.length}</strong><span>Matches</span></div>
 <div className="sourceList">{counts.map(({name,n},i)=><button key={name} onClick={()=>filter(name)} data-tip={'View '+name+' matches · '+Math.round(n*100/rows.length)+'%'}><i style={{background:palette[i]}}/><span>{name}</span><b>{n}</b></button>)}{!rows.length&&<small>No matches in this period</small>}</div></div>
 </section></div>
 </>
}
