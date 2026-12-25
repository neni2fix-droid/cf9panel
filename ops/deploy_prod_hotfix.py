
# The one approved production change (XSS hotfix). Re-backs up, deploys as a new version, verifies, rolls back on any failure.
import json,os,hashlib,subprocess,time,email,datetime
from cfapi import *
W=f'/accounts/{A}/workers/scripts/cf9panel-dashboard'; H='cf9panel.nenifix.com'; DB='fb37d24a-658d-427b-9c2f-64b0ace9b6a0'
OLD='67231501-4fe8-43f5-a4c0-ed72a5bc8a57'; SRC=open('../src/worker.js','rb').read()
BK='/workspace/cf9panel-backup/2026-12-25/pre-hotfix'; os.makedirs(BK,exist_ok=True); os.umask(0o077)
def sh(c): return subprocess.run(c,shell=True,capture_output=True,text=True).stdout
def ok(r): s,j=r; assert s==200,(s,errs(j)); return j
def content():
    j=ok(api('GET',W+'/content/v2')); m=email.message_from_bytes(b'Content-Type: '+j['content_type'].encode()+b'\r\n\r\n'+j['raw']); p=m.get_payload(); assert len(p)==1; return p[0].get_payload(decode=True)
def state():
    return {'settings':ok(api('GET',W+'/settings'))['result']['bindings'],
      'domains':sorted((d['hostname'],d['service']) for d in ok(api('GET',f'/accounts/{A}/workers/domains'))['result'] if d['service']=='cf9panel-dashboard'),
      'subdomain':ok(api('GET',W+'/subdomain'))['result'],
      'access':{a['id']:[a['domain'],a['updated_at'],[(p['decision'],p['include']) for p in a['policies']]] for a in ok(api('GET',f'/accounts/{A}/access/apps'))['result'] if '-staging' not in a['domain']}}
# 1. fresh backup
dep=ok(api('GET',W+'/deployments'))['result']['deployments'][0]; assert dep['versions'][0]['version_id']==OLD,('production drifted',dep)
src=content(); base=open('/workspace/cf9panel-backup/2026-12-24/worker/source-worker.js','rb').read(); assert src==base,'production source differs from baseline'
before=state()
open(BK+'/worker.js','wb').write(src); json.dump(dep,open(BK+'/deployment.json','w'),indent=1); json.dump(before,open(BK+'/state.json','w'),indent=1)
json.dump(ok(api('GET',W+'/versions/'+OLD)),open(BK+'/version.json','w'),indent=1)
smoke_before=sh('bash ../test/smoke.sh '+H); open(BK+'/smoke_before.txt','w').write(smoke_before)
sh(f'cd {BK} && sha256sum * > SHA256SUMS'); print('backup ok',BK,hashlib.sha256(src).hexdigest()[:12])
# 2. upload new version, then deploy it
meta={'main_module':'worker.js','compatibility_date':'2026-12-24','bindings':[{'type':'d1','name':'ANALYTICS','id':DB}],'annotations':{'workers/message':'XSS-only hotfix','workers/tag':'xss-hotfix'}}
s,j=api('POST',W+'/versions',files=[('metadata',None,'application/json',json.dumps(meta).encode()),('worker.js','worker.js','application/javascript+module',SRC)])
print('version upload',s,errs(j)); assert s in (200,201); NEW=j['result']['id']
def deploy(v,msg): return ok(api('POST',W+'/deployments',{'strategy':'percentage','versions':[{'version_id':v,'percentage':100}],'annotations':{'workers/message':msg}}))['result']['id']
results={}
try:
    print('before',OLD,'after',NEW,'deployment',deploy(NEW,'XSS-only hotfix (owner approved 2026-12-25)'))
    for i in range(30):
        if 'x-frame-options: deny' in sh(f'curl -sD- -o /dev/null -m 20 https://{H}/api/track').lower(): break
        time.sleep(3)
    time.sleep(10)
    def check(n,c): results[n]=bool(c); print('PASS' if c else 'FAIL',n)
    after_smoke=sh('bash ../test/smoke.sh '+H); open(BK+'/smoke_after.txt','w').write(after_smoke)
    strip=lambda t:[l if not l.startswith('GET /api/track') else l.rsplit(' ',1)[0] for l in t.splitlines()]
    check('anonymous responses unchanged (status, redirect, CORS)',strip(after_smoke)==strip(smoke_before))
    check('/health still 302 to Access','GET /health 302 fragrant-frog-b1bd.cloudflareaccess.com' in after_smoke)
    check('deployed source identical to tested file',content()==SRC)
    check('bindings, domains, workers.dev, Access apps unchanged',state()==before)
    M='/__verify/<b>cf9-markup</b>'
    r=sh(f'''curl -s -m 30 -w ' %{{http_code}}' -X POST https://{H}/api/track -H 'Origin: https://nenifix.com' -H 'content-type: text/plain' --data '{{"site":"nenifix.com","path":"{M}?q=1","visitor":"cf9-verify"}}' ''')
    check('collector accepts valid approved-origin event',r.strip()=='ok 200')
    r=sh(f'''curl -s -m 30 -o /dev/null -w '%{{http_code}}' -X POST https://{H}/api/track -H 'Origin: https://evil.example' --data '{{"site":"nenifix.com","path":"/"}}' ''')
    check('collector rejects other origin',r=='403')
    rows=ok(api('POST',f'/accounts/{A}/d1/database/{DB}/query',{'sql':"SELECT page_path FROM page_events WHERE site='nenifix.com'"}))['result'][0]['results']
    check('markup stored as literal text, query stripped',[x['page_path'] for x in rows]==[M])
    live=sh(f'curl -s -m 30 https://{H}/api/track'); open('/tmp/prod.html','w').write(live)
    check('live HTML identical to tested/staging HTML',live==open('/tmp/staging.html').read())
except Exception as e:
    results['exception '+repr(e)]=False; print('EXC',e)
if not results or not all(results.values()):
    print('ROLLBACK',deploy(OLD,'Rollback XSS hotfix')); 
json.dump({'before':OLD,'after':NEW,'at':datetime.datetime.utcnow().isoformat()+'Z','results':results},open('/workspace/cf9panel-backup/2026-12-25/hotfix_verification.json','w'),indent=1)
print('live',ok(api('GET',W+'/deployments'))['result']['deployments'][0]['versions'])
