# Side Eye: notes for the coding agent

A one-minute booth game in plain HTML and JavaScript. No libraries, no build step, no network requests.

- `js/engine.js` holds the rules. It must stay free of drawing, clocks and storage. Any rule change needs a test in `tests/engine.test.mjs`.
- `js/draw.js` draws everything in code. Do not add image, font or sound files.
- `js/main.js` holds the screens and input. `js/board.js` holds the daily scoreboard.
- If you add a file, add it to the list in `sw.js`, or the game breaks offline.
- Respect `prefers-reduced-motion`. Everything must work with mouse, touch and keys 1 to 5.
- All names, artwork and sounds must be original. Nothing from Riot Games, Cloud9 or JetBrains.
- Keep words on screen short and plain.
- Run `npm test` before finishing. Every test must pass.
