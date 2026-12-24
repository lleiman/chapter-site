# Editorial visual intelligence / archive audit
2026-12-10 · Candidate v0.2. Design: PAPER v2, native SVG, shared registry, no extra dependencies. Use only where the reader gains understanding: a mechanism, quantified relationship, comparison, dependency or manipulable model. Never fabricate measured values or add decoration to meet a quota. All figures additive by stable article slug and matching section headings; don't modify article text, override files, comments, dates, SEO metadata or prior resources. RU and EN matching sections use same geometry and translated labels. Other locales are not given mismatched English figures. Review them separately if the target articles acquire additional locale editions.
## Catalogue audit (19 Russian works, 18 English editions listed)
| Work | Decision |
|---|---|
| FUTURE-001 | Add dependency map with expandable nodes, explicitly a generic illustrative argument, not an actual proof. |
| MAO-002 | Existing interactive pump model, verified present in public EN article; deployment afa09c3f1dc274ab7084cbac118376ed44a6232f succeeded. |
| MAO-001 | Retain existing pilot design figure. |
| SEO-002 | Add two distinct count charts; inspection vs search rows, no fictitious conversion funnel. Snapshot dates Nov 30/Dec 1. |
| SEO-001 | Retain existing five-stage diagram, no duplicate. |
| 013 Security time gap | Add interactive hypothetical timeline, max(0,t_p−t_a). |
| 009 Income Intelligence | Add proposed weighted model, hard eligibility gate and uncertainty labels; not a probability. |
| 008 AI film competitions | Add same-scale break-even probability comparison from section 06; no current eligibility or prize claims. Existing external calculator remains canonical. |
| 006 Attention economy | Add illustrative Pareto survival curves, explicitly defined convention, not reconstructed creator income data; retain five-state editorial framework. |
| 007 Half-life of novelty | Add three independent hypothetical decay curves, adjustable time constants. |
| 005 AI Index | Retain existing task navigator and cost tool. |
| 905 December AI Index | Retain existing research kit; no parallel model catalogue. |
| 906 Local AI | Retain existing compatibility kit; no invented hardware benchmarks. |
| 019 SONIC RITUAL | Retain existing builder and diagrams; no unmeasured waveform. |
| 003 Human Voice | Retain six before/after editorial examples as primary visual method. |
| 002 Warhound | Retain existing announcement/evidence comparison; no speculative engineering diagram. |
| 001 Black October | Retain existing incident role-of-AI comparison. |
| 004 After Black October | Retain special longform report layout; separate detailed visual audit needed before altering its independent paper template. |
| 012 NULL | Fiction/graphic episode; do not inject scientific charts. |
## Implementation and verification
editorial-visuals.mjs renders five native SVG figures (one includes native disclosure nodes) and two standalone HTML simulations. Same file for online and existing tracked download. No API requests, no CDN, no new packages. Section heading matches rather than paragraph indexes preserve annotations and editorial overrides. Use exact heading or numbered section verified in public editions. Registry not a per-slug theme. Simulation controls are keyboard accessible; actual browser QA pending. Added smoke assertions for 14 RU/EN pages and both online/offline bundles.
Preflight: both AGENTS, SITE_MAP, EDITORIAL_RULES, MAO_ROADMAP, VISUAL_SYSTEM, README, DEPLOY, LIVING_KNOWLEDGE_DESIGN_GUIDE, DISTRIBUTION_RULES, RESEARCH_KIT, INTERNATIONAL_INTELLIGENCE, LOCAL_AI_ROADMAP, GENERATIVE_AUDIO_ROADMAP and rubrics fetched; production branch/server source, public home/catalogue and relevant public section content read. Existing paper and public article overrides not modified; cannot inspect private override file contents from this session, therefore verify actual live placements after deploy. Existing NEURO draft #19 untouched. No independent revalidation of older article claims; new graphics express the articles' stated values/models, not fresh data. No local npm/browser run in connector session; require CI, review mobile/desktop and keyboard, live RU/EN, links/downloads and deployment SHA before declaring complete.

## 14.12.2026 · Ревизия архива

Проверено 20 выпусков в 69 языковых версиях. Обновлены иллюстрации 001–009, 012, 013, 019, 900–903, 905 и 906. Для исходных утверждённых работ FUTURE и REGULATION дополнительных вариантов не создавали. Локализованный текст карточек выводит HTML. Старые файлы доступны по прежним адресам.

Общий рендер `editorial-visuals.mjs` оставляет подписи, данные и единицы в разметке. Модуль `public/assets/editorial-figures.js` добавляет подсветку зависимостей FUTURE, перемещение указателя на кривых Парето и однократное появление рисунков. В SONIC RITUAL четыре схемы с подписями и иллюстративная партитура, без подмены измерений. Схемы длинного отчёта 004 в узкой колонке можно прокручивать с клавиатуры. Встроенные HTML-модели полураспада, временного разрыва и MAO сообщают высоту только для своих фреймов. Отдельные файлы продолжают работать без подключения. Проверять статичное состояние, клавиатуру, а также `prefers-reduced-motion`.

Контроль в `npm test` включает `tests/editorial-figures.mjs` и проверки обложек и PNG в `tests/smoke.mjs`. Для приёмки в браузере пройти архив с шириной окна 320, 390, 1060 и 1440 px, измерить центр и шаг эллипсов при вращении, проверить паузу, переносы подписей, крайние положения шкал и отсутствие вложенной вертикальной прокрутки.

## 24.12.2026 · Кино после смерти / визуальная редакция

FUTURE-007 использует общие `editorialFigures` и `editorialReplies` в RU/EN: архивное фото живого выступления Вэла Килмера (Seanwilliamcarney, Pehrspace, 5 сентября 2011, CC BY-SA 4.0), сопоставление четырёх производственных случаев, оригинальную концептуальную иллюстрацию с пустым креслом и две проверенные цитаты — Мерседес Килмер и SAG-AFTRA. Фото и сгенерированная работа сохраняют полный кадр при преобразовании в WebP. Источник фото и лицензия добавлены как [13–14]; исходные [1–12] сохранены. У гипотез нет фиктивных чисел, воспроизведения цифрового актёра или медиа-плеера.

Финальный авторский абзац выделен на прежнем месте. Все 53 блока, их тексты и индексы комментариев сохранены. Общие стили расширяют существующие сравнения, цитаты и оглавление без отдельной темы или slug-селекторов; другие статьи не получают нового содержания. Вёрстка сравнения остаётся обычным HTML и работает без JavaScript. Проверки и точный production commit фиксируются в `STATE_AND_HANDOFF.md` и PR.

## 24.12.2026 · Кино после смерти / фотографии и работа на площадке

На обеих страницах FUTURE-007 размещены три диптиха, пять отдельных фоторепортажных вставок, три самостоятельных изображения и сравнение. Всего 14 изображений внутри текста. Две сцены с отцом Финтаном открывают материал. Затем читатель видит работу Wētā и ILM, сравнение Энди и Рука, сцену с Питером Кушингом и фотографию Гая Генри. Вторая часть связывает работу Энн Моррис с архивом каньона Де-Шей, показывает закадровую работу Джека Килмера, две версии сцены на перроне и рекламное фото «Шерлока-младшего».

Семь оригинальных превью YouTube ведут на соответствующие публикации. Семь локальных изображений раскрываются в полном размере. Снимок Энди сопровождает разбор «Чужого: Ромул» с указанием © Disney. Для фотографии Генри даны имя RaBoe/Wikipedia, оригинал, лицензия CC BY-SA 3.0 DE и страница автора. У архивных работ указаны сведения о происхождении. У обеих созданных с помощью ИИ иллюстраций внутри статьи обозначены вымышленные персонажи. Список источников в обеих версиях расширен с 14 до 34 без перенумерации прежних записей.

Изображения на сервере издателя загружаются отдельно от статьи. Если при повторной проверке адрес превью перестал работать, сохранить прямую ссылку и подпись, сверить замену по ID материала, проверить полосу на широком и узком экранах.
