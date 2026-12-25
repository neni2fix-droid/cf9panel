// The script tracked websites load. It reports to whichever host served it.
export function trackerScript(origin) {
  return "(()=>{const s=location.hostname;const c=document.currentScript?.dataset.site||s;if(c!==s&&!s.endsWith('.'+c))return;" +
    "let id=localStorage.getItem('cf9_vid');if(!id){id=crypto.randomUUID();localStorage.setItem('cf9_vid',id)}" +
    "const data={site:s,path:location.pathname.slice(0,240),referrer:document.referrer,visitor:id,ua:navigator.userAgent.slice(0,300)};" +
    "fetch(" + JSON.stringify(origin + '/api/track') + ",{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify(data),keepalive:true}).catch(()=>{});})();";
}
