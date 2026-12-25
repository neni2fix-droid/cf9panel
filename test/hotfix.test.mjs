
import assert from 'node:assert/strict';
import { d1, load, render } from './harness.mjs';
const evil='/<img src=x onerror="window.__xss=1">';
const track=(w,env,body,origin='https://nenifix.com')=>w.fetch(new Request('https://cf9panel.nenifix.com/api/track',{method:'POST',headers:{origin},body:typeof body==='string'?body:JSON.stringify(body)}),env);
let fail=0;const t=async(n,f)=>{try{await f();console.log('PASS',n)}catch(e){fail++;console.log('FAIL',n,e.message.slice(0,300))}};
for(const [label,file] of [['baseline','/workspace/cf9panel-backup/2026-12-24/worker/source-worker.js'],['hotfix','/workspace/cf9panel-backup/2026-12-25/pre-hotfix/../hotfix-worker.js']]){
 const w=await load(file),env={ANALYTICS:d1()};
 await track(w,env,{site:'nenifix.com',path:evil,visitor:'v'});
 env.ANALYTICS.db.exec("UPDATE page_events SET site='nenifix.com'");
 const r=await render(w,env,{shot:'/tmp/'+label+'.png'});
 console.log(label,JSON.stringify({...r.state,snippet:undefined}),JSON.stringify(r.logs),JSON.stringify(r.reqs));
 if(label==='baseline'){await t('baseline reproduces XSS locally',()=>assert.equal(r.state.xss,1));continue}
 await t('markup renders as text',()=>{assert.equal(r.state.xss,0);assert.equal(r.state.injected,0);assert.ok(r.state.top.includes(evil))});
 await t('rows, counts, bar width render',()=>{assert.equal(r.state.rows,1);assert.equal(r.state.views,'1');assert.equal(r.state.fill,'100%')});
 await t('inline script and tracker run under CSP, no violations',()=>{assert.ok(r.state.snippet.includes('cf9-analytics.js'));assert.ok(r.reqs.includes('GET cf9panel.nenifix.com/cf9-analytics.js'));assert.ok(r.reqs.includes('POST cf9panel.nenifix.com/api/track'));assert.equal(r.logs.filter(l=>/Content Security|Refused|EXC/.test(l)).length,0)});
 await t('headers',async()=>{const h=(await w.fetch(new Request('https://cf9panel.nenifix.com/'),env)).headers;assert.equal(h.get('x-frame-options'),'DENY');assert.match(h.get('content-security-policy'),/frame-ancestors 'none'/)});
 for(const [name,path,want] of [['query and fragment stripped','/a?x=1#f','/a'],['control chars stripped','/a\u0000b\n','/ab'],['clamped to 240','/'+'a'.repeat(500),'/'+'a'.repeat(239)],['non-slash becomes /','javascript:x','/'],['non-string becomes /',{a:1},'/']]){
  await t('path: '+name,async()=>{assert.equal((await track(w,env,{site:'nenifix.com',path,visitor:'v'})).status,200);assert.equal(env.ANALYTICS.db.prepare('SELECT page_path p FROM page_events ORDER BY id DESC LIMIT 1').get().p,want)})}
 await t('bad origin rejected',async()=>assert.equal((await track(w,env,{site:'nenifix.com',path:'/'},'https://evil.example')).status,403));
}
process.exit(fail?1:0);
