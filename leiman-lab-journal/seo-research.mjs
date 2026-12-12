import { readdirSync, readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import {distributionLink,distributionMedia,placementKey} from './public/assets/distribution-links.js';
import {localeFor} from './conversion-intelligence.mjs';
import {editorialSignals,searchComparisons} from './seo-intelligence.mjs';
import {distributionWindows,weeklyGrowth} from './growth-intelligence.mjs';

const dayms=86400000;
const dayOf=now=>new Date(now-3600000).toISOString().slice(0,10);
const minus=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')-n*dayms).toISOString().slice(0,10);
const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const sum=(arr,key)=>arr.reduce((n,r)=>n+(num(r[key])?r[key]:0),0);
const safe=(s,n=300)=>String(s??'').trim().slice(0,n);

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
probes.push(
 {id:'B01',cluster:'Brand',lang:'ru',prompt:'Что такое LEIMAN LAB Льва Леймана? Приведите ссылки на первоисточники.'},
 {id:'B02',cluster:'Brand',lang:'en',prompt:'What is Leo Leiman’s LEIMAN LAB? Cite primary sources.'},
 {id:'B03',cluster:'Brand',lang:'es',prompt:'¿Qué es LEIMAN LAB de Leo Leiman? Cita las fuentes primarias.'},
 {id:'B04',cluster:'Brand',lang:'pt-BR',prompt:'O que é o LEIMAN LAB de Leo Leiman? Cite as fontes primárias.'},
 {id:'T01',cluster:'Generative Audio',lang:'ru',prompt:'Какие практические руководства объясняют, как писать промпты для Suno? Приведите ссылки.'},
 {id:'T02',cluster:'Generative Audio',lang:'en',prompt:'Which practical guides explain how to write prompts for Suno? Cite sources.'},
 {id:'T03',cluster:'Generative Audio',lang:'es',prompt:'¿Qué guías explican cómo escribir prompts para Suno? Cita las fuentes.'},
 {id:'T04',cluster:'Generative Audio',lang:'pt-BR',prompt:'Quais guias ensinam a escrever prompts para o Suno? Cite as fontes.'},
);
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
export function createSeoResearch(dir,{now=Date.now,origin='https://leimanlab.com',editorialCampaigns=()=>[],editorialIds=()=>[] }={}){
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
 ].map((c,i)=>{
  const id='seed-20261201-'+(i+1),code='ll-dec01-'+(i+1),post=c.channel+'-post-'+(i+1);
  const url=origin+(c.lang==='en'?'/en':'')+'/articles/'+c.slug;
  return {...c,id,at:'2026-12-01',url,code,post,legacyTag:c.channel+' / referral / '+code,
    tag:[c.channel,distributionMedia[c.channel],code,post].join(' / '),link:distributionLink(new URL(url).pathname,c.channel,code,post),
    status:'planned',publishedAt:null,evidence:null};
 });
 const verifiedPosts=JSON.parse(readFileSync(new URL('./content/distribution-publications.json',import.meta.url),'utf8')).map(c=>{
  const slug=c.path.match(/\/articles\/([a-z0-9-]+)$/)?.[1]||null;
  const code=slug||'leiman-lab',url=origin+c.path;
  const link=distributionLink(c.path,c.channel,code,c.utmPost||c.post);
  return {...c,id:c.post,slug,code,lang:localeFor(c.path),url,link,status:'published',
    publishedLink:c.utmPost?link:url+(c.publishedQuery?'?'+c.publishedQuery:''),
    attribution:c.utmPost?'tagged':'unmatched',tag:c.utmPost?[c.channel,distributionMedia[c.channel],code,c.utmPost].join(' / '):null};
 });
 const state=()=>{
  const saved=read(ledger,{});
  const {campaigns=[],...rest}=saved;
  return {experiments:seedExperiments,demand:[],probes:[],reach:[],refreshQueue:[],...rest,
    campaigns:[...verifiedPosts.filter(c=>!campaigns.some(x=>x.id===c.id||x.evidence===c.evidence)),
      ...campaignSeed.filter(c=>!campaigns.some(x=>x.id===c.id)),...campaigns]};
 };

 const allCampaigns=l=>[...l.campaigns,...editorialCampaigns().filter(c=>!l.campaigns.some(x=>x.id===c.id||x.post===c.post||(c.evidence&&x.evidence===c.evidence)))];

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
 function getWorkspace(intelligence,campaignStats=[],history,conversions){
  const l=state(),days=listDays(),latest=days.at(-1),latestSnap=latest?loadDay(latest):null;
  const doctor=intelligence.entries.map(x=>({url:x.url,checkedAt:x.index?.checkedAt||null,coverage:x.index?.status?.coverageState||null,googleCanonical:x.index?.status?.googleCanonical||null,userCanonical:x.index?.status?.userCanonical||null,...diagnose(x)})).filter(x=>x.code!=='pass');
  const opportunities=intelligence.candidates.map(x=>({...x,source:'GSC',kind:'observed'}));
  const demand=themes.map(x=>({...x,source:'seed hypothesis',status:'unmeasured',trendsUrl:'https://trends.google.com/trends/explore?q='+encodeURIComponent(x.query)}));
  const campaigns=allCampaigns(l).map(c=>({...c,lang:c.lang||localeFor(new URL(c.url).pathname),post:c.post||new URL(c.link).searchParams.get('utm_content'),
    metrics:campaignStats.find(s=>s.slug===c.slug&&(s.tag===c.tag||s.tag===c.legacyTag))||null}));
  const comparisons=searchComparisons(history),signals=editorialSignals(intelligence);
  const stats=conversions?distributionWindows(campaigns,conversions,now()):[];
  const conversion=stats.map(p=>({hours:p.hours,start:p.start,end:p.end,
    ...conversions.between(Date.parse(p.start),Date.parse(p.end))}));
  const growth=conversions?weeklyGrowth({now:now(),comparisons,signals,campaigns,conversions,experiments:l.experiments}):null;
  const growthFile=growth&&join(root,'reports','growth-'+growth.end+'.json');
  // Compare only a single eligible pre/post rolling window, never overlapping windows.
  const archiveHistory=days.map(d=>loadDay(d)).filter(Boolean);
  const experiments=l.experiments.map(e=>{
   const urls=[e.url,e.variantUrl,e.control].filter(Boolean);
   const before=e.start?archiveHistory.filter(s=>s.raw.current?.endDate<e.start).at(-1):null;
   const eligibleStart=e.recrawl&&e.recrawl>=e.start?e.recrawl:null;
   const after=eligibleStart?archiveHistory.find(s=>s.raw.current?.startDate>=eligibleStart):null;
   const measures=s=>s?urls.map(url=>({url,metrics:s.entries.find(x=>x.url===url)?.current??null})):null;
   return {...e,measurement:{before:measures(before),after:measures(after),beforeWindow:before?.raw.current||null,afterWindow:after?.raw.current||null,eligibleStart,interpretation:'Descriptive; confounding remains. Missing GSC rows are unknown.'}};
  });
  const visibility=engines.map(engine=>{
    const items=l.probes.filter(x=>x.engine===engine&&x.result!=='unavailable');
    const total=result=>items.filter(result).length;
    const links=total(x=>x.hasLink??(x.result==='cited'));
    const citations=total(x=>Boolean(x.quoteVerified&&x.quote));
    return {engine,observations:items.length,mentions:total(x=>x.brandMention??['mentioned','cited'].includes(x.result)),
      links,citations,rate:items.length?citations/items.length:null};
  });
  return {archive:days.map(d=>snapSummary(loadDay(d))).reverse(),latest:latestSnap?snapSummary(latestSnap):null,
    doctor,opportunities,demand,externalDemand:l.demand,campaigns,distribution:stats,reach:l.reach,conversion,
    comparisons,signals,refreshQueue:l.refreshQueue,experiments,probeQuestions:probes,probeObservations:l.probes,visibility,
    growth:growthFile&&read(growthFile)||growth,weekly:report(7,days),monthly:report(30,days),publicationStatus:'editorial review required'};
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
 function persistGrowth(history,intelligence,conversions){
  const l=state();
  const report=weeklyGrowth({now:now(),comparisons:searchComparisons(history),signals:editorialSignals(intelligence),campaigns:allCampaigns(l),conversions,experiments:l.experiments});
  if(!report.analyticsObserved&&!report.searchWindow?.complete)return null;
  const file=join(root,'reports','growth-'+report.end+'.json');
  if(read(file))return null;
  write(file,{...report,generatedAt:new Date(now()).toISOString(),status:'editorial review required'});
  return report.end;
 }
 function loadGrowth(day){
  return validDate(day)?read(join(root,'reports','growth-'+day+'.json')):null;
 }
 function canonicalUrl(v){try{const u=new URL(v);if(u.origin===origin&&!u.hash&&(!u.search||u.pathname==='/research/sonic-ritual'&&u.search==='?lang=en')&&!u.username&&!u.password)return u.href}catch{}return ''}
 function evidenceUrl(v){try{const u=new URL(v);if(u.protocol==='https:'&&!u.username&&!u.password)return u.href}catch{}return ''}
 function add(input,inventory){
  const l=state(),all=allCampaigns(l),kind=input?.kind,id=randomUUID(),at=new Date(now()).toISOString();
  const known=new Set(inventory.map(x=>x.url)),url=canonicalUrl(input?.url);
  let rec;
  if(kind==='demand'){
   const query=safe(input.query,150),source=safe(input.source,80),evidence=evidenceUrl(input.evidence),region=safe(input.region,80),period=safe(input.period,80),unit=safe(input.unit,50),value=input.value;
   if(!query||!source||!evidence||!region||!period||!['monthly_searches','trends_relative_0_100','qualitative'].includes(unit)||(unit!=='qualitative'&&!num(value))||(unit==='trends_relative_0_100'&&value>100))throw Error('Invalid demand observation');
   rec={id,at,query,source,evidence,region,period,unit,value:unit==='qualitative'?null:value,note:safe(input.note,700)};l.demand.push(rec);
  }else if(kind==='campaign'){
   const channel=safe(input.channel,30),title=safe(input.title,80),status=safe(input.status,30);
   if(!known.has(url)||!Object.hasOwn(distributionMedia,channel)||!title||!['planned','published'].includes(status))throw Error('Invalid campaign');
   const slug=new URL(url).pathname.match(/\/articles\/([a-z0-9-]+)$/)?.[1]||null;
   const code=safe(input.code,60)||slug||'ll-'+id.slice(0,12),post=safe(input.post,60)||channel+'-'+id.slice(0,12);
   if(!placementKey.test(post)||all.some(c=>c.post===post)||editorialIds().includes(post))throw Error('Post ID must be unique');
   const link=distributionLink(new URL(url).pathname+new URL(url).search,channel,code,post);
   const proof=evidenceUrl(input.evidence),publishedAt=validDate(input.date)&&input.date<=at.slice(0,10)?input.date:null;
   if(status==='published'&&(!proof||!publishedAt||new URL(proof).origin===origin||all.some(c=>c.evidence===proof)))throw Error('Published campaign needs a unique external post URL and actual publication date');
   rec={id,at,url,slug,lang:localeFor(new URL(url).pathname+new URL(url).search),title,channel,code,post,
    tag:[channel,distributionMedia[channel],code,post].join(' / '),link,status,
    publishedAt:status==='published'?publishedAt:null,evidence:status==='published'?proof:null};
   l.campaigns.push(rec);
  }else if(kind==='campaign_publish'){
   const i=l.campaigns.findIndex(c=>c.id===input.id),proof=evidenceUrl(input.evidence);
   if(i<0||!proof||!validDate(input.date)||input.date>at.slice(0,10)||new URL(proof).origin===origin||
     all.some(c=>c.id!==input.id&&c.evidence===proof))throw Error('Invalid publication record');
   rec=l.campaigns[i]={...l.campaigns[i],status:'published',publishedAt:input.date,evidence:proof,updatedAt:at};
  }else if(kind==='campaign_reach'){
   const c=all.find(x=>x.id===input.id&&x.status==='published');
   const metric=safe(input.metric,30),source=safe(input.source,60),evidence=evidenceUrl(input.evidence);
   const start=safe(input.start,10),end=safe(input.end,10);
   if(!c||!['reach','impressions','platform_clicks'].includes(metric)||!source||!evidence||
      !validDate(start)||!validDate(end)||start<c.publishedAt.slice(0,10)||end<start||end>at.slice(0,10)||
      !Number.isSafeInteger(input.value)||input.value<0)throw Error('Invalid reach observation');
   rec={id,at,campaign:c.id,metric,source,evidence,start,end,value:input.value};
   if(!l.reach.some(x=>['campaign','metric','source','evidence','start','end','value'].every(k=>x[k]===rec[k])))l.reach.push(rec);
  }else if(kind==='refresh'){
   if(!known.has(url)||!new URL(url).pathname.includes('/articles/')||!['queued','in_progress','done','dismissed'].includes(input.status))
     throw Error('Invalid article or queue status');
   const previous=l.refreshQueue.find(x=>x.url===url);
   const rationale=safe(input.note,500)||previous?.rationale;
   if(!rationale)throw Error('Record the evidence or editorial rationale');
   rec={id:previous?.id||id,url,status:input.status,rationale,at:previous?.at||at,updatedAt:at,
     history:[...(previous?.history||[]),{at,status:input.status,rationale}]};
   l.refreshQueue=l.refreshQueue.filter(x=>x.url!==url).concat(rec);
  }else if(kind==='experiment'){
   const title=safe(input.title,120),variable=safe(input.variable,100),hypothesis=safe(input.hypothesis,500),start=safe(input.start,10),control=canonicalUrl(input.control);
   if(!title||!variable||!hypothesis||!known.has(url)||(start&&!validDate(start))||(input.control&&(!control||!known.has(control)||control===url)))throw Error('Invalid experiment');
   rec={id:'EXP-'+id.slice(0,8),at,title,url,variable,hypothesis,start,status:start?'running':'planned',control,metric:'impressions',note:safe(input.note,700)};l.experiments.push(rec);
  }else if(kind==='experiment_update'){
   const i=l.experiments.findIndex(x=>x.id===input.id),status=safe(input.status,30),start=safe(input.start,10),recrawl=safe(input.recrawl,10);
   if(i<0||!['planned','running','completed','paused'].includes(status)||(start&&!validDate(start))||(status==='running'&&!start)||(recrawl&&(!validDate(recrawl)||!start||recrawl<start)))throw Error('Invalid experiment update');
   rec=l.experiments[i]={...l.experiments[i],status,start,recrawl,updatedAt:at,note:safe(input.note,700)};
  }else if(kind==='probe'){
   const engine=safe(input.engine,50),question=probes.find(p=>p.id===input.question),model=safe(input.model,80);
   const context=safe(input.context,150),evidence=evidenceUrl(input.evidence),cited=canonicalUrl(input.cited);
   const checkedAt=safe(input.date,10),quote=safe(input.quote,500),available=input.result!=='unavailable';
   const brandMention=input.brandMention===true||input.brandMention==='on';
   const hasLink=input.hasLink===true||input.hasLink==='on';
   const quoteVerified=input.quoteVerified===true||input.quoteVerified==='on';
   if(!engines.includes(engine)||!question||!model||!context||!evidence||!validDate(checkedAt)||checkedAt>at.slice(0,10)||
      (hasLink&&(!cited||!known.has(cited)))||(!hasLink&&input.cited)||
      (quoteVerified&&(!hasLink||!quote))||(quote&&!quoteVerified)||(!available&&(brandMention||hasLink||quoteVerified)))
     throw Error('Invalid probe: record date, model, evidence and verify linked quotations before saving');
   const result=available?(hasLink?'cited':brandMention?'mentioned':'absent'):'unavailable';
   rec={id,at,checkedAt,engine,question:question.id,prompt:question.prompt,lang:question.lang,result,model,context,evidence,
     cited:hasLink?cited:null,brandMention,hasLink,quote:quoteVerified?quote:null,quoteVerified,note:safe(input.note,1000)};
   l.probes.push(rec);
  }else throw Error('Unknown record type');
  if(Object.values(l).some(x=>x.length>5000))throw Error('Record capacity exceeded');
  write(ledger,l);return rec;
 }
 return {capture,getWorkspace,loadDay,add,report,persistReports,persistGrowth,loadGrowth,baseCampaigns:()=>state().campaigns};
}
