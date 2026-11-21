#!/bin/sh
set -e

# Sikatri AR Lab container entrypoint
# Menjalankan server Next.js standalone secara aman sebagai user non-root.
echo "[sikatri-ar-lab] Memulai server produksi pada ${HOSTNAME:-0.0.0.0}:${PORT:-3000}..."

exec "$@"
