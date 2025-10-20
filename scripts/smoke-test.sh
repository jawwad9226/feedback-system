#!/usr/bin/env bash
set -euo pipefail

BASE=http://localhost
API=${BASE}:5000

echo "1) Health check"
curl -sS ${API}/api/health | jq .

echo "\n2) Frontend root (truncated)"
curl -sS ${BASE} | sed -n '1,12p'

echo "\n3) Login admin"
LOGIN=$(curl -sS -X POST ${API}/api/auth/login -H 'Content-Type: application/json' -d '{"email":"admin@college.com","password":"admin123","role":"admin"}')
echo "$LOGIN" | jq .
TOKEN=$(echo "$LOGIN" | jq -r .token)
if [ "$TOKEN" = "null" ] || [ -z "$TOKEN" ]; then
  echo "Login failed"
  exit 2
fi

echo "\n4) Protected feedback (admin)"
curl -sS -H "Authorization: Bearer $TOKEN" ${API}/api/feedback | jq .

echo "\nSmoke tests passed"
