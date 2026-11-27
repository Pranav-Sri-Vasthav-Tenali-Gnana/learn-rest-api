// Module 10 · Reliability (detailed)
export default {
'idempotency-keys': {
  min: 14,
  learn: ['Explain why retried POSTs create duplicates', 'Implement the Idempotency-Key header', 'Store keys with request fingerprints and responses', 'Handle concurrent requests with the same key', 'Choose key scope and retention', 'Make clients generate keys correctly'],
  met: ['Charges per checkout', 'Duplicate orders / day', 'Safe to retry', 'Extra latency'],
  nodes: {
    app: { x: 110, y: 230, l: 'Checkout app', i: 'chat', w: 170 },
    net: { x: 340, y: 230, l: 'Mobile network', i: 'globe', sub: 'drops responses', w: 180 },
    api: { x: 590, y: 230, l: 'Payments API', i: 'server', w: 170 },
    store: { k: 'db', x: 590, y: 430, l: 'Idempotency store', i: 'key', sub: 'key → request hash, response', w: 230, h: 76 },
    psp: { x: 860, y: 230, l: 'Card network', i: 'dollar', w: 160 },
    log: { k: 'text', x: 860, y: 430, w: 230, l: 'CHARGES', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'The timeout', h: 'The payment went through, but the response didn’t',
      p: ['A customer taps "Pay ₹499". The app sends `POST /payments`. The server charges the card successfully, but the response is lost as the train enters a tunnel. The app sees a timeout.', 'From the app’s point of view, it has no idea whether the charge happened.'],
      c: ['key', 'Timeouts are ambiguous: the request may have failed, succeeded, or still be running. Clients must be able to retry safely.'],
      show: ['app', 'net', 'api', 'psp', 'log'], o: { net: { s: 'bad' }, log: { t: '₹499 charged ✓' } }, f: [['app', 'net', 'acc2', 'POST /payments'], ['net', 'api', 'good'], ['api', 'psp', 'good', 'charge'], ['api', 'net', 'bad', 'response lost']], m: ['1', '—', '?', '—'] },
    { tag: 'PROBLEM', n: 'Retry = double', h: 'The retry charges the customer again',
      p: ['The app (or the user, tapping again) retries the POST. POST isn’t idempotent, so the server treats it as a new payment and charges another ₹499.', 'Across millions of payments on flaky networks, this means hundreds of double charges a day, refunds, support tickets and angry reviews.'],
      c: ['warn', 'Never retry a non-idempotent request blindly. And users *will* tap twice.'],
      o: { log: { s: 'bad', t: '₹499 charged ✓\n₹499 charged ✓  ← duplicate' } }, f: [['app', 'net', 'acc2', 'retry'], ['net', 'api', 'bad'], ['api', 'psp', 'bad', 'charge again']], d: ['- Customer charged twice'], m: ['!2', '!340', '!no', '—'] },
    { tag: 'SOLUTION', n: 'The key', h: 'Send an Idempotency-Key with the request',
      p: ['The client generates a unique key (a UUID) **once per user action**, such as "pay for order 4411", and sends it with every attempt: `Idempotency-Key: 9b7c…`.', 'The server promises: for the same key, the operation happens at most once, and every retry gets the same response.'],
      c: ['key', 'The key identifies the *intent*, not the HTTP attempt. Generate it when the user taps Pay, reuse it for all retries.'],
      add: ['store'], o: { log: { s: '', t: '—' } }, f: [['app', 'net', 'acc2', 'Idempotency-Key: 9b7c…'], ['net', 'api', 'good'], ['api', 'store', 'acc2', 'lookup key']], m: ['?', '?', '?', '+1 lookup'] },
    { tag: 'SOLUTION', n: 'First request', h: 'First time: record, execute, save the response',
      p: ['On the first request with key 9b7c, the server atomically inserts a record `{key, status: in_progress, request_hash}`, performs the charge, then stores the final status code and response body against the key.', 'The insert must be atomic (unique constraint) so two concurrent attempts can’t both start.'],
      c: ['tip', 'Store a hash of the request body. If a later request reuses the key with a *different* body, reject it with 422: that’s a client bug.'],
      o: { store: { sub: '9b7c → done, 201 {payment pay_77}' }, log: { t: '₹499 charged ✓' } }, f: [['app', 'net', 'acc2'], ['net', 'api', 'good'], ['api', 'store', 'acc2', 'insert in_progress'], ['api', 'psp', 'good', 'charge once'], ['api', 'store', 'good', 'save 201 + body']], m: ['1', '?', '?', '+1 write'] },
    { tag: 'SOLUTION', n: 'Retry', h: 'Retry: return the stored response',
      p: ['The retry arrives with the same key. The server finds the completed record and returns the **saved response** (201 with `pay_77`) without touching the card network.', 'The client can’t tell whether it got the original response or a replay, which is exactly the point.'],
      c: ['key', 'Same key → same outcome → same response. Retries become harmless.'],
      o: { log: { s: 'good', t: '₹499 charged ✓  (only once)' } }, f: [['app', 'net', 'acc2', 'retry, same key'], ['net', 'api', 'good'], ['api', 'store', 'good', 'found: replay'], ['api', 'app', 'good', '201 pay_77']], d: ['- Duplicate charge prevented'], m: ['+1', '+0', '+yes', '+2 ms'] },
    { tag: 'CASE', n: 'Concurrent', h: 'Case: two attempts at the same moment',
      p: ['The user double-taps; two requests with the same key arrive 20 ms apart. The first inserts the record and starts charging; the second hits the unique constraint while the first is still `in_progress`.', 'Return `409 Conflict` ("request with this key is still processing, retry shortly"), or wait briefly for the first to finish.'],
      c: ['warn', 'Check-then-insert in two steps has a race. Use an atomic insert with a unique key, or a lock.'],
      o: { store: { sub: '9b7c → in_progress' } }, f: [['app', 'api', 'acc2', 'attempt A'], ['app', 'api', 'acc2', 'attempt B'], ['api', 'store', 'bad', 'B: in progress → 409']] },
    { tag: 'CONCEPT', n: 'Scope & expiry', h: 'Scope, retention and failures',
      p: ['Scope keys per account (two customers may generate the same UUID). Keep records for a window that covers realistic retries, commonly 24 hours to a few days, then expire them.', 'If the operation fails with a 5xx before doing anything, you may delete the record so a retry can try again; if it failed with a deterministic 4xx, store and replay that too.'],
      c: ['tip', 'Document the retention period. Clients must not reuse keys for new intents after it expires.'] },
    { tag: 'SOLUTION', n: 'Downstream', h: 'Carry idempotency downstream',
      p: ['Your API calls a card network or PSP that also might time out. Pass a derived idempotency key (e.g. your payment ID) to them too, so your own internal retries can’t double charge either.', 'Idempotency must hold end to end.'],
      c: ['key', 'Every hop that can be retried needs its own idempotency guarantee.'],
      o: { psp: { sub: 'key: pay_77' } }, f: [['api', 'psp', 'good', 'Idempotency-Key: pay_77']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: idempotency keys',
      table: [['Part', 'Rule'], ['Client', 'One UUID per user intent, reused on retries'], ['Header', 'Idempotency-Key'], ['Server first call', 'Atomic insert, execute, store response'], ['Server retry', 'Replay stored response'], ['Same key, different body', '422'], ['Concurrent same key', '409 or wait'], ['Retention', '24 h+ documented, scoped per account'], ['Downstream', 'Pass keys to providers too']],
      c: ['tip', 'Any POST that moves money, sends messages or creates orders should accept an idempotency key.'],
      o: { log: { s: 'good', t: '₹499 charged ✓  (exactly once)' }, store: { sub: 'key → request hash, response' } }, f: [['app', 'net', 'acc2'], ['net', 'api', 'good'], ['api', 'store', 'good'], ['api', 'psp', 'good']], m: ['1', '0', 'yes', '2 ms'] },
  ],
  code: { title: 'FASTAPI + POSTGRES', src: `import hashlib, json
from fastapi import Header, HTTPException

@app.post("/payments", status_code=201)
def create_payment(body: PaymentIn, idempotency_key: str = Header(...), user=Depends(current_user)):
    req_hash = hashlib.sha256(body.model_dump_json().encode()).hexdigest()
    row = db.execute("""INSERT INTO idem (account_id, key, req_hash, status)
                        VALUES (:a, :k, :h, 'in_progress')
                        ON CONFLICT (account_id, key) DO NOTHING RETURNING key""",
                     {"a": user.account_id, "k": idempotency_key, "h": req_hash}).first()
    if row is None:                                   # key seen before
        prev = db.execute("SELECT * FROM idem WHERE account_id=:a AND key=:k",
                          {"a": user.account_id, "k": idempotency_key}).one()
        if prev.req_hash != req_hash: raise HTTPException(422, "Key reused with a different request")
        if prev.status == "in_progress": raise HTTPException(409, "Still processing, retry shortly")
        return JSONResponse(json.loads(prev.response), status_code=prev.status_code)
    payment = charge(body, provider_idempotency_key=f"pay:{user.account_id}:{idempotency_key}")
    db.execute("UPDATE idem SET status='done', status_code=201, response=:r WHERE account_id=:a AND key=:k",
               {"r": payment.model_dump_json(), "a": user.account_id, "k": idempotency_key})
    return payment` },
  quiz: [
    ['When should the client generate the idempotency key?', ['On every HTTP attempt', 'Once per user action, reused for retries', 'Never'], 1, 'The key represents the intent.'],
    ['Same key arrives with a different body. Response?', ['Process it', '422: key reused with a different request', '200 from cache'], 1, 'It’s a client error.'],
    ['Why must the first insert be atomic?', ['Speed', 'So two concurrent attempts can’t both execute', 'Logging'], 1, 'Prevents the race.'],
  ],
},

'timeouts-retries': {
  min: 12,
  learn: ['Set timeouts on every network call', 'Retry only retryable failures', 'Use exponential backoff with jitter', 'Respect Retry-After', 'Budget retries to avoid retry storms', 'Add circuit breakers for failing dependencies'],
  met: ['Thread pool used', 'Requests to sick service', 'User-visible errors', 'Recovery time'],
  nodes: {
    gw: { x: 120, y: 230, l: 'Orders API', i: 'server', v: 40, w: 170 },
    inv: { x: 470, y: 120, l: 'Inventory service', i: 'server', v: 99, sub: 'slow / failing', w: 200 },
    pay: { x: 470, y: 350, l: 'Payments service', i: 'dollar', w: 190 },
    cb: { x: 800, y: 230, l: 'Circuit breaker', i: 'shield', sub: 'closed', w: 190 },
    note: { k: 'text', x: 800, y: 430, w: 300, l: 'POLICY', t: 'no timeout · retry immediately ×5' },
  },
  steps: [
    { tag: 'SETUP', n: 'No timeout', h: 'A dependency gets slow, and you wait forever',
      p: ['The orders API calls the inventory service on every checkout. Inventory’s database is struggling and responses now take 40 seconds. The orders API has no timeout, so each request holds a worker thread for 40 seconds.', 'Within a minute all workers are stuck waiting. Orders, including ones that don’t need inventory, stop working.'],
      c: ['key', 'A slow dependency is worse than a dead one: it ties up your resources while you wait.'],
      show: ['gw', 'inv', 'pay', 'note'], o: { gw: { v: 100, s: 'bad' }, inv: { s: 'hot' } }, f: [['gw', 'inv', 'bad', 'waiting 40 s'], ['gw', 'pay', 'dim']], m: ['!100%', '100%', '!38%', '!—'] },
    { tag: 'SOLUTION', n: 'Timeouts', h: 'Put a timeout on every call',
      p: ['Set connect and read timeouts on every outbound call, based on the dependency’s normal latency (e.g. p99 × 2–3): here 800 ms. A slow call now fails fast, freeing the worker and returning a clear error or fallback.', 'Your own endpoint should also have an overall deadline, and pass the remaining time budget downstream.'],
      c: ['warn', 'Many HTTP libraries default to no timeout or a very long one. Always set it explicitly.'],
      o: { gw: { v: 45, s: '' }, note: { t: 'timeout: connect 200 ms, read 800 ms' } }, f: [['gw', 'inv', 'bad', 'fails after 0.8 s'], ['gw', 'pay', 'good']], d: ['+ 800 ms timeout', '~ Workers freed'], m: ['+45%', '100%', '22%', '—'] },
    { tag: 'PROBLEM', n: 'Retry storm', h: 'Naive retries make it worse',
      p: ['To hide failures, the team adds "retry 5 times immediately". Every failed call now becomes 6 calls, arriving at the moment inventory is already overloaded. Traffic to the sick service multiplies 6×, and with several layers each retrying, 6 × 6 × 6.', 'This retry storm keeps the dependency from ever recovering.'],
      c: ['warn', 'Retries multiply load exactly when the system is weakest. Uncoordinated retries across layers multiply again.'],
      o: { inv: { v: 100, s: 'bad', badge: '6× LOAD' }, note: { s: 'bad', t: 'retry immediately ×5 at every layer' } }, f: [['gw', 'inv', 'bad', '6× calls']], m: ['60%', '!600%', '30%', '!never'] },
    { tag: 'SOLUTION', n: 'Backoff + jitter', h: 'Retry carefully: backoff, jitter, limits',
      p: ['Retry only failures that may succeed later: timeouts, connection errors, 502/503/504, 429. Not 400/401/403/404/422. Wait between attempts with **exponential backoff** (100 ms, 200 ms, 400 ms…) plus random **jitter** so clients don’t retry in sync. Cap at 2–3 attempts.', 'Only retry idempotent requests, or POSTs with idempotency keys.'],
      c: ['key', 'Retryable + idempotent + backoff with jitter + small cap. All four, every time.'],
      o: { inv: { v: 85, s: 'hot', badge: null }, note: { s: '', t: 'retry: max 2, backoff 100 ms × 2ⁿ + jitter, only 5xx/timeouts' } }, f: [['gw', 'inv', 'acc2', '≤ 3 calls, spaced']], d: ['~ Retry amplification 6× → ≤ 1.3×'], m: ['40%', '+130%', '12%', '5 min'] },
    { tag: 'SOLUTION', n: 'Retry-After', h: 'Listen to the server: Retry-After',
      p: ['When a server returns `429` or `503` with `Retry-After: 30`, it’s telling you exactly when to come back. Well-behaved clients wait at least that long, overriding their own backoff.', 'Servers should send it whenever they shed load.'],
      c: ['tip', 'SDKs should implement Retry-After handling so every integrator gets it right automatically.'] },
    { tag: 'SOLUTION', n: 'Retry budget', h: 'Retry budgets',
      p: ['Limit retries to a fraction of total traffic, e.g. at most 10% of requests may be retries in any window. When the budget is exhausted, fail fast instead of piling on. Retry at one layer only (usually the edge closest to the user), not at every hop.', ''],
      c: ['tip', 'Pick one layer to own retries. Deep stacks where every layer retries create exponential storms.'] },
    { tag: 'SOLUTION', n: 'Circuit breaker', h: 'Circuit breakers stop calling a dead service',
      p: ['A circuit breaker tracks failure rates. When failures exceed a threshold it **opens**: calls fail immediately (or use a fallback) without touching the dependency. After a cool-down it goes **half-open** and lets a few trial requests through; success closes it again.', 'The sick service gets breathing room to recover; your API answers fast.'],
      c: ['key', 'Breakers turn "slowly drowning together" into "fail fast, recover quickly".'],
      add: ['cb'], o: { cb: { s: 'bad', sub: 'OPEN: failing fast', badge: 'OPEN' }, inv: { v: 35, s: '' } }, f: [['gw', 'cb', 'acc2'], ['cb', 'inv', 'dim', 'blocked for 30 s'], ['gw', 'pay', 'good']], m: ['30%', '+5%', '+6%', '+40 s'] },
    { tag: 'SOLUTION', n: 'Fallbacks', h: 'Degrade gracefully',
      p: ['While inventory is unavailable: accept the order and check stock asynchronously, show "availability unknown", or serve the last cached stock levels. Users get a slightly degraded experience instead of an error page.', 'Decide fallbacks per dependency in advance.'],
      c: ['tip', 'Write down for each dependency: timeout, retry policy, breaker thresholds and fallback.'],
      o: { cb: { s: 'acc', sub: 'half-open: testing', badge: 'HALF' }, note: { s: 'good', t: 'fallback: cached stock, verify async' } }, m: ['30%', '5%', '+2%', '40 s'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: timeouts, retries, breakers',
      table: [['Tool', 'Prevents', 'Rule of thumb'], ['Timeouts', 'Resource exhaustion', '~2–3× normal p99'], ['Selective retries', 'Pointless retries', '5xx/timeouts/429 only'], ['Backoff + jitter', 'Synchronised storms', 'Exponential, randomised'], ['Retry cap / budget', 'Amplification', '≤ 3 attempts, ≤ 10% traffic'], ['Retry-After', 'Ignoring server signals', 'Always honour'], ['Circuit breaker', 'Hammering a dead service', 'Open on high failure rate'], ['Fallback', 'Hard failures', 'Cached / degraded response']],
      c: ['tip', 'Test it: inject latency and failures in staging (chaos testing) and watch what your API does.'],
      o: { cb: { s: 'good', sub: 'closed', badge: null }, inv: { v: 50 } }, f: [['gw', 'cb', 'acc2'], ['cb', 'inv', 'good'], ['gw', 'pay', 'good']], m: ['35%', '105%', '0.5%', '40 s'] },
  ],
  code: { title: 'PYTHON · HTTPX + TENACITY', src: `import httpx, random
from tenacity import retry, stop_after_attempt, wait_exponential_jitter, retry_if_exception

client = httpx.Client(timeout=httpx.Timeout(connect=0.2, read=0.8, write=0.8, pool=0.2))

def retryable(exc):
    if isinstance(exc, (httpx.TimeoutException, httpx.ConnectError)): return True
    return isinstance(exc, httpx.HTTPStatusError) and exc.response.status_code in (429, 502, 503, 504)

@retry(stop=stop_after_attempt(3), wait=wait_exponential_jitter(initial=0.1, max=2),
       retry=retry_if_exception(retryable), reraise=True)
def get_stock(sku: str) -> dict:
    r = client.get(f"http://inventory/stock/{sku}")
    r.raise_for_status()
    return r.json()` },
  quiz: [
    ['Which failure should NOT be retried?', ['503', 'Timeout', '422 validation error'], 2, 'Retrying won’t fix bad input.'],
    ['Why add jitter to backoff?', ['Security', 'Stop clients retrying in sync', 'Smaller payloads'], 1, 'Spreads retries out.'],
    ['An open circuit breaker…', ['Sends all traffic', 'Fails fast without calling the dependency', 'Restarts the server'], 1, 'Gives the dependency room to recover.'],
  ],
},

'rate-limit-algorithms': {
  min: 12,
  learn: ['Compare fixed window, sliding window and token bucket', 'Handle bursts fairly', 'Implement distributed limits with Redis', 'Return 429 with Retry-After and RateLimit headers', 'Choose limit keys: API key, user, IP, endpoint', 'Set limits per plan and per endpoint cost'],
  met: ['Algorithm', 'Burst handling', 'Boundary spike', 'Accuracy across servers'],
  nodes: {
    c: { k: 'user', x: 90, y: 230, l: 'Client', sub: 'limit: 100 / min' },
    lim: { x: 360, y: 230, l: 'Rate limiter', i: 'shield', sub: 'fixed window', w: 200 },
    api: { x: 650, y: 230, l: 'API servers ×4', i: 'server', w: 190 },
    redis: { k: 'db', x: 360, y: 430, l: 'Redis', i: 'bolt', sub: 'shared counters', w: 170, h: 66 },
    viz: { k: 'chips', x: 650, y: 430, w: 440, l: 'TIMELINE', c: ['12:00:59 → 100 req', '12:01:00 → 100 req', '= 200 in 2 s'] },
  },
  steps: [
    { tag: 'SETUP', n: 'Why', h: 'Every API needs a speed limit',
      p: ['Without limits, one buggy loop or aggressive scraper can consume all capacity and degrade service for everyone. Limits also enforce plan tiers ("Free: 100 requests/min, Pro: 2,000").', 'The question is *how* to count.'],
      c: ['key', 'A rate limiter answers: has this client exceeded N requests in time window T? It must be fast, fair and shared across servers.'],
      show: ['c', 'lim', 'api'], f: [['c', 'lim', 'acc2'], ['lim', 'api', 'good']], m: ['?', '?', '?', '?'] },
    { tag: 'CONCEPT', n: 'Fixed window', h: 'Fixed window counter',
      p: ['Count requests per client per calendar minute (`counter:key:12:01`), reset when the minute changes. Simple and cheap: one increment per request.', 'Problem: a client can send 100 at 12:00:59 and another 100 at 12:01:00, which is 200 requests in two seconds, double the intended rate, right at the boundary.'],
      c: ['warn', 'Fixed windows allow bursts of up to 2× the limit around window boundaries.'],
      add: ['viz'], o: { viz: { bad: [2] } }, m: ['fixed window', 'poor', '!2× at boundary', 'needs shared store'] },
    { tag: 'CONCEPT', n: 'Sliding window', h: 'Sliding window',
      p: ['A **sliding log** stores timestamps of recent requests and counts those in the last 60 s: exact, but memory-hungry. The **sliding window counter** approximates it by weighting the previous window’s count: `current + previous × (overlap fraction)`.', 'Smooth limits, small memory, used by many gateways.'],
      c: ['tip', 'Sliding window counter: two counters per key, accurate to within a few percent.'],
      o: { lim: { sub: 'sliding window' }, viz: { c: ['last 60 s: 100 req', 'new request → 429'], bad: [1] } }, m: ['sliding window', 'smooth', '+none', 'shared store'] },
    { tag: 'CONCEPT', n: 'Token bucket', h: 'Token bucket: average rate with bursts',
      p: ['Each client has a bucket holding up to B tokens, refilled at R tokens per second. Each request takes a token; an empty bucket means 429. A client can burst up to B quickly, but over time can’t exceed R.', 'Natural for APIs: allow a page load’s burst of 10 calls, limit sustained abuse.'],
      c: ['key', 'Token bucket = capacity (burst size) + refill rate (sustained rate). Most cloud gateways use it.'],
      o: { lim: { sub: 'token bucket: 20 burst, 2/s' }, viz: { c: ['bucket 20 tokens', 'burst 15 → 5 left', '+2 tokens / s'], bad: [], hl: [0, 1, 2] } }, m: ['token bucket', '+bursts OK', 'none', 'shared store'] },
    { tag: 'PROBLEM', n: 'Many servers', h: 'Four servers, four separate counters',
      p: ['Counting in each server’s memory means a client can get 4× the limit by hitting different servers through the load balancer. Limits must be shared.', ''],
      c: ['warn', 'In-memory limiters only work on a single instance. Production limiters need a shared store or a gateway.'],
      o: { api: { s: 'bad', sub: 'each counts alone → 4× limit' } }, m: ['token bucket', 'bursts OK', 'none', '!4× too high'] },
    { tag: 'SOLUTION', n: 'Redis', h: 'Shared counters in Redis (or at the gateway)',
      p: ['Keep counters/buckets in Redis with atomic operations (INCR + EXPIRE, or a small Lua script for token buckets) so all servers see the same numbers. Or enforce limits in the API gateway, which is already a shared choke point.', 'Each check is one fast round trip (~0.5 ms).'],
      c: ['tip', 'Use a Lua script so "read tokens, refill, decrement" happens atomically in one step.'],
      add: ['redis'], o: { api: { s: '', sub: '' } }, f: [['c', 'lim', 'acc2'], ['lim', 'redis', 'acc2', 'atomic check'], ['lim', 'api', 'good']], m: ['token bucket', 'bursts OK', 'none', '+exact'] },
    { tag: 'SOLUTION', n: '429 response', h: 'Tell clients where they stand',
      p: ['When limited, return `429 Too Many Requests` with `Retry-After` (seconds) and a problem-details body. On every response, include remaining quota headers (`RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`, or the newer combined `RateLimit` / `RateLimit-Policy` fields).', 'Good clients pace themselves before hitting the wall.'],
      c: ['key', 'A limit clients can see is a limit clients can respect.'],
      o: { viz: { c: ['HTTP 429', 'Retry-After: 4', 'RateLimit-Remaining: 0'], hl: [], bad: [0] } }, f: [['lim', 'c', 'bad', '429 + Retry-After']] },
    { tag: 'CONCEPT', n: 'Keys & tiers', h: 'What to limit, and how much',
      p: ['Key by API key or account for authenticated traffic, by user for per-person fairness, by IP only for anonymous endpoints (shared NAT makes IP unfair). Weight by cost: a search might cost 5 tokens, a GET 1. Different plans get different buckets.', 'Separate limits for sensitive endpoints (login, OTP) as covered in API Security.'],
      c: ['tip', 'Cost-based limits stop clients from hammering your most expensive endpoints within a generous overall quota.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: rate-limiting algorithms',
      table: [['Algorithm', 'Pros', 'Cons'], ['Fixed window', 'Simplest, cheapest', '2× burst at boundaries'], ['Sliding log', 'Exact', 'Memory per request'], ['Sliding window counter', 'Smooth, cheap', 'Approximate'], ['Token bucket', 'Bursts + average rate', 'Slightly more logic'], ['Leaky bucket', 'Smooth output rate', 'Queues add latency']],
      notes: ['Always: shared state (Redis/gateway), 429 + Retry-After, visible quota headers, per-plan and per-cost limits.'],
      c: ['tip', 'Default choice for public APIs: token bucket per API key, enforced at the gateway.'] },
  ],
  code: { title: 'REDIS LUA · TOKEN BUCKET', src: `-- KEYS[1] = bucket key, ARGV = capacity, refill_per_sec, now_ms, cost
local cap, rate, now, cost = tonumber(ARGV[1]), tonumber(ARGV[2]), tonumber(ARGV[3]), tonumber(ARGV[4])
local b = redis.call("HMGET", KEYS[1], "tokens", "ts")
local tokens = tonumber(b[1]) or cap
local ts = tonumber(b[2]) or now
tokens = math.min(cap, tokens + (now - ts) / 1000 * rate)      -- refill
local allowed = tokens >= cost
if allowed then tokens = tokens - cost end
redis.call("HSET", KEYS[1], "tokens", tokens, "ts", now)
redis.call("PEXPIRE", KEYS[1], math.ceil(cap / rate * 1000))
return { allowed and 1 or 0, math.floor(tokens) }               -- 0 → respond 429` },
  quiz: [
    ['Weakness of fixed-window counters?', ['Too slow', 'Up to 2× the limit around window boundaries', 'Needs SQL'], 1, 'Boundary bursts.'],
    ['Token bucket parameters?', ['Window size only', 'Capacity (burst) and refill rate', 'IP and port'], 1, 'Burst + sustained rate.'],
    ['Why store counters in Redis?', ['Cheaper JSON', 'Share limits across all API servers', 'Encryption'], 1, 'Per-instance counters multiply limits.'],
  ],
},

'optimistic-locking': {
  min: 11,
  learn: ['Recognise lost updates and race conditions', 'Use version numbers for optimistic locking', 'Expose versions via ETag / If-Match', 'Return 412 or 409 on conflicts', 'Use atomic operations for counters and stock', 'Know when pessimistic locks fit'],
  met: ['Lost updates', 'Oversold items', 'Locks held', 'Conflicts surfaced'],
  nodes: {
    a: { k: 'user', x: 90, y: 120, l: 'Admin A', n: 1 },
    b: { k: 'user', x: 90, y: 350, l: 'Admin B', n: 1 },
    api: { x: 420, y: 230, l: 'Products API', i: 'server', w: 180 },
    db: { k: 'db', x: 780, y: 230, l: 'product 88', i: 'db', sub: 'price ₹999 · stock 1 · v4', w: 220, h: 80 },
    log: { k: 'text', x: 780, y: 430, w: 300, l: 'WHAT HAPPENED', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Read-modify-write', h: 'Two admins edit the same product',
      p: ['Admin A opens product 88 to change the price to ₹899. Admin B opens it at the same time to fix the description. Both forms were loaded from version 4.', 'A saves first. Then B saves the full product, including the old price ₹999 from their form.'],
      c: ['key', 'Read → modify → write sequences race when two clients do them concurrently.'],
      show: ['a', 'b', 'api', 'db', 'log'], f: [['a', 'api', 'acc2', 'GET v4'], ['b', 'api', 'acc2', 'GET v4'], ['api', 'db', 'good']], m: ['?', '?', '0', 'no'] },
    { tag: 'PROBLEM', n: 'Lost update', h: 'The price change silently disappears',
      p: ['B’s `PUT` overwrites A’s change. The price is back to ₹999 and nobody was told. A thinks the sale is live; customers see the old price.', 'No error, no log, just wrong data. That’s what makes lost updates dangerous.'],
      c: ['warn', 'Last write wins is a policy, usually the wrong one, and it fails silently.'],
      o: { db: { s: 'bad', sub: 'price ₹999 (A’s ₹899 lost)' }, log: { s: 'bad', t: 'A: PUT price=899 ✓\nB: PUT (stale) price=999 ✓  ← overwrote A' } }, f: [['a', 'api', 'acc2', 'PUT'], ['b', 'api', 'bad', 'PUT (stale)'], ['api', 'db', 'bad']], m: ['!1', '0', '0', '!no'] },
    { tag: 'SOLUTION', n: 'Versions', h: 'Optimistic locking with a version number',
      p: ['Add a `version` column. Every update says "only if the version is still what I read": `UPDATE products SET … , version = version + 1 WHERE id = 88 AND version = 4`. If zero rows changed, someone else updated first.', 'No locks are held while users think; conflicts are detected at write time.'],
      c: ['key', 'Optimistic = assume no conflict, verify at commit. Ideal when conflicts are rare and humans are slow.'],
      o: { db: { s: '', sub: 'price ₹899 · v5' }, log: { s: '', t: 'A: UPDATE … WHERE version=4 → 1 row (v5)\nB: UPDATE … WHERE version=4 → 0 rows' } }, m: ['+0', '0', '+0', 'detected'] },
    { tag: 'SOLUTION', n: 'ETag / If-Match', h: 'Expose it over HTTP: ETag + If-Match',
      p: ['`GET /products/88` returns `ETag: "v4"`. Updates must send `If-Match: "v4"`. On mismatch the API returns `412 Precondition Failed` with the current representation (or a link), and the UI shows "This product was changed by someone else", letting B merge their description edit onto v5.', 'Require If-Match on updates (428 Precondition Required if missing) for resources edited by multiple people.'],
      c: ['tip', 'Show users what changed and let them re-apply. Never just retry the stale write automatically.'],
      o: { log: { s: 'good', t: 'B: PUT If-Match "v4" → 412\nB reloads v5, re-applies description → 200 (v6)' }, db: { s: 'good', sub: 'price ₹899 · new description · v6' } }, f: [['b', 'api', 'acc2', 'If-Match v4'], ['api', 'b', 'bad', '412'], ['b', 'api', 'good', 'If-Match v5']], d: ['+ If-Match required', '~ Conflict shown to B'], m: ['0', '0', '0', '+yes'] },
    { tag: 'PROBLEM', n: 'Overselling', h: 'Case: two buyers, one item left',
      p: ['Stock is 1. Two checkouts read stock = 1 at the same time, both decide "available", both write stock = 0, and both orders succeed. You’ve sold an item you don’t have.', 'Same race, different shape.'],
      c: ['warn', 'Never "read stock, check in code, write stock" without atomicity.'],
      o: { db: { s: 'bad', sub: 'stock 0 · 2 orders placed' }, log: { s: 'bad', t: 'Buyer 1: read 1 → write 0 ✓\nBuyer 2: read 1 → write 0 ✓  ← oversold' } }, f: [['a', 'api', 'acc2', 'buy'], ['b', 'api', 'acc2', 'buy'], ['api', 'db', 'bad']], m: ['0', '!1', '0', 'no'] },
    { tag: 'SOLUTION', n: 'Atomic update', h: 'Atomic conditional updates',
      p: ['Let the database do check-and-set in one statement: `UPDATE products SET stock = stock - 1 WHERE id = 88 AND stock >= 1`. Exactly one buyer gets 1 row updated; the other gets 0 rows and a `409 Conflict: out of stock`.', 'No version needed for simple counters; the condition is the lock.'],
      c: ['key', 'Push invariants (stock ≥ 0, balance ≥ 0) into atomic statements or database constraints.'],
      o: { db: { s: 'good', sub: 'stock 0 · 1 order' }, log: { s: 'good', t: 'Buyer 1: 1 row → order placed\nBuyer 2: 0 rows → 409 out of stock' } }, m: ['0', '+0', '0', 'yes'] },
    { tag: 'TRADE-OFF', n: 'Pessimistic', h: 'When to lock pessimistically',
      p: ['`SELECT … FOR UPDATE` locks the row inside a short transaction so others wait. Useful when conflicts are frequent and the critical section is brief and server-side (e.g. allocating a seat).', 'Never hold database locks while waiting for a human or a slow external call.'],
      c: ['warn', 'Long-held locks cause timeouts and deadlocks. Keep pessimistic sections tiny.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: concurrency control',
      table: [['Problem', 'Technique', 'HTTP'], ['Concurrent edits by people', 'Version / optimistic lock', 'ETag + If-Match → 412'], ['Missing precondition', 'Require it', '428'], ['Counters, stock, balances', 'Atomic conditional UPDATE', '409 on failure'], ['Hot, short critical section', 'SELECT … FOR UPDATE', '—'], ['Invariants', 'DB constraints', '409 / 422']],
      c: ['tip', 'Ask of every write endpoint: what if two of these arrive at the same instant?'] },
  ],
  code: { title: 'SQL + FASTAPI', src: `-- optimistic: version check
UPDATE products SET price = :price, description = :desc, version = version + 1
WHERE id = :id AND version = :expected_version;      -- 0 rows → 412

-- atomic stock decrement
UPDATE products SET stock = stock - 1 WHERE id = :id AND stock >= 1;   -- 0 rows → 409

@app.patch("/products/{pid}")
def edit(pid: int, body: ProductPatch, if_match: str | None = Header(None)):
    if if_match is None: raise HTTPException(428, "If-Match required")
    if db.update_product(pid, body, expected=int(if_match.strip('"v'))) == 0:
        raise HTTPException(412, "Product changed since you loaded it")` },
  quiz: [
    ['Update with If-Match "v4" but current is v5. Response?', ['200', '412 Precondition Failed', '404'], 1, 'Precondition no longer holds.'],
    ['Safest way to decrement stock?', ['Read, check in code, write', 'UPDATE … SET stock = stock - 1 WHERE stock >= 1', 'Cache it'], 1, 'Atomic conditional update.'],
    ['When avoid pessimistic locks?', ['Short server-side sections', 'While waiting on a human or slow call', 'Never'], 1, 'Long locks cause contention.'],
  ],
},

'webhooks': {
  min: 13,
  learn: ['Push events to clients with webhooks', 'Sign payloads so receivers can verify them', 'Retry with backoff and track delivery', 'Handle duplicates and out-of-order delivery', 'Design event payloads (thin vs fat)', 'Protect the sender from SSRF and slow receivers'],
  met: ['Polling calls / day', 'Event delay', 'Delivery success', 'Spoofed events accepted'],
  nodes: {
    src: { x: 120, y: 230, l: 'Payments API', i: 'server', w: 170 },
    q: { x: 380, y: 230, l: 'Delivery queue', i: 'layers', sub: 'retries + backoff', w: 190 },
    rcv: { x: 690, y: 230, l: 'Merchant server', i: 'server', sub: 'POST /webhooks', w: 200 },
    att: { x: 690, y: 420, l: 'Attacker', i: 'bug', w: 150 },
    ev: { k: 'text', x: 400, y: 430, w: 380, l: 'EVENT', t: '{"id":"evt_91","type":"payment.succeeded","created":"2026-11-27T10:02:11Z","data":{"payment_id":"pay_77"}}' },
  },
  steps: [
    { tag: 'SETUP', n: 'Polling', h: 'Clients polling "is it done yet?"',
      p: ['Merchants need to know when a payment succeeds, a refund completes, or a dispute opens. Without push, they poll `GET /payments/{id}` every few seconds, millions of mostly pointless calls, and still learn about events late.', ''],
      c: ['key', 'A webhook is an HTTP POST *you* send to a URL the client registered, whenever an event happens.'],
      show: ['src', 'rcv'], f: [['rcv', 'src', 'bad', 'poll every 5 s']], m: ['!40M', '!~2.5 s avg', '—', '—'] },
    { tag: 'SOLUTION', n: 'Push', h: 'Send events when they happen',
      p: ['Clients register an endpoint and the event types they want. When `payment.succeeded` occurs, your system creates an event record and POSTs it to their URL. The receiver responds `2xx` quickly to acknowledge.', 'Polling drops to near zero; latency drops to seconds.'],
      c: ['tip', 'Give every event a unique `id`, a `type`, a timestamp and either the object or a reference to it.'],
      add: ['ev'], f: [['src', 'rcv', 'good', 'POST event']], d: ['- Polling replaced by push'], m: ['+~0', '+<1 s', '?', '?'] },
    { tag: 'PROBLEM', n: 'Spoofing', h: 'Anyone can POST to a public URL',
      p: ['The merchant’s webhook URL is just an HTTPS endpoint. An attacker who discovers it can send a fake `payment.succeeded` and get goods shipped without paying.', 'Receivers must be able to verify that an event really came from you.'],
      c: ['warn', 'Unverified webhooks are an open door. Receivers must check signatures on every event.'],
      add: ['att'], f: [['src', 'rcv', 'good'], ['att', 'rcv', 'bad', 'fake payment.succeeded']], m: ['0', '<1 s', '?', '!possible'] },
    { tag: 'SOLUTION', n: 'Signatures', h: 'Sign every payload',
      p: ['Each endpoint gets a secret. You send `Webhook-Signature: t=1764237731,v1=HMAC_SHA256(secret, t + "." + body)`. Receivers recompute the HMAC over the **raw** body with the timestamp, compare in constant time, and reject old timestamps (e.g. > 5 minutes) to block replays.', 'The Standard Webhooks specification describes this pattern.'],
      c: ['key', 'Verify against the raw request bytes. Re-serialising parsed JSON changes the bytes and breaks the signature.'],
      o: { att: { s: 'bad', badge: 'REJECTED' } }, f: [['src', 'rcv', 'good', 'signed'], ['att', 'rcv', 'bad', 'bad signature → 401']], d: ['+ HMAC signature + timestamp'], m: ['0', '<1 s', '?', '+no'] },
    { tag: 'PROBLEM', n: 'Receiver down', h: 'The receiver is down, slow or erroring',
      p: ['The merchant deploys and returns 502 for two minutes, or their handler takes 40 s because it processes the order synchronously. A single delivery attempt loses events.', ''],
      c: ['warn', 'Webhook delivery must assume the receiver will fail sometimes.'],
      o: { rcv: { s: 'bad', badge: '502' } }, f: [['src', 'rcv', 'bad', 'lost?']], m: ['0', '<1 s', '!93%', 'no'] },
    { tag: 'SOLUTION', n: 'Queue + retries', h: 'Deliver from a queue with retries',
      p: ['Put deliveries on a queue. Each attempt has a short timeout (5–10 s). Non-2xx or timeout → retry with exponential backoff over hours or days (1 min, 5 min, 30 min, 2 h…). Record every attempt; show delivery logs in the dashboard; let merchants replay events; disable endpoints that fail for days and notify the owner.', ''],
      c: ['tip', 'Tell receivers: acknowledge fast (2xx), then process asynchronously on your side.'],
      add: ['q'], o: { rcv: { s: '', badge: null } }, f: [['src', 'q', 'good', 'enqueue'], ['q', 'rcv', 'acc2', 'attempt 3 → 200']], d: ['+ Retries over 3 days', '+ Delivery log & replay'], m: ['0', '<1 s (p50)', '+99.97%', 'no'] },
    { tag: 'PROBLEM', n: 'Duplicates & order', h: 'Duplicates and out-of-order events',
      p: ['Retries mean receivers may get the same event twice (your 200 was lost). Parallel delivery means `payment.refunded` might arrive before `payment.succeeded`.', 'Webhooks are **at-least-once** and **not ordered**.'],
      c: ['warn', 'Receivers that process duplicates twice will ship twice or refund twice.'],
      o: { ev: { t: 'evt_91 payment.succeeded (delivered twice)\nevt_93 payment.refunded (arrived first)' } } },
    { tag: 'SOLUTION', n: 'Receiver rules', h: 'Make receivers idempotent and order-aware',
      p: ['Receivers store processed event IDs and skip repeats. For ordering, treat events as notifications and fetch the current state (`GET /payments/pay_77`), or compare timestamps/versions before applying. "Thin" events (IDs only) naturally push receivers to fetch fresh state.', ''],
      c: ['key', 'Dedupe by event ID; trust the API for current state, not the arrival order of events.'],
      f: [['q', 'rcv', 'good', 'event'], ['rcv', 'src', 'acc2', 'GET current state']] },
    { tag: 'CONCEPT', n: 'Sender safety', h: 'Protect yourself as the sender',
      p: ['Customer-supplied webhook URLs are an SSRF risk: block private IP ranges and metadata addresses after DNS resolution, require HTTPS, and send from a dedicated egress with known IPs (so receivers can allow-list you). Isolate slow receivers so one bad endpoint can’t clog delivery for everyone.', ''],
      c: ['warn', 'A webhook URL of `http://169.254.169.254/` must never be called.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: webhooks',
      table: [['Concern', 'Sender does', 'Receiver does'], ['Authenticity', 'HMAC signature + timestamp', 'Verify raw body, reject old'], ['Reliability', 'Queue, backoff retries, logs, replay', 'Return 2xx fast, process async'], ['Duplicates', 'Stable event IDs', 'Dedupe by ID'], ['Ordering', 'Timestamps / versions', 'Fetch current state'], ['Security', 'SSRF protection, HTTPS only, fixed IPs', 'Allow-list sender IPs (optional)']],
      c: ['tip', 'Ship an SDK helper for signature verification. Most receiver bugs live there.'],
      o: { att: { s: 'bad', badge: 'REJECTED' }, rcv: { s: 'good' } }, f: [['src', 'q', 'good'], ['q', 'rcv', 'good', 'signed, retried'], ['att', 'rcv', 'bad']], m: ['~0', '<1 s', '99.97%', 'no'] },
  ],
  code: { title: 'RECEIVER · FASTAPI', src: `import hmac, hashlib, time
from fastapi import Request, HTTPException

@app.post("/webhooks/payments")
async def receive(request: Request):
    raw = await request.body()                                   # raw bytes, not re-serialised JSON
    sig = dict(p.split("=", 1) for p in request.headers["Webhook-Signature"].split(","))
    if abs(time.time() - int(sig["t"])) > 300:
        raise HTTPException(401, "stale timestamp")
    expected = hmac.new(WEBHOOK_SECRET, f'{sig["t"]}.'.encode() + raw, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, sig["v1"]):
        raise HTTPException(401, "bad signature")
    event = json.loads(raw)
    if already_processed(event["id"]):                            # at-least-once → dedupe
        return {"ok": True}
    enqueue_processing(event)                                     # ack fast, work async
    return {"ok": True}` },
  quiz: [
    ['How does a receiver know an event is genuine?', ['Check the IP only', 'Verify the HMAC signature over the raw body', 'Trust HTTPS'], 1, 'Signatures prove origin.'],
    ['Webhook delivery semantics?', ['Exactly once, ordered', 'At-least-once, unordered', 'At-most-once'], 1, 'Dedupe and fetch state.'],
    ['Receiver handler takes 40 s. Better design?', ['Increase sender timeout', 'Return 2xx fast, process asynchronously', 'Ignore events'], 1, 'Ack quickly.'],
  ],
},
};
