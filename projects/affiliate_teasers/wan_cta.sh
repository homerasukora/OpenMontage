timeout 900 higgsfield generate create wan3_0 --image cut.png --audio cta.wav --duration 5 --resolution 1080p --aspect_ratio 1:1 --prompt "$(cat wan_cta.txt)" --wait --wait-timeout 14m --json > wan_cta.json 2>&1
python3 -c "
import json;d=json.load(open('wan_cta.json'));d=d[0] if isinstance(d,list) else d;print(d['result_url'])" > wan_cta.u && curl -s -o wan_cta.mp4 "$(cat wan_cta.u)"; ffprobe -v error -show_entries stream=width,height,r_frame_rate,nb_frames -of csv=p=0 wan_cta.mp4
