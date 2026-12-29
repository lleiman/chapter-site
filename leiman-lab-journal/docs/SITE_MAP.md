# LEIMAN LAB — Site map / карта сайта
Version 1.0 · 2026-12-01. Internal. Owner: Lev Leiman. Entry: ../AGENTS.md. Snapshot based on inspected journal routes, not exhaustive cross-account audit.
## Mission and rubrics
Independent journal and research/product laboratory: primary-source explanations, research hypotheses and results, practical tools with visible limitations. RU/EN articles share slug and content record. Rubrics in content/rubrics.json; products separate.
| Rubric / slug | Route | Scope |
|---|---|---|
| ИИ и технологии / ai | /rubrics/ai | Models, agents, infrastructure, security, biotech; verified status and mechanisms. |
| Сознание и психология / mind | /rubrics/mind | Consciousness, behavior, psychology, digital psychotechnologies; separate philosophy and empirical evidence. |
| Продакшен и бизнес / business | /rubrics/business | AI production, product cases, economics and lessons; protect client data. |
| Искусство и эксперименты / art | /rubrics/art | Creative and visual research; label generated/conceptual images. |
| MAO / mao | /rubrics/mao, /en/rubrics/mao | Muscle architecture, biomechanics, performance, neuromuscular control, morphological stability; MAO_ROADMAP.md. |
| FUTURE / future | /rubrics/future, /en/rubrics/future | Human cognition, perception, agency, technological adaptation; FUTURE_ROADMAP.md. |
## Products and support
Routes observed in server.mjs/navigation. Dynamic products may depend on other services: inspect modules, sources, actual freshness and authentication. English support varies by product.
| Route | Purpose / maintenance boundary |
|---|---|
| /, /en/ | Journal front pages, articles, navigation and live-room status. |
| /live, /en/live | Public live room for computer audio, camera or screen. Publishing and comments require the editor password. |
| /articles/:slug, /en/articles/:slug | Article SSR, sources, revisions, comments, social metadata. |
| /rubrics/:slug, /tags/:tag, /en/tags/:tag, /search | Discovery and classification; published-only lists. |
| /human-atlas, /en/human-atlas | HUMAN ATLAS v1: 197-entry project registry plus Antarctica, approximate map, browser-local field log, backup import/export, scenario budget. No live visa/fare feed, no public author travel history yet. See HUMAN_ATLAS.md. |
| /ai-index | Model and use-case comparison; verify versions, prices, benchmarks, licenses. |
| /ai-film-awards | AI film awards/festivals; verify dates, eligibility and prizes. |
| /predictions | Prediction OS; distinguish hypotheses, forecasts, outcomes, verified statistics. Never silently rewrite past predictions. |
| /income-desk, /en/income-desk | Income Intelligence, grants, contracts, opportunities; deadlines and primary sources. |
| /income-desk#documentary-radar, /en/income-desk#documentary-radar | Documentary funding, labs, markets, commissions and finished-film publication; official-source editorial registry, stage/type/status filters. See DOCUMENTARY_RADAR.md. |
| /opportunities, /en/opportunities | Opportunity discovery/submission; privacy and source validation. |
| /income-ops | Operations; inspect actual behavior and authorization before editing. |
| /organism, /en/organism | Organism product; inspect source and preserve data/model semantics. |
| /seo-radar, /en/seo-radar | SEO monitoring; distinguish real Search Console data from estimates, preserve private diagnostics/admin protections. |
| /commons | Community/governance; inspect commons.mjs and permissions. |
| /analytics | Aggregate publication stats, noindex; protect visitor data. |
| /about, /privacy, /en/privacy | Author and privacy information; match actual practices. |
| /health, /robots.txt, /sitemap.xml, /rss.xml, /og/:slug.png | Health, discovery, feeds and previews. |
Other projects (research book, Consciousness Map, expeditions) are not assumed active routes in this service. Add once located or explicitly mark planned.
## Technical workflow
- Node 20.9+, server.mjs SSR, content/*.json, content/rubrics.json, public/assets/site.css, Sharp for raster OG, tests/smoke.mjs and product-specific tests. README and old handoff may lag code.
- Railway leiman-lab-journal / journal-web; branch leiman-lab-journal, root leiman-lab-journal/. Auto deploy on pushes affecting app. ADMIN_PASSWORD in Railway variables; never disclose values. /data overrides and engagement persist.
- Publish: verify sources → RU/EN → review schema/claims → cover → commit → live deploy, article body, navigation, OG, languages, sitemap checks → record status.
- Style: Swiss editorial system, clear typography, restrained graphics; distinguish schematic from data. See VISUAL_SYSTEM.md.
- Maintain this map after any rubric, route, data source, product or publishing change. Check implementation instead of relying on the snapshot.

## Visual standard (01.12.2026)
PAPER v2 is mandatory for all editorial routes, including home, rubric, lists/tags, search, about and every RU/EN article. The base server applies one theme independent of article slug. Product routes retain their own interfaces. See VISUAL_SYSTEM.md and tests/smoke.mjs.

## Дистрибуция
Обязательная политика: [DISTRIBUTION_RULES.md](DISTRIBUTION_RULES.md). /seo-radar — реестр кампаний, /analytics — агрегаты; проверять фактическую реализацию, не считать запланированные функции готовыми.

## AI Index December 2026 (release candidate)
- Proposed new issue `/articles/ai-index-december-2026` and `/en/articles/ai-index-december-2026`, same AI Index product route; separate free API, open weights, local/self-host filters and curated catalogue. See `AI_INDEX_DECEMBER_2026.md` for source verification and release gate. This entry records candidate changes, not a verified production release.

## Living Research / 2026-12-03
- `/research/ai-index`: bilingual offline-capable Research Kit, built from the existing AI Index catalogue (not a second manually maintained inventory). `/files/ai-index-research-kit.html`: download of the same bundle, tracked by existing download endpoint. See `RESEARCH_KIT.md`. Release status requires live verification.

## LOCAL AI / planned research series (2026-12-03)
Within AI Index / existing ai rubric, editorial story LOCAL AI. See `LOCAL_AI_ROADMAP.md` for the issue map, capability methodology, localization pilot and benchmark plan. Candidate first issue: `/articles/local-ai-pc-compatibility`, `/en/articles/local-ai-pc-compatibility`; candidate living tool `/research/local-ai`. No new locale routes asserted.

## Multilingual AI research release candidate (2026-12-03)
AI Index 002 and LOCAL AI 001 use shared article language routes RU, EN, ES, PT-BR, JA, HI and ID with reciprocal alternate links and sitemap entries. Extra locales use a dedicated editorial view; global site UI and AI Index Research Kit remain RU/EN. LOCAL AI tool supports seven languages. `/research/local-ai` online and `/files/local-ai-research-kit.html` offline. Both articles embed the corresponding tool. Existing article overrides preserved via additive AI Index supplement. Status pending production verification.

## GENERATIVE AUDIO / 2026-12-08
- New bilingual rubric `/rubrics/generative-audio`, `/en/rubrics/generative-audio`; issue GA-001 `/articles/suno-sonic-ritual` and English counterpart. `/research/sonic-ritual?lang=ru|en` serves the same HTML as the corresponding `/files/` download. PDF and Markdown AI skills RU/EN are downloadable resources. See `GENERATIVE_AUDIO_ROADMAP.md`. Release candidate; verify production deployment, download integrity, and both languages before declaring live.

## International Intelligence / Distribution Atlas (09 Dec, draft)
Existing `/seo-radar` and `/en/seo-radar` host the candidate platform directory and protected international measurements. Pilot five slugs × seven languages; complete new Human Voice and SEO Distribution editions staged. Shared locale routing, canonical/hreflang, PAPER and distribution attribution. No new production service or public administrative endpoint. Detailed protocol in `INTERNATIONAL_INTELLIGENCE.md`; not a live-release assertion.

## Living Knowledge / 2026-12-09 (candidate)
Existing RU/EN home routes gain #research, #instruments and #library anchors; #journal and existing routes remain. Public SEO Radar and analytics stay addressable; administrative authentication is unchanged. Library derives article links from published resource blocks rather than a new data store. No sitemap/canonical/UTM changes and no new route aliases. About retains editable biography and adds collaboration paths. Candidate only until tests, visual QA and deploy verification.

## Research Fund (09 Dec 2026, proposed)
`/support` and `/en/support`: 13 cumulative cost-bearing experimental missions. Preview only until owner approval, noindex and excluded from navigation/sitemap; no crypto address enabled. Translation and routine publishing remain free. See `docs/RESEARCH_FUND.md` for activation, contribution verification and constraints.

09 Dec update: public Research Fund roadmap linked organically via shared nav/footer, all article templates, public editorial/instrument endings and four standalone research-kit deliveries. Individual budgets remain proposed, contributions closed pending verified wallet. No duplicate fund service. See RESEARCH_FUND.md.

## REGULATION / 2026-12-10 (release candidate)
New rubric `regulation` / `REGULATION · Регулирование ИИ` / `REGULATION · AI governance`; intended RU/EN routes `/rubrics/regulation`, `/en/rubrics/regulation`. Issue 001 `/articles/california-ai-regulation-2026` and `/en/articles/california-ai-regulation-2026`. See [REGULATION_ROADMAP.md](REGULATION_ROADMAP.md) for sources, tracker plan and release gate. Not yet verified in production.


## Live room — 2026-12-10 incident / draft follow-up
- Public `/live` and `/en/live` were reachable; `/api/live/state` returned an active audio room. Playback was reported failing by the owner; end-to-end audio was not independently confirmed.
- Existing OG metadata pointed to the latest article. This draft assigns both language routes a dedicated, static PAPER-style PNG at `/og/live-room.png?v=1` (1200 × 630); verify actual image and social metadata after deployment.
- Production `journal-web` had neither `LIVE_TURN_URL` nor `LIVE_TURN_SECRET`; only STUN is available. Configure a managed TURN relay with time-limited HMAC credentials (existing `live.mjs` support), preferably UDP plus TCP/TLS fallback on 443; then test on separate networks and mobile browsers. Do not commit credentials. Check browser WebRTC diagnostics before attributing every failure to NAT.
- Keep the active room uninterrupted: no production redeploy during broadcast. Full tests, visual verification, persistent-state inspection and real cross-network audio playback remain outstanding. No production or Railway configuration changed by this draft.

### 2026-12-10 — audio transport follow-up
Audio-only browser sessions now use authenticated HTTPS PCM relay (24 kHz stereo, bounded in-memory recent chunks, no recording on disk), avoiding STUN/TURN connectivity requirements; video/screen still use WebRTC. Host upload requires the active room key, viewer pull uses room tickets and existing viewer limits. Added API smoke assertions. Real music quality and playback across devices remain to be verified. Audio mode requires a fresh page and new broadcast after deployment.

### 2026-12-10 — DAW input mode
Host can select DAW / Ableton and enumerate audio inputs after explicit permission; choose a virtual stereo loopback or hardware input. DAW mode requests 48 kHz and stereo, disables browser voice processing, sends 16-bit stereo PCM via existing bounded HTTPS relay with larger packets, shows dBFS input level and accepted upload count. Existing screen/tab audio remains 24 kHz; video remains WebRTC. No changes to Ableton or local Ghost process. Real input routing, audio quality, latency and mobile playback still require an actual host session. At full rate ~2 Mbit/s per listener with base64 overhead, eight-listener cap unchanged.

### 2026-12-11 — listener/mobile audio
Host input and uploads were verified via the live UI (-3.6 dBFS, 19,147 accepted packets), but phone audio was silent. Listener now explicitly requests AudioSession playback where supported, starts a native audio element from the join gesture, offers direct Web Audio fallback, manual audio activation, incoming peak dBFS/packet count, and distinguishes data received from playback enabled. Server capture and 24/48 kHz relay unchanged. Browser and actual phone sound require real-device confirmation. Source: WebKit issue 237322 (silent switch), MDN AudioSession.type. Restart interrupts active room; fresh host session required after deployment.

### 2026-12-11 — audio viewer recovery and artwork
Audio playback regressed on desktop after defaulting to the media-element route. Restore direct Web Audio as default; expose both routes and Enable sound before connecting. Use the previously generated artwork in the audio-only stage with a reduced-motion-aware ON AIR indicator and as versioned 1200×630 OG PNG. Keep host capture and relay unchanged; verify desktop and phone audibility separately after fresh reload. Real-device playback remains to be confirmed.

## Cinema After Death / 24 December 2026

FUTURE-007 adds `/articles/cinema-after-death` and the complete English edition `/en/articles/cinema-after-death` to the existing FUTURE rubric. It is the owner-selected homepage feature. Both editions use `content/911-cinema-after-death.json`. The original 12 editorial sources are followed by additional photo credits and references to film production materials. The article includes bounded scenarios, labelled conceptual images, archival photographs and linked third-party previews. No player is embedded. See `FUTURE_ROADMAP.md` for the Research Kit decision, `VISUAL_SYSTEM.md` for the photographic layouts and `STATE_AND_HANDOFF.md` for verified release status.
