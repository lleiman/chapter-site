# Leo Leiman — author portfolio

Revised 2026-12-15. English personal portfolio at `/leo-leiman`, separate from the laboratory biography at `/about` and `/en/about`.

## Approved direction

The owner rejected the first dossier-like layout, requested research into directors and artists, and explicitly approved Cinema After Death as a close reference: https://www.altcinc.com/projects/cinema-after-death.html. The new implementation adopts the useful composition principles: large project frames, restrained type, project-level credits and few navigation choices. It does not reuse ALT imagery, logos, project names or copy.

One page has Work, About and Contact navigation. Direct anchors are `#work`, `#last-people`, `#adept`, `#upec`, `#badman`, `#about` and `#contact`. There are no separate Director, Producer and Actor pages. Following the owner's explicit request for new concept frames, The Last of Us visual study opens the work sequence, clearly labelled as development. Existing studio and producer work follows; the biography remains below the work.

## Structure and maintenance

- `content/leo-leiman.json`: public text, exact work roles, confirmed contact links and media paths. Private archive filenames and Drive identifiers are not included.
- `film-profile.mjs`: server-rendered portfolio and ProfilePage/Person structured data.
- `public/assets/editorial-paper.css`: shared `profile-*` component, replacing the previous dossier layout. Warm PAPER colors remain; the wide composition and typography belong to this page type. Journal article styles are unchanged.
- `public/assets/film-profile.js`: small progressive enhancement. Native video/audio and outgoing links work without JavaScript. JS adds play overlays, a click-loaded YouTube embed, single-player behavior and a keyboard-closeable still-image dialog. No autoplay on page load.
- `public/assets/leo-leiman/`: confirmed reel, three reel stills, public portrait, UPEC thumbnail, audio waveform and social image.
- `server.mjs`: existing profile route, canonical redirect and sitemap entry; MP4/WebM streaming for public assets now supports GET, HEAD and single byte ranges. Video realpaths must remain inside public/assets. Existing audio serving is unchanged.
- `scripts/build-film-profile-assets.mjs`: reproduces the social image from the committed reel poster and the 400-bin RMS waveform from the committed BADMAN audio. Requires Sharp and ffmpeg; these generated assets are committed, not rebuilt at runtime.
- `scripts/build-film-profile-preview.mjs`: exports the real public SSR result into an autonomous HTML file. Public CSS/fonts, photos, native MP4/audio and one allowlisted enhancement script are embedded. Analytics and other executable scripts are removed. UPEC uses its embedded poster and an explicit external YouTube link in the offline file, because a local source film is not available. Media downloads are not duplicated in outgoing audio links. Size budget: 48 MiB, including both native films and the 12 concept frames.
- `public/files/leo-leiman-portfolio.pdf`: the older three-page PDF remains available at its existing URL, but its download CTA is disabled in this iteration. Its concept/research content does not represent the revised visual portfolio. Do not claim it was redesigned together with this page.

The website keeps native media controls as the fallback, loads no third-party player until a click, honors reduced-motion settings and exposes direct contact links. No contact form, tracking pixel, new analytics integration, invented email address or newsletter service has been added.

## Typography correction · 2026-12-15

The owner explicitly challenged the generic typography after the reference research. The earlier revision kept almost all roles in Inter and did not carry through the reference's sans/mono contrast. This is a scoped author-portfolio decision; Inter remains the journal typeface.

Live computed styles and the actual CSS cascade were inspected on the public reference sites on 2026-12-15:

| Reference | Verified typography |
|---|---|
| [Cinema After Death](https://www.altcinc.com/projects/cinema-after-death.html) | Main title: Arial/Helvetica/sans-serif, Regular 400, clamp(64px,10vw,152px), .96 line height, −.065em tracking. Chapter headings: system monospace, Regular 400, up to 54px, 1.08 line height, −.075em tracking. Prose: system monospace, 13px/1.7 desktop and 12px mobile. No @font-face in the five inspected page stylesheets. |
| [Ash Thorp Art](https://ashthorp.art/) | Arial/Helvetica/sans-serif Regular 400. Main title: clamp(56px,6vw,96px), 1.05 line height, −.025em tracking. Navigation 13px desktop/12px mobile; some metadata use Courier New. Earlier Georgia rules are overridden in the final cascade. |

Our implementation uses Arial Regular 400 for the name, BADMAN display title and contact invitation; IBM Plex Mono Regular 400 for project/chapter headings, prose, navigation and credits. IBM Plex Mono is our selected portable equivalent for the mono role, **not** the exact font detected on the reference. Project headings use clamp(2rem,3.8vw,3.375rem), 1.08 line height and −.04em tracking. Prose is 16px/1.75 with −.01em tracking; secondary labels are 12–14px. The reference's tiny labels and tightest mono tracking were not copied.

The unmodified complete IBM Plex Mono Regular WOFF2 is served locally from `public/assets/fonts/ibm-plex-mono-regular.woff2`, 49,248 bytes; SHA-256 `ba204497f16b6d334cee9d1e963a831b73e3a56e1d6300a8489d18df7214b350`. Official upstream: https://github.com/IBM/plex, `packages/plex-mono/fonts/complete/woff2/IBMPlexMono-Regular.woff2`. Full SIL Open Font License 1.1 accompanies it as `ibm-plex-mono-OFL.txt`. The standalone exporter embeds both the exact font and the full license in an inert template. No Google Fonts request is required. Arial uses installed Arial/Helvetica, then the platform sans fallback; its appearance therefore remains platform-dependent. Synthetic font weights are disabled within the profile component.

The separate typography comparison PNG is a specimen rendered from the actual Inter and IBM font files, not a browser screenshot. Reference-site browser inspection does not constitute browser acceptance of our page. The visual QA/release limitations below remain in force.

## The Last of Us / Last People · visual study

The owner requested generated cinema frames and previews using Cinema After Death's composition and low, wide-angle portraits as a reference. The new study has twelve original generated frames in three movements: Breath (sea diver), Form (metal-mirror craftsman), Voice (oral-language keeper). All three characters are fictional visual casting. They are not named subjects from the separate documentary research catalogue, and no participation, access, exact cultural status or unique-survivor claim is established by these images.

The 18 mm, 35 mm and 65 mm descriptions are generation/art-direction targets, not camera EXIF or verified lenses used by Ash Thorp. Frame aspect ratios are approximately 2.39:1. Original PNGs are 1938 or 1939 × 811; web derivatives preserve the entire frame and dimensions. `scripts/build-last-people-assets.mjs /path/to/masters` reproduces WebP encoding. No third-party reference imagery, music, voices or film clips are used as deliverable media.

`content/leo-leiman.json.featuredProject` owns the titles, captions, alt text, dimensions, status and media paths. `public/assets/last-people/frame-01.webp` through `frame-12.webp` form the gallery; `last-people-animatic.mp4` is the still-image animatic. Native playback is click-initiated. The gallery supports keyboard navigation and remains ordinary image links without JS. Its images retain their native proportions. The existing font system remains Arial Regular / IBM Plex Mono Regular.

The film is an explicitly labelled 70-second still-image animatic, not generated moving footage or a finished documentary. Eleven stills use a small digital scale change; frame 09 is held. The temporary sound design is an original synthetic composition without field recordings or speech. Public credits say Concept / Leo Leiman and disclose AI visual development, fictional characters, still-image animatic and original synthetic temp sound design. Original images, actual generation prompts, sequence data, audio and a reproducible render script accompany the separate production package. The package is not exposed through public site files.

The profile social card now derives from the featured study's poster. It shows the complete frame with PAPER typography; no face is cropped for the social card.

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
