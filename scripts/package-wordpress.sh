#!/usr/bin/env bash
set -euo pipefail

root_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
dist_dir="$root_dir/dist"
theme_dir="$root_dir/wordpress-theme/masjed-alhadi-preview"
donations_dir="$root_dir/wordpress-plugin/masjed-alhadi-donations"
typography_dir="$root_dir/wordpress-plugin/masjed-alhadi-site-typography"
mkdir -p "$dist_dir"

make_zip() {
  local source_dir="$1" archive_name="$2" root_name="$3"
  local version="$4"
  (cd "$(dirname "$source_dir")" && zip -qrX "$dist_dir/$archive_name-$version.zip" "$root_name")
  unzip -t "$dist_dir/$archive_name-$version.zip" >/dev/null
  unzip -Z1 "$dist_dir/$archive_name-$version.zip" | rg -q "^$root_name/"
}

theme_version="$(sed -n 's/^Version: *//p' "$theme_dir/style.css" | head -n1)"
donations_version="$(sed -n 's/^ \* Version: *//p' "$donations_dir/masjed-alhadi-donations.php" | head -n1)"
typography_version="$(sed -n 's/^ \* Version: *//p' "$typography_dir/masjed-alhadi-site-typography.php" | head -n1)"
test -n "$theme_version" && test -n "$donations_version" && test -n "$typography_version"

git_sha="$(git -C "$root_dir" rev-parse HEAD)"
git_dirty="$(test -z "$(git -C "$root_dir" status --porcelain --untracked-files=no -- . ':!dist')" && echo false || echo true)"

rm -f \
  "$dist_dir/masjed-alhadi-preview-theme-$theme_version.zip" \
  "$dist_dir/masjed-alhadi-donations-$donations_version.zip" \
  "$dist_dir/masjed-alhadi-site-typography-$typography_version.zip" \
  "$dist_dir/SHA256SUMS.txt" "$dist_dir/manifest.json"

make_zip "$theme_dir" masjed-alhadi-preview-theme masjed-alhadi-preview "$theme_version"
make_zip "$donations_dir" masjed-alhadi-donations masjed-alhadi-donations "$donations_version"
make_zip "$typography_dir" masjed-alhadi-site-typography masjed-alhadi-site-typography "$typography_version"

python3 - "$dist_dir" "$git_sha" "$git_dirty" "$theme_version" "$donations_version" "$typography_version" <<'PY'
import hashlib, json, pathlib, sys, time
out=pathlib.Path(sys.argv[1])
sha, dirty, theme, donations, typography=sys.argv[2:]
files=sorted(out.glob('*.zip'))
manifest={
  'source_commit': sha,
  'source_worktree_dirty': dirty == 'true',
  'generated_utc': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
  'packages':[{'file':p.name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p in files],
  'versions':{'theme':theme,'donations_plugin':donations,'typography_plugin':typography},
  'payment_mode':'mock-only; no live bank gateway',
}
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
(out/'SHA256SUMS.txt').write_text(''.join(f"{item['sha256']}  {item['file']}\n" for item in manifest['packages']))
PY
echo "WordPress packages verified: $dist_dir"
