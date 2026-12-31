# LEIMAN LAB — Serial Editorial System / Telegram
v1.0 · 2026-12-12 · owner Leo Leiman · pilot, not publication
Companion to EDITORIAL_RULES, TELEGRAM_POSTS, RESEARCH_WRITING_AND_TELEGRAM, DISTRIBUTION_RULES, VISUAL_SYSTEM and LIVING_KNOWLEDGE_DESIGN_GUIDE. Existing article announcements retain their compact one-link OG format; the standalone native formats below are explicit exceptions (poll, graphic, audio, text, reply). No new site rubric slugs just for Telegram formats.

## Narrative
The laboratory investigates how human perception, agency, creativity and physical form evolve alongside technology. Each research program is a continuing story, not a feed of unrelated AI news. Telegram = open notebook and audience participation; journal = durable full evidence and visual essays; tools = reusable practical artifacts; VC and other platforms = adapted distribution. The owner remains the author; never invent first-person observations, project results, client data or endorsements.

Maintain three independent axes: research program (FUTURE, MAO, LOCAL AI, GENERATIVE AUDIO, REGULATION, AI INDEX, SECURITY, SEO/DISTRIBUTION, INCOME INTELLIGENCE, Prediction OS etc., derive actual list from roadmaps), story arc (season/question), format. Stable program issue IDs stay unchanged; Telegram episodes have separate IDs e.g. TG-S01-E01. Each episode can reference canonical existing issue IDs; never renumber articles. Use recurring format labels without overbranding every sentence. Standalone comprehension plus explicit continuity where relevant. Each open question, poll or forecast has an owner, due date, resolution and link to previous episode. A canceled experiment gets an explicit update, not silent disappearance.

## Formats
| Format | Contract | Pilot cadence |
|---|---|---|
| ABSURD / Absurd Intelligence | Verified strange fact plus dry observation; fact separated from satire; no unverified celebrity anecdote | 1/week |
| BLIND TEST | Controlled comparison, masked labels, provenance and next-day reveal; preference versus accuracy distinguished | 1/week |
| HUMAN TEST | Brief cognitive demonstration, answer and limits; not diagnosis or representative research | 1/week |
| BET / Prediction Club | Timestamped probability poll, resolution criterion, source and deadline; no money or wagering | 1/week |
| DATA PLAY / Guess the Graph | Native visual/quiz, explicit units/data provenance; reveal and interactive extension | 1/week |
| FIELD NOTES / LAB NOTES | Real artifact, prototype, question or observation approved by author; redact clients | 1/week |
| VISUAL ESSAYS | Original question + data + interactive exploration + methodology + limits; The Pudding and Distill as principles, not style copies | 2/month target, subject to readiness |
| SIGNAL | Verified consequential current event + mechanism + uncertainty | event-driven |
| RADAR | Useful tools, repos or research with verified access/license | optional |
| PAPER CLUB | One paper, study population, method and limitations | optional |
| INCOME DESK | Existing verified grants/competition/opportunity feed, not new duplicate pipeline | weekly existing slot |
| THE QUESTION / WHAT IF | Thought experiment with assumptions, no forced engagement bait | optional |
| SPECIMEN | Curious artifact with provenance and rights | optional |
| FAILED EXPERIMENTS | Real failures with methods and correction | event-driven |
| OPEN LAB | Audience chooses feasible next experiment; publish follow-through | monthly |
| LAB CARTOONS / SATIRE / FUTURE ARCHAEOLOGY | Original editorial cartoons or fictional future archive explicitly labelled satire/fiction | optional |
| DEVIL'S ADVOCATE / MUSEUM OF IDEAS | Steelman alternative or documented historical idea | optional |
| SUNDAY | Culture, music, art, reading and weekly narrative recap | weekly |
| AI ZOO | Optional metaphorical taxonomy of systems and behavior; no anthropomorphic claims or personal insults | reserve |
| PEER REVIEWER №2 | Optional recurring marginal note, red editorial stamp; clearly fictional persona, not actual peer review | reserve |

Start with six core formats + Sunday recap; retain existing journal announcements and weekly opportunities. No forced 2 posts/day: pilot 1 native post/day, at most 2 with existing publication/reveal; one main action per post, not multiple polls. Keep reactive news slot flexible. Target mix over a month: research 30%, participation 25%, tools 20%, author practice 15%, humor 10%; classify primary intent once, treat mix as hypothesis not quota.

## Season architecture
S01 / Как мы понимаем мир (14 Dec–10 Jan target): FUTURE-001 as anchor; W1 understanding vs recognition, W2 creativity/listening (GENERATIVE AUDIO), W3 delegation/local control (LOCAL AI/REGULATION), W4 prediction and calibration (Prediction OS/FUTURE). Close the season with a visual essay and what changed our minds. Existing program roadmaps remain authoritative, not overwritten by this season. Future season backlog: S02 / Кто принимает решения; S03 / Как создаётся форма (MAO + art + production); S04 / Экономика воображения (AI INDEX, production, INCOME). No speculative publication status.

A series registry should include season_id, episode_id, format, program, canonical_issue_ids, question, previous_ids, next_ids, status, owner, target_at, timezone, poll specification, asset refs and rights, source URLs and checked_at, outcome due_at and criteria, actual message_id/url/published_at, result and limitations. Keep registry in internal docs or authenticated editor; public repo is not confidential. No secrets or participant-level data. IDs immutable; reschedule by changing target_at, preserve actual date. State draft → fact_checked → approved → scheduled → published → resolved/archived; blocked and canceled explicit. Only publisher confirms actual status.

## Editorial and visual rules
Humor: dry understatement, science/technology rituals, own work; clearly label fictional documents, no humiliation, fabricated quotes, viral screenshots as sole evidence, diagnosis or confusion between parody and fact. The Amodei horse screenshot is an editorial lead, not proof; do not publish until primary interview and context verified. Use warm paper #F2F0E9, ink #181817, red #B32434; typographic graph, one accent, readable units/legend, mobile contrast and alt description. Native quiz does not need an article link; canonical journal links use shared UTM standard with unique placement IDs (telegram/messenger); internal navigation and external primary sources untagged. No filler links or per-post donation solicitations; existing shared research fund only when context warrants it. RU Telegram first; journal RU/EN complete editions per rules, other locales after review. No confidential audio/images/client assets.

## Visual essay process
Reference The Pudding (question, exploration, reveal), Distill (mechanism and manipulation), Our World in Data (methods and provenance), Metaculus (resolution and calibration), xkcd/New Yorker (economy of humor). Never copy assets. Research brief → source/data dictionary and rights → preregister question and method as appropriate → low-fi interaction → mobile/accessibility check → editorial review → full bilingual publication → repeatable versioned kit/offline export if useful → distribution and follow-up. First candidate VE-001: 'Что мы называем пониманием?' compare text and diagram with equivalent information, distinct learning/transfer/confidence tasks; label pilot as exploratory, opt-in consent and ethics review before research data collection. Telegram votes alone are self-selected, not empirical evidence of comparative effectiveness.

## Measurement
At 24h/7d/30d record actual views, reactions, forwards, comments, poll votes, reveal views; where available, reach and subscriber changes. Normalize by views, same age/time and format; votes/views is approximate, not unique participation. Existing SEO Radar/Distribution Engine tracks tagged visits, reading and downloads separately; no manufactured data, no reset of /data. Baseline prior 10–20 comparable posts if access; otherwise mark unavailable. Weekly editorial review: open loops, missed reveals, strongest and weakest formats, production cost, audience quality, corrections. At 4 weeks adjust cadence on observed results, no invented target benchmarks. 
## Handoff
2026-12-12: first set in TELEGRAM_S01_LAUNCH_PACK.md and implementation brief CODEX_TELEGRAM_SCHEDULER.md. Draft PR only; no publishing/scheduling/deployment, no Telegram admin or metrics access verified. Existing public site and FUTURE article inspected via web (cached 2 days); Railway live head and persistent overrides not verified; do not merge/deploy from this check alone.
