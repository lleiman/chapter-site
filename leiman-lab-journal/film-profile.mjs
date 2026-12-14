/** An image-led author portfolio. Public copy and credits live in content/leo-leiman.json. */
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const external = href => /^https:\/\//.test(href) ? ' rel="noopener noreferrer"' : '';
const textLink = ({href,label},className='profile-link') => '<a class="'+className+'" href="'+escape(href)+'"'+external(href)+'>'+escape(label)+' <span aria-hidden="true">↗</span></a>';
const playIcon = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m8 5 11 7-11 7z" fill="currentColor"/></svg>';

export function renderFilmProfile(profile, {asset, pdfAvailable = false} = {}) {
  const localAsset = asset || (value => value);
  const studio=profile.studio;
  const upec=profile.works.find(item=>item.id==='upec');
  const sound=profile.works.find(item=>item.id==='badman');
  const stills=studio.stills.map((still,index)=>'<figure class="profile-still"><a class="profile-frame-link" href="'+escape(localAsset(still.src))+'" data-profile-frame aria-label="Enlarge studio reel still '+(index+1)+'"><img src="'+escape(localAsset(still.src))+'" alt="'+escape(still.alt)+'" width="'+still.width+'" height="'+still.height+'" loading="lazy" decoding="async"></a><figcaption><span>'+escape(still.caption)+'</span><span>ADEPT Vision</span></figcaption></figure>').join('');
  const pdf=pdfAvailable && profile.pdf.enabled ? textLink({href:profile.pdf.href,label:profile.pdf.label}) : '';

  return `<a class="profile-skip" href="#work">Skip to work</a>
    <header class="profile-header profile-wrap">
      <a class="profile-mark" href="#top" aria-label="Leo Leiman — back to top">LL<span aria-hidden="true">.</span></a>
      <nav class="profile-nav" aria-label="Portfolio"><a href="#work">Work</a><a href="#about">About</a><a href="#contact">Contact <span aria-hidden="true">↗</span></a></nav>
    </header>
    <main id="top" class="profile-main">
      <section class="profile-opening profile-wrap" aria-labelledby="profile-name">
        <h1 id="profile-name">Leo Leiman</h1>
        <div class="profile-opening-line"><p>${escape(profile.role)}</p><p>Film / Performance / Sound</p></div>
      </section>

      <section id="work" class="profile-reel profile-wrap" aria-labelledby="studio-heading">
        <div class="profile-cinema" data-profile-player>
          <video id="profile-reel" controls playsinline preload="none" poster="${escape(localAsset(studio.poster.src))}" width="1920" height="1080" aria-label="ADEPT Vision studio reel, ${escape(studio.duration)}">
            <source src="${escape(localAsset(studio.video))}" type="video/mp4">
            <a href="${escape(studio.href)}">Watch the ADEPT Vision studio reel</a>
          </video>
          <button class="profile-play" type="button" data-profile-play hidden aria-controls="profile-reel">${playIcon}<span>Play studio reel</span><span class="profile-play-time">${escape(studio.duration)}</span></button>
        </div>
        <div class="profile-film-caption"><span>01 / Selected studio work</span><a href="${escape(studio.href)}"${external(studio.href)}>Full quality <span aria-hidden="true">↗</span></a></div>
        <div class="profile-project-head">
          <h2 id="studio-heading">ADEPT Vision</h2>
          <div class="profile-project-copy"><p class="profile-credit">${escape(studio.role)}</p><p>${escape(studio.description)}</p>${textLink({href:'https://adept.vision/',label:'Visit the studio'})}</div>
        </div>
        <div class="profile-stills">${stills}</div>
      </section>

      <nav class="profile-index profile-wrap" aria-label="Selected projects"><span>Selected work</span><a href="#work">01 / ADEPT Vision</a><a href="#upec">02 / UPEC</a><a href="#badman">03 / BADMAN</a></nav>

      <section id="upec" class="profile-project profile-wrap" aria-labelledby="upec-heading">
        <div class="profile-project-head"><div><p class="profile-kicker">02 / ${escape(upec.category)}</p><h2 id="upec-heading">Morning in<br>the Big City</h2></div>
          <div class="profile-project-copy"><p class="profile-credit">${escape(upec.client)} · ${escape(upec.role)}</p><p>${escape(upec.description)}</p><p class="profile-credit-detail">${escape(upec.credits)}</p><div class="profile-links">${upec.links.map(link=>textLink(link)).join('')}</div></div>
        </div>
        <div class="profile-cinema profile-film-embed" data-profile-embed="${escape(upec.embed)}" data-profile-title="Morning in the Big City — UPEC">
          <a class="profile-film-poster" href="${escape(upec.links[0].href)}"${external(upec.links[0].href)} aria-label="Watch Morning in the Big City on YouTube"><img src="${escape(localAsset(upec.image.src))}" alt="${escape(upec.image.alt)}" width="${upec.image.width}" height="${upec.image.height}" loading="lazy" decoding="async"></a>
          <button class="profile-play" type="button" data-profile-embed-play hidden>${playIcon}<span>Watch film</span><span class="profile-play-time">YouTube</span></button>
        </div>
        <p class="profile-media-note">${escape(upec.caption)}</p>
      </section>

      <section id="badman" class="profile-sound" aria-labelledby="badman-heading">
        <div class="profile-wrap">
          <div class="profile-sound-top"><p class="profile-kicker">03 / Sound study</p><span>${escape(sound.duration)} / Narrated cut</span></div>
          <h2 id="badman-heading">BADMAN</h2>
          <img class="profile-waveform" src="${escape(localAsset(sound.waveform))}" width="1600" height="220" alt="Amplitude overview of the BADMAN sound study" loading="lazy">
          <div class="profile-sound-bottom"><div><h3>What Will You Become</h3><p>${escape(sound.description)}</p></div><div class="profile-audio"><audio controls preload="none" aria-label="BADMAN — What Will You Become"><source src="${escape(sound.audio)}" type="audio/mpeg"><a href="${escape(sound.audio)}">Listen to the sound study</a></audio><p>${escape(sound.role)} · In development</p></div></div>
          <div class="profile-sound-links">${textLink(sound.links[0])}${textLink(sound.links[1])}</div>
        </div>
      </section>

      <section id="about" class="profile-about profile-wrap" aria-labelledby="about-heading">
        <div class="profile-about-label"><p class="profile-kicker">About</p><h2 id="about-heading">Leo Leiman</h2></div>
        <figure class="profile-portrait"><img src="${escape(localAsset(profile.portrait.src))}" alt="${escape(profile.portrait.alt)}" width="${profile.portrait.width}" height="${profile.portrait.height}" loading="lazy" decoding="async"><figcaption>ADEPT Vision archive</figcaption></figure>
        <div class="profile-about-copy"><p>${escape(profile.bio)}</p><p>${escape(profile.current)}</p><div class="profile-links">${textLink({href:'https://leimanlab.com/en/',label:'Leiman Lab'})}${textLink({href:'https://www.instagram.com/leoleiman/',label:'Instagram'})}${pdf}</div></div>
      </section>
    </main>
    <footer id="contact" class="profile-contact profile-wrap">
      <div class="profile-contact-top"><p class="profile-kicker">For projects & collaborations</p><p>Directing / Production / Acting</p></div>
      <a class="profile-contact-title" href="${escape(profile.contact.primary.href)}"${external(profile.contact.primary.href)}>${escape(profile.contact.heading)}<span aria-hidden="true">↗</span></a>
      <div class="profile-contact-bottom"><p>Leo Leiman <span>© ${escape(profile.updated.slice(0,4))}</span></p><div>${textLink(profile.contact.primary)}${profile.contact.links.map(link=>textLink(link)).join('')}<a class="profile-link" href="#top">Back to top <span aria-hidden="true">↑</span></a></div></div>
    </footer>
    <dialog class="profile-lightbox" aria-label="Studio reel still"><button type="button" class="profile-lightbox-close" autofocus aria-label="Close image">Close <span aria-hidden="true">×</span></button><img alt=""></dialog>
    <script defer src="${escape(localAsset('/assets/film-profile.js'))}"></script>`;
}

export function filmProfileSchema(profile, origin) {
  return {
    '@context':'https://schema.org','@type':'ProfilePage',
    name:profile.title,url:origin+'/leo-leiman',inLanguage:'en',dateModified:profile.updated,
    mainEntity:{'@type':'Person',name:'Leo Leiman',url:origin+'/leo-leiman',image:origin+profile.portrait.src,
      jobTitle:['Director','Producer','Actor'],description:profile.bio,
      sameAs:profile.contact.links.map(link=>link.href).filter(href=>href.includes('instagram.com'))}
  };
}
