#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ -e backend/.env ]; then echo 'backend/.env exists; refusing to overwrite.'; exit 1; fi
umask 077
python3 - <<'PY2'
from pathlib import Path
import secrets
p=Path('backend/.env.example').read_text()
Path('backend/.env').write_text(p.replace('replace-me-with-a-random-secret',secrets.token_hex(48)))
PY2
printf '%s\n' 'Created backend/.env. Add MONGO_URI (Atlas) and a NEW GROQ_API_KEY.'
