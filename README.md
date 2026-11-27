# Endpoint: learn REST APIs, one request at a time

An interactive, step-by-step course on REST APIs: HTTP foundations, REST design, requests and errors, versioning, authentication and API security, performance and caching, reliability (idempotency, retries, rate limiting, webhooks), building APIs (FastAPI and Express), OpenAPI and docs, testing and observability, gateways and deployment, GraphQL / gRPC / real-time, and six complete API design capstones.

**Live site:** https://pranav-sri-vasthav-tenali-gnana.github.io/learn-rest-api/

## What's inside
- **77 lessons in 16 modules**, grouped into tracks: Foundations · REST Design · Security · Performance & Reliability · Building & Operating · Beyond REST · Capstone.
- Each lesson is an animated step-by-step story (setup → problem → solution → trade-off → recap) with a diagram, live metrics, "what changed", a recap table, a quiz, and often a "Build it" code tab (curl, FastAPI, Express, SQL, OpenAPI, k6…).
- **Playground:** an in-browser mock Orders API to practise requests (auth, validation, idempotency keys, ETags, 304/409/412/422/429) and a status-code explorer.
- **API Design Lab:** choose design decisions and get a review score, specific findings and the OpenAPI they imply.
- **Cheatsheets:** one page per module, generated from the lessons.
- Progress is saved in your browser. No account, no backend.

## Run locally
```
node tools/serve.mjs 5180     # then open http://localhost:5180
node tools/check.mjs          # validate lesson data
```
Sister project: [learn-ai-engineering](https://github.com/Pranav-Sri-Vasthav-Tenali-Gnana/learn-ai-engineering).
