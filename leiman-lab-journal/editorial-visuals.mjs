// Reviewed article-specific visual explanations. No new empirical claims or article text changes.
const red='#B32434', ink='#181817', muted='#66615a', blue='#486f83', line='#c9c5bc';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tr=(lang,ru,en)=>lang==='ru'?ru:en;
const svg=(body,title,h=200)=>'<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+esc(title)+'" viewBox="0 0 360 '+h+'" width="100%" style="display:block;height:auto;max-width:760px;margin:0 auto;font-family:inherit">'+body+'</svg>';
const text=(x,y,s,opts='')=>'<text x="'+x+'" y="'+y+'" fill="'+ink+'" font-size="11" '+opts+'>'+esc(s)+'</text>';
const rect=(x,y,w,h,fill,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" '+extra+'/>';
const path=(d,stroke=muted,extra='')=>'<path d="'+d+'" fill="none" stroke="'+stroke+'" '+extra+'/>';
const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
function figure(title,body,note,kind='diagram'){
 return '<figure class="editorial-figure" data-figure-kind="'+kind+'"><div class="editorial-figure-title">'+esc(title)+'</div>'+body+'<figcaption>'+esc(note)+'</figcaption></figure>';
}
function bars(rows,title){
 let b='';for(let i=0;i<rows.length;i++){const [label,value,max,color]=rows[i],y=12+i*42;
 b+=text(8,y+9,label)+text(350,y+9,String(value),'text-anchor="end" font-weight="650"');
 b+=rect(8,y+16,344,8,line)+rect(8,y+16,344*value/max,8,color||red);}
 return svg(b,title,rows.length*42+5);
}
function seo(lang){
 const t=tr(lang,'Два разных измерения Google','Two different Google measurements');
 const rows=[[tr(lang,'Проверено URL','URLs inspected'),46,46,muted],[tr(lang,'Статус PASS','PASS verdict'),42,46,red]];
 const other=[[tr(lang,'Строки страниц','Page rows'),23,23,blue],[tr(lang,'Строки запросов','Query rows'),22,23,blue],[tr(lang,'Пары страница–запрос','Page–query rows'),22,23,blue]];
 return figure(t,bars(rows,t)+'<div class="micro muted" style="margin:10px 0">'+tr(lang,'SEARCH ANALYTICS · ЧИСЛО СТРОК, ОТДЕЛЬНАЯ ШКАЛА','SEARCH ANALYTICS · ROW COUNTS, SEPARATE SCALE')+'</div>'+bars(other,t),tr(lang,'30.11 и 01.12.2026: одинаковое число строк в двух срезах. Строки поиска не являются подмножеством 42 PASS; это не воронка. Источник: данные SEO-002 [1–2].','30 Nov and 1 Dec 2026: identical row counts in both snapshots. Search rows are not a subset of the 42 PASS verdicts; this is not a funnel. Source: SEO-002 data [1–2].'),'data-chart');
}
function future(lang){
 const title=tr(lang,'Карта зависимостей: от посылок к выводу','Dependency map: from premises to conclusion');
 const labels=tr(lang,['Посылка A','Посылка B','Шаг C','Вывод D'],['Premise A','Premise B','Step C','Conclusion D']);
 const notes=tr(lang,['Открыть определения и исходные данные.','Проверить допущения независимо от A.','Проверить правило, связывающее A и B.','Проследить зависимость вывода от C; при изменении посылки перепроверить путь.'],['Inspect definitions and original data.','Check assumptions independently of A.','Verify the rule connecting A and B.','Trace the conclusion back through C; recheck the path if a premise changes.']);
 const nodes=[[12,10],[12,76],[142,43],[258,43]];
 let b=path('M106 29 H119 V62 H142 M106 95 H119 V62 M236 62 H258',muted,'stroke-width="1.2"')+path('M136 58 L142 62 L136 66 M252 58 L258 62 L252 66',muted);
 nodes.forEach(([x,y],i)=>{b+=rect(x,y,90,38,i===3?'#f0d8d8':'#e9e6de','rx="2" stroke="'+(i===3?red:line)+'"')+text(x+45,y+23,labels[i],'text-anchor="middle" font-weight="600"')});
 const details=labels.map((l,i)=>'<details style="border-top:1px solid '+line+';padding:7px 0"><summary style="cursor:pointer;font-weight:600">'+esc(l)+'</summary><p style="margin:6px 0">'+esc(notes[i])+'</p></details>').join('');
 return figure(title,svg(b,title,120)+details,tr(lang,'Условный пример навигации по аргументу из FUTURE-001; не реконструкция доказательства Римана. Раскройте узлы, чтобы увидеть, что требуется проверить.','Illustrative argument-navigation example from FUTURE-001, not a reconstruction of the Riemann proof. Expand the nodes to see what needs checking.'),'dependency-map');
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
 let b=path('M35 20 V146 H345',muted);
 for(const a of [1.5,2,3]){let d='';for(let i=0;i<=96;i++){const v=Math.pow(16,i/96);d+=(i?' L':'M')+x(v).toFixed(2)+' '+y(Math.pow(v,-a)).toFixed(2)}b+=path(d,a===2?red:a===1.5?blue:muted,'stroke-width="'+(a===2?2.3:1.2)+'" '+(a===2?'':'stroke-dasharray="4 3"'))}
 for(const v of [1,2,4,8,16]) b+=text(x(v),160,String(v),'text-anchor="middle"');
 b+=text(29,30,'100%','text-anchor="end" font-size="9"')+text(29,146,'0','text-anchor="end"')+text(190,177,tr(lang,'Условный порог дохода (лог. шкала)','Illustrative income threshold (log scale)'),'text-anchor="middle"');
 b+=text(178,38,'α = 1.5','style="fill:'+blue+'"')+text(178,52,'α = 2','style="fill:'+red+'"')+text(178,66,'α = 3','style="fill:'+muted+'"');
 return figure(title,svg(b,title,186),tr(lang,'Схематические функции выживания P(X ≥ x)=x⁻ᵅ при x≥1. Красная линия иллюстрирует параметр α=2, упомянутый в статье. Не данные Patreon и не оценка доли авторов с определённым заработком. Конвенция α здесь задана для иллюстрации.','Illustrative survival functions P(X ≥ x)=x⁻ᵅ for x≥1. The red line illustrates α=2 mentioned in the article. Not Patreon data or estimates of actual earnings shares; the α convention is defined here for illustration.'),'illustrative-chart');
}
function film(lang){
 const title=tr(lang,'Сколько должна составлять вероятность победы?','What win probability would break even?');
 const a=tr(lang,'Приз $50 000','Prize $50,000'),b=tr(lang,'Приз $1 000 000','Prize $1,000,000');
 let body=text(8,16,tr(lang,'80 ч × $20 + $600 = $2 200','80 h × $20 + $600 = $2,200'),'font-weight="650" font-size="13"')+text(8,45,a)+text(352,45,'4.4%','text-anchor="end" font-weight="650"')+rect(8,53,344,12,line)+rect(8,53,344*4.4/5,12,red)+text(8,91,b)+text(352,91,'0.22%','text-anchor="end" font-weight="650"')+rect(8,99,344,12,line)+rect(8,99,344*.22/5,12,red);
 for(let i=0;i<=5;i++)body+=text(8+344*i/5,132,i+'%','text-anchor="'+(i===0?'start':i===5?'end':'middle')+'"');
 return figure(title,svg(body,title,142),tr(lang,'Условный расчёт из раздела 06: затраты / денежный приз. Единая шкала 0–5%. Не реальные шансы победы, не текущий список открытых конкурсов; налоги и другие выгоды исключены.','Hypothetical section 06 calculation: cost / cash prize. Shared 0–5% scale. Not actual odds or current open calls; taxes and other benefits excluded.'),'calculation');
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
