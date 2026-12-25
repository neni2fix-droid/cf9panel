#!/bin/bash
# usage: smoke.sh host   (anonymous GETs; no writes)
H=https://$1
for p in / /health /api/status "/api/analytics/summary?site=nenifix.com" /cf9-analytics.js /nope /api/trackx /api/cf/overview; do
  read code loc < <(curl -s -m 30 -o /dev/null -w '%{http_code} %{redirect_url}' "$H$p"); echo "GET $p $code $(echo $loc | cut -d/ -f3)"; done
for p in /api/track /api/track/x; do echo "GET $p $(curl -s -m 30 -o /dev/null -w '%{http_code} %{content_type} %{size_download}' $H$p)"; done
for o in https://nenifix.com https://evil.example; do echo "OPTIONS $o $(curl -s -m 30 -D - -o /dev/null -X OPTIONS -H "Origin: $o" $H/api/track | grep -iE '^(HTTP|access-control-allow-origin)' | tr -d '\r' | tr '\n' ' ')"; done
