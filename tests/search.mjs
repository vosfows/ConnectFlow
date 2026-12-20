import {test} from 'node:test'
import assert from 'node:assert/strict'
import {detect,publicUrl,day,filterLeads,plain} from '../lib/discovery.ts'
test('identifies the product from title, description or path',()=>{
 assert.equal(detect('https://product.org/inventory/','',''),'inventory management')
 assert.equal(detect('https://product.org/','Online booking for your customers',''),'appointment booking')
 assert.equal(detect('https://product.org/','Welcome','custom stock tracking'),'inventory management')
 assert.equal(detect('https://product.org/','Just a moment',''),'')
})
test('rejects private addresses and removes sensitive parameters',()=>{
 for(const u of ['http://localhost','http://[::1]','127.0.0.1','2130706433','file:///etc/foo','x.local','https://me:pass@domain.com','javascript:alert(1)'])assert.equal(publicUrl(u),null)
 assert.equal(publicUrl('company.org/product?q=123#frag'),'https://company.org/product')
})
test('filters inactivity, expired bids, self promotion and duplicates',()=>{
 const now=Date.now()
 const item={name:'A',date:now-day,platform:'Bluesky',topic:'inventory management',need:'I need an inventory system',detail:'',link:'https://a.com'}
 const rows=[item,{...item,date:now-1000,link:'https://b.com'},...[
 {date:now-31*day},{date:NaN},{date:now+day},{expires:now-1000},{detail:'already hired'}, {need:'We offer an inventory app'}, {need:'Looking for a booking app'}, {need:'Try our inventory system'}, {need:'Data entry for inventory software',platform:'Freelancer'}
 ].map((x,i)=>({...item,...x,name:i+' Buyer',link:'https://test.org/'+i}))]
 assert.deepEqual(filterLeads(rows,now),[rows[1]])
 assert.equal(plain('<p>Looking for a tool &amp; advice&#33;</p>'),'Looking for a tool & advice!')
})
test('keeps anonymous buyers separate and drops off-topic mentions',()=>{
 const now=Date.now()
 const project={name:'Project owner',date:now-day,platform:'Freelancer',topic:'inventory management',need:'Warehouse Inventory Software',detail:'Develop an inventory dashboard',link:'https://example.org/1',id:'1'}
 const second={...project,id:'2',link:'https://example.org/2'}
 assert.equal(filterLeads([project,second],now).length,2)
 for(const [platform,need] of [['Hacker News','Remote: Yes. I need inventory software.'],['Hacker News','This inventory system is fine. I need to head out.'],['Freelancer','Product Discovery & Launch']]){
  assert.equal(filterLeads([{...project,platform,need,detail:'I work in inventory management.'}],now).length,0)
 }
})
test('removes duplicate project descriptions with repost suffixes',()=>{
 const now=Date.now()
 const one={name:'Project owner',date:now-day,platform:'Freelancer',topic:'inventory management',need:'ERP Setup for Electronics Inventory',detail:'I need an inventory management system for an electronics business that can track parts.',link:'https://example.org/a',id:'a'}
 const two={...one,need:one.need+' -- 2',date:now-500,link:'https://example.org/b',id:'b'}
 assert.deepEqual(filterLeads([one,two],now),[two])
})
import {intent,rate} from '../lib/scoring.ts'
import {parseIndex,socialRows,mapQuery,socialSearch,businessSearch} from '../lib/public-search.ts'
test('intent estimates favor requests over promotions on held out phrases',()=>{
 assert.ok(intent('We need inventory management software for our factory')>intent('Our inventory app helps you save'))
 assert.ok(intent('Looking for a new accounting tool for a coffee shop')>intent('We sell a tool to restaurants'))
 const now=Date.now(),x={topic:'inventory management',platform:'LinkedIn',need:'We need inventory software for stores',detail:'Please quote ASAP',date:now-day}
 const r=rate(x,now)
 assert.equal(r.breakdown.reduce((n,m)=>n+m.value,0),r.score)
 assert.ok(r.score>rate({...x,detail:'No deadline',date:now-18*day,related:true},now).score)
 assert.equal(rate({...x,expires:now-1},now).score,0)
})
test('social results need the right host, a recent date, a post link and demand',()=>{
 const now=Date.now()
 for(const [network,url] of [['LinkedIn','https://www.linkedin.com/posts/a_123'],['Facebook','https://www.facebook.com/groups/abc/posts/123'],['Reddit','https://www.reddit.com/r/test/comments/a123/test']]){
  const row={url,title:'I need an inventory tool for a warehouse',body:'Any recommendations for inventory software?',date:'2 days ago'}
  const leads=socialRows(network,[row,{...row,date:''},{...row,date:'5 weeks ago'},{...row,url:url.replace('.com','.com.example.net')},{...row,url:url.split('.com')[0]+'.com/'},{...row,title:'We offer inventory software',url:url+'2'}],'inventory management','https://example.org',now)
  assert.equal(leads.length,2)
  assert.equal(filterLeads(leads,now).length,1)
 }
})
test('public index responses support server events and JSON',()=>{
 const text='Title: Inventory needed\nPublished Date: 2026-12-15\nURL: https://www.reddit.com/r/smallbusiness/comments/abc/test/\nText: We need inventory software'
 const s='data: '+JSON.stringify({result:{content:[{type:'text',text}]}})
 assert.equal(parseIndex(s)[0].date,'2026-12-15')
 assert.throws(()=>parseIndex(JSON.stringify({result:{isError:true}})))
})
test('map search targets the business type, filters closures, deduplicates and keeps safe links',()=>{
 assert.equal(mapQuery('inventory management','Manila',''),'wholesale distributors in Manila')
 const place={id:'test',displayName:{text:'Test business'},businessStatus:'OPERATIONAL',formattedAddress:'Warehouse Road',internationalPhoneNumber:'+63 912 345 6789',websiteUri:'javascript:alert(1)'}
 const result=googleBusinesses([place,place,{...place,id:'gone',businessStatus:'CLOSED_PERMANENTLY'}])
 assert.equal(result.length,1);assert.equal(result[0].website,'');assert.ok(result[0].map.startsWith('https://www.google.com/maps/'))
 assert.equal(result[0].phone,'+63 912 345 6789')
})
test('Optional Serper usage is restricted to social searches',async t=>{
 const stub=t.mock.method(globalThis,'fetch',async(url,options)=>{
  const payload=JSON.parse(options.body)
  assert.equal(url,'https://google.serper.dev/search')
  const domain=payload.q.split(':')[1].split(' ')[0].split('/')[0]
  return Response.json({organic:[{title:'We need an inventory system',link:'https://www.'+domain+(domain==='reddit.com'?'/r/examples/comments/abc':'/posts/123'),date:'4 days ago',snippet:'We need an inventory system'}]})
 })
 for(const network of ['Facebook','Reddit','LinkedIn']){
  const leads=await socialSearch(network,'inventory management','https://example.org',Date.now(),'test-only')
  assert.equal(leads[0].platform,network)
 }
 assert.equal(stub.mock.callCount(),3)
})
test('an empty metadata block does not discard subsequent public posts',()=>{
 const head={type:'text',text:JSON.stringify({requestId:'test',resolvedSearchType:'auto',searchTime:200})}
 const entry={type:'text',text:JSON.stringify({url:'https://www.reddit.com/r/example/comments/abc',title:'I need inventory software',publishedDate:'2026-12-07T00:00:00Z'})}
 const encoded=(...content)=>JSON.stringify({result:{content}})
 assert.deepEqual(parseIndex(encoded(head)),[])
 assert.equal(parseIndex(encoded(head,entry)).length,1)
 assert.throws(()=>parseIndex(encoded({type:'text',text:'Error from upstream'})))
})
import {safeWeb,sameSite,extract,getMore,contactLink,googleBusinesses,placesSearch,websiteCandidates} from '../lib/contacts.ts'
const home='https://sample-distributor.ph/'
test('contact extraction keeps business inboxes and telephone links with the source',()=>{
 const html='<a href="mailto:privacy@sample-distributor.ph">Privacy</a><a href="mailto:sales&#64;sample-distributor.ph?subject=hello">Email</a> <a href="tel:+639171234567">Call</a>'
 assert.deepEqual(extract(html,home),{email:'sales@sample-distributor.ph',phone:'+639171234567',phoneSource:home,emailSource:home})
 assert.equal(extract('<script type="application/ld+json">{"telephone":"+63 2 8000 0102"}</script>',home).phone,'+63 2 8000 0102')
})
test('no invented inbox or social media redirect and no contact leak from another vendor',()=>{
 const val=extract('Images logo@2x.png Careers jobs@sample-distributor.ph bob@web-designer.com copyright 2021-2025',home)
 assert.equal(val.email,'');assert.equal(val.phone,'')
 for(const url of ['http://localhost/a','https://[::1]','http://0.0.0.0','file:///etc/a','http://joe@somewhere.org','http://x.internal'])assert.equal(safeWeb(url),'')
 assert.equal(sameSite('https://other.ph/redirect',home),'')
 assert.equal(contactLink('<a href="https://other.ph/contact">Contact</a> <a href="/contact-us">Reach us</a>',home),home+'contact-us')
})
test('contact details are merged without losing the individual source URLs',()=>{
 const first=extract('Phone: +63 912 345 6789',home)
 const next=extract('sales@sample-distributor.ph',home+'contact')
 const record=getMore(first,next)
 assert.equal(record.phoneSource,home)
 assert.equal(record.emailSource,home+'contact')
})
test('business search deduplicates company pages and excludes social profiles and list articles',()=>{
 const record={title:'Contact Us | Sample Distributor',url:home+'contact',body:'Call us +63 912 345 6789'}
 const result=websiteCandidates([record,{...record,url:home,body:'sales@sample-distributor.ph'}, {...record,url:'https://facebook.com/another'}, {...record,url:'https://blog.ph/',title:'Top 15 wholesalers'}],'Manila')
 assert.equal(result.length,1);assert.equal(result[0].title,'Sample Distributor')
 assert.equal(result[0].email,'sales@sample-distributor.ph')
 assert.equal(result[0].phone,'+63 912 345 6789')
})
test('default contact discovery uses the public index with no Serper or other credential',async t=>{
 const stub=t.mock.method(globalThis,'fetch',async(url,opts)=>{
  assert.equal(new URL(url).hostname,'mcp.exa.ai')
  assert.equal(opts.credentials,'omit')
  assert.ok(!Object.keys(opts.headers).some(k=>/auth|key/i.test(k)))
  return Response.json({result:{content:[{text:JSON.stringify({title:'Sample',url:home,text:'Email info@sample-distributor.ph'})}]}})
 })
 assert.equal((await businessSearch('wholesalers in Manila'))[0].url,home)
 assert.equal(stub.mock.callCount(),1)
})
test('Google requests go only to Places, with an explicit list of requested fields',async t=>{
 const stub=t.mock.method(globalThis,'fetch',async(url,opts)=>{
  assert.equal(url,'https://places.googleapis.com/v1/places:searchText')
  assert.equal(opts.headers['X-Goog-Api-Key'],'test-only')
  assert.match(opts.headers['X-Goog-FieldMask'],/websiteUri/)
  assert.match(opts.headers['X-Goog-FieldMask'],/internationalPhoneNumber/)
  assert.equal(JSON.parse(opts.body).textQuery,'wholesalers in Manila')
  return Response.json({places:[{id:'mock',displayName:{text:'Sample'},businessStatus:'OPERATIONAL',websiteUri:home}]})
 })
 const places=await placesSearch('wholesalers in Manila','test-only')
 assert.equal(places[0].email,'')
 assert.equal(places[0].website,home)
 assert.equal(stub.mock.callCount(),1)
})
test('Philippine searches prefer the local number on multi-office pages and drop trailing punctuation',()=>{
 assert.equal(extract('Phone: +63 969 620 9035 (Sales)',home).phone,'+63 969 620 9035')
 const offices='Guangzhou Telephone Number : (86 20) 8216 8109. Philippine Head Office Telephone Number : (02) 8426 2888 (connecting all departments)'
 assert.equal(extract(offices,home,'Philippines').phone,'(02) 8426 2888')
})
import {originalRequest} from '../lib/discovery.ts'
test('original request links keep the exact post, project, question and comment targets, including saved leads',()=>{
 for(const [platform,link,label] of [
  ['LinkedIn','https://www.linkedin.com/posts/a_activity-12345','View post'],
  ['Facebook','https://www.facebook.com/permalink.php?story_fbid=456&id=123','View post'],
  ['Reddit','https://www.reddit.com/r/business/comments/abc/title/','View post'],
  ['Reddit','https://www.reddit.com/r/business/comments/abc/title/def/','View comment'],
  ['Freelancer','https://www.freelancer.com/projects/erp/inventory-setup','View project'],
  ['Hacker News','https://news.ycombinator.com/item?id=123','View comment'],
  ['Stack Exchange','https://softwarerecs.stackexchange.com/questions/455','View question'],
  ['Bluesky','https://bsky.app/profile/example/post/abcd','View post'],
  ['Lemmy','https://lemmy.world/post/983','View post']
 ]){
  const item=JSON.parse(JSON.stringify({platform,location:'Comment',link}))
  assert.deepEqual(originalRequest(item),{href:link,label})
 }
})
test('fictional, missing and invalid sources never open another page',()=>{
 const item={platform:'LinkedIn',link:'https://www.linkedin.com/posts/example',location:''}
 assert.equal(originalRequest({...item,example:true}),null)
 for(const link of ['', 'javascript:alert(1)','https://linkedin.com.evil.org/posts/abc','https://linkedin.com/','https://evil.org@linkedin.com/posts/test']){
  assert.equal(originalRequest({...item,link}),null)
 }
})

import {publicAddress, publicPage} from '../lib/public-page.ts'
test('server only connects to publicly routed DNS results', () => {
 for(const address of ['127.0.0.1','192.168.0.1','10.1.1.1','169.254.169.254','100.64.0.1','::1','fe80::1','fc00::1','::ffff:127.0.0.1','not-an-ip']){
  assert.equal(publicAddress(address),false,address)
 }
 for(const address of ['1.1.1.1','2606:4700:4700::1111'])assert.equal(publicAddress(address),true,address)
})
test('server rejects literal addresses and non-web URLs before fetching',async()=>{
 for(const url of ['http://127.0.0.1/','https://[::1]/','file:///tmp/sample','https://example.com:8081/']){
  await assert.rejects(publicPage(url,AbortSignal.timeout(1000)),/public website/)
 }
})

import {recent,archiveMatches} from '../lib/dashboard.ts'
test('dashboard keeps the latest version per request and excludes samples and closed bids',()=>{
 const now=Date.now(),a={id:'a',date:now-day},updated={...a,name:'Updated'}
 assert.deepEqual(archiveMatches([a],[updated,{id:'b',date:now,example:true},{id:'c',date:now,expires:now}],now),[updated])
})
test('dashboard uses rolling date limits and caps storage at the 300 newest matches',()=>{
 const now=Date.now()
 const rows=Array.from({length:310},(_,i)=>({id:'r'+i,date:now-i*1000})).reverse()
 const saved=archiveMatches([],rows,now)
 assert.equal(saved.length,300)
 assert.equal(saved[0].id,'r0')
 assert.equal(saved.at(-1).id,'r299')
 for(const days of [7,14,30]){
  const edge=now-days*day
  assert.deepEqual(recent([{date:edge},{date:edge+1},{date:now+1}],now,days),[{date:edge+1}])
 }
})

import {isSearchMatch} from '../lib/discovery.ts'
test('only source-backed search results survive reload, including saved clients',()=>{
 const entry={id:'hn-123',platform:'Hacker News',link:'https://news.ycombinator.com/item?id=123',product:'https://company.org',topic:'inventory',date:Date.now(),name:'Buyer',need:'We need an inventory app',detail:''}
 assert.deepEqual([entry,{...entry,example:true},{...entry,id:'sample-1'},{...entry,link:''},{...entry,link:'https://unrelated.org/listing'},{...entry,product:'https://inventory.example'},null].filter(isSearchMatch),[entry])
})
