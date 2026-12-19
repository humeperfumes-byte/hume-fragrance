const fs = require('node:fs'), cp = require('node:child_process');
const env = require('dotenv').parse(fs.readFileSync('.env.cloudflare.local'));
const token = env.ADMIN_API_TOKEN;
if (!token) throw Error('Local admin credential unavailable');
function request(url, body, admin = false) {
  const config = ['url = ' + JSON.stringify(url), 'max-time = 45', 'silent', 'show-error', 'write-out = "\\n%{http_code}"'];
  if (admin) config.push('header = ' + JSON.stringify('Cookie: admin_token=' + token));
  if (body) config.push('header = "Content-Type: application/json"', 'request = "POST"', 'data = ' + JSON.stringify(JSON.stringify(body)));
  const raw = cp.execFileSync('curl.exe', ['--config', '-'], {input: config.join('\n'), encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], maxBuffer: 5*1024*1024});
  const split = raw.lastIndexOf('\n');
  return {http: Number(raw.slice(split+1)), body: raw.slice(0,split)};
}
for (const host of ['www.humefragrance.com', 'www.humefragrance.in']) {
  try {
    const page = request('https://' + host + '/admin/tracking', null, true);
    console.log(JSON.stringify({host, check:'admin page', http:page.http, shadowfaxVisible:/>Shadowfax<\/button>/.test(page.body), includesCarrier:page.body.includes('Track Shadowfax, Delhivery')}));
    const admin = request('https://' + host + '/api/admin/tracking', {carrier:'shadowfax', trackingNumber:'SF44263941065'}, true);
    let data; try {data=JSON.parse(admin.body);} catch {console.log(JSON.stringify({host,check:'admin API',http:admin.http,format:'not-json'}));continue;}
    console.log(JSON.stringify({host,check:'admin API',http:admin.http,carrier:data.carrier,configured:data.providerSetup?.shadowfax,trackingStatus:data.results?.[0]?.status,message:data.results?.[0]?.message}));
    const tracking = request('https://' + host + '/api/tracking', {trackingNumber:'SFTESTDEPLOY291FA6C'});
    const pub = JSON.parse(tracking.body);
    console.log(JSON.stringify({host, check:'public API',http:tracking.http,carrier:pub.result?.carrier,trackingStatus:pub.result?.status,sanitized:!pub.result?.rawSummary}));
  } catch { console.log(JSON.stringify({host,error:'Verification request failed or timed out'})); }
}

