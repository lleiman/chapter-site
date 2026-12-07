# GENERATIVE AUDIO — редакционная программа LEIMAN LAB
Версия 1.0 · 2026-12-08 · internal planning / release candidate
Owner: Leo Leiman. Метод SONIC RITUAL — авторская рабочая методология, не научно валидированный протокол и не официальный Suno skill.

## Миссия
Исследовать генеративную музыку как дисциплину музыкальной режиссуры: от одного трека к альбомам, кино, звуковому дизайну и системам восприятия. Объединять личный производственный опыт, подтвержденные возможности инструментов, проверяемые эксперименты и практические продукты. Не обещать безупречный результат, точное исполнение текстовой партитуры или объективное качество без проверки аудио.

## Карта выпусков
Порядок утвержден; даты каждого выпуска определяются после подготовки и проверки материалов. RU/EN, PAPER v2, уникальный slug, оригинальный звук при наличии, проверяемые источники и SEO. Дополнительные языки — после редакционной проверки. Сначала выпустить GA-001, затем GA-002/003, затем остальные.
| ID | RU / EN | Предлагаемый slug | Поисковый интент и практический результат | Статус |
|---|---|---|---|---|
| GA-001 | SONIC RITUAL: как создавать музыку в Suno / The Architecture of AI Music Composition | suno-sonic-ritual | Промпты для Suno, музыкальная режиссура; PDF AI skill, SKILL.md, конструктор и два музыкальных кейса | release candidate 08.12.2026; RU/EN, PDF/Markdown and builder included; awaiting live verification |
| GA-002 | Как создать концептуальный альбом в Suno / Building a Concept Album in Suno | suno-concept-album | Музыкальная библия, идентичность, треклист и альбомный шаблон | planned |
| GA-003 | Как создавать саундтреки для кино с ИИ / AI Soundtracks for Film | ai-film-soundtracks | Cue sheet, точки акцентов, stems, диалоги, монтаж и кейс BADMAN при наличии разрешенных файлов | planned |
| GA-004 | Психология музыкального восприятия / Psychology of Music Perception | music-perception-psychology | Научная литература, эмоциональное восприятие, воспроизводимый listening test | planned |
| GA-005 | Как создать узнаваемую музыкальную идентичность / Building a Sonic Identity | ai-sonic-identity | Мотив, тембр, Persona, проверка согласованности треков | planned |
| GA-006 | Политональность и полиритмия / Polytonality and Polyrhythm in AI Music | ai-music-polytonality-polyrhythm | Гармонические эксперименты; транскрипция и проверка вместо утверждений о точности | planned |
| GA-007 | Генеративный саунд-дизайн / Generative Sound Design | generative-sound-design | Звуковые текстуры, переходы, эффекты и библиотека оригинальных звуков | planned |
| GA-008 | Как соединить живой вокал и ИИ-музыку / Combining Live Vocals and AI Music | live-vocals-ai-music | Запись, аранжировка, редактирование, согласие и права | planned |
| GA-009 | Сведение и мастеринг музыки из Suno / Mixing and Mastering Suno Music | suno-mixing-mastering | Разбор stems, баланс, loudness по ТЗ, артефакты и проверка экспорта | planned |
| GA-010 | Как зарабатывать на генеративной музыке / The Economics of AI Music | ai-music-business | Лицензии, рынки и кейсы с проверенными затратами, без обещаний заработка | planned |

## GA-001 release specification
- Candidate rubric slug generative-audio; add bilingual entry to content/rubrics.json after reviewing server navigation/rubric logic. story: GENERATIVE AUDIO. Canonical /articles/suno-sonic-ritual and /en/articles/suno-sonic-ritual. Number GA-001.
- Editorial title RU: SONIC RITUAL. Как создавать музыку в Suno: от промпта до альбома и саундтрека. EN: SONIC RITUAL: The Architecture of AI Music Composition. Avoid unsupported superlative claims; publish as author's method, not comparative benchmark.
- Required downloadable resource: SONIC-RITUAL-AI-SKILL-RU.pdf, accessible searchable text, plus SKILL.md, EN localization recommended before bilingual release. PDF v1.0 created and render-checked in chat 08.12.2026. It is NOT yet present in public/files. Do not link sandbox or restricted Drive locations on public pages. Upload binary to public/files, verify HTTP 200/content type/download and article resource attribution. Resource block per README.
- Skill contract: separate Lyrics / Text (section directives in square brackets and lyrics in requested language), Style of Music (single dense English paragraph); optional Exclude Styles separate. Brief, nine dimensions, core motif, structure, iteration log, evaluation and audio rights. Exact timing, BPM and notes require DAW/MIDI/audio verification.
- Interactive Research Kit: online and self-contained downloadable HTML with one source, accessible labels, copy buttons and offline operation; mode song/album/film, inputs for sonic core, instruments, voice, harmony, pulse, space and arc; generated two prompt fields and Exclude. Versioned, no API keys, no claim controls directly change actual audio. Use existing Research Kit standard; reuse runtime where applicable. Add schematic drama map clearly labeled as intent, not measured waveform. Pending implementation/release.
- Cases: operetta and BADMAN / What Will You Become only. Both original files are in the author's local Downloads folder according to the author. Upload and verify audio before claiming playback; album workflow remains general. Reconstructed prompts must be labeled.
- SEO: primary intent "как создавать музыку в Suno"; supporting "промпты для Suno", "создать альбом в Suno", "музыка для кино ИИ". OG cover PAPER v2, locale-specific text, 1200x630; no faux measurement graphics. Article references source and updated date.
- VC adaptation: firsthand voice, useful prompts, actual listening examples if verified, download benefit near lead, canonical article with UTM only after live release. Planned URL https://leimanlab.com/articles/suno-sonic-ritual?utm_source=vc&utm_medium=referral&utm_campaign=suno-sonic-ritual&utm_content=vc-post-01. TG link same campaign, source telegram, medium messenger, content tg-post-01. Do not mark as published until external publication confirmed.

## Source verification (08.12.2026)
Official Suno help: Creative Sliders https://help.suno.com/en/articles/6141377 ; Personas https://help.suno.com/en/articles/3484161 (including public/private setting); Studio 2.0 https://help.suno.com/en/articles/13670529 (Premier and Platinum as documented 23 Nov 2026); commercial rights https://help.suno.com/en/articles/9601665 ; copyright https://help.suno.com/en/articles/2746945 . Commercial permission is not copyright protection; verify generation/download plan, rights, terms and distributor rules at release.

## Standard for all issues
Read AGENTS.md, SITE_MAP, EDITORIAL_RULES, VISUAL_SYSTEM, DISTRIBUTION_RULES, DEPLOY and RESEARCH_KIT. Preserve /data. No scientific claims from uncontrolled subjective tests. Record model/date/prompts/settings, generated variants and listening conditions. Distinguish actual recordings and planned examples. Reusable tools should be offline capable; PDF/skill versioned. For distribution use verified canonical and UTM; for every release validate npm run check, npm test, relevant distribution/build checks, deployment SHA, live RU/EN, rubric, home, OG, hreflang, sitemap, download, mobile/desktop. Record negative findings.

## 2026-12-08 handoff
Active site confirmed https://leimanlab.com; Railway journal-web source lleiman/chapter-site branch leiman-lab-journal root /leiman-lab-journal, volume /data. Read AGENTS, site map, editorial/visual/distribution/deploy/research-kit rules, MAO roadmap, rubrics and initial server source. Main site lists 18 publications and no Generative Audio rubric at time of check. This is a documentation-only change: no runtime, public article, rubric, files or /data modified; local npm suite not run, live article and audio not verified. Next: stage article, skill assets and interactive kit in a testable checkout, validate and release together. Keep status honest.

## 2026-12-08 release package
RU original PDF, Markdown and HTML transferred byte-identically (Git object SHA verified against local originals); EN PDF and Markdown translated and PDF layout inspected; EN HTML localized from the original builder. Bilingual article, new rubric, covers, sitemap entries and interactive iframe included. Real public RadiOM page checked; original BADMAN and opera recordings are not attached and prompts explicitly marked as reconstructions. Source links checked. Full npm test/check cannot be run in connector-only session; add release smoke assertions and verify deployment/URLs. No changes to persistent `/data` or existing article records. VC campaign remains planned until published.

## 2026-12-08 GA-001 update
Five bilingual conceptual figures, field-level instructions in article and both offline/online builder versions (v1.1), four listening annotations. RadiOM MP3 endpoint identified from deployed service source; browser playback not yet verified. BADMAN original 95-second recording known but bytes unavailable; opera and Fracture remain project prompts. No fabricated tracks. Preserve paragraph indices and /data. Full npm/browser checks outstanding.

## 2026-12-08 / author correction
Only two compositions in GA-001: operetta and BADMAN. Removed the other listening examples and the fictional album track from the public article, builder presets and Markdown skill. Preserved original paragraph indices using non-rendering retired blocks; no changes to /data. PDF v1.0 remains an archival download pending regeneration. Local Downloads is unavailable in this chat environment; both source recordings still need ingestion and playback verification.

## 2026-12-08 / original audio received
Author uploaded Absence in the Void (260.040 s, MP3 stereo 48 kHz, 6,035,917 bytes) and BADMAN — What Will You Become (Narrated Cut 1_35) (95.184 s, MP3 stereo 48 kHz, 2,197,185 bytes). Source byte identity checked using Git blob hashes; Absence stored as three exact binary parts, joined at delivery; no transcoding. Same-origin HTML5 audio players and range-aware GET/HEAD routes for both locales. No other recordings published in GA-001. Prompts remain labeled reconstructions. Playback/browser and npm suite pending live verification; PDF still archival v1.0.


## 2026-12-08 / multilingual editorial follow-up
Moved PDF/Markdown resource blocks to the end of both original editions, preserving legacy paragraph indices with retired placeholders. Added explicitly condensed ES, PT-BR, JA, HI and ID editions with localized title, SEO and source notes; the original two audio players, six reconstructed English prompt blocks and English builder/downloads are retained. The additional language editions disclose the RU/EN-only builder and skills; the shared English cover is reused. Added language navigation to GA-001 and excluded unrelated AI Index embeds and cross-links from its international view. Existing persistent data and original audio untouched. Content invariants checked in connector (two recordings, six prompts, final two download blocks per locale). Local checkout unavailable (DNS), npm suite, browser checks, /data override inspection and live verification outstanding. VC copy not published.
