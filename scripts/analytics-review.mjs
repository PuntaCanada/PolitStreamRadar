// Build a launch-only review artifact; never serve or write into public/ here.
export const ANALYTICS_ORIGIN='https://politstreamradar.marc-rosemann1.workers.dev';
const BEACON='https://static.cloudflareinsights.com/beacon.min.js';
const COLLECTOR='https://cloudflareinsights.com';
// Public site identifier, not a credential. Matches the operator's dashboard snippet.
const TOKEN='fdf1990374b74cc3b6d09f6413617d9d';
const SNIPPET=`<!-- Cloudflare Web Analytics --><script type='module' src='${BEACON}' data-cf-beacon='{"token": "${TOKEN}"}'></script><!-- End Cloudflare Web Analytics -->`;
const allowedFile=/^public\/(?:index\.html|criteria\.html|channels\/[a-z0-9]+(?:-[a-z0-9]+)*\.html)$/;
export function analyticsReview(plan,htmlByFile,headers){
 if(plan?.reviewOnly!==true||plan.origin!==ANALYTICS_ORIGIN||plan.analytics?.enabled!==false||!Array.isArray(plan.pages)||!plan.pages.length)throw Error('Analytics review origin or state mismatch');
 const excluded=new Set((plan.excluded||[]).map(p=>p.file)),seen=new Set(),pages=[];
 for(const p of plan.pages){
  if(!allowedFile.test(p.file)||excluded.has(p.file)||seen.has(p.file))throw Error('Invalid analytics target');
  const html=htmlByFile.get(p.file);
  if(typeof html!=='string'||!html.includes('content="noindex,nofollow"')||/cloudflareinsights\.com|data-cf-beacon/i.test(html)||(html.match(/<\/body>/g)||[]).length!==1)throw Error('Unexpected HTML: '+p.file);
  seen.add(p.file);pages.push({file:p.file,html:html.replace('</body>',SNIPPET+'</body>')});
 }
 // Extend exactly the existing two directives; preserve all others byte-for-byte.
 if(typeof headers!=='string'||(headers.match(/^\s*Content-Security-Policy:/gm)||[]).length!==1||!headers.includes("script-src 'self';")||!headers.includes("connect-src 'self';")||/cloudflareinsights\.com/.test(headers))throw Error('Unexpected CSP; inspect manually');
 const proposedHeaders=headers.replace("script-src 'self';",`script-src 'self' ${BEACON};`).replace("connect-src 'self';",`connect-src 'self' ${COLLECTOR};`);
 return {reviewOnly:true,active:false,origin:ANALYTICS_ORIGIN,pages,headers:{file:'public/_headers',content:proposedHeaders}};
}
