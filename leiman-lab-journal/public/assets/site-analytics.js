(() => {
  const url = new URL(location.href);
  const edit = url.searchParams.has('edit');
  const editor = () => {
    if (edit || document.body.classList.contains('ll-editing')) return true;
    try { return Boolean(sessionStorage.getItem('ll-admin-on') || sessionStorage.getItem('ll-admin-pw')); }
    catch { return false; }
  };
  const canonical = document.querySelector('link[rel="canonical"]')?.href;
  if (!canonical || window.top !== window) return;
  const target = new URL(canonical);
  if (target.origin !== url.origin) return;
  const page = target.pathname + target.search;
  const fields = ['source', 'medium', 'campaign', 'content'];
  let utm = Object.fromEntries(fields.map(key => [key, url.searchParams.get('utm_' + key)]).filter(([,value]) => value));
  const key = 'll-traffic';
  let referrerHost = '';
  try { referrerHost = new URL(document.referrer).hostname; } catch {}
  if (!editor()) {
    try {
      const previous = JSON.parse(sessionStorage.getItem(key) || 'null');
      const navigation = performance.getEntriesByType('navigation')[0]?.type;
      if (Object.keys(utm).length === 0 && previous?.page === page && ['reload','back_forward'].includes(navigation)) {
        ({utm,referrerHost} = previous);
      }
      sessionStorage.setItem(key,JSON.stringify({page,utm,referrerHost}));
    } catch {}
    for (const name of [...url.searchParams.keys()]) if (name.startsWith('utm_')) url.searchParams.delete(name);
    if (url.href !== location.href) history.replaceState(history.state,'',url.href);
  }
  const payload = { page, utm, referrerHost };
  const isArticle=page.includes('/articles/');
  let lastArticle=null;
  try {
    if (isArticle && !editor()) sessionStorage.setItem('ll-article-attribution',JSON.stringify({page,at:Date.now()}));
    const remembered=JSON.parse(sessionStorage.getItem('ll-article-attribution')||'null');
    if(remembered && Date.now()-remembered.at<3600000 && referrerHost===location.hostname)lastArticle=remembered.page;
  }catch{}
  const visible = callback => {
    const run = () => {
      if (document.visibilityState !== 'visible' || document.prerendering) return;
      document.removeEventListener('visibilitychange',run);
      document.removeEventListener('prerenderingchange',run);
      if (!editor()) callback();
    };
    document.addEventListener('visibilitychange',run);
    document.addEventListener('prerenderingchange',run);
    run();
  };
  const send=(path,data=payload)=>fetch(path,{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),keepalive:true
  });
  const article = /^\/(?:(?:en|es|pt-br|ja|hi|id)\/)?articles\/([a-z0-9-]+)$/.exec(page);
  let view = Promise.resolve();
  visible(() => {
    send('/api/public/site-view').catch(() => {});
    if (article) view=send('/api/views/'+article[1]).catch(() => {});
  });
  window.llTraffic={get view(){return view;},payload,editor,lastArticle};
  document.addEventListener('click',event=>{
    if (!event.isTrusted || editor()) return;
    const a=event.target.closest?.('a[href]');
    if (!a) return;
    const link=new URL(a.href);
    if (link.protocol==='https:'&&link.hostname==='t.me'){
      send('/api/public/telegram-click').catch(() => {});
    }
  });
  if(!article)return;
  const prose=document.querySelector('.article-prose, .paper-prose');
  const end=prose?.querySelector('.sources');
  if(!end)return;
  let visibleMs=0,last=performance.now(),active=false,scrolled=false,done=false;
  function check(){
    if(done)return;
    const now=performance.now(),top=prose.getBoundingClientRect().top,bottom=end.getBoundingClientRect().top;
    if(active)visibleMs+=now-last;
    last=now;
    const visible=document.visibilityState==='visible'&&!document.prerendering;
    active=visible&&top<innerHeight&&bottom>0;
    const share=bottom>top?(innerHeight-top)/(bottom-top):0;
    if(!editor()&&visible&&(visibleMs>=30000||scrolled&&share>=0.75)){
      done=true;
      clearInterval(timer);
      view.then(()=>send('/api/reads/'+article[1])).catch(()=>{});
    }
  }
  const timer=setInterval(check,1000);
  addEventListener('scroll',event=>{if(event.isTrusted){scrolled=true;check();}},{passive:true});
  document.addEventListener('visibilitychange',check);
  check();
})();
