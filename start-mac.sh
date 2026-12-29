#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

echo "🚀 Setting up Antigravity iPad OS (macOS)..."

# 1. Python virtual environment + Antigravity SDK
if [ ! -d "backend/.venv" ]; then
  echo "📦 Creating Python virtual environment..."
  python3 -m venv backend/.venv
fi

source backend/.venv/bin/activate
echo "📦 Installing Python dependencies (FastAPI + google-antigravity)..."
pip install --upgrade pip -q
pip install -r backend/requirements.txt -q

# 2. Node / Electron dependencies
if [ ! -d "node_modules" ]; then
  echo "📦 Installing Electron..."
  npm install
fi

# 3. Warn if GEMINI_API_KEY is not set
if [ -z "${GEMINI_API_KEY:-}" ]; then
  echo "⚠️  GEMINI_API_KEY is not set. The UI will launch, and you can set GEMINI_API_KEY in your shell or ~/.zshrc to enable live Antigravity SDK responses."
fi

# 4. Launch FastAPI backend in background + clean up on exit
echo "🧠 Starting Antigravity SDK backend on http://127.0.0.1:8765 ..."
backend/.venv/bin/uvicorn backend.server:app --host 127.0.0.1 --port 8765 &
BACKEND_PID=$!

cleanup() {
  echo "🛑 Stopping backend (PID $BACKEND_PID)..."
  kill "$BACKEND_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

sleep 1.5

# 5. Launch Electron app
echo "✨ Launching Antigravity iPad OS..."
npm start
