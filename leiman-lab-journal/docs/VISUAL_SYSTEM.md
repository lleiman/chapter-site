# LEIMAN LAB — визуальный код бренда / v2 · PAPER

Актуально с 01.12.2026. Обязательный стандарт для журнала. v1 (чёрный фон) устарел.

## Обязательное правило

Все статьи, включая архивные, RU и EN, главные страницы журнала, рубрики, теги, поиск и авторская страница используют единый светлый бумажный стиль. Тема назначается сервером по типу страницы (`type: article` и редакционные `data-page`), через `data-theme="paper"` и `/assets/editorial-paper.css`. Запрещены списки slug для выбора светлой темы и новые дублирующие CSS-файлы. Новая статья автоматически наследует стиль; специальный макет допустим только внутри светлой темы. Продуктовые интерфейсы и самостоятельные визуализации сохраняют собственные стили; отдельное решение требуется для их редизайна. Исторические обложки не перекрашивать автоматически.

## Принцип

Референс: швейцарская редакционная верстка + поздний модернизм + современный digital publishing. Не стилизация под видеоигру, не «детский научпоп», не sci-fi dashboard. Сдержанно, типографично, интеллектуально, с намеренными паузами.

Главная идея: **лаборатория как открытая система, а не закрытый логотип**. Геометрия из отдельных квадратов обозначает элементы, которые можно собирать в разные конфигурации. Два смещённых знака L: тёмный вертикальный на светлом фоне, красный нижний. На маленьких размерах эта система читается лучше длинного названия.

## Цвет

| Токен | HEX | Роль |
|---|---|---|
| `--ink` | `#F2F0E9` | Тёплый бумажный фон |
| `--panel` | `#E8E5DE` | Иллюстративные поля, цитатные блоки |
| `--paper` | `#181817` | Основной текст / монограмма |
| `--red` | `#B32434` | Ссылки, акценты, номер |
| `--quiet` | `#6C655D` | Метаданные, подписи |
| `--line` | `#CAC6BD` | Рамки и линейки |

Крупные залитые красным зоны допустимы **только** внутри специальных визуальных карточек, не в основной верстке.

## Типографика

- Плотный нейтральный гротеск для заголовков: Inter Display / Inter, системный sans fallback. **Не прикладывать файлы шрифтов к проекту без лицензии**.
- Заголовки: очень крупные, отрицательный letter-spacing (-0.055em…-0.09em), line-height около 0.95–1.1.
- Основной текст статей: Georgia / Times New Roman, 19 px на desktop, 18 px на mobile, line-height 1.82 / 1.72. Лид крупнее; заголовки Inter. Ширина длинного текста до 830 px.
- Метаданные: моноширинный шрифт 10–12 px, uppercase, tracking 0.08–0.12em.
- Не использовать псевдокод «в стиле хакеров» ради украшения.

## Сетка и композиция

- Desktop container 1180px. На главной большая двухстрочная типографика слева и орбитальная графика справа; прежний boxed hero с большой LL-монограммой заменён утверждённой концепцией.
- Тонкие серые горизонтальные линии, ясная иерархия и большие поля.
- Статья: крупный title, deck, дата, hero-изображение, узкая колонка текста и небольшой левый editorial rail.
- Mobile: одна колонка, 18px margin, метаданные в одну/две строки, заголовок не должен выходить за экран.
- Карточки: изображение 1200×630, индекс 001/002, категория, дата, заголовок, краткое описание.

## Логотип

- 3×3 сетка с 6 заполненными ячейками: `(0,0),(0,1),(0,2)` тёмным и `(1,1),(1,2),(2,2)` красным.
- SVG в `public/favicon.svg`; CSS знак в `server.mjs`; PNG в `public/assets/leiman-lab-monogram.png`.
- Не возвращаться к синей планете/затмению; это прежнее исследование визуального стиля, финальное направление — плоская геометрия.

## Редакционные карточки

Для архива с 14.12.2026 ориентиром служит утверждённая иллюстрация FUTURE с глазом. Крупный предмет или лицо, растр печатной фотографии на тёплой бумаге и один осмысленный красный штрих. Название, выпуск и дата набраны живым текстом в карточке. Проверять образ в узкой ленте без заголовка. Не добавлять надписи в нейтральную иллюстрацию. REGULATION сохраняет отдельные локализованные обложки.

- Основной файл серии `public/assets/editorial/print-NNN.webp` имеет размер 1600 × 840. NNN соответствует существующему номеру JSON в Git. Публичные идентификаторы выпусков и адреса сохранены.
- Все 18 работ серии сгенерированы как концептуальные иллюстрации. В частности, WARHOUND не является фотографией реального животного проекта. Сохранять пометку editorial illustration.
- Карточка, разворот и PNG 1200 × 630 для соцсетей используют одно поле `cover`. Для вступления `editorialLead` в LOCAL AI режим `print` выводит ту же иллюстрацию без маски и фильтра, рядом со ссылкой на инструмент. Сохранить доступность прежних URL. После замены проверить HTML, хеш и фактически полученный PNG.
- Поле `legacyCover` указывает точный прежний файл. Если сохранённая редактором копия содержит этот путь, на чтении показывается новый рисунок. Другие выбранные в редакторе файлы сохраняют приоритет. Миграция тома не нужна.

## Запрещённые решения

- Свечение вокруг планет, неоновый sci-fi, градиенты за компанию, розовые/фиолетовые кнопки.
- Бегущие строки, попапы, параллакс, бесконечный скролл.
- Мелкий текст, неоткрывающиеся карточки, ссылочные заглушки.
- Использовать один и тот же thumbnail для разных историй.
- Переполнять карточку текстом, повторяющим статью.

## Быстрый контроль качества

Desktop 1440×900, iPhone около 390×844. Проверить шапку и отступы, горизонтальный скролл, обрезку изображения, размер hero, колонки, читабельность источников, динамику карточек и копирование ссылки.

Обложки новых выпусков: тёплый белый фон, графитовая типографика, редакционная научная графика, красный или коралловый акцент; допустимы дополнительные приглушённые цвета при содержательном кодировании. RU и EN обложки локализовать при наличии текста, без ложных научных подписей. Сохранить оригинальные иллюстрации.

## Release gate

`npm test` включает `editorialPaperThemeTest`: все опубликованные RU/EN статьи и основные редакционные маршруты должны иметь `data-theme="paper"`, светлую мета-тему, общий CSS без slug-селекторов. Проверять на production после деплоя. Дополнительно визуально проверить computed background, типографику, навигацию, ссылки, комментарии, формы, сравнения, специальные отчёты на desktop 1440px и mobile 390px. Не подменять визуальную проверку проверкой HTML.

## Living Knowledge / Editorial System 02 (candidate 09.12.2026)
PAPER v2 remains the mandatory base; retain existing red #B32434, warm paper #F2F0E9, LL monogram, Inter / Georgia and shared stylesheet. Do not introduce a competing palette or a second CSS theme. New editorial discovery: featured publication (explicit editorial slug priority with published-only fallback), research programs, instruments, library, complete chronological journal. Primary nav: Journal, Research, Tools, Commons, Author; search and locale are utilities. Do not imply product-language parity; RU-only search/about labeled. No public card-level view/like/comment counts; preserve underlying engagement and article-level controls. Hide empty rubrics from discovery, preserve direct routes. Article contents derived from authored h2 blocks, stable within edition, no slug-specific CSS. Responsive three-column discovery to single-column mobile; focus-visible and no new animations. Visual QA at 1440/390 required. Four future editorial formats (Research Paper, Field Note, Visual Essay, Practical Guide) should be explicit content metadata, not inferred from slug. Product interiors, newsletter backend, payments, author credentials and native localization require separate verified implementation; do not claim them live from this candidate.

## Approved masthead reference / 09.12.2026
Owner approved the light editorial mockup with the two-line oversized LEIMAN LAB. masthead, rust-red intersecting orbital ellipses, full-width mission statement, thin divider, featured-research label/date and wide image above its title. This is the controlling reference for both home editions; it supersedes the previous boxed hero and large LL monogram layout on the home only. Retain the existing LL monogram as favicon and on other routes. The orbit is an original decorative SVG, not an empirical diagram and not a new institutional logo. Use #A7442C as a local masthead figure/label accent; the global PAPER palette remains unchanged. Use actual localized article title, date and existing authorized cover (the third-party Neuroscience News preview visible in the reference is not a licensed asset). Feature priority FUTURE, then SONIC RITUAL and other published fallback. Preserve Live Room access below the feature, as well as all approved discovery sections. No decorative hero buttons. Confirm proportions against owner screenshot on desktop and phone; no crop of text or orb, no page overflow. Mobile nav remains accessible. 

Подробная спецификация, визуальные примеры и release gate: [Living Knowledge Design Guide](LIVING_KNOWLEDGE_DESIGN_GUIDE.md).

## Действия под статьёй

Лайк, отправка в Telegram и копирование ссылки выглядят как текстовые действия между тонкими линиями. На узких экранах ряд переносится, а высота каждой области нажатия составляет не менее 44 px. Ссылка на канал находится рядом с пояснением на бумажном фоне. Заголовок комментариев набран компактнее редакционных заголовков. Красная заливка выделяет отправку комментария.

## Иллюстрации внутри статьи

В утверждённом направлении крупный набор и широкая сетка главной сочетаются с оригинальной контрастной иллюстрацией. Внутри статьи рисунки, сравнения и схемы размещаются рядом с тем абзацем или разделом, который они поясняют. Печатная фактура допустима для концептуальных иллюстраций, а схемы используют живой текст, тонкие линии и один акцент PAPER v2.

Метаданные `editorialFigures` хранят локализованные подписи и привязку к заголовку раздела. Отдельные фигуры сохраняют нумерацию исходных абзацев и привязки комментариев. Для количественных сравнений рядом с числом указываются единицы и источник. Гипотезы, условные примеры и сгенерированные иллюстрации подписываются по своему назначению.

## Движение мастхеда и реплики

На главной 12 эллипсов с постоянным шагом 15° вращаются вокруг общего центра как одна группа. Полный оборот занимает 96 секунд. Не анимировать эллипсы по отдельности. Кнопка управления доступна с клавиатуры. При системной настройке уменьшенного движения геометрия статична.

Авторская реплика сохраняет исходный абзац и его привязку к комментариям. Круглый маркер содержит инициалы, имя подписано рядом. Прямая речь другого человека оформляется цитатой с именем и ссылкой на источник.

## Открытие практического гайда

Поле `editorialLead` позволяет собрать заголовок, лид, ссылку на встроенный инструмент и фоновую иллюстрацию в одной композиции PAPER v2. На телефоне рисунок располагается между заголовком и лидом. Концептуальный рисунок остаётся декоративным, а ссылка на инструмент доступна с клавиатуры. Заголовок, авторские абзацы, карточка в архиве и социальное превью берутся из существующих полей.

## Реплики внешних авторов и видео (10.12.2026)
Использовать существующий общий компонент `editorialReplies` с `kind: source-summary` для пересказа внешней позиции; не оформлять пересказ как прямую цитату. Привязка к исходному абзацу и проверенному URL из `sources` сохраняет комментарии. При наличии проверенной фотографии и лицензии — круглый портрет, имя, роль, подпись об авторстве фото, ссылка на источник и лицензия. Видео — кликабельное оригинальное превью с названием и прямой ссылкой на публикацию автора, без autoplay и подмены оригинального материала. Для всех опубликованных языков локализовать подписи. В REGULATION / 001 — Дваркеш Патель; оригинальный thumbnail YouTube и лицензированное фото Wikimedia Commons (TechCrunch, CC BY 4.0, кадрирование). Внешние изображения зависят от доступности хостов; прямые текстовые ссылки остаются доступны. Не изменять авторский текст ради карточки.


### 2026-12-15 · Author portfolio composition

The owner approved Cinema After Death as the primary composition reference for the personal portfolio after rejecting the first dossier layout. The shared `profile-*` component now uses a wide film sequence, large name, project-level credits, two-column stills, native media and compact About/Contact. It remains on the PAPER base; a dark audio panel identifies the sound work within this page type. Use original, attributed media, not imagery from the reference. The portrait follows the work. No separate pages for professional roles, speculative projects presented as finished films or decorative motion. No animation starts automatically. This component does not change journal prose, article grids or product interfaces. Browser visual acceptance for this revision is pending; see LEO_LEIMAN_PROFILE.md.

### 2026-12-15 · Author portfolio typography

Owner-requested correction after checking the references' live computed styles: `profile-*` uses Arial/Helvetica Regular 400 for the name and large display accents, with locally embedded IBM Plex Mono Regular 400 for project titles, prose, navigation and credits. Project titles reach 54px with 1.08 leading and −.04em tracking; prose is 16px/1.75, metadata 12–14px. Do not restore generic Inter across this component or synthesize bold weights. IBM Plex Mono is our choice for consistent monospaced rendering, not a claim about the reference's exact font. Preserve its full SIL OFL license in deployed assets and standalone exports. Journal/article Inter and PAPER tokens stay unchanged. Full evidence, source and browser-acceptance limitations: `LEO_LEIMAN_PROFILE.md`.

### 2026-12-15 · Film visual-development chapter

The owner requested a generated film study around Last People / The Last of Us. The existing author page now supports a featured visual-development project before the completed studio work. Use a native wide player and three sequential image groups; full-width framing alternates with two-column pairs, becoming one column on phones. Preserve each image's original aspect ratio. No decorative image motion starts on page load. Generated fictional characters and still-image animatics carry visible format/status labels. Low-angle and lens specifications are creative targets, not historical photographic metadata. The shared author typography remains unchanged. Social images derive from the current featured poster without cropping the face.
