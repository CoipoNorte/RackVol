#!/usr/bin/env bash
# ------------------------------------------------------------------
# RackVol · Despliegue automático
#   1. Sube los cambios del código fuente a la rama principal del repo.
#   2. Compila el proyecto (npm run build -> dist/index.html).
#   3. Publica dist/ en la rama gh-pages (GitHub Pages).
#
# Uso:  bash deploy.sh                 (mensaje de commit automático)
#       bash deploy.sh "mi mensaje"    (mensaje de commit personalizado)
# ------------------------------------------------------------------
set -euo pipefail

REPO_URL="https://github.com/CoipoNorte/RackVol.git"
RAMA="main"
MENSAJE="${1:-"chore: actualización automática $(date '+%Y-%m-%d %H:%M')"}"

cd "$(dirname "$0")"

echo "==> Verificando repositorio git"
if [ ! -d .git ]; then
  git init -b "$RAMA" >/dev/null
  echo "    Repositorio inicializado."
fi

if git remote get-url origin >/dev/null 2>&1; then
  git remote set-url origin "$REPO_URL"
else
  git remote add origin "$REPO_URL"
fi

# Asegura que la rama local se llame como la remota
git branch -M "$RAMA"

echo "==> Guardando cambios del código fuente"
git add -A
if git diff --cached --quiet; then
  echo "    No hay cambios nuevos que commitear."
else
  git commit -m "$MENSAJE" >/dev/null
  echo "    Commit creado: $MENSAJE"
fi

if git rev-parse --verify HEAD >/dev/null 2>&1; then
  echo "==> Subiendo a GitHub (origin/$RAMA)"
  if git ls-remote --exit-code --heads origin "$RAMA" >/dev/null 2>&1; then
    git pull --rebase origin "$RAMA" || {
      echo "!! Conflicto al sincronizar. Resuélvelo y vuelve a ejecutar deploy.sh"
      exit 1
    }
  fi
  git push -u origin "$RAMA"
else
  echo "!! No hay commits que subir todavía."
fi

echo "==> Compilando proyecto"
npm run build

echo "==> Publicando dist/ en la rama gh-pages"
npx --yes gh-pages -d dist -m "Deploy: $MENSAJE"

echo ""
echo "✔ Despliegue terminado."
echo "  Repositorio: https://github.com/CoipoNorte/RackVol"
echo "  Sitio web:   https://coiponorte.github.io/RackVol/"
