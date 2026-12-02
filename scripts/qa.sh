#!/usr/bin/env bash
set -euo pipefail

root_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root_dir"

node --check app.js
node --check payment.js
node --check wordpress-plugin/masjed-alhadi-donations/assets/donations.js
python3 -m py_compile api_server.py
python3 -c 'from pathlib import Path; d=Path("__pycache__"); [p.unlink() for p in d.glob("api_server*.pyc")]; d.rmdir() if d.exists() and not any(d.iterdir()) else None'
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -p 'test_*.py' -v

if rg -n -i 'بسیج|تأمین اجتماعی|Basij|Social Security|قلک بیمه|background\.webp|basij-logo|clarity' . -g '!*.pyc' -g '!scripts/qa.sh'; then
  echo 'legacy identity scan: FAIL' >&2
  exit 1
fi

if rg -n 'merchant_key|terminal_key|change-me|cvv|password|api[_-]?key' . -g '!*.pyc' -g '!README.md' -g '!docs/*' -g '!scripts/qa.sh'; then
  echo 'frontend secret scan: FAIL' >&2
  exit 1
fi

for asset in styles.css app.js payment.js favicon.svg wordpress-plugin/masjed-alhadi-donations/assets/fonts/vazirmatn-variable.woff2; do
  test -f "$asset"
done

for template in \
  'templates/page-آشنایی-با-موسسه-خیریه.html' \
  'templates/page-گزارشات.html'; do
  test -f "wordpress-theme/masjed-alhadi-preview/$template"
done

if rg -n 'href="/(about|gallery)/"' wordpress-theme/masjed-alhadi-preview/templates; then
  echo 'live page URL mapping: FAIL' >&2
  exit 1
fi

for template in wordpress-theme/masjed-alhadi-preview/templates/*.html; do
  rg -q 'wp:template-part .*"slug":"header"' "$template"
  rg -q 'wp:template-part .*"slug":"footer"' "$template"
  if rg -q 'wp:html' "$template"; then
    echo "uneditable Custom HTML block remains in $template" >&2
    exit 1
  fi
done
for part in header footer; do
  test -f "wordpress-theme/masjed-alhadi-preview/parts/$part.html"
done
python3 - <<'PY_BLOCKS'
import json, re
from pathlib import Path
root=Path('wordpress-theme/masjed-alhadi-preview')
config=json.loads((root/'theme.json').read_text())
assert {p['name'] for p in config.get('templateParts',[])} >= {'header','footer'}
for path in [* (root/'templates').glob('*.html'), *(root/'parts').glob('*.html')]:
    stack=[]
    for match in re.finditer(r'<!--\s*(/?)wp:([\w/-]+)(?:\s+(\{.*?\}))?\s*(/?)-->',path.read_text()):
        closing,name,attrs,selfclose=match.groups()
        if attrs:
            json.loads(attrs)
        if closing:
            assert stack and stack.pop()==name, f'unbalanced block in {path}: {name}'
        elif not selfclose:
            stack.append(name)
    assert not stack, f'unclosed blocks in {path}: {stack}'
PY_BLOCKS

echo 'QA static gates: PASS'
