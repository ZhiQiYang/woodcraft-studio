#!/usr/bin/env bash
# 全回歸：重建＋所有測試。基準：只有「t105c 未過 7」和「tA116 fail 3」是已知失敗
cd "$(dirname "$0")"; . ./env.sh
bash rebuild.sh build2 2>&1 | tail -14
export MOD=mod87.mjs
echo -n "t108 "; node t108.mjs 2>&1 | tail -1
echo -n "t111 "; node t111.mjs 2>&1 | tail -1
echo -n "t105c "; node t105c.mjs 2>&1 | grep 通過
cp mod87.mjs par/mt/out.mjs; cp mod87.mjs par/mt9/out.mjs; (cd par/mt && echo -n "t110 " && node t110.mjs 2>&1 | tail -1); (cd par/mt9 && echo -n "t109 " && node t109.mjs 2>&1 | tail -1)
for t in rv116/A/tAb rv115/B/tB rv115/B/tB2 rv115/C/t_view rv115/D/wl_typed2 rv116/A/tEb rv115/F/tF rv116/A/tA116 rv117/C/tA116 rv116/B/tB116 rv117/A/tB116_w rv116/C/tC rv116/D/t_hl rv116/D/t_relbox rv116/D/t_wl rv116/D/t_ghost rv117/A/tA117 rv117/B/tB117 rv117/C/tC117 rv117/D/t_split; do echo -n "$t: "; node $t.mjs 2>&1 | tail -1; done
echo -n "phone: "; HTML=build2/work-item-editor.html node rv115/C/t_phone.mjs 2>&1 | tail -1
echo -n "tInt: "; node rv117/int/tInt.mjs 2>&1 | grep -v __JSON__ | tail -2
for t in $(ls rv119/*/t119*.mjs 2>/dev/null | sort); do echo -n "$t: "; MOD=mod87.mjs HTML=build2/work-item-editor.html node $t 2>&1 | tail -1; done
echo -n "t118B "; node rv118/D/t118B.mjs 2>&1 | tail -1
echo -n "t118C "; node rv118/D/t118C.mjs 2>&1 | tail -1
echo -n "tV "; node rv119/V/tV.mjs 2>&1 | tail -1
echo -n "tW "; node rv119/W/tW.mjs 2>/dev/null | grep "tW pass"
echo -n "tX "; node rv119/X/tX.mjs 2>&1 | tail -1
echo -n "tU "; MOD=mod87.mjs HTML=build2/work-item-editor.html node wip/tU.mjs 2>&1 | tail -1
for t in $(ls rv12*/*/t12*.mjs 2>/dev/null | sort); do echo -n "$t: "; MOD=mod87.mjs HTML=build2/work-item-editor.html node $t 2>/dev/null | tail -1; done
# 教學頁：建到 tut/_out/qs 再跑搜尋檢查
(cd tut && node build.mjs _out/qs | tail -1)
echo -n "tS "; node rv119/S/tS.mjs 2>&1 | tail -1
echo -n "tS2 "; node rv119/S/tS2.mjs 2>&1 | tail -1
