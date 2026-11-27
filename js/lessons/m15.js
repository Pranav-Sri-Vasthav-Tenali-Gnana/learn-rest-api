// Module 15 · Alternatives & Real-time (detailed)
export default {
'graphql': {
  min: 11,
  learn: ['Explain how GraphQL queries shape responses', 'Write a schema with types, queries and mutations', 'Avoid N+1 with DataLoader', 'Protect servers from expensive queries', 'Handle caching and errors differently from REST', 'Decide when GraphQL is worth it'],
  met: ['Round trips / screen', 'Over-fetching', 'Server complexity', 'HTTP caching'],
  nodes: {
    app: { x: 130, y: 230, l: 'Mobile app', i: 'chat', w: 160 },
    gql: { x: 450, y: 230, l: 'GraphQL server', i: 'graph', sub: 'one endpoint: /graphql', w: 220 },
    s1: { x: 800, y: 100, l: 'Orders', i: 'server', w: 150 },
    s2: { x: 800, y: 230, l: 'Restaurants', i: 'server', w: 160 },
    s3: { x: 800, y: 360, l: 'Delivery', i: 'server', w: 150 },
    q: { k: 'text', x: 450, y: 430, w: 480, l: 'QUERY', t: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Screen needs', h: 'One screen, data from three resources',
      p: ['The order-tracking screen needs the order’s status, the restaurant name and the rider’s location. With REST that’s 3 calls (or a custom endpoint), each returning more fields than the screen uses.', 'Every new screen requests another tailored endpoint from the backend team.'],
      c: ['key', '**GraphQL** lets the client describe exactly the data shape it needs, in one request, against a typed schema.'],
      show: ['app', 's1', 's2', 's3'], f: [['app', 's1', 'bad', 'GET'], ['app', 's2', 'bad', 'GET'], ['app', 's3', 'bad', 'GET']], m: ['!3', '!high', 'low', '+easy'] },
    { tag: 'SOLUTION', n: 'Query', h: 'Ask for exactly what you need',
      p: ['The client POSTs a query to `/graphql`: `order(id: "ord_4411") { status restaurant { name } delivery { riderLocation } }`. The response mirrors the query’s shape: no more, no less.', 'Resolvers on the server fetch each field from the right service.'],
      c: ['tip', 'GraphQL shines when many different clients need different slices of a connected data graph.'],
      add: ['gql', 'q'], o: { q: { t: 'query { order(id: "ord_4411") {\n  status  restaurant { name }  delivery { riderLocation } } }' } }, f: [['app', 'gql', 'good', '1 request'], ['gql', 's1', 'acc2'], ['gql', 's2', 'acc2'], ['gql', 's3', 'acc2']], d: ['~ 3 round trips → 1', '- Over-fetching'], m: ['+1', '+none', 'medium', 'easy'] },
    { tag: 'CONCEPT', n: 'Schema', h: 'The schema is the contract',
      p: ['A strongly typed schema defines types (`Order`, `Restaurant`), **queries** (reads), **mutations** (writes) and **subscriptions** (real-time). Clients get autocompletion and type-safe code generation; introspection documents it automatically.', 'Evolution is by adding fields and deprecating old ones (`@deprecated`) rather than versioning URLs.'],
      c: ['tip', 'Design the schema around client needs and your domain, not database tables.'] },
    { tag: 'PROBLEM', n: 'N+1 & cost', h: 'Flexible queries, unpredictable cost',
      p: ['A list of 50 orders each asking for `restaurant { name }` triggers 50 restaurant lookups (N+1). A malicious or careless query nests `orders { items { restaurant { orders { … } } } }` ten levels deep and melts the server.', ''],
      c: ['warn', 'Clients choose the query, so the server must defend against expensive ones.'],
      o: { gql: { s: 'bad', v: 100 } }, m: ['1', 'none', '!high', 'easy'] },
    { tag: 'SOLUTION', n: 'Defend', h: 'DataLoader, depth and cost limits',
      p: ['Use **DataLoader** batching in resolvers to collapse N lookups into one. Enforce maximum query depth and complexity/cost scores, pagination on lists, timeouts, and rate limiting by query cost. For first-party apps, **persisted queries** (allow-listed query IDs) block arbitrary queries entirely.', ''],
      c: ['key', 'Persisted queries + DataLoader + cost limits make GraphQL production-safe.'],
      o: { gql: { s: '', v: 35 } }, m: ['1', 'none', 'high', 'easy'] },
    { tag: 'TRADE-OFF', n: 'Caching & errors', h: 'What you give up',
      p: ['Everything is `POST /graphql`, so standard HTTP caching and CDNs don’t work out of the box (persisted queries over GET help). Errors usually return `200` with an `errors` array, so monitoring must parse bodies. Authorization moves to field/resolver level.', 'More server-side machinery than a simple REST API.'],
      c: ['warn', 'Monitor GraphQL errors from the response body, not just HTTP status codes.'], m: ['1', 'none', 'high', '!hard'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: GraphQL vs REST',
      table: [['', 'REST', 'GraphQL'], ['Endpoints', 'Many, resource URLs', 'One, typed schema'], ['Response shape', 'Server-defined', 'Client-defined'], ['Round trips', 'Can be many', 'Usually one'], ['HTTP caching', 'Native', 'Needs extra work'], ['Cost control', 'Per endpoint', 'Depth/cost limits, persisted queries'], ['Best for', 'Public APIs, simple resources', 'Many clients, connected data, fast UI iteration']],
      c: ['tip', 'GraphQL is often a great BFF layer in front of REST or gRPC services.'] },
  ],
  code: { title: 'GRAPHQL SCHEMA + QUERY', src: `type Query {
  order(id: ID!): Order
  orders(first: Int = 20, after: String): OrderConnection!
}
type Order {
  id: ID!
  status: OrderStatus!
  total: Money!
  restaurant: Restaurant!          # resolved via DataLoader (batched)
  delivery: Delivery
}
type Mutation { cancelOrder(id: ID!, reason: String): Order! }
enum OrderStatus { PLACED PREPARING OUT_FOR_DELIVERY DELIVERED CANCELLED }

# client query: exactly the fields the screen needs
query Track($id: ID!) {
  order(id: $id) { status restaurant { name } delivery { riderLocation { lat lng } eta } }
}` },
  quiz: [
    ['Main client benefit of GraphQL?', ['Faster servers', 'Request exactly the fields needed in one round trip', 'No schema'], 1, 'Client-shaped responses.'],
    ['How to stop expensive nested queries?', ['Bigger servers', 'Depth/cost limits and persisted queries', 'Disable resolvers'], 1, 'Defend the server.'],
    ['Why is HTTP caching harder with GraphQL?', ['JSON is bigger', 'Queries usually go via POST to one endpoint', 'No headers'], 1, 'CDNs key on URL + method.'],
  ],
},

'grpc': {
  min: 10,
  learn: ['Explain gRPC and Protocol Buffers', 'Define services and messages in .proto files', 'Use unary and streaming RPCs', 'Know why gRPC suits internal service calls', 'Handle deadlines, errors and compatibility', 'Expose gRPC to browsers via gateways'],
  met: ['Payload size', 'Latency', 'Type safety', 'Browser support'],
  nodes: {
    a: { x: 150, y: 230, l: 'Orders service', i: 'server', w: 180 },
    b: { x: 520, y: 230, l: 'Pricing service', i: 'server', w: 180 },
    proto: { k: 'text', x: 340, y: 430, w: 520, l: 'pricing.proto', t: 'service Pricing {\n  rpc Quote (QuoteRequest) returns (QuoteReply);\n}' },
    gw: { x: 860, y: 230, l: 'gRPC-Gateway', i: 'route', sub: 'JSON/REST for clients', w: 200 },
  },
  steps: [
    { tag: 'SETUP', n: 'Chatty services', h: 'Thousands of internal calls per second',
      p: ['Internally, the orders service calls pricing for every cart update: 20,000 calls per second. JSON parsing, loose typing and HTTP/1.1 overhead add CPU and latency, and teams discover field mismatches at runtime.', ''],
      c: ['key', '**gRPC** is a high-performance RPC framework: Protocol Buffers for compact typed messages, HTTP/2 for transport, generated clients and servers.'],
      show: ['a', 'b'], f: [['a', 'b', 'acc2', 'JSON / HTTP 1.1']], m: ['1.2 KB', '4 ms', 'runtime', 'yes'] },
    { tag: 'SOLUTION', n: 'Protobuf', h: 'Define the contract in a .proto file',
      p: ['Messages and services are defined in a `.proto` file. Code generators produce typed client stubs and server interfaces in Go, Java, Python, TypeScript and more. Calling a remote service looks like calling a local method.', 'Fields are numbered; the binary encoding is compact and fast to parse.'],
      c: ['tip', 'Never reuse or renumber a field tag. Add new fields with new numbers to stay compatible.'],
      add: ['proto'], f: [['a', 'b', 'good', 'Quote() over HTTP/2']], d: ['~ 1.2 KB JSON → 180 B protobuf'], m: ['+180 B', '+1.5 ms', '+compile time', 'yes'] },
    { tag: 'CONCEPT', n: 'Streaming', h: 'Unary and streaming calls',
      p: ['**Unary**: one request, one response. **Server streaming**: one request, a stream of responses (live rider locations). **Client streaming**: a stream in, one response (bulk upload). **Bidirectional**: both stream (chat, telemetry).', 'All multiplexed over one HTTP/2 connection.'],
      c: ['tip', 'Streaming RPCs replace many polling loops between services.'] },
    { tag: 'SOLUTION', n: 'Deadlines', h: 'Deadlines and status codes',
      p: ['Every call should carry a **deadline** that propagates across services ("this whole request must finish in 300 ms"). gRPC has its own status codes: `NOT_FOUND`, `INVALID_ARGUMENT`, `UNAVAILABLE` (retryable), `DEADLINE_EXCEEDED`, `PERMISSION_DENIED`.', ''],
      c: ['warn', 'A gRPC call without a deadline can hang forever, just like HTTP without timeouts.'] },
    { tag: 'TRADE-OFF', n: 'Browsers', h: 'Browsers and public APIs',
      p: ['Browsers can’t speak raw gRPC (they need gRPC-Web via a proxy), payloads aren’t human-readable, and curl-style debugging needs special tools. For public APIs, expose REST/JSON via a transcoding gateway (gRPC-Gateway, Envoy) generated from the same `.proto` annotations.', ''],
      c: ['key', 'Common pattern: gRPC between internal services, REST/JSON (or GraphQL) at the edge.'],
      add: ['gw'], f: [['a', 'b', 'good'], ['gw', 'b', 'acc2', 'transcode']], m: ['180 B', '1.5 ms', 'compile time', '+via gateway'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: gRPC',
      table: [['', 'REST/JSON', 'gRPC'], ['Contract', 'OpenAPI (optional)', '.proto (required)'], ['Encoding', 'Text JSON', 'Binary protobuf'], ['Transport', 'HTTP/1.1 or 2', 'HTTP/2'], ['Streaming', 'Limited (SSE/WebSocket)', 'Built in'], ['Browsers', 'Native', 'Via gRPC-Web/gateway'], ['Best for', 'Public, web clients', 'Internal service-to-service']],
      c: ['tip', 'Choose gRPC for high-volume internal calls between services you control.'] },
  ],
  code: { title: 'PROTOBUF', src: `syntax = "proto3";
package pricing.v1;

service Pricing {
  rpc Quote (QuoteRequest) returns (QuoteReply);                 // unary
  rpc WatchPrices (WatchRequest) returns (stream PriceUpdate);   // server streaming
}
message QuoteRequest {
  string restaurant_id = 1;
  repeated LineItem items = 2;
  string coupon_code = 3;          // added later with a new field number: backward compatible
}
message LineItem { string menu_item_id = 1; int32 quantity = 2; }
message QuoteReply { int64 subtotal_paise = 1; int64 discount_paise = 2; int64 total_paise = 3; }` },
  quiz: [
    ['What serialization does gRPC use by default?', ['XML', 'Protocol Buffers', 'CSV'], 1, 'Compact binary, typed.'],
    ['How do browsers usually reach gRPC services?', ['Directly', 'Via gRPC-Web or a REST transcoding gateway', 'They can’t at all'], 1, 'A proxy translates.'],
    ['Safe protobuf evolution?', ['Renumber fields', 'Add fields with new numbers', 'Change field types'], 1, 'Field numbers are the wire contract.'],
  ],
},

'websockets-sse': {
  min: 11,
  learn: ['Compare polling, long polling, SSE and WebSockets', 'Use SSE for server-to-client streams', 'Use WebSockets for two-way real-time', 'Authenticate and authorise real-time connections', 'Scale connections with pub/sub', 'Handle reconnects and missed messages'],
  met: ['Update delay', 'Requests / min per user', 'Open connections', 'Missed updates'],
  nodes: {
    app: { x: 130, y: 230, l: 'Tracking screen', i: 'chat', w: 180 },
    api: { x: 450, y: 230, l: 'Realtime gateway', i: 'server', sub: 'SSE / WebSocket', w: 210 },
    bus: { x: 780, y: 230, l: 'Pub/sub', i: 'route', sub: 'Redis / Kafka / NATS', w: 200 },
    rider: { x: 780, y: 420, l: 'Rider app', i: 'globe', sub: 'location every 5 s', w: 190 },
  },
  steps: [
    { tag: 'SETUP', n: 'Polling', h: '"Where’s my food?" every 3 seconds',
      p: ['The tracking screen polls `GET /orders/4411/tracking` every 3 seconds. 20 requests a minute per user, mostly unchanged, and still up to 3 s stale. Multiply by 200,000 active orders at dinner time.', ''],
      c: ['key', 'For live updates, let the server push data when it changes instead of clients asking repeatedly.'],
      show: ['app', 'api'], f: [['app', 'api', 'bad', 'poll every 3 s']], m: ['!≤ 3 s', '!20', '0', '0'] },
    { tag: 'CONCEPT', n: 'Long polling', h: 'Long polling: a stepping stone',
      p: ['The client asks; the server holds the request open until there’s news (or a timeout), responds, and the client immediately asks again. Fewer empty responses, works everywhere, but still a request per update and awkward at scale.', ''],
      c: ['tip', 'Long polling is a fallback when SSE/WebSockets are blocked.'] },
    { tag: 'SOLUTION', n: 'SSE', h: 'Server-Sent Events: one-way server push',
      p: ['The client opens `GET /orders/4411/events` with `Accept: text/event-stream`; the server keeps the response open and writes events (`event: location`, `data: {…}`) as they happen. Plain HTTP, works through most proxies, and the browser `EventSource` API reconnects automatically, sending `Last-Event-ID` so the server can resend missed events.', 'Perfect for tracking, notifications, progress and LLM token streams.'],
      c: ['key', 'If only the server needs to push, SSE is the simplest real-time option.'],
      add: ['bus', 'rider'], o: { api: { sub: 'SSE stream' } }, f: [['rider', 'bus', 'acc2', 'location'], ['bus', 'api', 'good'], ['api', 'app', 'good', 'event: location']], d: ['- Polling', '+ Server push via SSE'], m: ['+< 1 s', '+0', '200k', '0'] },
    { tag: 'SOLUTION', n: 'WebSockets', h: 'WebSockets: full two-way channel',
      p: ['A WebSocket starts as an HTTP request with `Upgrade: websocket`, then becomes a persistent, bidirectional message channel. Use it when clients also send frequent messages: chat, collaborative editing, multiplayer, live bidding.', 'You define your own message protocol on top (types, IDs, acknowledgements).'],
      c: ['tip', 'WebSockets give more power and more responsibility: framing, heartbeats, back-pressure and reconnection are yours to design.'],
      o: { api: { sub: 'WebSocket' } }, f: [['rider', 'bus', 'acc2'], ['bus', 'api', 'good'], ['api', 'app', 'good', 'push'], ['app', 'api', 'acc2', 'messages']] },
    { tag: 'SOLUTION', n: 'Auth', h: 'Authenticate and authorise connections',
      p: ['Authenticate when the connection opens (token in a header/cookie, or a short-lived ticket obtained via REST, since browsers can’t set custom headers on WebSocket). Authorise every subscription: user 7 may only subscribe to their own order’s channel. Re-check when tokens expire on long-lived connections.', ''],
      c: ['warn', 'Avoid long-lived tokens in WebSocket URLs (they get logged). Use short-lived connection tickets.'] },
    { tag: 'SOLUTION', n: 'Scale', h: 'Scaling with pub/sub',
      p: ['Each gateway instance holds tens of thousands of connections, but an event may originate anywhere. Services publish events to a pub/sub system; every gateway subscribes to the channels its clients care about and fans out to the right connections.', 'Load balancers must support long-lived connections; deploys must drain them gracefully.'],
      c: ['tip', 'Separate the stateful connection layer (gateways) from stateless business services.'],
      m: ['< 1 s', '0', '+200k across 8 gateways', '0'] },
    { tag: 'CASE', n: 'Reconnects', h: 'Case: the tunnel and the missed updates',
      p: ['A user’s phone loses signal for 40 seconds. On reconnect, they’ve missed several status changes. With SSE `Last-Event-ID` (or your own sequence numbers on WebSockets), the server resends events after the last one received, or the client fetches current state via REST and resumes the stream.', ''],
      c: ['key', 'Real-time streams need a recovery story: sequence numbers, replay, or "fetch snapshot then stream".'], m: ['< 1 s', '0', '200k', '+0'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: real-time options',
      table: [['Technique', 'Direction', 'Best for', 'Watch out'], ['Polling', 'Client pulls', 'Rare changes', 'Waste, staleness'], ['Long polling', 'Pull, held open', 'Fallback', 'Request per update'], ['SSE', 'Server → client', 'Feeds, tracking, progress, LLM streams', 'One-way, text'], ['WebSocket', 'Both ways', 'Chat, collaboration, games', 'Custom protocol, scaling'], ['Webhooks', 'Server → server', 'Integrations', 'Needs public endpoint']],
      c: ['tip', 'Default to SSE for push-only features; reach for WebSockets when clients talk back often.'] },
  ],
  code: { title: 'FASTAPI · SERVER-SENT EVENTS', src: `from fastapi.responses import StreamingResponse

@app.get("/v1/orders/{oid}/events")
async def order_events(oid: str, request: Request, user=Depends(current_user)):
    order = orders.get_for(user, oid)                         # authorise the subscription
    last_id = request.headers.get("Last-Event-ID")

    async def stream():
        for ev in events.since(oid, last_id):                 # replay missed events
            yield f"id: {ev.seq}\\nevent: {ev.type}\\ndata: {ev.json}\\n\\n"
        async for ev in pubsub.subscribe(f"order:{oid}"):
            if await request.is_disconnected(): break
            yield f"id: {ev.seq}\\nevent: {ev.type}\\ndata: {ev.json}\\n\\n"

    return StreamingResponse(stream(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-store"})` },
  quiz: [
    ['Push-only live tracking: simplest choice?', ['WebSocket', 'Server-Sent Events', 'Polling every second'], 1, 'One-way push over HTTP.'],
    ['How does SSE recover missed events?', ['It can’t', 'Client sends Last-Event-ID on reconnect', 'Cookies'], 1, 'Server replays from there.'],
    ['How do many gateway instances get events from any service?', ['Shared memory', 'A pub/sub system', 'Polling the DB'], 1, 'Fan-out via pub/sub.'],
  ],
},

'choosing-style': {
  min: 8,
  learn: ['Match API style to consumer and use case', 'Combine styles in one architecture', 'Weigh team skills and tooling', 'Use events for decoupled workflows', 'Avoid choosing by hype'],
  met: ['Fit', 'Tooling', 'Team familiarity', 'Complexity'],
  nodes: {
    pub: { x: 130, y: 120, l: 'Partners', i: 'globe', w: 150 },
    web: { x: 130, y: 340, l: 'Web & mobile', i: 'chat', w: 160 },
    edge: { x: 430, y: 120, l: 'REST public API', i: 'server', w: 190 },
    bff: { x: 430, y: 340, l: 'GraphQL BFF', i: 'graph', w: 180 },
    svc: { x: 760, y: 230, l: 'Internal services', i: 'layers', sub: 'gRPC', w: 190 },
    ev: { x: 760, y: 420, l: 'Event bus', i: 'route', sub: 'order.placed …', w: 180 },
  },
  steps: [
    { tag: 'SETUP', n: 'Hype', h: '"Should we switch everything to X?"',
      p: ['Every few years a style is declared the future: SOAP, REST, GraphQL, gRPC, event-driven everything. Rewriting working APIs to follow fashion costs months and solves nothing.', ''],
      c: ['key', 'Pick the API style per boundary, based on who consumes it and how.'] },
    { tag: 'SOLUTION', n: 'Public', h: 'Public and partner APIs: REST',
      p: ['Unknown consumers, many languages, curl-friendly debugging, HTTP caching, mature tooling (OpenAPI, gateways, SDK generators). REST/JSON remains the safest default for public APIs. Add webhooks for events.', ''],
      c: ['tip', 'Public APIs live for years. Choose the most widely understood style.'],
      show: ['pub', 'edge'], f: [['pub', 'edge', 'good', 'REST + webhooks']], m: ['high', 'mature', 'high', 'low'] },
    { tag: 'SOLUTION', n: 'Apps', h: 'Your own apps: REST or a GraphQL BFF',
      p: ['If many screens need varied, nested data and the frontend team iterates quickly, a GraphQL BFF can remove a lot of backend churn. For simpler apps, well-designed REST with expansion and field selection is enough.', ''],
      c: ['tip', 'GraphQL’s benefits grow with the number of clients and screens.'],
      add: ['web', 'bff'], f: [['pub', 'edge', 'good'], ['web', 'bff', 'good', 'GraphQL']] },
    { tag: 'SOLUTION', n: 'Internal', h: 'Service-to-service: gRPC or REST',
      p: ['High-volume internal calls between teams you control benefit from gRPC: typed contracts, speed, streaming, deadlines. Smaller organisations often stay with REST internally for simplicity.', ''],
      c: ['tip', 'Consistency inside a company matters more than the theoretically best protocol.'],
      add: ['svc'], f: [['pub', 'edge', 'good'], ['web', 'bff', 'good'], ['edge', 'svc', 'acc2', 'gRPC'], ['bff', 'svc', 'acc2', 'gRPC']] },
    { tag: 'SOLUTION', n: 'Events', h: 'Workflows: events, not calls',
      p: ['When "order placed" must trigger kitchen, notifications, analytics and loyalty points, publishing an event lets each consumer react independently, instead of the orders service calling five APIs synchronously.', 'Use request/response for queries and commands; events for facts others may care about.'],
      c: ['key', 'Synchronous APIs couple availability; events decouple it, at the cost of eventual consistency.'],
      add: ['ev'], f: [['edge', 'svc', 'acc2'], ['bff', 'svc', 'acc2'], ['svc', 'ev', 'good', 'publish events']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: choosing an API style',
      table: [['Boundary', 'Default choice', 'Why'], ['Public / partners', 'REST + webhooks', 'Universal, cacheable, tooling'], ['Own apps, many screens', 'GraphQL BFF (or REST)', 'Client-shaped data'], ['Internal high-volume', 'gRPC', 'Speed, types, streaming'], ['Live UI updates', 'SSE / WebSockets', 'Push'], ['Cross-service workflows', 'Events', 'Decoupling']],
      c: ['tip', 'Most mature systems use several styles, each at the boundary where it fits best.'] },
  ],
  quiz: [
    ['Default style for a new public partner API?', ['gRPC only', 'REST/JSON with webhooks', 'WebSockets'], 1, 'Widest compatibility.'],
    ['Order placed should trigger five independent reactions. Best fit?', ['Five synchronous calls', 'Publish an event', 'Polling'], 1, 'Events decouple consumers.'],
  ],
},
};
