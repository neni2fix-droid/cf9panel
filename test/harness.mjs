
// Runs a Worker file in Node with a real SQLite D1 stand-in, then renders it in headless Chrome
// as https://cf9panel.nenifix.com (every request is answered by the local Worker; nothing leaves the box).
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, copyFileSync, mkdtempSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
export function d1(){const db=new DatabaseSync(':memory:');const sql=readFileSync(new URL('../src/schema.sql',import.meta.url),'utf8').split('\n').filter(Boolean).sort((a,b)=>a.startsWith('CREATE INDEX')-b.startsWith('CREATE INDEX'));for(const q of sql)db.exec(q);
 return {db,prepare(q){const st=db.prepare(q);let a=[];const o={bind(...x){a=x;return o},async first(){return st.get(...a)??null},async all(){return{results:st.all(...a)}},async run(){st.run(...a);return{success:true}}};return o}}}
export async function load(file){const t=mkdtempSync('/tmp/cf9-')+'/w.mjs';copyFileSync(file,t);return (await import(pathToFileURL(t))).default}
export async function render(worker,env,{shot,extraHeaders={},steps,width=1280,height=1000}={}){
 const dir=mkdtempSync('/tmp/chr-');const c=spawn('google-chrome',['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank']);
 try{
 const port=await new Promise((ok,no)=>{let b='';c.stderr.on('data',d=>{b+=d;const m=b.match(/127\.0\.0\.1:(\d+)/);if(m)ok(m[1])});setTimeout(()=>no(new Error('chrome timeout')),20000)});
 let t;for(let i=0;i<50&&!t;i++){t=(await (await fetch('http://127.0.0.1:'+port+'/json')).json()).find(x=>x.type==='page');if(!t)await new Promise(r=>setTimeout(r,100));}
 const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const wait=new Map(),logs=[],reqs=[];
 const send=(method,params={})=>new Promise(r=>{wait.set(++id,r);ws.send(JSON.stringify({id,method,params}))});
 ws.onmessage=async ev=>{const m=JSON.parse(ev.data);if(m.id){wait.get(m.id)?.(m.result);return}
  if(m.method==='Log.entryAdded')logs.push(m.params.entry.text);
  if(m.method==='Runtime.exceptionThrown')logs.push('EXC '+m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description??''));
  if(m.method==='Fetch.requestPaused'){const q=m.params.request;const u=new URL(q.url);reqs.push(q.method+' '+u.host+u.pathname);
   if(u.host!=='cf9panel.nenifix.com'){send('Fetch.failRequest',{requestId:m.params.requestId,errorReason:'BlockedByClient'});return}
   const res=await worker.fetch(new Request(q.url,{method:q.method,headers:{origin:'https://cf9panel.nenifix.com',...extraHeaders},body:q.method==='POST'?q.postData:undefined}),env);
   const body=Buffer.from(await res.arrayBuffer());send('Fetch.fulfillRequest',{requestId:m.params.requestId,responseCode:res.status,responseHeaders:[...res.headers].map(([name,value])=>({name,value})),body:body.toString('base64')})}};
 await send('Log.enable');await send('Runtime.enable');await send('Page.enable');await send('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:'https://cf9panel.nenifix.com/'});await new Promise(r=>setTimeout(r,2500));
 const ev=async e=>(await send('Runtime.evaluate',{expression:e,returnByValue:true,awaitPromise:true})).result.value;
 const out={evaluate:ev,logs,reqs};
 out.state=await ev("({xss:window.__xss||0,title:document.title,top:document.getElementById('top')?.textContent,injected:document.querySelectorAll('#top img,#top b b,#top script').length,rows:document.querySelectorAll('#top .barrow').length,fill:document.querySelector('#top .fill')?.style.width||null,views:document.getElementById('views')?.textContent,snippet:document.getElementById('snippet')?.textContent})");
 if(shot)writeFileSync(shot,Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
 if(steps)await steps(ev,async f=>writeFileSync(f,Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64')));
 ws.close();return out;
 } finally{c.kill()}
}
