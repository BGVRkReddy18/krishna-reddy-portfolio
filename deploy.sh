#!/bin/zsh
# Publish the portfolio to https://krishna-reddy.netlify.app
# Usage (in Terminal):   cd ~/Desktop/portfolio2 && ./deploy.sh
set -e
cd "$(dirname "$0")"

SITE_ID="2b805102-b004-4bf1-b574-fa5e6da36061"   # krishna-reddy on Netlify

echo "→ Building a clean _deploy folder (site files only)…"
rm -rf _deploy
mkdir _deploy
cp -R index.html css js assets _deploy/
find _deploy -name .DS_Store -delete

echo "→ Checking Netlify login…"
if ! npx -y netlify-cli status >/dev/null 2>&1; then
  echo "  Not logged in. A browser tab will open: click Authorize."
  npx -y netlify-cli login
fi

echo "→ Publishing…"
npx -y netlify-cli deploy --dir=_deploy --prod --site "$SITE_ID" --no-build --message "Update $(date '+%Y-%m-%d %H:%M')"

echo ""
echo "✔ Done: https://krishna-reddy.netlify.app"
echo "  (Open it in a private window to see the new version.)"
