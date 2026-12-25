
import sys,json
from cfapi import *
S='cf9panel-dashboard-staging'; SD='fb965bd6-1d74-4ef7-93bb-f043025c6ff8'; HOST='cf9panel-staging.nenifix.com'
def upload(files, bindings, main='worker.js', script=S):
    assert script==S, 'staging only'
    meta={'main_module':main,'compatibility_date':'2026-12-24','bindings':bindings}
    parts=[('metadata',None,'application/json',json.dumps(meta).encode())]
    for name,path in files: parts.append((name,name,'application/javascript+module',open(path,'rb').read()))
    s,j=api('PUT',f'/accounts/{A}/workers/scripts/{S}',files=parts); r=j.get('result') or {}
    print('upload',s,errs(j),r.get('deployment_id'),r.get('etag','')[:12]); assert s==200
    s,j=api('POST',f'/accounts/{A}/workers/scripts/{S}/subdomain',{'enabled':False,'previews_enabled':False}); print('subdomain off',s,errs(j),j.get('result'))
    s,j=api('GET',f'/accounts/{A}/workers/scripts/{S}/deployments'); print('live version',j['result']['deployments'][0]['versions'])
def attach():
    s,j=api('GET',f'/accounts/{A}/access/apps'); doms=[a['domain'] for a in j['result']]
    assert HOST in doms, 'Access app must exist first'
    s,j=api('PUT',f'/accounts/{A}/workers/domains',{'hostname':HOST,'service':S,'zone_id':Z,'environment':'production'}); r=j.get('result') or {}
    print('domain',s,errs(j),r.get('id'),r.get('cert_id'))
D1=[{'type':'d1','name':'ANALYTICS','id':SD}]
