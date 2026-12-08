// Shared allowlist. Do not retain arbitrary referrer URLs or hostnames.
export function sourceName(raw) {
 const s=String(raw||'').trim().toLowerCase();
 const aliases={'vc.ru':'vc','vcru':'vc','t.me':'telegram','tg':'telegram','chatgpt.com':'chatgpt','twitter':'x'};
 const name=aliases[s]||s;
 return ['vc','telegram','instagram','linkedin','reddit','substack','newsletter','medium','researchgate','external','google','bing','yandex','chatgpt','perplexity','claude','x','facebook','youtube','internal','unknown','other','untagged',"hacker-news","product-hunt","dev","indie-hackers","gumroad","note","zenn","qiita","tabnews","imasters","hotmart","forobeta","platzi","analytics-vidhya","geeksforgeeks","yourstory","kompasiana","idn-times","karyakarsa"].includes(name)?name:'other';
}
export function referrerSource(host) {
 const h=String(host||'').toLowerCase().replace(/\.$/,'');
 if(!h)return 'unknown';
 const is=(d)=>h===d||h.endsWith('.'+d);
 if(is('leimanlab.com')||is('journal-web-production-bf39.up.railway.app')||is('journal-production-3e67.up.railway.app'))return 'internal';
 for(const [d,s] of [['vc.ru','vc'],['t.me','telegram'],['telegram.org','telegram'],['instagram.com','instagram'],['linkedin.com','linkedin'],['reddit.com','reddit'],['substack.com','substack'],['medium.com','medium'],['researchgate.net','researchgate'],['bing.com','bing'],['yandex.ru','yandex'],['yandex.com','yandex'],['chatgpt.com','chatgpt'],['chat.openai.com','chatgpt'],['perplexity.ai','perplexity'],['claude.ai','claude'],['x.com','x'],['t.co','x'],['twitter.com','x'],['facebook.com','facebook'],['youtube.com','youtube'],["news.ycombinator.com","hacker-news"],["producthunt.com","product-hunt"],["dev.to","dev"],["indiehackers.com","indie-hackers"],["gumroad.com","gumroad"],["note.com","note"],["zenn.dev","zenn"],["qiita.com","qiita"],["tabnews.com.br","tabnews"],["imasters.com.br","imasters"],["hotmart.com","hotmart"],["forobeta.com","forobeta"],["platzi.com","platzi"],["analyticsvidhya.com","analytics-vidhya"],["geeksforgeeks.org","geeksforgeeks"],["yourstory.com","yourstory"],["kompasiana.com","kompasiana"],["community.idntimes.com","idn-times"],["karyakarsa.com","karyakarsa"],['idntimes.com','idn-times']])if(is(d))return s;
 if(/(^|\.)google\.(com|[a-z]{2}|co\.[a-z]{2}|com\.[a-z]{2})$/.test(h))return 'google';
 return 'other';
}
export function articleAttribution(utm,host){
 if(utm?.source)return {...utm,source:sourceName(utm.source)};
 const source=referrerSource(host);
 return source==='unknown'||source==='internal'?utm:{source,medium:'referrer'};
}
export function tagSource(tag){
 return !tag||tag==='(без метки)'?'unknown':sourceName(String(tag).split(' / ')[0]);
}
