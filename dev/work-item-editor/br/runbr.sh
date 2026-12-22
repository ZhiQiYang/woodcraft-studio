#!/usr/bin/env bash
# 瀏覽器回歸：同時跑 JOBS 支（預設 3）。用法：T160=… [HTML=…] bash br/runbr.sh [測試名…]（不給名稱＝全部 v12*.cjs；v120F-col 只列畫面提示、不計分，不在內）
cd "$(dirname "$0")/.."; export OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
# 先複製一份再測：runall.sh 開頭會重新組裝 build2，直接讀會讀到組到一半的檔案
cp "${HTML:-build2/work-item-editor.html}" "$OUT/app.html"; export HTML="$OUT/app.html"
[ $# -gt 0 ] || set -- $(ls br/v12*.cjs | xargs -n 1 basename | sed 's/\.cjs$//' | grep -v '^v120F-col$' | sort -r)
printf '%s\n' "$@" | xargs -P "${JOBS:-3}" -I{} bash -c 'timeout 300 node br/{}.cjs > "$OUT/{}.txt" 2>&1; r=$?; L="$(grep -E "pass [0-9]+ fail" "$OUT/{}.txt" | tr "\n" " ")"; echo "{}: ${L:-中斷（exit $r）}"; grep "✗" "$OUT/{}.txt" | cut -c1-300'
