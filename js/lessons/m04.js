// Module 04 · Designing Resources (detailed)
export default {
'naming-nesting': {
  min: 12,
  learn: ['Apply consistent naming: plural nouns, lowercase, hyphens', 'Pick one case style for JSON fields and stick to it', 'Decide when to nest and when to use top-level resources with filters', 'Limit nesting depth to keep URLs usable', 'Use stable, opaque IDs', 'Write naming rules into an API style guide'],
  met: ['Naming styles', 'Max depth', 'Guessable URLs', 'IDs needed per call'],
  nodes: {
    bad: { k: 'text', x: 500, y: 90, w: 900, l: 'TODAY', t: '/Restaurant/42/MenuItems  /restaurants/42/menu_items  /getRiderByID/9\n/customers/7/orders/4411/items/3/options/2' },
    col: { x: 170, y: 270, l: '/restaurants', i: 'folder', w: 190, sub: 'collection' },
    it: { x: 400, y: 270, l: '/restaurants/42', i: 'doc', w: 190, sub: 'item' },
    sub: { x: 650, y: 270, l: '…/42/menu-items', i: 'layers', w: 200, sub: 'one level' },
    top: { x: 870, y: 270, l: '/order-items/88', i: 'sparkle', w: 180, sub: 'own identity' },
    guide: { k: 'text', x: 500, y: 440, w: 900, l: 'STYLE GUIDE', t: '' },
  },
  steps: [
    { tag: 'SETUP', n: 'Inconsistent', h: 'Four teams, four naming styles',
      p: ['The food platform’s API is built by four teams. One writes `/Restaurant/42/MenuItems`, another `/restaurants/42/menu_items`, a third `/getRiderByID/9`. JSON fields are `restaurantId` in one service, `restaurant_id` in another and `RestaurantID` in a third.', 'Every inconsistency costs client developers time: they can’t guess a URL, they write mapping code per endpoint, and they file bugs that turn out to be a capital letter. Paths are case-sensitive, so `/Restaurant/42` and `/restaurant/42` are different URLs to caches and routers.', 'Naming feels cosmetic but it’s the most visible part of an API, and the hardest to change later.'],
      c: ['key', 'Consistency matters more than which convention you pick. Choose once, write it down, enforce it with linting.'],
      show: ['bad'], o: { bad: { s: 'bad' } }, m: ['!4', '!4', '!no', '!4'] },
    { tag: 'SOLUTION', n: 'Path rules', h: 'Path rules: plural nouns, lowercase, hyphens',
      p: ['Collections are **plural nouns**: `/restaurants`, `/orders`, `/menu-items`. Items sit beneath: `/restaurants/42`. Path segments are **lowercase**, with **hyphens** (kebab-case) between words: `/delivery-zones`, not `/deliveryZones` or `/delivery_zones`. Hyphens read well in URLs and are the most common convention.', 'No verbs (`/get…`, `/create…`), no file extensions, no trailing slashes (or redirect them consistently), and no internal abbreviations clients won’t know (`/rst/42/mi`).', 'Use `/me` for the current user’s resources and keep IDs as their own segments.'],
      c: ['tip', 'Read a URL aloud. "The menu items of restaurant 42" → `/restaurants/42/menu-items`. If it doesn’t read naturally, rename.'],
      add: ['col', 'it'], o: { bad: { s: '' }, guide: { t: 'paths: plural nouns · lowercase · kebab-case · no verbs · no extensions' } }, f: [['col', 'it', 'acc2']], d: ['+ Plural, lowercase, kebab-case paths'], m: ['2', '4', 'better', '4'] },
    { tag: 'SOLUTION', n: 'Field case', h: 'JSON fields: pick one case',
      p: ['For JSON properties, both `snake_case` (`restaurant_id`) and `camelCase` (`restaurantId`) are common; Stripe and GitHub use snake_case, Google’s APIs use camelCase. Pick one for the whole API, including query parameters (`?sort_by=` or `?sortBy=`), error fields and headers you define.', 'Names should be descriptive and unabbreviated (`delivery_address`, not `del_addr`), use the domain’s words, and avoid type suffixes (`price`, not `price_str`). Booleans read as questions: `is_veg`, `has_parking`. Timestamps end in `_at` (`placed_at`), dates in `_on` or `_date`.', 'Field names are forever: renaming one is a breaking change.'],
      c: ['key', 'One case style for every field in every service. Mixed casing is a sure sign nobody owns API consistency.'],
      o: { guide: { t: 'paths: plural · lowercase · kebab-case\nfields: snake_case · is_/has_ booleans · *_at timestamps · no abbreviations' } }, d: ['+ snake_case everywhere'], m: ['+1', '4', 'better', '4'] },
    { tag: 'PROBLEM', n: 'Deep nesting', h: 'Problem: five levels deep',
      p: ['To change an option on an order item, a client must call `PATCH /customers/7/orders/4411/items/3/options/2`. It needs four parent IDs just to address one thing, and the restaurant’s POS, which never knows the customer ID, can’t use the URL at all.', 'Deep nesting also hard-wires one particular hierarchy into every URL. Orders belong to customers, but also to restaurants and to riders’ deliveries. Which parent wins? Whichever you choose, the other views need awkward duplicates.', 'And the server must validate the whole chain (does item 3 really belong to order 4411, which belongs to customer 7?) on every request.'],
      c: ['warn', 'Deep nesting forces clients to know every ancestor ID and freezes one hierarchy into your URLs.'],
      o: { bad: { s: 'bad', t: 'PATCH /customers/7/orders/4411/items/3/options/2   ← 4 parent IDs' } }, m: ['1', '!5', 'yes', '!4'] },
    { tag: 'SOLUTION', n: 'One level', h: 'Solution: nest at most one level',
      p: ['Nest only for strong containment, and only one level below a top-level resource: `/orders/4411/items`. Anything that’s addressed often on its own gets a **top-level identity**: `/order-items/88`. Orders are top-level (`/orders/4411`), not under customers.', 'For other views of a relationship, use **filters on the top-level collection**: `/orders?customer_id=7`, `/orders?restaurant_id=42&status=placed`. That’s one URL with many views, instead of `/customers/7/orders` and `/restaurants/42/orders` duplicating each other (some APIs offer both as convenience aliases, which is fine if they share one implementation).', 'Now the POS can update an item knowing only its ID, and authorisation happens on the item itself.'],
      c: ['key', 'Nest for containment, filter for relationships. `/orders?restaurant_id=42` beats `/restaurants/42/orders/…/…`.'],
      add: ['sub', 'top'], o: { bad: { s: '' , t: '/orders/4411/items  ·  /order-items/88  ·  /orders?restaurant_id=42' } }, f: [['col', 'it', 'acc2'], ['it', 'sub', 'acc2', 'contains'], ['sub', 'top', 'dim', 'also addressable']], d: ['- 5-level paths', '+ Max one level of nesting', '+ Filters for relationships'], m: ['1', '+2', 'yes', '+1'] },
    { tag: 'CONCEPT', n: 'IDs', h: 'IDs: stable, opaque and unique',
      p: ['Auto-increment integers (`/orders/4411`) are simple but reveal business volume (order 4411 today, 9876 tomorrow tells competitors your daily orders) and invite enumeration attacks. Many APIs use **opaque string IDs**: random or time-ordered (UUIDv7, ULID), often with a type prefix like `ord_8Hk2pQ` or `rst_42ab`.', 'Prefixes make logs and support tickets self-explanatory and catch bugs where an ID of the wrong type is passed. IDs should never change, never be reused, and be treated by clients as opaque strings (don’t parse meaning out of them).', 'Whatever the format, document IDs as strings. Switching from number to string later is a breaking change, and 64-bit integers lose precision in JavaScript anyway.'],
      c: ['tip', 'Use string IDs in the contract even if they’re numbers today. JavaScript can’t represent integers above 2^53 exactly.'],
      o: { it: { l: '/restaurants/rst_42ab', sub: 'opaque id' }, top: { l: '/order-items/oit_88', sub: 'own identity' }, guide: { t: 'ids: opaque strings · type prefix (ord_, rst_) · never reused · never parsed by clients' } }, d: ['+ Prefixed opaque string IDs'], m: ['1', '2', 'yes', '1'] },
    { tag: 'CASE', n: 'Consistency audit', h: 'Case: the 300-endpoint audit',
      p: ['A platform team audits 300 endpoints and finds 41 different spellings of "restaurant ID", 12 date formats and 6 pagination styles. Fixing everything at once would break every client.', 'They write a short **style guide**, add an OpenAPI **linter** (Spectral rules for casing, plural paths, no verbs) to CI so new endpoints must comply, and migrate old endpoints gradually in the next major version, keeping aliases for the old names with deprecation headers.', 'Within two quarters, new endpoints are consistent by default, and client teams delete much of their per-endpoint mapping code.'],
      c: ['tip', 'Enforce naming with tooling (linters in CI), not code review memory. Humans forget; linters don’t.'],
      o: { guide: { s: 'good', t: 'style guide + Spectral lint in CI: casing · plurals · no verbs · id format · pagination' } }, m: ['1', '2', 'yes', '1'] },
    { tag: 'TRADE-OFF', n: 'Edge cases', h: 'Trade-off: the awkward cases',
      p: ['Uncountable or awkward nouns: `/menu` (singleton) vs `/menus`; `/people` vs `/persons` (pick what your domain says). Acronyms in fields: `gst_number` beats `GSTNumber` in snake_case. Versions: `/v1` prefix is the common convention.', 'Some teams follow existing published conventions (Google AIP, Microsoft REST guidelines, Zalando guidelines) instead of writing their own. That saves debates and gives you a ready rationale for each rule.', 'Convenience aliases (`/me/orders` alongside `/orders?customer_id=me`) are fine if they don’t become two diverging implementations.'],
      c: ['tip', 'Adopt a public style guide and record only your deviations. It’s faster than designing one from scratch.'],
      table: [['Topic', 'Rule'], ['Collections', 'Plural nouns: /restaurants'], ['Path words', 'lowercase kebab-case: /delivery-zones'], ['Fields + params', 'One case (e.g. snake_case) everywhere'], ['Nesting', '≤ 1 level; filters for relationships'], ['IDs', 'Opaque strings, prefixed, stable'], ['Actions', 'Sub-resource nouns (/cancellation)']] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: naming & nesting',
      table: [['Before', 'After'], ['/Restaurant/42/MenuItems', '/restaurants/rst_42ab/menu-items'], ['/getRiderByID/9', '/riders/rdr_9'], ['/customers/7/orders/4411/items/3', '/order-items/oit_88'], ['/customers/7/orders', '/orders?customer_id=cus_7'], ['restaurantId / RestaurantID', 'restaurant_id']],
      c: ['key', 'Predictable names + shallow paths + opaque IDs = URLs developers can guess.'],
      o: { bad: { s: 'good', t: '/restaurants/rst_42ab/menu-items · /order-items/oit_88 · /orders?restaurant_id=rst_42ab' } }, f: [['col', 'it', 'good'], ['it', 'sub', 'good']], m: ['+1', '+2', '+yes', '+1'] },
  ],
  quiz: [
    ['Which path follows common REST naming conventions?', ['/Restaurant/42/MenuItems', '/restaurants/42/menu-items', '/getMenuItems?restaurant=42'], 1, 'Plural, lowercase, kebab-case nouns.'],
    ['How should "all orders of restaurant 42" usually be exposed?', ['/restaurants/42/customers/7/orders', '/orders?restaurant_id=42', '/getOrdersByRestaurant/42'], 1, 'Filter a top-level collection for relationships.'],
    ['Why use opaque string IDs instead of auto-increment integers?', ['Faster joins', 'They don’t reveal volume, resist enumeration and avoid JS integer limits', 'HTTP requires strings'], 1, 'Opaque, stable, safe across languages.'],
  ],
},

'filter-sort-search': {
  min: 13,
  learn: ['Design filter parameters for equality, sets and ranges', 'Support multi-field sorting with a clear syntax', 'Separate full-text search from structured filters', 'Validate and allowlist filterable and sortable fields', 'Keep filters fast with matching indexes', 'Know when to switch to a POST search endpoint'],
  met: ['Endpoints', 'p95 latency', 'Unindexed queries', 'Client effort'],
  nodes: {
    app: { x: 110, y: 240, l: 'App', i: 'chat', w: 140, sub: 'restaurant list' },
    api: { x: 350, y: 240, l: 'GET /restaurants', i: 'filter', w: 200, sub: 'one collection' },
    q: { k: 'text', x: 600, y: 90, w: 700, l: 'QUERY', t: '/getVegRestaurants  /getRestaurantsByCuisine  /getCheapRestaurants …' },
    db: { k: 'db', x: 640, y: 290, l: 'Postgres', i: 'db', w: 170, h: 70, sub: 'restaurants' },
    idx: { x: 870, y: 290, l: 'Indexes', i: 'layers', w: 160, sub: 'cuisine, rating' },
    se: { x: 640, y: 440, l: 'Search index', i: 'search', w: 190, sub: 'full-text' },
  },
  steps: [
    { tag: 'SETUP', n: 'Endpoint per filter', h: 'A new endpoint for every filter',
      p: ['The restaurant list screen started with one filter, vegetarian only, so someone added `/getVegRestaurants`. Then cuisine (`/getRestaurantsByCuisine`), then price (`/getCheapRestaurants`), then "open now". Combining them needed new endpoints: `/getVegCheapOpenRestaurants`.', 'Twenty-three endpoints later, every combination is a special case, each with slightly different response shapes and bugs. The app can’t offer free combinations of filters because the API doesn’t support them.', 'The REST answer: one collection, with **query parameters** that filter, sort and search it.'],
      c: ['key', 'Filtering, sorting and searching are *views* of a collection, so they belong in the **query string** of one URL.'],
      show: ['app', 'q'], o: { q: { s: 'bad' } }, m: ['!23', '380 ms', '?', '!high'] },
    { tag: 'SOLUTION', n: 'Equality filters', h: 'Filters as query parameters',
      p: ['`GET /v1/restaurants?is_veg=true&cuisine=south_indian&open_now=true`. Each parameter narrows the result; parameters combine with AND. Names match the fields in the representation, so developers can guess them.', 'For "any of", accept a comma-separated list or repeated keys: `?cuisine=south_indian,chinese` or `?cuisine=south_indian&cuisine=chinese`. Pick one and document it.', 'Unknown parameters should be rejected with `400` (or at least warned about), not silently ignored. A typo like `?cusine=chinese` that returns *everything* is a nasty bug to find.'],
      c: ['tip', 'Reject unknown or invalid filter parameters with a clear 400. Silent ignoring turns typos into wrong data.'],
      add: ['api', 'db'], o: { q: { s: 'good', t: 'GET /v1/restaurants?is_veg=true&cuisine=south_indian,chinese&open_now=true' } }, f: [['app', 'api', 'good'], ['api', 'db', 'acc2', 'WHERE …']], d: ['- 23 special endpoints', '+ One collection with filters'], m: ['+1', '380 ms', '?', 'low'] },
    { tag: 'SOLUTION', n: 'Ranges', h: 'Ranges and comparisons',
      p: ['Prices, ratings, distances and dates need ranges. Common styles: **suffixes** (`?price_for_two_min=200&price_for_two_max=500`, `?rating_gte=4`), or **bracket operators** (`?rating[gte]=4`, `?placed_at[lt]=2026-11-01`).', 'Suffixes are simple and work with every client library; bracket syntax scales better to many operators. Either way, keep the set of operators small (`eq`, `gt`, `gte`, `lt`, `lte`, `in`) and consistent across the API.', 'Dates use ISO 8601 with time zone (`2026-11-28T00:00:00+05:30`), and ranges should be half-open (`from` inclusive, `to` exclusive) to avoid off-by-one gaps.'],
      c: ['key', 'Use half-open date ranges: `placed_at_gte=2026-11-01&placed_at_lt=2026-12-01` covers November exactly.'],
      o: { q: { t: 'GET /v1/restaurants?cuisine=south_indian&rating_gte=4&price_for_two_lte=500' } }, d: ['+ Range operators (_gte, _lte)'], m: ['1', '380 ms', '?', 'low'] },
    { tag: 'SOLUTION', n: 'Sorting', h: 'Sorting: one parameter, clear direction',
      p: ['`?sort=-rating,distance` sorts by rating descending, then distance ascending. A leading `-` for descending is a widespread convention (JSON:API uses it). Alternatives are `?sort=rating:desc,distance:asc` or `?sort_by=rating&order=desc`.', 'Always define a **default sort** and include a unique tie-breaker (like `id`) internally, so results are stable between pages. Without a deterministic order, paginated results can skip or repeat items.', 'Allowlist sortable fields. Sorting by an arbitrary field the database has no index for can turn a 20 ms query into a 4-second table scan.'],
      c: ['warn', 'Unstable sort order + pagination = duplicated or missing items. Always add a unique tie-breaker.'],
      o: { q: { t: 'GET /v1/restaurants?cuisine=south_indian&rating_gte=4&sort=-rating,distance' } }, d: ['+ sort=-rating,distance', '+ Default sort + id tie-breaker'], m: ['1', '420 ms', '?', 'low'] },
    { tag: 'PROBLEM', n: 'Slow queries', h: 'Problem: flexible filters, slow database',
      p: ['Once filters are free to combine, someone calls `?sort=-name&price_for_two_lte=300&city=pune`. The database has indexes for city and rating, but not for this combination. p95 latency jumps to 2.4 s and the database CPU spikes during lunch.', 'Every filter and sort you offer is a query pattern you must support efficiently. "Allow any field" is an open invitation for expensive queries, sometimes from scrapers deliberately looking for slow paths.', 'Filters are a contract, and so is their performance.'],
      c: ['warn', 'Each filter/sort you expose is a promise to run that query fast. Don’t expose combinations you can’t index.'],
      o: { db: { s: 'bad', badge: 'SEQ SCAN' }, q: { s: 'bad', t: 'GET /v1/restaurants?city=pune&price_for_two_lte=300&sort=-name   → full table scan' } }, f: [['app', 'api', 'acc2'], ['api', 'db', 'bad', '2.4 s']], m: ['1', '!2.4 s', '!7', 'low'] },
    { tag: 'SOLUTION', n: 'Allowlist + index', h: 'Solution: allowlist fields and index for them',
      p: ['Define, per collection, exactly which fields are filterable, with which operators, and which are sortable. Reject anything else with `400 {"code":"unsupported_sort","allowed":["rating","distance","price_for_two"]}`. Build composite indexes that match the common combinations (`city, rating DESC`), and check query plans for each.', 'Some filters are required to keep queries bounded: restaurant search always requires a `city` or a location, and order history always filters by the signed-in user.', 'Document the allowlist in OpenAPI so clients know what’s supported without trial and error.'],
      c: ['key', 'Allowlisted fields + matching indexes + required scoping filters = flexible *and* fast.'],
      add: ['idx'], o: { db: { s: 'good', badge: null }, idx: { s: 'good' }, q: { s: 'good', t: 'filters: city (required), cuisine, is_veg, rating_gte, price_for_two_lte\nsort: rating, distance, price_for_two' } }, f: [['app', 'api', 'good'], ['api', 'db', 'good', 'index scan'], ['db', 'idx', 'acc2']], d: ['+ Allowlist of filters/sorts', '+ Composite indexes', '+ city required'], m: ['1', '+60 ms', '+0', 'low'] },
    { tag: 'SOLUTION', n: 'Search', h: 'Search is different from filtering',
      p: ['"Paneer near me" isn’t a filter on a column. It needs **full-text search**: tokenising, stemming, typo tolerance, synonyms (`paneer` ↔ `cottage cheese`), relevance ranking. Use a `q` parameter: `GET /v1/restaurants?q=paneer+tikka&city=pune`, typically backed by a search engine (OpenSearch/Elasticsearch, Postgres full-text, Typesense).', 'Results are ordered by relevance by default, and filters still apply on top (`&is_veg=true`). Return the relevance score or highlight snippets if clients need them.', 'Keep `q` for free text and structured parameters for structured fields. Don’t invent a mini query language inside `q` unless you really need one.'],
      c: ['tip', 'Search indexes are eventually consistent with the database. A newly added restaurant may take seconds to appear in `q` results; document it.'],
      add: ['se'], o: { q: { t: 'GET /v1/restaurants?q=paneer+tikka&city=pune&is_veg=true' }, se: { s: 'good' } }, f: [['app', 'api', 'good'], ['api', 'se', 'acc2', 'q=paneer tikka'], ['api', 'db', 'good']], d: ['+ q parameter backed by a search index'], m: ['1', '90 ms', '0', 'low'] },
    { tag: 'CASE', n: 'POST search', h: 'Case: the filter that didn’t fit in a URL',
      p: ['The partner analytics team needs orders filtered by 400 specific restaurant IDs plus nested conditions ("rating ≥ 4 AND (cuisine = X OR delivery time < 30)"). The URL grows past 8 KB, and a proxy starts rejecting it with `414 URI Too Long`.', 'For complex or very large criteria, offer `POST /v1/orders/search` with a JSON body describing the query. It’s a pragmatic, widely used exception: the POST is still safe in effect, though caches won’t store it.', 'Keep simple filters on GET (cacheable, linkable) and reserve the POST search for the heavy cases.'],
      c: ['tip', 'GET for everyday filters; POST /search for complex or huge criteria. Document that the POST doesn’t modify anything.'],
      o: { q: { s: 'acc', t: 'POST /v1/orders/search\n{"restaurant_id":{"in":[…400 ids…]},"or":[{"cuisine":"x"},{"eta_lt":30}]}' }, se: { s: '' } }, f: [['app', 'api', 'acc2', 'POST /search'], ['api', 'db', 'good']], m: ['2', '120 ms', '0', 'low'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: filtering, sorting & searching',
      table: [['Need', 'Pattern'], ['Equality', '?cuisine=chinese&is_veg=true'], ['Any of', '?cuisine=chinese,thai'], ['Range', '?rating_gte=4&price_for_two_lte=500'], ['Sort', '?sort=-rating,distance (+ id tie-breaker)'], ['Free text', '?q=paneer+tikka'], ['Complex criteria', 'POST /…/search with JSON body'], ['Safety', 'Allowlist fields, index them, reject unknown params']],
      c: ['key', 'One collection, many views. Every view you allow must be fast.'],
      o: { q: { s: 'good', t: 'GET /v1/restaurants?city=pune&cuisine=south_indian&rating_gte=4&sort=-rating' } }, f: [['app', 'api', 'good'], ['api', 'db', 'good'], ['db', 'idx', 'acc2'], ['api', 'se', 'acc2']], m: ['+2', '+60 ms', '+0', '+low'] },
  ],
  code: { title: 'FASTAPI + SQL', src: `SORTABLE = {"rating": "rating", "distance": "distance_m", "price_for_two": "price_for_two"}

@app.get("/v1/restaurants")
def list_restaurants(city: str, cuisine: str | None = None, is_veg: bool | None = None,
                     rating_gte: float | None = None, sort: str = "-rating"):
    where, args = ["city = %s"], [city]
    if cuisine:    where.append("cuisine = ANY(%s)"); args.append(cuisine.split(","))
    if is_veg is not None: where.append("is_veg = %s"); args.append(is_veg)
    if rating_gte: where.append("rating >= %s"); args.append(rating_gte)
    order = []
    for f in sort.split(","):
        col = SORTABLE.get(f.lstrip("-"))
        if not col: raise HTTPException(400, {"code": "unsupported_sort", "allowed": list(SORTABLE)})
        order.append(f"{col} {'DESC' if f.startswith('-') else 'ASC'}")
    order.append("id ASC")                                   # deterministic tie-breaker
    sql = f"SELECT … FROM restaurants WHERE {' AND '.join(where)} ORDER BY {', '.join(order)} LIMIT 20"
    return db.fetch(sql, args)                               # values parameterised, columns allowlisted

-- CREATE INDEX ON restaurants (city, rating DESC, id);` },
  quiz: [
    ['Best way to expose "veg restaurants in Pune rated 4+"?', ['/getVegRestaurantsPuneRated4', 'GET /restaurants?city=pune&is_veg=true&rating_gte=4', 'POST /restaurants'], 1, 'One collection, filters in the query string.'],
    ['Why add a unique tie-breaker to the sort?', ['Faster queries', 'So pagination doesn’t skip or repeat items with equal sort values', 'It’s required by HTTP'], 1, 'Deterministic order makes pages stable.'],
    ['When is POST /search appropriate?', ['For every list', 'When criteria are too complex or large for a URL', 'Never'], 1, 'A pragmatic exception for heavy queries.'],
  ],
},

'pagination': {
  min: 14,
  learn: ['Explain why every collection must be paginated', 'Implement offset/limit and know its costs', 'Implement cursor (keyset) pagination', 'Handle inserts and deletes between pages correctly', 'Return next links and page metadata', 'Choose between offset and cursor for each use case'],
  met: ['Response size', 'Page 500 latency', 'Duplicates / skips', 'DB rows read'],
  nodes: {
    app: { x: 110, y: 240, l: 'App', i: 'chat', w: 140, sub: 'order history' },
    api: { x: 350, y: 240, l: 'GET /orders', i: 'server', w: 180 },
    db: { k: 'db', x: 620, y: 240, l: 'orders', i: 'db', w: 170, h: 74, sub: '2.3M rows' },
    pg: { k: 'text', x: 400, y: 440, w: 640, l: 'RESPONSE', t: '[ … all 2.3M orders … ]' },
    scan: { x: 870, y: 240, l: 'Rows read', i: 'chart', w: 160, sub: '—' },
  },
  steps: [
    { tag: 'SETUP', n: 'Return everything', h: 'The endpoint that returned every order',
      p: ['A restaurant’s admin dashboard calls `GET /v1/orders?restaurant_id=rst_42` to show order history. In the first month it returned 300 orders. Two years later it returns 2.3 million: a 900 MB response that takes the server 40 seconds to build, times out at the gateway, and crashes the browser tab when it does arrive.', 'Unbounded collections always grow. The only question is when the endpoint falls over.', 'Pagination returns a collection in **pages**: a bounded number of items per request plus a way to ask for the next page.'],
      c: ['key', 'Every collection endpoint must be paginated from day one, with a default and a maximum page size. Adding it later is a breaking change.'],
      show: ['app', 'api', 'db', 'pg'], o: { pg: { s: 'bad' }, db: { s: 'bad', badge: 'FULL SCAN' } }, f: [['app', 'api', 'acc2'], ['api', 'db', 'bad', 'all rows'], ['api', 'app', 'bad', '900 MB']], m: ['!900 MB', '!40 s', '0', '!2.3M'] },
    { tag: 'SOLUTION', n: 'Offset/limit', h: 'Offset and limit',
      p: ['The simplest scheme: `GET /v1/orders?restaurant_id=rst_42&limit=20&offset=40` returns items 41–60. In SQL: `ORDER BY placed_at DESC, id DESC LIMIT 20 OFFSET 40`. Clients can jump to any page (`offset = (page-1) × limit`), and showing "page 3 of 120" is easy if you also return a total.', 'Set a default limit (say 20) and a maximum (say 100); reject or clamp larger values. Return the pagination parameters back so clients can confirm what they got.', 'For small or rarely changing collections, offset pagination is perfectly fine.'],
      c: ['tip', 'Always paginate over a **deterministic order** with a unique tie-breaker (`placed_at DESC, id DESC`).'],
      o: { pg: { s: 'good', t: '{"data":[…20 orders…],"limit":20,"offset":40,"total":2300112}' }, db: { s: '', badge: null } }, f: [['app', 'api', 'good', 'limit=20&offset=40'], ['api', 'db', 'good', 'LIMIT 20 OFFSET 40'], ['api', 'app', 'good', '8 KB']], d: ['+ limit/offset with default 20, max 100'], m: ['+8 KB', '?', '0', '60'] },
    { tag: 'PROBLEM', n: 'Deep offsets', h: 'Problem: page 500 is slow',
      p: ['Databases can’t jump to row 10,000 directly. `OFFSET 10000` means reading and discarding 10,000 rows (in index order) before returning 20. Page 1 takes 5 ms; page 500 takes 900 ms; an export job walking to page 100,000 makes the database read billions of rows in total.', 'Total counts have the same issue: `COUNT(*)` on 2.3 million matching rows is expensive on every request, just to display a number most users never look at.', 'Offset cost grows linearly with how deep you go.'],
      c: ['warn', '`OFFSET n` reads and throws away n rows. Deep pages and full exports get slower and slower.'],
      add: ['scan'], o: { pg: { t: 'GET …&offset=10000&limit=20 → 900 ms' }, db: { s: 'bad' }, scan: { s: 'bad', sub: '10,020 rows for 20' } }, f: [['api', 'db', 'bad', 'OFFSET 10000'], ['db', 'scan', 'bad']], m: ['8 KB', '!900 ms', '0', '!10,020'] },
    { tag: 'PROBLEM', n: 'Shifting pages', h: 'Problem: new items shift the pages',
      p: ['A rider app lists available delivery jobs, newest first, 20 per page. While a rider reads page 1, five new jobs arrive. Page 2 (offset 20) now starts five items earlier than before: the rider sees five jobs from page 1 again. If jobs are removed instead, items get skipped and never shown.', 'For live, frequently changing data (feeds, queues, order streams), offset pagination produces duplicates and gaps by design, because "position 20" is not a stable place in a moving list.', 'Clients try to de-duplicate, but can’t recover items that were skipped.'],
      c: ['warn', 'Offset pagination over changing data causes **duplicates** (inserts) and **skipped items** (deletes).'],
      o: { db: { s: '' }, scan: { s: '', sub: '—' }, pg: { s: 'bad', t: 'page 1: jobs 100–81 · 5 new jobs arrive · page 2 (offset 20): jobs 85–66\n→ 85–81 shown twice' } }, m: ['8 KB', '900 ms', '!5 dupes', '10,020'] },
    { tag: 'SOLUTION', n: 'Cursors', h: 'Solution: cursor (keyset) pagination',
      p: ['Instead of "skip 20", say "give me items **after this one**". The response includes a cursor encoding the sort key of the last item: `{"placed_at":"2026-11-28T12:41:00Z","id":"ord_4411"}`, base64-encoded so clients treat it as opaque: `?cursor=eyJwIjoiMjAyNi0x…`.', 'The query becomes `WHERE (placed_at, id) < (:p, :id) ORDER BY placed_at DESC, id DESC LIMIT 20`. With an index on `(restaurant_id, placed_at DESC, id DESC)`, the database seeks straight to the position, so **every page costs the same**, page 1 or page 50,000.', 'And because the position is anchored to an actual item, new or deleted items elsewhere don’t shift what the next page contains.'],
      c: ['key', 'Cursor = "after this item". Constant cost per page and stable under inserts and deletes.'],
      o: { pg: { s: 'good', t: '{"data":[…20…],\n "next_cursor":"eyJwIjoiMjAyNi0xMS0yOFQxMjo0MSIsImkiOiJvcmRfNDQxMSJ9"}' }, db: { s: 'good', badge: 'INDEX SEEK' }, scan: { s: 'good', sub: '20 rows for 20' } }, f: [['app', 'api', 'good', 'cursor=…'], ['api', 'db', 'good', 'WHERE (placed_at,id) < …'], ['db', 'scan', 'good']], d: ['+ Opaque cursor from last item', '+ Keyset WHERE + index', '- OFFSET'], m: ['8 KB', '+6 ms', '+0', '+20'] },
    { tag: 'CONCEPT', n: 'Response shape', h: 'What a paginated response should contain',
      p: ['Return the items plus everything needed to continue: a `next_cursor` (or a full `next` URL, which saves clients from building it), and `null` / absent when there are no more pages. Including `has_more: true` makes loop conditions obvious.', 'Many APIs put links in the body (`"links":{"next":"/v1/orders?cursor=…&limit=20"}`) or in a `Link` header (`Link: <…>; rel="next"`). Keep filters in the next URL, or encode them in the cursor and reject mismatches, so a cursor can’t be replayed with different filters.', 'Avoid always returning exact `total` on big collections. Make it opt-in (`?include=total`) or return an estimate.'],
      c: ['tip', 'Return a ready-made `next` URL. Clients that just follow it can’t get pagination wrong.'],
      o: { pg: { t: '{"data":[…],"has_more":true,\n "links":{"next":"/v1/orders?restaurant_id=rst_42&limit=20&cursor=eyJ…"}}' } }, m: ['8 KB', '6 ms', '0', '20'] },
    { tag: 'TRADE-OFF', n: 'Which one', h: 'Trade-off: offset vs. cursor',
      p: ['Cursors can’t jump to "page 37" and don’t naturally give totals. That’s fine for infinite scroll, feeds, sync jobs and exports, which is most API use. Offset fits admin tables with page numbers over modest, slowly changing datasets.', 'Cursor pagination requires a sort on indexed, unique (or tie-broken) columns, so arbitrary user-chosen sorts are harder. Each allowed sort needs its own cursor format and index.', 'Many APIs default to cursors and allow offset only on small collections or internal tools.'],
      c: ['key', 'Default to cursor pagination for large or changing collections; use offset only when random page access matters and data is small.'],
      table: [['', 'Offset / limit', 'Cursor (keyset)'], ['Jump to page N', 'Yes', 'No'], ['Cost of deep pages', 'Grows with offset', 'Constant'], ['Inserts/deletes between pages', 'Duplicates / skips', 'Stable'], ['Totals', 'Easy (but costly)', 'Separate / estimated'], ['Arbitrary sort', 'Easy', 'Needs index per sort'], ['Best for', 'Small admin tables', 'Feeds, sync, exports, mobile']] },
    { tag: 'CASE', n: 'Export job', h: 'Case: the nightly export',
      p: ['A partner’s nightly job pulls all of yesterday’s orders (300,000) via the API. With offset pagination it took 3 hours and hammered the database; halfway through, late updates shifted pages and 1,200 orders were missed, causing reconciliation errors.', 'Switching to cursor pagination with `?updated_at_gte=…&limit=100&sort=updated_at` finished in 9 minutes with flat database load, and because each page continues after the last seen `(updated_at, id)`, nothing was skipped.', 'For sync jobs, paginate by **update time**, not creation time, so changed records are picked up on the next run.'],
      c: ['tip', 'For incremental sync, filter and paginate on `updated_at` + `id`, and have the client store the last cursor between runs.'],
      o: { app: { l: 'Partner export', sub: 'nightly' }, pg: { s: 'good', t: '300,000 orders · 3,000 pages × 100 · 9 min · 0 missed' } }, f: [['app', 'api', 'good', 'cursor loop'], ['api', 'db', 'good', 'index seek']], m: ['40 KB', '7 ms', '+0', '100'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: pagination',
      table: [['Rule', 'Why'], ['Paginate every collection', 'Collections grow without bound'], ['Default + max page size', 'Protect server and client'], ['Deterministic order + tie-breaker', 'Stable pages'], ['Prefer opaque cursors', 'Constant cost, no dupes/skips'], ['Return next link + has_more', 'Clients can’t get it wrong'], ['Totals opt-in', 'COUNT(*) is expensive']],
      c: ['key', 'Bounded pages, stable order, opaque cursors.'],
      o: { app: { l: 'App', sub: 'order history' }, pg: { s: 'good', t: '{"data":[…20…],"has_more":true,"links":{"next":"…cursor=…"}}' } }, f: [['app', 'api', 'good'], ['api', 'db', 'good'], ['db', 'scan', 'good']], m: ['+8 KB', '+6 ms', '+0', '+20'] },
  ],
  code: { title: 'SQL + PYTHON', src: `-- offset: reads and discards 'offset' rows
SELECT * FROM orders WHERE restaurant_id = $1
ORDER BY placed_at DESC, id DESC LIMIT 20 OFFSET 10000;

-- keyset: seeks directly (index on restaurant_id, placed_at DESC, id DESC)
SELECT * FROM orders WHERE restaurant_id = $1
  AND (placed_at, id) < ($2, $3)
ORDER BY placed_at DESC, id DESC LIMIT 21;     -- 21 = 20 + 1 to detect has_more

# Python: encode the cursor as opaque base64 JSON
import base64, json
def encode(row):  return base64.urlsafe_b64encode(json.dumps({"p": row.placed_at.isoformat(), "i": row.id}).encode()).decode()
def decode(cur):  d = json.loads(base64.urlsafe_b64decode(cur)); return d["p"], d["i"]` },
  quiz: [
    ['Why does OFFSET 100000 get slow?', ['The network is slower', 'The database reads and discards 100,000 rows first', 'JSON gets bigger'], 1, 'Offset cost grows linearly.'],
    ['Items are inserted at the top while a user pages with offset. What happens?', ['Nothing', 'Items repeat on later pages', 'The request fails'], 1, 'Positions shift; cursors avoid this.'],
    ['Which use case still suits offset pagination?', ['Infinite scroll feed', 'Small admin table where users jump to page 7', 'Nightly export of millions of rows'], 1, 'Random page access over modest data.'],
  ],
},

'bulk-operations': {
  min: 12,
  learn: ['Recognise when per-item calls become too chatty', 'Design batch create/update endpoints', 'Report per-item results with partial success', 'Choose between atomic and partial batches', 'Set batch size limits and timeouts', 'Make batches idempotent and safe to retry'],
  met: ['Requests per sync', 'Sync time', 'Failed items visible', 'Retry safe'],
  nodes: {
    pos: { x: 110, y: 240, l: 'Restaurant POS', i: 'code', w: 170, sub: '1,800 menu items' },
    api: { x: 420, y: 240, l: 'Menu API', i: 'server', w: 170 },
    db: { k: 'db', x: 700, y: 240, l: 'Menu DB', i: 'db', w: 150, h: 70 },
    res: { k: 'text', x: 450, y: 440, w: 700, l: 'RESULT', t: '1,800 × PATCH /v1/menu-items/{id}' },
    q: { x: 900, y: 240, l: 'Job queue', i: 'clock', w: 150 },
  },
  steps: [
    { tag: 'SETUP', n: 'Price update', h: 'Updating 1,800 prices, one request at a time',
      p: ['Every night a restaurant chain’s POS syncs prices for 1,800 menu items across its outlets. With a pure item-by-item API, that’s 1,800 `PATCH /v1/menu-items/{id}` calls. At 120 ms each over the internet, sequentially, it takes over 3.5 minutes per outlet, and the chain has 60 outlets.', 'Running them in parallel helps, until the POS hits the rate limit and half the calls fail with `429`, and some prices end up updated while others aren’t.', 'When clients routinely change many items together, a **bulk** (batch) endpoint is worth designing.'],
      c: ['key', 'Batch endpoints trade one request’s simplicity for far fewer round trips, but they need careful per-item error reporting.'],
      show: ['pos', 'api', 'db', 'res'], f: [['pos', 'api', 'bad', '1,800 PATCHes'], ['api', 'db', 'acc2']], m: ['!1,800', '!3.6 min', 'yes', 'yes'] },
    { tag: 'SOLUTION', n: 'Batch endpoint', h: 'A batch endpoint for the collection',
      p: ['Offer `POST /v1/menu-items/batch-update` (or `PATCH /v1/menu-items` with an array) accepting up to, say, 500 items: `{"items":[{"id":"mi_1","price":"240.00"},…]}`. The POS sends four requests instead of 1,800.', 'The server applies them efficiently, using one transaction or a bulk SQL statement per chunk, and returns a result for each item.', 'Naming varies: Google APIs use `:batchUpdate`, others use `/batch` or a `bulk` sub-resource. Choose one convention and document it with the size limit.'],
      c: ['tip', 'Set and document a maximum batch size (e.g. 500 items or 1 MB). Reject larger requests with `413` or `422`.'],
      o: { res: { t: 'POST /v1/menu-items/batch-update  {"items":[…500…]}  × 4' } }, f: [['pos', 'api', 'good', '4 requests'], ['api', 'db', 'good', 'bulk UPDATE']], d: ['- 1,800 requests', '+ 4 batches of ≤500'], m: ['+4', '+2.1 s', '?', '?'] },
    { tag: 'PROBLEM', n: 'Partial failure', h: 'Problem: item 731 is invalid',
      p: ['One item in the second batch has a price of `-20`, and another references a deleted menu item. What should the response be? If the whole batch returns `422`, the POS doesn’t know which items failed, and the 498 good updates were thrown away. If it returns `200`, the POS assumes everything worked.', 'A single status code can’t describe 500 separate outcomes. The response needs **per-item results**.', 'This is the core design question of every batch API.'],
      c: ['warn', 'Never let a batch return a bare `200` when some items failed. Clients will treat failures as successes.'],
      o: { res: { s: 'bad', t: 'item 731: price -20 · item 902: not found\nresponse: 200 OK ?  422 ?  which items?' } }, m: ['4', '2.1 s', '!no', '?'] },
    { tag: 'SOLUTION', n: 'Per-item results', h: 'Solution: per-item results',
      p: ['For partial-success batches, return a result for each item in the same order, each with its own status and error: `{"results":[{"id":"mi_1","status":200},{"id":"mi_731","status":422,"error":{"code":"min","field":"price"}},…]}`.', 'The overall HTTP status is then `200` (the batch was processed; look at results) and clients must check each item. Some APIs use `207 Multi-Status` for this; it’s a WebDAV code, so `200` with a clear results array is more common and better supported.', 'Include summary counts (`succeeded: 498, failed: 2`) so clients can quickly decide whether to dig in.'],
      c: ['key', 'Partial batches: HTTP 200 + per-item status, in request order, with error codes and a summary.'],
      o: { res: { s: 'good', t: '200 {"succeeded":498,"failed":2,\n "results":[{"id":"mi_1","status":200},…,\n  {"id":"mi_731","status":422,"error":{"code":"min","field":"price"}}]}' } }, f: [['api', 'pos', 'good', 'per-item results']], d: ['+ Per-item status and errors', '+ Summary counts'], m: ['4', '2.1 s', '+yes', '?'] },
    { tag: 'CONCEPT', n: 'Atomic option', h: 'Atomic batches: all or nothing',
      p: ['Some batches must be **atomic**: either every item applies or none do. Moving stock between two outlets, or replacing a menu where items reference each other, can’t be half-done.', 'For atomic batches, validate everything first, apply in one transaction, and on any failure return `422` (or `409`) with errors for the failing items and nothing changed. The client fixes the input and resends the whole batch.', 'Make the mode explicit: separate endpoints, or an `"atomic": true` option, documented clearly. Atomicity is harder to scale, so keep atomic batches small.'],
      c: ['tip', 'Choose per endpoint: partial (independent items, e.g. price updates) or atomic (interdependent items, e.g. a menu replacement). Never leave it ambiguous.'],
      table: [['', 'Partial batch', 'Atomic batch'], ['On one bad item', 'Others still apply', 'Nothing applies'], ['HTTP status', '200 + per-item results', '422 / 409 with item errors'], ['Client action', 'Retry only failed items', 'Fix and resend all'], ['Scale', 'Large batches OK', 'Keep small (one transaction)']],
      m: ['4', '2.1 s', 'yes', '?'] },
    { tag: 'PROBLEM', n: 'Retry a batch', h: 'Problem: the batch request timed out',
      p: ['The third batch times out. Did the server apply it? If the batch contains creates (`POST /v1/menu-items/batch-create`), blindly resending creates 500 duplicate dishes. Even updates can conflict if someone else changed the items in between.', 'Batches make the timeout question from module 2 much more expensive: one unknown outcome now covers hundreds of items.'],
      c: ['warn', 'A timed-out batch of creates is 500 potential duplicates. Batches need idempotency even more than single requests.'],
      o: { res: { s: 'bad', t: 'batch 3 → timeout · applied? partly? not at all?' } }, f: [['pos', 'api', 'bad', 'timeout']], m: ['4', '2.1 s', 'yes', '!no'] },
    { tag: 'SOLUTION', n: 'Idempotent batches', h: 'Solution: idempotency keys and client IDs',
      p: ['Send an `Idempotency-Key` header with each batch; a retry with the same key returns the stored result instead of re-applying. For creates, let each item carry a **client reference** (`"client_ref":"pos-item-8841"`) that’s unique per restaurant, so duplicates are detected item by item even across different batches.', 'Updates written as "set to value" (`price: "240.00"`) are naturally idempotent; avoid increments in batches.', 'The POS can now retry any batch safely, and retry just the failed items from a partial result.'],
      c: ['key', 'Idempotency-Key per batch + unique client reference per created item = safe retries at any granularity.'],
      o: { res: { s: 'good', t: 'POST …/batch-create  Idempotency-Key: 5c1…\n{"items":[{"client_ref":"pos-item-8841",…}]}\nretry → same results, 0 duplicates' } }, f: [['pos', 'api', 'good', 'retry, same key'], ['api', 'db', 'dim', 'no re-apply']], d: ['+ Idempotency-Key per batch', '+ client_ref per item'], m: ['4', '2.1 s', 'yes', '+yes'] },
    { tag: 'CASE', n: 'Huge imports', h: 'Case: a 200,000-row menu import',
      p: ['A new chain onboarding uploads 200,000 items from a spreadsheet. Even in batches of 500, that’s 400 requests, each holding a connection while the database works.', 'For imports this large, use an **asynchronous bulk job**: `POST /v1/menu-imports` with the file (or a URL to it) returns `202 Accepted` and `/v1/menu-imports/imp_7`. The client polls (or receives a webhook) for progress and a downloadable per-row error report.', 'That’s the long-running operation pattern, covered in the next lesson.'],
      c: ['tip', 'Synchronous batches for hundreds of items; asynchronous import jobs for tens of thousands.'],
      add: ['q'], o: { res: { s: 'acc', t: 'POST /v1/menu-imports → 202 /v1/menu-imports/imp_7\n{"status":"running","processed":84000,"failed":31}' } }, f: [['pos', 'api', 'acc2', 'upload'], ['api', 'q', 'acc2', 'job'], ['q', 'db', 'good', 'chunks']], m: ['1 + polls', 'async', 'yes', 'yes'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: bulk operations',
      table: [['Decision', 'Recommendation'], ['When', 'Clients routinely change many items together'], ['Size limit', 'Document a max (e.g. 500 items / 1 MB)'], ['Partial vs atomic', 'Explicit per endpoint'], ['Partial result', '200 + per-item status, errors, summary'], ['Retries', 'Idempotency-Key + client_ref per item'], ['Very large', 'Async import job (202 + status resource)']],
      c: ['key', 'Batching saves round trips; per-item results and idempotency make it trustworthy.'],
      o: { res: { s: 'good', t: '4 batches · per-item results · safe retries · async for huge imports' } }, f: [['pos', 'api', 'good'], ['api', 'db', 'good']], m: ['+4', '+2.1 s', '+yes', '+yes'] },
  ],
  code: { title: 'FASTAPI', src: `class PriceUpdate(BaseModel):
    id: str
    price: Decimal

class BatchIn(BaseModel):
    items: conlist(PriceUpdate, min_length=1, max_length=500)

@app.post("/v1/menu-items/batch-update")
def batch_update(body: BatchIn, idem_key: str = Header(alias="Idempotency-Key")):
    if (saved := idem.get(idem_key)): return saved               # retry → same result
    results = []
    for it in body.items:
        try:
            menu.set_price(it.id, it.price)                        # 'set', not increment
            results.append({"id": it.id, "status": 200})
        except NotFound:
            results.append({"id": it.id, "status": 404, "error": {"code": "not_found"}})
        except ValidationError as e:
            results.append({"id": it.id, "status": 422, "error": e.to_dict()})
    out = {"succeeded": sum(r["status"] == 200 for r in results),
           "failed": sum(r["status"] != 200 for r in results), "results": results}
    idem.put(idem_key, out, ttl=86400)
    return out` },
  quiz: [
    ['A partial batch has 2 invalid items out of 500. Best response?', ['422 for the whole batch', '200 with per-item results showing the 2 failures', '200 with no details'], 1, 'Partial batches need per-item outcomes.'],
    ['When should a batch be atomic?', ['Always', 'When items depend on each other and half-applied would be invalid', 'Never'], 1, 'E.g. stock moves or interdependent menu replacements.'],
    ['How do you make a batch of creates safe to retry?', ['Retry faster', 'Idempotency-Key per batch and a unique client reference per item', 'Use GET'], 1, 'Detect duplicates at batch and item level.'],
  ],
},

'long-running': {
  min: 13,
  learn: ['Recognise work too slow for a synchronous request', 'Return 202 Accepted with a job (operation) resource', 'Design job status: states, progress, result, errors', 'Choose between polling, webhooks and push for completion', 'Support cancellation and expiry of jobs', 'Make job creation idempotent'],
  met: ['Request duration', 'Gateway timeouts', 'Client knows status', 'Server threads held'],
  nodes: {
    app: { x: 110, y: 240, l: 'Restaurant dashboard', i: 'chat', w: 190, sub: '"Export GST report"' },
    api: { x: 400, y: 240, l: 'Reports API', i: 'server', w: 170 },
    job: { x: 640, y: 120, l: 'Job resource', i: 'clock', w: 200, sub: '/v1/report-jobs/rj_77' },
    wk: { x: 640, y: 360, l: 'Worker', i: 'gear', w: 170, sub: 'builds report' },
    store: { k: 'db', x: 880, y: 240, l: 'File store', i: 'db', w: 150, h: 70 },
    st: { k: 'text', x: 430, y: 470, w: 640, l: 'STATUS', t: 'POST /v1/reports … (waiting 3 min)' },
  },
  steps: [
    { tag: 'SETUP', n: 'Slow request', h: 'A report that takes three minutes',
      p: ['Restaurants can download a GST tax report for a quarter. Building it means scanning 90,000 orders, computing tax per item, and rendering a PDF. It takes about three minutes.', 'The first implementation does all of that inside `POST /v1/reports`. The client waits with an open connection. But the API gateway times out requests at 30 seconds, the mobile network drops connections after 60, and each waiting request ties up a server worker.', 'Some work simply doesn’t fit the request/response cycle. We need a pattern for **long-running operations**.'],
      c: ['key', 'If work can take longer than a few seconds, don’t make the client hold the connection. Accept it, return immediately, and let the client check back.'],
      show: ['app', 'api', 'st'], o: { api: { s: 'bad', badge: 'BUSY 3 min' }, st: { s: 'bad' } }, f: [['app', 'api', 'bad', 'waiting…']], m: ['!180 s', '!yes', '!no', '!1 per report'] },
    { tag: 'PROBLEM', n: 'Timeouts', h: 'Problem: timeouts and retries pile up',
      p: ['At 30 seconds the gateway returns `504 Gateway Timeout`, but the server keeps building the report. The user taps "Export" again, starting a second three-minute build. At quarter-end, hundreds of restaurants do this at once; all server workers are busy building duplicate reports and the rest of the API slows down.', 'The client never learns whether its report was built, and there’s no URL where it could find it.'],
      c: ['warn', 'A timeout doesn’t stop server-side work. Retries of slow synchronous requests multiply the load exactly when you’re busiest.'],
      o: { st: { t: '504 Gateway Timeout · user retries · 2nd build starts · workers exhausted' }, api: { badge: 'x3 BUILDS' } }, f: [['app', 'api', 'bad', 'retry']], m: ['180 s', '!yes ×3', 'no', '!3 per report'] },
    { tag: 'SOLUTION', n: '202 + job', h: 'Solution: 202 Accepted and a job resource',
      p: ['`POST /v1/report-jobs {"type":"gst","quarter":"2026-Q3"}` validates the request, creates a **job** record, puts the work on a queue, and immediately returns `202 Accepted` with `Location: /v1/report-jobs/rj_77` and the job’s current state.', 'A **worker** process picks the job off the queue and builds the report in the background, updating the job record as it goes. The API server’s request finished in 80 ms.', 'The job is a normal resource: the client can `GET` it, list its jobs, and later cancel it.'],
      c: ['key', '`202 Accepted` = "I’ve accepted the work, it isn’t done yet". Always include where to check: `Location` and a link in the body.'],
      add: ['job', 'wk'], o: { api: { s: 'good', badge: null }, job: { s: 'acc' }, st: { s: 'good', t: '202 Accepted  Location: /v1/report-jobs/rj_77\n{"id":"rj_77","status":"queued"}' } }, f: [['app', 'api', 'good', 'POST'], ['api', 'job', 'acc2', 'create'], ['job', 'wk', 'acc2', 'queue']], d: ['+ 202 + Location', '+ Job resource', '+ Background worker'], m: ['+0.08 s', '+no', 'yes', '+0'] },
    { tag: 'CONCEPT', n: 'Job states', h: 'Designing the job representation',
      p: ['A job moves through clear states: `queued` → `running` → `succeeded` | `failed` | `cancelled`. Include `created_at`, `started_at`, `finished_at`, and **progress** where it’s meaningful (`"progress":0.62` or `"processed":56000,"total":90000`).', 'On success, link to the **result**: `"result":{"href":"/v1/reports/rep_301"}` or a time-limited download URL. On failure, include a Problem-Details style `error` explaining what went wrong and whether retrying could help.', 'Keep finished jobs available for a documented period (say 7 days), then expire them.'],
      c: ['tip', 'Make terminal states explicit. Clients should stop polling on `succeeded`, `failed` or `cancelled`, never on a timer alone.'],
      o: { job: { s: 'acc', sub: 'running · 62%' }, wk: { s: 'acc' }, st: { s: '', t: '{"id":"rj_77","status":"running","progress":0.62,\n "created_at":"…","started_at":"…",\n "links":{"self":"/v1/report-jobs/rj_77","cancel":"…/cancellation"}}' } }, f: [['wk', 'job', 'acc2', 'progress'], ['app', 'job', 'acc2', 'GET']], m: ['0.08 s', 'no', '+yes', '0'] },
    { tag: 'SOLUTION', n: 'Polling', h: 'Completion option 1: polling',
      p: ['The simplest client loop: `GET /v1/report-jobs/rj_77` every few seconds until a terminal state. The server can guide the pace with a `Retry-After: 5` header on in-progress responses.', 'Polling is easy to implement and works through every firewall. Its cost is wasted requests while nothing changes; ETags (module 9) make each poll cheap with `304 Not Modified`, and exponential backoff (2 s, 4 s, 8 s… capped) reduces volume for long jobs.', 'For a three-minute report, polling every 5–10 seconds is perfectly reasonable.'],
      c: ['tip', 'Send `Retry-After` on job status responses so clients poll at the rate you want, not as fast as they can.'],
      o: { st: { t: 'GET /v1/report-jobs/rj_77 → 200 running 62%  Retry-After: 5\n… → 200 succeeded  result: /v1/reports/rep_301' } }, f: [['app', 'job', 'acc2', 'poll every 5 s'], ['wk', 'store', 'good', 'PDF']], add: ['store'], d: ['+ Polling with Retry-After'], m: ['0.08 s', 'no', 'yes', '0'] },
    { tag: 'SOLUTION', n: 'Webhooks & push', h: 'Completion option 2: webhooks or push',
      p: ['For server-to-server clients, **webhooks** avoid polling: the client registers a callback URL (or passes one when creating the job) and the API sends `POST https://partner.example/hooks {"type":"report_job.succeeded","job":"rj_77"}` when done. Webhooks need signing, retries and idempotent handling (module 11).', 'For apps, a push notification or a WebSocket/SSE message can tell the user "your report is ready". The notification should carry only the job ID; the client then `GET`s the job for authoritative state.', 'Offer polling always (it’s the fallback when a webhook is missed), and webhooks or push as an optimisation.'],
      c: ['key', 'Webhooks and push are optimisations. The job resource remains the source of truth, so polling must always work.'],
      o: { job: { s: 'good', sub: 'succeeded' }, wk: { s: '' }, st: { s: 'good', t: 'webhook → POST partner /hooks {"type":"report_job.succeeded","job":"rj_77"}\nclient → GET /v1/report-jobs/rj_77 (authoritative)' } }, f: [['job', 'app', 'good', 'webhook / push'], ['app', 'job', 'acc2', 'GET to confirm']], m: ['0.08 s', 'no', 'yes', '0'] },
    { tag: 'CONCEPT', n: 'Cancel & expire', h: 'Cancellation, failure and expiry',
      p: ['Users change their minds. `POST /v1/report-jobs/rj_77/cancellation` (or `DELETE` on the job, if you treat it that way) asks the worker to stop; the job moves to `cancelled`. Cancellation is often best-effort: if the job already finished, return `409` with the final state.', 'Workers crash. Use a queue with acknowledgements and retries, mark jobs `failed` after a maximum number of attempts, and record why. A job stuck in `running` for an hour should be detected by a watchdog, not discovered by a customer.', 'Results and jobs expire. Document the retention, return `410 Gone` for expired results, and make result download URLs short-lived.'],
      c: ['warn', 'Monitor job age by state. "Running for 3 hours" is a silent failure unless something alerts on it.'],
      table: [['State', 'Meaning', 'Client action'], ['queued', 'Waiting for a worker', 'Poll later'], ['running', 'In progress (+ progress)', 'Poll later / show %'], ['succeeded', 'Done; result link', 'Fetch result, stop polling'], ['failed', 'Error details', 'Show error / retry job'], ['cancelled', 'Stopped by request', 'Stop polling']],
      m: ['0.08 s', 'no', 'yes', '0'] },
    { tag: 'CASE', n: 'Quarter end', h: 'Case: quarter-end with idempotent jobs',
      p: ['At quarter-end, 4,000 restaurants request reports within an hour. Jobs queue up and workers autoscale on queue depth; the API itself stays fast because it only creates job records.', 'Impatient users still tap twice, so job creation accepts an `Idempotency-Key` (and the server also de-duplicates identical pending requests: same restaurant, type and quarter returns the existing job). Duplicate builds drop to zero.', 'The dashboard shows a progress bar from the job resource and a download button when the `result` link appears.'],
      c: ['tip', 'De-duplicate identical pending jobs on the server, and accept Idempotency-Key on job creation.'],
      o: { app: { l: '4,000 restaurants', sub: 'quarter end' }, wk: { s: 'good', l: 'Workers ×20', sub: 'autoscaled on queue' }, st: { s: 'good', t: 'same request while pending → 202 with existing /v1/report-jobs/rj_77' } }, f: [['app', 'api', 'good', '4,000 POSTs'], ['api', 'job', 'acc2'], ['job', 'wk', 'acc2', 'queue'], ['wk', 'store', 'good']], m: ['0.08 s', 'no', 'yes', '+0'] },
    { tag: 'RECAP', n: 'Recap', h: 'Recap: long-running operations',
      table: [['Element', 'Practice'], ['Start', 'POST → 202 Accepted + Location to job'], ['Job resource', 'status, progress, timestamps, result / error'], ['Completion', 'Polling with Retry-After; webhooks/push optional'], ['Control', 'Cancellation sub-resource; 409 if finished'], ['Safety', 'Idempotency-Key; de-duplicate pending jobs'], ['Ops', 'Queue + workers, retries, watchdog, expiry (410)']],
      c: ['key', 'Turn slow work into a resource the client can watch, rather than a connection it has to hold.'],
      o: { app: { l: 'Restaurant dashboard', sub: '"Export GST report"' }, job: { s: 'good' }, wk: { s: 'good', l: 'Worker', sub: 'builds report' }, st: { s: 'good', t: '202 → poll job → succeeded → download result' } }, f: [['app', 'api', 'good'], ['api', 'job', 'acc2'], ['job', 'wk', 'acc2'], ['wk', 'store', 'good'], ['app', 'job', 'acc2']], m: ['+0.08 s', '+no', '+yes', '+0'] },
  ],
  code: { title: 'FASTAPI', src: `@app.post("/v1/report-jobs", status_code=202)
def create_job(body: ReportJobIn, response: Response, user=Depends(current_user),
               idem_key: str | None = Header(None, alias="Idempotency-Key")):
    job = jobs.find_pending(user.restaurant_id, body) or jobs.create(user, body, idem_key)
    queue.enqueue("build_report", job.id)                     # worker does the slow part
    response.headers["Location"] = f"/v1/report-jobs/{job.id}"
    return job.to_out()

@app.get("/v1/report-jobs/{jid}")
def get_job(jid: str, response: Response, user=Depends(current_user)):
    job = jobs.get_for(user, jid)
    if job.status in ("queued", "running"):
        response.headers["Retry-After"] = "5"
    return job.to_out()       # {"status": "...", "progress": 0.62, "result": {"href": ...}}` },
  quiz: [
    ['What should POST return when it starts a three-minute job?', ['200 after three minutes', '202 Accepted with a Location to a job resource', '504'], 1, 'Accept the work and point to where status lives.'],
    ['Why should polling still work when you also send webhooks?', ['Webhooks are slower', 'Webhooks can be missed; the job resource is the source of truth', 'It doesn’t need to'], 1, 'Push is an optimisation.'],
    ['Which header helps clients pace their polling?', ['Retry-After', 'Vary', 'Content-Length'], 0, 'Tell clients when to check back.'],
  ],
},
};
