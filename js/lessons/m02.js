// Module 02 · Methods, Status Codes & Headers (detailed)
export default {
'http-methods': {
  min: 13,
  learn: ['Use GET, POST, PUT, PATCH and DELETE for their intended meaning', 'Explain why "everything is POST" APIs lose HTTP’s benefits', 'Choose between PUT (replace) and PATCH (partial update)', 'Pick the right success status for each method', 'Know HEAD and OPTIONS and when they appear', 'Model actions that don’t fit CRUD without inventing verbs in URLs'],
  met: ['Endpoints', 'Cacheable reads', 'Retry-safe calls', 'Surprises'],
  nodes: {
    cli: { x: 110, y: 240, l: 'Client', i: 'chat', w: 150, sub: 'mobile app' },
    get: { x: 420, y: 70, l: 'GET', i: 'eye', w: 170, sub: 'read' },
    post: { x: 420, y: 160, l: 'POST', i: 'sparkle', w: 170, sub: 'create / process' },
    put: { x: 420, y: 250, l: 'PUT', i: 'layers', w: 170, sub: 'replace' },
    patch: { x: 420, y: 340, l: 'PATCH', i: 'gear', w: 170, sub: 'partial update' },
    del: { x: 420, y: 430, l: 'DELETE', i: 'x', w: 170, sub: 'remove' },
    res: { x: 790, y: 250, l: '/v1/addresses/{id}', i: 'folder', w: 230, sub: 'one resource' },
    ex: { k: 'text', x: 790, y: 440, w: 330, l: 'EXAMPLE', t: 'POST /api/doAction\n{"action":"getAddress","id":9}' },
  },
  steps: [
    { tag: 'SETUP', n: 'One verb', h: 'An API where everything is POST',
      p: ['The first version of the app’s address book API was built in a hurry. Every operation is `POST /api/doAction` with a JSON body naming the action: `{"action":"getAddress","id":9}`, `{"action":"deleteAddress","id":9}`, `{"action":"updateAddress",…}`.', 'It works, in the sense that the app can do everything it needs. But nothing outside your own code can tell what any request does. To a browser, a CDN, a proxy, a retry library or a monitoring tool, every call looks identical: a POST that might change anything.', 'HTTP already has a vocabulary of verbs with agreed meanings. This lesson is about using it.'],
      c: ['key', 'An HTTP **method** tells everyone along the path what kind of operation a request is, not just your server.'],
      show: ['cli', 'post', 'ex'], o: { post: { s: 'bad', sub: 'everything' } }, f: [['cli', 'post', 'bad', 'all actions']], m: ['1', '!0%', '!none', '!many'] },
    { tag: 'PROBLEM', n: 'Lost meaning', h: 'Problem: one verb throws away HTTP’s guarantees',
      p: ['Because POST means "may change something", no cache will store a `getAddress` response, so every read goes to the server. A retry library can’t safely resend a failed call, because it can’t tell a harmless read from a payment. Browser prefetching, link checkers and API gateways all treat every call as dangerous.', 'Logs and metrics become useless too: 100% of traffic is "POST /api/doAction", so dashboards can’t show read vs write load or which operation is failing.', 'And every client developer has to read your documentation for every single action, because nothing follows a convention they already know.'],
      c: ['warn', 'Tunnelling all operations through POST (or GET) to one URL is an anti-pattern sometimes called "RPC over HTTP". It works, but it forfeits caching, safe retries and tooling.'],
      o: { ex: { s: 'bad' } }, d: ['- No caching of reads', '- No safe automatic retries', '- Opaque logs and metrics'], m: ['1', '!0%', '!none', '!many'] },
    { tag: 'SOLUTION', n: 'GET', h: 'GET: read a resource, change nothing',
      p: ['`GET /v1/addresses/9` returns the address. A GET must not change anything the client is responsible for: it is **safe**. Fetching it once, a hundred times or never leaves the server’s data the same (logging and counters are fine; they aren’t something the client asked for).', 'Because GET is safe, caches can store responses, browsers can prefetch, crawlers can follow links and clients can retry on any network error without fear. Success is `200 OK` with the resource in the body, or `404 Not Found` if it doesn’t exist.', 'GET requests should not have a body; many servers, proxies and libraries ignore or reject one. Put options in the query string.'],
      c: ['key', 'GET = read. Safe, idempotent, cacheable. If a GET changes data, something will eventually trigger it by accident.'],
      add: ['get', 'res'], o: { post: { s: '', sub: 'create / process' }, ex: { s: 'good', t: 'GET /v1/addresses/9\n→ 200 OK {"id":9,"label":"Home",…}' } }, f: [['cli', 'get', 'good'], ['get', 'res', 'good', 'read']], d: ['+ GET for reads'], m: ['2', '+70%', 'reads', 'fewer'] },
    { tag: 'SOLUTION', n: 'POST', h: 'POST: create a new resource (or process something)',
      p: ['`POST /v1/addresses` with a JSON body asks the server to create a new address **in the collection**. The server chooses the ID and answers `201 Created` with a `Location: /v1/addresses/10` header and the new resource in the body.', 'POST is the general-purpose "process this" method. It is neither safe nor idempotent: sending the same POST twice normally creates two addresses. That’s why double-tapping "Save" creates duplicates unless you design against it (module 10 covers idempotency keys).', 'POST is also the right method for operations that don’t map neatly onto a resource’s state, such as running a search with a huge body or triggering a computation.'],
      c: ['tip', 'POST to a **collection** (`/addresses`) to create a member. The response’s `Location` header tells the client where it lives.'],
      o: { post: { s: 'acc' }, ex: { t: 'POST /v1/addresses  {"label":"Office",…}\n→ 201 Created  Location: /v1/addresses/10' } }, f: [['cli', 'post', 'acc2'], ['post', 'res', 'acc2', 'create']], d: ['+ POST to collection creates; 201 + Location'], m: ['3', '70%', 'reads', 'fewer'] },
    { tag: 'SOLUTION', n: 'PUT', h: 'PUT: replace the whole resource',
      p: ['`PUT /v1/addresses/9` with a full address body means "make the resource at this URL exactly this". Whatever was there is replaced. Fields you leave out are not "unchanged"; they’re gone (or reset to defaults).', 'PUT is **idempotent**: sending the same PUT twice leaves the same result as sending it once. That makes it safe to retry after a timeout. Success is `200 OK` with the updated resource, or `204 No Content`. Some APIs also allow PUT to create a resource at a client-chosen URL (`201 Created`).', 'PUT works well when the client has the whole resource in hand, like a settings screen that saves every field at once.'],
      c: ['warn', 'A PUT with a partial body silently wipes the missing fields. If clients only send what changed, you want PATCH.'],
      add: ['put'], o: { post: { s: '' }, put: { s: 'acc' }, ex: { t: 'PUT /v1/addresses/9  {full address}\n→ 200 OK  (replaced, idempotent)' } }, f: [['cli', 'put', 'acc2'], ['put', 'res', 'good', 'replace']], d: ['+ PUT replaces at a known URL'], m: ['4', '70%', '+reads, PUT', 'fewer'] },
    { tag: 'SOLUTION', n: 'PATCH', h: 'PATCH: change only some fields',
      p: ['`PATCH /v1/addresses/9` with `{"landmark":"Opp. metro gate 2"}` updates just that field and leaves the rest alone. This matches how most apps edit things: one field at a time, without having to send (and possibly overwrite) everything else.', 'The body format matters. **JSON Merge Patch** (`application/merge-patch+json`) is the simple one: send the fields to change; `null` means remove. **JSON Patch** (`application/json-patch+json`) is a list of operations (`add`, `remove`, `replace`, `test`) for precise edits like changing one array element.', 'PATCH is not guaranteed idempotent. A merge patch that sets values usually is; an operation like "append to list" is not.'],
      c: ['tip', 'Pick one PATCH format, state it in the docs and the Content-Type, and stick to it across the whole API.'],
      add: ['patch'], o: { put: { s: '' }, patch: { s: 'acc' }, ex: { t: 'PATCH /v1/addresses/9\nContent-Type: application/merge-patch+json\n{"landmark":"Opp. metro gate 2"}  → 200 OK' } }, f: [['cli', 'patch', 'acc2'], ['patch', 'res', 'good', 'partial']], d: ['+ PATCH for partial updates (merge patch)'], m: ['5', '70%', 'reads, PUT', 'fewer'] },
    { tag: 'SOLUTION', n: 'DELETE', h: 'DELETE: remove the resource',
      p: ['`DELETE /v1/addresses/9` removes the address. Success is usually `204 No Content`; `200 OK` with a body is fine if you return something useful, and `202 Accepted` if deletion happens later.', 'DELETE is **idempotent** in effect: after one or ten deletes, the address is gone. The *response* may differ (the second call might get `404`), but the server’s state is the same, which is what idempotency is about. Many APIs return `204` for repeated deletes to make retries painless.', 'Many real systems **soft-delete** (mark as deleted, keep for audit or undo). That is an internal choice; to the client the resource should behave as gone.'],
      c: ['key', 'Idempotency is about the **state of the server**, not identical responses. A second DELETE returning 404 is still idempotent.'],
      add: ['del'], o: { patch: { s: '' }, del: { s: 'acc' }, ex: { t: 'DELETE /v1/addresses/9 → 204 No Content\nDELETE /v1/addresses/9 → 404 (or 204): state unchanged' } }, f: [['cli', 'del', 'acc2'], ['del', 'res', 'good', 'remove']], d: ['+ DELETE removes; 204'], m: ['5', '70%', '+GET, PUT, DELETE', 'few'] },
    { tag: 'CONCEPT', n: 'HEAD & OPTIONS', h: 'HEAD and OPTIONS: the quiet helpers',
      p: ['`HEAD` is GET without the body: same status and headers, no payload. Clients use it to check whether something exists, how big it is (`Content-Length`) or whether it changed (`ETag`) without downloading it. Frameworks usually implement it automatically for every GET route.', '`OPTIONS` asks what is allowed on a URL. You will mostly see it as the **CORS preflight** that browsers send before cross-origin requests with custom headers (module 8). The answer lists allowed methods and headers.', 'If a client uses a method a resource doesn’t support, the right answer is `405 Method Not Allowed` with an `Allow: GET, PATCH, DELETE` header, not a 404 or a 500.'],
      c: ['tip', 'Return `405` plus an `Allow` header for unsupported methods. It tells the developer exactly what they can do instead.'],
      o: { del: { s: '' }, ex: { s: '', t: 'POST /v1/addresses/9 → 405 Method Not Allowed\nAllow: GET, PUT, PATCH, DELETE' } }, f: [['cli', 'res', 'bad', 'POST on item']], m: ['5', '70%', 'GET, PUT, DELETE', 'few'] },
    { tag: 'CASE', n: 'Non-CRUD actions', h: 'Case: "cancel order" doesn’t fit CRUD',
      p: ['Orders can be cancelled. Tempting designs: `POST /cancelOrder?id=4411` (a verb in the URL) or `DELETE /orders/4411` (but the order must stay, with status *cancelled*, for refunds and history).', 'Two clean REST options. **Change state**: `PATCH /v1/orders/4411` with `{"status":"cancelled"}`, letting the server validate the transition. Or **model the action as a resource**: `POST /v1/orders/4411/cancellation` with a reason, which creates a cancellation record and returns `201`, or `409 Conflict` if the order has already been picked up.', 'The second style scales better for actions with their own data (reason, refund amount, who did it) and rules. Both keep nouns in URLs and verbs in methods.'],
      c: ['key', 'When an action doesn’t fit CRUD, make the **action itself** a resource (`/cancellation`, `/refunds`) and POST to create it.'],
      o: { res: { l: '/v1/orders/4411/cancellation', sub: 'action as resource' }, post: { s: 'good' }, ex: { s: 'good', t: 'POST /v1/orders/4411/cancellation {"reason":"late"}\n→ 201 Created  ·  or 409 if already picked up' } }, f: [['cli', 'post', 'good'], ['post', 'res', 'good', 'create cancellation']], d: ['- Verb-in-URL /cancelOrder', '+ Sub-resource for the action'], m: ['6', '70%', 'GET, PUT, DELETE', '+none'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: HTTP methods',
      table: [['Method', 'Meaning', 'Safe', 'Idempotent', 'Typical success'], ['GET', 'Read', 'Yes', 'Yes', '200'], ['POST', 'Create / process', 'No', 'No', '201 + Location'], ['PUT', 'Replace whole resource', 'No', 'Yes', '200 / 204'], ['PATCH', 'Partial update', 'No', 'Not guaranteed', '200'], ['DELETE', 'Remove', 'No', 'Yes', '204'], ['HEAD', 'GET without body', 'Yes', 'Yes', '200'], ['OPTIONS', 'What’s allowed (CORS)', 'Yes', 'Yes', '204']],
      c: ['tip', 'Nouns in the URL, verbs in the method. If your URL contains "get", "create" or "delete", reconsider.'],
      o: { res: { l: '/v1/addresses/{id}', sub: 'one resource' }, ex: { t: 'GET · POST · PUT · PATCH · DELETE on nouns' } }, f: [['get', 'res', 'good'], ['put', 'res', 'good'], ['patch', 'res', 'good'], ['del', 'res', 'good'], ['post', 'res', 'acc2']], m: ['+6', '+70%', '+GET, PUT, DELETE', '+none'] },
  ],
  code: { title: 'FASTAPI', src: `from fastapi import FastAPI, Response, HTTPException

app = FastAPI()

@app.get("/v1/addresses/{aid}")
def read(aid: int):
    return repo.get(aid) or not_found()

@app.post("/v1/addresses", status_code=201)
def create(body: AddressIn, response: Response):
    a = repo.create(body)
    response.headers["Location"] = f"/v1/addresses/{a.id}"
    return a

@app.put("/v1/addresses/{aid}")
def replace(aid: int, body: AddressIn):          # full body required
    return repo.replace(aid, body)

@app.patch("/v1/addresses/{aid}")
def update(aid: int, body: AddressPatch):        # all fields optional
    return repo.merge(aid, body.model_dump(exclude_unset=True))

@app.delete("/v1/addresses/{aid}", status_code=204)
def delete(aid: int):
    repo.delete(aid)                              # repeat deletes: still 204` },
  quiz: [
    ['A client sends PUT with only {"landmark": "…"}. What should happen under PUT semantics?', ['Only landmark changes', 'The resource is replaced, so missing fields are removed or defaulted', 'The server returns 405'], 1, 'PUT replaces; use PATCH for partial updates.'],
    ['Which status best fits a successful POST that created a resource?', ['200 OK', '201 Created with a Location header', '204 No Content'], 1, '201 + Location tells the client where the new resource is.'],
    ['Best REST design for cancelling an order that must remain in history?', ['DELETE /orders/4411', 'POST /orders/4411/cancellation', 'GET /cancelOrder?id=4411'], 1, 'Model the action as a sub-resource; GET must never change state.'],
  ],
},

'safe-idempotent': {
  min: 12,
  learn: ['Define safe and idempotent precisely', 'Classify each HTTP method', 'Explain why idempotency makes retries safe', 'Spot unsafe GETs and non-idempotent PUTs in real code', 'Know what proxies, browsers and SDKs do with these properties', 'Preview idempotency keys for safe POST retries'],
  met: ['Duplicate orders / day', 'Auto-retry safe', 'Unsafe GETs', 'User trust'],
  nodes: {
    user: { k: 'user', x: 90, y: 240, l: 'Customer', sub: 'flaky 4G', n: 1 },
    app: { x: 270, y: 240, l: 'App', i: 'chat', w: 140 },
    net: { x: 480, y: 240, l: 'Network', i: 'route', w: 150, sub: 'timeouts' },
    api: { x: 700, y: 240, l: 'Orders API', i: 'server', w: 170 },
    db: { k: 'db', x: 900, y: 240, l: 'Orders', i: 'db', w: 140, h: 70 },
    log: { k: 'text', x: 520, y: 430, w: 680, l: 'WHAT THE SERVER SAW', t: '' },
  },
  steps: [
    { tag: 'SETUP', n: 'The timeout', h: 'The request timed out. Did it work?',
      p: ['A customer taps "Place order" on a weak 4G connection. The app sends `POST /v1/orders`. Ten seconds pass, and the app gives up: timeout. Now the app has a problem it cannot solve by looking at its own state.', 'Maybe the request never reached the server. Maybe it reached the server, the order was created, and the *response* was lost on the way back. From the client’s side, those two cases look identical.', 'Whether it’s safe to just try again depends entirely on two properties of the request: is it **safe**, and is it **idempotent**?'],
      c: ['key', 'A timeout tells you nothing about whether the server did the work. Retrying is only safe if repeating the request can’t cause harm.'],
      show: ['user', 'app', 'net', 'api', 'db', 'log'], o: { net: { s: 'bad', badge: 'TIMEOUT' }, log: { t: 'POST /v1/orders → 201 (response lost)' } }, f: [['app', 'net', 'acc2', 'POST'], ['net', 'api', 'acc2'], ['api', 'db', 'good', 'insert'], ['api', 'net', 'bad', 'lost']], m: ['?', '?', '?', '?'] },
    { tag: 'CONCEPT', n: 'Safe', h: 'Safe: the request doesn’t change anything',
      p: ['A method is **safe** if the client isn’t asking for any state change: it’s read-only from the client’s point of view. `GET`, `HEAD` and `OPTIONS` are safe.', '"Safe" doesn’t mean nothing at all happens on the server. Writing an access log, bumping a view counter or warming a cache is fine, because the client didn’t request it and isn’t responsible for it. What a safe request must never do is delete, create, pay, send email or anything else the user would care about.', 'Safe requests can be made freely: prefetched by browsers, followed by crawlers, retried by anyone, cached by everyone.'],
      c: ['key', 'Safe ⇒ read-only (from the client’s view). GET, HEAD, OPTIONS.'],
      o: { net: { s: '', badge: null }, log: { t: 'GET /v1/orders/4411 ×3 → nothing changed, safe to repeat' } }, f: [['app', 'net', 'good', 'GET'], ['net', 'api', 'good'], ['api', 'db', 'dim', 'read']], m: ['0', 'GET', '0', 'ok'] },
    { tag: 'CONCEPT', n: 'Idempotent', h: 'Idempotent: doing it twice = doing it once',
      p: ['A method is **idempotent** if making the same request several times has the same effect on the server as making it once. `PUT /v1/addresses/9 {…}` is idempotent: the address ends up the same however many times it’s sent. `DELETE /v1/addresses/9` is idempotent: once it’s gone, it stays gone.', 'Every safe method is idempotent (doing nothing twice is still nothing). `PUT` and `DELETE` are idempotent but not safe. `POST` is neither, and `PATCH` isn’t guaranteed to be.', 'Remember: idempotency is about server **state**, not identical responses. The first DELETE might return `204` and the second `404`; that’s fine.'],
      c: ['tip', 'Mathematically: f(f(x)) = f(x). "Set the price to ₹250" is idempotent; "add ₹10 to the price" is not.'],
      table: [['Method', 'Safe', 'Idempotent'], ['GET / HEAD / OPTIONS', 'Yes', 'Yes'], ['PUT', 'No', 'Yes'], ['DELETE', 'No', 'Yes'], ['POST', 'No', 'No'], ['PATCH', 'No', 'Depends on the patch']],
      o: { log: { t: 'PUT /v1/addresses/9 ×3 → same final address\nDELETE /v1/addresses/9 ×2 → gone (204, then 404)' } }, m: ['0', 'GET, PUT, DELETE', '0', 'ok'] },
    { tag: 'PROBLEM', n: 'Retrying POST', h: 'Problem: retrying a POST creates duplicates',
      p: ['Back to our timeout. The app’s HTTP library has "retry on failure" switched on, so it resends `POST /v1/orders`. The first request did succeed, so now there are **two orders**. The restaurant cooks two biryanis, and the customer is charged twice.', 'With thousands of customers on mobile networks, this isn’t rare: a small percentage of timeouts per day becomes dozens of duplicate orders and angry support tickets. Disabling retries entirely is no better: then real failures just show an error and users tap again manually, with exactly the same result.', 'This is the single most common, and most expensive, consequence of ignoring idempotency.'],
      c: ['warn', 'Never automatically retry a non-idempotent request (POST, most PATCHes) unless the API gives you a way to make it idempotent.'],
      o: { net: { s: 'bad', badge: 'RETRY' }, db: { s: 'bad', badge: '2 ORDERS' }, log: { s: 'bad', t: 'POST /v1/orders → 201 #4411 (response lost)\nPOST /v1/orders → 201 #4412  ← duplicate, charged twice' } }, f: [['app', 'net', 'bad', 'retry POST'], ['net', 'api', 'bad'], ['api', 'db', 'bad', 'insert again']], d: ['- Blind retry of POST → duplicate order'], m: ['!38', '!POST retried', '0', '!low'] },
    { tag: 'CONCEPT', n: 'Who relies on it', h: 'Who relies on these properties',
      p: ['It isn’t only your app. **Browsers** may silently retry idempotent requests when a connection drops, and will warn before resubmitting a POST form. **HTTP client libraries** and SDKs often retry GET, PUT and DELETE automatically on connection errors, but not POST.', '**Proxies, load balancers and service meshes** can retry idempotent requests against another server when one fails. **Caches** store responses to safe methods. **Crawlers, link previews and security scanners** happily send GETs to every URL they find.', 'All of this infrastructure trusts that you used methods honestly. If you didn’t, it will do damage on your behalf.'],
      c: ['tip', 'Configure server-side retries (gateways, meshes) to retry only idempotent methods by default. Most do; check yours.'],
      o: { net: { s: '', badge: null }, db: { s: '', badge: null }, log: { s: '', t: 'browser · SDK · proxy · mesh · cache · crawler  ← all trust method semantics' } }, m: ['38', 'GET, PUT, DELETE', '0', 'low'] },
    { tag: 'CASE', n: 'Unsafe GET', h: 'Case: the GET that deleted things',
      p: ['An admin page had links like `GET /v1/admin/coupons/77/delete`. It worked in testing. Then someone pasted the admin page into a chat tool, which fetched every link to build previews. Several coupons quietly disappeared.', 'Variants of this story have happened with browser prefetching, search crawlers indexing internal pages, and "unsubscribe" or "confirm" links in emails that corporate link scanners click automatically.', 'The fix: state changes use POST, PATCH or DELETE, never GET. Email links should open a page that performs the action with a POST after the user clicks a button.'],
      c: ['warn', 'Never change state on GET. Anything that can be linked will eventually be fetched by a machine.'],
      o: { user: { l: 'Link preview bot' }, app: { l: 'Chat tool' }, api: { s: 'bad', badge: 'UNSAFE GET' }, log: { s: 'bad', t: 'GET /v1/admin/coupons/77/delete  ← fetched by preview bot ✗' } }, f: [['app', 'api', 'bad', 'GET …/delete'], ['api', 'db', 'bad', 'delete']], d: ['- State change on GET'], m: ['38', 'GET, PUT, DELETE', '!3', 'low'] },
    { tag: 'SOLUTION', n: 'Design for retries', h: 'Solution: make writes idempotent where you can',
      p: ['Prefer idempotent designs for updates: `PUT` or a "set" style `PATCH` (`{"status":"cancelled"}`) rather than "increment" operations. Setting a value is naturally repeatable; adding to it is not.', 'Let clients choose IDs where that’s reasonable: `PUT /v1/carts/{client-generated-uuid}` is idempotent creation. For flows where POST is the natural fit, the standard tool is an **idempotency key**: the client sends a unique `Idempotency-Key` header, and the server remembers the result for that key and returns it again on a retry instead of doing the work twice.', 'Module 10 builds idempotency keys properly, including storage, expiry and concurrent duplicates.'],
      c: ['key', 'Design operations so a retry is harmless. That one decision removes a whole class of production incidents.'],
      o: { user: { l: 'Customer' }, app: { l: 'App' }, api: { s: 'good', badge: 'IDEMPOTENT' }, db: { s: 'good' }, log: { s: 'good', t: 'POST /v1/orders  Idempotency-Key: 9b1e… → 201 #4411\nPOST /v1/orders  Idempotency-Key: 9b1e… → 201 #4411 (replayed)' } }, f: [['app', 'net', 'acc2', 'retry + same key'], ['net', 'api', 'acc2'], ['api', 'db', 'dim', 'no 2nd insert']], d: ['+ Set-style updates instead of increments', '+ Idempotency-Key on POST'], m: ['+0', '+all writes', '+0', '+high'] },
    { tag: 'TRADE-OFF', n: 'PATCH nuance', h: 'Trade-off: the grey areas',
      p: ['`PATCH` with JSON Merge Patch (`{"landmark":"…"}`) is effectively idempotent; a JSON Patch `add` to an array is not. If your PATCH operations include increments or appends, document that they aren’t safe to retry.', '`DELETE` on a resource that is immediately re-created by someone else is idempotent per request, but a delayed retry can delete the *new* one. Conditional requests (`If-Match` with an ETag, module 9) solve this kind of race.', 'And idempotent doesn’t mean free: retries still cost load. Clients should retry with backoff and limits, not in a tight loop.'],
      c: ['tip', 'For each write endpoint, write down: is a retry harmless? If not, how does the client make it safe? Put the answer in the docs.'],
      table: [['Operation', 'Retry-safe?', 'How to make it safe'], ['PATCH {"status":"cancelled"}', 'Yes', 'Already a "set"'], ['PATCH op: add item', 'No', 'Idempotency key or set full list'], ['POST /orders', 'No', 'Idempotency-Key header'], ['DELETE /addresses/9', 'Yes', 'If-Match against races']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: safe & idempotent',
      table: [['Property', 'Means', 'Methods', 'Lets you…'], ['Safe', 'No requested state change', 'GET, HEAD, OPTIONS', 'Cache, prefetch, retry freely'], ['Idempotent', 'Repeats = one effect', 'Safe ones + PUT, DELETE', 'Retry after timeouts'], ['Neither', 'Each call may add effects', 'POST (PATCH sometimes)', 'Retry only with idempotency keys']],
      c: ['key', 'Use methods honestly and the whole web’s infrastructure works for you; lie, and it works against you.'],
      o: { log: { s: 'good', t: 'GET: retry freely · PUT/DELETE: retry after timeout · POST: retry with Idempotency-Key' } }, f: [['app', 'net', 'good'], ['net', 'api', 'good'], ['api', 'db', 'good']], m: ['+0', '+all writes', '+0', '+high'] },
  ],
  code: { title: 'PYTHON CLIENT', src: `import httpx, uuid, time

def place_order(client: httpx.Client, body: dict):
    key = str(uuid.uuid4())                 # same key for every retry of THIS order
    for attempt in range(4):
        try:
            r = client.post("/v1/orders", json=body,
                            headers={"Idempotency-Key": key}, timeout=10)
            if r.status_code < 500:
                return r
        except httpx.TransportError:
            pass                            # timeout / connection reset: unknown outcome
        time.sleep(0.5 * 2 ** attempt)      # back off before retrying
    raise RuntimeError("order failed after retries")` },
  quiz: [
    ['Which methods are idempotent but not safe?', ['GET and HEAD', 'PUT and DELETE', 'POST and PATCH'], 1, 'They change state, but repeating them has the same effect.'],
    ['A second DELETE of the same resource returns 404. Is DELETE still idempotent?', ['No, the response changed', 'Yes, the server state is the same after one or many calls', 'Only if it returns 204'], 1, 'Idempotency is about state, not identical responses.'],
    ['Why is GET /coupons/77/delete dangerous?', ['GET is slow', 'Crawlers, previews and prefetchers fetch links freely, triggering the deletion', 'URLs can’t contain the word delete'], 1, 'GET must be safe; machines follow links.'],
  ],
},

'status-codes': {
  min: 12,
  learn: ['Read the five status code families', 'Choose between 200, 201, 202 and 204', 'Use redirects (301, 302, 304, 307, 308) correctly', 'Tell client errors (4xx) from server errors (5xx)', 'Explain why "200 with an error body" breaks clients and monitoring', 'Pick a small, consistent set of codes for your API'],
  met: ['Codes in use', 'Client can branch', 'Alerts accurate', 'Retry correct'],
  nodes: {
    cli: { x: 110, y: 240, l: 'Client', i: 'chat', w: 150 },
    api: { x: 380, y: 240, l: 'Orders API', i: 'server', w: 170 },
    s2: { x: 700, y: 70, l: '2xx Success', i: 'check', w: 200, sub: 'it worked' },
    s3: { x: 700, y: 160, l: '3xx Redirection', i: 'route', w: 200, sub: 'look elsewhere' },
    s4: { x: 700, y: 250, l: '4xx Client error', i: 'x', w: 200, sub: 'fix your request' },
    s5: { x: 700, y: 340, l: '5xx Server error', i: 'bolt', w: 200, sub: 'our fault' },
    mon: { x: 700, y: 440, l: 'Monitoring', i: 'chart', w: 200, sub: 'alerts on 5xx' },
    ex: { k: 'text', x: 280, y: 440, w: 420, l: 'RESPONSE', t: 'HTTP/1.1 200 OK\n{"success":false,"error":"Payment declined"}' },
  },
  steps: [
    { tag: 'SETUP', n: 'Always 200', h: 'An API that always says 200 OK',
      p: ['The legacy payments endpoint returns `200 OK` for everything, and puts the real outcome in the body: `{"success":false,"error":"Payment declined"}`, or `{"success":false,"error":"Internal error"}`.', 'Every client must parse every body and string-match error messages to find out what happened. Worse, all the generic tooling that reads status codes (monitoring, load balancers, retry logic, caches) believes everything is fine.', 'HTTP gives you a three-digit code precisely so that programs can tell outcomes apart without understanding your body format.'],
      c: ['key', 'The **status code** is the machine-readable outcome. The body explains details; it should never contradict the code.'],
      show: ['cli', 'api', 'ex', 'mon'], o: { ex: { s: 'bad' }, mon: { s: 'bad', badge: 'ALL GREEN?' } }, f: [['cli', 'api', 'acc2'], ['api', 'cli', 'bad', '200 (but failed)']], m: ['!1', '!no', '!no', '!no'] },
    { tag: 'PROBLEM', n: 'Blind tooling', h: 'Problem: the outage nobody saw',
      p: ['One evening the payment provider’s connection breaks and every payment fails with an internal error. The API keeps returning `200`. Dashboards show 100% success; no alert fires. Support learns about it from angry customers 40 minutes later.', 'Meanwhile the app’s retry logic, which retries 5xx responses, never retries because it never sees one. A CDN in front cached a few of those `200` error responses, serving "Internal error" to people whose payments would now work.', 'Every layer that could have helped was blinded by one wrong number.'],
      c: ['warn', 'Returning 200 for failures hides outages from monitoring, breaks retries and can get errors cached.'],
      o: { mon: { s: 'bad', badge: '0 ALERTS' }, api: { s: 'bad', badge: 'FAILING' } }, d: ['- 40 minutes undetected outage', '- Retries never triggered', '- Error responses cached'], m: ['1', 'no', '!no', '!no'] },
    { tag: 'CONCEPT', n: 'Families', h: 'Five families, decided by the first digit',
      p: ['**1xx informational** (rare in APIs; `100 Continue`, `103 Early Hints`). **2xx success**: the request worked. **3xx redirection**: the client needs to look somewhere else or use its cached copy. **4xx client error**: the request was wrong, and sending it again unchanged won’t help. **5xx server error**: the request may have been fine, but the server failed.', 'Clients that don’t recognise a specific code must treat it like the `x00` of its family. A client that has never heard of `422` still knows it is a client error. That’s why the families matter more than memorising every code.', 'The 4xx/5xx split is the most important line in HTTP: it says **whose fault** it was, which decides whether to retry, whom to alert, and what to show the user.'],
      c: ['key', '4xx = "you need to change something". 5xx = "we broke; maybe try again later".'],
      add: ['s2', 's3', 's4', 's5'], o: { api: { s: '', badge: null }, mon: { s: '', badge: null }, ex: { s: '' } }, f: [['api', 's2', 'good'], ['api', 's3', 'acc2'], ['api', 's4', 'acc2'], ['api', 's5', 'bad']], m: ['5 families', 'yes', '—', '—'] },
    { tag: 'SOLUTION', n: '2xx', h: '2xx: which success?',
      p: ['`200 OK`: success with a body (GET, most PATCH/PUT). `201 Created`: a new resource exists; include `Location`. `202 Accepted`: request accepted but work will happen later (a report generating, a refund queued); return a link to check status. `204 No Content`: success, nothing to return (DELETE, some PUTs).', 'Picking precisely helps clients. A `201` tells the app it can navigate to the new order; a `202` tells it to show "processing" and poll; a `204` tells it not to try parsing a body.', '`206 Partial Content` appears with range requests for large downloads; most JSON APIs never need it.'],
      c: ['tip', 'Don’t return `200` with an empty body for DELETE; use `204`. Don’t return `201` without a `Location` header.'],
      o: { s2: { s: 'good' }, ex: { s: 'good', t: 'POST /v1/orders → 201 Created + Location\nPOST /v1/reports → 202 Accepted + /v1/jobs/77\nDELETE /v1/addresses/9 → 204 No Content' } }, f: [['api', 's2', 'good', '200 · 201 · 202 · 204']], d: ['+ 201 / 202 / 204 used precisely'], m: ['4', '+yes', 'partly', 'partly'] },
    { tag: 'CONCEPT', n: '3xx', h: '3xx: redirects and "use your cache"',
      p: ['`301 Moved Permanently` and `308 Permanent Redirect`: the resource has a new URL forever; clients should update bookmarks. `302 Found` and `307 Temporary Redirect`: go there this time. The difference between the pairs: with **307/308 the method and body must be kept**, while old clients may turn a redirected POST into a GET after 301/302. For APIs, prefer 307 and 308.', '`304 Not Modified` isn’t really a redirect: it answers a conditional GET with "your cached copy is still good" and no body (module 9).', 'APIs use redirects sparingly: moving endpoints, canonicalising URLs (`/v1/Orders` → `/v1/orders`), or pointing to a pre-signed download URL.'],
      c: ['warn', 'Many HTTP clients don’t follow redirects for POST, or drop the `Authorization` header when redirecting to another host. Don’t rely on redirects for writes.'],
      o: { s2: { s: '' }, s3: { s: 'acc' }, ex: { s: '', t: 'GET /v1/menu/42 → 308 Location: /v1/restaurants/42/menu\nGET /v1/orders/4411 (If-None-Match) → 304 Not Modified' } }, f: [['api', 's3', 'acc2', '301/308 · 302/307 · 304']], m: ['5', 'yes', 'partly', 'partly'] },
    { tag: 'SOLUTION', n: '4xx vs 5xx', h: '4xx vs 5xx: whose fault is it?',
      p: ['A declined card is not a server failure; it’s an expected business outcome the client must handle: `402 Payment Required` is sometimes used, but many APIs use `422` or `409` with a clear error code. A malformed body is `400`; a missing token `401`; insufficient permission `403`; unknown resource `404` (the next lesson goes through all of them).', 'A crash, a timeout to the database, or the payment provider being down is **5xx**: `500 Internal Server Error` for bugs, `502 Bad Gateway` when an upstream returned garbage, `503 Service Unavailable` for overload or maintenance (ideally with `Retry-After`), `504 Gateway Timeout` when an upstream was too slow.', 'Now monitoring can alert on the 5xx rate, clients can retry 503s with backoff and never retry 400s, and dashboards show real health.'],
      c: ['key', 'Alert on 5xx; track 4xx as a client experience signal. A sudden 4xx spike usually means a client release or a contract change broke something.'],
      o: { s3: { s: '' }, s4: { s: 'acc' }, s5: { s: 'bad' }, mon: { s: 'good', badge: 'ALERT ON 5xx' }, ex: { s: 'good', t: 'card declined → 422 {"code":"card_declined"}\nprovider down → 503 Retry-After: 30' } }, f: [['api', 's4', 'acc2', 'declined → 422'], ['api', 's5', 'bad', 'provider down → 503'], ['s5', 'mon', 'bad', 'page on-call']], d: ['+ Business failures → 4xx', '+ Server failures → 5xx', '+ Alerts on 5xx rate'], m: ['8', 'yes', '+yes', '+yes'] },
    { tag: 'CASE', n: 'Retry rules', h: 'Case: the client’s retry policy',
      p: ['With honest codes, the mobile team writes a simple, generic retry policy: retry on network errors, `502`, `503` and `504` with exponential backoff, respect `Retry-After`, and retry `429 Too Many Requests` after the indicated delay. Never retry other 4xx: the request itself must change.', 'For `500` they retry once at most, and only for idempotent requests (or POSTs with an idempotency key), because a 500 can happen after the work was done.', 'This policy works for every endpoint, present and future, because it depends only on the status code contract, not on parsing each endpoint’s body.'],
      c: ['tip', 'Status codes let clients write **one** error-handling layer instead of one per endpoint.'],
      table: [['Status', 'Retry?', 'User sees'], ['400 / 422', 'No: fix input', 'Field error message'], ['401', 'Refresh token once, then sign in', 'Sign-in screen'], ['403 / 404', 'No', '"Not allowed" / "Not found"'], ['409', 'No: reload and decide', 'Conflict message'], ['429', 'Yes, after Retry-After', 'Brief wait'], ['500', 'Once if idempotent', 'Generic error'], ['502 / 503 / 504', 'Yes, with backoff', '"Trying again…"']],
      o: { mon: { badge: null } }, m: ['8', 'yes', 'yes', '+yes'] },
    { tag: 'TRADE-OFF', n: 'How many codes', h: 'Trade-off: how many codes should you use?',
      p: ['HTTP defines dozens of codes. Using too few (only 200 and 500) hides meaning; using exotic ones (`418`, `451`, `507`) confuses client developers and some proxies.', 'A practical API uses about a dozen: 200, 201, 202, 204, 301/308, 304, 400, 401, 403, 404, 409, 422, 429, 500, 502, 503, 504. Pair the code with a consistent error body containing a machine-readable error `code` for fine-grained cases (module 5’s Problem Details).', 'The status code answers "what kind of outcome"; the error code in the body answers "exactly which one" (`card_declined` vs `card_expired`).'],
      c: ['tip', 'Document the codes each endpoint can return. OpenAPI makes this part of the contract.'],
      o: { ex: { t: '422 Unprocessable Content\n{"type":".../card-declined","code":"card_declined","title":"Card declined"}' } }, m: ['~12', 'yes', 'yes', 'yes'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: status code families',
      table: [['Family', 'Meaning', 'Common codes'], ['2xx', 'Success', '200, 201 (+Location), 202, 204'], ['3xx', 'Redirect / use cache', '301/308 permanent, 302/307 temporary, 304'], ['4xx', 'Client must change request', '400, 401, 403, 404, 409, 422, 429'], ['5xx', 'Server failed; maybe retry', '500, 502, 503 (+Retry-After), 504']],
      c: ['key', 'Never send 200 for a failure. The code drives retries, alerts, caches and client logic.'],
      o: { s2: { s: 'good' }, s3: { s: '' }, s4: { s: '' }, s5: { s: '' }, mon: { s: 'good' }, ex: { s: 'good', t: 'honest status · consistent error body · documented per endpoint' } }, f: [['api', 's2', 'good'], ['api', 's3', 'acc2'], ['api', 's4', 'acc2'], ['api', 's5', 'bad'], ['s5', 'mon', 'acc2']], m: ['+~12', '+yes', '+yes', '+yes'] },
  ],
  code: { title: 'EXPRESS', src: `app.post('/v1/payments', async (req, res) => {
  try {
    const p = await provider.charge(req.body);
    res.status(201).location(\`/v1/payments/\${p.id}\`).json(p);
  } catch (e) {
    if (e.code === 'card_declined')
      return res.status(422).json({ type: '/errors/card-declined', title: 'Card declined', code: e.code });
    if (e.code === 'provider_unavailable')
      return res.status(503).set('Retry-After', '30').json({ title: 'Payments temporarily unavailable' });
    console.error(e);                       // a real bug: let monitoring see a 500
    res.status(500).json({ title: 'Internal error', request_id: req.id });
  }
});` },
  quiz: [
    ['Why is "200 OK" with {"success": false} harmful?', ['It wastes bytes', 'Monitoring, retries and caches all believe the request succeeded', 'Clients can’t parse it'], 1, 'Generic tooling reads the status code, not your body.'],
    ['Which redirect codes guarantee the method and body are kept?', ['301 and 302', '307 and 308', '304 and 303'], 1, '301/302 may turn POST into GET in older clients.'],
    ['The payment provider is down. Best response?', ['400 Bad Request', '503 Service Unavailable with Retry-After', '200 with an error message'], 1, 'Server-side failure, temporary, retryable.'],
  ],
},

'client-errors': {
  min: 13,
  learn: ['Choose correctly between 400, 401, 403, 404, 405, 409, 410, 415, 422 and 429', 'Explain 401 (who are you?) vs 403 (you can’t do this)', 'Decide when to return 404 instead of 403 to avoid leaking existence', 'Use 409 for state conflicts and 422 for valid-but-wrong input', 'Send Retry-After with 429', 'Give every 4xx an actionable error body'],
  met: ['Support tickets / wk', 'Self-serve fixes', 'Info leaked', 'Correct codes'],
  nodes: {
    dev: { k: 'user', x: 90, y: 240, l: 'Partner developer', n: 1 },
    api: { x: 330, y: 240, l: 'Orders API', i: 'server', w: 170 },
    e400: { x: 620, y: 50, h: 56, l: '400 Bad Request', i: 'x', w: 210, sub: 'malformed' },
    e401: { x: 620, y: 120, h: 56, l: '401 Unauthorized', i: 'key', w: 210, sub: 'who are you?' },
    e403: { x: 620, y: 190, h: 56, l: '403 Forbidden', i: 'lock', w: 210, sub: 'not allowed' },
    e404: { x: 620, y: 260, h: 56, l: '404 Not Found', i: 'search', w: 210, sub: 'no such thing' },
    e409: { x: 620, y: 330, h: 56, l: '409 Conflict', i: 'scale', w: 210, sub: 'state clash' },
    e422: { x: 620, y: 400, h: 56, l: '422 Unprocessable', i: 'filter', w: 210, sub: 'valid JSON, bad values' },
    e429: { x: 620, y: 470, h: 56, l: '429 Too Many', i: 'clock', w: 210, sub: 'slow down' },
    body: { k: 'text', x: 880, y: 260, w: 220, l: 'BODY', t: '400\n{"error":"Bad request"}' },
  },
  steps: [
    { tag: 'SETUP', n: 'Everything 400', h: 'Every mistake gets the same 400',
      p: ['The Orders API answers every client mistake with `400 Bad Request` and `{"error":"Bad request"}`. Expired token? 400. Order belongs to someone else? 400. Restaurant closed? 400. Too many requests? 400.', 'Partner developers can’t tell what to fix, so they email support. Support has to dig through logs for each ticket. The team receives around 60 integration tickets a week, most of which the response could have answered.', 'The 4xx range exists so the response itself can say what kind of mistake happened. Let’s go through the codes that matter.'],
      c: ['key', 'A good 4xx answers two questions: **what kind of problem** (status code) and **exactly what to fix** (error body).'],
      show: ['dev', 'api', 'e400', 'body'], o: { e400: { s: 'bad', sub: 'for everything' }, body: { s: 'bad' } }, f: [['dev', 'api', 'acc2'], ['api', 'e400', 'bad', 'always']], m: ['!60', '!5%', '—', '!1 code'] },
    { tag: 'SOLUTION', n: '400 & 415', h: '400: the request itself is malformed',
      p: ['`400 Bad Request` is for requests the server can’t even understand: invalid JSON syntax, a required header missing, a query parameter that isn’t a number. The client sent something broken.', 'A close relative is `415 Unsupported Media Type`: the body format isn’t one the endpoint accepts (sending form data or XML to a JSON endpoint). And `406 Not Acceptable` means the client’s `Accept` header asks for a format the server can’t produce.', 'Always say what was wrong: `{"code":"invalid_json","detail":"Unexpected token } at position 41"}`.'],
      c: ['tip', 'Use 400 for "I can’t parse this". Use 422 (below) for "I parsed it, but the values don’t make sense".'],
      o: { e400: { s: 'acc', sub: 'malformed' }, body: { s: '', t: '400 {"code":"invalid_json",\n "detail":"Unexpected } at 41"}' } }, f: [['api', 'e400', 'acc2', 'bad JSON']], d: ['~ 400 only for malformed requests'], m: ['60', '5%', '—', '2'] },
    { tag: 'SOLUTION', n: '401 vs 403', h: '401 vs 403: who are you vs. what may you do',
      p: ['`401 Unauthorized` (badly named; it means **unauthenticated**): no credentials, or the token is expired or invalid. The fix is to authenticate: refresh the token or sign in again. The response should include a `WWW-Authenticate` header naming the scheme (`Bearer error="invalid_token"`).', '`403 Forbidden`: we know exactly who you are, and you still aren’t allowed. A restaurant staff account trying to issue refunds, or an API key without the `orders:write` scope. Signing in again won’t help; the account needs different permissions.', 'Getting this right matters to clients: on 401 the app refreshes its token automatically; on 403 it shows "you don’t have access" and does *not* loop trying to re-authenticate.'],
      c: ['key', '401 = "who are you?" (authenticate). 403 = "I know who you are; no." (authorization).'],
      add: ['e401', 'e403'], o: { e400: { s: '' }, e401: { s: 'acc' }, e403: { s: 'acc' }, body: { t: '401 WWW-Authenticate: Bearer error="invalid_token"\n403 {"code":"missing_scope","required":"refunds:write"}' } }, f: [['api', 'e401', 'acc2', 'expired token'], ['api', 'e403', 'acc2', 'missing scope']], d: ['+ 401 with WWW-Authenticate', '+ 403 names the missing permission'], m: ['48', '25%', '—', '4'] },
    { tag: 'SOLUTION', n: '404 & 410', h: '404 Not Found, and when to use it to hide things',
      p: ['`404 Not Found`: there’s no resource at this URL. Unknown order ID, typo in the path, a deleted address. `410 Gone` is a stronger signal that something existed and was removed permanently (useful for retired API versions).', 'An important security subtlety: if user A asks for user B’s order `/v1/orders/4412`, returning `403` confirms that order 4412 *exists*. For resources where existence itself is sensitive, return **404** for "exists but not yours", exactly as if it didn’t exist. GitHub does this for private repositories.', 'Whichever you choose, apply it consistently, and never let the timing or error body differ in a way that leaks the difference.'],
      c: ['warn', 'For other users’ private resources, prefer 404 over 403 so attackers can’t enumerate which IDs exist.'],
      add: ['e404'], o: { e401: { s: '' }, e403: { s: '' }, e404: { s: 'acc' }, body: { t: 'GET /v1/orders/4412 (someone else’s)\n→ 404 {"code":"order_not_found"}' } }, f: [['api', 'e404', 'acc2', 'missing or not yours']], d: ['+ 404 for not-found and not-yours'], m: ['40', '40%', '+none', '5'] },
    { tag: 'SOLUTION', n: '409', h: '409 Conflict: the resource’s state says no',
      p: ['`409 Conflict` means the request is valid in itself but conflicts with the **current state** of the resource. Cancelling an order that’s already picked up. Creating a user with an email that’s already registered. Updating an address with an old ETag after someone else changed it (`412 Precondition Failed` is the more exact code when `If-Match` was used).', 'The key test: the same request might succeed at a different time or after the client refreshes. The client should usually reload the resource, show the user what changed, and let them decide.', 'Include enough in the body to act: the current state and what transition was attempted.'],
      c: ['tip', '409 = "valid, but not now / not in this state". Include the current state in the error body.'],
      add: ['e409'], o: { e404: { s: '' }, e409: { s: 'acc' }, body: { t: 'POST /v1/orders/4411/cancellation\n→ 409 {"code":"order_already_picked_up",\n        "status":"out_for_delivery"}' } }, f: [['api', 'e409', 'acc2', 'state conflict']], d: ['+ 409 with current state'], m: ['31', '55%', 'none', '6'] },
    { tag: 'SOLUTION', n: '422', h: '422: well-formed, but the values are wrong',
      p: ['`422 Unprocessable Content`: the JSON parsed fine and has the right shape, but the values fail validation: quantity is `0`, the delivery time is in the past, the pincode isn’t one the restaurant delivers to.', 'This is where per-field errors shine. Return a list: `{"errors":[{"field":"items[0].qty","code":"min","detail":"must be at least 1"}]}`. The app can highlight the exact field, and a partner developer can fix their code in one try.', 'Some APIs use 400 for all validation errors. That’s acceptable if done consistently; what matters is the structured body. Many frameworks (FastAPI included) use 422 by default.'],
      c: ['key', 'Return **all** validation errors at once, each with a field path and a machine-readable code.'],
      add: ['e422'], o: { e409: { s: '' }, e422: { s: 'acc' }, body: { t: '422 {"errors":[\n {"field":"items[0].qty","code":"min"},\n {"field":"deliver_at","code":"in_past"}]}' } }, f: [['api', 'e422', 'acc2', 'field errors']], d: ['+ 422 with per-field errors'], m: ['18', '75%', 'none', '7'] },
    { tag: 'SOLUTION', n: '429', h: '429 Too Many Requests: slow down',
      p: ['`429 Too Many Requests`: the client exceeded a rate limit. It must include `Retry-After` (seconds, or a date) so well-behaved clients know exactly how long to wait. Many APIs also send rate-limit headers on every response (`RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`) so clients can slow down *before* hitting the limit.', 'Unlike most 4xx, a 429 is retryable as-is, just later. That’s why the retry policy in the previous lesson treats it specially.', 'Don’t use 503 for per-client limits: 503 says the whole service is unhealthy, which triggers the wrong alerts and the wrong client behaviour.'],
      c: ['tip', 'Always pair 429 with `Retry-After`. Without it, clients guess, and guessing usually means retrying too soon.'],
      add: ['e429'], o: { e422: { s: '' }, e429: { s: 'acc' }, body: { t: '429 Retry-After: 20\nRateLimit-Remaining: 0\n{"code":"rate_limited"}' } }, f: [['api', 'e429', 'acc2', 'over limit']], d: ['+ 429 with Retry-After'], m: ['14', '80%', 'none', '8'] },
    { tag: 'CASE', n: 'Decision guide', h: 'Case: classifying real partner mistakes',
      p: ['The team reviews last week’s tickets and maps each to a code. Unparseable JSON from a hand-built string → 400. Token expired after one hour → 401. Restaurant POS key without the `menu:write` scope → 403. Polling an order ID from a different restaurant → 404. Marking an order "ready" twice → 409. A price of `-20` → 422. A tight polling loop → 429.', 'After the change, each response points to the fix, and the docs list every error `code` with an example. Ticket volume falls from 60 to about 12 a week; most remaining tickets are genuine feature questions.', 'Error design is a support-cost decision as much as a technical one.'],
      c: ['tip', 'Ask of each error: "Could a developer fix this from the response alone?" If not, improve the body.'],
      table: [['Situation', 'Code'], ['Can’t parse body / bad param type', '400'], ['No or invalid credentials', '401'], ['Authenticated, lacks permission', '403'], ['Doesn’t exist, or not yours (sensitive)', '404'], ['Method not supported on this URL', '405 + Allow'], ['Conflicts with current state', '409 (412 with If-Match)'], ['Wrong body format', '415'], ['Parsed, but values invalid', '422'], ['Rate limited', '429 + Retry-After']],
      o: { e429: { s: '' }, dev: { l: 'Partner developer', sub: 'self-serve' } }, f: [['api', 'e400', 'acc2'], ['api', 'e401', 'acc2'], ['api', 'e403', 'acc2'], ['api', 'e404', 'acc2'], ['api', 'e409', 'acc2'], ['api', 'e422', 'acc2'], ['api', 'e429', 'acc2']], m: ['+12', '+80%', '+none', '+9'] },
    { tag: 'TRADE-OFF', n: 'Detail vs leakage', h: 'Trade-off: helpful errors vs. leaking internals',
      p: ['Errors should be specific about **what the client did**, never about **how the server works**. "items[0].qty must be ≥ 1" is great. A stack trace, an SQL error message, an internal hostname or "user exists but password wrong" is a gift to attackers.', 'Login and password-reset endpoints are the classic case: respond identically whether or not the account exists, or attackers can harvest valid emails.', 'Keep a request ID in every error body so support can find full details in internal logs without exposing them.'],
      c: ['warn', 'Never return stack traces, SQL errors or internal hostnames in API errors. Log them; return a request ID.'],
      o: { body: { s: 'good', t: '{"code":"invalid_credentials",\n "detail":"Email or password is incorrect",\n "request_id":"7f3a9c"}' } }, m: ['12', '80%', 'none', '9'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: 4xx in depth',
      table: [['Code', 'Means', 'Client should'], ['400', 'Malformed request', 'Fix syntax / types'], ['401', 'Not authenticated', 'Refresh token or sign in'], ['403', 'Not permitted', 'Request access; don’t retry'], ['404', 'Not found (or hidden)', 'Check the ID'], ['409', 'State conflict', 'Reload and decide'], ['422', 'Invalid values', 'Fix the named fields'], ['429', 'Rate limited', 'Wait Retry-After, then retry']],
      c: ['key', 'Right code + structured body + request ID = developers fix problems without contacting you.'],
      m: ['+12', '+80%', '+none', '+9'] },
  ],
  code: { title: 'FASTAPI', src: `from fastapi import FastAPI, HTTPException, Depends
from fastapi.responses import JSONResponse

app = FastAPI()

@app.post("/v1/orders/{oid}/cancellation", status_code=201)
def cancel(oid: int, user=Depends(current_user)):        # 401 raised inside current_user
    order = repo.get(oid)
    if not order or order.customer_id != user.id:
        raise HTTPException(404, {"code": "order_not_found"})     # hide others' orders
    if "orders:cancel" not in user.scopes:
        raise HTTPException(403, {"code": "missing_scope", "required": "orders:cancel"})
    if order.status in ("picked_up", "delivered"):
        raise HTTPException(409, {"code": "order_already_picked_up", "status": order.status})
    return repo.cancel(order)

# Validation errors on request bodies -> 422 with per-field details (FastAPI default)` },
  quiz: [
    ['The token expired. Which code?', ['403', '401 with WWW-Authenticate', '400'], 1, '401 means authenticate (again).'],
    ['A user requests another customer’s private order. Safest code?', ['403 Forbidden', '404 Not Found', '409 Conflict'], 1, '404 avoids confirming the order exists.'],
    ['Cancelling an order that’s already out for delivery returns…', ['422', '409 Conflict', '500'], 1, 'Valid request, but it conflicts with the resource’s current state.'],
  ],
},

'headers': {
  min: 13,
  learn: ['Use Content-Type and Accept for format negotiation', 'Send credentials in Authorization, never the URL', 'Control caching with Cache-Control, ETag and Vary', 'Return Location, Retry-After and rate-limit headers', 'Propagate request IDs and trace context', 'Know which headers are security-relevant and which leak information'],
  met: ['Headers set', 'Debuggable', 'Cacheable', 'Info leaked'],
  nodes: {
    cli: { x: 110, y: 240, l: 'Client', i: 'chat', w: 150 },
    gw: { x: 370, y: 240, l: 'Gateway / CDN', i: 'globe', w: 180 },
    api: { x: 620, y: 240, l: 'Orders API', i: 'server', w: 170 },
    up: { x: 870, y: 240, l: 'Payments svc', i: 'dollar', w: 160 },
    reqh: { k: 'text', x: 300, y: 420, w: 480, l: 'REQUEST HEADERS', t: 'GET /v1/orders/4411' },
    resh: { k: 'text', x: 760, y: 420, w: 440, l: 'RESPONSE HEADERS', t: 'HTTP/1.1 200 OK' },
  },
  steps: [
    { tag: 'SETUP', n: 'Bare messages', h: 'A response with almost no headers',
      p: ['The first version of the Orders API sends bodies and nothing else: no Content-Type, no caching information, no request ID. Clients guess the format, caches don’t know what they may store, and when a partner reports an error, nobody can find the matching server log line.', 'Headers are where HTTP keeps everything *about* a message: what format it is, who sent it, how long it may be cached, how to retry, which trace it belongs to. Each one is small, and each one is read by some specific party along the path.', 'This lesson tours the headers every API should get right, grouped by job.'],
      c: ['key', 'Body = the data. Headers = instructions for the client, caches, proxies and tools that handle the data.'],
      show: ['cli', 'api', 'reqh', 'resh'], o: { resh: { s: 'bad', t: 'HTTP/1.1 200 OK\n(no Content-Type, no Cache-Control, no request id)' } }, f: [['cli', 'api', 'acc2'], ['api', 'cli', 'bad', 'bare']], m: ['!1', '!no', '!no', 'no'] },
    { tag: 'CONCEPT', n: 'Format', h: 'Format: Content-Type and Accept',
      p: ['`Content-Type` describes the body that **is being sent**, in requests and responses: `application/json; charset=utf-8`, `application/merge-patch+json`, `multipart/form-data` for uploads, `application/problem+json` for errors.', '`Accept` is the client saying what it **wants back**: `Accept: application/json`, or `text/csv` for an export. If the server can’t produce it, `406 Not Acceptable`. `Accept-Language: hi-IN, en;q=0.8` asks for Hindi, falling back to English, with `q` as a preference weight. `Accept-Encoding: gzip, br` says compressed responses are fine.', 'This pairing is called **content negotiation** (module 5 goes deeper).'],
      c: ['tip', 'Always send `Content-Type` on any response with a body. Clients and browsers otherwise sniff, which is unreliable and can be a security risk.'],
      o: { reqh: { s: 'acc', t: 'Accept: application/json\nAccept-Language: hi-IN, en;q=0.8\nAccept-Encoding: gzip, br' }, resh: { s: 'acc', t: 'Content-Type: application/json; charset=utf-8\nContent-Language: hi-IN\nContent-Encoding: br' } }, d: ['+ Content-Type on every body', '+ Accept / Accept-Language / Accept-Encoding'], m: ['6', 'no', 'no', 'no'] },
    { tag: 'CONCEPT', n: 'Identity', h: 'Identity: Authorization (and friends)',
      p: ['`Authorization: Bearer <token>` carries credentials. Bearer tokens (OAuth access tokens, JWTs) are the norm for APIs; `Basic` (base64 of user:password) appears in old or internal systems. Some APIs use a custom `X-API-Key` header for API keys; `Authorization` is preferable because tools know to redact it.', 'Browsers send **cookies** automatically via the `Cookie` header, and servers set them with `Set-Cookie` (with `HttpOnly`, `Secure`, `SameSite` flags). Cookie-based auth brings CSRF concerns that bearer tokens don’t (module 7).', 'Whatever the scheme, credentials belong in headers, never in the URL, and must be stripped from logs.'],
      c: ['warn', 'Configure your logging and tracing to redact `Authorization`, `Cookie` and `Set-Cookie`. They are credentials.'],
      o: { reqh: { s: '', t: 'Authorization: Bearer eyJhbGciOiJSUzI1NiIs…\nAccept: application/json' }, resh: { s: '' } }, d: ['+ Authorization: Bearer'], m: ['7', 'no', 'no', 'no'] },
    { tag: 'CONCEPT', n: 'Caching', h: 'Caching: Cache-Control, ETag, Vary',
      p: ['`Cache-Control` tells browsers and CDNs what they may store: `public, max-age=300` for a menu, `private, no-store` for a user’s orders. `ETag: "v17"` is a version tag for the response; clients send it back as `If-None-Match` and get a tiny `304 Not Modified` if nothing changed. `Last-Modified` is the date-based equivalent.', '`Vary: Accept-Language` tells caches that the response differs by that request header, so they keep a separate copy per language. Forgetting `Vary` is how a cache serves Hindi menus to English users.', 'Module 9 covers all of this in depth; for now, know that every GET response should carry a deliberate Cache-Control.'],
      c: ['key', 'No Cache-Control header is still a decision: caches may apply heuristics. Always set it explicitly.'],
      add: ['gw'], o: { resh: { s: 'acc', t: 'Cache-Control: private, max-age=0, must-revalidate\nETag: "o4411-v17"\nVary: Accept-Language' }, gw: { s: 'good' } }, f: [['cli', 'gw', 'acc2'], ['gw', 'api', 'acc2'], ['api', 'gw', 'good', 'cache rules']], d: ['+ Cache-Control, ETag, Vary'], m: ['10', 'no', '+yes', 'no'] },
    { tag: 'CONCEPT', n: 'Control flow', h: 'Telling the client what to do next',
      p: ['`Location` points to a newly created resource (`201`) or a redirect target (`3xx`), or to a job to poll after `202 Accepted`. `Retry-After` says how long to wait after `429` or `503`. `Allow` lists methods after a `405`. `WWW-Authenticate` explains a `401`.', 'Rate-limit headers (`RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`, standardised from earlier `X-RateLimit-*` conventions) let clients pace themselves. `Deprecation` and `Sunset` headers warn clients that an endpoint is going away (module 6).', 'These headers make clients smarter without any endpoint-specific code.'],
      c: ['tip', 'Pair each "what next" status with its header: 201+Location, 202+Location, 405+Allow, 401+WWW-Authenticate, 429/503+Retry-After.'],
      o: { resh: { t: '201 Created → Location: /v1/orders/4412\n429 → Retry-After: 20, RateLimit-Remaining: 0\n405 → Allow: GET, PATCH' }, gw: { s: '' } }, d: ['+ Location, Retry-After, Allow, RateLimit-*'], m: ['14', 'no', 'yes', 'no'] },
    { tag: 'PROBLEM', n: 'Untraceable', h: 'Problem: "which request failed?"',
      p: ['A partner reports intermittent 500s "around 3 pm". The request went through the CDN, the gateway, the Orders API and the payments service. Each has its own logs with its own timestamps, and there are millions of lines from around 3 pm. Matching one customer’s request across four systems takes an engineer half a day.', 'Nothing in the request links the log lines together.'],
      c: ['warn', 'Without a correlation ID, debugging a distributed request is guesswork across separate log files.'],
      add: ['up'], o: { resh: { s: 'bad', t: '500 Internal Server Error\n(no request id)' }, up: { s: 'bad' } }, f: [['cli', 'gw', 'acc2'], ['gw', 'api', 'acc2'], ['api', 'up', 'bad', '500?']], m: ['14', '!no', 'yes', 'no'] },
    { tag: 'SOLUTION', n: 'Request IDs', h: 'Solution: request IDs and trace context',
      p: ['The gateway assigns every request a unique ID and forwards it as `X-Request-Id` (or accepts one from the client). Every service logs it and passes it on to anything it calls. The response returns it too, and error bodies include it.', 'For full distributed tracing, the W3C **`traceparent`** header carries a trace ID and span ID across services, so tools like OpenTelemetry can draw the whole call tree with timings (module 13).', 'Now the partner quotes `request_id: 7f3a9c`, and an engineer finds every log line and the trace across all four systems in seconds.'],
      c: ['key', 'Generate an ID at the edge, propagate it everywhere, return it in every response, and log it on every line.'],
      o: { reqh: { s: 'good', t: 'Authorization: Bearer …\nX-Request-Id: 7f3a9c\ntraceparent: 00-4bf92f…-00f067…-01' }, resh: { s: 'good', t: '500 Internal Server Error\nX-Request-Id: 7f3a9c\n{"title":"Internal error","request_id":"7f3a9c"}' }, up: { s: '' } }, f: [['cli', 'gw', 'good', 'id: 7f3a9c'], ['gw', 'api', 'good', 'id: 7f3a9c'], ['api', 'up', 'good', 'id: 7f3a9c']], d: ['+ X-Request-Id end to end', '+ W3C traceparent'], m: ['16', '+yes', 'yes', 'no'] },
    { tag: 'CASE', n: 'Leaky headers', h: 'Case: headers that say too much',
      p: ['A security review of responses finds `Server: Apache/2.4.29 (Ubuntu)`, `X-Powered-By: Express`, `X-Backend: orders-db-replica-3.internal` and `X-Debug-Time: SELECT … 212ms`. Each tells an attacker exactly which versions and known vulnerabilities to try, and how the internals are laid out.', 'They remove version-revealing headers and internal ones, and add the security headers browsers understand: `Strict-Transport-Security` to force HTTPS, `X-Content-Type-Options: nosniff` so browsers trust Content-Type, and for any API responses rendered in browsers, `Content-Security-Policy` as appropriate.', 'Headers are part of your public surface. Review them like you review the body.'],
      c: ['warn', 'Strip `Server` versions, `X-Powered-By` and any internal hostnames or debug headers from public responses.'],
      o: { resh: { s: 'bad', t: 'Server: Apache/2.4.29 (Ubuntu)   ✗\nX-Powered-By: Express   ✗\nX-Backend: orders-db-replica-3.internal   ✗' } }, d: ['- Version and internal-host headers', '+ HSTS, nosniff added'], m: ['16', 'yes', 'yes', '!yes'] },
    { tag: 'TRADE-OFF', n: 'Custom headers', h: 'Trade-off: when to invent your own header',
      p: ['Before inventing `X-Something`, check whether a standard header exists: `Idempotency-Key`, `RateLimit-*`, `Deprecation`, `Sunset`, `traceparent` all started as custom conventions and became standards. The `X-` prefix is officially discouraged for new headers, though it remains common.', 'Headers are good for cross-cutting metadata (IDs, versions, tracing, idempotency). They are poor for business data: they’re harder to document, often stripped by proxies, size-limited (often around 8 KB total) and invisible in many client tools.', 'If a value is part of what the resource *is*, put it in the body.'],
      c: ['tip', 'Rule of thumb: if every endpoint needs it and it’s about the request rather than the resource, a header fits. Otherwise use the body.'],
      o: { resh: { s: 'good', t: 'Strict-Transport-Security: max-age=63072000\nX-Content-Type-Options: nosniff\nX-Request-Id: 7f3a9c' } }, m: ['16', 'yes', 'yes', '+no'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: headers that matter',
      table: [['Job', 'Request headers', 'Response headers'], ['Format', 'Content-Type, Accept, Accept-Language, Accept-Encoding', 'Content-Type, Content-Language, Content-Encoding'], ['Identity', 'Authorization, Cookie', 'WWW-Authenticate, Set-Cookie'], ['Caching', 'If-None-Match, If-Match', 'Cache-Control, ETag, Last-Modified, Vary'], ['Next step', 'Idempotency-Key', 'Location, Retry-After, Allow, RateLimit-*'], ['Tracing', 'X-Request-Id, traceparent', 'X-Request-Id'], ['Security', '—', 'Strict-Transport-Security, X-Content-Type-Options']],
      c: ['key', 'Every header has a reader. Set the ones your readers need, strip the ones attackers want.'],
      o: { reqh: { s: 'good' }, resh: { s: 'good', t: 'Content-Type · Cache-Control · ETag · Location\nRetry-After · X-Request-Id · HSTS' } }, f: [['cli', 'gw', 'good'], ['gw', 'api', 'good'], ['api', 'up', 'good']], m: ['+16', '+yes', '+yes', '+no'] },
  ],
  code: { title: 'EXPRESS MIDDLEWARE', src: `import crypto from 'node:crypto';

app.disable('x-powered-by');                         // don't advertise the framework

app.use((req, res, next) => {
  req.id = req.get('X-Request-Id') || crypto.randomUUID();
  res.set({
    'X-Request-Id': req.id,
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
  });
  next();
});

app.get('/v1/orders/:id', async (req, res) => {
  const o = await orders.get(req.params.id, req.user);
  res.set({ 'Cache-Control': 'private, max-age=0, must-revalidate', ETag: \`"\${o.version}"\` });
  res.json(o);                                       // sets Content-Type: application/json
});` },
  quiz: [
    ['Which header describes the format of the body being sent?', ['Accept', 'Content-Type', 'Vary'], 1, 'Accept is what the client wants back.'],
    ['Why add Vary: Accept-Language?', ['To compress responses', 'So caches store separate copies per language', 'To set the default language'], 1, 'Without it, a cache may serve one language to everyone.'],
    ['What is X-Request-Id mainly for?', ['Authentication', 'Correlating logs across services for one request', 'Rate limiting'], 1, 'It ties together every log line for a request.'],
  ],
},
};
