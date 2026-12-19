const cp = require('node:child_process');
const input = JSON.parse(require('node:fs').readFileSync(0, 'utf8').replace(/^\uFEFF/, ''));
for (const [label, path] of [
  ['serviceability', '/api/v1/clients/serviceability/?service=marketplace&pincodes=560034'],
  ['tracking', '/api/v4/clients/orders/' + encodeURIComponent(input.awb) + '/track/'],
]) {
  const config = ['url = "https://dale.staging.shadowfax.in' + path + '"',
    'header = "Authorization: Token ' + input.token + '"', 'header = "Accept: application/json"',
    'max-time = 25', 'silent', 'show-error', 'write-out = "\\n%{http_code}"'].join('\n');
  try {
    const out = cp.execFileSync('curl.exe', ['--config', '-'], {input: config, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe']});
    const split = out.lastIndexOf('\n');
    const status = Number(out.slice(split + 1));
    let payload;
    try { payload = JSON.parse(out.slice(0, split)); } catch { console.log(JSON.stringify({label, status, format: 'non-json'})); continue; }
    const order = payload.order_details;
    const events = payload.tracking_details;
    console.log(JSON.stringify({label, status, keys: Object.keys(payload),
      message: typeof payload.message === 'string' ? payload.message.slice(0,120) : undefined,
      orderKeys: order && Object.keys(order), carrierStatus: order?.status, statusDisplay: order?.status_display,
      awbMatches: order ? String(order.awb_number).toUpperCase() === input.awb.toUpperCase() : undefined,
      eventCount: Array.isArray(events) ? events.length : undefined,
      eventKeys: Array.isArray(events) && events[0] ? Object.keys(events[0]) : undefined,
      eventStatuses: Array.isArray(events) ? events.map(e=>({status:e.status,status_id:e.status_id})) : undefined,
    }));
  } catch { console.log(JSON.stringify({label, error: 'Request failed or timed out'})); }
}
