
# Deploys src/ to the STAGING Worker only. keep_bindings preserves the owner's CF_API_TOKEN secret across deploys.
import json,glob,os
from cfapi import *
from deploy_staging import S,SD
s,j=api('GET',f'/zones?per_page=50&account.id={A}'); zones=sorted(j['result'],key=lambda z:z['name'])
assert [z['name'] for z in zones]==['joecarlgroup.com','nenifix.com','nicksonfix.com','pejojay.com','themayorshipping.com']
s,j=api('GET',f'/accounts/{A}/access/organizations'); team=j['result']['auth_domain']
s,j=api('GET',f'/accounts/{A}/access/apps'); aud=[a['aud'] for a in j['result'] if a['domain']=='cf9panel-staging.nenifix.com'][0]
plain=lambda n,v:{'type':'plain_text','name':n,'text':v}
meta={'main_module':'index.js','compatibility_date':'2026-12-24','keep_bindings':['secret_text'],
 'bindings':[{'type':'d1','name':'ANALYTICS','id':SD},plain('ACCESS_TEAM_DOMAIN',team),plain('ACCESS_AUD',aud),plain('CF_ACCOUNT_ID',A),plain('CF_ZONE_IDS',','.join(z['id'] for z in zones)),plain('ENVIRONMENT','staging'),
   {'type':'ratelimit','name':'COLLECT_RL','namespace_id':'91001','simple':{'limit':60,'period':60}}]}
parts=[('metadata',None,'application/json',json.dumps(meta).encode())]+[(os.path.basename(f),os.path.basename(f),'application/javascript+module',open(f,'rb').read()) for f in sorted(glob.glob('../src/*.js'))]
s,j=api('PUT',f'/accounts/{A}/workers/scripts/{S}',files=parts); print('upload',s,errs(j)); assert s==200
base=f'/accounts/{A}/workers/scripts/{S}'
s,j=api('GET',base+'/deployments'); d=j['result']['deployments'][0]; print('version',d['versions'][0]['version_id'],'deployment',d['id'])
s,j=api('GET',base+'/settings'); print('bindings',[(b['type'],b['name']) for b in j['result']['bindings']])
s,j=api('GET',base+'/secrets'); print('secrets',[x['name'] for x in j['result']])
s,j=api('GET',base+'/subdomain'); print('subdomain',j['result'])
