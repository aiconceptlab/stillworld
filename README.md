# Stillworld

*Every world hides a story.*

A point-and-click adventure generator from AI Concept Lab. Light a hilltop beacon, answer a midnight telephone or save a royal duck from his own lunch decree. Explore by mouse, touch or keyboard. Each game runs locally after creation.

![The Last Ember and the three genre choices](docs/library.jpg)

## Start playing

Install **Node.js 24 LTS** and use a current desktop browser. This build was checked with Node 24.10 on Windows and Chromium.

```sh
npm ci
npm run dev
```

Open [the local library](http://127.0.0.1:3217). The first command installs locked dependencies. The second builds the interface and starts the local server. After that, use `npm start` until you change the source. Stop with Ctrl+C.

| Choose | What happens | Provider cost |
| --- | --- | --- |
| Play trial | Explore the fixed story *The Last Ember*. The trial remains available under My adventures. | Free |
| New Game → Generate & play | Build a new campaign on your device. Choose epic fantasy, horror or comedy. | Free |
| New Game → Generate with AI | Write a custom premise, generate a new story and three new illustrations with your keys, then approve the result in Creator studio. | Metered |
| Creator studio → Prepared copy | Edit one of three complete stories, adjust hotspots and test the publication steps. | Free |

**One-file edition.** Run `npm run portable` to create `Stillworld.html`. Open the file directly in desktop Chrome or Edge. It contains the free game, fonts and nine illustrations. Studio requires the local server. Keep the file in the same location and browser profile if you want to resume. Some browsers restrict storage for local files. The server and file editions have separate saves.

## How to play

- Select an object in a painting or use **Explore** for the same actions in a list. Tab through controls, press Enter to select and Escape to dismiss a dialog or put away an item.
- Read the response and choose an action. To use something, select it in the inventory, then choose a target. You can revisit rooms. A wrong guess is safe.
- Open **Journal** for discovered clues. Ask for a hint repeatedly to move from a gentle nudge to a specific action. Relaxed mode reveals the targets and gives direct help.
- Use **Library** to switch games. Continue restores the existing story, items, clues and progress. Replay and Restart reset that story after confirmation. **New Game** creates another adventure and keeps the previous one.
- Enable ambience or reduce motion from the header. Reduced motion also follows the browser preference on first use.

![A clue in the Warden’s Study, with object markers enabled](docs/trial.jpg)

### What changes each time?

The free generator draws a new random seed, builds a case from authored story fragments and assigns event roles to the visible objects. The opening location, characters, two tools, clue chain, lock order, cipher and answer can change. One route needs an early cipher. Another allows you to collect two tools independently. Sometimes the same location is a lock in one story and a clue in another. The code checks recent routes and prevents a back-to-back repeat of the premise, opening object, first item and answer in that genre.

The free generator shares nine paintings, three maps and a finite set of story elements. Familiar elements can recur. A complete copy of each generated adventure is saved locally. Gameplay has no random rolls, network inference or token costs. If you want new illustrations and prose, use the AI option.

## Your own keys

Each installation uses its owner's accounts. The project includes no shared account, free credits or hosted key service. Most people can skip this entire section.

1. Get a [Gemini API key](https://aistudio.google.com/api-keys) and a [fal.ai API key](https://fal.ai/dashboard/keys) with permission to call the selected models. Check billing in both dashboards.
2. Copy `.env.example` to `.env.local` in the project root. On Windows use `Copy-Item .env.example .env.local`. On macOS or Linux use `cp .env.example .env.local`. Keep an existing private file if you already have one.
3. Enter **your own** values for `GEMINI_API_KEY` and `FAL_KEY` in that private file. The server also recognises `ACTIVITY_GEMINI_API_KEY` and `ACTIVITY_FAL_KEY` when the primary names are empty. Copy only the key value, without a trailing slash. Never put keys in a chat, a client bundle or a commit.
4. Verify the models and set conservative reservations per call. Check [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing), [fal generation](https://fal.ai/models/fal-ai/nano-banana-2) and [fal editing](https://fal.ai/models/fal-ai/nano-banana-2/edit) before use. The example reserves $0.12 per Gemini call and $0.10 per image. Five calls and three images reserve $0.90. Prices can change. Check provider dashboards for actual charges.
5. Restart the server. Select **New Game → Generate with AI → Check connections**. This requests model metadata only. It cannot establish that you have sufficient credits for inference. If you see 401 or 403, check the key, model permissions and account, then restart.
6. Choose a genre and optionally supply a premise. For example, try “A clockmaker on a floating island needs to mend the sunrise before the last ferry leaves.” Read the estimate, select a cap and explicitly confirm. A single job can reserve at most $1.50, 8 image calls and 20 Gemini calls. A lower cap can prevent a repair. A reservation is an application estimate. Set billing limits with the providers too.
7. Follow the stage, task count and reservation ledger. Return to the same draft after a restart. Cancel stops new steps and requests cancellation of queued art where possible. Work already submitted may be billed. Resume polls a known image request again. An uncertain submission is blocked to avoid duplicate charges.
8. Inspect the art in all three rooms. Select a numbered object, redraw its bounds when necessary and confirm only visible objects. Review text, hints and the ending. Save, preview, validate, inspect the winning route and approve the locked edition. **Publish to local library** affects this installation alone. If a necessary object is missing, regenerate the room within budget or leave the draft unpublished.

### Scope and privacy

This is an English, single-operator prototype. Three rooms, fourteen interactive objects, three inventory items, three objectives and an ending form each adventure. Playtime depends on the player. There is no shared online service, combat, live dialogue generation or account sync. Several narrative and visual combinations still need human judgement.

The server listens on loopback. Keep it private. There is no multi-user authentication. Prompts, provider results, local editions and generated assets remain under `.data/` until you remove them. Browser storage holds campaigns, settings and saves. Back up these locations if you want to keep them. The optional generator sends story material and images to the chosen providers. Review [Gemini terms](https://ai.google.dev/gemini-api/terms) and [fal privacy](https://fal.ai/privacy) before sending anything sensitive. Use original fictional premises.

See [BUILD.md](BUILD.md) for checks, architecture, example solutions and evidence. Code is distributed under the [MIT licence](LICENSE). Prepared illustrations are original AI-assisted artwork included for this project. The font packages contain their own Open Font Licences. The standalone player embeds its third-party notices.
