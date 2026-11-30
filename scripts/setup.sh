#!/bin/sh
set -eu

if ! command -v node >/dev/null 2>&1; then
  printf '%s\n' 'Node.js PATH üzerinde bulunamadı. Node.js kurulumunu tamamlayıp tekrar çalıştır.' >&2
  exit 1
fi

script_dir=$(CDPATH= cd -P "$(dirname "$0")" && pwd)
exec node "$script_dir/setup.mjs" "$@"
