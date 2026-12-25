#!/bin/bash
# Live checks against STAGING (writes only to the staging database).
H=https://cf9panel-staging.nenifix.com
c(){ curl -s -m 30 -o /tmp/b -D /tmp/h -w '%{http_code}' "$@"; }
t(){ if [ "$2" = "$3" ]; then echo "PASS $1 ($3)"; else echo "FAIL $1 want=$2 got=$3"; fi; }
for p in / /health /api/status "/api/analytics/summary?site=nenifix.com" /cf9-analytics.js /api/cf/overview /api/cf/dns /api/trackx /nope; do t "anon $p → Access login" 302 $(c "$H$p"); done
t "forged JWT header at edge" 302 $(c -H 'Cf-Access-Jwt-Assertion: a.b.c' $H/api/cf/zones)
t "GET /api/track no longer serves dashboard" 405 $(c $H/api/track)
t "/api/track/x" 404 $(c $H/api/track/x)
t "tracker public" 200 $(c $H/api/track/cf9-analytics.js); grep -q "$H/api/track\"" /tmp/b && echo "PASS tracker reports to staging" || echo "FAIL tracker endpoint"
t "Worker rejects bypass-path variant /API/track" 401 $(c $H/API/track)
t "Worker rejects forged JWT under bypass" 401 $(c -H 'Cf-Access-Jwt-Assertion: a.b.c' $H/API/track)
t "Worker rejects //api/track" 401 $(c $H//api/track)
post(){ c -X POST $H/api/track -H "Origin: $1" -H 'content-type: text/plain' --data-binary "$2"; }
t "approved origin accepted" 200 $(post https://nenifix.com '{"site":"nenifix.com","path":"/phase1-check?x=1","visitor":"t"}')
t "bad origin" 403 $(post https://evil.example '{"site":"nenifix.com"}')
t "http origin" 403 $(post http://nenifix.com '{"site":"nenifix.com"}')
t "site mismatch" 403 $(post https://nenifix.com '{"site":"pejojay.com"}')
t "malformed" 400 $(post https://nenifix.com '{x')
t "null body" 400 $(post https://nenifix.com 'null')
t "oversize" 413 $(post https://nenifix.com "$(head -c 6000 /dev/zero | tr '\0' a)")
codes=$(for i in $(seq 1 100); do curl -s -m 20 -o /dev/null -w '%{http_code}\n' -X POST $H/api/track -H 'Origin: https://nenifix.com' --data '{x' ; done | sort | uniq -c | tr '\n' ' ')
echo "INFO rate limit, 100 rapid requests: $codes"
