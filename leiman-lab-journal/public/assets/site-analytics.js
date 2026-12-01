(()=>{try{
 if(/[?&]edit(?:=|&|$)/.test(location.search)||sessionStorage.getItem('ll-admin-on')==='1')return;
 const canonical=document.querySelector('link[rel="canonical"]')?.href;
 if(!canonical)return;
 const url=new URL(canonical);if(url.origin!==location.origin)return;
 const source=new URLSearchParams(location.search).get('utm_source')||'';
 let host='';try{host=new URL(document.referrer).hostname}catch{}
 fetch('/api/public/site-view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({page:url.pathname,source,referrerHost:host}),keepalive:true}).catch(()=>{});
}catch{}})();
