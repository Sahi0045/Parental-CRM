#!/usr/bin/env bash
# Release a new Android app version and tell everyone.
#   npm run android:release -- "First change" "Second change"
# 1. Raises the version (1.2.2 → 1.2.3), builds the APK and puts it in public/downloads.
# 2. Commits and pushes, so Vercel puts the new APK on the website.
# 3. Waits until the website serves the new file, then announces it: everyone gets an email (Resend)
#    and an in-app alert, and older apps show an "Update available" banner.
# Set VERSION=1.3.0 to choose the version yourself. Set NO_ANNOUNCE=1 to release without telling anyone.
set -euo pipefail
cd "$(dirname "$0")/.."
SITE=https://jetsetterss-advisor-studio.vercel.app
GRADLE=android/app/build.gradle
GETAPP=src/screens/GetApp.tsx
APK=public/downloads/jetsetterss.apk

[ $# -ge 1 ] || { echo 'Say what changed: npm run android:release -- "Faster leads page"'; exit 1; }
NOTES=$(printf '%s\n' "$@")
[ -z "$(git status --porcelain -- src android public)" ] || { echo 'Commit or stash your changes in app/ first, so the release has only the release.'; exit 1; }

CODE=$(( $(sed -nE 's/^\s*versionCode ([0-9]+).*/\1/p' $GRADLE) + 1 ))
OLD=$(sed -nE 's/^\s*versionName "([^"]+)".*/\1/p' $GRADLE)
VERSION=${VERSION:-$(echo "$OLD" | awk -F. -v OFS=. '{ $NF = $NF + 1; print }')}
echo "Releasing $VERSION (build $CODE), was $OLD"

sed -i -E "s/^(\s*)versionCode [0-9]+/\1versionCode $CODE/; s/^(\s*)versionName \"[^\"]+\"/\1versionName \"$VERSION\"/" $GRADLE
sed -i -E "s/version: '[^']+'/version: '$VERSION'/" $GETAPP
size() { python3 -c "import os;print(round(os.path.getsize('$APK')/1048576,1),'MB')"; }
npm run android:publish >/dev/null
SIZE=$(size)
if ! grep -q "size: '$SIZE'" $GETAPP; then   # the page inside the app shows the size too: build once more with it
  sed -i -E "s/size: '[^']+'/size: '$SIZE'/" $GETAPP
  npm run android:publish >/dev/null
  SIZE=$(size)
fi
echo "Built $APK ($SIZE)"

git add $GRADLE $GETAPP $APK
git commit -q -m "Android app $VERSION

$NOTES"
git push -q origin HEAD
echo "Pushed. Waiting for the website to serve the new APK…"
BYTES=$(stat -c %s $APK)
for _ in $(seq 1 60); do
  curl -sI "$SITE/downloads/jetsetterss.apk" | grep -qi "content-length: $BYTES" && break
  sleep 10
done
curl -sI "$SITE/downloads/jetsetterss.apk" | grep -qi "content-length: $BYTES" || { echo 'The website still has the old APK after 10 minutes. Not announcing. Check Vercel, then run: npm run android:announce'; exit 1; }
echo "Live on $SITE/get-app"

q() { printf "%s" "$1" | sed "s/'/''/g"; }
SQL="insert into public.app_releases (version, code, notes, size) values ('$(q "$VERSION")', $CODE, '$(q "$NOTES")', '$SIZE')
     on conflict (version) do update set notes = excluded.notes, size = excluded.size;"
if [ "${NO_ANNOUNCE:-}" = 1 ]; then
  (cd .. && supabase db query --linked "$SQL" >/dev/null)
  echo "Recorded $VERSION without telling anyone. To announce later: npm run android:announce"
else
  (cd .. && supabase db query --linked "select public.announce_app_release('$(q "$VERSION")', $CODE, '$(q "$NOTES")', '$SIZE');" >/dev/null)
  echo "Announced $VERSION: emails and in-app alerts are on their way."
fi
