#!/bin/bash
# usage: wan_one.sh NN  — Wan 3.0 1080p lip-sync for part NN; audio padded with silence to exactly the clip length
i=$1; D=/tmp/claude-0/-home-user/7c5690c1-77ca-5715-b441-4cc8e349293a/scratchpad/ref
case $i in 03|06|09|12|15) IMG=$D/arnold_side.jpg; P=$(cat $D/wan_side.txt);; *) IMG=$D/arnold_front.png; P=$(cat $D/wan_front.txt);; esac
DUR=$(python3 -c "import math,subprocess;d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0','$D/vo/p$i.wav']));print(max(3,math.ceil(d+0.25)))")
ffmpeg -nostdin -v error -y -i $D/vo/p$i.wav -af "apad=whole_dur=$DUR" -t $DUR -ar 48000 -ac 1 $D/vo_pad/p$i.wav
higgsfield generate create wan3_0 --image $IMG --audio $D/vo_pad/p$i.wav --duration $DUR --resolution 1080p --aspect_ratio 16:9 --prompt "$P" --wait --wait-timeout 40m > $D/wan/p$i.log 2>&1
URL=$(grep -o 'https://[^ ]*\.mp4' $D/wan/p$i.log | tail -1)
[ -n "$URL" ] && curl -s -o $D/wan/p$i.mp4 "$URL" && echo "p$i ok $DUR" || echo "p$i FAIL $DUR"
