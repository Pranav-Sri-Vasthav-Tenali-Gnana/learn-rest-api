// Module 13 · Testing & Observability (detailed)
export default {
'api-testing': {
  min: 12,
  learn: ['Structure tests as a pyramid: unit, integration, end-to-end', 'Unit-test services without HTTP', 'Integration-test endpoints with a real database', 'Test authorization with other users’ data', 'Use fixtures and factories', 'Run tests in CI on every change'],
  met: ['Test suite time', 'Bugs reaching prod', 'Authz tests', 'Flaky tests'],
  nodes: {
    pyr: { k: 'chips', x: 280, y: 230, w: 440, l: 'TEST PYRAMID', c: ['few E2E (staging)', 'some integration (HTTP + DB)', 'many unit (services)'] },
    ci: { x: 740, y: 120, l: 'CI pipeline', i: 'gear', sub: 'every pull request', w: 200 },
    db: { k: 'db', x: 740, y: 340, l: 'Test database', i: 'db', sub: 'container per run', w: 200, h: 72 },
  },
  steps: [
    { tag: 'SETUP', n: 'Manual testing', h: '"I tested it in Postman"',
      p: ['Every release, someone clicks through a Postman collection. It takes an hour, gets skipped under deadline, and misses edge cases. A refactor breaks pagination, and customers find it.', ''],
      c: ['key', 'Automated tests are the only way to change an API confidently and often.'],
      show: [], m: ['!manual 1 h', '!frequent', '0', '—'] },
    { tag: 'CONCEPT', n: 'Pyramid', h: 'The test pyramid',
      p: ['**Many unit tests** for business logic (fast, no network). **Some integration tests** that make real HTTP requests to your app with a real database (catch wiring, SQL, serialisation, status codes). **Few end-to-end tests** against a deployed staging environment for critical journeys.', ''],
      c: ['tip', 'Integration tests give the most confidence per test for APIs; unit tests give the fastest feedback.'],
      add: ['pyr'], m: ['—', '—', '0', '—'] },
    { tag: 'SOLUTION', n: 'Unit', h: 'Unit-test the service layer',
      p: ['Because handlers are thin, business rules live in services you can call directly: "cannot cancel a shipped order", "COD limit ₹2,000", "discount applies before tax". Use fakes for repositories and external clients.', 'Thousands of these run in seconds.'],
      c: ['tip', 'Name tests after behaviour: `test_cancel_rejected_after_shipping`.'], o: { pyr: { hl: [2] } }, m: ['8 s', 'fewer', '0', '0'] },
    { tag: 'SOLUTION', n: 'Integration', h: 'Integration-test endpoints with a real database',
      p: ['Spin up Postgres in a container (Testcontainers), run migrations, and call endpoints through the framework’s test client: assert status codes, headers (Location, ETag), JSON bodies and database side effects.', 'Each test runs in a transaction rolled back afterwards, or on a fresh schema, so tests stay independent.'],
      c: ['key', 'Test the HTTP contract: status, headers, body shape, and errors, not just the happy path.'],
      add: ['db'], o: { pyr: { hl: [1, 2] } }, m: ['+70 s', '+much fewer', '0', '0'] },
    { tag: 'SOLUTION', n: 'Authz tests', h: 'Test authorization explicitly',
      p: ['For every endpoint that takes an ID: create resources for user A, call as user B, expect 404/403. Call admin endpoints as a normal user, expect 403. Call without a token, expect 401.', 'These tests catch BOLA, the most common API vulnerability.'],
      c: ['warn', 'If no test tries another user’s ID, you don’t know whether your API leaks data.'], m: ['75 s', 'fewer', '+42', '0'] },
    { tag: 'SOLUTION', n: 'Factories', h: 'Fixtures and factories keep tests readable',
      p: ['Factories create valid objects with sensible defaults (`make_order(status="shipped")`) so each test states only what matters. Avoid giant shared fixture files that every test depends on.', 'Freeze time and fake external services (payments, email) for determinism.'],
      c: ['tip', 'Flaky tests usually come from shared state, real clocks, or real network calls. Remove them.'], m: ['75 s', 'fewer', '42', '+0'] },
    { tag: 'SOLUTION', n: 'CI', h: 'Run everything in CI on every change',
      p: ['Every pull request runs lint, unit and integration tests, spec lint, and the OpenAPI breaking-change diff. Merges are blocked on failure. Deploys to staging run a small E2E smoke suite.', ''],
      c: ['key', 'Tests that don’t run automatically on every change protect nothing.'],
      add: ['ci'], o: { pyr: { hl: [0, 1, 2] } }, f: [['ci', 'db', 'good', 'per run']], m: ['4 min total', '+rare', '42', '0'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: API testing',
      table: [['Layer', 'Tests', 'Speed'], ['Unit', 'Business rules in services', 'ms'], ['Integration', 'HTTP + real DB: status, headers, body, errors', 'seconds'], ['Authorization', 'Other users’ IDs, missing tokens, roles', 'seconds'], ['E2E smoke', 'Critical journeys on staging', 'minutes'], ['CI', 'All of the above per PR', '—']],
      c: ['tip', 'Write the authorization tests first; they protect your users’ data.'] },
  ],
  code: { title: 'PYTEST + FASTAPI TESTCLIENT', src: `from fastapi.testclient import TestClient

def test_create_order_returns_201_and_location(client: TestClient, alice_token):
    r = client.post("/v1/orders", json={"restaurant_id": "res_1", "items": [{"menu_item_id": "itm_7", "quantity": 2}],
                                        "delivery_slot": "2030-01-01T12:00:00Z"},
                    headers={"Authorization": f"Bearer {alice_token}"})
    assert r.status_code == 201
    assert r.headers["Location"].startswith("/v1/orders/ord_")
    assert r.json()["status"] == "placed"

def test_cannot_read_someone_elses_order(client, make_order, alice, bob_token):
    order = make_order(customer=alice)
    r = client.get(f"/v1/orders/{order.id}", headers={"Authorization": f"Bearer {bob_token}"})
    assert r.status_code == 404                     # no BOLA

def test_validation_errors_are_problem_details(client, alice_token):
    r = client.post("/v1/orders", json={"items": []}, headers={"Authorization": f"Bearer {alice_token}"})
    assert r.status_code == 422
    assert r.headers["content-type"].startswith("application/problem+json")` },
  quiz: [
    ['Which tests catch BOLA?', ['Load tests', 'Calling endpoints as another user with someone else’s IDs', 'Lint'], 1, 'Explicit authorization tests.'],
    ['Integration tests for APIs should assert…', ['Only the body', 'Status codes, headers, body and side effects', 'Only that it doesn’t crash'], 1, 'The full HTTP contract.'],
    ['Common cause of flaky tests?', ['Too many asserts', 'Shared state, real clocks, real network', 'Short names'], 1, 'Remove non-determinism.'],
  ],
},

'contract-testing': {
  min: 10,
  learn: ['Explain why integration tests miss consumer breakage', 'Validate implementation against the OpenAPI spec', 'Use consumer-driven contracts (Pact)', 'Detect breaking spec changes in CI', 'Choose provider-driven vs consumer-driven'],
  met: ['Breaks caught before release', 'Consumers covered', 'Spec drift', 'Teams coordinating manually'],
  nodes: {
    mob: { x: 130, y: 110, l: 'Mobile app', i: 'chat', sub: 'consumer', w: 170 },
    web: { x: 130, y: 350, l: 'Web app', i: 'globe', sub: 'consumer', w: 170 },
    broker: { k: 'db', x: 470, y: 230, l: 'Contract broker', i: 'db', sub: 'expectations', w: 200, h: 76 },
    api: { x: 800, y: 230, l: 'Orders API', i: 'server', sub: 'provider', w: 180 },
  },
  steps: [
    { tag: 'SETUP', n: 'Surprise', h: 'The backend’s tests pass. The app breaks.',
      p: ['The backend renames `eta` to `estimated_delivery` and updates its own tests. Everything is green. The mobile app, which reads `eta`, shows blank delivery times for every user.', 'Provider tests check what the provider thinks the contract is, not what consumers rely on.'],
      c: ['key', 'Contract testing verifies the agreement between consumer and provider, automatically, before release.'],
      show: ['mob', 'web', 'api'], o: { mob: { s: 'bad', badge: 'BROKEN' } }, f: [['mob', 'api', 'bad', 'expects eta']], m: ['!0', '0', '!yes', '!many'] },
    { tag: 'SOLUTION', n: 'Spec validation', h: 'Provider-driven: validate against the spec',
      p: ['Make the OpenAPI spec the contract. Tests (or middleware in staging) validate every real response against the spec: wrong types, missing required fields or undocumented status codes fail. Tools like Schemathesis also generate requests from the spec to find crashes and mismatches.', ''],
      c: ['tip', 'Property-based tools that fuzz endpoints from the spec find 500s you never thought to test.'], m: ['some', 'spec only', '+no', 'some'] },
    { tag: 'SOLUTION', n: 'Breaking diff', h: 'Block breaking spec changes',
      p: ['In CI, diff the PR’s spec against production’s with oasdiff or openapi-diff. Removing `eta` or changing its type is flagged as breaking, and the build fails unless it’s a new major version.', ''],
      c: ['key', 'Breaking-change detection on the spec is the cheapest safety net you can add.'], m: ['+most', 'spec only', 'no', 'some'] },
    { tag: 'SOLUTION', n: 'Consumer-driven', h: 'Consumer-driven contracts (Pact)',
      p: ['Each consumer records the requests it makes and the fields it actually uses ("GET /orders/1 → needs id, status, eta"). These contracts go to a broker. The provider’s CI replays every consumer’s contracts against the real API; if any expectation fails, the provider knows exactly which consumer would break.', 'Teams can deploy independently with confidence ("can I deploy?").'],
      c: ['tip', 'Consumer-driven contracts shine with many internal services owned by different teams.'],
      add: ['broker'], o: { mob: { s: '', badge: null } }, f: [['mob', 'broker', 'acc2', 'publish contract'], ['web', 'broker', 'acc2', 'publish contract'], ['broker', 'api', 'good', 'verify in CI']], d: ['+ Consumer contracts verified on every provider build'], m: ['+all', '+2 / 2', 'no', '+none'] },
    { tag: 'TRADE-OFF', n: 'Which', h: 'Provider-driven or consumer-driven?',
      p: ['Public APIs with unknown consumers: provider-driven (spec validation + breaking-change diffs + versioning). Internal APIs with known consumers: consumer-driven contracts add precision about what’s really used, so unused fields can be removed safely.', 'Many teams use both.'],
      c: ['tip', 'Start with spec diffs in CI; add Pact where coordination between teams hurts.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: contract testing',
      table: [['Technique', 'Catches'], ['Response validation vs spec', 'Implementation drift'], ['Spec fuzzing (Schemathesis)', 'Crashes, undocumented behaviour'], ['Breaking-change diff', 'Accidental contract breaks'], ['Consumer-driven (Pact)', 'Breaks for specific known consumers']],
      c: ['tip', 'The goal: no consumer learns about a breaking change from production.'] },
  ],
  quiz: [
    ['Why can provider tests pass while a consumer breaks?', ['Tests are slow', 'Provider tests check its own view, not consumers’ expectations', 'JSON is unstable'], 1, 'Contracts capture consumer needs.'],
    ['What does oasdiff in CI catch?', ['Slow queries', 'Breaking changes between spec versions', 'Typos in docs'], 1, 'Spec-level compatibility.'],
  ],
},

'load-testing': {
  min: 10,
  learn: ['Define load test goals from SLOs', 'Model realistic traffic', 'Run load, stress, spike and soak tests', 'Read latency percentiles and throughput', 'Find the bottleneck', 'Test in production-like environments'],
  met: ['Throughput', 'p95 latency', 'Error rate', 'Bottleneck'],
  nodes: {
    k6: { x: 140, y: 230, l: 'Load generator', i: 'chart', sub: 'k6 / Locust', w: 190 },
    api: { x: 440, y: 230, l: 'API ×4', i: 'server', v: 45, w: 170 },
    db: { k: 'db', x: 740, y: 230, l: 'Database', i: 'db', v: 30, w: 170, h: 76 },
    res: { k: 'text', x: 470, y: 430, w: 600, l: 'RESULTS', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Launch day', h: 'Will it survive the sale?',
      p: ['Marketing plans a flash sale: 10× normal traffic for an hour. Nobody knows whether the API will cope, or what breaks first.', 'Finding out live is the expensive way.'],
      c: ['key', 'Load testing answers: how much traffic can we handle within our latency/error targets, and what fails first?'],
      show: ['api', 'db'], m: ['?', '?', '?', '?'] },
    { tag: 'SOLUTION', n: 'Goals & model', h: 'Set goals and model real traffic',
      p: ['Goal from SLOs: "p95 < 300 ms and errors < 0.1% at 3,000 requests/s". Model the mix from production: 60% browse menus, 25% view orders, 10% create orders, 5% search, with realistic think times, data variety and auth.', 'Hitting one cached endpoint proves nothing.'],
      c: ['warn', 'Unrealistic tests (one URL, one user, no auth) give false confidence.'],
      add: ['k6'], f: [['k6', 'api', 'acc2', 'realistic mix']], m: ['target 3,000/s', '< 300 ms', '< 0.1%', '?'] },
    { tag: 'CONCEPT', n: 'Test types', h: 'Load, stress, spike, soak',
      p: ['**Load**: expected peak, check SLOs. **Stress**: push beyond until it breaks, to find limits and failure modes. **Spike**: sudden jump (0 → 10×), testing autoscaling and queues. **Soak**: hours at normal load, finding memory leaks and connection exhaustion.', ''],
      c: ['tip', 'Run all four before big events; soak tests catch the bugs that appear at 3 a.m.'] },
    { tag: 'CASE', n: 'Find bottleneck', h: 'Case: latency climbs at 1,800 req/s',
      p: ['At 1,800 req/s p95 jumps from 120 ms to 2 s and errors appear. API CPU is only 50%, but the database shows 100% of connections in use and a slow query on `orders` without an index.', 'Load tests are useful because they point to the real bottleneck.'],
      c: ['key', 'Watch every layer during the test: CPU, memory, connection pools, DB queries, queue depth.'],
      o: { db: { v: 100, s: 'bad', sub: 'pool exhausted · seq scan' }, api: { v: 50 }, res: { s: 'bad', t: '1,800 req/s → p95 2.1 s, errors 3.2%' } }, f: [['k6', 'api', 'acc2'], ['api', 'db', 'bad', 'waiting for connections']], m: ['1,800/s', '!2.1 s', '!3.2%', '!DB'] },
    { tag: 'SOLUTION', n: 'Fix & retest', h: 'Fix, then re-run',
      p: ['Add the missing index, right-size the connection pool, cache the menu responses. Re-run: 4,200 req/s with p95 180 ms. Then stress further to find the next limit, which is now API CPU and solved by autoscaling.', 'Repeat until the target has comfortable headroom.'],
      c: ['tip', 'Keep load tests in the repo and run them before major releases, not just once.'],
      add: ['res'], o: { db: { v: 55, s: '', sub: 'indexed, pool sized' }, api: { v: 70 }, res: { s: 'good', t: '4,200 req/s → p95 180 ms, errors 0.02%' } }, f: [['k6', 'api', 'acc2'], ['api', 'db', 'good']], d: ['+ Index + pool sizing + caching', '~ Capacity 1,800 → 4,200 req/s'], m: ['+4,200/s', '+180 ms', '+0.02%', 'API CPU'] },
    { tag: 'TRADE-OFF', n: 'Environment', h: 'Where to run load tests',
      p: ['A staging environment one-tenth the size of production gives misleading numbers. Use production-like infrastructure and data volumes, or carefully run tests against production off-peak with synthetic accounts and safeguards.', 'Never load test third-party APIs you depend on without permission; stub them.'],
      c: ['warn', 'Load-testing a payment provider’s production API can get your account suspended. Use their sandbox or stubs.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: load testing',
      table: [['Type', 'Question'], ['Load', 'Do we meet SLOs at expected peak?'], ['Stress', 'Where and how do we break?'], ['Spike', 'Do we survive sudden surges?'], ['Soak', 'Do we degrade over hours?'], ['Analysis', 'Percentiles + per-layer metrics → bottleneck']],
      c: ['tip', 'Report p50, p95, p99 and error rate per endpoint; averages hide the users who suffer.'] },
  ],
  code: { title: 'K6 (JAVASCRIPT)', src: `import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  scenarios: { peak: { executor: "ramping-arrival-rate", startRate: 200, timeUnit: "1s",
    preAllocatedVUs: 500, stages: [{ target: 3000, duration: "5m" }, { target: 3000, duration: "15m" }] } },
  thresholds: { http_req_duration: ["p(95)<300"], http_req_failed: ["rate<0.001"] },
};
const H = { headers: { Authorization: \`Bearer \${__ENV.TOKEN}\` } };

export default function () {
  const r = Math.random();
  if (r < 0.6) http.get(\`\${__ENV.BASE}/v1/restaurants/\${1 + Math.floor(Math.random() * 500)}/menu\`, H);
  else if (r < 0.85) http.get(\`\${__ENV.BASE}/v1/orders?limit=20\`, H);
  else check(http.post(\`\${__ENV.BASE}/v1/orders\`, JSON.stringify(sampleOrder()), H), { "201": (x) => x.status === 201 });
  sleep(Math.random() * 2);
}` },
  quiz: [
    ['Which test finds memory leaks?', ['Spike', 'Soak (hours at normal load)', 'Unit'], 1, 'Leaks show over time.'],
    ['Why model a realistic request mix?', ['Prettier charts', 'Single-endpoint tests give false confidence', 'k6 requires it'], 1, 'Real traffic stresses different paths.'],
    ['Report which latency figures?', ['Average only', 'p50, p95, p99', 'Minimum'], 1, 'Percentiles reveal tail pain.'],
  ],
},

'logging-tracing': {
  min: 11,
  learn: ['Write structured JSON logs', 'Propagate request and trace IDs', 'Use the three signals: logs, metrics, traces', 'Instrument with OpenTelemetry', 'Track RED metrics per endpoint', 'Keep sensitive data out of telemetry'],
  met: ['Time to find cause', 'Correlated', 'PII in logs', 'Signals'],
  nodes: {
    gw: { x: 120, y: 230, l: 'Gateway', i: 'shield', w: 150 },
    ord: { x: 350, y: 120, l: 'Orders API', i: 'server', w: 160 },
    pay: { x: 350, y: 350, l: 'Payments API', i: 'dollar', w: 170 },
    db: { k: 'db', x: 590, y: 230, l: 'Postgres', i: 'db', w: 150, h: 66 },
    obs: { x: 860, y: 230, l: 'Observability', i: 'chart', sub: 'logs · metrics · traces', w: 210 },
    trace: { k: 'text', x: 470, y: 440, w: 560, l: 'TRACE trace_id=7c1e…', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Needle', h: '"Checkout was slow for me at 2:14"',
      p: ['A customer complains. You have three services, each writing unstructured text logs to different places, with no way to connect the gateway log line to the orders service log line to the slow database query.', 'Hours of grepping.'],
      c: ['key', 'Observability means being able to answer new questions about production from the data you already emit.'],
      show: ['gw', 'ord', 'pay', 'db'], f: [['gw', 'ord', 'acc2'], ['ord', 'pay', 'acc2'], ['ord', 'db', 'acc2']], m: ['!hours', 'no', '?', '1'] },
    { tag: 'SOLUTION', n: 'Structured logs', h: 'Structured logs with context',
      p: ['Log JSON with consistent fields: timestamp, level, service, `request_id`, `trace_id`, user/account ID (pseudonymous), route, status, duration, error type. Searchable and aggregatable instead of free text.', 'Log events and decisions, not every variable.'],
      c: ['warn', 'Never log tokens, passwords, full card numbers or unnecessary personal data. Redact in the logging middleware.'],
      add: ['obs'], f: [['gw', 'ord', 'acc2'], ['ord', 'pay', 'acc2'], ['ord', 'db', 'acc2'], ['ord', 'obs', 'dim', 'JSON logs']], m: ['30 min', 'partly', '+no', '1'] },
    { tag: 'SOLUTION', n: 'Propagate IDs', h: 'Propagate a trace ID across services',
      p: ['The gateway starts a trace and passes the W3C `traceparent` header to every downstream call. Every service logs the same `trace_id` and reports spans for its work. Return the request ID to clients so support can look it up.', ''],
      c: ['key', 'One ID that follows the request everywhere turns hours of searching into one query.'],
      f: [['gw', 'ord', 'acc2', 'traceparent'], ['ord', 'pay', 'acc2', 'traceparent'], ['ord', 'db', 'acc2'], ['gw', 'obs', 'dim'], ['ord', 'obs', 'dim'], ['pay', 'obs', 'dim']], m: ['10 min', '+yes', 'no', '1'] },
    { tag: 'SOLUTION', n: 'Traces', h: 'Distributed traces show where time went',
      p: ['A trace is a tree of **spans**: gateway 1,920 ms → orders 1,880 ms → payments call 1,700 ms → provider HTTP 1,690 ms. The slow part is obvious: the payment provider, not your code.', 'OpenTelemetry auto-instruments common frameworks, HTTP clients and DB drivers.'],
      c: ['tip', 'Sample traces (e.g. 10%, plus all errors and slow requests) to control cost.'],
      add: ['trace'], o: { trace: { t: 'gateway 1,920 ms\n└ orders 1,880 ms\n   ├ db 35 ms\n   └ payments 1,700 ms\n      └ provider HTTP 1,690 ms  ← slow' }, pay: { s: 'hot' } }, m: ['+2 min', 'yes', 'no', '2'] },
    { tag: 'SOLUTION', n: 'Metrics', h: 'Metrics: RED per endpoint',
      p: ['Metrics are cheap numbers over time. For every endpoint track **R**ate (requests/s), **E**rrors (5xx and 4xx rates), **D**uration (p50/p95/p99). Add saturation: CPU, memory, pool usage, queue depth.', 'Dashboards and alerts are built on metrics; traces and logs explain them.'],
      c: ['key', 'Metrics tell you *that* something is wrong; traces tell you *where*; logs tell you *why*.'], m: ['2 min', 'yes', 'no', '+3'] },
    { tag: 'CONCEPT', n: 'OpenTelemetry', h: 'OpenTelemetry: one standard for all three',
      p: ['OpenTelemetry (OTel) provides vendor-neutral SDKs and a collector for traces, metrics and logs. Instrument once; send to any backend (Grafana stack, Datadog, Honeycomb, cloud tools). Use semantic conventions (`http.route`, `http.response.status_code`) so dashboards work across services.', ''],
      c: ['tip', 'Label metrics with the route template (`/orders/{id}`), not the raw URL, or cardinality explodes.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: logs, metrics, traces',
      table: [['Signal', 'Answers', 'Example'], ['Metrics', 'Is something wrong? How much?', 'p95 latency of POST /orders'], ['Traces', 'Where did the time go?', 'Span tree across services'], ['Logs', 'What exactly happened?', 'Structured event with trace_id'], ['IDs', 'Connect them all', 'traceparent, request_id'], ['Hygiene', 'Safe telemetry', 'Redaction, sampling, low cardinality']],
      c: ['tip', 'Instrument before launch; you can’t retroactively trace yesterday’s incident.'] },
  ],
  code: { title: 'PYTHON · OPENTELEMETRY + STRUCTURED LOGS', src: `from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
from opentelemetry.instrumentation.httpx import HTTPXClientInstrumentor
from opentelemetry.instrumentation.sqlalchemy import SQLAlchemyInstrumentor
import structlog

FastAPIInstrumentor.instrument_app(app)       # spans for every request, propagates traceparent
HTTPXClientInstrumentor().instrument()        # spans for outbound calls
SQLAlchemyInstrumentor().instrument(engine=engine)

log = structlog.get_logger()

@app.middleware("http")
async def access_log(request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    log.info("request", route=request.scope.get("route").path if request.scope.get("route") else None,
             method=request.method, status=response.status_code,
             duration_ms=round((time.perf_counter() - start) * 1000, 1),
             trace_id=current_trace_id(), request_id=request.state.request_id)
    response.headers["X-Request-Id"] = request.state.request_id
    return response` },
  quiz: [
    ['Which header propagates trace context between services?', ['X-Forwarded-For', 'traceparent', 'Accept'], 1, 'W3C Trace Context.'],
    ['RED metrics are…', ['Read, Edit, Delete', 'Rate, Errors, Duration', 'Redis, Elastic, Datadog'], 1, 'Per-endpoint health.'],
    ['Why label metrics by route template?', ['Shorter names', 'Avoid cardinality explosion from raw IDs', 'Required by HTTP'], 1, '/orders/{id}, not /orders/4411.'],
  ],
},

'slos-monitoring': {
  min: 10,
  learn: ['Define SLIs and SLOs for an API', 'Use error budgets to balance speed and reliability', 'Alert on symptoms users feel', 'Use burn-rate alerts', 'Build useful dashboards', 'Run incident response and postmortems'],
  met: ['Availability (30d)', 'p95 latency', 'Error budget left', 'Pages / week'],
  nodes: {
    sli: { k: 'chips', x: 270, y: 110, w: 440, l: 'SLIs', c: ['good requests / all requests', 'p95 latency < 300 ms', 'webhook delivery < 1 min'] },
    slo: { k: 'text', x: 760, y: 110, w: 340, l: 'SLO', t: '99.9% of requests succeed in < 300 ms over 30 days' },
    bud: { k: 'text', x: 270, y: 330, w: 440, l: 'ERROR BUDGET', t: '0.1% of 260M requests = 260,000 bad requests / month' },
    alert: { x: 760, y: 330, l: 'Alerting', i: 'flag', sub: '200 alerts / week', w: 200 },
  },
  steps: [
    { tag: 'SETUP', n: 'Alert fatigue', h: '200 alerts a week, and the real outage was missed',
      p: ['CPU over 80%, one pod restarted, disk at 70%: alerts fire constantly, on-call engineers mute them, and when checkout actually fails for 20 minutes, nobody notices until Twitter does.', ''],
      c: ['key', 'Alert on what users experience (errors, latency), measured against targets you’ve agreed, not on every internal metric.'],
      show: ['alert'], o: { alert: { s: 'bad' } }, m: ['?', '?', '?', '!200'] },
    { tag: 'SOLUTION', n: 'SLIs', h: 'SLIs: measure what users feel',
      p: ['A **Service Level Indicator** is a ratio of good events to total events: successful (non-5xx) requests within 300 ms, out of all requests. Measured at the edge (gateway/load balancer), per critical endpoint group (checkout, browse, auth).', ''],
      c: ['tip', 'Count 5xx and timeouts as bad; 4xx are usually client errors (but watch 429s you caused).'],
      add: ['sli'], m: ['measured', 'measured', '?', '200'] },
    { tag: 'SOLUTION', n: 'SLOs', h: 'SLOs: the target',
      p: ['A **Service Level Objective** sets the target over a window: "99.9% of checkout requests succeed within 300 ms over 30 days". Not 100%: perfection is impossibly expensive and users can’t tell 99.99% from 100% through their own flaky networks.', 'SLOs are internal targets; SLAs are contractual promises with penalties, set looser than SLOs.'],
      c: ['key', 'Choose SLOs from user expectations and business impact, per user journey.'],
      add: ['slo'], m: ['99.95%', '210 ms', '?', '200'] },
    { tag: 'SOLUTION', n: 'Error budget', h: 'Error budgets turn SLOs into decisions',
      p: ['99.9% leaves a 0.1% **error budget**: about 43 minutes of full downtime a month, or the equivalent in failed requests. Budget remaining → ship features faster, take risks. Budget burnt → freeze risky changes, invest in reliability.', 'It turns "move fast vs be stable" from an argument into a number.'],
      c: ['tip', 'Agree in advance what happens when the budget runs out. That agreement is the point.'],
      add: ['bud'], m: ['99.95%', '210 ms', '+52%', '200'] },
    { tag: 'SOLUTION', n: 'Burn-rate alerts', h: 'Alert on budget burn rate',
      p: ['Instead of static thresholds, alert when the error budget is being consumed too fast: e.g. page if the last hour burned 2% of the monthly budget (14× normal rate), ticket if the last 6 hours burned 5%. Fast burns page immediately; slow burns become daytime tickets.', 'Pages drop to a handful a week, and each one matters.'],
      c: ['key', 'Page humans only for user-impacting problems that need action now.'],
      o: { alert: { s: 'good', sub: 'burn-rate alerts: 3 / week' } }, d: ['- Noisy infrastructure alerts', '+ Multi-window burn-rate alerts'], m: ['99.95%', '210 ms', '52%', '+3'] },
    { tag: 'SOLUTION', n: 'Dashboards', h: 'Dashboards that answer questions',
      p: ['Top: SLO status and budget remaining per journey. Then RED metrics per endpoint, dependencies (DB, payment provider, queues) and recent deploys marked on graphs. Link from every panel to traces and logs.', ''],
      c: ['tip', 'Deploy markers on graphs answer "did we just break it?" in seconds.'] },
    { tag: 'CONCEPT', n: 'Incidents', h: 'Incidents and postmortems',
      p: ['When an alert fires: one incident commander, a status page update, mitigation first (roll back, fail over, shed load), root cause later. Afterwards a **blameless postmortem**: timeline, impact (budget consumed), contributing causes, and action items with owners.', ''],
      c: ['warn', 'Blame makes people hide information. Blameless reviews make systems better.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: SLOs & monitoring',
      table: [['Term', 'Meaning'], ['SLI', 'Good events / total events'], ['SLO', 'Target for an SLI over a window'], ['SLA', 'Contract with consequences (looser)'], ['Error budget', '1 − SLO: allowed unreliability'], ['Burn-rate alert', 'Page when budget burns too fast'], ['Postmortem', 'Blameless learning after incidents']],
      c: ['tip', 'Start with one SLO for your most important journey (checkout) and build from there.'] },
  ],
  quiz: [
    ['An SLO of 99.9% over 30 days allows roughly…', ['4 minutes downtime', '43 minutes downtime', '7 hours downtime'], 1, '0.1% of 30 days ≈ 43 min.'],
    ['What should page an engineer at night?', ['CPU > 80%', 'Fast error-budget burn affecting users', 'Disk at 60%'], 1, 'User impact needing action.'],
    ['SLA vs SLO?', ['Same thing', 'SLA is a contractual promise, usually looser than the internal SLO', 'SLO has penalties'], 1, 'Keep margin.'],
  ],
},
};
