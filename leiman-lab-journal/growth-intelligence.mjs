import {confirmationKinds} from './conversion-intelligence.mjs';

export const hour = 3_600_000;
const day=24*hour;
const sum=(target,events)=>{
  for(const [kind,n] of Object.entries(events))target[kind]=(target[kind]||0)+n;
  return target;
};
const outcomes=events=>confirmationKinds.reduce((n,kind)=>n+(events?.[kind]||0),0);
export const visits=events=>(events?.article_view||0)+(events?.site_view||0);
const campaignKey=(page,channel,medium,code,post)=>JSON.stringify([page,channel,medium,code,post]);

export function distributionWindows(campaigns,conversions,now){
  const end=Math.floor(now/hour)*hour;
  const published=campaigns.filter(c=>c.status==='published'&&c.evidence&&c.publishedAt);
  const registered=new Map(published.map(c=>{
    const target=new URL(c.url),params=new URL(c.link).searchParams;
    return [campaignKey(target.pathname+target.search,c.channel,params.get('utm_medium')||'',c.code,params.get('utm_content')||''),c];
  }));
  return [24,168,720].map(hours=>{
    const start=end-hours*hour,measurement=conversions.between(start,end);
    const collected=Boolean(measurement.startedAt&&Date.parse(measurement.startedAt)<end);
    const byPost=new Map(),channels=new Map();
    const eligible=published.filter(c=>Date.parse(c.publishedAt)<end);
    for(const c of eligible){
      if(!collected||c.attribution==='unmatched')continue;
      // Exclude observations prior to actual publication; date-only legacy records start at UTC midnight.
      const clipped=Math.max(start,Math.floor(Date.parse(c.publishedAt)/hour)*hour);
      const rows=clipped===start?measurement.rows:conversions.between(clipped,end).rows;
      const stats={};
      for(const r of rows){
        const key=campaignKey(r.page,r.source,r.medium,r.campaign,r.post);
        if(registered.get(key)?.id===c.id)sum(stats,r.events);
      }
      byPost.set(c.id,stats);
      const channel=channels.get(c.channel)||{channel:c.channel,posts:0,events:{}};
      channel.posts++;
      sum(channel.events,stats);
      channels.set(c.channel,channel);
    }
    return {hours,start:new Date(start).toISOString(),end:new Date(end).toISOString(),startedAt:measurement.startedAt,
      posts:eligible.map(c=>({id:c.id,events:byPost.get(c.id)??null})),
      channels:[...channels.values()].map(c=>({...c,visits:visits(c.events),engaged:c.events.engaged_read||0,
        goals:outcomes(c.events)}))};
  });
}

export function weeklyGrowth({now,comparisons,signals,campaigns,conversions,experiments}){
  const today=Math.floor(now/day)*day;
  const end=today-((new Date(today).getUTCDay()+6)%7)*day;
  const start=end-7*day, previousStart=start-7*day;
  const current=conversions.between(start,end),previous=conversions.between(previousStart,start);
  const currentObserved=current.startedAt&&Date.parse(current.startedAt)<end;
  const comparable=current.startedAt&&Date.parse(current.startedAt)<=previousStart;
  const periodEnd=new Date(end-day).toISOString().slice(0,10);
  const recheck=n=>new Date(end+n*day).toISOString().slice(0,10);
  const search=comparisons.find(x=>x.days===7);
  const searchNames={clicks:'Google clicks',impressions:'Google impressions',ctr:'Google CTR',position:'Google position'};
  const changes=Object.entries(search?.delta||{}).filter(([,delta])=>delta!==null&&delta!==0)
    .map(([key,delta])=>({metric:searchNames[key],before:search.previous[key],after:search.current[key],delta,
      increased:key==='position'?delta<0:delta>0}));
  const previousVisits=previous.rows.reduce((n,r)=>n+(r.events.article_view||0),0);
  const currentVisits=current.rows.reduce((n,r)=>n+(r.events.article_view||0),0);
  if(comparable&&currentVisits!==previousVisits)changes.push({metric:'Article views',before:previousVisits,after:currentVisits,
    delta:currentVisits-previousVisits,increased:currentVisits>previousVisits});
  const pages=new Map();
  for(const row of current.rows.filter(x=>x.page))sum(pages.get(row.page)||pages.set(row.page,{}).get(row.page),row.events);
  const materials=[...pages].map(([page,events])=>({page,events,views:visits(events),goals:outcomes(events)}))
    .sort((a,b)=>b.goals-a.goals||b.views-a.views).slice(0,15);
  const window=distributionWindows(campaigns,conversions,end)[1];
  const publications=window.posts.filter(x=>outcomes(x.events)>0).map(x=>{
    const post=campaigns.find(c=>c.id===x.id);
    return {id:x.id,title:post.title,channel:post.channel,url:post.evidence,events:x.events};
  });
  const inquiryCount=current.rows.reduce((n,r)=>n+(r.events.commercial_inquiry||0),0);
  const recommendations=[];
  for(const row of signals.lowCtr.slice(0,3))recommendations.push({
    action:'Test a search snippet aligned with the query',target:row.query,evidence:{source:'GSC',...row},
    priority:'P2',goal:{metric:'CTR',baseline:row.ctr,target:Math.min(1,row.ctr+0.01)},recheckOn:recheck(28),
  });
  for(const row of signals.near.slice(0,3))recommendations.push({
    action:'Refresh the page and add relevant internal links',target:row.url,evidence:{source:'GSC',...row.current},
    priority:'P2',goal:{metric:'average position',baseline:row.current.position,target:Math.max(1,row.current.position-2)},recheckOn:recheck(28),
  });
  for(const x of publications.slice(0,2))recommendations.push({
    action:'Test a second tagged placement in the same channel',target:x.url,evidence:{source:'confirmed outcomes',goals:outcomes(x.events)},
    priority:'P2',goal:{metric:'confirmed outcomes over 7 days',baseline:outcomes(x.events),target:outcomes(x.events)+1},recheckOn:recheck(14),
  });
  if(inquiryCount)recommendations.push({action:'Qualify the requests received this week',evidence:{source:'confirmed inquiries',count:inquiryCount},
    priority:'P1',goal:{metric:'inquiries reviewed',baseline:null,target:inquiryCount},recheckOn:recheck(7)});
  return {start:new Date(start).toISOString().slice(0,10),end:periodEnd,searchWindow:search?.current??null,
    searchPreviousWindow:search?.previous??null,analyticsStartedAt:current.startedAt,analyticsObserved:Boolean(currentObserved),
    grew:changes.filter(x=>x.increased),declined:changes.filter(x=>!x.increased),materials,queryPotential:signals.lowCtr.slice(0,10),
    experiments:experiments.filter(e=>e.status==='planned').map(({id,title})=>({id,title})),
    recommendations,publications,commercial:currentObserved?{inquiries:inquiryCount}:null};
}
