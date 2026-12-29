#!/bin/sh
# Sube los instaladores de la carpeta salida a la versión que marca package.json. El primero que llega la crea.
set -e
v="v$(node -p "require('./package.json').version")"
if ! gh release view "$v" >/dev/null 2>&1; then
  gh release create "$v" $(find salida -name '*.exe' -o -name '*.dmg' -o -name '*.zip') --target "$GITHUB_SHA" --title "Agenda 2027 $v" --notes "Windows: Agenda-2027-Instalador.exe. Mac con chip Apple (M1 o posterior): archivo Mac-arm64.dmg. Mac con Intel: Mac-x64.dmg." && exit 0
  sleep 20 # la ha creado el otro sistema a la vez
fi
gh release upload "$v" $(find salida -name '*.exe' -o -name '*.dmg' -o -name '*.zip') --clobber
