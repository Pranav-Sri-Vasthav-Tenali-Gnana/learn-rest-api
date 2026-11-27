# Build plan & resume notes

Static site, no build step, no backend. Hosted on GitHub Pages from `main` (root).
Preview locally: `node tools/serve.mjs 5179` → http://localhost:5179

## Architecture
- `index.html`, `css/style.css`
- `js/course.js`: syllabus (tracks → modules → lessons; see Status)
- `js/app.js`: router (`#/<lessonId>/<step>`, `#/cheatsheets/<mid>`, `#/playground/<tool>`, `#/lab`), sidebar, lesson player, progress (localStorage), search (Ctrl K), keyboard (← → R Space)
- `js/scene.js`: SVG diagram engine (nodes persist and animate between steps; flows are animated dots)
- `js/lessons/mXX.js`: lesson content, `export default { '<lessonId>': {...} }`. A lesson missing here shows a "being written" stub.
- `js/playground.js` (tokenizer, sampling, chunking + retrieval sim), `js/lab.js` (RAG pipeline builder with simulated scores + LangChain export)
- Cheatsheets are generated from each lesson's callouts (or a `cheat: []` array).

## Lesson schema (see js/lessons/m04.js `rag-pipeline` for the reference example)
```
{ min, learn:[5 items], met:[metric labels],
  nodes:{ id:{ x,y (centre, canvas 1000x520), l label, sub, i icon, k kind(box|db|doc|user|chips|text|plot), w,h, p pill, v meter%, badge, s state(hot|bad|good|acc|acc2|dim) } },
  steps:[ { tag: SETUP|PROBLEM|SOLUTION|TRADE-OFF|CASE|CONCEPT|BRIDGE|RECAP, n short name, h title, p:[paras], c:[key|warn|tip, text],
            d:['+ added','- removed/bad','~ changed'], m:[metric values, '!' bad, '+' good],
            show:[ids] | add:[ids] | hide:[ids], o:{ id:{overrides} }, f:[[from,to,kind(good|bad|acc2|dim),label]],
            table:[[header...],[row...]], notes:[] } ],   // show/o/f/m inherit from previous steps
  code:{title,src}, quiz:[[q,[opts],answerIdx,why]] }
```
Text supports **bold**, `code`, *italic*.

## Status
REST API course (sister of learn-ai-engineering). 77 lessons, 16 modules (see js/course.js).
Run `node tools/check.mjs` to list missing lessons per module.
- [x] m01-m06
- [x] m07-m08 written (compact, 4-6 steps)
- [x] m09-m13 detailed
- [ ] m14-m16 lesson files: DETAILED, 8-11 steps each like learn-ai-engineering js/lessons/m04.js rag-pipeline (user asked for detailed lessons, 27 Nov)
- [ ] Expand m01-m08 lessons to 8-11 detailed steps each (user request)
- [ ] js/playground.js (HTTP request simulator, status-code explorer) and js/lab.js (API design lab)
- [ ] README, live URL checked: https://pranav-sri-vasthav-tenali-gnana.github.io/learn-rest-api/
