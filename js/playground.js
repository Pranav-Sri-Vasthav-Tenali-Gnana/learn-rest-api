// Playground: an in-browser mock REST API and a status-code explorer. No network calls.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TOOLS = [['request', 'HTTP request builder'], ['status', 'Status code explorer']];

export function renderPlayground(view, tool = 'request') {
  if (!TOOLS.some(t => t[0] === tool)) tool = 'request';
  view.innerHTML = `<div class="page"><h1 style="font-size:30px">Playground</h1>
    <p class="note">Practise HTTP against a fake Orders API that runs entirely in your browser. Nothing is sent over the network.</p>
    <div class="ptabs">${TOOLS.map(([id, t]) => `<a class="btn ${id === tool ? 'on' : ''}" href="#/playground/${id}">${t}</a>`).join('')}</div>
    <div id="tool"></div></div>`;
  ({ request, status })[tool](view.querySelector('#tool'));
}

/* ---------- mock API ---------- */
const TOKEN = 'Bearer demo-token';
const db = { orders: { ord_1001: { id: 'ord_1001', status: 'placed', items: [{ sku: 'biryani', qty: 1 }], total: { amount: 29900, currency: 'INR' }, version: 1 },
  ord_1002: { id: 'ord_1002', status: 'delivered', items: [{ sku: 'dosa', qty: 2 }], total: { amount: 18000, currency: 'INR' }, version: 3 } }, seq: 1003, idem: {}, hits: [] };
const etag = o => `"${o.id}-v${o.version}"`;
const problem = (status, title, detail, extra = {}) => ({ status, headers: { 'Content-Type': 'application/problem+json' }, body: { type: `https://api.example/errors/${title.toLowerCase().replace(/ /g, '-')}`, title, status, detail, ...extra } });
const PRICES = { biryani: 29900, dosa: 9000, paneer: 24900, lassi: 6000 };

function handle(method, path, headers, bodyText) {
  const h = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  const now = Date.now(); db.hits = db.hits.filter(t => now - t < 60000);
  if (db.hits.length >= 20) return { ...problem(429, 'Too Many Requests', 'Limit is 20 requests per minute in this playground.'), headers: { 'Content-Type': 'application/problem+json', 'Retry-After': String(Math.ceil((60000 - (now - db.hits[0])) / 1000)), 'RateLimit-Remaining': '0' } };
  db.hits.push(now);
  const rl = { 'RateLimit-Limit': '20', 'RateLimit-Remaining': String(20 - db.hits.length) };
  const [p, q = ''] = path.split('?'); const params = new URLSearchParams(q);
  const m = p.match(/^\/v1\/orders(?:\/([^/]+))?(?:\/(cancellation))?$/);
  if (!m) return problem(404, 'Not Found', `No route for ${p}. Try /v1/orders`);
  if (h.authorization !== TOKEN) return { ...problem(401, 'Unauthorized', 'Send header  Authorization: Bearer demo-token'), headers: { 'Content-Type': 'application/problem+json', 'WWW-Authenticate': 'Bearer' } };
  const [, id, action] = m;
  let body = null;
  if (bodyText.trim() && ['POST', 'PUT', 'PATCH'].includes(method)) {
    if (!(h['content-type'] || '').includes('application/json')) return problem(415, 'Unsupported Media Type', 'Set Content-Type: application/json');
    try { body = JSON.parse(bodyText); } catch { return problem(400, 'Bad Request', 'Body is not valid JSON.'); }
  }
  if (!id) {
    if (method === 'GET') {
      let list = Object.values(db.orders); const st = params.get('status'); if (st) list = list.filter(o => o.status === st);
      const limit = Math.min(+(params.get('limit') || 20), 100);
      return { status: 200, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, max-age=0', ...rl }, body: { data: list.slice(0, limit).map(({ version, ...o }) => o), has_more: list.length > limit } };
    }
    if (method === 'POST') {
      const key = h['idempotency-key'];
      if (!key) return problem(400, 'Bad Request', 'POST /v1/orders requires an Idempotency-Key header.');
      const fp = JSON.stringify(body);
      if (db.idem[key]) return db.idem[key].fp === fp ? { ...db.idem[key].res, headers: { ...db.idem[key].res.headers, 'Idempotent-Replayed': 'true' } } : problem(422, 'Unprocessable Content', 'Idempotency-Key reused with a different body.');
      const errs = [];
      if (!body || !Array.isArray(body.items) || !body.items.length) errs.push({ field: 'items', message: 'must be a non-empty array' });
      (body?.items || []).forEach((it, i) => { if (!PRICES[it.sku]) errs.push({ field: `items/${i}/sku`, message: `unknown sku; try ${Object.keys(PRICES).join(', ')}` }); if (!(it.qty >= 1 && it.qty <= 20)) errs.push({ field: `items/${i}/qty`, message: 'must be 1-20' }); });
      if (errs.length) return problem(422, 'Validation Failed', `${errs.length} field(s) invalid`, { errors: errs });
      const o = { id: `ord_${db.seq++}`, status: 'placed', items: body.items, total: { amount: body.items.reduce((a, it) => a + PRICES[it.sku] * it.qty, 0), currency: 'INR' }, version: 1 };
      db.orders[o.id] = o;
      const res = { status: 201, headers: { 'Content-Type': 'application/json', Location: `/v1/orders/${o.id}`, ETag: etag(o), ...rl }, body: (({ version, ...x }) => x)(o) };
      db.idem[key] = { fp, res }; return res;
    }
    return { ...problem(405, 'Method Not Allowed', 'Use GET or POST on /v1/orders'), headers: { 'Content-Type': 'application/problem+json', Allow: 'GET, POST' } };
  }
  const o = db.orders[id];
  if (!o) return problem(404, 'Not Found', `Order ${id} does not exist.`);
  if (action === 'cancellation') {
    if (method !== 'POST') return problem(405, 'Method Not Allowed', 'POST to create a cancellation');
    if (!['placed'].includes(o.status)) return problem(409, 'Conflict', `Order is ${o.status} and can no longer be cancelled.`, { current_status: o.status });
    o.status = 'cancelled'; o.version++;
    return { status: 201, headers: { 'Content-Type': 'application/json', ETag: etag(o), ...rl }, body: { order_id: o.id, status: 'cancelled' } };
  }
  if (method === 'GET') {
    if (h['if-none-match'] === etag(o)) return { status: 304, headers: { ETag: etag(o), ...rl }, body: null };
    return { status: 200, headers: { 'Content-Type': 'application/json', ETag: etag(o), 'Cache-Control': 'private, max-age=0', ...rl }, body: (({ version, ...x }) => x)(o) };
  }
  if (method === 'PATCH') {
    if (!h['if-match']) return problem(428, 'Precondition Required', 'Send If-Match with the ETag from GET.');
    if (h['if-match'] !== etag(o)) return problem(412, 'Precondition Failed', `Order changed; current ETag is ${etag(o)}`);
    const allowed = ['note']; const bad = Object.keys(body || {}).filter(k => !allowed.includes(k));
    if (bad.length) return problem(422, 'Unprocessable Content', `Field(s) not writable: ${bad.join(', ')}. Only "note" can be patched.`);
    Object.assign(o, body); o.version++;
    return { status: 200, headers: { 'Content-Type': 'application/json', ETag: etag(o), ...rl }, body: (({ version, ...x }) => x)(o) };
  }
  if (method === 'DELETE') { delete db.orders[id]; return { status: 204, headers: rl, body: null }; }
  return { ...problem(405, 'Method Not Allowed', 'Use GET, PATCH or DELETE'), headers: { 'Content-Type': 'application/problem+json', Allow: 'GET, PATCH, DELETE' } };
}

const PRESETS = [
  ['List orders', 'GET', '/v1/orders?status=placed', 'Authorization: Bearer demo-token', ''],
  ['No auth', 'GET', '/v1/orders', '', ''],
  ['Create order', 'POST', '/v1/orders', 'Authorization: Bearer demo-token\nContent-Type: application/json\nIdempotency-Key: 7f3c-demo', '{"items": [{"sku": "biryani", "qty": 2}]}'],
  ['Invalid body', 'POST', '/v1/orders', 'Authorization: Bearer demo-token\nContent-Type: application/json\nIdempotency-Key: bad-1', '{"items": [{"sku": "pizza", "qty": 0}]}'],
  ['Get with ETag', 'GET', '/v1/orders/ord_1001', 'Authorization: Bearer demo-token\nIf-None-Match: "ord_1001-v1"', ''],
  ['Stale PATCH', 'PATCH', '/v1/orders/ord_1002', 'Authorization: Bearer demo-token\nContent-Type: application/json\nIf-Match: "ord_1002-v1"', '{"note": "ring bell"}'],
  ['Cancel delivered', 'POST', '/v1/orders/ord_1002/cancellation', 'Authorization: Bearer demo-token', ''],
];
const statusClass = s => s >= 500 ? 'bad' : s >= 400 ? 'warn' : s >= 300 ? 'acc2' : 'good';

function request(el) {
  el.innerHTML = `<div class="tool"><div class="card ctl">
      <label>PRESETS</label><div style="display:flex;flex-wrap:wrap;gap:6px">${PRESETS.map((p, i) => `<button class="btn" data-p="${i}">${p[0]}</button>`).join('')}</div>
      <label>METHOD & PATH</label><div style="display:flex;gap:6px"><select id="m" style="width:110px">${['GET', 'POST', 'PATCH', 'DELETE', 'PUT'].map(x => `<option>${x}</option>`).join('')}</select><input id="u" style="flex:1;background:var(--panel2);color:var(--text);border:1px solid var(--line2);border-radius:7px;padding:6px 8px;font:13px 'IBM Plex Mono'"></div>
      <label>HEADERS (one per line)</label><textarea id="h" rows="4" style="font:12.5px 'IBM Plex Mono'"></textarea>
      <label>BODY</label><textarea id="b" rows="5" style="font:12.5px 'IBM Plex Mono'"></textarea>
      <button class="btn primary" id="send">Send request</button>
      <p class="note">Token: <code>Bearer demo-token</code>. Limit: 20 requests/min (try to hit the 429!).</p></div>
    <div class="card out"><div class="scores" id="sc"></div><div class="codeview" style="display:block;position:static"><h4>RESPONSE</h4><pre id="res">Send a request…</pre></div><div id="hint" class="note"></div></div></div>`;
  const $ = s => el.querySelector(s);
  const load = i => { const p = PRESETS[i]; $('#m').value = p[1]; $('#u').value = p[2]; $('#h').value = p[3]; $('#b').value = p[4]; };
  el.querySelectorAll('[data-p]').forEach(b => b.onclick = () => load(+b.dataset.p)); load(0);
  const HINTS = { 200: 'OK: success with a body.', 201: 'Created: note the Location and ETag headers. Send the same request again: the Idempotency-Key replays the same order.', 204: 'No Content: success, empty body.', 304: 'Not Modified: your cached copy is still valid, so no body was sent.', 400: 'Bad Request: malformed request (or missing required header).', 401: 'Unauthorized: missing/invalid credentials. Add the Authorization header.', 404: 'Not Found: check the ID or path.', 405: 'Method Not Allowed: see the Allow header.', 409: 'Conflict: the request clashes with the resource’s current state.', 412: 'Precondition Failed: someone changed the resource; GET it again for the new ETag.', 415: 'Unsupported Media Type: set Content-Type: application/json.', 422: 'Validation failed: see the errors array with field paths.', 428: 'Precondition Required: this API demands If-Match on updates.', 429: 'Too Many Requests: wait for Retry-After seconds.' };
  $('#send').onclick = () => {
    const headers = Object.fromEntries($('#h').value.split('\n').filter(l => l.includes(':')).map(l => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
    const t0 = performance.now(); const r = handle($('#m').value, $('#u').value.trim(), headers, $('#b').value); const ms = (performance.now() - t0 + 18 + Math.random() * 25).toFixed(0);
    $('#sc').innerHTML = [['STATUS', r.status, statusClass(r.status)], ['TIME (SIMULATED)', ms + ' ms', 'good'], ['BODY SIZE', r.body ? JSON.stringify(r.body).length + ' B' : '0 B', 'good']].map(([k, v, c]) => `<div class="score"><small>${k}</small><b style="color:var(--${c})">${v}</b></div>`).join('');
    $('#res').textContent = `HTTP/1.1 ${r.status}\n` + Object.entries(r.headers || {}).map(([k, v]) => `${k}: ${v}`).join('\n') + (r.body ? '\n\n' + JSON.stringify(r.body, null, 2) : '');
    $('#hint').innerHTML = `<b>${r.status}</b> ${esc(HINTS[r.status] || '')}`;
  };
}

/* ---------- status explorer ---------- */
const CODES = [
  [200, 'OK', 'Success with a body (GET, PATCH, PUT).'], [201, 'Created', 'A resource was created; include Location.'], [202, 'Accepted', 'Queued for async processing; return a job URL.'], [204, 'No Content', 'Success, no body (DELETE, some updates).'],
  [301, 'Moved Permanently', 'Resource moved for good; may change POST to GET.'], [302, 'Found', 'Temporary redirect (short links).'], [304, 'Not Modified', 'Cached copy still valid (ETag / If-None-Match).'], [307, 'Temporary Redirect', 'Like 302 but keeps method and body.'], [308, 'Permanent Redirect', 'Like 301 but keeps method and body.'],
  [400, 'Bad Request', 'Malformed syntax, wrong types, bad JSON.'], [401, 'Unauthorized', 'Not authenticated: missing/expired/invalid credentials.'], [403, 'Forbidden', 'Authenticated but not allowed.'], [404, 'Not Found', 'No such resource (also hides others’ resources).'], [405, 'Method Not Allowed', 'Method unsupported on this URL; send Allow.'], [406, 'Not Acceptable', 'Cannot produce a format in Accept.'], [409, 'Conflict', 'Clashes with current state (duplicate, invalid transition).'], [410, 'Gone', 'Removed on purpose (sunset endpoints, deleted links).'], [412, 'Precondition Failed', 'If-Match failed: optimistic lock conflict.'], [413, 'Content Too Large', 'Body exceeds the limit.'], [415, 'Unsupported Media Type', 'Body format not accepted.'], [422, 'Unprocessable Content', 'Valid syntax, failed validation rules.'], [428, 'Precondition Required', 'Server requires If-Match on writes.'], [429, 'Too Many Requests', 'Rate limited; send Retry-After.'],
  [500, 'Internal Server Error', 'Unexpected server bug.'], [502, 'Bad Gateway', 'Upstream returned an invalid response.'], [503, 'Service Unavailable', 'Overloaded or maintenance; Retry-After helps.'], [504, 'Gateway Timeout', 'Upstream didn’t answer in time.'],
];
function status(el) {
  el.innerHTML = `<div class="card ctl" style="margin-bottom:12px"><label>FILTER</label><input id="f" placeholder="e.g. 4, cache, auth, conflict" style="background:var(--panel2);color:var(--text);border:1px solid var(--line2);border-radius:7px;padding:8px"></div><div class="cheat-grid" id="g"></div>`;
  const draw = () => {
    const q = el.querySelector('#f').value.toLowerCase();
    el.querySelector('#g').innerHTML = CODES.filter(c => !q || (c.join(' ')).toLowerCase().includes(q)).map(([c, n, d]) => `<div class="cheat-item"><h4 style="color:var(--${statusClass(c)})">${c} ${esc(n)}</h4><p>${esc(d)}</p><small class="note">${c < 300 ? 'Success' : c < 400 ? 'Redirect / cache' : c < 500 ? 'Client must change the request' : 'Server-side; often retry with backoff'}</small></div>`).join('');
  };
  el.querySelector('#f').oninput = draw; draw();
}
