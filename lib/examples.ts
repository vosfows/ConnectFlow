import {day,type Lead} from './discovery'
const examples = [
 ['Northline Supply','Manila, Philippines','We need an inventory system for three warehouses by Friday.','LinkedIn',2],
 ['Sofia Reyes','Quezon City, Philippines','Looking for an inventory app for a small shop this week.','Reddit',5],
 ['Stackwell','Austin, United States','We need inventory software with barcode scanning and low-stock alerts ASAP.','Freelancer',9],
 ['James Walker','Toronto, Canada','We need a way to sync inventory between our online and physical stores.','Facebook',17],
 ['Bloom & Co.','Sydney, Australia','Looking for inventory software to manage supplies and purchase orders.','Bluesky',33],
 ['Daniel Lim','Singapore','Any recommendations for tracking stock and orders across two locations?','Hacker News',92],
 ['Orbit Goods','London, United Kingdom','We need a warehouse management app with bulk CSV uploads.','Freelancer',212],
 ['Mia Santos','Cebu, Philippines','Looking for a replacement for our inventory spreadsheet.','LinkedIn',380]
] as const
export const samples=(at:number):Lead[]=>examples.map(([name,location,need,platform,age],i)=>({
 id:'sample-'+i,name,location,need,detail:need,platform,date:at-age*day/24,action:'Sample contact',product:'https://inventory.example',link:'',example:true,topic:'inventory management'
}))

// A local, fictional dataset for the first visit. No source links or contact details.
export function previewRows(at:number):Lead[]{
 const names=['Pine','Vista','Birch','Harbor','Dune','Sol','Nova','Blue','Cedar','West','Fern','Union']
 const trades=['Market','Supply','Studio','Outfitters','Trade','Goods','Hardware','Distribution','Retail','Grocers','House','Co.','Imports','Logistics']
 const channels=['LinkedIn','Reddit','Facebook','Freelancer','LinkedIn','Reddit','Facebook','LinkedIn','Bluesky','Hacker News']
 const locations=['Pasig, Philippines','Melbourne, Australia','Davao, Philippines','San Diego, US','Leeds, UK','Jakarta, Indonesia']
 const rows=samples(at)
 const daily=[7,5,8,6,3,4,7,5,3,6,4,2,4,2,3,1,3,2,1,3,2,1,1,2,3,1,2,1,2,1]
 const strong=[3,2,4,2,1,2,3,2,1,3,1,0,2,1]
 daily.forEach((total,d)=>{
  const existing=rows.filter(l=>Math.floor((at-l.date)/day)===d).length
  for(let i=existing;i<total;i++){
   const id=rows.length, name=names[id%12]+' '+trades[Math.floor(id/12)]
   const urgent=[
    'We need inventory tracking for two new branches this week.',
    'Looking for inventory software that supports batch tracking by Friday.',
    'We need an inventory dashboard with per-store reports.',
    'We need an inventory management system before our next delivery.',
    'Looking for a cloud inventory system that syncs with Shopify.',
    'We need inventory alerts and automatic purchase orders.',
    'Can anyone recommend inventory software with expiry reminders?'
   ]
   const regular=[
    'Can anyone recommend a stock tracker for our online store?',
    'How do you handle returns and damaged stock across locations?',
    'Any recommendations for a simple warehouse tool with QR codes?',
    'Need a way to track incoming shipments and backorders.',
    'Looking for a stock system that works with our existing POS.',
    'Can someone recommend a way to replace our stock spreadsheets?'
   ]
   const need=i<(strong[d]??1)?urgent[id%urgent.length]:regular[id%regular.length]
   rows.push({...rows[0],id:'sample-'+id,name,location:locations[id%6],need,detail:need,date:at-day*(d+(i+.5)/total),platform:channels[id%10]})
  }
 })
 return rows
}
