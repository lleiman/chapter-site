# Leo Leiman — film profile

Prepared 2026-12-14. English personal portfolio at `/leo-leiman`; this is separate from the laboratory biography at `/about` and `/en/about`.

## Structure and maintenance

- Three main sections: profile, selected work, documentary development; contact is the footer.
- `content/leo-leiman.json`: public copy, credits, work links, research status, contact and asset paths. Keep changes editorially reviewed.
- `film-profile.mjs`: SSR component and ProfilePage/Person metadata.
- `server.mjs`: route, canonical redirect and sitemap entry. The shared locale resolver in `conversion-intelligence.mjs` recognizes this unprefixed English route for SEO, events and campaigns. The `profile` page type uses the shared PAPER theme and omits the laboratory navigation, support block and large footer.
- `public/assets/editorial-paper.css`: shared `profile-*` component. No per-slug stylesheet or alternate theme.
- `public/assets/leo-leiman/`: portrait, UPEC still and 1200 × 630 social layout.
- `public/files/leo-leiman-portfolio.pdf`: prepared and visually checked three-page English portfolio. Download CTA is rendered only when the real PDF exists.
- `scripts/build-film-profile-pdf.py`: reproducible three-page PDF source using the committed photos. Run with Python 3, reportlab and Liberation fonts installed in /usr/share/fonts/truetype/liberation. It writes public/files/leo-leiman-portfolio.pdf. The committed PDF was visually checked; no regeneration is required for deployment.
- `scripts/build-film-profile-preview.mjs`: export only the public SSR result, public photos/fonts/styles and PDF into a standalone HTML under 1 MB. It strips all scripts and analytics, embeds the approved public assets and retains working outbound links. Set `PROFILE_PREVIEW_ORIGIN` to a local instance; pass an absolute destination filename.
- `scripts/build-film-profile-assets.mjs`: rebuild the social image with `node scripts/build-film-profile-assets.mjs`. This composes the original portrait and exact typography; the source photograph remains unchanged.

The page works without JavaScript. Local fonts and photographs are served by this application. Work and contact links open their established public destinations. No newsletter, applicant or contact form is added.

## Public evidence and credit boundaries

| Material or claim | Source | Allowed use |
|---|---|---|
| Public portrait | https://adept.vision/uploads/team-leiman-full.jpg | Original 640 × 640 file, copied without facial editing; source caption identifies the ADEPT archive. Photographer credit is not known. |
| ADEPT affiliation | https://adept.vision/ | Co-founder; professional bio. |
| UPEC film | https://hub.skillout.pro/videos/fd8b1849-46d4-46c9-a749-064848c49104 | Leo Leiman: **Producer**. Director: **Kirill Pavlov**. Production: ADEPT; agency: Ailove. English title “Morning in the Big City” is a descriptive translation of “Утро большого города”. |
| UPEC watch link and still | https://www.youtube.com/watch?v=Y9wjN5D4rjc and https://i.ytimg.com/vi/Y9wjN5D4rjc/hqdefault.jpg | Thumbnail from the director's public upload, shown at a modest size with original aspect ratio. |
| Studio reel | https://adept.vision/uploads/showreel-hq.mp4 | Studio-level link. This does not establish personal credits for every project in the reel. |
| BADMAN sound experiment | https://leimanlab.com/en/articles/suno-sonic-ritual | Suno-assisted music direction and original 1:35 audio for a film project in development; no completed-film or festival claim. |
| Contact | https://leimanlab.com/about and https://t.me/leimanleo | Public personal Telegram. No inferred personal email. |
| Performance archive | https://www.instagram.com/leoleiman/ | Owner-supplied public archive link. Individual acting credits are not asserted. |

The Director · Producer · Actor positioning is owner-authored. No awards, audience figures, release dates, unsupported individual directing credits or invented clients are added.

`Probation` and `The Price of the View` are **working titles in early research**. Their proposed situations are concepts: neither protagonists nor access have been established. Preserve the section-level access disclosure and working-title/research status on each concept. Do not add sensitive participant information to this public JSON or repository.

## Scope and review

The owner requested a compact personal film page, so its smaller navigation intentionally differs from the laboratory's journal shell. PAPER v2 colors, local Inter, serif body copy, responsive layout and focus treatment remain shared. `/about`, runtime `/data/site.json`, article overrides and all product interfaces retain their existing behavior.

Required verification: `npm ci`, `npm run check`, `npm test`, `npm run test:distribution`. The existing smoke suite covers the new theme route, compact shell, producer/director attribution, research status, canonical redirect, sitemap, PDF content type and social image dimensions.

No merge or deploy is authorized before root review for this iteration. Production still uses commit `61fc20a8d36824ccb3ca40214564260f348af344`; Railway previously rejected deployment because the trial expired. Do not change billing or create another service as a workaround. Git readiness and a standalone preview do not mean the public URL has been published.

## Review limitations

The three-page PDF was visually checked during preparation; it has not yet been reviewed by the owner. Browser visual QA is **not completed**. The root agent stopped a managed sites-preview attempt after automatic approval review rejected it because it could expose repository source to himalayas.app without authorization. No alternate external preview host, new service or repository upload was used to bypass this rejection. Local HTTP assertions and the DOM/smoke suite do not establish visual correctness. A separate standalone public HTML preview contains only the approved public page, images, fonts and PDF, with no executable scripts, analytics, repository metadata or runtime state. It can be reviewed without uploading the repository.
