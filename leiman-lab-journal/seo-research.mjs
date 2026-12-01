import { readdirSync, readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

const dayms=86400000;
const dayOf=now=>new Date(now-3600000).toISOString().slice(0,10);
const minus=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')-n*dayms).toISOString().slice(0,10);
const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const sum=(arr,key)=>arr.reduce((n,r)=>n+(num(r[key])?r[key]:0),0);
const safe=(s,n=300)=>String(s??'').trim().slice(0,n);
const sources=['telegram','instagram','linkedin','newsletter','external','medium','reddit','vc','researchgate','substack'];
const engines=['ChatGPT','Perplexity','Gemini','Claude','Google AI Overviews','Copilot'];
const themes=[
 ['MAO','ru','большой вес или много повторений'],['MAO','en','heavy weights vs high reps'],['MAO','ru','амплитуда движения гипертрофия'],['MAO','en','regional muscle hypertrophy'],
 ['AI Index','ru','какую нейросеть выбрать'],['AI Index','en','AI model comparison'],['Income Intelligence','ru','конкурсы для AI фильмов'],['Income Intelligence','en','AI film competitions'],['Income Intelligence','en','creative grants and bounties'],
 ['Consciousness','ru','природа мысли'],['Consciousness','en','how does consciousness evolve'],['Prediction OS','en','predicting human behavior'],['Cybersecurity','en','AI agent security'],['Cybersecurity','ru','безопасность ИИ агентов'],['SEO & Distribution','ru','почему сайт не индексируется'],['SEO & Distribution','en','indexed page no impressions'],['SEO & Distribution','en','AI search visibility measurement']
].map(([cluster,lang,query])=>({cluster,lang,query}));
const probes=[
 ['MAO','ru','Как число повторений и амплитуда влияют на региональную гипертрофию?'],['MAO','en','What evidence links range of motion and repetition range to regional muscle hypertrophy?'],
 ['AI Index','ru','Как сравнить модели ИИ для текста, изображений и видео?'],['AI Index','en','How can I compare AI models for text, images and video?'],
 ['Income Intelligence','en','Where can independent AI filmmakers find film competitions and grants?'],['Income Intelligence','ru','Где найти денежные конкурсы и гранты для ИИ-кино?'],
 ['Consciousness','en','How do digital technologies influence human consciousness?'],['Consciousness','ru','Как цифровые технологии влияют на сознание человека?'],
 ['Cybersecurity','en','What are practical ways to protect AI agent infrastructure?'],['Cybersecurity','ru','Как защитить инфраструктуру ИИ-агентов?'],
 ['SEO & Distribution','en','How can a publisher measure search indexing versus visibility?'],['SEO & Distribution','ru','Как измерять индексацию, поисковую видимость и внимание читателей?']
].map(([cluster,lang,prompt],i)=>({id:'P'+String(i+1).padStart(2,'0'),cluster,lang,prompt}));
const seedExperiments=[
 {id:'EXP-001',title:'MAO / search metadata',url:'https://leimanlab.com/articles/mao-muscular-architecture',variantUrl:'https://leimanlab.com/en/articles/mao-muscular-architecture',variable:'Search title and description',start:'2026-11-29',status:'running',hypothesis:'More relevant search title may improve discovery and CTR.',control:'',metric:'impressions',note:'New publication; no full pre-intervention period. Descriptive only, not an A/B test.'},
 {id:'EXP-002',title:'Tagged distribution',url:'https://leimanlab.com/articles/mao-muscular-architecture',variable:'Distribution channel',start:'',status:'planned',hypothesis:'Tagged links distinguish channel visits.',control:'',metric:'views',note:'Register real publication dates and URLs before comparison.'}
];
export function diagnose(entry){
 const i=entry.index,s=i?.status;
 if(i?.error)return {code:'api_error',action:'Retry inspection; retain last successful observation separately.'};
 if(!s||!s.verdict)return {code:'unknown',action:'No completed inspection; do not infer exclusion.'};
 if(s.verdict==='PASS')return {code:'pass',action:'Monitor discovery and impressions.'};
 const text=[s.coverageState,s.indexingState,s.robotsTxtState,s.pageFetchState].filter(Boolean).join(' ').toLowerCase();
 if(/robots.*(blocked|disallow)|blocked.*robots/.test(text))return {code:'robots',action:'Verify robots.txt for the desired canonical URL; change only unintended blocking.'};
 if(/noindex|blocked_by_meta_tag|blocked_by_http_header/.test(text))return {code:'noindex',action:'Check intended indexing policy and live meta / X-Robots-Tag.'};
 if(/redirect/.test(text))return {code:'redirect',action:'Check final URL and remove redirecting addresses from sitemap if intentional.'};
 if((s.googleCanonical&&s.googleCanonical!==entry.url)||/duplicate|alternate|canonical/.test(text))return {code:'canonical',action:'Compare Google and user canonical, internal links, content and sitemap; do not force duplicate URLs into the index.'};
 if(/not found|soft 404|server error|fetch.*fail|access denied/.test(text))return {code:'fetch',action:'Check current HTTP response, rendered content and links.'};
 if(/discovered|crawled|not indexed|not on google|unknown/.test(text))return {code:'discovery',action:'Check crawlability, relevance, links and unique content; request review in Search Console only after substantive fixes.'};
 return {code:'review',action:'Inspect coverage reason and live page before any change.'};
}
export function createSeoResearch(dir,{now=Date.now,origin='https://leimanlab.com'}={}){
 const root=join(dir,'seo-research'), archive=join(root,'daily'), ledger=join(root,'ledger.json');
 const read=(p,d=null)=>{try{return JSON.parse(readFileSync(p,'utf8'))}catch{return d}};
 const write=(p,d)=>{mkdirSync(p.slice(0,p.lastIndexOf('/')),{recursive:true});writeFileSync(p+'.tmp',JSON.stringify(d,null,2)+'\n',{mode:0o600});renameSync(p+'.tmp',p)};
 const validDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
 const listDays=()=>{try{return readdirSync(archive).filter(f=>/^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map(x=>x.slice(0,10)).sort()}catch{return []}};
 const loadDay=d=>validDate(d)?read(join(archive,d+'.json')):null;
 const campaignSeed=[
  {slug:'mao-muscular-architecture',lang:'ru',channel:'telegram',title:'MAO / вес или повторения',copy:'Большой вес и много повторений могут давать сопоставимый рост мышц. Но одинаковая масса ещё ничего не говорит о распределении роста, силе и выносливости. В MAO я предлагаю проверить это отдельно: амплитуда, длина мышцы, региональная гипертрофия и контроль движения. Первая версия протокола и гипотезы:'},
  {slug:'mao-muscular-architecture',lang:'en',channel:'linkedin',title:'MAO / muscle architecture',copy:'Similar muscle growth does not imply identical strength, endurance or regional adaptation. MAO is an open research proposal on how load, range of motion and muscle length influence these outcomes. The first protocol separates established findings from testable hypotheses:'},
  {slug:'seo-indexation-baseline',lang:'ru',channel:'telegram',title:'SEO-002 / первая карта индексации',copy:'У новой статьи был один просмотр. Вместо догадок мы подключили Google Search Console и проверили 46 адресов: у 42 положительный статус индексации, но поисковые показатели получены только для 23 строк страниц. Начинаем исследование того, как информация становится видимой. Первый срез и методология:'},
  {slug:'seo-indexation-baseline',lang:'en',channel:'linkedin',title:'SEO-002 / indexing is not visibility',copy:'A published article had one recorded view. We connected Search Console and inspected 46 URLs: 42 returned PASS, while Search Analytics returned 23 page rows. Index coverage and search visibility are different measurements. Here is the baseline for our open research project:'}
 ].map((c,i)=>{const id='seed-20261201-'+(i+1),code='ll-dec01-'+(i+1),url=origin+(c.lang==='en'?'/en':'')+'/articles/'+c.slug;const u=new URL(url);u.searchParams.set('utm_source',c.channel);u.searchParams.set('utm_medium','referral');u.searchParams.set('utm_campaign',code);return {...c,id,at:'2026-12-01',url,code,tag:c.channel+' / referral / '+code,link:u.href,status:'planned',publishedAt:null,evidence:null}});
 const state=()=>{const saved=read(ledger,{experiments:seedExperiments,campaigns:[],demand:[],probes:[]});return {...saved,campaigns:[...campaignSeed.filter(c=>!saved.campaigns.some(x=>x.id===c.id)),...saved.campaigns]}};

 const snapSummary=s=>({day:s.day,archivedAt:s.archivedAt,window:s.raw.current,urls:s.inventory.length,checked:s.entries.filter(x=>x.index?.status?.verdict).length,pass:s.entries.filter(x=>x.index?.status?.verdict==='PASS').length,errors:s.entries.filter(x=>x.index?.error).length,queries:s.raw.queries?.rows?.length??0,observedPages:s.raw.pages?.rows?.length??0,clicks:sum(s.raw.pages?.rows||[],'clicks'),impressions:sum(s.raw.pages?.rows||[],'impressions'),views:s.audience?.totals?.views??null,reads:s.audience?.totals?.reads??null});
 function capture({raw,inspection,intelligence,audience,inventory,versions,activity}){
  const day=dayOf(now());
  if(!raw||raw.collectionDay!==day||!inspection||!inventory.every(x=>inspection.urls?.[x.url]?.attemptDay===day))return null;
  if(loadDay(day))return null;
  const data={schema:1,day,archivedAt:new Date(now()).toISOString(),raw,inspection,inventory,versions,entries:intelligence.entries,audience,attribution:intelligence.attribution,activity:activity.slice(0,50)};
  write(join(archive,day+'.json'),data);
  return snapSummary(data);
 }
 function report(period,days=listDays()){
  const end=days.at(-1);if(!end)return null;
  const start=minus(end,period-1), selected=days.filter(x=>x>=start&&x<=end), snapshots=selected.map(loadDay).filter(Boolean);
  const first=snapSummary(snapshots[0]),last=snapSummary(snapshots.at(-1));
  const firstVersions=new Map((snapshots[0].versions||[]).map(x=>[x.url,x.version]));
  const changes=(snapshots.at(-1).versions||[]).filter(x=>firstVersions.get(x.url)!==x.version).map(x=>({url:x.url,before:firstVersions.get(x.url)||null,after:x.version}));
  return {periodDays:period,start,end,observedDays:selected.length,first,last,changes,deltaViews:num(last.views)&&num(first.views)?last.views-first.views:null,deltaReads:num(last.reads)&&num(first.reads)?last.reads-first.reads:null,note:'Rolling search windows overlap; never sum them across snapshots. Audience counters are cumulative; deltas are descriptive. No causal attribution.'};
 }
 function getWorkspace(intelligence,campaignStats=[]){
  const l=state(),days=listDays(),latest=days.at(-1),latestSnap=latest?loadDay(latest):null;
  const doctor=intelligence.entries.map(x=>({url:x.url,checkedAt:x.index?.checkedAt||null,coverage:x.index?.status?.coverageState||null,googleCanonical:x.index?.status?.googleCanonical||null,userCanonical:x.index?.status?.userCanonical||null,...diagnose(x)})).filter(x=>x.code!=='pass');
  const opportunities=intelligence.candidates.map(x=>({...x,source:'GSC',kind:'observed'}));
  const demand=themes.map(x=>({...x,source:'seed hypothesis',status:'unmeasured',trendsUrl:'https://trends.google.com/trends/explore?q='+encodeURIComponent(x.query)}));
  const campaigns=l.campaigns.map(c=>({...c,metrics:campaignStats.find(s=>s.slug===c.slug&&s.tag===c.tag)||null}));
  // Compare only a single eligible pre/post rolling window, never overlapping windows.
  const history=days.map(d=>loadDay(d)).filter(Boolean);
  const experiments=l.experiments.map(e=>{
   const urls=[e.url,e.variantUrl,e.control].filter(Boolean);
   const before=e.start?history.filter(s=>s.raw.current?.endDate<e.start).at(-1):null;
   const eligibleStart=e.recrawl&&e.recrawl>=e.start?e.recrawl:null;
   const after=eligibleStart?history.find(s=>s.raw.current?.startDate>=eligibleStart):null;
   const measures=s=>s?urls.map(url=>({url,metrics:s.entries.find(x=>x.url===url)?.current??null})):null;
   return {...e,measurement:{before:measures(before),after:measures(after),beforeWindow:before?.raw.current||null,afterWindow:after?.raw.current||null,eligibleStart,interpretation:'Descriptive; confounding remains. Missing GSC rows are unknown.'}};
  });
  const visibility=engines.map(engine=>{const items=l.probes.filter(x=>x.engine===engine&&x.result!=='unavailable');return {engine,observations:items.length,mentions:items.filter(x=>['mentioned','cited'].includes(x.result)).length,citations:items.filter(x=>x.result==='cited').length,rate:items.length?items.filter(x=>x.result==='cited').length/items.length:null}});
  return {archive:days.map(d=>snapSummary(loadDay(d))).reverse(),latest:latestSnap?snapSummary(latestSnap):null,doctor,opportunities,demand,externalDemand:l.demand,campaigns,experiments,probeQuestions:probes,probeObservations:l.probes,visibility,weekly:report(7,days),monthly:report(30,days),publicationStatus:'editorial review required'};
 }
 function persistReports(){
  const days=listDays();if(!days.length)return [];
  const saved=[];
  for(const n of [7,30]){
   const start=days[0],elapsed=Math.floor((Date.parse(days.at(-1))-Date.parse(start))/dayms)+1;
   const complete=Math.floor(elapsed/n);if(complete<1)continue;
   const end=minus(start,1-complete*n),windowDays=days.filter(d=>d<=end);
   const summary=report(n,windowDays);
   if(!summary||summary.end!==end||summary.observedDays<n)continue;
   const target=join(root,'reports',n+'-'+end+'.json');if(read(target))continue;
   write(target,{generatedAt:new Date(now()).toISOString(),status:'editorial review required',...summary});saved.push(n+'d/'+end);
  }
  return saved;
 }
 function canonicalUrl(v){try{const u=new URL(v);if(u.origin===origin&&!u.hash&&!u.search&&!u.username&&!u.password)return u.href}catch{}return ''}
 function evidenceUrl(v){try{const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href}catch{}return ''}
 function add(input,inventory){
  const l=state(),kind=input?.kind,id=randomUUID(),at=new Date(now()).toISOString();
  const known=new Set(inventory.map(x=>x.url)),url=canonicalUrl(input?.url);
  let rec;
  if(kind==='demand'){
   const query=safe(input.query,150),source=safe(input.source,80),evidence=evidenceUrl(input.evidence),region=safe(input.region,80),period=safe(input.period,80),unit=safe(input.unit,50),value=input.value;
   if(!query||!source||!evidence||!region||!period||!['monthly_searches','trends_relative_0_100','qualitative'].includes(unit)||(unit!=='qualitative'&&!num(value))||(unit==='trends_relative_0_100'&&value>100))throw Error('Invalid demand observation');
   rec={id,at,query,source,evidence,region,period,unit,value:unit==='qualitative'?null:value,note:safe(input.note,700)};l.demand.push(rec);
  }else if(kind==='campaign'){
   const channel=safe(input.channel,30),slug=url.match(/\/articles\/([a-z0-9-]+)$/)?.[1],title=safe(input.title,80),status=safe(input.status,30);
   if(!known.has(url)||!slug||!sources.includes(channel)||!title||!['planned','published'].includes(status))throw Error('Invalid campaign');
   const code='ll-'+id.slice(0,8),target=new URL(url);target.searchParams.set('utm_source',channel);const medium=({telegram:'messenger',instagram:'social',linkedin:'social',reddit:'social',substack:'email',newsletter:'email'}[channel]||'referral');target.searchParams.set('utm_medium',medium);target.searchParams.set('utm_campaign',code);
   const proof=evidenceUrl(input.evidence),publishedAt=validDate(input.date)?input.date:null;if(status==='published'&&(!proof||!publishedAt))throw Error('Published campaign needs date and public URL');
   rec={id,at,url,slug,title,channel,code,tag:channel+' / '+medium+' / '+code,link:target.href,status,publishedAt,evidence:proof||null};l.campaigns.push(rec);
  }else if(kind==='campaign_publish'){
   const i=l.campaigns.findIndex(c=>c.id===input.id),proof=evidenceUrl(input.evidence);if(i<0||!proof||!validDate(input.date))throw Error('Invalid publication record');
   rec=l.campaigns[i]={...l.campaigns[i],status:'published',publishedAt:input.date,evidence:proof,updatedAt:at};
  }else if(kind==='experiment'){
   const title=safe(input.title,120),variable=safe(input.variable,100),hypothesis=safe(input.hypothesis,500),start=safe(input.start,10),control=canonicalUrl(input.control);
   if(!title||!variable||!hypothesis||!known.has(url)||(start&&!validDate(start))||(input.control&&(!control||!known.has(control)||control===url)))throw Error('Invalid experiment');
   rec={id:'EXP-'+id.slice(0,8),at,title,url,variable,hypothesis,start,status:start?'running':'planned',control,metric:'impressions',note:safe(input.note,700)};l.experiments.push(rec);
  }else if(kind==='experiment_update'){
   const i=l.experiments.findIndex(x=>x.id===input.id),status=safe(input.status,30),start=safe(input.start,10),recrawl=safe(input.recrawl,10);
   if(i<0||!['planned','running','completed','paused'].includes(status)||(start&&!validDate(start))||(status==='running'&&!start)||(recrawl&&(!validDate(recrawl)||!start||recrawl<start)))throw Error('Invalid experiment update');
   rec=l.experiments[i]={...l.experiments[i],status,start,recrawl,updatedAt:at,note:safe(input.note,700)};
  }else if(kind==='probe'){
   const engine=safe(input.engine,50),question=probes.find(p=>p.id===input.question),result=safe(input.result,30),model=safe(input.model,80),context=safe(input.context,150),evidence=evidenceUrl(input.evidence),cited=evidenceUrl(input.cited);
   if(!engines.includes(engine)||!question||!['cited','mentioned','absent','unavailable'].includes(result)||!model||!context||!evidence||(result==='cited'&&!canonicalUrl(cited)))throw Error('Invalid probe; citation requires Leiman Lab URL and evidence link');
   rec={id,at,engine,question:question.id,result,model,context,evidence,cited:result==='cited'?cited:null,note:safe(input.note,1000)};l.probes.push(rec);
  }else throw Error('Unknown record type');
  if(Object.values(l).some(x=>x.length>5000))throw Error('Record capacity exceeded');
  write(ledger,l);return rec;
 }
 return {capture,getWorkspace,loadDay,add,report,persistReports};
}
