#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

npm run build
exec python3 -m http.server 4321 --bind 0.0.0.0 --directory public
