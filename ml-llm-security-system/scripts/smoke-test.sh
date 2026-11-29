#!/bin/sh
set -eu
BASE_URL="${1:-http://localhost:8080}"
BASE_URL="${BASE_URL%/}"
curl --fail --silent --show-error "$BASE_URL/api/health"
printf '\n'
for endpoint in /api/dashboard/summary /api/chats; do
  status=$(curl --silent --output /dev/null --write-out '%{http_code}' "$BASE_URL$endpoint")
  test "$status" = 401 || { echo "Expected 401 from $endpoint, got $status"; exit 1; }
done
status=$(curl --silent --output /dev/null --write-out '%{http_code}' -H 'Content-Type: application/json' -d '{"text":"Hello"}' "$BASE_URL/api/check-prompt")
test "$status" = 401 || { echo "Expected 401 from check-prompt, got $status"; exit 1; }
echo 'Health and unauthorized route checks passed.'
