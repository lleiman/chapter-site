const actions=['article_view','engaged_read','resource_download','telegram_click','subscription_confirmed','commercial_inquiry','purchase_confirmed'];
const goals=e=>(e.subscription_confirmed||0)+(e.commercial_inquiry||0)+(e.purchase_confirmed||0);
const visits=e=>(e.article_view||0)+(e.site_view||0);
const percent=v=>v==null?'—':new Intl.NumberFormat(undefined,{style:'percent',maximumFractionDigits:2}).format(v);

export function growthPanels({data,q,table,cell,link,fmt,tr}) {
  const {signals}=data;
  const pair=(name,a,b,format=fmt)=>name+' '+format(a)+' → '+format(b);
  table('sr-windows',data.comparisons,(r,x)=>{
    cell(r,x.days+'d');
    cell(r,x.previous.startDate+'–'+x.previous.endDate+' → '+x.current.startDate+'–'+x.current.endDate);
    for(const key of ['impressions','clicks','ctr','position'])cell(r,pair('',x.previous[key],x.current[key],key==='ctr'?percent:fmt));
  });
  table('sr-low-ctr',signals.lowCtr,(r,x)=>{cell(r,x.query);cell(r,x.impressions);cell(r,percent(x.ctr));cell(r,x.position);});
  table('sr-near',signals.near,(r,x)=>{link(r,x.url);cell(r,x.current.impressions);cell(r,percent(x.current.ctr));cell(r,x.current.position);});
  table('sr-query-clusters',signals.clusters,(r,x)=>{cell(r,x.cluster);cell(r,x.queryCount);cell(r,x.impressions);cell(r,x.clicks);cell(r,x.queries.join(' · '));});
  table('sr-ideas',signals.newArticles,(r,x)=>{cell(r,x.query);link(r,x.relatedPage);cell(r,x.impressions);cell(r,x.position);});
  table('sr-refresh',data.refreshQueue,(r,x)=>{link(r,x.url);cell(r,x.status);cell(r,x.rationale);cell(r,x.updatedAt.slice(0,10));});
  const campaigns=new Map(data.campaigns.map(x=>[x.id,x]));
  table('sr-reach',data.reach,(r,x)=>{
    cell(r,campaigns.get(x.campaign)?.title||x.campaign);cell(r,x.metric);cell(r,x.value);cell(r,x.start+'–'+x.end);link(r,x.evidence,x.source);
  });

  function renderPeriod(){
    const hours=Number(q('sr-period').value),d=data.distribution.find(x=>x.hours===hours),c=data.conversion.find(x=>x.hours===hours);
    q('sr-period-label').textContent=d?d.start.slice(0,16)+' – '+d.end.slice(0,16)+' UTC · '+
      (d.startedAt?tr('Сбор с ','Collection since ')+d.startedAt.slice(0,16):tr('Сбор ещё не начался','Collection pending')):'';
    table('sr-post-period',d?.posts||[],(r,x)=>{
      const campaign=campaigns.get(x.id);
      link(r,campaign.evidence,campaign.title);cell(r,campaign.channel);
      if(!x.events){for(let i=0;i<5;i++)cell(r,null);return;}
      cell(r,visits(x.events));cell(r,x.events.engaged_read||0);cell(r,x.events.resource_download||0);
      cell(r,x.events.telegram_click||0);cell(r,goals(x.events));
    });
    table('sr-channel-period',d?.channels||[],(r,x)=>{
      for(const key of ['channel','posts','visits','engaged','goals'])cell(r,x[key]);
    });
    table('sr-conversions',(c?.rows||[]).sort((a,b)=>goals(b.events)-goals(a.events)||visits(b.events)-visits(a.events)),(r,x)=>{
      cell(r,x.page);cell(r,x.lang);cell(r,x.source);cell(r,[x.campaign,x.post].filter(Boolean).join(' / ')||'—');
      for(const action of actions)cell(r,x.events[action]||0);
      cell(r,visits(x.events)?percent(goals(x.events)/visits(x.events)):'—');
    });
  }
  q('sr-period').onchange=renderPeriod;
  renderPeriod();
}

export function weeklySections(report,tr,fmt) {
  const metric=(key,x)=>key.includes('CTR')?percent(x):fmt(x);
  const change=rows=>rows.map(x=>x.metric+' '+metric(x.metric,x.before)+' → '+metric(x.metric,x.after));
  const eventLine=events=>Object.entries(events).map(([k,v])=>k+' '+fmt(v)).join(' · ');
  return [
    [tr('Что выросло','What grew'),change(report.grew)],
    [tr('Что снизилось','What declined'),change(report.declined)],
    [tr('Материалы с результатом','Performing materials'),report.materials.map(x=>x.page+' · '+eventLine(x.events))],
    [tr('Поисковый потенциал','Query potential'),report.queryPotential.map(x=>x.query+' · '+fmt(x.impressions)+' impressions · CTR '+percent(x.ctr))],
    [tr('Эксперименты и действия','Experiments and actions'),report.recommendations.map(x=>{
      const goal=x.goal.metric==='CTR'?percent(x.goal.target):fmt(x.goal.target);
      return [x.priority,x.action,x.target,JSON.stringify(x.evidence),x.goal.metric+' '+goal,x.recheckOn].filter(Boolean).join(' · ');
    })],
    [tr('Публикации с подтверждёнными действиями','Publications with confirmed outcomes'),report.publications.map(x=>x.title+' · '+x.url+' · '+eventLine(x.events))],
    [tr('Коммерческие возможности','Commercial opportunities'),report.commercial?[tr('Подтверждённые заявки','Confirmed inquiries')+' '+fmt(report.commercial.inquiries)]:[]],
  ];
}
