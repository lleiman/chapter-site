# Текущая ситуация и журнал событий

Дата: 23 октября 2026. Этот документ предназначен Claude, который продолжит проект вместо ChatGPT.

## 1. Суть

Лев Лейман ведёт авторский Telegram-канал **Leiman Lab** (ранее «Лев × Алекс / AI Adepts», канал @aiadepts). Нужен независимый редакционный сайт, куда публикуются полные статьи. В Telegram остаётся короткий анонс и native Open Graph превью. Нажатие на карточку открывает страницу во встроенном браузере Telegram там, где это поддерживается.

Направления: AI/технологии; R&D/сознание/психология; продакшен/бизнес; искусство/эксперименты. Контакт по коммерческим задачам @leimanleo.

## 2. Что уже было фактически сделано

1. Согласован визуальный язык **строгий швейцарский модернизм / редакционный брутализм**, чёрный, почти белый, красный, типографика, геометрическая LL-монограмма. Без свечения, sci-fi планет, бегущих строк, декоративной «кибер» перегрузки.
2. В Railway создан проект `leiman-lab-journal` (см. ID ниже).
3. В нём создан Railway Function `journal`, содержащий первоначальную версию сайта с одной статьёй («Чёрный октябрь»).
4. Домен Railway открыт публично; проверка 23 октября показала, что главная `/`, `/articles/black-october` и `/health` отвечают. Статья Warhound возвращала HTTP 404, значит публикация новой версии отсутствовала.
5. Попытки изменить Railway через плагин ChatGPT стали завершаться ошибкой `link_id must identify an eligible linked account`; в UI наблюдалась ошибка OAuth `invalid_request - could not validate id_token_hint`. Это ошибка контекста приложения/авторизации; не стоит делать вывод о неисправности аккаунта Railway.
6. Через доступный GitHub-плагин в репозитории `lleiman/chapter-site` создана новая ветка `leiman-lab-journal`. Там были добавлены сервер, CSS, JSON двух статей и README. Эти файлы **не были связаны с Railway через рабочий деплой**.
7. Этот ZIP — автономная улучшенная и проверяемая версия редакционного сайта. Её необходимо считать исходным кодом для дальнейших изменений и тестирования. Если в GitHub-ветке есть изменения, сначала сравнить и затем синхронизировать, не теряя полезные части.

## 3. Идентификаторы

- Railway project: `leiman-lab-journal`
- Project ID: `ba46017b-40d4-483f-8a07-153cdb453078`
- Railway production environment ID: `e4f0fac0-3daa-48ca-afb4-be4426a2732e`
- Старый сервис Railway Function: `journal` (ID `033f7f05-4bd3-47c4-9de5-77e941fb9edd`)
- Старый опубликованный URL: `https://journal-production-3e67.up.railway.app/`
- Railway dashboard: `https://railway.com/project/ba46017b-40d4-483f-8a07-153cdb453078`
- GitHub owner: `lleiman`
- Существующий репозиторий с работой для журнала: `lleiman/chapter-site`
- Ветка: `leiman-lab-journal`
- Папка в старой ветке GitHub: `/leiman-lab-journal`
- Telegram канал: `https://t.me/aiadepts` (проверить актуальный username канала перед выпуском)
- Контакт: `https://t.me/leimanleo`

## 4. Критично для нового исполнителя

- **Не создавать третий публичный проект**, если можно завершить существующий.
- **Не удалять и не подменять старый сервис** до запуска новой версии. Старый URL может быть в Telegram-сообщениях.
- **Не трогать чужие Railway-проекты** пользователя: возможность посмотреть список не является поводом менять их.
- **Не переподключать плагин ChatGPT**, задача для Claude — использовать свою среду, SSH/CLI/браузер/GitHub с доступами пользователя и связать Railway с веткой.
- Нельзя утверждать, что деплой успешен, без проверки HTTP 200 на всех нужных маршрутах, изображений (PNG 1200×630), Open Graph и появления статьи Warhound на главной.
- Сначала запустить ZIP локально, затем синхронизировать с GitHub, привязать как отдельный сервис в действующем проекте Railway, проверить его временный домен, только затем решать вопрос переноса основного URL.

## 5. Где именно остановились

**Последняя подтверждённая внешняя проверка:** старый сайт Railway работает; Warhound на старом адресе 404. GitHub содержит новые исходники, но GitHub → Railway автоматический деплой не подключён/не подтверждён.

**Последнее действие ChatGPT с Railway:** попытка создать деплой из `lleiman/chapter-site` (ветка `leiman-lab-journal`) упёрлась в проблемное соединение, подтверждённого результата создания нового сервиса нет. Claude обязан проверить текущий список сервисов перед созданием, чтобы исключить дубликаты.

## 5a. 23.10.2026 — Claude: деплой завершён

1. ZIP локально: Node 22, `npm test` — все проверки прошли.
2. Railway-проект `leiman-lab-journal` (аккаунт AI UNI's Projects): до начала работ в нём был только Function `journal`, дубликатов не было.
3. Код ZIP перенесён в `lleiman/chapter-site`, ветка `leiman-lab-journal`, папка `leiman-lab-journal` (коммит `0a76d8b`). `main` и GitHub Pages сайта главы не тронуты. Добавлены совместимые маршруты старой версии: `/og/<slug>.png`, `/style.css` → 301, `/favicon.ico` → 301. Старый workflow Actions остался как был (у токена `gh` нет scope `workflow`), для него добавлен скрипт `npm run check`.
4. Создан сервис `journal-web` (`10578a57-b8ae-470f-bf64-623605e504df`): GitHub source, ветка `leiman-lab-journal`, root `/leiman-lab-journal`, watch `/leiman-lab-journal/**`, `npm start`, healthcheck `/health`. Настройки заданы в сервисе: Railway отклоняет путь к `railway.json` (config-as-code объявлен устаревшим), файл оставлен как справка.
5. Автодеплой проверен тестовым коммитом `a43f471`: Railway сам запустил деплой из GitHub, статус `SUCCESS`.
6. Домен `journal-production-3e67.up.railway.app` перенесён с Function `journal` на `journal-web` (до этого порядок удаления и повторного занятия имени проверен на временных доменах). Все маршруты на нём отвечают новой версией.
7. Function `journal` не удалён, остался без домена — для отката: переименовать домен обратно на него.
8. По решению автора «Чёрный октябрь» возвращён к первой версии из Function `journal` (коммит `14ace07`); редакция из ZIP — в истории Git (`0a76d8b`). Затем по просьбе автора из обеих статей и с главной убраны ИИ-маркеры минимальной правкой, факты и источники не менялись. Заголовок Warhound и подзаголовки «Кто такие Anduril и зачем они тут», «Что интересно» — правки автора из редактора. Не переписывать тексты без запроса автора.
10. 24.10.2026: просмотры, лайки и комментарии (в том числе к выделенному фрагменту текста), см. README. Данные — `/data/engagement.json` на томе. Исправлена «липкая» левая колонка статьи: раньше «LEIMAN LAB.» наезжал на «RESEARCH NOTE» при прокрутке. Исследование о письме и подаче в Telegram — `docs/RESEARCH_WRITING_AND_TELEGRAM.md`.
11. 24.10.2026: учёт UTM-меток вместе с просмотром и событие «дочитал» (30 с видимого текста или прокрутка до 75%), статистика статьи в редакторе (⌘⇧E → «Статистика») с готовой ссылкой для анонса. Просмотры до 24.10.2026 меток не имеют.
12. 24.10.2026: рубрики по направлениям канала (`content/rubrics.json`), страницы `/rubrics/<slug>`, обе статьи — в «ИИ и технологии».
13. 24.10.2026: черновики и публикация из редактора, история правок с датой обновления, теги и поиск, сюжеты, страница «Об авторе» (тексты — черновик, автору проверить), блок «Читать в Telegram», сводная статистика и подготовка анонса в редакторе. См. README.
14. 24.10.2026: вторая часть исследования — `docs/RESEARCH_WRITING_WITHOUT_AI_TONE.md` (признаки ИИ-текста на октябрь 2026, детекторы, реакция читателей, политики редакций, 12 правок «было → стало»). Статья 003 «ИИ-тон…» (`content/003-human-voice.json`) опубликована 25.10.2026 по просьбе автора: `/articles/human-voice`. Начало переписано по словам автора: он перечитал свои тексты, написанные с ИИ, для Telegram и vc.ru; «36 мест» относится только к двум статьям журнала.
15. 24.10.2026: блок «Материал» для мини-продуктов (скачать сейчас, «купить» по `price` + `buyUrl`), учёт скачиваний, первый набор LEIMAN LAB KIT 001 — скил «Без ИИ-тона» (`kits/human-voice-ru`), прикреплён к статье 003. Текст поста для Telegram — в `docs/TELEGRAM_POSTS.md`.
9. Добавлен редактор на сайте (`⌘⇧E` / `?edit`), см. README. Railway: том `journal-web-volume` на `/data`, переменная `DATA_DIR=/data`. По решению автора редактор без пароля: `ADMIN_PASSWORD` удалена (если задать её снова, пароль включится). Правки из редактора живут на томе и перекрывают JSON из Git — перед правкой статьи в Git проверить, не правилась ли она в редакторе (`GET /api/admin/article/<slug>` → `edited`).

## 6. Модель материала

Telegram — короткий самостоятельный авторский текст (длина до экрана) + URL, создающий встроенное превью. Сайт — текст со спокойной подачей, первоисточниками, статусом фактов, размышлением автора. Отдельный OG thumbnail для статьи. Не обещать Telegram Instant View: для него нужна отдельная конфигурация; Telegram in-app Browser и Instant View не одно и то же.

## 2026-12-08 · Growth Intelligence v2 / аналитика и техаудит

- Прочитаны оба AGENTS.md, SITE_MAP, EDITORIAL_RULES, MAO_ROADMAP, VISUAL_SYSTEM, README, DEPLOY, DISTRIBUTION_RULES, GENERATIVE_AUDIO_ROADMAP и RESEARCH_KIT. Исходная ветка `leiman-lab-journal`, сервис `journal-web`, том `/data`. Данные тома не сбрасывались.
- `POST /api/public/site-view` перенесён перед общим запретом POST. До исправления выборка Railway состояла из HTTP 405. Сбор читает UTM один раз до очистки адреса, исключает режим редактирования, ботов, префетч и технические пути. Проверка перезапуска использует временный каталог и реальные HTTP-запросы к тестовому серверу. Пропущенные посещения не восстановлены.
- NULL Protocol: Search Console ранее зафиксировала «Server error (5xx)». В журналах Railway у этого пути есть 502 с закрытием/отказом соединения с upstream, а текущая публичная страница до исправления вернула 200. Эти данные подтверждают сбой доставки в отдельные моменты. Связь конкретной записи с обходом Google требует времени последнего обхода и соответствующей записи Railway.
- Search Console ранее сообщала «Discovered - currently not indexed» для Opportunities RU/EN, несмотря на HTTP 200. Следующая проверка должна использовать URL Inspection. SONIC RITUAL получил title, description, самоканонические RU/EN ссылки и взаимный hreflang без изменения тела конструктора. `?lang=ru` сохраняет совместимость через редирект. Технический аудит теперь сохраняет историю, включая multilingual URL.

### Growth Intelligence v2 / доказательства и приёмка

- 08.12.2026 · Bing Webmaster Tools: sitemap принят, статус Success, обход 06.12, 68 обнаруженных адресов в том срезе. В разделе IndexNow есть принятые отправки. Bing URL Inspection: Opportunities RU — Indexed successfully; Opportunities EN, NULL Protocol RU и SONIC RITUAL RU — Discovered but not crawled. Это исходный срез для повторной проверки после релиза.
- Публичные публикации в Telegram и VC добавлены по реально просмотренным ссылкам с датами. SONIC RITUAL на VC содержит каноническую ссылку с четырьмя UTM; пост Telegram ссылается на ту же статью без UTM. Прошлые переходы публикациям не приписывались. Наблюдения AI и значения охвата добавляются только при наличии проверяемых источников.
- В Research Workspace расширены существующие поисковые данные и редакционный реестр. Добавлены почасовые разрезы существующих событий, очередь обновления, ручной импорт охвата, проверяемый протокол AI Visibility и еженедельный черновик. Пороговые значения и ограничения задокументированы в GROWTH_INTELLIGENCE.md.

- Продакшн `e05c448` на Railway успешно запущен после резервной копии тома. Проверки `npm run check`, `npm test` и `npm run test:distribution` прошли. На живом сайте сопоставлены 79 страниц, семь языков, канонические URL, парность hreflang, внутренние ссылки, robots и OG. Серверный аудит подтвердил 79/79 HTTP 200 без флагов. IndexNow принял 17 уведомлений (HTTP 200).
- Live POST `site-view` вернул 200 для публичной страницы и 400 для `/health`. Использован исключаемый технический User-Agent. Агрегаты просмотров, дочитываний и скачиваний сохранились после деплоя. Сохранение нового визита проверено на локальном сервере через SIGTERM и повторный запуск, без заполнения production-статистики. Новых засчитанных визитов в момент production-проверки ещё не было.
- PAPER v2 подтверждён на живой английской статье SONIC RITUAL при 1440 и 390 px. Закрытый Radar проверен с тестовыми данными локально, включая мобильные 390 px, реальные записи реестра и семь разделов отчёта. Производственный Research Workspace и API подтверждений ответили 401 без авторизации. Неполные поисковые периоды помечаются как таковые, если начинаются до первого наблюдения Google.
- Повторная инспекция Google после деплоя: 79 из 79, 74 PASS, ошибок API нет. ES, PT-BR, JA, HI и ID — по 3/3 PASS. Opportunities RU — обнаружена, пока не индексируется. Opportunities EN — адрес был неизвестен Google в этом срезе. Одна из двух версий конструктора SONIC RITUAL также была неизвестна Google. Новый формат журнала сохраняет query-параметр канонического адреса для различения этих версий. Эти статусы сохранены в текущей карте URL Inspection.
- Первопричина NULL Protocol установлена по совпадению времени: Search Console показывает обход 21.11.2026 в 16:29:27 UTC, Railway в 16:29:27.938 UTC вернул Googlebot 502 после закрытия соединения с приложением. В журнале тот же процесс упал на `a.sources.length` для архивной статьи без `sources`, затем перезапустился. Текущий маршрут отдаёт 200. Нормализация отсутствующего списка источников при загрузке и HTTP-регрессия защищают этот сценарий. Статус Google ещё отражает прежний обход.
- После появления фактического посещения повторный деплой `c7eb35b` перезапустил контейнер с тем же томом. Повторная проверка читала публичные HTTP-ответы. Счётчик сайта сохранился и продолжил расти, прежние просмотры, дочитывания и скачивания остались на месте. 79 URL повторно вернули HTTP 200.

## 2026-12-09 · Что я делаю

- Добавлены публичный плеер RU/EN, статус на главной и панель ведущего под паролем редактора. Источники: звук компьютера, камера или экран; микрофон подключается по кнопке, текстовые комментарии видны во время эфира.
- Предварительно проверены оба AGENTS.md, SITE_MAP, EDITORIAL_RULES, MAO_ROADMAP, VISUAL_SYSTEM, README, DEPLOY и DISTRIBUTION_RULES. Railway `journal-web`: одна реплика, автодеплой ветки `leiman-lab-journal`, том `/data`. Запись эфира и миграция данных не требуются.
- Локально два независимых браузерных контекста воспроизвели все три режима через WebRTC с тестовыми источниками. Проверены микрофон, текст, завершение, светлая тема и мобильная вёрстка. Захват устройств автора и соединение между разными сетями проверяются отдельным эфиром. Информация о TURN в DEPLOY.md.

## 2026-12-09 · Living Knowledge editorial redesign (candidate)
Base commit 2fe1c58868551d93e11e89b9b103d4afb3e9cf1d. Read repository and app AGENTS, SITE_MAP, EDITORIAL_RULES, MAO_ROADMAP, VISUAL_SYSTEM, README, DEPLOY, DISTRIBUTION_RULES, INTERNATIONAL_INTELLIGENCE and current server/CSS/rubrics/smoke tests (long docs inspected in relevant excerpts). Railway journal-web tracks leiman-lab-journal; production not changed. Live RU/EN homepage content verified; article retrieval failed in web reader. Persistent /data overrides not inspected via authenticated API; no writes or resets to /data. Candidate implements common primary nav, editorial feature, programs, tools, library, archive grid, localized rubric labels, hides empty rubric tabs and card counts, article contents and collaboration paths. Maintains PAPER v2 palette and existing URLs. No subscription/payment backend or full product redesign. Full npm tests and browser screenshot/computed-style QA not run in connector-only environment; required before merge. Review against concurrent international PR; merge/rebase only after checks.

## 2026-12-09 · Owner-approved masthead refinement (PR #11)
Owner selected the light editorial screenshot with large two-line wordmark and orbital figure. Updated both home templates to reproduce its composition, with compact LL. header, original inline SVG, full-width featured cover and actual title/date. Selected existing FUTURE issue rather than copying the external image from the screenshot. Existing PAPER palette preserved; local rust accent only. All discovery sections and live room access retained. No data migration, no production deploy. Require actual browser comparison at 1440, 1060 and 390 px and full npm/distribution checks before merging.

## 2026-12-09 · Living Knowledge design guide
Owner requested permanent guide with examples for Codex and future agents. Added docs/LIVING_KNOWLEDGE_DESIGN_GUIDE.md and two original editable SVG wireframes under docs/design-examples/; mandatory reference linked from app AGENTS.md and VISUAL_SYSTEM.md. Wireframes are reconstructed examples, not production screenshots or copies of third-party assets. Documentation-only commit in PR #11; no merge/deploy or browser testing performed here.

## 09.12.2026 · Living Knowledge / PR #11

Утверждённая главная RU/EN, библиотека из ресурсов редакции, четыре типа публикаций в общей теме и двуязычная страница автора. Публичные инструменты получили единое оформление навигации. Внутренние интерфейсы продуктов и закрытые рабочие области проверяются поэтапно. База PR включает International Intelligence (`2fe1c58868551d93e11e89b9b103d4afb3e9cf1d`). Предыдущая рабочая сборка Railway `b696617c-dddb-456b-9f6b-e5380f9ae092` подходит для отката приложения.

Прочитаны оба AGENTS, дизайн-гайд и два SVG, визуальная система, карта сайта, редакционные правила, DEPLOY, STATE_AND_HANDOFF, правила дистрибуции, International Intelligence и применимые документы исследовательских программ. Возможность SSH-инвентаризации файлов тома ограничена отсутствием зарегистрированного SSH-ключа. Применимость пользовательских правок проверяется по публичному контенту и функциональным тестам с тестовыми overrides.

PR #11 опубликован в 14:29 Asia/Makassar. SHA `a1e228fa4779b227df6d8173150a6de3fef81c16`, Railway deployment `6c809678-83c1-4b46-9bb4-8998c941865d`. npm ci, check, smoke и distribution прошли. После релиза все 89 исходных URL sitemap отвечают HTTP 200, canonical и метаданные сравнены с исходным состоянием, `/en/about` добавлен. Chrome проверен на 1440, 1060, 390 и 320 px. В отдельном CSS-патче меню ниже 360 px переведено в две колонки для читаемости русских названий.

### 09.12.2026 · Обложки и вычитка FUTURE-001

Сверены production-ветка, Railway и публичные RU/EN абзацы перед правкой. Просмотрены редакционные правила, карта сайта, гайд Living Knowledge, два SVG-макета, PAPER v2, правила дистрибуции и дорожные карты. На 90 URL sitemap проверены 47 уникальных изображений и 23 обложки архива. В исходной версии все изображения загрузились, но карточки и широкие обложки статей могли подрезаться. Общий PAPER v2 показывает их целиком. Обложка спецотчёта «После чёрного октября» добавлена после заголовка. Социальные превью главных используют текущий редакционный выбор, а конструктор SONIC RITUAL получает существующие локализованные изображения. Онлайн-версия и HTML для скачивания по-прежнему используют одну сборку.

В FUTURE-001 вычитаны шесть пар RU/EN абзацев. На примере руководства Рубинштейна уточнено, что читатель может проследить сам и где ему нужен Lean. Проверены руководство Рубинштейна, официальный статус гипотезы у Института Клэя и назначение Lean. Количество и порядок блоков, фактические оговорки и исходный список источников сохранены. Старые обложки с русскими подписями остаются в тех переводах, для которых редакция ещё не подготовила отдельные изображения.

### 09.12.2026 · Оформление блока под статьёй

В PAPER v2 добавлено общее оформление действий, ссылки на канал и комментариев. Проверены обе языковые версии FUTURE и русский спецотчёт на ширинах 1440, 390 и 320 px. Правка интерфейса выполнена в CSS. Перед работой сверены текущая ветка, сервис `journal-web`, редакционные документы и утверждённые визуальные примеры.

### 09.12.2026 · Утверждённая композиция и визуальное наполнение

Сверены production, оба AGENTS, PAPER v2, дизайн-гайд с примерами, редакционные правила, DEPLOY, правила дистрибуции и применимые дорожные карты. Утверждён пилот широкой главной и статьи FUTURE. Новая обложка FUTURE и три внутристатейные иллюстрации используют единый язык печатного фотомонтажа. В архив добавлены 61 локализованное вхождение иллюстраций, схем и сравнений. Там, где уже были схемы и аудио, сохранены существующие материалы. Новые подписи локализованы для языковых версий выпусков, к которым добавлены блоки.

Авторские абзацы, источники и редакционные привязки сохранены. Для новой WebP-обложки используется прежний URL PNG-превью с обновлённым хешем. Сервер берёт главное исследование из существующего редакционного списка.

### 09.12.2026 · Орбита на главной и оформление реплик

Сверены текущая ветка, Railway, утверждённая композиция, PAPER v2 и редакционные правила. Добавлены движение двух слоёв орбиты, кнопка паузы и отключение движения по настройке устройства. Отмечены существующие авторские абзацы в девяти материалах. В FUTURE добавлена короткая цитата Майкла Рубинштейна с проверенной ссылкой на первоисточник и явной подписью. Абзацы, существующие фигуры и URL сохранены.

Новые направления иллюстраций для рубрик проверяются отдельно на превью. Этот выпуск не меняет обложки. Проверены npm run check, npm test, npm run test:distribution и Chrome на 1440, 1060, 390 и 320 px в RU и EN, включая паузу, reduced motion и атрибуцию.

### 09.12.2026 · Разворот LOCAL AI 001

Сверены production-ветка, Railway, текущий публичный выпуск, оба AGENTS, редакционные правила, карта сайта, PAPER v2, Living Knowledge с примерами, DEPLOY, дистрибуция, International Intelligence, MAO и дорожная карта LOCAL AI. После ревью рисунок с прозрачными пластинами встроен в бумажный разворот вместо отдельного прямоугольника. Вторая часть существующего заголовка набрана меньшим кеглем, а после лида добавлен переход к существующей проверке совместимости. Разворот используется во всех семи языковых версиях выпуска. Текст, ссылки на источники, канонические URL, карточка архива и OG сохраняются.

Локально проверены `npm run check`, `npm test`, `npm run test:distribution`, загрузка рисунка, отсутствие переполнения на 1440, 1060, 768, 390 и 320 px, доступность ссылки с клавиатуры и все семь языков на 1440 и 390 px. Сгенерированная иллюстрация концептуальная и не содержит замеров.

### 14.12.2026 · Журнал, обложки и движение

Основа — `leiman-lab-journal` и проверенная сборка `journal-web` на 61fc20a8. До изменений сверены оба AGENTS, SITE_MAP, EDITORIAL_RULES, MAO_ROADMAP, VISUAL_SYSTEM, LIVING_KNOWLEDGE_DESIGN_GUIDE с обоими примерами, README, DEPLOY, DISTRIBUTION_RULES, INTERNATIONAL_INTELLIGENCE, RESEARCH_KIT, EDITORIAL_VISUAL_INTELLIGENCE и дорожные карты FUTURE, LOCAL AI, GENERATIVE AUDIO и REGULATION. Сняты публичные версии 20 RU, 19 EN и 30 других локализаций. Совпали 69 изображений, 69 версий OG и 19 доступных RU data-version. У специального отчёта 004 нет такого атрибута. Прямой аудит приватного тома не проводился.

По выбору владельца для 18 материалов с ранней графикой создана новая серия оригинальных иллюстраций в манере глаза FUTURE. Старые файлы сохранены. Убрана особая тёмная подстановка AI Index в Open Graph. Общий центр для орбиты на главной, пауза, системная настройка движения, схемы и графики в статьях, обновление встроенных и скачиваемых моделей описаны в VISUAL_SYSTEM и EDITORIAL_VISUAL_INTELLIGENCE. Идентификаторы, нумерация абзацев, даты и исследования сохранены. Не вносились изменения в очереди, отправку, профили доступа и том данных.

Выполнены npm ci из кеша, npm run check, npm test, npm run test:distribution, git diff --check. В Chrome проверены версии с шириной 320, 390, 1060 и 1440 px. Исправлены разрыв пункта меню на телефоне, двойная нумерация SONIC RITUAL, наложение подписей в отчёте 004 и высота интерактивных схем. Повторное измерение 496 подписей на 96 экранах без пересечений. Временные ошибки записи при нехватке места и таймауты при параллельных проверках потребовали повторного прогона. В специальном шаблоне 004 остаётся историческое предупреждение 55/56. Последний абзац с переходом к продолжению отсутствует в longformHtml и выводится отдельным блоком. Изменять привязки существующих комментариев в рамках редизайна рискованно.

Перед слиянием требуется пустой /api/live/state (id равен null). После выпуска сверить коммит Railway, главную, рубрики, статьи, модели, заголовки, hreflang, sitemap, ленту и растровые превью. Результаты приёмки фиксировать в PR. При регрессии вернуть предыдущий успешный journal-web и отменить коммит выпуска без изменений /data. Публикация Telegram ожидает отдельного согласования текста владельцем.


### 14.12.2026 · Документальное кино в Income Intelligence

На текущем head `b0959ef8189ee83532241fc69d011fb3a5b69ff0` подготовлена отдельная двуязычная рубрика `/income-desk#documentary-radar`, десять программ с официальными источниками и `/api/income/documentary`. Фильтры вида, стадии и набора; funding/lab/pitch/commissioning/distribution не смешиваются. Просроченные дедлайны закрываются, открытые записи с проверкой старше 14 дней теряют подтверждённый статус, наступление объявленной даты требует повторной проверки. Допуск заявителя остаётся `needs_review`. Частные идеи фильмов не опубликованы.

Источники и обслуживание описаны в DOCUMENTARY_RADAR.md; существующая внешняя ежедневная задача дополнена документальными программами и сохраняет 09:00 Asia/Makassar. Фактические будущие проверки ещё не выполнены. Прочитанные документы перечислены в guide. Проверены npm ci, npm run check, npm test, npm run test:distribution, git diff --check. Историческое предупреждение специального шаблона 004 о 55/56 блоках уже существовало; весь pipeline завершается успешно. Том /data, профили, заявки и события не изменяются.

До выпуска подтверждены source Railway и отсутствие активного эфира (`/api/live/state`: id null). Состояние live на исходной проверке: 61fc20a8, Git содержит более поздние уже слитые изменения. Релиз должен сохранить текущую production-ветку целиком. Фактический commit Railway, UI и HTTP-проверки фиксируются в PR после деплоя; наличие этой записи не означает опубликованный релиз.


### 14.12.2026 · Leo Leiman film profile (candidate; not deployed)

- Separate branch from b3fed5e; compact English /leo-leiman, three sections and contact, with shared PAPER v2 theme. Public text is in content/leo-leiman.json; evidence and maintenance in docs/LEO_LEIMAN_PROFILE.md.
- Real public ADEPT portrait, attributed UPEC producer credit and thumbnail, BADMAN audio with Suno disclosure, three-page portfolio PDF. Both documentary concepts remain working titles in early research, subject/access not established. No unsupported personal email or individual reel credits.
- /about, runtime overrides, journal navigation and documentary radar preserved. AGENTS, SITE_MAP, EDITORIAL_RULES, MAO_ROADMAP, VISUAL_SYSTEM, LIVING_KNOWLEDGE_DESIGN_GUIDE and examples, README, DEPLOY, DISTRIBUTION_RULES, INTERNATIONAL_INTELLIGENCE and rubrics/routes were read.
- Focused independent code review found an unprefixed-English locale issue; fixed via the shared resolver for SEO, attribution and campaigns. Actual local SEO API/event facts and existing RU/EN/ID behavior were checked.
- npm ci, npm run check, npm test and npm run test:distribution passed; the existing nonfatal paper-comment warning (55 vs 56) remains. Standalone public HTML exported with embedded assets/PDF and no scripts or analytics. Browser visual QA is incomplete: automatic approval review rejected the managed-preview follow-up for potential unauthorized repository-source exposure to himalayas.app; the root agent stopped that preview. DOM/smoke results are not browser visual QA. PDF visually checked during preparation, not yet owner-reviewed. No merge/deploy before root review. The known Railway trial-expired blocker remains; live SHA 61fc20a8d36824ccb3ca40214564260f348af344.


### 15.12.2026 · Leo Leiman cinematic portfolio revision (Draft; not deployed)

The owner approved Cinema After Death as a close reference and instructed us to assemble the revised site. The old dossier composition was replaced with one wide author page: a large name, 33-second ADEPT studio reel, two enlargable film stills, a credited UPEC producer case, a BADMAN sound chapter, short biography and direct contact. Work/About/Contact navigation and per-project anchors support outreach. The forest poster is followed by fire and dragon stills. The old PDF stays on its URL but is no longer promoted by the new page.

Only confirmed public media were added. Shared archive clips without reliable individual credits were excluded. ADEPT is labelled studio work and Leo's co-founder/general producer role; UPEC retains Kirill Pavlov's director credit; BADMAN remains an AI-assisted sound study for a project in development. No new individual directing, acting, award or audience claims were invented.

`npm run check`, `npm test` (including new MP4/WebM streaming/range/HEAD tests) and `npm run test:distribution` passed. After source-review fixes to media switching, the enhancement script and final exporter passed syntax checks. Independent review verified assets, dimensions, unique IDs, anchors and structured data. Real Inter font metrics fit the heading strings at 320, 375, 390, 640, 641, 980 and 1440 px; this is not browser layout verification. `git diff --check` passed. The inherited nonfatal 55/56 paper-comment warning remains unchanged.

A fresh isolated application server produced the real SSR export: 19,860,494 bytes (18.94 MiB), 16 allowlisted assets, one own enhancement script plus inert structured data. MP4 and MP3 are embedded once each. The export contains no analytics, private repository files or runtime state. UPEC is a poster and public YouTube link in the offline file; its online embed loads only after a click and has an external fallback. Media, image-link and font integrity checks passed. The exporter also passed 20 negative cases and CSS/srcset checks. The isolated server was stopped.

Browser visual/playback QA remains incomplete because the previous managed preview was rejected by automatic approval review for potential unauthorized repository exposure to himalayas.app. This restriction was not bypassed. Keep PR #36 in Draft. A read-only Railway check still showed the December 10 production deployment at 61fc20a8d36824ccb3ca40214564260f348af344; the known expired-trial blocker has not been resolved. Live /leo-leiman returned 404 in this revision. No merge, deploy, billing, service, domain or /data change occurred.

### 15.12.2026 · Leo Leiman typography correction (Draft; not deployed)

The owner challenged the typography after the reference research. Live browser computed styles on Cinema After Death and ashthorp.art verified Arial Regular 400 for the main titles; Cinema After Death uses system mono for its chapters, prose and navigation. The earlier all-Inter profile missed that contrast. The scoped `profile-*` component now uses Arial/Helvetica 400 for display accents and embedded IBM Plex Mono Regular 400 for the remaining roles. Project headings reach 54px/1.08 with −.04em tracking; body copy is 16px/1.75; secondary text 12–14px. IBM Plex Mono is our implementation choice, not an attribution of that font to the reference. The exact unmodified official WOFF2 and complete SIL OFL license are committed. Journal CSS preceding the profile component is byte-for-byte unchanged.

The required `npm run check`, `npm test`, `npm run test:distribution` and `git diff --check` gates passed. The inherited nonfatal paper-comment 55/56 warning remains. Fresh isolated SSR rebuilt the standalone HTML: 19,931,498 bytes (19.01 MiB), 18 allowlisted assets. The embedded font SHA-256 and fully decoded license match their source files exactly. Public file SHA-256: `d19df18964107bf68fd09b59c9d2ddc65f45af8b60338b0cb8291e4f0c85ff95`. A separate before/after type specimen uses actual Inter and IBM Plex Mono files; it is not a page screenshot.

Reference-site browser inspection does not satisfy our own page's visual/playback QA. The previous preview restriction and Railway trial blocker remain. A fresh read-only service check still showed the successful December 10 deployment; no new deployment, billing, volume, domain, runtime or journal-content change was made. PR #36 remains Draft. Font evidence and maintenance are recorded in `LEO_LEIMAN_PROFILE.md` and `VISUAL_SYSTEM.md`.

### 15.12.2026 · The Last of Us / Last People visual development (Draft; not deployed)

The owner requested original cinematic frames and a film preview for the documentary idea about the last carriers of practices and knowledge, using Cinema After Death as a composition reference and explicitly asking for low 18 mm viewpoints and intimate portraits. Twelve original AI images now lead the existing `/leo-leiman` page. Three fictional characters form the movements Breath, Form and Voice: a sea diver, a bronze-mirror craftsman and a language keeper. These are visual-development characters, not photographs of named documentary subjects or evidence that a person is the last practitioner. The 18 mm and 65 mm descriptions are generation directions, not measured optics or EXIF. No reference artwork or music was copied into the deliverables.

The page has a native 70-second player, twelve enlargable frames, grouped previous/next navigation and keyboard support. The still images retain their complete approximately 2.39:1 compositions. The existing one-page structure, Arial/IBM Plex Mono typography, ADEPT studio reel, UPEC attribution, BADMAN sound study and contact links remain. Social artwork was regenerated from the new first frame without cropping it. Source PNGs and actual generation prompts are retained in the separate creative production package; the site serves twelve WebP derivatives totalling 1,803,538 bytes.

The MP4 is a still-image animatic, 1920 × 804, 24 fps, H.264/AAC, 70.00 seconds, 10,491,456 bytes. Eleven shots use restrained 1.2–1.8% digital scale movement; frame 09 is held. There is no generated motion of the subjects or environment. The temporary sound design is original deterministic synthesis, without voices, field recordings or external samples. Full decode, duration, frame count, Rec.709 metadata and faststart placement passed; the repository copy matches SHA-256 `750104a35da257607852b538294ff19c0853aae5a216137a0858527640d305bc`. Opening/closing cards and selected decoded frames were visually inspected. Browser playback is not verified.

`npm run check` passed. Source and syntax review, twelve-frame metadata, internal anchors and `git diff --check` passed. The final result of the combined `npm test` / `npm run test:distribution` run is **unconfirmed**: automatic approval review rejected retrieval of its completion because it associated the preview path with possible unauthorized repository exposure to himalayas.app. That session was not retried or inspected by an indirect path. Earlier successful full-suite runs belong to earlier revisions and do not establish a pass for this revision.

A materially safer, file-only export uses the shared pure portfolio renderer and the existing explicit asset allowlist. It starts no HTTP server or browser and makes no network requests. The resulting standalone HTML is 38,915,160 bytes, with 31 allowlisted dependencies; SHA-256 `2eafce74d1b7382984954bfa6e0085730378a28e328445554686631ff68f7851`. The exporter checks embedded asset hashes, duplicate IDs, anchors, permitted dependencies and script boundaries. This is not an application HTTP or browser-layout test. The export contains the two native videos, images, audio and fonts; the existing UPEC fallback remains an external YouTube link. The maximum export budget is now 48 MiB.

PR #36 remains Draft. A fresh read-only Railway check still found successful deployment `51242a11-ff7e-48b7-b279-e6930d3634c2` from December 10 and no staged deployment. The known expired-trial blocker remains unresolved. No merge, deployment, billing, domain, service, volume or `/data` change was performed. Remaining release work: obtain an approved preview route, complete the final full-suite and distribution gates and browser visual/playback QA, then resolve the existing release blocker through the normal authorized process.
