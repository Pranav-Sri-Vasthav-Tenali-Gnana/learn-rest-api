// Module 01 · How the Web Talks (detailed)
export default {
'client-server': {
  min: 12,
  learn: ['Define client, server and API in plain terms', 'Explain why apps must never talk to the database directly', 'Trace one request/response cycle end to end', 'Describe what makes an API a contract', 'Know what "REST API" refers to and where it sits among other API styles', 'Recognise the many APIs behind one everyday app'],
  met: ['Clients', 'Requests / s', 'DB exposed', 'Rules enforced'],
  nodes: {
    app: { x: 130, y: 120, l: 'Mobile app', i: 'chat', w: 160, sub: 'Android · iOS' },
    web: { x: 130, y: 250, l: 'Web app', i: 'globe', w: 160, sub: 'browser' },
    partner: { x: 130, y: 380, l: 'Partner POS', i: 'code', w: 160, sub: 'restaurant tablet' },
    api: { x: 480, y: 250, l: 'Orders API', i: 'server', sub: 'auth · validation · rules', w: 220 },
    db: { k: 'db', x: 820, y: 250, l: 'Database', i: 'db', w: 170, h: 76, sub: 'private' },
    pay: { x: 820, y: 100, l: 'Payments API', i: 'dollar', w: 170, sub: 'third party' },
    maps: { x: 820, y: 400, l: 'Maps API', i: 'route', w: 170, sub: 'third party' },
    msg: { k: 'text', x: 480, y: 470, w: 520, l: 'ONE ROUND TRIP', t: 'GET /orders/4411  →  200 OK {"status":"out_for_delivery"}' },
  },
  steps: [
    { tag: 'SETUP', n: 'Apps need data', h: 'Your app needs data that lives somewhere else',
      p: ['Open a food-delivery app. It shows your past orders, nearby restaurants, menus, prices and a little scooter moving on a map. None of that data lives on your phone. It lives on the company’s computers, shared by millions of people, and it changes every second: restaurants close, prices change, riders move.', 'So the app has to **ask** for data, and it has to ask someone who has it. The program that asks is called a **client**. The program that owns the data and answers is called a **server**. A phone app, a web page in a browser and a script on a laptop are all clients; the same server can answer all of them.', 'The obvious first idea is to let the app talk straight to the database where the orders are stored. Let’s see why that idea fails.'],
      c: ['key', 'A **client** sends requests. A **server** receives them, does the work, and sends responses. The same program can be a server to one caller and a client of another service.'],
      show: ['app', 'web', 'db'], f: [['app', 'db', 'bad', 'read tables?'], ['web', 'db', 'bad', 'read tables?']], m: ['2', '—', '!yes', '!none'] },
    { tag: 'PROBLEM', n: 'Direct DB', h: 'Problem: direct database access is a disaster',
      p: ['To connect to a database, the app needs its address and a username and password. Those would have to be shipped inside every copy of the app. Anything inside an app can be extracted: people unpack Android packages and read strings out of JavaScript bundles for fun. Within days someone would have full read and write access to every customer’s orders, addresses and phone numbers.', 'Even with perfect secrecy, it would still be wrong. Rules such as "you can only cancel within five minutes" or "a coupon works once per user" would have to be re-implemented in the Android app, the iOS app and the website, and a modified client could simply skip them. And the moment the database team renames a column, every installed app breaks, including the millions nobody has updated.', 'So direct access fails on security, on correctness and on the ability to ever change anything.'],
      c: ['warn', 'Never ship database credentials, admin keys or any secret inside a client. Assume every byte of a client app is public.'],
      o: { db: { s: 'bad', badge: 'EXPOSED' } }, d: ['- Credentials inside every client', '- Business rules duplicated and bypassable', '- Schema changes break installed apps'], m: ['2', '—', '!yes', '!none'] },
    { tag: 'SOLUTION', n: 'An API server', h: 'Solution: put an API server in between',
      p: ['Instead, the company runs a program whose only job is to answer clients: the **API server**. Clients send it requests like "give me order 4411". The server checks who is asking, checks they’re allowed to see that order, reads the database itself, and sends back just the fields the client needs.', 'The database is now private, reachable only from inside the company’s network. The API is the single, guarded door. Business rules live in one place, on the server, where a modified client can’t skip them.', '**API** stands for Application Programming Interface: the set of requests a program accepts and the responses it promises to return. It is an interface for programs, the way a screen with buttons is an interface for people.'],
      c: ['key', 'The API is a door with a guard. Clients describe what they want; the server decides whether and how to do it.'],
      add: ['api', 'msg'], o: { db: { s: '', badge: null } }, f: [['app', 'api', 'acc2', 'request'], ['web', 'api', 'acc2', 'request'], ['api', 'db', 'good', 'query'], ['api', 'app', 'good', 'response']],
      d: ['+ API server between clients and data', '+ Auth and rules enforced in one place', '- Database no longer reachable from clients'], m: ['2', '120', '+no', '+yes'] },
    { tag: 'CONCEPT', n: 'Request/response', h: 'One round trip, step by step',
      p: ['Every interaction is a **request/response cycle**. The app builds a request (`GET /orders/4411` plus a token that says who you are), sends it over the network, and waits. The server parses it, authenticates you, loads the order, turns it into JSON, and sends back a response with a status (`200 OK`) and a body.', 'The client never sees how the server did the work: which database, which language, how many internal services were involved. It sees only the request it sent and the response it got. That is what makes it possible to rewrite a server completely without touching any client.', 'Round trips are not free. Each one crosses the network, which on a mobile connection can take 100 to 300 ms. Good API design is largely about getting what you need in a small number of round trips.'],
      c: ['tip', 'Client-server communication is usually **client-initiated**: the server answers, it doesn’t call the client out of the blue. Real-time push (WebSockets, SSE) is covered in module 15.'],
      o: { msg: { s: 'acc', t: 'app → GET /orders/4411  Authorization: Bearer …\napi ← 200 OK  {"id":4411,"status":"out_for_delivery"}' } }, f: [['app', 'api', 'acc2', '① request'], ['api', 'db', 'good', '② query'], ['api', 'app', 'good', '③ response']], m: ['2', '120', 'no', 'yes'] },
    { tag: 'CONCEPT', n: 'A contract', h: 'An API is a contract',
      p: ['The API promises: "send `GET /orders/{id}` with a valid token and you’ll get back JSON with `id`, `status`, `items` and `total`". Clients are written against that promise. As long as the server keeps it, the server team may change anything behind it: move from one database to another, split into ten services, rewrite in another language.', 'Breaking the contract, for example renaming `total` to `amount`, breaks every client that read `total`. Because mobile apps stay installed for years, a public contract is very hard to change. That’s why module 6 is devoted to versioning and evolution.', 'Contracts are usually written down in a machine-readable format such as **OpenAPI**, so documentation, client libraries and tests can be generated from them (module 12).'],
      c: ['key', 'Treat an API like a public promise. Adding is usually safe; removing or renaming breaks people.'],
      o: { api: { badge: 'CONTRACT' }, msg: { s: '', t: 'GET /orders/{id} → { id, status, items[], total }' } }, f: [['app', 'api', 'acc2'], ['web', 'api', 'acc2'], ['api', 'db', 'good']], m: ['2', '120', 'no', 'yes'] },
    { tag: 'CASE', n: 'Many clients', h: 'Case: one API, many very different clients',
      p: ['A year later the same Orders API serves the Android app, the iOS app, the website, and a partner integration: restaurants’ point-of-sale tablets that pull new orders every few seconds. Each client was written by a different team, in a different language, and ships on a different schedule.', 'None of them knows or cares that the backend moved from one database to two last month. They only know the contract. This decoupling is the main reason APIs exist: one stable interface lets many clients and one server evolve at their own pace.', 'It also changes what "the product" is. For the partner, the API *is* the product: its documentation, error messages and reliability matter as much as any screen.'],
      c: ['tip', 'When many teams depend on an interface, consistency becomes a feature. Predictable naming and errors save every client team time.'],
      add: ['partner'], o: { api: { badge: null } }, f: [['app', 'api', 'acc2'], ['web', 'api', 'acc2'], ['partner', 'api', 'acc2', 'polls new orders'], ['api', 'db', 'good']],
      d: ['+ Partner POS integration on the same contract', '~ Backend storage changed; no client noticed'], m: ['3', '900', 'no', 'yes'] },
    { tag: 'CONCEPT', n: 'Servers are clients too', h: 'Servers call other APIs too',
      p: ['To place an order, the Orders API itself becomes a client: it calls a **payments API** to charge the card and a **maps API** to estimate the delivery time. Those are run by other companies, and our server talks to them over the same kind of HTTP requests our app uses to talk to us.', 'A modern product is a web of APIs: internal ones between your own services, and external ones for payments, maps, SMS, email, identity and more. The words "client" and "server" describe a role in one conversation, not a kind of machine.', 'This is also why API quality compounds. Your API’s latency includes every API it calls; your reliability depends on theirs. Later modules cover timeouts, retries and circuit breakers for exactly this reason.'],
      c: ['key', '"Client" and "server" are roles. The Orders API is a server to the app and a client to the payments provider.'],
      add: ['pay', 'maps'], f: [['app', 'api', 'acc2'], ['partner', 'api', 'acc2'], ['api', 'db', 'good'], ['api', 'pay', 'acc2', 'charge card'], ['api', 'maps', 'acc2', 'ETA']], m: ['3', '900', 'no', 'yes'] },
    { tag: 'CONCEPT', n: 'Web APIs & REST', h: 'Web APIs speak HTTP; REST is a style for designing them',
      p: ['Almost all of these conversations use **HTTP**, the same protocol your browser uses to fetch web pages. Instead of HTML for humans, the server returns data for programs, usually **JSON**. Because HTTP is everywhere, every language, firewall, proxy and CDN already understands it.', 'A **REST API** is an HTTP API designed around **resources** (orders, restaurants, users) identified by URLs, manipulated with standard methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`), and answered with standard status codes. Other styles exist: **GraphQL** (one endpoint, client-shaped queries), **gRPC** (binary, contract-first, popular between services) and event or WebSocket APIs. Module 15 compares them.', 'REST is the most common style for public and mobile APIs because it leans on HTTP features that already work: caching, status codes, authentication headers and tooling.'],
      c: ['tip', 'When someone says "the REST API", they usually mean "the HTTP+JSON API". This course teaches you to design one that actually follows REST’s ideas.'],
      o: { msg: { t: 'HTTP + JSON · resources · methods · status codes' } }, m: ['3', '900', 'no', 'yes'] },
    { tag: 'TRADE-OFF', n: 'Costs', h: 'Trade-off: what the API layer costs you',
      p: ['An API is not free. Each request adds a network hop and some processing, so a direct database query would be faster in raw terms. You also now run and monitor another service, and every new feature needs both an API change and a client change.', 'For anything used by more than one client, or by anyone you don’t fully trust (which includes your own mobile app), the API is worth it. The costs are paid back in security, a single place for rules, and the freedom to change the backend.', 'Where the cost really matters, for example two services in the same data centre exchanging millions of messages, teams pick leaner styles such as gRPC. The idea of a contract between client and server stays the same.'],
      c: ['warn', 'An API that leaks internal structure (table names, database IDs, internal error traces) loses most of the decoupling benefit. Design the contract around what clients need.'],
      table: [['', 'Direct DB access', 'Through an API'], ['Secrets in client', 'Yes', 'No'], ['Rules enforced', 'In every client (bypassable)', 'Once, on the server'], ['Backend changes', 'Break clients', 'Invisible behind contract'], ['Latency', 'Lowest', '+1 hop'], ['Ops cost', 'Low', 'One more service']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: clients, servers & APIs',
      table: [['Term', 'Meaning'], ['Client', 'Sends requests (app, browser, script, another server)'], ['Server', 'Handles requests, owns data and rules'], ['API', 'The contract of requests and responses between them'], ['Round trip', 'One request and its response; costs network time'], ['HTTP', 'The protocol most web APIs use'], ['REST API', 'Resource-oriented HTTP API using standard methods and status codes']],
      notes: ['Next lesson: what exactly is inside an HTTP request and response.'],
      c: ['tip', 'Think of an API as a restaurant’s waiter: customers order from a menu; they never walk into the kitchen.'],
      f: [['app', 'api', 'acc2'], ['web', 'api', 'acc2'], ['partner', 'api', 'acc2'], ['api', 'db', 'good'], ['api', 'pay', 'acc2'], ['api', 'maps', 'acc2']], m: ['+3', '900', '+no', '+yes'] },
  ],
  code: { title: 'CURL', src: `# Be the client yourself: ask a public API for data
curl https://api.github.com/repos/python/cpython

# The same request with the response headers shown
curl -i https://api.github.com/repos/python/cpython

# Typical shape of our food-app API call
curl https://api.foodapp.example/v1/orders/4411 \\
  -H "Authorization: Bearer $TOKEN" \\
  -H "Accept: application/json"` },
  quiz: [
    ['Why shouldn’t a mobile app connect straight to the database?', ['It’s slower', 'Credentials would be exposed and business rules could be bypassed', 'Databases can’t accept network connections'], 1, 'Anything in the client can be extracted, and rules in clients can be skipped.'],
    ['The Orders API calls a payments provider. In that conversation the Orders API is…', ['The server', 'The client', 'Neither'], 1, 'Client and server are roles in a conversation, not machine types.'],
    ['What is the main benefit of a stable API contract?', ['Smaller JSON', 'Clients and servers can change independently', 'No need for authentication'], 1, 'Decoupling: the backend can change behind the contract.'],
  ],
},

'http-anatomy': {
  min: 13,
  learn: ['Read a raw HTTP request line by line', 'Name the parts: method, target, version, headers, body', 'Read a raw response: status line, headers, body', 'Explain Content-Type, Content-Length and Host', 'Use curl -v to see real messages', 'Spot common message mistakes (wrong Content-Type, missing body)'],
  met: ['Bytes on wire', 'Parts understood', 'Server parsed it', 'Status'],
  nodes: {
    cli: { x: 120, y: 230, l: 'Client', i: 'code', w: 150, sub: 'curl / app' },
    req: { k: 'text', x: 470, y: 130, w: 470, l: 'REQUEST', t: '(nothing sent yet)' },
    srv: { x: 860, y: 230, l: 'Orders API', i: 'server', w: 170 },
    res: { k: 'text', x: 470, y: 360, w: 470, l: 'RESPONSE', t: '(waiting)' },
  },
  steps: [
    { tag: 'SETUP', n: 'Just text', h: 'An HTTP message is just structured text',
      p: ['When the app asks for an order, what actually travels over the network? In HTTP/1.1 it is plain text you could type by hand: a first line, some header lines, a blank line, and optionally a body. HTTP/2 and HTTP/3 encode the same pieces in binary frames, but the parts and their meaning are identical, so learning the text form teaches you all of them.', 'Being able to read raw messages is the single most useful API debugging skill. When an integration fails, the answer is almost always visible in the request or response: a wrong header, a missing body, an unexpected status.', 'In this lesson we build one request piece by piece, send it, and read the response.'],
      c: ['key', 'Every HTTP message = **start line** + **headers** + **blank line** + optional **body**.'],
      show: ['cli', 'req', 'srv', 'res'], m: ['0', '0 / 5', '—', '—'] },
    { tag: 'CONCEPT', n: 'Request line', h: 'The request line: method, target, version',
      p: ['The first line says what you want: `GET /v1/orders/4411 HTTP/1.1`. **GET** is the **method**, the verb: read, create, replace, delete. `/v1/orders/4411` is the **request target**, the path of the resource on that server (plus any query string). `HTTP/1.1` is the protocol version.', 'Notice what is *not* here: the host name. The request line only has the path, because the TCP connection is already open to a specific machine. The host travels in a header, which is what lets one server host many sites.', 'Methods are case-sensitive and conventionally uppercase. Module 2 covers what each one promises.'],
      c: ['tip', 'Method + path together identify an operation: `GET /orders/4411` and `DELETE /orders/4411` hit the same resource but do very different things.'],
      o: { req: { s: 'acc', t: 'GET /v1/orders/4411 HTTP/1.1' } }, f: [['cli', 'req', 'acc2']], d: ['+ Method GET', '+ Target /v1/orders/4411', '+ Version HTTP/1.1'], m: ['30', '1 / 5', '—', '—'] },
    { tag: 'CONCEPT', n: 'Headers', h: 'Headers: metadata about the request',
      p: ['Each header is `Name: value` on its own line. `Host: api.foodapp.example` says which site you mean, and is required in HTTP/1.1. `Accept: application/json` says which format you’d like back. `Authorization: Bearer eyJ…` proves who you are. `User-Agent` names the client software.', 'Header names are case-insensitive (`content-type` equals `Content-Type`); in HTTP/2 they are always sent lowercase. Values are case-sensitive unless a specification says otherwise.', 'Headers are where most of HTTP’s power lives: authentication, caching, content negotiation, compression, tracing and rate limits are all headers. Module 2’s last lesson tours the important ones.'],
      c: ['key', 'Headers describe the message; the body is the message’s content. If something is about *how* to handle the data, it’s probably a header.'],
      o: { req: { t: 'GET /v1/orders/4411 HTTP/1.1\nHost: api.foodapp.example\nAccept: application/json\nAuthorization: Bearer eyJhbGciOi…\nUser-Agent: FoodApp/5.2 Android' } }, d: ['+ Host (required)', '+ Accept', '+ Authorization', '+ User-Agent'], m: ['190', '2 / 5', '—', '—'] },
    { tag: 'CONCEPT', n: 'Blank line + body', h: 'The blank line, and an optional body',
      p: ['After the last header comes an empty line (a bare CRLF). That is how the receiver knows the headers are over. A `GET` usually has no body. But to create an order we send `POST /v1/orders` with a JSON body describing it.', 'When there is a body, two headers become essential. `Content-Type: application/json` says how to interpret the bytes; `Content-Length: 58` says how many bytes to read (or the body is streamed in chunks with `Transfer-Encoding: chunked`). Without a length, the server can’t tell where this message ends and the next begins.', 'The body can be anything: JSON, form data, an image, a PDF. The Content-Type header is what makes the bytes meaningful.'],
      c: ['warn', 'Sending JSON with `Content-Type: text/plain` (or no Content-Type) is a classic bug: many frameworks then refuse to parse it and you get a confusing 415 or 422.'],
      o: { req: { t: 'POST /v1/orders HTTP/1.1\nHost: api.foodapp.example\nContent-Type: application/json\nContent-Length: 58\nAuthorization: Bearer eyJhbGciOi…\n\n{"restaurant_id":42,"items":[{"sku":"PNR-TIKKA","qty":2}]}' } }, d: ['~ Method GET → POST', '+ Content-Type + Content-Length', '+ JSON body after blank line'], m: ['290', '3 / 5', '—', '—'] },
    { tag: 'SOLUTION', n: 'Send it', h: 'The server parses it and does the work',
      p: ['The server reads the start line, then headers until the blank line, then exactly Content-Length bytes of body. Its framework routes `POST /v1/orders` to a handler, checks the Authorization header, parses the JSON because Content-Type says it is JSON, validates it, and creates the order.', 'None of this requires the server to know what language the client is written in. The message format is the whole interface. That is why a shell script with curl can talk to the same API as a polished iOS app.', 'Now the server builds a response in the same shape: start line, headers, blank line, body.'],
      c: ['tip', 'Frameworks (FastAPI, Express, Spring) hide the parsing, but they’re reading exactly these lines. When the framework seems "wrong", look at the raw message.'],
      o: { req: { s: '' }, srv: { s: 'acc', badge: 'PARSED' } }, f: [['cli', 'srv', 'acc2', 'POST /v1/orders']], m: ['290', '3 / 5', '+yes', '—'] },
    { tag: 'CONCEPT', n: 'Status line', h: 'The response status line',
      p: ['The response begins `HTTP/1.1 201 Created`. **201** is the **status code**, a three-digit number programs act on; **Created** is the **reason phrase**, a human hint that clients should ignore (HTTP/2 dropped it entirely).', 'The first digit gives the family: 2xx success, 3xx redirection, 4xx the client made a mistake, 5xx the server failed. `201 Created` is more specific than `200 OK`: it says a new resource now exists.', 'Clients must branch on the status code, not on text in the body. A body saying "success" with status 500 is a bug in the server, and a client that trusts the body will mis-handle it.'],
      c: ['key', 'Status code first, body second. The code tells the client *what happened*; the body gives the details.'],
      o: { srv: { s: '', badge: null }, res: { s: 'good', t: 'HTTP/1.1 201 Created' } }, f: [['srv', 'cli', 'good', '201']], d: ['+ Status 201 Created'], m: ['310', '4 / 5', 'yes', '+201'] },
    { tag: 'CONCEPT', n: 'Response headers + body', h: 'Response headers and body',
      p: ['`Content-Type: application/json` tells the client how to parse the body. `Location: /v1/orders/4412` tells it the URL of the thing it just created, so it doesn’t have to guess. `Date`, `Cache-Control` and `ETag` describe freshness; `X-Request-Id` gives an ID to quote to support.', 'Then the blank line and the body: the new order as JSON, including server-assigned fields like `id`, `status` and `created_at`.', 'You have now seen every part of HTTP. Everything else in this course, from caching to auth to pagination, is about choosing *which* method, path, status, headers and body to use.'],
      c: ['tip', 'Return the created resource and a `Location` header after a POST. It saves the client a second round trip and removes guesswork.'],
      o: { res: { t: 'HTTP/1.1 201 Created\nContent-Type: application/json\nLocation: /v1/orders/4412\nX-Request-Id: 7f3a9c\n\n{"id":4412,"status":"placed","total":{"amount":"498.00","currency":"INR"}}' } }, d: ['+ Content-Type, Location, X-Request-Id', '+ JSON body with server-assigned id'], m: ['+520', '+5 / 5', 'yes', '201'] },
    { tag: 'CASE', n: 'The 415 mystery', h: 'Case: "the API ignores my JSON"',
      p: ['A partner developer reports: "I send a valid JSON order and always get `415 Unsupported Media Type`." Their code builds the JSON string by hand and sends it with an HTTP library’s default settings.', 'Reading the raw request with `curl -v` (or the library’s debug log) shows `Content-Type: application/x-www-form-urlencoded`, the default for many form-oriented libraries. The server, correctly, refuses to parse a body it was told is a form as JSON.', 'One header line fixed it. This pattern repeats endlessly: missing `Bearer ` prefix in Authorization, wrong `Accept`, a body sent on a GET, a trailing space in a header value. Always look at the actual bytes before debugging logic.'],
      c: ['warn', 'Libraries add or change headers for you (defaults, redirects, compression). Inspect what was really sent, not what you think your code sent.'],
      o: { req: { s: 'bad', t: 'POST /v1/orders HTTP/1.1\nContent-Type: application/x-www-form-urlencoded   ✗\n\n{"restaurant_id":42,…}' }, res: { s: 'bad', t: 'HTTP/1.1 415 Unsupported Media Type' } }, f: [['cli', 'srv', 'bad', 'wrong Content-Type'], ['srv', 'cli', 'bad', '415']], m: ['290', '5 / 5', '!no', '!415'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: anatomy of HTTP messages',
      table: [['Part', 'Request example', 'Response example'], ['Start line', 'POST /v1/orders HTTP/1.1', 'HTTP/1.1 201 Created'], ['Headers', 'Host, Content-Type, Authorization, Accept', 'Content-Type, Location, Cache-Control'], ['Blank line', 'Ends headers', 'Ends headers'], ['Body', 'JSON order to create', 'The created order'], ['Framing', 'Content-Length or chunked', 'Content-Length or chunked']],
      notes: ['HTTP/2 and HTTP/3 carry the same parts in binary frames: the meaning does not change.'],
      c: ['tip', '`curl -v` shows request lines prefixed with `>` and response lines with `<`. Make it a reflex.'],
      o: { req: { s: 'good', t: 'POST /v1/orders HTTP/1.1\nHost: api.foodapp.example\nContent-Type: application/json\n\n{…}' }, res: { s: 'good', t: 'HTTP/1.1 201 Created\nLocation: /v1/orders/4412\n\n{…}' } }, f: [['cli', 'srv', 'acc2'], ['srv', 'cli', 'good']], m: ['520', '+5 / 5', '+yes', '+201'] },
  ],
  code: { title: 'CURL', src: `curl -v -X POST https://api.foodapp.example/v1/orders \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer $TOKEN" \\
  -d '{"restaurant_id":42,"items":[{"sku":"PNR-TIKKA","qty":2}]}'

# > POST /v1/orders HTTP/1.1          <- request line
# > Host: api.foodapp.example         <- headers
# > Content-Type: application/json
# > Content-Length: 58
# >
# < HTTP/1.1 201 Created              <- status line
# < Location: /v1/orders/4412
# < Content-Type: application/json
# <
# {"id":4412,"status":"placed",...}   <- body` },
  quiz: [
    ['What separates the headers from the body?', ['A semicolon', 'An empty line', 'The Content-Length header'], 1, 'A blank line (CRLF CRLF) ends the header section.'],
    ['Which header tells the server how to interpret the request body?', ['Accept', 'Content-Type', 'Host'], 1, 'Accept is what you want back; Content-Type describes what you sent.'],
    ['Why is the Host header required in HTTP/1.1?', ['For security', 'One IP address can serve many sites, so the server needs to know which one', 'It holds the port number only'], 1, 'Virtual hosting: the request line only carries the path.'],
  ],
},

'urls': {
  min: 12,
  learn: ['Break a URL into scheme, host, port, path, query and fragment', 'Know which parts the server sees and which it doesn’t', 'Use path segments for identity and query parameters for options', 'Percent-encode special characters correctly', 'Keep secrets and personal data out of URLs', 'Design readable, stable URLs'],
  met: ['URL length', 'Parts parsed', 'Encoding OK', 'Secrets in URL'],
  nodes: {
    url: { k: 'text', x: 500, y: 90, w: 860, l: 'URL', t: 'https://api.foodapp.example:443/v1/restaurants/42/menu?veg=true&sort=price#starters' },
    sch: { x: 110, y: 240, l: 'Scheme', i: 'lock', w: 140, sub: 'https' },
    host: { x: 280, y: 240, l: 'Host', i: 'globe', w: 170, sub: 'api.foodapp.example' },
    port: { x: 440, y: 240, l: 'Port', i: 'chip', w: 120, sub: '443' },
    path: { x: 610, y: 240, l: 'Path', i: 'folder', w: 190, sub: '/v1/restaurants/42/menu' },
    qs: { x: 800, y: 240, l: 'Query', i: 'filter', w: 160, sub: 'veg=true&sort=price' },
    frag: { x: 900, y: 390, l: 'Fragment', i: 'flag', w: 130, sub: '#starters' },
    srv: { x: 520, y: 410, l: 'Server sees', i: 'server', w: 220, sub: 'path + query only' },
  },
  steps: [
    { tag: 'SETUP', n: 'An address', h: 'A URL is the address of a resource',
      p: ['Everything in a REST API has an address: an order, a restaurant, a menu, a list of reviews. That address is a **URL** (Uniform Resource Locator). It answers two questions at once: *where* to send the request (which machine, which protocol) and *what* you’re asking about on that machine.', 'Here is the URL the app uses to show the vegetarian starters of restaurant 42, cheapest first. It looks like one string, but it is six distinct parts with different jobs and different rules.', 'Getting these parts right is the foundation of good API design: identity goes in one place, options in another, and some parts never reach the server at all.'],
      c: ['key', 'URL = `scheme://host:port/path?query#fragment`. Each part has its own rules for characters and meaning.'],
      show: ['url'], m: ['84 chars', '0 / 6', '—', 'no'] },
    { tag: 'CONCEPT', n: 'Scheme, host, port', h: 'Where to go: scheme, host and port',
      p: ['The **scheme** `https` says which protocol to use: HTTP over TLS (encrypted). Plain `http` is unencrypted and should never be used for APIs on the public internet. The **host** `api.foodapp.example` is a name that DNS turns into an IP address (next lesson). The **port** picks which program on that machine to talk to; it defaults to 443 for https and 80 for http, so it’s usually omitted.', 'Together these three are the **origin**. Browsers use the origin as a security boundary: a page from `https://foodapp.example` can’t freely read responses from `https://api.foodapp.example` because the hosts differ (module 8 covers CORS).', 'Many companies put their API on a separate host (`api.` subdomain) so it can be scaled, cached and secured independently of the website.'],
      c: ['tip', 'Scheme and host are case-insensitive (`HTTPS://API.FOODAPP.EXAMPLE` works). The path generally is case-sensitive, so keep paths lowercase.'],
      add: ['sch', 'host', 'port'], o: { url: { t: '[https]://[api.foodapp.example]:[443]/v1/restaurants/42/menu?veg=true&sort=price#starters' } }, d: ['+ Scheme: protocol', '+ Host: machine name (DNS)', '+ Port: defaults to 443'], m: ['84 chars', '3 / 6', '—', 'no'] },
    { tag: 'CONCEPT', n: 'Path', h: 'What: the path identifies the resource',
      p: ['The **path** `/v1/restaurants/42/menu` is a hierarchy of segments separated by `/`. Read it right to left: the *menu* of restaurant *42*, in API *version 1*. In REST, the path names a **resource**: a thing, not an action. `/restaurants/42` is the restaurant; `/restaurants/42/menu` is something that belongs to it.', 'Path segments are for **identity**: the parts without which you’d be talking about a different thing. Change `42` to `43` and it is a different restaurant’s menu, so the ID belongs in the path.', 'Module 3 goes deep on resource naming; for now remember: nouns in the path, plural collections (`/restaurants`), IDs as segments.'],
      c: ['key', 'Path = *which* resource. If changing the value means "a different thing", it belongs in the path.'],
      add: ['path'], o: { path: { s: 'acc' } }, d: ['+ Path names the resource hierarchy'], m: ['84 chars', '4 / 6', '—', 'no'] },
    { tag: 'CONCEPT', n: 'Query string', h: 'Options: the query string',
      p: ['After `?` comes the **query string**: `name=value` pairs joined by `&`. `veg=true&sort=price` doesn’t name a different resource; it asks for a *view* of the same menu, filtered and sorted. Query parameters are for **options**: filtering, sorting, pagination, search terms, field selection.', 'Order normally doesn’t matter to the server (`sort=price&veg=true` means the same thing), but caches treat different strings as different URLs, so a client that shuffles parameter order lowers your cache hit rate.', 'Repeated keys (`tag=spicy&tag=vegan`) and empty values (`q=`) are legal; how they’re interpreted is up to the API, so document it.'],
      c: ['tip', 'Rule of thumb: required identity → path. Optional modifiers → query. `/restaurants/42/menu?veg=true`, not `/restaurants/42/menu/veg/true`.'],
      add: ['qs'], o: { path: { s: '' }, qs: { s: 'acc' } }, d: ['+ Query: filters and options'], m: ['84 chars', '5 / 6', '—', 'no'] },
    { tag: 'CONCEPT', n: 'Fragment', h: 'The fragment never reaches the server',
      p: ['The **fragment** `#starters` is handled entirely by the client: a browser uses it to scroll to a section, and single-page apps use it for in-app routes (this course does: `#/urls/4`). It is **not sent** in the HTTP request at all.', 'So the server receives only the request target: `GET /v1/restaurants/42/menu?veg=true&sort=price`, plus the host in the `Host` header. Scheme and port were used to open the connection; the fragment stayed home.', 'Practical consequence: never rely on a fragment to carry anything the API needs, and don’t be surprised that server logs never show it.'],
      c: ['key', 'Server sees: path + query (+ Host header). Client only: fragment.'],
      add: ['frag', 'srv'], o: { qs: { s: '' }, frag: { s: 'dim' }, srv: { s: 'good' } }, f: [['path', 'srv', 'good'], ['qs', 'srv', 'good'], ['host', 'srv', 'acc2', 'Host header'], ['frag', 'srv', 'bad', 'not sent']], d: ['+ Fragment: client-side only'], m: ['84 chars', '+6 / 6', '—', 'no'] },
    { tag: 'PROBLEM', n: 'Special chars', h: 'Problem: a search for "dal & rice"',
      p: ['A user searches the menu for `dal & rice`. The app naively builds `?q=dal & rice&veg=true`. The server sees a space (illegal in URLs), then `&` which it reads as the *start of a new parameter* named ` rice`. The search runs for `dal ` and the user gets nonsense.', 'URLs only allow a limited set of characters. Reserved characters like `&`, `=`, `?`, `/`, `#` and `+` have structural meaning, and anything outside ASCII (like `₹` or `पनीर`) can’t appear raw.', 'Similar bugs appear with `#` (everything after it silently disappears into the fragment) and `+` (often decoded as a space in query strings).'],
      c: ['warn', 'Never build URLs by string concatenation with user input. It breaks on special characters and can inject extra parameters.'],
      o: { url: { s: 'bad', t: '/v1/restaurants/42/menu?q=dal & rice&veg=true   → q="dal "  " rice"=""  ✗' }, qs: { s: 'bad', badge: 'BROKEN' }, srv: { s: 'bad' } }, f: [['qs', 'srv', 'bad', 'wrong params']], m: ['52 chars', '6 / 6', '!no', 'no'] },
    { tag: 'SOLUTION', n: 'Percent-encoding', h: 'Solution: percent-encode values',
      p: ['**Percent-encoding** replaces each unsafe byte with `%` and two hex digits. A space becomes `%20`, `&` becomes `%26`, and UTF-8 text is encoded byte by byte: `₹` is `%E2%82%B9`. The query becomes `?q=dal%20%26%20rice&veg=true`, and the server decodes it back to exactly `dal & rice`.', 'Encode each **value** (and key) separately, not the whole URL, or you’ll encode the structural `?` and `&` too. Every language has a helper: `encodeURIComponent` in JavaScript, `urllib.parse.urlencode` in Python, `URLSearchParams` in browsers. HTTP libraries do it for you if you pass parameters as a dictionary.', 'Path segments need encoding too: an ID containing `/` must become `%2F` or it creates an extra segment.'],
      c: ['tip', 'Pass query parameters as a map to your HTTP client (`params={"q": "dal & rice"}`) and let it encode. Hand-built strings are where bugs live.'],
      o: { url: { s: 'good', t: '/v1/restaurants/42/menu?q=dal%20%26%20rice&veg=true' }, qs: { s: 'good', badge: null }, srv: { s: 'good' } }, f: [['qs', 'srv', 'good', 'q="dal & rice"']], d: ['+ Values percent-encoded', '~ Server decodes to original text'], m: ['56 chars', '6 / 6', '+yes', 'no'] },
    { tag: 'CASE', n: 'Key in URL', h: 'Case: the API key in the access logs',
      p: ['An early version of the API accepted `GET /v1/me?api_key=sk_live_8f2…`. It worked, so it spread. Months later the security team finds API keys in web server access logs, the CDN’s logs, an analytics tool, browser history and the `Referer` header sent to a third-party image host.', 'URLs are logged, cached, bookmarked and shared everywhere by design. Anything secret or personal in a URL (tokens, passwords, email addresses, phone numbers) leaks into systems you don’t control.', 'The fix: credentials go in the `Authorization` header, personal data goes in the body of a POST. Keys that were exposed have to be rotated.'],
      c: ['warn', 'Never put secrets or personal data in URLs, including query strings. They end up in logs, caches, history and Referer headers.'],
      o: { url: { s: 'bad', t: 'GET /v1/me?api_key=sk_live_8f2…   → access logs, CDN, history, Referer ✗' }, qs: { s: 'bad', badge: 'LEAK' } }, f: [['qs', 'srv', 'bad', 'logged everywhere']], d: ['- API key visible in query string'], m: ['40 chars', '6 / 6', 'yes', '!yes'] },
    { tag: 'TRADE-OFF', n: 'Good URLs', h: 'Designing URLs people and caches like',
      p: ['Good API URLs are **predictable** (`/restaurants/42`, `/restaurants/42/reviews`), **lowercase** with hyphens for multi-word segments (`/delivery-zones`), **stable** (an order’s URL never changes), and free of implementation details such as `.php`, table names or internal hostnames.', 'Length is a practical limit, not a spec one: servers, proxies and CDNs commonly reject URLs over about 8 KB, so huge filter sets belong in a POST search request body instead. Trailing slashes should be handled consistently (pick one and redirect the other).', 'Versioning in the path (`/v1`) is a common, visible choice; module 6 compares it with header-based versioning.'],
      c: ['tip', 'A good URL survives a rewrite of the backend. If renaming a database table would change your URLs, they’re leaking internals.'],
      table: [['Put in…', 'Examples'], ['Path', 'Resource type and IDs: /restaurants/42/menu'], ['Query', 'filter, sort, page, fields, search'], ['Header', 'Auth, format (Accept), language, version (optional)'], ['Body', 'Data to create or update; large search criteria'], ['Never in URL', 'Passwords, tokens, personal data']],
      o: { url: { s: 'good', t: 'https://api.foodapp.example/v1/restaurants/42/menu?veg=true&sort=price' }, qs: { s: '', badge: null } }, m: ['70 chars', '6 / 6', 'yes', '+no'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: URLs, paths & query strings',
      table: [['Part', 'Example', 'Sent to server?', 'Job'], ['Scheme', 'https', 'used for connection', 'Protocol (always https)'], ['Host', 'api.foodapp.example', 'Host header', 'Which machine/site'], ['Port', '443', 'used for connection', 'Which program (default)'], ['Path', '/v1/restaurants/42/menu', 'yes', 'Which resource'], ['Query', 'veg=true&sort=price', 'yes', 'Options and filters'], ['Fragment', '#starters', 'no', 'Client-side position']],
      c: ['tip', 'Encode every value, keep secrets out, put identity in the path and options in the query.'],
      o: { srv: { s: 'good' } }, f: [['path', 'srv', 'good'], ['qs', 'srv', 'good'], ['host', 'srv', 'acc2']], m: ['70 chars', '+6 / 6', '+yes', '+no'] },
  ],
  code: { title: 'PYTHON', src: `from urllib.parse import urlsplit, urlencode, quote
import httpx

u = urlsplit("https://api.foodapp.example/v1/restaurants/42/menu?veg=true#starters")
print(u.scheme, u.hostname, u.port, u.path, u.query, u.fragment)
# https api.foodapp.example None /v1/restaurants/42/menu veg=true starters

print(urlencode({"q": "dal & rice", "veg": "true"}))   # q=dal+%26+rice&veg=true
print(quote("paneer/tikka", safe=""))                 # paneer%2Ftikka

# Best: let the client encode for you
r = httpx.get("https://api.foodapp.example/v1/restaurants/42/menu",
              params={"q": "dal & rice", "veg": "true"},
              headers={"Authorization": f"Bearer {token}"})   # secret in header, not URL` },
  quiz: [
    ['Which part of a URL is never sent to the server?', ['The query string', 'The fragment (#…)', 'The path'], 1, 'Fragments are handled by the client only.'],
    ['A restaurant ID that identifies which restaurant you mean belongs in…', ['The path', 'The fragment', 'A cookie'], 0, 'Identity goes in the path; options in the query.'],
    ['Why shouldn’t an API key go in the query string?', ['Query strings are limited to 100 characters', 'URLs are logged, cached and shared, so the key leaks', 'Servers can’t read query strings'], 1, 'Put credentials in the Authorization header.'],
  ],
},

'dns-tcp-tls': {
  min: 13,
  learn: ['Explain what DNS does and why it’s cached', 'Describe the TCP handshake and why it costs a round trip', 'Explain what TLS protects and what certificates prove', 'Count the round trips before the first request byte', 'Use connection reuse (keep-alive, pooling) to avoid paying setup repeatedly', 'Diagnose slow first requests with curl timing'],
  met: ['Round trips', 'Time to response', 'Encrypted', 'Identity verified'],
  nodes: {
    app: { x: 110, y: 240, l: 'App', i: 'chat', w: 140, sub: 'Mumbai, 4G' },
    dns: { x: 400, y: 90, l: 'DNS resolver', i: 'search', w: 190, sub: 'name → IP' },
    tcp: { x: 400, y: 240, l: 'TCP connection', i: 'route', w: 190, sub: 'reliable stream' },
    tls: { x: 400, y: 390, l: 'TLS session', i: 'lock', w: 190, sub: 'encryption + identity' },
    srv: { x: 820, y: 240, l: 'api.foodapp.example', i: 'server', w: 220, sub: '203.0.113.10' },
    t: { k: 'text', x: 640, y: 470, w: 560, l: 'TIMELINE (RTT ≈ 80 ms)', t: 'nothing yet' },
  },
  steps: [
    { tag: 'SETUP', n: 'Before byte one', h: 'A lot happens before your request is sent',
      p: ['When the app calls `https://api.foodapp.example/v1/orders/4411`, the HTTP message from the last lessons can’t simply fly off. The phone first has to find out *where* `api.foodapp.example` is, open a reliable connection to it, and set up encryption so nobody on the café Wi-Fi can read or change the order.', 'Each of those steps involves messages going back and forth across the network. One trip there and back is a **round trip time (RTT)**. On a 4G connection from Mumbai to a data centre in Singapore it might be 80 ms; on a poor connection, 300 ms or more.', 'API developers rarely write this code, but they feel its cost in every "why is the first request so slow?" bug report.'],
      c: ['key', 'Latency is mostly round trips. Count them, and you can predict and reduce response times.'],
      show: ['app', 'srv', 't'], f: [['app', 'srv', 'dim', '?']], m: ['0', '—', '—', '—'] },
    { tag: 'CONCEPT', n: 'DNS', h: 'Step 1 · DNS: from name to IP address',
      p: ['Networks route packets to **IP addresses** (`203.0.113.10`), not names. The **Domain Name System** translates names into addresses. The phone asks a **resolver** (usually run by the mobile carrier or a public service), which, if it doesn’t know the answer, asks the root servers, then the `.example` servers, then foodapp’s own name servers.', 'Answers come with a **TTL** (time to live) saying how long they may be cached. Popular names are almost always already cached at the resolver, so a lookup typically costs one short round trip, sometimes zero if the phone cached it.', 'DNS is also a tool: CDNs and cloud load balancers answer with different IPs depending on where you are, sending users to a nearby server.'],
      c: ['tip', 'Low DNS TTLs (e.g. 60 s) let you move traffic quickly during an incident, at the cost of more lookups. Typical API TTLs are 60–300 s.'],
      add: ['dns'], o: { dns: { s: 'acc' }, t: { t: 'DNS 80 ms' } }, f: [['app', 'dns', 'acc2', 'api.foodapp.example?'], ['dns', 'app', 'good', '203.0.113.10']], d: ['+ DNS lookup (≈1 RTT, often cached)'], m: ['1', '80 ms', '—', '—'] },
    { tag: 'CONCEPT', n: 'TCP', h: 'Step 2 · TCP: a reliable connection',
      p: ['HTTP/1.1 and HTTP/2 run on **TCP**, which turns the internet’s unreliable packets into a reliable, ordered byte stream: it numbers bytes, resends lost packets and slows down when the network is congested.', 'Opening a TCP connection takes a **three-way handshake**: the client sends SYN, the server answers SYN-ACK, the client sends ACK. Only then can data flow. That costs one full round trip before a single byte of HTTP is sent.', 'TCP also starts cautiously ("slow start"), sending only a little data at first and ramping up. A brand-new connection is noticeably slower than a warm one even after the handshake.'],
      c: ['key', 'New TCP connection = 1 RTT of handshake + slow start. Reused connection = neither.'],
      add: ['tcp'], o: { dns: { s: '' }, tcp: { s: 'acc' }, t: { t: 'DNS 80 ms → TCP 80 ms' } }, f: [['app', 'tcp', 'acc2', 'SYN'], ['tcp', 'srv', 'acc2', 'SYN-ACK / ACK']], d: ['+ TCP handshake (1 RTT)'], m: ['2', '160 ms', '—', '—'] },
    { tag: 'PROBLEM', n: 'Plain text', h: 'Problem: TCP alone is readable by anyone in the middle',
      p: ['If the app sent its request now, over plain HTTP, every router, Wi-Fi hotspot and ISP along the way could read it: the `Authorization` token, the delivery address, the order contents. Worse, they could **change** it: alter the response, inject content, or swap a payment redirect.', 'There’s also no proof the server is the real `api.foodapp.example`. A hostile network can answer the DNS query with its own IP and impersonate the API completely.', 'This is not theoretical. Public Wi-Fi interception and DNS spoofing are standard attack techniques, which is why plain HTTP is unacceptable for any API.'],
      c: ['warn', 'Plain `http://` exposes tokens and personal data to every hop and allows tampering. APIs must be HTTPS-only.'],
      o: { tcp: { s: 'bad', badge: 'PLAINTEXT' }, t: { s: 'bad', t: 'Authorization: Bearer eyJ…  ← readable on café Wi-Fi' } }, f: [['app', 'tcp', 'bad', 'readable'], ['tcp', 'srv', 'bad', 'tamperable']], m: ['2', '160 ms', '!no', '!no'] },
    { tag: 'SOLUTION', n: 'TLS', h: 'Step 3 · TLS: encryption and identity',
      p: ['**TLS** (the "S" in HTTPS) runs on top of TCP. In the handshake, the server sends its **certificate**: a document saying "this public key belongs to api.foodapp.example", signed by a **certificate authority** the phone already trusts. The client verifies the signature, the name and the expiry date, then both sides derive fresh encryption keys.', 'After that, everything is encrypted (nobody can read it) and authenticated (any tampering is detected). The certificate check is what defeats impersonation: an attacker can’t get a trusted CA to sign a certificate for a domain they don’t control.', 'With **TLS 1.3**, the handshake takes one round trip. Older TLS 1.2 took two.'],
      c: ['key', 'TLS gives three things: **confidentiality** (encrypted), **integrity** (tamper-evident), **authentication** (you’re really talking to that host).'],
      add: ['tls'], o: { tcp: { s: '', badge: null }, tls: { s: 'good', badge: 'TLS 1.3' }, t: { s: '', t: 'DNS 80 → TCP 80 → TLS 80 ms' } }, f: [['app', 'tls', 'good', 'ClientHello'], ['tls', 'srv', 'good', 'cert + keys']], d: ['+ TLS 1.3 handshake (1 RTT)', '+ Certificate verified'], m: ['3', '240 ms', '+yes', '+yes'] },
    { tag: 'CONCEPT', n: 'Total cost', h: 'Adding it up: 3 round trips before the request',
      p: ['DNS (1) + TCP (1) + TLS 1.3 (1) = **three round trips** before the first byte of HTTP is sent, then one more for the request and response itself. At 80 ms RTT that’s about 360 ms for the first call including 40 ms of server time, of which only the last 120 ms is "the API".', 'On a slow network with 250 ms RTT, the same first call takes over a second. This is why the app’s first screen often feels slow while later taps feel instant.', 'The lesson for API designers: the setup cost is per *connection*, not per request. Everything depends on reusing connections.'],
      c: ['tip', '`curl -w` can print `time_namelookup`, `time_connect`, `time_appconnect` (TLS done) and `time_starttransfer`. Use it to see where the time goes.'],
      table: [['Phase', 'Round trips', 'At 80 ms RTT'], ['DNS', '0–1 (often cached)', '0–80 ms'], ['TCP handshake', '1', '80 ms'], ['TLS 1.3 handshake', '1 (TLS 1.2: 2)', '80 ms'], ['HTTP request/response', '1 + server time', '80 ms + ~40 ms'], ['Total, cold', '≈4', '≈360 ms']],
      o: { tls: { badge: null }, t: { t: 'DNS 80 → TCP 80 → TLS 80 → HTTP 80+40  = 360 ms cold' } }, f: [['app', 'srv', 'acc2', 'GET /v1/orders/4411']], m: ['4', '!360 ms', 'yes', 'yes'] },
    { tag: 'SOLUTION', n: 'Reuse', h: 'Solution: reuse connections',
      p: ['HTTP/1.1 keeps connections open by default (**keep-alive**), so the second request to the same host skips DNS, TCP and TLS: it costs one round trip plus server time. HTTP/2 goes further and sends many requests over one connection at once (next lesson).', 'On the server side, your API should reuse connections to everything it calls: a **connection pool** to the database and a shared HTTP client for the payments API. Creating a new client object per request, a very common mistake, pays the full handshake every time.', 'TLS also supports **session resumption**, so even a new connection to a recently visited server can skip part of the TLS work.'],
      c: ['warn', 'In server code, create one HTTP client (or session) and share it. A fresh client per call opens a fresh TCP+TLS connection every time.'],
      o: { dns: { s: 'dim' }, tcp: { s: 'good', badge: 'REUSED' }, tls: { s: 'good', badge: 'REUSED' }, t: { s: 'good', t: '2nd request: HTTP 80 + 40 = 120 ms (setup skipped)' } }, f: [['app', 'srv', 'good', 'same connection']], d: ['+ Keep-alive / pooled connections', '~ 360 → 120 ms per request'], m: ['+1', '+120 ms', 'yes', 'yes'] },
    { tag: 'CASE', n: 'Slow webhooks', h: 'Case: the webhook sender that was 4× too slow',
      p: ['The platform sends webhooks to 2,000 restaurants’ systems, one HTTP POST per order event. The worker code creates a new HTTP client for each event, and throughput stalls at around 15 events per second per worker.', 'Timing shows that each call spends about 250 ms on TCP and TLS setup to the same few hundred hosts, and only 40 ms on the actual request. Switching to one shared client with a connection pool lets consecutive events to the same restaurant reuse a warm connection.', 'Throughput rises to around 60 per second per worker with no other change. Connection reuse is one of the cheapest performance wins in API code.'],
      c: ['tip', 'Compare `time_appconnect - time_connect` in curl output, or your client’s connection metrics. If TLS time dominates, you’re not reusing connections.'],
      o: { app: { l: 'Webhook worker', sub: 'new client per event' }, tcp: { s: 'bad', badge: 'NEW EACH TIME' }, tls: { s: 'bad', badge: 'NEW EACH TIME' }, t: { s: 'bad', t: 'per event: TCP+TLS 250 ms + POST 40 ms' } }, f: [['app', 'tcp', 'bad'], ['tcp', 'srv', 'bad']], d: ['- New connection per webhook', '+ Fix: shared pooled client, ≈4× throughput'], m: ['3', '!290 ms', 'yes', 'yes'] },
    { tag: 'TRADE-OFF', n: 'Operating TLS', h: 'Trade-off: operating TLS safely',
      p: ['TLS is no longer expensive in CPU, but it does need care. Certificates **expire** (often after 90 days with automated issuers), and an expired certificate makes every client refuse to connect: a full outage. Automate renewal and alert well before expiry.', 'Where TLS **terminates** matters. Often a load balancer or CDN decrypts traffic and forwards it to your servers; the hop behind it should also be encrypted, especially across networks you don’t fully control.', 'Clients must never disable certificate verification to "fix" an error. That silently removes the authentication guarantee and is a frequent root cause of real breaches.'],
      c: ['warn', '`verify=False` / `rejectUnauthorized: false` turns HTTPS into "encrypted to whoever answered". Fix the certificate instead.'],
      o: { app: { l: 'App', sub: 'Mumbai, 4G' }, tcp: { s: '', badge: null }, tls: { s: 'acc', badge: 'EXPIRES IN 14d' }, t: { s: '', t: 'auto-renew · alert at 21 days · HSTS · always verify' } }, m: ['1', '120 ms', 'yes', 'yes'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: DNS, TCP & TLS',
      table: [['Layer', 'Does', 'Cost', 'Reduce it by'], ['DNS', 'Name → IP', '0–1 RTT', 'Caching, sensible TTLs'], ['TCP', 'Reliable byte stream', '1 RTT + slow start', 'Keep-alive, pooling'], ['TLS', 'Encryption, integrity, identity', '1 RTT (1.3)', 'TLS 1.3, resumption, reuse'], ['HTTP', 'Your request', '1 RTT + server time', 'Fewer, better requests']],
      notes: ['HTTP/3 merges the transport and TLS handshakes into one: see the next lesson.'],
      c: ['tip', 'First request slow, later ones fast? That’s connection setup. Every request slow? Check whether connections are being reused at all.'],
      o: { dns: { s: '' }, tcp: { s: 'good', badge: null }, tls: { s: 'good', badge: null }, t: { s: 'good', t: 'cold 360 ms · warm 120 ms · always HTTPS' } }, f: [['app', 'srv', 'good', 'warm connection']], m: ['+1', '+120 ms', '+yes', '+yes'] },
  ],
  code: { title: 'CURL + PYTHON', src: `# Where does the time go?
curl -s -o /dev/null https://api.foodapp.example/v1/health -w \\
 "dns %{time_namelookup}s  tcp %{time_connect}s  tls %{time_appconnect}s  first-byte %{time_starttransfer}s  total %{time_total}s\\n"

# Server code: one shared, pooled client (not one per request)
import httpx
client = httpx.Client(timeout=5.0,
                      limits=httpx.Limits(max_keepalive_connections=50, max_connections=100))

def send_webhook(url: str, event: dict):
    return client.post(url, json=event)   # reuses warm TCP+TLS connections` },
  quiz: [
    ['How many round trips does a cold HTTPS request (TLS 1.3, uncached DNS) need before the HTTP request is sent?', ['1', '3', '6'], 1, 'DNS, TCP handshake, TLS 1.3 handshake.'],
    ['What does the server’s certificate prove?', ['That the server is fast', 'That the public key belongs to that host name, vouched for by a trusted CA', 'That the data is compressed'], 1, 'It authenticates the server’s identity.'],
    ['A worker creates a new HTTP client for every outgoing call. What’s the main cost?', ['More JSON parsing', 'A new TCP + TLS handshake each time', 'Nothing'], 1, 'Share a pooled client to reuse connections.'],
  ],
},

'http-versions': {
  min: 12,
  learn: ['Explain head-of-line blocking in HTTP/1.1', 'Describe HTTP/2 multiplexing, binary framing and header compression', 'Explain why HTTP/3 moved to QUIC over UDP', 'Know what changes for API designers (almost nothing semantically)', 'Choose sensible versions between clients, edges and backends', 'Retire HTTP/1.1-era workarounds that hurt on HTTP/2'],
  met: ['Connections', 'Load time (20 calls)', 'Blocked on loss', 'API changes needed'],
  nodes: {
    app: { x: 110, y: 240, l: 'App home screen', i: 'chat', w: 170, sub: '20 API calls' },
    c1: { x: 450, y: 110, l: 'Connection 1', i: 'route', w: 210, sub: 'one request at a time' },
    c2: { x: 450, y: 240, l: 'Connections 2–6', i: 'route', w: 210, sub: 'one request at a time' },
    c3: { x: 450, y: 370, l: 'Waiting queue', i: 'clock', w: 210, sub: '14 requests' },
    srv: { x: 840, y: 240, l: 'API edge', i: 'server', w: 180 },
    t: { k: 'text', x: 500, y: 480, w: 660, l: 'ON THE WIRE', t: 'HTTP/1.1 · text · 6 connections · requests queue behind each other' },
  },
  steps: [
    { tag: 'SETUP', n: '20 calls', h: 'The home screen makes 20 API calls',
      p: ['Opening the app’s home screen calls the API about 20 times: the user profile, active order, saved addresses, banners, nearby restaurants, a dozen restaurant thumbnails and recommendations. Most are small and independent.', 'How fast all 20 complete depends heavily on the HTTP version underneath. The good news for API designers: methods, paths, status codes, headers and bodies mean exactly the same in every version. What changes is how messages are packed onto the network.', 'Let’s see why HTTP/1.1 struggles here, and how HTTP/2 and HTTP/3 fix it.'],
      c: ['key', 'HTTP versions change the **transport format**, not the **semantics**. Your API design is the same on 1.1, 2 and 3.'],
      show: ['app', 'srv', 't'], f: [['app', 'srv', 'dim', '20 requests']], m: ['?', '?', '?', '0'] },
    { tag: 'PROBLEM', n: 'HoL blocking', h: 'HTTP/1.1: one request at a time per connection',
      p: ['On an HTTP/1.1 connection, the client sends a request and must wait for the whole response before the next one can be answered. A slow response (say, recommendations taking 600 ms) blocks everything queued behind it. This is **head-of-line blocking**.', 'Browsers work around it by opening up to six connections per host, each paying its own TCP and TLS setup. With 20 calls and 6 connections, 14 requests sit in a queue. "Pipelining", sending several requests without waiting, existed in the spec but was so poorly supported that it was effectively abandoned.', 'HTTP/1.1 also sends headers as repeated plain text: the same 800-byte cookie and authorization header on every one of the 20 requests.'],
      c: ['warn', 'In HTTP/1.1, one slow response stalls every request behind it on that connection.'],
      add: ['c1', 'c2', 'c3'], o: { c1: { s: 'bad', badge: 'BLOCKED' }, c3: { s: 'bad' } }, f: [['app', 'c1', 'acc2'], ['app', 'c2', 'acc2'], ['app', 'c3', 'bad', 'queued'], ['c1', 'srv', 'bad', 'slow response'], ['c2', 'srv', 'acc2']], m: ['!6', '!1.9 s', 'n/a', '0'] },
    { tag: 'CONCEPT', n: 'Old workarounds', h: 'The HTTP/1.1-era workarounds',
      p: ['Developers invented tricks to cope: **domain sharding** (spreading resources over `img1.`, `img2.` hosts to get more connections), **concatenating** files into bundles, image sprites, and API endpoints that returned everything for a screen in one huge response.', 'Some of these ideas are still useful for other reasons, such as fewer round trips on high-latency networks. But several actively hurt on newer HTTP versions: sharding defeats connection reuse and header compression, and giant bundles break caching because one change invalidates everything.', 'Knowing why the tricks existed helps you decide which ones to drop.'],
      c: ['tip', 'If you see `api1.` / `api2.` hostnames used only to get more parallel connections, that is an HTTP/1.1 workaround worth removing.'],
      o: { t: { t: 'HTTP/1.1 tricks: sharding · bundling · sprites · mega-endpoints' } }, m: ['6', '1.9 s', 'n/a', '0'] },
    { tag: 'SOLUTION', n: 'HTTP/2', h: 'HTTP/2: many streams over one connection',
      p: ['HTTP/2 splits every message into small binary **frames**, each tagged with a **stream ID**. Frames from different requests interleave on a *single* TCP connection, so all 20 requests are sent immediately and responses come back as they’re ready. A slow recommendations response no longer blocks the profile.', '**HPACK header compression** remembers headers already sent on the connection, so the repeated authorization and cookie headers shrink to a few bytes after the first request. Both sides also control flow per stream.', 'For the app, the result is one connection, one handshake, and the 20 calls finishing in roughly the time of the slowest one.'],
      c: ['key', 'HTTP/2 = binary frames + **multiplexing** (many concurrent streams per connection) + **header compression**.'],
      o: { c1: { s: 'good', badge: null, l: 'One HTTP/2 connection', sub: '20 concurrent streams' }, c2: { s: 'dim' }, c3: { s: 'dim', l: 'No queue' }, t: { s: 'good', t: 'HTTP/2 · binary frames · streams 1,3,5,…39 interleaved · HPACK' } }, f: [['app', 'c1', 'good', '20 streams'], ['c1', 'srv', 'good', 'interleaved frames']], d: ['+ Multiplexing on one connection', '+ HPACK header compression', '- 6 connections → 1'], m: ['+1', '+0.7 s', 'all streams', '0'] },
    { tag: 'PROBLEM', n: 'TCP HoL', h: 'Problem: TCP still blocks everything on packet loss',
      p: ['HTTP/2 removed head-of-line blocking at the HTTP level, but it all runs on one TCP connection, and TCP delivers bytes strictly in order. If a single packet is lost, TCP holds back *all* data after it, for every stream, until the lost packet is resent.', 'On a clean network this hardly matters. On a train with 2% packet loss, one lost packet carrying a frame for stream 7 stalls streams 1 to 39 too. In bad conditions, HTTP/2 over one connection can perform worse than HTTP/1.1’s six independent connections.', 'Mobile apps live on exactly these networks.'],
      c: ['warn', 'HTTP/2 fixes HTTP-level blocking, but not TCP-level blocking: one lost packet pauses every stream.'],
      o: { c1: { s: 'bad', badge: 'PACKET LOST', sub: 'all 20 streams wait' }, t: { s: 'bad', t: 'lost packet (stream 7) → TCP holds streams 1…39 until resend' } }, f: [['app', 'c1', 'bad'], ['c1', 'srv', 'bad', 'stalled']], m: ['1', '!1.4 s', '!all streams', '0'] },
    { tag: 'SOLUTION', n: 'HTTP/3', h: 'HTTP/3: QUIC over UDP',
      p: ['HTTP/3 replaces TCP with **QUIC**, a transport built on UDP that implements reliability *per stream*. A lost packet for stream 7 only delays stream 7; the others keep flowing.', 'QUIC builds TLS 1.3 into its own handshake, so a new connection needs **one** round trip instead of TCP’s one plus TLS’s one, and a resumed connection can send data immediately (0-RTT; such early data can be replayed, so only safe requests should use it). Connections also survive network changes: when the phone moves from Wi-Fi to 4G, QUIC continues using a connection ID instead of breaking.', 'Clients discover HTTP/3 support through an `Alt-Svc` response header or DNS records, then switch on later requests.'],
      c: ['key', 'HTTP/3 = HTTP semantics over **QUIC**: per-stream loss recovery, combined transport+TLS handshake, connection migration.'],
      o: { c1: { s: 'good', badge: null, l: 'QUIC connection', sub: 'independent streams' }, t: { s: 'good', t: 'HTTP/3 · QUIC/UDP · loss on stream 7 delays only stream 7 · 1-RTT setup' } }, f: [['app', 'c1', 'good', 'QUIC'], ['c1', 'srv', 'good', 'per-stream recovery']], d: ['+ Per-stream loss recovery', '+ 1-RTT handshake (TLS built in)', '+ Survives Wi-Fi → 4G switch'], m: ['1', '+0.6 s', '+one stream', '0'] },
    { tag: 'CONCEPT', n: 'What changes for you', h: 'What changes for API designers',
      p: ['Almost nothing in your API contract. `GET /v1/orders/4411` returns `200` with the same headers and JSON on every version. Servers and clients negotiate the version automatically (HTTP/2 via TLS’s ALPN extension).', 'What changes is the *cost model*: many small requests are now cheap, so you don’t need to cram an entire screen into one endpoint just to avoid connections. Fine-grained, cacheable resources become more attractive. Header size still matters a little, but much less.', 'A few details differ: HTTP/2 lowercases header names and drops reason phrases, and connection-specific headers like `Connection: keep-alive` are forbidden. Code that depends on those is fragile anyway.'],
      c: ['tip', 'Don’t design API endpoints around HTTP version quirks. Design for clarity and caching; let the transport handle concurrency.'],
      table: [['', 'HTTP/1.1', 'HTTP/2', 'HTTP/3'], ['Format', 'Text', 'Binary frames', 'Binary frames'], ['Concurrency', '1 per connection (~6 conns)', 'Many streams / 1 conn', 'Many streams / 1 conn'], ['Header compression', 'None', 'HPACK', 'QPACK'], ['Transport', 'TCP', 'TCP', 'QUIC (UDP)'], ['Loss blocks', 'That connection', 'All streams', 'Only that stream'], ['New connection setup', 'TCP + TLS', 'TCP + TLS', '1 RTT combined']],
      o: { c1: { s: '' }, t: { s: '', t: 'same methods · same status codes · same headers · same JSON' } }, m: ['1', '0.6 s', 'one stream', '+0'] },
    { tag: 'CASE', n: 'Edge vs origin', h: 'Case: which version where?',
      p: ['A common, sensible setup: clients speak HTTP/3 or HTTP/2 to a **CDN or load balancer** at the edge, close to the user, where latency and packet loss hurt most. The edge talks HTTP/1.1 or HTTP/2 to your origin servers inside the data centre, where networks are fast and clean.', 'Between internal services, HTTP/2 is common because gRPC (module 15) requires it. HTTP/3 between services in one data centre brings little benefit and is less widely supported in server libraries.', 'Your application code may only ever see HTTP/1.1 from the load balancer, and that’s fine: the user still gets HTTP/3’s benefits on the slow part of the path.'],
      c: ['tip', 'Turn on HTTP/2 and HTTP/3 at the edge first. It is usually a configuration switch and gives the biggest win for mobile users.'],
      o: { app: { sub: 'HTTP/3' }, c1: { l: 'CDN edge', sub: 'h3 / h2 to users' }, c2: { s: '', l: 'Origin link', sub: 'h1.1 / h2 inside DC' }, c3: { s: 'dim', l: 'Services', sub: 'h2 (gRPC)' }, t: { t: 'user ⇄ edge: HTTP/3 · edge ⇄ origin: HTTP/2 or 1.1' } }, f: [['app', 'c1', 'good', 'h3'], ['c1', 'c2', 'acc2', 'h2'], ['c2', 'srv', 'acc2']], m: ['1', '0.6 s', 'one stream', '0'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: HTTP/1.1, HTTP/2 & HTTP/3',
      table: [['Version', 'Key idea', 'Main limitation'], ['HTTP/1.1', 'Text messages, keep-alive', 'One request at a time per connection'], ['HTTP/2', 'Binary frames, multiplexed streams, HPACK', 'TCP packet loss stalls all streams'], ['HTTP/3', 'QUIC over UDP, per-stream recovery, fast setup', 'UDP sometimes blocked; newer tooling']],
      notes: ['Semantics (methods, status codes, headers, bodies) are identical across versions.', 'Next module: the vocabulary itself: methods, status codes and headers.'],
      c: ['key', 'Design your API once; let the edge speak the newest version the client supports.'],
      o: { app: { sub: '20 API calls' }, c1: { s: 'good', l: 'One connection', sub: 'h2 / h3 streams' }, c2: { s: 'dim' }, c3: { s: 'dim' }, t: { s: 'good', t: 'fewer connections · concurrent streams · same API' } }, f: [['app', 'c1', 'good'], ['c1', 'srv', 'good']], m: ['+1', '+0.6 s', '+one stream', '+0'] },
  ],
  code: { title: 'CURL', src: `# See which version you get
curl -sI --http2 https://api.foodapp.example/v1/health | head -1     # HTTP/2 200
curl -sI --http3 https://api.foodapp.example/v1/health | head -1     # HTTP/3 200 (curl built with HTTP/3)

# Servers advertise HTTP/3 support with Alt-Svc
curl -sI https://api.foodapp.example/v1/health | grep -i alt-svc
# alt-svc: h3=":443"; ma=86400

# Python: enable HTTP/2 in httpx (pip install 'httpx[http2]')
#   client = httpx.Client(http2=True)` },
  quiz: [
    ['What is head-of-line blocking in HTTP/1.1?', ['Headers are too large', 'A slow response holds up later requests on the same connection', 'DNS lookups block requests'], 1, 'One request at a time per connection.'],
    ['Why did HTTP/3 move from TCP to QUIC?', ['UDP is encrypted by default', 'So a lost packet only delays its own stream, and setup is faster', 'To change HTTP methods'], 1, 'TCP’s strict ordering stalls all HTTP/2 streams on loss.'],
    ['Moving your API from HTTP/1.1 to HTTP/2 requires changing…', ['Every status code', 'Nothing in the API contract', 'All URLs'], 1, 'Semantics are unchanged; only framing differs.'],
  ],
},
};
