import {readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs';
import path from 'node:path';
import {createHash,randomBytes} from 'node:crypto';
import {BOT_UA} from './engagement.mjs';
import {sourceName,referrerSource} from './traffic-sources.mjs';
export function createSiteAnalytics(dataDir){
 const file=path.join(dataDir,'site-analytics.json');
 let state;try{state=JSON.parse(readFileSync(file,'utf8'))}catch{state={startedAt:new Date().toISOString(),days:{}}}
 let timer=null,dayKey='',seen=new Set();const salt=randomBytes(24).toString('hex');
 function flush(){clearTimeout(timer);timer=null;mkdirSync(dataDir,{recursive:true});writeFileSync(file+'.tmp',JSON.stringify(state));renameSync(file+'.tmp',file)}
 function record(page,source,client,ua){
  if(!ua||BOT_UA.test(ua))return;
  const day=new Date().toISOString().slice(0,10);
  if(day!==dayKey){dayKey=day;seen=new Set()}
  const key=createHash('sha256').update(salt+'|'+page+'|'+client).digest('hex');
  if(seen.has(key)||seen.size>=100000)return;
  seen.add(key);
  const d=state.days[day]||=( {views:0,sources:{},pages:{}} );
  d.views++;d.sources[source]=(d.sources[source]||0)+1;d.pages[page]=(d.pages[page]||0)+1;
  const days=Object.keys(state.days).sort();while(days.length>400)delete state.days[days.shift()];
  timer??=setTimeout(()=>{try{flush()}catch(e){console.error('site analytics save failed',e.message)}},1000);
  return true;
 }
 return {record, snapshot(){
  const days=Object.entries(state.days).sort(([a],[b])=>a.localeCompare(b)).map(([date,d])=>({date,...d}));
  const sources={},pages={};let views=0;for(const d of days){views+=d.views;for(const [k,v] of Object.entries(d.sources))sources[k]=(sources[k]||0)+v;for(const [k,v] of Object.entries(d.pages))pages[k]=(pages[k]||0)+v}
  return {startedAt:state.startedAt,views,days,sources,pages,method:'estimated distinct page per IP+UA per UTC day, in-memory dedup; resets on restart; retained up to 400 observed days'};
 }, source(utm,host){return utm?sourceName(utm):referrerSource(host)},flush}
}
