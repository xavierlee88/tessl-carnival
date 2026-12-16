import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const ROUND_SECONDS = 30;
export const POINTS_PER_WHACK = 10;
export const MOLE_RADIUS = 38;
const COLUMNS = [250, 400, 550];
const ROWS = [150, 270, 390];
/** How long a mole stays up, and how long until the next one pops up, at the start and end of a round. */
const UP_TIME = { start: 1.4, end: 0.6 };
const POP_INTERVAL = { start: 1.0, end: 0.35 };

export interface Hole {
  x: number;
  y: number;
  /** Seconds the mole in this hole stays up; 0 when it is down. */
  upFor: number;
}

export interface Bonk {
  x: number;
  y: number;
  age: number;
}

export interface WhackAMoleState {
  holes: Hole[];
  bonks: Bonk[];
  timeLeft: number;
  untilNextMole: number;
  score: number;
  phase: 'playing' | 'over';
}

export function createState(): WhackAMoleState {
  const holes = ROWS.flatMap((y) => COLUMNS.map((x) => ({ x, y, upFor: 0 })));
  return {
    holes,
    bonks: [],
    timeLeft: ROUND_SECONDS,
    untilNextMole: POP_INTERVAL.start,
    score: 0,
    phase: 'playing',
  };
}

/** How far through the round we are, from 0 at the start to 1 at the end. */
function progress(state: WhackAMoleState): number {
  return 1 - state.timeLeft / ROUND_SECONDS;
}

const lerp = (range: { start: number; end: number }, t: number) =>
  range.start + (range.end - range.start) * t;

/** Seconds a mole stays up; shorter as the round goes on. */
export function upTime(state: WhackAMoleState): number {
  return lerp(UP_TIME, progress(state));
}

/** Seconds between moles popping up; shorter as the round goes on. */
export function popInterval(state: WhackAMoleState): number {
  return lerp(POP_INTERVAL, progress(state));
}

/** The mole sits a little above its hole, so this is where to click. */
export function moleCenter(hole: Hole): { x: number; y: number } {
  return { x: hole.x, y: hole.y - 20 };
}

/** Whacks at a point. Returns true if it hit a mole that was up. */
export function whack(state: WhackAMoleState, x: number, y: number): boolean {
  if (state.phase !== 'playing') return false;
  const hole = state.holes.find((h) => {
    const mole = moleCenter(h);
    return h.upFor > 0 && Math.hypot(x - mole.x, y - mole.y) <= MOLE_RADIUS;
  });
  if (!hole) return false;
  hole.upFor = 0;
  state.score += POINTS_PER_WHACK;
  state.bonks.push({ ...moleCenter(hole), age: 0 });
  return true;
}

/** Advances the game by `dt` seconds. `random` picks which hole the next mole uses. */
export function step(state: WhackAMoleState, dt: number, random: () => number = Math.random) {
  for (const bonk of state.bonks) bonk.age += dt;
  state.bonks = state.bonks.filter((b) => b.age < 0.3);
  if (state.phase !== 'playing') return;

  state.timeLeft = Math.max(state.timeLeft - dt, 0);
  for (const hole of state.holes) hole.upFor = Math.max(hole.upFor - dt, 0);

  if (state.timeLeft === 0) {
    for (const hole of state.holes) hole.upFor = 0;
    state.phase = 'over';
    return;
  }

  state.untilNextMole -= dt;
  if (state.untilNextMole <= 0) {
    const down = state.holes.filter((h) => h.upFor === 0);
    if (down.length > 0) {
      down[Math.min(Math.floor(random() * down.length), down.length - 1)].upFor = upTime(state);
    }
    state.untilNextMole = popInterval(state);
  }
}

function draw(ctx: CanvasRenderingContext2D, state: WhackAMoleState) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Booth awning.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.fillRect(i * stripe, 0, stripe, 40);
  }

  for (const hole of state.holes) {
    const mole = moleCenter(hole);
    if (hole.upFor > 0) {
      ctx.fillStyle = colors.wood;
      ctx.beginPath();
      ctx.arc(mole.x, mole.y, MOLE_RADIUS, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colors.text;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(mole.x + side * 13, mole.y - 10, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = colors.background;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(mole.x + side * 13, mole.y - 10, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = colors.danger;
      ctx.beginPath();
      ctx.arc(mole.x, mole.y + 6, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // The front lip of the hole hides the bottom of the mole.
    ctx.fillStyle = colors.surface;
    ctx.beginPath();
    ctx.ellipse(hole.x, hole.y + 14, 58, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = colors.accent;
  ctx.lineWidth = 4;
  for (const bonk of state.bonks) {
    ctx.globalAlpha = 1 - bonk.age / 0.3;
    ctx.beginPath();
    ctx.arc(bonk.x, bonk.y, MOLE_RADIUS + bonk.age * 80, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, HEIGHT - 20);
  ctx.textAlign = 'right';
  ctx.fillText(`Time ${Math.ceil(state.timeLeft)}s`, WIDTH - 16, HEIGHT - 20);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Time's up! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const whackAMole: CarnivalGame = {
  id: 'whack-a-mole',
  name: 'Whack-a-Mole',
  description:
    'Whack the moles before they duck back down. They get quicker as the clock runs out.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;

    const onDown = (event: PointerEvent) => {
      if (state.phase === 'over') {
        state = createState();
        scoreRecorded = false;
        return;
      }
      const rect = canvas.getBoundingClientRect();
      whack(
        state,
        ((event.clientX - rect.left) / rect.width) * WIDTH,
        ((event.clientY - rect.top) / rect.height) * HEIGHT,
      );
    };
    canvas.addEventListener('pointerdown', onDown);

    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      // Cap the step so a background tab doesn't skip the round.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      step(state, dt);
      if (state.phase === 'over' && !scoreRecorded) {
        recordScore(whackAMole.id, state.score);
        scoreRecorded = true;
      }
      draw(ctx, state);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointerdown', onDown);
    };
  },
};

export default whackAMole;
