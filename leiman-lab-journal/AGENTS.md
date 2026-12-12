# AGENTS.md — LEIMAN LAB JOURNAL
Updated 2026-12-01. Scope: this directory and descendants. Entry point for any AI agent or human maintaining this project. Living internal handoff.
## Read in order
1. [docs/SITE_MAP.md](docs/SITE_MAP.md): editorial and product map, ownership boundaries.
2. [docs/EDITORIAL_RULES.md](docs/EDITORIAL_RULES.md): writing and verification.
3. [docs/MAO_ROADMAP.md](docs/MAO_ROADMAP.md): MAO issues, hypotheses, experiments and status.
4. [docs/VISUAL_SYSTEM.md](docs/VISUAL_SYSTEM.md) — PAPER v2, обязательный светлый дизайн для всех статей; README.md, docs/DEPLOY.md. Historical docs/STATE_AND_HANDOFF.md may be stale.
5. Inspect relevant current source, live pages, branch head and active Railway deployment. If documentation conflicts with verified implementation, record the discrepancy and update it.
Before any UI, cover, article-layout or product-interface work, read [docs/LIVING_KNOWLEDGE_DESIGN_GUIDE.md](docs/LIVING_KNOWLEDGE_DESIGN_GUIDE.md) and its SVG examples. The owner-approved masthead supersedes the old boxed home hero; PAPER v2 remains mandatory. Preserve approved composition and document any deviation.
## Operating contract
- Canonical site https://leimanlab.com; repo lleiman/chapter-site, branch leiman-lab-journal, app root leiman-lab-journal/. Do not work on main or unrelated projects. Railway journal-web deploys this branch. Verify configuration before changes.
- All journal articles and editorial pages use the shared PAPER v2 theme (warm white background, dark type, red accent). Never add per-slug style rules. All RU/EN releases must pass `editorialPaperThemeTest` and live visual checks; see docs/VISUAL_SYSTEM.md. Product dashboards remain separately styled.
- Add article as numbered content/*.json with unique slug and issue; RU + translations.en in same file. Match current schema, check sources and dates, keep existing slugs stable. Distinguish corrections from new issues.
- Read content/rubrics.json and server.mjs routes before changing structure. Draft true is not private: direct URL can expose it. Keep internal instructions in docs/ outside public/ and content/. No credentials, sensitive participant data or secrets in Git or pages. Repo visibility is separate; verify access controls before adding confidential material.
- Git is baseline; Railway /data article/site overrides take precedence. Preserve user edits, engagement, comments and persistent state. Never clear them to make a release appear correct.
- Work on current head, use atomic commits, never force-push. Run npm ci where needed, npm run check and npm test from app root when possible. If not run, disclose. Verify actual deploy commit and live RU/EN, rubric, home, OG, canonical/hreflang, sitemap and relevant product routes. Never report publication from Git success alone.
- Editorial: distinguish evidence, interpretation, hypotheses and original results; verify citations, dates and populations; no invented metrics. Avoid universal claims and artificial hooks. Human-participant research requires consent, privacy and appropriate ethics review.
- After any meaningful change update affected docs and append dated status/next step to roadmap or handoff. Record blockers and tests not run. Use repo, not chat transcript, for continuity.

## Mandatory preflight — every task, every agent
Before any read-for-change, edit, publish, deploy, analytics or design task, read this file and the current required documentation; do not rely on memory or prior chat. Read docs/DISTRIBUTION_RULES.md for all releases and links. Check branch, live implementation and persistent overrides. Record which docs were read, checks performed, changes and unresolved blockers in the handoff/final report. Never claim a successful deploy without live verification. If a client cannot access the docs, stop before modifying production and report the missing access.

- Technical guard: `npm start` and `npm run check` invoke `scripts/preflight.mjs`; it validates presence of the contract, not human/agent comprehension. Run `npm run check` and `npm test` before deployment. For distribution changes run `npm run test:distribution` as well.

## Living Research / Research Kit
For each new research release, evaluate a reusable interactive HTML module and document the decision. Read `docs/RESEARCH_KIT.md` before building or editing such a module. Use a shared runtime and versioned data, keep offline export self-contained, preserve evidence dates and never imply original tests or compatibility without evidence. Rebuild and validate affected bundles when source data changes.

## LOCAL AI series
Before editing the LOCAL AI series, its tools, data or benchmarks, read `docs/LOCAL_AI_ROADMAP.md`. Maintain the issue map, source dates, capability evidence and protocol; use one living product and versioned snapshots. Treat target dates as plans, never as published status.

## GENERATIVE AUDIO series
Before editing GENERATIVE AUDIO, read `docs/GENERATIVE_AUDIO_ROADMAP.md` and `docs/RESEARCH_KIT.md`. Maintain the RU/EN article, source evidence dates, downloadable skill versions, online/offline tool parity and clearly labelled audio examples. Do not label unverified prompt reconstructions as actual generation logs.

## International publishing and distribution
Read `docs/INTERNATIONAL_INTELLIGENCE.md` and `docs/DISTRIBUTION_RULES.md` before multilingual or external distribution work. Journal locale editions must be complete translations of the approved source, retaining all authored sections, examples, numbers, limitations, citations and resources. Abridged adaptations are for external platforms only and must not be passed off as full site editions. Clearly label machine-assisted translations and the actual language of downloadable assets. Verify platform policy, authoring rules, seller eligibility and actual publication before tracking results; never automate prohibited posting. Use the shared Distribution Atlas and UTM generator, not a second service. Keep country and URL locale independent.

## Research support placement
Read docs/RESEARCH_FUND.md for fund-related changes. Keep a single restrained support block at the end of public articles, a short shared nav/footer link, and consistent links on tools; use shared fundLink, not per-article donation addresses or copy. Translation and ordinary publication stay free. Never imply funds received or enable a payment address without verified owner/network/eligibility and reconciliation. Maintain online/offline HTML kit parity and clear destination language; do not add internal UTM.

## REGULATION series
Read `docs/REGULATION_ROADMAP.md` before any regulation issue or tracker change. Verify current bill text, version and procedural status; distinguish proposed deadlines from binding law and company statements from independently verified compliance.

## Serial editorial calendar and Telegram
Before planning or publishing Telegram, visual essays or cross-program calendar changes, read [docs/SERIAL_EDITORIAL_SYSTEM.md](docs/SERIAL_EDITORIAL_SYSTEM.md), [docs/TELEGRAM_S01_LAUNCH_PACK.md](docs/TELEGRAM_S01_LAUNCH_PACK.md) and [docs/CODEX_TELEGRAM_SCHEDULER.md](docs/CODEX_TELEGRAM_SCHEDULER.md). Keep stable issue/episode IDs, season arcs, poll reveals and forecast resolution tasks; reconcile existing roadmaps and actual deployment. Native standalone formats are exceptions to article-announcement OG rules. Draft schedule is not publication; no autonomous production sending without explicit approval.

Рабочее место, статусы, календарь и передача полномочий отправки описаны в [EDITORIAL_CALENDAR.md](docs/EDITORIAL_CALENDAR.md).
