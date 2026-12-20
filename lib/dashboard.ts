import type {Lead} from './discovery'
const day=86400000

export function recent(rows:Lead[],now:number,days:number){
 return rows.filter(l=>!l.example&&l.date>now-days*day&&l.date<=now&&(!l.expires||l.expires>now))
}
export function archiveMatches(previous:Lead[],incoming:Lead[],now:number){
 const unique=new Map([...previous,...incoming].map(l=>[l.id,l]))
 return recent([...unique.values()],now,30).sort((a,b)=>b.date-a.date).slice(0,300)
}
