#!/usr/bin/env bash
# Crea un tag anotado con el bloque correspondiente de CHANGELOG.md y lo
# publica. El push del tag dispara .github/workflows/release.yml, que
# publica el GitHub Release con esas mismas notas; este script no llama a
# `gh release create` para no duplicar esa creación con el workflow.
# Uso: pnpm release <version>   (ej. pnpm release 1.2.0)
#
# Requiere: git
set -euo pipefail

VERSION="${1:-}"

# ── Validaciones previas ────────────────────────────────────────────────────

if [[ -z "$VERSION" ]]; then
  echo "Error: debes indicar la versión. Uso: pnpm release <version>" >&2
  exit 1
fi

if ! echo "$VERSION" | grep -qE '^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9._-]+)?$'; then
  echo "Error: versión inválida '$VERSION'. Formato esperado: x.y.z o x.y.z-prerelease" >&2
  exit 1
fi

TAG="v${VERSION}"
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)

if [[ "$CURRENT_BRANCH" != "main" ]]; then
  echo "Error: debes estar en la rama 'main' para publicar (rama actual: $CURRENT_BRANCH)" >&2
  exit 1
fi

if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Error: hay cambios sin commitear. Haz commit o stash antes de publicar." >&2
  exit 1
fi

if git tag --list | grep -qx "$TAG"; then
  echo "Error: el tag '$TAG' ya existe localmente. Elimínalo con: git tag -d $TAG" >&2
  exit 1
fi

# ── Extraer bloque del CHANGELOG ────────────────────────────────────────────

CHANGELOG_BLOCK=$(awk "/^## \[${VERSION}\]/{found=1; next} found && /^## \[/{exit} found{print}" CHANGELOG.md)

if [[ -z "$CHANGELOG_BLOCK" ]]; then
  echo "Error: no se encontró la sección [${VERSION}] en CHANGELOG.md." >&2
  echo "Añade '## [${VERSION}] - YYYY-MM-DD' antes de publicar." >&2
  exit 1
fi

# ── Crear tag anotado ───────────────────────────────────────────────────────

echo "→ Creando tag anotado ${TAG}..."
git tag -a "$TAG" -m "Release ${TAG}

${CHANGELOG_BLOCK}"

# ── Publicar tag ────────────────────────────────────────────────────────────

echo "→ Publicando ${TAG} en origin..."
git push origin "$TAG"

echo ""
echo "✓ ${TAG} publicado. El workflow 'Release' publicará el GitHub Release"
echo "  con este mismo changelog en unos segundos."
