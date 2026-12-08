import assert from 'node:assert/strict';
import {sourceName,referrerSource,articleAttribution,tagSource} from '../traffic-sources.mjs';
import {createSiteAnalytics} from '../site-analytics.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import os from 'node:os';import path from 'node:path';
assert.equal(referrerSource('vc.ru'),'vc');assert.equal(referrerSource('evilvc.ru'),'other');assert.equal(referrerSource('www.google.co.uk'),'google');assert.equal(referrerSource(''),'unknown');assert.equal(referrerSource('leimanlab.com'),'internal');
assert.deepEqual(articleAttribution({source:'telegram',medium:'messenger'},'vc.ru'),{source:'telegram',medium:'messenger'});
assert.deepEqual(articleAttribution({},'vc.ru'),{source:'vc',medium:'referrer'});
assert.equal(tagSource('(без метки)'),'unknown');assert.equal(tagSource('vc / referral / sample'),'vc');
const dir=mkdtempSync(path.join(os.tmpdir(),'ll-distribution-'));
try{const a=createSiteAnalytics(dir);a.record('/','vc','a','Mozilla/5.0');a.record('/','vc','a','Mozilla/5.0');a.record('/ai-index','google','a','Mozilla/5.0');a.record('/','vc','b','Googlebot');assert.equal(a.snapshot().views,2);assert.equal(a.snapshot().sources.vc,1);a.flush();assert.equal(createSiteAnalytics(dir).snapshot().views,2)}finally{rmSync(dir,{recursive:true,force:true})}
console.log('distribution tests passed');

const {spawn} = await import('node:child_process');
const {once} = await import('node:events');
const {createServer} = await import('node:net');
const {readFileSync} = await import('node:fs');
const {runInNewContext} = await import('node:vm');

const tab = new URL('https://leimanlab.com/articles/human-voice?utm_source=vc&utm_campaign=human-voice&utm_content=vc-post-01&keep=1#text');
const values = new Map(), requests = [];
runInNewContext(readFileSync(new URL('../public/assets/site-analytics.js',import.meta.url),'utf8'), {
  URL,location:tab,
  sessionStorage:{getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)},
  history:{replaceState(_state,_title,clean){tab.href=clean;}},
  document:{
    referrer:'https://vc.ru/post',
    visibilityState:'visible',
    body:{classList:{contains:()=>false}},
    querySelector:selector=>selector.includes('canonical')?{href:'https://leimanlab.com/articles/human-voice'}:null,
    addEventListener(){},removeEventListener(){},
  },
  fetch:(url,options)=>{requests.push({url,body:JSON.parse(options.body)});return Promise.resolve();},
  performance:{getEntriesByType:()=>[]},
  ...(() => {const window={};window.top=window;return {window};})(),
});
assert.equal(tab.href,'https://leimanlab.com/articles/human-voice?keep=1#text');
assert.deepEqual(requests[0],{url:'/api/public/site-view',body:{
  page:'/articles/human-voice',utm:{source:'vc',campaign:'human-voice',content:'vc-post-01'},referrerHost:'vc.ru',
}});

const temp=mkdtempSync(path.join(os.tmpdir(),'ll-site-view-'));
const socket=createServer().listen(0,'127.0.0.1');
await once(socket,'listening');
const port=socket.address().port, origin='http://127.0.0.1:'+port;
await new Promise(resolve=>socket.close(resolve));
let child;
async function start(){
  child=spawn(process.execPath,['server.mjs'],{env:{...process.env,NODE_ENV:'test',PORT:String(port),DATA_DIR:temp,ADMIN_PASSWORD:'distribution-test',RAILWAY_ENVIRONMENT_NAME:'',GSC_SERVICE_ACCOUNT_JSON:''},stdio:['ignore','ignore','inherit']});
  for(let i=0;i<80;i++){
    try {if((await fetch(origin+'/health')).ok)return;} catch {}
    await new Promise(resolve=>setTimeout(resolve,50));
  }
  throw Error('Test server did not start');
}
async function stop(){
  if(child.exitCode!==null)return;
  child.kill('SIGTERM');
  const [code,signal]=await once(child,'exit');
  assert.equal(signal,null);
  assert.equal(code,0);
}
const post=(page,headers={})=>fetch(origin+'/api/public/site-view',{
  method:'POST',headers:{Origin:origin,'Content-Type':'application/json','User-Agent':'Mozilla/5.0 test browser',...headers},
  body:JSON.stringify({page,utm:{source:'vc'},referrerHost:'www.google.com'}),
});
const snapshot=async()=> (await (await fetch(origin+'/api/public/analytics')).json()).site;
try{
  await start();
  assert.equal((await post('/')).status,200);
  assert.equal((await post('/')).status,200);
  assert.equal((await post('/opportunities',{'User-Agent':'Googlebot'})).status,200);
  assert.equal((await post('/opportunities',{'Sec-Purpose':'prefetch'})).status,200);
  assert.equal((await post('/opportunities',{Cookie:'ll-editor=1'})).status,200);
  assert.equal((await post('/opportunities',{Origin:'https://external.test'})).status,403);
  assert.equal((await post('/health')).status,400);
  assert.equal((await post('/assets/site.css')).status,400);
  assert.equal((await post('/',{'Content-Type':'text/plain'})).status,415);
  assert.equal((await snapshot()).views,1);
  assert.equal((await snapshot()).sources.vc,1);
  const confirm=async(password)=>{
    const response=await fetch(origin+'/api/admin/seo-radar/confirmation',{
      method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Admin-Password':password},
      body:JSON.stringify({event:'subscription_confirmed',provider:'fixture',reference:'receipt-01',verified:true}),
    });
    return [response.status,await response.json()];
  };
  assert.equal((await confirm('wrong'))[0],401);
  assert.deepEqual(await confirm('distribution-test'),[201,{ok:true,created:true}]);
  assert.deepEqual(await confirm('distribution-test'),[200,{ok:true,created:false}]);
  await stop();
  await start();
  assert.equal((await snapshot()).views,1,'stored site visit survives a server restart');
  assert.deepEqual(await confirm('distribution-test'),[200,{ok:true,created:false}]);
}finally{
  if(child)await stop();
  rmSync(temp,{recursive:true,force:true});
}
console.log('site-view routing, attribution, exclusions, and restart passed');

const {distributionLink}=await import('../public/assets/distribution-links.js');
const {createSeoResearch}=await import('../seo-research.mjs');
const {createConversionState,eventFacts}=await import('../conversion-intelligence.mjs');
const {searchComparisons,editorialSignals}=await import('../seo-intelligence.mjs');
const {distributionWindows,weeklyGrowth}=await import('../growth-intelligence.mjs');
const {createHash}=await import('node:crypto');
const scratch=mkdtempSync(path.join(os.tmpdir(),'ll-growth-'));
const live='https://leimanlab.com', page='/en/articles/human-voice';
const inventory=[{url:live+page}];
const testDate=Date.parse('2026-12-06T20:00Z');
let now=testDate;
try{
  assert.equal(distributionLink(page,'telegram','human-voice','tg-post-01'),
    live+page+'?utm_source=telegram&utm_medium=messenger&utm_campaign=human-voice&utm_content=tg-post-01');
  assert.throws(()=>distributionLink('https://other.example','telegram','human-voice','tg-post-01'));
  const research=createSeoResearch(scratch,{now:()=>now});
  const post=research.add({kind:'campaign',url:live+page,title:'Example fixture',status:'planned',channel:'vc',post:'vc-post-01'},inventory);
  assert.equal(post.status,'planned');assert.equal(post.lang,'en');
  assert.throws(()=>research.add({kind:'campaign_publish',id:post.id,date:'2026-12-05',evidence:live+page},inventory));
  const published=research.add({kind:'campaign_publish',id:post.id,date:'2026-12-05',evidence:'https://vc.ru/example'},inventory);
  assert.equal(published.status,'published');
  const hash=(...values)=>createHash('sha256').update(values.join('|')).digest('hex');
  const state={};
  const events=createConversionState(state,hash,()=>{},()=>{},{now:()=>now});
  const facts=eventFacts(page,{source:'vc',medium:'referral',campaign:'human-voice',content:'vc-post-01'});
  events.add('article_view',facts);
  events.add('engaged_read',facts);
  assert.equal(events.confirm('commercial_inquiry','test','fixture-1',facts),true);
  assert.equal(events.confirm('purchase_confirmed','test','fixture-1'),true);
  assert.equal(events.confirm('purchase_confirmed','test','fixture-1'),false);
  now=Date.parse('2026-12-07T02:00Z');
  const windows=distributionWindows([published],events,now);
  assert.deepEqual(windows[0].posts[0].events,{article_view:1,engaged_read:1,commercial_inquiry:1,purchase_confirmed:1});
  assert.equal(windows[0].channels[0].goals,2);
  assert.equal(distributionWindows([post],events,now)[0].posts.length,0);
  const comparisons=searchComparisons({coverage:{startDate:'2026-06-11',endDate:'2026-12-07'},
    rows:[{date:'2026-11-24',clicks:1,impressions:10,ctr:0.1,position:2},{date:'2026-12-07',clicks:3,impressions:100,ctr:0.03,position:9},{date:'2026-12-06',clicks:1,impressions:10,ctr:0.1,position:2}]});
  assert.deepEqual(comparisons.map(x=>x.days),[7,30,90]);assert.equal(comparisons[0].current.clicks,4);
  assert.equal(comparisons[2].previous.impressions,null);
  assert.equal(comparisons[0].current.ctr,4/110);assert.equal(comparisons[0].current.position,920/110);
  const query={query:'example intent',impressions:100,clicks:1,ctr:.01,position:6};
  const signals=editorialSignals({queries:[query],entries:[{url:live+page,current:query,cluster:'AI Index',queries:[query]}]});
  assert.equal(signals.lowCtr.length,1);assert.equal(signals.near.length,1);
  assert.equal(signals.clusters[0].impressions,100);
  const report=weeklyGrowth({now,comparisons,signals,campaigns:[published],conversions:events,experiments:[]});
  assert.equal(report.commercial.inquiries,1);assert.equal(report.publications.length,1);
  assert.ok(report.recommendations.every(x=>x.priority&&x.goal&&x.evidence&&x.recheckOn));
  assert.throws(()=>research.add({kind:'probe',engine:'ChatGPT',question:'B01',model:'fixture',context:'fresh',evidence:'https://example.test/result',
    date:'2026-12-06',hasLink:true,cited:live+page,quote:'unchecked'},inventory));
  const observed=research.add({kind:'probe',engine:'ChatGPT',question:'B01',model:'fixture',context:'fresh',evidence:'https://example.test/result',
    date:'2026-12-06',hasLink:true,cited:live+page,brandMention:false},inventory);
  assert.equal(observed.hasLink,true);assert.equal(observed.brandMention,false);assert.equal(observed.quote,null);
  assert.equal(research.getWorkspace({entries:[],queries:[],candidates:[]}).visibility[0].citations,0);
  assert.equal(research.persistGrowth(null,{entries:[],queries:[],candidates:[]},events),'2026-12-06');
  assert.equal(research.loadGrowth('2026-12-06').commercial.inquiries,1);
  assert.equal(research.persistGrowth(null,{entries:[],queries:[],candidates:[]},events),null);
}finally{rmSync(scratch,{recursive:true,force:true});}
console.log('campaigns, search periods, confirmation deduplication, AI evidence and weekly growth report passed');
