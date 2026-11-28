// Module 08 · API Security (detailed)
export default {
'owasp-api': {
  min: 14,
  learn: ['Name the OWASP API Security Top 10 (2023) risks', 'Recognise BOLA, broken authentication and property-level authorization flaws', 'Spot unrestricted resource consumption and function-level authorization gaps', 'Understand business-flow abuse, SSRF and misconfiguration', 'Keep an inventory of APIs and versions', 'Treat third-party APIs you consume as untrusted'],
  met: ['Open findings', 'Critical', 'APIs inventoried', 'Coverage'],
  nodes: {
    att: { k: 'user', x: 90, y: 240, l: 'Attacker', n: 1 },
    gw: { x: 300, y: 240, l: 'Gateway', i: 'shield', w: 160 },
    api: { x: 540, y: 240, l: 'Orders API', i: 'server', w: 170 },
    adm: { x: 540, y: 90, l: 'Admin API', i: 'gear', w: 170 },
    old: { x: 540, y: 400, l: 'v0 (forgotten)', i: 'clock', w: 170 },
    db: { k: 'db', x: 800, y: 240, l: 'Data', i: 'db', w: 150, h: 70 },
    up: { x: 800, y: 90, l: 'Partner APIs', i: 'globe', w: 160 },
    list: { k: 'text', x: 800, y: 430, w: 330, l: 'FINDINGS', t: '' },
  },
  steps: [
    { tag: 'SETUP', n: 'The audit', h: 'A security audit of the food platform',
      p: ['Before a big partnership, the platform commissions a penetration test of its APIs. The testers don’t attack the encryption or the servers’ operating systems. They use the API exactly like an app does, just with different IDs, extra fields, odd values and a lot of patience.', 'Within a week they report 23 findings. Almost all fall into categories in the **OWASP API Security Top 10** (2023 edition), a list compiled from real-world API breaches.', 'This lesson walks through the ten risks using the auditors’ findings. The rest of this module goes deeper into the most technical ones.'],
      c: ['key', 'Most API breaches don’t break cryptography; they abuse **logic**: missing authorization checks, too much data, no limits.'],
      show: ['att', 'gw', 'api', 'db', 'list'], o: { list: { s: 'bad', t: '23 findings · 6 critical' } }, f: [['att', 'gw', 'acc2'], ['gw', 'api', 'acc2'], ['api', 'db', 'acc2']], m: ['!23', '!6', '?', 'low'] },
    { tag: 'CONCEPT', n: 'API1 BOLA', h: 'API1 · Broken Object Level Authorization',
      p: ['The top risk, covered in the authorization lesson: an endpoint accepts an object ID and doesn’t check the caller may access *that* object. The testers changed order IDs and downloaded other customers’ orders; changed payout IDs and saw other restaurants’ bank summaries.', 'Fix: load objects through the caller (scoped queries), central policy, negative tests for "other user of the same role".'],
      c: ['warn', 'BOLA is #1 because it’s everywhere: any endpoint with an ID in the path or body is a candidate.'],
      o: { api: { s: 'bad', badge: 'BOLA' }, list: { t: 'API1 BOLA: /orders/{id}, /payouts/{id}  (critical)' } }, f: [['att', 'api', 'bad', 'other IDs']], m: ['23', '6', '?', 'low'] },
    { tag: 'CONCEPT', n: 'API2 Auth', h: 'API2 · Broken Authentication',
      p: ['Flaws in how identity is established: the OTP login endpoint had no attempt limit, so a 6-digit code could be brute-forced; password-reset tokens didn’t expire; JWTs were accepted with `alg: none` on one legacy service; tokens were accepted after logout for 30 days.', 'Fix: rate-limit and lock out credential endpoints, short-lived single-use OTPs and reset tokens, strict JWT validation, short access tokens with revocable refresh tokens (lessons in module 7).'],
      c: ['tip', 'Treat login, OTP, password reset and token endpoints as the most attacked endpoints you have. Limit them hard.'],
      o: { api: { badge: 'AUTH' }, list: { t: 'API2 Broken auth: OTP brute force, alg none on legacy svc (critical)' } }, m: ['23', '6', '?', 'low'] },
    { tag: 'CONCEPT', n: 'API3 Properties', h: 'API3 · Broken Object Property Level Authorization',
      p: ['Authorization at the level of **fields**. Two forms. **Excessive data exposure**: `GET /v1/restaurants/42` returned `owner_phone`, `bank_account_last4` and `commission_rate` to every customer, relying on the app not to display them. **Mass assignment**: `PATCH /v1/me` accepted `"role":"admin"` and `"wallet_balance":"99999"` because the handler bound the whole JSON body to the user model.', 'Fix: explicit output models per audience (customer vs. owner view) and explicit input models listing writable fields only (module 3 and module 5).'],
      c: ['warn', 'Never rely on the client to hide fields. If it’s in the response, the attacker has it.'],
      o: { list: { t: 'API3 Property-level: owner_phone exposed; PATCH /me accepts role (critical)' } }, m: ['23', '6', '?', 'low'] },
    { tag: 'CONCEPT', n: 'API4 Resources', h: 'API4 · Unrestricted Resource Consumption',
      p: ['No limits on how much one caller can consume: `?limit=1000000` returned a 400 MB response; `?expand=` was unbounded; image upload accepted 2 GB files; the SMS-OTP endpoint could be called without limit, running up a large SMS bill (costs are resources too).', 'Fix: rate limits per client and per endpoint, maximum page sizes, payload size limits, timeouts, bounded expansion, and spending caps on paid third-party actions (SMS, email, maps).'],
      c: ['tip', 'Every input that controls work (page size, expansion, file size, number of SMS) needs an upper bound.'],
      o: { list: { t: 'API4 Resources: limit=1e6, 2 GB uploads, unlimited SMS OTP (high)' } }, m: ['23', '6', '?', 'low'] },
    { tag: 'CONCEPT', n: 'API5 Functions', h: 'API5 · Broken Function Level Authorization',
      p: ['Whole **operations** reachable by the wrong role. The admin endpoints lived at `/v1/admin/...` on the same API; the app simply didn’t show them to customers. The testers called `POST /v1/admin/refunds` with a customer token, and it worked.', 'Fix: deny-by-default route permissions, admin APIs on separate hosts or gateways with stronger auth (SSO + MFA, IP restrictions), and authorization matrix tests.'],
      c: ['warn', 'Hiding a button is not access control. Every route must enforce its required role server-side.'],
      add: ['adm'], o: { adm: { s: 'bad', badge: 'OPEN' }, list: { t: 'API5 Function-level: customer token can POST /admin/refunds (critical)' } }, f: [['att', 'adm', 'bad', 'customer token']], m: ['23', '6', '?', 'low'] },
    { tag: 'CONCEPT', n: 'API6 Flows', h: 'API6 · Unrestricted Access to Sensitive Business Flows',
      p: ['Each request is legitimate, but automating the **flow** harms the business. Bots created thousands of accounts to claim the "₹150 off first order" coupon; scalpers bought out limited festival-sale items within seconds; scripts mass-booked delivery slots to block competitors.', 'Fix: identify sensitive flows (sign-up bonuses, limited stock, referrals), add device and behaviour signals, per-account and per-device limits, step-up verification, and fraud monitoring. Pure rate limiting isn’t enough when attackers spread over many accounts and IPs.'],
      c: ['tip', 'Ask "what would hurt us if a bot did this 10,000 times?" Those flows need protection beyond authentication.'],
      o: { adm: { s: '', badge: null }, list: { t: 'API6 Business flows: coupon farming via bulk sign-ups (high)' } }, m: ['23', '6', '?', 'low'] },
    { tag: 'CONCEPT', n: 'API7 SSRF', h: 'API7 · Server-Side Request Forgery',
      p: ['A feature let restaurants import their menu image from a URL: `POST /v1/menu-images {"url":"…"}`. The server fetched whatever URL it was given. The testers passed `http://169.254.169.254/latest/meta-data/` (a cloud metadata endpoint) and `http://internal-admin:8080/`, making the server request internal resources on their behalf.', 'Fix (covered in the injection lesson): allowlist schemes and hosts, resolve and block private/link-local IP ranges, disable redirects or re-check them, use a dedicated egress proxy, and enable metadata service protections (e.g. IMDSv2 on AWS).'],
      c: ['warn', 'Any feature where the server fetches a user-supplied URL is an SSRF candidate: imports, webhooks, link previews, PDF renderers.'],
      o: { api: { badge: 'SSRF' }, list: { t: 'API7 SSRF: menu image import fetches 169.254.169.254 (critical)' } }, f: [['att', 'api', 'bad', 'url=169.254…'], ['api', 'db', 'bad', 'internal fetch']], m: ['23', '6', '?', 'low'] },
    { tag: 'CONCEPT', n: 'API8 + API9', h: 'API8 Misconfiguration · API9 Inventory',
      p: ['**Security misconfiguration**: verbose stack traces in errors, `Access-Control-Allow-Origin: *` with credentials on an internal API, missing HSTS, debug endpoints enabled, default credentials on the gateway dashboard, outdated TLS settings.', '**Improper inventory management**: the testers found `api-v0.foodapp.example`, an old version nobody remembered, still connected to production data, without the fixes applied to v1 and v2. Also undocumented internal endpoints exposed through the public gateway.', 'Fix: hardened configuration as code, automated scans, and an **API inventory**: every host, version and endpoint, with an owner, data sensitivity and retirement plan.'],
      c: ['key', 'You can’t protect APIs you don’t know exist. Inventory every host, version and endpoint, with an owner.'],
      add: ['old'], o: { old: { s: 'bad', badge: 'UNPATCHED' }, api: { badge: null }, list: { t: 'API8 Misconfig: stack traces, CORS *, debug routes\nAPI9 Inventory: forgotten v0 on prod data (critical)' } }, f: [['att', 'old', 'bad', 'old version'], ['old', 'db', 'bad']], m: ['23', '6', '+inventoried', 'low'] },
    { tag: 'CONCEPT', n: 'API10 Upstreams', h: 'API10 · Unsafe Consumption of APIs',
      p: ['Your API also consumes other APIs: payments, maps, partner POS systems. The platform trusted a partner’s webhook payloads without verifying signatures, and rendered restaurant names from a third-party listing API without sanitising them, leading to stored XSS in the admin dashboard.', 'Treat data from third-party APIs as untrusted input: validate and sanitise it, verify webhook signatures, use timeouts and circuit breakers, follow redirects cautiously, and pin TLS verification on.'],
      c: ['warn', 'Data from partners and providers is still external input. Validate it like user input.'],
      add: ['up'], o: { up: { s: 'bad', badge: 'TRUSTED BLINDLY' }, old: { s: 'dim', badge: 'RETIRED' }, list: { t: 'API10 Unsafe consumption: unsigned webhooks, unsanitised partner data (high)' } }, f: [['up', 'api', 'bad', 'unverified data']], m: ['23', '6', 'inventoried', 'low'] },
    { tag: 'CASE', n: 'Remediation', h: 'Case: closing 23 findings in six weeks',
      p: ['The team triages by risk: the six critical findings (BOLA, admin function access, mass assignment, SSRF, legacy alg-none, forgotten v0) are fixed within a week, with regression tests for each.', 'Then systemic fixes so the classes of bugs can’t return: a central policy layer with deny-by-default routes, explicit input/output models enforced by linting, global rate limits and size limits at the gateway, an egress proxy for outbound fetches, an API inventory linked to the gateway configuration, and security tests (authorization matrix, fuzzing with Schemathesis) in CI.', 'The retest finds two low-severity issues. More importantly, new endpoints inherit the protections by default.'],
      c: ['tip', 'Fix the instance quickly, then fix the **class**: make the secure path the default so the same bug can’t be reintroduced.'],
      o: { api: { s: 'good' }, gw: { s: 'good', badge: 'LIMITS' }, up: { s: 'good', badge: 'VERIFIED' }, list: { s: 'good', t: 'retest: 2 low · policy layer · I/O models · limits · egress proxy · inventory' } }, f: [['att', 'gw', 'acc2'], ['gw', 'api', 'good'], ['api', 'db', 'good'], ['up', 'api', 'good']], m: ['+2', '+0', 'inventoried', '+high'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: OWASP API Security Top 10 (2023)',
      table: [['#', 'Risk', 'Core defence'], ['API1', 'Broken Object Level Authorization', 'Ownership checks, scoped queries'], ['API2', 'Broken Authentication', 'Limits on credential endpoints, strict tokens'], ['API3', 'Broken Object Property Level Auth', 'Explicit input/output models'], ['API4', 'Unrestricted Resource Consumption', 'Rate, size, page and cost limits'], ['API5', 'Broken Function Level Authorization', 'Deny-by-default route permissions'], ['API6', 'Sensitive Business Flows', 'Abuse detection, per-account limits'], ['API7', 'SSRF', 'URL allowlists, egress controls'], ['API8', 'Security Misconfiguration', 'Hardened config as code, scans'], ['API9', 'Improper Inventory', 'Inventory, owners, retire old versions'], ['API10', 'Unsafe Consumption of APIs', 'Validate upstream data, verify webhooks']],
      c: ['key', 'Most of the list is about authorization and limits. Get those systematic and you’ve covered the majority of real breaches.'],
      m: ['+2', '+0', '+inventoried', '+high'] },
  ],
  quiz: [
    ['Which OWASP API risk is ranked #1?', ['Injection', 'Broken Object Level Authorization', 'Misconfiguration'], 1, 'BOLA tops the 2023 list.'],
    ['PATCH /me accepts "role":"admin". Which category?', ['API3: Broken Object Property Level Authorization (mass assignment)', 'API7: SSRF', 'API9: Inventory'], 0, 'Field-level authorization on input.'],
    ['A forgotten old API version still serving production data is…', ['API9: Improper Inventory Management', 'API4: Resource Consumption', 'API6: Business flows'], 0, 'Know and retire every version.'],
  ],
},

'injection': {
  min: 13,
  learn: ['Explain SQL injection and prevent it with parameterised queries', 'Handle dynamic columns (sort, filter) safely with allowlists', 'Recognise NoSQL, command and template injection', 'Prevent mass assignment with explicit input models', 'Defend against SSRF in URL-fetching features', 'Apply defence in depth: least-privilege DB users, WAF, monitoring'],
  met: ['Attack', 'Technique', 'Defence', 'Blocked'],
  nodes: {
    att: { k: 'user', x: 90, y: 240, l: 'Attacker', n: 1 },
    code: { k: 'text', x: 360, y: 330, w: 480, l: 'HANDLER', t: 'sql = "SELECT * FROM orders WHERE status=\'" + status + "\'"' },
    api: { x: 360, y: 140, l: 'Orders API', i: 'server', w: 170 },
    db: { k: 'db', x: 700, y: 240, l: 'Database', i: 'db', w: 160, h: 70 },
    meta: { x: 880, y: 100, l: 'Cloud metadata', i: 'key', w: 170, sub: '169.254.169.254' },
    int: { x: 880, y: 400, l: 'Internal admin', i: 'gear', w: 160, sub: 'private network' },
  },
  steps: [
    { tag: 'SETUP', n: 'Data as code', h: 'When data is mistaken for code',
      p: ['**Injection** happens when untrusted input is combined with code or a command, and the interpreter can’t tell which part is data and which part is instructions. The interpreter might be a SQL database, a shell, a NoSQL query engine, a template engine or an HTTP client.', 'APIs are particularly exposed because every field of every request is attacker-controlled: path segments, query parameters, headers, JSON bodies, even file names in uploads.', 'This lesson covers SQL injection, its cousins, mass assignment and SSRF, with the one principle that ties them together: **keep data and code separate**.'],
      c: ['key', 'Injection = untrusted data interpreted as code. The cure is always structural: keep data in data channels.'],
      show: ['att', 'api', 'db', 'code'], f: [['att', 'api', 'acc2'], ['api', 'db', 'acc2']], m: ['—', '—', '—', '—'] },
    { tag: 'PROBLEM', n: 'SQL injection', h: 'Problem: string-built SQL',
      p: ['The order-filter handler builds SQL by concatenation: `"SELECT * FROM orders WHERE status=\'" + status + "\'"`. A request with `?status=x\' OR \'1\'=\'1` produces `WHERE status=\'x\' OR \'1\'=\'1\'`, which is always true: every order in the table is returned.', 'Worse payloads read other tables (`UNION SELECT …`), modify data, or extract information one bit at a time from timing (blind injection). Automated tools find and exploit these in minutes.', 'SQL injection has been well understood for over two decades and still appears in breach reports every year.'],
      c: ['warn', 'Never build SQL by concatenating or formatting request values into the query string.'],
      o: { code: { s: 'bad' } }, f: [['att', 'api', 'bad', 'status=x\' OR \'1\'=\'1'], ['api', 'db', 'bad', 'all rows']], m: ['SQLi', 'concat', '—', '!no'] },
    { tag: 'SOLUTION', n: 'Parameters', h: 'Solution: parameterised queries',
      p: ['Send the query and the values **separately**: `db.execute("SELECT * FROM orders WHERE status = $1", [status])`. The database parses the SQL first, then binds `status` purely as a value. Whatever the attacker sends, it’s compared as a string; it can never become SQL.', 'ORMs and query builders do this automatically when used normally (`Order.objects.filter(status=status)`). The danger returns when developers drop to raw SQL with string formatting "just for this one query".', 'Validation (module 5) helps too: `status` must be one of a known enum, so odd input is rejected before any query runs.'],
      c: ['key', 'Parameterised queries make SQL injection structurally impossible for values. Combine with enum validation.'],
      o: { code: { s: 'good', t: 'db.execute("SELECT * FROM orders WHERE status = $1 AND customer_id = $2",\n           [status, user.id])' } }, f: [['att', 'api', 'acc2'], ['api', 'db', 'good', 'data only']], d: ['- String concatenation', '+ Bound parameters', '+ Enum validation'], m: ['SQLi', 'params', '+parameterised', '+yes'] },
    { tag: 'PROBLEM', n: 'Dynamic columns', h: 'Problem: you can’t parameterise a column name',
      p: ['Sorting is `?sort=-rating`. Placeholders only work for **values**, not identifiers, so developers are tempted to write `f"ORDER BY {sort}"`. That reopens injection: `?sort=rating;DROP TABLE orders--` or a subquery in the ORDER BY clause.', 'The same applies to table names, column lists in `?fields=`, and operators in filter syntax.'],
      c: ['warn', 'Identifiers (columns, tables, sort directions) can’t be bound as parameters. They must come from an allowlist.'],
      o: { code: { s: 'bad', t: 'sql += f" ORDER BY {request.sort}"   ← ?sort=(SELECT … ) ✗' } }, f: [['att', 'api', 'bad', '?sort=…'], ['api', 'db', 'bad']], m: ['SQLi', 'identifier', '—', '!no'] },
    { tag: 'SOLUTION', n: 'Allowlist', h: 'Solution: map inputs to known identifiers',
      p: ['Map each allowed input to a hard-coded identifier: `SORTABLE = {"rating": "rating", "distance": "distance_m"}`. Look the input up; if it isn’t there, return `400`. The SQL only ever contains strings from your code, never from the request.', 'Directions are a fixed choice (`ASC`/`DESC`) derived from the `-` prefix, not copied from input. The filter-sort-search lesson’s code example (module 4) shows the full pattern.'],
      c: ['tip', 'For anything that becomes part of the query structure, translate input through a dictionary of safe values.'],
      o: { code: { s: 'good', t: 'col = SORTABLE.get(field) or raise 400\nsql += f" ORDER BY {col} {\'DESC\' if desc else \'ASC\'}, id"' } }, f: [['att', 'api', 'acc2'], ['api', 'db', 'good']], d: ['+ Identifier allowlist'], m: ['SQLi', 'allowlist', '+mapped', '+yes'] },
    { tag: 'CONCEPT', n: 'Other injections', h: 'NoSQL, command and template injection',
      p: ['**NoSQL injection**: a MongoDB login query built from the JSON body, `{"phone": body.phone, "otp": body.otp}`, is bypassed by sending `{"otp": {"$ne": null}}`, an operator instead of a value. Fix: validate types strictly (otp must be a 6-digit string) and use query builders that don’t interpret operators from user data.', '**Command injection**: generating invoices with `os.system(f"wkhtmltopdf {url} out.pdf")` lets `; rm -rf /` ride along. Fix: avoid shells, pass argument arrays (`subprocess.run([...])`), or use libraries. **Template injection**: rendering user text as a template (`Template(user_note).render()`) can execute code. Fix: pass user text as data into fixed templates.', 'Same principle every time: data travels in a data channel, never spliced into code.'],
      c: ['key', 'Strict type validation + APIs that separate code from data (bind params, argument arrays, template variables).'],
      table: [['Injection', 'Vulnerable', 'Safe'], ['SQL', 'f"…WHERE id={id}"', 'execute("…WHERE id=$1", [id])'], ['NoSQL', 'find({"otp": body.otp})', 'validate otp is str, then query'], ['Shell', 'os.system(f"convert {f}")', 'subprocess.run(["convert", f])'], ['Template', 'Template(user_text)', 'render("t.html", note=user_text)']],
      o: { code: { s: '', t: '{"phone":"+91…","otp":{"$ne":null}}  → operator, not a value' } }, m: ['NoSQL/cmd', 'type confusion', 'strict types', 'yes'] },
    { tag: 'CONCEPT', n: 'Mass assignment', h: 'Mass assignment: injection into your model',
      p: ['`user.update(**request.json)` binds every field the client sends to the model: `{"name":"Priya","role":"admin","wallet_balance":"99999","email_verified":true}`. No query syntax is involved, but the effect is the same: client data controls things it shouldn’t.', 'Fix: explicit input schemas listing exactly which fields each endpoint accepts (`ProfileUpdate` has `name`, `language`, nothing else), with unknown fields rejected. Server-owned fields (`id`, `role`, `balance`, `status`, `owner_id`, `created_at`) never come from the request.', 'This is OWASP API3 on the write side.'],
      c: ['warn', 'Never bind request bodies directly to database or ORM models. Use per-endpoint input models.'],
      o: { code: { s: 'bad', t: 'PATCH /v1/me {"name":"Priya","role":"admin","wallet_balance":"99999"}\nuser.update(**body)   ✗' } }, f: [['att', 'api', 'bad', 'extra fields'], ['api', 'db', 'bad', 'role=admin']], m: ['mass assign', 'extra fields', '—', '!no'] },
    { tag: 'SOLUTION', n: 'SSRF', h: 'SSRF: when your server fetches a URL',
      p: ['The menu-image import (`{"url":"…"}`) fetched any URL. Pointed at `http://169.254.169.254/…` it returned cloud credentials; at `http://internal-admin:8080` it reached services never meant to be public.', 'Defences, in layers: allow only `https`; resolve the host and reject private, loopback and link-local ranges (and re-check after every redirect, or disable redirects); allowlist domains where possible; route fetches through an **egress proxy** that enforces these rules; set short timeouts and size limits; and enable cloud metadata protections (such as IMDSv2 tokens on AWS) so a simple GET can’t read credentials.', 'Beware DNS rebinding: validate the IP you actually connect to, not just the one you looked up first.'],
      c: ['key', 'User-supplied URLs: https only, block internal IP ranges at connect time, no blind redirects, egress proxy, timeouts.'],
      add: ['meta', 'int'], o: { code: { s: 'good', t: 'fetch(url): https only · resolve → reject 10/8, 172.16/12, 192.168/16, 127/8, 169.254/16\nno redirects · 5 s timeout · 5 MB max · via egress proxy' }, meta: { s: 'good', badge: 'BLOCKED' }, int: { s: 'good', badge: 'BLOCKED' } }, f: [['att', 'api', 'acc2', 'url=169.254…'], ['api', 'meta', 'bad', '✗ blocked'], ['api', 'int', 'bad', '✗ blocked']], d: ['+ URL validation at connect time', '+ Egress proxy', '+ IMDSv2'], m: ['SSRF', 'internal URL', '+egress rules', '+yes'] },
    { tag: 'TRADE-OFF', n: 'Defence in depth', h: 'Defence in depth',
      p: ['Correct code is the primary defence; other layers limit damage when code is wrong. The API’s database user has only the permissions it needs (no `DROP`, no access to other schemas). Secrets aren’t readable from the application’s network position. A WAF at the gateway blocks well-known payloads and gives you time to patch.', 'Monitoring catches what slips through: spikes in 400/500 errors from one client, SQL errors in logs, unusual outbound connections from servers.', 'And tests: fuzzers like Schemathesis generate odd and malicious inputs from your OpenAPI spec and find crashes and injection points automatically.'],
      c: ['tip', 'A WAF is a seatbelt, not a substitute for parameterised queries. Use both.'],
      table: [['Layer', 'Example'], ['Code', 'Parameterised queries, allowlists, input models'], ['Validation', 'Strict types and enums at the boundary'], ['Privileges', 'Least-privilege DB user, no shell access'], ['Network', 'Egress proxy, metadata protection'], ['Gateway', 'WAF rules, size limits'], ['Detection', 'Error-rate alerts, fuzzing in CI']],
      o: { meta: { badge: null }, int: { badge: null } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: injection & input attacks',
      table: [['Attack', 'Defence'], ['SQL injection (values)', 'Parameterised queries'], ['SQL injection (identifiers)', 'Allowlist mapping'], ['NoSQL operator injection', 'Strict type validation'], ['Command / template injection', 'Argument arrays; data into fixed templates'], ['Mass assignment', 'Per-endpoint input models; reject unknown fields'], ['SSRF', 'https-only, block private IPs at connect, egress proxy']],
      c: ['key', 'Keep data out of code channels, and never let the client choose fields the server owns.'],
      o: { code: { s: 'good', t: 'params · allowlists · strict types · input models · egress controls' } }, f: [['att', 'api', 'acc2'], ['api', 'db', 'good']], m: ['all', 'separated', '+layered', '+yes'] },
  ],
  code: { title: 'PYTHON', src: `import ipaddress, socket
from urllib.parse import urlsplit

# SQL: values bound, identifiers allowlisted
SORT = {"placed_at": "placed_at", "total": "total_amount"}
def list_orders(user, status: str, sort: str = "placed_at"):
    col = SORT.get(sort) or bad_request("unsupported_sort")
    return db.fetch(f"SELECT id, status, total_amount FROM orders "
                    f"WHERE customer_id = %s AND status = %s ORDER BY {col} DESC, id DESC LIMIT 20",
                    [user.id, status])

# SSRF: validate the address you will actually connect to
def safe_fetch(url: str) -> bytes:
    u = urlsplit(url)
    if u.scheme != "https" or not u.hostname: bad_request("https_only")
    ip = ipaddress.ip_address(socket.getaddrinfo(u.hostname, 443)[0][4][0])
    if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
        bad_request("blocked_destination")
    return egress_client.get(url, follow_redirects=False, timeout=5, max_bytes=5_000_000)  # pinned to ip` },
  quiz: [
    ['What prevents SQL injection for user-supplied values?', ['Escaping quotes by hand', 'Parameterised queries', 'Longer passwords'], 1, 'Values are bound, never parsed as SQL.'],
    ['How do you safely support ?sort=<column>?', ['Insert it into ORDER BY', 'Map it through an allowlist of known columns', 'Parameterise it'], 1, 'Identifiers can’t be bound as parameters.'],
    ['Which is the main SSRF defence?', ['Blocking private and link-local IPs at connect time, plus https-only and an egress proxy', 'Using POST instead of GET', 'Rate limiting'], 0, 'Stop the server reaching internal targets.'],
  ],
},

'cors': {
  min: 12,
  learn: ['Explain the same-origin policy and what an origin is', 'Understand that CORS relaxes browser restrictions, not server security', 'Handle simple and preflighted requests', 'Configure Access-Control-* headers correctly', 'Avoid dangerous configurations (reflecting any origin with credentials)', 'Know when you don’t need CORS at all'],
  met: ['Browser errors', 'Origins allowed', 'Credentialed wildcard', 'Preflights / s'],
  nodes: {
    web: { x: 130, y: 240, l: 'foodapp.example', i: 'globe', w: 190, sub: 'web app (browser)' },
    br: { x: 400, y: 240, l: 'Browser', i: 'eye', w: 150, sub: 'enforces SOP' },
    api: { x: 700, y: 240, l: 'api.foodapp.example', i: 'server', w: 210 },
    evil: { x: 130, y: 420, l: 'evil.example', i: 'bug', w: 170 },
    curl: { x: 700, y: 420, l: 'curl / server', i: 'code', w: 160, sub: 'no CORS' },
    h: { k: 'text', x: 560, y: 80, w: 760, l: 'HEADERS', t: 'Access to fetch at \'https://api.foodapp.example/v1/me\' from origin \'https://foodapp.example\' has been blocked by CORS policy' },
  },
  steps: [
    { tag: 'SETUP', n: 'Blocked', h: '"Blocked by CORS policy"',
      p: ['The new web app at `https://foodapp.example` calls `https://api.foodapp.example/v1/me` with `fetch`. The request reaches the server and the server responds `200`, but the browser refuses to give the response to the JavaScript and logs a CORS error.', 'The same request with curl or Postman works perfectly. That’s the first clue: **CORS is a browser rule**, not a server one.', 'To configure it correctly (and safely), you need to understand what the browser is protecting.'],
      c: ['key', 'CORS (Cross-Origin Resource Sharing) is how a server tells **browsers** which other origins may read its responses.'],
      show: ['web', 'br', 'api', 'h'], o: { br: { s: 'bad', badge: 'BLOCKED' }, h: { s: 'bad' } }, f: [['web', 'br', 'acc2', 'fetch'], ['br', 'api', 'acc2', 'GET /v1/me'], ['api', 'br', 'good', '200'], ['br', 'web', 'bad', 'withheld']], m: ['!yes', '0', 'no', '0'] },
    { tag: 'CONCEPT', n: 'Same-origin policy', h: 'The same-origin policy',
      p: ['An **origin** is scheme + host + port: `https://foodapp.example` and `https://api.foodapp.example` are different origins (different hosts). By default, the **same-origin policy** lets a page *send* many kinds of requests to other origins, but not *read* their responses.', 'Why? Your browser holds your cookies and network access (including your company intranet). Without the policy, any web page you visit could read your email, your bank balance or internal dashboards by fetching them with your credentials.', 'CORS is the controlled exception: the server opts in, saying "pages from origin X may read my responses".'],
      c: ['tip', 'Same-origin policy protects **users** from malicious pages. CORS lets servers selectively relax it.'],
      add: ['evil'], o: { br: { badge: 'SOP' }, h: { s: '', t: 'origin = scheme + host + port\nhttps://foodapp.example ≠ https://api.foodapp.example' } }, f: [['evil', 'br', 'bad', 'read your data?'], ['web', 'br', 'acc2']], m: ['yes', '0', 'no', '0'] },
    { tag: 'SOLUTION', n: 'Allow origin', h: 'Access-Control-Allow-Origin',
      p: ['For a simple GET, the browser sends `Origin: https://foodapp.example`. If the response includes `Access-Control-Allow-Origin: https://foodapp.example`, the browser lets the page read it. If the header is missing or names another origin, the response is withheld.', 'For a public, unauthenticated API (a public menu feed), `Access-Control-Allow-Origin: *` is fine: anyone may read it.', 'When the allowed value depends on the request’s Origin (choosing from an allowlist), add `Vary: Origin` so caches don’t serve one origin’s header to another.'],
      c: ['key', 'The server checks the `Origin` against an **allowlist** and echoes the matching origin, plus `Vary: Origin`.'],
      o: { br: { s: 'good', badge: null }, h: { s: 'good', t: 'Request:  Origin: https://foodapp.example\nResponse: Access-Control-Allow-Origin: https://foodapp.example\n          Vary: Origin' } }, f: [['web', 'br', 'good'], ['br', 'api', 'acc2', 'Origin'], ['api', 'br', 'good', 'ACAO'], ['br', 'web', 'good', 'readable']], d: ['+ Allowlisted Access-Control-Allow-Origin', '+ Vary: Origin'], m: ['+no', '1', 'no', '0'] },
    { tag: 'CONCEPT', n: 'Preflight', h: 'Preflight requests',
      p: ['Some requests could have side effects that old servers never expected from cross-origin pages: `PUT`, `PATCH`, `DELETE`, JSON bodies (`Content-Type: application/json`) or custom headers like `Authorization`. For these, the browser first sends a **preflight**: `OPTIONS /v1/me` with `Access-Control-Request-Method: PATCH` and `Access-Control-Request-Headers: authorization, content-type`.', 'The server answers with what it permits: `Access-Control-Allow-Methods: GET, POST, PATCH, DELETE`, `Access-Control-Allow-Headers: authorization, content-type`, and `Access-Control-Max-Age: 600` so the browser caches the answer for 10 minutes. Only then is the real request sent.', 'Preflights are a frequent source of CORS bugs: auth middleware rejecting the OPTIONS request (which carries no token) with 401 is the classic one.'],
      c: ['warn', 'Let `OPTIONS` preflights through **before** authentication. They never carry credentials.'],
      o: { h: { s: 'acc', t: 'OPTIONS /v1/me\n  Access-Control-Request-Method: PATCH\n  Access-Control-Request-Headers: authorization, content-type\n← 204  Allow-Methods: GET, PATCH · Allow-Headers: authorization, content-type · Max-Age: 600' } }, f: [['br', 'api', 'acc2', 'OPTIONS (preflight)'], ['api', 'br', 'good', '204 allowed'], ['br', 'web', 'good']], d: ['+ Preflight handled before auth', '+ Max-Age caching'], m: ['no', '1', 'no', '+cached'] },
    { tag: 'CONCEPT', n: 'Credentials', h: 'Cookies and credentials',
      p: ['By default, cross-origin `fetch` doesn’t send cookies. If the web app uses cookie sessions on the API domain, it must use `credentials: "include"`, and the server must respond with `Access-Control-Allow-Credentials: true` **and a specific origin** (the browser refuses `*` with credentials).', 'Bearer tokens in the `Authorization` header don’t need `Allow-Credentials`; they just need `authorization` in `Allow-Headers`.', 'Allowing credentials is the point where CORS mistakes become security holes, because now another origin can read **authenticated** responses.'],
      c: ['key', 'Credentialed CORS = exact origin + `Allow-Credentials: true`. Never with `*`, never with a reflected arbitrary origin.'],
      o: { h: { t: 'fetch(url, {credentials:"include"})\n← Access-Control-Allow-Origin: https://foodapp.example\n  Access-Control-Allow-Credentials: true' } }, m: ['no', '1', 'no', 'cached'] },
    { tag: 'PROBLEM', n: 'Reflect any', h: 'Problem: reflecting any Origin with credentials',
      p: ['To make errors go away during development, someone configured the API to copy whatever `Origin` arrives into `Access-Control-Allow-Origin`, with `Allow-Credentials: true`. It shipped to production.', 'Now `https://evil.example` can run `fetch("https://api.foodapp.example/v1/me", {credentials:"include"})` in a visitor’s browser. The browser sends the victim’s session cookie, the API echoes `evil.example` as allowed, and the attacker’s page reads the victim’s profile, addresses and order history.', 'Variants: allowing `null` origin (sandboxed iframes can send it), or matching with a sloppy regex so `foodapp.example.evil.com` passes.'],
      c: ['warn', 'Reflecting arbitrary origins with credentials gives every website on the internet read access to your logged-in users’ data.'],
      o: { evil: { s: 'bad', badge: 'READS DATA' }, h: { s: 'bad', t: 'Origin: https://evil.example\n← Access-Control-Allow-Origin: https://evil.example   ✗\n  Access-Control-Allow-Credentials: true' } }, f: [['evil', 'br', 'bad', 'fetch + cookies'], ['br', 'api', 'bad'], ['api', 'br', 'bad', 'ACAO: evil'], ['br', 'evil', 'bad', 'victim data']], m: ['no', '!any', '!yes', 'cached'] },
    { tag: 'SOLUTION', n: 'Strict config', h: 'Solution: an exact allowlist',
      p: ['Keep an explicit list of origins: `https://foodapp.example`, `https://partners.foodapp.example`, and `http://localhost:5173` only in the development configuration. Compare the incoming Origin **exactly** (scheme, host and port), never with substring or loose regex matching. Reject `null`.', 'Allow only the methods and headers you actually use. Use `Max-Age` to reduce preflight traffic. Configure CORS in one place (gateway or a single middleware), not per endpoint.', 'And remember CORS doesn’t replace authorization or CSRF defences: it only controls what browsers let pages read.'],
      c: ['tip', 'Exact-match allowlist, per environment, in one place. Test it with an unlisted Origin as part of CI.'],
      o: { evil: { s: 'dim', badge: 'NO ACAO' }, h: { s: 'good', t: 'allow: https://foodapp.example, https://partners.foodapp.example\nexact match · no null · credentials only for allowlisted · Vary: Origin' } }, f: [['web', 'br', 'good'], ['br', 'api', 'acc2'], ['api', 'br', 'good'], ['evil', 'br', 'bad', 'not readable']], d: ['- Reflect-any-origin', '+ Exact allowlist per environment'], m: ['no', '+2', '+no', 'cached'] },
    { tag: 'CASE', n: 'Not needed', h: 'Case: when you don’t need CORS at all',
      p: ['CORS only matters for **browser JavaScript** reading responses from **another origin**. Mobile apps, servers, CLIs and curl ignore it entirely. Adding CORS headers doesn’t make an API more or less accessible to them.', 'You can avoid cross-origin calls altogether by serving the API under the same origin as the web app (`https://foodapp.example/api/…`) via the CDN or a reverse proxy, or through a backend-for-frontend. Then there’s nothing to configure and no preflight latency.', 'Conversely, CORS is **not** an access-control mechanism for your API: anyone can call it from a server. Protect data with authentication and authorization.'],
      c: ['key', 'CORS protects browser users; it does not protect your API from non-browser clients.'],
      add: ['curl'], o: { curl: { s: 'acc' }, h: { t: 'same-origin option: https://foodapp.example/api/* → proxied to API (no CORS needed)' } }, f: [['curl', 'api', 'acc2', 'CORS irrelevant']], m: ['no', '2', 'no', '+0'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: CORS',
      table: [['Header', 'Purpose'], ['Origin (request)', 'Which page origin is calling'], ['Access-Control-Allow-Origin', 'Origin allowed to read (exact, or * if public & no credentials)'], ['Access-Control-Allow-Credentials', 'Allow cookies; requires exact origin'], ['Access-Control-Allow-Methods / -Headers', 'Answer to preflight'], ['Access-Control-Max-Age', 'Cache the preflight'], ['Vary: Origin', 'Keep caches correct']],
      c: ['key', 'Exact allowlist, preflights before auth, never reflect arbitrary origins with credentials, and remember CORS is about browsers only.'],
      o: { curl: { s: '' }, h: { s: 'good', t: 'exact allowlist · preflight before auth · Vary: Origin · no credentialed wildcard' } }, f: [['web', 'br', 'good'], ['br', 'api', 'acc2'], ['api', 'br', 'good']], m: ['+no', '+2', '+no', '+cached'] },
  ],
  code: { title: 'EXPRESS', src: `const ALLOWED = new Set(process.env.NODE_ENV === 'production'
  ? ['https://foodapp.example', 'https://partners.foodapp.example']
  : ['http://localhost:5173']);

app.use((req, res, next) => {
  const origin = req.get('Origin');
  if (origin && ALLOWED.has(origin)) {                 // exact match only
    res.set({ 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Credentials': 'true' });
  }
  res.append('Vary', 'Origin');
  if (req.method === 'OPTIONS') {                       // preflight: before auth middleware
    res.set({ 'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE',
              'Access-Control-Allow-Headers': 'authorization, content-type, idempotency-key',
              'Access-Control-Max-Age': '600' });
    return res.sendStatus(204);
  }
  next();
});
app.use(authenticate);                                  // runs after CORS/preflight` },
  quiz: [
    ['Why does curl succeed where the browser shows a CORS error?', ['curl uses HTTP/2', 'CORS is enforced by browsers, not servers', 'curl sends cookies'], 1, 'Non-browser clients ignore CORS.'],
    ['Which configuration is dangerous?', ['Allow-Origin: * on a public, unauthenticated feed', 'Reflecting any Origin with Allow-Credentials: true', 'An exact allowlist with Vary: Origin'], 1, 'Any site could read logged-in users’ data.'],
    ['Why do preflights often fail with 401?', ['Wrong certificate', 'Auth middleware rejects OPTIONS, which carries no credentials', 'Max-Age too low'], 1, 'Handle preflight before authentication.'],
  ],
},

'rate-limit-abuse': {
  min: 13,
  learn: ['Identify abuse patterns: brute force, scraping, credential stuffing, runaway clients', 'Choose rate-limit keys: API key, user, IP, device, endpoint', 'Implement token-bucket limits with shared state', 'Return 429 with Retry-After and rate-limit headers', 'Apply stricter limits to sensitive endpoints', 'Combine limits with detection for distributed abuse'],
  met: ['Abusive req / s', 'Legit users blocked', 'OTP brute force', 'Scraped restaurants'],
  nodes: {
    bot: { k: 'user', x: 90, y: 110, l: 'Scraper bots', n: 3, sub: '400 IPs' },
    bf: { k: 'user', x: 90, y: 260, l: 'OTP brute-forcer', n: 1 },
    run: { x: 100, y: 400, l: 'Buggy partner loop', i: 'bug', w: 180 },
    gw: { x: 430, y: 250, l: 'Gateway limiter', i: 'shield', w: 190, sub: 'token buckets' },
    rd: { k: 'db', x: 430, y: 430, l: 'Redis', i: 'db', w: 140, h: 62, sub: 'counters' },
    api: { x: 740, y: 250, l: 'API', i: 'server', w: 150 },
    h: { k: 'text', x: 740, y: 430, w: 380, l: 'RESPONSE', t: '' },
  },
  steps: [
    { tag: 'SETUP', n: 'Three abusers', h: 'Three kinds of trouble on one Tuesday',
      p: ['At 2 pm, a competitor’s scraper starts downloading every restaurant’s menu and prices, from 400 rotating IP addresses. At 2:10, someone starts trying all one million 6-digit OTPs against a single phone number’s login. At 2:30, a partner deploys a bug that polls `GET /v1/orders` in a tight loop: 3,000 requests per second from one API key.', 'None of these involve breaking authentication or exploiting a code bug. Each just uses the API more, or differently, than intended. Together they push latency up for everyone and put real accounts at risk.', 'The defence is **limits**: on how much each identity can do, how fast, with stricter rules where the stakes are higher.'],
      c: ['key', 'Rate limiting protects availability (everyone gets service), security (brute force becomes impractical) and cost.'],
      show: ['bot', 'bf', 'run', 'api'], o: { api: { s: 'bad', badge: 'OVERLOADED' } }, f: [['bot', 'api', 'bad', 'scrape'], ['bf', 'api', 'bad', 'OTP guesses'], ['run', 'api', 'bad', '3,000 req/s']], m: ['!4,100', 'many (slow)', '!open', '!12k'] },
    { tag: 'CONCEPT', n: 'Algorithms', h: 'How limits are counted',
      p: ['**Fixed window**: count requests per calendar minute; simple, but allows bursts at window edges (100 at 12:00:59 and 100 at 12:01:00). **Sliding window**: weight the previous window to smooth the edge. **Token bucket**: a bucket holds up to *B* tokens and refills at *R* per second; each request takes one. It allows short bursts up to *B* while enforcing the average rate *R*, which matches real client behaviour well.', 'Counters must be **shared** across all API servers (Redis, the gateway’s distributed store), otherwise each of 20 servers allows the full limit and the real limit is 20× higher.', 'Use atomic operations (a Lua script or the gateway’s built-in limiter) so concurrent requests can’t race past the limit.'],
      c: ['tip', 'Token bucket: burst capacity B, refill rate R. Most gateways implement it; configure it rather than building your own.'],
      add: ['gw', 'rd'], f: [['gw', 'rd', 'acc2', 'atomic INCR / bucket'], ['gw', 'api', 'acc2']], table: [['Algorithm', 'Bursts', 'Precision', 'Cost'], ['Fixed window', 'Edge bursts (2×)', 'Low', 'Tiny'], ['Sliding window', 'Smoothed', 'Good', 'Small'], ['Token bucket', 'Controlled (B)', 'Good', 'Small']], m: ['4,100', 'many', 'open', '12k'] },
    { tag: 'SOLUTION', n: 'Per key', h: 'Limit per client identity',
      p: ['The partner’s loop is the easy case: it authenticates with an API key, so the gateway applies a per-key limit, say 50 requests per second with a burst of 100. The 3,000 req/s loop gets 50 through and `429 Too Many Requests` for the rest. Other partners are unaffected.', 'Choose the key that represents "one client": API key or OAuth client ID for integrations, user ID for signed-in users, IP only when nothing better exists (IPs are shared by offices and mobile carriers, and rotated by attackers).', 'Plans can have different limits (free vs. paid tiers), and specific heavy endpoints can have their own, lower limits.'],
      c: ['key', 'Rate-limit by the most specific identity you have: key / client → user → device → IP.'],
      o: { run: { s: 'acc', badge: '50/s' }, gw: { s: 'good' }, api: { s: '', badge: null } }, f: [['run', 'gw', 'bad', '3,000/s'], ['gw', 'api', 'good', '50/s'], ['gw', 'rd', 'acc2']], d: ['+ Per-key token bucket (50/s, burst 100)'], m: ['1,150', 'few', 'open', '12k'] },
    { tag: 'SOLUTION', n: '429 done right', h: 'Responding with 429 the right way',
      p: ['A limited request gets `429 Too Many Requests` with `Retry-After: 2` (seconds) and a Problem Details body naming the limit. Every response, limited or not, can carry rate-limit headers so well-behaved clients slow down *before* hitting the wall: `RateLimit-Limit: 50`, `RateLimit-Remaining: 0`, `RateLimit-Reset: 2` (an IETF draft standard, widely implemented in older `X-RateLimit-*` forms).', 'The partner’s on-call engineer sees 429s with a clear explanation in their logs and fixes the loop within the hour, instead of the API silently slowing down for everyone.', 'Limited requests should be rejected cheaply, at the gateway, before they reach application servers or databases.'],
      c: ['tip', 'Reject at the edge, cheaply, with Retry-After. A rate limiter that calls the database to decide is part of the problem.'],
      o: { h: { s: 'good', t: '429 Too Many Requests\nRetry-After: 2\nRateLimit-Limit: 50 · RateLimit-Remaining: 0 · RateLimit-Reset: 2' }, run: { s: 'good', badge: 'FIXED' } }, f: [['gw', 'run', 'acc2', '429 + Retry-After']], m: ['1,150', 'few', 'open', '12k'] },
    { tag: 'PROBLEM', n: 'OTP brute force', h: 'Problem: per-IP limits don’t stop the OTP attack',
      p: ['The OTP attacker sends guesses from hundreds of IPs, each staying under the per-IP limit. A 6-digit OTP has one million possibilities; with a 10-minute validity, even 1,000 guesses per minute gives a meaningful chance of success, and real attacks target thousands of accounts at once.', 'Credential endpoints need limits keyed on **what is being attacked** (the phone number or account), not only on who is attacking.'],
      c: ['warn', 'Brute force is limited per **target** (account, phone, card), because attackers rotate their source IPs.'],
      o: { bf: { s: 'bad', badge: '300 IPs' }, h: { s: 'bad', t: 'POST /v1/auth/otp/verify {"phone":"+9198…","otp":"000001"} … "999999"' } }, f: [['bf', 'gw', 'bad', 'spread over IPs'], ['gw', 'api', 'bad']], m: ['1,150', 'few', '!open', '12k'] },
    { tag: 'SOLUTION', n: 'Sensitive limits', h: 'Solution: strict limits on sensitive endpoints',
      p: ['OTP verification: at most 5 attempts per OTP, after which the OTP is invalidated and a new one must be requested; at most 3 OTP requests per phone per 15 minutes (which also caps SMS costs); exponential lockout per account after repeated failures. Password login: similar per-account limits plus breached-password checks; consider CAPTCHA or proof-of-work only after suspicious signals, not for everyone.', 'Return the same response for unknown and known phone numbers, so limits don’t reveal which numbers have accounts.', 'Now the attacker gets 5 guesses per OTP, out of a million: a success probability of 0.0005% per OTP issued.'],
      c: ['key', 'Credential endpoints: few attempts per target, invalidate after failures, cap expensive side effects (SMS).'],
      o: { bf: { s: 'dim', badge: 'LOCKED OUT' }, h: { s: 'good', t: 'per phone: 5 tries / OTP · 3 OTPs / 15 min · lockout backoff\nP(success) per OTP = 5 / 1,000,000' } }, f: [['bf', 'gw', 'bad', 'blocked per target']], d: ['+ Per-target attempt limits', '+ OTP invalidation after 5 tries'], m: ['1,150', 'few', '+closed', '12k'] },
    { tag: 'PROBLEM', n: 'Distributed scraping', h: 'Problem: the distributed scraper',
      p: ['The scraper is the hardest case. It’s unauthenticated (public menus), spread across 400 residential IPs, each making a modest number of requests. Every individual request looks like a real user browsing a menu.', 'Strict IP limits would block real customers on shared mobile carrier IPs. No single number distinguishes a bot from a busy office.'],
      c: ['warn', 'Distributed abuse defeats simple per-IP limits. You need signals across requests, not just counts.'],
      o: { bot: { s: 'bad', badge: 'SCRAPING' }, h: { s: 'bad', t: '400 IPs × 30 req/min · sequential restaurant IDs · no images loaded · no app attestation' } }, f: [['bot', 'gw', 'bad', 'under per-IP limit'], ['gw', 'api', 'bad']], m: ['!900', 'few', 'closed', '!12k'] },
    { tag: 'SOLUTION', n: 'Detection', h: 'Solution: detection, attestation and shaping',
      p: ['Combine signals: the scraper walks restaurant IDs sequentially, never loads images, has no app attestation token, and reuses odd header orders. Bot-management features in CDNs and gateways score requests on such signals; mobile apps can attach platform attestation (Play Integrity, App Attest) to prove they’re the genuine app.', 'Shape rather than block where possible: require sign-in or attestation for bulk access, serve cached public data cheaply, return less detail to unauthenticated callers, and offer a proper partner API for legitimate bulk use.', 'Scraping can’t be eliminated entirely, but it can be made slow, expensive and visible, which is usually enough.'],
      c: ['tip', 'Make abuse expensive and legitimate bulk access easy (a partner API). People scrape what they can’t get properly.'],
      o: { bot: { s: 'dim', badge: 'CHALLENGED' }, gw: { sub: 'limits + bot score + attestation' }, h: { s: 'good', t: 'bot score high → challenge / sign-in required · attested app → normal limits' } }, f: [['bot', 'gw', 'bad', 'challenged'], ['gw', 'api', 'good']], d: ['+ Bot signals and attestation', '+ Partner API for bulk access'], m: ['+40', '+few', 'closed', '+300'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: rate limiting & abuse',
      table: [['Threat', 'Limit keyed on', 'Extra'], ['Runaway client', 'API key / client ID', '429 + Retry-After + RateLimit-*'], ['Heavy user', 'User ID', 'Plan tiers, per-endpoint limits'], ['Brute force (OTP, login)', 'Target account / phone', 'Few tries, invalidate, lockout'], ['Expensive side effects (SMS)', 'Target + client', 'Cost caps'], ['Distributed scraping', 'Signals, not just counts', 'Bot scoring, attestation, partner API']],
      c: ['key', 'Shared, atomic counters at the edge; limits per identity and per target; detection for the distributed cases.'],
      o: { api: { s: 'good' }, h: { s: 'good', t: 'edge limits · per-target auth limits · bot signals · clear 429s' } }, f: [['run', 'gw', 'acc2'], ['bf', 'gw', 'bad'], ['bot', 'gw', 'bad'], ['gw', 'rd', 'acc2'], ['gw', 'api', 'good']], m: ['+40', '+few', '+closed', '+300'] },
  ],
  code: { title: 'REDIS TOKEN BUCKET (LUA)', src: `-- KEYS[1]=bucket key  ARGV: capacity, refill_per_sec, now_ms
local cap, rate, now = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3])
local b = redis.call('HMGET', KEYS[1], 'tokens', 'ts')
local tokens, ts = tonumber(b[1]) or cap, tonumber(b[2]) or now
tokens = math.min(cap, tokens + (now - ts) / 1000 * rate)      -- refill
local allowed = tokens >= 1
if allowed then tokens = tokens - 1 end
redis.call('HSET', KEYS[1], 'tokens', tokens, 'ts', now)
redis.call('PEXPIRE', KEYS[1], math.ceil(cap / rate * 1000))
return { allowed and 1 or 0, math.floor(tokens), math.max(0, math.ceil((1 - tokens) / rate)) }  -- ok, remaining, retry_after

-- key examples:  rl:key:fa_live_k7Qp   rl:user:cus_7   rl:otp:+919876543210` },
  quiz: [
    ['Why must rate-limit counters be shared across servers?', ['To save memory', 'Otherwise each server allows the full limit, multiplying the real limit', 'Redis is faster'], 1, 'Distributed limits need shared state.'],
    ['An OTP attack rotates through 300 IPs. What should the limit be keyed on?', ['IP address', 'The phone number / account being attacked', 'User-Agent'], 1, 'Limit per target.'],
    ['What should a 429 response include?', ['A stack trace', 'Retry-After (and ideally rate-limit headers)', 'Nothing'], 1, 'Tell clients when to retry.'],
  ],
},

'transport-secrets': {
  min: 13,
  learn: ['Enforce HTTPS everywhere, including internal hops', 'Use HSTS and modern TLS configuration', 'Use mTLS for service-to-service identity where it fits', 'Keep secrets out of code and images, in a secrets manager', 'Rotate secrets and use short-lived credentials', 'Keep tokens and personal data out of logs'],
  met: ['Plaintext hops', 'Secrets in repo', 'Secrets in logs', 'Rotation'],
  nodes: {
    cli: { x: 100, y: 240, l: 'Clients', i: 'chat', w: 140 },
    lb: { x: 320, y: 240, l: 'Load balancer', i: 'route', w: 170, sub: 'TLS terminates' },
    api: { x: 560, y: 240, l: 'Orders API', i: 'server', w: 160 },
    pay: { x: 800, y: 120, l: 'Payments svc', i: 'dollar', w: 160 },
    db: { k: 'db', x: 800, y: 370, l: 'Database', i: 'db', w: 150, h: 68 },
    vault: { x: 560, y: 90, l: 'Secrets manager', i: 'key', w: 190 },
    logs: { x: 560, y: 420, l: 'Logs', i: 'layers', w: 150 },
    t: { k: 'text', x: 320, y: 90, w: 300, l: 'FOUND', t: '' },
  },
  steps: [
    { tag: 'SETUP', n: 'Inside the walls', h: '"It’s internal, so it doesn’t need TLS"',
      p: ['The public edge uses HTTPS. Behind the load balancer, traffic to the API, from the API to the payments service and to the database is plain HTTP and unencrypted database connections, because "it’s inside our network".', 'A review also finds the database password in `config.py` in Git, the payments provider’s secret key in a Docker image layer, and full `Authorization` headers and customer phone numbers in application logs shipped to a third-party log service.', 'None of these is exotic. Together they mean one compromised internal machine, one leaked repository, or one log-service breach exposes everything.'],
      c: ['key', 'Assume the network is hostile (zero trust), assume repos and images leak, assume logs are read by many people.'],
      show: ['cli', 'lb', 'api', 'pay', 'db', 'logs', 't'], o: { t: { s: 'bad', t: 'plaintext internal hops · DB password in Git\npayment key in image · tokens + phones in logs' } }, f: [['cli', 'lb', 'good', 'HTTPS'], ['lb', 'api', 'bad', 'HTTP'], ['api', 'pay', 'bad', 'HTTP'], ['api', 'db', 'bad', 'no TLS'], ['api', 'logs', 'bad', 'tokens, PII']], m: ['!3', '!2', '!yes', '!never'] },
    { tag: 'SOLUTION', n: 'HTTPS everywhere', h: 'Encrypt every hop',
      p: ['Re-encrypt after the load balancer (TLS from LB to API), use TLS between services, and require TLS on database connections (`sslmode=verify-full` in Postgres, verifying the server certificate, not just encrypting). Cloud networks, service meshes and managed databases make this a configuration change.', 'Why bother inside? Attackers who get a foothold on one machine (a vulnerable dependency, a misconfigured container) can otherwise sniff traffic laterally, including tokens and card-processing calls. Compliance regimes like PCI DSS also require encryption of sensitive data in transit.', 'Disable plain HTTP on the public API entirely: don’t redirect API calls from http to https, refuse them, so clients that accidentally send tokens over HTTP fail loudly in development.'],
      c: ['tip', 'For APIs, reject plain HTTP rather than redirecting: the redirect happens after the token was already sent in cleartext.'],
      o: { t: { s: '', t: 'TLS: LB→API, API→payments, API→DB (verify-full)' } }, f: [['cli', 'lb', 'good', 'HTTPS'], ['lb', 'api', 'good', 'TLS'], ['api', 'pay', 'good', 'TLS'], ['api', 'db', 'good', 'TLS verify-full'], ['api', 'logs', 'bad']], d: ['+ TLS on every internal hop', '- Plain HTTP on the public API'], m: ['+0', '2', 'yes', 'never'] },
    { tag: 'CONCEPT', n: 'HSTS + TLS config', h: 'HSTS and modern TLS settings',
      p: ['`Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` tells browsers to only ever use HTTPS for your domain for two years, defeating SSL-stripping attacks on hostile networks. Relevant for web apps and any API used from browsers.', 'Server TLS settings: TLS 1.2 minimum, TLS 1.3 preferred; modern cipher suites with forward secrecy; certificates from an automated CA with renewal and expiry alerts (module 1). Test with tools like SSL Labs or testssl.sh.', 'Mobile apps can additionally pin certificates or public keys for high-risk APIs, at the cost of careful key-rotation planning; many teams prefer relying on the platform’s certificate validation plus Certificate Transparency monitoring.'],
      c: ['warn', 'Certificate pinning without a rotation plan can lock every installed app out of your API. Pin public keys with backups, or don’t pin.'],
      o: { lb: { badge: 'TLS 1.3 · HSTS' } }, m: ['0', '2', 'yes', 'never'] },
    { tag: 'SOLUTION', n: 'mTLS', h: 'mTLS: services prove who they are',
      p: ['Normal TLS authenticates the **server**. **Mutual TLS (mTLS)** also authenticates the **client** with its own certificate. The payments service only accepts connections from callers presenting a certificate for `orders-api`, so a compromised unrelated service can’t call it.', 'Service meshes (Istio, Linkerd) and platforms like SPIFFE/SPIRE issue short-lived workload certificates automatically and rotate them every few hours, so teams get encryption and service identity without handling certificates manually.', 'mTLS gives transport-level identity; the services still apply authorization ("orders-api may create charges, not refunds").'],
      c: ['key', 'mTLS = both sides present certificates. Great for service-to-service identity, especially with automated short-lived certs.'],
      o: { pay: { s: 'good', badge: 'mTLS' }, api: { badge: 'cert: orders-api' } }, f: [['lb', 'api', 'good'], ['api', 'pay', 'good', 'mTLS'], ['api', 'db', 'good'], ['api', 'logs', 'bad']], d: ['+ mTLS between services'], m: ['0', '2', 'yes', 'never'] },
    { tag: 'PROBLEM', n: 'Secrets in code', h: 'Problem: secrets in Git and images',
      p: ['`DATABASE_URL=postgres://orders:Sup3rS3cret@db…` is committed in `config.py`. Every developer, every CI system, every fork and every backup of the repository has it. Deleting the line later doesn’t help: it lives on in Git history. The payment key baked into a Docker image is readable by anyone who can pull the image, layer by layer.', 'Secrets in code also can’t be rotated without a deploy, so they never are: this password is four years old.'],
      c: ['warn', 'A secret that was ever committed to Git must be considered leaked and rotated. Removing it from the latest commit is not enough.'],
      o: { t: { s: 'bad', t: 'git log -p | grep Sup3rS3cret → 4 years of history\ndocker history orders:latest → PAY_SECRET=sk_live_…' } }, m: ['0', '!2', 'yes', '!never'] },
    { tag: 'SOLUTION', n: 'Secrets manager', h: 'Solution: a secrets manager and short-lived credentials',
      p: ['Store secrets in a **secrets manager** (cloud secret managers, HashiCorp Vault). Applications fetch them at startup or runtime using their workload identity (an IAM role, a Kubernetes service account), so no secret is needed to get the secrets. Access is audited and scoped per service.', 'Better still, avoid static secrets: **dynamic database credentials** generated per service with a short lease, cloud IAM authentication to databases, OAuth client credentials instead of long-lived API keys. Static secrets that remain are rotated on a schedule, which becomes easy once nothing hard-codes them.', 'Add secret scanning to CI and pre-commit hooks so new leaks are blocked before they land.'],
      c: ['key', 'No secrets in code, config files or images. Fetch from a secrets manager via workload identity; prefer short-lived credentials.'],
      add: ['vault'], o: { vault: { s: 'good' }, t: { s: 'good', t: 'DB: dynamic creds, 1 h lease · payments key: secrets manager, rotated 90 d\npre-commit + CI secret scanning' } }, f: [['vault', 'api', 'good', 'runtime fetch'], ['lb', 'api', 'good'], ['api', 'pay', 'good'], ['api', 'db', 'good'], ['api', 'logs', 'bad']], d: ['- Secrets in Git / images', '+ Secrets manager + workload identity', '+ Dynamic DB credentials'], m: ['0', '+0', 'yes', '+automated'] },
    { tag: 'PROBLEM', n: 'Logs', h: 'Problem: logs full of secrets and personal data',
      p: ['The request logger records full headers and bodies "for debugging". Logs now contain bearer tokens (valid for 30 minutes after logging), OTP codes, phone numbers, delivery addresses and partial card data from the payments callback. Logs are kept for a year, searchable by 80 engineers and a third-party vendor.', 'Logs are one of the most common sources of data leaks, because they’re treated as low-sensitivity while silently collecting the most sensitive data in the system.'],
      c: ['warn', 'Logs are a database of everything your API ever received. Treat what goes into them as carefully as what goes into your real database.'],
      o: { logs: { s: 'bad', badge: 'TOKENS + PII' }, t: { s: 'bad', t: 'Authorization: Bearer eyJ… · otp=482913 · phone=+9198… · address=…' } }, m: ['0', '0', '!yes', 'automated'] },
    { tag: 'SOLUTION', n: 'Safe logging', h: 'Solution: structured, redacted logging',
      p: ['Log **structured events**, not raw requests: method, route template (`/v1/orders/{id}`), status, latency, request ID, client ID, user ID. Never log `Authorization`, `Cookie`, `Set-Cookie`, OTPs, passwords, card data or full request bodies by default.', 'Add a redaction layer that masks known sensitive keys (`password`, `otp`, `token`, `card_number`) and patterns (bearer tokens, card numbers) even if a developer logs them accidentally. Mask personal data (`+91******3210`) where it’s needed at all.', 'Set retention to what you need, restrict access, and include logs in your data-protection reviews.'],
      c: ['key', 'Log what happened and who, not the secrets and personal data involved. Redact by default.'],
      o: { logs: { s: 'good', badge: 'REDACTED' }, t: { s: 'good', t: '{"route":"/v1/orders/{id}","status":200,"ms":42,"request_id":"7f3a9c",\n "client":"app-android","user":"cus_7","phone":"+91******3210"}' } }, f: [['lb', 'api', 'good'], ['api', 'pay', 'good'], ['api', 'db', 'good'], ['api', 'logs', 'good', 'structured, redacted'], ['vault', 'api', 'good']], d: ['+ Structured logs, sensitive fields redacted'], m: ['0', '0', '+no', 'automated'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: TLS, secrets & logging',
      table: [['Area', 'Practice'], ['Transport', 'TLS on every hop; reject plain HTTP; HSTS; TLS 1.2+'], ['Service identity', 'mTLS with automated short-lived certs'], ['Secrets', 'Secrets manager + workload identity; no secrets in Git/images'], ['Credentials', 'Short-lived and rotated; dynamic DB creds'], ['Leak prevention', 'Secret scanning in pre-commit and CI'], ['Logging', 'Structured, redacted, limited retention and access']],
      c: ['key', 'Encrypt every hop, keep secrets out of code, and keep secrets and personal data out of logs.'],
      f: [['cli', 'lb', 'good'], ['lb', 'api', 'good'], ['api', 'pay', 'good'], ['api', 'db', 'good'], ['api', 'logs', 'good'], ['vault', 'api', 'good']], m: ['+0', '+0', '+no', '+automated'] },
  ],
  code: { title: 'PYTHON', src: `import logging, re, json

SENSITIVE_KEYS = {"authorization", "cookie", "set-cookie", "password", "otp", "token", "card_number"}
BEARER = re.compile(r"Bearer\\s+[A-Za-z0-9._-]+")

def redact(obj):
    if isinstance(obj, dict):
        return {k: ("[REDACTED]" if k.lower() in SENSITIVE_KEYS else redact(v)) for k, v in obj.items()}
    if isinstance(obj, str):
        return BEARER.sub("Bearer [REDACTED]", obj)
    return obj

class RedactingFormatter(logging.Formatter):
    def format(self, record):
        return json.dumps(redact(record.__dict__.get("event", {"msg": record.getMessage()})))

# DB connection: TLS with server verification, credentials from the secrets manager
# dsn = f"postgresql://{creds.user}:{creds.password}@db.internal/orders?sslmode=verify-full"` },
  quiz: [
    ['Why encrypt traffic behind the load balancer?', ['It’s faster', 'An attacker with a foothold inside could otherwise sniff tokens and data', 'Browsers require it'], 1, 'Assume the internal network is hostile.'],
    ['A secret was committed to Git and removed in the next commit. What now?', ['Nothing, it’s removed', 'Rotate it: it remains in history and copies', 'Force-push and forget'], 1, 'Treat it as leaked.'],
    ['Which should never be logged?', ['Route template and status', 'Authorization headers and OTP codes', 'Request ID'], 1, 'Log events, not secrets.'],
  ],
},
};
