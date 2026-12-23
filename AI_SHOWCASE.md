# How AI built Side Eye

I didn't type this game by hand. Two AI coding agents wrote it, and this page says which did what.

| Part | Built with |
|---|---|
| Rules, artwork, sounds, screens, scoreboard | Claude Code |
| The self-playing demo, its tests and its fixes | Junie CLI, by JetBrains (free Junie Lite model) |
| Review and browser tests of the demo | Claude Code |

## The problem Junie solved

At an event, nobody walks up to a still start screen. The game had to show itself when nobody was playing.

That sounds small, but it can go wrong in many ways. The demo must use the real rules, never save a score, never make noise, and never let the click that stops it press Play by accident.

## How it went

**1. A short rulebook.** `.junie/AGENTS.md` told Junie what must stay true: rules live in one file with no drawing, no asset files, new files go in the offline list, every test must pass.

**2. A task that said why.** It explained the empty booth first, then listed six behaviours. It also asked for the demo player's decisions to be plain functions, so they could be tested without a screen.

**3. Junie wrote tests first.** It checked 150 different rounds: catch most raccoons, never click a cat, same seed gives the same result. Then it wrote the code until they passed.

**4. Passing tests were not enough.** A review of the first version found three things the tests missed:

- The pointer jumped from the window back to the map in a single frame.
- It reacted to surprise raccoons in 10 to 50 milliseconds. People need 200 or more.
- On a slow touch screen, the tap that ends the demo could have pressed Play.

**5. The review became new tests.** Junie fixed all three. It moved the pointer's path into its own tested function, then checked it every 16 milliseconds across 80 full rounds.

**6. A check in a real browser.** Real clicks, taps and key presses, aimed at the exact spot where Play appears. All 17 checks passed.

## What I would tell another developer

Say why, not only what. "People should understand the game from a few metres away" led to better choices than a list of features.

Then watch the result, not just the tests. Every test was green while the pointer was teleporting.

The history is in this repository: one commit for the game, one for Junie's first version and one for its fixes.
