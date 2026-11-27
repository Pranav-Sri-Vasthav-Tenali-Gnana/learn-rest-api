// Module 12 · OpenAPI & Documentation (detailed)
export default {
'openapi': {
  min: 12,
  learn: ['Read the structure of an OpenAPI document', 'Describe paths, parameters, request bodies and responses', 'Reuse schemas with components and $ref', 'Describe security schemes', 'Lint specs with a style guide', 'Choose design-first or code-first'],
  met: ['Machine-readable', 'Reused schemas', 'Lint errors', 'Tools enabled'],
  nodes: {
    spec: { k: 'text', x: 260, y: 230, w: 460, l: 'openapi.yaml', t: 'openapi: 3.1.0\ninfo: {title: Orders API, version: 1.4.0}\npaths:\n  /orders/{id}:\n    get:\n      parameters: [{name: id, in: path, required: true}]\n      responses:\n        "200": {$ref: "#/components/responses/Order"}\n        "404": {$ref: "#/components/responses/Problem"}' },
    tools: { k: 'chips', x: 780, y: 230, w: 300, l: 'GENERATES', c: ['docs', 'client SDKs', 'mock server', 'validation', 'contract tests', 'gateway config'] },
  },
  steps: [
    { tag: 'SETUP', n: 'Docs drift', h: 'Hand-written docs drift from reality',
      p: ['The wiki says `GET /orders/{id}` returns `total` as a number; the code returns an object. The partner integration breaks. Nobody knows which is right.', 'Prose docs can’t be tested, generated from or validated against.'],
      c: ['key', '**OpenAPI** is a machine-readable description of an HTTP API: endpoints, parameters, schemas, responses, auth. One file that tools can read.'],
      show: [], m: ['!no', '0', '—', '0'] },
    { tag: 'CONCEPT', n: 'Structure', h: 'The shape of an OpenAPI document',
      p: ['`info` (title, version), `servers` (base URLs), `paths` (each URL template with operations: get, post…), `components` (reusable schemas, parameters, responses, security schemes), and `security` (what auth applies).', 'OpenAPI 3.1 schemas are full JSON Schema.'],
      c: ['tip', 'Give every operation an `operationId` (`getOrder`); SDK generators use it as the method name.'],
      show: ['spec'], m: ['+yes', '0', '—', '0'] },
    { tag: 'CONCEPT', n: 'Operations', h: 'Describing one operation completely',
      p: ['For each operation: summary and description, parameters (path, query, header) with types and constraints, the request body schema with examples, every response status with its schema (including errors), and response headers like `Location` or `ETag`.', 'Examples matter: they appear in docs and power mock servers.'],
      c: ['warn', 'Documenting only the 200 response hides half the contract. Describe 4xx/5xx responses too.'] },
    { tag: 'SOLUTION', n: 'Components', h: 'Reuse with components and $ref',
      p: ['Define `Order`, `Money`, `Problem` and `PageCursor` once under `components/schemas`, and reference them everywhere with `$ref`. Shared responses (`Problem`) and parameters (`limit`, `cursor`) too.', 'Consistency becomes automatic, and a change happens in one place.'],
      c: ['key', 'Reusable components are how a 200-endpoint API stays consistent.'], m: ['yes', '+24', '—', '0'] },
    { tag: 'SOLUTION', n: 'Security', h: 'Describe authentication',
      p: ['Security schemes declare how clients authenticate: `bearerAuth` (HTTP bearer, JWT), `apiKey` in a header, or `oauth2` with flows and scopes. Operations list which schemes and scopes they require.', 'Docs then show the right auth UI, and gateways can enforce it.'],
      c: ['tip', 'Listing scopes per operation doubles as your authorization documentation.'] },
    { tag: 'SOLUTION', n: 'Lint', h: 'Lint the spec against your style guide',
      p: ['Tools like Spectral check rules automatically: plural nouns, kebab-case paths, every operation has an operationId and error responses, pagination parameters are consistent, no `200` on creates.', 'Run lint in CI on every spec change.'],
      c: ['key', 'A style guide that isn’t enforced by a linter is a wish list.'],
      o: { spec: { t: 'spectral lint openapi.yaml\n✗ paths./getOrders: use nouns, not verbs\n✗ post /orders: missing 201 response\n✓ 96 rules passed' } }, m: ['yes', '24', '!2', '0'] },
    { tag: 'SOLUTION', n: 'Tooling', h: 'One spec, many generated artefacts',
      p: ['From the spec: interactive docs (Swagger UI, Redoc, Scalar), client SDKs in many languages, mock servers, request/response validation middleware, contract tests and gateway configuration.', 'The spec becomes the hub of your API tooling.'],
      c: ['tip', 'Treat the spec as a product artefact: versioned in git, reviewed in PRs, published with releases.'],
      add: ['tools'], o: { spec: { t: 'openapi: 3.1.0\ninfo: {title: Orders API, version: 1.4.0}\npaths: …\ncomponents: {schemas: {Order, Money, Problem…}}' } }, f: [['spec', 'tools', 'good', 'generate']], m: ['yes', '24', '+0', '+6'] },
    { tag: 'TRADE-OFF', n: 'Design vs code first', h: 'Design-first or code-first?',
      p: ['**Design-first**: write the spec, review it, then implement (great for public APIs and multi-team work). **Code-first**: annotate code (FastAPI, NestJS) and generate the spec (fast for internal APIs). Either way, CI must verify that code and spec match.', ''],
      c: ['warn', 'Code-first specs are only as good as your annotations. Review the generated spec, not just the code.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: OpenAPI',
      table: [['Section', 'Holds'], ['info / servers', 'Title, version, base URLs'], ['paths', 'Operations per URL template'], ['components', 'Reusable schemas, params, responses'], ['securitySchemes', 'Bearer, API key, OAuth2 + scopes'], ['examples', 'Docs + mocks'], ['Lint (Spectral)', 'Style-guide enforcement']],
      c: ['tip', 'If it isn’t in the spec, it isn’t part of the contract.'] },
  ],
  code: { title: 'OPENAPI 3.1 (YAML)', src: `openapi: 3.1.0
info: {title: Orders API, version: 1.4.0}
servers: [{url: https://api.foodapp.in/v1}]
paths:
  /orders/{orderId}:
    get:
      operationId: getOrder
      security: [{bearerAuth: [orders:read]}]
      parameters:
        - {name: orderId, in: path, required: true, schema: {type: string, pattern: "^ord_"}}
      responses:
        "200":
          description: The order
          headers: {ETag: {schema: {type: string}}}
          content: {application/json: {schema: {$ref: "#/components/schemas/Order"}}}
        "404": {$ref: "#/components/responses/Problem"}
components:
  securitySchemes:
    bearerAuth: {type: http, scheme: bearer, bearerFormat: JWT}
  schemas:
    Money: {type: object, required: [amount, currency],
            properties: {amount: {type: integer}, currency: {type: string, example: INR}}}
    Order: {type: object, properties: {id: {type: string}, status: {enum: [placed, preparing, delivered]},
            total: {$ref: "#/components/schemas/Money"}}}
  responses:
    Problem: {description: Error, content: {application/problem+json: {schema: {type: object}}}}` },
  quiz: [
    ['Where do reusable schemas live in OpenAPI?', ['paths', 'components', 'info'], 1, 'Referenced with $ref.'],
    ['What does operationId help with?', ['Caching', 'Naming generated SDK methods', 'Rate limits'], 1, 'Generators use it.'],
    ['What enforces your API style guide automatically?', ['A wiki page', 'A spec linter like Spectral in CI', 'Postman'], 1, 'Automated rules.'],
  ],
},

'docs-sdks': {
  min: 10,
  learn: ['Publish interactive reference docs from the spec', 'Write guides and tutorials beyond the reference', 'Generate client SDKs', 'Decide when to hand-write SDK layers', 'Version and release SDKs with the API', 'Measure docs quality'],
  met: ['Time to first call', 'Support tickets', 'SDK languages', 'Docs coverage'],
  nodes: {
    spec: { k: 'doc', x: 160, y: 230, l: 'openapi.yaml', i: 'doc', w: 180, h: 80 },
    ref: { x: 470, y: 110, l: 'API reference', i: 'eye', sub: 'try-it console', w: 200 },
    guides: { x: 470, y: 350, l: 'Guides', i: 'doc', sub: 'quickstart, how-tos', w: 190 },
    sdk: { k: 'chips', x: 800, y: 230, w: 280, l: 'SDKs', c: ['Python', 'TypeScript', 'Java', 'Go'] },
  },
  steps: [
    { tag: 'SETUP', n: 'Adoption', h: 'Developers judge your API by its docs',
      p: ['A partner developer arrives, can’t find how to authenticate, guesses the payload, gets a 422 with no example, and gives up. Time to first successful call: 3 hours, and a support ticket.', ''],
      c: ['key', 'Developer experience is measured by "time to first successful call" (TTFC). Docs and SDKs drive it.'],
      show: ['spec'], m: ['!3 h', '!120 / month', '0', 'low'] },
    { tag: 'SOLUTION', n: 'Reference', h: 'Interactive reference from the spec',
      p: ['Render the spec with Swagger UI, Redoc or Scalar: every endpoint, parameter, schema and error, with copy-paste examples in curl and several languages, and a "try it" console using a test key.', 'It updates automatically on every release.'],
      c: ['tip', 'Make sure every field has a description and every operation has an example. Generators can only show what you wrote.'],
      add: ['ref'], f: [['spec', 'ref', 'good', 'render']], m: ['1.5 h', '90', '0', 'medium'] },
    { tag: 'SOLUTION', n: 'Guides', h: 'Guides teach what reference can’t',
      p: ['A reference lists endpoints; developers need *tasks*: a 5-minute quickstart (get a key, make a call), how-tos ("accept a payment", "handle webhooks"), concepts (pagination, idempotency, errors), and a changelog.', 'Show complete, runnable code.'],
      c: ['key', 'Reference answers "what can I call?"; guides answer "how do I get my job done?".'],
      add: ['guides'], f: [['spec', 'ref', 'good'], ['spec', 'guides', 'dim']], m: ['+25 min', '+40', '0', 'high'] },
    { tag: 'SOLUTION', n: 'SDKs', h: 'Generate client SDKs',
      p: ['OpenAPI generators (openapi-generator, Speakeasy, Stainless, Fern…) produce typed clients: `client.orders.create(...)`. SDKs handle auth, retries with backoff, pagination iterators, idempotency keys and error types, so every integrator gets best practices for free.', ''],
      c: ['tip', 'Generated code plus a thin hand-written layer for ergonomics often gives the best result.'],
      add: ['sdk'], f: [['spec', 'ref', 'good'], ['spec', 'sdk', 'good', 'generate']], m: ['+10 min', '25', '+4', 'high'] },
    { tag: 'CONCEPT', n: 'Releases', h: 'Versioning SDKs with the API',
      p: ['Release SDKs on every API change via CI, with semantic versions and changelogs. Additive API changes = minor SDK release; breaking API versions = major SDK release.', 'Deprecations should surface as SDK warnings.'],
      c: ['warn', 'An outdated SDK is worse than none: it teaches integrators wrong behaviour.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: docs & SDKs',
      table: [['Artefact', 'Purpose'], ['Reference (from spec)', 'Every endpoint, schema, error'], ['Quickstart', 'First call in minutes'], ['How-to guides', 'Real tasks end to end'], ['SDKs', 'Typed client + retries, pagination, errors'], ['Changelog', 'What changed, when'], ['Metric', 'Time to first successful call']],
      c: ['tip', 'Watch a new developer use your docs once. You’ll find more problems than any review.'] },
  ],
  quiz: [
    ['Best metric for developer experience?', ['Number of endpoints', 'Time to first successful call', 'Spec length'], 1, 'How fast a newcomer succeeds.'],
    ['What do good SDKs handle automatically?', ['Business logic', 'Auth, retries, pagination, error types', 'Database schema'], 1, 'Best practices built in.'],
    ['Reference docs alone are not enough because…', ['They’re too short', 'Developers need task-oriented guides', 'They can’t show JSON'], 1, 'Tasks, not lists.'],
  ],
},

'mocking': {
  min: 8,
  learn: ['Generate a mock server from the spec', 'Use examples to drive realistic mocks', 'Let frontends build in parallel', 'Simulate errors and latency', 'Know mocks’ limits'],
  met: ['Frontend blocked', 'Error states tested', 'Spec realism', 'Integration bugs'],
  nodes: {
    spec: { k: 'doc', x: 160, y: 230, l: 'openapi.yaml', i: 'doc', w: 180, h: 80 },
    mock: { x: 460, y: 230, l: 'Mock server', i: 'server', sub: 'Prism / WireMock', w: 200 },
    fe: { x: 780, y: 120, l: 'Web + mobile teams', i: 'chat', w: 200 },
    be: { x: 780, y: 360, l: 'Backend team', i: 'code', sub: 'implementing', w: 190 },
  },
  steps: [
    { tag: 'SETUP', n: 'Waiting', h: 'Frontend waits for backend',
      p: ['The mobile team can’t build the order-tracking screen until the backend endpoint exists, which is three weeks away. Then integration reveals the payload doesn’t fit the screen.', ''],
      c: ['key', 'A mock server built from the agreed spec lets everyone work in parallel from day one.'],
      show: ['fe', 'be'], f: [['fe', 'be', 'bad', 'waiting…']], m: ['!3 weeks', 'no', '?', 'late'] },
    { tag: 'SOLUTION', n: 'Mock', h: 'Run a mock from the spec',
      p: ['Tools like Prism read `openapi.yaml` and serve responses based on its examples and schemas, validating requests too: send an invalid body and get the documented 422.', 'Frontends point at the mock URL; switch to the real API later with a config change.'],
      c: ['tip', 'Good examples in the spec make the mock realistic. Bad examples make it misleading.'],
      add: ['spec', 'mock'], f: [['spec', 'mock', 'good'], ['fe', 'mock', 'good', 'build now'], ['spec', 'be', 'dim']], m: ['+0', 'some', 'examples', 'earlier'] },
    { tag: 'SOLUTION', n: 'Edge states', h: 'Simulate errors, empty states and latency',
      p: ['Ask the mock for specific responses (e.g. a `Prefer: code=404` header or scenario names): empty lists, 429 rate limits, 500 errors, slow responses. Frontends build error and loading states properly instead of discovering them in production.', ''],
      c: ['key', 'Mocks make the unhappy paths easy to build and test.'], m: ['0', '+all', 'examples', 'earlier'] },
    { tag: 'TRADE-OFF', n: 'Limits', h: 'Mocks aren’t the real thing',
      p: ['Mocks don’t know business rules (stock, permissions), state across calls or real performance. They’re only as accurate as the spec. Keep them in sync via contract tests on the real implementation.', ''],
      c: ['warn', 'Passing against a mock doesn’t prove the integration works. Run end-to-end tests against staging too.'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: mock servers',
      table: [['Benefit', 'How'], ['Parallel work', 'Mock from agreed spec'], ['Realistic data', 'Good examples in spec'], ['Unhappy paths', 'Forced errors, empties, latency'], ['Early feedback', 'Frontend finds design issues before backend builds'], ['Limit', 'No real business logic or state']],
      c: ['tip', 'Spec → review → mock → build both sides → contract test. That’s API-first in practice.'] },
  ],
  quiz: [
    ['Main benefit of a spec-based mock?', ['Faster database', 'Frontend and backend work in parallel', 'Fewer endpoints'], 1, 'No waiting.'],
    ['What can’t a mock verify?', ['Response shape', 'Real business rules and performance', 'Status codes'], 1, 'Test the real thing too.'],
  ],
},

'developer-experience': {
  min: 9,
  learn: ['Design onboarding for third-party developers', 'Provide sandbox/test modes', 'Make errors actionable', 'Offer dashboards: keys, logs, webhooks', 'Communicate change via changelogs', 'Gather developer feedback'],
  met: ['Time to first call', 'Activation rate', 'Support tickets', 'Churn'],
  nodes: {
    dev: { k: 'user', x: 90, y: 230, l: 'New developer' },
    steps: { k: 'chips', x: 520, y: 110, w: 740, l: 'ONBOARDING', c: ['sign up', 'get test key', 'copy quickstart', 'first 200 OK', 'go live'] },
    dash: { x: 400, y: 340, l: 'Developer dashboard', i: 'chart', sub: 'keys · logs · webhooks', w: 230 },
    sand: { x: 750, y: 340, l: 'Sandbox', i: 'play', sub: 'test mode, fake money', w: 200 },
  },
  steps: [
    { tag: 'SETUP', n: 'Funnel', h: 'Your API has a funnel',
      p: ['Developers sign up, but only 30% ever make a successful call; of those, only half go live. Each drop-off is friction: approval waits, confusing auth, no test environment, opaque errors.', ''],
      c: ['key', 'Treat developer onboarding like a product funnel: measure each step and remove friction.'],
      show: ['dev', 'steps'], o: { steps: { bad: [1, 3] } }, m: ['!3 h', '!30%', '!high', '?'] },
    { tag: 'SOLUTION', n: 'Sandbox', h: 'Instant test keys and a sandbox',
      p: ['Give test-mode keys instantly at sign-up. The sandbox behaves like production but uses fake data and money, with magic values to trigger scenarios (card `4000…0002` → declined).', 'Developers can build and test everything before any approval.'],
      c: ['tip', 'Separate test and live keys clearly (`sk_test_` vs `sk_live_`), with fully isolated data.'],
      add: ['sand'], o: { steps: { bad: [3], hl: [1] } }, f: [['dev', 'sand', 'good', 'test key']], m: ['45 min', '55%', 'high', '?'] },
    { tag: 'SOLUTION', n: 'Actionable errors', h: 'Errors that tell you what to do',
      p: ['`401` with "API key missing. Send it as `Authorization: Bearer sk_test_…`. See docs/auth" beats a bare 401. Include the request ID and a docs link in every problem-details response.', 'Most support tickets are confusing errors.'],
      c: ['key', 'Every error message should answer: what went wrong, why, and how to fix it.'],
      o: { steps: { bad: [], hl: [1, 2, 3] } }, m: ['+12 min', '72%', '+medium', '?'] },
    { tag: 'SOLUTION', n: 'Dashboard', h: 'A dashboard for self-service',
      p: ['Developers manage keys, see recent request logs (with request/response bodies in test mode), inspect and replay webhook deliveries, watch usage against quotas, and read the changelog.', 'Self-service debugging means far fewer tickets.'],
      c: ['tip', 'Request logs with request IDs let developers debug without contacting you.'],
      add: ['dash'], f: [['dev', 'sand', 'good'], ['dev', 'dash', 'good', 'logs, keys, webhooks']], m: ['12 min', '78%', '+low', '?'] },
    { tag: 'SOLUTION', n: 'Change comms', h: 'Communicate changes',
      p: ['A dated changelog, email for breaking changes and deprecations, `Deprecation`/`Sunset` headers, and SDK warnings. Developers who are surprised by changes leave.', 'Ask for feedback: docs ratings, developer surveys, community forum.'],
      c: ['warn', 'Silent behaviour changes destroy trust faster than any outage.'], m: ['12 min', '78%', 'low', '+low'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: developer experience',
      table: [['Friction', 'Fix'], ['Waiting for access', 'Instant test keys'], ['Fear of breaking things', 'Sandbox with fake money/data'], ['Confusing errors', 'Actionable messages + docs links'], ['Debugging blind', 'Request logs, webhook replay'], ['Surprise changes', 'Changelog, deprecation headers, emails']],
      c: ['tip', 'Run a "new developer" walkthrough every quarter and time it.'] },
  ],
  quiz: [
    ['Biggest onboarding accelerator?', ['Long approval forms', 'Instant test keys + sandbox', 'PDF manuals'], 1, 'Build before approval.'],
    ['A good error message includes…', ['Only a code', 'What went wrong, how to fix it, request ID, docs link', 'A stack trace'], 1, 'Actionable.'],
  ],
},
};
