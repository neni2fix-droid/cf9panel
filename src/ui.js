// Dashboard page: the v2.1 design, with live modules.
import { BASE_HEADERS } from './http.js';

export const HTML = String.raw`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#080808"><title>NENIFIX® CF9 Panel</title><style>
:root{--bg:#070707;--p:#101012;--line:#422714;--o:#ff8500;--g:#38df65;--m:#aaa;--t:#f5f2ee}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--t);font:14px/1.45 ui-monospace,"Cascadia Code",Consolas,monospace}.layout{display:grid;grid-template-columns:230px 1fr;min-height:100vh}.side{padding:17px 12px;border-right:1px solid #29211b;display:flex;flex-direction:column;gap:20px}.brand{display:flex;align-items:center;gap:10px;padding:0 7px 19px;border-bottom:1px solid #29211b}.logo{font-size:52px;font-weight:900;color:var(--o)}.brand b{font-size:19px}.brand small{display:block;color:#aaa;font-size:9px}.nav{display:grid;gap:5px}.nav button{background:none;border:1px solid transparent;color:#ddd;text-align:left;padding:10px;border-radius:8px;font:inherit}.nav button.active{background:#291405;border-color:#a75008;color:#ffad36}.nav span{display:inline-block;width:27px;color:var(--o)}.main{min-width:0}.top{height:70px;border-bottom:1px solid #29211b;padding:0 20px;display:flex;align-items:center;justify-content:space-between}.top b{font-size:16px}.muted{color:var(--m);font-size:11px}.status{border:1px solid #27623a;color:var(--g);border-radius:20px;padding:6px 10px;font-size:10px}.body{max-width:1500px;margin:auto;padding:17px 20px 35px}.hero{display:flex;align-items:center;gap:15px;border:1px solid #a44d08;border-radius:11px;background:linear-gradient(105deg,#1b0c05,#0b0908);padding:12px 18px;margin-bottom:14px}.hero h1{font-size:20px;margin:0}.hero p{color:#bbb;margin:3px 0 0}.metrics{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;margin-bottom:13px}.metric,.panel{background:linear-gradient(145deg,#111113,#09090a);border:1px solid var(--line);border-radius:10px}.metric{padding:11px}.metric small{color:#ccc}.metric strong{display:block;font-size:23px;margin-top:3px}.grid{display:grid;grid-template-columns:1.25fr .75fr;gap:12px}.panel{padding:13px;margin-bottom:12px;min-width:0}.head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}.head h2{font-size:15px;margin:0}.tag{border:1px solid #77509a;color:#d0a6ff;border-radius:5px;padding:3px 7px;font-size:10px}.table{width:100%;border-collapse:collapse;font-size:11px}.table th,.table td{text-align:left;padding:8px 5px;border-bottom:1px solid #292929}.table th{color:#aaa;background:#1a1a1c}.green{color:var(--g)}.orange{color:var(--o)}.btn{border:1px solid #a75008;background:#281405;color:#ffad36;border-radius:6px;padding:8px 10px;font:inherit;font-size:11px}.code{white-space:pre-wrap;overflow-wrap:anywhere;background:#080808;border:1px solid #33261d;padding:10px;border-radius:7px;color:#d7d7d7;font-size:10px}.actions{display:flex;gap:8px;flex-wrap:wrap}.notice{border:1px solid #745020;background:#171109;padding:10px;border-radius:7px;color:#ddd;font-size:11px;margin-top:10px}.bars{display:grid;gap:8px}.barrow{display:grid;grid-template-columns:90px 1fr 35px;gap:8px;align-items:center;font-size:11px}.track{height:8px;background:#262626;border-radius:8px;overflow:hidden}.fill{height:100%;background:var(--o);border-radius:8px}.bottom{display:grid;grid-template-columns:1fr 1fr;gap:12px}.log{padding:8px 2px;border-bottom:1px solid #292929;font-size:11px}.mobile{display:none}
@media(max-width:900px){.layout{grid-template-columns:185px 1fr}.grid{grid-template-columns:1fr}.metrics{grid-template-columns:repeat(2,1fr)}}
@media(max-width:620px){.layout{display:block}.side{display:none}.top{height:57px;padding:0 11px}.top b{font-size:12px}.top .muted{display:none}.body{padding:10px 10px 78px}.hero{padding:10px;gap:9px}.hero .logo{font-size:38px}.hero h1{font-size:15px}.hero p{font-size:10px}.metrics{gap:7px}.metric{padding:9px}.metric strong{font-size:20px}.panel{padding:10px}.head h2{font-size:13px}.table{font-size:10px}.table td,.table th{padding:7px 3px}.bottom{grid-template-columns:1fr}.mobile{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;bottom:0;left:0;right:0;background:#0d0d0f;border-top:1px solid #49301f;padding:7px 2px;z-index:4}.mobile div{text-align:center;font-size:10px}.mobile b{display:block;color:var(--o);font-size:17px}}
.view[hidden]{display:none}.nav button,.mobile div{cursor:pointer}.mobile div.active{color:var(--o)}.state{padding:12px 0;color:var(--m)}.state.bad{color:#ffad36}.scroll{overflow-x:auto}</style></head><body><div class="layout"><aside class="side"><div class="brand"><span class="logo">N</span><div><b>NENIFIX®</b><small>CLOUDFLARE CONTROL CENTRE</small></div></div><nav class="nav"><button class="active"><span>⌂</span>Overview</button><button><span>◎</span>Domains &amp; DNS</button><button><span>▣</span>Pages &amp; Websites</button><button><span>ϟ</span>Workers</button><button><span>▤</span>Storage</button><button><span>◈</span>AI Access &amp; Tokens</button><button><span>⬡</span>Security</button><button><span>▥</span>Visitor Analytics</button><button><span>➤</span>Deployments</button><button><span>♙</span>Team &amp; Access</button><button><span>⚙</span>Settings</button></nav><div class="muted">NENIFIX® · Engineering Brands. Building the Future.</div></aside><main class="main"><header class="top"><div><b><span class="orange">›_</span> CF9 PANEL / Cloudflare Control Centre <span class="orange">v2.1</span></b><div class="muted">Manage · Deploy · Observe · AI Access</div></div><span class="status">● ANALYTICS COLLECTOR LIVE</span></header><div class="body"><section class="hero"><span class="logo">N</span><div><h1>Cloudflare operations, in one place.</h1><p>Infrastructure management and privacy-conscious website visitor analytics.</p></div></section><div class="view" id="view-overview"><div class="metrics"><div class="metric"><small><span class="orange">◎</span> Cloudflare zones</small><strong id="m-zones">…</strong></div><div class="metric"><small><span class="orange">▱</span> Pages projects</small><strong id="m-pages">…</strong></div><div class="metric"><small><span class="orange">ϟ</span> Workers</small><strong id="m-workers">…</strong></div><div class="metric"><small><span class="orange">◉</span> Tracked sites</small><strong>5 domains</strong></div></div><div class="grid"><section><div class="panel"><div class="head"><h2>◉ Website visitors</h2><span class="tag">Live collector · aggregate metrics</span></div><div class="metrics"><div class="metric"><small>Page views · 24h</small><strong id="views">—</strong></div><div class="metric"><small>Unique visitors · 24h</small><strong id="unique">—</strong></div><div class="metric"><small>Page views · 7d</small><strong id="views7">—</strong></div><div class="metric"><small>Tracked events · all time</small><strong id="events">—</strong></div></div><div class="head"><h2>Top pages · 7 days</h2><span class="muted" id="selected">nenifix.com</span></div><div id="top" class="bars"><div class="muted">Analytics summary loads when visitor events arrive.</div></div><div class="notice">Privacy-first measurement: no IP addresses, names, email addresses or full query strings are stored. Unique visitors use a random first-party browser identifier.</div></div><div class="panel"><div class="head"><h2>◎ Websites in your Cloudflare zones</h2><span class="tag">Tracking snippet required</span></div><table class="table"><tr><th>Zone</th><th>Tracking</th></tr><tr><td>nenifix.com</td><td class="green">Snippet ready</td></tr><tr><td>joecarlgroup.com</td><td class="green">Snippet ready</td></tr><tr><td>nicksonfix.com</td><td class="green">Snippet ready</td></tr><tr><td>pejojay.com</td><td class="green">Snippet ready</td></tr><tr><td>themayorshipping.com</td><td class="green">Snippet ready</td></tr></table><div class="notice">To track a website, add the snippet below to its HTML head. Sites are not silently modified; tracking starts only after installation.</div></div></section><aside><div class="panel"><div class="head"><h2>◈ AI Access &amp; Tokens</h2><span class="tag">Gateway pending</span></div><div class="log">ChatGPT · not connected</div><div class="log">Claude · not connected</div><div class="log">Gemini · not connected</div><div class="log">New AI applications · registration UI pending</div><div class="notice">Token issuance remains disabled until secure app authentication and encrypted token storage are configured.</div></div><div class="panel"><div class="head"><h2>Install visitor tracking</h2><span class="tag">Copy snippet</span></div><p class="muted">Choose the website hostname, then add the generated script to its pages.</p><select id="site" style="width:100%;background:#111;color:white;border:1px solid #49301f;padding:9px;border-radius:6px"><option>nenifix.com</option><option>joecarlgroup.com</option><option>nicksonfix.com</option><option>pejojay.com</option><option>themayorshipping.com</option></select><pre class="code" id="snippet"></pre><div class="actions"><button class="btn" id="copy">Copy tracking snippet</button><button class="btn" id="refresh">Refresh analytics</button></div><div class="notice">The tracker records page views, referrer hostname, country and coarse device type. It does not record personal identities or IP addresses.</div></div><div class="panel"><div class="head"><h2>System status</h2><span class="tag">From /api/status</span></div><div id="status"><div class="state">Loading…</div></div></div></aside></div><div class="note">NENIFIX® CF9 Panel · Visitor analytics requires installing the tracking snippet on each website. Dashboard visitor tracking is enabled automatically.</div></div><div class="view" id="view-module" hidden><div class="panel"><div class="head"><h2 id="module-title"></h2><span class="tag" id="module-tag"></span></div><div id="module" class="scroll"></div></div></div></div><nav class="mobile"><div data-view="Overview"><b>⌂</b>Overview</div><div data-view="Domains &amp; DNS"><b>◎</b>Domains</div><div data-view="Visitor Analytics"><b>◉</b>Visitors</div><div data-view="AI Access &amp; Tokens"><b>◈</b>AI</div><div data-view="More"><b>•••</b>More</div></nav></main></div><script>
const $=id=>document.getElementById(id);
const siteSel=$('site'),snip=$('snippet');
function updateSnippet(){snip.textContent='<'+'script defer src="'+location.origin+'/api/track/cf9-analytics.js" data-site="'+siteSel.value+'"><'+'/script>';}
updateSnippet();siteSel.addEventListener('change',updateSnippet);
$('copy').onclick=()=>navigator.clipboard?.writeText(snip.textContent);
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined&&text!==null)e.textContent=text;return e}
const MESSAGES={secret_missing:'Not connected: the read-only Cloudflare token (CF_API_TOKEN) is not installed yet.',token_rejected:'Cloudflare rejected the stored token. It may be expired or revoked.',permission_denied:'Permission required: the stored token cannot read this.',not_enabled:'Not enabled on this Cloudflare account.',not_found:'Not found at Cloudflare.',rate_limited:'Cloudflare rate limit reached. Try again shortly.',upstream_error:'Cloudflare API error. Try again shortly.',timeout:'Cloudflare API timed out. Try again shortly.',malformed_response:'Cloudflare sent an unexpected response.',bad_config:'Server configuration error.',session:'Your Access session has ended. Reload the page to sign in again.',failed:'Could not load this data.'};
const SHORT={secret_missing:'Not connected',permission_denied:'No permission',not_enabled:'Not enabled'};
const note=state=>el('div','state bad',MESSAGES[state]||MESSAGES.failed);
async function getJson(path){
  let r;try{r=await fetch(path,{redirect:'manual'})}catch{throw 'failed'}
  if(r.type==='opaqueredirect'||r.status===401||r.status===403)throw 'session';
  if(!r.ok)throw 'failed';
  try{return await r.json()}catch{throw 'failed'}
}
function renderTop(pages){const top=$('top');if(!pages.length){top.replaceChildren(el('div','muted','No visitor events recorded yet.'));return}top.replaceChildren(...pages.map(x=>{const row=el('div','barrow'),track=el('div','track'),fill=el('div','fill');fill.style.width=Math.max(3,Number(x.percent)||0)+'%';track.appendChild(fill);row.append(el('span','',String(x.path)),track,el('b','',String(x.views)));return row}))}
async function load(){
  const site=siteSel.value;$('selected').textContent=site;$('top').replaceChildren(el('div','muted','Loading…'));
  try{const d=await getJson('/api/analytics/summary?site='+encodeURIComponent(site));
    if(site!==siteSel.value)return;
    $('views').textContent=d.views24h;$('unique').textContent=d.unique24h;$('views7').textContent=d.views7d;$('events').textContent=d.events;renderTop(d.topPages||[]);
  }catch(e){for(const id of ['views','unique','views7','events'])$(id).textContent='—';$('top').replaceChildren(note(e));}
}
async function overview(){
  const cards={zones:'m-zones',pages:'m-pages',workers:'m-workers'};
  try{const d=await getJson('/api/cf/overview');
    for(const k in cards){const s=d[k],c=$(cards[k]);c.textContent=s.state==='ok'?s.count+(s.truncated?'+':'')+(s.stale?' (cached)':''):(SHORT[s.state]||'Unavailable');c.title=s.state==='ok'?'':(MESSAGES[s.state]||MESSAGES.failed);if(s.state!=='ok')c.style.fontSize='16px';}
  }catch(e){for(const k in cards){$(cards[k]).textContent='Unavailable';$(cards[k]).title=MESSAGES[e]||MESSAGES.failed;}}
}
async function status(){
  const box=$('status');
  try{const d=await getJson('/api/status');box.replaceChildren(...[['Version',d.version],['Environment',d.environment],['Analytics database',d.database],['Cloudflare API',d.cloudflareApi],['AI gateway',d.aiGateway]].map(([k,v])=>el('div','log',k+' · '+v)));}
  catch(e){box.replaceChildren(note(e));}
}
function table(heads,rows){
  if(!rows.length)return el('div','state','Nothing to show.');
  const t=el('table','table'),h=el('tr');for(const x of heads)h.appendChild(el('th','',x));t.appendChild(h);
  for(const r of rows){const tr=el('tr');for(const c of r)tr.appendChild(el('td','',c===null||c===undefined||c===''?'—':String(c)));t.appendChild(tr);}
  return t;
}
function block(title,s,heads,map){
  const wrap=el('div');if(title)wrap.appendChild(el('h2','',title));
  if(!s||s.state!=='ok'){wrap.appendChild(note(s&&s.state));return wrap}
  if(s.stale)wrap.appendChild(el('div','state bad','Showing cached data: Cloudflare could not be reached just now.'));
  wrap.appendChild(table(heads,s.items.flatMap(map)));
  if(s.truncated)wrap.appendChild(el('div','state','List shortened.'));
  return wrap;
}
const when=v=>v?new Date(v).toLocaleString('en-GB',{timeZone:'UTC',dateStyle:'medium',timeStyle:'short'})+' UTC':'—';
const MODULES={
  'Domains & DNS':['zones','dns',([z,d])=>[block('Zones',z.zones,['Zone','Status','Plan'],x=>[[x.name,x.paused?'paused':x.status,x.plan]]),block('DNS records',d.dns,['Zone','Records','Proxied','By type'],x=>x.state==='ok'?[[x.zone,x.total,x.proxied,Object.entries(x.byType).map(([k,v])=>k+' '+v).join(', ')]]:[[x.zone,SHORT[x.state]||'Unavailable','—',MESSAGES[x.state]||MESSAGES.failed]])]],
  'Workers':['workers','routes',([w,r])=>[block('Worker scripts',w.workers,['Name','Last modified'],x=>[[x.name,when(x.modifiedOn)]]),block('Custom domains',r.domains,['Hostname','Worker'],x=>[[x.hostname,x.service]]),block('Zone routes',r.routes,['Zone','Pattern','Worker'],x=>x.state==='ok'?x.routes.map(y=>[x.zone,y.pattern,y.script]):[[x.zone,SHORT[x.state]||'Unavailable','—']])]],
  'Pages & Websites':['pages',([p])=>[block('Pages projects',p.pages,['Project','Branch','Domains','Latest deployment','Status'],x=>[[x.name,x.productionBranch,x.domains.join(', '),when(x.latestDeployment&&x.latestDeployment.createdOn),x.latestDeployment&&x.latestDeployment.status]])]],
  'Storage':['storage',([s])=>[block('D1 databases',s.d1,['Name','Created'],x=>[[x.name,when(x.createdOn)]]),block('R2 buckets',s.r2,['Name','Created'],x=>[[x.name,when(x.createdOn)]]),block('KV namespaces',s.kv,['Name'],x=>[[x.name]])]],
  'Deployments':['deployments',([d])=>[block('Latest Worker deployments',d.deployments,['Worker','Deployed','Source','Version'],x=>[[x.worker,when(x.createdOn),x.source,x.versions.map(v=>String(v.id).slice(0,8)+' '+v.percentage+'%').join(', ')]])]],
};
const NAV=[...document.querySelectorAll('.nav button')];
const label=b=>b.textContent.replace(b.querySelector('span').textContent,'').trim();
let current=0;
async function show(name){
  const turn=++current;
  for(const b of NAV)b.classList.toggle('active',label(b)===name);
  for(const d of document.querySelectorAll('.mobile div'))d.classList.toggle('active',d.dataset.view===name);
  const home=name==='Overview'||name==='Visitor Analytics';
  $('view-overview').hidden=!home;$('view-module').hidden=home;
  if(home)return;
  $('module-title').textContent=name;const box=$('module');
  if(name==='More'){$('module-tag').textContent='Menu';box.replaceChildren(...NAV.map(b=>{const a=el('button','btn',label(b));a.onclick=()=>show(label(b));return a}));return}
  const m=MODULES[name];
  if(!m){$('module-tag').textContent='Not built yet';box.replaceChildren(el('div','state','This module is a later milestone. Nothing here is operational.'));return}
  $('module-tag').textContent='Read-only';box.replaceChildren(el('div','state','Loading…'));
  const render=m[m.length-1];
  try{const data=await Promise.all(m.slice(0,-1).map(k=>getJson('/api/cf/'+k)));if(turn===current)box.replaceChildren(...render(data));}
  catch(e){if(turn===current)box.replaceChildren(note(e));}
}
for(const b of NAV)b.onclick=()=>show(label(b));
for(const d of document.querySelectorAll('.mobile div'))d.onclick=()=>show(d.dataset.view);
$('refresh').onclick=load;siteSel.addEventListener('change',load);
load();overview();status();
</script><script defer src="/api/track/cf9-analytics.js"></script></body></html>`;

let csp;
async function policy(script) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(script));
  const hash = btoa(String.fromCharCode(...new Uint8Array(digest)));
  return "default-src 'none'; script-src 'self' 'sha256-" + hash + "'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
}

export async function page(env) {
  const html = env.ENVIRONMENT === 'staging' ? HTML.replace('ANALYTICS COLLECTOR LIVE', 'STAGING') : HTML;
  csp ||= await policy(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
  return new Response(html, { headers: { ...BASE_HEADERS, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': csp } });
}
