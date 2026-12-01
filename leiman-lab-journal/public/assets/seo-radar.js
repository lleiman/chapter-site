const root=document.querySelector('.seo-radar'),en=root.dataset.lang==='en',q=id=>document.getElementById(id),tr=(ru,enText)=>en?enText:ru;
const unknown=tr('Неизвестно','Unknown'), rows=[], sitemapSet=new Set(), pageMap=new Map();
function cell(row,value){const el=document.createElement('td');el.textContent=String(value??'—');row.append(el);return el}
function link(row,url,label){const el=cell(row,'');const a=document.createElement('a');a.href=url;a.textContent=label||url;el.append(a)}
function kpi(label,value){const d=document.createElement('div'),b=document.createElement('b'),p=document.createElement('span');b.textContent=value;p.textContent=label;d.append(p,b);q('seo-kpis').append(d)}
async function traffic(){try{const r=await fetch('/api/public/analytics',{cache:'no-store'});if(!r.ok)throw Error(r.status);const a=await r.json();q('seo-kpis').replaceChildren();kpi(tr('Публикации','Articles'),a.articles.length);kpi(tr('Просмотры','Views'),a.totals.views);kpi(tr('Дочитывания','Reads'),a.totals.reads);kpi('Telegram UTM',a.totals.telegramViews);q('seo-traffic').replaceChildren();for(const x of a.articles){const row=document.createElement('tr');link(row,'/articles/'+x.slug,x.title);for(const k of ['views','reads','telegramViews'])cell(row,x[k]);q('seo-traffic').append(row)}}catch(e){q('seo-kpis').textContent=tr('Данные недоступны','Metrics unavailable')}}
async function inventory(){const r=await fetch('/sitemap.xml',{cache:'no-store'});if(!r.ok)throw Error('sitemap HTTP '+r.status);const d=new DOMParser().parseFromString(await r.text(),'application/xml');if(d.querySelector('parsererror'))throw Error('Invalid sitemap XML');const list=Array.from(d.getElementsByTagNameNS('*','url')).map(n=>n.getElementsByTagNameNS('*','loc')[0]?.textContent?.trim()).filter(Boolean).filter(u=>new URL(u).origin===location.origin);sitemapSet.clear();for(const u of list)sitemapSet.add(u);const sel=q('seo-target'),prev=sel.value;sel.replaceChildren();for(const u of sitemapSet){const opt=document.createElement('option');opt.value=u;opt.textContent=new URL(u).pathname;sel.append(opt)}if(sitemapSet.has(prev))sel.value=prev;else if(sitemapSet.has(location.origin+'/articles/mao-muscular-architecture'))sel.value=location.origin+'/articles/mao-muscular-architecture';campaign();return [...sitemapSet]}
const checks=(doc,r,url)=>{const meta=n=>doc.querySelector('meta[name="'+n+'"]')?.content?.trim()||'';const title=doc.title.trim(),desc=meta('description'),canon=doc.querySelector('link[rel="canonical"]')?.href||'',canonicalRaw=doc.querySelector('link[rel="canonical"]')?.getAttribute('href')||'',h1=doc.querySelectorAll('h1').length,robots=[meta('robots'),meta('googlebot'),r.headers.get('x-robots-tag')||''].join(' ');const alts=[...doc.querySelectorAll('link[rel="alternate"][hreflang]')].map(a=>({lang:a.hreflang,href:a.getAttribute('href')}));const canonOK=canonicalRaw?new URL(canonicalRaw,url).href===url:false;return {url,http:r.status,title,desc,h1,canonical:canonOK?'OK':canonicalRaw||'—',robots:/\b(noindex|none)\b/i.test(robots)?'NOINDEX':'OK',alts,index:unknown,final:r.url}};
async function inspect(url){try{const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(12000)});const doc=new DOMParser().parseFromString(await r.text(),'text/html');return checks(doc,r,url)}catch(e){return {url,http:'ERROR',title:'',desc:'',h1:0,canonical:'—',robots:unknown,alts:[],index:unknown,final:''}}}
function hreflang(r){if(!r.alts.length)return '—';const bad=r.alts.filter(a=>{try{const u=new URL(a.href,r.url).href;const target=pageMap.get(u);return !sitemapSet.has(u)||!target||target.http!==200||!target.alts.some(b=>new URL(b.href,u).href===r.url)}catch{return true}});return bad.length?'CHECK':r.alts.map(a=>a.lang).join(' / ')}
function render(){const filter=q('seo-filter').value.toLowerCase();q('seo-results').replaceChildren();for(const x of rows){if(!x.url.toLowerCase().includes(filter)&&!x.title.toLowerCase().includes(filter))continue;const r=document.createElement('tr');link(r,x.url,new URL(x.url).pathname);cell(r,x.http+(x.final&&x.final!==x.url?' ↪':''));cell(r,x.title||'—');cell(r,x.desc?x.desc.length+' chars':'—');cell(r,x.h1);cell(r,x.canonical);cell(r,x.robots);cell(r,hreflang(x));cell(r,indexStatuses.get(x.url) ?? x.index);q('seo-results').append(r)}}
async function audit(){const b=q('seo-run');b.disabled=true;q('seo-export').disabled=true;try{const list=await inventory();rows.length=0;pageMap.clear();const robots=await fetch('/robots.txt',{cache:'no-store'}).then(r=>r.ok?r.text():'').catch(()=> '');const robotNote=robots.includes('Sitemap:')?tr('robots.txt: содержит Sitemap','robots.txt: contains Sitemap'):tr('robots.txt: проверьте','robots.txt: check');let done=0;for(let i=0;i<list.length;i+=4){const part=await Promise.all(list.slice(i,i+4).map(inspect));for(const x of part){rows.push(x);pageMap.set(x.url,x);done++}q('seo-status').textContent=done+'/'+list.length+' · '+robotNote;render()}const bad=rows.filter(x=>x.http!==200||x.final!==x.url||!x.title||!x.desc||x.h1!==1||x.canonical!=='OK'||x.robots!=='OK'||hreflang(x)==='CHECK').length;q('seo-status').textContent=new Date().toLocaleString()+' · '+done+'/'+list.length+' · '+tr('Страниц требуют проверки: ','Pages flagged for review: ')+bad+' · '+robotNote+' · '+tr('правила robots.txt проверяются вручную','Review robots.txt rules manually');q('seo-export').disabled=false}catch(e){q('seo-status').textContent=tr('Ошибка аудита: ','Audit error: ')+e.message}finally{b.disabled=false}}
function csvLine(vals){return vals.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')}
q('seo-export').addEventListener('click',()=>{const a=document.createElement('a');const csv=[csvLine(['Checked at','URL','HTTP','Title','Description','H1','Canonical','Robots meta','Hreflang','Google index']),...rows.map(x=>csvLine([new Date().toISOString(),x.url,x.http,x.title,x.desc,x.h1,x.canonical,x.robots,hreflang(x),indexStatuses.get(x.url) ?? x.index]))].join('\n');const u=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'}));a.href=u;a.download='leiman-seo-audit-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)});
function parseCSV(text){text=text.replace(/^\uFEFF/,'');const delim=text.split(/\r?\n/)[0].includes(';')?';':',';let records=[],record=[],field='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted}else if(!quoted&&c===delim){record.push(field);field=''}else if(!quoted&&c==='\n'){record.push(field.replace(/\r$/,''));records.push(record);record=[];field=''}else field+=c}if(field||record.length){record.push(field.replace(/\r$/,''));records.push(record)}return records}
q('seo-gsc').addEventListener('change',async e=>{q('seo-gsc-rows').replaceChildren();try{const f=e.target.files[0];if(!f)return;if(f.size>5e6)throw Error('CSV > 5 MB');const data=parseCSV(await f.text()),head=(data.shift()||[]).map(s=>s.trim().toLowerCase());const idx=[['top pages','pages','page','url','страницы','популярные страницы','самые популярные страницы'],['clicks','клики'],['impressions','показы'],['ctr'],['position','позиция','средняя позиция']].map(opts=>head.findIndex(x=>opts.includes(x)));if(idx.some(i=>i<0))throw Error(tr('Нужен экспорт отчёта «Страницы» с пятью столбцами','Expected a Pages export with five columns'));let n=0;for(const v of data){let u;try{u=new URL(v[idx[0]])}catch{continue}if(u.origin!==location.origin)continue;const row=document.createElement('tr');link(row,u.href,u.pathname);for(const i of idx.slice(1))cell(row,v[i]);q('seo-gsc-rows').append(row);n++}q('seo-gsc-status').textContent=f.name+' · '+n+' · '+tr('Импортировано локально; период из выбранного отчёта. Не подтверждает индексацию всех страниц.','Imported locally; date range is from your report. Not an index-status report.')}catch(err){q('seo-gsc-status').textContent=err.message}});
function campaign(){const val=q('seo-target').value;if(!val)return;const u=new URL(val);u.searchParams.set('utm_source',q('seo-channel').value);u.searchParams.set('utm_medium',({telegram:'messenger',instagram:'social',linkedin:'social',reddit:'social',substack:'email',newsletter:'email'}[q('seo-channel').value]||'referral'));u.searchParams.set('utm_campaign',q('seo-campaign').value.trim()||'seo-radar');q('seo-link').value=u.href}

const liveForm = q('seo-gsc-live');
const indexStatuses = new Map();
const numberFormat = new Intl.NumberFormat(en ? 'en' : 'ru', { maximumFractionDigits: 2 });
const percentageFormat = new Intl.NumberFormat(en ? 'en' : 'ru', { style: 'percent', maximumFractionDigits: 2 });
function renderMetrics(row, result) {
  cell(row, numberFormat.format(result.clicks));
  cell(row, numberFormat.format(result.impressions));
  cell(row, percentageFormat.format(result.ctr));
  cell(row, numberFormat.format(result.position));
}
liveForm.addEventListener('submit', async event => {
  event.preventDefault();
  const mode = event.submitter?.value || 'performance';
  const inspection = mode === 'inspection';
  const status = q(inspection ? 'seo-inspection-status' : 'seo-gsc-status');
  const passwordField = q('seo-gsc-password');
  let password = passwordField.value;
  if (!password) {
    try { password = sessionStorage.getItem('ll-admin-pw'); } catch {}
  }
  if (!password) {
    status.textContent = tr('Введите пароль редактора.', 'Enter the editor password.');
    passwordField.focus();
    return;
  }

  const buttons = liveForm.querySelectorAll('button');
  for (const button of buttons) button.disabled = true;
  status.textContent = tr('Запрашиваю данные Google…', 'Requesting Google data…');
  try {
    const options = { headers: { 'X-Admin-Password': password }, cache: 'no-store' };
    if (inspection) {
      options.method = 'POST';
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify({ url: q('seo-inspection-url').value.trim() || `${location.origin}/`, language: en ? 'en' : 'ru' });
    }
    const response = await fetch(`/api/admin/seo-radar/${mode}`, options);
    const data = await response.json();
    if (!response.ok) {
      if (response.status === 401) throw new Error(tr('Неверный пароль редактора.', 'Incorrect editor password.'));
      if (data.error === 'invalid_url') throw new Error(tr('Введите полный URL на leimanlab.com.', 'Enter a full leimanlab.com URL.'));
      if (response.status === 503) throw new Error(tr('Подключение Google Search Console ещё не готово.', 'The Google Search Console connection is unavailable.'));
      throw new Error(tr('Google Search Console не вернул данные.', 'Google Search Console did not return data.'));
    }

    if (inspection) {
      const result = data.status;
      const summary = result?.coverageState || result?.verdict || unknown;
      indexStatuses.set(data.url, summary);
      status.textContent = `${new URL(data.url).pathname} · ${summary}${result?.lastCrawlTime ? ` · ${tr('Последний обход', 'Last crawl')}: ${new Date(result.lastCrawlTime).toLocaleString()}` : ''}`;
      render();
      return;
    }

    if (mode === 'history') {
      const historyRows = document.createDocumentFragment();
      for (const result of [...data.rows].reverse()) {
        const row = document.createElement('tr');
        cell(row, result.date);
        renderMetrics(row, result);
        historyRows.append(row);
      }
      q('seo-history-rows').replaceChildren(historyRows);
      q('seo-history').hidden = false;
      status.textContent = data.collectedAt
        ? `${tr('Последний сбор', 'Last collection')} · ${new Date(data.collectedAt).toLocaleString()} · ${data.rows.length} ${tr('дат', 'dates')}`
        : tr('Первый сбор ещё не завершён.', 'The first collection is pending.');
      return;
    }

    const pageRows = document.createDocumentFragment();
    let count = 0;
    for (const result of data.rows) {
      let url;
      try { url = new URL(result.keys?.[0]); } catch { continue; }
      if (url.origin !== location.origin) continue;
      const row = document.createElement('tr');
      link(row, url.href, url.pathname + url.search);
      renderMetrics(row, result);
      pageRows.append(row);
      count++;
    }
    q('seo-gsc-rows').replaceChildren(pageRows);
    status.textContent = `Google Search Console · ${data.startDate} — ${data.endDate} · ${count} ${tr('строк', 'rows')}`;
  } catch (error) {
    status.textContent = error.message;
  } finally {
    for (const button of buttons) button.disabled = false;
  }
});
for(const id of ['seo-target','seo-channel','seo-campaign'])q(id).addEventListener('input',campaign);
q('seo-copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(q('seo-link').value);q('seo-copy').textContent=tr('СКОПИРОВАНО','COPIED')}catch{q('seo-link').select()}});
q('seo-filter').addEventListener('input',render);q('seo-run').addEventListener('click',audit);traffic();inventory().then(a=>{q('seo-status').textContent=a.length+' '+tr('URL в sitemap. Запустите проверку.','URLs in sitemap. Run the audit.')}).catch(e=>{q('seo-status').textContent=e.message});
