#!/data/data/com.termux/files/usr/bin/bash
set -e

if ! command -v pkg >/dev/null 2>&1; then
  echo "Este instalador es para Termux. Abre Termux e inténtalo de nuevo."
  exit 1
fi

if [ ! -t 0 ]; then
  echo "Ejecuta bash gata.sh desde una terminal interactiva."
  exit 1
fi

printf '\nInstalando herramientas de Termux...\n'
pkg update -y
pkg install -y git nodejs-lts ffmpeg imagemagick

if [ ! -f package.json ] || ! grep -q '"name": "GataBot-MD"' package.json; then
  if [ -e GataBot-MD ]; then
    echo "Ya existe GataBot-MD. Entra en esa carpeta y ejecuta bash gata.sh."
    exit 1
  fi
  git clone https://github.com/GataNina-Li/GataBot-MD.git
  cd GataBot-MD
fi

printf '\nInstalando dependencias de Node.js...\n'
npm install --no-audit --no-fund

if [ ! -f config.local.json ] && [ ! -f GataBotSession/creds.json ]; then
  npm run setup
elif [ ! -f config.local.json ]; then
  echo 'Se encontró una sesión existente. Tu configuración actual se conserva.'
  echo 'Para configurar propietarios fácilmente, ejecuta npm run setup.'
fi

printf '\nInstalación terminada. Iniciando el bot...\n'
npm start
