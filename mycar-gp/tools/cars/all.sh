#!/bin/sh
# 23台をまとめて作り直す（4つに分けて同時に動かす）
cd "$(dirname "$0")"
for g in 1,2,3,4,5,6 7,8,9,10,11,12 13,14,15,16,17,18 19,20,21,22,23; do python3 extract.py $g > "/tmp/car_$g.log" 2>&1 & done; wait
cat /tmp/car_*.log | grep -i -A3 "error" ; cat /tmp/car_*.log | grep -c KB
