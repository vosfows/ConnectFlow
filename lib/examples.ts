import {day,type Lead} from './discovery'
const examples = [
 ['Northline Supply','Manila, Philippines','Looking for an inventory system to track stock across three warehouses.','LinkedIn',2],
 ['Sofia Reyes','Quezon City, Philippines','Can anyone recommend a simple stock management tool for a small shop?','Reddit',5],
 ['Stackwell','Austin, United States','Need a real-time inventory dashboard with barcode scanning and low-stock alerts.','Freelancer',9],
 ['James Walker','Toronto, Canada','We need a way to sync inventory between our online and physical stores.','Facebook',17],
 ['Bloom & Co.','Sydney, Australia','Looking for inventory software to manage supplies and purchase orders.','Bluesky',33],
 ['Daniel Lim','Singapore','Any recommendations for tracking stock and orders across two locations?','Hacker News',92],
 ['Orbit Goods','London, United Kingdom','We need a warehouse management app with bulk CSV uploads.','Freelancer',212],
 ['Mia Santos','Cebu, Philippines','Looking for a replacement for our inventory spreadsheet.','LinkedIn',380]
] as const
export const samples=(at:number):Lead[]=>examples.map(([name,location,need,platform,age],i)=>({
 id:'sample-'+i,name,location,need,detail:need,platform,date:at-age*day/24,action:'Sample contact',product:'https://inventory.example',link:'',example:true,topic:'inventory management'
}))
