# Documentary cinema — Income Intelligence

Added 14 December 2026, Asia/Makassar. Public opportunities only; private concepts and participant information stay outside this repository.

## Product and source of truth

- RU: `/income-desk#documentary-radar`; EN: `/en/income-desk#documentary-radar`.
- Registry: `content/documentary-opportunities.json`; renderer and date policy: `documentary-radar.mjs`; progressive filters: `public/assets/documentary-radar.js`.
- API: `GET /api/income/documentary?kind=&stage=&status=&q=`. Same registry and date policy as the server-rendered page. The API accepts no applicant profile and changes no personal state.
- Initial review: 10 official-source programmes. Funding, paid labs, pitches/markets, commissioning and finished-film publication are distinct. No festival entry is presented as a production grant. Original prize, paid-job and monetary-grant indexes are unchanged.

## Evidence and admission rules

Each record carries bilingual title, summary, stage, eligibility, support/costs, required materials, next step, deadline note, source URLs and `checkedAt`. `stages` uses idea/development/production/post/complete. `kind` uses funding/lab/pitch/commissioning/distribution/festival. Never invent a grant amount where an organiser has not stated one; never count a participation fee as money available to the filmmaker.

`status` is open/rolling/upcoming/watchlist/closed/unverified. `upcoming` requires a confirmed opening date. Date-specific deadlines preserve source time zones and also show Bali time where useful. A future cycle without a confirmed date is watchlist. Do not extrapolate 2026 dates into 2027. `deadline` is null if there is no verified current call; historical dates belong in notes, not an active deadline field.

At response time, a passed deadline becomes closed. An open or rolling record checked more than 14 days ago becomes unverified. Reaching an announced opening date requires a new source check; the app does not automatically claim the call is open. The app does not silently rewrite source evidence or reset `checkedAt`. All applicant eligibility remains needs_review: a programme's global scope does not prove one applicant's eligibility. Residence, nationality, producer role, legal entity, academic enrollment and country of registration are distinct.

Whickers and MeetMarket are the initially confirmed dated calls. Pulitzer covers reporting expenses for short journalism, not a full feature budget. Project Space is a paid lab. Catapult has an announced January–February 2027 call; Sundance remains watchlist. NYT Op-Docs and The New Yorker are routes for publication/licensing, not shooting grants. The Guardian entry links a standing pitch guide; current commissioning capacity and budget remain unconfirmed.

## Monitoring and maintenance

The existing external task **Income Intelligence и AI Film Awards** was extended on 14 December 2026 to include this registry. Its daily 09:00 Asia/Makassar schedule was retained; next scheduled check is 15 December 2026, 09:00. This is a configured research task, not evidence that future updates or notifications have already succeeded.

For each run: read current repository instructions and this document, re-open the official application page and detailed eligibility rules, compare dates, format, territory, stage, fees, amounts and required footage. Preserve unsupported values as unknown. Update JSON and `checkedAt` only after actual source review; verify both languages and the derived API status. A fetch that merely returned HTTP 200 is not programme verification. Keep public data separate from the filmmaker's private shortlist and outreach.

This service provides an editorial registry, not an automatic scraper or an exhaustive worldwide grant feed. The existing six-hour index refresh still concerns its three provider APIs; it is not relabeled as documentary research.

## Release checks

Required documentation read: both AGENTS.md files, SITE_MAP, EDITORIAL_RULES, MAO_ROADMAP, VISUAL_SYSTEM, README, DEPLOY, LIVING_KNOWLEDGE_DESIGN_GUIDE and SVG examples, DISTRIBUTION_RULES, INTERNATIONAL_INTELLIGENCE, INCOME_INTELLIGENCE_RELEASE_001, INCOME_INTELLIGENCE_V02, INTERNATIONAL_SOURCES_AND_POLICIES.

Release target: existing `journal-web` in `leiman-lab-journal`, source branch `leiman-lab-journal`, app root `/leiman-lab-journal`. No new service, domain, credentials or volume migration. `/data` overrides, visitor events, briefs and indexed records are preserved. Check live-room inactivity before merging because an application restart ends an active room.

Run `npm ci`, `npm run check`, `npm test`, `npm run test:distribution`, then verify live RU/EN section, API filters, responsive UI, source links, canonical/hreflang/OG and health. Store verified deployment SHA and results in the handoff; a Git push alone is not a live release.

## Evidence update — 20 December 2026

Partial review: Project Space is open; Catapult Development has an announced 6 January–5 February 2027 cycle, not yet open. Added IBF Classic (project grant) and Beldocs (pitch market). Updated only records checked against organiser sources; retained all prior records and the last full-review date. IBF Classic uses an applicant-local deadline and Beldocs does not publish a closing clock; both are stored as date-only with explanatory notes. AI awards: BLOOM JPY prizes are not USD calculator inputs; AKOOL is a mixed award, excluded from confirmed cash calculations. Cash registry review dates refreshed for Runway, Cognizant and Twilio. Production remains on the 10 December deployment; draft changes are not a release. Full local npm checks unavailable because GitHub DNS resolution failed; require successful CI, live-room check and verified production deploy before reporting publication.

Additional same-day evidence: added Artdocfest/Riga as a pitch with competitive project grants (amount unconfirmed) and ADC 106th CapCut AI as a confirmed USD cash competition, not a grant. ADC category and general calendars disagree on time zone; preserve both and advise earlier submission. The cash renderer allowlist adds only the exact official host adcawards.org. No change to eligibility policy.

## 2026-12-28 — draft maintenance

Official programme pages reviewed; refresh 13 documentary review dates, clarify Guardian commissioning and the IBF 2027 country criteria, add Catapult Technology & Society as upcoming (not open). Sapporo deadline and noncash award corrected; AI Film Award finalists date revised. Preserve previous records and no applicant-specific eligibility claims. Production remains unchanged pending full release gate and verification of the merged head. Local GitHub DNS unavailable during this run; CI and live deployment must be checked before merging.
