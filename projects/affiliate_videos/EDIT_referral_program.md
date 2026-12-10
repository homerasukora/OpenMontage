# YouTube «Referral Program» (январь) — монтаж

Итог: `renders/ganesha_referral_program_16x9.mp4` — 1920×1080, 30 fps, 2:02, −15.9 LUFS.
Сценарий: Google Doc «Ganesha Pay YT Script — Referral Program (январь)», источник `referral_jan.py`.

## Пайплайн
1. **Озвучка** — ElevenLabs `eleven_v4`, голос Raj, 16 частей, 913 кредитов. Проверка распознаванием: все слова на месте.
2. **Анимация** — Higgsfield Wan 3.0, 1080p, 16:9; фронт 11 частей, бок 03, 06, 09, 12, 15. 129 сек клипов = 387 кредитов.
   **Новое:** аудио дополняется тишиной точно до длины клипа (`ceil(голос + 0.25 с)`), поэтому Wan не вставляет паузы и запинки.
   Скрипт `ref/wan_one.sh`. В Agent Program без этого было 11 запинок на 16 частей, здесь — ни одной.
3. **Синхрон** — `place_voice.py`: видео 1:1, оригинальный голос без растяжения; где Wan сократил паузу (p14), пауза в голосе
   укорачивается так же. Совпадение огибающей звука с клипом 0.98–1.00 по секундам (кроме начала p09/p10, где Wan переозвучил первые слова).
4. **Монтаж** — `tools/ganesha_affiliate/ref_render.py` (тот же стиль, что Agent Program: Noir, стеклянные плашки, светящиеся линии,
   плавные проявления, субтитры по словам с золотыми ключевыми словами, финальная карточка уезжает в центр).
5. **Звук** — голос + бэд `bed.py` (−18 dB), лимитер, −15.9 LUFS.

## Сцены
| Часть | Режим | Графика |
|---|---|---|
| 01 | камера | Сеть: You + друзья + Telegram-группы → «₹0» |
| 02 | камера крупно | Разовый бонус (график-всплеск), «Terms» меняются, «Let's fix that» |
| 03 | графика + кружок | Шкала «up to 5%» Referral commission, человечки «per trader you bring in», Lifetime: месяцы, монеты, ∞ |
| 04 | камера крупно | «Arnold · Manager · Ganesha Pay», «Referral program», шаги 1-2-3 |
| 05 | графика + кружок | Invite → Your link → Sign up → Onboarding |
| 06 | графика + кружок | Academy: 12 модулей, тесты, Final exam, Dashboard открыт |
| 07 | камера | «Your people»: Trained in Academy / Support 24/7 |
| 08 | камера | You + «Your name» → люди с галочками доверия, «Clear from day one» |
| 09 | графика + кружок | Trader: PayIn 3% / PayOut 1%, монеты по каждой операции |
| 10 | графика + кружок | Шкала «up to 5%» Referral commission, Your format → Manager confirms |
| 11 | графика + кружок | Столбики с человечками, линия дохода; What you control: Who you bring in / How well they work |
| 12 | камера | «Grow your team»: No ad budget / Personal contacts / Local communities / Media buyers to scale |
| 13 | графика + кружок | Дашборд «Your team»: строки трейдеров, активность, график дохода |
| 14 | графика + кружок | «It's your team»: человечки кольцами, общая линия роста, «Show what you've built» |
| 15 | камера целиком | Your network → Your team |
| 16 | финальная карточка | «Ask about your referral commission · Talk to our manager», «Link in the description» |

При загрузке: YouTube Studio → AI use = Yes.
