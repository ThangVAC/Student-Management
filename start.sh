#!/usr/bin/env bash
# ============================================================
#  start.sh — Khởi động Backend + Frontend + AI Service
#  macOS — mỗi dịch vụ trong một cửa sổ Terminal riêng
#  Usage: ./start.sh
# ============================================================

set -euo pipefail

BOLD='\033[1m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
GREEN='\033[0;32m'
RESET='\033[0m'

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
AI_DIR="$ROOT_DIR/ai-service"
VENV_DIR="$AI_DIR/venv"

# ── Kiểm tra & cài dependencies ──────────────────────────────
echo -e "${BOLD}${CYAN}🔍  Kiểm tra dependencies...${RESET}"

if [ ! -d "$BACKEND_DIR/node_modules" ]; then
  echo -e "${YELLOW}📦  Cài đặt backend dependencies...${RESET}"
  (cd "$BACKEND_DIR" && npm install)
fi

if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
  echo -e "${YELLOW}📦  Cài đặt frontend dependencies...${RESET}"
  (cd "$FRONTEND_DIR" && npm install)
fi

if [ ! -d "$VENV_DIR" ]; then
  echo -e "${YELLOW}🐍  Tạo Python virtual environment...${RESET}"
  python3 -m venv "$VENV_DIR"
fi

echo -e "${YELLOW}🐍  Kiểm tra AI dependencies...${RESET}"
"$VENV_DIR/bin/pip" install -q -r "$AI_DIR/requirements.txt"

# ── Mở 3 cửa sổ Terminal riêng biệt ─────────────────────────
echo ""
echo -e "${BOLD}${GREEN}🚀  Mở 3 cửa sổ Terminal...${RESET}"

# Cửa sổ 1 — Backend
osascript <<EOF
tell application "Terminal"
  activate
  set backendWin to do script "echo '🖥  BACKEND — http://localhost:4000' && cd '$BACKEND_DIR' && npm run dev"
  set custom title of backendWin to "QLSV — Backend"
end tell
EOF

# Cửa sổ 2 — Frontend
osascript <<EOF
tell application "Terminal"
  set feWin to do script "echo '🌐  FRONTEND — http://localhost:5173' && cd '$FRONTEND_DIR' && npm run dev"
  set custom title of feWin to "QLSV — Frontend"
end tell
EOF

# Cửa sổ 3 — AI Service
osascript <<EOF
tell application "Terminal"
  set aiWin to do script "echo '🤖  AI SERVICE — http://localhost:8080' && cd '$AI_DIR' && source '$VENV_DIR/bin/activate' && python main.py"
  set custom title of aiWin to "QLSV — AI Service"
end tell
EOF

echo ""
echo -e "${BOLD}${GREEN}✅  Đã mở 3 cửa sổ Terminal:${RESET}"
echo -e "   🖥  ${BOLD}QLSV — Backend${RESET}     →  http://localhost:4000"
echo -e "   🌐  ${BOLD}QLSV — Frontend${RESET}    →  http://localhost:5173"
echo -e "   🤖  ${BOLD}QLSV — AI Service${RESET}  →  http://localhost:8080"
echo ""
