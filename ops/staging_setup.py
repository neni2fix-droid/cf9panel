
from cfapi import *
import json
D='fb965bd6-1d74-4ef7-93bb-f043025c6ff8'
schema=open('/workspace/cf9panel-backup/2026-12-24/d1/schema.sql').read()
open('../src/schema.sql','w').write(schema)
# tables before indexes
stm=sorted([l for l in schema.strip().split('\n') if l],key=lambda l:l.startswith('CREATE INDEX'))
for q in stm:
    s,j=api('POST',f'/accounts/{A}/d1/database/{D}/query',{'sql':q}); print('schema',s,errs(j))
s,j=api('POST',f'/accounts/{A}/d1/database/{D}/query',{'sql':"SELECT name FROM sqlite_master ORDER BY name"}); print([x['name'] for x in j['result'][0]['results']])
# Access apps BEFORE the hostname exists
s,j=api('GET',f'/accounts/{A}/access/apps'); prod={a['domain']:a for a in j['result']}
def make(src,name,domain):
    p=prod[src]; pol=p['policies'][0]
    body={'type':'self_hosted','name':name,'domain':domain,'destinations':[{'type':'public','uri':domain}],
      'session_duration':p['session_duration'],'enable_binding_cookie':p['enable_binding_cookie'],'http_only_cookie_attribute':p['http_only_cookie_attribute'],
      'policies':[{'name':pol['name']+' (staging)','decision':pol['decision'],'include':pol['include'],'exclude':pol['exclude'],'require':pol['require'],'precedence':1}]}
    s,j=api('POST',f'/accounts/{A}/access/apps',body); x=j.get('result') or {}
    print(domain,s,errs(j),x.get('id'),x.get('aud'),[(q['decision'],q['include']) for q in x.get('policies',[])])
    return s
if make('cf9panel.nenifix.com','NENIFIX CF9 PANEL (staging)','cf9panel-staging.nenifix.com') in (200,201):
    make('cf9panel.nenifix.com/api/track','NENIFIX CF9 PANEL (staging) — Public Analytics Collector','cf9panel-staging.nenifix.com/api/track')
