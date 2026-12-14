/** Public film profile. Copy is maintained in content/leo-leiman.json. */
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const external = href => /^https:\/\//.test(href) ? ' rel="noopener noreferrer"' : '';
const textLink = ({href,label},className='profile-text-link') => '<a class="'+className+'" href="'+escape(href)+'"'+external(href)+'>'+escape(label)+' <span aria-hidden="true">↗</span></a>';

export function renderFilmProfile(profile, {asset, pdfAvailable = false} = {}) {
  const localAsset = asset || (value => value);
  const work = profile.works.map((item,index) => {
    const picture = item.image ? '<a class="profile-work-image" href="'+escape(item.links[0].href)+'"'+external(item.links[0].href)+' aria-label="Watch '+escape(item.title)+'"><img src="'+escape(localAsset(item.image.src))+'" alt="'+escape(item.image.alt)+'" width="'+item.image.width+'" height="'+item.image.height+'" loading="lazy"></a>' : '';
    return '<article class="profile-work '+(item.image?'profile-work-featured':'profile-work-compact')+'" aria-labelledby="work-'+escape(item.id)+'">'+picture+
      '<div class="profile-work-copy"><p class="profile-eyebrow"><span>'+String(index+1).padStart(2,'0')+'</span> '+escape(item.category)+'</p>'+
      '<h3 id="work-'+escape(item.id)+'">'+escape(item.title)+'</h3>'+
      '<p class="profile-work-role">'+(item.client?escape(item.client)+' · ':'')+escape(item.role)+'</p>'+
      '<p class="profile-work-description">'+escape(item.description)+'</p>'+
      (item.credits?'<p class="profile-work-credit">'+escape(item.credits)+'</p>':'')+
      '<div class="profile-work-links">'+item.links.map(link=>textLink(link)).join('')+'</div></div></article>';
  }).join('');
  const concepts = profile.development.concepts.map((concept,index) => '<article class="profile-concept" aria-labelledby="concept-'+index+'">'+
    '<div class="profile-concept-meta"><p class="profile-eyebrow">'+escape(concept.location)+'</p><span class="profile-status">'+escape(concept.status)+'</span></div>'+
    '<h3 id="concept-'+index+'">'+escape(concept.title)+'</h3><p class="profile-logline">'+escape(concept.logline)+'</p></article>').join('');
  const pdf = pdfAvailable ? '<a class="profile-download" href="'+escape(profile.pdf.href)+'" download><span>'+escape(profile.pdf.label)+' <span aria-hidden="true">↓</span></span><small>'+escape(profile.pdf.detail)+'</small></a>' : '';
  return '<a class="profile-skip" href="#profile">Skip to content</a>'+
    '<header class="profile-header container"><a class="profile-brand" href="#profile" aria-label="Leo Leiman — profile">LEO LEIMAN<span aria-hidden="true">.</span></a>'+
    '<nav class="profile-nav" aria-label="Portfolio"><a href="#work">Work</a><a href="#development">Development</a><a href="#contact">Contact</a></nav></header>'+
    '<main class="profile-main container">'+
    '<section id="profile" class="profile-intro" aria-labelledby="profile-name"><div class="profile-identity"><p class="profile-eyebrow">Film · Performance · Sound</p>'+
    '<h1 id="profile-name"><span>LEO</span><span>LEIMAN</span></h1><p class="profile-role">'+escape(profile.role)+'</p>'+
    '<p class="profile-bio">'+escape(profile.bio)+'</p>'+
    '<div class="profile-actions"><a class="button button-primary" href="#work">See selected work <span aria-hidden="true">↓</span></a>'+pdf+'</div></div>'+
    '<figure class="profile-portrait"><img src="'+escape(localAsset(profile.portrait.src))+'" alt="'+escape(profile.portrait.alt)+'" width="'+profile.portrait.width+'" height="'+profile.portrait.height+'" fetchpriority="high"><figcaption>Leo Leiman · ADEPT Vision archive</figcaption></figure>'+
    '</section>'+
    '<section id="work" class="profile-section" aria-labelledby="work-heading"><div class="profile-section-heading"><span class="profile-section-number" aria-hidden="true">01</span><h2 id="work-heading">Selected work</h2><span class="profile-section-note">Production / Sound</span></div>'+
    '<div class="profile-works">'+work+'</div><div class="profile-studio">'+textLink(profile.studio)+'<p>'+escape(profile.studio.note)+'</p></div></section>'+
    '<section id="development" class="profile-section profile-development" aria-labelledby="development-heading"><div class="profile-section-heading"><span class="profile-section-number" aria-hidden="true">02</span><h2 id="development-heading">'+escape(profile.development.title)+'</h2></div>'+
    '<p class="profile-statement">'+escape(profile.statement)+'</p><p class="profile-research-note">'+escape(profile.development.introduction)+'</p>'+
    '<div class="profile-concepts">'+concepts+'</div></section>'+
    '</main>'+
    '<footer id="contact" class="profile-contact"><div class="container profile-contact-inner"><div><p class="profile-eyebrow">Contact</p><h2>'+escape(profile.contact.heading)+'</h2>'+
    '<p>'+escape(profile.contact.text)+'</p></div><div class="profile-contact-actions">'+textLink(profile.contact.primary,'profile-contact-primary')+
    '<div class="profile-contact-links">'+profile.contact.links.map(link=>textLink(link)).join('')+'</div></div>'+
    '<p class="profile-colophon">LEO LEIMAN <span>Director · Producer · Actor</span></p></div></footer>';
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
