#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Solarity AI LLC <https://solarityai.com>
# SPDX-License-Identifier: LicenseRef-Solarity-AI-Use
# 1-command start: installs the packages, builds the edition and serves it on this computer.
# ./start.sh          build and serve (stop with Ctrl+C)
# ./start.sh --check  build, run the edition's tests on the result, and stop
set -euo pipefail
cd "$(dirname "$0")"
command -v npm >/dev/null || { echo "Install Node.js 24 first: https://nodejs.org/" >&2; exit 1; }
npm ci --no-audit --no-fund --loglevel=error
npm run build --silent > build.log 2>&1 || { tail -40 build.log >&2; exit 1; }
rm build.log
if [ "${1:-}" = "--check" ]; then
  node --test --test-reporter=dot tests/*.test.mjs
  echo "OK: the edition was built with $(find dist -name '*.html' | wc -l | tr -d ' ') pages and passed its tests"
else
  exec npx astro preview --host 127.0.0.1 --port 4321
fi
