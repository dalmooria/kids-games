#!/bin/bash
# agy 에게 공룡 그림을 한 종씩 차례로 맡긴다. (배포에는 쓰이지 않음)
# 사용: make.sh <원본 폴더> <시작할 시각, 초 단위 epoch. 바로 하려면 0> <종류>...
# 이미지 도구에는 agy usage 에 나오지 않는 한도가 있다(5시간에 14장쯤). 바닥나면 멈추고, 다시 돌리면 빠진 그림부터 이어서 한다.
# 모든 권한을 푸는 옵션은 쓰지 않는다.
set -uo pipefail
here=$(cd "$(dirname "$0")" && pwd); root=$1; start=$2; shift 2
while [ "$(date +%s)" -lt "$start" ]; do sleep 20; done
full() { [ -s "$root/$1/$1_hatch.png" ] && [ -s "$root/$1/baby.png" ] && [ -s "$root/$1/adult.png" ]; }
for kind in "$@"; do
  full "$kind" && { echo "$kind 이미 있음"; continue; }
  python3 "$here/brief.py" "$kind" "$root" > /dev/null
  cd "$root/$kind" || exit 2
  agy --sandbox --mode accept-edits --model gemini-4-neon-high \
    --settings '{"permissions":{"allow":["command(ls)","command(cp)","command(mv)","command(file)","command(sips)"]}}' \
    --print-timeout 1500s -p "$(cat brief.md)" > out.txt 2>&1
  if full "$kind"; then echo "$kind 끝"; else
    echo "$kind 못 끝냄: $(grep -oE 'reset after [0-9hms]+' out.txt | tail -1)"
    grep -q 'reset after' out.txt && exit 3
  fi
done
