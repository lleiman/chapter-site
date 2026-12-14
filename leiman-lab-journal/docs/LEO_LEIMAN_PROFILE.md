# Leo Leiman — author portfolio

Revised 2026-12-15. English personal portfolio at `/leo-leiman`, separate from the laboratory biography at `/about` and `/en/about`.

## Approved direction

The owner rejected the first dossier-like layout, requested research into directors and artists, and explicitly approved Cinema After Death as a close reference: https://www.altcinc.com/projects/cinema-after-death.html. The new implementation adopts the useful composition principles: large project frames, restrained type, project-level credits and few navigation choices. It does not reuse ALT imagery, logos, project names or copy.

One page has Work, About and Contact navigation. Direct anchors are `#work`, `#upec`, `#badman`, `#about` and `#contact`. There are no separate Director, Producer and Actor pages. The page presents existing work before the biography.

## Structure and maintenance

- `content/leo-leiman.json`: public text, exact work roles, confirmed contact links and media paths. Private archive filenames and Drive identifiers are not included.
- `film-profile.mjs`: server-rendered portfolio and ProfilePage/Person structured data.
- `public/assets/editorial-paper.css`: shared `profile-*` component, replacing the previous dossier layout. Warm PAPER colors remain; the wide composition and typography belong to this page type. Journal article styles are unchanged.
- `public/assets/film-profile.js`: small progressive enhancement. Native video/audio and outgoing links work without JavaScript. JS adds play overlays, a click-loaded YouTube embed, single-player behavior and a keyboard-closeable still-image dialog. No autoplay on page load.
- `public/assets/leo-leiman/`: confirmed reel, three reel stills, public portrait, UPEC thumbnail, audio waveform and social image.
- `server.mjs`: existing profile route, canonical redirect and sitemap entry; MP4/WebM streaming for public assets now supports GET, HEAD and single byte ranges. Video realpaths must remain inside public/assets. Existing audio serving is unchanged.
- `scripts/build-film-profile-assets.mjs`: reproduces the social image from the committed reel poster and the 400-bin RMS waveform from the committed BADMAN audio. Requires Sharp and ffmpeg; these generated assets are committed, not rebuilt at runtime.
- `scripts/build-film-profile-preview.mjs`: exports the real public SSR result into an autonomous HTML file. Public CSS/fonts, photos, native MP4/audio and one allowlisted enhancement script are embedded. Analytics and other executable scripts are removed. UPEC uses its embedded poster and an explicit external YouTube link in the offline file, because a local source film is not available. Media downloads are not duplicated in outgoing audio links. Size budget: 32 MiB.
- `public/files/leo-leiman-portfolio.pdf`: the older three-page PDF remains available at its existing URL, but its download CTA is disabled in this iteration. Its concept/research content does not represent the revised visual portfolio. Do not claim it was redesigned together with this page.

The website keeps native media controls as the fallback, loads no third-party player until a click, honors reduced-motion settings and exposes direct contact links. No contact form, tracking pixel, new analytics integration, invented email address or newsletter service has been added.

## Public evidence and credit boundaries

| Material or claim | Source | Use and boundary |
|---|---|---|
| Public portrait | https://adept.vision/uploads/team-leiman-full.jpg | Original 640 × 640 photograph; no facial edits. Source caption identifies the ADEPT archive; photographer is unknown. |
| ADEPT role | https://adept.vision/ | Co-founder / General Producer. This is a studio role, not individual directing credit for every shot in the reel. |
| ADEPT studio reel | https://adept.vision/uploads/showreel-hq.mp4 | Full 33.493-second public montage, transcoded to H.264/AAC at 1280 × 720 with faststart. All shots and audio are retained. Stored as adept-reel.mp4, 11,282,472 bytes. |
| Reel poster and two stills | Same reel | Forest poster at 26 s; fire still at 1.5 s; dragon eye at 20.5 s. Resized to 1600 × 900 without creative changes. Each is labelled as ADEPT studio work. |
| UPEC film and role | https://hub.skillout.pro/videos/fd8b1849-46d4-46c9-a749-064848c49104 | Leo Leiman: **Producer**. Director: **Kirill Pavlov**. Production: ADEPT Vision; agency: Ailove. The English title is a descriptive translation of «Утро большого города». |
| UPEC playback and still | https://www.youtube.com/watch?v=Y9wjN5D4rjc and https://i.ytimg.com/vi/Y9wjN5D4rjc/maxresdefault.jpg | 1280 × 720 thumbnail. The public case uses this YouTube video; no direct MP4 was found. Online embed has an always-visible external fallback link. |
| BADMAN sound study | https://leimanlab.com/en/articles/suno-sonic-ritual | Suno-assisted music direction; original 1:35 Narrated Cut for a film project in development. No finished-film or festival claim. The waveform is computed from the audio, not decorative invented data. |
| Contact | https://leimanlab.com/about and https://t.me/leimanleo | Established public personal Telegram. No inferred personal email. |
| Performance archive | https://www.instagram.com/leoleiman/ | Owner-supplied public link. Individual acting credits are not invented. |

The Director · Producer · Actor positioning is owner-authored. No awards, audience figures, release dates, unsupported personal directing credits or invented clients are added.

Some visually strong clips found in the shared archive lacked reliable personal credits. Those clips are excluded from the external portfolio; merely changing their heading to “studies” would not establish attribution. The earlier private documentary working concepts are not featured as completed work. Documentary development is summarized in one honest sentence in the biography and remains a separate research activity.

## Verification and release status

Required local gates: `npm run check`, `npm test`, `npm run test:distribution`, `git diff --check`. Dependency versions are unchanged from the prior successful `npm ci` on this branch.

- Smoke checks cover the route, canonical redirect, sitemap, unprefixed English locale, no laboratory chrome, actual media assets, attributed producer/director roles and the preserved legacy PDF.
- `tests/static-video.mjs` covers MP4/WebM MIME, streaming, HEAD, exact/open/suffix byte ranges, 416, large offsets, unsupported ranges, path containment, cancellation and existing audio behavior.
- Native and iframe players stop before another player starts. The embed can be closed. Progressive enhancements have been reviewed in source; this is not a claim of browser playback verification.
- Browser visual QA remains **incomplete**. Automatic approval review previously rejected the managed-preview follow-up because it could expose repository source to himalayas.app without authorization. That attempt was stopped. No alternate host, private repository upload or alternative browser-automation path was used to bypass the rejection.
- Railway previously rejected deployment because its trial expired. A fresh read-only service check on this revision still showed the last successful December 10 deployment at `61fc20a8d36824ccb3ca40214564260f348af344`. The live `/leo-leiman` path returned 404. No billing, service, domain, volume or runtime override was changed.

Keep the PR in Draft until visual acceptance and a permitted production release are possible. An autonomous HTML deliverable and passing HTTP assertions do not mean the production URL is live. `/about`, article overrides, `/data`, documentary radar and the remaining journal features retain their existing behavior.
