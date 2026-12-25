
import os,json,urllib.request,urllib.error,uuid
A='1eb076f590a90e21d0f199bec567dab6'; Z='43e97c28908c0fb7134662bd82436fa6'
T=os.environ['CLOUDFLARE_API_TOKEN']
def api(method,path,body=None,files=None):
    h={'Authorization':'Bearer '+T}; data=None
    if files is not None:
        b=uuid.uuid4().hex; parts=[]
        for name,filename,ctype,content in files:
            d=f'Content-Disposition: form-data; name="{name}"'+(f'; filename="{filename}"' if filename else '')
            parts.append(f'--{b}\r\n{d}\r\nContent-Type: {ctype}\r\n\r\n'.encode()+content+b'\r\n')
        data=b''.join(parts)+f'--{b}--\r\n'.encode(); h['Content-Type']='multipart/form-data; boundary='+b
    elif body is not None:
        data=json.dumps(body).encode(); h['Content-Type']='application/json'
    try:
        with urllib.request.urlopen(urllib.request.Request('https://api.cloudflare.com/client/v4'+path,data=data,headers=h,method=method),timeout=60) as r: st,raw,ct=r.status,r.read(),r.headers.get('content-type','')
    except urllib.error.HTTPError as e: st,raw,ct=e.code,e.read(),e.headers.get('content-type','')
    raw=raw.replace(T.encode(),b'[REDACTED]')
    try: j=json.loads(raw)
    except Exception: j={'raw':raw,'content_type':ct}
    return st,j
def errs(j): return j.get('errors')
