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

if rg -n -i 'بسیج|تأمین اجتماعی|Basij|Social Security|قلک بیمه|background\.webp|basij-logo|clarity' . -g '!*.pyc' -g '!scripts/qa.sh' -g '!docs/**'; then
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

for card in mosque religious aid monthly bread sacrifice general; do
  test -f "wordpress-plugin/masjed-alhadi-donations/assets/cards/$card.webp"
done
rg -q 'loading="lazy" decoding="async"' wordpress-plugin/masjed-alhadi-donations/masjed-alhadi-donations.php
rg -q '\.mad-groups .*align-items: start' wordpress-plugin/masjed-alhadi-donations/assets/donations.css
python3 - <<'PY_DONATION_UI'
from pathlib import Path
php_path=Path('wordpress-plugin/masjed-alhadi-donations/masjed-alhadi-donations.php')
js_path=Path('wordpress-plugin/masjed-alhadi-donations/assets/donations.js')
css_path=Path('wordpress-plugin/masjed-alhadi-donations/assets/donations.css')
php=php_path.read_text()
js=js_path.read_text()
css=css_path.read_text()
intent=php.index('data-step="intents"')
details=php.index('data-step="details"')
amounts=php.index('class="mad-amounts"')
assert intent < amounts and details < amounts, 'amount entry must be inside the second step, after intent selection'
assert php.index('class="mad-continue"') < details, 'continue action must follow the intent cards'
assert 'class="mad-back"' in php and 'class="mad-step-indicator"' in php, 'two-step navigation is incomplete'
assert "continueButton.addEventListener('click'" in js and 'backButton.addEventListener' in js, 'step navigation handlers are missing'
assert 'stepTitle.focus()' in js and 'firstSelected || continueButton).focus()' in js, 'step transitions must move keyboard focus'
assert 'data-step-indicator' in js and '.mad-root [hidden]' in css, 'step visibility and progress semantics are missing'
assert "Version: 0.1.15" in php and "const VERSION = '0.1.15'" in php, 'plugin header/runtime versions differ'
PY_DONATION_UI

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
paths=[*(root/'templates').glob('*.html'), *(root/'parts').glob('*.html')]
for path in paths:
    text=path.read_text()
    stack=[]
    for match in re.finditer(r'<!--\s*(/?)wp:([\w/-]+)(?:\s+(\{.*?\}))?\s*(/?)-->',text):
        closing,name,attrs,selfclose=match.groups()
        if attrs:
            json.loads(attrs)
        if closing:
            assert stack and stack.pop()==name, f'unbalanced block in {path}: {name}'
        elif not selfclose:
            stack.append(name)
    assert not stack, f'unclosed blocks in {path}: {stack}'
    assert not re.search(r'<p>\s*<p(?:\s|>)',text), f'nested paragraph markup in {path}'
    assert not re.search(r'width:\d+;height:\d+',text), f'unitless image dimensions in {path}'
    for block in re.finditer(r'<!--\s*wp:list(?:\s+\{.*?\})?\s*-->(.*?)<!--\s*/wp:list\s*-->',text,re.S):
        markup=block.group(1)
        items=len(re.findall(r'<li(?:\s|>)',markup))
        children=len(re.findall(r'<!--\s*wp:list-item\s*-->',markup))
        assert items==children, f'list child block mismatch in {path}: {items} li versus {children} list-item blocks'
theme_functions=(root/'functions.php').read_text()
assert "add_action( 'enqueue_block_assets', 'mha_preview_enqueue_styles'" in theme_functions, 'block content styles are not enqueued in editor and front end'
PY_BLOCKS

echo 'QA static gates: PASS'
