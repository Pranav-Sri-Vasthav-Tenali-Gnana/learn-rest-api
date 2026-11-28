// Module 06 · Versioning & Evolution (detailed)
export default {
'versioning': {
  min: 13,
  learn: ['Explain why public APIs need a versioning strategy before v1 ships', 'Compare URL, header, media-type and date-based versioning', 'Decide what a "new version" should mean (major breaking changes only)', 'Run two versions side by side without duplicating the codebase', 'Route versions at the gateway', 'Pick a strategy for your API and document it'],
  met: ['Versions live', 'Clients broken', 'Code duplicated', 'Clarity'],
  nodes: {
    old: { x: 130, y: 120, l: 'App v3.1 (2024)', i: 'chat', w: 180, sub: 'still installed' },
    new: { x: 130, y: 250, l: 'App v6.0', i: 'chat', w: 160 },
    partner: { x: 130, y: 380, l: 'Partner POS', i: 'code', w: 160, sub: 'updates yearly' },
    gw: { x: 430, y: 250, l: 'Gateway', i: 'route', w: 160, sub: 'routes by version' },
    core: { x: 730, y: 250, l: 'Orders core', i: 'server', w: 180, sub: 'one codebase' },
    v: { k: 'text', x: 560, y: 450, w: 640, l: 'HOW THE VERSION IS SENT', t: '(none)' },
  },
  steps: [
    { tag: 'SETUP', n: 'Old clients', h: 'Clients you can’t update',
      p: ['The product team wants to restructure order totals: instead of `total`, a `pricing` object with subtotal, taxes, delivery fee and discounts. It’s a better design. It’s also a **breaking change**: every client reading `total` would break.', 'You control the server, but not when clients update. Mobile apps from two years ago are still installed and used. Partner POS systems update once a year. Some integrations were written by contractors who have left.', 'So you need a way to introduce incompatible changes without breaking existing clients: **versioning**.'],
      c: ['key', 'You can deploy the server any day; you can’t force clients to update. Versioning lets old and new contracts coexist.'],
      show: ['old', 'new', 'partner', 'core', 'v'], f: [['old', 'core', 'acc2'], ['new', 'core', 'acc2'], ['partner', 'core', 'acc2']], m: ['1', '?', '0', '—'] },
    { tag: 'PROBLEM', n: 'Big bang', h: 'Problem: changing the only version',
      p: ['If the team just ships the new `pricing` shape, the 2024 app crashes on the order screen, and every partner POS stops showing totals. Rolling back takes an hour; support takes days to recover.', 'Even "harmless-looking" changes break someone: a field that becomes nullable, a renamed enum value, a stricter validation rule. Without versioning, every one of these is a risk you can only manage by never changing anything.'],
      c: ['warn', 'An unversioned public API can only change in ways that are guaranteed backward compatible. Anything else breaks clients immediately.'],
      o: { old: { s: 'bad', badge: 'CRASH' }, partner: { s: 'bad', badge: 'BROKEN' } }, f: [['old', 'core', 'bad', 'total missing'], ['new', 'core', 'good'], ['partner', 'core', 'bad']], m: ['1', '!38%', '0', '—'] },
    { tag: 'SOLUTION', n: 'URL version', h: 'Option 1: version in the URL path',
      p: ['`/v1/orders/4411` and `/v2/orders/4411`. The version is visible in every URL, log line and curl command, trivial to route at a gateway or load balancer, and easy to test in a browser. Most public APIs use this (Twitter/X, many cloud APIs).', 'Critics note that a URI should identify a *resource*, and order 4411 is the same resource in both versions. In practice, the clarity usually wins.', 'Keep it to a **major** number (`v1`, `v2`), changed only for breaking changes, and rarely.'],
      c: ['tip', 'URL versioning: most visible, easiest to route and debug. Use major versions only.'],
      add: ['gw'], o: { old: { s: '', badge: null }, partner: { s: '', badge: null }, v: { s: 'acc', t: 'GET /v1/orders/4411   (old clients)\nGET /v2/orders/4411   (new clients)' } }, f: [['old', 'gw', 'acc2', '/v1'], ['new', 'gw', 'good', '/v2'], ['partner', 'gw', 'acc2', '/v1'], ['gw', 'core', 'good']], d: ['+ /v1 and /v2 side by side'], m: ['+2', '+0%', '0', 'high'] },
    { tag: 'SOLUTION', n: 'Header / media type', h: 'Option 2: version in a header or media type',
      p: ['A custom header: `Api-Version: 2`. Or the media type: `Accept: application/vnd.foodapp.v2+json` (GitHub has used this style). URLs stay version-free, and the version is clearly a property of the *representation*.', 'The cost is visibility: you can’t see the version in a link, browsers can’t easily set headers, caches need `Vary` on the header, and forgetting the header silently gives the default version, which may surprise people.', 'This style suits APIs with sophisticated clients (SDKs set the header automatically).'],
      c: ['tip', 'If you version by header, define what happens when it’s missing (usually: oldest supported or a pinned default) and send `Vary`.'],
      o: { v: { t: 'GET /orders/4411\nAccept: application/vnd.foodapp.v2+json   or   Api-Version: 2' } }, m: ['2', '0%', '0', 'medium'] },
    { tag: 'SOLUTION', n: 'Date versions', h: 'Option 3: date-based versions pinned per client',
      p: ['Stripe’s well-known approach: versions are dates (`2026-11-01`). Each account is **pinned** to the version that was current when it integrated; requests can override with a header (`Stripe-Version`-style). Every breaking change ships as a new dated version.', 'Internally, the latest version is implemented once, and a chain of small **version transformers** converts responses (and requests) backwards step by step for older pins. Clients upgrade deliberately, one date at a time, reading a changelog of exactly what changed.', 'It’s powerful for APIs with many integrators and frequent small breaking changes, but requires discipline and tooling.'],
      c: ['key', 'Date-based versioning + per-client pinning lets you ship many small breaking changes without forcing anyone to migrate on your schedule.'],
      o: { v: { t: 'Api-Version: 2026-11-01  (default: account’s pinned version)\nchangelog: 2026-11-01 total → pricing{}' }, core: { sub: 'latest + transformers' } }, m: ['many', '0%', '+low', 'high'] },
    { tag: 'CONCEPT', n: 'One codebase', h: 'Don’t fork the codebase per version',
      p: ['The naive way to run v1 and v2 is to copy the code. Then every bug fix and security patch must be applied twice, and the versions drift. After v3, nobody wants to touch anything.', 'Better: one core domain model and service layer, with **thin adapters** per version that map the core representation to the version’s shape (and requests back). v1’s adapter computes `total` from the new `pricing` object; v2 returns `pricing` directly.', 'Then a fix in the core is a fix for every version, and old versions are cheap to keep alive.'],
      c: ['key', 'Version the **contract**, not the codebase: one core, small per-version translation layers.'],
      o: { core: { s: 'good', sub: 'core + v1/v2 adapters' }, v: { s: 'good', t: 'core Order → v2 serializer: pricing{…}\ncore Order → v1 serializer: total = pricing.grand_total' } }, f: [['old', 'gw', 'acc2'], ['new', 'gw', 'good'], ['partner', 'gw', 'acc2'], ['gw', 'core', 'good', 'adapter per version']], d: ['- Copy-pasted v1/v2 code', '+ Core + version adapters'], m: ['2', '0%', '+low', 'high'] },
    { tag: 'CASE', n: 'v2 launch', h: 'Case: launching v2 without breaking anyone',
      p: ['The team ships `/v2/orders` with `pricing`. v1 keeps returning `total`, now computed by an adapter from the same core data. The new app release uses v2; old apps and partners continue on v1 untouched.', 'The gateway logs version usage per client ID, so the team can see who is still on v1. Docs show both versions with a migration guide: field by field, what changed and why.', 'A year later, v1 traffic is down to 4%, mostly two partners, and the team can plan v1’s retirement with them directly (next lessons).'],
      c: ['tip', 'Measure version usage per client from day one. You can’t retire what you can’t see.'],
      o: { gw: { s: 'good', sub: 'v1: 4% · v2: 96%' } }, m: ['2', '0%', 'low', 'high'] },
    { tag: 'TRADE-OFF', n: 'Choosing', h: 'Trade-off: which strategy?',
      p: ['There’s no universally right answer; consistency and communication matter more. Small teams and public APIs usually do best with URL major versions plus a strong backward-compatibility policy, so new major versions are rare (years apart).', 'Platforms with many integrators and frequent evolution benefit from dated versions with pinning. Internal APIs between teams can often avoid versions entirely by following compatibility rules and coordinating changes.', 'Whatever you pick, decide it **before** v1 ships. Retrofitting versioning onto an unversioned API is painful.'],
      c: ['key', 'The best versioning strategy is the one you rarely need: most changes should be backward compatible (next lesson).'],
      table: [['Strategy', 'Visibility', 'Routing', 'Best for'], ['URL /v1', 'High', 'Trivial', 'Most public APIs'], ['Header / media type', 'Low', 'Needs header rules + Vary', 'SDK-driven APIs'], ['Date + pinning', 'Medium', 'Needs per-client config', 'Large integrator platforms'], ['None (compat rules)', '—', '—', 'Internal APIs, strict additive changes']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: versioning strategies',
      table: [['Idea', 'Practice'], ['Why', 'Clients can’t be forced to update'], ['When to bump', 'Breaking changes only; rarely'], ['How to send', 'URL /v2, header, media type, or date'], ['Implementation', 'One core + per-version adapters'], ['Operations', 'Route at gateway; measure usage per client']],
      c: ['key', 'Version the contract, keep one codebase, and make new major versions rare.'],
      o: { v: { s: 'good', t: '/v1 + /v2 · one core · adapters · usage per client' } }, f: [['old', 'gw', 'acc2'], ['new', 'gw', 'good'], ['partner', 'gw', 'acc2'], ['gw', 'core', 'good']], m: ['+2', '+0%', '+low', '+high'] },
  ],
  code: { title: 'FASTAPI', src: `from fastapi import APIRouter

v1, v2 = APIRouter(prefix="/v1"), APIRouter(prefix="/v2")

def core_order(oid, user):                      # one domain model
    return orders.get_for(user, oid)            # has .pricing (subtotal, taxes, fees, discounts)

@v2.get("/orders/{oid}")
def get_v2(oid: str, user=Depends(current_user)):
    return OrderV2.from_core(core_order(oid, user))          # returns pricing{...}

@v1.get("/orders/{oid}")
def get_v1(oid: str, user=Depends(current_user)):
    o = core_order(oid, user)
    out = OrderV1.from_core(o)
    out.total = o.pricing.grand_total                        # adapter keeps the old contract
    return out

app.include_router(v1); app.include_router(v2)` },
  quiz: [
    ['When should you introduce a new major API version?', ['For every release', 'Only for breaking changes, and rarely', 'Every year'], 1, 'Prefer backward-compatible changes.'],
    ['Main advantage of URL versioning (/v2/...)?', ['It is the most RESTful', 'It is visible and trivial to route and debug', 'It needs no documentation'], 1, 'Clarity and simple routing.'],
    ['How should two versions be implemented?', ['Copy the codebase', 'One core with thin per-version adapters', 'Two databases'], 1, 'Fix bugs once for all versions.'],
  ],
},

'backward-compat': {
  min: 13,
  learn: ['Classify changes as breaking or non-breaking', 'Make additive changes safely (fields, endpoints, optional params)', 'Recognise subtle breaking changes (enums, validation, defaults, errors)', 'Design tolerant clients that survive evolution', 'Use expand–contract to rename or restructure fields', 'Catch breaking changes automatically in CI'],
  met: ['Breaking deploys / qtr', 'Clients broken', 'Major versions needed', 'Confidence'],
  nodes: {
    dev: { k: 'user', x: 90, y: 240, l: 'API team', n: 2 },
    pr: { x: 300, y: 240, l: 'Pull request', i: 'code', w: 160, sub: 'changes OpenAPI' },
    ci: { x: 520, y: 240, l: 'CI: diff check', i: 'shield', w: 180, sub: 'old spec vs new' },
    prod: { x: 760, y: 240, l: 'Production', i: 'server', w: 160 },
    cl: { x: 920, y: 390, l: 'Clients', i: 'chat', w: 130 },
    ch: { k: 'text', x: 470, y: 440, w: 620, l: 'CHANGE', t: '' },
  },
  steps: [
    { tag: 'SETUP', n: 'Most changes', h: 'Most changes shouldn’t need a new version',
      p: ['Over a year the Orders API gains dozens of changes: new fields, new endpoints, new filters, new order states, tightened validation, renamed fields. If every change needed a major version, there would be a v40 and nobody could keep up.', 'The goal is to make the vast majority of changes **backward compatible**: existing clients keep working without modification. Major versions are then reserved for rare, deliberate redesigns.', 'That requires knowing precisely which changes are safe, which are breaking, and a few techniques for turning breaking changes into safe ones.'],
      c: ['key', 'A change is backward compatible if every existing, correctly written client keeps working without changes.'],
      show: ['dev', 'pr', 'prod', 'cl', 'ch'], f: [['dev', 'pr', 'acc2'], ['pr', 'prod', 'acc2'], ['prod', 'cl', 'acc2']], m: ['3', '?', '?', 'low'] },
    { tag: 'CONCEPT', n: 'Safe changes', h: 'Safe (additive) changes',
      p: ['**Adding** is usually safe: a new endpoint, a new optional request parameter, a new optional request field, a new response field, a new HTTP header, a new error type within an existing status code, a new value in an enum that’s documented as extensible.', 'Making requests **more permissive** is safe: accepting a longer string, a wider range, an extra format. Old valid requests stay valid.', 'All of these rely on one client behaviour: **ignore what you don’t understand**. A client that crashes on an unknown response field turns every addition into a breaking change.'],
      c: ['tip', 'Add, don’t change. New fields, new endpoints, new optional parameters are the backbone of safe evolution.'],
      o: { ch: { s: 'good', t: '+ response field "eta_at"  + endpoint /v1/orders/{id}/receipt\n+ optional param ?is_veg  + enum value "ready_for_pickup" (documented as open)' } }, m: ['3', '0', 'no', 'medium'] },
    { tag: 'CONCEPT', n: 'Breaking changes', h: 'Breaking changes',
      p: ['**Removing or renaming** anything: a field, endpoint, parameter, enum value or header. **Changing types or formats**: `id` from number to string, a date from `"2026-11-28"` to a timestamp, `total` from a number to an object. **Changing meaning**: `price` used to include tax and now doesn’t (the shape is identical, the semantics broke).', '**Making requests stricter**: a new required field, tighter validation, a lower maximum. **Changing behaviour**: a different default sort, a new required header, different status codes, different pagination defaults.', 'Semantic breaks are the worst, because nothing fails loudly; clients just compute wrong numbers.'],
      c: ['warn', 'The most dangerous breaking changes are semantic: same field name and type, different meaning. No parser catches them.'],
      table: [['Change', 'Breaking?'], ['Add optional response field', 'No'], ['Add new endpoint', 'No'], ['Add optional request param', 'No'], ['Add enum value (documented open)', 'No*'], ['Remove / rename field', 'Yes'], ['Change field type or format', 'Yes'], ['New required request field', 'Yes'], ['Tighter validation', 'Yes'], ['Change meaning (e.g. tax included)', 'Yes'], ['Change default sort / page size', 'Yes']],
      o: { ch: { s: 'bad', t: '- remove "total"  ~ id: 4411 → "ord_4411"  ~ price now excludes tax  + required "city"' } }, m: ['3', '?', 'yes', 'medium'] },
    { tag: 'PROBLEM', n: 'Subtle break', h: 'Case: the new enum value that crashed iOS',
      p: ['The team adds order status `"ready_for_pickup"` for takeaway orders. They consider it additive. The iOS app’s Swift code decodes `status` into a strict enum with no unknown case; decoding fails, and the whole order list screen shows an error for any user with a takeaway order.', 'The API change was "safe" by the rules only if clients follow the tolerant-reader rule. This one didn’t, and the docs never said the enum could grow.', 'Compatibility is a two-sided contract: what the server may change, and how clients must behave.'],
      c: ['warn', 'Document enums as open ("new values may be added") from day one, and make generated SDKs handle unknown values.'],
      o: { cl: { s: 'bad', badge: 'DECODE ERROR' }, ch: { s: 'bad', t: '+ status "ready_for_pickup" → iOS strict enum → order list fails' } }, f: [['prod', 'cl', 'bad', 'unknown enum']], m: ['!4', '!iOS', 'no', 'low'] },
    { tag: 'SOLUTION', n: 'Tolerant readers', h: 'Solution: tolerant clients by contract',
      p: ['Publish client rules alongside the API: ignore unknown fields; handle unknown enum values with a sensible fallback; don’t depend on field order or on the exact text of messages; follow `Location` and links instead of constructing URLs; treat unknown 4xx/5xx codes by their family.', 'Bake these rules into official SDKs (unknown-enum cases, lenient decoding), and include "future" values in test fixtures so clients are tested against evolution.', 'This is Postel’s robustness principle applied carefully: be strict about what you send, tolerant about what you receive (but strict about request validation on the server, as in module 5).'],
      c: ['key', 'Compatibility rules for clients: ignore unknown fields, tolerate unknown enum values, follow links, branch on codes not messages.'],
      o: { cl: { s: 'good', badge: null }, ch: { s: 'good', t: 'SDK: Status.unknown(raw) fallback · decoders ignore unknown fields\ndocs: "enums may gain values"' } }, f: [['prod', 'cl', 'good']], d: ['+ Published client compatibility rules', '+ SDKs with unknown-value handling'], m: ['2', '0', 'no', 'medium'] },
    { tag: 'SOLUTION', n: 'Expand–contract', h: 'Renaming safely: expand, migrate, contract',
      p: ['To rename `total` to `grand_total` without a new version: **expand**: add `grand_total` alongside `total`, both populated, both documented (`total` marked deprecated). **Migrate**: update your own clients, notify partners, watch usage of `total` (logs or analytics on which clients still read it, or on request-side use). **Contract**: remove `total` only in the next major version, or when usage is zero.', 'The same pattern restructures data (add the new `pricing` object next to `total`), changes types (add `id_str` next to numeric `id`) and moves endpoints (serve both paths, redirect or alias).', 'It takes longer than a big-bang change but never breaks anyone.'],
      c: ['tip', 'Expand–contract (a.k.a. parallel change) turns most "breaking" changes into a sequence of safe ones.'],
      o: { ch: { s: 'good', t: 'expand: "total" + "grand_total" (total deprecated)\nmigrate: clients move · usage of total → 0\ncontract: remove "total" in v2' } }, m: ['2', '0', '+rarely', 'medium'] },
    { tag: 'SOLUTION', n: 'CI diff', h: 'Catch breaking changes in CI',
      p: ['Humans miss breaking changes in review, especially type changes in nested schemas. Tools like **oasdiff** or openapi-diff compare the OpenAPI spec of the pull request with the one in production and flag removed fields, type changes, new required parameters and narrowed enums.', 'The CI job fails on breaking changes unless the PR is explicitly labelled as part of a new major version. Contract tests (module 13) then verify that the implementation actually matches the spec.', 'Now "is this breaking?" is answered by a machine on every change, not by memory.'],
      c: ['key', 'Spec-diff in CI + contract tests = breaking changes can’t slip into production unnoticed.'],
      add: ['ci'], o: { ci: { s: 'good', badge: 'BREAKING ✗' }, ch: { t: 'oasdiff: response property "total" removed (breaking)\nrequest param "city" now required (breaking) → PR blocked' } }, f: [['dev', 'pr', 'acc2'], ['pr', 'ci', 'acc2', 'spec diff'], ['ci', 'prod', 'good', 'only safe changes'], ['prod', 'cl', 'good']], d: ['+ OpenAPI diff gate in CI'], m: ['+0', '+0', 'rarely', '+high'] },
    { tag: 'TRADE-OFF', n: 'Behaviour', h: 'Trade-off: behaviour changes and bug fixes',
      p: ['Some changes aren’t visible in the spec at all: fixing a bug where `sort=-rating` sorted ascending, returning 404 instead of 200-with-empty for unknown IDs, rate limits becoming stricter. Clients may have come to depend on the buggy behaviour (Hyrum’s law: with enough users, every observable behaviour will be depended on by somebody).', 'Treat significant behaviour changes like contract changes: announce them, offer an opt-in period (a header or version pin), and roll out gradually while watching error rates per client.', 'Security fixes are the exception: ship them immediately, then communicate.'],
      c: ['warn', 'Hyrum’s law: every observable behaviour becomes part of the contract for someone. Announce behaviour changes, not just schema changes.'],
      o: { ci: { badge: null }, ch: { s: '', t: 'fix: sort=-rating was ascending → opt-in header for 30 days → default' } }, m: ['0', '0', 'rarely', 'high'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: backward compatibility',
      table: [['Practice', 'Why'], ['Prefer additive changes', 'Safe for tolerant clients'], ['Document client rules', 'Unknown fields/enums must not break clients'], ['Expand–contract for renames', 'No big-bang breaks'], ['Spec diff in CI', 'Machines catch breaking changes'], ['Announce behaviour changes', 'Hyrum’s law']],
      c: ['key', 'Make compatibility a property you check automatically, and new major versions become rare events.'],
      o: { ch: { s: 'good', t: 'additive by default · tolerant clients · expand–contract · CI diff' } }, f: [['dev', 'pr', 'acc2'], ['pr', 'ci', 'acc2'], ['ci', 'prod', 'good'], ['prod', 'cl', 'good']], m: ['+0', '+0', '+rarely', '+high'] },
  ],
  code: { title: 'CI (GITHUB ACTIONS)', src: `- name: Fetch production spec
  run: curl -sf https://api.foodapp.example/openapi.json -o prod.json

- name: Check for breaking changes
  run: |
    oasdiff breaking prod.json openapi.json --fail-on ERR
    # ERR examples:
    #   response property 'total' removed from GET /v1/orders/{id}
    #   request parameter 'city' became required in GET /v1/restaurants
    #   'id' type changed from integer to string` },
  quiz: [
    ['Which change is backward compatible (for tolerant clients)?', ['Renaming total to grand_total', 'Adding an optional response field', 'Making a request field required'], 1, 'Additions are safe; removals and new requirements are not.'],
    ['How do you rename a field without breaking clients?', ['Rename it and notify', 'Expand (add new alongside old), migrate, then contract', 'Change it in a minor release'], 1, 'Parallel change.'],
    ['What does Hyrum’s law warn about?', ['URLs get too long', 'Clients depend on every observable behaviour, even unintended ones', 'Versions multiply'], 1, 'Behaviour changes can break clients too.'],
  ],
},

'deprecation': {
  min: 12,
  learn: ['Plan a deprecation timeline with clear dates', 'Use the Deprecation and Sunset headers and Link to migration docs', 'Find out who still uses a deprecated feature', 'Communicate through docs, changelogs, emails and dashboards', 'Use brownouts to surface forgotten integrations', 'Retire safely: 410 Gone, monitoring, and a rollback plan'],
  met: ['v1 traffic share', 'Clients notified', 'Surprised clients', 'Days to sunset'],
  nodes: {
    v1: { x: 160, y: 240, l: '/v1/orders', i: 'clock', w: 180, sub: 'deprecated' },
    gw: { x: 440, y: 240, l: 'Gateway', i: 'route', w: 160, sub: 'usage by client' },
    c1: { x: 760, y: 110, l: 'Mobile app ≤ 5.x', i: 'chat', w: 190 },
    c2: { x: 760, y: 240, l: 'Partner: RetailPOS', i: 'code', w: 190 },
    c3: { x: 760, y: 370, l: 'Unknown key k_88', i: 'key', w: 190, sub: 'no contact' },
    h: { k: 'text', x: 460, y: 460, w: 720, l: 'RESPONSE HEADERS', t: '' },
  },
  steps: [
    { tag: 'SETUP', n: 'Retiring v1', h: 'Two versions forever is expensive',
      p: ['v2 has been live for a year. v1 still carries 12% of traffic, needs its adapter kept up to date, appears in security reviews, and blocks a database change because one v1 field can’t be computed from the new schema.', 'The team decides to retire v1. Done badly, retirement is just a breaking change with extra steps: one day, things stop working. Done well, nobody is surprised.', '**Deprecation** means "still works, but don’t use it; it will go away". **Sunset** is the date it actually stops working.'],
      c: ['key', 'Deprecate (announce + discourage) long before you sunset (turn off). The gap is where migration happens.'],
      show: ['v1', 'gw', 'c1', 'c2', 'c3'], f: [['c1', 'gw', 'acc2'], ['c2', 'gw', 'acc2'], ['c3', 'gw', 'acc2'], ['gw', 'v1', 'acc2']], m: ['12%', '0', '?', '—'] },
    { tag: 'SOLUTION', n: 'Timeline', h: 'Publish a timeline with real dates',
      p: ['Announce: "v1 is deprecated as of 1 December 2026 and will be shut down on 1 June 2027." Six to twelve months is typical for public APIs; partner contracts may specify a minimum. Internal APIs can move faster.', 'Publish a migration guide that maps every v1 field and endpoint to its v2 equivalent, with code examples, and a changelog entry. Mark the endpoints deprecated in the OpenAPI document (`deprecated: true`) so docs and generated SDKs show warnings.', 'Freeze v1: no new features, only security fixes.'],
      c: ['tip', 'Dates, not "soon". A deprecation without a sunset date is ignored; a sunset without notice is an outage.'],
      o: { v1: { s: 'acc', badge: 'DEPRECATED' }, h: { t: 'announced: 2026-12-01 · sunset: 2027-06-01 · guide: /docs/migrate-v1-v2' } }, d: ['+ Dated announcement', '+ Migration guide', '+ deprecated: true in OpenAPI'], m: ['12%', 'docs only', '?', '182'] },
    { tag: 'SOLUTION', n: 'Headers', h: 'Tell clients in every response',
      p: ['Machine-readable signals reach developers who never read emails. The **`Deprecation`** header (RFC 9745) says a resource is deprecated, with the date it became so: `Deprecation: @1796083200` (a Unix timestamp). The **`Sunset`** header (RFC 8594) gives the shutdown date: `Sunset: Tue, 01 Jun 2027 00:00:00 GMT`.', 'Add `Link: <https://api.foodapp.example/docs/migrate-v1-v2>; rel="deprecation"` pointing to the migration guide. SDKs and API clients can log warnings when they see these headers, and monitoring tools can flag them.', 'Response bodies stay unchanged; the headers are purely informational, so adding them is non-breaking.'],
      c: ['key', '`Deprecation` + `Sunset` + `Link rel="deprecation"` on every deprecated response.'],
      o: { h: { s: 'good', t: 'Deprecation: @1796083200\nSunset: Tue, 01 Jun 2027 00:00:00 GMT\nLink: <https://api.foodapp.example/docs/migrate-v1-v2>; rel="deprecation"' } }, f: [['gw', 'c1', 'acc2', 'headers'], ['gw', 'c2', 'acc2', 'headers'], ['gw', 'c3', 'acc2', 'headers'], ['gw', 'v1', 'acc2']], d: ['+ Deprecation, Sunset, Link headers'], m: ['12%', '+headers', '?', '182'] },
    { tag: 'CONCEPT', n: 'Who uses it', h: 'Find out exactly who still calls v1',
      p: ['The gateway logs every v1 request with its API key or OAuth client ID. A dashboard shows v1 traffic per client, per endpoint, per week. Mobile traffic is grouped by app version from the `User-Agent`.', 'This turns "12% of traffic" into a list: the Android app ≤ 5.x (6%), RetailPOS (5%), and one key `k_88` (1%) whose owner’s email bounces.', 'Each group gets a different plan: a forced-update prompt for old app versions, direct contact and help for the partner, and detective work for the unknown key.'],
      c: ['tip', 'Require every client to identify itself (API key, client ID, User-Agent). Anonymous traffic makes deprecation guesswork.'],
      o: { gw: { s: 'good', sub: 'app ≤5.x 6% · RetailPOS 5% · k_88 1%' }, c1: { badge: '6%' }, c2: { badge: '5%' }, c3: { badge: '1%', s: 'bad' } }, m: ['12%', 'headers', '?', '150'] },
    { tag: 'SOLUTION', n: 'Communicate', h: 'Communicate in every channel, repeatedly',
      p: ['Email the technical contacts of each affected client at announcement, at 90, 30 and 7 days, and on the day. Show a banner in the developer portal and a per-client "you are still calling v1" dashboard. Post in the changelog and status page.', 'For your own mobile app, ship v2 support first, then use a minimum-version check to prompt users of old versions to update before the sunset.', 'For partners, offer help: office hours, a sandbox with v2, and a contact person. Migration is work you’re asking them to do.'],
      c: ['tip', 'People miss single emails. Repeat the message on a schedule and make it specific: which endpoints this client still calls.'],
      o: { c1: { s: 'good', badge: 'UPDATE PROMPT' }, c2: { s: 'acc', badge: 'MIGRATING' } }, m: ['7%', '+all known', '?', '90'] },
    { tag: 'SOLUTION', n: 'Brownouts', h: 'Brownouts: planned, short outages',
      p: ['Some integrations are ignored until they break. A **brownout** deliberately makes v1 return errors for short, announced windows before the sunset, for example 1 hour on a weekday afternoon, a month before shutdown, then 4 hours a week later.', 'During a brownout, v1 responds `410 Gone` with a Problem Details body linking to the migration guide. Forgotten integrations fail visibly, their owners notice, and they contact you while v1 can still be switched back on.', 'That’s exactly how the owner of `k_88` surfaces: a logistics contractor running a forgotten script.'],
      c: ['key', 'Brownouts flush out forgotten clients while you can still undo the change.'],
      o: { v1: { s: 'bad', badge: 'BROWNOUT 1h' }, c3: { s: 'acc', badge: 'OWNER FOUND' }, h: { s: '', t: '410 Gone (brownout window)\n{"type":".../problems/version-sunset","detail":"v1 is being retired on 2027-06-01. See /docs/migrate-v1-v2"}' } }, f: [['gw', 'v1', 'bad', '410 during window']], m: ['2%', 'all', '+0', '30'] },
    { tag: 'CASE', n: 'Sunset day', h: 'Case: sunset day',
      p: ['On 1 June, v1 traffic is 0.3%: a handful of very old app installs. The gateway switches v1 routes to return `410 Gone` with a link to the migration guide (better than `404`, because it says the thing existed and is permanently gone).', 'Monitoring watches 4xx rates and support tickets for a week; the v1 adapter code stays in the repository, disabled behind a flag, for a quick rollback if a critical partner was missed. After a month it’s deleted, along with the database column that blocked the schema change.', 'Total surprised clients: zero. That’s the measure of a good deprecation.'],
      c: ['tip', 'Keep a fast rollback (feature flag) for the first weeks after sunset. Delete code only once the dust settles.'],
      o: { v1: { s: 'dim', badge: '410 GONE' }, c1: { s: '', badge: null }, c2: { s: 'good', badge: 'ON v2' }, c3: { s: 'good', badge: 'ON v2' } }, f: [['c1', 'gw', 'dim'], ['c2', 'gw', 'good', '/v2'], ['c3', 'gw', 'good', '/v2']], m: ['+0.3%', 'all', '+0', '+0'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: deprecation & sunset',
      table: [['Step', 'Tool'], ['Announce with dates', 'Changelog, docs, OpenAPI deprecated: true'], ['Signal in responses', 'Deprecation, Sunset, Link rel="deprecation"'], ['Know your users', 'Usage per client ID / app version'], ['Communicate', 'Repeated, targeted emails; portal dashboard; update prompts'], ['Flush out stragglers', 'Announced brownouts'], ['Retire', '410 Gone + docs link; rollback flag; then delete']],
      c: ['key', 'A good deprecation is boring: dated, signalled, measured, and nobody is surprised.'],
      m: ['+0%', '+all', '+0', '+0'] },
  ],
  code: { title: 'EXPRESS', src: `const SUNSET = new Date('2027-06-01T00:00:00Z');
const DEPRECATED_AT = Math.floor(Date.UTC(2026, 11, 1) / 1000);   // 2026-12-01

app.use('/v1', (req, res, next) => {
  res.set({
    Deprecation: \`@\${DEPRECATED_AT}\`,
    Sunset: SUNSET.toUTCString(),
    Link: '<https://api.foodapp.example/docs/migrate-v1-v2>; rel="deprecation"',
  });
  metrics.increment('v1.requests', { client: req.clientId });       // who still uses v1?
  if (brownout.active() || Date.now() >= SUNSET)
    return res.status(410).type('application/problem+json').json({
      type: 'https://api.foodapp.example/problems/version-sunset',
      title: 'API version retired', status: 410,
      detail: 'v1 is retired. See https://api.foodapp.example/docs/migrate-v1-v2' });
  next();
});` },
  quiz: [
    ['What does the Sunset header communicate?', ['When the endpoint was created', 'The date the resource will stop being available', 'That the API is slow'], 1, 'RFC 8594.'],
    ['Why run brownouts before a sunset?', ['To save money', 'To make forgotten integrations fail visibly while you can still switch back', 'To test the CDN'], 1, 'Surface stragglers safely.'],
    ['Best status for a permanently retired endpoint?', ['404', '410 Gone with a link to migration docs', '500'], 1, '410 says it existed and is permanently gone.'],
  ],
},

'api-first': {
  min: 12,
  learn: ['Explain API-first (design-first) vs code-first', 'Write an OpenAPI contract before implementation', 'Run design reviews with consumers', 'Use mocks so clients build in parallel', 'Keep spec and implementation in sync with tests and generation', 'Set up governance: style guide, linting, review checklist'],
  met: ['Weeks to launch', 'Rework after launch', 'Teams blocked', 'Consistency'],
  nodes: {
    pm: { k: 'user', x: 90, y: 240, l: 'Product + consumers', n: 3 },
    spec: { k: 'doc', x: 330, y: 240, l: 'OpenAPI contract', i: 'doc', w: 190, h: 80, sub: 'orders.yaml' },
    rev: { x: 330, y: 90, l: 'Design review', i: 'eye', w: 170 },
    lint: { x: 330, y: 400, l: 'Lint (Spectral)', i: 'shield', w: 170 },
    mock: { x: 620, y: 120, l: 'Mock server', i: 'layers', w: 170, sub: 'from spec' },
    be: { x: 620, y: 360, l: 'Backend impl', i: 'server', w: 170 },
    fe: { x: 880, y: 120, l: 'App team', i: 'chat', w: 150 },
    ct: { x: 880, y: 360, l: 'Contract tests', i: 'check', w: 160 },
  },
  steps: [
    { tag: 'SETUP', n: 'Code first', h: 'Design discovered after it shipped',
      p: ['Last quarter the "group ordering" feature was built code-first: the backend team implemented endpoints as they went, generated docs from the code, and handed them to the app team two weeks before launch.', 'The app team found the shapes awkward for their screens: they needed five calls for one view, the split-bill amounts were floats, and errors had no field paths. Changing anything now meant rework on both sides and a delayed launch. After launch, partners found inconsistencies with the rest of the API, which can’t be fixed without a breaking change.', 'The API was designed by accident, by whoever wrote the code first.'],
      c: ['key', '**API-first (design-first)**: agree on the contract with its consumers *before* writing implementation code.'],
      show: ['pm', 'be', 'fe'], o: { be: { s: 'bad', badge: 'REWORK' }, fe: { s: 'bad', badge: 'BLOCKED' } }, f: [['pm', 'be', 'acc2', 'requirements'], ['be', 'fe', 'bad', 'late docs']], m: ['!11', '!high', '!yes', '!low'] },
    { tag: 'SOLUTION', n: 'Contract first', h: 'Write the contract first',
      p: ['For the next feature, "scheduled orders", the backend and app teams start with an **OpenAPI** document: resources, paths, methods, request and response schemas, error types, examples, auth scopes. No implementation yet.', 'Writing the contract forces the important decisions early: resource names, what’s a sub-resource, pagination, which fields are required, what errors clients must handle. These are cheap to change in a YAML file and expensive to change in production.', 'The spec lives in the repository, reviewed via pull requests like code.'],
      c: ['tip', 'Include realistic examples in the spec. They make reviews concrete and power mock servers.'],
      add: ['spec'], o: { be: { s: '', badge: null }, fe: { s: '', badge: null } }, f: [['pm', 'spec', 'acc2', 'design together']], d: ['+ OpenAPI contract before code'], m: ['?', '?', 'no', 'medium'] },
    { tag: 'SOLUTION', n: 'Review', h: 'Design review with consumers',
      p: ['The draft goes to a **design review** with the people who’ll use it: app developers, a partner integration engineer, and someone from the API platform team who knows the conventions.', 'They walk through real screens and integrations: "to show the schedule picker, which calls do I make?" They catch that available time slots need their own resource (`/restaurants/{id}/delivery-slots`), that `scheduled_for` needs a time zone, and that cancelling a scheduled order needs a different error from cancelling a live one.', 'Each issue costs minutes to fix now.'],
      c: ['key', 'Review the API from the consumer’s side: walk real use cases through the contract before anyone codes it.'],
      add: ['rev'], o: { rev: { s: 'good' }, spec: { badge: 'v0.3' } }, f: [['pm', 'spec', 'acc2'], ['spec', 'rev', 'acc2', 'walk use cases'], ['rev', 'spec', 'good', 'fixes']], d: ['+ Consumer design review', '+ delivery-slots resource added'], m: ['?', '+low', 'no', 'medium'] },
    { tag: 'SOLUTION', n: 'Lint', h: 'Automated governance: lint the spec',
      p: ['A linter (Spectral, or Redocly’s) checks the spec against the organisation’s style guide on every commit: plural kebab-case paths, snake_case fields, `*_at` fields with `format: date-time`, money fields referencing the shared `Money` schema, every operation documenting its 4xx problems, pagination on every collection.', 'Reviewers then spend their time on domain design rather than spotting casing mistakes. Consistency across teams happens by default.', 'The breaking-change diff from the backward-compatibility lesson runs in the same pipeline.'],
      c: ['tip', 'Encode your style guide as lint rules. A rule that isn’t automated will eventually be broken.'],
      add: ['lint'], o: { lint: { s: 'good', badge: '0 ERRORS' } }, f: [['spec', 'lint', 'acc2', 'every commit']], d: ['+ Spectral rules in CI'], m: ['?', 'low', 'no', '+high'] },
    { tag: 'SOLUTION', n: 'Mocks', h: 'Build in parallel against a mock',
      p: ['From the agreed spec, a **mock server** (Prism, or the API platform’s mocking) returns the documented examples and validates requests against the schemas. The app team builds the scheduled-order screens against it on day one, without waiting for the backend.', 'If the app team discovers a gap, they change the spec (via PR), and the mock updates. The backend team implements against the same document.', 'The two teams meet in the middle with a shared, tested definition of what "done" means.'],
      c: ['key', 'A mock from the spec removes the "frontend waits for backend" dependency.'],
      add: ['mock', 'be'], o: { mock: { s: 'good' }, be: { s: 'acc', sub: 'implementing' }, fe: { s: 'good', sub: 'building screens' } }, f: [['spec', 'mock', 'good', 'generate'], ['mock', 'fe', 'good', 'build now'], ['spec', 'be', 'acc2', 'implement']], m: ['?', 'low', '+no', 'high'] },
    { tag: 'CONCEPT', n: 'Stay in sync', h: 'Keeping spec and code in sync',
      p: ['A spec that drifts from the implementation is worse than none. Two common approaches: **generate code from the spec** (server stubs, request/response models, client SDKs) so the spec is the source of truth; or **generate the spec from code** (FastAPI, NestJS annotations) and treat the generated spec as the contract, reviewed and diffed in CI.', 'Either way, add **contract tests**: run the real API in CI and validate every response against the spec (Schemathesis, Dredd, or response validation middleware in tests). A response that doesn’t match the schema fails the build.', 'Design-first describes when decisions are made, not necessarily which file is hand-written.'],
      c: ['warn', 'Never let the published spec be hand-maintained separately from what the code does. Generate or test, so drift fails the build.'],
      add: ['ct'], o: { ct: { s: 'good', badge: 'PASS' }, be: { s: 'good', sub: 'matches spec' } }, f: [['be', 'ct', 'acc2', 'responses'], ['spec', 'ct', 'acc2', 'schemas']], d: ['+ Contract tests against spec'], m: ['?', 'low', 'no', 'high'] },
    { tag: 'CASE', n: 'Outcome', h: 'Case: scheduled orders ships on time',
      p: ['Scheduled orders took six weeks from first draft to launch, against eleven for group ordering. The app and backend finished within days of each other; integration took an afternoon because both had been working against the same contract.', 'After launch, partners received an SDK and docs generated from the same spec, with examples that actually work. Post-launch changes in the first quarter: two additive fields, zero breaking changes.', 'The design review took four hours in total. It was the cheapest part of the project.'],
      c: ['tip', 'Measure the design phase in hours and the savings in weeks. That’s the usual ratio.'],
      o: { fe: { s: 'good', badge: 'SHIPPED' }, be: { s: 'good', badge: 'SHIPPED' } }, f: [['pm', 'spec', 'good'], ['spec', 'mock', 'good'], ['mock', 'fe', 'good'], ['spec', 'be', 'good'], ['be', 'ct', 'good']], m: ['+6', '+low', 'no', 'high'] },
    { tag: 'TRADE-OFF', n: 'When', h: 'Trade-off: how much process?',
      p: ['Design-first adds a step before coding. For a one-off internal endpoint used by the same team that builds it, a lightweight version is enough: sketch the contract in the PR description and let the generated spec be reviewed.', 'For public APIs, partner integrations and anything multiple teams consume, the full process (spec, review, lint, mock, contract tests) pays for itself quickly, because mistakes there are expensive and permanent.', 'Keep reviews fast: a checklist, a named reviewer pool, and a target turnaround (say, two working days) so design-first doesn’t become design-bottleneck.'],
      c: ['key', 'Scale the process to the blast radius: lightweight for internal one-offs, full design-first for public and shared APIs.'],
      table: [['API audience', 'Process'], ['Same team only', 'Spec in PR, generated docs'], ['Other internal teams', 'Spec + lint + quick review'], ['Partners / public', 'Spec + review + lint + mocks + contract tests + diff gate']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: API-first design & reviews',
      table: [['Step', 'Output'], ['Draft contract', 'OpenAPI with examples'], ['Consumer review', 'Use cases walked through; fixes'], ['Lint', 'Style guide enforced automatically'], ['Mock', 'Clients build in parallel'], ['Implement', 'Code generated from or tested against spec'], ['Contract tests + diff', 'No drift, no accidental breaks']],
      c: ['key', 'Decide the contract deliberately, with its consumers, before code makes the decision for you.'],
      f: [['pm', 'spec', 'good'], ['spec', 'rev', 'acc2'], ['spec', 'lint', 'acc2'], ['spec', 'mock', 'good'], ['mock', 'fe', 'good'], ['spec', 'be', 'good'], ['be', 'ct', 'good']], m: ['+6', '+low', '+no', '+high'] },
  ],
  code: { title: 'OPENAPI', src: `openapi: 3.1.0
info: { title: Orders API, version: 1.4.0 }
paths:
  /v1/restaurants/{restaurant_id}/delivery-slots:
    get:
      summary: List available delivery slots
      parameters:
        - { name: restaurant_id, in: path, required: true, schema: { type: string } }
        - { name: date, in: query, required: true, schema: { type: string, format: date } }
      responses:
        "200":
          description: Slots
          content:
            application/json:
              schema: { $ref: "#/components/schemas/SlotPage" }
              example:
                data: [{ starts_at: "2026-11-29T13:00:00+05:30", ends_at: "2026-11-29T13:30:00+05:30", available: true }]
                has_more: false
        "404": { $ref: "#/components/responses/NotFoundProblem" }

# lint:  spectral lint openapi.yaml       mock:  prism mock openapi.yaml` },
  quiz: [
    ['What is the core idea of API-first design?', ['Write code fast, document later', 'Agree the contract with consumers before implementing', 'Use GraphQL'], 1, 'Decisions made deliberately and early.'],
    ['How do mock servers help?', ['They replace production', 'Client teams can build against the agreed contract before the backend exists', 'They speed up databases'], 1, 'Parallel development.'],
    ['How do you prevent the spec drifting from the implementation?', ['Trust reviewers', 'Generate code/spec and run contract tests in CI', 'Update docs yearly'], 1, 'Make drift fail the build.'],
  ],
},
};
