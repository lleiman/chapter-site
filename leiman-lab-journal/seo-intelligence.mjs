// Derive editorial candidates from observed GSC signals, not estimated market search volume.
const validMetric = row => row && Number.isFinite(row.impressions) && row.impressions >= 0 && Number.isFinite(row.clicks) && row.clicks >= 0 && Number.isFinite(row.position) && Number.isFinite(row.ctr);
const rowsOf = x => (x?.rows ?? []).filter(validMetric);
export function buildIntelligence(snapshot, inventory, inspection, attribution) {
  const map=new Map(inventory.map(x=>[x.url,x]));
  const pages=new Map(rowsOf(snapshot?.pages).map(x=>[x.keys[0],x]));
  const old=new Map(rowsOf(snapshot?.oldPages).map(x=>[x.keys[0],x]));
  const queries=rowsOf(snapshot?.queries).filter(x=>typeof x.keys?.[0]==='string');
  const pairs=rowsOf(snapshot?.pairs).filter(x=>map.has(x.keys?.[0]) && typeof x.keys?.[1]==='string');
  const byUrl=new Map();
  for(const p of pairs){const a=byUrl.get(p.keys[0])||[];a.push({query:p.keys[1],clicks:p.clicks,impressions:p.impressions,ctr:p.ctr,position:p.position});byUrl.set(p.keys[0],a)}
  const metric=x=>x?{clicks:x.clicks,impressions:x.impressions,ctr:x.ctr,position:x.position}:null;
  const entries=inventory.map(x=>{
    const current=pages.get(x.url),prev=old.get(x.url),status=inspection?.urls?.[x.url]??null;
    return {...x,current:metric(current),previous:metric(prev),impressionChange:current&&prev?current.impressions-prev.impressions:null,index:status,queries:(byUrl.get(x.url)||[]).sort((a,b)=>b.impressions-a.impressions).slice(0,30)};
  });
  const candidates=[];
  for(const p of entries){
    if(p.index?.error)candidates.push({priority:2,code:'inspection_error',url:p.url,evidence:p.index.error});
    else if(p.index?.status?.verdict && p.index.status.verdict!=='PASS')candidates.push({priority:1,code:'index_review',url:p.url,evidence:p.index.status.coverageState||p.index.status.verdict});
    const m=p.current;
    if(!m)continue;
    if(m.impressions>=20&&m.position>=4&&m.position<=20)candidates.push({priority:2,code:'near_page_one',url:p.url,impressions:m.impressions,position:m.position,ctr:m.ctr});
    if(m.impressions>=50&&m.ctr<0.02&&m.position<=10)candidates.push({priority:2,code:'review_snippet',url:p.url,impressions:m.impressions,position:m.position,ctr:m.ctr});
    if(p.previous?.impressions>=30&&m.impressions<=p.previous.impressions*0.6)candidates.push({priority:3,code:'visibility_drop',url:p.url,impressions:m.impressions,previous:p.previous.impressions});
  }
  const overlap=new Map();
  for(const p of pairs){if(p.impressions<10)continue;const q=p.keys[1], a=overlap.get(q)||[];a.push({url:p.keys[0],impressions:p.impressions,position:p.position});overlap.set(q,a)}
  for(const [query,urls] of overlap){if(urls.length>=2)candidates.push({priority:3,code:'query_overlap',query,urls:urls.slice(0,5)})}
  candidates.sort((a,b)=>a.priority-b.priority||(b.impressions??0)-(a.impressions??0));
  const clusters=new Map();
  for(const p of entries){if(!clusters.has(p.cluster))clusters.set(p.cluster,{cluster:p.cluster,pages:0,observedPages:0,impressions:0,clicks:0});const c=clusters.get(p.cluster);c.pages++;if(p.current){c.observedPages++;c.impressions+=p.current.impressions;c.clicks+=p.current.clicks}}
  return {collectedAt:snapshot?.collectedAt??null,current:snapshot?.current??null,previous:snapshot?.previous??null,limits:snapshot?{rowLimit:snapshot.limit,limitReached:[snapshot.pages,snapshot.oldPages,snapshot.queries,snapshot.pairs].some(x=>x?.limitReached)}:null,inspectionUpdatedAt:inspection?.updatedAt??null,entries,queries:queries.sort((a,b)=>b.impressions-a.impressions).map(x=>({query:x.keys[0],...metric(x)})),candidates,clusters:[...clusters.values()],attribution};
}

const dayMs = 86_400_000;
export function searchComparisons(history) {
  if (!history?.coverage?.endDate || !history?.coverage?.startDate) return [];
  const dates=history.rows.filter(validMetric).map(r=>r.date).sort();
  // Coverage of the API request alone does not establish that data existed before the first observed date.
  const firstObserved=dates[0];
  const end = Date.parse(history.coverage.endDate+'T00:00:00Z');
  const date = offset => new Date(end-offset*dayMs).toISOString().slice(0,10);
  const period = (days,offset) => {
    const startDate=date(offset+days-1), endDate=date(offset);
    const rows=history.rows.filter(r=>r.date>=startDate&&r.date<=endDate&&validMetric(r));
    const complete=Boolean(firstObserved&&startDate>=history.coverage.startDate&&startDate>=firstObserved);
    const clicks=rows.reduce((n,r)=>n+r.clicks,0), impressions=rows.reduce((n,r)=>n+r.impressions,0);
    const observedDays=rows.length;
    const position=impressions?rows.reduce((n,r)=>n+r.position*r.impressions,0)/impressions:null;
    return {startDate,endDate,observedDays,complete,clicks:complete?clicks:null,
      impressions:complete?impressions:null,ctr:complete&&impressions?clicks/impressions:null,position:complete?position:null};
  };
  return [7,30,90].map(days=>{
    const current=period(days,0),previous=period(days,days);
    const delta=Object.fromEntries(['clicks','impressions','ctr','position'].map(key=>
      [key,current[key]===null||previous[key]===null?null:current[key]-previous[key]]));
    return {days,current,previous,delta};
  });
}

export function editorialSignals(intelligence) {
  const lowCtr=intelligence.queries.filter(q=>q.impressions>=30&&q.ctr<0.02);
  const near=intelligence.entries.filter(p=>p.current?.impressions>=20&&p.current.position>=4&&p.current.position<=20)
    .sort((a,b)=>b.current.impressions-a.current.impressions);
  const topics=new Map();
  const associations=new Map();
  for(const page of intelligence.entries)for(const query of page.queries){
    const linked=associations.get(query.query)||[];
    linked.push({cluster:page.cluster,url:page.url,...query});
    associations.set(query.query,linked);
  }
  for(const query of intelligence.queries){
    const linked=associations.get(query.query)||[];
    const best=linked.reduce((top,row)=>!top||row.impressions>top.impressions?row:top,null);
    const cluster=best?.cluster||'Unclassified';
    const bucket=topics.get(cluster)||{cluster,impressions:0,clicks:0,queries:[],ideas:[]};
    bucket.impressions+=query.impressions;
    bucket.clicks+=query.clicks;
    bucket.queries.push(query.query);
    if(best && query.impressions>=20 && query.position>20 && query.ctr<0.02) {
      bucket.ideas.push({query:query.query,relatedPage:best.url,impressions:query.impressions,ctr:query.ctr,position:query.position});
    }
    topics.set(cluster,bucket);
  }
  const clusters=[...topics.values()].sort((a,b)=>b.impressions-a.impressions)
    .map(c=>({...c,queryCount:c.queries.length,queries:c.queries.slice(0,12)}));
  const newArticles=clusters.flatMap(c=>c.ideas.slice(0,3).map(q=>({...q,cluster:c.cluster})))
    .sort((a,b)=>b.impressions-a.impressions).slice(0,20);
  return {lowCtr:lowCtr.slice(0,100),near:near.slice(0,100),clusters,newArticles};
}
