#!/usr/bin/env bash
# 重建編輯器：base118.html + 依序套 post118*.py、post119*.py、post12*.py → <輸出資料夾>/work-item-editor.html，並抽出 mod87.mjs
set -e
cd "$(dirname "$0")"; . ./env.sh
WD="${1:-build2}"; mkdir -p "$WD"; cp base118.html "$WD/work-item-editor.html"
PY="$(command -v python3 || command -v python)"
for p in $(ls post11[89]*.py post12*.py 2>/dev/null | LC_ALL=C sort); do "$PY" "$p" "$WD/work-item-editor.html"; done
# 線上版（交接時 119X＝f8f7fa5dfc3837e4）是 CRLF：修補檔用文字模式寫檔，Windows 上 \n 自動變 \r\n、Linux 上不會。
# 這裡一律轉成 CRLF，兩個平台產物逐位元組相同（在 Windows 上已是 CRLF，轉換不改變內容）。
"$PY" - "$WD/work-item-editor.html" <<'PY'
import sys,io
p=sys.argv[1]; s=io.open(p,encoding='utf-8',newline='').read().replace('\r\n','\n')
io.open(p,'w',encoding='utf-8',newline='').write(s.replace('\n','\r\n'))
PY
"$PY" - "$WD/work-item-editor.html" <<'PY'
import sys,re,io
s=io.open(sys.argv[1],encoding='utf-8').read(); m=re.search(r'<script type="module">(.*?)</script>',s,re.S)
io.open('mod87.mjs','w',encoding='utf-8',newline='\n').write(m.group(1))
PY
node --check mod87.mjs && echo MODULE_SYNTAX_OK
node -e "const fs=require('fs');fs.writeFileSync('spacefmt/core.mjs', fs.readFileSync('new87_space.js','utf8')+'\nexport { spValidate, spToBoxes, spFromRoomSpace, spFromGouzuo, spFromCeiling, spLoad, SP_OPEN };\n')"
(cd spacefmt && node test2.mjs ../docs/現場環境通用格式-規格草案.md | tail -1 && node test3.mjs | tail -1)
(cd spot && node test_spot.mjs | tail -1)
