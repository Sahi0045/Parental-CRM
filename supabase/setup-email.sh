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

if [[ -z "${RESEND_API_KEY:-}" ]]; then read -rsp "Resend API key (re_…): " RESEND_API_KEY; echo; fi
if [[ -z "${EMAIL_FROM:-}" ]]; then read -rp "Sender, e.g. Jetsetterss <hello@jetsetterss.com>: " EMAIL_FROM; fi
if [[ -z "${EMAIL_REPLY_TO+set}" ]]; then read -rp "Reply-to address (optional, press Enter to skip): " EMAIL_REPLY_TO; fi

[[ "$RESEND_API_KEY" == re_* ]] || { echo "That doesn't look like a Resend key (they start with re_)."; exit 1; }
ADDR=$(sed -E 's/.*<([^>]+)>.*/\1/' <<<"$EMAIL_FROM"); ADDR=${ADDR// /}
NAME=$(sed -E 's/^ *"?([^"<]*[^ "<])"? *<.*/\1/' <<<"$EMAIL_FROM"); [[ "$NAME" == "$EMAIL_FROM" ]] && NAME="Jetsetterss"
[[ "$ADDR" =~ ^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$ ]] || { echo "Sender needs an email address, e.g. Jetsetterss <hello@jetsetterss.com>"; exit 1; }
DOMAIN=${ADDR#*@}

echo "• Checking the key and that $DOMAIN is verified in Resend…"
DOMAINS=$(curl -s https://api.resend.com/domains -H "Authorization: Bearer $RESEND_API_KEY")
if grep -q '"name"' <<<"$DOMAINS"; then
  if python3 -c "import json,sys; d=json.loads(sys.argv[1]).get('data',[]); sys.exit(0 if any(x.get('name')=='$DOMAIN' and x.get('status')=='verified' for x in d) else 1)" "$DOMAINS"; then
    echo "  $DOMAIN is verified."
  else
    echo "  Warning: $DOMAIN isn't verified in Resend yet. Add it at https://resend.com/domains, then emails will send."
  fi
else
  echo "  Couldn't list domains (a sending-only key?). Broadcasts need a Full access key."
fi

echo "• Saving the secrets for the edge functions…"
ENVFILE=$(mktemp); chmod 600 "$ENVFILE"; trap 'rm -f "$ENVFILE"' EXIT
{ echo "RESEND_API_KEY=$RESEND_API_KEY"; echo "EMAIL_FROM=$EMAIL_FROM"; [[ -n "${EMAIL_REPLY_TO:-}" ]] && echo "EMAIL_REPLY_TO=$EMAIL_REPLY_TO"; } > "$ENVFILE"
supabase secrets set --env-file "$ENVFILE" --project-ref "$PROJECT_REF" >/dev/null

echo "• Switching sign-in emails to Resend (SMTP) with the Jetsetterss templates…"
export RESEND_API_KEY SMTP_ADMIN_EMAIL="$ADDR" SMTP_SENDER_NAME="$NAME"
yes | supabase config push --project-ref "$PROJECT_REF" >/dev/null

echo
echo "Email is on. Sender: $NAME <$ADDR>"
echo "Check it in the app: Settings → Email (send yourself a test), or Profile → Email notifications."
