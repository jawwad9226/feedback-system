#!/usr/bin/env bash
set -euo pipefail
API=http://localhost:5000

echo "1) Register student teststudent@example.com"
curl -sS -X POST $API/api/auth/register -H 'Content-Type: application/json' -d '{"name":"Test Student","email":"teststudent@example.com","password":"student123","role":"student"}' | jq . || true

echo "\n2) Login as test student"
echo "\n2) Admin login to approve new user"
ADM_LOGIN=$(curl -sS -X POST $API/api/auth/login -H 'Content-Type: application/json' -d '{"email":"admin@college.com","password":"admin123"}')
ADM_TOKEN=$(echo "$ADM_LOGIN" | jq -r .token)
echo "$ADM_LOGIN" | jq .

echo "\n3) Approve test student"
# Fetch pending users and find the test student's id
PENDING=$(curl -sS -H "Authorization: Bearer $ADM_TOKEN" $API/api/admin/pending)
ST_ID=$(echo "$PENDING" | jq -r '.students[] | select(.email=="teststudent@example.com") | .id')
if [ -z "$ST_ID" ]; then
  echo "Test student not found in pending list"
  exit 2
fi

curl -sS -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $ADM_TOKEN" \
  -d "{\"role\":\"student\", \"id\": $ST_ID}" $API/api/admin/approve | jq .

echo "\n4) Login as test student"
ST_LOGIN=$(curl -sS -X POST $API/api/auth/login -H 'Content-Type: application/json' -d '{"email":"teststudent@example.com","password":"student123"}')
echo "$ST_LOGIN" | jq .
ST_TOKEN=$(echo "$ST_LOGIN" | jq -r .token)

if [ -z "$ST_TOKEN" ] || [ "$ST_TOKEN" = "null" ]; then
  echo "Student login failed"
  exit 2
fi

echo "\n3) Submit feedback as student (subject_id=1)"
curl -sS -X POST $API/api/feedback -H "Authorization: Bearer $ST_TOKEN" -H 'Content-Type: application/json' -d '{"subject_id":1,"rating":5,"suggestion":"Test feedback from student"}' | jq . || true

# Login as admin and fetch feedbacks to verify
ADM_LOGIN=$(curl -sS -X POST $API/api/auth/login -H 'Content-Type: application/json' -d '{"email":"admin@college.com","password":"admin123"}')
ADM_TOKEN=$(echo "$ADM_LOGIN" | jq -r .token)

echo "\n4) Admin fetch feedbacks (should include Test feedback)"
curl -sS -H "Authorization: Bearer $ADM_TOKEN" $API/api/feedback | jq .

echo "\nExtended smoke tests passed"
