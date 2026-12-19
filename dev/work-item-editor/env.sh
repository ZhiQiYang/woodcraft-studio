# 用法：. ./env.sh（測試檔用 KIT_DIR／KIT_URL 找到工具箱根目錄）
export KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && (pwd -W 2>/dev/null || pwd))"
export KIT_URL="$(node -e 'console.log(require("url").pathToFileURL(process.argv[1] + "/").href)' "$KIT_DIR")"
# Windows 路徑（C:/…）要 file:///，POSIX（/home/…）只要 file://
case "$KIT_DIR" in /*) export KIT_FILE='file://';; *) export KIT_FILE='file:///';; esac
