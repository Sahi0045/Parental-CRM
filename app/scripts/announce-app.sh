#!/usr/bin/env bash
# Announce the version in android/app/build.gradle (already on the website): emails + in-app alerts, once.
#   npm run android:announce            send to everyone
#   npm run android:announce -- test you@example.com   one test copy to that address, nothing recorded
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(sed -nE 's/^\s*versionName "([^"]+)".*/\1/p' android/app/build.gradle)
CODE=$(sed -nE 's/^\s*versionCode ([0-9]+).*/\1/p' android/app/build.gradle)
cd ..
if [ "${1:-}" = test ]; then
  [ -n "${2:-}" ] || { echo 'Give an address: npm run android:announce -- test you@example.com'; exit 1; }
  supabase db query --linked "select public.call_edge_function('app-update', jsonb_build_object('version', '$VERSION', 'test_to', '${2//\'/}'));" >/dev/null
  echo "Test copy of $VERSION sent to $2"
else
  supabase db query --linked "select public.announce_app_release('$VERSION', $CODE, coalesce((select notes from public.app_releases where version = '$VERSION'), ''), (select size from public.app_releases where version = '$VERSION'));" >/dev/null
  echo "Announced $VERSION"
fi
