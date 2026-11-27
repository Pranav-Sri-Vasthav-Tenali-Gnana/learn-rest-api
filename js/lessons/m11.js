// Module 11 · Building an API (detailed)
export default {
'routing-handlers': {
  min: 12,
  learn: ['Map HTTP method + path to handler functions', 'Read path, query, header and body parameters', 'Return status codes and headers deliberately', 'Use middleware for cross-cutting concerns', 'Compare FastAPI and Express idioms', 'Keep handlers thin'],
  met: ['Endpoints', 'Lines per handler', 'Cross-cutting code duplicated', 'Status codes correct'],
  nodes: {
    req: { k: 'text', x: 200, y: 100, w: 340, l: 'INCOMING', t: 'GET /v1/restaurants/42/orders?status=placed\nAuthorization: Bearer …' },
    mw: { k: 'chips', x: 200, y: 300, w: 340, l: 'MIDDLEWARE', c: ['request id', 'logging', 'auth', 'rate limit', 'errors → problem+json'] },
    router: { x: 560, y: 200, l: 'Router', i: 'route', sub: 'method + path', w: 170 },
    h: { x: 820, y: 120, l: 'Handler', i: 'code', sub: 'list_orders()', w: 180 },
    svc: { x: 820, y: 320, l: 'Service layer', i: 'layers', sub: 'business logic', w: 190 },
  },
  steps: [
    { tag: 'SETUP', n: 'From HTTP to code', h: 'A request arrives. Which code runs?',
      p: ['A web framework’s first job is **routing**: match the method and path (`GET /v1/restaurants/{rid}/orders`) to a handler function, extract parameters, call it, and turn the return value into an HTTP response.', 'FastAPI (Python) and Express (Node.js) are two popular choices; the ideas are the same everywhere.'],
      c: ['key', 'Route = method + path template → handler. Path templates (`{rid}`) capture variables.'],
      show: ['req', 'router', 'h'], f: [['req', 'router', 'acc2'], ['router', 'h', 'good', 'match']], m: ['1', '?', '?', '?'] },
    { tag: 'CONCEPT', n: 'Parameters', h: 'Four places parameters come from',
      p: ['**Path** (`rid=42`) identifies the resource. **Query** (`status=placed`) filters or modifies. **Headers** (`Authorization`, `Idempotency-Key`) carry metadata. **Body** (JSON) carries the data for POST/PUT/PATCH.', 'Typed frameworks parse and validate each automatically: `rid: int` rejects `/restaurants/abc` with a 422 before your code runs.'],
      c: ['tip', 'Declare parameter types and constraints in the signature; let the framework do the parsing and error responses.'] },
    { tag: 'SOLUTION', n: 'Responses', h: 'Return the right status and headers',
      p: ['Defaults are often 200 for everything. Be explicit: creation returns `201` with a `Location` header; deletes return `204`; async work returns `202`. Set `Cache-Control`, `ETag` and rate-limit headers where relevant.', 'Use response models so the output shape is documented and filtered.'],
      c: ['warn', 'A handler that returns 200 with `{"error": …}` breaks every client, cache and monitor downstream.'],
      o: { h: { sub: '→ 200, ETag, Cache-Control' } }, m: ['1', '?', '?', '+yes'] },
    { tag: 'PROBLEM', n: 'Copy-paste', h: 'Twenty handlers, twenty copies of the same code',
      p: ['Every handler starts with "parse token, check user, log request, catch exceptions, format errors". Copies drift: one forgets the auth check, another returns errors in a different shape.', ''],
      c: ['warn', 'Security checks copied into handlers will eventually be forgotten in one of them.'],
      o: { h: { s: 'bad', sub: '60 lines: auth, logs, errors, logic' } }, m: ['20', '!60', '!yes', 'mostly'] },
    { tag: 'SOLUTION', n: 'Middleware', h: 'Middleware and dependencies for cross-cutting concerns',
      p: ['**Middleware** wraps every request: assign a request ID, log, enforce rate limits, convert exceptions to problem+json. **Dependencies** (FastAPI `Depends`, Express route middleware) inject per-route needs such as "current user" or "require scope orders:read".', 'Handlers now contain only the endpoint’s own logic.'],
      c: ['key', 'Cross-cutting concerns belong in one place. Handlers declare what they need; the framework provides it.'],
      add: ['mw'], o: { h: { s: '', sub: '8 lines' } }, f: [['req', 'mw', 'acc2'], ['mw', 'router', 'good'], ['router', 'h', 'good']], d: ['- Duplicated auth/logging/error code', '+ Middleware + dependencies'], m: ['20', '+8', '+no', 'yes'] },
    { tag: 'SOLUTION', n: 'Thin handlers', h: 'Keep handlers thin: delegate to a service layer',
      p: ['The handler translates HTTP ↔ domain: read parameters, call `orders_service.list(restaurant_id, status, user)`, map the result to a response model. Business rules live in the service layer, which knows nothing about HTTP and is easy to unit test.', 'The same service can back a CLI, a queue worker or a second API.'],
      c: ['tip', 'If a handler imports the database driver directly, it’s doing too much.'],
      add: ['svc'], f: [['req', 'mw', 'acc2'], ['mw', 'router', 'good'], ['router', 'h', 'good'], ['h', 'svc', 'good', 'call']] },
    { tag: 'CONCEPT', n: 'FastAPI vs Express', h: 'Same ideas, two idioms',
      p: ['**FastAPI**: decorators define routes; type hints + Pydantic give validation and automatic OpenAPI docs; `Depends` handles injection; async support built in. **Express**: `app.get(path, ...middlewares, handler)`; validation via libraries like Zod; OpenAPI via add-ons; huge middleware ecosystem.', 'Pick by your team’s language; design principles carry over.'],
      c: ['tip', 'Whatever the framework: typed inputs, explicit outputs, middleware for cross-cutting work, thin handlers.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: routing & handlers',
      table: [['Concern', 'Where it lives'], ['Method + path → code', 'Router'], ['Parsing & validation', 'Typed parameters / schemas'], ['Auth, logging, errors, limits', 'Middleware / dependencies'], ['Business rules', 'Service layer'], ['Status codes & headers', 'Handler, explicitly'], ['Output shape', 'Response models']],
      c: ['tip', 'Read a handler: if you can’t tell in 10 seconds what it does, move code out of it.'] },
  ],
  code: { title: 'FASTAPI & EXPRESS', src: `# ---- FastAPI ----
@app.get("/v1/restaurants/{rid}/orders", response_model=Page[OrderSummary])
def list_orders(rid: int, status: OrderStatus | None = None, limit: int = Query(20, le=100),
                user: User = Depends(require_scope("orders:read"))):
    return orders_service.list(restaurant_id=rid, status=status, limit=limit, actor=user)

@app.post("/v1/orders", status_code=201)
def create_order(body: OrderIn, response: Response, user: User = Depends(current_user)):
    order = orders_service.create(body, actor=user)
    response.headers["Location"] = f"/v1/orders/{order.id}"
    return order

// ---- Express ----
app.get("/v1/restaurants/:rid/orders", requireScope("orders:read"), validate(listSchema),
  async (req, res) => {
    const page = await ordersService.list({ restaurantId: req.params.rid, ...req.query, actor: req.user });
    res.json(page);
  });` },
  quiz: [
    ['Where should "check the user’s token" live?', ['Copied in every handler', 'Middleware / dependency', 'In the database'], 1, 'One place, applied consistently.'],
    ['Which status for a successful create?', ['200', '201 with Location', '204'], 1, 'Signal the new resource.'],
    ['What belongs in the service layer?', ['HTTP headers', 'Business rules', 'Route paths'], 1, 'Keep HTTP out of domain logic.'],
  ],
},

'models-validation': {
  min: 11,
  learn: ['Define separate input, output and database models', 'Validate types, formats and constraints declaratively', 'Write custom validators for cross-field rules', 'Generate OpenAPI schemas from models', 'Prevent mass assignment and data leaks', 'Version models alongside the API'],
  met: ['Models', 'Validation coverage', 'Leaked fields', 'Docs in sync'],
  nodes: {
    inm: { k: 'text', x: 210, y: 120, w: 360, l: 'OrderCreate (input)', t: 'restaurant_id: str\nitems: list[Item] (1–50)\ndelivery_slot: datetime (future)\nnote: str ≤ 200 chars' },
    db: { k: 'text', x: 600, y: 230, w: 320, l: 'Order (DB / domain)', t: 'id, customer_id, status, total_paise,\ninternal_risk_score, created_at, …' },
    out: { k: 'text', x: 210, y: 370, w: 360, l: 'OrderOut (output)', t: 'id, status, total {amount, currency},\nrestaurant {id, name}, created_at' },
    docs: { x: 890, y: 400, l: 'OpenAPI', i: 'doc', sub: 'generated', w: 160 },
  },
  steps: [
    { tag: 'SETUP', n: 'One model', h: 'One model for everything causes trouble',
      p: ['A single `Order` class is used for the request body, the database row and the response. Clients can now *send* `status` and `total` (and set their own price), and responses *leak* `internal_risk_score`.', ''],
      c: ['key', 'Separate models for what clients send, what you store, and what clients receive.'],
      show: ['db'], o: { db: { s: 'bad', l: 'Order (used for input, DB AND output)' } }, m: ['1', 'partial', '!yes', 'no'] },
    { tag: 'SOLUTION', n: 'Input model', h: 'Input models: only writable fields, with rules',
      p: ['`OrderCreate` lists exactly the fields a client may send, each with type and constraints: 1–50 items, quantity 1–20, note ≤ 200 chars, delivery slot in the future. Unknown fields are rejected (or ignored).', 'The server sets `status`, `total`, `customer_id` itself.'],
      c: ['tip', 'Configure models to forbid extra fields during development so client typos surface immediately.'],
      add: ['inm'], o: { db: { s: '', l: 'Order (DB / domain)' } }, d: ['+ Input model with constraints', '- Clients can no longer set status/total'], m: ['2', '+most', '!yes', 'no'] },
    { tag: 'SOLUTION', n: 'Output model', h: 'Output models: an explicit public shape',
      p: ['`OrderOut` defines what clients see: public fields, nested summaries, money as an object. The framework filters the domain object through it, so new internal columns never leak by accident.', ''],
      c: ['key', 'Output models are a security boundary: anything not listed isn’t sent.'],
      add: ['out'], f: [['inm', 'db', 'good', 'create'], ['db', 'out', 'good', 'serialize']], d: ['- internal_risk_score no longer leaked'], m: ['3', 'most', '+no', 'no'] },
    { tag: 'SOLUTION', n: 'Custom rules', h: 'Cross-field and custom validators',
      p: ['Some rules involve several fields: "delivery slot must be within restaurant opening hours", "if payment_method is cod, total ≤ ₹2,000". Model validators check shape-level rules; rules needing data (stock, opening hours) belong in the service layer.', 'Both produce structured, field-specific errors.'],
      c: ['tip', 'Validators that need a database query belong in the service, not the model.'] },
    { tag: 'SOLUTION', n: 'Generated docs', h: 'Models generate the OpenAPI schema',
      p: ['In FastAPI, Pydantic models become JSON Schema in the OpenAPI document automatically; Express projects get the same with Zod-to-OpenAPI or similar. Docs, client SDKs and validation share one definition, so they can’t drift apart.', ''],
      c: ['key', 'One source of truth: the model drives validation, serialisation and documentation.'],
      add: ['docs'], f: [['inm', 'docs', 'acc2'], ['out', 'docs', 'acc2']], m: ['3', '+full', 'no', '+yes'] },
    { tag: 'CASE', n: 'Versions', h: 'Case: evolving models safely',
      p: ['You need to rename `note` to `instructions`. Adding `instructions` while still accepting `note` (and returning both for a while) keeps old clients working. Breaking removals go into the next major version’s models.', 'Spec diffs in CI flag accidental breaking changes to models.'],
      c: ['warn', 'Renaming a field in a shared model silently changes the public API.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: models & validation',
      table: [['Model', 'Purpose', 'Contains'], ['Input (Create/Update)', 'What clients may send', 'Writable fields + constraints'], ['Domain / DB', 'What you store', 'Everything internal'], ['Output', 'What clients see', 'Public fields only'], ['Validators', 'Shape rules', 'Cross-field checks'], ['Service checks', 'Data rules', 'Stock, hours, permissions']],
      c: ['tip', 'Use separate Create and Update (PATCH, all-optional) input models.'] },
  ],
  code: { title: 'PYDANTIC v2', src: `from datetime import datetime, timezone
from pydantic import BaseModel, Field, ConfigDict, model_validator

class Item(BaseModel):
    menu_item_id: str
    quantity: int = Field(ge=1, le=20)

class OrderCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")          # reject unknown fields
    restaurant_id: str
    items: list[Item] = Field(min_length=1, max_length=50)
    delivery_slot: datetime
    note: str | None = Field(None, max_length=200)

    @model_validator(mode="after")
    def slot_in_future(self):
        if self.delivery_slot <= datetime.now(timezone.utc):
            raise ValueError("delivery_slot must be in the future")
        return self

class OrderOut(BaseModel):                             # explicit public shape
    id: str; status: str; total: Money; created_at: datetime` },
  quiz: [
    ['Why separate input and output models?', ['Speed', 'Prevent mass assignment and data leaks', 'Required by JSON'], 1, 'Control what goes in and out.'],
    ['"Stock must be available" belongs in…', ['The input model', 'The service layer', 'The router'], 1, 'Needs data.'],
    ['What does extra="forbid" do?', ['Hides fields', 'Rejects unknown fields in requests', 'Compresses JSON'], 1, 'Surfaces typos and blocks extras.'],
  ],
},

'data-layer': {
  min: 12,
  learn: ['Structure data access with repositories', 'Use transactions for multi-step writes', 'Choose isolation levels sensibly', 'Keep external calls out of transactions', 'Use the outbox pattern for reliable events', 'Manage connection pools and migrations'],
  met: ['Partial writes', 'Lost events', 'Lock time', 'Pool usage'],
  nodes: {
    h: { x: 130, y: 230, l: 'Service: place_order', i: 'layers', w: 200 },
    tx: { x: 440, y: 230, l: 'DB transaction', i: 'lock', sub: 'BEGIN … COMMIT', w: 190 },
    t1: { k: 'chips', x: 760, y: 110, w: 300, l: 'WRITES', c: ['INSERT order', 'INSERT order_items', 'UPDATE stock'] },
    ob: { k: 'db', x: 760, y: 300, l: 'outbox table', i: 'db', sub: 'events to publish', w: 190, h: 70 },
    bus: { x: 760, y: 450, l: 'Message bus', i: 'route', w: 170 },
  },
  steps: [
    { tag: 'SETUP', n: 'Multi-step', h: 'Placing an order is several writes',
      p: ['Insert the order, insert its items, decrement stock, and tell the kitchen and notification services. If the process crashes after inserting the order but before decrementing stock, the data is inconsistent.', ''],
      c: ['key', 'Writes that must all happen, or none, belong in one database transaction.'],
      show: ['h', 't1'], f: [['h', 't1', 'bad', 'separate writes']], m: ['!possible', '?', '?', '?'] },
    { tag: 'SOLUTION', n: 'Repositories', h: 'A data layer with repositories',
      p: ['Repositories (`OrdersRepo.create`, `StockRepo.decrement`) hide SQL/ORM details from services. Services orchestrate; repositories persist. This keeps queries in one place and makes services testable with fakes.', 'A "unit of work" object holds the transaction that several repositories share.'],
      c: ['tip', 'Don’t over-abstract: a thin repository over your ORM is plenty.'] },
    { tag: 'SOLUTION', n: 'Transaction', h: 'Wrap the writes in a transaction',
      p: ['`BEGIN; INSERT order; INSERT items; UPDATE stock … WHERE stock >= qty; COMMIT;` If anything fails (stock insufficient, constraint violation, crash), the database rolls everything back. Clients get a clean 409/422, never half an order.', ''],
      c: ['key', 'Atomicity is the database’s job. Use it instead of hand-written cleanup code.'],
      add: ['tx'], o: { t1: { hl: [0, 1, 2] } }, f: [['h', 'tx', 'good', 'BEGIN'], ['tx', 't1', 'good', 'all or nothing']], d: ['+ Single transaction'], m: ['+no', '?', 'short', '?'] },
    { tag: 'PROBLEM', n: 'External calls', h: 'Don’t call the outside world inside a transaction',
      p: ['A developer charges the card (2 s HTTP call) and sends an SMS inside the transaction. Rows stay locked for seconds, the connection is held, and if the commit then fails, the card was charged for an order that doesn’t exist.', ''],
      c: ['warn', 'Transactions should contain database work only, and be short. External side effects can’t be rolled back.'],
      o: { tx: { s: 'bad', sub: 'holds locks 2.5 s' } }, m: ['no', '!possible', '!2.5 s', '!95%'] },
    { tag: 'SOLUTION', n: 'Outbox', h: 'The outbox pattern for reliable events',
      p: ['Instead of publishing "order.placed" directly (which might happen without the commit, or the commit without the publish), insert an event row into an **outbox** table *in the same transaction*. A separate relay reads the outbox and publishes to the message bus, retrying until it succeeds.', 'The order and its event are committed together, or not at all.'],
      c: ['key', 'Outbox = exactly the events of committed transactions, delivered at least once.'],
      add: ['ob', 'bus'], o: { tx: { s: '', sub: 'BEGIN … COMMIT (ms)' } }, f: [['h', 'tx', 'good'], ['tx', 't1', 'good'], ['tx', 'ob', 'good', 'same tx'], ['ob', 'bus', 'acc2', 'relay publishes']], d: ['+ Outbox table + relay', '- Lost/phantom events'], m: ['no', '+no', '+15 ms', '40%'] },
    { tag: 'CONCEPT', n: 'Isolation', h: 'Isolation levels in one minute',
      p: ['Concurrent transactions can see each other’s effects in surprising ways. Most databases default to Read Committed, which still allows lost updates in read-modify-write code. Fix with atomic conditional updates, optimistic versions, `SELECT … FOR UPDATE`, or Serializable isolation for critical sections (with retries on serialization failures).', ''],
      c: ['tip', 'Know your database’s default isolation level and which anomalies it allows.'] },
    { tag: 'SOLUTION', n: 'Pools & migrations', h: 'Connection pools and migrations',
      p: ['Use a connection pool sized to the database’s capacity (not "as many as possible"); 20 app instances × 50 connections can exhaust Postgres. Manage schema changes with versioned migrations (Alembic, Prisma Migrate) applied in CI/CD, written to be backward compatible during rolling deploys.', ''],
      c: ['warn', 'A migration that renames a column breaks the old app version still running during a rolling deploy. Expand, migrate, contract.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: data layer',
      table: [['Concern', 'Pattern'], ['Query organisation', 'Repositories / unit of work'], ['All-or-nothing writes', 'Transactions'], ['External side effects', 'Outside the transaction'], ['Reliable events', 'Transactional outbox'], ['Races', 'Atomic updates, versions, row locks'], ['Connections', 'Right-sized pools'], ['Schema changes', 'Versioned, backward-compatible migrations']],
      c: ['tip', 'Short transactions, no network calls inside, events via outbox.'] },
  ],
  code: { title: 'SQLALCHEMY · TRANSACTION + OUTBOX', src: `def place_order(cmd: OrderCreate, user: User) -> Order:
    with Session.begin() as s:                                # BEGIN ... COMMIT / ROLLBACK
        order = Order(customer_id=user.id, restaurant_id=cmd.restaurant_id, status="placed")
        s.add(order); s.flush()
        for it in cmd.items:
            updated = s.execute(update(Stock).where(Stock.item_id == it.menu_item_id,
                                Stock.qty >= it.quantity).values(qty=Stock.qty - it.quantity))
            if updated.rowcount == 0:
                raise OutOfStock(it.menu_item_id)             # rolls back everything
            s.add(OrderItem(order_id=order.id, **it.model_dump()))
        s.add(Outbox(type="order.placed", payload={"order_id": order.id}))   # same transaction
    return order
# a separate relay process publishes Outbox rows to the message bus and marks them sent` },
  quiz: [
    ['Card charge inside a DB transaction is risky because…', ['It’s slow and can’t be rolled back', 'Cards need XML', 'It’s faster'], 0, 'External effects aren’t transactional.'],
    ['The outbox pattern guarantees…', ['Exactly-once delivery', 'Events exist only for committed transactions, delivered at least once', 'No database needed'], 1, 'Same-transaction event rows.'],
    ['Safe way to rename a column during rolling deploys?', ['Rename in one step', 'Expand, migrate, contract', 'Drop the table'], 1, 'Keep both versions working.'],
  ],
},

'background-jobs': {
  min: 11,
  learn: ['Move slow work out of the request path', 'Use queues and workers', 'Make jobs idempotent and retryable', 'Handle failures with dead-letter queues', 'Report job status to clients', 'Schedule recurring jobs'],
  met: ['Request latency', 'Timeouts', 'Lost jobs', 'Visibility'],
  nodes: {
    c: { x: 110, y: 230, l: 'Client', i: 'chat', w: 130 },
    api: { x: 360, y: 230, l: 'POST /orders', i: 'server', w: 170 },
    q: { x: 620, y: 230, l: 'Queue', i: 'layers', sub: 'SQS / RabbitMQ / Redis', w: 200 },
    w: { x: 880, y: 130, l: 'Workers ×N', i: 'gear', w: 160 },
    dlq: { k: 'db', x: 880, y: 360, l: 'Dead-letter queue', i: 'db', w: 190, h: 66 },
    slow: { k: 'chips', x: 360, y: 430, w: 440, l: 'IN THE REQUEST TODAY', c: ['send email 900 ms', 'PDF invoice 1.4 s', 'notify kitchen 300 ms'] },
  },
  steps: [
    { tag: 'SETUP', n: 'Slow request', h: 'The order endpoint does everything inline',
      p: ['`POST /orders` saves the order, then sends a confirmation email, renders a PDF invoice and pushes a kitchen notification before responding. The user waits 3 seconds, and if the email provider is down, the whole order fails.', ''],
      c: ['key', 'Only work needed to answer the request belongs in the request. Everything else can happen right after, in the background.'],
      show: ['c', 'api', 'slow'], o: { slow: { bad: [0, 1, 2] } }, f: [['c', 'api', 'bad', 'waits 3 s']], m: ['!3.1 s', '!2%', '?', 'none'] },
    { tag: 'SOLUTION', n: 'Queue', h: 'Enqueue jobs, respond immediately',
      p: ['After committing the order, the API enqueues jobs (`send_confirmation(order_id)`, `render_invoice(order_id)`) and returns 201 in 120 ms. Workers pull jobs from the queue and process them independently, scaling separately from the API.', 'Use the outbox pattern so jobs are enqueued only for committed orders.'],
      c: ['tip', 'Pass IDs in job payloads, not whole objects; workers load fresh data.'],
      add: ['q', 'w'], o: { slow: { c: ['enqueue email', 'enqueue invoice', 'enqueue kitchen'], bad: [], hl: [0, 1, 2] } }, f: [['c', 'api', 'good', '201 in 120 ms'], ['api', 'q', 'good', 'enqueue'], ['q', 'w', 'good', 'pull']], d: ['~ 3.1 s → 0.12 s', '- Email outage no longer fails orders'], m: ['+0.12 s', '+0%', '?', 'none'] },
    { tag: 'PROBLEM', n: 'Failures', h: 'Jobs fail too, sometimes after doing half their work',
      p: ['The email provider times out after accepting the message; the job is retried and the customer gets two emails. A malformed order makes the invoice job crash every time, retrying forever and blocking others.', ''],
      c: ['warn', 'Queues deliver at least once. Workers will see duplicates and poison messages.'],
      o: { w: { s: 'bad', badge: 'RETRY LOOP' } }, m: ['0.12 s', '0%', '?', 'none'] },
    { tag: 'SOLUTION', n: 'Idempotent jobs', h: 'Idempotent, retryable jobs',
      p: ['Design each job so running it twice has the same effect as once: record "confirmation sent for order 4411" and skip if present; pass idempotency keys to providers. Retry transient failures with backoff and a maximum attempt count.', ''],
      c: ['key', 'At-least-once delivery + idempotent jobs = effectively once.'],
      o: { w: { s: '', badge: null } }, m: ['0.12 s', '0%', '+0', 'none'] },
    { tag: 'SOLUTION', n: 'Dead letters', h: 'Dead-letter queues for poison messages',
      p: ['After N failed attempts, move the job to a **dead-letter queue** with its error, instead of retrying forever. Alert on DLQ growth; fix the bug; replay the dead letters.', ''],
      c: ['tip', 'A growing DLQ is an early warning that something is broken.'],
      add: ['dlq'], f: [['api', 'q', 'good'], ['q', 'w', 'good'], ['w', 'dlq', 'bad', 'after 5 failures']], m: ['0.12 s', '0%', '0', '+alerts'] },
    { tag: 'SOLUTION', n: 'Status', h: 'Tell clients about job progress',
      p: ['For work the client waits on (exports, reports), expose a job resource (`202 Accepted`, `GET /jobs/{id}`) or send a webhook/push notification when done, as in Long-running Operations.', 'Monitor queue depth and job age to catch backlogs.'],
      c: ['tip', 'Alert on "oldest job age", not just queue length.'], m: ['0.12 s', '0%', '0', '+job status'] },
    { tag: 'CONCEPT', n: 'Scheduled', h: 'Scheduled and recurring jobs',
      p: ['Nightly settlement reports, hourly cache warming, retrying failed webhooks: use a scheduler (cron, Celery beat, cloud schedulers) that enqueues jobs. Ensure only one instance schedules (leader election or a managed scheduler).', ''],
      c: ['warn', 'Cron on every API instance runs the job N times. Schedule from one place.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: background jobs',
      table: [['Concern', 'Practice'], ['Slow side work', 'Queue + workers'], ['Enqueue reliability', 'Outbox after commit'], ['Duplicates', 'Idempotent jobs'], ['Transient errors', 'Backoff retries, max attempts'], ['Poison messages', 'Dead-letter queue + alerts'], ['Client visibility', 'Job resources / webhooks'], ['Recurring work', 'Single scheduler']],
      c: ['tip', 'Keep requests fast and predictable; let workers absorb the slow, flaky parts.'] },
  ],
  code: { title: 'CELERY (PYTHON)', src: `from celery import Celery
celery = Celery("orders", broker="redis://redis:6379/0")

@celery.task(bind=True, autoretry_for=(TransientError,), retry_backoff=True,
             retry_jitter=True, max_retries=5, acks_late=True)
def send_confirmation(self, order_id: str):
    if db.exists("SELECT 1 FROM sent_emails WHERE order_id=%s AND kind='confirm'", order_id):
        return                                            # idempotent: already sent
    order = load_order(order_id)
    email.send(order.customer_email, render_confirmation(order),
               idempotency_key=f"confirm:{order_id}")
    db.execute("INSERT INTO sent_emails(order_id, kind) VALUES (%s, 'confirm')", order_id)

# in the API, after the transaction commits (or via the outbox relay):
send_confirmation.delay(order.id)` },
  quiz: [
    ['Why move email sending to a background job?', ['Emails need queues by law', 'Faster responses and orders don’t fail when email is down', 'Cheaper SMTP'], 1, 'Decouple slow, flaky work.'],
    ['Job keeps crashing on one bad message. Best handling?', ['Retry forever', 'Dead-letter it after N attempts and alert', 'Delete the queue'], 1, 'Isolate poison messages.'],
    ['Queues usually deliver…', ['Exactly once', 'At least once', 'Never twice'], 1, 'Make jobs idempotent.'],
  ],
},

'project-structure': {
  min: 10,
  learn: ['Organise code by feature or by layer', 'Load configuration from the environment', 'Use dependency injection for testability', 'Separate app creation from startup', 'Add health and readiness endpoints', 'Containerise for consistent deployment'],
  met: ['Files to touch per feature', 'Config in code', 'Test setup', 'Deploy parity'],
  nodes: {
    tree: { k: 'text', x: 260, y: 230, w: 440, l: 'PROJECT', t: 'app/\n  main.py         # create_app()\n  config.py       # settings from env\n  orders/\n    router.py  models.py  service.py  repo.py\n  restaurants/ …\n  common/  (auth, errors, db, logging)\ntests/\nDockerfile  pyproject.toml' },
    env: { k: 'chips', x: 760, y: 120, w: 340, l: 'CONFIG (ENV VARS)', c: ['DATABASE_URL', 'REDIS_URL', 'JWT_ISSUER', 'LOG_LEVEL'] },
    health: { k: 'chips', x: 760, y: 330, w: 340, l: 'OPS ENDPOINTS', c: ['GET /healthz (alive)', 'GET /readyz (deps OK)'] },
  },
  steps: [
    { tag: 'SETUP', n: 'One big file', h: 'main.py has 3,000 lines',
      p: ['Every route, model, query and config value lives in one file. Adding a feature means scrolling, merge conflicts and accidental breakage elsewhere. Database passwords are hard-coded for "local".', ''],
      c: ['key', 'Structure should make the common change, adding or editing a feature, touch few, obvious files.'],
      show: ['tree'], o: { tree: { s: 'bad', t: 'main.py  (3,000 lines: routes, SQL, config, secrets)' } }, m: ['!1 huge file', '!yes', '!hard', '!no'] },
    { tag: 'SOLUTION', n: 'By feature', h: 'Organise by feature (with layers inside)',
      p: ['Group code by domain feature (`orders/`, `restaurants/`, `payments/`), each with its router, models, service and repository. Shared concerns (auth, errors, DB session, logging) live in `common/`.', 'A change to orders stays in `orders/`.'],
      c: ['tip', 'Feature folders scale better than giant `models/`, `routes/`, `services/` folders once you have 10+ resources.'],
      o: { tree: { s: 'good', t: 'app/\n  main.py         # create_app()\n  config.py       # settings from env\n  orders/\n    router.py  models.py  service.py  repo.py\n  restaurants/ …\n  common/  (auth, errors, db, logging)\ntests/\nDockerfile  pyproject.toml' } }, d: ['+ Feature folders'], m: ['+4 files in 1 folder', 'yes', 'hard', 'no'] },
    { tag: 'SOLUTION', n: 'Config', h: 'Configuration from the environment',
      p: ['Read settings from environment variables (12-factor style) into a typed settings object: `DATABASE_URL`, `REDIS_URL`, `JWT_ISSUER`. Same image runs in dev, staging and prod with different env. Secrets come from the secrets manager into env at runtime.', ''],
      c: ['warn', 'Fail fast at startup if required config is missing, rather than at the first request.'],
      add: ['env'], m: ['4 files', '+no', 'hard', 'no'] },
    { tag: 'SOLUTION', n: 'Injection', h: 'Dependency injection makes testing easy',
      p: ['Handlers receive the DB session, current user and services via dependencies instead of importing globals. Tests override them with fakes or a test database. A `create_app(settings)` factory builds a fresh app for each test.', ''],
      c: ['key', 'If you can’t construct your app with test settings in one line, testing will be painful.'], m: ['4 files', 'no', '+easy', 'no'] },
    { tag: 'SOLUTION', n: 'Health', h: 'Health and readiness endpoints',
      p: ['`/healthz` (liveness): is the process alive? `/readyz` (readiness): can it serve traffic (DB reachable, migrations applied)? Orchestrators use them to restart stuck instances and route traffic only to ready ones.', ''],
      c: ['tip', 'Keep liveness checks trivial; a database blip shouldn’t make Kubernetes restart every pod.'],
      add: ['health'], m: ['4 files', 'no', 'easy', 'no'] },
    { tag: 'SOLUTION', n: 'Containers', h: 'Containerise for parity',
      p: ['A Dockerfile pins the runtime and dependencies; the same image is tested in CI and deployed everywhere. Run with a production server (uvicorn/gunicorn workers, Node cluster/PM2), non-root user, and graceful shutdown on SIGTERM so in-flight requests finish.', ''],
      c: ['tip', 'Graceful shutdown + readiness checks = zero-downtime deploys.'], m: ['4 files', 'no', 'easy', '+yes'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: project structure',
      table: [['Concern', 'Practice'], ['Code layout', 'Feature folders + shared common/'], ['Config', 'Typed settings from env, fail fast'], ['Secrets', 'Secrets manager → env'], ['Testability', 'DI + create_app factory'], ['Ops', '/healthz, /readyz, graceful shutdown'], ['Deploy', 'One container image everywhere']],
      c: ['tip', 'New engineers should find "where do I add an endpoint for X?" in under a minute.'] },
  ],
  code: { title: 'FASTAPI · SETTINGS + APP FACTORY', src: `from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    database_url: str
    redis_url: str
    jwt_issuer: str
    log_level: str = "info"

def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()            # raises at startup if env is missing
    app = FastAPI(title="Orders API", version="1.4.0")
    app.state.db = make_engine(settings.database_url)
    app.add_middleware(RequestIdMiddleware)
    app.include_router(orders.router, prefix="/v1")
    app.include_router(restaurants.router, prefix="/v1")

    @app.get("/healthz")
    def healthz(): return {"ok": True}

    @app.get("/readyz")
    def readyz(): db_ping(app.state.db); return {"ready": True}
    return app` },
  quiz: [
    ['Where should DATABASE_URL come from?', ['Hard-coded', 'Environment / secrets manager', 'A comment'], 1, '12-factor config.'],
    ['Readiness check purpose?', ['Restart the process', 'Only route traffic to instances that can serve', 'Speed up builds'], 1, 'Liveness restarts; readiness routes.'],
    ['Why a create_app() factory?', ['Fewer files', 'Build apps with test settings easily', 'Required by HTTP'], 1, 'Testability.'],
  ],
},
};
