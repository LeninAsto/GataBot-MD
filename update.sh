#!/data/data/com.termux/files/usr/bin/bash
set -e
cd "$(dirname "$0")"

if [ ! -d .git ]; then
  echo "Esta carpeta no es un repositorio Git. Clona tu fork para poder actualizarlo."
  exit 1
fi

git pull --ff-only
npm install --no-audit --no-fund
echo "Actualización completada. Ejecuta npm start para iniciar el bot."
