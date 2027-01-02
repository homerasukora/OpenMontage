# Affiliate video teasers (16:9 and 9:16, 14.9 s)

Teasers of the «Agent Program» YouTube video (content plan 02.01). Scenes, clips and voice are those of the full video
(`tools/ganesha_affiliate/aff_render.py`, `place_voice.py`, script in `projects/affiliate_videos/agents_jan.py`).

Cut: «What if every person you bring in became part of your own team?» → «What do you earn?» → «Agent commission goes up to five percent.»
→ «The more active traders in your team, the higher your income.» → end card.

- **16:9**: YouTube logo, «Watch the full video», «Link below», cut-out Arnold.
- **9:16**: YouTube logo and «Watch the full video» in the centre, no «link below» text; everything below y = 1400 stays empty for the link sticker.

Files: `teaser.py` (renderer and sound mix: `wide|tall|audio`), `aff_render.py` (working copy of the 16:9 scene code), `asr.py` (word timings for
`place_voice.py`), `cut.txt` (still of Arnold on green), `wan_cta.txt` / `wan_cta.sh` (lip-synced clip for the end card), `sync.py` (lip-sync check),
`yt.svg` (YouTube logo, version for dark backgrounds, from the iconify `logos` set).
Work dir (env `ANN`): `aff/{vo,wan,asr,casr}` → `place_voice.py aff` → `teaser.py`. Final sound: −15.5 LUFS, peak −1.6 dBFS.
