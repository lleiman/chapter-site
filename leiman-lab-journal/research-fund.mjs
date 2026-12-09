import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

const plan=JSON.parse(readFileSync(new URL('./content/research-fund.json',import.meta.url),'utf8'));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usd=n=>'$'+new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n);
export const fundPlanApproved=plan.status==='approved';
const rails=Object.freeze({
 'bitcoin-btc':{asset:'BTC',network:'Bitcoin mainnet (on-chain)',explorer:'https://mempool.space/address/'},
 'tron-usdt':{asset:'USDT',network:'TRON (TRC-20)',explorer:'https://tronscan.org/#/address/'},
 'base-usdc':{asset:'USDC',network:'Base mainnet',explorer:'https://basescan.org/address/'},
 'ethereum-usdc':{asset:'USDC',network:'Ethereum mainnet (ERC-20)',explorer:'https://etherscan.io/address/'}
});
function validBase58Check(address,version,pattern){
 if(!pattern.test(address))return false;
 const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
 let n=0n;for(const c of address)n=n*58n+BigInt(alphabet.indexOf(c));
 let hex=n.toString(16);if(hex.length%2)hex='0'+hex;
 const leading=address.match(/^1*/)[0].length;
 const b=Buffer.concat([Buffer.alloc(leading),Buffer.from(hex,'hex')]);
 if(b.length!==25||b[0]!==version||b.subarray(1,21).every(x=>x===0))return false;
 const hash=createHash('sha256').update(createHash('sha256').update(b.subarray(0,21)).digest()).digest();
 return b.subarray(21).equals(hash.subarray(0,4));
}
function validTron(address){return validBase58Check(address,65,/^T[1-9A-HJ-NP-Za-km-z]{33}$/)}
function validBitcoin(address){
 // Mainnet legacy P2PKH and P2SH addresses. Other address formats require separate validation.
 return validBase58Check(address,address.startsWith('1')?0:5,/^[13][1-9A-HJ-NP-Za-km-z]{25,34}$/);
}
export function parseFundWallet(raw){
 try{
 const c=JSON.parse(raw||'null');
 if(!c||c.enabled!==true||c.ownerVerified!==true||c.complianceReviewed!==true||!Object.hasOwn(rails,c.rail)||typeof c.address!=='string')return null;
 const valid=c.rail==='bitcoin-btc'?validBitcoin(c.address):c.rail==='tron-usdt'?validTron(c.address):/^0x[0-9a-fA-F]{40}$/.test(c.address)&&!/^0x0{40}$/i.test(c.address);
 if(!valid)return null;
 const r=rails[c.rail];return {...r,address:c.address,explorer:r.explorer+c.address,...(c.rail==='bitcoin-btc'?{uri:'bitcoin:'+c.address}:{})};
 }catch{return null}
}
const supportCopy={"ru":["Поддержать исследования","Исследовательские миссии","Если этот материал оказался полезен, вы можете помочь профинансировать следующий эксперимент. Результаты останутся открытыми.","Посмотрите, какие эксперименты мы планируем и что потребуется для их проведения. Результаты останутся открытыми.","К исследованиям"],"en":["Support the research","Research missions","If this work was useful to you, you can help fund the next experiment. The results will remain open to everyone.","Explore the experiments we are planning and what they will cost. The results will remain open to everyone.","Explore the missions"],"es":["Apoya la investigación","Misiones de investigación","Si este trabajo te ha resultado útil, puedes ayudar a financiar el próximo experimento. Los resultados seguirán siendo públicos.","Descubre los experimentos previstos y sus costes. Los resultados seguirán siendo públicos.","Ver las misiones (EN)"],"pt-br":["Apoie a pesquisa","Missões de pesquisa","Se este trabalho foi útil, você pode ajudar a financiar o próximo experimento. Os resultados continuarão públicos.","Conheça os experimentos planejados e seus custos. Os resultados continuarão públicos.","Ver as missões (EN)"],"ja":["研究を支援する","研究ミッション","この記事が役に立ったら、次の実験を支援できます。研究結果は誰でも閲覧できます。","計画中の実験と必要な費用をご覧ください。研究結果は誰でも閲覧できます。","ミッションを見る（英語）"],"hi":["शोध में सहयोग करें","शोध अभियान","यदि यह सामग्री उपयोगी लगी, तो आप अगले प्रयोग के खर्च में सहयोग कर सकते हैं। परिणाम सभी के लिए खुले रहेंगे।","नियोजित प्रयोगों और उनके खर्च के बारे में जानें। परिणाम सभी के लिए खुले रहेंगे।","अभियान देखें (EN)"],"id":["Dukung penelitian","Misi penelitian","Jika karya ini bermanfaat, Anda dapat membantu mendanai eksperimen berikutnya. Hasilnya tetap terbuka untuk semua.","Lihat eksperimen yang direncanakan dan biayanya. Hasilnya tetap terbuka untuk semua.","Lihat misi (EN)"]};
export function fundLink(lang,rawWallet,{block=false,absolute=false,enabled=fundPlanApproved}={}){
 if(!enabled)return '';
 const l=Object.hasOwn(supportCopy,lang)?lang:'en',words=supportCopy[l],open=!!parseFundWallet(rawWallet);
 const href=(absolute?'https://leimanlab.com':'')+(l==='ru'?'/support':'/en/support');
 const fallback=!['ru','en'].includes(l);
 const title=words[open?0:1];
 const anchor='<a class="fund-link" href="'+href+'"'+(fallback?' hreflang="en"':'')+(absolute?' target="_blank" rel="noopener noreferrer"':'')+'>'+esc(title)+(fallback?' (EN)':'')+'</a>';
 if(!block)return anchor;
 return '<aside class="fund-cta" aria-label="'+esc(title)+'"><div class="micro accent">LEIMAN LAB / RESEARCH FUND</div><h2>'+esc(title)+'</h2><p>'+esc(words[open?2:3])+'</p><a class="fund-link" href="'+href+'"'+(fallback?' hreflang="en"':'')+(absolute?' target="_blank" rel="noopener noreferrer"':'')+'>'+esc(words[4])+' ↗</a></aside>';
}
export function fundBundleHtml(html,rawWallet){
 if(!fundPlanApproved)return html;
 const links=['ru','en'].map(l=>fundLink(l,rawWallet,{absolute:true})).join(' · ');
 // Both online and downloadable editions get exactly the same bytes. No network request until a reader chooses a link.
 return html.replace(/<\/body>/i,closing=>'<aside aria-label="Leiman Lab Research Fund" style="max-width:1100px;margin:32px auto;padding:16px 20px;border-top:1px solid #cac6bd;font:14px/1.5 system-ui,sans-serif">'+links+'</aside>'+closing);
}
export function fundContent(lang,dataDir,rawWallet){
 const en=lang==='en',t=(ru,english)=>en?english:ru;
 // Never display a receiving address before both the roadmap and wallet setup have been approved.
 let received=null,asOf=null;
 try{const report=JSON.parse(readFileSync(join(dataDir,'research-fund-summary.json'),'utf8'));
 if(report.schema===1&&report.reviewed===true&&Number.isSafeInteger(report.receivedUsdCents)&&report.receivedUsdCents>=0&&typeof report.asOf==='string'&&Number.isFinite(Date.parse(report.asOf))){received=report.receivedUsdCents/100;asOf=report.asOf;}}catch{}
 const active=fundPlanApproved;
 const wallet=active?parseFundWallet(rawWallet):null;
 const payment=wallet?'<p><strong>'+esc(wallet.asset)+' · '+esc(wallet.network)+'</strong></p><label for="fund-address">'+t('Адрес получения','Receiving address')+'</label><input id="fund-address" class="fund-address" readonly value="'+esc(wallet.address)+'" aria-label="'+t('Публичный адрес получения','Public receiving address')+'"><p>'+(wallet.uri?'<a class="button button-line" href="'+esc(wallet.uri)+'">'+t('Открыть Bitcoin-кошелёк','Open Bitcoin wallet')+' ↗</a> · ':'')+'<a href="'+esc(wallet.explorer)+'" rel="noopener noreferrer" target="_blank">'+t('Проверить адрес в обозревателе сети','Verify address in block explorer')+' ↗</a></p><p class="micro">'+t('Отправляйте только указанный актив в указанной сети. Переводы необратимы; сначала проверьте адрес и небольшую тестовую сумму.','Send only the specified asset on the specified network. Transfers are irreversible; verify the address and test with a small amount first.')+'</p>':'<p>'+t('Приём средств пока не открыт. Адрес будет опубликован после проверки владельцем, сети и условий приёма средств.','Contributions are not open yet. A receiving address will be published only after owner, network and payment eligibility checks.')+'</p>';
 const pct=received===null?0:Math.max(0,Math.min(100,received/plan.milestones.at(-1).targetUsd*100));
 const missions=plan.milestones.map((m,i)=>'<section class="fund-mission"><div><div class="micro muted">MISSION '+String(i+1).padStart(2,'0')+'</div><strong class="fund-amount">'+usd(m.targetUsd)+'</strong><div class="micro muted">'+t('Бюджет этапа','Stage budget')+' '+usd(m.incrementUsd)+'</div></div><div><h2>'+esc(m.title[lang])+'</h2><p>'+esc(m.description[lang])+'</p><div class="micro muted">'+t('Расходы','Costs')+' / '+esc(m.expense[lang])+'</div><div class="micro accent">'+(m.status==='proposed'?t('Предложение','Proposed'):t('Запланировано','Planned'))+'</div></div></section>').join('');
 return '<main><header class="container article-head"><div class="micro accent">LEIMAN LAB / RESEARCH FUND / 001</div><h1>'+t('Исследовательские миссии.','Research missions.')+'</h1><p class="article-deck">'+esc(plan.principle[lang])+'</p><nav class="research-languages" aria-label="Languages"><a href="/support" hreflang="ru" lang="ru">Русский</a><a href="/en/support" hreflang="en" lang="en">English</a></nav></header><div class="container fund-layout"><section class="fund-summary"><div class="micro muted">'+t('СТАТУС ФОНДА','FUND STATUS')+'</div><h2>'+t('План финансирования','Funding roadmap')+'</h2><p>'+t('Все суммы накопительные. Бюджет каждого нового этапа равен разнице между его порогом и предыдущим. Цели предварительные: до начала работ публикуется уточнённый бюджет и протокол.','Targets are cumulative. Each mission uses the difference between its threshold and the previous one. Proposed budgets and protocols must be confirmed before work begins.')+'</p><p>'+esc(received===null?t('Подтверждённая сумма пока неизвестна.','No verified contribution total yet.'):t('Сверено поступлений: ','Reconciled contributions: ')+usd(received)+' · '+asOf)+'</p>'+(received===null?'':'<progress max="100" value="'+pct+'">'+pct.toFixed(1)+'%</progress>')+'<div class="callout"><h3>'+t('Поддержка исследований','Support research')+'</h3>'+payment+'</div><p class="micro muted">'+t('Добровольная поддержка не даёт долю, доходность или финансовые права. Результаты открыты. Исследования с участниками требуют согласия и надлежащей этической проверки.','Voluntary support does not confer equity, returns or financial rights. Results remain open. Participant research requires consent and appropriate ethics review.')+'</p></section><div class="fund-missions">'+missions+'</div></div></main>';
}
