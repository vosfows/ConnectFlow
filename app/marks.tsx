import { Globe, Layers } from 'lucide-react'
export function Platform({name}:{name:string}){
 let icon
 switch(name){
  case 'LinkedIn':icon=<svg viewBox="0 0 24 24"><rect x="1" y="1" width="22" height="22" fill="#0969be" rx="4"/><circle fill="white" cx="6.4" cy="7" r="1.75"/><path fill="white" d="M5 10h3v9H5zM10 10h3v1.3c2-2.8 6.5-2.3 6.5 2.2V19h-3v-5c0-2.4-3.4-2.3-3.4.1V19H10Z"/></svg>;break
  case 'Reddit':icon=<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#ff4800"/><g fill="white"><ellipse cx="12" cy="14" rx="8" ry="5.5"/><circle cx="4.8" cy="12" r="2"/><circle cx="19.2" cy="12" r="2"/><circle cx="17" cy="5" r="1.6"/></g><path stroke="white" fill="none" strokeWidth="1.2" d="m12 9 1-5 4 1"/><g fill="#ff4800"><circle cx="9" cy="13" r="1.25"/><circle cx="15" cy="13" r="1.25"/></g><path d="M9 16Q12 18 15 16" stroke="#ff4800" strokeWidth="1" fill="none"/></svg>;break
  case 'Freelancer':icon=<svg viewBox="0 0 24 24" fill="#17a8eb"><path d="M0 3h6l3 4H3ZM7 3h11l-3 4h-5Zm12 0h5l-8 5ZM3.5 8h12L9 22Z"/></svg>;break
  case 'Facebook':icon=<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#1877f2"/><path fill="white" d="M10.5 24V15H8v-3.5h2.5v-2C10.5 5 13 4.5 17 5v3c-2-.2-3 0-3 1.7v1.8h3l-.5 3.5H14v9Z"/></svg>;break
  case 'Bluesky':icon=<svg viewBox="0 0 24 24" fill="#1285fe"><path d="M12 11C10 6 1-2 1 4c0 7 0 8 7 9-9 0-1 16 4 4 5 12 13-4 4-4 7-1 7-2 7-9 0-6-9 2-11 7Z"/></svg>;break
  case 'Hacker News':icon=<b style={{background:'#f60',color:'white',width:19,textAlign:'center'}}>Y</b>;break
  case 'Stack Exchange':icon=<Layers color="#237ac6" size={19}/>;break
  default:icon=<Globe size={18}/>
 }
 return <span className="platform">{icon}{name}</span>
}
export function Avatar({id,name}:{id:string,name:string}){
 const i=id.startsWith('sample-')?Number(id.slice(-1)):Array.from(name).reduce((n,c)=>c.charCodeAt(0)+n,0)%6
 const [bg,fg]=[['#e4eeff','#2863db'],['#ffe8dd','#ad4a24'],['#daf5eb','#01835f'],['#f2e4ff','#783bc7'],['#ffebf1','#bc4276'],['#fff0d7','#9a5d0c']][i%6]
 const mark=id==='sample-0'?<path d="M4 25V7l6-3v17zm8-5V4l8 8v16zm10 8V10l6-4v18z"/>:id==='sample-2'?<path d="m2 9 14-7 14 7-14 7zM2 15l4-2 10 5 10-5 4 2-14 7zm0 6 4-2 10 5 10-5 4 2-14 7z"/>:id==='sample-4'?<g>{[0,60,120,180,240,300].map(a=><ellipse key={a} cx="16" cy="9" rx="4" ry="7" transform={'rotate('+a+' 16 16)'}/>)}</g>:null
 return <span className="avatar" style={{background:bg,color:fg}}>{mark?<svg width="28" height="28" viewBox="0 0 32 32" fill="currentColor">{mark}</svg>:name.replace(/[^\p{L}\d ]/gu,'').split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase()||'?'}</span>
}
