#!/usr/bin/env bash
# configure-mail.sh - the solution for "Mail Server", through the REST API the
# Mail Server page calls (/pentaho/api/emailconfig). Points the server at the
# workshop's test mail server, smtp-sink.py on localhost:2525, with no
# authentication, and sends the test message.
#
# Start the sink first, in another terminal:  python3 ~/Downloads/smtp-sink.py
# Then run, as yourself (no sudo):            bash configure-mail.sh
# It logs in as admin/password; set PENTAHO_ADMIN / PENTAHO_PASSWORD if yours differ.
set -euo pipefail

API=http://localhost:8080/pentaho/api/emailconfig
AUTH="${PENTAHO_ADMIN:-admin}:${PENTAHO_PASSWORD:-password}"
CONFIG='{"authenticate":false,"debug":false,"defaultFrom":"pentaho@lab.local","fromName":"Pentaho Server",
 "smtpHost":"localhost","smtpPort":2525,"smtpProtocol":"SMTP","smtpQuitWait":false,"smtpSendPartial":true,
 "userId":"","password":"","useSsl":false,"useStartTls":false,"authMechanism":"no_auth"}'

echo "1. Save the mail server settings"
curl -s -o /dev/null -w "   HTTP %{http_code}\n" -u "$AUTH" -X PUT -H "Content-Type: application/json" --data "$CONFIG" "$API/setEmailConfig"

echo "2. Read them back"
curl -s -u "$AUTH" -H "Accept: application/json" "$API/getEmailConfig"; echo

echo "3. Send the test message"
curl -s -u "$AUTH" -X PUT -H "Content-Type: application/json" --data "$CONFIG" "$API/sendEmailTest"; echo
ls -1t "$HOME/mail-sink" 2>/dev/null | head -1 | sed "s#^#   newest message: $HOME/mail-sink/#"
