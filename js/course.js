// Syllabus: tracks (g), modules and lesson outlines. Lesson content lives in js/lessons/<file>.js.
export const MODULES = [
  { g: 'Foundations', id: 'm01', t: 'How the Web Talks', c: '#fbbf24', lv: 'Beginner', d: 'Clients, servers and the HTTP messages between them.', ls: [
    ['client-server', 'Clients, Servers & APIs', 'What an API is, and why apps talk to servers instead of databases.'],
    ['http-anatomy', 'Anatomy of an HTTP Request', 'Method, URL, headers, body, and the response that comes back.'],
    ['urls', 'URLs, Paths & Query Strings', 'How a URL identifies a resource and carries parameters.'],
    ['dns-tcp-tls', 'DNS, TCP & TLS', 'What happens before the first byte of your request is sent.'],
    ['http-versions', 'HTTP/1.1, HTTP/2 & HTTP/3', 'Why newer versions are faster, and what changes for you.'] ] },
  { g: 'Foundations', id: 'm02', t: 'Methods, Status Codes & Headers', c: '#f472b6', lv: 'Beginner', d: 'The vocabulary every API speaks.', ls: [
    ['http-methods', 'HTTP Methods', 'GET, POST, PUT, PATCH and DELETE: what each one means.'],
    ['safe-idempotent', 'Safe & Idempotent Methods', 'Which requests are safe to retry, and why it matters.'],
    ['status-codes', 'Status Code Families', '2xx, 3xx, 4xx, 5xx: telling the client what happened.'],
    ['client-errors', '4xx in Depth', '400 vs 401 vs 403 vs 404 vs 409 vs 422 vs 429.'],
    ['headers', 'Headers That Matter', 'Content-Type, Accept, Authorization, Cache-Control and friends.'] ] },

  { g: 'REST Design', id: 'm03', t: 'REST Principles', c: '#60a5fa', lv: 'Beginner', d: 'What REST actually means, beyond "JSON over HTTP".', ls: [
    ['what-is-rest', 'What REST Is', 'An architectural style with six constraints.'],
    ['resources-uris', 'Resources & URIs', 'Nouns, not verbs: modelling your domain as resources.'],
    ['representations', 'Representations & JSON', 'The same resource, different representations.'],
    ['statelessness', 'Statelessness', 'Every request carries everything the server needs.'],
    ['hateoas', 'HATEOAS & the Maturity Model', 'Links in responses, and the Richardson maturity levels.'] ] },
  { g: 'REST Design', id: 'm04', t: 'Designing Resources', c: '#38bdf8', lv: 'Intermediate', d: 'Practical patterns for real APIs.', ls: [
    ['naming-nesting', 'Naming & Nesting', 'Plural nouns, sub-resources, and how deep is too deep.'],
    ['filter-sort-search', 'Filtering, Sorting & Searching', 'Query parameters that scale.'],
    ['pagination', 'Pagination: Offset vs Cursor', 'Returning big collections without breaking anything.'],
    ['bulk-operations', 'Bulk Operations', 'Creating or updating many items in one request.'],
    ['long-running', 'Long-running Operations', '202 Accepted, job resources and polling.'] ] },
  { g: 'REST Design', id: 'm05', t: 'Requests & Responses', c: '#2dd4bf', lv: 'Intermediate', d: 'Consistent payloads, errors and validation.', ls: [
    ['json-conventions', 'JSON Conventions', 'Naming, dates, money, nulls and envelopes.'],
    ['error-format', 'Error Responses (Problem Details)', 'One error shape for the whole API: RFC 9457.'],
    ['validation', 'Input Validation', 'Reject bad input early, with useful messages.'],
    ['content-negotiation', 'Content Negotiation', 'Accept, Content-Type and multiple formats.'],
    ['partial-responses', 'Partial Responses & Expansion', 'Field selection and embedding related resources.'] ] },
  { g: 'REST Design', id: 'm06', t: 'Versioning & Evolution', c: '#34d399', lv: 'Intermediate', d: 'Changing an API without breaking its clients.', ls: [
    ['versioning', 'Versioning Strategies', 'URL, header or date-based versions.'],
    ['backward-compat', 'Backward Compatibility', 'Which changes break clients and which don’t.'],
    ['deprecation', 'Deprecation & Sunset', 'Retiring endpoints politely.'],
    ['api-first', 'API-first Design & Reviews', 'Design the contract before writing code.'] ] },

  { g: 'Security', id: 'm07', t: 'Authentication & Authorization', c: '#e879f9', lv: 'Intermediate', d: 'Who is calling, and what are they allowed to do?', ls: [
    ['api-keys', 'API Keys', 'Simple identification for server-to-server calls.'],
    ['sessions-tokens', 'Sessions vs Tokens', 'Cookies, bearer tokens, and where each fits.'],
    ['oauth2', 'OAuth 2.0 Flows', 'Authorization code + PKCE, client credentials, refresh tokens.'],
    ['jwt', 'JWTs', 'Self-contained tokens: structure, validation and pitfalls.'],
    ['authorization', 'Authorization: Scopes, Roles & Ownership', 'Object-level checks that stop data leaks.'] ] },
  { g: 'Security', id: 'm08', t: 'API Security', c: '#f87171', lv: 'Advanced', d: 'The attacks APIs actually face.', ls: [
    ['owasp-api', 'OWASP API Security Top 10', 'BOLA, broken auth, excessive data exposure and more.'],
    ['injection', 'Injection & Input Attacks', 'SQL injection, mass assignment and SSRF.'],
    ['cors', 'CORS', 'Why browsers block your API, and how to allow it safely.'],
    ['rate-limit-abuse', 'Rate Limiting & Abuse', 'Stopping scrapers, brute force and runaway clients.'],
    ['transport-secrets', 'TLS, Secrets & Logging', 'Encrypting traffic and keeping secrets out of logs.'] ] },

  { g: 'Performance & Reliability', id: 'm09', t: 'Performance', c: '#22d3ee', lv: 'Intermediate', d: 'Fast APIs: fewer bytes, fewer trips, fewer queries.', ls: [
    ['http-caching', 'HTTP Caching', 'Cache-Control, max-age and who caches what.'],
    ['conditional-requests', 'ETags & Conditional Requests', '304 Not Modified and If-None-Match.'],
    ['compression-payloads', 'Compression & Payload Size', 'gzip, brotli, and sending less.'],
    ['n-plus-one', 'The N+1 Problem', 'Chatty clients, chatty databases, and how to fix both.'],
    ['cdn-gateway-cache', 'CDNs & Edge Caching', 'Serving responses from near the user.'] ] },
  { g: 'Performance & Reliability', id: 'm10', t: 'Reliability', c: '#fb923c', lv: 'Advanced', d: 'APIs that survive retries, races and outages.', ls: [
    ['idempotency-keys', 'Idempotency Keys', 'Making POST safe to retry: never charge twice.'],
    ['timeouts-retries', 'Timeouts, Retries & Backoff', 'How clients and servers should handle failure.'],
    ['rate-limit-algorithms', 'Rate-limiting Algorithms', 'Token bucket, sliding window and 429 + Retry-After.'],
    ['optimistic-locking', 'Concurrency & Optimistic Locking', 'Lost updates, If-Match and 412.'],
    ['webhooks', 'Webhooks', 'Pushing events to clients: signing, retries and ordering.'] ] },

  { g: 'Building & Operating', id: 'm11', t: 'Building an API', c: '#a78bfa', lv: 'Intermediate', d: 'From routes to a production-shaped codebase (FastAPI and Express).', ls: [
    ['routing-handlers', 'Routing & Handlers', 'Mapping HTTP requests to code.'],
    ['models-validation', 'Models & Validation in Code', 'Pydantic and schema-first request handling.'],
    ['data-layer', 'Data Layer & Transactions', 'Repositories, transactions and consistent writes.'],
    ['background-jobs', 'Async Work & Background Jobs', 'Queues for slow work; keep requests fast.'],
    ['project-structure', 'Project Structure & Config', 'Layers, settings, dependency injection.'] ] },
  { g: 'Building & Operating', id: 'm12', t: 'OpenAPI & Documentation', c: '#c084fc', lv: 'Intermediate', d: 'Describe your API once; generate docs, SDKs, mocks and tests.', ls: [
    ['openapi', 'OpenAPI Specifications', 'A machine-readable contract for your API.'],
    ['docs-sdks', 'Docs & SDK Generation', 'Great docs and client libraries from the spec.'],
    ['mocking', 'Mock Servers', 'Let frontends build before the backend exists.'],
    ['developer-experience', 'Developer Experience', 'Onboarding, examples, sandboxes and changelogs.'] ] },
  { g: 'Building & Operating', id: 'm13', t: 'Testing & Observability', c: '#4ade80', lv: 'Intermediate', d: 'Proving it works, and seeing when it doesn’t.', ls: [
    ['api-testing', 'Unit & Integration Tests', 'Testing handlers, databases and whole requests.'],
    ['contract-testing', 'Contract Testing', 'Catch breaking changes before clients do.'],
    ['load-testing', 'Load Testing', 'Finding the breaking point before users do.'],
    ['logging-tracing', 'Logs, Metrics & Traces', 'Request IDs, structured logs and distributed tracing.'],
    ['slos-monitoring', 'SLOs & Monitoring', 'Availability, latency targets and error budgets.'] ] },
  { g: 'Building & Operating', id: 'm14', t: 'Gateways & Deployment', c: '#facc15', lv: 'Advanced', d: 'What sits in front of your API, and how it ships.', ls: [
    ['api-gateway', 'API Gateways', 'One front door: auth, routing, limits, transforms.'],
    ['load-balancers', 'Reverse Proxies & Load Balancers', 'Spreading traffic and terminating TLS.'],
    ['deployments', 'Zero-downtime Deployments', 'Rolling, blue-green and canary releases.'],
    ['serverless', 'Serverless APIs', 'Functions, cold starts and when they fit.'] ] },

  { g: 'Beyond REST', id: 'm15', t: 'Alternatives & Real-time', c: '#94a3b8', lv: 'Advanced', d: 'When REST isn’t the best tool.', ls: [
    ['graphql', 'GraphQL', 'Client-shaped queries, and their costs.'],
    ['grpc', 'gRPC', 'Fast, typed service-to-service calls.'],
    ['websockets-sse', 'WebSockets & Server-Sent Events', 'Pushing updates in real time.'],
    ['choosing-style', 'Choosing an API Style', 'REST vs GraphQL vs gRPC vs events.'] ] },

  { g: 'Capstone', id: 'm16', t: 'Design Real APIs', c: '#e2e8f0', lv: 'Capstone', d: 'Six complete API designs, end to end.', ls: [
    ['url-shortener-api', 'Design a URL Shortener API', 'Resources, redirects, analytics and rate limits.'],
    ['orders-api', 'Design an E-commerce Orders API', 'Carts, orders, state machines and stock.'],
    ['payments-api', 'Design a Payments API', 'Idempotency, webhooks and money done right.'],
    ['chat-api', 'Design a Chat API', 'REST for history, WebSockets for live messages.'],
    ['file-upload-api', 'Design a File Upload API', 'Pre-signed URLs, multipart uploads and processing.'],
    ['public-platform-api', 'Design a Public Developer Platform', 'Keys, scopes, quotas, docs and versioning for third parties.'] ] },
];

export const LESSONS = [];
MODULES.forEach((m, mi) => m.ls.forEach(([id, t, sub], li) => LESSONS.push({ id, t, sub, m, mi, li })));
export const byId = Object.fromEntries(LESSONS.map(l => [l.id, l]));
export const files = m => m.f || [m.id];
