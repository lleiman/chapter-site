# AI Index / December 2026 — release candidate
Date: 2026-12-02. Status: candidate branch, NOT published. Base 3d6ed81c2145a10bf5fb00b9064319f02b3b3efa.

Preflight: AGENTS.md, SITE_MAP.md, EDITORIAL_RULES.md, MAO_ROADMAP.md, VISUAL_SYSTEM.md, DEPLOY.md, DISTRIBUTION_RULES.md, README.md, rubrics and current article/index/server source read. Production /ai-index and November article opened; Railway journal-web source confirmed in preceding preflight. No /data changes. Exact runtime overrides not inspected; new article has a unique slug.

Changes: new RU/EN article 905 (AI INDEX / 002), two paper SVG covers; catalogue adds 15 entries to existing 23, preserving original cards. Access classification flags are conservative: free-api is a particular hosted route; open-weights, self-host and local are separate; local means documented route or candidate, not lab hardware verification. Unknown old access flags remain explicit. Current recommendations point to new models; old external benchmark snapshot remains dated. SEO metadata and sitemap date updated. VC draft and planned UTM links below. Sources checked 2026-12-02, no new independent tests. Not exhaustive, no automated ingestion or price monitoring added. Existing weekly AI Index audit should be extended rather than duplicated.

Release gate: local git clone failed DNS; npm install/check/test, visual checks and production verification NOT performed. Run npm run check, npm test, npm run test:distribution and validate new RU/EN, OG PNG, filters and data preservation before merging. Do not publish VC until canonical page passes checks. Register planned/actual placements in SEO Radar after release.

## VC draft (planned; not posted)

# Какую нейросеть для чего использовать в 2026 году: новый обзор

Месяц назад я собрал AI Index — карту нейросетей по рабочим задачам. За четыре недели вышли Claude Fable 5.2, GPT-6.2 Astra и Sol, Gemini 4 Neon, Inkling 2 Mini и Amazon Ergo. На этот раз меня интересует не только смена лидеров рейтинга. Я хочу понять, за какие инструменты действительно нужно платить и какие операции можно перенести на собственное оборудование.

## Что изменилось

9 ноября Anthropic представила Fable 5.2; 17 ноября OpenAI выпустила Astra и Sol, Microsoft — MAI Image 2.7; 18 ноября Google объявила Gemini 4 Neon. 20 ноября вышла Inkling 2 Mini с открытыми весами и лицензией Apache 2.0. 30 ноября Mistral представила Clipstral для поиска по тексту, изображениям и видео. 1 декабря Amazon выпустила Ergo-1.0 с возможностью самостоятельного размещения. Источники: https://www.anthropic.com/claude-fable-and-mythos-5-2, https://help.openai.com/en/articles/9624314-model-release-notes, https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/, https://thinkingmachines.ai/model-card/inkling-2-mini/, https://mistral.ai/news/mistral-multimodal-embed/, https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html.

## Как выбирать

Для исследований сравнивайте Fable, Astra и Neon на одинаковых источниках; для типового кода и редакторской работы начните с более экономичного Sol. Для точных правок изображений стоит испытать MAI Image 2.7. В видео сравнивайте пригодную секунду, а не стоимость одной генерации. Эти варианты — кандидаты для тестов, а не результаты моих измерений.

## Какие нейросети бесплатные

У OpenRouter есть бесплатные маршруты Nemotron 3 Ultra, ERNIE 5.5 Flash Preview и Nemotron 3.5 Super VL. Бесплатный API может иметь лимиты и не гарантирует доступ к весам. Список: https://openrouter.ai/collections/free-models.

## Что можно запускать локально

Начните с Gemma 4 E4B, Qwen 3.5 4B или DeepSeek-R1 7B в Ollama (https://ollama.com/library). Для изображений — FLUX.1 Schnell (https://huggingface.co/black-forest-labs/FLUX.1-schnell), видео — Wan 2.2 TI2V-5B (https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B), расшифровки речи — Whisper (https://github.com/openai/whisper). Открытые веса не делают вычисления бесплатными: оборудование, память, лицензии и скорость важны.

## Сколько стоит пригодный результат

Если генерация стоит $0,10, а подходит одна из пяти попыток, ожидаемая стоимость пригодного результата — $0,50 до учёта труда (при постоянной вероятности успеха). Поэтому выбор инструмента имеет смысл проверять на своих задачах.

В декабрьском AI Index я разделил доступ по типам: бесплатные API, открытые веса, локальные модели и облачные сервисы. В каталоге есть сравнение и калькулятор, а в статье — первоисточники и ограничения. Собственных сравнительных тестов ещё нет.

Полный обзор: https://leimanlab.com/articles/ai-index-december-2026?utm_source=vc&utm_medium=referral&utm_campaign=ai-index-december-2026&utm_content=vc-post-01

Интерактивный каталог: https://leimanlab.com/ai-index?utm_source=vc&utm_medium=referral&utm_campaign=ai-index-december-2026&utm_content=vc-catalog-01

## 2026-12-02 — CI remediation
Initial PR checks passed npm run check but failed tests/international-sources.mjs:70 (UK outage expected 503, actual 200). Root cause: module-wide cache reused across separate factory instances with different fetchers. Both UK tenders and US grants now scope cache/rate limits per provider instance; production singleton behavior is preserved. Strengthened outage regression tests to use the same search/client with a distinct instance, and added December article and catalogue smoke checks. CI and deployment status pending at time of commit; no production state touched.

Second CI run: international source outage tests passed. Next failure in tests/bounty-search.mjs:72 was the same module-global cache defect in funded-grants.mjs. Scoped funded grant radar and active Himalayas income engine state per factory; regression tests reuse the same query/client across separate instances. Retired GitHub bounty finder is not wired into the active server and was left unchanged. New CI pending.

Third CI run (89d0ac9): provider and cash-award unit tests pass. Integration failed because a fixed five-award expectation included Higgsfield (deadline Nov 26) and HeyGen (deadline Dec 1), both expired on Dec 2. Corrected integration expectations to compare the live shortlist with currently valid records, verify IDs, dates and rendered rows; production expiration rules and archived records unchanged. Next CI pending.

Fourth CI run: cash prize integration passed. Subsequent eligibility assertion was case-sensitive despite the actual disclaimer containing the required warning. Corrected assertion to verify the substantive full warning case-insensitively. No production eligibility behavior changed.

Fifth CI run: all Income Intelligence routes passed. Found double-escaped regex in article translation and paper-theme checks, so actual article filenames were never matched. Fixed both patterns; explicit legacy RU-only null-protocol exception matches existing sitemap contract. Editor rubric assertion now checks actual configured slugs (six, not four). No editorial records deleted or changed.
