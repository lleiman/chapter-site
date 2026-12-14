import {readFileSync} from 'node:fs';
import path from 'node:path';

export const documentaryKinds = {
  funding: {ru:'Гранты',en:'Funding'},
  lab: {ru:'Лаборатории',en:'Labs'},
  pitch: {ru:'Питчинги и рынки',en:'Pitches and markets'},
  commissioning: {ru:'Заказ фильма',en:'Commissioning'},
  distribution: {ru:'Публикация готового фильма',en:'Finished-film publication'},
  festival: {ru:'Фестивали готовых фильмов',en:'Finished-film festivals'}
};
export const documentaryStatuses = {
  open: {ru:'Приём открыт',en:'Open call'},
  rolling: {ru:'Постоянный приём',en:'Rolling submissions'},
  upcoming: {ru:'Набор объявлен',en:'Announced opening'},
  watchlist: {ru:'Следить за новым набором',en:'Watch for the next call'},
  closed: {ru:'Приём завершён',en:'Closed'},
  unverified: {ru:'Нужна проверка набора',en:'Call needs verification'}
};
const stageLabels = {
  idea:{ru:'Идея',en:'Idea'},development:{ru:'Разработка',en:'Development'},
  production:{ru:'Съёмки',en:'Production'},post:{ru:'Монтаж',en:'Post-production'},
  complete:{ru:'Готовый фильм',en:'Completed film'}
};
const DAY=86400000;
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(s)&&Number.isFinite(Date.parse(s));
const localized=(v,lang)=>typeof v==='string'?v:v?.[lang]||'';

export function loadDocumentaryRegistry(contentDir){
  const data=JSON.parse(readFileSync(path.join(contentDir,'documentary-opportunities.json'),'utf8'));
  if(!Array.isArray(data.records))throw Error('Documentary registry must contain records');
  const ids=new Set();
  for(const item of data.records){
    if(!/^[a-z0-9-]+$/.test(item.id)||ids.has(item.id))throw Error('Invalid or duplicate documentary ID');
    ids.add(item.id);
    if(!documentaryKinds[item.kind]||!documentaryStatuses[item.status])throw Error('Invalid documentary classification: '+item.id);
    if(!Array.isArray(item.stages)||!item.stages.length||item.stages.some(x=>!stageLabels[x]))throw Error('Invalid documentary stage: '+item.id);
    if(!validDate(item.checkedAt)||item.deadline&&!validDate(item.deadline)||item.opensAt&&!validDate(item.opensAt))throw Error('Invalid documentary dates: '+item.id);
    if(item.status==='upcoming'&&!item.opensAt)throw Error('An announced opening needs an evidence-backed date: '+item.id);
    for(const key of ['title','summary','eligibility','funding','materials','nextStep','deadlineNote']){
      if(!localized(item[key],'ru')||!localized(item[key],'en'))throw Error('Missing documentary translation: '+item.id+'/'+key);
    }
    if(!Array.isArray(item.sources)||!item.sources.length)throw Error('Missing documentary sources: '+item.id);
    for(const source of item.sources){
      const url=new URL(source.url);
      if(url.protocol!=='https:'||url.username||url.password||!source.label)throw Error('Invalid documentary source: '+item.id);
    }
  }
  return data;
}

// Date-only deadlines remain visible through their named day. The published
// source note carries any time-zone limitation; no next-year dates are inferred.
const deadlineEnd=value=>Date.parse(value)+(/^\d{4}-\d{2}-\d{2}$/.test(value)?DAY-1:0);
export function documentaryState(item,now=Date.now()){
  if(item.deadline&&deadlineEnd(item.deadline)<now)return 'closed';
  if(item.status==='closed')return 'closed';
  if(item.status==='upcoming'){
    return Date.parse(item.opensAt)>now?'upcoming':'unverified';
  }
  if(['open','rolling'].includes(item.status)&&now-Date.parse(item.checkedAt)>14*DAY)return 'unverified';
  if(item.status==='open'&&!item.deadline)return 'unverified';
  return item.status;
}

export function documentarySnapshot(registry,query={},now=Date.now()){
  const all=registry.records.map(item=>({...item,status:documentaryState(item,now),reportedStatus:item.status,
    eligibilityStatus:'needs_review',needsRecheck:now-Date.parse(item.checkedAt)>14*DAY||item.status==='upcoming'&&Date.parse(item.opensAt)<=now}));
  const q=String(query.q||'').slice(0,150).trim().toLowerCase();
  const results=all.filter(item=>(!query.kind||query.kind==='all'||item.kind===query.kind)&&
    (!query.stage||query.stage==='all'||item.stages.includes(query.stage))&&
    (!query.status||query.status==='all'||item.status===query.status)&&
    (!q||JSON.stringify([item.title,item.summary,item.eligibility,item.materials]).toLowerCase().includes(q)));
  return {version:registry.version,sourceStatus:'editorial_directory',reviewedAt:registry.reviewedAt,
    count:results.length,total:all.length,records:results,
    monitoring:{mode:'editorial_source_review',reviewAfterDays:14,automaticSourceVerification:false},
    disclaimer:'Official-source editorial directory, not a complete live feed. Applicant eligibility is unverified. Funding, markets, paid labs, commissions and finished-film publication have different economics.'};
}

export function renderDocumentaryRadar(registry,lang='ru',now=Date.now()){
  lang=lang==='en'?'en':'ru';
  const en=lang==='en',snapshot=documentarySnapshot(registry,{},now);
  const t=en?{
    title:'Documentary cinema.',intro:'Find support for development and filming, a commissioning editor, or a route for a finished film. Each programme lists its stage, application status and source.',
    kind:'ROUTE',stage:'YOUR PROJECT STAGE',status:'CALL STATUS',all:'All',
    count:'programmes',date:'Source review',summary:'Conditions and application materials',
    funding:'Support and costs',eligibility:'Who can apply',materials:'What to prepare',next:'Next step',deadline:'Application window',
    source:'Official source',empty:'No programmes match these filters.',
    note:'Calls are checked editorially. An expired or stale listing is never automatically renewed. Before applying, verify the current rules, applicant eligibility and fees with the organiser.',
    review:'The application status needs a fresh source check.',
    noGuarantee:'Selection and payment are not guaranteed. Labs and markets may charge fees.'
  }:{
    title:'Документальное кино.',intro:'Поддержка разработки и съёмок, редакционный заказ и маршруты для готового фильма. В каждой программе указаны стадия проекта, статус набора и первоисточник.',
    kind:'МАРШРУТ',stage:'СТАДИЯ ВАШЕГО ПРОЕКТА',status:'СТАТУС НАБОРА',all:'Все',
    count:'программ',date:'Проверка источника',summary:'Условия и материалы для заявки',
    funding:'Поддержка и расходы',eligibility:'Кто может подать',materials:'Что подготовить',next:'Следующий шаг',deadline:'Сроки подачи',
    source:'Официальный источник',empty:'Нет программ, соответствующих этим фильтрам.',
    note:'Условия проверяются редакционно. Истёкшая или устаревшая запись не продлевается автоматически. Перед подачей сверьте действующие правила, допуск заявителя и сборы у организатора.',
    review:'Статус набора требует новой проверки первоисточника.',
    noGuarantee:'Отбор и выплата не гарантированы. Лаборатории и рынки могут быть платными.'
  };
  const select=(name,label,options)=>`<label>${label}<select name="${name}"><option value="all">${t.all}</option>${Object.entries(options).map(([value,text])=>`<option value="${value}">${escape(text[lang])}</option>`).join('')}</select></label>`;
  const cards=snapshot.records.map(item=>{
    const text=key=>escape(localized(item[key],lang));
    return `<article class="id-doc-card" data-doc-kind="${item.kind}" data-doc-stage="${item.stages.join(' ')}" data-doc-status="${item.status}" id="doc-${item.id}">
      <div class="id-doc-card-top"><span>${escape(documentaryKinds[item.kind][lang])}</span><span class="id-doc-status" data-status="${item.status}">${escape(documentaryStatuses[item.status][lang])}</span></div>
      <h3>${text('title')}</h3><p>${text('summary')}</p>
      <div class="id-doc-meta">${item.stages.map(s=>escape(stageLabels[s][lang])).join(' · ')}</div>
      <dl class="id-doc-facts"><div><dt>${t.funding}</dt><dd>${text('funding')}</dd></div><div><dt>${t.deadline}</dt><dd>${text('deadlineNote')}</dd></div></dl>
      ${item.needsRecheck?`<p class="id-doc-review">${t.review}</p>`:''}
      <details><summary>${t.summary}</summary><dl><dt>${t.eligibility}</dt><dd>${text('eligibility')}</dd><dt>${t.materials}</dt><dd>${text('materials')}</dd><dt>${t.next}</dt><dd>${text('nextStep')}</dd></dl></details>
      <footer><span>${t.date}: <time datetime="${escape(item.checkedAt)}">${escape(item.checkedAt.slice(0,10))}</time></span><div>${item.sources.map((s,i)=>`<a href="${escape(s.url)}" target="_blank" rel="noopener noreferrer">${t.source}${i?' '+(i+1):''} ↗</a>`).join('')}</div></footer>
    </article>`;
  }).join('');
  return `<section class="id-section id-documentary" id="documentary-radar" aria-labelledby="id-documentary-title" data-documentary-radar data-lang="${lang}">
    <div class="id-section-code">DOCUMENTARY / ${en?'FUNDING · DEVELOPMENT · COMMISSIONS':'ФИНАНСИРОВАНИЕ · РАЗРАБОТКА · ЗАКАЗЫ'}</div>
    <header><h2 id="id-documentary-title">${t.title}</h2><p>${t.intro}</p></header>
    <form class="id-doc-filters" data-doc-filters hidden>${select('kind',t.kind,documentaryKinds)}${select('stage',t.stage,stageLabels)}${select('status',t.status,documentaryStatuses)}</form>
    <p class="id-doc-count" data-doc-count role="status" aria-live="polite">${snapshot.count} ${t.count}</p>
    <div class="id-doc-grid">${cards}</div><p data-doc-empty hidden>${t.empty}</p>
    <p class="id-legal">${t.note} ${t.noGuarantee}</p>
    <script type="module" src="/assets/documentary-radar.js"></script>
  </section>`;
}
