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
    if(m.impressions>=20&&m.position>=8&&m.position<=20)candidates.push({priority:2,code:'near_page_one',url:p.url,impressions:m.impressions,position:m.position,ctr:m.ctr});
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
