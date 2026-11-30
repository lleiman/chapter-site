const root=document.querySelector('.seo-radar'),en=root.dataset.lang==='en',q=id=>document.getElementById(id),tr=(r,e)=>en?e:r;
const nf=new Intl.NumberFormat(en?'en':'ru',{maximumFractionDigits:2}), pf=new Intl.NumberFormat(en?'en':'ru',{style:'percent',maximumFractionDigits:2});
const f=v=>Number.isFinite(v)?nf.format(v):'—',pct=v=>Number.isFinite(v)?pf.format(v):'—';
let data=null;
function cell(row,v){const td=document.createElement('td');td.textContent=String(v??'—');row.append(td);return td}
function urlCell(row,v){const td=cell(row,'');try{const u=new URL(v);if(u.origin!==location.origin)throw Error();const a=document.createElement('a');a.href=u.href;a.textContent=u.pathname;td.append(a)}catch{td.textContent=v}}
function rows(id,values,fn){const frag=document.createDocumentFragment();for(const v of values){const r=document.createElement('tr');fn(r,v);frag.append(r)}q(id).replaceChildren(frag)}
const reasons={index_review:tr('Проверить причину исключения / индекс','Review index status'),inspection_error:tr('Повторить проверку API','Retry inspection'),near_page_one:tr('Усилить релевантность и перелинковку','Improve relevance and internal links'),review_snippet:tr('Проверить сниппет и интент','Review snippet and intent'),visibility_drop:tr('Проверить снижение показов','Investigate impression decline'),query_overlap:tr('Проверить пересечение интентов (не доказательство каннибализации)','Review overlapping intent (not proof of cannibalization)')};
function render(){
 if(!data)return;
 const filter=q('si-filter').value.trim().toLowerCase(),cluster=q('si-cluster').value;
 const selected=data.entries.filter(x=>(!cluster||x.cluster===cluster)&&(!filter||[x.url,x.title,...x.queries.map(y=>y.query)].some(v=>String(v).toLowerCase().includes(filter))));
 const selectedUrls=new Set(selected.map(x=>x.url));
 const selectedQueries=new Set(selected.flatMap(x=>x.queries.map(y=>y.query)));
 rows('si-pages',selected,(r,x)=>{urlCell(r,x.url);cell(r,x.cluster);const ix=x.index;cell(r,ix?.error?tr('Ошибка: ','Error: ')+ix.error:ix?.status?.coverageState||ix?.status?.verdict||tr('Не проверено','Not inspected'));cell(r,ix?.checkedAt?new Date(ix.checkedAt).toLocaleString():'—');cell(r,ix?.status?.lastCrawlTime?new Date(ix.status.lastCrawlTime).toLocaleString():'—');for(const k of ['clicks','impressions'])cell(r,f(x.current?.[k]));cell(r,pct(x.current?.ctr));cell(r,f(x.current?.position));cell(r,f(x.impressionChange));cell(r,x.queries.slice(0,3).map(y=>y.query).join(' · ')||'—');});
 rows('si-queries',data.queries.filter(x=>(!cluster||selectedQueries.has(x.query))&&(!filter||x.query.toLowerCase().includes(filter)||selectedQueries.has(x.query))).slice(0,500),(r,x)=>{cell(r,x.query);cell(r,f(x.clicks));cell(r,f(x.impressions));cell(r,pct(x.ctr));cell(r,f(x.position))});
 rows('si-clusters',data.clusters,(r,x)=>{cell(r,x.cluster);cell(r,x.pages);cell(r,x.observedPages);cell(r,x.observedPages?f(x.clicks):'—');cell(r,x.observedPages?f(x.impressions):'—')});
 rows('si-opportunities',data.candidates.filter(x=>x.url?selectedUrls.has(x.url):x.urls?.some(u=>selectedUrls.has(u.url))).slice(0,150),(r,x)=>{cell(r,x.priority);if(x.url)urlCell(r,x.url);else cell(r,x.query);cell(r,reasons[x.code]||x.code);cell(r,x.evidence||[x.impressions!=null?'Impr: '+f(x.impressions):'',x.previous!=null?'Prev: '+f(x.previous):'',x.position!=null?'Pos: '+f(x.position):'',x.ctr!=null?'CTR: '+pct(x.ctr):'',x.urls?.map(y=>new URL(y.url).pathname).join(' / ')].filter(Boolean).join(' · '))});
 const att=data.attribution.filter(x=>selected.some(p=>p.url.endsWith('/articles/'+x.slug))),agg=new Map();
 for(const a of att){const t=agg.get(a.source)||{source:a.source,views:0,reads:0};t.views+=a.views;t.reads+=a.reads;agg.set(a.source,t)}
 rows('si-attribution',[...agg.values()].sort((a,b)=>b.views-a.views),(r,x)=>{cell(r,x.source);cell(r,f(x.views));cell(r,f(x.reads));cell(r,x.views?pct(x.reads/x.views):'—')});
 q('si-count').textContent=selected.length+' / '+data.entries.length+' URL · '+data.entries.filter(x=>x.index?.status?.verdict==='PASS').length+' PASS · '+data.entries.filter(x=>x.index?.error).length+' API errors';
}
q('si-load').addEventListener('click',async()=>{
 const b=q('si-load'),status=q('si-status');let password=q('seo-gsc-password').value;try{password ||= sessionStorage.getItem('ll-admin-pw')}catch{}
 if(!password){status.textContent=tr('Введите пароль редактора в разделе Google выше.','Enter the editor password in the Google section above.');q('seo-gsc-password').focus();return}
 b.disabled=true;status.textContent=tr('Загрузка сохранённого среза…','Loading saved snapshot…');
 try{const r=await fetch('/api/admin/seo-radar/intelligence',{headers:{'X-Admin-Password':password},cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);data=await r.json();const sel=q('si-cluster'),prev=sel.value;sel.replaceChildren(new Option(tr('Все направления','All clusters'),''));for(const c of data.clusters)sel.append(new Option(c.cluster,c.cluster));if([...sel.options].some(o=>o.value===prev))sel.value=prev;
 rows('si-activity',data.activity||[],(r,x)=>{cell(r,new Date(x.at).toLocaleString(en?'en-GB':'ru-RU',{timeZone:'Asia/Makassar'}));cell(r,x.kind);cell(r,x.details);cell(r,x.source==='railway-log'?tr('Журнал Railway','Railway log'):tr('Автоматически','Automatic'))});
 q('si-activity').closest('section').hidden=false;
 status.textContent=data.collectedAt?data.current.startDate+' — '+data.current.endDate+' · '+tr('предыдущий период ','prior window ')+data.previous.startDate+' — '+data.previous.endDate+' · '+tr('сбор ','collected ')+new Date(data.collectedAt).toLocaleString()+' · '+data.queries.length+' '+tr('запросов','queries')+(data.limits?.limitReached?' · '+tr('достигнут лимит строк','row limit reached'):''):tr('Поисковый срез ещё не получен. Статусы индексации отображаются отдельно.','Search snapshot pending. Index statuses are shown separately.');render();
 }catch(e){status.textContent=tr('Ошибка: ','Error: ')+e.message}finally{b.disabled=false}
});
q('si-filter').addEventListener('input',render);q('si-cluster').addEventListener('change',render);
q('si-export').addEventListener('click',()=>{if(!data)return;const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='leiman-search-intelligence-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
