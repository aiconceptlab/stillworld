# Building and verifying Stillworld

## Reproduce the build

Use Node.js 24 LTS. The application uses Node's built-in SQLite module. Some Node releases print an experimental SQLite notice. The browser build uses Vite, React and TypeScript. A small Node service owns SQLite, validation and metered requests. This keeps local installation to one process and one origin.

```sh
npm ci
npm run portable
npm test
npm run check
npx playwright install chromium
npm run ui
npm audit
npm start
```

Open [the library](http://127.0.0.1:3217). The portable command includes the type check and production build. For an ordinary rebuild use `npm run build`. The browser suite uses the portable file plus a temporary studio on port 3221. It does not need keys or contact generation services. The tests use isolated databases. No sample import is necessary.

To reproduce the larger sweep in PowerShell, run `$env:CAMPAIGNS_PER_GENRE='350'` followed by `npm run check`. In a POSIX shell use `CAMPAIGNS_PER_GENRE=350 npm run check`. The default is 50 per genre.

## How a campaign works

- `domain/campaign.ts` draws a UUID for each free game, seeds a reproducible shuffle, arranges the clue, item and exit events and tests for a solution. It compares recent campaigns, then saves the entire graph and image references in IndexedDB. A recent route is a sequence of object assignments, excluding fixed exits. A new combination can reuse a previous title or scene. The library stores each campaign ID separately.
- `domain/schema.ts` defines versioned data using Zod. `domain/game.ts` evaluates only a fixed vocabulary of checks and effects. The player, hint system and solver share the same reducer. The player saves after each successful step. A wrong item, an inaccessible room or a duplicate reward leaves the previous state intact.
- The solver explores all legal transitions from the start state. It hashes sorted sets and ignores revision counts and text. A reverse pass starts at valid endings and rejects any reachable state with no path to a win. The search stops inconclusively at 20,000 states or a depth of 100. Only a complete successful proof can be published. This verifies logical reachability. It cannot judge puzzle fairness, prose or illustration quality.
- The optional live mode uses [Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output) for an original story, lore, objects, clues and ending. A separate critique checks safety and continuity. The compiler translates a three-room grammar into typed interactions. It never runs generated scripts. Different genres add different clue prerequisites. A creative seed changes the brief. The underlying live puzzle grammar stays bounded.
- Art requests use [fal text to image](https://fal.ai/models/fal-ai/nano-banana-2/api), then [reference edits](https://fal.ai/models/fal-ai/nano-banana-2/edit/api) for the next rooms. The local service verifies the download domain, image type, size and aspect, normalises to WebP and stores by SHA-256. [Gemini image understanding](https://ai.google.dev/gemini-api/docs/image-understanding) reads the final bytes and returns boxes in top, left, bottom, right order on a 0–1000 grid. The compiler converts to left, top, right, bottom fractions. A new image gets new geometry and requires review.
- `server/worker.ts` checkpoints each stage. The [fal queue](https://fal.ai/docs/documentation/model-apis/inference/queue) request ID stays attached until the asset is safely stored. On recovery a known request is polled again. Unknown submissions do not auto-repeat. The original cap includes failed attempts. Resumes require a remaining-cost check, explicit confirmation and at most two retries per stage. Changing the model or reservation settings mid-job prevents resumption. A clean local game remains available after failure.
- `server/main.ts` supports same-origin studio operations over loopback. Writes require JSON and the studio header. Commands use request identity and draft revision checks. Validated editions are inserted as immutable rows in a transaction. The server requires a new draft for subsequent changes. Use one process per data directory. Before moving a library, stop the server and copy the whole data directory. Do not copy personal keys with it.
- `fixtures/` contains three authored stories, object regions and the metadata for the nine prepared images in `public/art/`. Those illustrations were generated for this project. The new AI test jobs and local credentials are excluded from source.

## Evidence from 14 December 2026

**22 automated logic and service tests** plus **9 Chromium tests**. Coverage includes unreachable objectives, optional traps, duplicate takes, bad item use, stale saves, geometry, invalid responses, rate limits, timeouts, cancellation, retained image request IDs, uncertain charges, interrupted polling, insufficient budget, editor preview and publication, keyboard navigation and offline play. The browser suite exercises 1440 × 900, 768 × 1024 and 390 × 844 layouts. Automated browser viewports do not replace physical device tests.

| Local generator | Campaigns solved | Distinct object routes within genre | Distinct ciphers | Reachable states |
| --- | ---: | ---: | ---: | ---: |
| Epic fantasy | 350 | 349 | 350 | 22,480 |
| Horror | 350 | 349 | 350 | 22,432 |
| Comedy | 350 | 347 | 350 | 22,384 |

All 1,050 seeded cases passed the reverse reachability check and replayed the winning trace. Routes can recur over many games. The trial, the horror story and the comedy story also passed, with 512, 424 and 352 reachable states respectively.

### Live tests

| Genre | Generated story | Checked states | Shortest solution | Approximate provider time |
| --- | --- | ---: | ---: | ---: |
| Fantasy | Bloom Before the Drift | 512 | 9 actions | 96 s |
| Horror | The Copper Tide Express | 424 | 10 actions | 75 s |
| Comedy | Mayor Panda’s Onion Crisis | 352 | 10 actions | 86 s |

The first horror attempt stopped on malformed story data before illustration. Its reservation was $0.12. We reduced the model's reasoning setting to leave more room for structured output and tested a shorter premise. The replacement and the other two successful runs each reserved $0.90. Total reserved across four attempts was $2.82. This is a conservative application estimate. Actual charges are in the provider accounts. Timings sum successful request durations and exclude editing and review.

All nine live rooms were visually inspected against 42 proposed object regions. Several overlapping boxes and clues needed correction. For example, a bell case hid a flask that was not visible, and the story needed to distinguish a hanging lantern from desk lamps. The bakery artwork includes unwanted lettering. All three amended drafts passed validation and reached their endings through actual browser controls, including after server restart. They remain local review drafts. Approval by a human operator, independent first-time player testing and real-device testing remain open. No completion-rate or playtime claim has been established.

### Sample solutions

<details><summary>The Last Ember</summary>

Inspect the journal, open the drawer, take the stairs, use the seal on the sun gate, read the stone inscription, take the ember from the altar, climb to the summit, point the brass dial east and use the ember on the beacon bowl. Look under the banner for a bonus.

</details>

<details><summary>The Silent Inn</summary>

Read the guest ledger, ring the service bell, get the locker key, go downstairs, open the locker with the key, check the chart, retrieve the recording, go to the wireless room, tune to 640 and play the recording on the tape machine.

</details>

<details><summary>The Royal Spoon</summary>

Read the recipe, ask Chef for a pass, visit the treasury, stamp the pass at the cabinet, read the portrait plaque, take the spoon, enter the hall, sound the gong, introduce the Duchess of Soup and serve her in the tureen.

</details>

## Optional GitHub checks

The workflow template is in [docs/github-checks.yml](docs/github-checks.yml). A repository owner with workflow access can place it under the repository’s .github/workflows directory to run the same checks on pushes and pull requests. The checks use no provider keys.
