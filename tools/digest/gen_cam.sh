#!/bin/bash
# usage: gen_cam.sh IDX CAM(a|b) A B  — slice VO [A,B], pad to ceil(len+0.25), Wan 3.0 1080p
i=$1; c=$2; A=$3; B=$4; D=/tmp/claude-0/s/164325057938/scratchpad/digest
DUR=$(python3 -c "import math;print(max(3,math.ceil($B-$A+0.25)))")
ffmpeg -nostdin -v error -y -ss $A -to $B -i $D/voice_full.wav -af "apad=whole_dur=$DUR" -t $DUR -ar 48000 -ac 1 $D/cam/seg$i.wav
higgsfield generate create wan3_0 --image $D/studio_${c}_720.jpg --audio $D/cam/seg$i.wav --duration $DUR --resolution 1080p --aspect_ratio 16:9 --prompt "$(cat $D/work/prompt_$c.txt)" --wait --wait-timeout 40m > $D/cam/seg$i.log 2>&1
URL=$(grep -o 'https://[^ ]*\.mp4' $D/cam/seg$i.log | tail -n 1)
[ -n "$URL" ] && curl -s -o $D/cam/seg$i.mp4 "$URL" && echo "seg$i ok $DUR" || echo "seg$i FAIL $DUR"
