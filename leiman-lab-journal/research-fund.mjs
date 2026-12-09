import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const plan=JSON.parse(readFileSync(new URL('./content/research-fund.json',import.meta.url),'utf8'));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usd=n=>'$'+new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n);
export function fundContent(lang,dataDir,rawWallet){
 const en=lang==='en',t=(ru,english)=>en?english:ru;
 // Activation requires owner-verified public address, exact asset/network and a separately reviewed legal/payment setup.
 // Deliberately disabled in this draft. No placeholder addresses or simulated transactions.
 let received=null,asOf=null;
 try{const report=JSON.parse(readFileSync(join(dataDir,'research-fund-summary.json'),'utf8'));
 if(report.schema===1&&report.reviewed===true&&Number.isSafeInteger(report.receivedUsdCents)&&report.receivedUsdCents>=0&&typeof report.asOf==='string'&&Number.isFinite(Date.parse(report.asOf))){received=report.receivedUsdCents/100;asOf=report.asOf;}}catch{}
 const active=plan.status==='approved';
 const payment=t('Приём средств пока не открыт. Адрес будет опубликован после проверки владельцем, сети и условий приёма средств.','Contributions are not open yet. A receiving address will be published only after owner, network and payment eligibility checks.');
 const next=plan.milestones.find(m=>received===null||received<m.targetUsd);
 const pct=received===null?0:Math.max(0,Math.min(100,received/plan.milestones.at(-1).targetUsd*100));
 const missions=plan.milestones.map((m,i)=>'<section class="fund-mission"><div><div class="micro muted">MISSION '+String(i+1).padStart(2,'0')+'</div><strong class="fund-amount">'+usd(m.targetUsd)+'</strong><div class="micro muted">'+t('Бюджет этапа','Stage budget')+' '+usd(m.incrementUsd)+'</div></div><div><h2>'+esc(m.title[lang])+'</h2><p>'+esc(m.description[lang])+'</p><div class="micro muted">'+t('Расходы','Costs')+' / '+esc(m.expense[lang])+'</div><div class="micro accent">'+(active?t('Запланировано','Planned'):t('Предложение','Proposed'))+'</div></div></section>').join('');
 return '<main><header class="container article-head"><div class="micro accent">LEIMAN LAB / RESEARCH FUND / 001</div><h1>'+t('Исследовательские миссии.','Research missions.')+'</h1><p class="article-deck">'+esc(plan.principle[lang])+'</p><nav class="research-languages" aria-label="Languages"><a href="/support" hreflang="ru" lang="ru">Русский</a><a href="/en/support" hreflang="en" lang="en">English</a></nav></header><div class="container fund-layout"><section class="fund-summary"><div class="micro muted">'+t('СТАТУС ФОНДА','FUND STATUS')+'</div><h2>'+t('План финансирования','Funding roadmap')+'</h2><p>'+t('Все суммы накопительные. Бюджет каждого нового этапа равен разнице между его порогом и предыдущим. Цели предварительные: до начала работ публикуется уточнённый бюджет и протокол.','Targets are cumulative. Each mission uses the difference between its threshold and the previous one. Proposed budgets and protocols must be confirmed before work begins.')+'</p><p>'+esc(received===null?t('Подтверждённая сумма пока неизвестна.','No verified contribution total yet.'):t('Сверено поступлений: ','Reconciled contributions: ')+usd(received)+' · '+asOf)+'</p>'+(received===null?'':'<progress max="100" value="'+pct+'">'+pct.toFixed(1)+'%</progress>')+'<div class="callout"><h3>'+t('Поддержка исследований','Support research')+'</h3><p>'+payment+'</p></div><p class="micro muted">'+t('Добровольная поддержка не даёт долю, доходность или финансовые права. Результаты открыты. Исследования с участниками требуют согласия и надлежащей этической проверки.','Voluntary support does not confer equity, returns or financial rights. Results remain open. Participant research requires consent and appropriate ethics review.')+'</p></section><div class="fund-missions">'+missions+'</div></div></main>';
}
