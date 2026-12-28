#!/bin/sh
# La manada en la wifi de la casa (Mac o Linux): ./iniciar-manada-local.sh
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Falta Node.js: https://nodejs.org"; exit 1; }
[ -d node_modules/ws ] || npm install
node server.js
