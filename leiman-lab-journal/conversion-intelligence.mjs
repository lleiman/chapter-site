import {sourceName} from './traffic-sources.mjs';
import {placementKey} from './public/assets/distribution-links.js';

export const confirmationKinds = ['subscription_confirmed','commercial_inquiry','purchase_confirmed'];
const hourMs=3_600_000;
const retentionHours=400*24;
export const articleRoute = /^\/(?:(en|es|pt-br|ja|hi|id)\/)?articles\/([a-z0-9-]+)$/;
const standaloneLocales = new Map([['/leo-leiman','en']]);
export const localeFor = page => standaloneLocales.get(page.split(/[?#]/,1)[0].replace(/\/$/,'')) || articleRoute.exec(page)?.[1] || (/^\/en\//.test(page)||page.endsWith('?lang=en')?'en':'ru');
export const eventFacts = (page,utm={}) => ({
  page,lang:page?localeFor(page):'unknown',source:sourceName(utm?.source||'unknown'),
  medium:cleanCode(utm?.medium),campaign:cleanCode(utm?.campaign),post:cleanCode(utm?.content),
});
function cleanCode(value) {
  return typeof value==='string'&&value.length<=60&&placementKey.test(value)?value:'';
}

export function createConversionState(state, hash, save, flush, {now=Date.now}={}) {
  const visitFacts=new Map();
  let visitDay='', lastHour;
  function memory() {
    const day=new Date(now()).toISOString().slice(0,10);
    if (day!==visitDay) {visitFacts.clear();visitDay=day;}
    return visitFacts;
  }
  function add(kind,facts) {
    const t=now();
    state.conversion ||= {startedAt:new Date(t).toISOString(),hours:{},confirmations:{}};
    const data=state.conversion, hour=Math.floor(t/hourMs);
    if(hour!==lastHour){
      for(const old of Object.keys(data.hours))if(Number(old)<hour-retentionHours)delete data.hours[old];
      lastHour=hour;
    }
    const rows=data.hours[hour]||={};
    const key=JSON.stringify([facts.page,facts.lang,facts.source,facts.medium,facts.campaign,facts.post]);
    if(!Object.hasOwn(rows,key)&&Object.keys(rows).length>=2000)return false;
    const counts=rows[key]||={};
    counts[kind]=(counts[kind]||0)+1;
    save();
    return true;
  }
  return {
    add,
    remember(client,facts) {
      const m=memory();
      if(m.size<100000)m.set(hash('attribution',client,facts.page),facts);
    },
    recalled(client,page) {return memory().get(hash('attribution',client,page));},
    confirm(kind,namespace,reference,facts) {
      if (!confirmationKinds.includes(kind)) throw Error('Unknown confirmation');
      const key=hash('receipt',namespace,reference);
      const record=state.conversion?.confirmations?.[key];
      if(record?.[kind]) {flush();return false;}
      const context=facts||record?.facts||eventFacts('');
      if(!add(kind,context)) throw Error('Conversion capacity reached');
      state.conversion.confirmations[key]={...record,[kind]:new Date(now()).toISOString(),facts:context};
      flush();
      return true;
    },
    between(start,end) {
      const data=state.conversion;
      if(!data)return {startedAt:null,rows:[]};
      const first=Math.ceil(start/hourMs),last=Math.ceil(end/hourMs),grouped=new Map();
      for(const [hour,rows] of Object.entries(data.hours)) {
        if(Number(hour)<first||Number(hour)>=last)continue;
        for(const [key,values] of Object.entries(rows)){
          if(!grouped.has(key)){
            const [page,lang,source,medium,campaign,post]=JSON.parse(key);
            grouped.set(key,{page,lang,source,medium,campaign,post,events:{}});
          }
          const counts=grouped.get(key).events;
          for(const [kind,n] of Object.entries(values))counts[kind]=(counts[kind]||0)+n;
        }
      }
      return {startedAt:data.startedAt,rows:[...grouped.values()]};
    }
  };
}
