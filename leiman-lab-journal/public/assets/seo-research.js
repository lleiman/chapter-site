import {growthPanels,weeklySections} from './growth-radar.js?v=1';
const q=id=>document.getElementById(id),en=document.querySelector('.seo-radar').dataset.lang==='en',tr=(r,e)=>en?e:r;
let data=null;
const nf=new Intl.NumberFormat(en?'en':'ru',{maximumFractionDigits:2});
const fmt=x=>x==null?'—':typeof x==='number'?nf.format(x):String(x);
const pw=()=>{try{return q('seo-gsc-password').value||sessionStorage.getItem('ll-admin-pw')||''}catch{return q('seo-gsc-password').value}};
async function api(path='',body){const password=pw();if(!password)throw Error(tr('Введите пароль редактора в разделе Google.','Enter the editor password above.'));const options={headers:{'X-Admin-Password':password},cache:'no-store'};if(body){options.method='POST';options.headers['Content-Type']='application/json';options.body=JSON.stringify(body)}const r=await fetch('/api/admin/seo-radar/'+(path||'research'),options);const j=await r.json();if(!r.ok)throw Error(j.error||'HTTP '+r.status);return j}
function cell(r,v){let td=document.createElement('td');td.textContent=fmt(v);r.append(td);return td}
function link(r,url,label){const td=cell(r,'');try{const u=new URL(url);if(u.protocol!=='https:')throw Error();const a=document.createElement('a');a.href=u.href;a.textContent=label||u.pathname;a.target='_blank';a.rel='noopener noreferrer';td.append(a)}catch{td.textContent=fmt(label||url)}}
function table(id,values,fn){const fragment=document.createDocumentFragment();for(const item of values){let r=document.createElement('tr');fn(r,item);fragment.append(r)}if(!values.length){const r=document.createElement('tr');cell(r,tr('Нет записей / данных','No observations yet')).colSpan=12;fragment.append(r)}q(id).replaceChildren(fragment)}
function download(name,obj,markdown=false){const u=URL.createObjectURL(new Blob([markdown?obj:JSON.stringify(obj,null,2)],{type:markdown?'text/markdown;charset=utf-8':'application/json'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
const labels={api_error:'API error',unknown:'Unknown',robots:'Robots',noindex:'Noindex',redirect:'Redirect',canonical:'Canonical',fetch:'Fetch',discovery:'Discovery',review:'Review'};
function render(){
 const t=data.technical;q('sr-tech-summary').textContent=t?new Date(t.checkedAt).toLocaleString()+' · '+t.counts.ok+'/'+t.counts.total+' HTTP 200 · '+t.counts.flagged+' '+tr('требуют проверки','flagged'):tr('Серверный аудит ещё не завершён','Server audit pending');
 table('sr-tech',t?.results||[],(r,x)=>{link(r,x.url);cell(r,x.http);cell(r,x.ms);cell(r,x.title);cell(r,x.descriptionLength);cell(r,x.h1);cell(r,x.inlinks);cell(r,x.issues.join(', ')||'OK')});
 q('sr-latest').textContent=data.latest?data.latest.day+' · '+data.latest.urls+' URLs · '+data.latest.queries+' '+tr('запросов','queries')+' · '+data.archive.length+' '+tr('дней в архиве','archived days'):tr('Первый архив ещё не сохранён','First archive pending');
 table('sr-doctor',data.doctor,(r,x)=>{link(r,x.url);cell(r,x.coverage||x.code);cell(r,x.checkedAt);cell(r,x.googleCanonical);cell(r,x.userCanonical);cell(r,x.action)});
 table('sr-archive',data.archive,(r,x)=>{cell(r,x.day);cell(r,x.urls);cell(r,x.checked);cell(r,x.pass);cell(r,x.queries);cell(r,x.impressions);cell(r,x.clicks);cell(r,x.views);const td=cell(r,''),b=document.createElement('button');b.type='button';b.textContent='JSON';b.className='button button-line';b.onclick=async()=>{try{download('seo-'+x.day+'.json',await api('archive/'+x.day))}catch(e){q('sr-status').textContent=e.message}};td.append(b)});
 for(const [id,report] of [['sr-weekly',data.weekly],['sr-monthly',data.monthly]]){q(id).textContent=report?report.start+' — '+report.end+' · '+report.observedDays+'/'+report.periodDays+' '+tr('дней наблюдения','observed days')+' · PASS '+report.first.pass+' → '+report.last.pass+' · '+tr('просмотры Δ','views Δ')+' '+fmt(report.deltaViews)+' · '+tr('изменения версий','version changes')+' '+report.changes.length:tr('Недостаточно данных','No archive yet')}
 table('sr-demand',data.demand,(r,x)=>{cell(r,x.cluster);cell(r,x.lang);cell(r,x.query);cell(r,tr('Гипотеза, не измерена','Unmeasured hypothesis'));link(r,x.trendsUrl,'Trends ↗')});
 table('sr-demand-observed',data.externalDemand,(r,x)=>{cell(r,x.query);cell(r,x.source);cell(r,x.region);cell(r,x.period);cell(r,x.unit);cell(r,x.value);link(r,x.evidence,'Source ↗')});
 table('sr-editorial',data.opportunities,(r,x)=>{cell(r,x.priority);if(x.url)link(r,x.url);else cell(r,x.query);cell(r,x.code);cell(r,x.evidence||[x.impressions==null?'':'Impressions: '+x.impressions,x.position==null?'':'Position: '+fmt(x.position),x.ctr==null?'':'CTR: '+fmt(x.ctr*100)+'%',x.previous==null?'':'Previous impressions: '+x.previous].filter(Boolean).join(' · '))});
 table('sr-campaigns',data.campaigns,(r,x)=>{cell(r,x.id);cell(r,x.title);cell(r,x.channel);cell(r,x.lang);cell(r,x.post);cell(r,x.status);link(r,x.link,x.attribution==='unmatched'?tr('Новая UTM-ссылка','New UTM link'):tr('UTM-ссылка','UTM link'));cell(r,x.publishedAt);if(x.evidence)link(r,x.evidence,'↗');else cell(r,'—');cell(r,x.metrics?.views);cell(r,x.metrics?.reads);const td=cell(r,'');if(x.copy){const b=document.createElement('button');b.type='button';b.className='button button-line';b.textContent=tr('ТЕКСТ + ССЫЛКА','COPY POST');b.onclick=async()=>{try{await navigator.clipboard.writeText(x.copy+'\n\n'+x.link);b.textContent=tr('СКОПИРОВАНО','COPIED')}catch{download(x.id+'.txt',x.copy+'\n\n'+x.link,true)}};td.append(b)}});
 table('sr-experiments',data.experiments,(r,x)=>{cell(r,x.id);cell(r,x.title);link(r,x.url);cell(r,x.variable);cell(r,x.start);cell(r,x.recrawl);cell(r,x.status);cell(r,x.measurement.beforeWindow?JSON.stringify(x.measurement.beforeWindow):'—');cell(r,x.measurement.afterWindow?JSON.stringify(x.measurement.afterWindow):'—');cell(r,x.measurement.after?JSON.stringify(x.measurement.after):'—');cell(r,x.note)});
 table('sr-probes',data.probeQuestions,(r,x)=>{cell(r,x.id);cell(r,x.cluster);cell(r,x.lang);cell(r,x.prompt)});
 table('sr-visibility',data.visibility,(r,x)=>{cell(r,x.engine);cell(r,x.observations);cell(r,x.mentions);cell(r,x.links);cell(r,x.citations);cell(r,x.rate==null?'—':fmt(x.rate*100)+'%')});
 table('sr-observations',data.probeObservations,(r,x)=>{cell(r,x.checkedAt||x.at);cell(r,x.engine);cell(r,x.prompt||x.question);cell(r,x.model);cell(r,x.context);cell(r,[x.result,x.brandMention?'brand ✓':'',x.hasLink?'link ✓':''].filter(Boolean).join(' · '));link(r,x.evidence,'Evidence ↗');if(x.cited)link(r,x.cited);else cell(r,'—');cell(r,x.quote)});
 const intl=data.international;
 const percent=v=>v==null?null:fmt(v*100)+'%';
 q('sr-international-summary').textContent=intl?(intl.window?'GSC '+intl.window.startDate+' — '+intl.window.endDate+' · '+tr('срез','snapshot')+' '+intl.collectedAt+(intl.limitReached?' · '+tr('лимит строк достигнут','row limit reached'):''):'GSC: '+tr('срез ещё не получен','snapshot pending'))+' · '+tr('События сайта','Site events')+' '+intl.siteWindow.start+' — '+intl.siteWindow.end+(intl.siteWindow.complete?'':' · '+tr('неполное окно','partial window')):tr('Нет данных','No data');
 table('sr-international-languages',intl?.languages||[],(r,x)=>{cell(r,x.lang);cell(r,x.urls);cell(r,x.pass+'/'+x.checked);cell(r,x.gsc?.impressions);cell(r,x.gsc?.clicks);cell(r,percent(x.gsc?.ctr));cell(r,x.gsc?.position);cell(r,x.site?.article_view);cell(r,x.site?.engaged_read);cell(r,x.site?.resource_download)});
 table('sr-international-countries',intl?.countries||[],(r,x)=>{cell(r,x.country);cell(r,x.lang);cell(r,x.impressions);cell(r,x.clicks);cell(r,percent(x.ctr));cell(r,x.position)});
 table('sr-international-pages',intl?.pages||[],(r,x)=>{link(r,x.url,x.page);cell(r,x.lang);cell(r,x.index);cell(r,x.gsc?.impressions);cell(r,x.gsc?.clicks);cell(r,percent(x.gsc?.ctr));cell(r,x.gsc?.position);cell(r,x.site?.article_view);cell(r,x.site?.engaged_read);cell(r,x.site?.resource_download);cell(r,x.site?['subscription_confirmed','commercial_inquiry','purchase_confirmed'].map(k=>x.site[k]).join(' / '):null)});
 table('sr-international-queries',intl?.queries||[],(r,x)=>{cell(r,x.country);cell(r,x.query);cell(r,x.impressions);cell(r,x.clicks);cell(r,x.position)});
 growthPanels({data,q,table,cell,link,fmt,tr});
 const report=data.growth,root=q('sr-growth');
 root.replaceChildren();
 if(report){
  const context=report.searchWindow?(' · GSC '+report.searchWindow.startDate+' — '+report.searchWindow.endDate):'';
  q('sr-weekly').textContent=report.start+' — '+report.end+' UTC'+context;
  for(const [title,items] of weeklySections(report,tr,fmt)){
   const heading=document.createElement('h4'),list=document.createElement('ul');
   heading.textContent=title;
   for(const item of items.length?items:[tr('Нет подтверждённых наблюдений','No confirmed observations')]){
    const row=document.createElement('li');row.textContent=item;list.append(row);
   }
   root.append(heading,list);
  }
 }

}
async function load(){const b=q('sr-load');b.disabled=true;q('sr-status').textContent=tr('Загрузка…','Loading…');try{data=await api();render();q('sr-status').textContent=tr('Данные загружены','Loaded')}catch(e){q('sr-status').textContent=e.message}finally{b.disabled=false}}
q('sr-load').onclick=load;
for(const form of document.querySelectorAll('.sr-form'))form.onsubmit=async e=>{e.preventDefault();const button=form.querySelector('button');button.disabled=true;try{const input=Object.fromEntries(new FormData(form));if('value'in input){input.value=input.value===''?null:Number(input.value)}if(input.kind==='confirmation'){
 const {event,provider,reference,page,verified,source,medium,campaign,content}=input;
 await api('confirmation',{event,provider,reference,page,verified:verified==='on',utm:{source,medium,campaign,content}});
 }else await api('',input);
 form.reset();await load()}catch(err){q('sr-status').textContent=err.message}finally{button.disabled=false}};
q('sr-week-export').onclick=()=>{
 const report=data?.growth;
 if(!report)return;
 const lines=['# LEIMAN LAB / '+tr('Еженедельный отчёт','Weekly growth report'),'',
  report.start+' — '+report.end+' UTC',
  report.searchWindow?'GSC '+report.searchWindow.startDate+' — '+report.searchWindow.endDate:'',
  ...weeklySections(report,tr,fmt).flatMap(([title,items])=>['','## '+title,...(items.length?items.map(x=>'- '+x):['—'])])];
 download('growth-'+report.end+'.md',lines.join('\n'),true);
};
for(const [id,key] of [['sr-month-export','monthly']])q(id).onclick=()=>{const r=data?.[key];if(!r){q('sr-status').textContent=tr('Сначала загрузите архив.','Load the archive first.');return}const lines=['# LEIMAN LAB / '+(key==='weekly'?'Weekly research report':'Monthly research draft'),'','Status: EDITORIAL REVIEW REQUIRED','Period: '+r.start+' — '+r.end,'Observed archive days: '+r.observedDays+' / '+r.periodDays,'','## Measurements','Index PASS: '+r.first.pass+' → '+r.last.pass,'Checked URLs: '+r.first.checked+' → '+r.last.checked,'Audience view delta: '+fmt(r.deltaViews),'Read delta: '+fmt(r.deltaReads),'Last observed GSC window: '+JSON.stringify(r.last.window),'Last page-aggregated impressions: '+r.last.impressions,'Last page-aggregated clicks: '+r.last.clicks,'','## Version changes',...r.changes.map(x=>'- '+x.url+' '+fmt(x.before)+' → '+x.after),'','## Limitations',r.note,'First and last archive samples may represent the same day. Page totals are not site-wide unique search impressions. No causal conclusion.'];download('seo-'+key+'-'+r.end+'.md',lines.join('\n'),true)};
