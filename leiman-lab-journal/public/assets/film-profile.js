/* Progressive enhancement: native media, working links and navigation remain without JS. */
(() => {
  const media=[...document.querySelectorAll('.profile-main video, .profile-main audio')];
  const activeEmbeds=new Set();
  const stopOthers=active=>{
    media.forEach(item=>{if(item!==active)item.pause();});
    activeEmbeds.forEach(reset=>reset());
  };
  media.forEach(item=>item.addEventListener('play',()=>stopOthers(item)));
  document.querySelectorAll('[data-profile-player]').forEach(container=>{
    const video=container.querySelector('video');
    const button=container.querySelector('[data-profile-play]');
    if(!video||!button)return;
    button.hidden=false;
    video.controls=false;
    button.addEventListener('click',async()=>{
      video.controls=true;
      button.hidden=true;
      try{await video.play();video.focus();}
      catch{button.hidden=false;video.controls=true;}
    });
    video.addEventListener('play',()=>{button.hidden=true;});
    video.addEventListener('ended',()=>{button.hidden=false;});
    video.addEventListener('error',()=>{video.controls=true;button.hidden=true;});
  });
  document.querySelectorAll('[data-profile-embed]').forEach(container=>{
    const button=container.querySelector('[data-profile-embed-play]');
    if(!button)return;
    let embed;
    try{embed=new URL(container.dataset.profileEmbed);}
    catch{return;}
    if(embed.origin!=='https://www.youtube-nocookie.com')return;
    const poster=container.querySelector('.profile-film-poster');
    if(!poster)return;
    button.hidden=false;
    button.addEventListener('click',()=>{
      stopOthers(null);
      const frame=document.createElement('iframe');
      embed.searchParams.set('autoplay','1');
      embed.searchParams.set('rel','0');
      frame.src=embed.href;
      frame.title=container.dataset.profileTitle||'Film player';
      frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen=true;
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.className='profile-embed-frame';
      const close=document.createElement('button');
      close.type='button';
      close.className='profile-embed-close';
      close.textContent='Close film ×';
      const reset=()=>{container.replaceChildren(poster,button);activeEmbeds.delete(reset);};
      close.addEventListener('click',()=>{reset();button.focus();});
      activeEmbeds.add(reset);
      container.replaceChildren(frame,close);
      frame.focus();
    });
  });
  const dialog=document.querySelector('.profile-lightbox');
  if(!dialog||typeof dialog.showModal!=='function')return;
  const links=[...document.querySelectorAll('[data-profile-frame]')];
  const img=dialog.querySelector('img');
  const caption=dialog.querySelector('.profile-lightbox-caption');
  const navigation=dialog.querySelector('.profile-lightbox-navigation');
  const count=dialog.querySelector('[data-profile-count]');
  let opener;
  let gallery=[];
  let current=0;
  const showFrame=index=>{
    current=(index+gallery.length)%gallery.length;
    const link=gallery[current];
    img.src=link.href;
    img.alt=link.querySelector('img')?.alt||'';
    caption.textContent=link.dataset.profileCaption||img.alt;
    count.textContent=String(current+1).padStart(2,'0')+' / '+String(gallery.length).padStart(2,'0');
    navigation.hidden=gallery.length<2;
  };
  links.forEach(link=>link.addEventListener('click',event=>{
    if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    stopOthers(null);
    opener=link;
    gallery=links.filter(item=>item.dataset.profileGallery===link.dataset.profileGallery);
    showFrame(gallery.indexOf(link));
    dialog.showModal();
  }));
  dialog.querySelector('.profile-lightbox-close').addEventListener('click',()=>dialog.close());
  dialog.querySelector('[data-profile-prev]').addEventListener('click',()=>showFrame(current-1));
  dialog.querySelector('[data-profile-next]').addEventListener('click',()=>showFrame(current+1));
  dialog.addEventListener('keydown',event=>{
    if(!dialog.open||event.metaKey||event.ctrlKey||event.altKey||gallery.length<2)return;
    if(event.key==='ArrowRight'||event.key==='ArrowLeft'){
      event.preventDefault();
      showFrame(current+(event.key==='ArrowRight'?1:-1));
    }
  });
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>{img.removeAttribute('src');opener?.focus();});
})();
