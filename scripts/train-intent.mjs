// Rebuild using node scripts/train-intent.mjs. Synthetic example requests and
// counterexamples only. No visitor or lead data is used to train this model.
import {writeFileSync} from 'node:fs'
const buyers=[
 'looking for a contractor for our project','looking for software to improve our workflow','looking for a commercial solution for my company','anyone have a good recommendation for a tool','looking for a product to manage stock','i am looking for an app to adopt','we plan to purchase a new tool','searching for a replacement platform','looking for an affordable alternative','looking for a vendor to develop software',

 'i need a solution for our team','we need a replacement','i am looking for software','looking for a tool to manage my business','we are looking for someone to build','looking to buy a system','can you recommend a tool for me','does anyone know a good alternative','i need help implementing a tool','any recommendations for a new system','what software do you use to track','can anyone recommend a good solution','we want to replace our old solution','could someone suggest an alternative','we are hiring a developer','our team needs to automate','we need quotes for implementation','i need someone to develop an app','seeking a developer for a new system','please send a proposal and quote','i want to buy a tool','we have a budget for this project','we are ready to pay for a solution','my business needs help','any suggestions for a system that can','what should i use for my store','in search of a vendor','i would like a quote for a custom tool','i have a project which requires','i need to set up a new system','looking for alternatives for my team','can somebody build an app for our company','we are seeking proposals','we need this delivered next week','please recommend a vendor','we need pricing and a demo','our requirements include a dashboard','i am planning to build a custom solution','i run a small store and need','can anyone suggest software','does anyone use a good system','i have to find a replacement','we want an app built for our business','anyone have recommendations for a tool','our company is evaluating solutions'
]
const other=[
 'we sell tools to retail stores','we sell a product that solves this','we sell digital products','we sell services to businesses','we sell a platform to local companies','we make a tool for accounting','selling a new app','buy from us today','get your free demo now','i want to sell my app',

 'i built a tool for my business','we offer solutions for your team','try our new software','are you looking for a system','if you need a new app contact us','looking for work as a developer','i am looking for a job','we are looking for feedback on our tool','i created a solution for you','anyone looking for a solution','i recommend our system','our product can help you','try our app for free','contact me to get a free quote','looking for clients for my business','we have launched a new tool','how we use our solution','we already have a system','i no longer need help','i found a solution','we offer custom development','if you are looking for a developer','we provide software solutions','just launched an alternative','guide to software for your business','the best tools you can buy','my experience with a system','our team built a tool for you','please give feedback on my app','we can build any project','someone should develop this','looking for beta testers','we are selling our software','i can help your team to automate','why you need to replace your system','thanks we found someone','we are no longer hiring','this is a great tool','our platform is the solution you need','what you should know about software','we are offering a free demo','the project is complete','i am a developer seeking work','i use this tool daily','we sell software for small stores'
]
function features(s){
 const w=s.toLowerCase().match(/[a-z]+/g)||[]
 return new Set([...w,...w.slice(1).map((t,i)=>w[i]+' '+t)])
}
const rows=[...buyers.map(s=>[features(s),1]),...other.map(s=>[features(s),0])]
const w=new Map()
let intercept=0
for(let epoch=0;epoch<400;epoch++){
 const grad=new Map()
 let b=0
 for(const [xs,y] of rows){
  const z=Array.from(xs).reduce((s,x)=>s+(w.get(x)||0),intercept)
  const err=y-1/(1+Math.exp(-z))
  b+=err
  for(const x of xs)grad.set(x,(grad.get(x)||0)+err)
 }
 for(const [x,g] of grad)w.set(x,(w.get(x)||0)*0.976+0.028*g)
 intercept+=0.028*b
}
writeFileSync(new URL('../lib/intent-model.json',import.meta.url),JSON.stringify({intercept,weights:Object.fromEntries([...w].map(([k,v])=>[k,+v.toFixed(5)]))},null,1)+'\n')
