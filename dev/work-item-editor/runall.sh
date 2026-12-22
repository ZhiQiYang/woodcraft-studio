#!/usr/bin/env bash
# 全回歸：重建＋所有測試。基準：只有「t105c 未過 7」和「tA116 fail 3」是已知失敗
cd "$(dirname "$0")"; . ./env.sh
bash rebuild.sh build2 2>&1 | tail -14
export MOD=mod87.mjs HTML=build2/work-item-editor.html
OUT="$(mktemp -d)"; trap 'rm -rf "$OUT"' EXIT
cp mod87.mjs par/mt/out.mjs; cp mod87.mjs par/mt9/out.mjs
# 教學頁：建到 tut/_out/qs，最後兩支搜尋檢查要用
(cd tut && node build.mjs _out/qs | tail -1)
# 每行一支測試：名稱<Tab>指令。互不相依，同時跑 JOBS 支（預設 CPU 數，最多 4）
{
  for t in t108 t111 t105c; do printf '%s\tnode %s.mjs\n' $t $t; done
  printf 't110\tcd par/mt && node t110.mjs\nt109\tcd par/mt9 && node t109.mjs\n'
  for t in rv116/A/tAb rv115/B/tB rv115/B/tB2 rv115/C/t_view rv115/D/wl_typed2 rv116/A/tEb rv115/F/tF rv116/A/tA116 rv117/C/tA116 rv116/B/tB116 rv117/A/tB116_w rv116/C/tC rv116/D/t_hl rv116/D/t_relbox rv116/D/t_wl rv116/D/t_ghost rv117/A/tA117 rv117/B/tB117 rv117/C/tC117 rv117/D/t_split rv115/C/t_phone rv117/int/tInt $(ls rv119/*/t119*.mjs | sort | sed 's/\.mjs$//') rv118/D/t118B rv118/D/t118C rv119/V/tV rv119/W/tW rv119/X/tX wip/tU $(ls rv12*/*/t12*.mjs | sort | sed 's/\.mjs$//') rv119/S/tS rv119/S/tS2; do printf '%s\tnode %s.mjs\n' $t $t; done
} > "$OUT/list"
one() { local c f; c="$(sed -n "$1p" "$OUT/list" | cut -f2-)"; f="$OUT/$(printf %04d "$1")"; bash -c "$c" > "$f.txt" 2>&1; echo $? > "$f.rc"; }
export -f one; export OUT
J="${JOBS:-$(nproc 2>/dev/null || echo 2)}"; [ "$J" -gt 4 ] && J=4
seq 1 "$(wc -l < "$OUT/list")" | xargs -n 1 -P "$J" bash -c 'one "$1"' _
# 照清單順序印結果。沒印出「幾項通過」就結束的（程式中斷）列成「中斷」，不能當成通過
BAD=0; i=0
while IFS=$'\t' read -r n c; do i=$((i+1)); f="$OUT/$(printf %04d $i)"
  L="$(grep -v __JSON__ "$f.txt" | grep -iE 'pass|通過|fail|未過' | grep -vE '^ *(ok|✗)' | tail -1)"
  if [ -z "$L" ] || grep -q '^Node\.js v' "$f.txt"; then echo "$n: 中斷（exit $(cat "$f.rc")） $(grep -m1 -E '^[A-Za-z]*Error' "$f.txt" | cut -c1-160)"; BAD=$((BAD+1)); continue; fi
  echo "$n: $L"
  if echo "$L" | grep -qE 'fail[: ]*[1-9]|, *[1-9][0-9]* fail|未過 *[1-9]|[1-9][0-9]* 失敗'; then grep '✗' "$f.txt" | head -5 | cut -c1-200; BAD=$((BAD+1)); fi
done < "$OUT/list"
echo "runall：$i 支，其中 $BAD 支有失敗或中斷（基準 2 支：t105c 未過 7、rv116/A/tA116 fail 3）"
