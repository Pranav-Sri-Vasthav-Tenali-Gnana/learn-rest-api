// Module 05 · Requests & Responses (detailed)
export default {
'json-conventions': {
  min: 13,
  learn: ['Represent dates and times unambiguously (ISO 8601 with offset)', 'Represent money without floating-point errors', 'Decide between null, absent and empty values', 'Use enums as strings that can grow', 'Choose whether to wrap responses in an envelope', 'Write conventions into a guide and enforce them'],
  met: ['Format bugs / month', 'Rounding errors', 'Time-zone bugs', 'Mapping code'],
  nodes: {
    a: { x: 170, y: 120, l: 'Orders svc', i: 'server', w: 170 },
    b: { x: 170, y: 250, l: 'Payments svc', i: 'server', w: 170 },
    c: { x: 170, y: 380, l: 'Riders svc', i: 'server', w: 170 },
    app: { x: 860, y: 250, l: 'App', i: 'chat', w: 150, sub: 'parses all three' },
    j: { k: 'text', x: 520, y: 250, w: 400, l: 'WHAT CLIENTS SEE', t: '"placed":"28/11/2026 6:11 PM"\n"amount":498.0\n"eta":1764333660' },
  },
  steps: [
    { tag: 'SETUP', n: 'Three dialects', h: 'Three services, three JSON dialects',
      p: ['The Orders service sends `"placed":"28/11/2026 6:11 PM"`. Payments sends `"amount":498.0`. Riders sends `"eta":1764333660` (seconds since 1970). Each was reasonable to the team that wrote it, and each needs custom parsing code in every client.', 'JSON only has strings, numbers, booleans, null, arrays and objects. It has no date type, no decimal type, no enum type. Every API must decide how to express those, and if each service decides differently, clients pay.', 'This lesson sets out conventions that avoid the classic bugs.'],
      c: ['key', 'JSON gives you syntax, not semantics. Dates, money, nulls and enums need **conventions**, applied the same way everywhere.'],
      show: ['a', 'b', 'c', 'app', 'j'], o: { j: { s: 'bad' } }, f: [['a', 'j', 'acc2'], ['b', 'j', 'acc2'], ['c', 'j', 'acc2'], ['j', 'app', 'bad', '3 parsers']], m: ['!9', '!yes', '!yes', '!3 parsers'] },
    { tag: 'PROBLEM', n: 'Dates', h: 'Problem: "28/11/2026 6:11 PM" — where?',
      p: ['Is `03/04/2026` the 3rd of April or the 4th of March? It depends on the reader’s locale. And `6:11 PM` in which time zone? The server is in Singapore, the restaurant in Pune, the customer travelling in Dubai. The app shows the wrong delivery time for anyone not in the server’s zone.', 'Unix timestamps avoid ambiguity but are unreadable in logs and support tickets, and some services use seconds while others use milliseconds, which is a factor-of-1000 bug waiting to happen.'],
      c: ['warn', 'Locale-formatted dates and timestamps without a time zone are the most common source of API date bugs.'],
      o: { j: { t: '"placed":"03/04/2026 6:11 PM"   ← which day? which zone?' }, a: { s: 'bad' } }, m: ['9', 'yes', '!yes', '3 parsers'] },
    { tag: 'SOLUTION', n: 'ISO 8601', h: 'Solution: ISO 8601 / RFC 3339 with an offset',
      p: ['Send instants as RFC 3339 strings (a profile of ISO 8601) with an explicit offset, usually UTC: `"placed_at":"2026-11-28T12:41:00Z"`. Every language parses it, it sorts correctly as text, and it’s readable in logs.', 'Clients convert to the user’s local time for display. If the *local* time matters to the business (a restaurant’s opening hours), send it with its offset or a separate IANA zone name: `"opens_at":"11:00","time_zone":"Asia/Kolkata"`.', 'Calendar dates without time use `"2026-11-28"`. Durations can use ISO 8601 (`"PT25M"`) or a plain integer with the unit in the name (`"eta_seconds":1500`).'],
      c: ['key', 'Instants: `2026-11-28T12:41:00Z`. Dates: `2026-11-28`. Field names end in `_at` for instants and say their unit for durations.'],
      o: { a: { s: 'good' }, j: { t: '"placed_at":"2026-11-28T12:41:00Z"\n"amount":498.0\n"eta":1764333660' } }, d: ['+ RFC 3339 instants with Z / offset', '+ IANA zone where local time matters'], m: ['6', 'yes', '+no', '2 parsers'] },
    { tag: 'PROBLEM', n: 'Money', h: 'Problem: 0.1 + 0.2 ≠ 0.3',
      p: ['`"amount":498.0` is a JSON number, which most clients parse as a binary floating-point double. Doubles can’t represent most decimal fractions exactly: `0.1 + 0.2` gives `0.30000000000000004`. Sum 10,000 restaurant payouts as doubles and the total is off by paise; reconciliation with the bank fails.', 'And a bare number has no **currency**. 498 what? When the platform launches in a second country, every client that assumed rupees is wrong.'],
      c: ['warn', 'Never represent money as a floating-point JSON number without a currency. Rounding errors and currency assumptions both cause real financial bugs.'],
      o: { b: { s: 'bad' }, j: { t: '"amount":498.0   ← float, no currency\nsum of 10,000 payouts off by ₹0.37' } }, m: ['6', '!yes', 'no', '2 parsers'] },
    { tag: 'SOLUTION', n: 'Money object', h: 'Solution: amount as a string or minor units, plus currency',
      p: ['Two safe conventions. **Decimal string + currency**: `{"amount":"498.00","currency":"INR"}`; clients parse the string into a decimal type. **Integer minor units + currency**: `{"amount":49800,"currency":"INR"}` (paise); Stripe uses this. Both avoid floating point.', 'Use ISO 4217 currency codes. Note that minor units differ per currency (JPY has none, some have three), so the minor-unit style needs care when you go multi-currency.', 'Use one money shape for every money field in the API: totals, prices, fees, refunds.'],
      c: ['key', 'Money = exact amount (string decimal or integer minor units) + ISO 4217 currency. Same object everywhere.'],
      o: { b: { s: 'good' }, j: { t: '"placed_at":"2026-11-28T12:41:00Z"\n"total":{"amount":"498.00","currency":"INR"}\n"eta":1764333660' } }, d: ['+ Money object with string amount + currency'], m: ['4', '+no', 'no', '1 parser'] },
    { tag: 'CONCEPT', n: 'Null vs absent', h: 'null, absent and empty mean different things',
      p: ['`"landmark": null` says "this field exists and has no value". Omitting `landmark` may mean "not set", "not included in this view" or "you don’t have permission to see it". `"landmark": ""` is an empty string, which is a value. `"items": []` means zero items, which is very different from `"items": null` (unknown).', 'Pick rules and document them. A common set: always include every field in full representations (use `null` for "no value"); never use `null` for arrays (use `[]`); omit fields only when using sparse fieldsets.', 'In PATCH requests the difference is critical: with JSON Merge Patch, `"landmark": null` means **delete the value**, while omitting it means **leave it unchanged**.'],
      c: ['tip', 'Collections are `[]`, never `null`. It saves every client a null check and an entire class of crashes.'],
      table: [['Value', 'Meaning (recommended)'], ['"landmark": "Gate 2"', 'Has a value'], ['"landmark": null', 'No value'], ['field omitted', 'Not requested (sparse fields) / unchanged (PATCH)'], ['"items": []', 'Zero items'], ['"items": null', 'Avoid']],
      m: ['4', 'no', 'no', '1 parser'] },
    { tag: 'SOLUTION', n: 'Enums', h: 'Enums: lowercase strings that can grow',
      p: ['Order status is an **enum**: `"status":"out_for_delivery"`. Use readable strings, not numbers (`3` means nothing in a log), in one case style (`snake_case` lowercase).', 'Enums grow: next quarter adds `"ready_for_pickup"`. Clients must be told to handle **unknown values** gracefully (show a generic state, don’t crash), and the docs should say the list may grow. Adding a value is then a non-breaking change.', 'Booleans are tempting for two-state things, but if a third state is plausible later (`is_open` → open, closed, busy), start with an enum.'],
      c: ['warn', 'Clients that `switch` on an enum without a default case will crash when you add a value. Document "unknown values may appear".'],
      o: { c: { s: 'good' }, j: { s: 'good', t: '"placed_at":"2026-11-28T12:41:00Z"\n"total":{"amount":"498.00","currency":"INR"}\n"status":"out_for_delivery"  "eta_at":"2026-11-28T13:06:00Z"' } }, f: [['a', 'j', 'good'], ['b', 'j', 'good'], ['c', 'j', 'good'], ['j', 'app', 'good', '1 parser']], d: ['+ String enums, documented as extensible', '~ eta → eta_at (RFC 3339)'], m: ['2', 'no', 'no', '+1 parser'] },
    { tag: 'TRADE-OFF', n: 'Envelopes', h: 'Trade-off: to envelope or not',
      p: ['An **envelope** wraps every response: `{"data":{…},"meta":{…}}`. It gives a fixed place for pagination info, warnings and links, and lets top-level arrays be extended later (a bare array `[…]` can never gain a sibling field).', 'Without an envelope, single resources are returned directly (`{"id":"ord_4411",…}`), which is simpler and plays well with HTTP: status codes and headers already carry the metadata.', 'A common middle ground: return single resources bare, and wrap collections in an object (`{"data":[…],"has_more":true,"links":{…}}`). Never wrap errors in a `200` envelope with `"success":false`.'],
      c: ['tip', 'Never return a top-level JSON array from a collection endpoint. Wrap it in an object so you can add pagination fields later.'],
      table: [['Style', 'Item', 'Collection'], ['No envelope', '{ id, … }', '[ … ]  ✗ can’t extend'], ['Full envelope', '{ data: {…} }', '{ data: […], meta }'], ['Hybrid (common)', '{ id, … }', '{ data: […], has_more, links }']] },
    { tag: 'CASE', n: 'Style guide', h: 'Case: one conventions page, enforced in CI',
      p: ['The platform team writes a one-page JSON conventions guide (case style, timestamps, money, nulls, enums, IDs, collections) and turns most rules into OpenAPI lint rules: `format: date-time` required for `*_at` fields, money fields must reference the shared `Money` schema, no `type: number` for amounts.', 'New endpoints that break a rule fail CI with a clear message. Format-related client bugs drop from nine a month to around one.', 'Shared schemas (`Money`, `Address`, `Timestamp`) in a common OpenAPI components file mean services literally reuse the same definitions.'],
      c: ['key', 'Conventions only work when they’re written down, shared as schemas, and checked by machines.'],
      o: { j: { t: 'components: Money · Address · Problem · PageLinks\nlint: *_at → date-time · amounts → Money · enums → snake_case' } }, m: ['+1', '+no', '+no', '1 parser'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: JSON conventions',
      table: [['Topic', 'Convention'], ['Field names', 'One case (e.g. snake_case), unabbreviated'], ['Instants', 'RFC 3339 with Z/offset: "2026-11-28T12:41:00Z"'], ['Money', '{"amount":"498.00","currency":"INR"} or minor units'], ['IDs', 'Strings'], ['Enums', 'snake_case strings; may grow'], ['Collections', '[] not null; wrapped in an object'], ['null vs absent', 'Documented; matters for PATCH']],
      c: ['key', 'Boring, consistent JSON is a feature. Clients should be able to write one parser for your whole API.'],
      f: [['a', 'j', 'good'], ['b', 'j', 'good'], ['c', 'j', 'good'], ['j', 'app', 'good']], m: ['+1', '+no', '+no', '+1 parser'] },
  ],
  code: { title: 'JSON', src: `{
  "id": "ord_4411",
  "status": "out_for_delivery",
  "placed_at": "2026-11-28T12:41:00Z",
  "eta_at": "2026-11-28T13:06:00Z",
  "total": { "amount": "498.00", "currency": "INR" },
  "delivery_address": { "line1": "12 MG Road", "landmark": null, "pincode": "411001" },
  "items": [
    { "sku": "PNR-TIKKA", "name": "Paneer Tikka", "qty": 2,
      "unit_price": { "amount": "249.00", "currency": "INR" } }
  ],
  "is_contactless": true
}` },
  quiz: [
    ['Best representation for a timestamp in JSON?', ['"28/11/2026 6:11 PM"', '"2026-11-28T12:41:00Z"', '1764333660 (unit undocumented)'], 1, 'RFC 3339 with an explicit offset.'],
    ['Why avoid "amount": 498.1 for money?', ['It’s too long', 'Floats can’t represent decimals exactly, and there’s no currency', 'JSON forbids decimals'], 1, 'Use a string decimal or minor units + currency.'],
    ['In JSON Merge Patch, what does "landmark": null mean?', ['Leave unchanged', 'Remove the value', 'Invalid request'], 1, 'Omit a field to leave it unchanged.'],
  ],
},

'error-format': {
  min: 12,
  learn: ['Explain why one error format for the whole API matters', 'Use RFC 9457 Problem Details (type, title, status, detail, instance)', 'Add extension members: error codes, field errors, request IDs', 'Map exceptions to problems centrally', 'Write error messages that are actionable and safe', 'Document error types as part of the contract'],
  met: ['Error formats', 'Client handlers', 'Actionable errors', 'Internals leaked'],
  nodes: {
    s1: { x: 150, y: 110, l: 'Orders', i: 'server', w: 150 },
    s2: { x: 150, y: 240, l: 'Payments', i: 'server', w: 150 },
    s3: { x: 150, y: 370, l: 'Gateway', i: 'globe', w: 150 },
    err: { k: 'text', x: 500, y: 240, w: 440, l: 'ERROR BODIES', t: '{"error":"bad"}\n{"errors":[{"msg":"…"}]}\n<html>502 Bad Gateway</html>' },
    app: { x: 870, y: 240, l: 'App', i: 'chat', w: 150, sub: 'error handling' },
  },
  steps: [
    { tag: 'SETUP', n: 'Many shapes', h: 'Every service fails differently',
      p: ['When something goes wrong, Orders returns `{"error":"bad"}`, Payments returns `{"errors":[{"msg":"Card declined"}]}`, the validation layer returns `{"message":"…","fields":{…}}`, and the gateway returns an HTML page. The app has four error parsers and still shows "Something went wrong" for half of the cases.', 'Errors are where clients most need help and where APIs are most often inconsistent, because each team adds error handling last.', 'A single, standard error shape for the whole API lets clients write one error handler.'],
      c: ['key', 'Errors are part of the contract. One error format, used by every endpoint and every layer, including the gateway.'],
      show: ['s1', 's2', 's3', 'err', 'app'], o: { err: { s: 'bad' }, app: { s: 'bad', badge: '4 PARSERS' } }, f: [['s1', 'err', 'bad'], ['s2', 'err', 'bad'], ['s3', 'err', 'bad'], ['err', 'app', 'bad']], m: ['!4', '!4', '!20%', 'yes'] },
    { tag: 'SOLUTION', n: 'Problem Details', h: 'RFC 9457: Problem Details for HTTP APIs',
      p: ['**Problem Details** (RFC 9457, which replaced RFC 7807) is a standard JSON error shape with media type `application/problem+json`. Its members: `type` (a URI identifying the problem type, ideally linking to docs), `title` (short, human-readable summary of the type), `status` (the HTTP status), `detail` (explanation of this occurrence) and `instance` (a URI for this occurrence).', 'Because it’s a standard, many frameworks and gateways can produce it, and generic client libraries can parse it.', 'The `type` is the key for programs: clients branch on `type` (or an extension `code`), never on the human-readable `title` or `detail`.'],
      c: ['key', '`type` identifies *what kind* of problem (stable, for code). `detail` explains *this* occurrence (for humans).'],
      o: { err: { s: 'good', t: 'Content-Type: application/problem+json\n{"type":"https://api.foodapp.example/problems/card-declined",\n "title":"Card declined","status":422,\n "detail":"The bank declined the card ending 4242.",\n "instance":"/v1/payments/pay_91"}' }, app: { s: '', badge: null } }, d: ['+ application/problem+json', '+ type / title / status / detail / instance'], m: ['1', '1', '50%', 'yes'] },
    { tag: 'CONCEPT', n: 'Extensions', h: 'Extension members: codes, fields, request IDs',
      p: ['Problem Details allows extra members. Useful ones: a short machine `code` (`"card_declined"`) that’s easier to switch on than a URI; `errors` for validation (a list of `{field, code, detail}`); `request_id` to quote to support; and domain data like `retry_after` or the current `status` of a resource in a 409.', 'Keep the core members always present and consistent. Extensions should be documented per problem type.', 'For validation errors, list **all** failing fields at once with JSON-pointer style paths (`items/0/qty`) so a form can highlight everything in one go.'],
      c: ['tip', 'Use JSON Pointer-like field paths (`items/0/qty` or `items[0].qty`) consistently so clients can map errors to form fields.'],
      o: { err: { t: '{"type":".../problems/validation","title":"Invalid request","status":422,\n "code":"validation_failed","request_id":"7f3a9c",\n "errors":[{"field":"items/0/qty","code":"min","detail":"must be ≥ 1"},\n           {"field":"deliver_at","code":"in_past"}]}' } }, d: ['+ code, errors[], request_id extensions'], m: ['1', '1', '+80%', 'yes'] },
    { tag: 'SOLUTION', n: 'Central mapping', h: 'Produce problems in one place',
      p: ['Don’t build error bodies by hand in hundreds of handlers. Define domain exceptions (`CardDeclined`, `OrderNotFound`, `InvalidTransition`) and one **exception handler** that maps each to a Problem: status, type, title, extensions.', 'Unknown exceptions become a generic `500` problem with only a request ID: no message from the exception, no stack trace. The full details go to logs and error tracking with the same request ID.', 'Configure the gateway and framework defaults (404 for unknown routes, 405, 413, 415, the framework’s validation errors) to produce the same format, so clients never see a different shape.'],
      c: ['key', 'One exception-to-problem mapper for the whole service; gateway and framework errors use the same shape.'],
      o: { s1: { s: 'good' }, s2: { s: 'good' }, s3: { s: 'good' }, err: { t: 'OrderNotFound → 404 /problems/order-not-found\nCardDeclined → 422 /problems/card-declined\nunknown → 500 /problems/internal (request_id only)' } }, f: [['s1', 'err', 'good'], ['s2', 'err', 'good'], ['s3', 'err', 'good'], ['err', 'app', 'good', '1 handler']], d: ['+ Central exception mapper', '+ Gateway emits problem+json too'], m: ['1', '1', '80%', 'yes'] },
    { tag: 'PROBLEM', n: 'Leaks', h: 'Problem: the error that explained too much',
      p: ['A 500 from the Orders service returned `"detail":"psycopg2.errors.UndefinedColumn: column orders.cust_ref does not exist at /srv/app/repo.py:211"`. A login error said `"No user with email priya@example.com"`, confirming which emails have accounts.', 'Error messages are read by everyone, including attackers mapping your system. Stack traces, SQL, file paths, internal hostnames and existence hints are free reconnaissance.'],
      c: ['warn', 'Never put exception messages, stack traces, SQL or internal paths in error responses. Log them with the request ID instead.'],
      o: { err: { s: 'bad', t: '"detail":"psycopg2.errors.UndefinedColumn … /srv/app/repo.py:211"\n"detail":"No user with email priya@example.com"' }, s1: { s: 'bad' } }, m: ['1', '1', '80%', '!yes'] },
    { tag: 'SOLUTION', n: 'Actionable + safe', h: 'Write errors that are actionable and safe',
      p: ['A good `detail` tells the client what **they** can do: "Quantity must be at least 1", "This restaurant stopped accepting orders at 23:00; try again after 11:00", "Use an Authorization header with a Bearer token". It doesn’t describe your internals.', 'For security-sensitive flows, be deliberately vague and uniform: "Email or password is incorrect" for every login failure; the same response for password reset whether or not the account exists.', 'Messages may be shown to end users, so consider localisation: keep `code` stable and let clients map it to translated text, or honour `Accept-Language` in `title`/`detail`.'],
      c: ['tip', 'Test: could a developer fix the problem using only the response and your docs, without seeing your code? If yes, it’s actionable.'],
      o: { s1: { s: 'good' }, err: { s: 'good', t: '500 {"type":".../problems/internal","title":"Internal error","request_id":"7f3a9c"}\n401 {"code":"invalid_credentials","detail":"Email or password is incorrect"}' } }, d: ['- Internal details in errors', '+ Actionable, uniform messages'], m: ['1', '1', '+90%', '+no'] },
    { tag: 'CASE', n: 'Docs per type', h: 'Case: every problem type has a page',
      p: ['Each `type` URI resolves to a documentation page: `https://api.foodapp.example/problems/restaurant-closed` explains when it happens, which extension members it has (`opens_at`), and what clients should do.', 'The OpenAPI document lists, per operation, which problem types it can return. SDKs are generated with typed error classes (`RestaurantClosedError` with an `opens_at` field).', 'Partner developers now handle errors by type and stop asking support what each error means.'],
      c: ['tip', 'Make `type` URIs resolvable to docs. It turns every error response into a link to its own explanation.'],
      o: { err: { t: 'type → https://api.foodapp.example/problems/restaurant-closed\n(docs: when · fields: opens_at · what to do)' }, app: { s: 'good', badge: 'TYPED ERRORS' } }, m: ['1', '1', '90%', 'no'] },
    { tag: 'TRADE-OFF', n: 'Granularity', h: 'Trade-off: how many problem types?',
      p: ['Too few types (`bad-request` for everything) and clients can’t react specifically. Too many, and every minor variation becomes a new contract to maintain and document.', 'A good rule: create a distinct type when clients **should behave differently**. "Card declined" (ask for another card) differs from "card expired" (ask to update) and "insufficient funds"; but "quantity too low" and "quantity too high" can share a validation type with different field codes.', 'Problem types are part of the contract: renaming one breaks clients, adding one is usually safe (clients fall back to the status code).'],
      c: ['key', 'A new problem type is justified when a client would handle it differently. Otherwise, use a code inside a broader type.'],
      m: ['1', '1', '90%', 'no'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: error responses',
      table: [['Member', 'Purpose'], ['type', 'Stable URI for the kind of problem (links to docs)'], ['title', 'Short human summary of the type'], ['status', 'HTTP status, repeated for convenience'], ['detail', 'Actionable explanation of this occurrence'], ['instance', 'URI of this occurrence / resource'], ['code (ext.)', 'Short machine code'], ['errors (ext.)', 'Per-field validation problems'], ['request_id (ext.)', 'Correlate with server logs']],
      c: ['key', 'One shape, every layer, actionable text, no internals.'],
      o: { err: { s: 'good', t: 'application/problem+json · type · title · status · detail · code · errors · request_id' } }, f: [['s1', 'err', 'good'], ['s2', 'err', 'good'], ['s3', 'err', 'good'], ['err', 'app', 'good']], m: ['+1', '+1', '+90%', '+no'] },
  ],
  code: { title: 'FASTAPI', src: `from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

PROBLEMS = "https://api.foodapp.example/problems/"

class ApiProblem(Exception):
    def __init__(self, status, slug, title, detail=None, **ext):
        self.status, self.slug, self.title, self.detail, self.ext = status, slug, title, detail, ext

def problem(status, slug, title, req, detail=None, **ext):
    body = {"type": PROBLEMS + slug, "title": title, "status": status,
            "instance": str(req.url.path), "request_id": req.state.request_id, **ext}
    if detail: body["detail"] = detail
    return JSONResponse(body, status_code=status, media_type="application/problem+json")

@app.exception_handler(ApiProblem)
async def on_problem(req: Request, e: ApiProblem):
    return problem(e.status, e.slug, e.title, req, e.detail, **e.ext)

@app.exception_handler(Exception)
async def on_unknown(req: Request, e: Exception):
    log.exception("unhandled", extra={"request_id": req.state.request_id})
    return problem(500, "internal", "Internal error", req)      # no exception text

# raise ApiProblem(409, "restaurant-closed", "Restaurant closed", opens_at="2026-11-29T05:30:00Z")` },
  quiz: [
    ['Which Problem Details member should clients branch on?', ['detail', 'type (or a stable code extension)', 'title'], 1, 'detail and title are for humans and may change.'],
    ['What should a 500 response body contain?', ['The stack trace', 'A generic problem with a request ID', 'The SQL that failed'], 1, 'Log details; return only what’s safe.'],
    ['When does a new problem type make sense?', ['For every message', 'When clients should handle the situation differently', 'Never'], 1, 'Types drive client behaviour.'],
  ],
},

'validation': {
  min: 12,
  learn: ['Validate at the boundary: types, required fields, ranges, formats', 'Separate syntactic validation from business-rule validation', 'Return all errors at once with field paths', 'Reject unknown fields deliberately (or ignore them consistently)', 'Normalise input safely (trim, case, Unicode)', 'Share validation rules via the OpenAPI schema'],
  met: ['Bad data in DB', 'Round trips to fix', 'Handler crashes', 'Rules duplicated'],
  nodes: {
    cli: { x: 110, y: 240, l: 'Client', i: 'chat', w: 140 },
    edge: { x: 340, y: 240, l: 'Schema validation', i: 'filter', w: 200, sub: 'types · required · ranges' },
    biz: { x: 590, y: 240, l: 'Business rules', i: 'scale', w: 190, sub: 'state · ownership' },
    db: { k: 'db', x: 840, y: 240, l: 'Database', i: 'db', w: 150, h: 70, sub: 'constraints' },
    body: { k: 'text', x: 450, y: 440, w: 760, l: 'REQUEST', t: '{"restaurant_id":"rst_42","items":[{"sku":"PNR-TIKKA","qty":"two"}],"deliver_at":"yesterday"}' },
  },
  steps: [
    { tag: 'SETUP', n: 'Trusting input', h: 'Garbage in, garbage in the database',
      p: ['The order endpoint trusted its input. Over a year, the database collected orders with `qty: -3`, `qty: "two"` (stored as text by a lenient ORM), delivery times in 1970, 40,000-character "special instructions", and phone numbers in eleven formats.', 'Each bad record caused a downstream bug: negative totals in payouts, crashes in the kitchen display, SMS failures. Fixing data after the fact is far more expensive than refusing it at the door.', 'Validation is the API’s first line of defence for correctness and security.'],
      c: ['key', 'Treat every input as untrusted, even from your own app. Validate at the boundary before any business logic runs.'],
      show: ['cli', 'db', 'body'], o: { body: { s: 'bad' }, db: { s: 'bad', badge: 'DIRTY' } }, f: [['cli', 'db', 'bad', 'unchecked']], m: ['!12k rows', '!3', '!yes', '—'] },
    { tag: 'SOLUTION', n: 'Schema layer', h: 'Layer 1: schema validation',
      p: ['Declare the expected shape: `restaurant_id` required string matching `^rst_[a-z0-9]+$`; `items` array of 1–50; each `qty` integer 1–20; `deliver_at` an RFC 3339 date-time; `instructions` at most 300 characters; `phone` in E.164 format.', 'Frameworks validate this before your handler runs: Pydantic in FastAPI, Zod or JSON Schema in Node, Bean Validation in Java. A request that fails never reaches business code, so handlers can assume well-typed data.', 'Set limits on **everything**: string lengths, array sizes, number ranges, total body size. Unlimited inputs are both a data-quality and a denial-of-service problem.'],
      c: ['tip', 'Every string gets a max length, every array a max size, every number a range. "Unbounded" should be a deliberate, rare exception.'],
      add: ['edge'], o: { edge: { s: 'acc' }, db: { s: '', badge: null } }, f: [['cli', 'edge', 'acc2'], ['edge', 'db', 'good', 'typed data']], d: ['+ Types, formats, ranges, lengths', '+ Body size limit'], m: ['2k rows', '3', '+no', '—'] },
    { tag: 'SOLUTION', n: 'All errors', h: 'Report every error at once',
      p: ['Validating one field at a time and stopping at the first error makes clients fix-and-retry repeatedly: three round trips for three mistakes. Collect all schema errors and return them together in a `422` problem with an `errors` list.', 'Each entry has a field path (`items/0/qty`), a machine code (`type`, `min`, `max_length`, `format`), and a human message. Include the constraint where it helps (`"min":1`).', 'Clients can then highlight every invalid field in one pass, and developers integrating your API fix their payload in one go.'],
      c: ['key', 'One request → all validation errors, each with path, code and message.'],
      o: { body: { s: '', t: '422 {"code":"validation_failed","errors":[\n {"field":"items/0/qty","code":"type","detail":"must be an integer"},\n {"field":"deliver_at","code":"format","detail":"must be RFC 3339 date-time"}]}' } }, f: [['edge', 'cli', 'acc2', '422 + all errors']], m: ['2k rows', '+1', 'no', '—'] },
    { tag: 'CONCEPT', n: 'Business rules', h: 'Layer 2: business-rule validation',
      p: ['Some checks need data: is restaurant `rst_42` open right now? Does it deliver to this pincode? Is `PNR-TIKKA` on its menu and in stock? Is the coupon valid for this user? Schemas can’t express these.', 'Run them after schema validation, inside the service, and return specific problems: `409 restaurant-closed` (state), `422 item-unavailable` with the SKU, `422 outside-delivery-area`. These are often not field errors but domain outcomes.', 'Keep the two layers distinct: the schema guarantees *shape*, business rules guarantee *meaning*.'],
      c: ['tip', 'Schema errors → one generic validation type with field errors. Business-rule failures → specific problem types clients can react to.'],
      add: ['biz'], o: { biz: { s: 'acc' } }, f: [['cli', 'edge', 'acc2'], ['edge', 'biz', 'acc2', 'well-formed'], ['biz', 'db', 'good', 'valid order']], d: ['+ Business rules after schema'], m: ['300 rows', '1', 'no', '—'] },
    { tag: 'PROBLEM', n: 'Unknown fields', h: 'Problem: the silently ignored field',
      p: ['A partner sends `"delivery_instructions":"Ring twice"`, but the field is called `instructions`. The API ignores unknown fields, returns `201`, and the rider never sees the note. The partner believes the feature works.', 'Silently ignoring unknown fields hides typos and misunderstandings. But strictly rejecting them can make it hard for old clients to talk to new servers and vice versa.', 'You need a deliberate policy.'],
      c: ['warn', 'Silently ignored fields turn client typos into data loss that nobody notices.'],
      o: { body: { s: 'bad', t: '{"…","delivery_instructions":"Ring twice"}  → 201 (field ignored!)' } }, m: ['300 rows', '1', 'no', '—'] },
    { tag: 'SOLUTION', n: 'Policy', h: 'Solution: reject unknown fields in requests',
      p: ['A common, safe policy: **requests** reject unknown fields with a validation error (`"code":"unknown_field"`), which catches typos immediately. **Responses** may gain new fields at any time, and clients must ignore fields they don’t know. That asymmetry keeps evolution safe (module 6).', 'Read-only fields sent by clients (`id`, `status`, `total`) are either rejected or explicitly ignored, documented either way, which also prevents mass assignment.', 'Pydantic: `model_config = ConfigDict(extra="forbid")`. JSON Schema: `additionalProperties: false`.'],
      c: ['key', 'Be strict in what you accept (reject unknown request fields); clients should be tolerant in what they accept (ignore unknown response fields).'],
      o: { body: { s: 'good', t: '422 {"errors":[{"field":"delivery_instructions","code":"unknown_field",\n  "detail":"Did you mean \'instructions\'?"}]}' } }, d: ['+ extra="forbid" on request models'], m: ['+40 rows', '1', 'no', '—'] },
    { tag: 'CONCEPT', n: 'Normalising', h: 'Normalising input safely',
      p: ['Some values should be normalised before validation and storage: trim whitespace, lowercase emails’ domain part, convert phone numbers to E.164 (`+919876543210`), normalise Unicode (NFC) so visually identical names compare equal.', 'Be careful: normalisation must be predictable and documented, and it must never change meaning. Don’t "fix" invalid values silently (turning `qty: 0` into `1`); reject them.', 'Return the normalised value in the response so the client sees what was actually stored.'],
      c: ['warn', 'Normalise formats, never semantics. Silently correcting invalid data hides client bugs.'],
      o: { body: { t: '" +91 98765-43210 " → "+919876543210"\n"Priya@Example.COM" → "Priya@example.com"' } }, m: ['40 rows', '1', 'no', '—'] },
    { tag: 'CASE', n: 'Shared rules', h: 'Case: rules defined once, used everywhere',
      p: ['The app duplicated validation in Kotlin, Swift and TypeScript, and the rules drifted: the iOS app allowed 500-character instructions, the server only 300, so iOS users got errors the form never warned about.', 'The team now generates the OpenAPI schema from the server’s Pydantic models, and generates client-side validators and types from that schema. Client validation is a UX nicety for instant feedback; the server remains the authority.', 'The database keeps its own constraints (`CHECK (qty BETWEEN 1 AND 20)`, foreign keys, `NOT NULL`) as the final safety net.'],
      c: ['tip', 'Validate in the client for UX, in the API for correctness, in the database as a last line of defence, with the API schema as the single source of truth.'],
      o: { db: { s: 'good', sub: 'CHECK · FK · NOT NULL' }, edge: { s: 'good' }, biz: { s: 'good' } }, f: [['cli', 'edge', 'good'], ['edge', 'biz', 'good'], ['biz', 'db', 'good']], d: ['+ Schema generated from server models', '+ DB constraints as backstop'], m: ['+0 rows', '1', 'no', '+once'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: input validation',
      table: [['Layer', 'Checks', 'Error'], ['Body limits', 'Size, depth', '413 / 400'], ['Schema', 'Types, required, ranges, formats, lengths, unknown fields', '422 + errors[]'], ['Business rules', 'State, ownership, availability', '409 / 422 specific types'], ['Database', 'Constraints, FKs', '500 if reached (bug)']],
      c: ['key', 'Validate at the boundary, report everything at once, be strict on input, and keep one source of truth for rules.'],
      o: { body: { s: 'good', t: '{"restaurant_id":"rst_42","items":[{"sku":"PNR-TIKKA","qty":2}],"deliver_at":"2026-11-28T13:30:00Z"}' } }, m: ['+0 rows', '+1', '+no', '+once'] },
  ],
  code: { title: 'PYDANTIC', src: `from pydantic import BaseModel, ConfigDict, Field, field_validator
from datetime import datetime, timezone

class ItemIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    sku: str = Field(pattern=r"^[A-Z0-9-]{3,32}$")
    qty: int = Field(ge=1, le=20)

class OrderIn(BaseModel):
    model_config = ConfigDict(extra="forbid")        # unknown fields -> 422
    restaurant_id: str = Field(pattern=r"^rst_[a-z0-9]+$")
    items: list[ItemIn] = Field(min_length=1, max_length=50)
    deliver_at: datetime | None = None
    instructions: str | None = Field(default=None, max_length=300)

    @field_validator("deliver_at")
    @classmethod
    def not_in_past(cls, v):
        if v and v < datetime.now(timezone.utc):
            raise ValueError("must be in the future")
        return v` },
  quiz: [
    ['Why return all validation errors at once?', ['Smaller responses', 'Clients fix everything in one round trip', 'HTTP requires it'], 1, 'Avoid fix-retry loops.'],
    ['"Is the restaurant open now?" belongs in…', ['Schema validation', 'Business-rule validation', 'The database only'], 1, 'It needs live data, not just shape.'],
    ['Recommended policy for unknown fields?', ['Ignore them in requests and responses', 'Reject in requests; clients ignore unknown response fields', 'Reject everywhere'], 1, 'Strict input, tolerant clients.'],
  ],
},

'content-negotiation': {
  min: 11,
  learn: ['Use Accept and Content-Type to negotiate formats', 'Return 406 and 415 correctly', 'Negotiate language with Accept-Language and Content-Language', 'Negotiate compression with Accept-Encoding', 'Set Vary so caches keep variants apart', 'Decide between negotiation and explicit URLs/parameters'],
  met: ['Formats served', 'Wrong-variant cache hits', 'Bytes sent', 'Clear errors'],
  nodes: {
    app: { x: 110, y: 120, l: 'Mobile app', i: 'chat', w: 160, sub: 'JSON, Hindi' },
    fin: { x: 110, y: 250, l: 'Finance tool', i: 'chart', w: 160, sub: 'CSV' },
    leg: { x: 110, y: 380, l: 'Legacy ERP', i: 'code', w: 160, sub: 'XML' },
    cdn: { x: 420, y: 250, l: 'CDN', i: 'globe', w: 160 },
    api: { x: 680, y: 250, l: 'Reports API', i: 'server', w: 170, sub: '/v1/orders' },
    h: { k: 'text', x: 680, y: 450, w: 520, l: 'NEGOTIATION', t: 'Accept: ?' },
  },
  steps: [
    { tag: 'SETUP', n: 'Same data', h: 'Three clients want the same data differently',
      p: ['The mobile app wants orders as JSON, with item names in Hindi for Hindi-speaking users. The finance team’s tool wants a CSV export. A restaurant chain’s legacy ERP only understands XML.', 'One option is three endpoints: `/v1/orders`, `/v1/orders.csv`, `/v1/orders-xml`. HTTP also offers **content negotiation**: one URL, and the client says what it prefers using request headers.', 'Both approaches are used in real APIs; this lesson shows how negotiation works and when each fits.'],
      c: ['key', 'Content negotiation: the **client** states preferences (`Accept*` headers); the **server** picks the best representation and labels it (`Content-*` headers).'],
      show: ['app', 'fin', 'leg', 'api', 'h'], f: [['app', 'api', 'acc2'], ['fin', 'api', 'acc2'], ['leg', 'api', 'acc2']], m: ['1', '—', '—', '—'] },
    { tag: 'CONCEPT', n: 'Accept', h: 'Accept: which format the client wants',
      p: ['`Accept: application/json` asks for JSON. `Accept: text/csv` for CSV. Clients can list several with **quality values**: `Accept: application/json, application/xml;q=0.5` means "JSON preferred, XML acceptable". `*/*` means anything.', 'The server picks the best match it supports and states its choice in `Content-Type`. If nothing in Accept is supported, it returns `406 Not Acceptable` (or, as many APIs do, falls back to its default format, which is allowed but should be documented).', 'For request bodies, `Content-Type` says what the client sent; if the server can’t parse it, `415 Unsupported Media Type`.'],
      c: ['tip', '406 = "I can’t produce what you asked for". 415 = "I can’t read what you sent".'],
      o: { h: { s: 'acc', t: 'app → Accept: application/json\nfinance → Accept: text/csv\nERP → Accept: application/xml\nresponse → Content-Type: (the chosen one)' } }, f: [['app', 'api', 'good', 'json'], ['fin', 'api', 'good', 'csv'], ['leg', 'api', 'good', 'xml']], d: ['+ One URL, format chosen by Accept'], m: ['+3', '—', '—', '+yes'] },
    { tag: 'CONCEPT', n: 'Language', h: 'Accept-Language: localised content',
      p: ['`Accept-Language: hi-IN, hi;q=0.9, en;q=0.6` asks for Hindi (India), then any Hindi, then English. The server returns dish names and descriptions in the best available language and states it with `Content-Language: hi`.', 'Localise **human-readable** content (names, descriptions, error `title`/`detail`), never **machine** values: enums, codes, field names and number formats stay the same in every language.', 'Some apps prefer an explicit user setting (`?lang=hi` or a profile preference) over the device header, because users often have devices set to English but want Hindi menus.'],
      c: ['warn', 'Never localise enum values or error codes. `"status":"out_for_delivery"` must be identical in every language.'],
      o: { h: { t: 'Accept-Language: hi-IN, en;q=0.6\n→ Content-Language: hi\n{"name":"पनीर टिक्का","status":"out_for_delivery"}' } }, m: ['3', '—', '—', 'yes'] },
    { tag: 'CONCEPT', n: 'Encoding', h: 'Accept-Encoding: compression',
      p: ['`Accept-Encoding: br, gzip` says the client can decompress Brotli or gzip. The server (or the CDN in front of it) compresses the response and labels it `Content-Encoding: br`. A 120 KB JSON order history becomes about 14 KB.', 'This is negotiation you almost never write yourself; web servers, frameworks and CDNs do it automatically. Just make sure it’s turned on for JSON, CSV and XML, and not double-applied.', 'Module 9 covers compression trade-offs in more depth.'],
      c: ['tip', 'Text formats like JSON compress 5–10×. Check that compression is actually enabled at your edge.'],
      add: ['cdn'], o: { h: { t: 'Accept-Encoding: br, gzip → Content-Encoding: br\n120 KB → 14 KB' } }, f: [['app', 'cdn', 'good', 'br'], ['cdn', 'api', 'acc2'], ['fin', 'cdn', 'good'], ['leg', 'cdn', 'good']], m: ['3', '—', '+14 KB', 'yes'] },
    { tag: 'PROBLEM', n: 'Cache mix-up', h: 'Problem: the CDN served CSV to the app',
      p: ['The finance tool requests `/v1/restaurants/42/menu` with `Accept: text/csv`. The CDN caches the response under the URL. The next app user requests the same URL with `Accept: application/json` and receives CSV. The app crashes parsing it. Later, Hindi menus are served to English users the same way.', 'Caches key responses by URL unless told otherwise. When a response depends on request headers, the cache must know which ones.'],
      c: ['warn', 'Negotiated responses without `Vary` will be served to the wrong clients by shared caches.'],
      o: { cdn: { s: 'bad', badge: 'WRONG VARIANT' }, h: { s: 'bad', t: 'cache key: /v1/restaurants/42/menu\napp (JSON) ← CSV from cache  ✗' } }, f: [['app', 'cdn', 'bad', 'got CSV'], ['cdn', 'api', 'dim']], m: ['3', '!214', '14 KB', 'yes'] },
    { tag: 'SOLUTION', n: 'Vary', h: 'Solution: Vary on the negotiated headers',
      p: ['`Vary: Accept, Accept-Language` tells every cache to store a separate copy per combination of those request headers. `Vary: Accept-Encoding` is usually added automatically by the compression layer.', 'Vary on as little as possible: every header listed multiplies the number of cached variants and lowers hit rates. `Vary: User-Agent` or `Vary: Cookie` can effectively disable shared caching.', 'CDNs often normalise headers (e.g. collapse `Accept-Language` to a few supported languages) to keep the variant count small.'],
      c: ['key', 'If the response depends on a request header, list that header in `Vary`. Keep the list short.'],
      o: { cdn: { s: 'good', badge: null }, h: { s: 'good', t: 'Vary: Accept, Accept-Language, Accept-Encoding\n→ separate cache entries per variant' } }, f: [['app', 'cdn', 'good', 'JSON hi'], ['fin', 'cdn', 'good', 'CSV'], ['leg', 'cdn', 'good', 'XML'], ['cdn', 'api', 'acc2']], d: ['+ Vary on negotiated headers'], m: ['3', '+0', '14 KB', 'yes'] },
    { tag: 'TRADE-OFF', n: 'Header vs URL', h: 'Trade-off: negotiation or explicit URLs?',
      p: ['Negotiation keeps one URL per resource, which is clean and RESTful. But it’s invisible: you can’t paste a link to "the CSV" in an email, browsers send their own Accept headers, and some tools make custom headers awkward.', 'Explicit URLs or parameters (`/v1/orders/export.csv`, `?format=csv`) are easy to share, test and cache, at the cost of several URLs for one resource. Many popular APIs choose explicit for downloads and exports, and negotiation (or just JSON) for the main API.', 'For language, an explicit user preference often beats the device header, with `Accept-Language` as a fallback.'],
      c: ['tip', 'Use Accept for API clients choosing a data format; offer explicit download URLs for humans and spreadsheets.'],
      table: [['', 'Accept / Accept-Language', 'Explicit URL / ?format'], ['URLs per resource', 'One', 'Several'], ['Shareable link', 'No', 'Yes'], ['Cache config', 'Needs Vary', 'Simple'], ['Best for', 'Programmatic clients', 'Downloads, exports, browsers']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: content negotiation',
      table: [['Request header', 'Response header', 'Failure'], ['Accept', 'Content-Type', '406 Not Acceptable'], ['Content-Type (body)', '—', '415 Unsupported Media Type'], ['Accept-Language', 'Content-Language', 'Fallback to default language'], ['Accept-Encoding', 'Content-Encoding', 'Send uncompressed'], ['(any negotiated header)', 'Vary', 'Wrong variant served from cache']],
      c: ['key', 'Clients ask with Accept*, servers answer with Content-*, and Vary keeps caches honest.'],
      o: { h: { s: 'good', t: 'Accept → Content-Type · Accept-Language → Content-Language · Vary' } }, f: [['app', 'cdn', 'good'], ['fin', 'cdn', 'good'], ['leg', 'cdn', 'good'], ['cdn', 'api', 'acc2']], m: ['+3', '+0', '+14 KB', '+yes'] },
  ],
  code: { title: 'CURL', src: `curl https://api.foodapp.example/v1/orders?restaurant_id=rst_42 \\
  -H "Accept: text/csv" -H "Authorization: Bearer $TOKEN"
# < Content-Type: text/csv; charset=utf-8
# < Vary: Accept, Accept-Encoding

curl https://api.foodapp.example/v1/restaurants/rst_42/menu \\
  -H "Accept: application/json" -H "Accept-Language: hi-IN, en;q=0.6"
# < Content-Language: hi
# < Vary: Accept, Accept-Language, Accept-Encoding

curl -X POST https://api.foodapp.example/v1/orders -H "Content-Type: text/plain" -d 'hi'
# < HTTP/1.1 415 Unsupported Media Type` },
  quiz: [
    ['Client sends Accept: application/xml but the API only produces JSON. Strict response?', ['415', '406 Not Acceptable', '400'], 1, '406 means can’t produce an acceptable representation.'],
    ['Why is Vary needed with content negotiation?', ['To compress responses', 'So caches keep separate copies per negotiated header', 'To set the language'], 1, 'Otherwise the wrong variant is served.'],
    ['Which should never be localised?', ['Dish descriptions', 'Enum values like "out_for_delivery"', 'Error detail text'], 1, 'Machine values stay constant.'],
  ],
},

'partial-responses': {
  min: 12,
  learn: ['Explain over-fetching and under-fetching', 'Implement sparse fieldsets (?fields=)', 'Implement expansion/embedding of related resources (?expand=)', 'Bound expansion depth and cost', 'Keep caching and authorisation correct with field selection', 'Know when to reach for GraphQL or a backend-for-frontend instead'],
  met: ['Payload size', 'Requests per screen', 'Screen load time', 'DB queries'],
  nodes: {
    app: { x: 110, y: 240, l: 'Order list screen', i: 'chat', w: 190, sub: 'shows 4 fields' },
    o: { x: 430, y: 120, l: '/v1/orders', i: 'folder', w: 170, sub: '60 fields each' },
    r: { x: 430, y: 250, l: '/v1/restaurants/{id}', i: 'doc', w: 200, sub: '×20 calls' },
    rd: { x: 430, y: 380, l: '/v1/riders/{id}', i: 'user', w: 170, sub: '×20 calls' },
    api: { x: 760, y: 250, l: 'API', i: 'server', w: 160 },
    q: { k: 'text', x: 560, y: 470, w: 760, l: 'REQUESTS', t: '1 + 20 + 20 = 41 requests · 180 KB' },
  },
  steps: [
    { tag: 'SETUP', n: 'Too much, too many', h: 'One screen, 41 requests, 180 KB',
      p: ['The order history screen shows, per order: date, total, restaurant name and status. `GET /v1/orders` returns 20 orders with 60 fields each: items, addresses, tax breakdown, timeline. That’s **over-fetching**: 90% of the bytes are thrown away.', 'The list only has `restaurant_id` and `rider_id`, so the app then calls `/v1/restaurants/{id}` and `/v1/riders/{id}` for each order: 40 more requests. That’s **under-fetching**: not enough data per request, so more requests.', 'On a mid-range phone on 4G, the screen takes 2.8 seconds to load.'],
      c: ['key', '**Over-fetching** wastes bytes; **under-fetching** wastes round trips. Partial responses and expansion address both.'],
      show: ['app', 'o', 'r', 'rd', 'q'], f: [['app', 'o', 'acc2', '1'], ['app', 'r', 'bad', '20'], ['app', 'rd', 'bad', '20']], m: ['!180 KB', '!41', '!2.8 s', '!41'] },
    { tag: 'SOLUTION', n: 'Sparse fields', h: 'Sparse fieldsets: ?fields=',
      p: ['`GET /v1/orders?fields=id,placed_at,total,status,restaurant_id` returns only those fields. Payload drops from 160 KB to about 9 KB for 20 orders. JSON:API calls this **sparse fieldsets**; Google APIs use `fields=` with a richer path syntax (`fields=items(id,total)`).', 'Always include `id` even if not requested, reject unknown field names with `400`, and support nested paths if your resources are nested (`total.amount`).', 'The server can also skip expensive work for fields nobody asked for, like computing a tax breakdown.'],
      c: ['tip', 'Field selection reduces bytes *and* server work, if the implementation avoids loading unrequested fields.'],
      o: { o: { s: 'good', sub: '5 fields each' }, q: { t: 'GET /v1/orders?fields=id,placed_at,total,status,restaurant_id' } }, f: [['app', 'o', 'good', '1 · 9 KB'], ['app', 'r', 'bad', '20'], ['app', 'rd', 'bad', '20']], d: ['+ ?fields= on collections and items'], m: ['+29 KB', '41', '2.1 s', '41'] },
    { tag: 'SOLUTION', n: 'Expansion', h: 'Expansion: ?expand= related resources',
      p: ['`GET /v1/orders?fields=id,placed_at,total,status,restaurant&expand=restaurant` replaces `restaurant_id` with an embedded `restaurant` object. The server fetches all 20 restaurants in **one** database query and embeds them. Stripe’s API popularised this `expand[]` style; JSON:API uses `include=`.', 'Combine with field selection on the embedded object: `fields=…,restaurant.name`. The screen now needs a **single request** of about 11 KB.', 'Expansion is opt-in: without `expand`, clients get the plain ID, so existing clients are unaffected and default responses stay small.'],
      c: ['key', 'Expansion turns N follow-up requests into one, and lets the server batch the lookups efficiently.'],
      o: { r: { s: 'dim', sub: 'embedded' }, rd: { s: 'dim', sub: 'embedded' }, q: { s: 'good', t: 'GET /v1/orders?fields=id,placed_at,total,status,restaurant.name,rider.name\n        &expand=restaurant,rider   → 1 request · 11 KB' } }, f: [['app', 'o', 'good', '1 request'], ['o', 'api', 'good', 'batched lookups']], add: ['api'], d: ['- 40 follow-up requests', '+ ?expand=restaurant,rider'], m: ['+11 KB', '+1', '+0.6 s', '+3'] },
    { tag: 'PROBLEM', n: 'Unbounded', h: 'Problem: expand everything, everywhere',
      p: ['A partner discovers nested expansion and requests `?expand=restaurant.menu.items.reviews.author` on 100 orders. The server loads 100 restaurants, their full menus, every item’s reviews and every reviewer: 2 million rows and a 60 MB response. One such request slows the whole API.', 'Expansion is a query language in disguise. Without limits, clients can ask for arbitrarily expensive joins.'],
      c: ['warn', 'Unlimited nested expansion lets one request do the work of thousands. It’s a performance and denial-of-service risk.'],
      o: { api: { s: 'bad', badge: '2M ROWS' }, q: { s: 'bad', t: '?expand=restaurant.menu.items.reviews.author&limit=100 → 60 MB, 14 s' } }, f: [['o', 'api', 'bad', 'explosive joins']], m: ['!60 MB', '1', '!14 s', '!2M rows'] },
    { tag: 'SOLUTION', n: 'Limits', h: 'Solution: allowlist expansions and bound them',
      p: ['Define which relations are expandable per resource (`restaurant`, `rider` on orders; not `menu`), cap depth (often 1, at most 2), and keep collection expansions out or paginated. Reject anything else with a clear `400`.', 'Treat expensive combinations as a cost: some APIs reduce rate-limit budget for expanded requests, or set a max total number of embedded objects per response.', 'Monitor which expansions clients actually use; that’s also valuable product data about what screens need.'],
      c: ['key', 'Allowlisted relations + max depth + max embedded objects = useful expansion without query explosions.'],
      o: { api: { s: 'good', badge: null }, q: { s: 'good', t: 'expandable on /orders: restaurant, rider (depth 1)\n400 {"code":"expansion_not_allowed","allowed":["restaurant","rider"]}' } }, f: [['app', 'o', 'good'], ['o', 'api', 'good']], d: ['+ Expansion allowlist, depth ≤ 1'], m: ['11 KB', '1', '0.6 s', '3'] },
    { tag: 'CONCEPT', n: 'Caching & auth', h: 'Caching and authorisation still apply',
      p: ['Every distinct combination of `fields` and `expand` is a different URL, so caches store them separately. That’s correct, but many variations lower hit rates. Encourage clients (and SDKs) to use a few standard field sets, and normalise parameter order.', 'Authorisation must apply to **embedded** resources too: expanding `rider` must not reveal the rider’s phone number to a user who couldn’t `GET` that rider directly. Field selection can’t be a way to request hidden fields (`?fields=fraud_score` must fail).', 'Build expansion by reusing the same serialisers and permission checks as the standalone endpoints.'],
      c: ['warn', 'Expanded objects must pass the same permission checks and field filtering as if fetched directly.'],
      o: { q: { t: 'expand=rider → {"id":"rdr_9","name":"Arjun"}  (no phone: not permitted)\n?fields=fraud_score → 400 unknown_field' } }, m: ['11 KB', '1', '0.6 s', '3'] },
    { tag: 'TRADE-OFF', n: 'Alternatives', h: 'Trade-off: fields/expand vs. BFF vs. GraphQL',
      p: ['`fields` + `expand` cover most mobile needs with plain REST and HTTP caching. When screens need very different, deeply nested shapes, two alternatives appear.', 'A **backend-for-frontend (BFF)**: an endpoint designed for one screen (`GET /app/v1/order-history-screen`), owned by the app team, aggregating internal APIs. Simple and fast, but it multiplies endpoints. **GraphQL**: clients describe exactly the shape they need in a query; great flexibility, but needs its own approach to caching, authorisation per field, and query-cost limits (module 15).', 'Many organisations use REST with field selection publicly and a BFF or GraphQL for their own apps.'],
      c: ['tip', 'Start with `fields` and a few allowlisted `expand`s. Reach for a BFF or GraphQL when screens’ needs diverge strongly.'],
      table: [['Approach', 'Strength', 'Cost'], ['fields + expand', 'Plain REST, cacheable', 'Limited shaping'], ['BFF endpoint', 'Exactly what the screen needs', 'More endpoints to own'], ['GraphQL', 'Arbitrary shapes per query', 'Caching, cost limits, per-field auth']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: partial responses & expansion',
      table: [['Problem', 'Tool', 'Example'], ['Over-fetching', 'Sparse fieldsets', '?fields=id,total,status'], ['Under-fetching', 'Expansion', '?expand=restaurant,rider'], ['Query explosions', 'Allowlist + depth limit', 'depth ≤ 1, 400 otherwise'], ['Leaks via expansion', 'Same auth + serializers', 'No hidden fields'], ['Divergent screens', 'BFF or GraphQL', 'Per-screen shape']],
      c: ['key', 'Let clients ask for less and fetch related data in one go, within limits you control.'],
      o: { q: { s: 'good', t: '1 request · 11 KB · 0.6 s · 3 queries' } }, f: [['app', 'o', 'good'], ['o', 'api', 'good']], m: ['+11 KB', '+1', '+0.6 s', '+3'] },
  ],
  code: { title: 'FASTAPI', src: `EXPANDABLE = {"restaurant": restaurants.get_many, "rider": riders.get_many}

@app.get("/v1/orders")
def list_orders(user=Depends(current_user), fields: str | None = None, expand: str | None = None):
    rows = orders.page_for(user)
    want = set(fields.split(",")) | {"id"} if fields else None
    exp = set(expand.split(",")) if expand else set()
    if bad := exp - EXPANDABLE.keys():
        raise ApiProblem(400, "expansion-not-allowed", "Expansion not allowed",
                         invalid=sorted(bad), allowed=sorted(EXPANDABLE))
    out = [serialize_order(o, user) for o in rows]               # same serializer as GET /orders/{id}
    for rel in exp:                                               # one batched query per relation
        objs = EXPANDABLE[rel]({o[f"{rel}_id"] for o in out}, viewer=user)   # same permission checks
        for o in out: o[rel] = objs.get(o.pop(f"{rel}_id"))
    return {"data": [pick(o, want) for o in out], "has_more": rows.has_more}` },
  quiz: [
    ['The app needs 4 of 60 fields. Which parameter helps?', ['?expand=', '?fields=', '?page='], 1, 'Sparse fieldsets reduce over-fetching.'],
    ['What problem does ?expand=restaurant solve?', ['Over-fetching', 'Under-fetching (N follow-up requests)', 'Authentication'], 1, 'One request instead of many.'],
    ['Why limit expansion depth?', ['Readability', 'Nested expansion can trigger huge, expensive queries', 'HTTP limits nesting'], 1, 'It’s a cost and DoS control.'],
  ],
},
};
