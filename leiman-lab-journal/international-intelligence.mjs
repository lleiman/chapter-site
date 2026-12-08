import {readFileSync} from 'node:fs';

const locales=['ru','en','es','pt-br','ja','hi','id'];
export const pilotSlugs=['suno-sonic-ritual','human-voice','ai-index-december-2026','local-ai-pc-compatibility','seo-distribution-system'];
const article=/^\/(?:(en|es|pt-br|ja|hi|id)\/)?articles\/([a-z0-9-]+)$/;
export const atlas=JSON.parse(readFileSync(new URL('./content/distribution-atlas.json',import.meta.url),'utf8'));
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function atlasHtml(lang){
 const ru=lang==='ru';
 const headers=ru?['Площадка','Рынок / язык','Формат','Первый материал','Приоритет','Ограничения / источник','Статус']:['Platform','Market / locale','Format','First topic','Priority','Policy / source','Status'];
 return '<section id="distribution-atlas"><h2>08 / DISTRIBUTION ATLAS</h2><p>'+escape(ru?'Реестр кандидатов. Аккаунты, публикации, выплаты и спрос не подтверждены. Приоритеты — гипотезы; проверять правила перед размещением. Платформенные метрики хранятся отдельно в Distribution Engine.':'Candidate registry. Accounts, posts, payouts and demand are not confirmed. Priorities are hypotheses; check the rules before posting. Platform metrics belong in Distribution Engine.')+'</p><p>'+escape(atlas.updated+' · '+atlas.platforms.length+' platforms')+'</p><div class="seo-scroll"><table><thead><tr>'+headers.map(x=>'<th>'+escape(x)+'</th>').join('')+'</tr></thead><tbody>'+atlas.platforms.map(p=>'<tr><th><a href="'+escape(p.url)+'" rel="noopener noreferrer" target="_blank">'+escape(p.name)+'</a></th><td>'+escape(p.market+' / '+p.languages.join(', '))+'</td><td>'+escape(p.kind)+'</td><td>'+escape(p.firstSlug)+'</td><td>'+escape(p.priority)+'</td><td>'+escape(p.policy)+' <a href="'+escape(p.evidence)+'" rel="noopener noreferrer" target="_blank">Source ↗</a> · '+escape(p.policyStatus)+'</td><td>'+escape(p.gate+' / '+p.accountStatus+' / '+p.publicationStatus)+'</td></tr>').join('')+'</tbody></table></div></section>';
}
function pageInfo(value){try{const u=new URL(value,'https://leimanlab.com');if(u.origin!=='https://leimanlab.com'||u.search||u.hash)return null;const m=article.exec(u.pathname);return m&&pilotSlugs.includes(m[2])?{page:u.pathname,lang:m[1]||'ru',slug:m[2]}:null}catch{return null}}
const valid=r=>r&&Number.isFinite(r.clicks)&&r.clicks>=0&&Number.isFinite(r.impressions)&&r.impressions>=0&&Number.isFinite(r.position)&&r.position>=0;
function add(m,k,row){const v=m.get(k)||{clicks:0,impressions:0,weighted:0,rows:0};v.clicks+=row.clicks;v.impressions+=row.impressions;v.weighted+=row.impressions*row.position;v.rows++;m.set(k,v)}
function finish(v){return v?{clicks:v.clicks,impressions:v.impressions,ctr:v.impressions?v.clicks/v.impressions:null,position:v.impressions?v.weighted/v.impressions:null,observedRows:v.rows}:null}
export function internationalSummary(raw,entries,conversions,now=Date.now()){
 const end=Math.floor(now/3600000)*3600000,start=end-30*86400000;
 const events=conversions?.between(start,end)??{startedAt:null,rows:[]};
 const site=new Map(),siteByPage=new Map();
 for(const row of events.rows){const p=pageInfo(row.page);if(!p)continue;for(const [map,key] of [[site,p.lang],[siteByPage,p.page]]){const bucket=map.get(key)||{article_view:0,engaged_read:0,resource_download:0,telegram_click:0,subscription_confirmed:0,commercial_inquiry:0,purchase_confirmed:0};for(const k of Object.keys(bucket))bucket[k]+=Number(row.events?.[k]||0);map.set(key,bucket)}}
 const byLanguage=new Map(),byCountry=new Map(),byPage=new Map();
 for(const row of raw?.dailyPageCountry?.rows??[]){if(!valid(row)||row.keys?.length!==3)continue;const [date,url,country]=row.keys,p=pageInfo(url);if(!p||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<raw.window.startDate||date>raw.window.endDate||!/^[a-z]{3}$/.test(country))continue;add(byLanguage,p.lang,row);add(byCountry,JSON.stringify([country,p.lang]),row);add(byPage,p.page,row)}
 const countries=[...byCountry].map(([key,v])=>{const [country,lang]=JSON.parse(key);return {country,lang,...finish(v)}}).sort((a,b)=>b.impressions-a.impressions);
 const languages=locales.map(lang=>{const pages=entries.filter(x=>pageInfo(x.url)?.lang===lang);return {lang,urls:pages.length,pass:pages.filter(x=>x.index?.status?.verdict==='PASS').length,checked:pages.filter(x=>x.index?.status?.verdict).length,gsc:finish(byLanguage.get(lang)),site:site.get(lang)||null}});
 const pages=entries.map(x=>({entry:x,p:pageInfo(x.url)})).filter(x=>x.p).map(({entry,p})=>({...p,url:entry.url,index:entry.index?.status?.verdict??null,gsc:finish(byPage.get(p.page)),site:siteByPage.get(p.page)||null}));
 const queries=(raw?.countryQuery?.rows??[]).filter(r=>valid(r)&&r.keys?.length===2&&typeof r.keys[0]==='string'&&typeof r.keys[1]==='string').map(r=>({country:r.keys[0],query:r.keys[1],impressions:r.impressions,clicks:r.clicks,position:r.position})).sort((a,b)=>b.impressions-a.impressions).slice(0,300);
 return {window:raw?.window??null,collectedAt:raw?.collectedAt??null,limitReached:raw?.dailyPageCountry?.limitReached??null,queriesAvailable:!!raw?.countryQuery,queriesLimitReached:raw?.countryQuery?.limitReached??null,siteWindow:{start:new Date(start).toISOString(),end:new Date(end).toISOString(),startedAt:events.startedAt,complete:!!events.startedAt&&Date.parse(events.startedAt)<=start},languages,pages,countries,queries,scope:'five pilot articles; country/query slice covers whole property; page totals, not property totals; missing rows unknown'};
}
