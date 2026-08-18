# Security Test Checklist
# Research Conversation Platform — Manual Security Verification
# Run these tests with the server running locally (npm run dev)
# BASE_URL=http://localhost:5000/api

## Setup: Create two test accounts
```bash
# Account A (attacker)
curl -c cookies_a.txt -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Attacker","email":"attacker@test.com","password":"AttackPass1"}'

# Account B (victim)  
curl -c cookies_b.txt -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Victim","email":"victim@test.com","password":"VictimPass1"}'
```

---

## 1. IDOR — Access another user's survey
**Expectation: 403 Forbidden**
```bash
# Get victim's survey ID from cookies_b session, then try with attacker cookies
VICTIM_SURVEY_ID="<victim_survey_id>"
curl -b cookies_a.txt http://localhost:5000/api/surveys/$VICTIM_SURVEY_ID
```

## 2. IDOR — Edit another user's survey
**Expectation: 403 Forbidden**
```bash
curl -b cookies_a.txt -X PATCH http://localhost:5000/api/surveys/$VICTIM_SURVEY_ID \
  -H "Content-Type: application/json" \
  -d '{"title":"Hacked"}'
```

## 3. IDOR — Delete another user's survey
**Expectation: 403 Forbidden**
```bash
curl -b cookies_a.txt -X DELETE http://localhost:5000/api/surveys/$VICTIM_SURVEY_ID
```

## 4. IDOR — Read another user's responses
**Expectation: 403 Forbidden**
```bash
curl -b cookies_a.txt http://localhost:5000/api/surveys/$VICTIM_SURVEY_ID/responses
```

## 5. IDOR — Export another user's responses
**Expectation: 403 Forbidden**
```bash
curl -b cookies_a.txt http://localhost:5000/api/surveys/$VICTIM_SURVEY_ID/export
```

## 6. Draft survey — public access
**Expectation: 403 This research is not yet published**
```bash
DRAFT_SLUG="<slug-of-a-draft-survey>"
curl http://localhost:5000/api/public/surveys/$DRAFT_SLUG
```

## 7. Submit to a closed survey
**Expectation: 410 Gone**
```bash
CLOSED_SLUG="<slug-of-a-closed-survey>"
curl -X POST http://localhost:5000/api/public/surveys/$CLOSED_SLUG/responses \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"test-123","answers":[]}'
```

## 8. Unknown question IDs in answers
**Expectation: 400 Answer validation failed: Unknown question**
```bash
PUBLISHED_SLUG="<slug-of-published-survey>"
curl -X POST http://localhost:5000/api/public/surveys/$PUBLISHED_SLUG/responses \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"test-abc","answers":[{"questionId":"fake-q-id-000","value":"anything"}]}'
```

## 9. Invalid option value for a single_choice question
**Expectation: 400 Invalid option**
```bash
curl -X POST http://localhost:5000/api/public/surveys/$PUBLISHED_SLUG/responses \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"test-xyz","answers":[{"questionId":"<valid_q_id>","value":"INJECTED_OPTION"}]}'
```

## 10. Malformed answer (wrong type — string for rating)
**Expectation: 400 Invalid answer type**
```bash
curl -X POST http://localhost:5000/api/public/surveys/$PUBLISHED_SLUG/responses \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"test-xyz2","answers":[{"questionId":"<rating_q_id>","value":"not-a-number"}]}'
```

## 11. Mass assignment — attempt to set ownerId
**Expectation: ownerId unchanged in DB; field silently ignored**
```bash
curl -b cookies_b.txt -X PATCH http://localhost:5000/api/surveys/$VICTIM_SURVEY_ID \
  -H "Content-Type: application/json" \
  -d '{"ownerId":"<attacker_user_id>"}'
# Verify ownerId is unchanged by fetching with victim cookies
```

## 12. Mass assignment — attempt to set publishedAt manually
**Expectation: publishedAt not updated**
```bash
curl -b cookies_b.txt -X PATCH http://localhost:5000/api/surveys/$VICTIM_SURVEY_ID \
  -H "Content-Type: application/json" \
  -d '{"publishedAt":"2020-01-01T00:00:00Z"}'
```

## 13. NoSQL injection via slug
**Expectation: 400 Invalid survey link**
```bash
curl "http://localhost:5000/api/public/surveys/%7B%24gt%3A%20%22%22%7D"
curl "http://localhost:5000/api/public/surveys/test[$gt]=test"
```

## 14. XSS payload in survey title — ensure it is not executed
**Expectation: title stored as literal string, not executed in UI**
```bash
curl -b cookies_b.txt -X PATCH http://localhost:5000/api/surveys/$VICTIM_SURVEY_ID \
  -H "Content-Type: application/json" \
  -d '{"title":"<script>alert(1)</script>"}'
# Check React UI renders it as escaped text, not HTML
```

## 15. XSS payload in respondent answer
**Expectation: stored as literal string, not executed in analytics UI**
```bash
curl -X POST http://localhost:5000/api/public/surveys/$PUBLISHED_SLUG/responses \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"xss-test","answers":[{"questionId":"<text_q_id>","value":"<img src=x onerror=alert(1)>"}]}'
```

## 16. Oversized payload
**Expectation: 413 Payload Too Large**
```bash
python3 -c "import sys; sys.stdout.write('A' * 100000)" | \
  curl -X POST http://localhost:5000/api/public/surveys/$PUBLISHED_SLUG/responses \
  -H "Content-Type: application/json" \
  -d @-
```

## 17. Login brute-force / rate limit
**Expectation: 429 after 10 failed attempts in 15 min**
```bash
for i in {1..12}; do
  curl -X POST http://localhost:5000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"victim@test.com","password":"wrong_password"}'
done
```

## 18. Response rate limit
**Expectation: 429 after 20 submissions in 1 minute**
```bash
for i in {1..25}; do
  curl -X POST http://localhost:5000/api/public/surveys/$PUBLISHED_SLUG/responses \
    -H "Content-Type: application/json" \
    -d "{\"sessionId\":\"ratelimit-$i\",\"answers\":[]}"
done
```

## 19. CORS — request from unauthorized origin
**Expectation: no Access-Control-Allow-Origin header (or CORS error in browser)**
```bash
curl -H "Origin: https://evil-hacker.com" \
     -H "Access-Control-Request-Method: POST" \
     -X OPTIONS \
     http://localhost:5000/api/auth/login -v
# Should see CORS error or absence of Access-Control-Allow-Origin
```

## 20. CSRF — cookie auth without CSRF token
**Expectation: SameSite=Lax/Strict provides CSRF protection in modern browsers.**
# Verify cookie attributes:
```bash
curl -v -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"victim@test.com","password":"VictimPass1"}' 2>&1 | grep -i "set-cookie"
# Should show: HttpOnly; SameSite=Strict (production) or SameSite=Lax (dev)
```

## 21. CSV injection payload in answer
**Expectation: cell value prefixed with tab character to neutralize formula**
```bash
curl -X POST http://localhost:5000/api/public/surveys/$PUBLISHED_SLUG/responses \
  -H "Content-Type: application/json" \
  -d '{"sessionId":"csv-inject","answers":[{"questionId":"<text_q_id>","value":"=HYPERLINK(\"http://evil.com\")"}]}'
# Then export CSV and open in text editor — value should be: tab + =HYPERLINK(...)
```

## 22. Security headers verification
**Expectation: Helmet headers present**
```bash
curl -I http://localhost:5000/api/health
# Should see:
# X-Frame-Options: DENY
# X-Content-Type-Options: nosniff
# Content-Security-Policy: ...
# X-Powered-By: (absent)
```

---

## Summary: Expected Results

| Test | Expected HTTP Status |
|------|---------------------|
| 1-5 IDOR | 403 |
| 6 Draft access | 403 |
| 7 Closed survey | 410 |
| 8 Unknown question IDs | 400 |
| 9 Invalid option | 400 |
| 10 Wrong answer type | 400 |
| 11-12 Mass assignment | 200 (fields silently ignored) |
| 13 NoSQL injection | 400 |
| 14-15 XSS | 200 (but literal string in DB, escaped in UI) |
| 16 Oversized payload | 413 |
| 17 Login brute-force | 429 after 10 attempts |
| 18 Response spam | 429 after 20 attempts |
| 19 CORS | CORS error |
| 20 CSRF | SameSite cookie visible in response |
| 21 CSV injection | Tab-prefixed cell |
| 22 Security headers | Headers present |
