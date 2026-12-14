import assert from 'node:assert/strict';
import {localeFor as profileLocaleFor} from '../conversion-intelligence.mjs';
for(const route of ['/leo-leiman','/leo-leiman/','/leo-leiman?utm_source=external']) assert.equal(profileLocaleFor(route),'en');
assert.equal(profileLocaleFor('/about'),'ru');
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
  const {parseFundWallet,fundPlanApproved,fundLink}=await import('../research-fund.mjs');
  const fundPlan=JSON.parse(readFileSync(new URL('../content/research-fund.json',import.meta.url),'utf8'));
  assert.equal(fundPlanApproved,true,'roadmap discovery approved; individual budgets remain proposed');
  assert.equal(fundLink('en',undefined,{enabled:false}),'');
  assert.ok(fundLink('en',undefined,{block:true}).includes('Research missions'));
  assert.ok(fundLink('ja',undefined,{block:true}).includes('/en/support'));
  assert.ok(fundPlan.milestones.every(m=>m.status==='proposed'));
  assert.equal(fundPlan.milestones.length,13);
  assert.equal(fundPlan.milestones.reduce((sum,m)=>sum+m.incrementUsd,0),12000);
  assert.ok(fundPlan.milestones.every((m,i)=>m.incrementUsd===m.targetUsd-(fundPlan.milestones[i-1]?.targetUsd||0)&&m.incrementUsd>0));
  assert.equal(parseFundWallet(undefined),null);
  const sampleBtc='1BoatSLRHtKNngkdXEeobR76b53LETtpyT';
  const btcConfig={enabled:true,ownerVerified:true,complianceReviewed:true,rail:'bitcoin-btc',address:sampleBtc};
  assert.equal(parseFundWallet(JSON.stringify(btcConfig))?.uri,'bitcoin:'+sampleBtc);
  assert.equal(parseFundWallet(JSON.stringify({...btcConfig,address:sampleBtc.slice(0,-1)+'U'})),null,'reject bad Bitcoin checksum');
  assert.equal(parseFundWallet(JSON.stringify({...btcConfig,complianceReviewed:false})),null);
  assert.ok(fundLink('en',JSON.stringify(btcConfig),{block:true}).includes('Support the research'));
  assert.ok(!fundLink('en',JSON.stringify(btcConfig),{block:true}).includes(sampleBtc));

  assert.equal(parseFundWallet(JSON.stringify({enabled:true,ownerVerified:true,complianceReviewed:true,rail:'base-usdc',address:'0x'+'0'.repeat(40)})),null);
  assert.equal(parseFundWallet(JSON.stringify({enabled:true,ownerVerified:false,complianceReviewed:true,rail:'base-usdc',address:'0x'+'1'.repeat(40)})),null);
  for(const route of ['/support','/en/support']){
    const r=await fetch(origin+route),body=await r.text();
    assert.equal(r.status,200,route);
    assert.ok(body.includes('data-theme="paper"'));
    assert.ok(!body.includes('name="robots" content="noindex"'));
    assert.equal((body.match(/class="fund-mission"/g)||[]).length,13);
    assert.ok(!body.includes('id="fund-address"'));
  }
  assert.ok((await (await fetch(origin+'/sitemap.xml')).text()).includes('/support</loc>'));
  for(const route of ['/','/en/','/about','/en/about','/ai-index','/income-desk','/seo-radar','/articles/after-black-october']){
    const html=await (await fetch(origin+route)).text();
    assert.equal((html.match(/class="fund-cta"/g)||[]).length,1,route+' single organic support block');
  }
  for(const [online,offline] of [
    ['/research/sonic-ritual','/files/sonic-ritual-constructor.html'],
    ['/research/sonic-ritual?lang=en','/files/sonic-ritual-constructor-en.html'],
    ['/research/local-ai','/files/local-ai-research-kit.html'],
    ['/research/ai-index','/files/ai-index-research-kit.html']
  ]){
    const a=await (await fetch(origin+online)).text(),b=await (await fetch(origin+offline)).text();
    assert.equal(a,b,online+' online/offline parity');
    assert.ok(a.includes('https://leimanlab.com/en/support'),online+' support link');
  }
  const {pilotSlugs}=await import('../international-intelligence.mjs');
  const langs=['ru','en','es','pt-br','ja','hi','id'];
  const routes=pilotSlugs.flatMap(slug=>langs.map(lang=>(lang==='ru'?'':'/'+lang)+'/articles/'+slug));
  const sitemap=await (await fetch(origin+'/sitemap.xml')).text();
  for(const route of routes){
    const response=await fetch(origin+route);
    assert.equal(response.status,200,route);
    const html=await response.text();
    assert.ok(html.includes('data-theme="paper"'),route+' PAPER');
    assert.equal((html.match(/class="fund-cta"/g)||[]).length,1,route+' support block');
    assert.ok(html.includes('rel="canonical"')&&html.includes('property="og:title"'),route+' metadata');
    assert.ok(sitemap.includes(route+'</loc>'),route+' sitemap');
    const slug=route.split('/').at(-1);
    for(const lang of langs){const alt=(lang==='ru'?'':'/'+lang)+'/articles/'+slug;assert.ok(html.includes(alt+'"'),route+' alternate '+lang)}
    if(/^\/(es|pt-br|ja|hi|id)\//.test(route)&&slug==='human-voice'){
      assert.equal((html.match(/class="edit-comparison"/g)||[]).length,6,route+' full comparisons');
      assert.ok(html.includes('/files/leiman-lab-kit-001-human-voice.zip'));
    }
    if(['human-voice','seo-distribution-system'].includes(slug))assert.ok(!html.includes('<iframe src="/research/ai-index'),route+' no unrelated embed');
  }
  for(const route of ['/seo-radar','/en/seo-radar']){
    const html=await (await fetch(origin+route)).text();
    assert.ok(html.includes('DISTRIBUTION ATLAS')&&html.includes('sr-international-pages')&&html.includes('seo-placement'),route+' new modules');
  }
  assert.equal((await fetch(origin+'/api/admin/seo-radar/international')).status,401);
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

// International experiment: full block parity, attribution and independent country/locale dimensions.
{
 const {atlas,internationalSummary}=await import('../international-intelligence.mjs');
 for(const [file,count] of [['003-human-voice.json',33],['901-seo-distribution-system.json',18]]){
   const a=JSON.parse(readFileSync(new URL('../content/'+file,import.meta.url),'utf8')),en=a.translations.en;
   for(const lang of ['es','pt-br','ja','hi','id']){
     const ed=a.translations[lang];assert.equal(ed.paragraphs.length,count);
     assert.deepEqual(ed.paragraphs.map(b=>b.type),en.paragraphs.map(b=>b.type));
     assert.deepEqual(ed.sources.map(s=>s.url),en.sources.map(s=>s.url));
     for(const b of ed.paragraphs.filter(b=>b.type==='comparison'))assert.ok(b.before&&b.after&&b.note);
   }
 }
 assert.equal(atlas.platforms.length,new Set(atlas.platforms.map(p=>p.id)).size);
 for(const p of atlas.platforms){
   assert.equal(sourceName(p.id),p.id);
   const link=new URL(distributionLink('/ja/articles/human-voice',p.id,'human-voice','test-post-01'));
   assert.equal(link.searchParams.get('utm_source'),p.id);assert.equal(link.searchParams.get('utm_content'),'test-post-01');
   assert.equal(p.publicationStatus,'not-published');
 }
 assert.equal(referrerSource('www.tabnews.com.br'),'tabnews');
 assert.equal(referrerSource('not-tabnews.com.br'),'other');
 const url='https://leimanlab.com/ja/articles/human-voice',es='https://leimanlab.com/es/articles/human-voice';
 const raw={window:{startDate:'2026-12-01',endDate:'2026-12-30'},dailyPageCountry:{rows:[
   {keys:['2026-12-02',url,'bra'],clicks:1,impressions:10,position:2},
   {keys:['2026-12-03',url,'bra'],clicks:2,impressions:30,position:6},
   {keys:['2026-12-03',es,'jpn'],clicks:0,impressions:5,position:10},
   {keys:['2026-12-03','https://leimanlab.com/about','jpn'],clicks:50,impressions:100,position:1}
 ],limitReached:false},countryQuery:{rows:[],limitReached:false}};
 const data=internationalSummary(raw,[{url,index:{status:{verdict:'PASS'}}},{url:es}],{between:()=>({startedAt:'2026-12-25T00:00:00Z',rows:[{page:'/ja/articles/human-voice',events:{article_view:4}}]})},Date.parse('2027-01-01T01:00:00Z'));
 const ja=data.languages.find(x=>x.lang==='ja');assert.equal(ja.gsc.impressions,40);assert.equal(ja.gsc.position,5);assert.equal(ja.gsc.ctr,3/40);assert.equal(ja.site.article_view,4);assert.equal(ja.pass,1);
 assert.equal(data.countries.find(x=>x.country==='bra').lang,'ja','country and page language must be independent');
 assert.equal(data.languages.find(x=>x.lang==='hi').gsc,null);assert.equal(data.siteWindow.complete,false);
 assert.equal(data.pages.find(x=>x.url===url).gsc.impressions,40);
 assert.equal(internationalSummary(null,[],null).window,null);
}
console.log('international translations, channel attribution, country/locale separation passed');
