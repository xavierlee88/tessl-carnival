# Whack-a-Mole

Moles pop up from a grid of nine holes. Whack as many as you can before the clock runs out.

## How to play

- Click a mole while it's up to whack it. It drops back down when you hit it, or
  on its own after a moment.
- A round lasts 30 seconds. The clock is in the bottom right.
- As the round goes on, moles pop up more often and stay up for less time: at
  the start a new mole pops up every 1 second and stays up for 1.4 seconds, and
  by the end one pops up every 0.35 seconds and stays up for 0.6 seconds.
- Click again on the game over screen to play another round.

## Scoring

Each mole you whack scores 10 points. Clicking an empty hole costs nothing.

Your final score is saved to the carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `step`, `whack`, `upTime`,
  `popInterval`) and the `whackAMole` entry, the default export the midway finds.
- `game.test.ts`: tests for the game logic.
