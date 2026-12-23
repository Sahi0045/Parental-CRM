#!/usr/bin/env bash
# Turn on email for Jetsetterss (Resend): sign-in emails, team invites, instant alerts, the daily summary
# and broadcasts. Run from the repo root:
#
#   bash supabase/setup-email.sh
#
# It asks for (or reads from the environment):
#   RESEND_API_KEY   your Resend API key (re_…), with "Full access" so broadcasts and contacts work
#   EMAIL_FROM       sender on a domain verified in Resend, e.g.  Jetsetterss <hello@jetsetterss.com>
#   EMAIL_REPLY_TO   optional, where replies go, e.g.  team@jetsetterss.com
# Nothing is written to the repo; keys go to Supabase secrets and the auth SMTP settings only.
set -euo pipefail
PROJECT_REF="zdnllnjoqqraigxqjool"
cd "$(dirname "$0")/.."

if [[ -z "${RESEND_API_KEY:-}" ]]; then IFS= read -rsp "Resend API key (re_…): " RESEND_API_KEY; echo; fi
if [[ -z "${EMAIL_FROM:-}" ]]; then IFS= read -rp "Sender, e.g. Jetsetterss <hello@jetsetterss.com>: " EMAIL_FROM; fi
if [[ -z "${EMAIL_REPLY_TO+set}" ]]; then IFS= read -rp "Reply-to address (optional, press Enter to skip): " EMAIL_REPLY_TO; fi

if [[ ! "$RESEND_API_KEY" =~ ^re_[a-zA-Z0-9_-]+$ ]]; then
  echo "Enter a Resend API key beginning with re_." >&2
  exit 1
fi

email_pattern='^[a-zA-Z0-9.!#$%&*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+$'
sender_pattern='^([^<>]+)[[:space:]]+<([^<>]+)>$'
ADDR=$EMAIL_FROM
NAME=Jetsetterss
if [[ "$EMAIL_FROM" =~ $sender_pattern ]]; then
  NAME=${BASH_REMATCH[1]}
  ADDR=${BASH_REMATCH[2]}
  NAME=${NAME%"${NAME##*[![:space:]]}"}
  NAME=${NAME#\"}
  NAME=${NAME%\"}
fi
if [[ ! "$ADDR" =~ $email_pattern || "$NAME" =~ [[:cntrl:]] || ! "$NAME" =~ [^[:space:]] ]]; then
  echo "Enter a sender such as Jetsetterss <hello@jetsetterss.com> or hello@jetsetterss.com." >&2
  exit 1
fi
if [[ -n "$EMAIL_REPLY_TO" && ! "$EMAIL_REPLY_TO" =~ $email_pattern ]]; then
  echo "Enter a single reply-to email address or leave it blank." >&2
  exit 1
fi
DOMAIN=${ADDR#*@}

echo "• Checking the key and that $DOMAIN can send in Resend…"
export RESEND_API_KEY
python3 - "$DOMAIN" <<'PY'
import json
import os
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

domain = sys.argv[1].lower()
query = {"limit": 100}
while True:
    request = Request(
        "https://api.resend.com/domains?" + urlencode(query),
        # Resend's edge rejects Python's default User-Agent (Cloudflare 1010), so name the client.
        headers={"Authorization": "Bearer " + os.environ["RESEND_API_KEY"], "User-Agent": "jetsetterss-setup/1.0"},
    )
    try:
        with urlopen(request, timeout=15) as response:
            page = json.load(response)
    except HTTPError as error:
        if error.code in (401, 403):
            sys.exit("Resend rejected the key. Use a valid Full access key for broadcasts.")
        sys.exit(f"Resend could not list domains (HTTP {error.code}).")
    except (URLError, TimeoutError, ValueError):
        sys.exit("Could not read the domain list from Resend. Try again.")

    domains = page["data"]
    for entry in domains:
        if entry["name"].lower() == domain:
            if entry["status"] == "verified" and entry.get("capabilities", {}).get("sending", "enabled") == "enabled":
                sys.exit(0)
            sys.exit(f"Enable sending and verify {domain} at https://resend.com/domains.")
    if not page.get("has_more") or not domains:
        sys.exit(f"Add and verify {domain} at https://resend.com/domains.")
    query["after"] = domains[-1]["id"]
PY

echo "• Switching sign-in emails to Resend (SMTP) with the Jetsetterss templates…"
SMTP_ADMIN_EMAIL="$ADDR" SMTP_SENDER_NAME="$NAME" \
  supabase config push --project-ref "$PROJECT_REF" --yes >/dev/null

echo "• Saving the secrets for the edge functions…"
ENVFILE=$(mktemp)
trap 'rm -f "$ENVFILE"' EXIT

write_secret() {
  local value=$2
  value=${value//\\/\\\\}
  value=${value//\"/\\\"}
  value=${value//\$/\\\$}
  printf '%s="%s"\n' "$1" "$value"
}

{
  printf 'RESEND_API_KEY=%s\n' "$RESEND_API_KEY"
  write_secret EMAIL_FROM "$NAME <$ADDR>"
  if [[ -n "$EMAIL_REPLY_TO" ]]; then
    write_secret EMAIL_REPLY_TO "$EMAIL_REPLY_TO"
  fi
} > "$ENVFILE"
supabase secrets set --env-file "$ENVFILE" --project-ref "$PROJECT_REF" --yes >/dev/null

echo
echo "Email is on. Sender: $NAME <$ADDR>"
echo "Check it in the app: Settings → Email (send yourself a test), or Profile → Email notifications."
