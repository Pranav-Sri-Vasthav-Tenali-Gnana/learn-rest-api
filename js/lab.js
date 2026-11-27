// API Design Lab: pick design decisions, get a review score, warnings and a generated OpenAPI snippet.
const OPTS = {
  naming: ['Resource naming', [['verbs', 'Verb endpoints (/getOrders)', -15, 'Use plural nouns with HTTP methods (lesson: Resources & URIs).'], ['nouns', 'Plural nouns (/orders)', 0]]],
  versioning: ['Versioning', [['none', 'No versioning', -10, 'Add a major version (/v1) before clients depend on you (lesson: Versioning).'], ['url', 'URL major version (/v1)', 0], ['header', 'Header / date version', 0]]],
  auth: ['Authentication', [['none', 'None', -25, 'Unauthenticated write APIs get abused. Use OAuth or API keys (lesson: Auth).'], ['key_query', 'API key in query string', -12, 'Keys in URLs leak into logs. Send them in a header.'], ['key_header', 'API key in header', 0], ['oauth', 'OAuth 2.0 + scopes', 0]]],
  authz: ['Object-level authorization', [['no', 'Token check only', -25, 'BOLA risk: check ownership of every object (lesson: Authorization).'], ['yes', 'Ownership checked per object', 0]]],
  pagination: ['Pagination', [['none', 'Return everything', -15, 'Unbounded lists break at scale. Paginate (lesson: Pagination).'], ['offset', 'Offset/limit', -3, 'Offset gets slow at depth and skips rows under writes; prefer cursors for big collections.'], ['cursor', 'Cursor + limit (max 100)', 0]]],
  errors: ['Error format', [['adhoc', 'Ad-hoc per endpoint', -10, 'Use one shape: RFC 9457 problem details (lesson: Error Responses).'], ['200err', '200 with {"error":…}', -18, 'Never signal errors with 200. Use proper 4xx/5xx codes.'], ['problem', 'Problem Details + correct codes', 0]]],
  caching: ['Caching', [['none', 'No cache headers', -6, 'Add Cache-Control/ETag to read-heavy GETs (lesson: HTTP Caching).'], ['public_all', 'public max-age on everything', -15, 'Personal responses in shared caches leak data. Use private/no-store per endpoint.'], ['per_endpoint', 'Per-endpoint Cache-Control + ETag', 0]]],
  idempotency: ['POST retries', [['none', 'No idempotency', -12, 'Retried POSTs create duplicates. Accept Idempotency-Key (lesson: Idempotency Keys).'], ['keys', 'Idempotency-Key on POST', 0]]],
  ratelimit: ['Rate limiting', [['none', 'None', -12, 'Add per-key limits with 429 + Retry-After (lesson: Rate-limiting Algorithms).'], ['fixed', 'Fixed window per server', -5, 'Per-server counters multiply limits; share state in Redis or the gateway.'], ['bucket', 'Token bucket at gateway', 0]]],
  concurrency: ['Concurrent edits', [['lww', 'Last write wins', -8, 'Use ETag + If-Match to prevent lost updates (lesson: Optimistic Locking).'], ['etag', 'ETag + If-Match (412)', 0]]],
  docs: ['Documentation', [['wiki', 'Hand-written wiki', -8, 'Describe the API in OpenAPI and generate docs, SDKs and mocks (lesson: OpenAPI).'], ['openapi', 'OpenAPI spec, linted in CI', 0]]],
};
const DEFAULT = { naming: 'verbs', versioning: 'none', auth: 'key_query', authz: 'no', pagination: 'none', errors: '200err', caching: 'public_all', idempotency: 'none', ratelimit: 'none', concurrency: 'lww', docs: 'wiki' };
const BEST = { naming: 'nouns', versioning: 'url', auth: 'oauth', authz: 'yes', pagination: 'cursor', errors: 'problem', caching: 'per_endpoint', idempotency: 'keys', ratelimit: 'bucket', concurrency: 'etag', docs: 'openapi' };

export function renderLab(view) {
  const cfg = { ...(JSON.parse(localStorage.getItem('endpoint:lab') || 'null') || DEFAULT) };
  view.innerHTML = `<div class="page"><h1 style="font-size:30px">API Design Lab</h1>
    <p class="note">Make design decisions for an Orders API and get an instant design review: a score, specific warnings with the lesson that fixes each, and the OpenAPI it implies.</p>
    <div class="ptabs"><button class="btn" data-p="bad">Start from a messy API</button><button class="btn" data-p="best">Show a strong design</button></div>
    <div class="tool"><div class="card ctl"><div class="blocks">${Object.entries(OPTS).map(([k, [label, opts]]) => `<div class="blk"><b>${label}</b><select data-k="${k}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></div>`).join('')}</div></div>
    <div class="card out"><div class="scores" id="sc"></div><div id="warn"></div><div class="codeview" style="display:block;position:static"><h4>GENERATED OPENAPI (EXCERPT)</h4><pre id="spec"></pre></div></div></div></div>`;
  const sels = view.querySelectorAll('select[data-k]');
  const sync = () => sels.forEach(s => s.value = cfg[s.dataset.k]);
  const draw = () => {
    localStorage.setItem('endpoint:lab', JSON.stringify(cfg));
    const picked = Object.entries(OPTS).map(([k, [label, opts]]) => [label, opts.find(o => o[0] === cfg[k])]);
    const score = Math.max(0, 100 + picked.reduce((a, [, o]) => a + o[2] || a, 0) + picked.reduce((a, [, o]) => a + (o[2] || 0), 0) * 0);
    const total = Math.max(0, 100 + picked.reduce((a, [, o]) => a + (o[2] || 0), 0));
    const sec = Math.max(0, 100 + ['auth', 'authz', 'caching', 'ratelimit'].reduce((a, k) => a + (OPTS[k][1].find(o => o[0] === cfg[k])[2] || 0) * 1.5, 0));
    const rel = Math.max(0, 100 + ['idempotency', 'concurrency', 'pagination', 'ratelimit'].reduce((a, k) => a + (OPTS[k][1].find(o => o[0] === cfg[k])[2] || 0) * 1.5, 0));
    const tone = v => v >= 85 ? 'good' : v >= 60 ? 'warn' : 'bad';
    view.querySelector('#sc').innerHTML = [['DESIGN SCORE', total], ['SECURITY', Math.round(sec)], ['RELIABILITY', Math.round(rel)], ['GRADE', total >= 90 ? 'A' : total >= 75 ? 'B' : total >= 55 ? 'C' : 'D']]
      .map(([k, v]) => `<div class="score"><small>${k}</small><b style="color:var(--${typeof v === 'number' ? tone(v) : tone(total)})">${v}</b></div>`).join('');
    const warns = picked.filter(([, o]) => o[3]).sort((a, b) => a[1][2] - b[1][2]);
    view.querySelector('#warn').innerHTML = warns.length ? `<p class="note"><b>Review findings (${warns.length}):</b></p><ul class="note">${warns.map(([l, o]) => `<li><b>${l}:</b> ${o[3]}</li>`).join('')}</ul>` : '<p class="note"><b>Review:</b> strong design. Next: write the spec, lint it in CI, and add contract tests.</p>';
    view.querySelector('#spec').textContent = spec(cfg);
  };
  sels.forEach(s => s.onchange = () => { cfg[s.dataset.k] = s.value; draw(); });
  view.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { Object.assign(cfg, b.dataset.p === 'best' ? BEST : DEFAULT); sync(); draw(); });
  sync(); draw();
}

function spec(c) {
  const base = c.versioning === 'url' ? '/v1' : '';
  const list = c.naming === 'verbs' ? `${base}/getOrders` : `${base}/orders`;
  const one = c.naming === 'verbs' ? `${base}/getOrderById` : `${base}/orders/{orderId}`;
  const err = c.errors === 'problem' ? `"404": {$ref: "#/components/responses/Problem"}` : c.errors === '200err' ? `# errors returned as 200 {"error": ...}  ✗` : `"404": {description: Not found}`;
  const sec = c.auth === 'oauth' ? `security: [{oauth2: [orders:read]}]` : c.auth === 'key_header' ? `security: [{apiKey: []}]   # header X-API-Key` : c.auth === 'key_query' ? `parameters: [{name: api_key, in: query}]   # ✗ leaks into logs` : `# no security  ✗`;
  const page = c.pagination === 'cursor' ? `- {name: cursor, in: query, schema: {type: string}}\n        - {name: limit, in: query, schema: {type: integer, maximum: 100, default: 20}}` : c.pagination === 'offset' ? `- {name: offset, in: query, schema: {type: integer}}\n        - {name: limit, in: query, schema: {type: integer, maximum: 100}}` : `# no pagination  ✗`;
  const cache = c.caching === 'per_endpoint' ? `headers: {ETag: {schema: {type: string}}, Cache-Control: {example: "private, max-age=0"}}` : c.caching === 'public_all' ? `headers: {Cache-Control: {example: "public, max-age=600"}}   # ✗ personal data in shared caches` : `# no cache headers`;
  const idem = c.idempotency === 'keys' ? `\n      parameters: [{name: Idempotency-Key, in: header, required: true, schema: {type: string}}]` : '';
  const ifm = c.concurrency === 'etag' ? `\n      parameters: [{name: If-Match, in: header, required: true}]\n      responses: {"200": {description: Updated}, "412": {description: Changed by someone else}, "428": {description: If-Match required}}` : `\n      responses: {"200": {description: Updated}}   # last write wins`;
  const rl = c.ratelimit === 'bucket' ? `"429": {description: Rate limited, headers: {Retry-After: {schema: {type: integer}}}}` : `# no 429 documented`;
  return `openapi: 3.1.0
info: {title: Orders API, version: 1.0.0}
paths:
  ${list}:
    get:
      ${sec}
      parameters:
        ${page}
      responses:
        "200": {description: Page of orders}
        ${rl}
    post:${idem}
      responses: {"201": {description: Created, headers: {Location: {schema: {type: string}}}}}
  ${one}:
    get:
      responses:
        "200": {description: The order, ${cache}}
        ${err}
    patch:${ifm}
# object-level authorization: ${c.authz === 'yes' ? 'enforced per order (404 for others’ orders)' : 'NOT enforced  ✗ BOLA risk'}
# docs: ${c.docs === 'openapi' ? 'this spec is the source of truth, linted in CI' : 'hand-written wiki (drifts from reality)'}`;
}
