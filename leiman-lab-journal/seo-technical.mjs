// Audit only URLs from the site's own sitemap; do not follow redirects.
const text = value => String(value||'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
const attr=(tag,name)=>{const m=tag.match(new RegExp('(?:^|\\s)'+name+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s>]+))','i'));return m?(m[1]??m[2]??m[3]??'').replace(/&amp;/g,'&'):''};
export function parseAudit(html,url,headerRobots='',inventory=[]){
 const clean=html.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,'');
 const head=clean.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1]||'';
 const links=head.match(/<link\b[^>]*>/gi)||[],metas=head.match(/<meta\b[^>]*>/gi)||[];
 const meta=name=>metas.find(x=>attr(x,'name').toLowerCase()===name);
 const canonical=attr(links.find(x=>attr(x,'rel').toLowerCase()==='canonical')||'','href');
 const title=text(head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
 const description=attr(meta('description')||'','content');
 const robots=[attr(meta('robots')||'','content'),attr(meta('googlebot')||'','content'),headerRobots].join(' ');
 const alternates=links.filter(x=>attr(x,'rel').toLowerCase()==='alternate'&&attr(x,'hreflang')).map(x=>({lang:attr(x,'hreflang'),href:attr(x,'href')}));
 const known=new Set(inventory),targets=new Set();
 for(const a of clean.match(/<a\b[^>]*>/gi)||[]){try{const href=attr(a,'href');if(!href)continue;const u=new URL(href,url);u.hash='';for(const k of [...u.searchParams.keys()])if(k.startsWith('utm_'))u.searchParams.delete(k);if(u.href!==url&&known.has(u.href))targets.add(u.href)}catch{}}
 const h1=(clean.match(/<h1(?:\s|>)/gi)||[]).length,issues=[];
 if(!title)issues.push('missing_title');if(!description)issues.push('missing_description');if(h1!==1)issues.push('h1_count');if(canonical!==url)issues.push('canonical_mismatch');if(/\b(noindex|none)\b/i.test(robots))issues.push('noindex');
 return {title,descriptionLength:description.length,canonical,h1,alternates,targets:[...targets],issues};
}
async function limitedBody(response,max=2500000){
 const reader=response.body?.getReader();if(!reader)return '';
 const chunks=[];let n=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>max)throw Error('body_limit');chunks.push(value)}return Buffer.concat(chunks.map(x=>Buffer.from(x))).toString('utf8')}finally{try{await reader.cancel()}catch{}}
}
export async function runTechnicalAudit(inventory,{request=fetch,now=Date.now,origin='https://leimanlab.com'}={}){
 const urls=[...new Set(inventory.map(x=>x.url))].filter(u=>{try{return new URL(u).origin===origin}catch{return false}}).slice(0,300);
 const results=[];
 const check=async url=>{
  const started=now();try{
   const response=await request(url,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'LeimanLab-Technical-Audit/1.0','Accept':'text/html'}});
   const http=response.status,type=response.headers.get('content-type')||'';
   if(http!==200||!type.includes('text/html')){await response.body?.cancel().catch(()=>{});return {url,http,ms:now()-started,issues:[http!==200?'http_status':'non_html'],targets:[],alternates:[]}}
   const html=await limitedBody(response),parsed=parseAudit(html,url,response.headers.get('x-robots-tag')||'',urls);
   return {url,http,ms:now()-started,...parsed};
  }catch(e){return {url,http:null,ms:now()-started,issues:[e.message==='body_limit'?'body_limit':'request_failed'],targets:[],alternates:[]}}
 };
 for(let i=0;i<urls.length;i+=4)results.push(...await Promise.all(urls.slice(i,i+4).map(check)));
 const byUrl=new Map(results.map(x=>[x.url,x]));
 for(const x of results){x.inlinks=results.filter(y=>y.targets.includes(x.url)).length;for(const a of x.alternates){if(!byUrl.get(a.href)?.alternates.some(b=>b.href===x.url))x.issues.push('hreflang_review')}x.issues=[...new Set(x.issues)];if(!x.inlinks&&x.url!==origin+'/')x.issues.push('no_inlinks_in_audited_set')}
 const counts={total:results.length,ok:results.filter(x=>x.http===200).length,flagged:results.filter(x=>x.issues.length).length,failed:results.filter(x=>x.http!==200).length};
 return {checkedAt:new Date(now()).toISOString(),counts,results,scope:'Sitemap HTML only; heuristics, no JS execution or Googlebot emulation. Internal link counts are distinct audited source pages.'};
}
