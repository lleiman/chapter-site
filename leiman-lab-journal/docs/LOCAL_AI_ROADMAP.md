# LOCAL AI / Research roadmap v0.1
2026-12-03 · LEIMAN LAB / AI INDEX · proposed series within the existing ai rubric, story "LOCAL AI".
Owner: Lev Leiman. Dates below are editorial targets, not scheduled jobs or publication claims.

## Research question
What useful work can ordinary consumer hardware actually perform with local AI, at what latency, quality, memory, disk and cost? Distinguish (1) a loadable model, (2) a usable workload, (3) an end-to-end reliable workflow. No equivalence between model size and quality, no "deep research" claim without retrieval, tools, citations and verification. Offline inference is separate from initial downloads, networked search and hosted integrations.

## Editorial map
| ID | Target | RU / EN topic | Search intent | Tool or deliverable |
|---|---|---|---|---|
| 001 | Dec 3 draft | Какие нейросети потянет твой компьютер? / What AI models can my PC run? | hardware compatibility / local AI | Local AI Index capability profile v0.1, offline HTML |
| 002 | Dec 7 | Локальный ИИ на Mac / Local AI on Apple Silicon | Mac local LLM, unified memory | Apple Silicon profiles, MLX/Ollama comparison |
| 003 | Dec 10 | Нейросети для видеокарт 4–8 ГБ / Local AI on 4–8GB GPUs | budget VRAM | low-memory text/image/transcription tests |
| 004 | Dec 14 | 12–16 ГБ VRAM: рабочая станция / Local AI on 12–16GB GPUs | midrange GPU | measured task profiles |
| 005 | Dec 17 | 24 ГБ VRAM: текст, изображения, видео / 24GB AI workstation | 24GB GPU | sequential workloads and Wan reference run |
| 006 | Dec 21 | Как запустить ИИ без интернета / Run AI offline | installation and privacy | platform-specific setup, network audit checklist |
| 007 | Dec 24 | Сколько памяти нужно нейросети / How much memory does local AI need? | RAM, VRAM, quantization, KV cache | memory budget worksheet, measured versus estimated |
| 008 | Dec 28 | Свой исследователь без облака / Your local research assistant | RAG, private PDFs, evidence | corpus retrieval demo, citation accuracy protocol |
| 009 | Jan 4 | Локальная нейросеть для кода / Local coding assistant | local coding agent | repository tasks, tests, tool permission boundaries |
| 010 | Jan 7 | Генерация изображений дома / Local image generation | SD, FLUX, ComfyUI | fixed prompt/resolution, memory and time |
| 011 | Jan 11 | Локальное видео / Local AI video | Wan, local animation | fixed clip, quality, seconds per usable shot |
| 012 | Jan 14 | Голос, субтитры и звук / Local voice and audio | Whisper offline | transcription WER, TTS and licensing candidates |
| 013 | Jan 18 | Локальный ИИ или облако / Local AI vs cloud economics | electricity, subscription, GPU cost | TCO / break-even calculator |
| 014 | Jan 21 | Как собрать ПК для ИИ / Build an AI PC | hardware purchase | task-based configuration planner, verified live prices |
| 015 | Jan 25 | Лаборатория ИИ без интернета / Offline AI studio | production pipelines | tested workflows, tool chain and security checklist |
| 016 | Jan 28 | Local AI Benchmark / Hardware atlas | compare hardware | reproducible voluntary benchmark registry design |

## Product architecture
One Local AI Index, shared data model and offline bundle; no cloned calculators per article. Reuse PAPER v2 tokens and Research Kit conventions. Capability cards contain task, expected artifact, candidate model or pipeline, prerequisites, known constraints, evidence URL, evidence date, and status. Support GPU VRAM, Apple unified memory, CPU RAM separately; never sum VRAM+RAM as equivalent fast memory. Disk footprint is not runtime memory. If an exact build size exceeds a user-specified budget, label only that build as over budget, not impossible on all runtimes. Offloading and smaller quantization may change results. No speed estimate without measurement. Browser scan optional later and cannot promise exact RAM/VRAM. No telemetry in offline kit. No purchase recommendation without current regional prices.

## Reproducible experiments (planned)
TXT: fixed 20 factual extraction questions, report exact match and unsupported claims. RAG: frozen corpus, citation support and retrieval recall. CODE: isolated repository, tests passed and wall time, no production credentials. IMG: same prompt/seed/settings where possible, review acceptance rate, resolution and peak memory. VID: fixed 5 s reference scenario, record resolution/fps, wall time, peak RAM/VRAM, output acceptance. ASR: consented or public test audio, WER/CER and real-time factor. For all, log OS, CPU/GPU, memory, exact weights/hash/quantization, runtime version, context, temperature, warm/cold runs, power if measured, test date, failures. Record independently verified vs user-reported results separately. No data collection until privacy/consent/retention and publication policy approved. Do not equate memory or model benchmark scores with real task accuracy.

## Localization
RU and EN initial release. ES and PT-BR pilot on the compatibility hub and issues 001/002/003; localize queries and setup examples, not only translations. JA next if measured demand warrants. Hindi and Indonesian experimental, after English traffic in India and local query evidence. Server currently supports RU/EN only: language registry, canonical, reciprocal hreflang, localized metadata, routes, sitemap and interface QA required before publishing new locales. Observe 30/60/90-day search impressions, clicks, indexing, tool use, downloads per locale; targets not measured traffic. Avoid bulk low-value translations. Use DISTRIBUTION_RULES.md and record actual campaigns, not planned as published.

## Status / 2026-12-03
Roadmap prepared, first issue and local profile release candidate prepared separately. Existing AI Index 38 entries unchanged. Primary-source sample refreshed for local use cases; no hardware tests conducted. Release requires full verification; no claims of published benchmark database or automatic scanner.

## Release candidate 2026-12-03
Owner requested all seven languages at once. First article and profile prepared for RU, EN, ES, PT-BR, JA, HI, ID. Local tool uses exact Ollama file sizes as screening data, not actual memory or speed. Image/video status stays conditional; no automatic hardware scanner and no measured hardware performance. Additional languages are machine-assisted editorial adaptations, not native-speaker-reviewed; global journal UI not localized. Track search outcomes before translating archives.
