#!/usr/bin/env bash
# Dipanggil Vercel (lihat vercel.json) untuk membangun versi WEB Kulkasku.
#   bash tool/vercel.sh pasang  -> mengunduh Flutter
#   bash tool/vercel.sh build   -> menyiapkan folder web/ lalu build ke build/web
set -euo pipefail

# Versi Flutter dikunci. Samakan dengan .github/workflows/build.yml kalau dinaikkan.
VERSI="3.47.7"
TEMPAT="${FLUTTER_TEMPAT:-$HOME/flutter-sdk}"
FLUTTER="$TEMPAT/flutter/bin/flutter"
DART="$TEMPAT/flutter/bin/dart"

pasang() {
  if [ ! -x "$FLUTTER" ]; then
    mkdir -p "$TEMPAT"
    curl -fsSL --retry 3 \
      "https://storage.googleapis.com/flutter_infra_release/releases/stable/linux/flutter_linux_${VERSI}-stable.tar.xz" \
      | tar -xJ -C "$TEMPAT"
  fi
  # Vercel menjalankan build sebagai root; git perlu diberi tahu folder ini aman.
  git config --global --add safe.directory "$TEMPAT/flutter"
  "$FLUTTER" config --no-analytics >/dev/null
  "$FLUTTER" --version
}

build() {
  "$FLUTTER" create --org id.mitafbr --project-name kulkasku --platforms=web .
  "$DART" run tool/setup.dart
  "$FLUTTER" pub get
  # Di Vercel web tayang di alamat utama ("/"), bukan di "/kulkasku/" seperti GitHub Pages.
  "$FLUTTER" build web --release --base-href "/"
  cp build/web/index.html build/web/404.html
}

case "${1:-}" in
  pasang) pasang ;;
  build) build ;;
  *) echo "Pakai: bash tool/vercel.sh pasang|build" >&2; exit 1 ;;
esac
