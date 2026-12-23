# Side Eye

A one-minute booth game about a skill every team game needs: looking at the map before you click.

Raccoons are raiding the snack shop through the pipes. A small map in the corner shows who is coming and which window they will reach. Click the raccoons. Leave the cats.

## Why the map

Most aim games train the hand. In team games, many players are slow because they did not see it coming, not because their hand is slow. Side Eye lets you win by looking early.

It also measures it. Five raccoons in every round never show on the map. At the end the game compares your middle reaction time with the map and without it, and tells you the difference. If a round has too few catches to compare, it says nothing.

## Run it

It is plain HTML and JavaScript with nothing to install or build.

```bash
python3 -m http.server 8095
```

Open http://localhost:8095. Tests need Node 20 or later:

```bash
npm test
```

## At a booth

- **Two screens.** Open `board.html` in a second window of the same browser and put it on the other monitor. It shows today's top ten and updates on its own.
- **No Wi-Fi.** After the first visit the game and the scoreboard work with no connection.
- **Next player.** A score screen left alone for 25 seconds goes back to the start.
- **Demo.** After 12 seconds without input, a self-playing round shows the game to passers-by; any input returns to the start.
- **Fair for a line of people.** Every round has the same visitors, the same speeds and the same length. Only the order and the windows change, so watching the person in front does not help.
- **Mouse, touch or keys 1 to 5.** Only three letters and a score are kept, on that computer.
- **Clear the scores.** Shift + Delete on the start screen. The board also starts fresh each day.

## Rules of the round

| | |
|---|---|
| Raccoon | 100 points, plus up to 100 for speed, times your multiplier |
| Multiplier | Goes up every 5 in a row, to 4 |
| Cat left alone | 50 points |
| Cat clicked | Lose 150 and your run |
| Clicking an empty window | Lose your run, and clicks are blocked for 0.3 seconds |

## Code

| File | What it holds |
|---|---|
| `js/engine.js` | The rules. No drawing and no clock, so all of it is tested |
| `js/board.js` | The daily scoreboard |
| `js/draw.js` | All artwork, drawn in code |
| `js/sound.js` | All sounds, made in code |
| `js/main.js` | Screens and input |
| `js/demo.js` | The self-playing demo's decisions and pointer path |

## How it was built

The game was written with Claude Code. The self-playing demo was written with Junie, the coding agent from JetBrains. The full story is in [AI_SHOWCASE.md](AI_SHOWCASE.md).

All artwork, sounds and names are original. MIT licence.
