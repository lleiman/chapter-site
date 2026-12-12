# Distribution Intelligence — обязательный редакционный стандарт
2026-12-01. Для каждой публикации, анонса и продукта LEIMAN LAB.
- Только HTTPS и https://leimanlab.com. RU /articles/<slug>, EN /en/articles/<slug>, для продуктов прямой канонический маршрут. Перед выпуском проверить HTTP 200, язык, содержание и OG.
- Внешние ссылки: utm_source, utm_medium, utm_campaign обязательны; utm_content — уникальная метка размещения. Нижний регистр, ASCII, дефисы. Без персональных данных. Кампания — slug или уникальный код Distribution Engine. Внутренние ссылки, canonical, sitemap, hreflang, RSS и первоисточники без UTM.
- Каналы: vc/referral, telegram/messenger, instagram/social, linkedin/social, reddit/social, substack/email, newsletter/email, medium/referral, researchgate/referral, external/referral.
- VC: https://leimanlab.com/articles/human-voice?utm_source=vc&utm_medium=referral&utm_campaign=human-voice&utm_content=vc-post-01
- Telegram: https://leimanlab.com/articles/human-voice?utm_source=telegram&utm_medium=messenger&utm_campaign=human-voice&utm_content=tg-post-01
- Подготовить адаптированные материалы для VC, Telegram, Reels, LinkedIn, Reddit, Substack. Зафиксировать уникальную ссылку, канал, язык, дату и фактический URL публикации в Distribution Engine (/seo-radar). planned != published. Не спамить.
- Сравнивать охват, переходы, условные дочитывания, скачивания и целевые действия отдельно, за одинаковые 24ч/7д/30д. Google Search Console измеряет поисковые клики и показы, не все посещения.
- UTM имеет приоритет; реферер — лишь наблюдаемый домен. Неизвестный источник не приписывать VC/Google. Не восстанавливать историю искусственно. Сохранять /data и старые счётчики, не хранить сырые IP или полный реферер. Публично только агрегаты.
- Перед релизом проверять генераторы ссылок, документацию, аналитику и фактический deploy. Записывать результаты и ограничения. 

## Implementation (2026-12-01)
Public /analytics adds grouped article sources from existing UTM and new observed referrers; unknown includes missing historic tags. Separate site counter covers sitemap pages, distinct approximate daily page visits, UTC, retained up to 400 observed days; no historical backfill. Site and article metrics are not additive. Existing campaign tags remain unchanged; new campaigns use standardized medium. External platform impressions and true conversion attribution still require separately connected/imported data.

## 2026-12-08 · Growth Intelligence v2

- Общий генератор для SEO Radar и редактора Telegram использует обязательные четыре UTM. Канонический URL, язык, код кампании и метка размещения проверяются в реестре.
- Реестр содержит проверенные публичные записи Telegram и VC. Исходные ссылки без полного набора UTM или с ошибочной разметкой остаются без статистики по посту. Новая размеченная ссылка для такого поста отображается отдельно и не меняет опубликованный материал. Исторические счётчики по меткам сохраняются.
- 24 ч, 7 и 30 дней рассчитываются по завершённым часам UTC из существующих событий. Время старта измерений показывается в интерфейсе. Переходы, дочитывания, скачивания, клики Telegram и подтверждённые действия показаны отдельно.
- Охват, показы и клики площадки импортируются как наблюдения с источником и периодом в закрытом SEO Radar. Они не суммируются с метриками сайта. Для автоматического импорта нужен доступ к метрикам соответствующей площадки.

## International Distribution Atlas — 2026-12-09 (draft PR)
Candidate registry: `content/distribution-atlas.json`, rendered on RU/EN SEO Radar. 22 candidates with distinct source IDs, market, locale, target topic, priority hypothesis, policy source, review gate, account/publication/payout status. New IDs are admitted by the same `distribution-links.js` and `traffic-sources.mjs` allowlists. Use `utm_medium=referral` for new Atlas channels, existing mediums unchanged; assign stable campaign and unique actual placement ID. Verify rules again before submitting. Do not automate Hacker News or supply AI-generated/AI-edited text there; Analytics Vidhya prohibits AI-generated content. For all channels, do not bypass moderation, buy engagement or assume seller eligibility. Platform listing is not an account, publication, revenue or audience-size claim. Verify payment eligibility, local tax/identity requirements, fees and refund handling before any paid listing. Existing Distribution Engine remains source of truth for actual post URL, date, reach and confirmed conversion. Public candidate rows contain no private account data. Full translations live on LEIMAN LAB; external adaptations must respect rights and platform rules. Manual policy recheck and payout eligibility pending where marked.

## Календарь · 2026-12-12

Размеченные размещения из календаря проецируются в SEO Radar с теми же ID и событийными окнами. Факт требует уникального подтверждения. Исторические кампании управляются в SEO Radar. Агрегаты Telegram фиксируются отдельно. См. [EDITORIAL_CALENDAR.md](EDITORIAL_CALENDAR.md).
