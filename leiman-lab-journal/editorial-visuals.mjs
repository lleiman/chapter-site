// Reviewed article-specific visual explanations. No new empirical claims or article text changes.
const red='#B32434', ink='#181817', muted='#6c655d', blue='#42677b', line='#cac6bd';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tr=(lang,ru,en)=>lang==='ru'?ru:en;
const svg=(body,title,h=200)=>`<svg xmlns="http://www.w3.org/2000/svg" class="figure-plot" role="img" aria-label="${esc(title)}" viewBox="0 0 360 ${h}" width="100%">${body}</svg>`;
const text=(x,y,s,opts='')=>`<text x="${x}" y="${y}" fill="${ink}" font-size="11" ${opts}>${esc(s)}</text>`;
const path=(d,stroke=muted,extra='')=>`<path d="${d}" fill="none" stroke="${stroke}" ${extra}/>`;
function figure(title,body,note,kind='diagram'){
 return `<figure class="editorial-figure" data-figure-kind="${kind}"><div class="editorial-figure-title">${esc(title)}</div>${body}<figcaption>${esc(note)}</figcaption></figure>`;
}
// Real text remains legible when the article column contracts. Each row has an
// explicit domain so separate scales in a single figure are never conflated.
function bars(rows,title){
 return `<dl class="figure-bars" aria-label="${esc(title)}">${rows.map(([label,value,max,color=red,display=value],i)=>
  `<div style="--step:${i}"><dt>${esc(label)}</dt><dd>${esc(display)}<span aria-hidden="true"><i style="width:${100*value/max}%;background:${color}"></i></span></dd></div>`
 ).join('')}</dl>`;
}
function seo(lang){
 const t=tr(lang,'Два разных измерения Google','Two different Google measurements');
 const rows=[[tr(lang,'Проверено URL','URLs inspected'),46,46,muted],[tr(lang,'Статус PASS','PASS verdict'),42,46,red]];
 const other=[[tr(lang,'Строки страниц','Page rows'),23,23,blue],[tr(lang,'Строки запросов','Query rows'),22,23,blue],[tr(lang,'Пары страница–запрос','Page–query rows'),22,23,blue]];
 return figure(t,bars(rows,tr(lang,'Проверено URL','URLs inspected'))+'<div class="micro muted figure-axis-label">'+tr(lang,'SEARCH ANALYTICS · ЧИСЛО СТРОК, ОТДЕЛЬНАЯ ШКАЛА','SEARCH ANALYTICS · ROW COUNTS, SEPARATE SCALE')+'</div>'+bars(other,tr(lang,'Число строк','Row counts')),tr(lang,'30.11 и 01.12.2026: одинаковое число строк в двух срезах. Строки поиска не являются подмножеством 42 PASS; это не воронка. Источник: данные SEO-002 [1–2].','30 Nov and 1 Dec 2026: identical row counts in both snapshots. Search rows are not a subset of the 42 PASS verdicts; this is not a funnel. Source: SEO-002 data [1–2].'),'data-chart');
}
function future(lang){
 const title=tr(lang,'Карта зависимостей: от посылок к выводу','Dependency map: from premises to conclusion');
 const labels=tr(lang,['Посылка A','Посылка B','Шаг C','Вывод D'],['Premise A','Premise B','Step C','Conclusion D']);
 const notes=tr(lang,['Открыть определения и исходные данные.','Проверить допущения независимо от A.','Проверить правило, связывающее A и B.','Проследить зависимость вывода от C; при изменении посылки перепроверить путь.'],['Inspect definitions and original data.','Check assumptions independently of A.','Verify the rule connecting A and B.','Trace the conclusion back through C; recheck the path if a premise changes.']);
 const positions=[[36,29],[36,105],[186,67],[324,67]];
 const edges=['M58 29 H89 Q107 29 107 48 V49 Q107 67 125 67 H164',
   'M58 105 H89 Q107 105 107 86 V85 Q107 67 125 67 H164','M208 67 H302'];
 const diagram=edges.map((d,i)=>path(d,muted,`data-branch="${i}" stroke-width="1.35"`)).join('')+
   path('M155 62 L162 67 L155 72 M293 62 L300 67 L293 72',muted,'stroke-width="1.35"')+
   positions.map(([x,y],i)=>`<g transform="translate(${x} ${y})" data-node="${i}"><circle r="22" stroke="${i===3?red:ink}" fill="${i===3?red:'#f2f0e9'}"/><text y="6" text-anchor="middle" font-size="17" font-weight="700" fill="${i===3?'#fff':ink}">${'ABCD'[i]}</text></g>`).join('');
 const details=labels.map((label,i)=>`<details data-step="${i}"><summary>${esc(label)}</summary><div>${esc(notes[i])}</div></details>`).join('');
 const description=tr(lang,'Из посылок A и B следует шаг C, из шага C следует вывод D.','A and B feed into step C. C leads to conclusion D.');
 return figure(title,svg(diagram,description,134)+details,tr(lang,'Условный пример навигации по аргументу из FUTURE-001; не реконструкция доказательства Римана. Раскройте узлы, чтобы увидеть, что требуется проверить.','Illustrative argument-navigation example from FUTURE-001, not a reconstruction of the Riemann proof. Expand the nodes to see what needs checking.'),'dependency-map');
}
function income(lang){
 const title=tr(lang,'Из чего складывается Opportunity Fit Score','What makes up the Opportunity Fit Score');
 const names=tr(lang,['Навыки','Формальная доступность','Экономика','Надёжность источника','Срок и подготовка','Цели и формат','Конкуренция'],['Skills','Eligibility','Economics','Source reliability','Time and preparation','Goals and format','Competition']);
 const weights=[25,20,15,15,10,10,5];
 return figure(title,bars(names.map((n,i)=>[n,weights[i],25,i===1?blue:red]),title)+'<div style="border-top:1px solid '+line+';padding-top:8px;font-weight:600">'+tr(lang,'100 баллов максимум · жёсткий запрет на участие имеет приоритет','100 points maximum · hard disqualification overrides the score')+'</div>',tr(lang,'Веса из предложенной модели в разделе 04 статьи. Это не вероятность победы или получения работы; веса не валидированы. Неизвестное значение нельзя подменять нулём.','Weights from the proposed model in section 04. Not a probability of winning or getting hired; weights are unvalidated. Unknown values must not silently become zero.'),'model-weights');
}
function attention(lang){
 const title=tr(lang,'Концентрация доходов: что означает тяжёлый хвост','Income concentration: what a heavy tail means');
 // Hypothetical Pareto survival distributions with arbitrary dimensionless x >= 1.
 const x=v=>35+Math.log(v)/Math.log(16)*310,y=v=>146-v*120;
 const alphas=[1.5,2,3], colors=[blue,red,muted], ticks=[1,2,4,8,16];
 let b=[0,.25,.5,.75,1].map(v=>path(`M35 ${y(v)}H345`,line,'stroke-width=".6"')+
  text(31,y(v)+3,100*v+'%','text-anchor="end"')).join('');
 b+=ticks.map(v=>text(x(v),161,v,'text-anchor="middle"')).join('');
 b+=text(190,179,tr(lang,'Условный порог дохода (лог. шкала)','Illustrative income threshold (log scale)'),'text-anchor="middle"');
 // Use the same survival function for the lines, point labels and readout.
 const survival=(v,a)=>Math.pow(v,-a);
 b+=alphas.map((a,j)=>{
  const d=Array.from({length:97},(_,i)=>{
    const v=Math.pow(16,i/96);
    return (i?'L':'M')+x(v).toFixed(2)+' '+y(survival(v,a)).toFixed(2);
  }).join(' ');
  return path(d,colors[j],`class="figure-curve" stroke-width="${j===1?2.1:1.4}" stroke-dasharray="${['6 3','none','1.5 2.5'][j]}"`);
 }).join('');
 const percentages=new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:3});
 const steps=ticks.map(v=>({threshold:v,x:x(v),points:alphas.map(a=>({
   cy:y(survival(v,a)),value:percentages.format(survival(v,a))
 }))}));
 b+=`<g class="curve-probe" transform="translate(${x(2)} 0)">${path('M0 20V146',muted,'stroke-dasharray="2 2"')}${steps[1].points.map(({cy},i)=>`<circle cy="${cy}" r="2.6" fill="${colors[i]}"/>`).join('')}</g>`;
 const control=`<div class="curve-reader" data-steps="${esc(JSON.stringify(steps))}">
   <label hidden>${tr(lang,'Порог дохода','Income threshold')} <input type="range" min="0" max="${steps.length-1}" step="1" value="1" aria-valuetext="2"></label>
   <output><b>${tr(lang,'Порог','Threshold')} <span>2</span></b>
    ${alphas.map((a,i)=>`<span style="--series:${colors[i]}">α = ${a.toLocaleString(lang)}<strong>${steps[1].points[i].value}</strong></span>`).join('')}
   </output></div>`;
 return figure(title,svg(b,title,190)+control,tr(lang,'Схематические функции выживания P(X ≥ x)=x⁻ᵅ при x≥1. Красная линия иллюстрирует параметр α=2, упомянутый в статье. Не данные Patreon и не оценка доли авторов с определённым заработком. Конвенция α здесь задана для иллюстрации.','Illustrative survival functions P(X ≥ x)=x⁻ᵅ for x≥1. The red line illustrates α=2 mentioned in the article. Not Patreon data or estimates of actual earnings shares; the α convention is defined here for illustration.'),'illustrative-chart');
}
function film(lang){
 const title=tr(lang,'Сколько должна составлять вероятность победы?','What win probability would break even?');
 const a=tr(lang,'Приз $50 000','Prize $50,000'),b=tr(lang,'Приз $1 000 000','Prize $1,000,000');
 const cost=tr(lang,'80 ч × $20 + $600 = $2 200','80 h × $20 + $600 = $2,200');
 const body=`<div class="figure-formula">${esc(cost)}</div>`+
   bars([[a,4.4,5,red,'4.4%'],[b,.22,5,red,'0.22%']],title)+
   '<div class="figure-scale" aria-hidden="true">'+[0,1,2,3,4,5].map(i=>'<span>'+i+'%</span>').join('')+'</div>';
 return figure(title,body,tr(lang,'Условный расчёт из раздела 06: затраты / денежный приз. Единая шкала 0–5%. Не реальные шансы победы, не текущий список открытых конкурсов; налоги и другие выгоды исключены.','Hypothetical section 06 calculation: cost / cash prize. Shared 0–5% scale. Not actual odds or current open calls; taxes and other benefits excluded.'),'calculation');
}
function embed(lang,id,title,note,height){
 const online='/research/editorial-figure/'+id+'?lang='+lang;
 const filename='editorial-'+id+'.html';
 return figure(title,'<iframe title="'+esc(title)+'" src="'+online+'" loading="lazy" sandbox="allow-scripts" style="width:100%;height:'+height+'px;border:0;display:block" referrerpolicy="same-origin"></iframe><a href="'+online+'" target="_blank" rel="noopener">'+tr(lang,'Открыть отдельно','Open separately')+' ↗</a> · <a href="/files/'+filename+'" download>'+tr(lang,'Скачать HTML','Download HTML')+' ↓</a>',note,'interactive');
}
const sections={
 'seo-indexation-baseline':{match:/^01\s*\//,render:seo},
 'future-beyond-text':{match:/^(От текста к моделям|From text to models)$/i,render:future},
 'ai-income-opportunities':{match:/^04\s*\//,render:income},
 'attention-economy-ai-2026':{match:/^02\s*\//,render:attention},
 'ai-film-competitions-2026':{match:/^06\s*\//,render:film},
 'security-gap-ai-2026':{match:/^03\s*\//,render:lang=>embed(lang,'security-gap',tr(lang,'Окно до эффективной защиты','The window before effective protection'),tr(lang,'Модель определения из раздела 03. Все выбранные моменты условны; не данные инцидентов и не прогноз.','Model of the definition in section 03. Selected times are hypothetical, not incident data or forecasts.'),390)},
 'period-poluraspada-novogo':{match:/^07\s*\//,render:lang=>embed(lang,'novelty',tr(lang,'Три независимых периода полураспада','Three independent half-lives'),tr(lang,'Условные кривые для предложенных определений раздела 07; экспоненциальная форма выбрана для демонстрации, а не установлена исследованиями.','Illustrative curves for the proposed section 07 definitions; exponential form is a demonstration choice, not established by the research.'),490)}
};
export const editorialVisualSlugs=Object.keys(sections);
export function renderEditorialVisual(slug,lang,heading){
 if(!['ru','en'].includes(lang))return '';
 const item=sections[slug];
 return item&&typeof heading==='string'&&item.match.test(heading.trim())?item.render(lang):'';
}

// GA-001. Keep the original source files available while setting their labels
// as real article text. The film diagram reuses the exact authored coordinates.
export function renderSoundFigure(illustration) {
 if (typeof illustration?.src!=='string') return '';
 const source=illustration.src.match(/^\/assets\/sonic-(dimensions|space|film|workflow)-(ru|en)\.svg$/);
 if (!source) return '';
 const [,kind,lang]=source;
 const label=(ru,en)=>tr(lang,ru,en);
 let title,body;
 if (kind==='dimensions') {
   title=label('Девять измерений','Nine dimensions');
   const names=label(['Психология','Драматургия','Гармония','Ритм','Тембр','Пространство','Вокал','Микрозвук','Динамика'],
     ['Psychology','Dramaturgy','Harmony','Rhythm','Timbre','Space','Voice','Micro-sound','Dynamics']);
   body=`<ol class="score-grid">${names.map((name,i)=>`<li style="--step:${i}">${i===4?`<strong>${name}</strong>`:name}</li>`).join('')}</ol>`;
 } else if (kind==='space') {
   title=label('Три звуковых плана','Three sonic planes');
   const planes=label([['Передний план','голос, дыхание'],['Средний план','инструменты, пульс'],['Дальний план','дрон, отражения']],
     [['Foreground','voice, breath'],['Middle ground','instruments, pulse'],['Background','drone, reflections']]);
   const arcs=planes.map(([name,detail],i)=>{
     const radius=38+52*i, top=161-radius;
     return path(`M${161-radius} 161 a${radius} ${radius} 0 0 1 ${radius} -${radius}`,i===0?red:muted,
        `class="figure-curve" stroke-width="${i===0?3:1.3}"`)+
       path(`M161 ${top} H184`,line)+text(188,top+2,name,'font-weight="700"')+text(188,top+15,detail);
   }).join('');
   body=svg(arcs+'<circle cx="161" cy="161" r="5" fill="'+ink+'"/>',planes.flat().join(', '),177);
 } else if (kind==='film') {
   title='BADMAN / What Will You Become';
   const phases=label(['Классика','Речь','Пауза','Гитары','Титр'],['Classical','Narration','Pause','Guitars','Title']);
   body=`<svg class="figure-plot" role="img" aria-label="${esc(illustration.caption)}" width="100%" viewBox="55 167 865 303">
     ${path('M65 190V450H910 M65 265H910 M65 350H910',line,'stroke-width="1.8"')}
     ${path('M65 370 L205 340 L390 360 L510 315 L580 425 L585 230 L735 215 L850 250 L910 420',red,
       'class="figure-curve" stroke-width="6" stroke-linejoin="round"')}
     <circle cx="580" cy="425" r="8" fill="${ink}"/><circle cx="735" cy="215" r="8" fill="${ink}"/>
    </svg><div class="figure-scale">${phases.map(s=>`<span>${s}</span>`).join('')}</div><div class="figure-scale"><span>0:00</span><span>1:35</span></div>`;
 } else {
   title=label('От замысла к композиции','From intent to composition');
   const stages=label([['Замысел','ядро, жанр, голос'],['Форма','развитие, паузы, контраст'],['Промпты','Lyrics • Style • Exclude'],['Suno','генерация, отбор, монтаж']],
    [['Intent','core, genre, voice'],['Form','development, rests, contrast'],['Prompts','Lyrics • Style • Exclude'],['Suno','generation, selection, editing']]);
   body=`<ol class="editorial-figure-items">${stages.map(([name,detail])=>`<li><strong>${name}</strong><span>${detail}</span></li>`).join('')}</ol>`;
 }
 return figure(title,body,illustration.caption||'','score-'+kind);
}
