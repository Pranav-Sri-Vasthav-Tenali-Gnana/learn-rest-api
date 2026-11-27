// Module 09 · Performance (detailed)
export default {
'http-caching': {
  min: 13,
  learn: ['Explain where HTTP responses get cached (browser, CDN, proxy)', 'Use Cache-Control directives: max-age, s-maxage, private, no-store, no-cache', 'Choose cache lifetimes per resource type', 'Avoid caching personal or sensitive data in shared caches', 'Invalidate safely with versioned URLs and short TTLs', 'Measure hit ratio, origin load and latency'],
  met: ['Origin requests / s', 'p95 latency', 'Cache hit ratio', 'Data leaked'],
  nodes: {
    user: { k: 'user', x: 90, y: 230, l: 'App users', sub: '2M / day' },
    bc: { x: 290, y: 100, l: 'Browser / app cache', i: 'layers', sub: 'private', w: 200 },
    cdn: { x: 500, y: 230, l: 'CDN / shared cache', i: 'globe', sub: 'edge PoPs', w: 200 },
    api: { x: 760, y: 230, l: 'Menu API', i: 'server', v: 92, sub: 'origin', w: 170 },
    db: { k: 'db', x: 760, y: 420, l: 'Database', i: 'db', w: 160, h: 66 },
    hdr: { k: 'text', x: 330, y: 430, w: 400, l: 'RESPONSE HEADERS', t: '(no Cache-Control)' },
  },
  steps: [
    { tag: 'SETUP', n: 'Same data', h: 'Two million users ask for the same menu',
      p: ['Every time someone opens a restaurant page, the app calls `GET /restaurants/42/menu`. Menus change maybe twice a day, but the API recomputes and re-sends the same 40 KB of JSON on every request.', 'At lunchtime that is 8,000 requests per second hitting the origin and the database, for data that is almost always identical to what was sent a second ago.'],
      c: ['key', 'The fastest request is the one that never reaches your server. HTTP has a complete, standard caching system built in; you just have to opt in with headers.'],
      show: ['user', 'api', 'db', 'hdr'], f: [['user', 'api', 'bad', 'every request'], ['api', 'db', 'bad', 'every request']], m: ['!8,000', '!420 ms', '0%', 'no'] },
    { tag: 'CONCEPT', n: 'Where caches live', h: 'Caches sit all along the path',
      p: ['A response can be stored in the **browser or app’s private cache** (only that user), in a **shared cache** such as a CDN edge, corporate proxy or API gateway (many users), or in server-side caches you build yourself (Redis).', 'HTTP caching headers tell every one of these layers what they may store and for how long. Because the rules are standard, CDNs and browsers follow them automatically.'],
      c: ['tip', 'Think in layers: private cache saves the user a round trip; shared cache saves your origin the work.'],
      add: ['bc', 'cdn'], f: [['user', 'bc', 'acc2'], ['bc', 'cdn', 'acc2'], ['cdn', 'api', 'bad', 'miss: no headers'], ['api', 'db', 'bad']], m: ['8,000', '420 ms', '0%', 'no'] },
    { tag: 'SOLUTION', n: 'max-age', h: 'Cache-Control: max-age',
      p: ['Adding `Cache-Control: public, max-age=300` says: any cache may store this and serve it for 300 seconds without asking the origin. For the next five minutes, repeat views are served from the app’s own cache instantly.', 'The response is **fresh** until max-age expires, then **stale**; a stale response must be revalidated or refetched.'],
      c: ['key', '`max-age` is in seconds and counts from when the response was generated. Pick it from how stale the data may safely be.'],
      o: { hdr: { t: 'Cache-Control: public, max-age=300' }, bc: { s: 'good', badge: 'HIT' } }, f: [['user', 'bc', 'good', 'served locally'], ['bc', 'cdn', 'dim'], ['cdn', 'api', 'acc2', 'first request only'], ['api', 'db', 'acc2']],
      d: ['+ Cache-Control: public, max-age=300', '~ Repeat views served from app cache'], m: ['3,100', '180 ms', '61%', 'no'] },
    { tag: 'SOLUTION', n: 's-maxage + CDN', h: 'Let the CDN share one copy across users',
      p: ['Private caches only help the same user. A CDN can serve one cached copy to everyone in a city. `s-maxage=600` sets the lifetime for shared caches separately from browsers.', 'Now the origin sees roughly one request per menu per edge location every ten minutes, instead of thousands.'],
      c: ['tip', '`stale-while-revalidate=60` lets caches serve a slightly stale copy instantly while fetching a fresh one in the background, so users never wait on expiry.'],
      o: { hdr: { t: 'Cache-Control: public, max-age=300, s-maxage=600,\n               stale-while-revalidate=60' }, cdn: { s: 'good', badge: 'HIT' }, api: { v: 12 } }, f: [['user', 'bc', 'good'], ['bc', 'cdn', 'good', 'HIT at edge'], ['cdn', 'api', 'dim', 'rare refresh'], ['api', 'db', 'dim']],
      d: ['+ s-maxage for CDN', '~ Origin load 3,100 → 140 req/s', '~ p95 180 → 35 ms'], m: ['+140', '+35 ms', '+98%', 'no'] },
    { tag: 'CASE', n: 'Private data', h: 'Case: the order history that leaked',
      p: ['A developer copies the same header onto `GET /me/orders`. The CDN caches the first user’s order history and serves it to the next person who requests that URL: names, addresses, phone numbers.', 'This exact bug has caused real data leaks. Shared caches don’t know who "me" is unless you tell them.'],
      c: ['warn', 'Personal responses must be `Cache-Control: private` (browser only) or `no-store`. Never `public` on anything that depends on who is asking.'],
      o: { hdr: { s: 'bad', t: 'GET /me/orders\nCache-Control: public, s-maxage=600   ✗' }, cdn: { s: 'bad', badge: 'LEAK' } }, f: [['user', 'cdn', 'bad', 'user B gets user A’s orders']],
      d: ['- Personal data cached in shared cache'], m: ['140', '35 ms', '98%', '!yes'] },
    { tag: 'SOLUTION', n: 'Right directive', h: 'Pick the right directive per resource',
      p: ['`public, max-age=…`: same for everyone (menus, product catalogues, docs). `private, max-age=60`: per-user but not sensitive (a user’s settings). `no-store`: never store anywhere (payments, tokens, personal health data). `no-cache`: store but always revalidate first.', 'Responses that vary by a header (language, encoding) need `Vary: Accept-Language` so caches keep separate copies.'],
      c: ['tip', '`no-cache` does not mean "don’t cache"; it means "check with me before using it". `no-store` is the one that forbids storage.'],
      o: { hdr: { s: 'good', t: '/menu → public, s-maxage=600\n/me/orders → private, no-store\nVary: Accept-Language' }, cdn: { s: 'good', badge: null } }, f: [['user', 'bc', 'good'], ['bc', 'cdn', 'good'], ['cdn', 'api', 'dim']],
      d: ['+ Per-endpoint cache policy', '- Leak closed'], m: ['140', '35 ms', '97%', '+no'] },
    { tag: 'TRADE-OFF', n: 'Staleness', h: 'Freshness vs. load: invalidation',
      p: ['A restaurant marks paneer tikka sold out, but caches keep serving the old menu for up to ten minutes. Long lifetimes mean fewer origin hits and more staleness; short lifetimes mean the reverse.', 'Options: keep TTLs modest for changing data, **purge** specific URLs from the CDN when data changes, or put a version in the URL for immutable assets (`/menus/42?v=17`, `max-age=31536000, immutable`).'],
      c: ['warn', 'CDN purges are eventually consistent and sometimes rate-limited. Don’t rely on them for correctness-critical data like stock or prices at checkout.'],
      o: { hdr: { t: 'Data changes → purge /restaurants/42/menu\nImmutable assets → versioned URL, max-age=1 year' } }, m: ['160', '38 ms', '96%', 'no'] },
    { tag: 'BRIDGE', n: 'Revalidation', h: 'Next: cheap revalidation with ETags',
      p: ['When a cached copy expires, the client doesn’t have to download 40 KB again just to find out nothing changed. With **ETags and conditional requests**, the server can answer "still the same" in a few hundred bytes with `304 Not Modified`.', 'That’s the next lesson, and it combines perfectly with `no-cache` and short max-ages.'],
      c: ['tip', 'max-age decides *when* to check; ETags make the check cheap.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: HTTP caching',
      table: [['Directive', 'Meaning', 'Use for'], ['public, max-age=N', 'Anyone may cache N s', 'Catalogues, menus, docs'], ['s-maxage=N', 'Shared-cache lifetime', 'CDN offload'], ['private', 'Only the user’s cache', 'Per-user, non-sensitive'], ['no-cache', 'Store, but revalidate first', 'Must-be-fresh data'], ['no-store', 'Never store', 'Payments, tokens, health'], ['stale-while-revalidate', 'Serve stale, refresh async', 'Smooth expiry'], ['Vary', 'Separate copies per header', 'Language, encoding']],
      notes: ['Measure: CDN hit ratio, origin requests per second, p95 latency per endpoint.'],
      c: ['tip', 'Decide a cache policy for every GET endpoint explicitly. "No header" is a decision too, usually a poor one.'],
      o: { hdr: { s: 'good', t: '/menu → public, max-age=300, s-maxage=600, stale-while-revalidate=60' } }, f: [['user', 'bc', 'good'], ['bc', 'cdn', 'good'], ['cdn', 'api', 'dim'], ['api', 'db', 'dim']], m: ['+140', '+35 ms', '+98%', '+no'] },
  ],
  code: { title: 'FASTAPI', src: `from fastapi import FastAPI, Response

app = FastAPI()

@app.get("/restaurants/{rid}/menu")
def menu(rid: int, response: Response):
    response.headers["Cache-Control"] = "public, max-age=300, s-maxage=600, stale-while-revalidate=60"
    response.headers["Vary"] = "Accept-Language"
    return load_menu(rid)

@app.get("/me/orders")
def my_orders(response: Response, user=Depends(current_user)):
    response.headers["Cache-Control"] = "private, no-store"     # never in shared caches
    return orders_for(user.id)` },
  quiz: [
    ['Which header value stops a CDN from storing a personal response?', ['public, max-age=60', 'private or no-store', 's-maxage=600'], 1, 'Shared caches must not store per-user data.'],
    ['What does no-cache actually mean?', ['Never store', 'Store, but revalidate before each use', 'Cache for one hour'], 1, 'no-store forbids storage; no-cache forces revalidation.'],
    ['What does s-maxage control?', ['Browser cache lifetime', 'Shared-cache (CDN/proxy) lifetime', 'Session length'], 1, 's- = shared.'],
  ],
},

'conditional-requests': {
  min: 12,
  learn: ['Generate strong and weak ETags', 'Revalidate with If-None-Match and 304 Not Modified', 'Use Last-Modified / If-Modified-Since', 'Prevent lost updates with If-Match and 412', 'Combine ETags with Cache-Control', 'Avoid ETag pitfalls behind load balancers'],
  met: ['Bytes per check', 'DB work per check', 'Lost updates', 'Status'],
  nodes: {
    c: { x: 120, y: 230, l: 'Mobile app', i: 'chat', sub: 'has menu v17 cached', w: 190 },
    api: { x: 480, y: 230, l: 'Menu API', i: 'server', w: 170 },
    db: { k: 'db', x: 820, y: 230, l: 'Database', i: 'db', sub: 'menu.version = 17', w: 190, h: 76 },
    req: { k: 'text', x: 300, y: 430, w: 420, l: 'REQUEST', t: 'GET /restaurants/42/menu' },
    res: { k: 'text', x: 760, y: 430, w: 380, l: 'RESPONSE', t: '200 OK · 40 KB' },
  },
  steps: [
    { tag: 'SETUP', n: 'Expired copy', h: 'The cached copy expired. Has anything changed?',
      p: ['The app cached the menu with `max-age=300`. Five minutes later it’s stale, so the app asks again and downloads the full 40 KB, even though the menu hasn’t changed in three hours.', 'On slow mobile networks those repeated downloads are the difference between an instant screen and a spinner.'],
      c: ['key', 'Revalidation asks "has this changed since my copy?" instead of "send me everything again".'],
      show: ['c', 'api', 'db', 'req', 'res'], f: [['c', 'api', 'acc2', 'GET'], ['api', 'db', 'good', 'full query'], ['api', 'c', 'bad', '40 KB again']], m: ['!40 KB', '!full query', '?', '200'] },
    { tag: 'SOLUTION', n: 'ETag', h: 'Give each version an ETag',
      p: ['The server returns an **ETag**, an opaque identifier for this exact version of the representation, e.g. `ETag: "menu-42-v17"` or a hash of the response body. The client stores it alongside the cached data.', 'Strong ETags mean byte-identical; weak ETags (`W/"…"`) mean semantically equivalent (useful when compression or formatting differs).'],
      c: ['tip', 'Cheapest ETags come from data you already have: a version column or `updated_at`, not from hashing a big body on every request.'],
      o: { res: { t: '200 OK · 40 KB\nETag: "menu-42-v17"\nCache-Control: max-age=300' } }, d: ['+ ETag on every GET'], m: ['40 KB', 'full query', '?', '200'] },
    { tag: 'SOLUTION', n: 'If-None-Match', h: 'Revalidate with If-None-Match → 304',
      p: ['When the copy goes stale, the client sends `If-None-Match: "menu-42-v17"`. If the current version is still v17, the server replies **304 Not Modified** with no body, just headers. The client keeps using its copy and resets the freshness timer.', 'A 40 KB download becomes a ~200-byte exchange.'],
      c: ['key', 'A 304 says "your copy is still good". Clients and browsers handle it automatically when they kept the ETag.'],
      o: { req: { t: 'GET /restaurants/42/menu\nIf-None-Match: "menu-42-v17"' }, res: { s: 'good', t: '304 Not Modified · 0 B body\nETag: "menu-42-v17"' } }, f: [['c', 'api', 'acc2', 'If-None-Match'], ['api', 'db', 'good', 'SELECT version'], ['api', 'c', 'good', '304']],
      d: ['~ 40 KB → ~0.2 KB per check'], m: ['+0.2 KB', 'full query', '?', '304'] },
    { tag: 'SOLUTION', n: 'Cheap check', h: 'Make the check cheap on the server too',
      p: ['If the server still builds the full menu to compare ETags, you save bandwidth but not CPU. Look up only the version (`SELECT version FROM menus WHERE id=42`) or cache the current ETag in Redis, and compare before doing any heavy work.', 'Now a revalidation costs one tiny indexed read.'],
      c: ['tip', 'Frameworks that hash the final body save bandwidth only. Version-based ETags save server work as well.'],
      o: { db: { sub: 'SELECT version → 17' } }, d: ['~ Revalidation: full build → version lookup'], m: ['0.2 KB', '+1 tiny read', '?', '304'] },
    { tag: 'CONCEPT', n: 'Last-Modified', h: 'Last-Modified and If-Modified-Since',
      p: ['The older mechanism uses timestamps: `Last-Modified: Thu, 27 Nov 2026 09:12:00 GMT`, and the client sends `If-Modified-Since`. It works, but has one-second resolution and breaks when clocks differ or data changes twice within a second.', 'Prefer ETags; send both if you like, and ETags take priority.'],
      c: ['warn', 'Timestamp validators can miss rapid changes. ETags are more precise.'] },
    { tag: 'PROBLEM', n: 'Lost update', h: 'A different problem: two editors, one menu',
      p: ['The restaurant owner and a manager both open the menu editor (version 17). The owner changes the price of biryani and saves (v18). The manager, still looking at v17, changes a description and saves the whole menu, silently **overwriting** the new price with the old one.', 'This is the classic **lost update**.'],
      c: ['warn', 'Without concurrency control, last write wins, even when it was based on stale data.'],
      o: { req: { t: 'Manager: PUT /restaurants/42/menu  (based on v17)' }, res: { s: 'bad', t: '200 OK  ← owner’s price change lost' }, db: { sub: 'version 18 → 19 (price reverted!)', s: 'bad' } }, m: ['0.2 KB', '1 tiny read', '!1', '200'] },
    { tag: 'SOLUTION', n: 'If-Match → 412', h: 'Optimistic locking with If-Match',
      p: ['Writes include the ETag they were based on: `If-Match: "menu-42-v17"`. The server updates only if the current version still matches (`UPDATE … WHERE id=42 AND version=17`). Otherwise it returns **412 Precondition Failed** and the client re-fetches, shows the conflict and lets the user re-apply their change.', 'No locks held, no lost data.'],
      c: ['key', 'If-None-Match makes reads cheap; If-Match makes writes safe. Same ETag, two superpowers.'],
      o: { req: { t: 'PUT /restaurants/42/menu\nIf-Match: "menu-42-v17"' }, res: { s: 'bad', t: '412 Precondition Failed\ncurrent ETag: "menu-42-v18"' }, db: { sub: 'version 18 (owner’s change kept)', s: 'good' } }, f: [['c', 'api', 'acc2', 'If-Match v17'], ['api', 'db', 'good', 'version check'], ['api', 'c', 'bad', '412']],
      d: ['+ Conditional writes', '- Lost updates prevented'], m: ['0.2 KB', '1 tiny read', '+0', '412'] },
    { tag: 'CASE', n: 'Load balancers', h: 'Case: ETags that change on every server',
      p: ['A team hashes the response body including a `generated_at` timestamp, or uses file inode-based ETags that differ per server. Every request lands on a different instance and gets a different ETag, so nothing ever returns 304.', 'Or a proxy compresses responses and keeps strong ETags, breaking byte-equality.'],
      c: ['tip', 'Derive ETags from data versions, identical on every instance; exclude volatile fields; use weak ETags if intermediaries transform bodies.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: ETags & conditional requests',
      table: [['Header', 'Direction', 'Purpose'], ['ETag', 'Response', 'Version identifier'], ['If-None-Match', 'Request (GET)', 'Revalidate → 304 if unchanged'], ['If-Match', 'Request (PUT/PATCH/DELETE)', 'Write only if unchanged → else 412'], ['Last-Modified / If-Modified-Since', 'Both', 'Timestamp-based fallback'], ['304 Not Modified', 'Response', 'Use your cached copy'], ['412 Precondition Failed', 'Response', 'Someone changed it first']],
      c: ['tip', 'Use version-based ETags on every resource that clients read repeatedly or edit concurrently.'],
      o: { req: { t: 'GET + If-None-Match → 304 · PUT + If-Match → 200 or 412' }, res: { s: 'good', t: 'Cheap reads, safe writes' } } },
  ],
  code: { title: 'FASTAPI', src: `from fastapi import FastAPI, Request, Response, HTTPException

@app.get("/restaurants/{rid}/menu")
def get_menu(rid: int, request: Request, response: Response):
    version = db.scalar("SELECT version FROM menus WHERE id = :id", {"id": rid})  # cheap
    etag = f'"menu-{rid}-v{version}"'
    if request.headers.get("if-none-match") == etag:
        return Response(status_code=304, headers={"ETag": etag})
    response.headers["ETag"] = etag
    response.headers["Cache-Control"] = "max-age=300"
    return load_menu(rid)

@app.put("/restaurants/{rid}/menu")
def put_menu(rid: int, body: Menu, request: Request):
    expected = parse_version(request.headers.get("if-match"))          # 428 if missing
    updated = db.execute("UPDATE menus SET data=:d, version=version+1 "
                         "WHERE id=:id AND version=:v", {"d": body.json(), "id": rid, "v": expected})
    if updated.rowcount == 0:
        raise HTTPException(412, "Menu changed since you loaded it")
    return {"ok": True}` },
  quiz: [
    ['Client sends If-None-Match with the current ETag. Response?', ['200 with body', '304 Not Modified, no body', '412'], 1, 'Unchanged: reuse cached copy.'],
    ['Which header prevents lost updates?', ['If-None-Match', 'If-Match', 'Cache-Control'], 1, 'Write only if the version still matches.'],
    ['Best source for an ETag?', ['Random number per request', 'A data version or updated_at shared by all servers', 'Server hostname'], 1, 'Stable across instances and cheap.'],
  ],
},

'compression-payloads': {
  min: 11,
  learn: ['Enable gzip/brotli compression via Accept-Encoding', 'Know what compresses well and what doesn’t', 'Trim payloads: fields, pagination, expansion', 'Use efficient formats for numbers and images', 'Measure payload size per endpoint', 'Avoid compressing secrets with attacker-controlled data (BREACH)'],
  met: ['Response size', 'Transfer time (4G)', 'Server CPU', 'Monthly egress'],
  nodes: {
    c: { x: 120, y: 230, l: 'Mobile app', i: 'chat', sub: 'slow 4G', w: 170 },
    api: { x: 480, y: 230, l: 'Orders API', i: 'server', w: 170 },
    pay: { k: 'text', x: 820, y: 230, w: 300, l: 'PAYLOAD', t: 'GET /orders\n100 orders × 60 fields\n= 480 KB JSON' },
    note: { k: 'text', x: 480, y: 430, w: 640, l: 'NOTE', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Heavy JSON', h: 'Half a megabyte for an order list',
      p: ['The order history screen calls `GET /orders` and receives 100 orders with 60 fields each, including full addresses, item descriptions and internal flags: 480 KB of JSON. On a congested 4G connection that’s several seconds before anything renders.', 'Multiply by millions of calls and egress bandwidth becomes a real line on the cloud bill.'],
      c: ['key', 'Payload size drives mobile latency and bandwidth cost. Shrink it in two ways: send fewer bytes, and compress what you send.'],
      show: ['c', 'api', 'pay'], f: [['api', 'c', 'bad', '480 KB']], m: ['!480 KB', '!3.2 s', '—', '!₹1.9L'] },
    { tag: 'SOLUTION', n: 'Compression', h: 'Turn on compression',
      p: ['Clients advertise support with `Accept-Encoding: br, gzip`. The server (or, better, the gateway/CDN) compresses and labels the response `Content-Encoding: br`. JSON is very repetitive (the same keys over and over) and typically shrinks 70–90%.', 'Brotli usually beats gzip on text; gzip is universal.'],
      c: ['tip', 'Let your reverse proxy or CDN compress. It’s fast, configurable and keeps app code simple.'],
      add: ['note'], o: { note: { t: 'Accept-Encoding: br, gzip → Content-Encoding: br\n480 KB → 62 KB on the wire' }, pay: { t: 'GET /orders\n480 KB JSON → 62 KB brotli' } }, f: [['api', 'c', 'good', '62 KB (br)']],
      d: ['+ Brotli/gzip compression', '~ 480 KB → 62 KB transferred'], m: ['+62 KB', '+0.6 s', '+3%', '+₹0.3L'] },
    { tag: 'CONCEPT', n: 'What compresses', h: 'What compresses, and what doesn’t',
      p: ['Text formats (JSON, HTML, CSV, XML) compress well. Already-compressed data (JPEG, PNG, MP4, ZIP, PDF images) doesn’t; compressing it again just burns CPU. Tiny responses (< ~1 KB) aren’t worth compressing either.', 'Configure compression by content type and a minimum size.'],
      c: ['tip', 'Typical rule: compress text/* and application/json above 1 KB; skip images, video and archives.'] },
    { tag: 'PROBLEM', n: 'Still too much', h: 'Compression hides the real problem',
      p: ['62 KB is better, but the client still parses 480 KB of JSON after decompression (CPU and memory on cheap phones), and the server still fetches and serialises 60 fields × 100 rows from the database.', 'The list screen uses 6 fields and shows 20 rows.'],
      c: ['warn', 'Compression reduces transfer, not work. Don’t send data nobody uses.'],
      o: { note: { s: 'bad', t: 'Screen shows 20 rows × 6 fields; API sends 100 × 60' } } },
    { tag: 'SOLUTION', n: 'Send less', h: 'Send less: pagination, fields, summaries',
      p: ['Paginate (20 per page), return a **summary representation** for lists (id, status, total, restaurant name, date, item count) and keep the full detail at `GET /orders/{id}`. Offer `?fields=` for flexible clients.', 'Now the list is 9 KB before compression and 2 KB after.'],
      c: ['key', 'List endpoints return summaries; detail endpoints return everything. That alone fixes most bloated APIs.'],
      o: { pay: { t: 'GET /orders?limit=20\n20 × 6 fields = 9 KB → 2 KB br' }, note: { s: 'good', t: 'Summary for lists, full object at /orders/{id}' } }, f: [['api', 'c', 'good', '2 KB']],
      d: ['~ 100 → 20 rows', '~ 60 → 6 fields', '~ 62 KB → 2 KB transferred'], m: ['+2 KB', '+0.15 s', '1%', '+₹0.01L'] },
    { tag: 'SOLUTION', n: 'Formats', h: 'Efficient representations',
      p: ['Avoid embedding images as base64 in JSON (33% bigger and uncompressible); return URLs to a CDN instead. Don’t repeat large nested objects in every list item; reference them by ID. For high-volume service-to-service traffic, binary formats (Protobuf via gRPC) can help further.', ''],
      c: ['tip', 'Image URLs with size parameters (`?w=200`) let clients fetch thumbnails instead of originals.'] },
    { tag: 'CASE', n: 'BREACH', h: 'Case: compression as a side channel',
      p: ['If a response contains both a secret (like a CSRF token) and attacker-controlled text, an attacker who can observe compressed sizes may guess the secret byte by byte (the BREACH attack).', 'Mitigations: don’t put secrets in compressed bodies alongside reflected input, mask tokens per response, or disable compression on those specific responses.'],
      c: ['warn', 'Rare for pure JSON APIs with header-based auth, but know it exists when mixing secrets and user input in one compressed body.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: payload size',
      table: [['Technique', 'Saves', 'Typical gain'], ['Brotli/gzip', 'Transfer bytes', '70–90% on JSON'], ['Pagination', 'Everything', 'Proportional to page size'], ['Summary list representations', 'DB, CPU, bytes', '5–10×'], ['?fields= selection', 'Bytes', 'Varies'], ['URLs instead of base64', 'Bytes, CPU', '33%+'], ['Skip compressing images', 'CPU', '—']],
      c: ['tip', 'Track p95 response size per endpoint in your metrics. Bloat creeps in one field at a time.'],
      o: { note: { s: 'good', t: '480 KB → 2 KB transferred, 3.2 s → 0.15 s' } } },
  ],
  code: { title: 'NGINX + FASTAPI', src: `# nginx: compress JSON/text above 1 KB
gzip on;  gzip_min_length 1024;  gzip_types application/json text/plain text/csv;
# (brotli module: brotli on; brotli_types application/json ...)

# FastAPI: summary model for lists, full model for detail
class OrderSummary(BaseModel):
    id: str; status: str; total: Money; restaurant_name: str; created_at: datetime; item_count: int

@app.get("/orders", response_model=Page[OrderSummary])
def list_orders(limit: int = Query(20, le=100), cursor: str | None = None, user=Depends(current_user)):
    return orders_page(user.id, limit, cursor)` },
  quiz: [
    ['Which header tells the server the client accepts brotli?', ['Content-Encoding', 'Accept-Encoding', 'Transfer-Encoding'], 1, 'Accept-Encoding advertises support.'],
    ['Should you compress JPEG responses again?', ['Yes, always', 'No, already compressed', 'Only on mobile'], 1, 'It wastes CPU.'],
    ['Biggest fix for a bloated list endpoint?', ['Bigger servers', 'Summary representations + pagination', 'XML'], 1, 'Send what the screen needs.'],
  ],
},

'n-plus-one': {
  min: 12,
  learn: ['Recognise the N+1 query problem in ORMs', 'Fix it with joins, eager loading or batched IN queries', 'Recognise client-side N+1 (chatty APIs)', 'Fix client N+1 with embedding, expansion or batch endpoints', 'Detect N+1 with query counts and tracing', 'Use DataLoader-style batching'],
  met: ['DB queries / request', 'HTTP calls / screen', 'p95 latency', 'DB CPU'],
  nodes: {
    c: { x: 110, y: 230, l: 'App', i: 'chat', w: 130 },
    api: { x: 400, y: 230, l: 'GET /orders', i: 'server', w: 170 },
    db: { k: 'db', x: 760, y: 230, l: 'Database', i: 'db', v: 85, w: 170, h: 76 },
    q: { k: 'chips', x: 470, y: 430, w: 760, l: 'QUERIES FOR ONE REQUEST', c: ['SELECT orders LIMIT 20', 'SELECT restaurant 12', 'SELECT restaurant 7', 'SELECT restaurant 12', '… 17 more'] },
  },
  steps: [
    { tag: 'SETUP', n: 'Looks innocent', h: 'A simple loop that hammers the database',
      p: ['The handler loads 20 orders, then for each one reads `order.restaurant.name` to include in the response. The ORM lazily runs one extra query per order to fetch its restaurant.', '1 query for the list + 20 for restaurants = **21 queries** for one API call. With 100 rows, 101 queries.'],
      c: ['key', 'N+1 = one query for the list, plus one query per item for related data. It hides behind ORM attribute access.'],
      show: ['c', 'api', 'db', 'q'], f: [['c', 'api', 'acc2'], ['api', 'db', 'bad', '21 queries']], m: ['!21', '1', '!380 ms', '!high'] },
    { tag: 'PROBLEM', n: 'At scale', h: 'Fine in development, painful in production',
      p: ['Locally with 5 rows and a database on the same laptop, 6 queries take 3 ms. In production, each query is a network round trip (~1–2 ms) plus queueing under load: 21 queries become 40–400 ms, and the database spends its CPU on tiny repeated lookups.', 'Many "the database is slow" incidents are actually N+1.'],
      c: ['warn', 'N+1 scales with page size and traffic. It rarely shows in tests and always shows in production.'],
      o: { db: { v: 97, s: 'hot' } }, m: ['21', '1', '!380 ms', '!very high'] },
    { tag: 'SOLUTION', n: 'Join / eager load', h: 'Fix 1: load related data together',
      p: ['Ask for the relation up front: a SQL `JOIN`, or the ORM’s eager loading (`selectinload` / `joinedload` in SQLAlchemy, `include` in Prisma, `prefetch_related` in Django). The ORM then runs 1–2 queries total.', 'Same response, 10× fewer round trips.'],
      c: ['tip', 'For one-to-many relations, a second batched query (`WHERE restaurant_id IN (…)`) often beats a huge join.'],
      o: { q: { c: ['SELECT orders LIMIT 20', 'SELECT restaurants WHERE id IN (12, 7, 3, …)'], hl: [0, 1] }, db: { v: 30, s: '' } }, f: [['c', 'api', 'acc2'], ['api', 'db', 'good', '2 queries']],
      d: ['~ 21 → 2 queries', '~ 380 → 35 ms'], m: ['+2', '1', '+35 ms', '+low'] },
    { tag: 'SOLUTION', n: 'Detect', h: 'Detect it automatically',
      p: ['Log the query count per request, alert when an endpoint exceeds a threshold, and look at traces: a "comb" of identical short queries is the N+1 signature. Some test frameworks can assert the maximum number of queries per endpoint.', ''],
      c: ['tip', 'Add a test: "GET /orders with 50 orders runs ≤ 3 queries". It prevents regressions forever.'] },
    { tag: 'PROBLEM', n: 'Client N+1', h: 'The same bug, one level up: chatty clients',
      p: ['Now the API returns `restaurant_id` only, so the **app** calls `GET /restaurants/{id}` for each of the 20 orders. That’s 21 HTTP requests over a mobile network, each with TLS, auth and latency.', 'Client-side N+1 is even more expensive than database N+1.'],
      c: ['warn', 'If a screen needs data from many resources, a naive resource-per-call API forces clients into N+1.'],
      o: { q: { c: ['GET /orders', 'GET /restaurants/12', 'GET /restaurants/7', 'GET /restaurants/12', '… 17 more'], hl: [], bad: [1, 2, 3, 4] } }, f: [['c', 'api', 'bad', '21 HTTP calls']], m: ['2', '!21', '!2.4 s', 'low'] },
    { tag: 'SOLUTION', n: 'Embed / expand', h: 'Fix 2: embed what screens need',
      p: ['Include a small embedded summary in each item (`"restaurant": {"id": "res_12", "name": "Spice Hub"}`), offer `?expand=restaurant`, or a batch endpoint `GET /restaurants?ids=12,7,3`. The screen now renders from one call.', 'Server side, the expansion uses the batched query from Fix 1.'],
      c: ['key', 'Design list responses around what list screens show. Embed small, stable summaries; link to full details.'],
      o: { q: { c: ['GET /orders?expand=restaurant'], hl: [0], bad: [] } }, f: [['c', 'api', 'good', '1 HTTP call'], ['api', 'db', 'good', '2 queries']],
      d: ['~ 21 → 1 HTTP call'], m: ['2', '+1', '+40 ms', 'low'] },
    { tag: 'CONCEPT', n: 'DataLoader', h: 'Batching inside resolvers: the DataLoader pattern',
      p: ['When many independent pieces of code each ask for "restaurant 12", "restaurant 7"… (common in GraphQL resolvers and expansion code), a **DataLoader** collects all IDs requested in the same tick and runs one batched query, caching results per request.', 'It turns accidental N+1 into automatic batching.'],
      c: ['tip', 'Per-request caching also deduplicates repeated IDs (restaurant 12 appears twice).'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: N+1',
      table: [['Where', 'Symptom', 'Fix'], ['Server ↔ DB', 'Query per item', 'JOIN, eager load, IN-batch'], ['Client ↔ API', 'HTTP call per item', 'Embed summaries, ?expand, batch endpoint'], ['Resolvers', 'Scattered lookups', 'DataLoader batching'], ['Detection', 'Query count / trace comb', 'Thresholds, tests, alerts']],
      c: ['tip', 'Count queries and calls per screen, not just per endpoint. That’s where N+1 hides.'],
      o: { db: { v: 25 } }, m: ['2', '1', '40 ms', 'low'] },
  ],
  code: { title: 'SQLALCHEMY', src: `from sqlalchemy import select
from sqlalchemy.orm import selectinload

# N+1: one query per order when accessing o.restaurant.name
orders = session.scalars(select(Order).where(Order.user_id == uid).limit(20)).all()

# Fixed: 2 queries total (orders + restaurants WHERE id IN (...))
orders = session.scalars(
    select(Order).where(Order.user_id == uid).limit(20)
    .options(selectinload(Order.restaurant))
).all()
return [{"id": o.id, "status": o.status,
         "restaurant": {"id": o.restaurant.id, "name": o.restaurant.name}} for o in orders]` },
  quiz: [
    ['Listing 50 orders runs 51 queries. Name of the problem?', ['Deadlock', 'N+1', 'Cache stampede'], 1, '1 + N lookups.'],
    ['Client-side N+1 is best fixed by…', ['More servers', 'Embedding summaries or ?expand / batch endpoints', 'Shorter URLs'], 1, 'One call per screen.'],
    ['What does a DataLoader do?', ['Loads CSV files', 'Batches and caches lookups requested in the same tick', 'Compresses JSON'], 1, 'Automatic batching.'],
  ],
},

'cdn-gateway-cache': {
  min: 11,
  learn: ['Explain how a CDN serves API responses from the edge', 'Design cache keys (path, query, headers)', 'Cache at the gateway for internal APIs', 'Use server-side application caches (Redis) safely', 'Prevent cache stampedes', 'Purge and monitor caches'],
  met: ['Origin load', 'p95 (far users)', 'Hit ratio', 'Stampede risk'],
  nodes: {
    u1: { k: 'user', x: 90, y: 110, l: 'Users in Chennai', n: 2 },
    u2: { k: 'user', x: 90, y: 350, l: 'Users in Delhi', n: 2 },
    e1: { x: 330, y: 110, l: 'Edge: Chennai', i: 'globe', w: 170 },
    e2: { x: 330, y: 350, l: 'Edge: Delhi', i: 'globe', w: 170 },
    gw: { x: 590, y: 230, l: 'API gateway', i: 'shield', w: 170 },
    redis: { k: 'db', x: 820, y: 100, l: 'Redis', i: 'bolt', sub: 'app cache', w: 160, h: 66 },
    api: { x: 830, y: 330, l: 'Origin (Mumbai)', i: 'server', v: 80, w: 190 },
  },
  steps: [
    { tag: 'SETUP', n: 'Distance', h: 'Physics: every user is far from your origin',
      p: ['The API runs in Mumbai. A user in Chennai or Delhi pays 30–60 ms of round trip per request before the server does any work; international users pay 150 ms+. Plus every request competes for the same origin capacity.', ''],
      c: ['key', 'A CDN puts caches in dozens of cities. Cached responses are served from the nearest edge in a few milliseconds.'],
      show: ['u1', 'u2', 'api'], f: [['u1', 'api', 'bad', '60 ms RTT'], ['u2', 'api', 'bad', '45 ms RTT']], m: ['!100%', '!310 ms', '0%', '—'] },
    { tag: 'SOLUTION', n: 'Edge cache', h: 'Serve cacheable GETs from the edge',
      p: ['Put the API behind a CDN. Responses marked `public, s-maxage=…` are cached at each edge; the first request in Chennai fetches from Mumbai, the next thousand are served locally.', 'Non-cacheable requests still pass through the CDN to the origin, often over optimised, already-open connections.'],
      c: ['tip', 'Even uncacheable API traffic benefits from CDN TLS termination near users and connection reuse to the origin.'],
      add: ['e1', 'e2'], o: { e1: { badge: 'HIT' }, e2: { badge: 'HIT' }, api: { v: 25 } }, f: [['u1', 'e1', 'good', '5 ms'], ['u2', 'e2', 'good', '6 ms'], ['e1', 'api', 'dim', 'miss only'], ['e2', 'api', 'dim']],
      d: ['+ CDN edge caching', '~ p95 310 → 40 ms for cacheable GETs'], m: ['+22%', '+40 ms', '+78%', '—'] },
    { tag: 'CONCEPT', n: 'Cache keys', h: 'The cache key decides what counts as "the same"',
      p: ['By default the key is method + host + path + query string. `?veg=true&sort=price` and `?sort=price&veg=true` may be cached separately; tracking parameters (`utm_source`) can explode the key space. Headers in `Vary` add to the key.', 'Normalise query order, strip irrelevant parameters, and include only headers that truly change the response.'],
      c: ['warn', 'Forgetting a relevant header in the key (like Accept-Language or auth) serves the wrong variant; including irrelevant ones kills the hit ratio.'] },
    { tag: 'SOLUTION', n: 'Gateway cache', h: 'Caching at the API gateway',
      p: ['Internal APIs that never touch a public CDN can still cache at the gateway: popular configuration, feature flags, reference data. Same Cache-Control rules apply.', 'This shields the origin from internal traffic bursts too.'],
      c: ['tip', 'Gateways can also coalesce identical concurrent requests into one origin call.'],
      add: ['gw'], f: [['u1', 'e1', 'good'], ['u2', 'e2', 'good'], ['e1', 'gw', 'dim'], ['e2', 'gw', 'dim'], ['gw', 'api', 'dim', 'miss only']], m: ['15%', '40 ms', '85%', '—'] },
    { tag: 'SOLUTION', n: 'App cache', h: 'Application caches for what HTTP can’t cache',
      p: ['Personalised or computed data (a user’s recommendations, aggregate counts) can’t sit in a shared HTTP cache, but the server can cache expensive pieces in Redis with sensible TTLs and keys that include the user or tenant.', 'Cache-aside: read Redis → on miss, compute, store, return.'],
      c: ['warn', 'Always include tenant/user in application cache keys for per-user data. Same leak risk as CDNs.'],
      add: ['redis'], f: [['gw', 'api', 'dim'], ['api', 'redis', 'acc2', 'cache-aside']], m: ['12%', '38 ms', '86%', '—'] },
    { tag: 'PROBLEM', n: 'Stampede', h: 'Case: the cache stampede',
      p: ['The popular "top restaurants" entry expires at 12:30:00. In the next 200 ms, 5,000 requests miss simultaneously and all hit the database to recompute the same thing. The database falls over, and so does everything else.', 'Also called the thundering herd.'],
      c: ['warn', 'Synchronised expiry of a hot key can take down your origin.'],
      o: { api: { v: 100, s: 'bad', badge: 'OVERLOAD' }, redis: { s: 'bad', sub: 'hot key expired' } }, f: [['gw', 'api', 'bad', '5,000 misses'], ['api', 'redis', 'bad']], m: ['!100%', '!timeout', '!0% (1 s)', '!high'] },
    { tag: 'SOLUTION', n: 'Prevent', h: 'Prevent stampedes',
      p: ['**Request coalescing** / single-flight: one request recomputes, the others wait for its result. **stale-while-revalidate**: keep serving the old value while one background refresh runs. **TTL jitter**: randomise expiries so hot keys don’t expire together. Pre-warm hot keys before they expire.', ''],
      c: ['key', 'Never let N concurrent misses become N recomputations.'],
      o: { api: { v: 30, s: '', badge: null }, redis: { s: '', sub: 'single-flight + jitter' } }, f: [['gw', 'api', 'dim', '1 refresh'], ['api', 'redis', 'good']], m: ['12%', '38 ms', '86%', '+low'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: CDN, gateway and app caches',
      table: [['Layer', 'Caches', 'Key concerns'], ['CDN edge', 'Public GETs near users', 'Cache keys, Vary, purge'], ['Gateway', 'Internal shared data', 'Coalescing'], ['App cache (Redis)', 'Computed / per-user pieces', 'Tenant in key, TTLs'], ['All', 'Hot keys', 'Stampede protection']],
      notes: ['Monitor: hit ratio per layer, origin requests per second, latency by region, purge failures.'],
      c: ['tip', 'Cache close to the user for public data, close to the computation for private data.'] },
  ],
  code: { title: 'PYTHON · CACHE-ASIDE WITH SINGLE-FLIGHT', src: `import random, json
from redis import Redis
r = Redis()

def top_restaurants(city: str):
    key = f"top:{city}"
    if (hit := r.get(key)) is not None:
        return json.loads(hit)
    # single-flight: only one worker recomputes; others briefly wait and re-read
    if r.set(f"lock:{key}", "1", nx=True, ex=10):
        data = compute_top_restaurants(city)                      # expensive query
        r.set(key, json.dumps(data), ex=300 + random.randint(0, 60))   # TTL jitter
        r.delete(f"lock:{key}")
        return data
    time.sleep(0.05)
    return json.loads(r.get(key) or "[]")` },
  quiz: [
    ['What is a cache stampede?', ['A slow CDN', 'Many concurrent misses recomputing the same expired key', 'A cache that never expires'], 1, 'Thundering herd on expiry.'],
    ['Including utm_source in the CDN cache key causes…', ['Better hits', 'Key explosion and low hit ratio', 'Security'], 1, 'Strip irrelevant params.'],
    ['Per-user data in Redis must include…', ['Timestamp only', 'The user/tenant in the key', 'Nothing special'], 1, 'Otherwise users see each other’s data.'],
  ],
},
};
