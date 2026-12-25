# Рождественское поздравление Arnold (25.12.2026)

- **Кружок:** один дубль 22 с, Higgsfield Happy Wan (`happy_wan`, 1:1, фото + кадр комнаты + голос). Промпт в `prompt.txt`.
- **Голос:** ElevenLabs `eleven_v4`, Raj. `fit.py` и `happy_fit.py` сажают чистую запись на губы клипа, фразы режутся только в паузах.
- **Звук и файлы кружка:** `finish.py` (комната, −15 LUFS) и `pack.py` (720 и 640).
- **Reels / Stories 9:16:** `reel_note.py clip.mp4 voice.wav out.mp4` — фон Noir, снег, заголовок «Merry Christmas, India», безопасные зоны.
- **Субтитры в кружке:** `words.py <рабочая папка>` считает время каждого слова (ElevenLabs + проверка по голосу), результат в `subs.json`; рендер с `--subs subs.json`: по одному слову, Manrope, изумрудная плашка с золотой рамкой.

Лимиты длины с нашим звуком: Wan 3.0 выше 15 с падает; Happy Wan до 45 с, Muse Video 2.0 до 30 с, Intone до 30 с.
