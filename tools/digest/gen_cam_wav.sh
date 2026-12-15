#!/bin/bash
# usage: gen_wav.sh NAME CAM(a|b) WAV — pad to ceil(len+0.25), Wan 3.0 1080p
n=$1; c=$2; w=$3; D=/tmp/claude-0/s/164325057938/scratchpad/digest
DUR=$(python3 -c "import math,subprocess;d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0','$w']));print(max(3,math.ceil(d+0.25)))")
ffmpeg -nostdin -v error -y -i $w -af "apad=whole_dur=$DUR" -t $DUR -ar 48000 -ac 1 $D/v2/$n.pad.wav
higgsfield generate create wan3_0 --image $D/studio_${c}_720.jpg --audio $D/v2/$n.pad.wav --duration $DUR --resolution 1080p --aspect_ratio 16:9 --prompt "$(cat $D/work/prompt_$c.txt)" --wait --wait-timeout 40m > $D/v2/$n.log 2>&1
URL=$(grep -o 'https://[^ ]*\.mp4' $D/v2/$n.log | tail -n 1)
[ -n "$URL" ] && curl -s -o $D/v2/$n.mp4 "$URL" && echo "$n ok $DUR" || echo "$n FAIL $DUR"
