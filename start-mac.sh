#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT_DIR"

ARCH="$(uname -m)"
if [ "$ARCH" = "arm64" ]; then
  CHIP_LABEL="Apple Silicon ($ARCH — M1/M2/M3/M4)"
  export PATH="/opt/homebrew/bin:$HOME/.local/bin:$PATH"
else
  CHIP_LABEL="Intel Mac ($ARCH)"
  export PATH="/usr/local/bin:$HOME/.local/bin:$PATH"
fi

echo "🚀 Setting up AI Operating System on $CHIP_LABEL..."

# 1. Ensure Python >= 3.10 virtual environment (auto-provisions Python 3.12 via uv if system python3 is 3.9)
if [ ! -d "backend/.venv" ]; then
  PYTHON_BIN=""
  for candidate in python3.12 python3.11 python3.10 python3; do
    if command -v "$candidate" >/dev/null 2>&1; then
      if "$candidate" -c 'import sys; exit(0 if sys.version_info >= (3, 10) else 1)' 2>/dev/null; then
        PYTHON_BIN="$(command -v "$candidate")"
        break
      fi
    fi
  done

  if [ -n "$PYTHON_BIN" ]; then
    echo "📦 Creating Python virtual environment using $PYTHON_BIN..."
    "$PYTHON_BIN" -m venv backend/.venv
  else
    echo "📦 System Python is < 3.10; installing standalone Python 3.12 via uv..."
    if ! command -v uv >/dev/null 2>&1; then
      curl -LsSf https://astral.sh/uv/install.sh | sh
      export PATH="$HOME/.local/bin:$PATH"
    fi
    uv venv --seed --python 3.12 backend/.venv
  fi
fi

# 2. Install Python dependencies (avoid Rust/OpenSSL source builds on Intel x86_64 Macs)
source backend/.venv/bin/activate
echo "📦 Installing Python dependencies (FastAPI + google-antigravity)..."
export PIP_ONLY_BINARY="cryptography"
pip install --upgrade pip -q
pip install -r backend/requirements.txt -q

# 3. Ensure Node.js / npm is available (load nvm if installed, otherwise install Node 22 via nvm)
if [ -s "$HOME/.nvm/nvm.sh" ]; then
  # shellcheck disable=SC1091
  source "$HOME/.nvm/nvm.sh"
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "📦 Node.js / npm not found; installing Node 22 LTS via nvm..."
  curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
  # shellcheck disable=SC1091
  source "$HOME/.nvm/nvm.sh"
  nvm install 22
  nvm use 22
fi

# 4. Install Electron for the current Mac architecture (arm64 on M4, x64 on Intel)
if [ ! -d "node_modules" ]; then
  echo "📦 Installing Electron for $ARCH..."
  npm install
fi

# 5. Check GEMINI_API_KEY
if [ -z "${GEMINI_API_KEY:-}" ]; then
  echo "⚠️  GEMINI_API_KEY is not set. Run:"
  echo '   export GEMINI_API_KEY="your_api_key_here"'
  echo "   before ./start-mac.sh to enable live Antigravity SDK responses."
fi

# 6. Start FastAPI backend in background & stop cleanly on exit
echo "🧠 Starting Antigravity SDK backend on http://127.0.0.1:8765 ..."
backend/.venv/bin/uvicorn backend.server:app --host 127.0.0.1 --port 8765 &
BACKEND_PID=$!

cleanup() {
  echo "🛑 Stopping backend (PID $BACKEND_PID)..."
  kill "$BACKEND_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

sleep 1.5

# 7. Launch Electron app
echo "✨ Launching AI Operating System ($CHIP_LABEL)..."
npm start
