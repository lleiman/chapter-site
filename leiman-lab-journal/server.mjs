/**
 * LEIMAN LAB / JOURNAL
 * Zero-dependency editorial site. Node.js 20+.
 * Articles are edited in content/*.json (Git) or in the on-site editor (⌘⇧E).
 * Editor changes live in DATA_DIR (Railway volume) and take precedence over Git.
 */
import http from 'node:http';
import {renderHumanAtlas,humanAtlasCover} from './human-atlas.mjs';
import {renderEditorialVisual, renderSoundFigure} from './editorial-visuals.mjs';
import { createLiveRoom } from './live.mjs';
import { liveLink, livePage } from './live-page.mjs';
import { createHash, timingSafeEqual } from 'node:crypto';
import sharp from 'sharp';
import { readFileSync, readdirSync, statSync, writeFileSync, renameSync, mkdirSync, unlinkSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createEngagement, EngagementError, BOT_UA } from './engagement.mjs';
import {articleRoute,eventFacts,confirmationKinds} from './conversion-intelligence.mjs';
import { createSiteAnalytics } from './site-analytics.mjs';
import { articleAttribution, tagSource } from './traffic-sources.mjs';
import { createCommons, CommonsError } from './commons.mjs';
import { createOpportunityIntake } from './opportunities.mjs';
import { createIncomeEngine } from './income-engine.mjs';
import { createGrantSearch } from './grant-search.mjs';
import { loadCashAwards, renderCashAwards } from './cash-awards.mjs';
import {loadDocumentaryRegistry,documentarySnapshot,renderDocumentaryRadar} from './documentary-radar.mjs';
import { createFundedGrantRadar } from './funded-grants.mjs';
import { createUkTenders } from './uk-tenders.mjs';
import { createOpportunityIndex } from './opportunity-index.mjs';
import { createEconomicMemory } from './economic-memory.mjs';
import { createBriefIntake } from './brief-intake.mjs';
import { createSearchConsole, SearchConsoleError } from './search-console.mjs';
import { indexNowKey, indexNowKeyPath, submitIndexNow } from './indexnow.mjs';
import { buildIntelligence, searchComparisons } from './seo-intelligence.mjs';
import { createSeoResearch, diagnose } from './seo-research.mjs';
import { runTechnicalAudit } from './seo-technical.mjs';
import { atlasHtml, internationalSummary } from './international-intelligence.mjs';
import {fundContent,fundPlanApproved,fundLink,fundBundleHtml} from './research-fund.mjs';
import {localeNames,localeUI,localeOG,localeKeys,localeTag,articlePath,hasLocale,articleAlternates,isResearchArticle,applyResearchUpdate} from './research-locales.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const DIR = path.join(ROOT, 'content');
const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const supportLink=(lang,block=false)=>fundLink(lang,process.env.RESEARCH_FUND_WALLET_JSON,{block});
const supportBundles=new Set(['sonic-ritual-constructor.html','sonic-ritual-constructor-en.html','local-ai-research-kit.html','ai-index-research-kit.html']);
const bundleWithFund=file=>fundBundleHtml(readFileSync(path.join(PUBLIC,'files',file),'utf8'),process.env.RESEARCH_FUND_WALLET_JSON);
const SEARCH_CONSOLE_CREDENTIALS = process.env.GSC_SERVICE_ACCOUNT_JSON;
const searchConsole = createSearchConsole(SEARCH_CONSOLE_CREDENTIALS);
const HISTORY_LIMIT = 100;
// Google Search Console URL-prefix verification.
// Set GOOGLE_SITE_VERIFICATION in Railway only after Google issues the token.
// The tag must remain available for Google's periodic ownership checks.
const GOOGLE_SITE_VERIFICATION = String(process.env.GOOGLE_SITE_VERIFICATION || '').trim();
const BING_SITE_VERIFICATION = '2583B040246A7CD442C0C46825A76EEA';
const sonics = [{lang:'ru',path:'/research/sonic-ritual'},{lang:'en',path:'/research/sonic-ritual?lang=en'}];
const PUBLIC_ORIGIN = (process.env.PUBLIC_URL || 'https://leimanlab.com').replace(/\/$/, '');
const ogPngCache = new Map();
const engagement = createEngagement(DATA_DIR);
const liveRoom = createLiveRoom();
const siteAnalytics = createSiteAnalytics(DATA_DIR);
const commons = createCommons(DATA_DIR);
const intake = createOpportunityIntake(DATA_DIR);
const briefs = createBriefIntake(DATA_DIR);
const incomeEngine = createIncomeEngine();
const grantSearch = createGrantSearch();
const fundedGrantRadar = createFundedGrantRadar({grantSearch});
const ukTenders = createUkTenders();
const opportunityIndex = createOpportunityIndex(DATA_DIR);
const economicMemory = createEconomicMemory(DATA_DIR);
// Persist provider-originated, non-personal search results; never transfer CVs or profiles.
function retainSourceResponse(out,provider){
 if(out.status===200&&out.body?.sourceStatus!=='stale'&&Array.isArray(out.body?.results)){
  try{opportunityIndex.ingest(out.body.results,provider)}
  catch(err){console.error('Index ingest failed:',err.message)}
 }
 return out;
}
// Bounded refresh: indexed results survive application restarts on the Railway volume.
async function refreshOpportunityIndex(){
 try{
  await Promise.allSettled([
   ...['designer','engineer','research'].map(q=>incomeEngine.findJobs({q},'system-ingest').then(r=>retainSourceResponse(r,'Himalayas'))),
   ...['arts','research'].map(q=>fundedGrantRadar.search({q},'system-ingest').then(r=>retainSourceResponse(r,'Grants.gov'))),
   ukTenders.search({q:''},'system-ingest').then(r=>retainSourceResponse(r,'UK Find a Tender'))
  ]);
 }catch(err){console.error('Scheduled opportunity ingestion:',err.message)}
}
if(process.env.NODE_ENV!=='test'){
 const firstRefresh=setTimeout(refreshOpportunityIndex,12000);firstRefresh.unref?.();
 const periodicRefresh=setInterval(refreshOpportunityIndex,6*3600000);periodicRefresh.unref?.();
}
const incomeSources = JSON.parse(readFileSync(path.join(DIR,'income-sources.json'),'utf8'));
const documentaryRegistry = loadDocumentaryRegistry(DIR);

const plural = (n, [one, few, many]) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many; };
const fmt = n => n.toLocaleString('ru-RU');
// Person key for de-duplication and rate limits: first X-Forwarded-For hop (Railway edge) + User-Agent. Only hashes are stored.
const clientKey = req => `${String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim()}|${req.headers['user-agent'] || ''}`;

const readJson = file => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; } };
const writeJson = (file, data) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file + '.tmp', JSON.stringify(data, null, 2) + '\n');
  renameSync(file + '.tmp', file);
};
const overrideFile = slug => path.join(DATA_DIR, 'articles', `${slug}.json`);
const SITE_FILE = path.join(DATA_DIR, 'site.json');
const SEARCH_HISTORY_FILE = path.join(DATA_DIR, 'seo-search-history.json');
const INDEXNOW_FILE = path.join(DATA_DIR, 'seo-indexnow.json');
const INTELLIGENCE_FILE = path.join(DATA_DIR,'seo-intelligence.json');
const INTERNATIONAL_FILE = path.join(DATA_DIR,'seo-international.json');
const INSPECTION_FILE = path.join(DATA_DIR,'seo-inspection-map.json');
const SEO_JOURNAL_FILE = path.join(DATA_DIR,'seo-activity.json');
const seoResearch = createSeoResearch(DATA_DIR,{origin:PUBLIC_ORIGIN});
const SEO_TECH_FILE=path.join(DATA_DIR,'seo-technical-audit.json');
// Historical events recovered from the Railway runtime logs. These are operational
// observations, not reconstructed raw query data.
const SEO_JOURNAL_BASELINE=[
  {id:'baseline-gsc',at:'2026-11-29T15:20:07.067Z',kind:'connection',source:'railway-log',details:'Search Analytics + URL Inspection connected'},
  {id:'baseline-history',at:'2026-11-29T15:38:26.492Z',kind:'history',source:'railway-log',details:'23 stored dates; 23 returned by Google'},
  {id:'baseline-indexnow',at:'2026-11-29T15:38:26.492Z',kind:'indexnow',source:'railway-log',details:'16 URLs accepted; HTTP 202'},
  {id:'baseline-history-2',at:'2026-11-30T01:05:43.710Z',kind:'history',source:'railway-log',details:'23 stored dates; 14 returned by Google'},
  {id:'baseline-intelligence',at:'2026-11-30T11:22:41.905Z',kind:'intelligence',source:'railway-log',details:'23 page rows; 22 queries; 22 page-query rows'},
  {id:'baseline-inspection',at:'2026-11-30T11:24:03.219Z',kind:'inspection',source:'railway-log',details:'46/46 checked; 42 PASS; 0 API errors'}
];
function seoActivity(){
  const saved=readJson(SEO_JOURNAL_FILE);
  return [...SEO_JOURNAL_BASELINE,...(Array.isArray(saved)?saved:[])].sort((a,b)=>b.at.localeCompare(a.at));
}
function recordSeoActivity(kind,details,state='success'){
  try{
    const saved=readJson(SEO_JOURNAL_FILE),events=Array.isArray(saved)?saved:[];
    const at=new Date().toISOString();
    // Suppress duplicate error records during the same UTC day.
    if(state==='error'&&events.some(x=>x.kind===kind&&x.state===state&&x.details===details&&x.at.slice(0,10)===at.slice(0,10)))return;
    events.push({id:kind+'-'+at,at,kind,source:'runtime',details,state});
    writeJson(SEO_JOURNAL_FILE,events.slice(-1500));
  }catch{console.warn('[SEO Radar] Activity journal write failed')}
}
function seoActivityHtml(lang){
  const en=lang==='en',labels={technical:en?'Technical audit saved':'Сохранён технический аудит',report:en?'Research report draft saved':'Сохранён черновик отчёта',archive:en?'Research archive saved':'Сохранён исследовательский архив',connection:en?'Google APIs connected':'Подключены API Google',history:en?'Daily search history saved':'Сохранена история поиска',indexnow:en?'IndexNow accepted URLs':'IndexNow принял URL',intelligence:en?'Search snapshot saved':'Сохранён поисковый срез',inspection:en?'Index inspection completed':'Проверена карта индексации',failure:en?'Collection requires attention':'Ошибка сбора данных'};
  // Public operational timeline contains timestamps and event types only.
  return seoActivity().slice(0,12).map(x=>'<tr><td>'+escaped(new Date(x.at).toLocaleString(en?'en-GB':'ru-RU',{timeZone:'Asia/Makassar',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}))+'</td><td>'+escaped(labels[x.state==='error'?'failure':x.kind]||x.kind)+'</td><td>'+escaped(x.source==='railway-log'?(en?'Recovered from Railway log':'Восстановлено из журнала Railway'):(en?'Automatic':'Автоматически'))+'</td></tr>').join('');
}

const gitArticles = new Map(readdirSync(DIR)
  .filter(n => /^\d{3}-[a-z0-9-]+\.json$/.test(n))
  .map(n => JSON.parse(readFileSync(path.join(DIR, n), 'utf8')))
  .map(a => [a.slug, a]));
const rubrics = JSON.parse(readFileSync(path.join(DIR, 'rubrics.json'), 'utf8'));
const rubricBySlug = new Map(rubrics.map(r => [r.slug, r]));
const articles = [];
const articleBySlug = new Map();
function loadArticles() {
  articles.length = 0; articleBySlug.clear();
  for (const [slug, base] of gitArticles) {
    const edited = readJson(overrideFile(slug));
    const merged = edited ? { ...base, ...edited, translations: { ...(base.translations || {}), ...(edited.translations || {}) }, slug } : base;
    // Old editor snapshots can include the former artwork. Keep custom covers and
    // all authored fields. These display defaults are never written back on load.
    if (edited && base.legacyCover && merged.cover === base.legacyCover) merged.cover = base.cover;
    if (edited?.translations) {
      for (const [locale, edition] of Object.entries(edited.translations)) {
        const original = base.translations?.[locale];
        const fallback = original?.cover || (base.legacyCover && merged.cover);
        if (edition && fallback && (!edition.cover || edition.cover === original?.legacyCover || edition.cover === base.legacyCover)) {
          merged.translations[locale] = { ...edition, cover: fallback };
        }
      }
    }
    const updated=applyResearchUpdate(merged);
    const a=Array.isArray(updated.sources)?updated:{...updated,sources:[]};
    articles.push(a); articleBySlug.set(slug, a);
  }
  articles.sort((a, b) => b.date.localeCompare(a.date));
}
loadArticles();
// Drafts ("draft": true) open only by direct link: no lists, search, sitemap or RSS.
const published = () => articles.filter(a => !a.draft);
const hasEnglish = a => !!(a?.translations?.en && Array.isArray(a.translations.en.paragraphs) && a.translations.en.paragraphs.length);
function localiseArticle(a, lang = 'ru') {
  if (lang !== 'en' || !hasEnglish(a)) return a;
  const en = a.translations.en;
  // Every journal article is available in both languages. Keep readers in
  // the language they selected when an article cites another journal issue.
  const englishInternalUrl = url => {
    const value = String(url || '');
    if (/^\/articles\/[a-z0-9-]+(?:[#?].*)?$/.test(value)) return '/en' + value;
    if (/^https:\/\/leimanlab\.com\/articles\/[a-z0-9-]+(?:[#?].*)?$/.test(value)) {
      return value.replace('https://leimanlab.com/articles/', 'https://leimanlab.com/en/articles/');
    }
    return value;
  };
  return {
    ...a,...en,lang:'en',
    date:en.translationPublished || a.date,
    dateLabel:en.translationPublished ? new Date(en.translationPublished+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).toUpperCase() : a.dateLabel,
    paragraphs:en.paragraphs.map(b => ({
      ...b,
      ...(b.links ? { links:b.links.map(link => ({...link,url:englishInternalUrl(link.url)})) } : {}),
      ...(b.source ? { source:englishInternalUrl(b.source) } : {})
    })),
    sources:(en.sources || a.sources || []).map(source => ({
      ...source,url:englishInternalUrl(source.url)
    })),
    updated:en.updated || en.translationPublished || a.updated
  };
}
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const dateLabel = iso => { const [y, m, d] = String(iso).split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const today = () => new Date().toISOString().slice(0, 10);
const norm = s => String(s ?? '').toLowerCase().replace(/ё/g, 'е');
const tagUrl = (tag, lang = 'ru') => `${lang === 'en' ? '/en' : ''}/tags/${encodeURIComponent(tag)}`;
let siteTexts = readJson(SITE_FILE) || {};
// Content-hash query (?v=…) on assets: a replaced cover or stylesheet gets a new URL, so browsers and Telegram drop stale copies.
const assetVersions = new Map();
const asset = file => {
  if (!assetVersions.has(file)) {
    try { assetVersions.set(file, createHash('sha1').update(readFileSync(path.join(PUBLIC, file))).digest('hex').slice(0, 10)); }
    catch { assetVersions.set(file, ''); }
  }
  return assetVersions.get(file) ? `${file}?v=${assetVersions.get(file)}` : file;
};
const versionOf = a => createHash('sha1').update(JSON.stringify(a)).digest('hex').slice(0, 12);

const escaped = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[ch]));
const jsonSafe = data => JSON.stringify(data).replace(/</g, '\\u003c');
const requestHost = req => String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`).split(',')[0].trim().toLowerCase();
const isLocalHost = host => /^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(host);
const canonicalOrigin = req => {
  const host = requestHost(req);
  return isLocalHost(host) ? `http://${host}` : PUBLIC_ORIGIN;
};
const needsSocialRaster = file => /\.(svg|webp)$/i.test(file || '');
const socialCover = a => {
  if (!needsSocialRaster(a.cover)) return asset(a.cover);
  const locale = a.lang || 'ru';
  const coverLocale = locale !== 'ru' && a.translations?.[locale]?.cover ? (locale !== 'en' && a.cover === a.translations?.en?.cover ? 'en' : locale) : (locale !== 'ru' && a.cover === a.translations?.en?.cover ? 'en' : '');
  const localised = !!coverLocale;
  const version = asset(a.cover).split('?v=')[1] || '1';
  return `/og/${localised ? coverLocale+'/' : ''}${a.slug}.png?v=${version}`;
};
const makeSocialSchema = (a, origin, lang = 'ru') => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: a.title,
  description: a.description || a.summary,
  url: `${origin}${lang === 'en' ? '/en' : ''}/articles/${a.slug}`,
  mainEntityOfPage: {'@type':'WebPage', '@id': `${origin}${lang === 'en' ? '/en' : ''}/articles/${a.slug}`},
  image: [origin + socialCover(a)],
  datePublished: a.date,
  ...(a.updated ? {dateModified: a.updated} : {}),
  inLanguage: lang === 'en' ? 'en-US' : 'ru-RU',
  ...(a.tags?.length ? {keywords: a.tags.join(', ')} : {}),
  author: {'@type':'Person', name: a.authorName || (lang === 'en' ? 'Lev Leiman' : 'Лев Лейман'), url:origin+'/about'},
  publisher: {'@type':'Organization', name:'Leiman Lab', url:origin+'/', logo:{'@type':'ImageObject',url:origin+'/assets/leiman-lab-monogram.png'}}
});

const logo = `<span class="ll-sign" aria-label="Leiman Lab">
  <span class="tile light"></span><span class="tile empty"></span><span class="tile empty"></span>
  <span class="tile light"></span><span class="tile red"></span><span class="tile empty"></span>
  <span class="tile light"></span><span class="tile red"></span><span class="tile red"></span>
</span>`;

// Loads the editor only on ⌘⇧E / Ctrl+Shift+E or ?edit, so readers never download it.
const editorLoader = `<script>(()=>{const load=()=>import('/assets/admin.js');let on=false;try{on=sessionStorage.getItem('ll-admin-on')==='1'}catch{}
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.shiftKey&&e.code==='KeyE'){e.preventDefault();window.llAdmin?window.llAdmin.toggle():load()}});
if(on||/[?&]edit(=|&|$)/.test(location.search))load()})()</script>`;


/* Living Knowledge: reusable editorial discovery, not a second content database. */
const editorialLabels = {
  ru:['Журнал','Исследования','Инструменты','Сообщество','Об авторе','Поиск'],
  en:['Journal','Research','Tools','Commons','About','Search (RU)'],
  es:['Revista','Investigación','Herramientas','Comunidad','Autor (RU)','Buscar (RU)'],
  'pt-br':['Revista','Pesquisa','Ferramentas','Comunidade','Autor (RU)','Busca (RU)'],
  ja:['ジャーナル','研究','ツール','コミュニティ','著者 (RU)','検索 (RU)'],
  hi:['जर्नल','शोध','उपकरण','समुदाय','लेखक (RU)','खोज (RU)'],
  id:['Jurnal','Riset','Alat','Komunitas','Penulis (RU)','Cari (RU)']
};
function primaryNav(lang, alternates){
  const labels=editorialLabels[lang]||editorialLabels.en, prefix=lang==='ru'?'':'/en';
  const paths=[prefix+'/#journal',prefix+'/#research',prefix+'/#instruments','/commons',lang==='en'?'/en/about':'/about','/search'];
  const links=paths.map((href,i)=>'<a href="'+href+'">'+escaped(labels[i])+'</a>').join('');
  const target=lang==='ru'?'en':'ru';
  const language=alternates.find(x=>x.lang===target)?.href||(target==='en'?'/en/':'/');
  return '<nav class="primary-nav" aria-label="'+(lang==='ru'?'Основная навигация':'Main navigation')+'">'+links+supportLink(lang)+'<a class="locale-switch" href="'+escaped(language)+'" lang="'+target+'">'+target.toUpperCase()+'</a></nav>';
}
const publicationFormats = new Map([
  ['research-paper', 'Research Paper'],
  ['field-note', 'Field Note'],
  ['visual-essay', 'Visual Essay'],
  ['practical-guide', 'Practical Guide'],
]);
function publicationFormat(a) {
  return publicationFormats.has(a.publicationType) ? a.publicationType : 'field-note';
}
function formatLabel(a) {
  return publicationFormats.get(publicationFormat(a));
}

const rubricEnglish={ai:'AI & technology',mind:'Consciousness & psychology',business:'Production & business',art:'Art & experiments',mao:'MAO · Body architecture',future:'FUTURE · Understanding the future','generative-audio':'GENERATIVE AUDIO · Music direction'};
function editorialRubric(r,lang){return lang==='en'?(r.titleEn||rubricEnglish[r.slug]||r.slug):r.title;}

/* User-approved masthead: a geometric research figure, not a replacement logo. */
const orbitLayer = offset => '<g class="orbit-layer">'+Array.from({length:6},(_,i)=>
  '<ellipse rx="100" ry="26" transform="rotate('+(i*30+offset)+')"/>').join('')+'</g>';
const researchFigure = '<svg class="research-orbit" viewBox="-106 -106 212 212" aria-hidden="true" focusable="false" fill="none" xmlns="http://www.w3.org/2000/svg"><g stroke="currentColor" stroke-width="1.35">'+orbitLayer(0)+orbitLayer(15)+'<circle r="20"/></g></svg>';
function researchMasthead(lang){
  const en=lang==='en';
  const orbit = '<div class="masthead-orbit">'+researchFigure+
    '<button type="button" class="orbit-control" aria-label="'+(en?'Pause the orbit':'Остановить движение')+
    '" data-resume="'+(en?'Resume the orbit':'Возобновить движение')+'" hidden></button></div>';
  return '<section class="container research-masthead" aria-labelledby="hero-title"><div class="masthead-kicker">'+(en?'INDEPENDENT RESEARCH LABORATORY / EST. 2026':'НЕЗАВИСИМАЯ ИССЛЕДОВАТЕЛЬСКАЯ ЛАБОРАТОРИЯ / С 2026')+'</div><div class="masthead-composition"><h1 id="hero-title" class="masthead-title">LEIMAN<br>LAB.</h1>'+orbit+'</div><p class="masthead-lead">'+(en?'A laboratory for understanding intelligence, human nature and emerging technologies.':siteText('home.lead'))+'</p></section><script type="module" src="'+asset('/assets/research-orbit.js')+'"></script>';
}
function coverFeature(a,lang){
  if(!a)return '';
  const en=lang==='en', prefix=en?'/en':'';
  const d=new Date(a.date+'T00:00:00Z');
  const label=Number.isNaN(d.getTime())?a.dateLabel:new Intl.DateTimeFormat(en?'en-US':'ru-RU',{month:'short',year:'numeric',timeZone:'UTC'}).format(d);
  const rubric=rubricBySlug.get(a.rubric);
  return '<section class="container discovery-section masthead-feature"><div class="masthead-feature-rule"><h2>01 / '+(en?'FEATURED RESEARCH':'ГЛАВНОЕ ИССЛЕДОВАНИЕ')+'</h2><time datetime="'+escaped(a.date)+'">'+escaped(label)+'</time></div><a class="masthead-feature-link" href="'+prefix+'/articles/'+escaped(a.slug)+'"><img src="'+escaped(asset(a.cover))+'" alt="" width="1200" height="630" fetchpriority="high"><h3>'+escaped(a.title)+'</h3><p>'+escaped(rubric?editorialRubric(rubric,lang):a.section)+' / '+escaped(formatLabel(a))+'</p></a>'+liveLink(lang)+'</section>';
}

function featuredResearch(list) {
  return ['cinema-after-death','future-beyond-text','suno-sonic-ritual','local-ai-pc-compatibility','ai-index-december-2026']
    .map(slug=>list.find(a=>a.slug===slug)).find(Boolean)||list[0];
}

function discoverySections(list,lang){
  const en=lang==='en', prefix=en?'/en':'';
  const programIds=['future','mao','generative-audio','regulation'];
  const programs=programIds.map(slug=>{
    const rubric=rubricBySlug.get(slug), item=list.find(a=>a.rubric===slug);
    if(!rubric||!item)return '';
    return '<a class="discovery-program" href="'+prefix+'/rubrics/'+slug+'"><img src="'+escaped(asset(item.cover))+'" alt="" loading="lazy" width="1200" height="630"><span class="micro muted">'+escaped(slug.toUpperCase())+' / '+list.filter(a=>a.rubric===slug).length+'</span><h3>'+escaped(editorialRubric(rubric,lang))+' ↗</h3><p>'+escaped(en?(rubric.descriptionEn||'Research program'):rubric.description)+'</p></a>';
  }).join('');
  const products=[
    ['AI INDEX',en?'/research/ai-index?lang=en':'/ai-index','Сравнение моделей ИИ и их стоимости.','Compare AI models and costs.'],
    ['INCOME INTELLIGENCE',prefix+'/income-desk','Гранты, конкурсы, контракты и вакансии.','Grants, competitions, contracts and jobs.'],
    [en?'PREDICTION OS (RU)':'PREDICTION OS','/predictions','Гипотезы и данные о жизненных траекториях.','Hypotheses and data on life trajectories.'],
    ['LOCAL AI', en?'/research/local-ai?lang=en':'/research/local-ai','Подбор моделей для своего компьютера.','Explore models for your computer.'],
    ['SONIC RITUAL','/research/sonic-ritual'+(en?'?lang=en':''),'Интерактивный конструктор музыки.','Interactive music composition builder.'],
    [en?'AI FILM AWARDS (RU)':'AI FILM AWARDS','/ai-film-awards','Конкурсы и фестивали ИИ-кино.','AI film competitions and festivals.'],
    ['OPPORTUNITIES',prefix+'/opportunities','Каталог возможностей финансирования.','Funding and work opportunities directory.'],
    ['SEO RADAR',prefix+'/seo-radar','Публичное исследование поисковой видимости.','Public research on search visibility.'],
    ['ORGANISM',prefix+'/organism','Экспериментальная модель системы.','Experimental system model.'],
    ['HUMAN ATLAS',prefix+'/human-atlas','197 стран, карта путешествий и полевой журнал.','197 countries, travel map and field log.']
  ];
  const rule=(id,title)=>'<div class="section-rule"><h2>'+title+' <span class="accent">/</span></h2><span class="micro muted">'+id+'</span></div>';
  return coverFeature(featuredResearch(list),lang)+
  '<section id="research" class="container discovery-section">'+rule('02',en?'RESEARCH PROGRAMS':'ИССЛЕДОВАТЕЛЬСКИЕ ПРОГРАММЫ')+'<div class="discovery-grid">'+programs+'</div></section>'+
  '<section id="instruments" class="container discovery-section">'+rule('03',en?'INSTRUMENTS':'ИНСТРУМЕНТЫ')+'<div class="instrument-grid">'+products.map(p=>'<a class="instrument-link" href="'+p[1]+'"><h3>'+p[0]+' <span aria-hidden="true">↗</span></h3><p>'+p[en?3:2]+'</p></a>').join('')+'</div></section>'+
  librarySection(list, lang, rule('04',en?'RESEARCH LIBRARY':'БИБЛИОТЕКА МАТЕРИАЛОВ'));
}
function articleContents(a,lang){
  const headings=a.paragraphs.map((b,i)=>({b,i})).filter(({b})=>b.type==='h2'&&b.text);
  const format=publicationFormat(a);
  const quickLinks=[];
  if (format==='research-paper') {
    quickLinks.push([lang==='ru'?'Источники и данные':'Sources and evidence','#article-sources']);
  }
  if (format==='visual-essay') {
    const firstAudio=a.paragraphs.findIndex(b=>b.listening?.src);
    if(firstAudio!==-1) quickLinks.push([lang==='ru'?'Слушать':'Listen','#listening-'+firstAudio]);
  }
  if (['practical-guide','visual-essay'].includes(format) &&
      (isResearchArticle(a)||a.paragraphs.some(b=>b.type==='sonic-kit'))) {
    quickLinks.push([lang==='ru'?'К инструменту':'Open the tool','#research-kit']);
  }
  if(headings.length<2&&!quickLinks.length)return '';
  const label=lang==='ru'?'Содержание':lang==='en'?'Contents':({es:'Contenido','pt-br':'Sumário',ja:'目次',hi:'विषय-सूची',id:'Daftar isi'}[lang]||'Contents');
  const shortcuts=quickLinks.length?'<ul class="article-shortcuts">'+quickLinks.map(([text,href])=>'<li><a href="'+href+'">'+text+'</a></li>').join('')+'</ul>':'';
  const contents=headings.length?'<ol>'+headings.map(({b,i})=>'<li><a href="#section-'+i+'">'+escaped(b.text)+'</a></li>').join('')+'</ol>':'';
  return '<nav class="article-contents" aria-label="'+label+'"><details><summary><span>'+label+'</span><span class="contents-count" aria-hidden="true">'+headings.length+'</span></summary>'+shortcuts+contents+'</details></nav>';
}

function page({ content, title, description, canonical, cover, type = 'website', date, modified, schema, bodyData = '', noindex = false, extraStylesheet = '', lang = 'ru', alternates = [] }) {
  // All editorial pages use the paper design. Product interfaces retain their own theme.
  const paper = type === 'article' || /data-page="(?:home|home-en|rubric|list|about|search|live|support)"/.test(bodyData);
  const instrumentShell = /data-page="(?:ai-index|income-desk|predictions|seo-radar|ai-film-awards|opportunities|organism|human-atlas)"/.test(bodyData);
  const structured = schema ? `<script type="application/ld+json">${jsonSafe(schema)}</script>` : '';
  return `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="${paper ? '#f2f0e9' : '#0B0B0D'}"><meta name="color-scheme" content="${paper ? 'light' : 'dark'}">
<meta name="description" content="${escaped(description)}">
${GOOGLE_SITE_VERIFICATION ? `<meta name="google-site-verification" content="${escaped(GOOGLE_SITE_VERIFICATION)}">` : ''}
${canonical === 'https://leimanlab.com/' ? `<meta name="msvalidate.01" content="${BING_SITE_VERIFICATION}">` : ''}
<title>${escaped(title)}</title>
<link rel="canonical" href="${escaped(canonical)}">${alternates.map(x => `<link rel="alternate" hreflang="${escaped(x.lang)}" href="${escaped(x.href)}">`).join('')}<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="${escaped(type)}"><meta property="og:locale" content="${localeOG[lang] || 'ru_RU'}">
<meta property="og:site_name" content="LEIMAN LAB">
<meta property="og:title" content="${escaped(title)}">
<meta property="og:description" content="${escaped(description)}">
<meta property="og:url" content="${escaped(canonical)}">
<meta property="og:image" content="${escaped(cover)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:type" content="${cover?.includes('.svg') ? 'image/svg+xml' : 'image/png'}"><meta name="twitter:card" content="summary_large_image">
${date ? `<meta property="article:published_time" content="${escaped(date)}">` : ''}${modified ? `<meta property="article:modified_time" content="${escaped(modified)}">` : ''}${noindex ? '<meta name="robots" content="noindex">' : ''}
<link rel="stylesheet" href="${asset('/assets/site.css')}">${extraStylesheet ? `<link rel="stylesheet" href="${escaped(asset(extraStylesheet))}">` : ''}${paper || instrumentShell ? `<link rel="stylesheet" href="${escaped(asset('/assets/editorial-paper.css'))}">` : ''}${structured}
</head><body${bodyData}${paper ? ' data-theme="paper"' : ''}${instrumentShell ? ' data-shell="instrument"' : ''}>
<header class="site-header"><div class="container header-inner">
<a class="identity" href="${lang === 'en' ? '/en/' : '/'}" aria-label="Leiman Lab — home">${logo}<span class="wordmark">LEIMAN <b>LAB</b></span>${/data-page="home(?:-en)?"/.test(bodyData)?'<span class="masthead-shortmark" aria-hidden="true">LL.</span>':''}</a>
${primaryNav(lang, alternates)}
</div></header>
${content}
${!noindex && type!=='article' && !bodyData.includes('data-page="support"') && (paper||instrumentShell) ? '<div class="container fund-page-end">'+supportLink(lang,true)+'</div>' : ''}
<footer class="site-footer"><div class="container footer-inner">
<div><span class="footer-brand">LEIMAN LAB<span class="red-dot">.</span></span><div class="micro muted">RESEARCH · TECHNOLOGY · CREATIVE PRACTICE</div></div>
<div class="micro muted right">© 2026 ${lang === 'en' ? 'LEV LEIMAN' : 'ЛЕВ ЛЕЙМАН'}<br><a href="/commons">COMMONS</a> · <a href="/analytics">${lang === 'en' ? 'Statistics' : 'Статистика'}</a> · <a href="${lang === 'en' ? '/en/seo-radar' : '/seo-radar'}">SEO RADAR</a> · ${fundPlanApproved ? supportLink(lang)+' · ' : ''}<a href="/rss.xml">RSS</a> · <a href="https://t.me/aiadepts" rel="noopener">TELEGRAM</a> · <a href="https://t.me/leimanleo" rel="noopener">${lang === 'en' ? 'COMMERCIAL INQUIRIES' : 'СОТРУДНИЧЕСТВО'} ↗</a></div>
</div></footer>
${type==='article' ? `<script type="module" src="${asset('/assets/editorial-figures.js')}"></script>` : ''}
${noindex ? '' : `<script src="${asset('/assets/site-analytics.js')}"></script>`}
${lang === 'ru' && !bodyData.includes('data-page="live"') ? editorLoader : ''}
</body></html>`;
}

function card(a, size = '', lang = 'ru') {
  return `<a class="story-card ${size}" href="${lang === 'en' ? '/en' : ''}/articles/${escaped(a.slug)}">
  <div class="story-image"><img src="${escaped(asset(a.cover))}" alt="${lang === 'en' ? 'Cover: ' : 'Обложка '}${escaped(a.cardTitle)}" loading="lazy" width="1200" height="630"><span class="image-index mono">${escaped(a.issue)} ↗</span></div>
  <div class="story-info"><div class="micro story-meta">${rubricBySlug.has(a.rubric) ? `${escaped(editorialRubric(rubricBySlug.get(a.rubric),lang).toUpperCase())} <span class="line"></span> ` : ''}${escaped(a.section)} <span class="line"></span> ${escaped(a.dateLabel)}</div>
  <h3>${escaped(a.title)}</h3><p>${escaped(a.summary)}</p><div class="story-foot"><span class="micro muted">${escaped(a.readingMinutes)} ${lang === 'en' ? 'MIN READ' : 'МИН ЧТЕНИЯ'}</span><span class="read-link micro">${lang === 'en' ? 'READ' : 'ЧИТАТЬ'} ↗</span></div></div>
  </a>`;
}

// Home page texts editable in the on-site editor; defaults live here, edits in DATA_DIR/site.json.
const SITE_DEFAULTS = {
  'home.lead': 'Независимая лаборатория исследований человеческой природы, искусственного интеллекта и новых технологий.',
  'home.about.1': 'Leiman Lab — личная исследовательская и проектная лаборатория Льва Леймана.',
  'home.about.2': 'Здесь я собираю то, над чем работаю: AI-продукты, продакшен, исследования поведения людей, экспериментальные инструменты и искусство. Кроме выводов пишу, как шла работа, где упёрся и на какие источники опирался.',
  'about.lead': 'Предприниматель, практикующий психолог, исследователь сознания и разработчик AI-продуктов.',
  'about.1': 'Leiman Lab — моя личная лаборатория. Сюда попадает то, что я сам делаю и проверяю: AI-продукты и продакшен, исследования поведения людей, эксперименты с инструментами и искусство.',
  'about.2': 'В журнале я пишу разборы. Отдельно отмечаю, что подтверждено, что заявила компания и что думаю я сам. Под каждой статьёй есть первоисточники и история правок.',
  'about.3': 'Короткие заметки и анонсы новых материалов выходят в Telegram-канале. По проектам и сотрудничеству пишите в личные сообщения.',
  'follow.text': 'Короткие заметки и анонсы новых материалов — в Telegram-канале Leiman Lab.',
};
const siteText = key => `<span data-edit="${key}">${escaped(siteTexts[key] ?? SITE_DEFAULTS[key])}</span>`;

function rubricNav(active) {
  const list = published(), count = slug => list.filter(a => a.rubric === slug).length;
  return `<nav class="rubric-nav" aria-label="Рубрики"><a href="/#journal"${active ? '' : ' class="active" aria-current="page"'}>ВСЕ <small>${list.length}</small></a>${rubrics.filter(r=>count(r.slug)>0||r.slug===active).map(r =>
    `<a href="/rubrics/${escaped(r.slug)}"${active === r.slug ? ' class="active" aria-current="page"' : ''}>${escaped(r.title.toUpperCase())} <small>${count(r.slug)}</small></a>`).join('')}</nav>`;
}

function rubricView(r, origin, lang = "ru") {
  if (["mao","future","generative-audio","regulation"].includes(r.slug)) {
    const en = lang === "en", prefix = en ? "/en" : "", title = en ? r.titleEn : r.title, description = en ? r.descriptionEn : r.description;
    const list = published().filter(a => a.rubric === r.slug && (!en || hasEnglish(a))).map(a => localiseArticle(a,lang));
    const content = `<main><header class="container article-head rubric-head"><a class="back mono" href="${prefix}/#journal">← JOURNAL / LEIMAN LAB</a><div class="article-overline"><span class="pill micro">RESEARCH PROGRAM / ${escaped(r.slug.toUpperCase())}</span><span class="micro muted">${r.slug==="regulation"?(en?"LEGISLATIVE MONITORING":"МОНИТОРИНГ ЗАКОНОДАТЕЛЬСТВА"):(en ? "PROTOCOL v0.1 · HYPOTHESIS" : "ПРОТОКОЛ v0.1 · ГИПОТЕЗА")}</span></div><h1>${escaped(title)}</h1><p class="article-deck">${escaped(description)}</p></header><section class="container journal-section rubric-section"><div class="section-rule"><h2>${en ? "RESEARCH NOTES" : "ИССЛЕДОВАНИЯ"} <span class="accent">/</span></h2><span class="micro muted">${list.length}</span></div><div class="featured-story">${list.map(a=>card(a,"featured",lang)).join("")}</div></section></main>`;
    const alternates = [{lang:"ru",href:origin+"/rubrics/"+r.slug},{lang:"en",href:origin+"/en/rubrics/"+r.slug}];
    return page({lang,alternates,content,title:title+" — Leiman Lab",description,canonical:origin+prefix+"/rubrics/"+r.slug,cover:origin+socialCover(list[0]||published()[0]),bodyData:" data-page=\"rubric\"",noindex:!list.length});
  }
  const list = published().filter(a => a.rubric === r.slug);
  const body = `<main>
  <header class="container article-head rubric-head"><a class="back mono" href="/#journal">← JOURNAL / LEIMAN LAB</a>
    <div class="article-overline"><span class="pill micro">РУБРИКА</span><span class="micro muted">${list.length} ${plural(list.length, ['МАТЕРИАЛ', 'МАТЕРИАЛА', 'МАТЕРИАЛОВ'])}</span></div>
    <h1>${escaped(r.title)}</h1>
    <p class="article-deck">${escaped(r.description)}</p>
  </header>
  <section class="container journal-section rubric-section">
    ${rubricNav(r.slug)}
    ${list.length ? `<div class="featured-story">${list.map(a => card(a, 'featured')).join('')}</div>`
      : `<div class="rubric-empty"><p>В этой рубрике пока нет материалов. Первые появятся в Telegram-канале раньше, чем здесь.</p><a class="button button-line" href="https://t.me/aiadepts" target="_blank" rel="noopener noreferrer">TELEGRAM ↗</a></div>`}
  </section>
  </main>`;
  return page({ content: body, title: `${r.title} — Leiman Lab`, description: r.description, canonical: `${origin}/rubrics/${r.slug}`, cover: `${origin}${socialCover(list[0] || published()[0] || articles[0])}`, bodyData: ' data-page="rubric"', noindex:!list.length });
}

/** Page with a big title and a list of cards: used for tags and search. */
function listPage({ origin, path: pagePath, pill, title, deck, list, empty, extra = '', noindex = false, lang = 'ru' }) {
  const en = lang === 'en';
  const body = `<main>
  <header class="container article-head rubric-head"><a class="back mono" href="${en ? '/en' : ''}/#journal">← JOURNAL / LEIMAN LAB</a>
    <div class="article-overline"><span class="pill micro">${escaped(pill)}</span><span class="micro muted">${list.length} ${en ? (list.length === 1 ? 'ARTICLE' : 'ARTICLES') : plural(list.length, ['МАТЕРИАЛ', 'МАТЕРИАЛА', 'МАТЕРИАЛОВ'])}</span></div>
    <h1>${escaped(title)}</h1>${deck ? `<p class="article-deck">${escaped(deck)}</p>` : ''}${extra}
  </header>
  <section class="container journal-section rubric-section">
    ${list.length ? `<div class="featured-story">${list.map(a => card(a, 'featured', lang)).join('')}</div>` : `<div class="rubric-empty"><p>${escaped(empty)}</p></div>`}
  </section>
  </main>`;
  return page({ lang, content: body, title: `${title} — Leiman Lab`, description: deck || title, canonical: origin + pagePath, cover: `${origin}${socialCover(list[0] || published()[0] || articles[0])}`, bodyData: ' data-page="list"', noindex });
}

function search(q) {
  const words = norm(q).split(/\s+/).filter(w => w.length > 1).slice(0, 8);
  if (!words.length) return [];
  return published().map(a => {
    const head = norm([a.title, a.headline, a.deck, a.summary, ...(a.tags || [])].join(' '));
    const body = norm(a.paragraphs.map(b => [b.text, ...(b.items || [])].join(' ')).join(' '));
    if (!words.every(w => head.includes(w) || body.includes(w))) return null;
    return { a, score: words.filter(w => head.includes(w)).length * 10 + words.filter(w => body.includes(w)).length };
  }).filter(Boolean).sort((x, y) => y.score - x.score || y.a.date.localeCompare(x.a.date)).map(x => x.a);
}

const aboutAlternates = [{lang:'ru',path:'/about'},{lang:'en',path:'/en/about'}];
const supportAlternates=[{lang:'ru',path:'/support'},{lang:'en',path:'/en/support'}];
function supportView(origin,lang){
 const en=lang==='en',prefix=en?'/en':'',title=en?'Research Fund | Research Missions':'Фонд исследований | Исследовательские миссии';
 return page({content:fundContent(lang,DATA_DIR,process.env.RESEARCH_FUND_WALLET_JSON),title:title+' — Leiman Lab',description:en?'Support open experimental research at Leiman Lab.':'Поддержите открытые эксперименты Leiman Lab.',canonical:origin+prefix+'/support',cover:origin+'/assets/research-fund-cover.svg',bodyData:' data-page="support"',lang,noindex:!fundPlanApproved,alternates:supportAlternates.map(({lang,path})=>({lang,href:origin+path}))});
}

function aboutView(origin, lang = 'ru') {
  const en = lang === 'en', prefix = en ? '/en' : '';
  const name = en ? 'Lev Leiman' : 'Лев Лейман';
  const description = en ? 'Entrepreneur, practising psychologist, consciousness researcher and AI product developer.' : siteTexts['about.lead'] ?? SITE_DEFAULTS['about.lead'];
  const biography = en
    ? '<p>Leiman Lab is my research and project laboratory. I write about the AI products I build, production work, human behaviour and experiments in art and technology.</p><p>The journal documents my process and links to the primary sources. I distinguish findings, claims by companies and my own interpretation.</p>'
    : ['about.1','about.2','about.3'].map(key => `<p>${siteText(key)}</p>`).join('');
  const practice = [
    [prefix+'/#research', en?'Research':'Исследования', en?'Research programmes in cognition, training and creative practice.':'Программы о мышлении, тренировке и творческой практике.'],
    [prefix+'/#instruments', en?'Professional practice':'Профессиональная деятельность', en?'AI product development, technology production and consulting.':'Разработка AI-продуктов, технологический продакшен и консалтинг.'],
    [prefix+'/rubrics/generative-audio', en?'Creative projects':'Творческие проекты', en?'Experiments in generative music, sound design and film scores.':'Эксперименты с генеративной музыкой, звуковым дизайном и саундтреками.']
  ];
  const recent = published().filter(a => !en || hasEnglish(a)).slice(0,2).map(a => localiseArticle(a,lang));
  const body = `<main>
  <header class="container article-head rubric-head"><a class="back mono" href="${prefix}/">← LEIMAN LAB</a>
    <h1>${name}</h1><p class="article-deck">${en ? escaped(description) : siteText('about.lead')}</p>
  </header>
  <section class="container about-page">
    <div class="about-page-text">${biography}</div>
    <div class="about-page-links">
      <h2>${en?'Collaboration & contact':'Сотрудничество и контакты'}</h2>
      <a class="button button-line" href="https://t.me/leimanleo" rel="noopener">${en?'CONTACT LEV':'НАПИСАТЬ ЛЬВУ'} ↗</a>
      <a class="button button-line" href="https://t.me/aiadepts" rel="noopener">TELEGRAM ↗</a>
      <a class="button button-line" href="/rss.xml">RSS${en?' (RU)':''}</a>
    </div>
  </section>
  <section class="container discovery-section">
    <div class="section-rule"><h2>${en?'Practice':'Практика'}</h2></div>
    <div class="instrument-grid">${practice.map(([href,title,deck]) => `<a class="instrument-link" href="${href}"><h3>${title} ↗</h3><p>${deck}</p></a>`).join('')}</div>
  </section>
  <section class="container journal-section">
    <div class="section-rule"><h2>${en?'Recent publications':'Последние публикации'}</h2><a class="micro muted" href="${prefix}/#journal">${en?'FULL JOURNAL':'ВЕСЬ ЖУРНАЛ'} ↗</a></div>
    <div class="featured-story">${recent.map(a => card(a,'featured',lang)).join('')}</div>
  </section></main>`;
  return page({content:body,title:name+' — Leiman Lab',description,canonical:origin+prefix+'/about',
    cover:origin+socialCover(recent[0]||published()[0]||articles[0]),bodyData:' data-page="about"',lang,
    alternates:aboutAlternates.map(({lang,path})=>({lang,href:origin+path}))});
}

function home(origin) {
  const list = published(), featured = featuredResearch(list) || articles[0];
  const html = `<main>
  ${researchMasthead("ru")}
  ${discoverySections(list,"ru")}
  <section id="journal" class="container journal-section" aria-labelledby="journal-title">
    <div class="section-rule"><h2 id="journal-title">ЖУРНАЛ <span class="accent">/</span> <small>05</small></h2><span class="micro muted">${list.length} ПУБЛИКАЦИЙ</span></div>
    ${rubricNav(null)}
    <div class="journal-grid">${list.map(a=>card(a)).join('')}</div>
  </section>
  <section id="about" class="container about-section"><div class="about-heading"><h2>Об авторе и сотрудничестве</h2></div>
  <div class="about-copy"><p>${siteText('home.about.1')}</p>
  <p>${siteText('home.about.2')}</p>
  <div class="about-services"><span>AI-ПРОДАКШЕН</span><span>AI-ПРОДУКТЫ</span><span>R&D</span><span>СПЕЦПРОЕКТЫ</span></div>
  <div class="about-links"><a class="button button-line" href="/opportunities">ВАКАНСИИ, ГРАНТЫ И КОНТРАКТЫ ↗</a><a class="button button-line" href="/about">ПОДРОБНЕЕ ОБ АВТОРЕ ↗</a><a class="button button-line" href="https://t.me/leimanleo">СВЯЗАТЬСЯ ПО ПРОЕКТУ ↗</a></div></div></section>
  </main>`;
  return page({lang:'ru',alternates:[{lang:'ru',href:origin+'/'},{lang:'en',href:origin+'/en/'}],content:html,title:'Leiman Lab — журнал исследований, технологий и экспериментов',description:'ИИ, технологии, бизнес, психология, исследования сознания и искусство. Авторский журнал Льва Леймана.',canonical:`${origin}/`,cover:`${origin}${socialCover(featured)}`,bodyData:' data-page="home"',schema:{'@context':'https://schema.org','@type':'WebSite',name:'Leiman Lab',url:origin+'/','inLanguage':'ru'}});
}
function englishHome(origin) {
  const list = published().filter(hasEnglish).map(a => localiseArticle(a, 'en'));
  const featured = featuredResearch(list) || articles[0];
  const body = `<main>${researchMasthead("en")}
    ${discoverySections(list,"en")}
    <section id="journal" class="container journal-section"><div class="section-rule"><h2>JOURNAL <span class="accent">/</span> <small>05</small></h2><span class="micro muted">${list.length} ENGLISH PUBLICATIONS</span></div><nav class="rubric-nav" aria-label="Research programs">${rubrics.filter(r=>r.titleEn&&list.some(a=>a.rubric===r.slug)).map(r=>`<a href="/en/rubrics/${r.slug}">${escaped(r.titleEn)}</a>`).join('')}</nav><div class="journal-grid">${list.map(a => card(a, '', 'en')).join('')}</div></section>
    <section id="about" class="container about-section"><div class="about-heading"><h2>About &amp; Collaboration</h2></div><div class="about-copy"><p>Leiman Lab is an independent research and creative technology journal.</p><p>Each research note separates sourced findings, interpretation and proposals. Full English editions appear here once editorially reviewed; the Russian archive remains available in the language selector.</p><div class="about-services"><span>AI RESEARCH</span><span>PRODUCTION</span><span>ECONOMICS</span><span>BEHAVIOUR</span></div><div class="about-links"><a class="button button-line" href="/en/opportunities">JOBS, GRANTS & CONTRACTS ↗</a><a class="button button-line" href="/en/about">ABOUT THE AUTHOR ↗</a><a class="button button-line" href="https://t.me/leimanleo">CONTACT ↗</a></div></div></section></main>`;
  return page({content:body,title:'Leiman Lab — Independent Research Journal',description:'Independent research on AI, jobs and grants, technology, economics, psychology and creative practice.',canonical:origin+'/en/',cover:origin+socialCover(featured),bodyData:' data-page="home-en"',lang:'en',alternates:[{lang:'en',href:origin+'/en/'},{lang:'ru',href:origin+'/'}],schema:{'@context':'https://schema.org','@type':'WebSite',name:'Leiman Lab',url:origin+'/en/',inLanguage:'en-US'}});
}

const inlineLinks = (block, i) => block.links?.length ? ' '+block.links.map((l,j)=>`<a href="${escaped(l.url)}"${/^\//.test(l.url) ? '' : ' target="_blank" rel="noopener noreferrer"'}><span data-edit="b.${i}.link.${j}">${escaped(l.label)}</span> ↗</a>`).join(' · ') : '';
const FILES = path.join(PUBLIC, 'files');
const fileSize = name => { try { const b = statSync(path.join(FILES, name)).size; return b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))} КБ` : `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} МБ`; } catch { return ''; } };
const resourceFile = block => String(block.file || '').replace(/^\/files\//, '');
const resourceAnchor = file => 'kit-' + file.replace(/\.[a-z0-9]+$/, '');
const sonicBundle = en => en ? 'sonic-ritual-constructor-en.html' : 'sonic-ritual-constructor.html';
const researchBundle = tool => tool + '-research-kit.html';

function librarySection(list, lang, heading) {
  const en = lang === 'en';
  const otherLang = en ? 'ru' : 'en';
  const otherEditions = published().filter(a => en || hasEnglish(a)).map(a => localiseArticle(a,otherLang));
  const assets = new Map();
  for (const [edition, items] of [[lang,list],[otherLang,otherEditions]]) {
    for (const a of items) {
      const article = articlePath(a.slug,edition);
      const add = (file, meta) => {
        if (!/^[a-z0-9][a-z0-9._-]*$/.test(file) || !fileSize(file)) return;
        const previous = assets.get(file);
        if (!previous || meta.price) assets.set(file, {...meta,file,article,edition});
      };
      for (const block of a.paragraphs) {
        if (block.type === 'resource') {
          const file = resourceFile(block);
          add(file, {title:block.label, format:block.format, language:block.fileLanguage, version:block.version,
            price:block.buyUrl && block.price, anchor:resourceAnchor(file)});
        }
        if (block.type === 'sonic-kit') {
          add(sonicBundle(block.lang==='en'), {title:'SONIC RITUAL',format:'HTML',language:block.lang==='en'?'EN':'RU',
            version:'1.2',anchor:'research-kit'});
        }
      }
      if (isResearchArticle(a)) {
        const local = a.slug === 'local-ai-pc-compatibility';
        add(researchBundle(local?'local-ai':'ai-index'), {title:local?'LOCAL AI':'AI INDEX',format:'HTML',
          language:local?'RU · EN · ES · PT-BR · JA · HI · ID':'RU · EN',version:local?'0.1':'0.2',anchor:'research-kit'});
      }
    }
  }
  const documents = list.flatMap(a => {
    const article = articlePath(a.slug,lang);
    const guides = publicationFormat(a)==='practical-guide'
      ? [{title:a.title, format:en?'Practical guide':'Практический гайд', article, edition:lang, language:lang.toUpperCase()}] : [];
    const methods = a.paragraphs.flatMap((block,i) => block.type==='h2'&&block.libraryKind==='methodology'
      ? [{title:block.text, format:en?'Methodology':'Методология', version:block.version,
        article, edition:lang, language:lang.toUpperCase(), anchor:'section-'+i}] : []);
    return [...methods,...guides];
  });
  const rows = [...assets.values(),...documents].map(item => {
    const meta = [item.format || path.extname(item.file).slice(1).toUpperCase(),
      item.language || (en?'Language unspecified':'Язык не указан'),item.version && 'v'+item.version,
      item.price || (item.file?(en?'Free download':'Свободное скачивание'):(en?'Open access':'Открытый доступ'))].filter(Boolean).join(' · ');
    const href = item.article+(item.anchor?'#'+item.anchor:'');
    return `<li><div><h3><a href="${escaped(href)}">${escaped(item.title || item.file)}</a></h3>
      <p class="micro">${escaped(meta)}</p>
      ${item.anchor?`<a class="library-source" href="${item.article}">${en?'Source publication':'Публикация'}${item.edition!==lang?' ('+item.edition.toUpperCase()+')':''} ↗</a>`:''}</div>
      ${!item.file||item.price?'':`<a class="library-download" href="/files/${item.file}" download aria-label="${en?'Download':'Скачать'} ${escaped(item.title||item.file)}">${en?'Download':'Скачать'} ↓</a>`}</li>`;
  }).join('');
  return `<section id="library" class="container discovery-section">${heading}<ul class="library-list">${rows}</ul></section>`;
}

/** «Материал» block: a downloadable kit now, a paid mini-product later (set price + buyUrl in the block). */
function resourceBlock(block, i) {
  const file = resourceFile(block);
  const paid = block.price && block.buyUrl;
  const meta = [block.format, file && fileSize(file)].filter(Boolean).join(' · ');
  const button = paid
    ? `<a class="button button-primary" href="${escaped(block.buyUrl)}" target="_blank" rel="noopener noreferrer">КУПИТЬ — ${escaped(block.price)} ↗</a>`
    : `<a class="button button-primary" href="/files/${escaped(file)}" download>СКАЧАТЬ БЕСПЛАТНО ↓</a>`;
  return `<aside class="kit" id="${escaped(resourceAnchor(file))}">
    <div class="kit-head micro"><span class="kit-badge">${escaped(block.kit || 'МАТЕРИАЛ')}</span><span>${paid ? escaped(block.price) : 'БЕСПЛАТНО'}</span></div>
    <div class="kit-title" data-edit="b.${i}.label">${escaped(block.label || '')}</div>
    <p><span data-edit="b.${i}" data-multiline="0">${escaped(block.text)}</span></p>
    ${meta ? `<div class="kit-meta micro muted">${escaped(meta)}</div>` : ''}
    <div class="kit-actions">${button}${block.note ? `<span class="micro muted">${escaped(block.note)}</span>` : ''}</div>
  </aside>`;
}
// data-edit keys: b.N — block text, b.N.M — list item, b.N.label / b.N.link.M — callout label / inline link label.
function renderBlock(block, i) {
  const base=renderBlockContent(block,i);
  const img=renderSoundFigure(block.illustration);
  const steps = Array.isArray(block.guide) ? block.guide : [];
  const numbered = steps.every((text, i) => text.startsWith((i+1)+'. '));
  const guide = steps.length ? '<ol>'+steps.map(text=>'<li>'+escaped(numbered ? text.replace(/^\d+\.\s+/, '') : text)+'</li>').join('')+'</ol>' : '';
  const l=block.listening;
  const player=l && /^\/audio\/sonic-ritual\/(absence-in-the-void|badman-what-will-you-become)\.mp3$/.test(l.src||'') ? '<audio controls preload="none" style="width:100%" aria-label="'+escaped(l.title||'Audio')+'" src="'+escaped(l.src)+'"></audio>' : '';
  const listen=l?'<aside class="callout" id="listening-'+i+'"><div class="micro accent">LISTENING ROOM</div><h3>'+escaped(l.title||'')+'</h3><p>'+escaped(l.text||'')+'</p>'+player+(l.status?'<p class="micro muted">'+escaped(l.status)+'</p>':'')+'</aside>':'';
  return base+img+guide+listen;
}

// A linked preview is a static image. It never embeds a player or an external script.
function editorialPhoto(photo, lang, link='') {
  const {src,alt,width,height}=photo||{};
  if(typeof src!=='string'||typeof alt!=='string'||!alt.trim()||
      !Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<=0||height<=0)return '';
  const local=/^\/assets\/editorial\/[a-z0-9-]+\.webp$/.test(src);
  const preview=/^https:\/\/i\.ytimg\.com\/vi\/([\w-]{11})\/(?:maxresdefault|hqdefault|sddefault|mqdefault)\.jpg$/.exec(src);
  if(!local){
    if(!preview||!URL.canParse(link))return '';
    const url=new URL(link);
    if(url.origin!=='https://www.youtube.com'||url.pathname!=='/watch'||url.searchParams.get('v')!==preview[1])return '';
  }
  const image=escaped(local?asset(src):src);
  const content=`<img src="${image}" alt="${escaped(alt)}" width="${width}" height="${height}" loading="lazy" decoding="async"${local?'':' referrerpolicy="no-referrer"'}>`;
  if(local&&photo.fullSize===false)return content;
  const hint=lang==='ru'?'Открыть в полном размере':'View full size';
  return `<a class="figure-photo ${local?'photo-original':'photo-preview'}" href="${local?image:escaped(link)}" target="_blank" rel="noopener noreferrer"${local?' title="'+hint+'"':''}>${content}</a>`;
}

function editorialFigure(figure, sources=[], lang='ru') {
  const {kind,title,caption,items}=figure;
  const sourceLinks=refs=>Array.isArray(refs)?refs.filter((n,i,list)=>Number.isSafeInteger(n)&&n>0&&list.indexOf(n)===i&&/^https:\/\//i.test(sources[n-1]?.url||''))
    .map(n=>`<a href="${escaped(sources[n-1].url)}" title="${escaped(sources[n-1].title)}" target="_blank" rel="noopener noreferrer">[${n}]</a>`).join(' '):'';
  const references=refs=>{const links=sourceLinks(refs);return links?`<span class="figure-sources">${links}</span>`:'';};
  const sourceURL=ref=>{
    const href=Number.isSafeInteger(ref)&&ref>0?sources[ref-1]?.url:'';
    if(!/^https:\/\//i.test(href)||!URL.canParse(href))return '';
    const url=new URL(href);
    return url.username||url.password?'':href;
  };
  const credits=entry=>{
    const href=sourceURL(entry.linkRef);
    const link=href&&entry.linkLabel?`<a class="figure-source-link" href="${escaped(href)}" target="_blank" rel="noopener noreferrer">${escaped(entry.linkLabel)} ↗</a>`:'';
    const refs=references(Array.isArray(entry.sourceRefs)?entry.sourceRefs.filter(n=>!link||n!==entry.linkRef):[]);
    return link||refs?`<div class="figure-credits">${link}${refs}</div>`:'';
  };
  let visual;
  if (kind==='feature') {
    const {kicker,linkRef,linkLabel}=figure;
    const link=sourceURL(linkRef);
    if(!linkLabel||!link)return '';
    visual=editorialPhoto(figure,lang,link);
    if(!visual)return '';
    return `<figure class="editorial-figure" data-figure-kind="feature">
      ${visual}
      <figcaption class="figure-report">
        <div>${kicker?`<div class="figure-kicker">${escaped(kicker)}</div>`:''}<div class="editorial-figure-title">${escaped(title)}</div></div>
        <div class="figure-description">${escaped(caption)}${credits(figure)}</div>
      </figcaption>
    </figure>`;
  } else if(kind==='diptych'&&Array.isArray(items)&&items.length===2){
    const photos=items.map(item=>{
      const link=sourceURL(item?.linkRef);
      if(item?.linkRef!=null&&(!item.linkLabel||!link))return '';
      return editorialPhoto(item,lang,link);
    });
    if(photos.some(photo=>!photo)||items[0].src===items[1].src)return '';
    visual=`<div class="figure-pair">${items.map((item,i)=>`<figure style="--photo-ratio:${item.width/item.height}">${photos[i]}<figcaption>${escaped(item.caption)}${credits(item)}</figcaption></figure>`).join('')}</div>`;
  } else if (kind==='image') {
    visual=editorialPhoto({fullSize:false,...figure},lang);
    if(!visual)return '';
  } else if (['sequence','comparison'].includes(kind) && items?.length) {
    const tag=kind==='sequence'?'ol':'ul';
    const records=kind==='comparison'&&items.some(item=>Array.isArray(item.fields)&&item.fields.length);
    visual=`<${tag} class="editorial-figure-items${records?' editorial-figure-records':''}">${items.map(({label,detail,fields,sourceRefs})=>{
      const heading=`<strong>${escaped(label)}</strong>${detail?`<span>${escaped(detail)}</span>`:''}${references(sourceRefs)}`;
      return `<li>${records?`<div class="figure-item-heading">${heading}</div>`:heading}${Array.isArray(fields)&&fields.length?`<dl class="editorial-figure-fields">${fields.map(field=>`<div><dt>${escaped(field.label)}</dt><dd>${escaped(field.value)}</dd></div>`).join('')}</dl>`:''}</li>`;
    }).join('')}</${tag}>`;
  } else if (kind==='metrics' && items?.length) {
    visual=`<dl class="editorial-figure-metrics">${items.map(({label,value,detail,total})=>{
      const ratio=Number.isFinite(total)&&total>0&&Number.isFinite(value)&&value>=0&&value<=total;
      return `<div><dt>${escaped(label)}</dt><dd><strong>${escaped(value)}${ratio?' / '+total:''}</strong><span>${escaped(detail)}</span>
        ${ratio?`<meter min="0" max="${total}" value="${value}" aria-label="${escaped(label)}">${value} / ${total}</meter>`:''}</dd></div>`;
    }).join('')}</dl>`;
  } else {
    return '';
  }
  return `<figure class="editorial-figure" data-figure-kind="${kind}">
    <div class="editorial-figure-title">${escaped(title)}</div>
    ${visual}
    <figcaption>${escaped(caption)}${references(figure.sourceRefs)}</figcaption>
  </figure>`;
}

function editorialReply(body, {name, context, source, sourceLabel, author=false, kind, portrait, video}={}) {
  const nameText=typeof name==='string'?name.trim():'';
  const initials=nameText.split(/\s+/).slice(0,2).map(word=>Array.from(word)[0]).join('').toUpperCase();
  const cite=/^https:\/\//i.test(source||'')?escaped(source):'';
  const speaker=nameText?`<strong>${escaped(nameText)}</strong>`:'';
  const caption=context?`<span class="reply-context">${escaped(context)}</span>`:'';
  const link=cite?`<a href="${cite}" target="_blank" rel="noopener noreferrer">${escaped(sourceLabel||'Source')} ↗</a>`:'';
  const summary=kind==='source-summary';
  const text=author||summary?`<div class="reply-text">${body}</div>`:
    `<blockquote class="reply-text"${cite?` cite="${cite}"`:''}>${body}</blockquote>`;
  const isHttps=value=>typeof value==='string'&&/^https:\/\//i.test(value);
  const portraitOK=isHttps(portrait?.src)&&isHttps(portrait?.creditUrl)&&isHttps(portrait?.licenseUrl);
  const avatar=portraitOK?`<span class="reply-avatar reply-avatar-photo" aria-hidden="true"><span>${escaped(initials||'❝')}</span><img src="${escaped(portrait.src)}" alt="" width="64" height="64" loading="lazy" referrerpolicy="no-referrer"></span>`:`<span class="reply-avatar" aria-hidden="true">${escaped(initials||'❝')}</span>`;
  const credit=portraitOK?`<small class="reply-photo-credit">${escaped(portrait.label||'Photo')}: <a href="${escaped(portrait.creditUrl)}" target="_blank" rel="noopener noreferrer">${escaped(portrait.credit)}</a> · <a href="${escaped(portrait.licenseUrl)}" target="_blank" rel="noopener noreferrer">${escaped(portrait.license)}</a> · cropped</small>`:'';
  const media=isHttps(video?.url)&&isHttps(video?.thumbnail)?`<div class="reply-media"><a class="reply-video" href="${escaped(video.url)}" target="_blank" rel="noopener noreferrer"><span class="reply-video-image"><img src="${escaped(video.thumbnail)}" alt="" width="1280" height="720" loading="lazy" referrerpolicy="no-referrer"><span class="reply-play" aria-hidden="true">▶</span></span><span class="reply-video-title">${escaped(video.title)}</span><span class="reply-video-label">${escaped(video.label||'Watch on YouTube')} ↗</span></a></div>`:'';
  return `<figure class="editorial-reply"${summary?' data-reply-kind="source-summary"':''}>
    <figcaption class="reply-person">
      ${avatar}
      <span class="reply-attribution">${speaker}${caption}${link}</span>
    </figcaption>${text}${media}${credit}
  </figure>`;
}

// Additive editorial illustrations: keep persisted article prose and comment anchors intact.
const interactiveFigures = {
  'mao-pump-paradox': {
    ru: {afterHeading:'01 / Из чего складывается памп', title:'Временный объём и устойчивые изменения', download:'Скачать HTML'},
    en: {afterHeading:'01 / What produces the pump?', title:'Temporary volume and lasting change', download:'Download HTML'},
    route:'/research/mao-pump-explorer', file:'mao-pump-explorer.html'
  }
};
function editorialInteractive(a, lang, heading) {
  const entry=interactiveFigures[a.slug];
  const locale=entry?.[lang];
  if(!locale || locale.afterHeading!==heading) return '';
  const online=entry.route+'?lang='+lang;
  return '<figure class="editorial-figure" data-figure-kind="interactive"><div class="editorial-figure-title">'+escaped(locale.title)+'</div><iframe title="'+escaped(locale.title)+'" src="'+escaped(online)+'" loading="lazy" sandbox="allow-scripts" style="width:100%;height:650px;border:0;display:block" referrerpolicy="same-origin"></iframe><figcaption><a href="/files/'+escaped(entry.file)+'" download>'+escaped(locale.download)+' ↓</a> · <a href="'+escaped(online)+'" target="_blank" rel="noopener">'+(lang==='ru'?'Открыть отдельно':'Open separately')+' ↗</a></figcaption></figure>';
}
function renderArticleBody(a, lang) {
  const figures=a.editorialFigures?.[lang]||[];
  const byHeading=new Map();
  const byAnchor=new Map();
  for (const figure of figures) {
    if(typeof figure.afterAnchor==='string'&&figure.afterAnchor.trim()){
      const key=figure.afterAnchor;
      byAnchor.set(key,(byAnchor.get(key)||[]).concat(figure));
      continue;
    }
    const key=figure.afterHeading||'';
    byHeading.set(key,(byHeading.get(key)||[]).concat(figure));
  }
  const renderFigure=figure=>editorialFigure(figure,a.sources,lang);
  const afterBlock=block=>{
    if(!['p','lead'].includes(block.type))return '';
    let html='';
    for(const [anchor,items] of byAnchor){
      if(block.text?.startsWith(anchor)){
        html+=items.map(renderFigure).join('');
        byAnchor.delete(anchor);
      }
    }
    return html;
  };
  const flush=(key)=>{
    const section=byHeading.get(key)||[];
    byHeading.delete(key);
    return section.map(renderFigure).join('')+editorialInteractive(a,lang,key)+renderEditorialVisual(a.slug,lang,key);
  };
  const replies=a.editorialReplies?.[lang]||[];
  const author=a.authorName||(lang==='ru'?'Лев Лейман':'Lev Leiman');
  let heading='';
  const blocks=a.paragraphs.map((block,i)=>{
    const rendered=lang==='ru'||lang==='en'?renderBlock(block,i):renderInternationalBlock(block,i,lang);
    if(block.type!=='h2'){
      const visual=afterBlock(block);
      const reply=block.type==='p'&&replies.find(item=>block.text?.startsWith(item.anchor));
      if(!reply)return rendered+visual;
      if(reply.kind==='source-summary'){
        const source=(a.sources||[]).find(item=>item.url===reply.source);
        return (source?editorialReply(rendered,{...reply,source:source.url}):rendered)+visual;
      }
      if(!reply.quotation)return editorialReply(rendered,{name:author,author:true})+visual;
      const source=(a.sources||[]).find(item=>item.url===reply.source);
      return rendered+(source?editorialReply(`<p>${escaped(reply.quotation)}</p>`,{...reply,source:source.url}):'')+visual;
    }
    const previous=flush(heading);
    heading=block.text;
    return previous+rendered;
  });
  return blocks.join('\n')+flush(heading)+[...byHeading.values()].flat().map(renderFigure).join('');
}
function renderBlockContent(block, i) {
  const t = `<span data-edit="b.${i}" data-multiline="${block.type==='p'?1:0}">${escaped(block.text)}</span>`;
  switch(block.type) {
    case 'lead': return `<p class="body-lead">${t}${inlineLinks(block, i)}</p>`;
    case 'p': return `<p${block.emphasis===true?' class="editorial-emphasis"':''}>${block.emphasis===true&&block.emphasisLabel?`<span class="emphasis-label">${escaped(block.emphasisLabel)}</span>`:''}${t}${inlineLinks(block, i)}</p>`;
    case 'resource': return resourceBlock(block, i);
    case 'prompt': return '<figure class="callout"><figcaption class="micro accent">'+escaped(block.label||'PROMPT')+'</figcaption><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.65 ui-monospace,monospace;margin:12px 0 0">'+escaped(block.text)+'</pre></figure>';
    case 'sonic-kit': {
      const en=block.lang==='en', online=en?'/research/sonic-ritual?lang=en':'/research/sonic-ritual';
      const file=sonicBundle(en);
      const title=en?'Composition Builder':'Конструктор композиции';
      return '<section class="research-embed" id="research-kit"><div class="micro accent">LEIMAN LAB / RESEARCH KIT / GA-001</div><h2>'+title+'</h2><p class="research-embed-note">'+(en?'The online and offline editions use the same browser-only tool. The diagram describes intended dramaturgy, not measured audio.':'Онлайн и офлайн работают на одной сборке. Данные остаются в браузере. Диаграмма описывает намерение, а не измеренное аудио.')+'</p><div class="research-embed-actions"><a class="button button-primary" target="_blank" rel="noopener" href="'+online+'">'+(en?'OPEN BUILDER':'ОТКРЫТЬ КОНСТРУКТОР')+' ↗</a><a class="button button-line" href="/files/'+file+'" download>'+(en?'DOWNLOAD HTML':'СКАЧАТЬ HTML')+' ↓</a></div><iframe src="'+online+'" title="'+title+'" loading="lazy" referrerpolicy="same-origin"></iframe></section>';
    }
    case 'comparison': {
      const safeSource = /^\/(?:(?:en|es|pt-br|ja|hi|id)\/)?articles\/[a-z0-9-]+$/.test(block.source || '') ? block.source : '';
      const link = safeSource ? `<a class="compare-link micro" href="${escaped(safeSource)}">ОТКРЫТЬ ПУБЛИКАЦИЮ ↗</a>` : '';
      return `<figure class="edit-comparison" aria-label="Пример редакторской правки">
        <figcaption class="compare-caption micro"><span>РЕДАКТОРСКАЯ ПРАВКА</span><span>${escaped(block.label || '')}</span></figcaption>
        <div class="compare-grid">
          <div class="compare-cell compare-before"><span class="micro">БЫЛО</span><p>${escaped(block.before || '')}</p></div>
          <div class="compare-cell compare-after"><span class="micro">СТАЛО</span><p>${escaped(block.after || '')}</p></div>
        </div>
        ${block.note ? `<p class="compare-note">${escaped(block.note)}</p>` : ''}${link}
      </figure>`;
    }
    case 'h2': return `<h2 id="section-${i}">${t}</h2>`;
    case 'h3': return `<h3>${t}</h3>`;
    case 'aside': { const label = block.label ?? 'НАБЛЮДЕНИЕ'; return `<aside class="callout">${label ? `<span class="micro accent" data-edit="b.${i}.label">${escaped(label)}</span>` : ''}<p>${t}</p></aside>`; }
    case 'quote': return editorialReply(`<p>${t}</p>`,{name:block.speaker});
    case 'list': return `<ul>${(block.items||[]).map((x,j)=>`<li><span data-edit="b.${i}.${j}">${escaped(x)}</span></li>`).join('')}</ul>`;
    default: return '';
  }
}
// Connect the paper edition to the same per-article comment anchors as the journal.
// We annotate only the authored p/h2/h3 blocks, preserving inline sources and typography.
function paperCommentAnchors(a) {
  let index=0;
  const annotated=a.longformHtml.replace(/<(p|h2|h3)(\s[^>]*)?>([\s\S]*?)<\/\1>/g,(full,tag,attrs='',inner)=>{
    const n=index++;
    return '<'+tag+(attrs||'')+' data-comment-block="'+n+'">'+inner+'</'+tag+'>';
  });
  if(index!==a.paragraphs.length) {
    console.warn('paper comment block count mismatch',index,a.paragraphs.length);
  }
  // Preserve the authored SVGs and comment indices. Allow keyboard panning in a narrow column.
  return annotated.replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/g, svg =>
    '<div class="figure-scroll" tabindex="0" role="region" aria-label="Схема с горизонтальной прокруткой">'+svg+'</div>');
}

function paperResearchView(a, origin) {
  // Trusted authored JSON: retain special report layout within the shared paper theme.
  const pageUrl = origin + '/articles/' + a.slug;
  const stats = engagement.counts(a.slug);
  const cover = '<figure class="feature-image"><img src="'+escaped(asset(a.cover))+
    '" alt="" width="1200" height="630" fetchpriority="high"></figure>';
  const report = paperCommentAnchors(a).replace(/<\/h1>/i, closing => closing+cover);
  const share = 'https://t.me/share/url?url='+encodeURIComponent(pageUrl)+'&text='+encodeURIComponent(a.title);
  const draftBanner = a.draft
    ? '<div class="draft-banner micro"><div class="container">ПРЕДПРОСМОТР · НОВАЯ СВЕТЛАЯ РЕДАКЦИЯ · В ЖУРНАЛЕ ПОКА НЕ ПОКАЗЫВАЕТСЯ</div></div>' : '';
  const sections = [
    ['#timeline','Хронология'], ['#cases','Подтверждённые случаи'],
    ['#defense','Личная защита'], ['#teams','Для проектов'],
    ['#incident-response','После взлома'], ['#sources','Источники']
  ];
  const navigation = sections.map(pair=>'<a href="'+pair[0]+'">'+escaped(pair[1])+'</a>').join('');
  const footerLink = '<div class="report-related">Эта статья продолжает <a href="/articles/black-october">«Чёрный октябрь»</a>. Продолжение исследования: <a href="/articles/security-gap-ai-2026">«Временной разрыв безопасности»</a>.</div>';
  const content = '<main>'+draftBanner+
    '<div class="report-paper"><aside class="report-index" aria-label="Навигация по исследованию">'+
    '<div class="report-index-inner"><div class="report-brand">LEIMAN LAB<span style="color:#c72b34">.</span></div>'+
    '<div class="report-kicker">RESEARCH / PAPER EDITION 004</div>'+
    (a.draft?'<div class="report-status">РЕДАКЦИОННЫЙ ПРЕДПРОСМОТР</div>':'')+
    '<nav class="report-nav">'+navigation+
    '<a class="current" href="/articles/black-october">Первая часть ↗</a></nav>'+
    '<div class="report-kicker">30 OCT 2026 / LEV LEIMAN</div></div></aside>'+
    '<div class="report-main"><div class="report-toolbar">'+
    '<a href="/">← ЖУРНАЛ</a><span>004 / SPECIAL REPORT</span>'+
    '<a href="/articles/black-october">ПЕРВАЯ ЧАСТЬ ↗</a></div>'+
    '<div class="paper-stats micro" aria-label="Реакции на исследование">'+
    '<span><b data-stat="views">'+fmt(stats.views)+'</b> просмотров</span>'+
    '<span>♥ <b data-stat="likes">'+fmt(stats.likes)+'</b> лайков</span>'+
    '<a href="#comments"><b data-stat="comments">'+fmt(stats.comments)+'</b> комментариев ↓</a></div>'+
    '<article class="full paper-prose" itemscope itemtype="https://schema.org/Article">'+report+
    (a.draft?'':supportLink('ru',true))+'<div class="paper-engagement">'+
      '<div class="share-row">'+
        '<button class="button button-line ll-like" type="button" aria-pressed="false"><span class="ll-heart">♡</span> НРАВИТСЯ <b data-stat="likes">'+fmt(stats.likes)+'</b></button>'+
        '<a class="button button-primary" href="'+escaped(share)+'" target="_blank" rel="noopener noreferrer">ПОДЕЛИТЬСЯ В TELEGRAM ↗</a>'+
        '<button class="button button-line" id="copy-link" data-url="'+escaped(pageUrl)+'" type="button">КОПИРОВАТЬ ССЫЛКУ</button>'+
      '</div>'+
      '<section class="ll-comments" id="comments" aria-labelledby="comments-title">'+
        '<div class="sources-head"><h2 class="eyebrow" id="comments-title">КОММЕНТАРИИ / <span data-stat="comments">'+fmt(stats.comments)+'</span></h2>'+
        '<span class="micro muted">МОЖНО КОММЕНТИРОВАТЬ ТЕКСТ ИЛИ ОТДЕЛЬНЫЙ ФРАГМЕНТ</span></div>'+
        '<div class="ll-comment-list"></div>'+
        '<noscript><p class="micro muted">Для комментариев требуется JavaScript.</p></noscript>'+
      '</section>'+
    '</div></article>'+
    '<script type="module" src="'+asset('/assets/engage.js')+'"></script>'+
    '<script>document.getElementById("copy-link")?.addEventListener("click",async e=>{try{await navigator.clipboard.writeText(e.currentTarget.dataset.url);e.currentTarget.textContent="ССЫЛКА СКОПИРОВАНА ✓"}catch{e.currentTarget.textContent="КОПИРОВАНИЕ НЕДОСТУПНО"}})</script>'+
    footerLink+'</div></div></main>';
  return page({content,alternates:hasEnglish(a)?[{lang:"ru",href:pageUrl},{lang:"en",href:origin+"/en/articles/"+a.slug}]:[],title:a.title+' — Leiman Lab',description:a.description||a.summary,
    canonical:pageUrl,cover:origin+socialCover(a),
    type:'article',date:a.date,modified:a.updated,noindex:!!a.draft,
    extraStylesheet:'/assets/paper-report.css',
    bodyData:' data-page="paper-research" data-slug="'+escaped(a.slug)+'"',
    schema:makeSocialSchema(a,origin)});
}


function researchLanguageNav(a,lang){
 return '<nav class="research-languages" aria-label="'+escaped(localeUI[lang]?.[6]||'Languages')+'">'+localeKeys.filter(k=>hasLocale(a,k)).map(k=>'<a lang="'+escaped(localeTag(k))+'" hreflang="'+escaped(localeTag(k))+'" href="'+escaped(articlePath(a.slug,k))+'"'+(k===lang?' aria-current="page"':'')+'>'+escaped(localeNames[k])+'</a>').join('')+'</nav>';
}
function researchEmbed(a,lang){
 const local=a.slug==='local-ai-pc-compatibility', u=localeUI[lang]||localeUI.en;
 const tool=local?'local-ai':'ai-index';
 const query='?lang='+encodeURIComponent(local?lang:lang==='ru'?'ru':'en');
 const online='/research/'+tool+query;
 const file=researchBundle(tool);
 return '<section class="research-embed" id="research-kit"><div class="micro accent">LEIMAN LAB / RESEARCH KIT</div><h2>'+escaped(u[2])+'</h2><p class="research-embed-note">'+escaped(!local&&lang!=='ru'&&lang!=='en'?u[7]:lang==='ru'?'Данные не отправляются с устройства. Онлайн-инструмент и скачиваемая версия используют одну сборку.':lang==='en'?'Inputs stay in your browser. Online and offline editions use the same bundle.': '')+'</p><div class="research-embed-actions"><a class="button button-primary" target="_blank" rel="noopener" href="'+escaped(online)+'">'+escaped(u[0])+' ↗</a><a class="button button-line" href="/files/'+file+'" download>'+escaped(u[1])+' ↓</a></div><iframe src="'+escaped(online)+'" title="'+escaped(u[2])+'" loading="lazy" referrerpolicy="same-origin"></iframe></section>';
}
const internationalBlockLabels={"es":["Ejemplo de edición","EDICIÓN","ANTES","DESPUÉS","ABRIR ARTÍCULO","DESCARGAR GRATIS","GRATIS","COMPRAR","MATERIAL"],"pt-br":["Exemplo de edição","EDIÇÃO","ANTES","DEPOIS","ABRIR ARTIGO","BAIXAR GRÁTIS","GRÁTIS","COMPRAR","MATERIAL"],"ja":["編集の比較例","編集例","修正前","修正後","記事を開く","無料ダウンロード","無料","購入","資料"],"hi":["संपादन का उदाहरण","संपादन","पहले","बाद में","लेख खोलें","मुफ़्त डाउनलोड","मुफ़्त","खरीदें","सामग्री"],"id":["Contoh penyuntingan","PENYUNTINGAN","SEBELUM","SESUDAH","BUKA ARTIKEL","UNDUH GRATIS","GRATIS","BELI","MATERI"]};
const originalBlockLabels=["Пример редакторской правки","РЕДАКТОРСКАЯ ПРАВКА","БЫЛО","СТАЛО","ОТКРЫТЬ ПУБЛИКАЦИЮ","СКАЧАТЬ БЕСПЛАТНО","БЕСПЛАТНО","КУПИТЬ","МАТЕРИАЛ"];
function renderInternationalBlock(block,i,lang){
 const html=renderBlock(block,i);
 if(!['comparison','resource'].includes(block.type))return html;
 const labels=internationalBlockLabels[lang];
 return labels?originalBlockLabels.reduce((out,word,n)=>out.replaceAll(word,labels[n]),html):html;
}
function articleLead(a, lang, headline, deck, editable = false) {
  const lead = a.editorialLead;
  const question = lead?.image && /^(.+?[?？])(\s*)(.+)$/u.exec(headline);
  const headlineText = question
    ? `${escaped(question[1] + question[2])}<span class="article-lead-continuation">${escaped(question[3])}</span>`
    : escaped(headline);
  const heading = `<h1 itemprop="headline"${editable ? ' data-edit="headline"' : ''}>${headlineText}</h1>`;
  const intro = `<p class="article-deck" itemprop="description"${editable ? ' data-edit="deck"' : ''}>${escaped(deck)}</p>`;
  if (!lead?.image) return heading + intro;

  const label = lead.toolLink?.[lang];
  const toolLink = label && isResearchArticle(a)
    ? `<a class="article-lead-tool" href="#research-kit">${escaped(label)} <span aria-hidden="true">↓</span></a>`
    : '';
  return `<div class="article-lead">
    ${heading}
    <div class="article-lead-layout">
      <div class="article-lead-copy">${intro}${toolLink}</div>
      <img class="article-lead-art"${lead.mode === 'print' ? ' data-mode="print"' : ''} src="${escaped(asset(lead.image))}" width="${escaped(lead.width)}" height="${escaped(lead.height)}" alt="" fetchpriority="high">
    </div>
  </div>`;
}

function internationalArticleView(a,origin,lang){
 const ed=a.translations[lang],u=localeUI[lang],canonical=origin+articlePath(a.slug,lang);
 const localized={...a,...ed,lang};
 const cover=ed.cover||a.translations.en?.cover||a.cover;
 const body='<main><article data-format="'+publicationFormat(a)+'" itemscope itemtype="https://schema.org/Article"><header class="container article-head"><a class="back mono" href="/en/#journal">← JOURNAL / LEIMAN LAB</a><div class="article-overline"><span class="pill micro">'+formatLabel(a)+' '+escaped(a.issue)+'</span><span class="micro muted">'+escaped(ed.section)+'</span></div>'+articleLead(localized,lang,ed.title,ed.deck)+'<div class="article-byline micro"><span>LEV LEIMAN</span><span class="thin-sep"></span><time datetime="'+escaped(a.date)+'">'+escaped(a.date)+'</time><span class="thin-sep"></span><span>'+escaped(u[4])+' '+escaped(ed.updated||ed.translationPublished||a.date)+'</span></div>'+researchLanguageNav(a,lang)+'</header>'+(localized.editorialLead?.image?'':'<div class="container feature-image"><img src="'+escaped(asset(cover))+'" width="1200" height="630" alt="'+escaped(ed.title)+'" fetchpriority="high"><div class="image-caption micro">LEIMAN LAB / '+escaped(a.issue)+'</div></div>')+'<div class="content-layout container"><aside class="article-sidebar"><div class="micro muted">'+formatLabel(a)+'<br>'+escaped(a.issue)+' / 2026</div></aside><div class="article-prose" itemprop="articleBody">'+articleContents(localized,lang)+renderArticleBody(localized,lang)+(isResearchArticle(a)?researchEmbed(a,lang):'')+'<section class="sources" id="article-sources"><div class="sources-head"><span class="eyebrow">'+escaped(u[3])+'</span></div><ol>'+(ed.sources||a.sources||[]).map(s=>'<li><a href="'+escaped(s.url)+'" target="_blank" rel="noopener noreferrer">'+escaped(s.title)+' ↗</a></li>').join('')+'</ol>'+(ed.sourceNote?'<p class="micro muted source-note">'+escaped(ed.sourceNote)+'</p>':'')+'</section>'+(isResearchArticle(a)?'<div class="callout"><a href="'+escaped(articlePath(a.slug==='local-ai-pc-compatibility'?'ai-index-december-2026':'local-ai-pc-compatibility',lang))+'">'+escaped(a.slug==='local-ai-pc-compatibility'?'AI INDEX / 002':'LOCAL AI / 001')+' ↗</a></div>':'')+(a.draft?'':supportLink(lang,true))+'</div></div></article></main>';
 return page({content:body,lang,alternates:articleAlternates(a,origin),title:ed.seoTitle+' — Leiman Lab',description:ed.description,canonical,cover:origin+socialCover({...localized,cover}),type:'article',date:a.date,modified:ed.updated||ed.translationPublished,noindex:!!a.draft,bodyData:' data-page="article" data-slug="'+escaped(a.slug)+'"',schema:{'@context':'https://schema.org','@type':'Article',headline:ed.title,description:ed.description,url:canonical,mainEntityOfPage:canonical,inLanguage:localeTag(lang),datePublished:a.date,dateModified:ed.updated||ed.translationPublished,author:{'@type':'Person',name:'Lev Leiman'},publisher:{'@type':'Organization',name:'Leiman Lab'},image:[origin+socialCover({...localized,cover})]}});
}

function articleView(a, origin, lang = 'ru') {
  const english = lang === 'en';
  const pageUrl = `${origin}${english ? '/en' : ''}/articles/${a.slug}`;
  const share = `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(a.title)}`;
  const related = published().filter(x=>x.slug!==a.slug && (!english || hasEnglish(x))).map(x => localiseArticle(x,lang)).sort((x,y)=>{
    const relevance=b=>(b.story && b.story===a.story?20:0)
      +(b.rubric===a.rubric?3:0)
      +(b.tags||[]).filter(t=>(a.tags||[]).some(at=>norm(t)===norm(at))).length*5;
    return relevance(y)-relevance(x)||y.date.localeCompare(x.date);
  }).slice(0,2);
  const researchLinks={
    'seo-distribution-system':[['seo-indexation-baseline','ru'],['seo-indexation-baseline','en']],
    'seo-indexation-baseline':[['seo-distribution-system','ru'],['seo-distribution-system','en']],
    'mao-muscular-architecture':[['mao-pump-paradox','ru'],['mao-pump-paradox','en'],['seo-distribution-system','ru'],['seo-distribution-system','en']],
    'mao-pump-paradox':[['mao-muscular-architecture','ru'],['mao-muscular-architecture','en']],
    'future-beyond-text':[['human-voice','ru'],['human-voice','en'],['ai-index-2026','ru'],['ai-index-2026','en']],
    'ai-income-opportunities':[['@opportunities','ru'],['@opportunities','en']],
    'ai-film-competitions-2026':[['@opportunities','ru'],['@opportunities','en']]
  };
  const contextual=(researchLinks[a.slug]||[]).filter(([,l])=>l===lang).map(([slug])=>{
    if(slug==='@opportunities')return {href:(english?'/en':'')+'/opportunities',label:english?'Jobs, grants and funding directory':'Каталог вакансий, грантов и финансирования'};
    const item=articleBySlug.get(slug);if(!item||item.draft||(english&&!hasEnglish(item)))return null;
    return {href:(english?'/en':'')+'/articles/'+slug,label:localiseArticle(item,lang).title};
  }).filter(Boolean);
  const contextualBox=contextual.length?'<aside class="callout"><span class="micro accent">'+(english?'RELATED RESEARCH':'СВЯЗАННЫЕ ИССЛЕДОВАНИЯ')+'</span><ul>'+contextual.map(x=>'<li><a href="'+escaped(x.href)+'">'+escaped(x.label)+' ↗</a></li>').join('')+'</ul></aside>':'';
  const stats = engagement.counts(a.slug);
  const storyParts = a.story ? published().filter(x => x.story === a.story && (!english || hasEnglish(x))).map(x => localiseArticle(x, lang)).sort((x, y) => x.date.localeCompare(y.date)) : [];
  const storyBox = storyParts.length >= 2 && !a.draft ? `<aside class="story-box"><div class="micro muted">СЮЖЕТ</div><div class="story-title">${escaped(a.story)}</div><ol>${storyParts.map(x => x.slug === a.slug
    ? `<li aria-current="page"><span class="micro muted">${escaped(x.dateLabel)}</span> ${escaped(x.title)}</li>`
    : `<li><span class="micro muted">${escaped(x.dateLabel)}</span> <a href="/articles/${escaped(x.slug)}">${escaped(x.title)}</a></li>`).join('')}</ol></aside>` : '';
  const changes = (a.changes || []).slice().reverse();
  let body = `<main>
  <article data-format="${publicationFormat(a)}" itemscope itemtype="https://schema.org/Article">
    ${a.draft ? '<div class="draft-banner micro"><div class="container">ЧЕРНОВИК · ВИДЕН ТОЛЬКО ПО ПРЯМОЙ ССЫЛКЕ · ОПУБЛИКОВАТЬ: ⌘⇧E → «ОПУБЛИКОВАТЬ»</div></div>' : ''}
    <header class="container article-head"><a class="back mono" href="${english ? '/en/' : '/'}">← JOURNAL / LEIMAN LAB</a>
      <div class="article-overline"><span class="pill micro">${formatLabel(a)} ${escaped(a.issue)}</span>${rubricBySlug.has(a.rubric) ? `<a class="micro rubric-link" href="${english && ['mao','future','generative-audio','regulation'].includes(a.rubric) ? '/en' : ''}\/rubrics/${escaped(a.rubric)}">${escaped(english ? ({ai:'AI & TECHNOLOGY',mind:'MIND & PSYCHOLOGY',business:'BUSINESS & PRODUCTION',art:'ART & EXPERIMENTS',mao:'MAO · BODY ARCHITECTURE',future:'FUTURE','generative-audio':'GENERATIVE AUDIO',regulation:'REGULATION'}[a.rubric] || 'RESEARCH') : rubricBySlug.get(a.rubric).title.toUpperCase())}</a>` : ''}<span class="micro muted">${escaped(a.section)}</span></div>
      ${articleLead(a, lang, a.headline || a.title, a.deck || a.summary, true)}
      <div class="article-byline micro"><span>${escaped(a.authorName || 'ЛЕВ ЛЕЙМАН')}</span><span class="thin-sep"></span><time datetime="${escaped(a.date)}">${escaped(a.dateLabel)}</time>${a.updated ? `<span class="thin-sep"></span><a href="#changes">ОБНОВЛЕНО <time datetime="${escaped(a.updated)}">${escaped(dateLabel(a.updated))}</time></a>` : ''}<span class="thin-sep"></span><span>${escaped(a.readingMinutes)} МИН</span><span class="thin-sep"></span><span><b data-stat="views">${english ? stats.views.toLocaleString('en-US') : fmt(stats.views)}</b> <span data-plural="views">${english ? (stats.views === 1 ? 'VIEW' : 'VIEWS') : plural(stats.views, ['ПРОСМОТР', 'ПРОСМОТРА', 'ПРОСМОТРОВ'])}</span></span><span class="thin-sep"></span><a href="#comments">♥ <b data-stat="likes">${fmt(stats.likes)}</b> · <b data-stat="comments">${fmt(stats.comments)}</b> КОММ.</a></div>
    </header>
    ${a.editorialLead?.image ? '' : `<div class="container feature-image"><img src="${escaped(asset(a.cover))}" width="1200" height="630" alt="${escaped(a.coverAlt || ((english ? 'Editorial illustration for ' : 'Редакционная иллюстрация к статье ') + a.cardTitle))}" fetchpriority="high">
    <div class="image-caption micro">LEIMAN LAB / ${escaped(a.issue)} &nbsp; · &nbsp; ${escaped(a.coverCaption || 'EDITORIAL ILLUSTRATION')}</div></div>`}
    <div class="content-layout container"><aside class="article-sidebar"><div class="micro muted">${formatLabel(a)}<br>${escaped(a.issue)} / 2026</div><div class="aside-divider"></div><div class="mono small">LEIMAN<br>LAB<span class="accent">.</span></div></aside>
    <div class="article-prose" itemprop="articleBody">${localeKeys.some(k=>!['ru','en'].includes(k)&&hasLocale(a,k))?researchLanguageNav(a,lang):''}${articleContents(a,lang)}${storyBox}${renderArticleBody(a,lang)}${isResearchArticle(a)?researchEmbed(a,lang):''}${contextualBox}
      <section class="sources" id="article-sources"><div class="sources-head"><span class="eyebrow" data-edit="sourcesLabel">${escaped(a.sourcesLabel || 'ИСТОЧНИКИ / SOURCES')}</span><span class="micro muted">${(a.sources || []).length} LINKS</span></div>
      <ol>${(a.sources || []).map((s,i)=>`<li><a href="${escaped(s.url)}" rel="noopener noreferrer" target="_blank"><span data-edit="s.${i}">${escaped(s.title)}</span> ↗</a>${s.type ? `<span class="micro muted">${escaped(s.type)}</span>` : ''}</li>`).join('')}</ol>
      <p class="micro muted source-note" data-edit="sourceNote">${escaped(a.sourceNote || 'Факты относятся к дате публикации. В продолжающихся расследованиях оценки могут измениться. Заявления компаний помечены в тексте как заявления компаний.')}</p></section>
      ${a.tags?.length ? `<nav class="tag-list" aria-label="${english ? 'Tags' : 'Теги'}">${a.tags.map(t => `<a href="${escaped(tagUrl(t, lang))}">#${escaped(t)}</a>`).join('')}</nav>` : ''}
      ${changes.length ? `<section class="changes" id="changes"><div class="sources-head"><span class="eyebrow">ИСТОРИЯ ПРАВОК</span><span class="micro muted">${changes.length}</span></div><ul>${changes.map(c => `<li><time class="micro muted" datetime="${escaped(c.date)}">${escaped(dateLabel(c.date))}</time><span>${escaped(c.text)}</span></li>`).join('')}</ul></section>` : ''}
      ${a.draft?'':supportLink(lang,true)}
      <div class="share-row"><button class="button button-line ll-like" type="button" aria-pressed="false"><span class="ll-heart">♡</span> НРАВИТСЯ <b data-stat="likes">${fmt(stats.likes)}</b></button><a class="button button-primary" href="${escaped(share)}" target="_blank" rel="noopener noreferrer">ПОДЕЛИТЬСЯ В TELEGRAM ↗</a><button id="copy-link" class="button button-line" type="button" data-url="${escaped(pageUrl)}">КОПИРОВАТЬ ССЫЛКУ</button></div>
      <script>document.getElementById('copy-link')?.addEventListener('click',async e=>{try{await navigator.clipboard.writeText(e.currentTarget.dataset.url);e.currentTarget.textContent='ССЫЛКА СКОПИРОВАНА ✓'}catch(e){e.currentTarget.textContent='КОПИРОВАНИЕ НЕДОСТУПНО'}})</script>
      <aside class="tg-follow"><p>${english ? 'Short research notes and announcements appear in the Leiman Lab Telegram channel.' : siteText('follow.text')}</p><a class="button button-primary" href="https://t.me/aiadepts" target="_blank" rel="noopener noreferrer">ЧИТАТЬ В TELEGRAM ↗</a></aside>
      <section class="ll-comments" id="comments" aria-labelledby="comments-title"><div class="sources-head"><h2 id="comments-title" class="eyebrow">КОММЕНТАРИИ / <span data-stat="comments">${fmt(stats.comments)}</span></h2><span class="micro muted">ВЫДЕЛИТЕ ТЕКСТ, ЧТОБЫ ОБСУДИТЬ ФРАГМЕНТ</span></div>
      <div class="ll-comment-list"></div><noscript><p class="micro muted">Комментарии работают с включённым JavaScript.</p></noscript></section>
    </div></div>
  <script type="module" src="${asset('/assets/engage.js')}"></script>
  </article>
  ${related.length?`<section class="container more-stories"><div class="section-rule"><h2>ДАЛЬШЕ <span class="accent">/</span></h2><a class="micro muted" href="${english ? '/en/' : '/'}">ВЕСЬ ЖУРНАЛ ↗</a></div><div class="featured-story">${related.map(x=>card(x,'featured',lang)).join('')}</div></section>`:''}
  </main>`;
  if (english) body = translateArticleChrome(body);
  const description = a.description || a.summary;
  const alternates = hasEnglish(a) ? articleAlternates(a,origin) : [];
  return page({lang,alternates,content:body,title:`${a.seoTitle || a.title} — Leiman Lab`,description,canonical:pageUrl,cover:`${origin}${socialCover(a)}`,type:'article',date:a.date,modified:a.updated,noindex:!!a.draft,bodyData:` data-page="article" data-slug="${escaped(a.slug)}" data-version="${versionOf(a)}"`,schema:{'@context':'https://schema.org','@graph':[makeSocialSchema(a,origin,lang),{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:english?'Journal':'Журнал',item:origin+(english?'/en/':'/')},{'@type':'ListItem',position:2,name:a.title,item:pageUrl}]}]}});
}

function translateArticleChrome(html) {
  const replacements = [
    ['← JOURNAL / LEIMAN LAB', '← JOURNAL / LEIMAN LAB'],
    ['ЛЕВ ЛЕЙМАН', 'LEV LEIMAN'],
    ['ОБНОВЛЕНО', 'UPDATED'],
    ['МИН</span>', 'MIN</span>'],
    ['ПРОСМОТРОВ', 'VIEWS'], ['ПРОСМОТРА', 'VIEWS'], ['ПРОСМОТР', 'VIEW'],
    ['КОММ.', 'COMMENTS'],
    ['Редакционная иллюстрация к статье', 'Editorial illustration for'],
    ['ИСТОЧНИКИ / SOURCES', 'SOURCES'], ['aria-label="Теги"', 'aria-label="Tags"'],
    ['Факты относятся к дате публикации.', 'Information reflects the publication date.'],
    ['ИСТОРИЯ ПРАВОК', 'REVISION HISTORY'],
    ['НРАВИТСЯ', 'LIKE'], ['ПОДЕЛИТЬСЯ В TELEGRAM', 'SHARE ON TELEGRAM'],
    ['КОПИРОВАТЬ ССЫЛКУ', 'COPY LINK'], ['ССЫЛКА СКОПИРОВАНА', 'LINK COPIED'],
    ['КОПИРОВАНИЕ НЕДОСТУПНО', 'COPY NOT AVAILABLE'],
    ['ЧИТАТЬ В TELEGRAM', 'READ ON TELEGRAM'],
    ['КОММЕНТАРИИ', 'COMMENTS'], ['ВЫДЕЛИТЕ ТЕКСТ, ЧТОБЫ ОБСУДИТЬ ФРАГМЕНТ', 'SELECT TEXT TO DISCUSS A PASSAGE'],
    ['Комментарии работают с включённым JavaScript.', 'Comments require JavaScript.'],
    ['ДАЛЬШЕ', 'READ NEXT'], ['ВЕСЬ ЖУРНАЛ', 'FULL JOURNAL'],
    ['ЧЕРНОВИК · ВИДЕН ТОЛЬКО ПО ПРЯМОЙ ССЫЛКЕ', 'DRAFT · DIRECT LINK ONLY']
  ];
  let result = html;
  for (const [from,to] of replacements) result = result.replaceAll(from,to);
  return result;
}

function write(res, code, data, mime='text/html; charset=utf-8', more={}) {
  res.writeHead(code, {'Content-Type':mime,'X-Content-Type-Options':'nosniff',...more});res.end(data);
}
function mimeFor(file){return ({'.css':'text/css; charset=utf-8','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.js':'text/javascript; charset=utf-8','.zip':'application/zip','.pdf':'application/pdf','.md':'text/markdown; charset=utf-8','.html':'text/html; charset=utf-8'})[path.extname(file)]||'application/octet-stream';}
function xmlSafe(x){return escaped(x);}

// ---------- On-site editor API ----------
class EditError extends Error { constructor(message, code = 400) { super(message); this.code = code; } }
const OPTIONAL_FIELDS = ['description', 'sourcesLabel', 'sourceNote'];
const cleanText = raw => raw.replace(/\r\n?/g, '\n').replace(/ /g, ' ').split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).join('\n').trim();
const oneLine = s => s.replace(/\s*\n\s*/g, ' ');
const required = (value, key) => { if (!value) throw new EditError(`Поле не может быть пустым: ${key}`); return oneLine(value); };

/** Applies {key: text} edits to a copy of the article. Empty block text removes the block; newlines in a paragraph split it. */
function applyArticleEdits(a, edits) {
  const next = structuredClone(a);
  const blockText = new Map();
  for (const [key, raw] of Object.entries(edits)) {
    if (typeof raw !== 'string' || raw.length > 50000) throw new EditError(`Некорректное значение: ${key}`);
    const value = cleanText(raw);
    const b = key.match(/^b\.(\d+)(?:\.(label|\d+|link\.(\d+)))?$/);
    const block = b && next.paragraphs[Number(b[1])];
    if (key === 'headline') next[next.headline !== undefined ? 'headline' : 'title'] = required(value, key);
    else if (key === 'deck') next[next.deck !== undefined ? 'deck' : 'summary'] = required(value, key);
    else if (key === 'title' || key === 'summary') next[key] = required(value, key);
    else if (key === 'rubric') { if (!rubricBySlug.has(value)) throw new EditError(`Нет такой рубрики: ${value}`); next.rubric = value; }
    else if (key === 'draft') { if (value === '1') next.draft = true; else if (value === '0') delete next.draft; else throw new EditError('draft: 0 или 1'); }
    else if (key === 'changeNote') { if (value) { next.updated = today(); next.changes = [...(next.changes || []), { date: next.updated, text: oneLine(value).slice(0, 500) }]; } }
    else if (key === 'tags') next.tags = [...new Set(value.split(',').map(t => oneLine(t).replace(/^#/, '').trim()).filter(Boolean))].slice(0, 8).map(t => t.slice(0, 40));
    else if (key === 'story') { if (value) next.story = oneLine(value).slice(0, 80); else delete next.story; }
    else if (OPTIONAL_FIELDS.includes(key)) { if (value) next[key] = oneLine(value); else delete next[key]; }
    else if (block && b[2] === undefined && typeof block.text === 'string') blockText.set(Number(b[1]), value);
    else if (block && b[2] === 'label' && (block.type === 'aside' || block.type === 'resource')) block.label = oneLine(value);
    else if (block && b[3] !== undefined && block.links?.[Number(b[3])]) block.links[Number(b[3])].label = required(value, key);
    else if (block && /^\d+$/.test(b[2] ?? '') && typeof block.items?.[Number(b[2])] === 'string') block.items[Number(b[2])] = oneLine(value);
    else if (/^s\.\d+$/.test(key) && next.sources[Number(key.slice(2))]) next.sources[Number(key.slice(2))].title = required(value, key);
    else throw new EditError(`Неизвестное поле: ${key}`);
  }
  next.paragraphs = next.paragraphs.flatMap((block, i) => {
    if (block.type === 'list') { block.items = block.items.filter(Boolean); return block.items.length ? [block] : []; }
    if (!blockText.has(i)) return [block];
    const text = blockText.get(i);
    if (!text) return block.type === 'resource' ? [block] : [];
    if (block.type !== 'p') return [{ ...block, text: oneLine(text) }];
    const parts = text.split(/\n+/);
    return parts.map((part, j) => j === parts.length - 1 ? { ...block, text: part } : { type: 'p', text: part });
  });
  if (!next.paragraphs.length) throw new EditError('В статье должен остаться хотя бы один абзац');
  return next;
}

function snapshot(name, data) {
  const dir = path.join(DATA_DIR, 'history');
  writeJson(path.join(dir, `${new Date().toISOString().replace(/[:.]/g, '-')}-${name}.json`), data);
  const files = readdirSync(dir).filter(f => f.endsWith('.json')).sort();
  for (const old of files.slice(0, Math.max(0, files.length - HISTORY_LIMIT))) unlinkSync(path.join(dir, old));
}

// Without ADMIN_PASSWORD the editor is open to anyone (author's choice, 23.10.2026); setting it turns the password back on.
function passwordOk(req) {
  if (!ADMIN_PASSWORD) return false;
  const given = Buffer.from(String(req.headers['x-admin-password'] || ''));
  const expected = Buffer.from(ADMIN_PASSWORD);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
function sameSiteAnalytics(req) {
  if (req.headers['sec-fetch-site'] === 'cross-site') return false;
  const origin = req.headers.origin;
  return !origin || origin === canonicalOrigin(req);
}
function excludedTraffic(req, body) {
  const h = req.headers;
  if (!h['user-agent'] || BOT_UA.test(h['user-agent']) || body?.editor === true ||
      h['x-editor'] === '1' || passwordOk(req) || /(?:^|;\s*)ll-editor=1(?:;|$)/.test(h.cookie || '') ||
      /prefetch|prerender/i.test([h.purpose,h['sec-purpose'],h['x-purpose']].join(' '))) return true;
  try { return new URL(h.referer).searchParams.has('edit'); } catch { return false; }
}
function refererPage(req) {
  try {
    const url=new URL(req.headers.referer);
    if(url.origin!==canonicalOrigin(req))return '';
    return url.pathname.replace(/\/$/,'') || '/';
  }catch{return '';}
}
function knownArticlePage(page,slug) {
  if (typeof page!=='string') return false;
  const match=articleRoute.exec(page);
  const article=match&&articleBySlug.get(match[2]);
  return article&&!article.draft&&(!slug||slug===match[2])&&hasLocale(article,match[1]||'ru');
}
function analyticsFacts(page,body) {
  return eventFacts(page,articleAttribution(body?.utm,body?.referrerHost));
}
function readBody(req, limit = 512 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new EditError('Слишком большой запрос', 413)); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch { reject(new EditError('Некорректный JSON')); } });
    req.on('error', reject);
  });
}
const sendJson = (res, code, data) => write(res, code, JSON.stringify(data), 'application/json; charset=utf-8', { 'Cache-Control': 'no-store' });

const articleFiles = a => a.paragraphs.filter(b => b.type === 'resource' && b.file).map(b => { const file = String(b.file).replace(/^\/files\//, ''); return { file, title: b.label || file, downloads: engagement.downloads(file) }; });
// Read-only, password-free editorial analytics. No drafts, identities, individual
// visitor data, private admin APIs or raw campaign tags are exposed.
function publicAnalyticsSnapshot() {
  const items = published().map(a => {
    const stats = engagement.stats(a.slug);
    const telegram = (stats.utm || []).filter(x => x.tag.startsWith('telegram')).reduce(
      (sum, x) => ({ views: sum.views + x.views, reads: sum.reads + x.reads }), { views:0, reads:0 });
    return {
      slug: a.slug, title:a.title, date:a.date,
      views:stats.views, reads:stats.reads, likes:stats.likes, comments:stats.comments,
      telegramViews:telegram.views, telegramReads:telegram.reads,
      downloads:articleFiles(a).reduce((total,x)=>total+x.downloads,0)
    };
  });
  const fields=['views','reads','likes','comments','telegramViews','telegramReads','downloads'];
  const totals=Object.fromEntries(fields.map(k=>[k,items.reduce((n,x)=>n+x[k],0)]));
  const groups={};
  for(const a of published()){
    const stat=engagement.stats(a.slug);let v=0,r=0;
    for(const row of stat.utm||[]){
      const source=tagSource(row.tag),g=groups[source]||={views:0,reads:0};g.views+=row.views||0;g.reads+=row.reads||0;v+=row.views||0;r+=row.reads||0;
    }
    const unknown=groups.unknown||={views:0,reads:0};unknown.views+=Math.max(0,stat.views-v);unknown.reads+=Math.max(0,stat.reads-r);
  }
  const sources=Object.entries(groups).map(([source,x])=>({source,...x})).sort((a,b)=>b.views-a.views);
  return {updatedAt:new Date().toISOString(),period:'all-time',totals,articles:items,sources,site:siteAnalytics.snapshot()};
}

function analyticsView(origin) {
  const stats=publicAnalyticsSnapshot(), total=stats.totals;
  const percent=(n,d)=>d?(100*n/d).toFixed(1).replace('.',',')+'%':'—';
  const value=(n)=>fmt(n||0);
  const rows=stats.articles.map(a=>`<tr>
    <th scope="row"><a href="/articles/${escaped(a.slug)}">${escaped(a.title)}</a></th>
    <td data-label="Просмотры">${value(a.views)}</td>
    <td data-label="Дочитывания">${value(a.reads)}</td>
    <td data-label="Доля">${percent(a.reads,a.views)}</td>
    <td data-label="Telegram">${value(a.telegramViews)}</td>
    <td data-label="Реакции">${value(a.likes)}</td>
    <td data-label="Комментарии">${value(a.comments)}</td>
    <td data-label="Скачивания">${value(a.downloads)}</td></tr>`).join('');
  const content=`<main class="container analytics-page">
    <div class="analytics-head"><div class="eyebrow"><span class="red-square"></span>LEIMAN LAB / LIVE STATISTICS</div>
      <h1>АНАЛИТИКА<span class="accent">.</span></h1>
      <p>Чтения и взаимодействия с материалами журнала. Данные из собственной системы Leiman Lab, обновляются при каждом открытии страницы.</p>
      <div class="analytics-actions"><a class="button button-line" href="/seo-radar">SEO RADAR ↗</a><a class="button button-line" href="/">← К ЖУРНАЛУ</a><a class="button button-primary" href="/analytics">ОБНОВИТЬ ↻</a></div>
    </div>
    <div class="analytics-kpis" aria-label="Суммарные показатели">
      <div><span>ПРОСМОТРЫ</span><strong>${value(total.views)}</strong></div>
      <div><span>ДОЧИТЫВАНИЯ</span><strong>${value(total.reads)}</strong></div>
      <div><span>УСЛОВНАЯ ДОЛЯ</span><strong>${percent(total.reads,total.views)}</strong></div>
      <div><span>ПОСЕЩЕНИЯ ПО UTM TELEGRAM</span><strong>${value(total.telegramViews)}</strong></div>
    </div>
    <section class="analytics-report"><div class="analytics-label"><h2>ИСТОЧНИКИ СТАТЕЙ</h2><span>UTM + наблюдаемый реферер для новых событий</span></div>
      <div class="analytics-table-wrap"><table><thead><tr><th>Источник</th><th>Просмотры</th><th>Дочитывания</th></tr></thead><tbody>${stats.sources.map(s=>`<tr><th>${escaped(s.source)}</th><td>${value(s.views)}</td><td>${value(s.reads)}</td></tr>`).join('')}</tbody></table></div>
      <p class="analytics-note">unknown — источник не определён. Исторические неразмеченные посещения нельзя восстановить. Реферер не равен доказанному переходу из конкретного поста.</p>
    </section>
    <section class="analytics-report"><div class="analytics-label"><h2>ВЕСЬ САЙТ · ДНЕВНАЯ ДИНАМИКА</h2><span>С начала нового учёта ${escaped(stats.site.startedAt.slice(0,10))} UTC</span></div>
      <p>Зарегистрированные посещения страниц: ${value(stats.site.views)}. Отдельный счётчик, не суммировать со старыми просмотрами статей.</p>
      <div class="analytics-table-wrap"><table><thead><tr><th>День UTC</th><th>Посещения</th></tr></thead><tbody>${stats.site.days.slice(-30).reverse().map(d=>`<tr><th>${escaped(d.date)}</th><td>${value(d.views)} <span aria-hidden="true" style="display:inline-block;height:8px;background:#8399b0;width:${Math.round(100*d.views/Math.max(1,...stats.site.days.map(x=>x.views)))}px"></span></td></tr>`).join('')}</tbody></table></div>
      <div class="analytics-table-wrap"><table><thead><tr><th>Источник</th><th>Посещения</th></tr></thead><tbody>${Object.entries(stats.site.sources).sort((a,b)=>b[1]-a[1]).map(([s,n])=>`<tr><th>${escaped(s)}</th><td>${value(n)}</td></tr>`).join('')}</tbody></table></div>
      <div class="analytics-table-wrap"><table><thead><tr><th>Страница</th><th>Посещения</th></tr></thead><tbody>${Object.entries(stats.site.pages).sort((a,b)=>b[1]-a[1]).slice(0,30).map(([p,n])=>`<tr><th><a href="${escaped(p)}">${escaped(p)}</a></th><td>${value(n)}</td></tr>`).join('')}</tbody></table></div>
      <p class="analytics-note">Приблизительно один визит на каноническую страницу с IP+UA за день UTC; дедупликация в памяти, перезапуск может дать повтор. Боты распознаются по UA. Редакторские проверки исключаются при активном редакторе. История до нового счётчика недоступна. Хранятся агрегаты, не сырые IP или URL рефереров.</p>
    </section>
    <section class="analytics-report"><div class="analytics-label"><h2>ПУБЛИКАЦИИ</h2><span>${stats.articles.length} МАТЕРИАЛОВ · ВСЁ ВРЕМЯ</span></div>
      <div class="analytics-table-wrap"><table><thead><tr><th>Статья</th><th>Просмотры</th><th>Дочитали</th><th>Доля</th><th>Telegram</th><th>♥</th><th>Комм.</th><th>Скачали</th></tr></thead><tbody>${rows}</tbody></table></div>
    </section>
    <p class="analytics-note"><b>Методология.</b> Просмотр считается не чаще раза на посетителя за сутки для каждой статьи, без распознанных ботов. «Дочитали» означает не менее 30 секунд видимого текста либо прокрутку примерно 75% текста, это не гарантированное полное прочтение. Telegram учитывается по явным UTM-меткам. История до установки счётчика, данные Google Search Console, главная страница и AI Index не входят в исторический счётчик статей; новый отдельный счётчик выше.</p>
    <p class="analytics-note">Только агрегированная статистика опубликованных статей. Эта страница доступна без пароля, но закрыта от индексации. Для поисковых показов, запросов и кликов: <a href="https://search.google.com/search-console/" rel="noopener noreferrer" target="_blank">Google Search Console ↗</a>.</p>
  </main>`;
  return page({content,title:'Аналитика публикаций — Leiman Lab',
    description:'Агрегированные просмотры, дочитывания и реакции читателей Leiman Lab.',
    canonical:origin+'/analytics',cover:origin+socialCover(published()[0]||articles[0]),
    noindex:true,extraStylesheet:'/assets/analytics.css',bodyData:' data-page="analytics"'});
}


async function adminApi(req, res, pathname) {
  if (!passwordOk(req)) { await new Promise(r => setTimeout(r, 800)); return sendJson(res, 401, { error: 'Неверный пароль' }); }
  if (pathname === '/api/admin/seo-radar/research' && req.method === 'GET') {
    const intelligence=buildIntelligence(readJson(INTELLIGENCE_FILE),seoInventory(),readJson(INSPECTION_FILE),seoAttribution());
    const campaigns=published().flatMap(a=>(engagement.stats(a.slug).utm||[]).map(r=>({slug:a.slug,tag:r.tag,views:r.views,reads:r.reads})));
    return sendJson(res,200,{...seoResearch.getWorkspace(intelligence,campaigns,readJson(SEARCH_HISTORY_FILE),engagement.conversions),technical:readJson(SEO_TECH_FILE),international:internationalSummary(readJson(INTERNATIONAL_FILE),intelligence.entries,engagement.conversions)});
  }
  if (pathname === '/api/admin/seo-radar/international' && req.method === 'GET') {
    const snapshot=readJson(INTERNATIONAL_FILE);
    return sendJson(res,snapshot?200:404,snapshot||{error:'International snapshot pending'});
  }
  if (pathname === '/api/admin/seo-radar/research' && req.method === 'POST') {
    if(!String(req.headers['content-type']||'').startsWith('application/json'))return sendJson(res,415,{error:'JSON required'});
    if(!sameSiteAnalytics(req))return sendJson(res,403,{error:'Cross-site write blocked'});
    const input=await readBody(req,12000);
    try{return sendJson(res,200,{record:seoResearch.add(input,seoInventory())})}catch(e){return sendJson(res,400,{error:e.message})}
  }
  if (pathname==='/api/admin/seo-radar/confirmation' && req.method==='POST'){
    if(!String(req.headers['content-type']||'').startsWith('application/json'))return sendJson(res,415,{error:'JSON required'});
    if(!sameSiteAnalytics(req))return sendJson(res,403,{error:'Cross-site write blocked'});
    const input=await readBody(req,4096);
    const reference=typeof input?.reference==='string'?input.reference.trim():'';
    const provider=typeof input?.provider==='string'?input.provider.trim():'';
    if(!confirmationKinds.includes(input?.event)||input?.verified!==true||!/^[a-zA-Z0-9_-]{1,48}$/.test(provider)||
      !/^[a-zA-Z0-9_-]{6,120}$/.test(reference)||(input.page&&!sitemapEntries().some(e=>e.path===input.page)))
      return sendJson(res,400,{error:'Verified provider reference and valid attribution required'});
    const created=engagement.conversions.confirm(input.event,provider.toLowerCase(),reference,analyticsFacts(input.page||'',input));
    return sendJson(res,created?201:200,{ok:true,created});
  }
  const growthMatch=pathname.match(/^\/api\/admin\/seo-radar\/growth\/(\d{4}-\d{2}-\d{2})$/);
  if(growthMatch&&req.method==='GET'){
    const result=seoResearch.loadGrowth(growthMatch[1]);
    return sendJson(res,result?200:404,result||{error:'Report not found'});
  }
  const archiveMatch=pathname.match(/^\/api\/admin\/seo-radar\/archive\/(\d{4}-\d{2}-\d{2})$/);
  if(archiveMatch&&req.method==='GET'){
    const data=seoResearch.loadDay(archiveMatch[1]);
    return sendJson(res,data?200:404,data||{error:'Archive not found'});
  }
  if (pathname === '/api/admin/seo-radar/intelligence' && req.method === 'GET') {
    return sendJson(res,200,{...buildIntelligence(readJson(INTELLIGENCE_FILE), seoInventory(),readJson(INSPECTION_FILE),seoAttribution()),activity:seoActivity()});
  }
  if (pathname === '/api/admin/seo-radar/performance' && req.method === 'GET') {
    return sendJson(res, 200, await searchConsole.performance());
  }
  if (pathname === '/api/admin/seo-radar/history' && req.method === 'GET') {
    const history=readJson(SEARCH_HISTORY_FILE) ?? { collectedAt: null, rows: [] };
    return sendJson(res,200,{...history,windows:searchComparisons(history)});
  }
  if (pathname === '/api/admin/seo-radar/inspection' && req.method === 'POST') {
    const input = await readBody(req, 4096);
    const result=await searchConsole.inspect(input?.url,input?.language);
    if(seoInventory().some(x=>x.url===result.url)){
      const at=new Date().toISOString();
      writeJson(path.join(DATA_DIR,'seo-research','inspections',at.replace(/[:.]/g,'-')+'.json'),{at,...result});
      recordSeoActivity('inspection','Manual URL inspection: '+result.url);
    }
    return sendJson(res,200,result);
  }
  if (pathname === '/api/admin/login' && req.method === 'POST') return sendJson(res, 200, { ok: true });
  if (pathname === '/api/admin/opportunities/submissions' && req.method === 'GET') return sendJson(res, 200, { retentionDays: 30, submissions: intake.list() });
  if (pathname === '/api/admin/income/briefs' && req.method === 'GET') return sendJson(res, 200, { retentionDays: 30, briefs: briefs.list() });
  if(pathname==='/api/admin/income/memory' && req.method==='GET')
    return sendJson(res,200,{observations:economicMemory.list(),summary:economicMemory.summary()});
  if(pathname==='/api/admin/income/memory' && req.method==='POST'){
    if(!String(req.headers['content-type']||'').startsWith('application/json'))return sendJson(res,415,{error:'JSON required'});
    const incomingOrigin=req.headers.origin;
    if(req.headers['sec-fetch-site']==='cross-site'||(incomingOrigin&&new URL(incomingOrigin).host!==requestHost(req)))
      return sendJson(res,403,{error:'Cross-site write blocked'});
    const result=economicMemory.create(await readBody(req,5500));
    return sendJson(res,result.status,result.body);
  }
  const memoryDelete=pathname.match(/^\/api\/admin\/income\/memory\/([0-9a-f-]{36})$/);
  if(memoryDelete&&req.method==='DELETE')
    return sendJson(res,economicMemory.remove(memoryDelete[1])?200:404,{ok:true});
  const briefUpdate = pathname.match(/^\/api\/admin\/income\/briefs\/([a-f0-9]{32})$/);
  if(briefUpdate && req.method==='POST'){
    if(!String(req.headers['content-type']||'').startsWith('application/json'))return sendJson(res,415,{error:'JSON required'});
    if(req.headers['sec-fetch-site']==='cross-site')return sendJson(res,403,{error:'Cross-site request blocked'});
    if(req.headers.origin){
      let host;try{host=new URL(req.headers.origin).host}catch{return sendJson(res,403,{error:'Invalid origin'})}
      if(host!==requestHost(req))return sendJson(res,403,{error:'Origin mismatch'});
    }
    const changes=await readBody(req,6000);
    const result=briefs.update(briefUpdate[1],changes);
    if(result.status===200 && result.body.status==='paid' && Number(changes.amountReceived)>0){
      engagement.conversions.confirm('purchase_confirmed','brief',briefUpdate[1]);
    }
    return sendJson(res,result.status,result.body);
  }

  if (pathname === '/api/admin/site') {
    if (req.method === 'POST') {
      const { edits } = await readBody(req);
      if (!edits || typeof edits !== 'object') throw new EditError('Нет правок');
      const next = { ...siteTexts };
      for (const [key, raw] of Object.entries(edits)) {
        if (!(key in SITE_DEFAULTS) || typeof raw !== 'string') throw new EditError(`Неизвестное поле: ${key}`);
        const value = oneLine(cleanText(raw));
        if (!value || value === SITE_DEFAULTS[key]) delete next[key]; else next[key] = value;
      }
      snapshot('site', siteTexts); writeJson(SITE_FILE, next); siteTexts = next;
      console.log(`editor: saved site texts (${Object.keys(edits).join(', ')})`);
      return sendJson(res, 200, { ok: true });
    }
    if (req.method === 'DELETE') {
      if (existsSync(SITE_FILE)) { snapshot('site', siteTexts); unlinkSync(SITE_FILE); }
      siteTexts = {}; return sendJson(res, 200, { ok: true });
    }
  }

  if (pathname === '/api/admin/stats' && req.method === 'GET') return sendJson(res, 200, { articles: articles.map(a => {
    const s = engagement.stats(a.slug);
    const telegram = s.utm.filter(r => r.tag.startsWith('telegram')).reduce((sum, r) => ({ views: sum.views + r.views, reads: sum.reads + r.reads }), { views: 0, reads: 0 });
    return { slug: a.slug, title: a.title, date: a.date, draft: !!a.draft, views: s.views, reads: s.reads, likes: s.likes, comments: s.comments, telegramViews: telegram.views, telegramReads: telegram.reads, downloads: articleFiles(a).reduce((t, f) => t + f.downloads, 0) };
  }) });
  const stats = pathname.match(/^\/api\/admin\/stats\/([a-z0-9-]+)$/);
  if (stats && req.method === 'GET' && articleBySlug.has(stats[1])) return sendJson(res, 200, { ...engagement.stats(stats[1]), files: articleFiles(articleBySlug.get(stats[1])) });

  const m = pathname.match(/^\/api\/admin\/article\/([a-z0-9-]+)$/);
  if (m && articleBySlug.has(m[1])) {
    const slug = m[1], current = articleBySlug.get(slug);
    if (req.method === 'GET') return sendJson(res, 200, { article: current, version: versionOf(current), edited: existsSync(overrideFile(slug)), rubrics });
    if (req.method === 'POST') {
      const { edits, version } = await readBody(req);
      if (version !== versionOf(current)) throw new EditError('Статья уже изменилась. Перезагрузите страницу и повторите правку.', 409);
      if (!edits || typeof edits !== 'object' || !Object.keys(edits).length) throw new EditError('Нет правок');
      const next = applyArticleEdits(current, edits);
      snapshot(slug, current); writeJson(overrideFile(slug), next); loadArticles();
      console.log(`editor: saved ${slug} (${Object.keys(edits).length} fields)`);
      return sendJson(res, 200, { ok: true, version: versionOf(articleBySlug.get(slug)) });
    }
    if (req.method === 'DELETE') {
      if (existsSync(overrideFile(slug))) { snapshot(slug, current); unlinkSync(overrideFile(slug)); }
      loadArticles(); console.log(`editor: reset ${slug} to Git`);
      return sendJson(res, 200, { ok: true });
    }
  }
  return sendJson(res, 404, { error: 'Not found' });
}

// ---------- Views, likes, comments (public API) ----------
async function publicApi(req, res, pathname) {
  const [, kind, slug, id] = pathname.split('/').slice(1);
  if (!articleBySlug.has(slug)) return sendJson(res, 404, { error: 'Нет такой статьи' });
  const client = clientKey(req), ua = req.headers['user-agent'] || '';
  const visitor = String(new URL(req.url, 'http://x').searchParams.get('visitor') || '').slice(0, 64);
  if (req.method === 'GET' && kind === 'engagement') return sendJson(res, 200, engagement.read(slug, visitor, client));
  // JSON-only writes: a cross-site form cannot send application/json without a CORS preflight, which this server never allows.
  if (req.method !== 'GET' && !String(req.headers['content-type'] || '').startsWith('application/json')) return sendJson(res, 415, { error: 'Нужен JSON' });
  const body = req.method === 'GET' ? {} : await readBody(req, 16 * 1024);
  if (!body) return sendJson(res, 400, { error: 'Invalid request' });
  const who = String(body.visitor || visitor || '').slice(0, 64);
  if (req.method === 'POST' && ['views','reads'].includes(kind)) {
    if (!sameSiteAnalytics(req)) return sendJson(res,403,{error:'Cross-site event blocked'});
    const page=body.page||refererPage(req)||'/articles/'+slug;
    if (!knownArticlePage(page,slug) || excludedTraffic(req,body)) {
      return sendJson(res,200,kind==='views'?engagement.counts(slug):{reads:engagement.stats(slug).reads});
    }
    const utm=articleAttribution(body.utm,body.referrerHost);
    return sendJson(res,200,kind==='views'?engagement.view(slug,client,ua,utm,page):engagement.markRead(slug,client,ua,utm,page));
  }
  if (req.method === 'POST' && kind === 'likes') return sendJson(res, 200, engagement.toggleLike(slug, who, client));
  if (req.method === 'POST' && kind === 'comments' && !id) {
    const comment = engagement.addComment(slug, body, client, articleBySlug.get(slug).paragraphs.length);
    console.log(`comments: new on ${slug}${comment.anchor ? ' (fragment)' : ''}`);
    return sendJson(res, 201, { comment, ...engagement.counts(slug) });
  }
  if (req.method === 'DELETE' && kind === 'comments' && id) {
    const isEditor = req.headers['x-editor'] === '1' && passwordOk(req);
    return sendJson(res, 200, engagement.deleteComment(slug, id, who, client, isEditor));
  }
  return sendJson(res, 405, { error: 'Method Not Allowed' });
}

function sitemapEntries() {
  const pub=published();
  const lastArticleDate=pub.map(a=>a.updated||a.date).sort().at(-1)||'2026-10-01';
  return [
    {path:'/',lastmod:lastArticleDate,alts:[{lang:'ru',path:'/'},{lang:'en',path:'/en/'}]},
    ...aboutAlternates.map(({path})=>({path,alts:aboutAlternates})),
    ...(fundPlanApproved?supportAlternates.map(({path})=>({path,alts:supportAlternates})):[]),
    ...['/seo-radar','/en/seo-radar'].map(p=>({path:p,lastmod:'2026-12-01',alts:[{lang:'ru',path:'/seo-radar'},{lang:'en',path:'/en/seo-radar'}]})),
    {path:'/ai-index',lastmod:articleBySlug.get('ai-index-december-2026')?.updated||articleBySlug.get('ai-index-december-2026')?.date||articleBySlug.get('ai-index-2026')?.updated||'2026-11-04'},
    {path:'/ai-film-awards',lastmod:'2026-11-10'},
    ...['/human-atlas','/en/human-atlas'].map(p=>({path:p,lastmod:'2026-12-29',alts:[{lang:'ru',path:'/human-atlas'},{lang:'en',path:'/en/human-atlas'}]})),
    {path:'/predictions',lastmod:'2026-11-25'},
    {path:'/income-desk',lastmod:'2026-12-14',alts:[{lang:'ru',path:'/income-desk'},{lang:'en',path:'/en/income-desk'}]},
    {path:'/en/income-desk',lastmod:'2026-12-14',alts:[{lang:'ru',path:'/income-desk'},{lang:'en',path:'/en/income-desk'}]},
    {path:'/organism',lastmod:'2026-11-18',alts:[{lang:'ru',path:'/organism'},{lang:'en',path:'/en/organism'}]},
    {path:'/en/organism',lastmod:'2026-11-18',alts:[{lang:'ru',path:'/organism'},{lang:'en',path:'/en/organism'}]},
    {path:'/opportunities',lastmod:'2026-11-18',alts:[{lang:'ru',path:'/opportunities'},{lang:'en',path:'/en/opportunities'}]},
    {path:'/en/opportunities',lastmod:'2026-11-18',alts:[{lang:'ru',path:'/opportunities'},{lang:'en',path:'/en/opportunities'}]},
    {path:'/privacy',lastmod:'2026-11-18',alts:[{lang:'ru',path:'/privacy'},{lang:'en',path:'/en/privacy'}]},
    {path:'/en/privacy',lastmod:'2026-11-18',alts:[{lang:'ru',path:'/privacy'},{lang:'en',path:'/en/privacy'}]},
    {path:'/commons',lastmod:'2026-11-18'},
    ...['mao','future','generative-audio','regulation'].flatMap(slug=>{const items=pub.filter(a=>a.rubric===slug&&hasEnglish(a));return items.length?[{path:'/en/rubrics/'+slug,lastmod:items.map(a=>a.updated||a.date).sort().at(-1),alts:[{lang:'ru',path:'/rubrics/'+slug},{lang:'en',path:'/en/rubrics/'+slug}]}]:[];}),
    ...rubrics.map(r=>({path:'/rubrics/'+r.slug,items:pub.filter(a=>a.rubric===r.slug)}))
      .filter(r=>r.items.length).map(r=>({path:r.path,lastmod:r.items.map(a=>a.updated||a.date).sort().at(-1),...(['/rubrics/mao','/rubrics/future','/rubrics/generative-audio','/rubrics/regulation'].includes(r.path)&&r.items.some(hasEnglish)?{alts:[{lang:'ru',path:r.path},{lang:'en',path:'/en'+r.path}]}:{})})),
    ...sonics.map(({path})=>({path,lastmod:'2026-12-08',alts:sonics})),
    ...pub.map(a=>({path:'/articles/'+a.slug,lastmod:a.updated||a.date,alts:hasEnglish(a)?articleAlternates(a):[]})),
    {path:'/en/',lastmod:lastArticleDate,alts:[{lang:'ru',path:'/'},{lang:'en',path:'/en/'}]},
    ...pub.filter(hasEnglish).map(a=>({path:'/en/articles/'+a.slug,lastmod:a.translations.en.updated||a.translations.en.translationPublished||a.updated||a.date,alts:articleAlternates(a)})),
    ...pub.flatMap(a=>localeKeys.filter(k=>!['ru','en'].includes(k)&&hasLocale(a,k)).map(k=>({path:articlePath(a.slug,k),lastmod:a.translations[k].updated||a.translations[k].translationPublished||a.date,alts:articleAlternates(a)})))
  ];
}

function seoInventory() {
  const clusters = {'mao':'MAO','ai-index-2026':'AI Index','ai-index-december-2026':'AI Index','ai-film-competitions-2026':'AI Film Awards','ai-income-opportunities':'Income Intelligence','security-gap-ai-2026':'Cybersecurity','after-black-october':'Cybersecurity','black-october':'Cybersecurity','seo-distribution-system':'SEO & Distribution','seo-indexation-baseline':'SEO & Distribution','attention-economy-ai-2026':'Attention Economy'};
  return [...new Set(sitemapEntries().map(e=>e.path))].map(p=>{
    const match=p.match(/^\/(?:(en|es|pt-br|ja|hi|id)\/)?articles\/([^/]+)$/),a=match&&articleBySlug.get(match[2]);
    const slug=a?.slug||'',cluster=slug==='mao-muscular-architecture'?'MAO':clusters[slug]||(a?.rubric==='mao'?'MAO':a?.rubric|| (p.includes('seo-radar')?'SEO & Distribution':p.includes('predictions')?'Prediction OS':p.includes('income-desk')||p.includes('opportunities')?'Income Intelligence':p.includes('ai-index')?'AI Index':p.includes('ai-film-awards')?'AI Film Awards':p.includes('/rubrics/mao')?'MAO':'Site'));
    return {url:PUBLIC_ORIGIN+p,lang:match?.[1]||(p.startsWith('/en/')||p==='/research/sonic-ritual?lang=en'?'en':'ru'),cluster,title:a?(match?.[1]?a.translations?.[match[1]]?.title||a.title:a.title):p};
  });
}
function seoAttribution() {
  const groups=new Map();
  for(const a of published())for(const row of engagement.stats(a.slug).utm||[]){
    const source=tagSource(row.tag);
    const k=a.slug+'|'+source,prev=groups.get(k)||{slug:a.slug,source,views:0,reads:0};
    prev.views+=row.views||0;prev.reads+=row.reads||0;groups.set(k,prev);
  }
  return [...groups.values()].sort((a,b)=>b.views-a.views);
}
async function collectInternational(){
  const day=new Date(Date.now()-3600000).toISOString().slice(0,10);
  if(readJson(INTERNATIONAL_FILE)?.collectionDay===day)return;
  const data=await searchConsole.international();
  const snapshot={...data,collectionDay:day};
  const dir=path.join(DATA_DIR,'seo-international');
  mkdirSync(dir,{recursive:true});
  writeJson(path.join(dir,day+'.json'),snapshot);
  writeJson(INTERNATIONAL_FILE,snapshot);
  const files=readdirSync(dir).filter(n=>/^\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
  for(const name of files.slice(0,Math.max(0,files.length-400)))unlinkSync(path.join(dir,name));
  console.log('[SEO Radar] International snapshot saved ('+data.dailyPageCountry.rows.length+' date/page/country rows, '+(data.countryQuery?.rows.length??'unavailable')+' country/query rows)');
}
async function collectIntelligence() {
  const day=new Date(Date.now()-3600000).toISOString().slice(0,10);
  const prev=readJson(INTELLIGENCE_FILE);
  if(prev?.collectionDay===day)return;
  const data=await searchConsole.intelligence();
  writeJson(INTELLIGENCE_FILE,{...data,collectionDay:day});
  recordSeoActivity('intelligence',data.pages.rows.length+' page rows; '+data.queries.rows.length+' queries; '+data.pairs.rows.length+' page-query rows');
  console.log('[SEO Radar] Intelligence saved ('+data.pages.rows.length+' pages, '+data.queries.rows.length+' queries, '+data.pairs.rows.length+' page-query rows)');
}
async function collectInspectionMap() {
  const day=new Date(Date.now()-3600000).toISOString().slice(0,10);
  const prev=readJson(INSPECTION_FILE)||{}, inventory=seoInventory();
  const policy=2;
  const urls=Object.fromEntries(inventory.filter(x=>prev.urls?.[x.url]).map(x=>[x.url,prev.urls[x.url]]));
  // Bound automated inspection work below the documented property quota. Errors
  // are explicit and retried on the next collection day, not in a tight loop.
  const pending=inventory.filter(x=>urls[x.url]?.attemptDay!==day||urls[x.url]?.policy!==policy).slice(0,100);
  if(!pending.length)return;
  for(let i=0;i<pending.length;i+=4){
    await Promise.all(pending.slice(i,i+4).map(async x=>{
      const checkedAt=new Date().toISOString();
      try{
        const result=await searchConsole.inspect(x.url,'en');
        const d=result.status;
        urls[x.url]={checkedAt,attemptDay:day,policy,status:d?{verdict:d.verdict,coverageState:d.coverageState,lastCrawlTime:d.lastCrawlTime,googleCanonical:d.googleCanonical,userCanonical:d.userCanonical,robotsTxtState:d.robotsTxtState,indexingState:d.indexingState,pageFetchState:d.pageFetchState}:null};
      }catch(error){urls[x.url]={checkedAt,attemptDay:day,policy,error:error.code||'inspection_failed',previous:urls[x.url]?.status?{checkedAt:urls[x.url].checkedAt,status:urls[x.url].status}:urls[x.url]?.previous??null}}
    }));
    writeJson(INSPECTION_FILE,{updatedAt:new Date().toISOString(),urls});
  }
  const inspected=Object.values(urls).filter(x=>x.attemptDay===day);
  recordSeoActivity('inspection',inspected.length+'/'+inventory.length+' checked; '+inspected.filter(x=>x.status?.verdict==='PASS').length+' PASS; '+inspected.filter(x=>x.error).length+' API errors');
  const countsByLanguage={};
  for(const item of inventory){
    const checked=urls[item.url];
    const bucket=countsByLanguage[item.lang]||={total:0,checked:0,pass:0};
    bucket.total++;
    if(checked?.status?.verdict)bucket.checked++;
    if(checked?.status?.verdict==='PASS')bucket.pass++;
  }
  console.log('[SEO Radar] Index languages '+JSON.stringify(countsByLanguage));
  console.log('[SEO Radar] Index map saved ('+inspected.length+'/'+inventory.length+' checked, '+inspected.filter(x=>x.status?.verdict==='PASS').length+' PASS, '+inspected.filter(x=>x.error).length+' errors)');
}
async function collectSearchHistory() {
  const previous = readJson(SEARCH_HISTORY_FILE);
  // The collection day turns over at 01:00 UTC (09:00 in Makassar).
  const collectionDay = new Date(Date.now() - 3_600_000).toISOString().slice(0, 10);
  if (previous?.collectionDay === collectionDay && previous.coverage) return;
  const recent = await searchConsole.dailyTotals(180);
  const byDate = new Map((previous?.rows ?? []).map(row => [row.date, row]));
  for (const date of byDate.keys()) if(date>=recent.coverage.startDate&&date<=recent.coverage.endDate)byDate.delete(date);
  for (const row of recent.rows) byDate.set(row.date, row);
  const rows = [...byDate.values()].sort((a,b)=>a.date.localeCompare(b.date));
  writeJson(SEARCH_HISTORY_FILE, { collectionDay, collectedAt: new Date().toISOString(), coverage:recent.coverage, rows });
  recordSeoActivity('history',rows.length+' stored dates; '+recent.rows.length+' returned by Google');
  console.log(`[SEO Radar] Search history saved (${rows.length} dates, ${recent.rows.length} returned by Google)`);
}

async function notifyIndexNow() {
  const saved = readJson(INDEXNOW_FILE);
  const pub = published();
  const articlesByPath = new Map(pub.flatMap(article => {
    return localeKeys.filter(lang=>hasLocale(article,lang))
      .map(lang=>[articlePath(article.slug,lang),versionOf(article)]);
  }));
  for(const {path:route,lang} of sonics){
    const name=lang==='en'?'sonic-ritual-constructor-en.html':'sonic-ritual-constructor.html';
    articlesByPath.set(route,createHash('sha256').update(readFileSync(path.join(FILES,name))).digest('hex').slice(0,12));
  }
  const current = Object.fromEntries(sitemapEntries().map(entry => [entry.path, articlesByPath.get(entry.path) ?? entry.lastmod ?? 'listed']));
  const restoredTags = ['Agentic AI', 'AI creativity'];
  const initialChanges = new Set(['/seo-radar', '/en/seo-radar']);
  for (const article of pub.filter(hasEnglish)) {
    const english = localiseArticle(article, 'en');
    if (english.tags?.length) initialChanges.add(`/en/articles/${article.slug}`);
    for (const tag of restoredTags) {
      if (!english.tags?.includes(tag)) continue;
      const canonical = tagUrl(tag, 'en');
      current[canonical] = [current[canonical], versionOf(article)].filter(Boolean).join(':');
      initialChanges.add(canonical);
    }
  }
  // On installation send pages changed by this release and baseline other existing URLs.
  const previous = saved ?? Object.fromEntries(Object.entries(current).filter(([url]) => !initialChanges.has(url)));
  const result = await submitIndexNow(PUBLIC_ORIGIN, previous, current);
  if (!result.count) return;
  writeJson(INDEXNOW_FILE, current);
  recordSeoActivity('indexnow',result.count+' URLs accepted; HTTP '+result.status);
  console.log(`[SEO Radar] IndexNow accepted ${result.count} URLs (HTTP ${result.status})`);
}

let lastDoctorStamp='';
function logIndexDoctor(){
  const inspection=readJson(INSPECTION_FILE);
  if(!inspection?.updatedAt||inspection.updatedAt===lastDoctorStamp)return;
  const pending=seoInventory().map(x=>({...x,index:inspection.urls?.[x.url]})).filter(x=>x.index?.status?.verdict&&x.index.status.verdict!=='PASS');
  // Owner-only Railway runtime diagnostics; only sitemap paths and Google index status.
  console.log('[SEO Radar] Index Doctor: '+pending.length+' non-PASS inspected URLs');
  for(const x of pending){
    const address=new URL(x.url);
    console.log('[SEO Radar] Index Doctor '+JSON.stringify({path:address.pathname+address.search,verdict:x.index.status.verdict,
      coverage:x.index.status.coverageState,lastCrawl:x.index.status.lastCrawlTime||null,diagnosis:diagnose(x).code,
      canonicalMatches:x.index.status.googleCanonical?x.index.status.googleCanonical===x.url:null}));
  }
  lastDoctorStamp=inspection.updatedAt;
}
async function collectTechnicalAudit(){
  const day=new Date(Date.now()-3600000).toISOString().slice(0,10), inventory=seoInventory();
  const fingerprint=createHash('sha256').update(JSON.stringify(inventory.map(x=>x.url))).digest('hex');
  const prior=readJson(SEO_TECH_FILE);
  if(prior?.day===day&&prior.fingerprint===fingerprint)return;
  const result=await runTechnicalAudit(inventory,{origin:PUBLIC_ORIGIN});
  writeJson(path.join(DATA_DIR,'seo-research','technical',result.checkedAt.replace(/[:.]/g,'-')+'.json'),result);
  writeJson(SEO_TECH_FILE,{...result,day,fingerprint});
  recordSeoActivity('technical',result.counts.ok+'/'+result.counts.total+' HTTP 200; '+result.counts.flagged+' flagged');
  console.log('[SEO Radar] Technical audit saved ('+result.counts.ok+'/'+result.counts.total+' HTTP 200; '+result.counts.flagged+' flagged)');
  for(const x of result.results.filter(x=>x.issues.length))console.log('[SEO Radar] Technical issue '+JSON.stringify({path:new URL(x.url).pathname,http:x.http,issues:x.issues,inlinks:x.inlinks}));
}
function archiveSeoResearch(){
  const raw=readJson(INTELLIGENCE_FILE),inspection=readJson(INSPECTION_FILE),inventory=seoInventory(),attribution=seoAttribution();
  const versions=published().flatMap(a=>localeKeys.filter(lang=>hasLocale(a,lang)).map(lang=>{
    const edition=lang==='ru'?a:{...a,...a.translations[lang]};
    return {url:PUBLIC_ORIGIN+articlePath(a.slug,lang),version:versionOf(edition),title:edition.seoTitle||edition.title};
  }));
  const saved=seoResearch.capture({raw,inspection,intelligence:buildIntelligence(raw,inventory,inspection,attribution),audience:publicAnalyticsSnapshot(),inventory,versions,activity:seoActivity()});
  if(saved){recordSeoActivity('archive','Daily research snapshot '+saved.day+'; '+saved.checked+'/'+saved.urls+' inspected; '+saved.queries+' queries');console.log('[SEO Radar] Research archive saved ('+saved.day+', '+saved.urls+' URLs)')}
}
function startSeoMaintenance() {
  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try {
      const tasks = [['IndexNow', notifyIndexNow()],['Technical audit',collectTechnicalAudit()]];
      if (SEARCH_CONSOLE_CREDENTIALS) tasks.push(['Search history', collectSearchHistory()],['Search intelligence', collectIntelligence()],['International intelligence',collectInternational()],['Index map',collectInspectionMap()]);
      await Promise.all(tasks.map(([name, task]) => task.catch(error => {
        const reason = error.code || (name === 'IndexNow' && /^IndexNow HTTP \d+$/.test(error.message) ? error.message : 'request failed');
        console.warn(`[SEO Radar] ${name}: ${reason}`);
        recordSeoActivity('failure',name+': '+reason,'error');
      })));
      try{
        const intel=buildIntelligence(readJson(INTELLIGENCE_FILE),seoInventory(),readJson(INSPECTION_FILE),[]);
        const week=seoResearch.persistGrowth(readJson(SEARCH_HISTORY_FILE),intel,engagement.conversions);
        if(week)recordSeoActivity('report','Growth report for week ending '+week);
      }catch{recordSeoActivity('failure','Growth report write failed','error');}
      if(SEARCH_CONSOLE_CREDENTIALS){try{archiveSeoResearch();logIndexDoctor();const reports=seoResearch.persistReports();if(reports.length){recordSeoActivity('report','Saved '+reports.join(', '));console.log('[SEO Radar] Research reports saved ('+reports.join(', ')+')')}}catch{recordSeoActivity('failure','Research archive or diagnostic write failed','error')}}
    } finally {
      running = false;
    }
  }
  // Give the new release time to serve the key on the public domain.
  setTimeout(tick, 45_000).unref();
  setInterval(tick, 15 * 60_000).unref();
}

const server = http.createServer((req,res)=>{
  const apiPath = (req.url || '').split('?')[0];
  // Author-supplied originals; split assets are concatenated without transcoding.
  if(apiPath==='/audio/sonic-ritual/absence-in-the-void.mp3'||apiPath==='/audio/sonic-ritual/badman-what-will-you-become.mp3'){
    if(req.method!=='GET'&&req.method!=='HEAD')return write(res,405,'Method not allowed','text/plain',{'Allow':'GET, HEAD'});
    try{
      const names=apiPath.endsWith('/absence-in-the-void.mp3')?['absence-part-0.bin','absence-part-1.bin','absence-part-2.bin']:['badman-what-will-you-become.mp3'];
      const audio=Buffer.concat(names.map(n=>readFileSync(path.join(ROOT,'media','sonic-ritual',n))));
      const size=audio.length;
      const headers={'Content-Type':'audio/mpeg','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','Cache-Control':'public,max-age=86400'};
      let start=0,end=size-1,status=200;
      if(req.headers.range){
        const m=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        if(!m||(!m[1]&&!m[2])){res.writeHead(416,{...headers,'Content-Range':'bytes */'+size,'Content-Length':0});return res.end();}
        if(m[1]){start=Number(m[1]);if(m[2])end=Math.min(Number(m[2]),end);}
        else{const suffix=Number(m[2]);start=Math.max(0,size-suffix);}
        if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start){res.writeHead(416,{...headers,'Content-Range':'bytes */'+size,'Content-Length':0});return res.end();}
        status=206;headers['Content-Range']='bytes '+start+'-'+end+'/'+size;
      }
      res.writeHead(status,{...headers,'Content-Length':end-start+1});
      return res.end(req.method==='HEAD'?undefined:audio.subarray(start,end+1));
    }catch{return write(res,404,'Audio unavailable','text/plain');}
  }
  if(apiPath==='/api/income/documentary' && req.method==='GET'){
    const query=new URL(req.url,'http://localhost');
    return sendJson(res,200,documentarySnapshot(documentaryRegistry,Object.fromEntries(query.searchParams)));
  }
  if(apiPath==='/api/income/index' && req.method==='GET'){
    const query=new URL(req.url,'http://localhost');
    const input=Object.fromEntries(query.searchParams);
    // Public index never accepts or persists applicant profile data.
    delete input.skills;delete input.applicantType;delete input.residenceCountry;delete input.registrationCountry;
    return sendJson(res,200,{...opportunityIndex.search(input),stats:opportunityIndex.stats()});
  }
  if(apiPath==='/api/income/assess' && req.method==='POST'){
    return (async()=>{
      if(!String(req.headers['content-type']||'').startsWith('application/json'))return sendJson(res,415,{error:'JSON required'});
      if(req.headers['sec-fetch-site']==='cross-site')return sendJson(res,403,{error:'Cross-site request blocked'});
      if(req.headers.origin&&new URL(req.headers.origin).host!==requestHost(req))return sendJson(res,403,{error:'Origin mismatch'});
      const input=await readBody(req,3000),id=String(input.id||''),profile=input.profile||{};
      if(!profile||typeof profile!=='object'||Array.isArray(profile))return sendJson(res,400,{error:'Invalid profile'});
      const out=opportunityIndex.assess(id,profile);
      return sendJson(res,out?200:404,out||{error:'Opportunity not indexed'});
    })().catch(()=>sendJson(res,400,{error:'Invalid assessment request'}));
  }
  if(apiPath==='/api/income/prizes/top' && req.method==='GET'){
    const results=loadCashAwards(DIR);
    return sendJson(res,200,{provider:'Organiser-owned official competition pages',results,
      total:results.length,verification:'organiser_published_monetary_award',
      disclaimer:'Only cash amounts explicitly published by the organiser are displayed. Prize competition awards are conditional on selection and eligibility; payout is not guaranteed. No crypto, credit-only or unpriced listings.'});
  }
  if(apiPath==='/api/income/prizes/funded-grants' && req.method==='GET'){
    const url=new URL(req.url,'http://localhost');
    return fundedGrantRadar.search(Object.fromEntries(url.searchParams),clientKey(req))
      .then(result=>{retainSourceResponse(result,'Grants.gov');return sendJson(res,result.status,result.body)})
      .catch(()=>sendJson(res,503,{provider:'Grants.gov',results:[],error:'Official funding amount search unavailable'}));
  }
  if(['/api/income/bounties','/api/income/bounties/top'].includes(apiPath) && req.method==='GET'){
    return sendJson(res,410,{results:[],error:'Unverified GitHub issue bounties have been retired. Use /api/income/prizes/top or /api/income/prizes/funded-grants for published cash amounts.'});
  }
  if (apiPath === '/api/income/sources' && req.method === 'GET') {
    return sendJson(res,200,{...incomeSources,sourceStatus:'editorial_directory',
      warning:'An official source is not proof that a specific opportunity is open or that a foreign applicant qualifies.'});
  }
  if (apiPath === '/api/income/uk-tenders' && req.method === 'GET') {
    const url=new URL(req.url,'http://localhost');
    return ukTenders.search(Object.fromEntries(url.searchParams),clientKey(req))
      .then(out=>{retainSourceResponse(out,'UK Find a Tender');return sendJson(res,out.status,out.body)})
      .catch(()=>sendJson(res,503,{provider:'UK Find a Tender',results:[],error:'UK tender provider unavailable'}));
  }
  if(apiPath==='/api/income/grants' && req.method==='GET'){
    return sendJson(res,410,{provider:'Grants.gov',results:[],
      error:'Unpriced grants are no longer published. Use /api/income/prizes/funded-grants for official monetary awards.'});
  }
  if (apiPath === '/api/income/jobs' && req.method === 'GET') {
    const url=new URL(req.url,'http://localhost');
    return incomeEngine.findJobs(Object.fromEntries(url.searchParams),clientKey(req))
       .then(out=>{retainSourceResponse(out,'Himalayas');return sendJson(res,out.status,out.body)})
      .catch(()=>sendJson(res,503,{error:'Opportunity provider unavailable',results:[]}));
  }
  if (apiPath === '/api/income/plan' || apiPath === '/api/income/briefs' || /^\/api\/income\/briefs\/[a-f0-9]{32}$/.test(apiPath)) {
    return (async()=>{
      if(!['POST','DELETE'].includes(req.method))return sendJson(res,405,{error:'Method not allowed'});
      if(!String(req.headers['content-type']||'').startsWith('application/json'))return sendJson(res,415,{error:'JSON required'});
      if(req.headers['sec-fetch-site']==='cross-site')return sendJson(res,403,{error:'Cross-site request blocked'});
      const reqOrigin=req.headers.origin;
      if(reqOrigin){
        let host;try{host=new URL(reqOrigin).host}catch{return sendJson(res,403,{error:'Invalid Origin'})}
        if(host!==requestHost(req))return sendJson(res,403,{error:'Origin mismatch'});
      }
      const body=await readBody(req,18000);
      if(apiPath==='/api/income/plan'&&req.method==='POST'){
        const out=incomeEngine.plan(body);return sendJson(res,out.status,out.body);
      }
      if(apiPath==='/api/income/briefs'&&req.method==='POST'){
        const client=clientKey(req),out=briefs.submit(body,client);
        if(out.status===201&&!excludedTraffic(req)){
          const page=refererPage(req);
          const requested=body.attribution?.page;
          const fromArticle=knownArticlePage(requested)&&engagement.conversions.recalled(client,requested);
          const facts=fromArticle||engagement.conversions.recalled(client,page)||eventFacts(page==='/income-desk'||page==='/en/income-desk'?page:'');
          try{engagement.conversions.confirm('commercial_inquiry','brief',out.body.id,facts);}
          catch{console.warn('Brief accepted; analytics confirmation failed');}
        }
        return sendJson(res,out.status,out.body);
      }
      if(req.method==='DELETE'&&apiPath.startsWith('/api/income/briefs/')){
        const deleted=briefs.remove(apiPath.split('/').at(-1),String(body.deletionToken||''));
        return sendJson(res,deleted?200:403,{ok:deleted,deleted});
      }
      return sendJson(res,405,{error:'Method not allowed'});
    })().catch(e=>{console.error('Income workflow:',e.message);return sendJson(res,500,{error:'Unable to process request'})});
  }
  if(apiPath === '/api/opportunities/cv' || /^\/api\/opportunities\/cv\/[a-f0-9]{32}$/.test(apiPath)) {
    return (async () => {
      if(!['POST','DELETE'].includes(req.method)) return sendJson(res,405,{error:'Method not allowed'});
      if(!String(req.headers['content-type']||'').startsWith('application/json')) return sendJson(res,415,{error:'JSON required'});
      const originHeader=req.headers.origin;
      if(originHeader) {
        let sourceHost;try{sourceHost=new URL(originHeader).host}catch{return sendJson(res,403,{error:'Invalid Origin'})}
        if(sourceHost!==requestHost(req))return sendJson(res,403,{error:'Cross-origin submission blocked'});
      }
      if(req.headers['sec-fetch-site']==='cross-site')return sendJson(res,403,{error:'Cross-site submission blocked'});
      const body=await readBody(req,48000);
      if(req.method==='POST' && apiPath==='/api/opportunities/cv'){
        const out=intake.submit(body,clientKey(req));return sendJson(res,out.status,out.body);
      }
      const id=apiPath.split('/').at(-1);
      if(req.method==='DELETE') { const deleted=intake.remove(id,String(body.deletionToken||''));return sendJson(res,deleted?200:403,{ok:deleted,deleted}); }
      return sendJson(res,405,{error:'Unsupported method'});
    })().catch(err=>{console.error('opportunity intake:',err.message);return sendJson(res,err.code&&err.code<500?err.code:500,{error:'Unable to process CV submission'})});
  }
  if (/^\/api\/(views|reads|likes|engagement|comments)\//.test(apiPath)) {
    return publicApi(req, res, apiPath).catch(err => {
      if (!(err instanceof EngagementError || err instanceof EditError)) console.error('engagement:', err);
      sendJson(res, err.code && err.code < 500 ? err.code : 500, { error: err.code && err.code < 500 ? err.message : 'Ошибка сервера' });
    });
  }
  if (apiPath === '/api/commons' || apiPath.startsWith('/api/commons/') || apiPath === '/api/admin/commons' || apiPath.startsWith('/api/admin/commons/')) {
    return (async () => {
      if (!['GET','POST'].includes(req.method)) throw new CommonsError('Метод не разрешён',405);
      if (req.method === 'POST' && !String(req.headers['content-type']||'').startsWith('application/json')) throw new CommonsError('Требуется application/json',415);
      const providedOrigin = req.headers.origin;
      if (providedOrigin && new URL(providedOrigin).host !== requestHost(req)) throw new CommonsError('Запрос с другого сайта отклонён',403);
      if (req.headers['sec-fetch-site'] === 'cross-site') throw new CommonsError('Межсайтовый запрос запрещён',403);
      const body=req.method==='GET' ? {} : await readBody(req,16*1024);
      const result=commons.handle(req,apiPath,body,passwordOk(req));
      return sendJson(res,result.code,result.data);
    })().catch(err => {
      if (!(err instanceof CommonsError || err instanceof EditError)) console.error('commons:',err);
      return sendJson(res,err.code && err.code<500?err.code:500,{error:err.code && err.code<500?err.message:'Ошибка Commons'});
    });
  }
  const liveAction = /^\/api\/live\/(state|login|start|host|offer|view|answer|leave|note|stop|audio|listen)$/.exec(apiPath)?.[1];
  if (liveAction) {
    const readOnly = liveAction === 'state';
    const method = readOnly ? 'GET' : 'POST';
    if (req.method !== method) return sendJson(res,405,{error:'method'});
    if (!sameSiteAnalytics(req)) return sendJson(res,403,{error:'origin'});
    if (!readOnly && req.headers['content-type']?.split(';',1)[0] !== 'application/json') {
      return sendJson(res,415,{error:'json'});
    }
    const input = readOnly ? Promise.resolve({}) : readBody(req,liveAction === 'audio' ? 128 * 1024 : 32 * 1024);
    return input.then(body => {
      if (!body || typeof body !== 'object' || Array.isArray(body)) return sendJson(res,400,{error:'json'});
      const result = liveRoom.handle(liveAction, body, {
        owner: (liveAction === 'login' || liveAction === 'start') && passwordOk(req),
        hostKey: req.headers['x-live-host'],
        viewerKey: req.headers['x-live-viewer'],
        client: createHash('sha256').update(clientKey(req)).digest('base64url'),
      });
      return sendJson(res,result.status,result.body);
    }).catch(err => {
      if (!(err instanceof EditError)) console.error('live:',err);
      return sendJson(res,err instanceof EditError ? err.code : 500,{error:'request'});
    });
  }
  if (apiPath.startsWith('/api/admin/')) {
    return adminApi(req, res, apiPath).catch(err => {
      if (err instanceof SearchConsoleError) return sendJson(res, err.status, { error: err.code, upstreamStatus: err.upstreamStatus });
      if (!(err instanceof EditError)) console.error('editor:', err);
      sendJson(res, err instanceof EditError ? err.code : 500, { error: err instanceof EditError ? err.message : 'Ошибка сервера' });
    });
  }
  if (['/api/public/site-view','/api/public/telegram-click'].includes(apiPath) && req.method === 'POST') {
    if (!sameSiteAnalytics(req)) return sendJson(res,403,{error:'Cross-site event blocked'});
    if (!String(req.headers['content-type']||'').startsWith('application/json')) return sendJson(res,415,{error:'JSON required'});
    return readBody(req,4096).then(body=>{
      if (!body || !sitemapEntries().some(e=>e.path===body.page)) return sendJson(res,400,{error:'Unknown public page'});
      if (!excludedTraffic(req,body)){
        const client=clientKey(req),ua=req.headers['user-agent'];
        if(apiPath.endsWith('/telegram-click')){
          engagement.telegramClick(client,ua,body.page,articleAttribution(body.utm,body.referrerHost));
        }else if(siteAnalytics.record(body.page,siteAnalytics.source(body.utm?.source ?? body.source,body.referrerHost),client,ua)&&!knownArticlePage(body.page)){
          const facts=analyticsFacts(body.page,body);
          engagement.conversions.remember(client,facts);
          engagement.conversions.add('site_view',facts);
        }
      }
      return sendJson(res,200,{ok:true});
    }).catch(err=>sendJson(res,Number.isInteger(err.code)?err.code:400,{error:'Invalid analytics event'}));
  }
  if (req.method!=='GET' && req.method!=='HEAD') return write(res,405,'Method Not Allowed','text/plain');
  const origin=canonicalOrigin(req);
  let url;try{url=new URL(req.url||'/',origin);}catch{return write(res,400,'Bad request','text/plain');}
  const pathname=url.pathname;
  const host = requestHost(req);
  const canonicalHost = new URL(PUBLIC_ORIGIN).host;
  // Health checks remain accessible. Legacy Railway hostnames redirect to the canonical domain.
  if (pathname !== '/health' && !isLocalHost(host) && host !== canonicalHost && (req.method === 'GET' || req.method === 'HEAD')) {
    return write(res,308,'','text/plain; charset=utf-8',{Location:PUBLIC_ORIGIN+pathname+url.search,'Cache-Control':'public,max-age=3600'});
  }
  if(pathname==='/google6203997034e41be1.html') {
    const body=readFileSync(path.join(PUBLIC,'google6203997034e41be1.html'),'utf8');
    return write(res,200,req.method==='HEAD'?'':body,'text/html; charset=utf-8',{'Cache-Control':'public,max-age=300'});
  }
  if(pathname==='/health')return write(res,200,'OK','text/plain; charset=utf-8',{'Cache-Control':'no-store'});
  if(pathname===indexNowKeyPath)return write(res,200,indexNowKey,'text/plain; charset=utf-8',{'Cache-Control':'public,max-age=300'});
  if(pathname==='/robots.txt')return write(res,200,`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`,'text/plain; charset=utf-8');
  if(pathname==='/sitemap.xml'){
    const entries = sitemapEntries();
    const entriesXml=entries.map(e=>`<url><loc>${xmlSafe(origin+e.path)}</loc>${e.lastmod?`<lastmod>${xmlSafe(e.lastmod)}</lastmod>`:''}${(e.alts||[]).map(a=>`<xhtml:link rel="alternate" hreflang="${a.lang}" href="${xmlSafe(origin+a.path)}"/>`).join('')}</url>`).join('');
    return write(res,200,`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${entriesXml}</urlset>`,'application/xml; charset=utf-8');
  }
  if(pathname==='/rss.xml'){
    const items=published().map(a=>`<item><title>${xmlSafe(a.title)}</title><link>${origin}/articles/${a.slug}</link><guid>${origin}/articles/${a.slug}</guid><pubDate>${new Date(a.date+'T12:00:00Z').toUTCString()}</pubDate><description>${xmlSafe(a.summary)}</description></item>`).join('');
    return write(res,200,`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Leiman Lab</title><link>${origin}/</link><description>Исследования, технологии и искусство</description><language>ru</language>${items}</channel></rss>`,'application/rss+xml; charset=utf-8',{'X-Robots-Tag':'noindex'});
  }
  if (pathname === '/og/live-room.png') {
    const key = 'live-room-cover-v2';
    if (!ogPngCache.has(key)) {
      ogPngCache.set(key, sharp(path.join(PUBLIC,'assets','live-artwork.png')).resize(1200,630,{fit:'cover'}).png().toBuffer());
    }
    ogPngCache.get(key).then(data=>write(res,200,req.method==='HEAD'?'':data,'image/png',{'Content-Length':data.length,'Cache-Control':'public,max-age=86400'})).catch(()=>{
      ogPngCache.delete(key);
      write(res,500,'Cover unavailable','text/plain; charset=utf-8',{'Cache-Control':'no-store'});
    });
    return;
  }
  if (/^\/(?:en\/)?live\/?$/.test(pathname)) {
    const lang = pathname.startsWith('/en/') ? 'en' : 'ru';
    const canonical = origin + (lang === 'en' ? '/en/live' : '/live');
    const view = livePage(lang);
    return write(res,200,page({
      ...view, title: view.title + ' — Leiman Lab', lang, canonical,
      alternates: [{ lang:'ru', href:origin+'/live' }, { lang:'en', href:origin+'/en/live' }],
      cover: origin+'/og/live-room.png?v=2', noindex:true,
      bodyData: ' data-page="live"', extraStylesheet: '/assets/live-room.css',
    }),'text/html; charset=utf-8',{'Cache-Control':'no-store'});
  }
  if(pathname==='/commons'||pathname==='/commons/'){
    const content=readFileSync(path.join(PUBLIC,'assets','commons.html'),'utf8');
    return write(res,200,page({content,title:'Leiman Lab Commons — открытые исследования и управление',description:'Пилот открытой исследовательской лаборатории: конституция, программы, участники, предложения, решения, прозрачная система вклада и дорожная карта DAO.',canonical:origin+'/commons',cover:origin+'/assets/leiman-lab-monogram.png',extraStylesheet:'/assets/commons.css',bodyData:' data-page="commons"'}),'text/html; charset=utf-8',{'Cache-Control':'no-store'});
  }
  if(/^\/(?:en\/)?seo-radar\/?$/.test(pathname)){
    const lang=pathname.startsWith('/en/')?'en':'ru',en=lang==='en',prefix=en?'/en':'';
    const template=readFileSync(path.join(PUBLIC,'assets','seo-radar-'+lang+'.html'),'utf8').replace('<!--SEO_ACTIVITY_ROWS-->',seoActivityHtml(lang)).replace('<!--DISTRIBUTION_ATLAS-->',atlasHtml(lang));
    return write(res,200,page({lang,alternates:[{lang:'ru',href:origin+'/seo-radar'},{lang:'en',href:origin+'/en/seo-radar'}],content:template,title:en?'SEO & Distribution Radar — Leiman Lab':'SEO Radar: индексация, видимость и дистрибуция — Leiman Lab',description:en?'Open SEO research dashboard: technical checks, distribution metrics, search visibility and documented experiments.':'Открытый радар SEO: технический аудит, дистрибуция, поисковая видимость и измеримые эксперименты.',canonical:origin+prefix+'/seo-radar',cover:origin+socialCover(articleBySlug.get('seo-distribution-system')),extraStylesheet:'/assets/seo-radar.css',bodyData:' data-page="seo-radar"'}),'text/html; charset=utf-8',{'Cache-Control':'no-store'});
  }
  if(pathname==='/analytics'||pathname==='/analytics/')return write(res,200,analyticsView(origin),'text/html; charset=utf-8',{'Cache-Control':'no-store','X-Robots-Tag':'noindex'});
  if(pathname==='/api/public/analytics')return sendJson(res,200,publicAnalyticsSnapshot());
  if(pathname==='/')return write(res,200,home(origin));
  if(pathname==='/en')return write(res,308,'','text/plain; charset=utf-8',{Location:'/en/'});
  if(pathname==='/en/')return write(res,200,englishHome(origin));
  const multiArticle=pathname.match(/^\/(es|pt-br|ja|hi|id)\/articles\/([a-z0-9-]+)\/?$/);
  if(multiArticle && articleBySlug.has(multiArticle[2])){
    const a=articleBySlug.get(multiArticle[2]);
    if(hasLocale(a,multiArticle[1]))return write(res,200,internationalArticleView(a,origin,multiArticle[1]),'text/html; charset=utf-8',a.draft?{'Cache-Control':'no-store'}:{});
  }
  const englishArticle=pathname.match(/^\/en\/articles\/([a-z0-9-]+)\/?$/);
  if(englishArticle && articleBySlug.has(englishArticle[1]) && hasEnglish(articleBySlug.get(englishArticle[1]))) {
    const a=localiseArticle(articleBySlug.get(englishArticle[1]), 'en');
    return write(res,200,articleView(a,origin,'en'),'text/html; charset=utf-8',a.draft?{'Cache-Control':'no-store'}:{});
  }
  if(pathname==='/income-ops'){
    const content=readFileSync(path.join(PUBLIC,'assets','income-ops.html'),'utf8');
    return write(res,200,page({content,lang:'en',title:'Income Intelligence Operations — Private',
      description:'Private operator console for reviewing consented business briefs and pilot outcomes.',
      canonical:origin+'/income-ops',cover:origin+'/og/ai-income-opportunities.png',
      extraStylesheet:'/assets/income-ops.css',noindex:true,bodyData:' data-page="income-ops"'
    }),'text/html; charset=utf-8',{'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});
  }
  if(['/income-desk','/income-desk/','/en/income-desk','/en/income-desk/'].includes(pathname)) {
    const lang=pathname.startsWith('/en/')?'en':'ru';
    const pagePath=lang==='en'?'/en/income-desk':'/income-desk';
    const content=readFileSync(path.join(PUBLIC,'assets','income-desk.'+lang+'.html'),'utf8')
      .replace('<!-- CASH_AWARDS_SSR -->',renderCashAwards(loadCashAwards(DIR),lang))
      .replace('<!-- DOCUMENTARY_RADAR_SSR -->',renderDocumentaryRadar(documentaryRegistry,lang));
    return write(res,200,page({content,lang,
      title:lang==='en'?'Cash Prizes, Grants and Paid Jobs — Income Intelligence':'Денежные конкурсы, гранты и работа — Income Intelligence',
      description:lang==='en'?'Find cash-prize competitions, project grants with published funding amounts and jobs with disclosed salaries. Browse official sources and check eligibility.':'Денежные конкурсы, гранты с опубликованными суммами и вакансии с указанной зарплатой. Первичные источники, сроки и условия участия.',
      canonical:origin+pagePath,cover:origin+'/og/ai-income-opportunities.png',
      extraStylesheet:'/assets/income-desk.css',bodyData:' data-page="income-desk"',
      alternates:[{lang:'ru',href:origin+'/income-desk'},{lang:'en',href:origin+'/en/income-desk'}],
      schema:{'@context':'https://schema.org','@type':'WebPage',name:'Income Intelligence',url:origin+pagePath,inLanguage:lang==='en'?'en-US':'ru-RU',isPartOf:{'@type':'WebSite',name:'Leiman Lab',url:origin+'/'}}
    }));
  }
  if(['/organism','/organism/','/en/organism','/en/organism/'].includes(pathname)) {
    const lang=pathname.startsWith('/en/')?'en':'ru';
    const content=readFileSync(path.join(PUBLIC,'assets','organism.'+lang+'.html'),'utf8');
    const current=origin+(lang==='en'?'/en/organism':'/organism');
    const title=lang==='en'?'Income Intelligence Organism: Interactive Finance Curator — Leiman Lab':'Income Intelligence Organism: финансовый куратор и карта возможностей — Leiman Lab';
    const description=lang==='en'
      ? 'Explore a living interactive simulation of how Income Intelligence could discover bounties, verify demand, coordinate human and AI professionals and share contracted value.'
      : 'Интерактивная карта финансового куратора: поиск заданий, проверка спроса, сборка команд из людей и ИИ, исполнение и распределение вознаграждения.';
    return write(res,200,page({content,lang,title,description,canonical:current,
      cover:origin+'/og/ai-income-opportunities.png',
      extraStylesheet:'/assets/organism.css',bodyData:' data-page="organism"',
      alternates:[{lang:'ru',href:origin+'/organism'},{lang:'en',href:origin+'/en/organism'}],
      schema:{'@context':'https://schema.org','@graph':[
        {'@type':'WebPage',name:'The Opportunity Organism',description,url:current,inLanguage:lang==='en'?'en-US':'ru-RU',isPartOf:{'@type':'WebSite',name:'Leiman Lab',url:origin+'/'}},
        {'@type':'BreadcrumbList',itemListElement:[
          {'@type':'ListItem',position:1,name:'Leiman Lab',item:origin+(lang==='en'?'/en/':'/')},
          {'@type':'ListItem',position:2,name:'Income Intelligence',item:origin+(lang==='en'?'/en/opportunities':'/opportunities')},
          {'@type':'ListItem',position:3,name:'The Opportunity Organism',item:current}
        ]}
      ]}
    }));
  }
  if(['/opportunities','/opportunities/','/en/opportunities','/en/opportunities/'].includes(pathname)) {
    const lang=pathname.startsWith('/en/')?'en':'ru';
    const content=readFileSync(path.join(PUBLIC,'assets','opportunities.'+lang+'.html'),'utf8');
    const current=origin+(lang==='en'?'/en/opportunities':'/opportunities');
    return write(res,200,page({content,lang,
      title:lang==='en'?'Income Intelligence: Jobs, Grants & Career Opportunities — Leiman Lab':'Income Intelligence: вакансии, гранты и возможности заработка — Leiman Lab',
      description:lang==='en'?'Research-backed directory of job and grant sources, opportunity fit methodology, CV pilot and proposed Pro subscriptions.':'Исследовательский каталог вакансий и грантов, методика рейтинга возможностей, приватная анкета CV и будущая подписка Pro.',
      canonical:current,cover:origin+'/og/ai-income-opportunities.png',
      extraStylesheet:'/assets/opportunities.css',bodyData:' data-page="opportunities"',
      alternates:[{lang:'ru',href:origin+'/opportunities'},{lang:'en',href:origin+'/en/opportunities'}],
      schema:{'@context':'https://schema.org','@type':'WebPage',name:'Income Intelligence',url:current,inLanguage:lang==='en'?'en-US':'ru-RU'}
    }));
  }
  if(['/privacy','/privacy/','/en/privacy','/en/privacy/'].includes(pathname)) {
    const lang=pathname.startsWith('/en/')?'en':'ru',en=lang==='en',current=origin+(en?'/en/privacy':'/privacy');
    const content=`<main class="container" style="max-width:850px;padding:55px 20px 90px"><h1>${en?'Privacy notice: Income Intelligence pilot':'Приватность: пилот Income Intelligence'}</h1>
      <p>${en?'Controller: Leiman Lab. Contact:':'Ответственный за данные: Leiman Lab. Связь:'} <a href="https://t.me/leimanleo">Telegram</a>.</p>
      <p>${en?'We process your name, email, professional description, location and stated preferences only when you actively submit the pilot form with consent. We use these fields to evaluate the proposed service and, separately, to contact you only if you opted in.':'Мы обрабатываем имя, email, текст CV, местоположение и выбранные предпочтения, только если вы самостоятельно отправили анкету с согласием. Данные используются для оценки пилота, а для сообщений — лишь при отдельном согласии.'}</p>
      <p>${en?'Data are kept for up to 30 days, AES-256-GCM encrypted on the hosting volume, accessible to the authorised site operator, and not sent to any AI model, employer, grant provider or analytics vendor. Hosting infrastructure processes the information to provide the service. This is not a guarantee against every operational or security risk.':'Данные хранятся до 30 дней, зашифрованы AES-256-GCM на серверном томе и доступны уполномоченному владельцу сайта. Сейчас они не отправляются в модели ИИ, работодателям, организаторам грантов и аналитическим сервисам. Хостинг обеспечивает техническую обработку данных. Это не гарантирует отсутствия любых рисков.'}</p>
      <p>${en?'Business project briefs may also be submitted with separate consent; these are encrypted and deleted after 30 days, and are not contracts or paid reservations.':'Заявки компаний принимаются с отдельным согласием, шифруются и удаляются через 30 дней. Отправка не является заключением договора или бронированием.'}</p>
      <p>${en?'You can delete the submission with the one-time deletion token returned after submission, or contact the operator to request access, correction or deletion. Withdrawing consent will not affect processing already performed before withdrawal. Do not include sensitive information in your CV.':'Анкету можно удалить с помощью кода, выданного после отправки, или обратиться к владельцу сайта за доступом, исправлением и удалением данных. Отзыв согласия не отменяет обработку, законно выполненную до отзыва. Не включайте чувствительные данные в CV.'}</p>
      <p><a href="${en?'/en/opportunities':'/opportunities'}">${en?'← Back to Income Intelligence':'← Назад в Income Intelligence'}</a></p></main>`;
    return write(res,200,page({content,title:(en?'Privacy Notice':'Политика приватности')+' — Leiman Lab',description:en?'Income Intelligence CV intake, consent, retention and deletion.':'Обработка CV, согласие, хранение и удаление данных пилота Income Intelligence.',canonical:current,cover:origin+'/og/ai-income-opportunities.png',lang,alternates:[{lang:'ru',href:origin+'/privacy'},{lang:'en',href:origin+'/en/privacy'}]}));
  }
  if(pathname==='/og/human-atlas.png'){
    try {
      if(!ogPngCache.has('human-atlas'))ogPngCache.set('human-atlas',sharp(Buffer.from(humanAtlasCover())).png().toBuffer());
      ogPngCache.get('human-atlas').then(data=>write(res,200,req.method==='HEAD'?'':data,'image/png',{'Content-Length':data.length,'Cache-Control':'public,max-age=86400'})).catch(()=>write(res,500,'Preview unavailable','text/plain'));
      return;
    }catch{return write(res,500,'Preview unavailable','text/plain');}
  }
  if(['/human-atlas','/human-atlas/','/en/human-atlas','/en/human-atlas/'].includes(pathname)){
    const en=pathname.startsWith('/en/'), lang=en?'en':'ru', route=en?'/en/human-atlas':'/human-atlas';
    if(pathname.endsWith('/'))return write(res,308,'','text/plain; charset=utf-8',{Location:route});
    const title=en?'Human Atlas: 197 countries, one human experience · Leiman Lab':'Human Atlas: 197 стран, карта путешествий и полевой журнал · Leiman Lab';
    const description=en?'A documentary field research project with an interactive world map, country tracker, expedition budget and private field log.':'Документальный исследовательский проект: интерактивная карта мира, 197 стран, бюджет экспедиций и личный полевой журнал.';
    const canonical=origin+route;
    return write(res,200,page({content:renderHumanAtlas(lang),title,description,canonical,cover:origin+'/og/human-atlas.png',lang,bodyData:' data-page="human-atlas"',alternates:[{lang:'ru',href:origin+'/human-atlas'},{lang:'en',href:origin+'/en/human-atlas'}],schema:{'@context':'https://schema.org','@type':'WebPage',name:title,description,url:canonical,inLanguage:lang,dateModified:'2026-12-29'}}));
  }
  if(pathname==='/ai-film-awards'||pathname==='/ai-film-awards/'){
    const content=readFileSync(path.join(PUBLIC,'assets','ai-film-awards.html'),'utf8');
    const originUrl=origin+'/ai-film-awards';
    const cover=origin+'/assets/ai-film-awards-cover.svg';
    return write(res,200,page({content,title:'Конкурсы ИИ-кино 2026–2027: дедлайны, призы и калькулятор — Leiman Lab',
      description:'Актуальные конкурсы ИИ-кино 2026–2027: AI Film Award $1 млн, Artefact, AKOOL, WAIFF, Runway. Сроки, официальные ссылки, календарь и калькулятор участия.',
      canonical:originUrl,cover,extraStylesheet:'/assets/ai-film-awards.css',bodyData:' data-page="ai-film-awards"',
      schema:{'@context':'https://schema.org','@graph':[
        {'@type':'WebPage',name:'AI Film Awards Index',url:originUrl,dateModified:'2026-11-10',inLanguage:'ru-RU'},
        {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Журнал',item:origin+'/'},{'@type':'ListItem',position:2,name:'AI Film Awards',item:originUrl}]}
      ]}}));
  }
  if(pathname==='/predictions'||pathname==='/predictions/'){
    const content=readFileSync(path.join(PUBLIC,'assets','predictions.html'),'utf8');
    const originUrl=origin+'/predictions';
    return write(res,200,page({content,title:'Что в жизни можно предсказать — Prediction OS · Leiman Lab',
      description:'Исследование Льва Леймана: почти 12 миллионов биографий, 88 гипотез о жизни, смерти и успехе. Пройдите предсказатель и посмотрите, что подтвердилось на новых людях.',
      canonical:originUrl,cover:origin+'/assets/predictions-1200x630.png',extraStylesheet:'/assets/predictions.css',bodyData:' data-page="predictions"',
      schema:{'@context':'https://schema.org','@graph':[
        {'@type':'WebPage',name:'Prediction OS',url:originUrl,dateModified:'2026-11-25',inLanguage:'ru-RU'},
        {'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Журнал',item:origin+'/'},{'@type':'ListItem',position:2,name:'Prediction OS',item:originUrl}]}
      ]}}));
  }
   if(pathname==='/research/sonic-ritual'||pathname==='/research/sonic-ritual/'){
    const en=url.searchParams.get('lang')==='en';
    if (pathname.endsWith('/') || url.searchParams.has('lang') && !en) {
      url.searchParams.delete('lang');
      if (en) url.searchParams.set('lang','en');
      return write(res,308,'','text/plain; charset=utf-8',{Location:'/research/sonic-ritual'+url.search});
    }
    const file=sonicBundle(en);
    try{return write(res,200,bundleWithFund(file),'text/html; charset=utf-8',{'Cache-Control':'public,max-age=300'});}catch{return write(res,404,'Research Kit unavailable','text/plain');}
  }
   if(pathname==='/research/local-ai'||pathname==='/research/local-ai/'){
    try{return write(res,200,bundleWithFund('local-ai-research-kit.html'),'text/html; charset=utf-8',{'Cache-Control':'public,max-age=300'});}catch{return write(res,404,'Research Kit unavailable','text/plain');}
  }
   if(pathname==='/research/ai-index'||pathname==='/research/ai-index/'){
    try{return write(res,200,bundleWithFund('ai-index-research-kit.html'),'text/html; charset=utf-8',{'Cache-Control':'public,max-age=300'});}catch{return write(res,404,'Research Kit unavailable','text/plain');}
  }
  if(pathname==='/ai-index'||pathname==='/ai-index/'){
     const content=readFileSync(path.join(PUBLIC,'assets','ai-index.html'),'utf8');
     return write(res,200,page({content,title:'AI Index: какую нейросеть для чего использовать — Leiman Lab',description:'Независимый путеводитель по моделям ИИ: Каталог ИИ-моделей: 14 сценариев, бесплатные API, открытые веса, локальный запуск, сравнение и калькулятор затрат. Обновление 3 декабря 2026.',canonical:origin+'/ai-index',cover:origin+socialCover(articleBySlug.get('ai-index-2026')),extraStylesheet:'/assets/ai-index.css',bodyData:' data-page="ai-index"',schema:{'@context':'https://schema.org','@type':'TechArticle',headline:'Какую нейросеть для чего использовать',datePublished:'2026-11-04',dateModified:'2026-12-03',author:{'@type':'Person',name:'Лев Лейман'},publisher:{'@type':'Organization',name:'Leiman Lab'},inLanguage:'ru'}}));
   }
  // Keep the existing PNG share URLs for vector and WebP covers.
  const rasterOg=pathname.match(/^\/og\/(?:(en|es|pt-br|ja|hi|id)\/)?([a-z0-9-]+)\.png$/);
  const ogArticle=rasterOg ? articleBySlug.get(rasterOg[2]) : null;
  const ogLocale=rasterOg?.[1];
  const ogLocalized=!!(ogLocale && ogArticle?.translations?.[ogLocale]?.cover && hasLocale(ogArticle,ogLocale));
  const ogSource=ogArticle ? (ogLocalized ? ogArticle.translations[ogLocale].cover : ogArticle.cover) : '';
  if(ogArticle&&(!rasterOg[1]||ogLocalized)&&needsSocialRaster(ogSource)){
    const src=ogSource;
    if(!ogPngCache.has(src)){
      const fit=/\.webp$/i.test(src)?{fit:'contain',background:'#161d21'}:{};
      ogPngCache.set(src,sharp(readFileSync(path.join(PUBLIC,src))).resize(1200,630,fit).png({compressionLevel:9}).toBuffer());
    }
    ogPngCache.get(src).then(data=>write(res,200,req.method==='HEAD'?'':data,'image/png',{'Content-Length':data.length,'Cache-Control':'public,max-age=86400'}))
      .catch(err=>{console.error('OG preview:',err);write(res,500,'Preview unavailable','text/plain');});
    return;
  }
  // Legacy URLs of the first Railway Function version: Telegram previews already point here.
  const legacyOg=pathname.match(/^\/og\/([a-z0-9-]+)\.png$/);
  if(legacyOg && articleBySlug.has(legacyOg[1])){const data=readFileSync(path.join(PUBLIC,articleBySlug.get(legacyOg[1]).cover));return write(res,200,data,'image/png',{'Cache-Control':'public,max-age=600','Content-Length':data.length});}
  if(pathname==='/style.css')return write(res,301,'','text/plain',{Location:'/assets/site.css'});
  if(pathname==='/favicon.ico')return write(res,301,'','text/plain',{Location:'/favicon.svg'});
  if(/^\/(en\/)?support\/?$/.test(pathname))return write(res,200,supportView(origin,pathname.startsWith('/en/')?'en':'ru'));
  if(/^\/(en\/)?about\/?$/.test(pathname))return write(res,200,aboutView(origin,pathname.startsWith('/en/')?'en':'ru'));
  if(pathname==='/search'){
    const q=String(url.searchParams.get('q')||'').slice(0,120).trim();
    const form=`<form class="search-form" action="/search" role="search"><input name="q" value="${escaped(q)}" placeholder="Например: Anduril, LiteLLM, агенты" aria-label="Поиск по журналу" autofocus><button class="button button-primary" type="submit">НАЙТИ</button></form>`;
    return write(res,200,listPage({origin,path:'/search'+(q?`?q=${encodeURIComponent(q)}`:''),pill:'ПОИСК',title:q?`«${q}»`:'Поиск по журналу',list:q?search(q):[],empty:q?'Ничего не нашлось. Попробуйте другое слово или посмотрите рубрики.':'Введите слово: имя, компанию, тему.',extra:form,noindex:true}));
  }
  const tagMatch=pathname.match(/^\/(en\/)?tags\/([^/]+)\/?$/);
  if(tagMatch){
    let tag='';try{tag=decodeURIComponent(tagMatch[2]);}catch{}
    for (const lang of tagMatch[1] ? ['en'] : ['ru', 'en']) {
      const candidates = lang === 'en' ? published().filter(hasEnglish).map(a=>localiseArticle(a, 'en')) : published();
      const list = candidates.filter(a=>a.tags?.some(t=>norm(t)===norm(tag)));
      if (!list.length) continue;
      const title = list[0].tags.find(t=>norm(t)===norm(tag));
      const canonical = tagUrl(title, lang);
      if (canonical !== pathname) return write(res,308,'','text/plain; charset=utf-8',{Location:canonical+url.search});
      return write(res,200,listPage({origin,path:canonical,lang,pill:lang==='en'?'TAG':'ТЕГ',title:`#${title}`,list,empty:''}));
    }
  }
  const enResearchRubric=pathname.match(/^\/en\/rubrics\/(mao|future|generative-audio|regulation)\/?$/);
  if(enResearchRubric)return write(res,200,rubricView(rubricBySlug.get(enResearchRubric[1]),origin,'en'));
  const rubricMatch=pathname.match(/^\/rubrics\/([a-z0-9-]+)\/?$/);
  if(rubricMatch && rubricBySlug.has(rubricMatch[1]))return write(res,200,rubricView(rubricBySlug.get(rubricMatch[1]),origin));
  const match=pathname.match(/^\/articles\/([a-z0-9-]+)\/?$/);
  if(match && articleBySlug.has(match[1])) {
    const a = articleBySlug.get(match[1]);
    return write(res,200,a.slug === 'after-black-october' && a.theme === 'paper' ? paperResearchView(a,origin) : articleView(a,origin),
      'text/html; charset=utf-8', a.draft ? {'Cache-Control':'no-store'} : {});
  }
  const editorialFigureMatch=pathname.match(/^\/research\/editorial-figure\/(security-gap|novelty)$/);
  if(editorialFigureMatch) {
    try { return write(res,200,readFileSync(path.join(PUBLIC,'files','editorial-'+editorialFigureMatch[1]+'.html'),'utf8'),'text/html; charset=utf-8',{'Cache-Control':'public,max-age=300','X-Robots-Tag':'noindex'}); }
    catch { return write(res,404,'Figure unavailable','text/plain'); }
  }
  if(pathname==='/research/mao-pump-explorer') {
    try { return write(res,200,readFileSync(path.join(PUBLIC,'files','mao-pump-explorer.html'),'utf8'),'text/html; charset=utf-8',{'Cache-Control':'public,max-age=300','X-Robots-Tag':'noindex'}); }
    catch { return write(res,404,'Figure unavailable','text/plain'); }
  }
  const fileMatch=pathname.match(/^\/files\/([a-z0-9][a-z0-9._-]*)$/);
  if(fileMatch){
    try{
      const data=supportBundles.has(fileMatch[1])?Buffer.from(bundleWithFund(fileMatch[1]),'utf8'):readFileSync(path.join(FILES,fileMatch[1]));
      if(req.method==='GET' && !excludedTraffic(req)){
        const page=refererPage(req);
        const article=knownArticlePage(page)||sitemapEntries().some(e=>e.path===page);
        engagement.download(fileMatch[1],clientKey(req),req.headers['user-agent'],article?page:'');
      }
      return write(res,200,data,mimeFor(fileMatch[1]),{'Content-Disposition':`attachment; filename="${fileMatch[1]}"`,'Content-Length':data.length,'Cache-Control':'no-store'});
    }catch{return write(res,404,'Not found','text/plain');}
  }
  if(pathname.startsWith('/assets/') || pathname==='/favicon.svg') {
    const staticFile=path.resolve(PUBLIC,'.'+pathname);
    if(!staticFile.startsWith(PUBLIC+path.sep))return write(res,403,'Forbidden','text/plain');
    try { const s=statSync(staticFile);if(!s.isFile())throw Error('Not file');const data=readFileSync(staticFile);return write(res,200,data,mimeFor(staticFile),{'Cache-Control':pathname==='/assets/admin.js'?'no-cache':'public,max-age=600','Content-Length':data.length}); }
    catch{return write(res,404,'Not found','text/plain');}
  }
  const missing=`<main class="container not-found"><div class="eyebrow">404 / NOT FOUND</div><h1>СТРАНИЦА НЕ НАЙДЕНА.</h1><p>Такого материала в журнале нет.</p><a class="button button-primary" href="/">ВЕРНУТЬСЯ В ЖУРНАЛ ↗</a></main>`;
  return write(res,404,page({content:missing,title:'404 — Leiman Lab',description:'Страница не найдена',canonical:origin+pathname,cover:origin+socialCover(published()[0]||articles[0]),noindex:true}));
});
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => {
  for (const [name, store] of [['engagement',engagement],['site analytics',siteAnalytics]]) {
    try { store.flush(); } catch { console.error('Could not flush '+name); process.exitCode=1; }
  }
  process.exit(process.exitCode || 0);
});
server.listen(PORT,'0.0.0.0',()=>{
  console.log(`LEIMAN LAB listening on :${PORT} (${articles.length} articles)`);
  if (process.env.RAILWAY_ENVIRONMENT_NAME === 'production' && PUBLIC_ORIGIN === 'https://leimanlab.com') startSeoMaintenance();
  if (!SEARCH_CONSOLE_CREDENTIALS) return;
  for (const [name, check] of [['Search Analytics', searchConsole.performance()], ['URL Inspection', searchConsole.inspect('https://leimanlab.com/')]]) {
    check.then(() => console.log(`[SEO Radar] ${name} connected`)).catch(error => {
      console.warn(`[SEO Radar] ${name} check failed (${error.code || 'unknown'}${error.upstreamStatus ? `, HTTP ${error.upstreamStatus}` : ''})`);
    });
  }
});
