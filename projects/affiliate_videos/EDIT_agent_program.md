# YouTube «Agent Program» (январь) — монтаж

Итог: `renders/ganesha_agent_program_16x9.mp4` — 1920×1080, 30 fps, 2:00, −16.4 LUFS (пик −1.4 dB).

## Пайплайн
1. **Озвучка** — ElevenLabs `eleven_v4`, голос *Raj – Indian English Ads & Social* (как в «Who we are»), 16 частей = 16 кадров сценария
   «Ganesha Pay YT Script — Agent Program (январь)». Проверка распознаванием (Parakeet): все слова на месте.
2. **Анимация** — Higgsfield Wan 3.0, 1080p, 16:9, фото студии + аудио части. Фронт: 11 частей; боковой ракурс: 03, 06, 09, 12, 15 (~30 %).
   Wan растягивает свой звук на 15–28 % → губы подгоняются к чистой озвучке по словам (`align.py`, карты в `aff/maps`).
3. **Монтаж** — `tools/ganesha_affiliate/aff_render.py` (Noir: оникс + изумруд, золото, Cormorant + Manrope, стеклянные плашки,
   Арнольд в кружке на графике, субтитры из текста сценария с таймингами распознавания, золотые ключевые слова).
4. **Звук** — голос + спокойный бэд `bed.py` на −21 dB, loudnorm −16 LUFS, лимитер.

## Сцены
| Часть | Ракурс / режим | Графика |
|---|---|---|
| 01 | фронт, сдвиг влево | Карточка Telegram-группы с вопросами → «Your network → your team» |
| 02 | фронт, крупнее | Плашка «Arnold · Manager · Ganesha Pay», «Agent program» |
| 03 | бок, сдвиг влево | «P2P processing in India», карточки 5+ years / 3,000+ traders |
| 04 | графика + кружок | Merchant → Trader → Commission |
| 05 | графика + кружок | Панель «Find traders»: друзья, Telegram/WhatsApp, своя аудитория |
| 06 | бок, сдвиг влево | Your link → Sign up with email → Ganesha Pay Academy |
| 07 | графика + кружок | «Onboarding»: 12 модулей, тесты, финальный экзамен, доступ к кабинету |
| 08 | фронт, сдвиг влево | «On our side»: Training / Onboarding / Support 24/7 |
| 09–10 | графика + кружок | «Agent commission up to 5%*» + сноска про точную ставку у менеджера |
| 11 | фронт, сдвиг влево | «Lifetime · while your traders stay active», Month 1/2/3 |
| 12 | графика + кружок | График «More active traders → higher income» (без сумм) |
| 13 | графика + кружок | Макет дашборда агента (без реальных данных и сумм) |
| 14 | фронт, крупнее | Simple / Transparent |
| 15 | бок, целиком | «Build your own team» |
| 16 | финальная карточка | Логотип, «Message our manager», «Link in the description» |

При загрузке: YouTube Studio → AI use = Yes (Арнольд — сгенерированный ведущий).
